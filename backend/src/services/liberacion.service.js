const crypto      = require('crypto');
const fs          = require('fs');
const path        = require('path');
const jwt         = require('jsonwebtoken');
const db          = require('../config/db');
const liberModel  = require('../models/liberacion.model');
const ocrService  = require('./ocr.service');
const emailService = require('./email.service');
const notifService = require('./notificacion.service');
const { ESTADOS, VOTOS, OCR } = liberModel;

const UPLOADS_DIR  = path.join(__dirname, '..', '..', 'uploads');
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// ─── Clave AES-256 — siempre exactamente 32 bytes ────────────
// Buffer.alloc(32) garantiza 32 bytes aunque la variable de entorno
// sea más corta o más larga que 32 caracteres.
function getCipherKey() {
  const raw = process.env.AES_KEY || 'sigled_default_key_for_dev_only!';
  const buf = Buffer.alloc(32);           // 32 bytes de ceros
  Buffer.from(raw, 'utf8').copy(buf);     // copia hasta 32 bytes, el resto queda en 0
  return buf;
}

// ─── Cifrado AES-256-CBC ──────────────────────────────────────
function cifrarArchivo(rutaOrigen, rutaDestino) {
  const iv     = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', getCipherKey(), iv);
  const input  = fs.createReadStream(rutaOrigen);
  const output = fs.createWriteStream(rutaDestino);
  return new Promise((resolve, reject) => {
    output.write(iv); // prepend IV al archivo cifrado
    input.pipe(cipher).pipe(output);
    output.on('finish', resolve);
    output.on('error',  reject);
  });
}

function borrarArchivo(ruta) {
  try { if (ruta && fs.existsSync(ruta)) fs.unlinkSync(ruta); } catch { /* silencioso */ }
}

// ─── Generar token JWT de un solo uso ─────────────────────────
function generarToken(payload, expiresIn = '7d') {
  return jwt.sign(payload, process.env.JWT_SECRET || 'sigled_secret', { expiresIn });
}

// ─── 8.1 — Recibir solicitud pública ─────────────────────────
async function recibirSolicitud({ nombreSolicitante, curpSolicitante, correoSolicitante,
  nombreTitularFallecido, curpTitularFallecido, archivoIne, archivoActa }) {

  // 1. Buscar titular — estrategia en cascada:
  //    a) Por CURP si la columna existe y el usuario lo registró
  //    b) Por nombre exacto (fallback si no tiene CURP)
  //    c) Por nombre aproximado (LIKE) como último recurso
  let titular = null;
  try {
    // a) Buscar por CURP
    const [[porCurp]] = await db.query(
      'SELECT id, nombre_completo, correo FROM usuarios WHERE curp = ? LIMIT 1',
      [curpTitularFallecido.trim().toUpperCase()]
    );
    if (porCurp) {
      titular = porCurp;
      console.log('[Liberacion] Titular encontrado por CURP:', titular.id);
    }
  } catch (e) {
    console.warn('[Liberacion] Columna curp no disponible:', e.message);
  }

  // b) Fallback: búsqueda por nombre exacto
  if (!titular) {
    try {
      const nombreNorm = nombreTitularFallecido.trim();
      const [[porNombre]] = await db.query(
        'SELECT id, nombre_completo, correo FROM usuarios WHERE LOWER(nombre_completo) = LOWER(?) LIMIT 1',
        [nombreNorm]
      );
      if (porNombre) {
        titular = porNombre;
        console.log('[Liberacion] Titular encontrado por nombre exacto:', titular.id);
      }
    } catch (e) {
      console.warn('[Liberacion] Error búsqueda por nombre:', e.message);
    }
  }

  // c) Fallback: búsqueda por nombre aproximado (primera y última palabra)
  if (!titular) {
    try {
      const partes = nombreTitularFallecido.trim().split(/\s+/);
      const primera = partes[0];
      const ultima  = partes[partes.length - 1];
      const [[porNombreAprox]] = await db.query(
        `SELECT id, nombre_completo, correo FROM usuarios
         WHERE nombre_completo LIKE ? AND nombre_completo LIKE ? LIMIT 1`,
        [`%${primera}%`, `%${ultima}%`]
      );
      if (porNombreAprox) {
        titular = porNombreAprox;
        console.log('[Liberacion] Titular encontrado por nombre aproximado:', titular.id);
      }
    } catch (e) {
      console.warn('[Liberacion] Error búsqueda aproximada:', e.message);
    }
  }

  // 2. Cifrar archivos y guardar en disco
  const sufijo     = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const rutaIneCif = path.join(UPLOADS_DIR, `ine-${sufijo}.enc`);
  const rutaActaCif = path.join(UPLOADS_DIR, `acta-${sufijo}.enc`);

  await cifrarArchivo(archivoIne.path,  rutaIneCif);
  await cifrarArchivo(archivoActa.path, rutaActaCif);

  // Borrar archivos originales del disco (solo quedan cifrados)
  borrarArchivo(archivoIne.path);
  borrarArchivo(archivoActa.path);

  // 3. Crear registro en BD
  const solicitudId = await liberModel.crearSolicitud({
    titularId:            titular?.id ?? null,
    curpBuscada:          curpTitularFallecido.trim().toUpperCase(),
    nombreSolicitante,
    curpSolicitante:      curpSolicitante.trim().toUpperCase(),
    correoSolicitante,
    nombreTitularFallecido,
    rutaIneCifrada:       rutaIneCif,
    rutaActaCifrada:      rutaActaCif,
  });

  await liberModel.registrarLog({
    solicitudId, estadoAnterior: null, estadoNuevo: ESTADOS.RECIBIDA,
    actor: 'AVISANTE', detalle: `Solicitante: ${nombreSolicitante} (${curpSolicitante})`,
  });

  // 4. Si el titular existe, iniciar OCR en background
  if (titular) {
    await liberModel.actualizarEstado(solicitudId, ESTADOS.PENDIENTE_OCR);
    // Fire-and-forget para no bloquear la respuesta al avisante
    procesarOCR({ solicitudId, rutaActaCif, titular }).catch(err =>
      console.error('[Liberacion] Error en OCR background:', err.message)
    );
  }
  // Si no existe el titular → la solicitud queda en RECIBIDA sin avanzar

  return solicitudId;
}

// ─── 8.2 — OCR + Validación automática ───────────────────────
async function procesarOCR({ solicitudId, rutaActaCif, titular }) {
  try {
    // Descifrar el acta temporalmente para que Tesseract la procese
    const rutaTemporal = rutaActaCif.replace('.enc', '_tmp');
    await descifrarArchivo(rutaActaCif, rutaTemporal);

    const { resultado } = await ocrService.validarActa({
      rutaArchivo:   rutaTemporal,
      nombreTitular: titular.nombre_completo,
      curpTitular:   titular.curp ?? '',
    });

    borrarArchivo(rutaTemporal); // limpiar archivo descifrado

    // Mapear resultado OCR a estado de solicitud
    let nuevoEstado;
    if (resultado === ocrService.RESULTADO.DISCREPANCIA) {
      nuevoEstado = ESTADOS.DISCREPANCIA_DETECTADA;
    } else {
      nuevoEstado = ESTADOS.PENDIENTE_GUARDIANES; // COINCIDE o NO_LEGIBLE avanzan igual
    }

    await liberModel.actualizarEstado(solicitudId, nuevoEstado, { resultadoOcr: resultado });
    await liberModel.registrarLog({
      solicitudId, estadoAnterior: ESTADOS.PENDIENTE_OCR, estadoNuevo: nuevoEstado,
      actor: 'OCR', detalle: `Resultado OCR: ${resultado}`,
    });

    // Notificar guardianes
    await notificarGuardianes({ solicitudId, titularId: titular.id,
      nombreTitular: titular.nombre_completo, resultadoOcr: resultado });

  } catch (err) {
    console.error('[OCR] Error procesando acta:', err.message);
    // Fallo de OCR → avanzar como NO_LEGIBLE
    await liberModel.actualizarEstado(solicitudId, ESTADOS.PENDIENTE_GUARDIANES,
      { resultadoOcr: OCR.NO_LEGIBLE });
    const solicitud = await liberModel.obtenerSolicitud(solicitudId);
    if (solicitud?.titular_id) {
      const titularDatos = await liberModel.obtenerDatosTitular(solicitud.titular_id);
      if (titularDatos) {
        await notificarGuardianes({ solicitudId, titularId: titularDatos.id,
          nombreTitular: titularDatos.nombre_completo, resultadoOcr: OCR.NO_LEGIBLE });
      }
    }
  }
}

function descifrarArchivo(rutaOrigen, rutaDestino) {
  const input = fs.createReadStream(rutaOrigen);
  return new Promise((resolve, reject) => {
    const chunks = [];
    input.on('data', c => chunks.push(c));
    input.on('end', () => {
      try {
        const iv       = buf.slice(0, 16);
        const datos    = buf.slice(16);
        const decipher = crypto.createDecipheriv('aes-256-cbc', getCipherKey(), iv);
        const decifrado = Buffer.concat([decipher.update(datos), decipher.final()]);
        fs.writeFileSync(rutaDestino, decifrado);
        resolve();
      } catch (e) { reject(e); }
    });
    input.on('error', reject);
  });
}

// ─── 8.3 — Seleccionar guardianes y enviar notificación ──────
async function notificarGuardianes({ solicitudId, titularId, nombreTitular, resultadoOcr }) {
  const guardianes = await liberModel.seleccionarGuardianes(titularId);

  if (guardianes.length === 0) {
    // Sin guardianes — no puede avanzar
    await liberModel.actualizarEstado(solicitudId, ESTADOS.RECHAZADA);
    await liberModel.registrarLog({ solicitudId, estadoAnterior: ESTADOS.PENDIENTE_GUARDIANES,
      estadoNuevo: ESTADOS.RECHAZADA, actor: 'SISTEMA',
      detalle: 'Sin contactos con accesos en Matriz' });
    return;
  }

  await liberModel.actualizarEstado(solicitudId, ESTADOS.VOTACION_EN_CURSO);

  for (const guardian of guardianes) {
    const token = generarToken({ guardianContactoId: guardian.contacto_id, solicitudId }, '7d');
    await liberModel.insertarGuardian({
      solicitudId, contactoId: guardian.contacto_id, token,
    });

    const enlace = `${FRONTEND_URL}/guardian/${token}`;
    await emailService.enviarNotificacion(
      guardian.correo_contacto1,
      `Se ha solicitado la liberación del legado de ${nombreTitular} — Se requiere tu confirmación`,
      emailService.templateGuardian(guardian.nombre_contacto, nombreTitular, enlace)
    );
  }

  await liberModel.registrarLog({
    solicitudId, estadoAnterior: ESTADOS.PENDIENTE_GUARDIANES,
    estadoNuevo: ESTADOS.VOTACION_EN_CURSO,
    actor: 'SISTEMA', detalle: `${guardianes.length} guardianes notificados`,
  });
}

// ─── 8.4 — Registrar voto del guardián ───────────────────────
async function registrarVoto({ token, voto, archivoEvidencia, comentario }) {
  // Validar token y obtener guardián
  const guardian = await liberModel.obtenerGuardianPorToken(token);
  if (!guardian)            throw { status: 404, message: 'Enlace de votación no encontrado.' };
  if (guardian.token_usado) throw { status: 409, message: 'Ya emitiste tu voto anteriormente.' };
  if (guardian.voto !== VOTOS.PENDIENTE)
                            throw { status: 409, message: 'Ya emitiste tu voto anteriormente.' };

  const solicitud = await liberModel.obtenerSolicitud(guardian.solicitud_id);
  if (!solicitud || solicitud.estado !== ESTADOS.VOTACION_EN_CURSO) {
    throw { status: 409, message: 'Esta solicitud ya no está en votación.' };
  }

  // Guardar evidencia
  const rutaEvidencia = archivoEvidencia ? `/uploads/${archivoEvidencia.filename}` : null;

  await liberModel.registrarVoto({
    guardianId:   guardian.id,
    voto:         voto === 'CONFIRMAR' ? VOTOS.CONFIRMADO : VOTOS.RECHAZADO,
    rutaEvidencia,
    comentario,
  });

  await liberModel.registrarLog({
    solicitudId: guardian.solicitud_id, estadoAnterior: ESTADOS.VOTACION_EN_CURSO,
    estadoNuevo: ESTADOS.VOTACION_EN_CURSO,
    actor: `GUARDIAN:${guardian.nombre_contacto}`,
    detalle: `Voto: ${voto}`,
  });

  // Contar votos actuales
  const conteo = await liberModel.contarVotos(guardian.solicitud_id);

  // Actualizar contadores en BD
  await liberModel.actualizarEstado(guardian.solicitud_id, ESTADOS.VOTACION_EN_CURSO, {
    votosConfirmacion: conteo.confirmados,
    votosRechazo:      conteo.rechazados,
  });

  // ── Regla de consenso ─────────────────────────────────────────
  // 1 guardián  → 1 confirmación para liberar
  // 2+ guardianes → 2 confirmaciones para liberar
  // Un rechazo solo cancela si hace matemáticamente imposible alcanzar el umbral
  const totalGuardianes = conteo.confirmados + conteo.rechazados + conteo.pendientes;
  const umbral = totalGuardianes === 1 ? 1 : 2;

  // ¿Ya se alcanzó el umbral de confirmaciones?
  if (conteo.confirmados >= umbral) {
    await ejecutarLiberacion(guardian.solicitud_id, solicitud.titular_id);
    return { resultado: 'LIBERADO' };
  }

  // ¿Ya es matemáticamente imposible llegar al umbral?
  const maxConfirmacionesPosibles = conteo.confirmados + conteo.pendientes;
  if (maxConfirmacionesPosibles < umbral) {
    await liberModel.actualizarEstado(guardian.solicitud_id, ESTADOS.RECHAZADA, {
      votosConfirmacion: conteo.confirmados,
      votosRechazo:      conteo.rechazados,
    });
    await liberModel.registrarLog({
      solicitudId: guardian.solicitud_id, estadoAnterior: ESTADOS.VOTACION_EN_CURSO,
      estadoNuevo: ESTADOS.RECHAZADA, actor: 'SISTEMA',
      detalle: `Rechazada: imposible alcanzar ${umbral} confirmaciones (rechazos=${conteo.rechazados}, pendientes=${conteo.pendientes})`,
    });
    return { resultado: 'RECHAZADA' };
  }

  return { resultado: 'VOTO_REGISTRADO', pendientes: conteo.pendientes };
}

// ─── 8.5 + 8.6 — Liberación en paralelo con ventana 30 días ──
async function ejecutarLiberacion(solicitudId, titularId) {
  const titular = await liberModel.obtenerDatosTitular(titularId);
  if (!titular) return;

  // 1. Cambiar estado a LIBERADO_EN_CURSO
  await liberModel.actualizarEstado(solicitudId, ESTADOS.LIBERADO_EN_CURSO, {
    fechaLiberacion:        true,
    fechaLimiteCancelacion: true,
  });

  // 2. Generar token de cancelación (30 días)
  const tokenCancelacion = generarToken({ cancelarSolicitud: solicitudId }, '30d');
  await liberModel.crearTokenCancelacion({ solicitudId, token: tokenCancelacion });

  // 3. Enviar correo urgente al titular con botón de cancelación
  const enlaceCancelacion = `${FRONTEND_URL}/cancelar-liberacion/${tokenCancelacion}`;
  await emailService.enviarNotificacion(
    titular.correo,
    'Acción urgente requerida: se ha confirmado un proceso de liberación de tu legado en SecureLegacy',
    emailService.templateTitularUrgente(titular.nombre_completo, enlaceCancelacion)
  );

  // 4. Crear notificación interna urgente con enlace de cancelación
  await notifService.notificarLiberacion(titularId, titular.correo, titular.nombre_completo);

  // Notificación con referenciaTipo LIBERACION_CANCELAR para que el frontend
  // muestre el botón de cancelar — el token NO va en el mensaje visible
  try {
    const notifModel = require('../models/notificacion.model');
    await notifModel.crear({
      usuarioId:      titularId,
      tipoId:         notifModel.TIPOS.LIBERACION,
      titulo:         '⚠ Acción urgente — Proceso de liberación activo',
      mensaje:        'Se confirmó un proceso de liberación de tu legado. Si sigues vivo, cancélalo antes de que venzan los 30 días.',
      referenciaId:   solicitudId,
      referenciaTipo: 'LIBERACION_CANCELAR',
    });
  } catch (e) {
    console.warn('[Liberacion] No se pudo crear notificación de cancelación:', e.message);
  }

  // 5. Despachar accesos (Módulo 7.3) — ejecutar en paralelo
  await despacharAccesos(solicitudId, titularId);

  // 6. Notificar a guardianes del inicio de liberación
  const guardianes = await liberModel.listarGuardianesDeSolicitud(solicitudId);
  for (const g of guardianes) {
    if (g.correo_contacto1) {
      await emailService.enviarNotificacion(
        g.correo_contacto1,
        `Liberación del legado iniciada — ${titular.nombre_completo}`,
        emailService.templateGuardianCierre(g.nombre_contacto, titular.nombre_completo)
      );
    }
  }

  await liberModel.registrarLog({
    solicitudId, estadoAnterior: ESTADOS.VOTACION_EN_CURSO,
    estadoNuevo: ESTADOS.LIBERADO_EN_CURSO, actor: 'SISTEMA',
    detalle: `Liberación ejecutada. Ventana de cancelación abierta 30 días.`,
  });
}

// ─── Despachar accesos según Matriz ──────────────────────────
async function despacharAccesos(solicitudId, titularId) {
  try {
    const titular = await liberModel.obtenerDatosTitular(titularId);
    if (!titular) return;

    // ── Bloque 1: Contactos con LECTURA o LECTURA_DESCARGA → enlace de acceso ──
    // Se incluye cualquier contacto que tenga AL MENOS un documento con esos permisos
    const [contactosConEnlace] = await db.query(
      `SELECT DISTINCT c.id, c.nombre_contacto, c.correo_contacto1,
              CASE
                WHEN SUM(m.permiso = 'LECTURA_DESCARGA') > 0 THEN 'LECTURA_DESCARGA'
                ELSE 'LECTURA'
              END AS mejor_permiso
       FROM contactos c
       JOIN matriz_accesos m ON m.contacto_id = c.id
       WHERE c.titular_id = ?
         AND m.permiso IN ('LECTURA','LECTURA_DESCARGA')
         AND m.documento_id != 0
       GROUP BY c.id, c.nombre_contacto, c.correo_contacto1`,
      [titularId]
    );

    for (const contacto of contactosConEnlace) {
      if (!contacto.correo_contacto1) continue;
      const tokenAcceso = generarToken({
        contactoId: contacto.id, titularId, solicitudId,
        permiso: contacto.mejor_permiso,
      }, '30d');
      const enlaceAcceso = `${FRONTEND_URL}/legado/${tokenAcceso}`;
      await emailService.enviarNotificacion(
        contacto.correo_contacto1,
        `Has sido designado como contacto autorizado del legado de ${titular.nombre_completo}`,
        emailService.templateAccesoContactoApp(
          contacto.nombre_contacto, titular.nombre_completo,
          enlaceAcceso, contacto.mejor_permiso
        )
      );
    }

    // ── Bloque 2: Documentos SOLO_CORREO → correo con información completa ──
    // Se agrupan por contacto todos los docs que tengan permiso SOLO_CORREO,
    // sin importar si ese contacto también recibió un enlace arriba.
    const [docsSoloCorreo] = await db.query(
      `SELECT c.id AS contacto_id, c.nombre_contacto, c.correo_contacto1,
              d.id AS documento_id, d.titulo,
              cat.nombre AS categoria
       FROM matriz_accesos m
       JOIN contactos c ON c.id = m.contacto_id
       JOIN documentos d ON d.id = m.documento_id
       LEFT JOIN categorias cat ON cat.id = d.categoria_id
       WHERE c.titular_id = ?
         AND m.permiso = 'SOLO_CORREO'
         AND m.documento_id != 0
         AND d.usuario_id = ?
       ORDER BY c.id, cat.nombre, d.titulo`,
      [titularId, titularId]
    );

    if (docsSoloCorreo.length > 0) {
      // Agrupar por contacto
      const porContacto = {};
      for (const row of docsSoloCorreo) {
        if (!porContacto[row.contacto_id]) {
          porContacto[row.contacto_id] = {
            contacto_id:   row.contacto_id,
            nombre_contacto: row.nombre_contacto,
            correo_contacto1: row.correo_contacto1,
            docs: [],
          };
        }
        porContacto[row.contacto_id].docs.push({
          documento_id: row.documento_id,
          titulo:       row.titulo,
          categoria:    row.categoria,
        });
      }

      for (const grupo of Object.values(porContacto)) {
        if (!grupo.correo_contacto1) continue;

        // Obtener campos específicos y archivos para cada doc
        const docsConDetalle = await Promise.all(grupo.docs.map(async (doc) => {
          const cat = (doc.categoria || '').toUpperCase();
          let campos = {};

          if (cat === 'FINANZAS') {
            const finanzasModel = require('../models/finanzas.model');
            const f = await finanzasModel.obtenerFinanza(doc.documento_id).catch(() => null);
            if (f) {
              const beneficiarios = await finanzasModel.listarBeneficiarios(f.id).catch(() => []);
              const inversiones   = await finanzasModel.listarInversiones(f.id).catch(() => []);
              campos = {
                banco:             f.banco,
                tipo_cuenta:       f.tipo_cuenta || '',
                numero_cuenta:     f.numero_cuenta ? `****${f.numero_cuenta.slice(-4)}` : '',
                clabe:             f.clabe ? `****${f.clabe.slice(-4)}` : '',
                correo_asociado:   f.correo_asociado,
                telefono_asociado: f.telefono_asociado,
                usuario_movil:     f.usuario_movil,
                usuario_pc:        f.usuario_pc,
                tarjeta_debito:    f.tarjeta_debito_num ? `****${f.tarjeta_debito_num.slice(-4)}` : '',
                tarjeta_credito:   f.tarjeta_credito_num ? `****${f.tarjeta_credito_num.slice(-4)}` : '',
              };
              if (beneficiarios.length > 0) {
                campos.beneficiarios = beneficiarios.map(b => b.nombre).join(', ');
              }
              if (inversiones.length > 0) {
                campos.inversiones = inversiones.map(i => `${i.tipo_registro}${i.nombre_portafolio ? ` — ${i.nombre_portafolio}` : ''}`).join('; ');
              }
            }

          } else if (cat === 'BIENES') {
            const bienesModel = require('../models/bienes.model');
            const b = await bienesModel.obtenerBienPorDocumento(doc.documento_id).catch(() => null);
            if (b) {
              if (b.tipo_bien === 'INMUEBLE') {
                campos = {
                  tipo_inmueble:     b.tipo_inmueble,
                  titulo_propiedad:  b.titulo_propiedad,
                  estado:            b.estado,
                  localidad:         b.localidad,
                  direccion:         [b.calle, b.numero].filter(Boolean).join(' '),
                  tipo_propietario:  b.tipo_dueno,
                  valor_estimado:    b.valor_estimado ? `$${Number(b.valor_estimado).toLocaleString('es-MX')}` : '',
                };
                if (b.nombre_copropietario) campos.copropietario = b.nombre_copropietario;
                if (b.nombre_arrendador) campos.arrendador = b.nombre_arrendador;
              } else {
                campos = {
                  tipo_mueble:    b.tipo_mueble,
                  marca:          b.marca,
                  modelo_año:     b.modelo_anio,
                  valor_estimado: b.valor_estimado ? `$${b.valor_estimado}` : '',
                };
                if (b.placas)       campos.placas = b.placas;
                if (b.numero_serie) campos.numero_serie = b.numero_serie;
              }
            }

          } else if (cat === 'FISCAL') {
            const fiscalModel = require('../models/fiscal.model');
            const f = await fiscalModel.obtenerFiscal(doc.documento_id).catch(() => null);
            if (f) {
              campos = {
                tipo_persona:          f.tipo_persona === 'MORAL' ? 'Persona Moral' : 'Persona Física',
                rfc:                   f.rfc,
                contrasena_ciec:       f.contrasena_ciec,
                direccion_fiscal:      f.direccion_fiscal,
                vigencia_efirma:       f.efirma_expira ? new Date(f.efirma_expira).toLocaleDateString('es-MX') : '',
                obligaciones_fiscales: f.obligaciones_fiscales,
                cfdis_recurrentes:     f.cfdis_recurrentes,
              };
            }

          } else if (cat === 'PREVISION') {
            const previsionModel = require('../models/prevision.model');
            const seguro = await previsionModel.obtenerSeguro(doc.documento_id).catch(() => null);
            if (seguro) {
              const beneficiarios = await previsionModel.listarBeneficiariosSeguro(seguro.id).catch(() => []);
              campos = {
                aseguradora:    seguro.aseguradora,
                numero_poliza:  seguro.numero_poliza,
                producto:       seguro.producto_asociado,
                periodo:        seguro.periodo,
                vigencia:       seguro.vigencia ? new Date(seguro.vigencia).toLocaleDateString('es-MX') : '',
                agente:         seguro.agente_nombre,
                agente_tel:     seguro.agente_telefono,
              };
              if (beneficiarios.length > 0) {
                campos.beneficiarios = beneficiarios.map(b => `${b.nombre}${b.porcentaje ? ` (${b.porcentaje}%)` : ''}`).join(', ');
              }
            } else {
              const afore = await previsionModel.obtenerAfore(doc.documento_id).catch(() => null);
              if (afore) {
                campos = {
                  institucion:      afore.institucion_seguridad_social,
                  administradora:   afore.nombre_administradora,
                  nss:              afore.nss,
                  num_expediente:   afore.numero_expediente,
                  cuenta_individual: afore.cuenta_individual,
                  clinica_umf:      afore.clinica_umf,
                };
              }
            }

          } else if (cat === 'TESTAMENTO') {
            const testamentoModel = require('../models/testamento.model');
            const t = await testamentoModel.obtenerTestamento(doc.documento_id).catch(() => null);
            if (t) {
              const herederos = await testamentoModel.listarHerederos(t.id).catch(() => []);
              const albaceas  = await testamentoModel.listarAlbaceas(t.id).catch(() => []);
              campos = {
                tipo_testamento:    t.tipo_testamento,
                notario:            t.notario_nombre,
                notaria_numero:     t.notaria_numero,
                lugar_firma:        t.lugar_firma,
                fecha_firma:        t.fecha_firma ? new Date(t.fecha_firma).toLocaleDateString('es-MX') : '',
                instrumento_numero: t.instrumento_numero,
              };
              if (t.notas) campos.notas = t.notas;
              if (herederos.length > 0) {
                campos.herederos = herederos.map(h => `${h.nombre} (${h.parentesco}) — ${h.asignacion}`).join('; ');
              }
              if (albaceas.length > 0) {
                campos.albaceas = albaceas.map(a => `${a.nombre}${a.telefono ? ` Tel: ${a.telefono}` : ''}`).join('; ');
              }
            }

          } else if (cat === 'INFORMATIVOS') {
            const informativosModel = require('../models/informativos.model');
            const i = await informativosModel.obtenerInformativo(doc.documento_id).catch(() => null);
            if (i) {
              campos = {
                tipo:        i.tipo_nombre || i.tipo_informativo_id,
                titulo:      i.titulo,
                url_acceso:  i.url_acceso,
                usuario:     i.usuario,
                contrasena:  i.contrasena,
                descripcion: i.descripcion,
              };
            }

          } else if (cat === 'IDENTIDAD') {
            const identidadModel = require('../models/identidad.model');
            const [[idRec]] = await db.query(
              `SELECT i.nombre_padre, i.nombre_madre, i.id AS identidad_id FROM identidad i WHERE i.documento_id = ?`,
              [doc.documento_id]
            ).catch(() => [[]]);
            if (idRec) {
              campos = { nombre_padre: idRec.nombre_padre, nombre_madre: idRec.nombre_madre };
              // Archivos de identidad están en identidad_archivos, no en archivos
              const [iArchivos] = await db.query(
                `SELECT ia.nombre_archivo, ia.ruta_almacenamiento, tdi.nombre AS tipo_nombre
                 FROM identidad_archivos ia
                 JOIN tipos_documento_identidad tdi ON tdi.id = ia.tipo_documento_id
                 WHERE ia.identidad_id = ? ORDER BY ia.tipo_documento_id ASC`,
                [idRec.identidad_id]
              ).catch(() => [[]]);
              // Sobreescribir archivos con los de identidad
              doc._archivos_identidad = iArchivos || [];
            }
          }

          // Archivos adjuntos genéricos (tabla archivos)
          let archivos = [];
          if (cat !== 'IDENTIDAD') {
            const [rows] = await db.query(
              `SELECT nombre_archivo, ruta_almacenamiento FROM archivos WHERE documento_id = ? ORDER BY id ASC`,
              [doc.documento_id]
            ).catch(() => [[]]);
            archivos = rows || [];
          } else {
            archivos = doc._archivos_identidad || [];
          }

          // Para FINANZAS los archivos están en finanzas_archivos
          if (cat === 'FINANZAS') {
            const [[fin]] = await db.query(
              `SELECT id FROM finanzas WHERE documento_id = ?`, [doc.documento_id]
            ).catch(() => [[]]);
            if (fin) {
              const [fArchivos] = await db.query(
                `SELECT nombre_archivo, ruta_almacenamiento FROM finanzas_archivos WHERE finanza_id = ? ORDER BY id ASC`,
                [fin.id]
              ).catch(() => [[]]);
              archivos = [...archivos, ...(fArchivos || [])];
            }
          }

          // Convertir ruta_almacenamiento a URL pública del backend
          const BACKEND_URL = process.env.FRONTEND_URL
            ? process.env.FRONTEND_URL.replace(':5173', ':4000').replace('localhost:5173', 'localhost:4000')
            : 'http://localhost:4000';
          archivos = archivos.map(a => ({
            nombre: a.nombre_archivo,
            url:    `${BACKEND_URL}/api/uploads/${require('path').basename(a.ruta_almacenamiento || '')}`,
          }));

          return { ...doc, campos, archivos };
        }));

        await emailService.enviarNotificacion(
          grupo.correo_contacto1,
          `Has recibido información del legado de ${titular.nombre_completo}`,
          emailService.templateAccesoContactoCorreo(
            grupo.nombre_contacto,
            titular.nombre_completo,
            docsConDetalle
          )
        );
      }
    }

    // ── Bloque 3: Recuerdos SOLO_CORREO ──────────────────────────────────
    // Los recuerdos asignados con SOLO_CORREO también se envían por correo
    const [recuerdosSoloCorreo] = await db.query(
      `SELECT c.id AS contacto_id, c.nombre_contacto, c.correo_contacto1,
              r.id AS recuerdo_id, r.titulo, r.mensaje_cifrado, r.descripcion
       FROM matriz_accesos m
       JOIN contactos c ON c.id = m.contacto_id
       JOIN recuerdos r ON r.id = m.recuerdo_id
       WHERE c.titular_id = ?
         AND m.permiso = 'SOLO_CORREO'
         AND m.recuerdo_id != 0
         AND r.usuario_id = ?
       ORDER BY c.id, r.titulo`,
      [titularId, titularId]
    ).catch(() => [[]]);

    if (recuerdosSoloCorreo && recuerdosSoloCorreo.length > 0) {
      // Agrupar por contacto
      const recuerdosPorContacto = {};
      for (const row of recuerdosSoloCorreo) {
        if (!recuerdosPorContacto[row.contacto_id]) {
          recuerdosPorContacto[row.contacto_id] = {
            nombre_contacto:  row.nombre_contacto,
            correo_contacto1: row.correo_contacto1,
            recuerdos: [],
          };
        }
        recuerdosPorContacto[row.contacto_id].recuerdos.push({
          titulo:   row.titulo,
          mensaje:  row.mensaje_cifrado || row.descripcion || '',
        });
      }

      for (const grupo of Object.values(recuerdosPorContacto)) {
        if (!grupo.correo_contacto1) continue;
        await emailService.enviarNotificacion(
          grupo.correo_contacto1,
          `Tienes un mensaje personal del legado de ${titular.nombre_completo}`,
          emailService.templateRecuerdosCorreo(
            grupo.nombre_contacto,
            titular.nombre_completo,
            grupo.recuerdos
          )
        );
      }
    }

  } catch (err) {
    console.error('[Liberacion] Error despachando accesos:', err.message);
  }
}

// ─── 8.5 — Cancelar proceso (titular) ────────────────────────
async function cancelarPorTitular(token) {
  const registro = await liberModel.obtenerTokenCancelacion(token);
  if (!registro)         throw { status: 404, message: 'Enlace de cancelación no encontrado.' };
  if (registro.usado)    throw { status: 409, message: 'Este enlace ya fue utilizado.' };

  const ahora   = new Date();
  const expira  = new Date(registro.expira_en);
  if (ahora > expira) throw { status: 410, message: 'El plazo de cancelación de 30 días ha vencido.' };

  if (registro.estado_solicitud !== ESTADOS.LIBERADO_EN_CURSO) {
    throw { status: 409, message: 'Este proceso ya no puede cancelarse.' };
  }

  // 1. Marcar token usado
  await liberModel.marcarTokenCancelacionUsado(token);

  // 2. Cambiar estado
  await liberModel.actualizarEstado(registro.solicitud_id, ESTADOS.CANCELADO_POR_TITULAR);

  // 3. Revocar accesos — eliminar permisos otorgados (opcional según política)
  // En este caso registramos el evento en log pero NO eliminamos la Matriz
  // El titular puede haber querido dejar los permisos para futuro

  await liberModel.registrarLog({
    solicitudId: registro.solicitud_id,
    estadoAnterior: ESTADOS.LIBERADO_EN_CURSO,
    estadoNuevo: ESTADOS.CANCELADO_POR_TITULAR,
    actor: `TITULAR:${registro.titular_id}`,
    detalle: 'Titular canceló el proceso dentro de la ventana de 30 días',
  });

  // 4. Notificar guardianes del cierre por cancelación
  const guardianes = await liberModel.listarGuardianesDeSolicitud(registro.solicitud_id);
  const titular    = await liberModel.obtenerDatosTitular(registro.titular_id);
  for (const g of guardianes) {
    if (g.correo_contacto1 && titular) {
      await emailService.enviarNotificacion(
        g.correo_contacto1,
        `Proceso de liberación cancelado — ${titular.nombre_completo}`,
        emailService.templateGuardianCancelado(g.nombre_contacto, titular.nombre_completo)
      ).catch(() => {});
    }
  }

  return { mensaje: 'Proceso de liberación cancelado correctamente.' };
}

// ─── Cron: marcar LEGADO_LIBERADO al vencer 30 días ──────────
async function procesarVencimientosCancelacion() {
  const solicitudes = await liberModel.listarSolicitudesVencidasSinCancelar();
  for (const s of solicitudes) {
    await liberModel.actualizarEstado(s.id, ESTADOS.LEGADO_LIBERADO);
    await liberModel.registrarLog({
      solicitudId: s.id,
      estadoAnterior: ESTADOS.LIBERADO_EN_CURSO,
      estadoNuevo: ESTADOS.LEGADO_LIBERADO,
      actor: 'CRON',
      detalle: 'Ventana de 30 días vencida sin cancelación. Legado liberado definitivamente.',
    });

    // Notificar guardianes del cierre exitoso
    const guardianes = await liberModel.listarGuardianesDeSolicitud(s.id);
    const titular    = s.titular_id ? await liberModel.obtenerDatosTitular(s.titular_id) : null;
    for (const g of guardianes) {
      if (g.correo_contacto1) {
        await emailService.enviarNotificacion(
          g.correo_contacto1,
          `Proceso de liberación concluido — ${titular?.nombre_completo ?? 'El titular'}`,
          emailService.templateGuardianCierre(g.nombre_contacto, titular?.nombre_completo ?? 'El titular')
        ).catch(() => {});
      }
    }
  }
  if (solicitudes.length > 0) {
    console.log(`[CRON-Liberacion] ${solicitudes.length} solicitud(es) marcadas como LEGADO_LIBERADO`);
  }
}

// ─── Obtener estado para dashboard del titular ────────────────
async function obtenerEstadoActivoTitular(titularId) {
  const solicitud = await liberModel.obtenerSolicitudActivaPorTitular(titularId);
  if (!solicitud) return null;
  const guardianes = await liberModel.listarGuardianesDeSolicitud(solicitud.id);
  return { solicitud, guardianes };
}

module.exports = {
  recibirSolicitud,
  procesarOCR,
  registrarVoto,
  cancelarPorTitular,
  procesarVencimientosCancelacion,
  obtenerEstadoActivoTitular,
};

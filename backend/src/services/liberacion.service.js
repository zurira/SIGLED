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

  // Actualizar contadores en solicitud
  await liberModel.actualizarEstado(guardian.solicitud_id, ESTADOS.VOTACION_EN_CURSO, {
    votosConfirmacion: conteo.confirmados,
    votosRechazo:      conteo.rechazados,
  });

  // Evaluar consenso dinámico
  const totalGuardianes = conteo.confirmados + conteo.rechazados + conteo.pendientes;
  let consensoRequerido = 3;
  if (totalGuardianes <= 3) {
    consensoRequerido = totalGuardianes; // Unanimidad si son 1, 2 o 3
  }

  // Evaluar si es matemáticamente imposible llegar al consenso (Quórum)
  const maxVotosPosibles = conteo.confirmados + conteo.pendientes;

  if (maxVotosPosibles < consensoRequerido) {
    // Ya no se puede alcanzar el consenso
    await liberModel.actualizarEstado(guardian.solicitud_id, ESTADOS.RECHAZADA, {
      votosConfirmacion: conteo.confirmados,
      votosRechazo:      conteo.rechazados,
    });
    await liberModel.registrarLog({
      solicitudId: guardian.solicitud_id, estadoAnterior: ESTADOS.VOTACION_EN_CURSO,
      estadoNuevo: ESTADOS.RECHAZADA, actor: 'SISTEMA',
      detalle: `Rechazada por falta de quórum matemático tras el rechazo de ${guardian.nombre_contacto}`,
    });
    return { resultado: 'RECHAZADA' };
  }

  if (conteo.confirmados >= consensoRequerido) {
    // Consenso alcanzado → liberar y abrir ventana de cancelación en paralelo
    await ejecutarLiberacion(guardian.solicitud_id, solicitud.titular_id);
    return { resultado: 'LIBERADO' };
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
    // Obtener contactos con permisos activos en Matriz
    const [contactos] = await db.query(
      `SELECT DISTINCT c.id, c.nombre_contacto, c.correo_contacto1,
              MAX(m.permiso) AS mejor_permiso
       FROM contactos c
       JOIN matriz_accesos m ON m.contacto_id = c.id
       WHERE c.titular_id = ?
         AND m.permiso IN ('LECTURA','LECTURA_DESCARGA','SOLO_CORREO')
         AND m.documento_id != 0
       GROUP BY c.id, c.nombre_contacto, c.correo_contacto1`,
      [titularId]
    );

    const titular = await liberModel.obtenerDatosTitular(titularId);

    for (const contacto of contactos) {
      if (!contacto.correo_contacto1) continue;

      if (contacto.mejor_permiso === 'SOLO_CORREO') {
        // Solo correo — no activa cuenta, recibe info por email
        await emailService.enviarNotificacion(
          contacto.correo_contacto1,
          `Has recibido acceso al legado de ${titular.nombre_completo}`,
          emailService.templateAccesoContactoCorreo(contacto.nombre_contacto, titular.nombre_completo)
        );
      } else {
        // LECTURA o LECTURA_DESCARGA → generar enlace de activación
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

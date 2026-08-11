const jwt    = require('jsonwebtoken');
const crypto = require('crypto');
const path   = require('path');
const fs     = require('fs');
const db     = require('../config/db');

// ─── Modelos de categoría ─────────────────────────────────────────────────
const identidadModel  = require('../models/identidad.model');
const finanzasModel   = require('../models/finanzas.model');
const bienesModel     = require('../models/bienes.model');
const fiscalModel     = require('../models/fiscal.model');
const previsionModel  = require('../models/prevision.model');
const testamentoModel = require('../models/testamento.model');
const informativosModel = require('../models/informativos.model');
const documentoModel  = require('../models/documento.model');

const JWT_SECRET   = process.env.JWT_SECRET || 'sigled_secret';
const SESION_HORAS = 8;

const handleError = (res, err) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error('[Legado]', err);
  return res.status(500).json({ error: 'Error interno del servidor.' });
};


function verificarTokenAcceso(token) {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (!decoded.contactoId || !decoded.titularId || !decoded.solicitudId) {
      throw { status: 400, message: 'Token de acceso inválido.' };
    }
    return decoded;
  } catch (e) {
    if (e.name === 'TokenExpiredError') {
      throw { status: 410, message: 'El enlace de acceso ha expirado (30 días).' };
    }
    if (e.status) throw e;
    throw { status: 401, message: 'Token de acceso no válido.' };
  }
}

async function verificarSolicitudActiva(solicitudId) {
  const [[sol]] = await db.query(
    `SELECT estado FROM liberacion_solicitudes WHERE id = ?`,
    [solicitudId]
  );
  if (!sol) throw { status: 404, message: 'Solicitud de liberación no encontrada.' };
  if (!['LIBERADO_EN_CURSO', 'LEGADO_LIBERADO'].includes(sol.estado)) {
    throw {
      status: 403,
      message: sol.estado === 'CANCELADO_POR_TITULAR'
        ? 'Este acceso fue cancelado por el titular. Tu legado permanece protegido.'
        : 'El proceso de liberación no está activo.',
    };
  }
  return sol;
}

async function verificarEnlace(req, res) {
  try {
    const decoded = verificarTokenAcceso(req.params.token);
    await verificarSolicitudActiva(decoded.solicitudId);

    // Obtener nombre del titular y del contacto
    const [[titular]] = await db.query(
      'SELECT nombre_completo FROM usuarios WHERE id = ?',
      [decoded.titularId]
    );
    const [[contacto]] = await db.query(
      'SELECT nombre_contacto FROM contactos WHERE id = ?',
      [decoded.contactoId]
    );

    return res.json({
      titular_nombre:   titular?.nombre_completo ?? 'El titular',
      contacto_nombre:  contacto?.nombre_contacto ?? 'Contacto',
      permiso:          decoded.permiso,
      enlace_valido:    true,
    });
  } catch (e) { return handleError(res, e); }
}

// ─── POST /api/legado/:token/verificar-curp ───────────────────
// Valida la CURP del contacto y crea una sesión de 8 horas
async function verificarCurp(req, res) {
  try {
    const { curp } = req.body;
    if (!curp?.trim()) {
      return res.status(400).json({ error: 'La CURP es obligatoria.' });
    }

    const decoded = verificarTokenAcceso(req.params.token);
    await verificarSolicitudActiva(decoded.solicitudId);

    // Verificar CURP del contacto
    const [[contacto]] = await db.query(
      `SELECT id, nombre_contacto, curp_rfc FROM contactos WHERE id = ?`,
      [decoded.contactoId]
    );

    if (!contacto) {
      throw { status: 404, message: 'Contacto no encontrado.' };
    }

    const curpIngresada   = curp.trim().toUpperCase(); // mantenido por compatibilidad
    const curpRegistrada  = (contacto.curp_rfc || '').trim().toUpperCase();

    if (!curpRegistrada) {
      throw { status: 400, message: 'Este contacto no tiene CURP o RFC registrado. Contacta al administrador.' };
    }

    const valorIngresado = curp.trim().toUpperCase();

    if (valorIngresado !== curpRegistrada) {
      return res.status(401).json({ error: 'CURP o RFC incorrecto. Verifica e intenta de nuevo.' });
    }

    // Crear session_token único
    const sessionToken = crypto.randomBytes(48).toString('hex');
    const expiraEn     = new Date(Date.now() + SESION_HORAS * 60 * 60 * 1000);
    const ip           = req.ip || req.socket?.remoteAddress || null;

    await db.query(
      `INSERT INTO legado_sesiones
         (token_acceso, contacto_id, titular_id, solicitud_id, permiso, session_token, ip_acceso, expira_en)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.params.token,
        decoded.contactoId,
        decoded.titularId,
        decoded.solicitudId,
        decoded.permiso,
        sessionToken,
        ip,
        expiraEn,
      ]
    );

    // Registrar acceso en log de auditoría
    await db.query(
      `INSERT INTO liberacion_log (solicitud_id, estado_anterior, estado_nuevo, actor, detalle)
       VALUES (?, ?, ?, ?, ?)`,
      [
        decoded.solicitudId,
        null,
        'ACCESO_CONTACTO',
        `CONTACTO:${contacto.nombre_contacto}`,
        `Sesión iniciada desde IP ${ip}. Permiso: ${decoded.permiso}`,
      ]
    );

    return res.json({
      session_token:   sessionToken,
      expira_en:       expiraEn.toISOString(),
      permiso:         decoded.permiso,
      horas_sesion:    SESION_HORAS,
    });
  } catch (e) { return handleError(res, e); }
}


async function obtenerDocumentos(req, res) {
  try {
    const sessionToken = req.headers['x-session-token'];
    if (!sessionToken) {
      return res.status(401).json({ error: 'Sesión no iniciada. Verifica tu CURP primero.' });
    }

    // Verificar sesión activa
    const [[sesion]] = await db.query(
      `SELECT * FROM legado_sesiones
       WHERE session_token = ? AND expira_en > NOW()
       ORDER BY creado_en DESC LIMIT 1`,
      [sessionToken]
    );

    if (!sesion) {
      return res.status(401).json({
        error: 'Sesión expirada. Vuelve al enlace e ingresa tu CURP para renovar el acceso.',
        sesion_expirada: true,
      });
    }

    // Re-verificar que la solicitud sigue activa (titular pudo cancelar)
    await verificarSolicitudActiva(sesion.solicitud_id);

    // Obtener documentos asignados via Matriz de Accesos
    // Primero los documentos únicos con más metadata
    const [documentos] = await db.query(
      `SELECT DISTINCT
         d.id, d.titulo, d.estado_documento, d.creado_en,
         c.nombre AS categoria,
         m.permiso AS permiso_individual
       FROM matriz_accesos m
       JOIN documentos d ON d.id = m.documento_id
       JOIN categorias c ON c.id = d.categoria_id
       WHERE m.contacto_id = ?
         AND m.documento_id != 0
         AND m.permiso IN ('LECTURA','LECTURA_DESCARGA')
         AND d.usuario_id = ?
       ORDER BY c.nombre, d.titulo`,
      [sesion.contacto_id, sesion.titular_id]
    );

    // Luego los archivos de cada documento
    const documentosConArchivos = await Promise.all(documentos.map(async (doc) => {
      const [archivos] = await db.query(
        `SELECT id, nombre_archivo, ruta_almacenamiento, tipo_mime
         FROM archivos
         WHERE documento_id = ?
         ORDER BY id ASC`,
        [doc.id]
      );
      return { ...doc, archivos };
    }));

    // Obtener recuerdos asignados
    const [recuerdos] = await db.query(
      `SELECT r.id, r.titulo, r.estado
       FROM matriz_accesos m
       JOIN recuerdos r ON r.id = m.recuerdo_id
       WHERE m.contacto_id = ?
         AND m.recuerdo_id != 0
         AND m.permiso IN ('LECTURA','LECTURA_DESCARGA')
         AND r.usuario_id = ?`,
      [sesion.contacto_id, sesion.titular_id]
    );

    // Obtener nombre del titular para mostrar en la interfaz
    const [[titular]] = await db.query(
      'SELECT nombre_completo FROM usuarios WHERE id = ?',
      [sesion.titular_id]
    );

    return res.json({
      titular_nombre: titular?.nombre_completo ?? 'El titular',
      permiso:        sesion.permiso,
      sesion_expira:  sesion.expira_en,
      documentos:     documentosConArchivos,
      recuerdos:      recuerdos,
    });
  } catch (e) { return handleError(res, e); }
}

// ─── Verificar sesión de invitado (helper interno) ────────────────────────
async function verificarSesionInvitado(sessionToken) {
  if (!sessionToken) {
    throw { status: 401, message: 'Sesión no iniciada. Verifica tu CURP primero.' };
  }
  const [[sesion]] = await db.query(
    `SELECT * FROM legado_sesiones
     WHERE session_token = ? AND expira_en > NOW()
     ORDER BY creado_en DESC LIMIT 1`,
    [sessionToken]
  );
  if (!sesion) {
    throw { status: 401, message: 'Sesión expirada. Vuelve al enlace e ingresa tu CURP para renovar el acceso.', sesion_expirada: true };
  }
  await verificarSolicitudActiva(sesion.solicitud_id);
  return sesion;
}

// ─── GET /api/legado/:token/documentos/:docId/detalle ─────────────────────
// Devuelve los datos completos del documento según su categoría,
// validando que esté en la Matriz de Accesos del invitado.
async function obtenerDetalleDocumento(req, res) {
  try {
    const sessionToken = req.headers['x-session-token'];
    const docId = parseInt(req.params.docId, 10);
    if (!docId) return res.status(400).json({ error: 'ID de documento inválido.' });

    const sesion = await verificarSesionInvitado(sessionToken);

    // Verificar que el documento está en la Matriz de Accesos del contacto
    const [[acceso]] = await db.query(
      `SELECT m.permiso
       FROM matriz_accesos m
       JOIN documentos d ON d.id = m.documento_id
       WHERE m.contacto_id = ? AND m.documento_id = ?
         AND m.permiso IN ('LECTURA','LECTURA_DESCARGA')
         AND d.usuario_id = ?
       LIMIT 1`,
      [sesion.contacto_id, docId, sesion.titular_id]
    );
    if (!acceso) {
      return res.status(403).json({ error: 'No tienes acceso a este documento.' });
    }

    // Permiso efectivo = el más restrictivo entre sesión y documento individual
    const permisoEfectivo = (sesion.permiso === 'LECTURA_DESCARGA' && acceso.permiso === 'LECTURA_DESCARGA')
      ? 'LECTURA_DESCARGA'
      : 'LECTURA';

    // Obtener categoría del documento
    const [[docBase]] = await db.query(
      `SELECT d.id, d.titulo, d.descripcion, d.estado_documento,
              c.nombre AS categoria
       FROM documentos d
       JOIN categorias c ON c.id = d.categoria_id
       WHERE d.id = ?`,
      [docId]
    );
    if (!docBase) return res.status(404).json({ error: 'Documento no encontrado.' });

    const cat = docBase.categoria?.toUpperCase();
    let detalle = { categoria: cat, titulo: docBase.titulo, permiso: permisoEfectivo };

    // ── Extraer datos específicos por categoría ──────────────────────────
    if (cat === 'IDENTIDAD') {
      const [[identidad]] = await db.query(
        `SELECT i.id, i.nombre_padre, i.nombre_madre
         FROM identidad i WHERE i.documento_id = ?`, [docId]
      );
      if (identidad) {
        const [archivos] = await db.query(
          `SELECT ia.id, ia.tipo_documento_id, ia.curp_texto,
                  ia.ruta_almacenamiento, ia.nombre_archivo, ia.fecha_vencimiento,
                  tdi.nombre AS tipo_nombre
           FROM identidad_archivos ia
           JOIN tipos_documento_identidad tdi ON tdi.id = ia.tipo_documento_id
           WHERE ia.identidad_id = ?`,
          [identidad.id]
        );
        detalle = {
          ...detalle,
          tipo: 'IDENTIDAD',
          expedienteTitulo: docBase.titulo,
          nombrePadre: identidad.nombre_padre,
          nombreMadre: identidad.nombre_madre,
          documentos: archivos,
        };
      }

    } else if (cat === 'FINANZAS') {
      const finanza = await finanzasModel.obtenerFinanza(docId);
      if (finanza) {
        const beneficiarios = await finanzasModel.listarBeneficiarios(finanza.id);
        const inversiones   = await finanzasModel.listarInversiones(finanza.id);
        const archivos      = await finanzasModel.listarArchivos(finanza.id);
        detalle = {
          ...detalle,
          tipo: 'FINANZAS',
          cuentaDetalle: { finanza, beneficiarios, inversiones, archivos },
        };
      }

    } else if (cat === 'BIENES') {
      const bien = await bienesModel.obtenerBienPorDocumento(docId);
      if (bien) {
        const archivos = await documentoModel.listarArchivos(docId);
        const recibos  = await bienesModel.listarRecibos(bien.id, bien.tipo_bien);
        detalle = {
          ...detalle,
          tipo: 'BIENES',
          bienDetalle: { ...bien, archivos, recibos },
        };
      }

    } else if (cat === 'FISCAL') {
      const fiscal = await fiscalModel.obtenerFiscal(docId);
      if (fiscal) {
        const archivos = await documentoModel.listarArchivos(docId);
        detalle = {
          ...detalle,
          tipo: 'FISCAL',
          fiscalDetalle: { ...fiscal, archivos },
        };
      }

    } else if (cat === 'PREVISION') {
      // Intentar seguro primero, luego AFORE
      const seguro = await previsionModel.obtenerSeguro(docId);
      if (seguro) {
        const beneficiarios = await previsionModel.listarBeneficiariosSeguro(seguro.id);
        const archivos      = await documentoModel.listarArchivos(docId);
        detalle = {
          ...detalle,
          tipo: 'PREVISION',
          previsionDetalle: { ...seguro, beneficiarios, archivos },
        };
      } else {
        const afore = await previsionModel.obtenerAfore(docId);
        if (afore) {
          const archivos = await documentoModel.listarArchivos(docId);
          detalle = {
            ...detalle,
            tipo: 'PREVISION',
            previsionDetalle: { ...afore, archivos },
          };
        }
      }

    } else if (cat === 'TESTAMENTO') {
      const testamento = await testamentoModel.obtenerTestamento(docId);
      if (testamento) {
        const herederos = await testamentoModel.listarHerederos(testamento.id);
        const albaceas  = await testamentoModel.listarAlbaceas(testamento.id);
        const archivos  = await documentoModel.listarArchivos(docId);
        detalle = {
          ...detalle,
          tipo: 'TESTAMENTO',
          testamentoDetalle: { testamento, herederos, albaceas, archivos },
        };
      }

    } else if (cat === 'INFORMATIVOS') {
      const informativo = await informativosModel.obtenerInformativo(docId);
      if (informativo) {
        const archivos = await documentoModel.listarArchivos(docId);
        detalle = {
          ...detalle,
          tipo: 'INFORMATIVOS',
          informativoDetalle: { ...informativo, archivos },
        };
      }

    } else {
      // Categoría genérica: solo archivos adjuntos
      const archivos = await documentoModel.listarArchivos(docId);
      detalle = { ...detalle, tipo: 'GENERICO', archivos };
    }

    return res.json(detalle);
  } catch (e) { return handleError(res, e); }
}

// ─── GET /api/legado/:token/archivos/:filename ────────────────────────────
// Proxy seguro de archivos para invitados. Valida sesión y que el archivo
// pertenezca a un documento al que el contacto tiene acceso.
async function servirArchivoLegado(req, res) {
  try {
    const sessionToken = req.headers['x-session-token'];
    const { filename } = req.params;

    if (!filename) return res.status(400).json({ error: 'Nombre de archivo inválido.' });

    const sesion = await verificarSesionInvitado(sessionToken);

    const rutaBuscada1 = `/api/uploads/${filename}`;
    const rutaBuscada2 = `/uploads/${filename}`;

    // Verificar que el archivo pertenece a un documento con acceso en la Matriz
    const [[archivoAcceso]] = await db.query(
      `SELECT a.ruta_almacenamiento
       FROM archivos a
       JOIN documentos d ON d.id = a.documento_id
       JOIN matriz_accesos m ON m.documento_id = d.id
       WHERE (a.ruta_almacenamiento = ? OR a.ruta_almacenamiento = ?)
         AND m.contacto_id = ?
         AND m.permiso IN ('LECTURA','LECTURA_DESCARGA')
         AND d.usuario_id = ?
       LIMIT 1`,
      [rutaBuscada1, rutaBuscada2, sesion.contacto_id, sesion.titular_id]
    );

    // Si no está en archivos genéricos, buscar en identidad_archivos
    let rutaArchivo = archivoAcceso?.ruta_almacenamiento;

    if (!rutaArchivo) {
      const [[identArchivo]] = await db.query(
        `SELECT ia.ruta_almacenamiento
         FROM identidad_archivos ia
         JOIN identidad i ON i.id = ia.identidad_id
         JOIN documentos d ON d.id = i.documento_id
         JOIN matriz_accesos m ON m.documento_id = d.id
         WHERE (ia.ruta_almacenamiento = ? OR ia.ruta_almacenamiento = ?)
           AND m.contacto_id = ?
           AND m.permiso IN ('LECTURA','LECTURA_DESCARGA')
           AND d.usuario_id = ?
         LIMIT 1`,
        [rutaBuscada1, rutaBuscada2, sesion.contacto_id, sesion.titular_id]
      );
      rutaArchivo = identArchivo?.ruta_almacenamiento;
    }

    // Buscar en finanzas_archivos si aún no encontrado
    if (!rutaArchivo) {
      const [[finArchivo]] = await db.query(
        `SELECT fa.ruta_almacenamiento
         FROM finanzas_archivos fa
         JOIN finanzas f ON f.id = fa.finanza_id
         JOIN documentos d ON d.id = f.documento_id
         JOIN matriz_accesos m ON m.documento_id = d.id
         WHERE (fa.ruta_almacenamiento = ? OR fa.ruta_almacenamiento = ?)
           AND m.contacto_id = ?
           AND m.permiso IN ('LECTURA','LECTURA_DESCARGA')
           AND d.usuario_id = ?
         LIMIT 1`,
        [rutaBuscada1, rutaBuscada2, sesion.contacto_id, sesion.titular_id]
      );
      rutaArchivo = finArchivo?.ruta_almacenamiento;
    }

    if (!rutaArchivo) {
      return res.status(403).json({ error: 'No tienes permiso para acceder a este archivo.' });
    }

    // Servir el archivo físico
    const nombreLimpio = path.basename(rutaArchivo);
    const rutaAbsoluta = path.join(__dirname, '..', '..', 'uploads', nombreLimpio);

    if (!fs.existsSync(rutaAbsoluta)) {
      return res.status(404).json({ error: 'Archivo no encontrado en el servidor.' });
    }

    return res.sendFile(rutaAbsoluta);
  } catch (e) { return handleError(res, e); }
}

module.exports = { verificarEnlace, verificarCurp, obtenerDocumentos, obtenerDetalleDocumento, servirArchivoLegado };

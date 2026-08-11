const liberacionService = require('../services/liberacion.service');
const liberacionModel   = require('../models/liberacion.model');

const handleError = (res, err) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error('[Liberacion]', err);
  return res.status(500).json({ error: 'Error interno del servidor.' });
};

// Regex oficial de CURP mexicana (18 caracteres)
const CURP_REGEX = /^[A-Z]{1}[AEIOU]{1}[A-Z]{2}[0-9]{2}(0[1-9]|1[0-2])(0[1-9]|1[0-9]|2[0-9]|3[0-1])[HM]{1}(AS|BC|BS|CC|CS|CH|CL|CM|DF|DG|GT|GR|HG|JC|MC|MN|MS|NT|NL|OC|PL|QT|QR|SP|SL|SR|TC|TS|TL|VZ|YN|ZS|NE)[B-DF-HJ-NP-TV-Z]{3}[0-9A-Z]{1}[0-9]{1}$/;

// ── POST /api/liberacion/solicitar  (público, sin auth) ───────
async function solicitar(req, res) {
  try {
    const {
      nombre_solicitante, curp_solicitante, correo_solicitante,
      nombre_titular_fallecido, curp_titular_fallecido,
    } = req.body;

    // Validar campos obligatorios
    if (!nombre_solicitante || !curp_solicitante || !correo_solicitante ||
        !nombre_titular_fallecido || !curp_titular_fallecido) {
      return res.status(400).json({ error: 'Todos los campos obligatorios deben completarse.' });
    }

    // Validar formato de CURP
    const curpSol = curp_solicitante.trim().toUpperCase();
    const curpTit = curp_titular_fallecido.trim().toUpperCase();
    if (!CURP_REGEX.test(curpSol)) {
      return res.status(400).json({ error: 'El formato de la CURP del solicitante no es válido.' });
    }
    if (!CURP_REGEX.test(curpTit)) {
      return res.status(400).json({ error: 'El formato de la CURP del titular fallecido no es válido.' });
    }

    if (!req.files?.ine?.[0] || !req.files?.acta?.[0]) {
      return res.status(400).json({ error: 'Debes adjuntar el INE y el acta de defunción.' });
    }

    await liberacionService.recibirSolicitud({
      nombreSolicitante:       nombre_solicitante.trim(),
      curpSolicitante:         curpSol,
      correoSolicitante:       correo_solicitante.trim().toLowerCase(),
      nombreTitularFallecido:  nombre_titular_fallecido.trim(),
      curpTitularFallecido:    curpTit,
      archivoIne:              req.files.ine[0],
      archivoActa:             req.files.acta[0],
    });

    // Respuesta genérica — no revelar si el CURP existe o no
    return res.json({
      mensaje: 'Tu solicitud ha sido recibida. La información será validada y, en caso de proceder, se dará continuidad al proceso correspondiente.',
    });
  } catch (e) { return handleError(res, e); }
}

// ── GET /api/liberacion/guardian/:token  (sin auth clásico) ───
async function obtenerInfoGuardian(req, res) {
  try {
    const guardian = await liberacionModel.obtenerGuardianPorToken(req.params.token);
    if (!guardian) return res.status(404).json({ error: 'Enlace no válido o expirado.' });
    if (guardian.token_usado) return res.status(409).json({ error: 'Ya emitiste tu voto.' });

    return res.json({
      nombre_guardian:          guardian.nombre_contacto,
      nombre_titular:           guardian.nombre_titular_fallecido,
      hay_discrepancia:         guardian.resultado_ocr === 'DISCREPANCIA', // bool limpio, sin exponer estado técnico OCR
      estado_solicitud:         guardian.estado_solicitud,
      ya_voto:                  guardian.voto !== 'PENDIENTE',
      voto_emitido:             guardian.voto,
    });
  } catch (e) { return handleError(res, e); }
}

// ── POST /api/liberacion/guardian/:token/votar  ───────────────
async function votar(req, res) {
  try {
    const { voto, comentario } = req.body;

    if (!voto || !['CONFIRMAR', 'RECHAZAR'].includes(voto)) {
      return res.status(400).json({ error: 'El voto debe ser CONFIRMAR o RECHAZAR.' });
    }
    if (!req.file) {
      return res.status(400).json({
        error: 'Debes adjuntar una captura de tu verificación para continuar.',
      });
    }

    const resultado = await liberacionService.registrarVoto({
      token:            req.params.token,
      voto,
      archivoEvidencia: req.file,
      comentario:       comentario?.trim(),
    });

    return res.json({ mensaje: 'Tu voto ha sido registrado correctamente.', ...resultado });
  } catch (e) { return handleError(res, e); }
}

// ── GET /api/liberacion/cancelar/:token  (sin auth — titular) ─
async function cancelar(req, res) {
  try {
    const resultado = await liberacionService.cancelarPorTitular(req.params.token);
    return res.json(resultado);
  } catch (e) { return handleError(res, e); }
}

// ── GET /api/liberacion/acceso/:token  (sin auth — contacto desde email) ─
async function verificarAcceso(req, res) {
  try {
    const jwt = require('jsonwebtoken');
    let decoded;
    try {
      decoded = jwt.verify(req.params.token, process.env.JWT_SECRET || 'sigled_secret');
    } catch {
      return res.status(401).json({ error: 'Enlace no válido o expirado.' });
    }

    if (!decoded.contactoId || !decoded.titularId) {
      return res.status(400).json({ error: 'Token de acceso inválido.' });
    }

    // Obtener nombre del titular
    const db = require('../config/db');
    const [[titular]] = await db.query(
      'SELECT nombre_completo FROM usuarios WHERE id = ?', [decoded.titularId]
    );

    return res.json({
      contactoId:     decoded.contactoId,
      titularId:      decoded.titularId,
      titular_nombre: titular?.nombre_completo ?? 'El titular',
      permiso:        decoded.permiso,
    });
  } catch (e) { return handleError(res, e); }
}

// ── GET /api/liberacion/estado  (privado — titular autenticado) ─
async function obtenerEstado(req, res) {
  try {
    const datos = await liberacionService.obtenerEstadoActivoTitular(req.usuario.id);
    return res.json(datos ?? { activo: false });
  } catch (e) { return handleError(res, e); }
}

// ── GET /api/liberacion/token-cancelacion  (privado — titular autenticado) ─
// Devuelve el token de cancelación activo para que el frontend pueda cancelar
async function obtenerTokenCancelacion(req, res) {
  try {
    const db = require('../config/db');
    const jwt = require('jsonwebtoken');
    const liberModel = require('../models/liberacion.model');
    const JWT_SECRET = process.env.JWT_SECRET || 'sigled_secret';

    // 1. Buscar si hay una solicitud activa (no cancelada ni liberada definitivamente)
    const [[solicitud]] = await db.query(
      `SELECT id, estado FROM liberacion_solicitudes 
       WHERE titular_id = ? AND estado NOT IN ('RECHAZADA', 'LEGADO_LIBERADO', 'CANCELADO_POR_TITULAR')
       ORDER BY creado_en DESC LIMIT 1`,
      [req.usuario.id]
    );

    if (!solicitud) {
      return res.status(200).json({ error: 'La liberación ya fue detenida o no está activa.', sinProceso: true });
    }

    // 2. Buscar si ya existe un token válido para esta solicitud
    const [[row]] = await db.query(
      `SELECT token FROM liberacion_tokens_cancelacion 
       WHERE solicitud_id = ? AND usado = 0 AND expira_en > NOW()
       ORDER BY id DESC LIMIT 1`,
      [solicitud.id]
    );

    if (row) {
      return res.json({ token: row.token });
    }

    // 3. Si no hay token pero la solicitud está activa, generamos uno on the fly
    const tokenCancelacion = jwt.sign({ cancelarSolicitud: solicitud.id }, JWT_SECRET, { expiresIn: '30d' });
    await liberModel.crearTokenCancelacion({ solicitudId: solicitud.id, token: tokenCancelacion });
    
    return res.json({ token: tokenCancelacion });
  } catch (e) {
    return handleError(res, e);
  }
}

// ── POST /api/liberacion/reintentar/:solicitudId  (solo dev) ─────
async function reintentarOCR(req, res) {
  try {
    const { solicitudId } = req.params;
    const liberModel = require('../models/liberacion.model');
    const db         = require('../config/db');

    const solicitud = await liberModel.obtenerSolicitud(solicitudId);
    if (!solicitud)           return res.status(404).json({ error: 'Solicitud no encontrada.' });
    if (!solicitud.titular_id) return res.status(400).json({ error: 'Solicitud sin titular_id.' });
    if (solicitud.estado !== 'RECIBIDA')
      return res.status(400).json({ error: `Estado actual: ${solicitud.estado}. Solo desde RECIBIDA.` });

    const [[titular]] = await db.query(
      'SELECT id, nombre_completo, correo, curp FROM usuarios WHERE id = ?',
      [solicitud.titular_id]
    );

    liberacionService.procesarOCR({
      solicitudId: Number(solicitudId),
      rutaActaCif: solicitud.ruta_acta_cifrada,
      titular,
    }).catch(err => console.error('[Reintento OCR]', err.message));

    return res.json({ mensaje: 'OCR iniciado en background. Recarga el panel admin en unos segundos.' });
  } catch (e) { return handleError(res, e); }
}

module.exports = { solicitar, obtenerInfoGuardian, votar, cancelar, obtenerEstado, reintentarOCR, verificarAcceso, obtenerTokenCancelacion };

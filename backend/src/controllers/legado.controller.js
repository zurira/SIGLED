const jwt    = require('jsonwebtoken');
const crypto = require('crypto');
const db     = require('../config/db');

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

    const curpIngresada = curp.trim().toUpperCase();
    const curpRegistrada = (contacto.curp_rfc || '').trim().toUpperCase();

    if (!curpRegistrada) {
      throw { status: 400, message: 'Este contacto no tiene CURP registrada. Contacta al administrador.' };
    }

    if (curpIngresada !== curpRegistrada) {
      return res.status(401).json({ error: 'CURP incorrecta. Verifica e intenta de nuevo.' });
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
    // Primero los documentos únicos
    const [documentos] = await db.query(
      `SELECT DISTINCT
         d.id, d.titulo, d.estado_documento, d.creado_en,
         c.nombre AS categoria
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

module.exports = { verificarEnlace, verificarCurp, obtenerDocumentos };

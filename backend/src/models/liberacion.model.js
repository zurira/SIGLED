const db = require('../config/db');

// ─── Estados posibles
const ESTADOS = {
  RECIBIDA:               'RECIBIDA',
  PENDIENTE_OCR:          'PENDIENTE_OCR',
  PENDIENTE_GUARDIANES:   'PENDIENTE_GUARDIANES',
  DISCREPANCIA_DETECTADA: 'DISCREPANCIA_DETECTADA',
  VOTACION_EN_CURSO:      'VOTACION_EN_CURSO',
  RECHAZADA:              'RECHAZADA',
  LIBERADO_EN_CURSO:      'LIBERADO_EN_CURSO',
  LEGADO_LIBERADO:        'LEGADO_LIBERADO',
  CANCELADO_POR_TITULAR:  'CANCELADO_POR_TITULAR',
};

const VOTOS = { CONFIRMADO: 'CONFIRMADO', RECHAZADO: 'RECHAZADO', PENDIENTE: 'PENDIENTE' };
const OCR   = { COINCIDE: 'COINCIDE', DISCREPANCIA: 'DISCREPANCIA', NO_LEGIBLE: 'NO_LEGIBLE', PENDIENTE: 'PENDIENTE' };

// ─── liberacion_solicitudes

async function crearSolicitud({ titularId, curpBuscada, nombreSolicitante, curpSolicitante,
  correoSolicitante, nombreTitularFallecido, rutaIneCifrada, rutaActaCifrada }) {
  const [r] = await db.query(
    `INSERT INTO liberacion_solicitudes
       (titular_id, curp_buscada, nombre_solicitante, curp_solicitante,
        correo_solicitante, nombre_titular_fallecido,
        ruta_ine_cifrada, ruta_acta_cifrada, estado)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [titularId ?? null, curpBuscada, nombreSolicitante, curpSolicitante,
     correoSolicitante, nombreTitularFallecido, rutaIneCifrada, rutaActaCifrada, ESTADOS.RECIBIDA]
  );
  return r.insertId;
}

async function obtenerSolicitud(id) {
  const [[row]] = await db.query(
    'SELECT * FROM liberacion_solicitudes WHERE id = ?', [id]
  );
  return row ?? null;
}

async function obtenerSolicitudActivaPorTitular(titularId) {
  const [[row]] = await db.query(
    `SELECT * FROM liberacion_solicitudes
     WHERE titular_id = ?
       AND estado NOT IN ('RECHAZADA','LEGADO_LIBERADO','CANCELADO_POR_TITULAR')
     ORDER BY creado_en DESC LIMIT 1`,
    [titularId]
  );
  return row ?? null;
}

async function actualizarEstado(id, estado, extras = {}) {
  const sets   = ['estado = ?'];
  const values = [estado];
  if (extras.resultadoOcr)          { sets.push('resultado_ocr = ?');           values.push(extras.resultadoOcr); }
  if (extras.votosConfirmacion != null) { sets.push('votos_confirmacion = ?');  values.push(extras.votosConfirmacion); }
  if (extras.votosRechazo != null)  { sets.push('votos_rechazo = ?');           values.push(extras.votosRechazo); }
  if (extras.fechaLiberacion)       { sets.push('fecha_liberacion = NOW()'); }
  if (extras.fechaLimiteCancelacion){ sets.push('fecha_limite_cancelacion = DATE_ADD(NOW(), INTERVAL 30 DAY)'); }
  values.push(id);
  await db.query(`UPDATE liberacion_solicitudes SET ${sets.join(', ')} WHERE id = ?`, values);
}

// ─── liberacion_guardianes

async function insertarGuardian({ solicitudId, contactoId, token }) {
  const [r] = await db.query(
    `INSERT INTO liberacion_guardianes (solicitud_id, contacto_id, token)
     VALUES (?, ?, ?)`,
    [solicitudId, contactoId, token]
  );
  return r.insertId;
}

async function obtenerGuardianPorToken(token) {
  const [[row]] = await db.query(
    `SELECT lg.*, c.nombre_contacto, c.correo_contacto1,
            ls.titular_id, ls.nombre_titular_fallecido, ls.resultado_ocr, ls.estado AS estado_solicitud
     FROM liberacion_guardianes lg
     JOIN contactos c ON c.id = lg.contacto_id
     JOIN liberacion_solicitudes ls ON ls.id = lg.solicitud_id
     WHERE lg.token = ?`,
    [token]
  );
  return row ?? null;
}

async function obtenerGuardianPorContactoYSolicitud(solicitudId, contactoId) {
  const [[row]] = await db.query(
    'SELECT * FROM liberacion_guardianes WHERE solicitud_id = ? AND contacto_id = ?',
    [solicitudId, contactoId]
  );
  return row ?? null;
}

async function listarGuardianesDeSolicitud(solicitudId) {
  const [rows] = await db.query(
    `SELECT lg.*, c.nombre_contacto, c.correo_contacto1
     FROM liberacion_guardianes lg
     JOIN contactos c ON c.id = lg.contacto_id
     WHERE lg.solicitud_id = ?`,
    [solicitudId]
  );
  return rows;
}

async function registrarVoto({ guardianId, voto, rutaEvidencia, comentario }) {
  await db.query(
    `UPDATE liberacion_guardianes
     SET voto = ?, ruta_evidencia = ?, comentario = ?,
         token_usado = 1, votado_en = NOW()
     WHERE id = ?`,
    [voto, rutaEvidencia ?? null, comentario ?? null, guardianId]
  );
}

async function contarVotos(solicitudId) {
  const [[row]] = await db.query(
    `SELECT
       SUM(voto = 'CONFIRMADO') AS confirmados,
       SUM(voto = 'RECHAZADO')  AS rechazados,
       SUM(voto = 'PENDIENTE')  AS pendientes
     FROM liberacion_guardianes WHERE solicitud_id = ?`,
    [solicitudId]
  );
  return {
    confirmados: Number(row.confirmados ?? 0),
    rechazados:  Number(row.rechazados  ?? 0),
    pendientes:  Number(row.pendientes  ?? 0),
  };
}

// ─── liberacion_tokens_cancelacion

async function crearTokenCancelacion({ solicitudId, token }) {
  // Marcar cualquier token anterior como usado antes de crear uno nuevo
  await db.query(
    `UPDATE liberacion_tokens_cancelacion SET usado = 1 WHERE solicitud_id = ? AND usado = 0`,
    [solicitudId]
  );
  await db.query(
    `INSERT INTO liberacion_tokens_cancelacion (solicitud_id, token, expira_en)
     VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 DAY))`,
    [solicitudId, token]
  );
}

async function obtenerTokenCancelacion(token) {
  const [[row]] = await db.query(
    `SELECT tc.*, ls.titular_id, ls.estado AS estado_solicitud
     FROM liberacion_tokens_cancelacion tc
     JOIN liberacion_solicitudes ls ON ls.id = tc.solicitud_id
     WHERE tc.token = ?`,
    [token]
  );
  return row ?? null;
}

async function marcarTokenCancelacionUsado(token) {
  await db.query(
    'UPDATE liberacion_tokens_cancelacion SET usado = 1 WHERE token = ?',
    [token]
  );
}

// Solicitudes con ventana de cancelación vencida y aún en LIBERADO_EN_CURSO
async function listarSolicitudesVencidasSinCancelar() {
  const [rows] = await db.query(
    `SELECT ls.*
     FROM liberacion_solicitudes ls
     JOIN liberacion_tokens_cancelacion tc ON tc.solicitud_id = ls.id
     WHERE ls.estado = 'LIBERADO_EN_CURSO'
       AND tc.usado = 0
       AND tc.expira_en < NOW()`
  );
  return rows;
}

// ─── liberacion_log

async function registrarLog({ solicitudId, estadoAnterior, estadoNuevo, actor, detalle }) {
  await db.query(
    `INSERT INTO liberacion_log (solicitud_id, estado_anterior, estado_nuevo, actor, detalle)
     VALUES (?, ?, ?, ?, ?)`,
    [solicitudId, estadoAnterior ?? null, estadoNuevo, actor ?? 'SISTEMA', detalle ?? null]
  );
}

// ─── Selección de guardianes (top 5 por puntaje en Matriz) ───

async function seleccionarGuardianes(titularId) {
  const [rows] = await db.query(
    `SELECT c.id AS contacto_id, c.nombre_contacto, c.correo_contacto1,
            SUM(CASE m.permiso
                  WHEN 'LECTURA_DESCARGA' THEN 2
                  WHEN 'LECTURA'          THEN 1
                  ELSE 0
                END) AS puntaje
     FROM contactos c
     LEFT JOIN matriz_accesos m ON m.contacto_id = c.id AND m.documento_id != 0
     WHERE c.titular_id = ?
     GROUP BY c.id, c.nombre_contacto, c.correo_contacto1
     ORDER BY puntaje DESC, c.id ASC
     LIMIT 5`,
    [titularId]
  );
  return rows;
}

// ─── Datos del titular para emails

async function obtenerDatosTitular(titularId) {
  const [[row]] = await db.query(
    'SELECT id, nombre_completo, correo, curp FROM usuarios WHERE id = ?',
    [titularId]
  );
  return row ?? null;
}

module.exports = {
  ESTADOS, VOTOS, OCR,
  crearSolicitud, obtenerSolicitud, obtenerSolicitudActivaPorTitular, actualizarEstado,
  insertarGuardian, obtenerGuardianPorToken, obtenerGuardianPorContactoYSolicitud,
  listarGuardianesDeSolicitud, registrarVoto, contarVotos,
  crearTokenCancelacion, obtenerTokenCancelacion, marcarTokenCancelacionUsado,
  listarSolicitudesVencidasSinCancelar,
  registrarLog,
  seleccionarGuardianes, obtenerDatosTitular,
};

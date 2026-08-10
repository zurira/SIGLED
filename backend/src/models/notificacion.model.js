const db = require('../config/db');

const TIPOS = {
  VENCIMIENTO:            1,  // CICLO_VIDA_VENCIMIENTO
  ERROR_ARCHIVO:          2,
  EVENTO_SISTEMA:         3,
  LIBERACION:             4,
  ACCESO_FALLIDO:         5,
  RECORDATORIO_CONTACTO:  6,
  RESUMEN_MENSUAL:        7,
  SISTEMA:                8,
};


async function crear({ usuarioId, tipoId, titulo, mensaje, referenciaId = null, referenciaTipo = null }) {
  const [result] = await db.query(
    `INSERT INTO notificaciones
       (usuario_id, tipo_notificacion_id, titulo, mensaje, referencia_id, referencia_tipo)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [usuarioId, tipoId, titulo, mensaje, referenciaId, referenciaTipo]
  );
  return result.insertId;
}

async function listarPorUsuario(usuarioId, { soloNoLeidas = false, limite = 50 } = {}) {
  const filtroLeida = soloNoLeidas ? 'AND n.leida = 0' : '';
  const [rows] = await db.query(
    `SELECT n.id, n.titulo, n.mensaje, n.leida,
            n.referencia_id, n.referencia_tipo, n.fecha_emision,
            t.nombre AS tipo
     FROM notificaciones n
     JOIN tipos_notificacion t ON t.id = n.tipo_notificacion_id
     WHERE n.usuario_id = ? ${filtroLeida}
     ORDER BY n.fecha_emision DESC
     LIMIT ?`,
    [usuarioId, limite]
  );
  return rows;
}

async function contarNoLeidas(usuarioId) {
  const [[row]] = await db.query(
    `SELECT COUNT(*) AS total
     FROM notificaciones
     WHERE usuario_id = ? AND leida = 0`,
    [usuarioId]
  );
  return row.total;
}

async function marcarLeida(id, usuarioId) {
  const [result] = await db.query(
    `UPDATE notificaciones SET leida = 1
     WHERE id = ? AND usuario_id = ?`,
    [id, usuarioId]
  );
  return result.affectedRows > 0;
}

async function marcarTodasLeidas(usuarioId) {
  const [result] = await db.query(
    `UPDATE notificaciones SET leida = 1
     WHERE usuario_id = ? AND leida = 0`,
    [usuarioId]
  );
  return result.affectedRows;
}

async function eliminar(id, usuarioId) {
  const [result] = await db.query(
    `DELETE FROM notificaciones WHERE id = ? AND usuario_id = ?`,
    [id, usuarioId]
  );
  return result.affectedRows > 0;
}

// Documentos próximos a vencer (para cron) ────────────────
// Devuelve docs cuya fecha_vencimiento está entre hoy y +30 días
// Incluye borradores — la fecha real del documento físico vence
// independientemente del estado del registro en la app.
// Excluye usuarios cuyo legado ya fue liberado.
async function listarDocumentosProximosVencer() {
  const [rows] = await db.query(
    `SELECT d.id AS documento_id, d.titulo, d.fecha_vencimiento,
            d.estado_documento, d.usuario_id,
            u.nombre_completo, u.correo
     FROM documentos d
     JOIN usuarios u ON u.id = d.usuario_id
     LEFT JOIN liberacion_solicitudes ls ON ls.titular_id = d.usuario_id
     WHERE d.fecha_vencimiento IS NOT NULL
       AND d.fecha_vencimiento BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
       AND (ls.estado IS NULL OR ls.estado NOT IN ('LIBERADO_EN_CURSO', 'LEGADO_LIBERADO'))
     ORDER BY d.fecha_vencimiento ASC`
  );
  return rows;
}

//Verificar si ya existe notificación de vencimiento
// Evita duplicados en el cron diario
async function existeNotifVencimiento(usuarioId, documentoId) {
  const [[row]] = await db.query(
    `SELECT COUNT(*) AS total
     FROM notificaciones
     WHERE usuario_id = ?
       AND tipo_notificacion_id = ?
       AND referencia_id = ?
       AND DATE(fecha_emision) = CURDATE()`,
    [usuarioId, TIPOS.VENCIMIENTO, documentoId]
  );
  return row.total > 0;
}


async function registrarIntento({ correo, ip, exitoso }) {
  await db.query(
    `INSERT INTO login_attempts (correo, ip, exitoso) VALUES (?, ?, ?)`,
    [correo, ip || '', exitoso ? 1 : 0]
  );
}

// Contar intentos fallidos en los últimos N minutos
async function contarIntentosFallidos(correo, minutos = 15) {
  const [[row]] = await db.query(
    `SELECT COUNT(*) AS total
     FROM login_attempts
     WHERE correo = ?
       AND exitoso = 0
       AND creado_en >= DATE_SUB(NOW(), INTERVAL ? MINUTE)`,
    [correo, minutos]
  );
  return row.total;
}

module.exports = {
  TIPOS,
  crear,
  listarPorUsuario,
  contarNoLeidas,
  marcarLeida,
  marcarTodasLeidas,
  eliminar,
  listarDocumentosProximosVencer,
  existeNotifVencimiento,
  registrarIntento,
  contarIntentosFallidos,
};

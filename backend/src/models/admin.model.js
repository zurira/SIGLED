const db = require('../config/db');

async function obtenerMetricas() {
  const [[usuarios]]   = await db.query(`
    SELECT
      COUNT(*) AS total,
      SUM(e.nombre = 'ACTIVO') AS activos,
      SUM(e.nombre = 'PENDIENTE_VERIFICACION') AS pendientes,
      SUM(e.nombre = 'INACTIVO') AS inactivos
    FROM usuarios u
    JOIN estados_usuario e ON e.id = u.estado_id
    JOIN roles r ON r.id = u.rol_id
    WHERE r.nombre = 'TITULAR'
  `);

  const [[documentos]] = await db.query(`
    SELECT
      COUNT(*) AS total,
      SUM(estado_documento = 'publicado') AS publicados,
      SUM(estado_documento = 'borrador')  AS borradores
    FROM documentos
  `);

  const [[liberaciones]] = await db.query(`
    SELECT
      COUNT(*) AS total,
      SUM(estado = 'VOTACION_EN_CURSO') AS en_votacion,
      SUM(estado = 'LIBERADO_EN_CURSO') AS en_curso,
      SUM(estado = 'LEGADO_LIBERADO')   AS completadas,
      SUM(estado = 'RECHAZADA')         AS rechazadas,
      SUM(estado = 'CANCELADO_POR_TITULAR') AS canceladas
    FROM liberacion_solicitudes
  `);

  const [[vencimientos]] = await db.query(`
    SELECT COUNT(*) AS proximos
    FROM documentos
    WHERE fecha_vencimiento IS NOT NULL
      AND fecha_vencimiento BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
  `);

  return {
    usuarios,
    documentos,
    liberaciones,
    docs_proximos_vencer: vencimientos.proximos,
  };
}


async function listarTitulares({ pagina = 1, porPagina = 20, busqueda = '' }) {
  const offset = (pagina - 1) * porPagina;
  const filtro = busqueda ? `AND (u.nombre_completo LIKE ? OR u.correo LIKE ?)` : '';
  const params = busqueda
    ? [`%${busqueda}%`, `%${busqueda}%`, porPagina, offset]
    : [porPagina, offset];

  const [titulares] = await db.query(`
    SELECT
      u.id, u.nombre_completo, u.correo, u.creado_en,
      u.bloqueado_hasta, u.contrasena_temporal,
      e.nombre AS estado,
      (SELECT COUNT(*) FROM documentos d WHERE d.usuario_id = u.id) AS total_documentos,
      (SELECT COUNT(*) FROM liberacion_solicitudes ls WHERE ls.titular_id = u.id
         AND ls.estado NOT IN ('RECHAZADA','LEGADO_LIBERADO','CANCELADO_POR_TITULAR')
      ) AS liberaciones_activas
    FROM usuarios u
    JOIN estados_usuario e ON e.id = u.estado_id
    JOIN roles r ON r.id = u.rol_id
    WHERE r.nombre = 'TITULAR'
    ${filtro}
    ORDER BY u.creado_en DESC
    LIMIT ? OFFSET ?
  `, params);

  const [[{ total }]] = await db.query(`
    SELECT COUNT(*) AS total
    FROM usuarios u
    JOIN roles r ON r.id = u.rol_id
    WHERE r.nombre = 'TITULAR'
    ${filtro}
  `, busqueda ? [`%${busqueda}%`, `%${busqueda}%`] : []);

  return { titulares, total, pagina, porPagina };
}

// ___ Obtener titular por ID ___

async function obtenerTitular(id) {
  const [[row]] = await db.query(`
    SELECT
      u.id, u.nombre_completo, u.correo, u.creado_en,
      u.bloqueado_hasta, u.contrasena_temporal,
      e.nombre AS estado
    FROM usuarios u
    JOIN estados_usuario e ON e.id = u.estado_id
    JOIN roles r ON r.id = u.rol_id
    WHERE u.id = ? AND r.nombre = 'TITULAR'
  `, [id]);
  return row ?? null;
}

// ___ Crear titular con contrasena temporal ___

async function crearTitular({ nombre_completo, correo, contrasena_hash }) {
  const [[rolRow]]    = await db.query(`SELECT id FROM roles WHERE nombre = 'TITULAR'`);
  const [[estadoRow]] = await db.query(`SELECT id FROM estados_usuario WHERE nombre = 'ACTIVO'`);

  const [result] = await db.query(`
    INSERT INTO usuarios
      (rol_id, estado_id, nombre_completo, correo, contrasena, contrasena_temporal)
    VALUES (?, ?, ?, ?, ?, 1)
  `, [rolRow.id, estadoRow.id, nombre_completo, correo, contrasena_hash]);

  return result.insertId;
}

// ___ Actualizar datos basicos de un titular ___

async function actualizarTitular(id, { nombre_completo, correo }) {
  const campos = [];
  const valores = [];
  if (nombre_completo) { campos.push('nombre_completo = ?'); valores.push(nombre_completo); }
  if (correo)          { campos.push('correo = ?');          valores.push(correo); }
  if (!campos.length) return;
  valores.push(id);
  await db.query(`UPDATE usuarios SET ${campos.join(', ')} WHERE id = ?`, valores);
}

// ___ Eliminar (soft-delete) un titular ___

async function eliminarTitular(id) {
  const [[estadoRow]] = await db.query(`SELECT id FROM estados_usuario WHERE nombre = 'INACTIVO'`);
  await db.query(
    `UPDATE usuarios SET estado_id = ?, bloqueado_hasta = NOW() WHERE id = ?`,
    [estadoRow.id, id]
  );
}

// ___ Bloquear / desbloquear cuenta ___

async function bloquearUsuario(id, horasBloqueo = 24) {
  await db.query(`
    UPDATE usuarios SET bloqueado_hasta = DATE_ADD(NOW(), INTERVAL ? HOUR) WHERE id = ?
  `, [horasBloqueo, id]);
}

async function desbloquearUsuario(id) {
  await db.query(`
    UPDATE usuarios SET bloqueado_hasta = NULL, intentos_fallidos = 0 WHERE id = ?
  `, [id]);
}

// ___ Cambiar estado (activar/desactivar) de titular ___

async function cambiarEstadoTitular(id, activar) {
  const estadoNombre = activar ? 'ACTIVO' : 'INACTIVO';
  const [[estadoRow]] = await db.query(
    `SELECT id FROM estados_usuario WHERE nombre = ?`, [estadoNombre]
  );
  if (!estadoRow) throw new Error(`Estado ${estadoNombre} no encontrado`);
  await db.query(
    `UPDATE usuarios SET estado_id = ?, bloqueado_hasta = NULL WHERE id = ?`,
    [estadoRow.id, id]
  );
  return estadoRow.id;
}


async function listarLiberacionesActivas() {
  const [rows] = await db.query(`
    SELECT
      ls.id, ls.estado, ls.votos_confirmacion, ls.votos_rechazo,
      ls.creado_en, ls.fecha_liberacion, ls.fecha_limite_cancelacion,
      u.nombre_completo AS titular_nombre
    FROM liberacion_solicitudes ls
    LEFT JOIN usuarios u ON u.id = ls.titular_id
    WHERE ls.estado NOT IN ('RECHAZADA', 'LEGADO_LIBERADO', 'CANCELADO_POR_TITULAR')
    ORDER BY ls.creado_en DESC
    LIMIT 50
  `);
  return rows;
}


async function registrarAuditoria({ admin_id, accion, entidad = null, entidad_id = null, detalle = null, ip = null }) {
  await db.query(
    `INSERT INTO audit_log (admin_id, accion, entidad, entidad_id, detalle, ip) VALUES (?, ?, ?, ?, ?, ?)`,
    [admin_id, accion, entidad, entidad_id, detalle, ip]
  );
}

async function listarAuditoria({ pagina = 1, porPagina = 50 }) {
  const offset = (pagina - 1) * porPagina;
  const [rows] = await db.query(`
    SELECT al.id, al.accion, al.entidad, al.entidad_id, al.detalle, al.ip, al.creado_en,
           u.nombre_completo AS admin_nombre
    FROM audit_log al
    LEFT JOIN usuarios u ON u.id = al.admin_id
    ORDER BY al.creado_en DESC
    LIMIT ? OFFSET ?
  `, [porPagina, offset]);
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM audit_log`);
  return { registros: rows, total, pagina, porPagina };
}

async function crearNotificacion({ usuario_id, tipo_nombre, titulo, mensaje, referencia_id = null, referencia_tipo = null }) {
  const [[tipoRow]] = await db.query(
    `SELECT id FROM tipos_notificacion WHERE nombre = ?`, [tipo_nombre]
  );
  const tipo_id = tipoRow?.id ?? null;
  await db.query(`
    INSERT INTO notificaciones (usuario_id, tipo_notificacion_id, titulo, mensaje, referencia_id, referencia_tipo)
    VALUES (?, ?, ?, ?, ?, ?)
  `, [usuario_id, tipo_id, titulo, mensaje, referencia_id, referencia_tipo]);
}

async function obtenerNotificaciones(usuario_id, { soloNoLeidas = false } = {}) {
  const filtro = soloNoLeidas ? 'AND n.leida = 0' : '';
  const [rows] = await db.query(`
    SELECT n.id, n.titulo, n.mensaje, n.leida, n.fecha_emision, n.referencia_id, n.referencia_tipo,
           tn.nombre AS tipo
    FROM notificaciones n
    LEFT JOIN tipos_notificacion tn ON tn.id = n.tipo_notificacion_id
    WHERE n.usuario_id = ? ${filtro}
    ORDER BY n.fecha_emision DESC
    LIMIT 100
  `, [usuario_id]);
  return rows;
}

async function marcarNotificacionLeida(notificacion_id, usuario_id) {
  await db.query(
    `UPDATE notificaciones SET leida = 1 WHERE id = ? AND usuario_id = ?`,
    [notificacion_id, usuario_id]
  );
}

async function marcarTodasLeidas(usuario_id) {
  await db.query(`UPDATE notificaciones SET leida = 1 WHERE usuario_id = ?`, [usuario_id]);
}


async function obtenerPerfil(usuario_id) {
  const [[row]] = await db.query(`
    SELECT
      u.id, u.nombre_completo, u.correo, u.creado_en,
      p.telefono, p.empresa_nombre_comercial, p.empresa_logo_url, p.tfa_habilitado
    FROM usuarios u
    LEFT JOIN perfil p ON p.usuario_id = u.id
    WHERE u.id = ?
  `, [usuario_id]);
  return row ?? null;
}

async function actualizarPerfil(usuario_id, { telefono, empresa_nombre_comercial, empresa_logo_url, tfa_habilitado }) {
  const [[existente]] = await db.query(`SELECT id FROM perfil WHERE usuario_id = ?`, [usuario_id]);

  if (existente) {
    const campos = [];
    const valores = [];
    if (telefono !== undefined)                { campos.push('telefono = ?');                 valores.push(telefono); }
    if (empresa_nombre_comercial !== undefined) { campos.push('empresa_nombre_comercial = ?'); valores.push(empresa_nombre_comercial); }
    if (empresa_logo_url !== undefined)         { campos.push('empresa_logo_url = ?');         valores.push(empresa_logo_url); }
    if (tfa_habilitado !== undefined)           { campos.push('tfa_habilitado = ?');           valores.push(tfa_habilitado ? 1 : 0); }
    if (campos.length) {
      valores.push(usuario_id);
      await db.query(`UPDATE perfil SET ${campos.join(', ')} WHERE usuario_id = ?`, valores);
    }
  } else {
    await db.query(`
      INSERT INTO perfil (usuario_id, telefono, empresa_nombre_comercial, empresa_logo_url, tfa_habilitado)
      VALUES (?, ?, ?, ?, ?)
    `, [usuario_id, telefono ?? null, empresa_nombre_comercial ?? null, empresa_logo_url ?? null, tfa_habilitado ? 1 : 0]);
  }
}

module.exports = {
  obtenerMetricas,
  listarTitulares,
  obtenerTitular,
  crearTitular,
  actualizarTitular,
  eliminarTitular,
  bloquearUsuario,
  desbloquearUsuario,
  cambiarEstadoTitular,
  listarLiberacionesActivas,
  registrarAuditoria,
  listarAuditoria,
  crearNotificacion,
  obtenerNotificaciones,
  marcarNotificacionLeida,
  marcarTodasLeidas,
  obtenerPerfil,
  actualizarPerfil,
};

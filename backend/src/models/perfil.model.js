const pool = require('../config/db');

// ─── Perfil ────────────────────────────────────────────────────────────────

async function obtenerPerfil(usuarioId) {
  const [rows] = await pool.execute(
    `SELECT 
       u.id, u.nombre_completo, u.correo, u.fecha_nacimiento, u.creado_en,
       u.curp,
       p.id AS perfil_id,
       p.telefono, p.estado_civil, p.direccion,
       p.ciudad_nacimiento, p.nacionalidad,
       p.nombre_padres, p.nombre_madre, p.nombre_padre
     FROM usuarios u
     LEFT JOIN perfil p ON p.usuario_id = u.id
     WHERE u.id = ?`,
    [usuarioId]
  );
  return rows[0] || null;
}

function calcularCompletitud(perfil) {
  if (!perfil) return 0;
  const campos = [
    'telefono',
    'estado_civil',
    'direccion',
    'ciudad_nacimiento',
    'nacionalidad',
  ];
  const completados = campos.filter((c) => !!perfil[c]).length;
  // nombre de padres: acepta el campo legacy o los campos individuales
  const tieneNombrePadres = !!(perfil.nombre_padres || perfil.nombre_madre || perfil.nombre_padre);
  return Math.round(((completados + (tieneNombrePadres ? 1 : 0)) / 6) * 100);
}

async function guardarPerfil(usuarioId, datos) {
  const {
    telefono, estado_civil, direccion,
    ciudad_nacimiento, nacionalidad,
    nombre_padres, nombre_madre, nombre_padre,
  } = datos;

  await pool.execute(
    `INSERT INTO perfil
       (usuario_id, telefono, estado_civil, direccion, ciudad_nacimiento, nacionalidad, nombre_padres, nombre_madre, nombre_padre)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       telefono          = VALUES(telefono),
       estado_civil      = VALUES(estado_civil),
       direccion         = VALUES(direccion),
       ciudad_nacimiento = VALUES(ciudad_nacimiento),
       nacionalidad      = VALUES(nacionalidad),
       nombre_padres     = VALUES(nombre_padres),
       nombre_madre      = VALUES(nombre_madre),
       nombre_padre      = VALUES(nombre_padre)`,
    [
      usuarioId,
      telefono         || null,
      estado_civil     || null,
      direccion        || null,
      ciudad_nacimiento|| null,
      nacionalidad     || null,
      nombre_padres    || null,
      nombre_madre     || null,
      nombre_padre     || null,
    ]
  );
}

module.exports = {
  obtenerPerfil,
  calcularCompletitud,
  guardarPerfil,
};

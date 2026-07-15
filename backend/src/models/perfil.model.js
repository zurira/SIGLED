const pool = require('../config/db');

// ─── Perfil ────────────────────────────────────────────────────────────────

/**
 * Obtener perfil completo + datos del usuario (nombre, correo).
 * Calcula el porcentaje de completitud de los 6 campos clave del perfil.
 */
async function obtenerPerfil(usuarioId) {
  const [rows] = await pool.execute(
    `SELECT 
       u.id, u.nombre_completo, u.correo, u.fecha_nacimiento, u.creado_en,
       p.id AS perfil_id,
       p.telefono, p.estado_civil, p.direccion,
       p.ciudad_nacimiento, p.nacionalidad, p.nombre_padres
     FROM usuarios u
     LEFT JOIN perfil p ON p.usuario_id = u.id
     WHERE u.id = ?`,
    [usuarioId]
  );
  return rows[0] || null;
}

/**
 * Calcular porcentaje de completitud del perfil (6 campos).
 */
function calcularCompletitud(perfil) {
  if (!perfil) return 0;
  const campos = [
    'telefono',
    'estado_civil',
    'direccion',
    'ciudad_nacimiento',
    'nacionalidad',
    'nombre_padres',
  ];
  const completados = campos.filter((c) => !!perfil[c]).length;
  return Math.round((completados / campos.length) * 100);
}

/**
 * Crear o actualizar el perfil del titular (upsert).
 */
async function guardarPerfil(usuarioId, datos) {
  const {
    telefono,
    estado_civil,
    direccion,
    ciudad_nacimiento,
    nacionalidad,
    nombre_padres,
  } = datos;

  await pool.execute(
    `INSERT INTO perfil (usuario_id, telefono, estado_civil, direccion, ciudad_nacimiento, nacionalidad, nombre_padres)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       telefono = VALUES(telefono),
       estado_civil = VALUES(estado_civil),
       direccion = VALUES(direccion),
       ciudad_nacimiento = VALUES(ciudad_nacimiento),
       nacionalidad = VALUES(nacionalidad),
       nombre_padres = VALUES(nombre_padres)`,
    [
      usuarioId,
      telefono || null,
      estado_civil || null,
      direccion || null,
      ciudad_nacimiento || null,
      nacionalidad || null,
      nombre_padres || null,
    ]
  );
}

module.exports = {
  obtenerPerfil,
  calcularCompletitud,
  guardarPerfil,
};

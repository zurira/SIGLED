const pool = require('../config/db');

/**
 * Insertar registro de identidad vinculado a un documento (Transaccional)
 */
async function crearIdentidad(documentoId, tipoDocumentoId, conn = null) {
  const c = conn || pool;
  await c.execute(
      `INSERT INTO identidad (documento_id, tipo_documento_id) VALUES (?, ?)`,
      [documentoId, tipoDocumentoId]
  );
}

/**
 * Listar documentos de identidad con checklist.
 * Corregido: Se consulta el archivo desde la tabla 'archivos' usando LEFT JOIN.
 */
async function listarIdentidad(usuarioId) {
  const [docs] = await pool.execute(
      `SELECT d.id, d.titulo, d.descripcion, d.publicado, d.estado_documento, d.creado_en,
              a.ruta_almacenamiento AS archivo_path, a.tamano_bytes, a.tipo_mime,
              i.tipo_documento_id, tdi.nombre AS tipo_nombre,
              i.curp_texto, i.nombre_padre, i.nombre_madre
       FROM documentos d
              JOIN identidad i ON i.documento_id = d.id
              JOIN tipos_documento_identidad tdi ON tdi.id = i.tipo_documento_id
              LEFT JOIN archivos a ON a.documento_id = d.id
       WHERE d.usuario_id = ?
       ORDER BY i.tipo_documento_id ASC, d.creado_en DESC`,
      [usuarioId]
  );

  const obligatorios = ['ACTA_NACIMIENTO', 'CURP', 'INE'];
  const tiposExistentes = new Set(docs.map((d) => d.tipo_nombre));
  const checklist = obligatorios.map((nombre) => ({
    nombre,
    completo: tiposExistentes.has(nombre),
  }));

  return { documentos: docs, checklist };
}

async function listarTipos() {
  const [rows] = await pool.execute(`SELECT id, nombre FROM tipos_documento_identidad`);
  return rows;
}

module.exports = {
  crearIdentidad,
  listarIdentidad,
  listarTipos,
};
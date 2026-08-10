const pool = require('../config/db');

// Listar documentos de un usuario por categoría
async function listarPorCategoria(usuarioId, nombreCategoria) {
  const [rows] = await pool.execute(
      `SELECT d.id, d.titulo, d.descripcion, d.publicado, d.estado_documento, d.creado_en, d.actualizado_en,
            a.id AS archivo_id, a.nombre_archivo, a.ruta_almacenamiento,
            a.tipo_mime, a.tamano_bytes, a.fecha_subida
     FROM documentos d
     LEFT JOIN archivos a ON a.documento_id = d.id
     JOIN categorias c ON c.id = d.categoria_id
     WHERE d.usuario_id = ? AND c.nombre = ?
     ORDER BY d.creado_en DESC`,
      [usuarioId, nombreCategoria]
  );
  return rows;
}

// Crear un documento + archivo físico en la base de datos (Soporta transacciones opcionales)
async function crearDocumento(usuarioId, categoriaId, titulo, descripcion, archivoData, fechaVencimiento = null, conn = null) {
  const c = conn || pool;

  const [docResult] = await c.execute(
      `INSERT INTO documentos (usuario_id, categoria_id, titulo, descripcion, publicado, estado_documento, fecha_vencimiento, notificado_vencimiento)
     VALUES (?, ?, ?, ?, FALSE, 'borrador', ?, FALSE)`,
      [usuarioId, categoriaId, titulo, descripcion || null, fechaVencimiento]
  );
  const documentoId = docResult.insertId;

  if (archivoData) {
    await guardarArchivo(documentoId, archivoData, c);
  }
  return documentoId;
}

// Insertar o reemplazar el archivo asociado a un documento
async function guardarArchivo(documentoId, archivoData, conn = null) {
  const c = conn || pool;
  const { nombre_archivo, ruta_almacenamiento, tipo_mime, tamano_bytes } = archivoData;

  // Eliminar archivos anteriores para ese documento
  await c.execute(`DELETE FROM archivos WHERE documento_id = ?`, [documentoId]);
  await c.execute(
      `INSERT INTO archivos (documento_id, nombre_archivo, ruta_almacenamiento, tipo_mime, tamano_bytes)
     VALUES (?, ?, ?, ?, ?)`,
      [documentoId, nombre_archivo, ruta_almacenamiento, tipo_mime, tamano_bytes]
  );
}

async function actualizarPublicado(documentoId, usuarioId, publicado, conn = null) {
  const c = conn || pool;
  const [result] = await c.execute(
      `UPDATE documentos SET publicado = ?, estado_documento = ? WHERE id = ? AND usuario_id = ?`,
      [publicado, publicado ? 'publicado' : 'borrador', documentoId, usuarioId]
  );
  return result.affectedRows > 0;
}

async function actualizarEstadoDocumento(documentoId, usuarioId, estadoDocumento, conn = null) {
  const c = conn || pool;
  const [result] = await c.execute(
      `UPDATE documentos SET estado_documento = ?, actualizado_en = NOW()
     WHERE id = ? AND usuario_id = ?`,
      [estadoDocumento, documentoId, usuarioId]
  );
  return result.affectedRows > 0;
}

async function eliminarDocumento(documentoId, usuarioId, conn = null) {
  const c = conn || pool;
  const [result] = await c.execute(
      `DELETE FROM documentos WHERE id = ? AND usuario_id = ?`,
      [documentoId, usuarioId]
  );
  return result.affectedRows > 0;
}

async function obtenerCategoriaId(nombre, conn = null) {
  const c = conn || pool;
  const [rows] = await c.execute(
      `SELECT id FROM categorias WHERE nombre = ?`,
      [nombre]
  );
  return rows[0]?.id || null;
}

async function verificarPropiedad(documentoId, usuarioId, conn = null) {
  const c = conn || pool;
  const [rows] = await c.execute(
      `SELECT id FROM documentos WHERE id = ? AND usuario_id = ?`,
      [documentoId, usuarioId]
  );
  return rows.length > 0;
}

async function reemplazarDocumento(documentoId, usuarioId, archivoData, conn = null) {
  const c = conn || pool;
  await guardarArchivo(documentoId, archivoData, c);

  const [result] = await c.execute(
      `UPDATE documentos SET actualizado_en = NOW() WHERE id = ? AND usuario_id = ?`,
      [documentoId, usuarioId]
  );
  return result.affectedRows > 0;
}

async function listarArchivos(documentoId, conn = null) {
  const c = conn || pool;
  const [rows] = await c.execute(
      `SELECT id, nombre_archivo, ruta_almacenamiento, tipo_mime, tamano_bytes, fecha_subida
     FROM archivos
     WHERE documento_id = ?
     ORDER BY fecha_subida DESC`,
      [documentoId]
  );
  return rows;
}

/**
 * Cuenta el total de archivos que tiene un usuario en todas sus categorias.
 * Se usa para aplicar el límite de almacenamiento por usuario (máx. 500 archivos).
 */
async function contarArchivosPorUsuario(usuarioId, conn = null) {
  const c = conn || pool;
  const [rows] = await c.execute(
      `SELECT COUNT(a.id) AS total
       FROM archivos a
       JOIN documentos d ON d.id = a.documento_id
       WHERE d.usuario_id = ?`,
      [usuarioId]
  );
  return rows[0]?.total ?? 0;
}

async function eliminarArchivo(archivoId, documentoId, conn = null) {
  const c = conn || pool;
  const [result] = await c.execute(
    `DELETE FROM archivos WHERE id = ? AND documento_id = ?`,
    [archivoId, documentoId]
  );
  return result.affectedRows > 0;
}

module.exports = {
  listarPorCategoria,
  crearDocumento,
  guardarArchivo,
  eliminarArchivo,
  actualizarPublicado,
  actualizarEstadoDocumento,
  eliminarDocumento,
  obtenerCategoriaId,
  verificarPropiedad,
  reemplazarDocumento,
  listarArchivos,
  contarArchivosPorUsuario,
};
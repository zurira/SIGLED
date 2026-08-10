const pool = require('../config/db');
const { encriptar, desencriptar } = require('../utils/cripto.util');

async function crearInformativo(documentoId, datos) {
  const { tipo_informativo_id, titulo, url_acceso, usuario, contrasena, descripcion } = datos;

  await pool.execute(
    `INSERT INTO informativos (
       documento_id, tipo_informativo_id, titulo, url_acceso,
       usuario_cifrado, contrasena_cifrado, descripcion
     ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      documentoId, tipo_informativo_id, titulo,
      url_acceso || null,
      encriptar(usuario), encriptar(contrasena),
      descripcion || null,
    ]
  );
}

async function obtenerInformativo(documentoId) {
  const [rows] = await pool.execute(
    `SELECT i.*, ti.nombre AS tipo_nombre
     FROM informativos i
     JOIN tipos_informativo ti ON ti.id = i.tipo_informativo_id
     WHERE i.documento_id = ?`,
    [documentoId]
  );
  if (!rows[0]) return null;
  const i = rows[0];
  return {
    ...i,
    usuario: desencriptar(i.usuario_cifrado),
    contrasena: desencriptar(i.contrasena_cifrado),
  };
}

async function actualizarInformativo(informativoId, datos) {
  const { titulo, url_acceso, usuario, contrasena, descripcion } = datos;
  await pool.execute(
    `UPDATE informativos SET
       titulo = ?, url_acceso = ?,
       usuario_cifrado = ?, contrasena_cifrado = ?,
       descripcion = ?
     WHERE id = ?`,
    [
      titulo, url_acceso || null,
      encriptar(usuario), encriptar(contrasena),
      descripcion || null, informativoId,
    ]
  );
}

async function listarInformativos(usuarioId) {
  const [rows] = await pool.execute(
    `SELECT d.id AS documento_id,
            COALESCE(NULLIF(TRIM(i.titulo),''), d.titulo) AS titulo,
            d.publicado, d.estado_documento, d.creado_en,
            a.ruta_almacenamiento,
            i.id, i.tipo_informativo_id, i.titulo AS acc_titulo, i.url_acceso,
            i.usuario_cifrado, i.descripcion,
            COALESCE(ti.nombre, 'Acceso digital') AS tipo_nombre
     FROM documentos d
     JOIN categorias c ON c.id = d.categoria_id AND UPPER(c.nombre) = 'INFORMATIVOS'
     LEFT JOIN informativos i ON i.documento_id = d.id
     LEFT JOIN tipos_informativo ti ON ti.id = i.tipo_informativo_id
     LEFT JOIN archivos a ON a.documento_id = d.id
     WHERE d.usuario_id = ?
     ORDER BY d.creado_en DESC`,
    [usuarioId]
  );
  return rows.map((r) => ({
    ...r,
    usuario: r.usuario_cifrado ? desencriptar(r.usuario_cifrado) : '',
    archivo_path: r.ruta_almacenamiento,
  }));
}

async function listarTiposInformativo() {
  const [rows] = await pool.execute(`SELECT id, nombre FROM tipos_informativo`);
  return rows;
}

module.exports = {
  crearInformativo,
  obtenerInformativo,
  actualizarInformativo,
  listarInformativos,
  listarTiposInformativo,
};

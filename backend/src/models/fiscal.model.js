const pool = require('../config/db');
const { encriptar, desencriptar } = require('../utils/cripto.util');

async function crearFiscal(documentoId, datos) {
  const {
    tipo_persona, rfc, contrasena_ciec, direccion_fiscal,
    efirma_llave, efirma_expira, obligaciones_fiscales,
    cfdis_recurrentes, documento_constitucion_id,
  } = datos;

  const [result] = await pool.execute(
    `INSERT INTO fiscal (
       documento_id, tipo_persona, rfc_cifrado, contrasena_ciec_cifrado,
       direccion_fiscal, efirma_llave_cifrado, efirma_expira,
       obligaciones_fiscales, cfdis_recurrentes, documento_constitucion_id
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      documentoId, tipo_persona || 'FISICA',
      encriptar(rfc || ''), encriptar(contrasena_ciec || ''),
      direccion_fiscal || null, encriptar(efirma_llave || ''),
      efirma_expira || null, obligaciones_fiscales || null,
      cfdis_recurrentes || null, documento_constitucion_id || null,
    ]
  );
  return result.insertId;
}

async function obtenerFiscal(documentoId) {
  const [rows] = await pool.execute(
    `SELECT * FROM fiscal WHERE documento_id = ?`,
    [documentoId]
  );
  if (!rows[0]) return null;
  const f = rows[0];
  return {
    ...f,
    rfc: desencriptar(f.rfc_cifrado),
    contrasena_ciec: desencriptar(f.contrasena_ciec_cifrado),
    efirma_llave: desencriptar(f.efirma_llave_cifrado),
  };
}

async function actualizarFiscal(fiscalId, datos) {
  const {
    contrasena_ciec, direccion_fiscal, efirma_llave, efirma_expira,
    obligaciones_fiscales, cfdis_recurrentes,
  } = datos;

  await pool.execute(
    `UPDATE fiscal SET
       contrasena_ciec_cifrado = ?, direccion_fiscal = ?,
       efirma_llave_cifrado = ?, efirma_expira = ?,
       obligaciones_fiscales = ?, cfdis_recurrentes = ?
     WHERE id = ?`,
    [
      encriptar(contrasena_ciec || ''), direccion_fiscal || null,
      encriptar(efirma_llave || ''), efirma_expira || null,
      obligaciones_fiscales || null, cfdis_recurrentes || null,
      fiscalId,
    ]
  );
}

async function listarFiscales(usuarioId) {
  const [rows] = await pool.execute(
    `SELECT d.id AS documento_id, d.titulo, d.publicado, d.estado_documento, d.creado_en,
            f.id, f.tipo_persona, f.rfc_cifrado, f.efirma_expira,
            f.direccion_fiscal, f.obligaciones_fiscales, f.cfdis_recurrentes
     FROM fiscal f
     JOIN documentos d ON d.id = f.documento_id
     WHERE d.usuario_id = ?
     ORDER BY d.creado_en DESC`,
    [usuarioId]
  );
  return rows.map((f) => ({ ...f, rfc: desencriptar(f.rfc_cifrado) }));
}


async function rfcExiste(rfc, usuarioId) {
  const [rows] = await pool.execute(
    `SELECT f.id, f.rfc_cifrado FROM fiscal f
     JOIN documentos d ON d.id = f.documento_id
     WHERE d.usuario_id = ?`,
    [usuarioId]
  );
  return rows.some((r) => desencriptar(r.rfc_cifrado) === rfc);
}

module.exports = {
  crearFiscal,
  obtenerFiscal,
  actualizarFiscal,
  listarFiscales,
  rfcExiste,
};

const pool = require('../config/db');
const { encriptar, desencriptar } = require('../utils/cripto.util');

// ─── Seguros ──────────────────────────────────────────────────────────────

async function crearSeguro(documentoId, datos) {
  const {
    aseguradora, numero_poliza, producto_asociado, monto_periodo,
    costo_renovacion, periodo, vigencia, agente_nombre, agente_telefono,
  } = datos;

  const [result] = await pool.execute(
    `INSERT INTO seguros (
       documento_id, aseguradora, numero_poliza, producto_asociado,
       monto_periodo, costo_renovacion, periodo, vigencia,
       agente_nombre, agente_telefono
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      documentoId, aseguradora, numero_poliza, producto_asociado || null,
      monto_periodo || null, costo_renovacion || null,
      periodo, vigencia, agente_nombre || null, agente_telefono || null,
    ]
  );
  return result.insertId;
}

async function obtenerSeguro(documentoId) {
  const [rows] = await pool.execute(
    `SELECT * FROM seguros WHERE documento_id = ?`,
    [documentoId]
  );
  return rows[0] || null;
}

async function actualizarSeguro(seguroId, datos) {
  const {
    producto_asociado, monto_periodo, costo_renovacion,
    periodo, vigencia, agente_nombre, agente_telefono,
  } = datos;
  await pool.execute(
    `UPDATE seguros SET
       producto_asociado = ?, monto_periodo = ?, costo_renovacion = ?,
       periodo = ?, vigencia = ?, agente_nombre = ?, agente_telefono = ?
     WHERE id = ?`,
    [
      producto_asociado || null, monto_periodo || null, costo_renovacion || null,
      periodo, vigencia, agente_nombre || null, agente_telefono || null,
      seguroId,
    ]
  );
}

async function listarSeguros(usuarioId) {
  const [rows] = await pool.execute(
    `SELECT d.id AS documento_id,
            CASE
              WHEN s.id IS NOT NULL
                THEN CONCAT('Seguro — ', COALESCE(NULLIF(TRIM(s.aseguradora),''), 'Sin aseguradora'))
              ELSE d.titulo
            END AS titulo,
            d.publicado, d.estado_documento, d.creado_en,
            s.id, s.aseguradora, s.numero_poliza, s.periodo, s.vigencia
     FROM documentos d
     JOIN categorias c ON c.id = d.categoria_id AND UPPER(c.nombre) = 'PREVISION'
     LEFT JOIN seguros s ON s.documento_id = d.id
     LEFT JOIN afore a   ON a.documento_id = d.id
     WHERE d.usuario_id = ?
       AND s.id IS NOT NULL
     ORDER BY d.creado_en DESC`,
    [usuarioId]
  );
  return rows;
}

// ─── Beneficiarios de Seguros ─────────────────────────────────────────────

async function guardarBeneficiariosSeguro(seguroId, beneficiarios) {
  await pool.execute(`DELETE FROM seguros_beneficiarios WHERE seguro_id = ?`, [seguroId]);
  for (const b of beneficiarios) {
    await pool.execute(
      `INSERT INTO seguros_beneficiarios (seguro_id, nombre, parentesco, porcentaje)
       VALUES (?, ?, ?, ?)`,
      [seguroId, b.nombre, b.parentesco, b.porcentaje]
    );
  }
}

async function listarBeneficiariosSeguro(seguroId) {
  const [rows] = await pool.execute(
    `SELECT * FROM seguros_beneficiarios WHERE seguro_id = ?`,
    [seguroId]
  );
  return rows;
}

// ─── AFORE ────────────────────────────────────────────────────────────────

async function crearAfore(documentoId, datos) {
  const {
    institucion_seguridad_social, nombre_administradora,
    nss, numero_expediente, cuenta_individual, beneficiarios, clinica_umf
  } = datos;

  const [result] = await pool.execute(
    `INSERT INTO afore (
       documento_id, institucion_seguridad_social, nombre_administradora,
       nss_cifrado, numero_expediente_cifrado, cuenta_individual_cifrado, beneficiarios, clinica_umf_cifrada
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      documentoId,
      institucion_seguridad_social,
      nombre_administradora,
      encriptar(nss || ''),
      encriptar(numero_expediente || ''),
      encriptar(cuenta_individual || ''),
      beneficiarios || null,
      encriptar(clinica_umf || '')
    ]
  );
  return result.insertId;
}

async function obtenerAfore(documentoId) {
  const [rows] = await pool.execute(
    `SELECT * FROM afore WHERE documento_id = ?`,
    [documentoId]
  );
  if (!rows[0]) return null;
  const a = rows[0];
  return {
    ...a,
    nss: desencriptar(a.nss_cifrado),
    numero_expediente: desencriptar(a.numero_expediente_cifrado),
    cuenta_individual: desencriptar(a.cuenta_individual_cifrado),
    clinica_umf: desencriptar(a.clinica_umf_cifrada)
  };
}

async function listarAfores(usuarioId) {
  const [rows] = await pool.execute(
    `SELECT d.id AS documento_id,
            CASE
              WHEN a.id IS NOT NULL
                THEN CONCAT('AFORE ', COALESCE(
                       NULLIF(TRIM(a.nombre_administradora),''),
                       NULLIF(TRIM(a.institucion_seguridad_social),''),
                       'Sin nombre'))
              ELSE d.titulo
            END AS titulo,
            d.publicado, d.estado_documento, d.creado_en,
            a.id, a.institucion_seguridad_social, a.nombre_administradora
     FROM documentos d
     JOIN categorias c ON c.id = d.categoria_id AND UPPER(c.nombre) = 'PREVISION'
     LEFT JOIN afore a ON a.documento_id = d.id
     WHERE d.usuario_id = ?
       AND a.id IS NOT NULL
     ORDER BY d.creado_en DESC`,
    [usuarioId]
  );
  return rows;
}

async function actualizarAfore(aforeId, datos) {
  const {
    nombre_administradora, nss, numero_expediente, cuenta_individual,
    beneficiarios, clinica_umf,
  } = datos;
  await pool.execute(
    `UPDATE afore SET
       nombre_administradora = ?,
       nss_cifrado = ?, numero_expediente_cifrado = ?,
       cuenta_individual_cifrado = ?, beneficiarios = ?,
       clinica_umf_cifrada = ?
     WHERE id = ?`,
    [
      nombre_administradora,
      encriptar(nss || ''),
      encriptar(numero_expediente || ''),
      encriptar(cuenta_individual || ''),
      beneficiarios || null,
      encriptar(clinica_umf || ''),
      aforeId,
    ]
  );
}

module.exports = {
  crearSeguro, obtenerSeguro, actualizarSeguro, listarSeguros,
  guardarBeneficiariosSeguro, listarBeneficiariosSeguro,
  crearAfore, obtenerAfore, actualizarAfore, listarAfores,
};

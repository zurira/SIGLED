const pool = require('../config/db');
const { encriptar, desencriptar } = require('../utils/cripto.util');

/**
 * Crear registro de cuenta financiera (datos sensibles cifrados).
 */
async function crearFinanza(documentoId, datos) {
  const {
    banco, numero_cuenta, clabe, correo_asociado, telefono_asociado,
    usuario_movil, contrasena_movil, usuario_pc, contrasena_pc,
    tarjeta_debito_num, tarjeta_debito_vence,
    tarjeta_credito_num, tarjeta_credito_vence,
    tipo_cuenta_id,
  } = datos;

  const [result] = await pool.execute(
    `INSERT INTO finanzas (
       documento_id, banco, numero_cuenta_cifrado, clabe_cifrada,
       correo_asociado, telefono_asociado,
       usuario_movil_cifrado, contrasena_movil_cifrado,
       usuario_pc_cifrado, contrasena_pc_cifrado,
       tarjeta_debito_num_cifrado, tarjeta_debito_vence,
       tarjeta_credito_num_cifrado, tarjeta_credito_vence,
       tipo_cuenta_id
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      documentoId,
      banco,
      encriptar(numero_cuenta),
      encriptar(clabe),
      correo_asociado,
      telefono_asociado,
      encriptar(usuario_movil),
      encriptar(contrasena_movil),
      encriptar(usuario_pc),
      encriptar(contrasena_pc),
      encriptar(tarjeta_debito_num),
      tarjeta_debito_vence || null,
      encriptar(tarjeta_credito_num),
      tarjeta_credito_vence || null,
      tipo_cuenta_id,
    ]
  );
  return result.insertId;
}

/**
 * Obtener finanza con datos descifrados por documento_id.
 */
async function obtenerFinanza(documentoId) {
  const [rows] = await pool.execute(
    `SELECT f.*, tc.nombre AS tipo_cuenta
     FROM finanzas f
     JOIN tipos_cuenta_financiera tc ON tc.id = f.tipo_cuenta_id
     WHERE f.documento_id = ?`,
    [documentoId]
  );
  if (!rows[0]) return null;
  const f = rows[0];
  // Descifrar campos sensibles
  return {
    ...f,
    numero_cuenta: desencriptar(f.numero_cuenta_cifrado),
    clabe: desencriptar(f.clabe_cifrada),
    usuario_movil: desencriptar(f.usuario_movil_cifrado),
    contrasena_movil: desencriptar(f.contrasena_movil_cifrado),
    usuario_pc: desencriptar(f.usuario_pc_cifrado),
    contrasena_pc: desencriptar(f.contrasena_pc_cifrado),
    tarjeta_debito_num: desencriptar(f.tarjeta_debito_num_cifrado),
    tarjeta_credito_num: desencriptar(f.tarjeta_credito_num_cifrado),
  };
}

/**
 * Actualizar datos de cuenta financiera.
 */
async function actualizarFinanza(finanzaId, datos) {
  const {
    correo_asociado, telefono_asociado,
    usuario_movil, contrasena_movil, usuario_pc, contrasena_pc,
    tarjeta_debito_num, tarjeta_debito_vence,
    tarjeta_credito_num, tarjeta_credito_vence,
  } = datos;

  await pool.execute(
    `UPDATE finanzas SET
       correo_asociado = ?, telefono_asociado = ?,
       usuario_movil_cifrado = ?, contrasena_movil_cifrado = ?,
       usuario_pc_cifrado = ?, contrasena_pc_cifrado = ?,
       tarjeta_debito_num_cifrado = ?, tarjeta_debito_vence = ?,
       tarjeta_credito_num_cifrado = ?, tarjeta_credito_vence = ?
     WHERE id = ?`,
    [
      correo_asociado, telefono_asociado,
      encriptar(usuario_movil), encriptar(contrasena_movil),
      encriptar(usuario_pc), encriptar(contrasena_pc),
      encriptar(tarjeta_debito_num), tarjeta_debito_vence || null,
      encriptar(tarjeta_credito_num), tarjeta_credito_vence || null,
      finanzaId,
    ]
  );
}

// ─── Beneficiarios ────────────────────────────────────────────────────────

/**
 * Reemplazar todos los beneficiarios de una cuenta.
 */
async function guardarBeneficiarios(finanzaId, beneficiarios) {
  await pool.execute(`DELETE FROM finanzas_beneficiarios WHERE finanza_id = ?`, [finanzaId]);
  for (const b of beneficiarios) {
    await pool.execute(
      `INSERT INTO finanzas_beneficiarios (finanza_id, nombre, parentesco, porcentaje)
       VALUES (?, ?, ?, ?)`,
      [finanzaId, b.nombre, b.parentesco, b.porcentaje]
    );
  }
}

async function listarBeneficiarios(finanzaId) {
  const [rows] = await pool.execute(
    `SELECT * FROM finanzas_beneficiarios WHERE finanza_id = ?`,
    [finanzaId]
  );
  return rows;
}

// ─── Inversiones ──────────────────────────────────────────────────────────

/**
 * Reemplazar todas las inversiones de una cuenta.
 * Soporta tipo_registro: 'CETES' | 'BURSATIL'
 */
async function guardarInversiones(finanzaId, inversiones) {
  await pool.execute(`DELETE FROM finanzas_inversiones WHERE finanza_id = ?`, [finanzaId]);
  for (const inv of inversiones) {
    const beneficiariosJson = JSON.stringify(inv.beneficiarios || []);
    await pool.execute(
      `INSERT INTO finanzas_inversiones (
         finanza_id, tipo_registro, tipo_inversion, nombre_portafolio,
         usuario_cifrado, contrasena_cifrada, valor_estimado, clave_inversion,
         correo_asociado, telefono_asociado, tarjeta_asociada, beneficiarios_json
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE tipo_registro = tipo_registro`,
      [
        finanzaId,
        inv.tipo_registro || 'CETES',
        inv.tipo_inversion || null,
        inv.nombre_portafolio || null,
        encriptar(inv.usuario || ''),
        encriptar(inv.contrasena || ''),
        inv.valor_estimado || null,
        inv.clave_inversion || null,
        inv.correo_asociado || null,
        inv.telefono_asociado || null,
        inv.tarjeta_asociada || 'DEBITO',
        beneficiariosJson,
      ]
    );
  }
}

async function listarInversiones(finanzaId) {
  const [rows] = await pool.execute(
    `SELECT * FROM finanzas_inversiones WHERE finanza_id = ?`,
    [finanzaId]
  );
  return rows.map(r => ({
    ...r,
    usuario: r.usuario_cifrado ? desencriptar(r.usuario_cifrado) : '',
    contrasena: r.contrasena_cifrada ? desencriptar(r.contrasena_cifrada) : '',
    beneficiarios: r.beneficiarios_json ? JSON.parse(r.beneficiarios_json) : [],
  }));
}

/**
 * Verificar si una CLABE ya existe (unicidad).
 */
async function clabeExiste(clabe, excluirDocumentoId = null) {
  const cifrada = encriptar(clabe);
  // Nota: para búsqueda exacta necesitamos comparar texto cifrado.
  // La CLABE se cifra con IV aleatorio, así que comparamos en texto plano
  // obteniendo todas las CLABEs y descifrando. Esto es aceptable para el volumen esperado.
  const [rows] = await pool.execute(
    `SELECT id, documento_id, clabe_cifrada FROM finanzas ${excluirDocumentoId ? 'WHERE documento_id != ?' : ''}`,
    excluirDocumentoId ? [excluirDocumentoId] : []
  );
  return rows.some((r) => desencriptar(r.clabe_cifrada) === clabe);
}

module.exports = {
  crearFinanza,
  obtenerFinanza,
  actualizarFinanza,
  guardarBeneficiarios,
  listarBeneficiarios,
  guardarInversiones,
  listarInversiones,
  clabeExiste,
};

const pool = require('../config/db');

// ─── Bienes Inmuebles ────────────────────────────────────────────────────

async function crearInmueble(documentoId, datos) {
  const {
    tipo_inmueble, titulo_propiedad, estado, localidad, calle, numero,
    tipo_dueno, arrendada,
    servicio_agua, servicio_luz, servicio_internet_tel,
    servicio_predial, servicio_gas,
  } = datos;

  const [result] = await pool.execute(
    `INSERT INTO bienes_inmuebles (
       documento_id, tipo_inmueble, titulo_propiedad, estado, localidad,
       calle, numero, tipo_dueno, arrendada,
       servicio_agua, servicio_luz, servicio_internet_tel, servicio_predial, servicio_gas
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      documentoId, tipo_inmueble, titulo_propiedad, estado, localidad,
      calle, numero, tipo_dueno, !!arrendada,
      !!servicio_agua, !!servicio_luz, !!servicio_internet_tel,
      !!servicio_predial, !!servicio_gas,
    ]
  );
  return result.insertId;
}

async function obtenerInmueble(documentoId) {
  const [rows] = await pool.execute(
    `SELECT bi.*, d.titulo, d.publicado
     FROM bienes_inmuebles bi
     JOIN documentos d ON d.id = bi.documento_id
     WHERE bi.documento_id = ?`,
    [documentoId]
  );
  return rows[0] || null;
}

async function actualizarInmueble(inmuebleId, datos) {
  const {
    titulo_propiedad, tipo_dueno, arrendada,
    servicio_agua, servicio_luz, servicio_internet_tel,
    servicio_predial, servicio_gas,
  } = datos;

  await pool.execute(
    `UPDATE bienes_inmuebles SET
       titulo_propiedad = ?, tipo_dueno = ?, arrendada = ?,
       servicio_agua = ?, servicio_luz = ?, servicio_internet_tel = ?,
       servicio_predial = ?, servicio_gas = ?
     WHERE id = ?`,
    [
      titulo_propiedad, tipo_dueno, !!arrendada,
      !!servicio_agua, !!servicio_luz, !!servicio_internet_tel,
      !!servicio_predial, !!servicio_gas,
      inmuebleId,
    ]
  );
}

async function listarInmuebles(usuarioId) {
  const [rows] = await pool.execute(
    `SELECT d.id AS documento_id, d.titulo, d.publicado, d.creado_en,
            bi.id, bi.tipo_inmueble, bi.titulo_propiedad, bi.estado,
            bi.localidad, bi.calle, bi.numero, bi.tipo_dueno, bi.arrendada,
            bi.servicio_agua, bi.servicio_luz, bi.servicio_internet_tel,
            bi.servicio_predial, bi.servicio_gas
     FROM bienes_inmuebles bi
     JOIN documentos d ON d.id = bi.documento_id
     WHERE d.usuario_id = ?
     ORDER BY d.creado_en DESC`,
    [usuarioId]
  );
  return rows;
}

// ─── Bienes Muebles ───────────────────────────────────────────────────────

async function crearMueble(documentoId, datos) {
  const { tipo_mueble, marca, modelo_anio, placas, numero_serie, funcion } = datos;
  const [result] = await pool.execute(
    `INSERT INTO bienes_muebles (documento_id, tipo_mueble, marca, modelo_anio, placas, numero_serie, funcion)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [documentoId, tipo_mueble, marca, modelo_anio, placas || null, numero_serie || null, funcion || null]
  );
  return result.insertId;
}

async function actualizarMueble(muebleId, datos) {
  const { placas, funcion } = datos;
  await pool.execute(
    `UPDATE bienes_muebles SET placas = ?, funcion = ? WHERE id = ?`,
    [placas || null, funcion || null, muebleId]
  );
}

async function listarMuebles(usuarioId) {
  const [rows] = await pool.execute(
    `SELECT d.id AS documento_id, d.titulo, d.publicado, d.creado_en,
            bm.id, bm.tipo_mueble, bm.marca, bm.modelo_anio, bm.placas,
            bm.numero_serie, bm.funcion
     FROM bienes_muebles bm
     JOIN documentos d ON d.id = bm.documento_id
     WHERE d.usuario_id = ?
     ORDER BY d.creado_en DESC`,
    [usuarioId]
  );
  return rows;
}

// ─── Recibos de Servicios ─────────────────────────────────────────────────

async function crearRecibo(documentoId, bienInmuebleId, datos) {
  const { tipo_servicio, periodo_facturacion, monto } = datos;
  const [result] = await pool.execute(
    `INSERT INTO bienes_recibos (bien_inmueble_id, tipo_servicio, periodo_facturacion, monto, documento_id)
     VALUES (?, ?, ?, ?, ?)`,
    [bienInmuebleId, tipo_servicio, periodo_facturacion, monto || 0, documentoId]
  );
  return result.insertId;
}

async function listarRecibos(bienInmuebleId) {
  const [rows] = await pool.execute(
    `SELECT br.*, d.titulo, a.nombre_archivo, a.ruta_almacenamiento, a.fecha_subida
     FROM bienes_recibos br
     JOIN documentos d ON d.id = br.documento_id
     LEFT JOIN archivos a ON a.documento_id = br.documento_id
     WHERE br.bien_inmueble_id = ?
     ORDER BY d.creado_en DESC`,
    [bienInmuebleId]
  );
  return rows;
}

// ─── Sucesores de Parcelas/Terrenos ───────────────────────────────────────────

async function guardarSucesores(inmuebleId, sucesores) {
  await pool.execute(`DELETE FROM bienes_sucesores WHERE bien_inmueble_id = ?`, [inmuebleId]);
  for (const s of sucesores) {
    await pool.execute(
      `INSERT INTO bienes_sucesores (bien_inmueble_id, nombre) VALUES (?, ?)`,
      [inmuebleId, s.nombre]
    );
  }
}

async function listarSucesores(inmuebleId) {
  const [rows] = await pool.execute(
    `SELECT * FROM bienes_sucesores WHERE bien_inmueble_id = ?`,
    [inmuebleId]
  );
  return rows;
}

module.exports = {
  crearInmueble, obtenerInmueble, actualizarInmueble, listarInmuebles,
  crearMueble, actualizarMueble, listarMuebles,
  crearRecibo, listarRecibos,
  guardarSucesores, listarSucesores,
};

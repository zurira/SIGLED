const pool = require('../config/db');

// ─── Bienes Inmuebles ────────────────────────────────────────────────────

async function crearInmueble(documentoId, datos) {
  const {
    tipo_inmueble, titulo_propiedad, estado, localidad, calle, numero,
    tipo_dueno, arrendada,
    nombre_copropietario, numero_copropietario,
    nombre_arrendador, telefono_arrendador, email_arrendador,
    servicios,
  } = datos;

  const [result] = await pool.execute(
    `INSERT INTO bienes_inmuebles (
       documento_id, tipo_inmueble, titulo_propiedad, estado, localidad,
       calle, numero, tipo_dueno, arrendada,
       nombre_copropietario, numero_copropietario,
       nombre_arrendador, telefono_arrendador, email_arrendador, servicios
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      documentoId, tipo_inmueble, titulo_propiedad, estado, localidad,
      calle, numero, tipo_dueno, !!arrendada,
      nombre_copropietario || null, numero_copropietario || null,
      nombre_arrendador || null, telefono_arrendador || null, email_arrendador || null,
      servicios ? (typeof servicios === 'string' ? servicios : JSON.stringify(servicios)) : null,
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
    nombre_copropietario, numero_copropietario,
    nombre_arrendador, telefono_arrendador, email_arrendador,
    servicios,
  } = datos;

  await pool.execute(
    `UPDATE bienes_inmuebles SET
       titulo_propiedad = ?, tipo_dueno = ?, arrendada = ?,
       nombre_copropietario = ?, numero_copropietario = ?,
       nombre_arrendador = ?, telefono_arrendador = ?, email_arrendador = ?,
       servicios = ?
     WHERE id = ?`,
    [
      titulo_propiedad, tipo_dueno, !!arrendada,
      nombre_copropietario || null, numero_copropietario || null,
      nombre_arrendador || null, telefono_arrendador || null, email_arrendador || null,
      servicios ? (typeof servicios === 'string' ? servicios : JSON.stringify(servicios)) : null,
      inmuebleId,
    ]
  );
}

async function listarInmuebles(usuarioId) {
  const [rows] = await pool.execute(
    `SELECT d.id AS documento_id, d.titulo, d.publicado, d.estado_documento, d.creado_en,
            a.ruta_almacenamiento,
            bi.id AS bien_id, bi.tipo_inmueble, bi.titulo_propiedad, bi.estado,
            bi.localidad, bi.calle, bi.numero, bi.tipo_dueno, bi.arrendada,
            bi.nombre_copropietario, bi.numero_copropietario,
            bi.nombre_arrendador, bi.telefono_arrendador, bi.email_arrendador, bi.servicios,
            'INMUEBLE' AS tipo_bien
     FROM bienes_inmuebles bi
     JOIN documentos d ON d.id = bi.documento_id
     LEFT JOIN archivos a ON a.documento_id = d.id
     WHERE d.usuario_id = ?
     ORDER BY d.creado_en DESC`,
    [usuarioId]
  );
  return rows.map(r => ({
    ...r,
    archivo_path: r.ruta_almacenamiento,
  }));
}

// ─── Bienes Muebles ───────────────────────────────────────────────────────

async function crearMueble(documentoId, datos) {
  const { tipo_mueble, marca, modelo_anio, placas, numero_serie, funcion, obligaciones } = datos;
  const [result] = await pool.execute(
    `INSERT INTO bienes_muebles (documento_id, tipo_mueble, marca, modelo_anio, placas, numero_serie, funcion, obligaciones)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [documentoId, tipo_mueble, marca, modelo_anio, placas || null, numero_serie || null, funcion || null, 
     obligaciones ? (typeof obligaciones === 'string' ? obligaciones : JSON.stringify(obligaciones)) : null]
  );
  return result.insertId;
}

async function actualizarMueble(muebleId, datos) {
  const { placas, funcion, obligaciones } = datos;
  await pool.execute(
    `UPDATE bienes_muebles SET placas = ?, funcion = ?, obligaciones = ? WHERE id = ?`,
    [placas || null, funcion || null, 
     obligaciones ? (typeof obligaciones === 'string' ? obligaciones : JSON.stringify(obligaciones)) : null, 
     muebleId]
  );
}

async function listarMuebles(usuarioId) {
  const [rows] = await pool.execute(
    `SELECT d.id AS documento_id, d.titulo, d.publicado, d.estado_documento, d.creado_en,
            a.ruta_almacenamiento,
            bm.id AS bien_id, bm.tipo_mueble, bm.marca, bm.modelo_anio, bm.placas,
            bm.numero_serie, bm.funcion, bm.obligaciones,
            'MUEBLE' AS tipo_bien
     FROM bienes_muebles bm
     JOIN documentos d ON d.id = bm.documento_id
     LEFT JOIN archivos a ON a.documento_id = d.id
     WHERE d.usuario_id = ?
     ORDER BY d.creado_en DESC`,
    [usuarioId]
  );
  return rows.map(r => ({
    ...r,
    archivo_path: r.ruta_almacenamiento,
  }));
}

// ─── Recibos de Servicios ─────────────────────────────────────────────────

async function crearRecibo(documentoId, bienId, tipoBien, datos) {
  const { tipo_servicio, periodo_facturacion, monto, fecha_vencimiento_servicio } = datos;
  const bienInmuebleId = tipoBien === 'INMUEBLE' ? bienId : null;
  const bienMuebleId = tipoBien === 'MUEBLE' ? bienId : null;

  const [result] = await pool.execute(
    `INSERT INTO bienes_recibos
       (bien_inmueble_id, bien_mueble_id, tipo_servicio, periodo_facturacion, monto, documento_id, fecha_vencimiento_servicio)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      bienInmuebleId, bienMuebleId, tipo_servicio, periodo_facturacion,
      monto || 0, documentoId,
      fecha_vencimiento_servicio || null,
    ]
  );
  return result.insertId;
}

async function listarRecibos(bienId, tipoBien) {
  const isMueble = tipoBien === 'MUEBLE';
  const [rows] = await pool.execute(
    `SELECT br.*, d.titulo, a.nombre_archivo, a.ruta_almacenamiento, a.fecha_subida
     FROM bienes_recibos br
     JOIN documentos d ON d.id = br.documento_id
     LEFT JOIN archivos a ON a.documento_id = br.documento_id
     WHERE ${isMueble ? 'br.bien_mueble_id' : 'br.bien_inmueble_id'} = ?
     ORDER BY d.creado_en DESC`,
    [bienId]
  );
  return rows;
}

// ─── Buscar bien por documento_id (para obtener detalle en edición) ──────────

async function obtenerBienPorDocumento(documentoId) {
  // Intentar inmueble primero
  const [inmRows] = await pool.execute(
    `SELECT bi.*, a.ruta_almacenamiento AS archivo_path, d.estado_documento, d.publicado, 'INMUEBLE' AS tipo_bien
     FROM bienes_inmuebles bi
     JOIN documentos d ON d.id = bi.documento_id
     LEFT JOIN archivos a ON a.documento_id = d.id
     WHERE bi.documento_id = ?`,
    [documentoId]
  );
  if (inmRows[0]) return inmRows[0];
  // Intentar mueble
  const [mueRows] = await pool.execute(
    `SELECT bm.*, a.ruta_almacenamiento AS archivo_path, d.estado_documento, d.publicado, 'MUEBLE' AS tipo_bien
     FROM bienes_muebles bm
     JOIN documentos d ON d.id = bm.documento_id
     LEFT JOIN archivos a ON a.documento_id = d.id
     WHERE bm.documento_id = ?`,
    [documentoId]
  );
  return mueRows[0] || null;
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

// ─── Servicios de Bienes ──────────────────────────────────────────────────

async function listarServicios(bienInmuebleId) {
  const [rows] = await pool.execute(
    `SELECT id, bien_inmueble_id, tipo_servicio, periodo_facturacion, monto, 
            fecha_corte_notificacion, estado, creado_en, actualizado_en
     FROM bienes_servicios
     WHERE bien_inmueble_id = ?
     ORDER BY creado_en DESC`,
    [bienInmuebleId]
  );
  return rows;
}

async function crearServicio(bienInmuebleId, datos) {
  const {
    tipo_servicio, periodo_facturacion, monto, fecha_corte_notificacion, estado = 'activo'
  } = datos;

  const [result] = await pool.execute(
    `INSERT INTO bienes_servicios 
       (bien_inmueble_id, tipo_servicio, periodo_facturacion, monto, fecha_corte_notificacion, estado)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [bienInmuebleId, tipo_servicio, periodo_facturacion, monto || 0, fecha_corte_notificacion || null, estado]
  );
  return result.insertId;
}

async function actualizarServicio(servicioId, datos) {
  const {
    tipo_servicio, periodo_facturacion, monto, fecha_corte_notificacion, estado
  } = datos;

  await pool.execute(
    `UPDATE bienes_servicios SET
       tipo_servicio = ?, periodo_facturacion = ?, monto = ?, 
       fecha_corte_notificacion = ?, estado = ?, actualizado_en = NOW()
     WHERE id = ?`,
    [tipo_servicio, periodo_facturacion, monto || 0, fecha_corte_notificacion || null, estado || 'activo', servicioId]
  );
}

async function eliminarServicio(servicioId) {
  await pool.execute(
    `DELETE FROM bienes_servicios WHERE id = ?`,
    [servicioId]
  );
}

module.exports = {
  crearInmueble, obtenerInmueble, actualizarInmueble, listarInmuebles,
  crearMueble, actualizarMueble, listarMuebles,
  crearRecibo, listarRecibos,
  guardarSucesores, listarSucesores,
  obtenerBienPorDocumento,
  listarServicios, crearServicio, actualizarServicio, eliminarServicio,
};

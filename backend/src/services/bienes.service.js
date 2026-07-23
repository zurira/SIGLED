const documentoModel = require('../models/documento.model');
const bienesModel = require('../models/bienes.model');
const path = require('path');
const fs = require('fs');

// ─── Utilidad: eliminar archivo físico del disco ───────────────────────────
function borrarArchivoDisco(rutaRelativa) {
  if (!rutaRelativa) return;
  try {
    const nombreArchivo = path.basename(rutaRelativa);
    const rutaAbsoluta = path.join(__dirname, '..', '..', 'uploads', nombreArchivo);
    if (fs.existsSync(rutaAbsoluta)) fs.unlinkSync(rutaAbsoluta);
  } catch (err) {
    console.warn('No se pudo eliminar archivo físico:', rutaRelativa, err.message);
  }
}

function buildArchivoData(file) {
  if (!file) return null;
  return {
    nombre_archivo: file.originalname,
    ruta_almacenamiento: `/uploads/${file.filename}`,
    tipo_mime: file.mimetype,
    tamano_bytes: file.size,
  };
}

async function listar(usuarioId) {
  const inmuebles = await bienesModel.listarInmuebles(usuarioId);
  const muebles = await bienesModel.listarMuebles(usuarioId);
  return { inmuebles, muebles };
}

async function registrarInmueble(usuarioId, body, file) {
  const {
    tipo_bienes_inmuebles,
    titulo_propiedad,
  } = body;

  const categoriaId = await documentoModel.obtenerCategoriaId('BIENES');
  const archivoData = buildArchivoData(file);

  // Título dinámico según el subtipo
  const tituloDoc = titulo_propiedad || 'Bien Inmueble';

  const documentoId = await documentoModel.crearDocumento(
    usuarioId, categoriaId, tituloDoc, null, archivoData
  );

  if (body.publicado !== undefined) {
    await documentoModel.actualizarPublicado(documentoId, usuarioId, body.publicado === 'true');
  }

  // Mapear nuevo campo tipo_bienes_inmuebles → tipo_inmueble (columna en BD)
  const datosParaModel = {
    ...body,
    tipo_inmueble: tipo_bienes_inmuebles || body.tipo_inmueble,
  };

  const inmuebleId = await bienesModel.crearInmueble(documentoId, datosParaModel);

  // Guardar sucesores si los hay (para terrenos/parcelas)
  const sucesores = JSON.parse(body.sucesores || '[]');
  if (sucesores.length > 0 && bienesModel.guardarSucesores) {
    await bienesModel.guardarSucesores(inmuebleId, sucesores);
  }

  return documentoId;
}

async function registrarMueble(usuarioId, body, file) {
  const { tipo_bienes_muebles, numero_serie, marca, modelo_anio, funcion } = body;

  // Validar NIV para vehículos
  if (tipo_bienes_muebles === 'VEHICULO' && numero_serie && numero_serie.length !== 17) {
    throw { status: 400, message: 'El número de serie (NIV) del vehículo debe tener exactamente 17 caracteres.' };
  }

  const categoriaId = await documentoModel.obtenerCategoriaId('BIENES');
  const archivoData = buildArchivoData(file);

  // Título dinámico
  let tituloDoc;
  if (tipo_bienes_muebles === 'VEHICULO') {
    tituloDoc = `${marca || ''} ${modelo_anio || ''}`.trim() || 'Vehículo';
  } else {
    tituloDoc = `${marca || ''} ${modelo_anio || ''}`.trim() || funcion || 'Bien Mueble';
  }

  const documentoId = await documentoModel.crearDocumento(
    usuarioId, categoriaId, tituloDoc, null, archivoData
  );

  if (body.publicado !== undefined) {
    await documentoModel.actualizarPublicado(documentoId, usuarioId, body.publicado === 'true');
  }

  // Mapear tipo_bienes_muebles → tipo_mueble (columna en BD)
  const datosParaModel = {
    ...body,
    tipo_mueble: tipo_bienes_muebles || body.tipo_mueble,
  };

  await bienesModel.crearMueble(documentoId, datosParaModel);
  return documentoId;
}

async function registrarRecibo(usuarioId, body, file) {
  const { bien_id, tipo_bien, tipo_servicio, periodo_facturacion } = body;
  if (!bien_id || !tipo_servicio || !periodo_facturacion) {
    throw { status: 400, message: 'Faltan campos obligatorios para el recibo.' };
  }
  const categoriaId = await documentoModel.obtenerCategoriaId('BIENES');
  const archivoData = buildArchivoData(file);
  const documentoId = await documentoModel.crearDocumento(
    usuarioId, categoriaId, `Recibo ${tipo_servicio} - ${periodo_facturacion}`, null, archivoData
  );
  await bienesModel.crearRecibo(documentoId, bien_id, tipo_bien, body);
  return documentoId;
}

async function listarRecibos(inmuebleId) {
  return bienesModel.listarRecibos(inmuebleId);
}

async function eliminar(documentoId, usuarioId) {
  const eliminado = await documentoModel.eliminarDocumento(documentoId, usuarioId);
  if (!eliminado) throw { status: 404, message: 'Bien no encontrado.' };
}

// ─── Obtener detalle de un bien por documento_id ──────────────────────────
async function obtener(documentoId, usuarioId) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };
  const bien = await bienesModel.obtenerBienPorDocumento(documentoId);
  if (!bien) throw { status: 404, message: 'Bien no encontrado.' };
  
  // Obtener archivos asociados al documento
  const archivos = await documentoModel.listarArchivos(documentoId);
  
  // Obtener recibos para ambos tipos
  const recibos = await bienesModel.listarRecibos(bien.id, bien.tipo_bien);
  return { ...bien, archivos, recibos };
}

// ─── Actualizar bien inmueble ─────────────────────────────────────────────
async function actualizarInmueble(documentoId, usuarioId, body, file) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };

  const bien = await bienesModel.obtenerBienPorDocumento(documentoId);
  if (!bien || bien.tipo_bien !== 'INMUEBLE') throw { status: 404, message: 'Inmueble no encontrado.' };

  // Reemplazar archivo físico si llega uno nuevo
  if (file) {
    if (bien.archivo_path) borrarArchivoDisco(bien.archivo_path);
    const archivoData = buildArchivoData(file);
    await documentoModel.reemplazarDocumento(documentoId, usuarioId, archivoData);
  }

  await bienesModel.actualizarInmueble(bien.id, body);

  if (body.estado_documento) {
    const esPublicado = body.estado_documento === 'publicado';
    await documentoModel.actualizarPublicado(documentoId, usuarioId, esPublicado);
  }
}

// ─── Actualizar bien mueble ───────────────────────────────────────────────
async function actualizarMueble(documentoId, usuarioId, body, file) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };

  const bien = await bienesModel.obtenerBienPorDocumento(documentoId);
  if (!bien || bien.tipo_bien !== 'MUEBLE') throw { status: 404, message: 'Bien mueble no encontrado.' };

  // Reemplazar archivo físico si llega uno nuevo
  if (file) {
    if (bien.archivo_path) borrarArchivoDisco(bien.archivo_path);
    const archivoData = buildArchivoData(file);
    await documentoModel.reemplazarDocumento(documentoId, usuarioId, archivoData);
  }

  await bienesModel.actualizarMueble(bien.id, body);

  if (body.estado_documento) {
    const esPublicado = body.estado_documento === 'publicado';
    await documentoModel.actualizarPublicado(documentoId, usuarioId, esPublicado);
  }
}

// ─── Servicios de Bienes ──────────────────────────────────────────────────

async function listarServicios(bienInmuebleId) {
  return bienesModel.listarServicios(bienInmuebleId);
}

async function registrarServicio(bienInmuebleId, body) {
  const { tipo_servicio, periodo_facturacion, monto, fecha_corte_notificacion } = body;
  
  if (!tipo_servicio || !periodo_facturacion || !monto) {
    throw { status: 400, message: 'Faltan campos obligatorios para el servicio.' };
  }

  const servicioId = await bienesModel.crearServicio(bienInmuebleId, body);
  return servicioId;
}

async function actualizarServicio(servicioId, body) {
  const { tipo_servicio, periodo_facturacion, monto } = body;
  
  if (!tipo_servicio || !periodo_facturacion || !monto) {
    throw { status: 400, message: 'Faltan campos obligatorios para el servicio.' };
  }

  await bienesModel.actualizarServicio(servicioId, body);
}

async function eliminarServicio(servicioId) {
  await bienesModel.eliminarServicio(servicioId);
}

module.exports = {
  listar, registrarInmueble, registrarMueble, registrarRecibo,
  listarRecibos, eliminar,
  obtener, actualizarInmueble, actualizarMueble,
  listarServicios, registrarServicio, actualizarServicio, eliminarServicio,
};

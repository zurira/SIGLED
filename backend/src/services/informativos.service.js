const documentoModel = require('../models/documento.model');
const informativosModel = require('../models/informativos.model');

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
  const informativos = await informativosModel.listarInformativos(usuarioId);
  const tipos = await informativosModel.listarTiposInformativo();
  return { informativos, tipos };
}

async function registrar(usuarioId, body, files) {
  const { tipo_informativo_id, titulo, usuario, contrasena } = body;
  if (!tipo_informativo_id || !titulo || !usuario || !contrasena) {
    throw { status: 400, message: 'Faltan campos obligatorios.' };
  }
  const categoriaId = await documentoModel.obtenerCategoriaId('INFORMATIVOS');
  const documentoId = await documentoModel.crearDocumento(
    usuarioId, categoriaId, titulo, body.descripcion || null, null
  );
  if (body.publicado !== undefined) {
    await documentoModel.actualizarPublicado(documentoId, usuarioId, body.publicado === 'true');
  }
  if (body.estado_documento) {
    await documentoModel.actualizarEstadoDocumento(documentoId, usuarioId, body.estado_documento);
    if (body.estado_documento === 'publicado') {
      await documentoModel.actualizarPublicado(documentoId, usuarioId, true);
    }
  }
  for (const file of (files || [])) {
    const archivoData = buildArchivoData(file);
    if (archivoData) await documentoModel.guardarArchivo(documentoId, archivoData);
  }
  await informativosModel.crearInformativo(documentoId, body);
  return documentoId;
}

async function obtener(documentoId, usuarioId) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };
  const info = await informativosModel.obtenerInformativo(documentoId);
  if (!info) throw { status: 404, message: 'Acceso no encontrado.' };
  const archivos = await documentoModel.listarArchivos(documentoId);
  return { ...info, archivos };
}

async function actualizar(documentoId, usuarioId, body, files) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };
  const info = await informativosModel.obtenerInformativo(documentoId);

  // Eliminar archivos marcados para borrar
  if (body.archivos_eliminar) {
    let ids = [];
    try { ids = JSON.parse(body.archivos_eliminar); } catch (e) {}
    for (const archivoId of ids) {
      await documentoModel.eliminarArchivo(archivoId, documentoId);
    }
  }

  await informativosModel.actualizarInformativo(info.id, body);
  for (const file of (files || [])) {
    await documentoModel.guardarArchivo(documentoId, buildArchivoData(file));
  }
  if (body.estado_documento) {
    await documentoModel.actualizarEstadoDocumento(documentoId, usuarioId, body.estado_documento);
  }
}

async function eliminar(documentoId, usuarioId) {
  const eliminado = await documentoModel.eliminarDocumento(documentoId, usuarioId);
  if (!eliminado) throw { status: 404, message: 'Acceso no encontrado.' };
}

module.exports = { listar, registrar, obtener, actualizar, eliminar };

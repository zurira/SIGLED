const documentoModel = require('../models/documento.model');
const fiscalModel = require('../models/fiscal.model');
const { buildArchivoData, parseBoolean } = require('../utils/documentos.util');

async function listar(usuarioId) {
  const fiscales = await fiscalModel.listarFiscales(usuarioId);
  return { fiscales };
}

async function registrar(usuarioId, body, files) {
  const rfcDuplicado = await fiscalModel.rfcExiste(body.rfc, usuarioId);
  if (rfcDuplicado) {
    throw { status: 409, message: 'Este RFC ya está registrado en tu cuenta.' };
  }
  const categoriaId = await documentoModel.obtenerCategoriaId('FISCAL');
  const documentoId = await documentoModel.crearDocumento(
    usuarioId, categoriaId, `Perfil Fiscal RFC ${body.rfc}`, null, null
  );
  if (body.publicado !== undefined) {
    await documentoModel.actualizarPublicado(documentoId, usuarioId, parseBoolean(body.publicado));
  }
  if (body.estado_documento) {
    await documentoModel.actualizarEstadoDocumento(documentoId, usuarioId, body.estado_documento);
    if (body.estado_documento === 'publicado') {
      await documentoModel.actualizarPublicado(documentoId, usuarioId, true);
    }
  }
  // Guardar todos los archivos enviados
  for (const file of (files || [])) {
    const archivoData = buildArchivoData(file);
    if (archivoData) await documentoModel.guardarArchivo(documentoId, archivoData);
  }
  await fiscalModel.crearFiscal(documentoId, body);
  return documentoId;
}

async function obtener(documentoId, usuarioId) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };
  const fiscal = await fiscalModel.obtenerFiscal(documentoId);
  if (!fiscal) throw { status: 404, message: 'Perfil fiscal no encontrado.' };
  const archivos = await documentoModel.listarArchivos(documentoId);
  return { ...fiscal, archivos };
}

async function actualizar(documentoId, usuarioId, body, files) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };
  const fiscal = await fiscalModel.obtenerFiscal(documentoId);

  // Eliminar archivos marcados para borrar
  if (body.archivos_eliminar) {
    let ids = [];
    try { ids = JSON.parse(body.archivos_eliminar); } catch (e) {}
    for (const archivoId of ids) {
      await documentoModel.eliminarArchivo(archivoId, documentoId);
    }
  }

  await fiscalModel.actualizarFiscal(fiscal.id, body);

  // Guardar todos los nuevos archivos enviados
  for (const file of (files || [])) {
    const archivoData = buildArchivoData(file);
    if (archivoData) await documentoModel.guardarArchivo(documentoId, archivoData);
  }
  if (body.estado_documento) {
    await documentoModel.actualizarEstadoDocumento(documentoId, usuarioId, body.estado_documento);
  }
}

async function eliminar(documentoId, usuarioId) {
  const eliminado = await documentoModel.eliminarDocumento(documentoId, usuarioId);
  if (!eliminado) throw { status: 404, message: 'Perfil fiscal no encontrado.' };
}

module.exports = { listar, registrar, obtener, actualizar, eliminar };

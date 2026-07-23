const documentoModel = require('../models/documento.model');
const fiscalModel = require('../models/fiscal.model');
const { buildArchivoData, parseBoolean } = require('../utils/documentos.util');

async function listar(usuarioId) {
  const fiscales = await fiscalModel.listarFiscales(usuarioId);
  return { fiscales };
}

async function registrar(usuarioId, body, file) {
  const rfcDuplicado = await fiscalModel.rfcExiste(body.rfc, usuarioId);
  if (rfcDuplicado) {
    throw { status: 409, message: 'Este RFC ya está registrado en tu cuenta.' };
  }
  const categoriaId = await documentoModel.obtenerCategoriaId('FISCAL');
  const archivoData = buildArchivoData(file);
  const documentoId = await documentoModel.crearDocumento(
    usuarioId, categoriaId, `Perfil Fiscal RFC ${body.rfc}`, null, archivoData
  );
  if (body.publicado !== undefined) {
    await documentoModel.actualizarPublicado(documentoId, usuarioId, parseBoolean(body.publicado));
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

async function actualizar(documentoId, usuarioId, body, file) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };
  const fiscal = await fiscalModel.obtenerFiscal(documentoId);
  await fiscalModel.actualizarFiscal(fiscal.id, body);
  if (file) {
    await documentoModel.guardarArchivo(documentoId, buildArchivoData(file));
  }
}

async function eliminar(documentoId, usuarioId) {
  const eliminado = await documentoModel.eliminarDocumento(documentoId, usuarioId);
  if (!eliminado) throw { status: 404, message: 'Perfil fiscal no encontrado.' };
}

module.exports = { listar, registrar, obtener, actualizar, eliminar };

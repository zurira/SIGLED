const documentoModel = require('../models/documento.model');
const finanzasModel = require('../models/finanzas.model');
const { buildArchivoData, parseJsonField, parseBoolean } = require('../utils/documentos.util');

async function listar(usuarioId) {
  const docs = await documentoModel.listarPorCategoria(usuarioId, 'FINANZAS');
  return { documentos: docs };
}

async function registrar(usuarioId, body, file) {
  const { clabe, banco, descripcion } = body;
  if (!clabe || !/^\d{18}$/.test(clabe)) {
    throw { status: 400, message: 'La CLABE debe contener exactamente 18 dígitos numéricos.' };
  }
  const existeClabe = await finanzasModel.clabeExiste(clabe);
  if (existeClabe) {
    throw { status: 409, message: 'CLABE ya existente, introduzca otra.' };
  }
  const categoriaId = await documentoModel.obtenerCategoriaId('FINANZAS');
  const archivoData = buildArchivoData(file);
  const documentoId = await documentoModel.crearDocumento(
    usuarioId, categoriaId, `Cuenta ${banco}`, descripcion, archivoData
  );
  if (body.publicado !== undefined) {
    await documentoModel.actualizarPublicado(documentoId, usuarioId, parseBoolean(body.publicado));
  }
  const finanzaId = await finanzasModel.crearFinanza(documentoId, body);
  const beneficiarios = parseJsonField(body.beneficiarios);
  if (beneficiarios.length > 0) {
    await finanzasModel.guardarBeneficiarios(finanzaId, beneficiarios);
  }
  const inversiones = parseJsonField(body.inversiones);
  if (inversiones.length > 0) {
    await finanzasModel.guardarInversiones(finanzaId, inversiones);
  }
  return documentoId;
}

async function obtener(documentoId) {
  const finanza = await finanzasModel.obtenerFinanza(documentoId);
  if (!finanza) throw { status: 404, message: 'Cuenta no encontrada.' };
  const beneficiarios = await finanzasModel.listarBeneficiarios(finanza.id);
  const inversiones = await finanzasModel.listarInversiones(finanza.id);
  return { finanza, beneficiarios, inversiones };
}

async function actualizar(documentoId, usuarioId, body, file) {
  const propio = await documentoModel.verificarPropiedad(documentoId, usuarioId);
  if (!propio) throw { status: 403, message: 'Acceso no autorizado.' };
  const finanza = await finanzasModel.obtenerFinanza(documentoId);
  await finanzasModel.actualizarFinanza(finanza.id, body);
  const beneficiarios = parseJsonField(body.beneficiarios);
  await finanzasModel.guardarBeneficiarios(finanza.id, beneficiarios);
  const inversiones = parseJsonField(body.inversiones);
  await finanzasModel.guardarInversiones(finanza.id, inversiones);
  if (file) {
    await documentoModel.guardarArchivo(documentoId, buildArchivoData(file));
  }
}

async function eliminar(documentoId, usuarioId) {
  const eliminado = await documentoModel.eliminarDocumento(documentoId, usuarioId);
  if (!eliminado) throw { status: 404, message: 'Cuenta no encontrada.' };
}

module.exports = { listar, registrar, obtener, actualizar, eliminar };

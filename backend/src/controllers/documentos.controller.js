// src/controllers/documento.controller.js
const documentoService = require('../services/documentos.service');
const { buildArchivoData } = require('../helpers/utils');

const handleError = (res, err) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: 'Error interno del servidor.' });
};

async function listarDocumentos(req, res) {
  try {
    const { categoria_id } = req.query; // Permite filtrar opcionalmente si el frontend lo pide
    const documentos = await documentoService.listar(req.usuario.id, categoria_id);
    return res.json({ documentos });
  } catch (e) {
    return handleError(res, e);
  }
}

async function obtenerDocumento(req, res) {
  try {
    const { id } = req.params;
    const documento = await documentoService.obtenerPorId(id, req.usuario.id);
    return res.json({ documento });
  } catch (e) {
    return handleError(res, e);
  }
}

async function actualizarDocumento(req, res) {
  try {
    const { id } = req.params;
    const archivoData = buildArchivoData(req.file);

    const resultado = await documentoService.actualizarDocumento(
        id,
        req.usuario.id,
        req.body,
        archivoData
    );
    return res.json(resultado);
  } catch (e) {
    return handleError(res, e);
  }
}

async function eliminarDocumento(req, res) {
  try {
    const { id } = req.params;
    const resultado = await documentoService.eliminarDocumento(id, req.usuario.id);
    return res.json(resultado);
  } catch (e) {
    return handleError(res, e);
  }
}

async function cambiarEstado(req, res) {
  try {
    const { documentoId } = req.params;
    const { estado_documento } = req.body;
    const resultado = await documentoService.cambiarEstado(documentoId, req.usuario.id, estado_documento);
    return res.json(resultado);
  } catch (e) {
    return handleError(res, e);
  }
}

module.exports = {
  listarDocumentos,
  obtenerDocumento,
  actualizarDocumento,
  eliminarDocumento,
  cambiarEstado
};
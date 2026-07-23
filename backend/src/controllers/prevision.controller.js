const previsionService = require('../services/prevision.service');
const documentoModel = require('../models/documento.model');

const handleError = (res, err) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: 'Error interno del servidor.' });
};

async function listar(req, res) {
  try {
    return res.json(await previsionService.listar(req.usuario.id));
  } catch (e) { return handleError(res, e); }
}

async function registrarSeguro(req, res) {
  try {
    await previsionService.registrarSeguro(req.usuario.id, req.body, req.file);
    return res.status(201).json({ mensaje: 'Póliza de seguro registrada correctamente.' });
  } catch (e) { return handleError(res, e); }
}

async function registrarAfore(req, res) {
  try {
    await previsionService.registrarAfore(req.usuario.id, req.body, req.file);
    return res.status(201).json({ mensaje: 'Registro de AFORE guardado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

async function obtener(req, res) {
  try {
    return res.json(await previsionService.obtener(req.params.documentoId, req.usuario.id));
  } catch (e) { return handleError(res, e); }
}

async function eliminar(req, res) {
  try {
    await previsionService.eliminar(req.params.id, req.usuario.id);
    return res.json({ mensaje: 'Registro eliminado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

async function actualizarSeguro(req, res) {
  try {
    await previsionService.actualizarSeguro(req.params.documentoId, req.usuario.id, req.body, req.file);
    return res.json({ mensaje: 'Póliza de seguro actualizada correctamente.' });
  } catch (e) { return handleError(res, e); }
}

async function actualizarAfore(req, res) {
  try {
    await previsionService.actualizarAfore(req.params.documentoId, req.usuario.id, req.body, req.file);
    return res.json({ mensaje: 'AFORE actualizado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

// ─── Publicar / Despublicar (compartido entre todas las categorías) ──────────
async function togglePublicado(req, res) {
  try {
    const { documentoId } = req.params;
    const { publicado } = req.body;
    const propio = await documentoModel.verificarPropiedad(documentoId, req.usuario.id);
    if (!propio) return res.status(403).json({ error: 'Acceso no autorizado.' });
    await documentoModel.actualizarPublicado(documentoId, req.usuario.id, !!publicado);
    return res.json({ mensaje: publicado ? 'Documento publicado.' : 'Guardado como borrador.' });
  } catch (e) { return handleError(res, e); }
}

module.exports = {
  listar, registrarSeguro, registrarAfore, obtener, eliminar,
  actualizarSeguro, actualizarAfore, togglePublicado,
};

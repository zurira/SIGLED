const informativosService = require('../services/informativos.service');

const handleError = (res, err) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: 'Error interno del servidor.' });
};

async function listar(req, res) {
  try {
    return res.json(await informativosService.listar(req.usuario.id));
  } catch (e) { return handleError(res, e); }
}

async function registrar(req, res) {
  try {
    await informativosService.registrar(req.usuario.id, req.body, req.file);
    return res.status(201).json({ mensaje: 'Acceso digital registrado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

async function obtener(req, res) {
  try {
    return res.json({ informativo: await informativosService.obtener(req.params.documentoId, req.usuario.id) });
  } catch (e) { return handleError(res, e); }
}

async function actualizar(req, res) {
  try {
    await informativosService.actualizar(req.params.documentoId, req.usuario.id, req.body, req.file);
    return res.json({ mensaje: 'El registro ha sido actualizado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

async function eliminar(req, res) {
  try {
    await informativosService.eliminar(req.params.id, req.usuario.id);
    return res.json({ mensaje: 'Acceso digital eliminado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

module.exports = { listar, registrar, obtener, actualizar, eliminar };

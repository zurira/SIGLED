const fiscalService = require('../services/fiscal.service');

const handleError = (res, err) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: 'Error interno del servidor.' });
};

async function listar(req, res) {
  try {
    return res.json(await fiscalService.listar(req.usuario.id));
  } catch (e) { return handleError(res, e); }
}

async function registrar(req, res) {
  try {
    const id = await fiscalService.registrar(req.usuario.id, req.body, req.files || []);
    return res.status(201).json({ mensaje: 'Perfil fiscal registrado correctamente.', documento_id: id });
  } catch (e) { return handleError(res, e); }
}

async function obtener(req, res) {
  try {
    return res.json(await fiscalService.obtener(req.params.documentoId, req.usuario.id));
  } catch (e) { return handleError(res, e); }
}

async function actualizar(req, res) {
  try {
    await fiscalService.actualizar(req.params.documentoId, req.usuario.id, req.body, req.files || []);
    return res.json({ mensaje: 'Perfil fiscal actualizado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

async function eliminar(req, res) {
  try {
    await fiscalService.eliminar(req.params.id, req.usuario.id);
    return res.json({ mensaje: 'Perfil fiscal eliminado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

module.exports = { listar, registrar, obtener, actualizar, eliminar };

const testamentoService = require('../services/testamento.service');

const handleError = (res, err) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: 'Error interno del servidor.' });
};

async function listar(req, res) {
  try {
    return res.json(await testamentoService.listar(req.usuario.id));
  } catch (e) { return handleError(res, e); }
}

async function registrar(req, res) {
  try {
    await testamentoService.registrar(req.usuario.id, req.body, req.files || []);
    return res.status(201).json({ mensaje: 'Testamento registrado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

async function obtener(req, res) {
  try {
    return res.json(await testamentoService.obtener(req.params.documentoId, req.usuario.id));
  } catch (e) { return handleError(res, e); }
}

async function actualizar(req, res) {
  try {
    await testamentoService.actualizar(req.params.documentoId, req.usuario.id, req.body, req.files || []);
    return res.json({ mensaje: 'Testamento actualizado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

async function eliminar(req, res) {
  try {
    await testamentoService.eliminar(req.params.id, req.usuario.id);
    return res.json({ mensaje: 'Testamento eliminado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

module.exports = { listar, registrar, obtener, actualizar, eliminar };

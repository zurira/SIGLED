const identidadService = require('../services/identidad.service');

const handleError = (res, err) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: 'Error interno del servidor.' });
};

async function listar(req, res) {
  try {
    const data = await identidadService.listar(req.usuario.id);
    return res.json(data);
  } catch (e) {
    return handleError(res, e);
  }
}

async function registrar(req, res) {
  try {
    const documentoId = await identidadService.registrar(req.usuario.id, req.body, req.files);
    return res.status(201).json({
      mensaje: 'Expediente de identidad registrado con éxito.',
      documento_id: documentoId
    });
  } catch (e) {
    return handleError(res, e);
  }
}

async function actualizar(req, res) {
  try {
    const id = req.params.documentoId || req.params.id; // compatibilidad con ambas rutas
    const resultado = await identidadService.actualizar(id, req.usuario.id, req.body, req.files);
    return res.json(resultado);
  } catch (e) {
    return handleError(res, e);
  }
}

async function eliminar(req, res) {
  try {
    const id = req.params.documentoId || req.params.id; // compatibilidad con ambas rutas
    const resultado = await identidadService.eliminar(id, req.usuario.id);
    return res.json(resultado);
  } catch (e) {
    return handleError(res, e);
  }
}

module.exports = {
  listar,
  registrar,
  actualizar,
  eliminar
};
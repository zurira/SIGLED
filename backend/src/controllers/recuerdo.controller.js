const RecuerdoService = require('../services/recuerdo.service');

const handleError = (res, err) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: 'Error interno del servidor.' });
};

// POST /api/recuerdos
exports.crear = async (req, res) => {
  try {
    // usuario_id viene del token JWT — nunca del body
    const id = await RecuerdoService.crearRecuerdo(req.usuario.id, req.body);
    res.status(201).json({ id, message: 'Recuerdo creado' });
  } catch (err) { return handleError(res, err); }
};

// GET /api/recuerdos  (sin usuario_id en URL)
exports.listar = async (req, res) => {
  try {
    const recuerdos = await RecuerdoService.listarRecuerdos(req.usuario.id);
    res.json(recuerdos);
  } catch (err) { return handleError(res, err); }
};

// GET /api/recuerdos/detalle/:id
exports.obtener = async (req, res) => {
  try {
    const recuerdo = await RecuerdoService.obtenerRecuerdo(req.params.id, req.usuario.id);
    res.json(recuerdo);
  } catch (err) { return handleError(res, err); }
};

// PUT /api/recuerdos/:id
exports.actualizar = async (req, res) => {
  try {
    const result = await RecuerdoService.actualizarRecuerdo(req.params.id, req.usuario.id, req.body);
    res.json(result);
  } catch (err) { return handleError(res, err); }
};

// DELETE /api/recuerdos/:id
exports.eliminar = async (req, res) => {
  try {
    const result = await RecuerdoService.eliminarRecuerdo(req.params.id, req.usuario.id);
    res.json(result);
  } catch (err) { return handleError(res, err); }
};

const bienesService = require('../services/bienes.service');

const handleError = (res, err) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: 'Error interno del servidor.' });
};

async function listar(req, res) {
  try {
    return res.json(await bienesService.listar(req.usuario.id));
  } catch (e) { return handleError(res, e); }
}

async function registrarInmueble(req, res) {
  try {
    const id = await bienesService.registrarInmueble(req.usuario.id, req.body, req.file);
    return res.status(201).json({ mensaje: 'Bien inmueble registrado correctamente.', documento_id: id });
  } catch (e) { return handleError(res, e); }
}

async function registrarMueble(req, res) {
  try {
    const id = await bienesService.registrarMueble(req.usuario.id, req.body, req.file);
    return res.status(201).json({ mensaje: 'Bien mueble registrado correctamente.', documento_id: id });
  } catch (e) { return handleError(res, e); }
}

async function registrarRecibo(req, res) {
  try {
    await bienesService.registrarRecibo(req.usuario.id, req.body, req.file);
    return res.status(201).json({ mensaje: 'Recibo de servicio registrado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

async function listarRecibos(req, res) {
  try {
    const recibos = await bienesService.listarRecibos(req.params.inmuebleId);
    return res.json({ recibos });
  } catch (e) { return handleError(res, e); }
}

async function obtener(req, res) {
  try {
    const bien = await bienesService.obtener(req.params.documentoId, req.usuario.id);
    return res.json(bien);
  } catch (e) { return handleError(res, e); }
}

async function actualizarInmueble(req, res) {
  try {
    await bienesService.actualizarInmueble(req.params.documentoId, req.usuario.id, req.body, req.file);
    return res.json({ mensaje: 'Bien inmueble actualizado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

async function actualizarMueble(req, res) {
  try {
    await bienesService.actualizarMueble(req.params.documentoId, req.usuario.id, req.body, req.file);
    return res.json({ mensaje: 'Bien mueble actualizado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

async function eliminar(req, res) {
  try {
    await bienesService.eliminar(req.params.id, req.usuario.id);
    return res.json({ mensaje: 'Bien eliminado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

async function listarServicios(req, res) {
  try {
    const servicios = await bienesService.listarServicios(req.params.inmuebleId);
    return res.json(servicios);
  } catch (e) { return handleError(res, e); }
}

async function registrarServicio(req, res) {
  try {
    const id = await bienesService.registrarServicio(req.params.inmuebleId, req.body);
    return res.status(201).json({ mensaje: 'Servicio registrado correctamente.', servicio_id: id });
  } catch (e) { return handleError(res, e); }
}

async function actualizarServicio(req, res) {
  try {
    await bienesService.actualizarServicio(req.params.servicioId, req.body);
    return res.json({ mensaje: 'Servicio actualizado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

async function eliminarServicio(req, res) {
  try {
    await bienesService.eliminarServicio(req.params.servicioId);
    return res.json({ mensaje: 'Servicio eliminado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

module.exports = {
  listar, registrarInmueble, registrarMueble, registrarRecibo,
  listarRecibos, obtener, actualizarInmueble, actualizarMueble, eliminar,
  listarServicios, registrarServicio, actualizarServicio, eliminarServicio,
};

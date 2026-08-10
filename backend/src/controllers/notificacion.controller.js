const notifService = require('../services/notificacion.service');

const handleError = (res, err) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: 'Error interno del servidor.' });
};


async function listar(req, res) {
  try {
    const soloNoLeidas = req.query.soloNoLeidas === 'true';
    const notifs = await notifService.listar(req.usuario.id, soloNoLeidas);
    const total  = await notifService.contarNoLeidas(req.usuario.id);
    return res.json({ notificaciones: notifs, no_leidas: total });
  } catch (e) { return handleError(res, e); }
}

async function contador(req, res) {
  try {
    const total = await notifService.contarNoLeidas(req.usuario.id);
    return res.json({ no_leidas: total });
  } catch (e) { return handleError(res, e); }
}

async function marcarLeida(req, res) {
  try {
    await notifService.marcarLeida(req.params.id, req.usuario.id);
    return res.json({ mensaje: 'Notificación marcada como leída.' });
  } catch (e) { return handleError(res, e); }
}

async function marcarTodasLeidas(req, res) {
  try {
    await notifService.marcarTodasLeidas(req.usuario.id);
    return res.json({ mensaje: 'Todas las notificaciones marcadas como leídas.' });
  } catch (e) { return handleError(res, e); }
}

async function eliminar(req, res) {
  try {
    await notifService.eliminar(req.params.id, req.usuario.id);
    return res.json({ mensaje: 'Notificación eliminada.' });
  } catch (e) { return handleError(res, e); }
}

module.exports = { listar, contador, marcarLeida, marcarTodasLeidas, eliminar };

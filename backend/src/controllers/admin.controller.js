const adminService = require('../services/admin.service');

const handleError = (res, err) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error('[Admin]', err);
  return res.status(500).json({ error: 'Error interno del servidor.' });
};

const getAdminId = (req) => req.usuario?.id ?? null;
const getAdminIp = (req) => req.ip ?? req.socket?.remoteAddress ?? null;

// GET /api/admin/metricas
async function metricas(req, res) {
  try {
    const datos = await adminService.obtenerMetricas();
    return res.json(datos);
  } catch (e) { return handleError(res, e); }
}

// GET /api/admin/notificaciones?soloNoLeidas=true
async function getNotificaciones(req, res) {
  try {
    const soloNoLeidas = req.query.soloNoLeidas === 'true';
    const datos = await adminService.obtenerNotificaciones(getAdminId(req), soloNoLeidas);
    return res.json({ notificaciones: datos });
  } catch (e) { return handleError(res, e); }
}

// PATCH /api/admin/notificaciones/:id/leer
async function leerNotificacion(req, res) {
  try {
    await adminService.marcarNotificacionLeida(req.params.id, getAdminId(req));
    return res.json({ ok: true });
  } catch (e) { return handleError(res, e); }
}

// PATCH /api/admin/notificaciones/leer-todas
async function leerTodasNotificaciones(req, res) {
  try {
    await adminService.marcarTodasLeidas(getAdminId(req));
    return res.json({ ok: true });
  } catch (e) { return handleError(res, e); }
}

// GET /api/admin/perfil
async function obtenerPerfil(req, res) {
  try {
    const perfil = await adminService.obtenerPerfil(getAdminId(req));
    return res.json(perfil);
  } catch (e) { return handleError(res, e); }
}

// PUT /api/admin/perfil
async function actualizarPerfil(req, res) {
  try {
    const { telefono, empresa_nombre_comercial, empresa_logo_url, tfa_habilitado } = req.body;
    await adminService.actualizarPerfil(
      getAdminId(req),
      { telefono, empresa_nombre_comercial, empresa_logo_url, tfa_habilitado },
      getAdminId(req), getAdminIp(req)
    );
    return res.json({ mensaje: 'Perfil actualizado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

// PUT /api/admin/perfil/contrasena
async function cambiarContrasena(req, res) {
  try {
    const { contrasena_actual, contrasena_nueva } = req.body;
    if (!contrasena_actual || !contrasena_nueva)
      return res.status(400).json({ error: 'Debe proporcionar la contrasena actual y la nueva.' });
    if (contrasena_nueva.length < 8)
      return res.status(400).json({ error: 'La nueva contrasena debe tener al menos 8 caracteres.' });
    await adminService.cambiarContrasena(
      getAdminId(req),
      { contrasena_actual, contrasena_nueva },
      getAdminId(req), getAdminIp(req)
    );
    return res.json({ mensaje: 'Contrasena actualizada correctamente.' });
  } catch (e) { return handleError(res, e); }
}

// GET /api/admin/titulares?pagina=1&busqueda=...
async function listarTitulares(req, res) {
  try {
    const pagina    = parseInt(req.query.pagina    || '1', 10);
    const porPagina = parseInt(req.query.porPagina || '20', 10);
    const busqueda  = req.query.busqueda || '';
    const datos = await adminService.listarTitulares({ pagina, porPagina, busqueda });
    return res.json(datos);
  } catch (e) { return handleError(res, e); }
}

// GET /api/admin/titulares/:id
async function obtenerTitular(req, res) {
  try {
    const titular = await adminService.obtenerTitular(req.params.id);
    return res.json(titular);
  } catch (e) { return handleError(res, e); }
}

// POST /api/admin/titulares
async function crearTitular(req, res) {
  try {
    const { nombre_completo, correo } = req.body;
    const resultado = await adminService.crearTitular({
      nombre_completo, correo,
      adminId: getAdminId(req), adminIp: getAdminIp(req),
    });
    return res.status(201).json({
      mensaje: 'Titular creado. Las credenciales fueron enviadas por correo.',
      id: resultado.id,
    });
  } catch (e) { return handleError(res, e); }
}

// PUT /api/admin/titulares/:id
async function actualizarTitular(req, res) {
  try {
    const { nombre_completo, correo } = req.body;
    await adminService.actualizarTitular(
      req.params.id, { nombre_completo, correo },
      getAdminId(req), getAdminIp(req)
    );
    return res.json({ mensaje: 'Titular actualizado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

// PATCH /api/admin/titulares/:id/bloquear
async function bloquearUsuario(req, res) {
  try {
    const horas = parseInt(req.body.horas || '24', 10);
    await adminService.bloquearUsuario(req.params.id, horas, getAdminId(req), getAdminIp(req));
    return res.json({ mensaje: `Cuenta bloqueada por ${horas} hora(s).` });
  } catch (e) { return handleError(res, e); }
}

// PATCH /api/admin/titulares/:id/desbloquear
async function desbloquearUsuario(req, res) {
  try {
    await adminService.desbloquearUsuario(req.params.id, getAdminId(req), getAdminIp(req));
    return res.json({ mensaje: 'Cuenta desbloqueada correctamente.' });
  } catch (e) { return handleError(res, e); }
}

// DELETE /api/admin/titulares/:id
async function eliminarTitular(req, res) {
  try {
    await adminService.eliminarTitular(req.params.id, getAdminId(req), getAdminIp(req));
    return res.json({ mensaje: 'Titular desactivado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

// POST /api/admin/titulares/:id/activar
async function activarTitular(req, res) {
  try {
    await adminService.activarTitular(req.params.id, getAdminId(req), getAdminIp(req));
    return res.json({ mensaje: 'Titular activado correctamente.' });
  } catch (e) { return handleError(res, e); }
}

// PATCH /api/admin/titulares/:id/restablecer-acceso
async function restablecerAcceso(req, res) {
  try {
    const { nuevo_correo } = req.body;
    const resultado = await adminService.restablecerAccesoTitular(
      req.params.id, nuevo_correo,
      getAdminId(req), getAdminIp(req)
    );
    return res.json({ 
      mensaje: 'Acceso restablecido. Se enviaron las nuevas credenciales por correo.',
      correo: resultado.correo 
    });
  } catch (e) { return handleError(res, e); }
}

// GET /api/admin/liberaciones
async function liberaciones(req, res) {
  try {
    const datos = await adminService.listarLiberacionesActivas();
    return res.json({ liberaciones: datos });
  } catch (e) { return handleError(res, e); }
}

// GET /api/metrics  (superadmin externo con API key)
async function metricsExternas(req, res) {
  try {
    const datos = await adminService.obtenerMetricasExternas();
    return res.json(datos);
  } catch (e) { return handleError(res, e); }
}

module.exports = {
  metricas,
  getNotificaciones,
  leerNotificacion,
  leerTodasNotificaciones,
  obtenerPerfil,
  actualizarPerfil,
  cambiarContrasena,
  listarTitulares,
  obtenerTitular,
  crearTitular,
  actualizarTitular,
  bloquearUsuario,
  desbloquearUsuario,
  eliminarTitular,
  activarTitular,
  liberaciones,
  metricsExternas,
  restablecerAcceso,
};

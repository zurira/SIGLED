// ============================================================
// admin.routes.js — Rutas del panel de administracion
// ============================================================
const express        = require('express');
const router         = express.Router();
const ctrl           = require('../controllers/admin.controller');
const { protegerRuta }   = require('../middlewares/auth.middleware');
const { verificarAdmin } = require('../middlewares/admin.middleware');

// Todas las rutas requieren JWT valido con rol ADMIN_EMPRESA
router.use(protegerRuta, verificarAdmin);

// Dashboard
router.get('/metricas',                              ctrl.metricas);

// Notificaciones
router.get('/notificaciones',                        ctrl.getNotificaciones);
router.patch('/notificaciones/leer-todas',           ctrl.leerTodasNotificaciones);
router.patch('/notificaciones/:id/leer',             ctrl.leerNotificacion);

// Perfil
router.get('/perfil',                                ctrl.obtenerPerfil);
router.put('/perfil',                                ctrl.actualizarPerfil);
router.put('/perfil/contrasena',                     ctrl.cambiarContrasena);

// Gestion de titulares
router.get('/titulares',                             ctrl.listarTitulares);
router.get('/titulares/:id',                         ctrl.obtenerTitular);
router.post('/titulares',                            ctrl.crearTitular);
router.put('/titulares/:id',                         ctrl.actualizarTitular);
router.patch('/titulares/:id/bloquear',              ctrl.bloquearUsuario);
router.patch('/titulares/:id/desbloquear',           ctrl.desbloquearUsuario);
router.patch('/titulares/:id/restablecer-acceso',    ctrl.restablecerAcceso);
router.delete('/titulares/:id',                      ctrl.eliminarTitular);
router.post('/titulares/:id/activar',                ctrl.activarTitular);

// Liberaciones (supervision)
router.get('/liberaciones',                          ctrl.liberaciones);

module.exports = router;

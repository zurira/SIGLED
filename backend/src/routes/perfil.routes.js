const express = require('express');
const router = express.Router();
const perfilController = require('../controllers/perfil.controller');
const { protegerRuta } = require('../middlewares/auth.middleware');

/**
 * @route   GET /api/perfil
 * @desc    Obtener datos del perfil + porcentaje de completitud
 * @access  Privado (Titular)
 */
router.get('/', protegerRuta, perfilController.obtenerPerfil);

/**
 * @route   PUT /api/perfil
 * @desc    Actualizar datos del perfil y/o cambiar contraseña
 * @access  Privado (Titular)
 */
router.put('/', protegerRuta, perfilController.actualizarPerfil);

module.exports = router;

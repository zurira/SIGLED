const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/legado.controller');

// Verificar que el enlace es válido (sin CURP aún)
router.get('/:token',                ctrl.verificarEnlace);

// Validar CURP y crear sesión de 8 horas
router.post('/:token/verificar-curp', ctrl.verificarCurp);

// Obtener documentos de la sesión activa (requiere X-Session-Token header)
router.get('/:token/documentos',     ctrl.obtenerDocumentos);

module.exports = router;

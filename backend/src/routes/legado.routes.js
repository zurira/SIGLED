const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/legado.controller');

// Verificar que el enlace es válido (sin CURP aún)
router.get('/:token',                ctrl.verificarEnlace);

// Validar CURP y crear sesión de 8 horas
router.post('/:token/verificar-curp', ctrl.verificarCurp);

// Obtener documentos de la sesión activa (requiere X-Session-Token header)
router.get('/:token/documentos',     ctrl.obtenerDocumentos);

// Obtener detalles completos de un documento específico de la sesión
router.get('/:token/documentos/:docId/detalle', ctrl.obtenerDetalleDocumento);

// Proxy seguro de archivos para invitados (valida X-Session-Token)
router.get('/:token/archivos/:filename', ctrl.servirArchivoLegado);

module.exports = router;

const express = require('express');
const router = express.Router();
const RecuerdoController = require('../controllers/recuerdo.controller');

// CRUD Recuerdos
router.post('/', RecuerdoController.crear);
router.get('/:usuario_id', RecuerdoController.listar);
router.get('/detalle/:id', RecuerdoController.obtener);
router.put('/:id', RecuerdoController.actualizar);
router.delete('/:id', RecuerdoController.eliminar);

module.exports = router;

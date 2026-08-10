const express = require('express');
const router = express.Router();
const RecuerdoController = require('../controllers/recuerdo.controller');
const { protegerRuta } = require('../middlewares/auth.middleware');

// Todas las rutas requieren autenticación
// usuario_id se extrae del JWT — nunca de la URL
router.use(protegerRuta);

router.post('/',           RecuerdoController.crear);
router.get('/',            RecuerdoController.listar);      // ← sin /:usuario_id
router.get('/detalle/:id', RecuerdoController.obtener);
router.put('/:id',         RecuerdoController.actualizar);
router.delete('/:id',      RecuerdoController.eliminar);

module.exports = router;

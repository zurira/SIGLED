const express = require('express');
const router = express.Router();
const identidadController = require('../controllers/identidad.controller');
// Cambia las rutas aquí:
const { protegerRuta: authenticateToken } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');

router.use(authenticateToken);

router.get('/', identidadController.listar);
router.post('/', upload.array('archivos'), identidadController.registrar);
router.put('/:id', upload.array('archivos'), identidadController.actualizar);
router.delete('/:id', identidadController.eliminar);

module.exports = router;
const express = require('express');
const router = express.Router();
const contactosController = require('../controllers/contactos.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.use(verificarToken);

router.post('/', contactosController.crearContacto);          // Añadir
router.get('/', contactosController.obtenerContactos);        // Consultar Directorio
router.get('/:id', contactosController.obtenerContactoPorId); // Consultar uno solo
router.put('/:id', contactosController.actualizarContacto);   // Editar
router.delete('/:id', contactosController.eliminarContacto); // Eliminar

module.exports = router;
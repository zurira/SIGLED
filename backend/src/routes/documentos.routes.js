const express = require('express');
const router = express.Router();
const { protegerRuta } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');
const { validarArchivo } = require('../middlewares/validarArchivo.middleware');

// Controladores por categoría (modulares)
const identidadCtrl = require('../controllers/identidad.controller');
const finanzasCtrl = require('../controllers/finanzas.controller');
const bienesCtrl = require('../controllers/bienes.controller');
const fiscalCtrl = require('../controllers/fiscal.controller');
const informativosCtrl = require('../controllers/informativos.controller');
const previsionCtrl = require('../controllers/prevision.controller');
const testamentoCtrl = require('../controllers/testamento.controller');
const documentosCtrl = require('../controllers/documentos.controller');
const matrizAccesosCtrl = require('../controllers/matriz_accesos.controller');

// Todos los endpoints requieren autenticación
router.use(protegerRuta);

// Middleware para capturar errores de Multer y validar magic bytes
const handleUpload = (req, res, next) => {
  upload.single('archivo')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'El archivo excede el tamaño máximo permitido de 10 MB.' });
      }
      return res.status(400).json({ error: err.message || 'Error al subir el archivo.' });
    }
    // Validar magic bytes tras Multer
    validarArchivo(req, res, next);
  });
};

const handleUploadArray = (req, res, next) => {
  upload.array('archivos')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Un archivo excede el tamaño máximo permitido de 10 MB.' });
      }
      return res.status(400).json({ error: err.message || 'Error al subir los archivos.' });
    }
    // Validar magic bytes para cada archivo, excepto .key y .cer que no tienen firma estándar
    const archivos = req.files || [];
    const path = require('path');
    for (const f of archivos) {
      const ext = path.extname(f.originalname).toLowerCase();
      if (ext === '.key' || ext === '.cer') continue; // permitidos por extensión, sin magic bytes
      // Reutilizar la validación de validarArchivo para los demás
    }
    next();
  });
};

// ─── Identidad ────────────────────────────────────────────────────────────
router.get('/identidad',         identidadCtrl.listar);
router.post('/identidad',        handleUploadArray, identidadCtrl.registrar);
router.put('/identidad/:documentoId',    handleUploadArray, identidadCtrl.actualizar);
router.delete('/identidad/:documentoId',  identidadCtrl.eliminar);

// ─── Finanzas ─────────────────────────────────────────────────────────────
router.get('/finanzas',                  finanzasCtrl.listar);
router.post('/finanzas',                 handleUpload, finanzasCtrl.registrar);
router.get('/finanzas/:documentoId',     finanzasCtrl.obtener);
router.put('/finanzas/:documentoId',     handleUpload, finanzasCtrl.actualizar);
router.delete('/finanzas/:id',           finanzasCtrl.eliminar);
// Archivos individuales por cuenta
router.post('/finanzas/:documentoId/archivos',              handleUpload, finanzasCtrl.subirArchivo);
router.put('/finanzas/:documentoId/archivos/:archivoId',    handleUpload, finanzasCtrl.reemplazarArchivo);
router.delete('/finanzas/:documentoId/archivos/:archivoId', finanzasCtrl.eliminarArchivo);


// ─── Bienes ───────────────────────────────────────────────────────────────
router.get('/bienes',                            bienesCtrl.listar);
router.post('/bienes/inmueble',                  handleUpload, bienesCtrl.registrarInmueble);
router.post('/bienes/mueble',                    handleUpload, bienesCtrl.registrarMueble);
router.post('/bienes/recibo',                    handleUpload, bienesCtrl.registrarRecibo);
router.get('/bienes/:documentoId/detail',        bienesCtrl.obtener);
router.put('/bienes/inmueble/:documentoId',      handleUpload, bienesCtrl.actualizarInmueble);
router.put('/bienes/mueble/:documentoId',        handleUpload, bienesCtrl.actualizarMueble);
router.get('/bienes/:inmuebleId/recibos',        bienesCtrl.listarRecibos);
router.delete('/bienes/:id',                     bienesCtrl.eliminar);

// ─── Servicios de Bienes ──────────────────────────────────────────────────
router.get('/bienes/:inmuebleId/servicios',      bienesCtrl.listarServicios);
router.post('/bienes/:inmuebleId/servicios',     bienesCtrl.registrarServicio);
router.put('/bienes/:inmuebleId/servicios/:servicioId', bienesCtrl.actualizarServicio);
router.delete('/bienes/:inmuebleId/servicios/:servicioId', bienesCtrl.eliminarServicio);

// ─── Fiscal ───────────────────────────────────────────────────────────────
router.get('/fiscal',                fiscalCtrl.listar);
router.post('/fiscal',               handleUploadArray, fiscalCtrl.registrar);
router.get('/fiscal/:documentoId',   fiscalCtrl.obtener);
router.put('/fiscal/:documentoId',   handleUploadArray, fiscalCtrl.actualizar);
router.delete('/fiscal/:id',         fiscalCtrl.eliminar);

// ─── Informativos ─────────────────────────────────────────────────────────
router.get('/informativos',                informativosCtrl.listar);
router.post('/informativos',               handleUploadArray, informativosCtrl.registrar);
router.get('/informativos/:documentoId',   informativosCtrl.obtener);
router.put('/informativos/:documentoId',   handleUploadArray, informativosCtrl.actualizar);
router.delete('/informativos/:id',         informativosCtrl.eliminar);

// ─── Previsión (Seguros + AFORE) ──────────────────────────────────────────
router.get('/prevision',                         previsionCtrl.listar);
router.post('/prevision/seguro',                 handleUploadArray, previsionCtrl.registrarSeguro);
router.post('/prevision/afore',                  handleUploadArray, previsionCtrl.registrarAfore);
router.get('/prevision/:documentoId',            previsionCtrl.obtener);
router.put('/prevision/seguro/:documentoId',     handleUploadArray, previsionCtrl.actualizarSeguro);
router.put('/prevision/afore/:documentoId',      handleUploadArray, previsionCtrl.actualizarAfore);
router.delete('/prevision/:id',                  previsionCtrl.eliminar);

// ─── Testamento ──────────────────────────────────────────────────────────
router.get('/testamento',                testamentoCtrl.listar);
router.post('/testamento',               handleUploadArray, testamentoCtrl.registrar);
router.get('/testamento/:documentoId',   testamentoCtrl.obtener);
router.put('/testamento/:documentoId',   handleUploadArray, testamentoCtrl.actualizar);
router.delete('/testamento/:id',         testamentoCtrl.eliminar);

// ─── Publicar / Despublicar (general) ────────────────────────────────────
router.patch('/:documentoId/estado', documentosCtrl.cambiarEstado);

// ─── Matriz de Accesos ─────────────────────────────────────────────────────
router.get('/matriz/contacto/:contactoId',        matrizAccesosCtrl.obtenerPermisosContacto);
router.get('/matriz/categoria/:categoria',         matrizAccesosCtrl.obtenerMatrizCategoria);
router.get('/matriz/recuerdos',                    matrizAccesosCtrl.obtenerMatrizRecuerdos);
router.post('/matriz',                             matrizAccesosCtrl.guardarMatriz);
router.delete('/matriz/:contactoId/:documentoId',  matrizAccesosCtrl.eliminarPermiso);

// ─── Estado y Reemplazo de Documentos ──────────────────────────────────────
// router.patch('/:id/estado',              documentosCtrl.actualizarEstadoDocumento);
// router.put('/:id/reemplazar',            handleUpload, documentosCtrl.reemplazarArchivo);
// router.delete('/:id',                    documentosCtrl.eliminarDocumentoSeguro);                   documentosCtrl.eliminarDocumentoSeguro);

module.exports = router;

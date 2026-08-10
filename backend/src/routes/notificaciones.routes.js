const express = require('express');
const router  = express.Router();
const { protegerRuta } = require('../middlewares/auth.middleware');
const ctrl = require('../controllers/notificacion.controller');

router.use(protegerRuta);

router.get('/',                   ctrl.listar);
router.get('/contador',           ctrl.contador);
router.patch('/leer-todas',       ctrl.marcarTodasLeidas);
router.patch('/:id/leida',        ctrl.marcarLeida);
router.delete('/:id',             ctrl.eliminar);

// Solo para desarrollo — GET /api/notificaciones/test-vencimientos
if (process.env.NODE_ENV !== 'production') {
  router.get('/test-vencimientos', protegerRuta, async (req, res) => {
    try {
      const notifModel   = require('../models/notificacion.model');
      const notifService = require('../services/notificacion.service');

      const docs = await notifModel.listarDocumentosProximosVencer();
      let enviados = 0;
      for (const doc of docs) {
        const id = await notifService.notificarVencimiento(
          doc.usuario_id, doc.documento_id, doc.titulo,
          doc.fecha_vencimiento, doc.correo, doc.nombre_completo
        );
        if (id) enviados++;
      }
      return res.json({ mensaje: `Cron ejecutado. Notificaciones enviadas: ${enviados}/${docs.length}`, docs });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  });
}

module.exports = router;

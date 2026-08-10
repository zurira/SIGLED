const cron              = require('node-cron');
const notifService      = require('./notificacion.service');
const notifModel        = require('../models/notificacion.model');
const liberacionService = require('./liberacion.service');

function iniciar() {

  // ── Vencimientos: todos los días a las 08:00
  cron.schedule('0 8 * * *', async () => {
    console.log('[CRON] Revisando documentos próximos a vencer...');
    try {
      const docs = await notifModel.listarDocumentosProximosVencer();
      let enviados = 0;

      for (const doc of docs) {
        const id = await notifService.notificarVencimiento(
          doc.usuario_id,
          doc.documento_id,
          doc.titulo,
          doc.fecha_vencimiento,
          doc.correo,
          doc.nombre_completo,
          doc.estado_documento   // incluir estado para mensaje contextual
        );
        if (id) enviados++;
      }

      console.log(`[CRON] Notificaciones de vencimiento enviadas: ${enviados}/${docs.length}`);
    } catch (err) {
      console.error('[CRON] Error en vencimientos:', err.message);
    }
  }, { timezone: 'America/Mexico_City' });

  // ── Resumen mensual: primer día de cada mes a las 09:00
  cron.schedule('0 9 1 * *', async () => {
    console.log('[CRON] Generando resúmenes mensuales...');
    try {
      // Agrupar documentos por usuario
      const docs = await notifModel.listarDocumentosProximosVencer();
      const porUsuario = new Map();

      for (const doc of docs) {
        const uid = doc.usuario_id;
        if (!porUsuario.has(uid)) {
          porUsuario.set(uid, {
            correo: doc.correo,
            nombre: doc.nombre_completo,
            cantidad: 0,
          });
        }
        porUsuario.get(uid).cantidad++;
      }

      for (const [usuarioId, datos] of porUsuario) {
        await notifService.notificarResumenMensual(
          usuarioId,
          datos.cantidad,
          datos.correo,
          datos.nombre
        );
      }

      console.log(`[CRON] Resúmenes mensuales enviados a ${porUsuario.size} usuario(s)`);
    } catch (err) {
      console.error('[CRON] Error en resumen mensual:', err.message);
    }
  }, { timezone: 'America/Mexico_City' });

  //Recordatorio de contactos: primer lunes de cada mes
  cron.schedule('0 10 1 * *', async () => {
    console.log('[CRON] Enviando recordatorios de contactos...');
    try {
      // Obtener todos los usuarios activos con al menos un documento
      const db = require('../config/db');
      const [usuarios] = await db.query(
        `SELECT DISTINCT u.id
         FROM usuarios u
         JOIN documentos d ON d.usuario_id = u.id
         WHERE d.estado_documento = 'publicado'`
      );

      for (const u of usuarios) {
        await notifService.notificarRecordatorioContactos(u.id);
      }
      console.log(`[CRON] Recordatorios de contactos enviados: ${usuarios.length}`);
    } catch (err) {
      console.error('[CRON] Error en recordatorio contactos:', err.message);
    }
  }, { timezone: 'America/Mexico_City' });

  console.log('Cron jobs iniciados (vencimientos 08:00, resumen 1° mes 09:00, recordatorio 1° mes 10:00)');

  // ── Liberación: cada hora — revisar ventanas de cancelación vencidas ──
  cron.schedule('0 * * * *', async () => {
    try {
      await liberacionService.procesarVencimientosCancelacion();
    } catch (err) {
      console.error('[CRON-Liberacion] Error:', err.message);
    }
  }, { timezone: 'America/Mexico_City' });

  console.log('Cron liberacion iniciado (cada hora)');
}

module.exports = { iniciar };

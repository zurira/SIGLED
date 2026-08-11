const express      = require('express');
const cors         = require('cors');
const helmet       = require('helmet');
const path         = require('path');

const authRoutes          = require('./routes/auth.routes');
const recuerdoRoutes      = require('./routes/recuerdo.routes');
const contactoRoutes      = require('./routes/contactos.routes');
const perfilRoutes        = require('./routes/perfil.routes');
const identidadRoutes     = require('./routes/identidad.routes');
const documentosRoutes    = require('./routes/documentos.routes');
const notificacionesRoutes = require('./routes/notificaciones.routes');
const liberacionRoutes    = require('./routes/liberacion.routes');
const adminRoutes         = require('./routes/admin.routes');
const legadoRoutes        = require('./routes/legado.routes');

const { manejadorErrores }          = require('./middlewares/errores.middleware');
const { ejecutarMigraciones }       = require('./config/db.migrator');
const { protegerRuta }              = require('./middlewares/auth.middleware');
const { verificarPropiedadArchivo } = require('./middlewares/fileOwnership.middleware');
const { verificarApiKey }           = require('./middlewares/admin.middleware');
const adminCtrl                     = require('./controllers/admin.controller');

const app = express();

// Migraciones automáticas al arrancar
ejecutarMigraciones();

// ── Seguridad HTTP ────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));

// ── CORS estricto ─────────────────────────────────────────────
const origenesPermitidos = (() => {
  const frontendUrl = process.env.FRONTEND_URL;
  const origenes    = ['http://localhost:5173', 'http://localhost:5174'];
  if (frontendUrl && frontendUrl.startsWith('https://')) {
    origenes.push(frontendUrl);
  } else if (frontendUrl) {
    console.warn('[CORS] FRONTEND_URL no usa HTTPS — ignorado en producción.');
  }
  return origenes;
})();

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (origenesPermitidos.includes(origin)) return callback(null, true);
    return callback(new Error(`CORS: Origen no permitido — ${origin}`));
  },
  credentials: true,
}));

app.use(express.json());

// ── Archivos: autenticado + validación de propiedad ───────────
app.use(
  '/api/uploads',
  protegerRuta,
  verificarPropiedadArchivo,
  express.static(path.join(__dirname, '..', 'uploads'))
);

// ── Rutas API ─────────────────────────────────────────────────
app.use('/api/auth',           authRoutes);
app.use('/api/contactos',      contactoRoutes);
app.use('/api/recuerdos',      recuerdoRoutes);
app.use('/api/perfil',         perfilRoutes);
app.use('/api/identidad',      identidadRoutes);
app.use('/api/documentos',     documentosRoutes);
app.use('/api/notificaciones', notificacionesRoutes);
app.use('/api/liberacion',     liberacionRoutes);
app.use('/api/admin',          adminRoutes);
app.use('/api/legado',         legadoRoutes);

// ── Endpoint externo para superadmin (API key, sin JWT) ───────
// GET /api/metrics — consumido por el panel central del superadmin
// No devuelve datos privados, solo conteos y estados agregados
app.get('/api/metrics', verificarApiKey, adminCtrl.metricsExternas);

// ── Endpoints de cron (API key) — para cPanel Cron Jobs ──────
// Permite reemplazar node-cron con cron jobs nativos de cPanel en hosting compartido
app.post('/api/cron/vencimientos', verificarApiKey, async (req, res) => {
  try {
    const notifModel  = require('./models/notificacion.model');
    const notifService = require('./services/notificacion.service');
    const docs = await notifModel.listarDocumentosProximosVencer();
    let enviados = 0;
    for (const doc of docs) {
      const id = await notifService.notificarVencimiento(
        doc.usuario_id, doc.documento_id, doc.titulo,
        doc.fecha_vencimiento, doc.correo, doc.nombre_completo, doc.estado_documento
      );
      if (id) enviados++;
    }
    res.json({ ok: true, procesados: docs.length, enviados });
  } catch (e) {
    console.error('[CRON-HTTP] vencimientos:', e.message);
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/cron/liberacion', verificarApiKey, async (req, res) => {
  try {
    const liberacionService = require('./services/liberacion.service');
    await liberacionService.procesarVencimientosCancelacion();
    res.json({ ok: true });
  } catch (e) {
    console.error('[CRON-HTTP] liberacion:', e.message);
    res.status(500).json({ error: e.message });
  }
});

// ── Manejador global de errores ───────────────────────────────
app.use(manejadorErrores);

module.exports = app;

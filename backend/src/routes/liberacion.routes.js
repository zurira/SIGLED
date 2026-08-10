// ============================================================
// Rutas del Módulo 8 — Evento de Liberación del Legado
// ============================================================
const express    = require('express');
const router     = express.Router();
const multer     = require('multer');
const path       = require('path');
const fs         = require('fs');
const ctrl       = require('../controllers/liberacion.controller');
const { protegerRuta } = require('../middlewares/auth.middleware');
const { liberacionLimiter } = require('../middlewares/rateLimit.middleware');

// ── Storage para archivos de liberación ───────────────────────
const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename:    (req, file, cb) => {
    const sufijo = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const ext    = path.extname(file.originalname).toLowerCase();
    cb(null, `lib-${file.fieldname}-${sufijo}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const permitidos = ['.pdf', '.jpg', '.jpeg', '.png'];
  const ext = path.extname(file.originalname).toLowerCase();
  permitidos.includes(ext) ? cb(null, true) : cb(new Error('Formato no permitido'), false);
};

const uploadSolicitud = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
}).fields([
  { name: 'ine',  maxCount: 1 },
  { name: 'acta', maxCount: 1 },
]);

const uploadEvidencia = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 },
}).single('evidencia');

// Manejo de errores de multer
const handleUploadSolicitud = (req, res, next) => {
  uploadSolicitud(req, res, err => {
    if (err) return res.status(400).json({ error: err.message || 'Error al subir archivos.' });
    next();
  });
};

const handleUploadEvidencia = (req, res, next) => {
  uploadEvidencia(req, res, err => {
    if (err) return res.status(400).json({ error: err.message || 'Error al subir evidencia.' });
    next();
  });
};

// ── Rutas públicas (sin autenticación) ────────────────────────
// 8.1 — Formulario público del avisante
// liberacionLimiter: máximo 3 solicitudes por IP por hora
router.post('/solicitar', liberacionLimiter, handleUploadSolicitud, ctrl.solicitar);

// 8.3/8.4 — Panel del guardián (token en URL, sin JWT de cuenta)
router.get('/guardian/:token',              ctrl.obtenerInfoGuardian);
router.post('/guardian/:token/votar',       handleUploadEvidencia, ctrl.votar);

// 8.5 — Cancelación del titular (token de un solo uso, sin password)
router.get('/cancelar/:token', ctrl.cancelar);

// Verificar token de acceso al legado (contacto desde email)
router.get('/acceso/:token', ctrl.verificarAcceso);

// ── Rutas privadas (titular autenticado) ──────────────────────
router.get('/estado',             protegerRuta, ctrl.obtenerEstado);
router.get('/token-cancelacion',  protegerRuta, ctrl.obtenerTokenCancelacion);

// Solo en desarrollo — reintentar OCR para solicitudes bloqueadas en RECIBIDA
if (process.env.NODE_ENV !== 'production') {
  router.post('/reintentar/:solicitudId', protegerRuta, ctrl.reintentarOCR);
}

module.exports = router;

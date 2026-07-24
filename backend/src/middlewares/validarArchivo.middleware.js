const fs             = require('fs');
const path           = require('path');
const notifService   = require('../services/notificacion.service');

// Magic bytes de formatos permitidos
const FIRMAS_VALIDAS = [
  { mime: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46] },         // %PDF
  { mime: 'image/jpeg',      bytes: [0xFF, 0xD8, 0xFF] },               // JPEG
  { mime: 'image/png',       bytes: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A] }, // PNG
];

function leerMagicBytes(rutaAbsoluta, n) {
  const buf = Buffer.alloc(n);
  const fd  = fs.openSync(rutaAbsoluta, 'r');
  fs.readSync(fd, buf, 0, n, 0);
  fs.closeSync(fd);
  return buf;
}

function esFormatoValido(rutaAbsoluta) {
  try {
    for (const firma of FIRMAS_VALIDAS) {
      const buf = leerMagicBytes(rutaAbsoluta, firma.bytes.length);
      if (firma.bytes.every((b, i) => buf[i] === b)) return true;
    }
    return false;
  } catch {
    return false;
  }
}

function eliminarArchivo(ruta) {
  try { fs.unlinkSync(ruta); } catch { /* ya eliminado */ }
}

// Middleware: se usa DESPUÉS de multer, solo si req.file existe
async function validarArchivo(req, res, next) {
  if (!req.file) return next(); // sin archivo — otra validación lo manejará

  const rutaAbsoluta = req.file.path;

  if (!esFormatoValido(rutaAbsoluta)) {
    // 1. Eliminar archivo corrupto del disco
    eliminarArchivo(rutaAbsoluta);
    req.file = null; // limpiar referencia

    // 2. Notificar al usuario (async, no bloquea la respuesta)
    if (req.usuario?.id) {
      notifService
        .notificarErrorArchivo(
          req.usuario.id,
          req.file?.originalname || 'archivo',
          'formato inválido o archivo corrupto',
          req.usuario.correo
        )
        .catch(e => console.warn('No se pudo notificar error de archivo:', e.message));
    }

    return res.status(400).json({
      error: 'El archivo no pudo cargarse: formato inválido o archivo corrupto. Solo se permiten PDF, JPG y PNG.',
    });
  }

  next();
}

module.exports = { validarArchivo };

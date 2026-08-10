const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 10,
  standardHeaders: true,    // Devuelve headers RateLimit-* estándar
  legacyHeaders: false,
  message: {
    error: 'Demasiados intentos de inicio de sesión desde esta IP. Intenta de nuevo en 15 minutos.',
  },
  // Usamos skipSuccessfulRequests para no penalizar logins correctos
  skipSuccessfulRequests: true,
});

const liberacionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Has excedido el límite de solicitudes permitidas. Intenta de nuevo en una hora.',
  },
});

module.exports = { loginLimiter, liberacionLimiter };

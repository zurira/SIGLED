const { AppError } = require('./errores.middleware');

const ROL_ADMIN = 'ADMIN_EMPRESA';


const verificarAdmin = (req, res, next) => {
  if (!req.usuario) {
    return next(new AppError('No autenticado.', 401));
  }
  if (req.usuario.rol !== ROL_ADMIN) {
    return next(new AppError('Acceso denegado. Se requiere rol de administrador.', 403));
  }
  next();
};

const verificarApiKey = (req, res, next) => {
  const claveEsperada = process.env.SUPERADMIN_API_KEY;

  // Si no está configurada, el endpoint no debe responder
  if (!claveEsperada) {
    return res.status(503).json({
      error: 'Endpoint de métricas no configurado en esta instancia.',
    });
  }

  const claveRecibida = req.headers['x-api-key'];
  if (!claveRecibida || claveRecibida !== claveEsperada) {
    return res.status(401).json({ error: 'API key inválida.' });
  }

  next();
};

module.exports = { verificarAdmin, verificarApiKey };

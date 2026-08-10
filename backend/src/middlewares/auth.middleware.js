const { verificarToken } = require('../utils/jwt.util');
const { AppError } = require('./errores.middleware');
const { auditarAcceso } = require('./audit.middleware');

const protegerRuta = (req, res, next) => {
  try {
    // Extraer el header de autorización o token en query string
    let token;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.query.token) {
      token = req.query.token;
    }

    if (!token) {
      throw new AppError('Acceso no autorizado. Debes iniciar sesión.', 401);
    }
    const decoded = verificarToken(token);
    req.usuario = {
      id: decoded.id,
      correo: decoded.correo,
      rol: decoded.rol,
    };
    auditarAcceso(req, res, next);
  } catch (error) {
    // Errores específicos de JWT
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Tu sesión ha expirado. Inicia sesión nuevamente.', 401));
    }
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Token inválido. Acceso denegado.', 401));
    }
    next(error);
  }
};

module.exports = { protegerRuta };

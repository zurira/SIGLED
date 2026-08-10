const pool = require('../config/db');

const auditarAcceso = (req, res, next) => {
  // Continuar inmediatamente para no bloquear la respuesta al cliente
  next();

  // Solo registrar peticiones autenticadas
  if (req.usuario && req.usuario.id) {
    const usuarioId = req.usuario.id;
    const accion = req.method;
    const recurso = req.originalUrl || req.url;
    
    // Extraer IP de forma segura considerando reverse proxies
    const ip = req.headers['x-forwarded-for']?.split(',')[0] 
            || req.socket.remoteAddress 
            || 'IP_DESCONOCIDA';

    // Insertar en la BD asíncronamente
    pool.execute(
      `INSERT INTO accesos_log (usuario_id, accion, recurso, ip) VALUES (?, ?, ?, ?)`,
      [usuarioId, accion, recurso, ip]
    ).catch(err => {
      console.error('[Auditoria] Error al guardar log:', err.message);
    });
  }
};

module.exports = { auditarAcceso };

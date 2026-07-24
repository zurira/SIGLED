const { WebSocketServer } = require('ws');
const { verificarToken }  = require('../utils/jwt.util');

const clientes = new Map();

function iniciar(httpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (socket, req) => {
    // El frontend envía el token como query param: /ws?token=...
    const url    = new URL(req.url, `http://${req.headers.host}`);
    const token  = url.searchParams.get('token');

    let usuarioId = null;
    try {
      const decoded = verificarToken(token);
      usuarioId = String(decoded.id);
    } catch {
      socket.close(4001, 'Token inválido');
      return;
    }

    // Registrar conexión
    if (!clientes.has(usuarioId)) clientes.set(usuarioId, new Set());
    clientes.get(usuarioId).add(socket);
    console.log(`WS conectado: usuario ${usuarioId} (${clientes.get(usuarioId).size} conexiones)`);

    // Ping/pong para mantener viva la conexión
    socket.isAlive = true;
    socket.on('pong', () => { socket.isAlive = true; });

    socket.on('close', () => {
      const set = clientes.get(usuarioId);
      if (set) {
        set.delete(socket);
        if (set.size === 0) clientes.delete(usuarioId);
      }
      console.log(`WS desconectado: usuario ${usuarioId}`);
    });

    socket.on('error', (err) => {
      console.warn(`WS error usuario ${usuarioId}:`, err.message);
    });
  });

  // Heartbeat: cerrar conexiones muertas cada 30s
  const heartbeat = setInterval(() => {
    wss.clients.forEach(socket => {
      if (!socket.isAlive) { socket.terminate(); return; }
      socket.isAlive = false;
      socket.ping();
    });
  }, 30_000);

  wss.on('close', () => clearInterval(heartbeat));

  console.log('WebSocket server iniciado en /ws');
  return wss;
}

// Emitir un mensaje JSON a todos los sockets activos de un usuario
function emitirAlUsuario(usuarioId, payload) {
  const set = clientes.get(String(usuarioId));
  if (!set || set.size === 0) return;
  const data = JSON.stringify(payload);
  set.forEach(socket => {
    if (socket.readyState === 1 /* OPEN */) {
      socket.send(data);
    }
  });
}

// Emitir a todos los usuarios conectados (broadcast)
function broadcast(payload) {
  const data = JSON.stringify(payload);
  clientes.forEach(set => {
    set.forEach(socket => {
      if (socket.readyState === 1) socket.send(data);
    });
  });
}

module.exports = { iniciar, emitirAlUsuario, broadcast };

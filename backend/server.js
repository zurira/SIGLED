require('dotenv').config();
const http          = require('http');
const app           = require('./src/app');
const wsManager     = require('./src/services/wsManager');
const notifService  = require('./src/services/notificacion.service');
const cronJobs      = require('./src/services/cronJobs');

const PORT = process.env.PORT || 4000;

// Crear servidor HTTP explícito para que WebSocket comparta el mismo puerto
const httpServer = http.createServer(app);

// Iniciar WebSocket y darle el manager al servicio de notificaciones
wsManager.iniciar(httpServer);
notifService.setWsManager(wsManager);

// Arrancar cron jobs (vencimientos + recordatorios mensuales)
cronJobs.iniciar();

httpServer.listen(PORT, () => {
  console.log(`Servidor HTTP + WS corriendo en http://localhost:${PORT}`);
});

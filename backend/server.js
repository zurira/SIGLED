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

// Cron jobs internos: solo si no se usan cron jobs externos (cPanel)
// Para hosting compartido, define USAR_CRON_EXTERNO=true en .env
// y configura los endpoints /api/cron/* en cPanel Cron Jobs
if (process.env.USAR_CRON_EXTERNO !== 'true') {
  cronJobs.iniciar();
  console.log('Cron jobs internos activos (node-cron)');
} else {
  console.log('Cron jobs externos configurados — usando endpoints HTTP /api/cron/*');
}

httpServer.listen(PORT, () => {
  console.log(`Servidor HTTP + WS corriendo en http://localhost:${PORT}`);
});

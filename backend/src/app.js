const express = require('express');
const cors = require('cors');
const path = require('path');
const authRoutes = require('./routes/auth.routes');
const recuerdoRoutes = require('./routes/recuerdo.routes');
const contactoRoutes = require('./routes/contactos.routes');
const perfilRoutes = require('./routes/perfil.routes');
const identidadRoutes = require('./routes/identidad.routes');
const documentosRoutes = require('./routes/documentos.routes');
const notificacionesRoutes = require('./routes/notificaciones.routes');
const { manejadorErrores } = require('./middlewares/errores.middleware');
const { ejecutarMigraciones } = require('./config/db.migrator');
const { protegerRuta } = require('./middlewares/auth.middleware');

const app = express();

// Ejecutar migraciones de BD al arrancar (equivalente a Flyway en Spring Boot)
ejecutarMigraciones();

// Orígenes permitidos: variable de entorno para producción, localhost para desarrollo
const origenPermitido = process.env.FRONTEND_URL || 'http://localhost:5173';

// Configuración de CORS para permitir peticiones del frontend
app.use(
  cors({
    origin: origenPermitido,
    credentials: true,
  })
);

// Middleware para procesar cuerpos JSON en peticiones
app.use(express.json());

// Servir archivos subidos — protegido por autenticación para que solo
// usuarios autenticados puedan acceder a sus documentos.
// Los archivos se sirven bajo /api/uploads/:archivo para mantener
// el prefijo /api uniforme y pasar por el middleware JWT.
app.use('/api/uploads', protegerRuta, express.static(path.join(__dirname, '..', 'uploads')));

// Mantener /uploads accesible para compatibilidad durante el desarrollo local
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Registrar rutas
app.use('/api/auth', authRoutes);
app.use('/api/contactos', contactoRoutes);
app.use('/api/recuerdos', recuerdoRoutes);
app.use('/api/perfil', perfilRoutes);
app.use('/api/identidad', identidadRoutes);
app.use('/api/documentos', documentosRoutes);
app.use('/api/notificaciones', notificacionesRoutes);


// Manejador global de errores
app.use(manejadorErrores);

module.exports = app;
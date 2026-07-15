// ============================================================================
// app.js — Configuración de la aplicación Express
// ============================================================================
// Configura middlewares globales, prefijos de rutas, y el manejador global
// de errores para asegurar que la app responda siempre en formato JSON.
// ============================================================================

const express = require('express');
const cors = require('cors');
const path = require('path');
const authRoutes = require('./routes/auth.routes');
const perfilRoutes = require('./routes/perfil.routes');
const identidadRoutes = require('./routes/identidad.routes');
const documentosRoutes = require('./routes/documentos.routes');
const { manejadorErrores } = require('./middlewares/errores.middleware');
const { ejecutarMigraciones } = require('./config/db.migrator');

const app = express();

// Ejecutar migraciones de BD al arrancar (equivalente a Flyway en Spring Boot)
ejecutarMigraciones();

// Configuración de CORS para permitir peticiones del frontend (Vite en puerto 5173)
app.use(
  cors({
    origin: 'http://localhost:5173',
    credentials: true,
  })
);

// Middleware para procesar cuerpos JSON en peticiones
app.use(express.json());

// Servir la carpeta de subidas de documentos
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Registrar rutas
app.use('/api/auth', authRoutes);
app.use('/api/perfil', perfilRoutes);
app.use('/api/identidad', identidadRoutes);
app.use('/api/documentos', documentosRoutes);

// Manejador global de errores (Debe ser el último middleware registrado)
app.use(manejadorErrores);

module.exports = app;
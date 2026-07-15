const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth.routes');
const recuerdoRoutes = require('./routes/recuerdo.routes');
const contactoRoutes = require('./routes/contactos.routes');
const { manejadorErrores } = require('./middlewares/errores.middleware');

const app = express();

// Configuración de CORS para permitir peticiones del frontend
app.use(
  cors({
    origin: 'http://localhost:5173',
    credentials: true,
  })
);

// Middleware para procesar cuerpos JSON en peticiones
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/contactos', contactoRoutes);

app.use('/api/recuerdos', recuerdoRoutes);


// Manejador global de errores
app.use(manejadorErrores);

module.exports = app;
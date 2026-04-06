// app.js — Configuración principal de la aplicación Express.
//
// Este archivo configura la app pero NO la inicia.
// La razón de separarlos (app.js vs server.js) es buena práctica:
//   - Facilita las pruebas (puedes importar la app sin que escuche en un puerto)
//   - Hace el código más organizado y modular

const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const authRoutes = require('./routes/auth.routes');
const ticketRoutes = require('./routes/ticket.routes');
const { handleError } = require('./utils/errors');

// Cargar variables de entorno desde .env al inicio de todo.
// dotenv.config() lee el archivo .env y pone cada variable en process.env.
// Debe llamarse lo antes posible, antes de cualquier código que use process.env.
dotenv.config();

const app = express();

// =====================================================
// MIDDLEWARES GLOBALES
// Los middlewares se ejecutan en el orden en que se registran.
// Los globales (cors, json) van primero, antes de las rutas.
// =====================================================

// CORS (Cross-Origin Resource Sharing) — permite que el frontend en Angular
// (que corre en un dominio diferente) haga peticiones a este backend.
// Sin CORS configurado, el navegador bloquearía todas las peticiones desde el frontend.
app.use(
  cors({
    // CORS_ORIGIN debe ser la URL exacta del frontend (sin slash al final).
    // Ejemplo: "http://localhost:4200" en desarrollo, "https://tu-app.vercel.app" en producción.
    origin: process.env.CORS_ORIGIN || 'http://localhost:4200',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    // credentials: true permite enviar cookies/headers de auth en solicitudes cross-origin
    credentials: true,
  })
);

// express.json() parsea el body de la request cuando Content-Type es application/json.
// Sin esto, req.body sería undefined para requests con body JSON.
app.use(express.json());

// =====================================================
// RUTAS
// Montamos los routers en sus respectivos prefijos.
// Todas las rutas de authRoutes quedan bajo /api/auth
// Todas las rutas de ticketRoutes quedan bajo /api/tickets
// =====================================================

app.use('/api/auth', authRoutes);
app.use('/api/tickets', ticketRoutes);

// Ruta de health check — útil para verificar que el servidor está corriendo.
// Render y otros servicios usan esto para saber si el servicio está vivo.
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Help Desk API corriendo correctamente',
    timestamp: new Date().toISOString(),
  });
});

// Manejo de rutas no encontradas (404).
// Este middleware se ejecuta si ninguna ruta anterior coincidió.
// Va DESPUÉS de todas las rutas pero ANTES del manejador de errores.
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Ruta no encontrada: ${req.method} ${req.path}`,
  });
});

// =====================================================
// MIDDLEWARE DE MANEJO DE ERRORES
// IMPORTANTE: Este middleware de error DEBE ser el último en registrarse.
// Express identifica los middlewares de error porque tienen 4 parámetros: (err, req, res, next)
// =====================================================
app.use(handleError);

module.exports = app;

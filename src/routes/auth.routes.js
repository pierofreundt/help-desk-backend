// auth.routes.js — Rutas de autenticación.
//
// Express Router nos permite organizar rutas por funcionalidad en archivos separados.
// Este router maneja todo lo relacionado con autenticación y se monta en /api/auth en app.js.
//
// Rutas disponibles:
//   POST /api/auth/login  — Iniciar sesión
//   GET  /api/auth/me     — Ver datos del usuario autenticado

const { Router } = require('express');
const { login, me } = require('../controllers/auth.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');

const router = Router();

// POST /login — No requiere autenticación previa (es la ruta de entrada al sistema)
router.post('/login', login);

// GET /me — Requiere estar autenticado.
// authMiddleware se ejecuta primero; si el token es inválido, responde 401 y me() nunca se llama.
// Nota cómo se puede encadenar middlewares en Express: router.get(path, middleware1, middleware2, ...)
router.get('/me', authMiddleware, me);

module.exports = router;

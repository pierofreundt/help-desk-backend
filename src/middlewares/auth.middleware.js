// auth.middleware.js — Middleware de autenticación JWT.
//
// Este middleware es el "guardián" de las rutas protegidas.
// Se ejecuta ANTES del controlador en rutas que requieren autenticación.
//
// Flujo:
//   Cliente envía: Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...
//   Middleware verifica el token y extrae la información del usuario
//   Si el token es válido: continúa al controlador con req.user cargado
//   Si no: responde 401 inmediatamente y el controlador nunca se ejecuta

const jwt = require('jsonwebtoken');
const { AppError } = require('../utils/errors');

/**
 * authMiddleware — Verifica el JWT y carga el usuario en req.user.
 *
 * Después de este middleware, los controladores pueden acceder a:
 *   req.user.userId  — ID del usuario autenticado
 *   req.user.name    — Nombre del usuario
 *   req.user.email   — Email del usuario
 *
 * IMPORTANTE: El userId que viene de req.user es CONFIABLE porque viene del JWT
 * firmado por el servidor. Nunca uses el userId que el cliente envía en el body.
 */
function authMiddleware(req, res, next) {
  // El header Authorization tiene el formato: "Bearer <token>"
  // Necesitamos extraer solo el token, que está después del espacio.
  const authHeader = req.headers['authorization'];

  if (!authHeader) {
    // next() con un error lo envía al middleware de manejo de errores (handleError en app.js)
    return next(new AppError('No se proporcionó token de autenticación', 401));
  }

  // split(' ') divide "Bearer eyJ..." en ["Bearer", "eyJ..."]
  // Tomamos el índice [1] para obtener solo el token.
  const token = authHeader.split(' ')[1];

  if (!token) {
    return next(new AppError('Formato de token inválido. Use: Bearer <token>', 401));
  }

  try {
    // jwt.verify() verifica la firma del token con el secreto.
    // Si el token fue alterado o usa otro secreto, lanza JsonWebTokenError.
    // Si el token expiró, lanza TokenExpiredError.
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Cargamos los datos del usuario en req para que los controladores los usen.
    // Nota: decoded contiene todo lo que pusimos en el payload cuando creamos el token en login.
    req.user = {
      userId: decoded.userId,
      name: decoded.name,
      email: decoded.email,
    };

    // next() sin argumentos significa "todo bien, continúa al siguiente middleware/controlador"
    next();
  } catch (error) {
    // Distinguimos entre token expirado y token inválido para dar mensajes claros.
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('El token ha expirado. Inicia sesión nuevamente', 401));
    }
    return next(new AppError('Token inválido', 401));
  }
}

module.exports = { authMiddleware };

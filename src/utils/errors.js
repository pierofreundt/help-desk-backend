// errors.js — Utilidades para el manejo centralizado de errores.
//
// En lugar de usar el objeto Error genérico de JavaScript, creamos nuestra propia
// clase AppError que incluye el statusCode HTTP. Esto nos permite distinguir entre:
//   - Errores del cliente (4xx): credenciales inválidas, recurso no encontrado, etc.
//   - Errores del servidor (5xx): fallos de base de datos, bugs del código, etc.

/**
 * AppError — Error personalizado con código de estado HTTP.
 *
 * Uso:
 *   throw new AppError('Ticket no encontrado', 404);
 *   throw new AppError('No tienes permiso para ver este ticket', 403);
 *   throw new AppError('Email o contraseña incorrectos', 401);
 */
class AppError extends Error {
  constructor(message, statusCode) {
    // super() llama al constructor de la clase padre (Error),
    // que configura el mensaje y el stack trace correctamente.
    super(message);

    this.statusCode = statusCode;

    // Esta propiedad nos sirve para distinguir errores "esperados" (operacionales)
    // de errores de programación inesperados en el middleware centralizado.
    this.isOperational = true;

    // Capturar el stack trace excluyendo esta misma línea del constructor.
    // Esto hace que los logs de error sean más limpios y útiles para debugging.
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * handleError — Middleware centralizado de manejo de errores para Express.
 *
 * Express reconoce un middleware de error porque tiene 4 parámetros: (err, req, res, next).
 * Se registra en app.js DESPUÉS de todas las rutas — es el último middleware.
 *
 * Ojo: Este middleware captura tanto los AppError que lanzamos nosotros (throw new AppError)
 * como los errores inesperados que Express captura automáticamente.
 */
function handleError(err, req, res, next) {
  // Si el error es uno de los nuestros (AppError), usamos su statusCode y mensaje.
  // Si es un error genérico de JS, respondemos con 500 (Internal Server Error).
  const statusCode = err.statusCode || 500;
  const message = err.isOperational
    ? err.message
    : 'Error interno del servidor';

  // En desarrollo queremos ver el stack trace completo para debugging.
  // En producción, nunca exponemos detalles internos al cliente por seguridad.
  if (process.env.NODE_ENV === 'development') {
    console.error('Error:', {
      message: err.message,
      statusCode,
      stack: err.stack,
    });
  } else {
    // En producción solo logueamos errores inesperados (500)
    if (!err.isOperational) {
      console.error('Error inesperado:', err);
    }
  }

  // Respuesta JSON estándar para todos los errores de la API.
  res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = { AppError, handleError };

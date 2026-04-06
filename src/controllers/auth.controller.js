// auth.controller.js — Controlador de autenticación.
//
// El controlador es el puente entre la request HTTP y el servicio.
// Su trabajo es:
//   1. Extraer los datos de la request (body, params, headers)
//   2. Llamar al servicio correspondiente
//   3. Enviar la respuesta HTTP al cliente
//
// Lo que NO debe hacer el controlador:
//   - Hacer queries directas a la base de datos
//   - Contener lógica de negocio compleja
//   - Hashear contraseñas o crear tokens (eso es del servicio)

const { loginService } = require('../services/auth.service');

/**
 * login — Maneja POST /api/auth/login
 *
 * Body esperado:
 *   { "email": "alumno01@test.com", "password": "Taller2026" }
 *
 * Respuesta exitosa (200):
 *   { "success": true, "token": "eyJ...", "user": { "id": 1, "name": "Alumno 01", "email": "..." } }
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    // Validación básica de entrada en el controlador.
    // Son validaciones de "¿está el dato presente?" — no de lógica de negocio.
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email y contraseña son obligatorios',
      });
    }

    // Delegamos la lógica de verificación al servicio.
    // Si las credenciales son inválidas, el servicio lanza un AppError.
    const result = await loginService(email.trim().toLowerCase(), password);

    // Respuesta exitosa con el token y datos del usuario.
    res.status(200).json({
      success: true,
      token: result.token,
      user: result.user,
    });
  } catch (error) {
    // Pasamos el error al middleware centralizado de manejo de errores.
    // next(error) evita que tengamos try/catch en cada controlador con lógica de manejo.
    next(error);
  }
}

/**
 * me — Maneja GET /api/auth/me
 *
 * Requiere: authMiddleware (el token ya fue verificado)
 * Devuelve los datos del usuario autenticado que están en req.user.
 *
 * Esto es útil para que el frontend pueda:
 *   - Verificar que el token sigue siendo válido al recargar la app
 *   - Obtener datos actualizados del usuario
 */
async function me(req, res, next) {
  try {
    // req.user fue cargado por el authMiddleware.
    // Si llegamos aquí, el token era válido — solo devolvemos los datos.
    res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { login, me };

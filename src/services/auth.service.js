// auth.service.js — Lógica de negocio para autenticación.
//
// El principio de separación de responsabilidades nos dice que los controladores
// no deben hablar directamente con la base de datos. Eso es trabajo del servicio.
//
// Controlador: recibe la request HTTP, valida la entrada, llama al servicio, devuelve la respuesta.
// Servicio: contiene la lógica de negocio, hace las queries a la BD con Prisma.
//
// Esta separación facilita:
//   - Pruebas unitarias (puedes testear el servicio sin HTTP)
//   - Reutilización (el mismo servicio puede usarse en otro controlador)
//   - Mantenimiento (cambias el ORM y solo tocas los servicios)

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { AppError } = require('../utils/errors');

// Instanciamos Prisma aquí en el servicio.
// En aplicaciones grandes se suele usar un singleton compartido,
// pero para el taller esta forma simple es perfectamente válida.
const prisma = new PrismaClient();

/**
 * loginService — Verifica credenciales y devuelve un JWT si son correctas.
 *
 * @param {string} email - Email del usuario
 * @param {string} password - Contraseña en texto plano (viene del formulario)
 * @returns {Object} { token, user } - El JWT y los datos básicos del usuario
 */
async function loginService(email, password) {
  // Buscamos el usuario por email. findUnique es eficiente porque email tiene índice @unique.
  // Nota: si el usuario no existe, findUnique devuelve null (no lanza error).
  const user = await prisma.user.findUnique({
    where: { email },
  });

  // IMPORTANTE DE SEGURIDAD: Usamos el mismo mensaje de error tanto para
  // "usuario no existe" como para "contraseña incorrecta". Esto previene
  // que un atacante sepa qué parte falló (user enumeration attack).
  if (!user) {
    throw new AppError('Email o contraseña incorrectos', 401);
  }

  // bcrypt.compare() compara la contraseña en texto plano con el hash guardado.
  // Internamente extrae el salt del hash y rehashea para comparar.
  // NUNCA hagas esto manualmente — siempre usa bcrypt.compare().
  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new AppError('Email o contraseña incorrectos', 401);
  }

  // Creamos el JWT con el payload mínimo necesario.
  // NO pongas información sensible en el JWT (ni contraseña, ni datos privados)
  // porque el payload puede ser decodificado sin el secreto (solo verificar requiere el secreto).
  const token = jwt.sign(
    {
      userId: user.id,
      name: user.name,
      email: user.email,
    },
    process.env.JWT_SECRET,
    {
      // El token expira en 8 horas — suficiente para un día de trabajo/taller.
      // Si el alumno inicia sesión al comienzo del taller, no necesitará volver a loguearse.
      expiresIn: '8h',
    }
  );

  // Devolvemos el token y los datos públicos del usuario (sin contraseña).
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
  };
}

module.exports = { loginService };

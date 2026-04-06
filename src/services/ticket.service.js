// ticket.service.js — Lógica de negocio para tickets.
//
// REGLA DE ORO DE ESTE SERVICIO:
// Cada query a la base de datos que involucra tickets DEBE filtrar por userId.
// Esto garantiza que un alumno nunca pueda ver, modificar o eliminar los tickets
// de otro alumno, aunque conozca el ID del ticket.
//
// Ejemplo incorrecto (INSEGURO):
//   prisma.ticket.findUnique({ where: { id: ticketId } })
//
// Ejemplo correcto (SEGURO):
//   prisma.ticket.findFirst({ where: { id: ticketId, userId: userId } })

const { PrismaClient } = require('@prisma/client');
const { AppError } = require('../utils/errors');

const prisma = new PrismaClient();

/**
 * getAllTickets — Obtiene todos los tickets del usuario autenticado.
 * La clave aquí es el WHERE userId: siempre filtramos por el dueño.
 *
 * @param {number} userId - ID del usuario autenticado (viene del JWT, no del body)
 */
async function getAllTickets(userId) {
  const tickets = await prisma.ticket.findMany({
    where: {
      userId: userId, // SIEMPRE filtramos por el usuario — esta línea es crítica para la seguridad
    },
    orderBy: {
      createdAt: 'desc', // Los más recientes primero — más útil para el usuario
    },
  });

  return tickets;
}

/**
 * getOneTicket — Obtiene un ticket específico, verificando que pertenezca al usuario.
 *
 * Usamos findFirst con AMBAS condiciones (id Y userId) en lugar de findUnique solo por id.
 * Si el ticket existe pero pertenece a otro usuario, findFirst devuelve null y respondemos 404.
 * El cliente nunca sabe si el ticket no existe o si existe pero no le pertenece.
 *
 * @param {number} ticketId - ID del ticket
 * @param {number} userId - ID del usuario autenticado
 */
async function getOneTicket(ticketId, userId) {
  const ticket = await prisma.ticket.findFirst({
    where: {
      id: ticketId,
      userId: userId, // La verificación de propiedad está aquí, no en el controlador
    },
    include: {
      // Incluimos datos básicos del usuario para mostrar en la respuesta
      user: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });

  if (!ticket) {
    // Usamos 404 y no 403 para no revelar si el ticket existe pero no le pertenece
    throw new AppError('Ticket no encontrado', 404);
  }

  return ticket;
}

/**
 * createTicket — Crea un nuevo ticket asignado al usuario autenticado.
 *
 * IMPORTANTE: el userId viene del JWT (req.user.userId), no del body.
 * El frontend NO debe enviar el userId en el body — si lo envía, lo ignoramos.
 * Esto previene que un alumno cree tickets en nombre de otro.
 *
 * @param {Object} data - { title, description, priority }
 * @param {number} userId - ID del usuario autenticado
 */
async function createTicket(data, userId) {
  const { title, description, priority } = data;

  // Validaciones básicas en el servicio.
  // El controlador puede hacer validaciones de formato, el servicio valida la lógica de negocio.
  if (!title || title.trim() === '') {
    throw new AppError('El título del ticket es obligatorio', 400);
  }

  if (!description || description.trim() === '') {
    throw new AppError('La descripción del ticket es obligatoria', 400);
  }

  // Validar que la prioridad sea un valor del enum, si se envía
  const validPriorities = ['LOW', 'MEDIUM', 'HIGH'];
  if (priority && !validPriorities.includes(priority)) {
    throw new AppError('Prioridad inválida. Use: LOW, MEDIUM o HIGH', 400);
  }

  const ticket = await prisma.ticket.create({
    data: {
      title: title.trim(),
      description: description.trim(),
      priority: priority || 'MEDIUM', // Si no se envía, usamos MEDIUM como defecto
      status: 'OPEN',                  // Un ticket nuevo siempre empieza en OPEN
      userId: userId,                  // Asignamos al usuario autenticado — no al del body
    },
  });

  return ticket;
}

/**
 * updateTicket — Actualiza los campos de un ticket, verificando propiedad.
 *
 * @param {number} ticketId - ID del ticket a actualizar
 * @param {Object} data - Campos a actualizar: { title, description, priority, status }
 * @param {number} userId - ID del usuario autenticado
 */
async function updateTicket(ticketId, data, userId) {
  // Primero verificamos que el ticket existe y pertenece al usuario.
  // Si no, lanzamos 404 antes de intentar el UPDATE.
  const existing = await prisma.ticket.findFirst({
    where: { id: ticketId, userId: userId },
  });

  if (!existing) {
    throw new AppError('Ticket no encontrado', 404);
  }

  const { title, description, priority, status } = data;

  // Validar status si se envía
  const validStatuses = ['OPEN', 'IN_PROGRESS', 'CLOSED'];
  if (status && !validStatuses.includes(status)) {
    throw new AppError('Estado inválido. Use: OPEN, IN_PROGRESS o CLOSED', 400);
  }

  // Validar priority si se envía
  const validPriorities = ['LOW', 'MEDIUM', 'HIGH'];
  if (priority && !validPriorities.includes(priority)) {
    throw new AppError('Prioridad inválida. Use: LOW, MEDIUM o HIGH', 400);
  }

  // Construimos el objeto de actualización solo con los campos que se enviaron.
  // Si el cliente no envía un campo, no lo tocamos — actualización parcial.
  const updateData = {};
  if (title !== undefined) updateData.title = title.trim();
  if (description !== undefined) updateData.description = description.trim();
  if (priority !== undefined) updateData.priority = priority;
  if (status !== undefined) updateData.status = status;

  const updatedTicket = await prisma.ticket.update({
    where: { id: ticketId },
    data: updateData,
  });

  return updatedTicket;
}

/**
 * updateTicketStatus — Actualiza SOLO el estado del ticket.
 * Endpoint separado para cambios rápidos de estado (ej: marcar como cerrado).
 *
 * @param {number} ticketId - ID del ticket
 * @param {string} status - Nuevo estado: 'OPEN' | 'IN_PROGRESS' | 'CLOSED'
 * @param {number} userId - ID del usuario autenticado
 */
async function updateTicketStatus(ticketId, status, userId) {
  const validStatuses = ['OPEN', 'IN_PROGRESS', 'CLOSED'];

  if (!status || !validStatuses.includes(status)) {
    throw new AppError('Estado inválido. Use: OPEN, IN_PROGRESS o CLOSED', 400);
  }

  // Verificar propiedad antes de actualizar
  const existing = await prisma.ticket.findFirst({
    where: { id: ticketId, userId: userId },
  });

  if (!existing) {
    throw new AppError('Ticket no encontrado', 404);
  }

  const updatedTicket = await prisma.ticket.update({
    where: { id: ticketId },
    data: { status: status },
  });

  return updatedTicket;
}

/**
 * deleteTicket — Elimina un ticket, verificando propiedad.
 *
 * @param {number} ticketId - ID del ticket a eliminar
 * @param {number} userId - ID del usuario autenticado
 */
async function deleteTicket(ticketId, userId) {
  // Verificar propiedad antes de eliminar
  const existing = await prisma.ticket.findFirst({
    where: { id: ticketId, userId: userId },
  });

  if (!existing) {
    throw new AppError('Ticket no encontrado', 404);
  }

  await prisma.ticket.delete({
    where: { id: ticketId },
  });

  // No devolvemos el ticket eliminado — solo confirmamos la operación
  return { message: 'Ticket eliminado correctamente' };
}

module.exports = {
  getAllTickets,
  getOneTicket,
  createTicket,
  updateTicket,
  updateTicketStatus,
  deleteTicket,
};

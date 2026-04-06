// ticket.controller.js — Controlador de tickets.
//
// Maneja todas las operaciones CRUD sobre tickets.
// REGLA FUNDAMENTAL: req.user.userId (del JWT) es la fuente de verdad del usuario autenticado.
// Nunca usar un userId que venga del body o params para filtrar datos sensibles.

const ticketService = require('../services/ticket.service');

/**
 * getAll — GET /api/tickets
 * Devuelve todos los tickets del usuario autenticado.
 */
async function getAll(req, res, next) {
  try {
    // req.user.userId viene del JWT verificado por authMiddleware
    const tickets = await ticketService.getAllTickets(req.user.userId);

    res.status(200).json({
      success: true,
      data: tickets,
      total: tickets.length,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * getOne — GET /api/tickets/:id
 * Devuelve un ticket específico (solo si pertenece al usuario autenticado).
 */
async function getOne(req, res, next) {
  try {
    // parseInt convierte el string "1" del URL a número 1.
    // Los params siempre son strings en Express — cuidado con esto.
    const ticketId = parseInt(req.params.id, 10);

    if (isNaN(ticketId)) {
      return res.status(400).json({ success: false, message: 'ID de ticket inválido' });
    }

    const ticket = await ticketService.getOneTicket(ticketId, req.user.userId);

    res.status(200).json({
      success: true,
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * create — POST /api/tickets
 * Crea un nuevo ticket asignado al usuario autenticado.
 *
 * Body esperado: { "title": "...", "description": "...", "priority": "HIGH" }
 * El userId NO debe venir en el body — viene del JWT.
 */
async function create(req, res, next) {
  try {
    // Extraemos solo los campos permitidos del body.
    // Si el cliente envía userId en el body, simplemente lo ignoramos.
    const { title, description, priority } = req.body;

    const ticket = await ticketService.createTicket(
      { title, description, priority },
      req.user.userId  // El userId siempre viene del JWT verificado
    );

    // 201 Created es el código correcto para recursos creados exitosamente.
    // No uses 200 para creación — 201 es más semántico y correcto.
    res.status(201).json({
      success: true,
      message: 'Ticket creado exitosamente',
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * update — PUT /api/tickets/:id
 * Actualiza todos los campos de un ticket.
 * Verifica propiedad en el servicio antes de actualizar.
 */
async function update(req, res, next) {
  try {
    const ticketId = parseInt(req.params.id, 10);

    if (isNaN(ticketId)) {
      return res.status(400).json({ success: false, message: 'ID de ticket inválido' });
    }

    const { title, description, priority, status } = req.body;

    const ticket = await ticketService.updateTicket(
      ticketId,
      { title, description, priority, status },
      req.user.userId
    );

    res.status(200).json({
      success: true,
      message: 'Ticket actualizado exitosamente',
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * updateStatus — PATCH /api/tickets/:id/status
 * Actualiza SOLO el estado del ticket — útil para cambios rápidos de estado.
 *
 * Body esperado: { "status": "CLOSED" }
 *
 * PATCH vs PUT: PATCH actualiza campos específicos, PUT reemplaza el recurso completo.
 * Aquí usamos PATCH porque solo cambiamos el status, no todo el ticket.
 */
async function updateStatus(req, res, next) {
  try {
    const ticketId = parseInt(req.params.id, 10);

    if (isNaN(ticketId)) {
      return res.status(400).json({ success: false, message: 'ID de ticket inválido' });
    }

    const { status } = req.body;

    const ticket = await ticketService.updateTicketStatus(
      ticketId,
      status,
      req.user.userId
    );

    res.status(200).json({
      success: true,
      message: 'Estado actualizado exitosamente',
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * remove — DELETE /api/tickets/:id
 * Elimina un ticket. Verifica propiedad antes de eliminar.
 */
async function remove(req, res, next) {
  try {
    const ticketId = parseInt(req.params.id, 10);

    if (isNaN(ticketId)) {
      return res.status(400).json({ success: false, message: 'ID de ticket inválido' });
    }

    await ticketService.deleteTicket(ticketId, req.user.userId);

    // 200 con mensaje de confirmación — el recurso ya no existe
    res.status(200).json({
      success: true,
      message: 'Ticket eliminado exitosamente',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { getAll, getOne, create, update, updateStatus, remove };

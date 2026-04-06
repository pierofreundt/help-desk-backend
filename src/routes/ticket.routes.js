// ticket.routes.js — Rutas de tickets.
//
// TODAS las rutas de tickets requieren autenticación.
// En lugar de agregar authMiddleware a cada ruta individualmente,
// usamos router.use() para aplicarlo a TODAS las rutas de este router de una vez.
// Esto es más limpio y seguro — si agregas una ruta nueva, ya tiene el middleware.
//
// Rutas disponibles (todas requieren JWT válido):
//   GET    /api/tickets          — Listar mis tickets
//   GET    /api/tickets/:id      — Ver un ticket específico
//   POST   /api/tickets          — Crear un ticket
//   PUT    /api/tickets/:id      — Actualizar un ticket
//   PATCH  /api/tickets/:id/status — Cambiar solo el estado
//   DELETE /api/tickets/:id      — Eliminar un ticket

const { Router } = require('express');
const {
  getAll,
  getOne,
  create,
  update,
  updateStatus,
  remove,
} = require('../controllers/ticket.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');

const router = Router();

// Aplicar authMiddleware a TODAS las rutas de este router.
// router.use() es la forma más limpia de hacer esto en Express.
router.use(authMiddleware);

// Rutas principales de CRUD
router.get('/', getAll);
router.get('/:id', getOne);
router.post('/', create);
router.put('/:id', update);

// Ojo con el orden: /tickets/:id/status debe estar ANTES de /tickets/:id si Express
// pudiera confundirlos — pero como este usa PATCH y el otro PUT, no hay conflicto.
router.patch('/:id/status', updateStatus);
router.delete('/:id', remove);

module.exports = router;

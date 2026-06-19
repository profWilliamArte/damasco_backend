import { Router } from 'express';
import { procesarPedido, getAllPedidos, getPedidoById } from '../controllers/pedidosController.js';

const router = Router();

// GET /api/pedidos -> Lista todos los pedidos
router.get('/', getAllPedidos);

// GET /api/pedidos/:id -> Obtiene detalles de un pedido específico
router.get('/:id', getPedidoById);

// POST /api/pedidos -> Crea un nuevo pedido
router.post('/', procesarPedido);

export default router;

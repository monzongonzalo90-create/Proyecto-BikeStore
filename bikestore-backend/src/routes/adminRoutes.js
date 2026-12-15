import { Router } from 'express';
import {
    obtenerProductos,
    crearProducto,
    actualizarProducto,
    inactivarProducto,
    cambiarEstadoProducto,
    registrarEntradaMercancia,
    obtenerEntradasMercancia
} from '../controllers/adminController.js';
import { verificarToken, esAdmin } from '../middlewares/authMiddleware.js';

const router = Router();

// Gestión de artículos (RF-17 a RF-20)
router.get('/productos', verificarToken, esAdmin, obtenerProductos);
router.post('/productos', verificarToken, esAdmin, crearProducto);
router.put('/productos/:id', verificarToken, esAdmin, actualizarProducto);
router.patch('/productos/:id/inactivar', verificarToken, esAdmin, inactivarProducto);
router.patch('/productos/:id/estado', verificarToken, esAdmin, cambiarEstadoProducto);

// Entradas de mercancía (HU-07)
router.get('/entradas', verificarToken, esAdmin, obtenerEntradasMercancia);
router.post('/entradas', verificarToken, esAdmin, registrarEntradaMercancia);

export default router;

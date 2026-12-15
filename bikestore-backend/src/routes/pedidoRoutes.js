import { Router } from "express";
import { realizarCheckout, obtenerMisPedidos } from "../controllers/pedidoController.js";
import { verificarToken } from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/checkout", verificarToken, realizarCheckout);
router.get("/mis-pedidos", verificarToken, obtenerMisPedidos);

export default router;

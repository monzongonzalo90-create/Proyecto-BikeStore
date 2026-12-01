import { Router } from "express";
import { realizarCheckout } from "../controllers/pedidoController.js";
import { verificarToken } from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/checkout", verificarToken, realizarCheckout);

export default router;

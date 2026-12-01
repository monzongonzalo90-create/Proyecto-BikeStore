import { Router } from "express";
import { getVentas, createVenta } from "../controllers/ventasController.js";
import { verificarToken } from "../middlewares/authMiddleware.js";
import { verificarAdmin } from "../middlewares/adminMiddleware.js";

const router = Router();

router.get("/", verificarToken, verificarAdmin, getVentas);
router.post("/", verificarToken, createVenta);

export default router;

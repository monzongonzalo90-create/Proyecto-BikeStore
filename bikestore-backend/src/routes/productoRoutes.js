import { Router } from "express";
import {
  obtenerProductosDisponibles,
  obtenerProductoPorId,
  crearProducto,
} from "../controllers/productoController.js";
import { verificarToken } from "../middlewares/authMiddleware.js";
import { verificarAdmin } from "../middlewares/adminMiddleware.js";

const router = Router();

router.get("/", obtenerProductosDisponibles);
router.get("/:id", obtenerProductoPorId);
router.post("/", verificarToken, verificarAdmin, crearProducto);

export default router;

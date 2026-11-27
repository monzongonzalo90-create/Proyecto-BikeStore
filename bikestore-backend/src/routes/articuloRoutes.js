import { Router } from "express";
import { obtenerProductosDisponibles } from "../controllers/productoController.js";

const router = Router();

router.get("/productos", obtenerProductosDisponibles);

export default router;
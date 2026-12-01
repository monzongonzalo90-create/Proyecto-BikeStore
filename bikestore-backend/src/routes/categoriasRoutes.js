import { Router } from "express";
import { getCategorias, createCategoria } from "../controllers/categoriasController.js";
import { verificarToken } from "../middlewares/authMiddleware.js";
import { verificarAdmin } from "../middlewares/adminMiddleware.js";

const router = Router();

router.get("/", getCategorias);
router.post("/", verificarToken, verificarAdmin, createCategoria);

export default router;

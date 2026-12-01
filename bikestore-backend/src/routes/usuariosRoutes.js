import { Router } from "express";
import {
  getUsuarios,
  getUsuarioById,
  createUsuario,
  loginUsuario,
} from "../controllers/usuarioController.js";
import { verificarToken } from "../middlewares/authMiddleware.js";
import { verificarAdmin } from "../middlewares/adminMiddleware.js";

const router = Router();

router.post("/login", loginUsuario);
router.post("/", createUsuario);
router.get("/", verificarToken, verificarAdmin, getUsuarios);
router.get("/:id", verificarToken, getUsuarioById);

export default router;

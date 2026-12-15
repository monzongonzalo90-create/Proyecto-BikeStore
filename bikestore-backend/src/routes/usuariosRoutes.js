import { Router } from "express";
import {
  getUsuarios,
  getUsuarioById,
  createUsuario,
  cambiarRolUsuario,
  cambiarEstadoUsuario,
  eliminarUsuario,
} from "../controllers/usuarioController.js";
import { verificarToken } from "../middlewares/authMiddleware.js";
import { verificarAdmin } from "../middlewares/adminMiddleware.js";

const router = Router();

router.get("/", verificarToken, verificarAdmin, getUsuarios);
router.post("/", verificarToken, verificarAdmin, createUsuario);
router.get("/:id", verificarToken, getUsuarioById);
router.patch("/:id/rol", verificarToken, verificarAdmin, cambiarRolUsuario);
router.patch("/:id/estado", verificarToken, verificarAdmin, cambiarEstadoUsuario);
router.delete("/:id", verificarToken, verificarAdmin, eliminarUsuario);

export default router;

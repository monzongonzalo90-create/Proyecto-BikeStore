import express from 'express';
import {
    registrarUsuario,
    loginUsuario,
    solicitarRecuperacionPassword,
    restablecerPassword
} from '../controllers/authController.js';

const router = express.Router();

router.post('/register', registrarUsuario);
router.post('/login', loginUsuario);
router.post('/recuperar-password', solicitarRecuperacionPassword);
router.post('/restablecer-password', restablecerPassword);

export default router;

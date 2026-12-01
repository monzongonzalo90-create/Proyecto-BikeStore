import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/jwtSecret.js';
import { esUsuarioAdmin } from './adminMiddleware.js';

// Middleware para verificar que el usuario envió un Token JWT válido
export const verificarToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];

    if (!authHeader) {
        return res.status(401).json({
            ok: false,
            mensaje: 'Acceso denegado. No se proporcionó un token de autenticación.'
        });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            ok: false,
            mensaje: 'Formato de token inválido.'
        });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.usuario = decoded;
        next();
    } catch (error) {
        return res.status(403).json({
            ok: false,
            mensaje: 'Token inválido o expirado.'
        });
    }
};

// Middleware para verificar privilegios de administrador de forma unificada
export const esAdmin = (req, res, next) => {
    if (!esUsuarioAdmin(req.usuario)) {
        return res.status(403).json({
            ok: false,
            mensaje: 'Acceso prohibido. Se requieren privilegios de administrador.'
        });
    }
    next();
};

export const isAdmin = esAdmin;

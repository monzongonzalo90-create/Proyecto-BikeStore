import { pool } from '../config/db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/jwtSecret.js';

// Controlador de Registro
export const registrarUsuario = async (req, res, next) => {
    try {
        const { nombre, email, password } = req.body;

        if (!nombre || !email || !password) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Los campos nombre, email y password son obligatorios.'
            });
        }

        const [existingUser] = await pool.query(
            'SELECT * FROM usuarios WHERE email = ?',
            [email]
        );

        if (existingUser.length > 0) {
            return res.status(409).json({
                ok: false,
                mensaje: 'El correo electrónico ya está registrado.'
            });
        }

        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        const [result] = await pool.query(
            'INSERT INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, ?)',
            [nombre, email, hashedPassword, 'cliente']
        );

        return res.status(201).json({
            ok: true,
            mensaje: '¡Usuario registrado con éxito!',
            userId: result.insertId
        });
    } catch (error) {
        next(error);
    }
};

// Controlador de Login
export const loginUsuario = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Debes proporcionar email y password.'
            });
        }

        const [users] = await pool.query(
            'SELECT * FROM usuarios WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                ok: false,
                mensaje: 'Credenciales inválidas (correo o contraseña incorrectos).'
            });
        }

        const user = users[0];
        const passwordMatch = await bcrypt.compare(password, user.password);

        if (!passwordMatch) {
            return res.status(401).json({
                ok: false,
                mensaje: 'Credenciales inválidas (correo o contraseña incorrectos).'
            });
        }

        const userId = user.id ?? user.id_usuario;

        const token = jwt.sign(
            { id: userId, email: user.email, rol: user.rol },
            JWT_SECRET,
            { expiresIn: '8h' }
        );

        return res.status(200).json({
            ok: true,
            mensaje: '¡Inicio de sesión exitoso!',
            token,
            usuario: {
                id: userId,
                nombre: user.nombre,
                email: user.email,
                rol: user.rol
            }
        });
    } catch (error) {
        next(error);
    }
};

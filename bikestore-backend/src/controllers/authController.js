import { pool } from '../config/db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { JWT_SECRET } from '../config/jwtSecret.js';
import { enviarCodigoRecuperacion } from '../config/mailer.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Controlador de Registro (RF-13)
export const registrarUsuario = async (req, res, next) => {
    try {
        const nombre = req.body.nombre?.trim();
        const correo = (req.body.correo ?? req.body.email ?? '').trim().toLowerCase();
        const { password } = req.body;

        if (!nombre || !correo || !password) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Los campos nombre, correo y contraseña son obligatorios.'
            });
        }

        if (!EMAIL_REGEX.test(correo)) {
            return res.status(400).json({
                ok: false,
                mensaje: 'El formato del correo electrónico no es válido.'
            });
        }

        if (String(password).length < 6) {
            return res.status(400).json({
                ok: false,
                mensaje: 'La contraseña debe tener al menos 6 caracteres.'
            });
        }

        const [existingUser] = await pool.query(
            'SELECT id_usuario FROM usuario WHERE correo = ?',
            [correo]
        );

        if (existingUser.length > 0) {
            return res.status(409).json({
                ok: false,
                mensaje: 'El correo electrónico ya está registrado.'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await pool.query(
            'INSERT INTO usuario (nombre, correo, password, rol, activo) VALUES (?, ?, ?, ?, ?)',
            [nombre, correo, hashedPassword, 'cliente', 1]
        );

        return res.status(201).json({
            ok: true,
            mensaje: '¡Usuario registrado con éxito!',
            id_usuario: result.insertId
        });
    } catch (error) {
        next(error);
    }
};

// Controlador de Login (RF-14)
export const loginUsuario = async (req, res, next) => {
    try {
        const correo = (req.body.correo ?? req.body.email ?? '').trim().toLowerCase();
        const { password } = req.body;

        if (!correo || !password) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Debes proporcionar correo y contraseña.'
            });
        }

        const [users] = await pool.query(
            'SELECT id_usuario, nombre, correo, password, rol, activo FROM usuario WHERE correo = ?',
            [correo]
        );

        if (users.length === 0) {
            return res.status(401).json({
                ok: false,
                mensaje: 'Credenciales inválidas (correo o contraseña incorrectos).'
            });
        }

        const user = users[0];

        if (Number(user.activo) === 0) {
            return res.status(403).json({
                ok: false,
                mensaje: 'Esta cuenta se encuentra desactivada. Contacta al administrador.'
            });
        }

        const passwordMatch = await bcrypt.compare(password, user.password);

        if (!passwordMatch) {
            return res.status(401).json({
                ok: false,
                mensaje: 'Credenciales inválidas (correo o contraseña incorrectos).'
            });
        }

        const token = jwt.sign(
            {
                id_usuario: user.id_usuario,
                id: user.id_usuario,
                correo: user.correo,
                rol: user.rol
            },
            JWT_SECRET,
            { expiresIn: '8h' }
        );

        return res.status(200).json({
            ok: true,
            mensaje: '¡Inicio de sesión exitoso!',
            token,
            usuario: {
                id_usuario: user.id_usuario,
                nombre: user.nombre,
                correo: user.correo,
                rol: user.rol
            }
        });
    } catch (error) {
        next(error);
    }
};

// Paso 1 de recuperación de contraseña: código numérico de 6 dígitos por correo (RF-16)
export const solicitarRecuperacionPassword = async (req, res, next) => {
    try {
        const correo = (req.body.correo ?? req.body.email ?? '').trim().toLowerCase();

        if (!correo || !EMAIL_REGEX.test(correo)) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Debes ingresar un correo electrónico válido.'
            });
        }

        const [users] = await pool.query(
            'SELECT id_usuario, nombre, correo, activo FROM usuario WHERE correo = ?',
            [correo]
        );

        if (users.length === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'No existe una cuenta registrada con ese correo electrónico.'
            });
        }

        const user = users[0];

        if (Number(user.activo) === 0) {
            return res.status(403).json({
                ok: false,
                mensaje: 'La cuenta está desactivada. Contacta al administrador.'
            });
        }

        const codigo = String(crypto.randomInt(100000, 1000000));

        const verificationToken = jwt.sign(
            {
                id_usuario: user.id_usuario,
                correo: user.correo,
                codigo,
                proposito: 'recuperar_password'
            },
            JWT_SECRET,
            { expiresIn: '15m' }
        );

        const resultadoEnvio = await enviarCodigoRecuperacion({
            correoDestino: user.correo,
            nombre: user.nombre,
            codigo
        });

        if (resultadoEnvio.enviadoPorCorreo) {
            return res.status(200).json({
                ok: true,
                mensaje: 'Te enviamos un código de 6 dígitos a tu correo electrónico. Revisa tu bandeja de entrada o spam.',
                verificationToken,
                enviadoPorCorreo: true,
                modoFallback: false,
                expiraEnMinutos: 15
            });
        }

        return res.status(200).json({
            ok: true,
            mensaje: 'Código de recuperación generado en modo prueba local.',
            notaFallback: 'EMAIL_USER o EMAIL_PASS no están configurados en .env: consulta la consola del servidor backend para ver el código de 6 dígitos.',
            verificationToken,
            enviadoPorCorreo: false,
            modoFallback: true,
            expiraEnMinutos: 15
        });
    } catch (error) {
        next(error);
    }
};

// Paso 2 de restablecimiento de contraseña validando código de 6 dígitos y verificationToken (RF-16)
export const restablecerPassword = async (req, res, next) => {
    try {
        const verificationToken = (req.body.verificationToken ?? req.body.token ?? '').trim();
        const codigo = String(req.body.codigo ?? '').trim();
        const nuevaPassword = req.body.nuevaPassword ?? req.body.password;

        if (!verificationToken || !codigo || !nuevaPassword) {
            return res.status(400).json({
                ok: false,
                mensaje: 'El token de verificación, el código de 6 dígitos y la nueva contraseña son obligatorios.'
            });
        }

        if (!/^\d{6}$/.test(codigo)) {
            return res.status(400).json({
                ok: false,
                mensaje: 'El código de recuperación debe ser numérico de 6 dígitos.'
            });
        }

        if (String(nuevaPassword).length < 6) {
            return res.status(400).json({
                ok: false,
                mensaje: 'La nueva contraseña debe tener al menos 6 caracteres.'
            });
        }

        let decoded;
        try {
            decoded = jwt.verify(verificationToken, JWT_SECRET);
        } catch {
            return res.status(400).json({
                ok: false,
                mensaje: 'La sesión de recuperación es inválida o ha expirado. Solicita un nuevo código.'
            });
        }

        if (decoded.proposito !== 'recuperar_password' || !decoded.id_usuario || !decoded.codigo) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Token de verificación no válido para esta operación.'
            });
        }

        if (String(decoded.codigo) !== codigo) {
            return res.status(400).json({
                ok: false,
                mensaje: 'El código de 6 dígitos ingresado es incorrecto.'
            });
        }

        const hashedPassword = await bcrypt.hash(nuevaPassword, 10);

        const [result] = await pool.query(
            'UPDATE usuario SET password = ? WHERE id_usuario = ? AND activo = 1',
            [hashedPassword, decoded.id_usuario]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'No fue posible actualizar la contraseña para este usuario.'
            });
        }

        return res.status(200).json({
            ok: true,
            mensaje: 'Contraseña restablecida exitosamente. Ya puedes iniciar sesión.'
        });
    } catch (error) {
        next(error);
    }
};

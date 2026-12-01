import { pool } from "../config/db.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { JWT_SECRET } from "../config/jwtSecret.js";
import { esUsuarioAdmin } from "../middlewares/adminMiddleware.js";

// Obtener todos los usuarios (solo admin)
export const getUsuarios = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      "SELECT id_usuario, nombre, email, rol, es_admin, fecha_creacion FROM usuarios ORDER BY id_usuario ASC"
    );
    return res.status(200).json({
      ok: true,
      usuarios: rows,
    });
  } catch (error) {
    next(error);
  }
};

// Obtener usuario por ID
export const getUsuarioById = async (req, res, next) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.query(
      "SELECT id_usuario, nombre, email, rol, es_admin, fecha_creacion FROM usuarios WHERE id_usuario = ?",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: "Usuario no encontrado",
      });
    }

    return res.status(200).json({
      ok: true,
      usuario: rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// Crear usuario (rol cliente por defecto para evitar escalamiento de privilegios)
export const createUsuario = async (req, res, next) => {
  const { nombre, email, password } = req.body;

  if (!nombre || !email || !password) {
    return res.status(400).json({
      ok: false,
      mensaje: "Los campos nombre, email y password son obligatorios",
    });
  }

  try {
    const [existing] = await pool.query(
      "SELECT id_usuario FROM usuarios WHERE email = ?",
      [email]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        ok: false,
        mensaje: "El correo electrónico ya está registrado",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      `INSERT INTO usuarios (nombre, email, password, rol, es_admin)
       VALUES (?, ?, ?, 'cliente', 0)`,
      [nombre, email, hashedPassword]
    );

    const [rows] = await pool.query(
      "SELECT id_usuario, nombre, email, rol, es_admin, fecha_creacion FROM usuarios WHERE id_usuario = ?",
      [result.insertId]
    );

    return res.status(201).json({
      ok: true,
      mensaje: "Usuario creado exitosamente",
      usuario: rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// Login de usuario
export const loginUsuario = async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      ok: false,
      mensaje: "Debes proporcionar email y password",
    });
  }

  try {
    const [rows] = await pool.query(
      "SELECT * FROM usuarios WHERE email = ?",
      [email]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: "Usuario no encontrado",
      });
    }

    const usuario = rows[0];
    const passwordValida = await bcrypt.compare(password, usuario.password);

    if (!passwordValida) {
      return res.status(401).json({
        ok: false,
        mensaje: "Contraseña incorrecta",
      });
    }

    const adminFlag = esUsuarioAdmin(usuario) ? 1 : 0;
    const rolNormalizado = adminFlag ? "admin" : (usuario.rol || "cliente");

    const token = jwt.sign(
      {
        id: usuario.id_usuario,
        email: usuario.email,
        rol: rolNormalizado,
        es_admin: adminFlag,
      },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    return res.status(200).json({
      ok: true,
      mensaje: "¡Inicio de sesión exitoso!",
      token,
      usuario: {
        id: usuario.id_usuario,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: rolNormalizado,
        es_admin: adminFlag,
      },
    });
  } catch (error) {
    next(error);
  }
};

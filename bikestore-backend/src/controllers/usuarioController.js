import { pool } from "../config/db.js";
import bcrypt from "bcrypt";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES_PERMITIDOS = ["admin", "cliente"];
const USUARIO_SELECT = "SELECT id_usuario, nombre, correo, rol, activo FROM usuario";

// Listar y buscar usuarios (solo admin, RF-27)
export const getUsuarios = async (req, res, next) => {
  try {
    const { buscar, rol, activo } = req.query;
    const condiciones = [];
    const params = [];

    if (buscar && String(buscar).trim() !== "") {
      const termino = `%${String(buscar).trim()}%`;
      condiciones.push("(nombre LIKE ? OR correo LIKE ?)");
      params.push(termino, termino);
    }

    if (rol && ROLES_PERMITIDOS.includes(String(rol).trim().toLowerCase())) {
      condiciones.push("rol = ?");
      params.push(String(rol).trim().toLowerCase());
    }

    if (activo !== undefined && String(activo).trim() !== "" && String(activo).toLowerCase() !== "todos") {
      const activoVal = String(activo).trim();
      if (activoVal === "1" || activoVal === "0") {
        condiciones.push("activo = ?");
        params.push(Number(activoVal));
      }
    }

    const whereClause = condiciones.length > 0 ? `WHERE ${condiciones.join(" AND ")}` : "";
    const [rows] = await pool.query(
      `${USUARIO_SELECT} ${whereClause} ORDER BY id_usuario ASC`,
      params
    );

    return res.status(200).json({
      ok: true,
      total: rows.length,
      usuarios: rows,
    });
  } catch (error) {
    next(error);
  }
};

// Obtener usuario por ID (admin o el propio usuario autenticado)
export const getUsuarioById = async (req, res, next) => {
  const idUsuario = Number(req.params.id);
  const solicitanteId = Number(req.usuario?.id_usuario ?? req.usuario?.id);
  const esAdmin = req.usuario?.rol === "admin";

  if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
    return res.status(400).json({
      ok: false,
      mensaje: "El identificador del usuario no es válido.",
    });
  }

  if (!esAdmin && solicitanteId !== idUsuario) {
    return res.status(403).json({
      ok: false,
      mensaje: "No tienes permisos para consultar la información de otro usuario.",
    });
  }

  try {
    const [rows] = await pool.query(
      `${USUARIO_SELECT} WHERE id_usuario = ?`,
      [idUsuario]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: "Usuario no encontrado.",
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

// Crear usuario desde administración
export const createUsuario = async (req, res, next) => {
  const nombre = req.body.nombre?.trim();
  const correo = (req.body.correo ?? req.body.email ?? "").trim().toLowerCase();
  const { password } = req.body;
  const rolSolicitado = String(req.body.rol ?? "cliente").trim().toLowerCase();

  if (!nombre || !correo || !password) {
    return res.status(400).json({
      ok: false,
      mensaje: "Los campos nombre, correo y contraseña son obligatorios.",
    });
  }

  if (!EMAIL_REGEX.test(correo)) {
    return res.status(400).json({
      ok: false,
      mensaje: "El formato del correo electrónico no es válido.",
    });
  }

  if (String(password).length < 6) {
    return res.status(400).json({
      ok: false,
      mensaje: "La contraseña debe tener al menos 6 caracteres.",
    });
  }

  if (!ROLES_PERMITIDOS.includes(rolSolicitado)) {
    return res.status(400).json({
      ok: false,
      mensaje: "El rol debe ser 'admin' o 'cliente'.",
    });
  }

  try {
    const [existing] = await pool.query(
      "SELECT id_usuario FROM usuario WHERE correo = ?",
      [correo]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        ok: false,
        mensaje: "El correo electrónico ya está registrado.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      "INSERT INTO usuario (nombre, correo, password, rol, activo) VALUES (?, ?, ?, ?, 1)",
      [nombre, correo, hashedPassword, rolSolicitado]
    );

    const [rows] = await pool.query(
      `${USUARIO_SELECT} WHERE id_usuario = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      ok: true,
      mensaje: "Usuario creado exitosamente.",
      usuario: rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// Cambiar rol de usuario (admin, RF-28)
export const cambiarRolUsuario = async (req, res, next) => {
  const idTarget = Number(req.params.id);
  const adminActualId = Number(req.usuario?.id_usuario ?? req.usuario?.id);
  const nuevoRol = String(req.body.rol ?? "").trim().toLowerCase();

  if (!Number.isInteger(idTarget) || idTarget <= 0) {
    return res.status(400).json({ ok: false, mensaje: "ID de usuario no válido." });
  }

  if (!ROLES_PERMITIDOS.includes(nuevoRol)) {
    return res.status(400).json({
      ok: false,
      mensaje: "Rol inválido. Valores permitidos: 'admin' o 'cliente'.",
    });
  }

  if (idTarget === adminActualId && nuevoRol !== "admin") {
    return res.status(400).json({
      ok: false,
      mensaje: "No puedes retirar el rol de administrador de tu propia cuenta en sesión.",
    });
  }

  try {
    const [result] = await pool.query(
      "UPDATE usuario SET rol = ? WHERE id_usuario = ?",
      [nuevoRol, idTarget]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, mensaje: "Usuario no encontrado." });
    }

    const [rows] = await pool.query(`${USUARIO_SELECT} WHERE id_usuario = ?`, [idTarget]);

    return res.status(200).json({
      ok: true,
      mensaje: `Rol actualizado a '${nuevoRol}' correctamente.`,
      usuario: rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// Activar o desactivar cuenta de usuario (admin, RF-29)
export const cambiarEstadoUsuario = async (req, res, next) => {
  const idTarget = Number(req.params.id);
  const adminActualId = Number(req.usuario?.id_usuario ?? req.usuario?.id);

  if (!Number.isInteger(idTarget) || idTarget <= 0) {
    return res.status(400).json({ ok: false, mensaje: "ID de usuario no válido." });
  }

  try {
    const [existentes] = await pool.query(
      "SELECT activo FROM usuario WHERE id_usuario = ?",
      [idTarget]
    );

    if (existentes.length === 0) {
      return res.status(404).json({ ok: false, mensaje: "Usuario no encontrado." });
    }

    const nuevoEstado =
      req.body.activo !== undefined
        ? Number(req.body.activo)
          ? 1
          : 0
        : Number(existentes[0].activo) === 1
        ? 0
        : 1;

    if (idTarget === adminActualId && nuevoEstado === 0) {
      return res.status(400).json({
        ok: false,
        mensaje: "No puedes desactivar tu propia cuenta mientras estás conectado.",
      });
    }

    await pool.query("UPDATE usuario SET activo = ? WHERE id_usuario = ?", [
      nuevoEstado,
      idTarget,
    ]);

    const [rows] = await pool.query(`${USUARIO_SELECT} WHERE id_usuario = ?`, [idTarget]);

    return res.status(200).json({
      ok: true,
      mensaje: nuevoEstado === 1 ? "Cuenta activada correctamente." : "Cuenta desactivada correctamente.",
      usuario: rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// Eliminar usuario protegiendo integridad referencial (admin, RF-29, RF-30)
export const eliminarUsuario = async (req, res, next) => {
  const idTarget = Number(req.params.id);
  const adminActualId = Number(req.usuario?.id_usuario ?? req.usuario?.id);

  if (!Number.isInteger(idTarget) || idTarget <= 0) {
    return res.status(400).json({ ok: false, mensaje: "ID de usuario no válido." });
  }

  if (idTarget === adminActualId) {
    return res.status(400).json({
      ok: false,
      mensaje: "No puedes eliminar tu propia cuenta en sesión.",
    });
  }

  try {
    const [existentes] = await pool.query(
      "SELECT id_usuario FROM usuario WHERE id_usuario = ?",
      [idTarget]
    );

    if (existentes.length === 0) {
      return res.status(404).json({ ok: false, mensaje: "Usuario no encontrado." });
    }

    const [pedidos] = await pool.query(
      "SELECT COUNT(*) AS total FROM pedido WHERE id_usuario = ?",
      [idTarget]
    );
    const [entradas] = await pool.query(
      "SELECT COUNT(*) AS total FROM entrada_mercancia WHERE id_usuario = ?",
      [idTarget]
    );

    if (Number(pedidos[0]?.total || 0) > 0 || Number(entradas[0]?.total || 0) > 0) {
      return res.status(409).json({
        ok: false,
        mensaje:
          "No se puede eliminar la cuenta porque tiene pedidos o entradas de mercancía asociadas. Desactívala en su lugar.",
      });
    }

    await pool.query("DELETE FROM usuario WHERE id_usuario = ?", [idTarget]);

    return res.status(200).json({
      ok: true,
      mensaje: "Usuario eliminado exitosamente.",
      id_usuario: idTarget,
    });
  } catch (error) {
    next(error);
  }
};

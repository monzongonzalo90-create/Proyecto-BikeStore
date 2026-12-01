import { pool } from "../config/db.js";

export const getCategorias = async (req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM categorias ORDER BY id_categoria ASC");
    return res.status(200).json({
      ok: true,
      data: rows,
    });
  } catch (error) {
    next(error);
  }
};

export const createCategoria = async (req, res, next) => {
  const { nombre, descripcion } = req.body;

  if (!nombre) {
    return res.status(400).json({
      ok: false,
      message: "El nombre de la categoría es obligatorio",
    });
  }

  try {
    const [result] = await pool.query(
      "INSERT INTO categorias (nombre, descripcion) VALUES (?, ?)",
      [nombre, descripcion ?? null]
    );

    const [rows] = await pool.query(
      "SELECT * FROM categorias WHERE id_categoria = ?",
      [result.insertId]
    );

    return res.status(201).json({
      ok: true,
      message: "Categoría creada exitosamente",
      data: rows[0],
    });
  } catch (error) {
    next(error);
  }
};

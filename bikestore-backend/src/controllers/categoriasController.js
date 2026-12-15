import { pool } from "../config/db.js";

export const getCategorias = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      "SELECT id_categoria, nombre FROM categoria ORDER BY id_categoria ASC"
    );
    return res.status(200).json({
      ok: true,
      categorias: rows,
      data: rows,
    });
  } catch (error) {
    next(error);
  }
};

export const createCategoria = async (req, res, next) => {
  const nombre = req.body.nombre?.trim();

  if (!nombre) {
    return res.status(400).json({
      ok: false,
      mensaje: "El nombre de la categoría es obligatorio.",
    });
  }

  try {
    const [result] = await pool.query(
      "INSERT INTO categoria (nombre) VALUES (?)",
      [nombre]
    );

    const [rows] = await pool.query(
      "SELECT id_categoria, nombre FROM categoria WHERE id_categoria = ?",
      [result.insertId]
    );

    return res.status(201).json({
      ok: true,
      mensaje: "Categoría creada exitosamente.",
      categoria: rows[0],
      data: rows[0],
    });
  } catch (error) {
    next(error);
  }
};

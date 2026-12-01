import { pool } from "../config/db.js";

export const obtenerProductosDisponibles = async (req, res, next) => {
  try {
    const query = `
      SELECT id, nombre, descripcion, precio, stock, categoria, imagen_url, activo
      FROM productos
      WHERE stock > 0
      ORDER BY id ASC
    `;

    const [rows] = await pool.query(query);

    return res.status(200).json({
      ok: true,
      total: rows.length,
      productos: rows,
    });
  } catch (error) {
    next(error);
  }
};

export const obtenerProductoPorId = async (req, res, next) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.query(
      "SELECT id, nombre, descripcion, precio, stock, categoria, imagen_url, activo FROM productos WHERE id = ?",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: "Producto no encontrado",
      });
    }

    return res.status(200).json({
      ok: true,
      producto: rows[0],
    });
  } catch (error) {
    next(error);
  }
};

export const crearProducto = async (req, res, next) => {
  const { nombre, descripcion, precio, stock, categoria, imagen_url, activo } = req.body;

  if (!nombre || precio === undefined || Number(precio) < 0) {
    return res.status(400).json({
      ok: false,
      mensaje: "Los campos nombre y precio (válido) son obligatorios",
    });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO productos (nombre, descripcion, precio, stock, categoria, imagen_url, activo)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        nombre,
        descripcion ?? null,
        precio,
        stock ?? 0,
        categoria ?? null,
        imagen_url ?? null,
        activo ?? 1,
      ]
    );

    const [rows] = await pool.query(
      "SELECT id, nombre, descripcion, precio, stock, categoria, imagen_url, activo FROM productos WHERE id = ?",
      [result.insertId]
    );

    return res.status(201).json({
      ok: true,
      mensaje: "Producto creado exitosamente",
      producto: rows[0],
    });
  } catch (error) {
    next(error);
  }
};

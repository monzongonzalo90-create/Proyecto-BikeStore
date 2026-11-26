import { pool } from "../config/db.js"; // Ajusta si db.js exporta con otro nombre

export const obtenerProductosDisponibles = async (req, res) => {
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
    console.error("Error al consultar productos disponibles:", error);
    return res.status(500).json({
      ok: false,
      mensaje: "Error interno al obtener los productos disponibles",
    });
  }
};
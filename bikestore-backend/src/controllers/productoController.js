import { pool } from "../config/db.js";

const ORDEN_PERMITIDO = {
  precio_asc: "a.precio ASC, a.id_articulo ASC",
  precio_desc: "a.precio DESC, a.id_articulo ASC",
};

// Catálogo público de artículos activos con stock (RF-01 a RF-04)
export const obtenerProductosDisponibles = async (req, res, next) => {
  try {
    const { categoria, orden } = req.query;
    const condiciones = ["a.activo = 1", "a.stock > 0"];
    const params = [];

    if (categoria !== undefined && String(categoria).trim() !== "" && String(categoria).toLowerCase() !== "todas") {
      const catValor = String(categoria).trim();
      if (/^\d+$/.test(catValor)) {
        condiciones.push("a.id_categoria = ?");
        params.push(Number(catValor));
      } else {
        condiciones.push("c.nombre = ?");
        params.push(catValor);
      }
    }

    const orderBy = ORDEN_PERMITIDO[orden] || "a.id_articulo ASC";

    const query = `
      SELECT
        a.id_articulo,
        a.id_categoria,
        c.nombre AS categoria,
        a.nombre,
        a.descripcion,
        a.precio,
        a.stock,
        a.imagen_url,
        a.activo
      FROM articulo a
      INNER JOIN categoria c ON a.id_categoria = c.id_categoria
      WHERE ${condiciones.join(" AND ")}
      ORDER BY ${orderBy}
    `;

    const [rows] = await pool.query(query, params);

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
  const idArticulo = Number(req.params.id);

  if (!Number.isInteger(idArticulo) || idArticulo <= 0) {
    return res.status(400).json({
      ok: false,
      mensaje: "El identificador del artículo no es válido.",
    });
  }

  try {
    const [rows] = await pool.query(
      `SELECT
        a.id_articulo,
        a.id_categoria,
        c.nombre AS categoria,
        a.nombre,
        a.descripcion,
        a.precio,
        a.stock,
        a.imagen_url,
        a.activo
      FROM articulo a
      INNER JOIN categoria c ON a.id_categoria = c.id_categoria
      WHERE a.id_articulo = ?`,
      [idArticulo]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: "Artículo no encontrado.",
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
  const { id_categoria, nombre, descripcion, precio, stock, imagen_url, activo } = req.body;
  const categoriaId = Number(id_categoria);
  const precioNum = Number(precio);
  const stockNum = stock === undefined ? 0 : Number(stock);
  const activoVal = activo === undefined ? 1 : Number(activo) ? 1 : 0;

  if (!nombre || !String(nombre).trim() || !Number.isInteger(categoriaId) || categoriaId <= 0 || Number.isNaN(precioNum) || precioNum < 0) {
    return res.status(400).json({
      ok: false,
      mensaje: "Los campos nombre, id_categoria y precio válido son obligatorios.",
    });
  }

  if (!Number.isInteger(stockNum) || stockNum < 0) {
    return res.status(400).json({
      ok: false,
      mensaje: "El stock debe ser un número entero mayor o igual a 0.",
    });
  }

  try {
    const [categorias] = await pool.query(
      "SELECT id_categoria FROM categoria WHERE id_categoria = ?",
      [categoriaId]
    );

    if (categorias.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: "La categoría indicada no existe.",
      });
    }

    const [result] = await pool.query(
      `INSERT INTO articulo (id_categoria, nombre, descripcion, precio, stock, imagen_url, activo)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        categoriaId,
        String(nombre).trim(),
        descripcion ?? null,
        precioNum,
        stockNum,
        imagen_url ?? null,
        activoVal,
      ]
    );

    const [rows] = await pool.query(
      `SELECT
        a.id_articulo,
        a.id_categoria,
        c.nombre AS categoria,
        a.nombre,
        a.descripcion,
        a.precio,
        a.stock,
        a.imagen_url,
        a.activo
      FROM articulo a
      INNER JOIN categoria c ON a.id_categoria = c.id_categoria
      WHERE a.id_articulo = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      ok: true,
      mensaje: "Artículo creado exitosamente.",
      producto: rows[0],
    });
  } catch (error) {
    next(error);
  }
};

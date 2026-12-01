import { pool } from "../config/db.js";

// 1. Obtener todas las ventas registradas
export const getVentas = async (req, res, next) => {
  try {
    const query = `
      SELECT v.id_venta, v.fecha_venta, v.total, u.nombre AS cliente
      FROM ventas v
      INNER JOIN usuarios u ON v.id_usuario = u.id_usuario
      ORDER BY v.fecha_venta DESC
    `;
    const [rows] = await pool.query(query);
    return res.status(200).json({
      ok: true,
      ventas: rows,
    });
  } catch (error) {
    next(error);
  }
};

// 2. Registrar una nueva venta (Transacción de Venta + Detalles en MySQL)
export const createVenta = async (req, res, next) => {
  const { id_usuario, productos } = req.body;
  const usuarioId = id_usuario ?? req.usuario?.id;

  if (!usuarioId || !Array.isArray(productos) || productos.length === 0) {
    return res.status(400).json({
      ok: false,
      mensaje: "Debes enviar id_usuario y un arreglo no vacío de productos",
    });
  }

  let connection;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    let total = 0;
    for (const item of productos) {
      const cantidad = Number(item.cantidad);
      const precioUnitario = Number(item.precio_unitario);
      if (!item.id_producto || Number.isNaN(cantidad) || cantidad <= 0 || Number.isNaN(precioUnitario) || precioUnitario < 0) {
        await connection.rollback();
        return res.status(400).json({
          ok: false,
          mensaje: "Cada producto debe incluir id_producto, cantidad (> 0) y precio_unitario (>= 0) válidos",
        });
      }
      total += cantidad * precioUnitario;
    }

    const [ventaResult] = await connection.query(
      `INSERT INTO ventas (id_usuario, total, fecha_venta)
       VALUES (?, ?, NOW())`,
      [usuarioId, total]
    );

    const idVenta = ventaResult.insertId;

    const detalleQuery = `
      INSERT INTO detalle_ventas (id_venta, id_producto, cantidad, precio_unitario)
      VALUES (?, ?, ?, ?)
    `;

    for (const item of productos) {
      await connection.query(detalleQuery, [
        idVenta,
        item.id_producto,
        Number(item.cantidad),
        Number(item.precio_unitario),
      ]);
    }

    await connection.commit();

    const [ventaRows] = await connection.query(
      "SELECT id_venta, id_usuario, fecha_venta, total FROM ventas WHERE id_venta = ?",
      [idVenta]
    );

    return res.status(201).json({
      ok: true,
      mensaje: "Venta registrada exitosamente",
      venta: ventaRows[0],
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Error al hacer rollback:", rollbackError.message);
      }
    }
    next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

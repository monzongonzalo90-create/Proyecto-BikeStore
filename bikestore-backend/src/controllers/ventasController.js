import { pool } from "../config/db.js";
import { realizarCheckout } from "./pedidoController.js";

// 1. Obtener todas las ventas/pedidos registrados sobre el esquema real
export const getVentas = async (req, res, next) => {
  try {
    const query = `
      SELECT
        p.id_pedido,
        p.fecha,
        p.estado,
        u.id_usuario,
        u.nombre AS cliente,
        u.correo,
        COALESCE(pg.monto, 0) AS total,
        pg.metodo_pago,
        pg.estado_pago
      FROM pedido p
      INNER JOIN usuario u ON p.id_usuario = u.id_usuario
      LEFT JOIN pago pg ON pg.id_pedido = p.id_pedido
      ORDER BY p.fecha DESC, p.id_pedido DESC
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

// 2. Unificado con el flujo transaccional de checkout en pedidoController
export const createVenta = realizarCheckout;

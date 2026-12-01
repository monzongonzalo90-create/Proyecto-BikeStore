import { pool } from '../config/db.js';

// Obtener métricas generales para el Dashboard del Administrador
export const obtenerMetricasDashboard = async (req, res, next) => {
    try {
        const [totalProductos] = await pool.query(
            'SELECT COUNT(*) as count FROM productos WHERE activo = 1'
        );

        const [totalUsuarios] = await pool.query(
            'SELECT COUNT(*) as count FROM usuarios'
        );

        const [totalVentas] = await pool.query(
            'SELECT COUNT(*) as total_pedidos, COALESCE(SUM(total), 0) as ingresos_totales FROM pedidos'
        );

        return res.status(200).json({
            ok: true,
            mensaje: 'Métricas del dashboard obtenidas con éxito',
            estadisticas: {
                productosActivos: totalProductos[0].count,
                usuariosRegistrados: totalUsuarios[0].count,
                totalPedidos: totalVentas[0].total_pedidos,
                ingresosTotales: totalVentas[0].ingresos_totales
            }
        });
    } catch (error) {
        next(error);
    }
};

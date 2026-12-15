import { pool } from '../config/db.js';

const construirFiltrosPedidos = ({ fechaInicio, fechaFin, id_categoria }) => {
    const condiciones = [];
    const params = [];

    if (fechaInicio && String(fechaInicio).trim() !== '') {
        condiciones.push('p.fecha >= ?');
        params.push(`${String(fechaInicio).trim()} 00:00:00`);
    }

    if (fechaFin && String(fechaFin).trim() !== '') {
        condiciones.push('p.fecha <= ?');
        params.push(`${String(fechaFin).trim()} 23:59:59`);
    }

    if (id_categoria !== undefined && String(id_categoria).trim() !== '' && String(id_categoria).toLowerCase() !== 'todas') {
        const catId = Number(id_categoria);
        if (Number.isInteger(catId) && catId > 0) {
            condiciones.push('a.id_categoria = ?');
            params.push(catId);
        }
    }

    return { condiciones, params };
};

// Obtener métricas reales para el Dashboard del Administrador (RF-21 a RF-25)
export const obtenerMetricasDashboard = async (req, res, next) => {
    try {
        const { fechaInicio, fechaFin, id_categoria } = req.query;

        if (fechaInicio && fechaFin && String(fechaInicio) > String(fechaFin)) {
            return res.status(400).json({
                ok: false,
                mensaje: 'La fecha de inicio no puede ser mayor que la fecha fin.'
            });
        }

        const { condiciones, params } = construirFiltrosPedidos({ fechaInicio, fechaFin, id_categoria });
        const whereVentas = ["p.estado <> 'cancelado'", ...condiciones].join(' AND ');

        // 1. Ventas totales y cantidad de pedidos
        const [resumenRows] = await pool.query(
            `SELECT
                COUNT(DISTINCT p.id_pedido) AS cantidadPedidos,
                COALESCE(SUM(dp.cantidad * dp.precio_unitario), 0) AS ventasTotales
             FROM pedido p
             INNER JOIN detalle_pedido dp ON dp.id_pedido = p.id_pedido
             INNER JOIN articulo a ON a.id_articulo = dp.id_articulo
             WHERE ${whereVentas}`,
            params
        );

        // 2. Productos más vendidos (top 5)
        const [topProductos] = await pool.query(
            `SELECT
                a.id_articulo AS id,
                a.id_articulo,
                a.nombre,
                c.nombre AS categoria,
                COALESCE(SUM(dp.cantidad), 0) AS vendidos,
                COALESCE(SUM(dp.cantidad * dp.precio_unitario), 0) AS ingreso
             FROM detalle_pedido dp
             INNER JOIN pedido p ON dp.id_pedido = p.id_pedido
             INNER JOIN articulo a ON dp.id_articulo = a.id_articulo
             INNER JOIN categoria c ON a.id_categoria = c.id_categoria
             WHERE ${whereVentas}
             GROUP BY a.id_articulo, a.nombre, c.nombre
             ORDER BY vendidos DESC, ingreso DESC
             LIMIT 5`,
            params
        );

        // 3. Alertas de bajo stock (stock <= 5 en artículos activos)
        const stockCondiciones = ['a.activo = 1', 'a.stock <= 5'];
        const stockParams = [];
        if (id_categoria !== undefined && String(id_categoria).trim() !== '' && String(id_categoria).toLowerCase() !== 'todas') {
            const catId = Number(id_categoria);
            if (Number.isInteger(catId) && catId > 0) {
                stockCondiciones.push('a.id_categoria = ?');
                stockParams.push(catId);
            }
        }

        const [bajoStockRows] = await pool.query(
            `SELECT a.id_articulo, a.nombre, a.stock, c.nombre AS categoria
             FROM articulo a
             INNER JOIN categoria c ON a.id_categoria = c.id_categoria
             WHERE ${stockCondiciones.join(' AND ')}
             ORDER BY a.stock ASC, a.nombre ASC`,
            stockParams
        );

        const [pendientesRows] = await pool.query(
            "SELECT COUNT(*) AS total FROM pedido WHERE estado = 'pendiente'"
        );

        const alertasOperativas = bajoStockRows.map((art) => ({
            id: `stock-${art.id_articulo}`,
            tipo: art.stock === 0 ? 'Sin stock' : 'Stock bajo',
            mensaje: `"${art.nombre}" (${art.categoria}) tiene ${art.stock} unidades disponibles.`
        }));

        if (Number(pendientesRows[0]?.total || 0) > 0) {
            alertasOperativas.push({
                id: 'pedidos-pendientes',
                tipo: 'Pedidos pendientes',
                mensaje: `Hay ${pendientesRows[0].total} pedido(s) en estado pendiente.`
            });
        }

        // 4. Totales generales de inventario y usuarios activos
        const [articulosRows] = await pool.query(
            'SELECT COUNT(*) AS count FROM articulo WHERE activo = 1'
        );
        const [usuariosRows] = await pool.query(
            'SELECT COUNT(*) AS count FROM usuario WHERE activo = 1'
        );

        // 5. Resumen reciente de pedidos con filtros aplicados
        const whereResumen = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
        const [resumenReciente] = await pool.query(
            `SELECT
                p.id_pedido,
                CONCAT('PED-', p.id_pedido) AS referencia,
                u.nombre AS cliente,
                GROUP_CONCAT(DISTINCT c.nombre ORDER BY c.nombre SEPARATOR ', ') AS categoria,
                COALESCE(SUM(dp.cantidad * dp.precio_unitario), 0) AS total,
                p.estado,
                p.fecha,
                COALESCE(pg.metodo_pago, 'N/A') AS metodo_pago,
                COALESCE(pg.estado_pago, 'pendiente') AS estado_pago
             FROM pedido p
             INNER JOIN usuario u ON p.id_usuario = u.id_usuario
             INNER JOIN detalle_pedido dp ON dp.id_pedido = p.id_pedido
             INNER JOIN articulo a ON dp.id_articulo = a.id_articulo
             INNER JOIN categoria c ON a.id_categoria = c.id_categoria
             LEFT JOIN pago pg ON pg.id_pedido = p.id_pedido
             ${whereResumen}
             GROUP BY p.id_pedido, u.nombre, p.estado, p.fecha, pg.metodo_pago, pg.estado_pago
             ORDER BY p.fecha DESC, p.id_pedido DESC
             LIMIT 10`,
            params
        );

        return res.status(200).json({
            ok: true,
            mensaje: 'Métricas del dashboard obtenidas con éxito.',
            ventasTotales: Number(resumenRows[0]?.ventasTotales || 0),
            cantidadPedidos: Number(resumenRows[0]?.cantidadPedidos || 0),
            articulosActivos: Number(articulosRows[0]?.count || 0),
            usuariosActivos: Number(usuariosRows[0]?.count || 0),
            productosMasVendidos: topProductos.map((item) => ({
                ...item,
                vendidos: Number(item.vendidos || 0),
                ingreso: Number(item.ingreso || 0)
            })),
            alertasOperativas,
            resumenReciente: resumenReciente.map((fila) => ({
                ...fila,
                total: Number(fila.total || 0)
            })),
            filtrosAplicados: {
                fechaInicio: fechaInicio || null,
                fechaFin: fechaFin || null,
                id_categoria: id_categoria || null
            }
        });
    } catch (error) {
        next(error);
    }
};

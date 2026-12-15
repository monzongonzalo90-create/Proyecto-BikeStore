import { pool } from '../config/db.js';

// Generar informe detallado de ventas sobre el esquema real con filtros por fecha y categoría (RF-25)
export const obtenerInformeDeVentas = async (req, res, next) => {
    try {
        const { fechaInicio, fechaFin, id_categoria, estado } = req.query;

        if (fechaInicio && fechaFin && String(fechaInicio) > String(fechaFin)) {
            return res.status(400).json({
                ok: false,
                mensaje: 'La fecha de inicio no puede ser mayor que la fecha fin.'
            });
        }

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
            if (!Number.isInteger(catId) || catId <= 0) {
                return res.status(400).json({
                    ok: false,
                    mensaje: 'El filtro de categoría no es válido.'
                });
            }
            condiciones.push('a.id_categoria = ?');
            params.push(catId);
        }

        if (estado && String(estado).trim() !== '' && String(estado).toLowerCase() !== 'todos') {
            condiciones.push('p.estado = ?');
            params.push(String(estado).trim());
        }

        const whereClause = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';

        const query = `
            SELECT
                p.id_pedido,
                CONCAT('PED-', p.id_pedido) AS referencia,
                p.fecha,
                p.estado AS estado_pedido,
                u.id_usuario,
                u.nombre AS cliente,
                u.correo,
                a.id_articulo,
                a.nombre AS articulo,
                a.id_categoria,
                c.nombre AS categoria,
                dp.cantidad,
                dp.precio_unitario,
                (dp.cantidad * dp.precio_unitario) AS subtotal,
                COALESCE(pg.metodo_pago, 'N/A') AS metodo_pago,
                COALESCE(pg.estado_pago, 'pendiente') AS estado_pago
            FROM pedido p
            INNER JOIN usuario u ON p.id_usuario = u.id_usuario
            INNER JOIN detalle_pedido dp ON dp.id_pedido = p.id_pedido
            INNER JOIN articulo a ON dp.id_articulo = a.id_articulo
            INNER JOIN categoria c ON a.id_categoria = c.id_categoria
            LEFT JOIN pago pg ON pg.id_pedido = p.id_pedido
            ${whereClause}
            ORDER BY p.fecha DESC, p.id_pedido DESC, dp.id_detalle_pedido ASC
        `;

        const [rows] = await pool.query(query, params);

        const informe = rows.map((row) => ({
            ...row,
            cantidad: Number(row.cantidad || 0),
            precio_unitario: Number(row.precio_unitario || 0),
            subtotal: Number(row.subtotal || 0)
        }));

        const pedidosUnicos = new Set(
            informe.filter((r) => r.estado_pedido !== 'cancelado').map((r) => r.id_pedido)
        ).size;
        const totalUnidades = informe
            .filter((r) => r.estado_pedido !== 'cancelado')
            .reduce((acc, r) => acc + r.cantidad, 0);
        const totalIngresos = informe
            .filter((r) => r.estado_pedido !== 'cancelado')
            .reduce((acc, r) => acc + r.subtotal, 0);

        return res.status(200).json({
            ok: true,
            mensaje: 'Informe de ventas generado con éxito.',
            totalRegistros: informe.length,
            resumen: {
                totalRegistros: informe.length,
                pedidosUnicos,
                totalUnidades,
                totalIngresos
            },
            filtrosAplicados: {
                fechaInicio: fechaInicio || null,
                fechaFin: fechaFin || null,
                id_categoria: id_categoria || null,
                estado: estado || null
            },
            informe
        });
    } catch (error) {
        next(error);
    }
};

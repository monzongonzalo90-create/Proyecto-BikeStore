import { pool } from '../config/db.js';

const enmascararCuenta = (valor) => {
    const limpio = String(valor || '').replace(/\s+/g, '');
    if (limpio.length <= 4) return limpio || 'N/A';
    return `**** ${limpio.slice(-4)}`;
};

// Checkout autenticado en transacción MySQL (RF-09 a RF-12)
export const realizarCheckout = async (req, res, next) => {
    const usuarioId = Number(req.usuario?.id_usuario ?? req.usuario?.id);

    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
        return res.status(401).json({
            ok: false,
            mensaje: 'Debes iniciar sesión para realizar una compra.'
        });
    }

    const rawItems = Array.isArray(req.body.items)
        ? req.body.items
        : Array.isArray(req.body.productos)
        ? req.body.productos
        : [];

    if (rawItems.length === 0) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Debes enviar al menos un artículo para realizar el checkout.'
        });
    }

    const metodoPago = String(req.body.metodo_pago ?? '').trim();
    const direccionEnvio = String(req.body.direccion_envio ?? '').trim();
    const titular = String(req.body.titular ?? '').trim();
    const numeroCuenta = String(req.body.numero_cuenta ?? '').trim();

    if (!metodoPago || !direccionEnvio || !titular || !numeroCuenta) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Debes completar dirección de envío, método de pago, titular y número de cuenta/tarjeta.'
        });
    }

    // Consolidar cantidades por id_articulo para validar stock total y respetar UNIQUE (id_pedido, id_articulo)
    const cantidadesPorArticulo = new Map();
    for (const item of rawItems) {
        const idArticulo = Number(item.id_articulo ?? item.id ?? item.id_producto);
        const cantidad = Number(item.cantidad);

        if (!Number.isInteger(idArticulo) || idArticulo <= 0 || !Number.isInteger(cantidad) || cantidad <= 0) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Cada ítem debe incluir un id_articulo válido y una cantidad entera mayor a 0.'
            });
        }

        cantidadesPorArticulo.set(
            idArticulo,
            (cantidadesPorArticulo.get(idArticulo) || 0) + cantidad
        );
    }

    let connection;

    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [usuarios] = await connection.query(
            'SELECT id_usuario, nombre, correo, activo FROM usuario WHERE id_usuario = ?',
            [usuarioId]
        );

        if (usuarios.length === 0 || Number(usuarios[0].activo) === 0) {
            await connection.rollback();
            return res.status(403).json({
                ok: false,
                mensaje: 'La cuenta de usuario no existe o está desactivada.'
            });
        }

        const usuario = usuarios[0];
        const itemsVerificados = [];
        let montoTotal = 0;

        for (const [idArticulo, cantidad] of cantidadesPorArticulo.entries()) {
            const [articulos] = await connection.query(
                'SELECT id_articulo, nombre, precio, stock, activo FROM articulo WHERE id_articulo = ? FOR UPDATE',
                [idArticulo]
            );

            if (articulos.length === 0) {
                await connection.rollback();
                return res.status(404).json({
                    ok: false,
                    mensaje: `El artículo con ID ${idArticulo} no existe.`
                });
            }

            const articulo = articulos[0];

            if (Number(articulo.activo) !== 1) {
                await connection.rollback();
                return res.status(400).json({
                    ok: false,
                    mensaje: `El artículo "${articulo.nombre}" no está disponible en el catálogo.`
                });
            }

            const stockDisponible = Number(articulo.stock);
            if (stockDisponible < cantidad) {
                await connection.rollback();
                return res.status(409).json({
                    ok: false,
                    mensaje: `Stock insuficiente para "${articulo.nombre}". Disponible: ${stockDisponible}, solicitado: ${cantidad}.`
                });
            }

            const precioUnitario = Number(articulo.precio);
            const subtotal = precioUnitario * cantidad;
            montoTotal += subtotal;

            itemsVerificados.push({
                id_articulo: articulo.id_articulo,
                nombre: articulo.nombre,
                cantidad,
                precio_unitario: precioUnitario,
                subtotal
            });
        }

        const [pedidoResult] = await connection.query(
            'INSERT INTO pedido (id_usuario, fecha, estado) VALUES (?, NOW(), ?)',
            [usuarioId, 'pagado']
        );
        const idPedido = pedidoResult.insertId;

        for (const item of itemsVerificados) {
            await connection.query(
                `INSERT INTO detalle_pedido (id_pedido, id_articulo, cantidad, precio_unitario)
                 VALUES (?, ?, ?, ?)`,
                [idPedido, item.id_articulo, item.cantidad, item.precio_unitario]
            );

            const [stockUpdate] = await connection.query(
                'UPDATE articulo SET stock = stock - ? WHERE id_articulo = ? AND stock >= ?',
                [item.cantidad, item.id_articulo, item.cantidad]
            );

            if (stockUpdate.affectedRows === 0) {
                await connection.rollback();
                return res.status(409).json({
                    ok: false,
                    mensaje: `No se pudo descontar el stock de "${item.nombre}".`
                });
            }
        }

        const [pagoResult] = await connection.query(
            `INSERT INTO pago (id_pedido, monto, metodo_pago, fecha_pago, estado_pago)
             VALUES (?, ?, ?, NOW(), ?)`,
            [idPedido, montoTotal, metodoPago, 'aprobado']
        );

        await connection.commit();

        const [pedidoRows] = await pool.query(
            'SELECT id_pedido, id_usuario, fecha, estado FROM pedido WHERE id_pedido = ?',
            [idPedido]
        );
        const [pagoRows] = await pool.query(
            'SELECT id_pago, id_pedido, monto, metodo_pago, fecha_pago, estado_pago FROM pago WHERE id_pago = ?',
            [pagoResult.insertId]
        );

        return res.status(201).json({
            ok: true,
            mensaje: '¡Pedido realizado y pago confirmado con éxito!',
            id_pedido: idPedido,
            pedido: pedidoRows[0],
            pago: pagoRows[0],
            comprobante: {
                id_pedido: idPedido,
                fecha: pedidoRows[0]?.fecha,
                estado_pedido: pedidoRows[0]?.estado,
                estado_pago: pagoRows[0]?.estado_pago,
                cliente: usuario.nombre,
                correo: usuario.correo,
                direccion_envio: direccionEnvio,
                metodo_pago: metodoPago,
                titular,
                cuenta_simulada: enmascararCuenta(numeroCuenta),
                items: itemsVerificados,
                total: montoTotal
            }
        });
    } catch (error) {
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error('Error al hacer rollback:', rollbackError.message);
            }
        }
        next(error);
    } finally {
        if (connection) {
            connection.release();
        }
    }
};

// Historial de pedidos del usuario autenticado
export const obtenerMisPedidos = async (req, res, next) => {
    const usuarioId = Number(req.usuario?.id_usuario ?? req.usuario?.id);

    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
        return res.status(401).json({
            ok: false,
            mensaje: 'Usuario no autenticado.'
        });
    }

    try {
        const [rows] = await pool.query(
            `SELECT
                p.id_pedido,
                p.fecha,
                p.estado,
                pg.id_pago,
                pg.monto,
                pg.metodo_pago,
                pg.fecha_pago,
                pg.estado_pago
             FROM pedido p
             LEFT JOIN pago pg ON pg.id_pedido = p.id_pedido
             WHERE p.id_usuario = ?
             ORDER BY p.fecha DESC, p.id_pedido DESC`,
            [usuarioId]
        );

        return res.status(200).json({
            ok: true,
            pedidos: rows
        });
    } catch (error) {
        next(error);
    }
};

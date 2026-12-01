import { pool } from '../config/db.js';

export const realizarCheckout = async (req, res, next) => {
    try {
        const { productos, items } = req.body;
        const listaProductos = Array.isArray(productos) ? productos : items;

        if (!Array.isArray(listaProductos) || listaProductos.length === 0) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Debes enviar al menos un producto para realizar el checkout.'
            });
        }

        const usuarioId = req.usuario?.id ?? req.usuario?.id_usuario ?? null;

        return res.status(201).json({
            ok: true,
            mensaje: '¡Pedido realizado con éxito!',
            usuarioId,
            cantidadItems: listaProductos.length
        });
    } catch (error) {
        next(error);
    }
};

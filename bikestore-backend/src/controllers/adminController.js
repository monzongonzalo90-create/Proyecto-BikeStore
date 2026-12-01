import { pool } from '../config/db.js';

// Listar todos los productos
export const obtenerProductos = async (req, res, next) => {
    try {
        const [productos] = await pool.query('SELECT * FROM productos');
        return res.status(200).json({
            ok: true,
            productos
        });
    } catch (error) {
        next(error);
    }
};

// Crear un nuevo producto
export const crearProducto = async (req, res, next) => {
    try {
        const { nombre, descripcion, precio, stock, categoria } = req.body;

        if (!nombre || precio === undefined || Number(precio) < 0) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Los campos nombre y precio (>= 0) son obligatorios.'
            });
        }

        const [result] = await pool.query(
            'INSERT INTO productos (nombre, descripcion, precio, stock, categoria) VALUES (?, ?, ?, ?, ?)',
            [nombre, descripcion ?? null, precio, stock ?? 0, categoria ?? null]
        );

        return res.status(201).json({
            ok: true,
            mensaje: '¡Producto creado con éxito!',
            productId: result.insertId
        });
    } catch (error) {
        next(error);
    }
};

// Actualizar precio y stock de un producto
export const actualizarProducto = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { precio, stock } = req.body;

        if (precio === undefined || stock === undefined) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Los campos precio y stock son obligatorios.'
            });
        }

        const [result] = await pool.query(
            'UPDATE productos SET precio = ?, stock = ? WHERE id = ?',
            [precio, stock, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Producto no encontrado.'
            });
        }

        return res.status(200).json({
            ok: true,
            mensaje: '¡Precio y stock actualizados con éxito!',
            productId: Number(id)
        });
    } catch (error) {
        next(error);
    }
};

// Inactivación lógica de un producto
export const inactivarProducto = async (req, res, next) => {
    try {
        const { id } = req.params;

        const [result] = await pool.query(
            'UPDATE productos SET activo = 0 WHERE id = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Producto no encontrado.'
            });
        }

        return res.status(200).json({
            ok: true,
            mensaje: '¡Producto inactivado con éxito (inactivación lógica)!',
            productId: Number(id)
        });
    } catch (error) {
        next(error);
    }
};

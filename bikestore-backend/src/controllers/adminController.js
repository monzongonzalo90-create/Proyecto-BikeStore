import { pool } from '../config/db.js';

const ARTICULO_SELECT = `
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
`;

// Consultar, buscar y filtrar artículos (activos e inactivos) (RF-20)
export const obtenerProductos = async (req, res, next) => {
    try {
        const { buscar, categoria, estado } = req.query;
        const condiciones = [];
        const params = [];

        if (buscar && String(buscar).trim() !== '') {
            const termino = `%${String(buscar).trim()}%`;
            condiciones.push("(a.nombre LIKE ? OR COALESCE(a.descripcion, '') LIKE ?)");
            params.push(termino, termino);
        }

        if (categoria !== undefined && String(categoria).trim() !== '' && String(categoria).toLowerCase() !== 'todas') {
            const catValor = String(categoria).trim();
            if (/^\d+$/.test(catValor)) {
                condiciones.push('a.id_categoria = ?');
                params.push(Number(catValor));
            } else {
                condiciones.push('c.nombre = ?');
                params.push(catValor);
            }
        }

        if (estado !== undefined && String(estado).trim() !== '' && String(estado).toLowerCase() !== 'todos') {
            const est = String(estado).trim().toLowerCase();
            if (est === '1' || est === 'activo' || est === 'activos') {
                condiciones.push('a.activo = 1');
            } else if (est === '0' || est === 'inactivo' || est === 'inactivos') {
                condiciones.push('a.activo = 0');
            }
        }

        const whereClause = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
        const [productos] = await pool.query(
            `${ARTICULO_SELECT} ${whereClause} ORDER BY a.id_articulo DESC`,
            params
        );

        return res.status(200).json({
            ok: true,
            total: productos.length,
            productos
        });
    } catch (error) {
        next(error);
    }
};

// Crear nuevo artículo (RF-17)
export const crearProducto = async (req, res, next) => {
    try {
        const { id_categoria, nombre, descripcion, precio, stock, imagen_url, activo } = req.body;
        const categoriaId = Number(id_categoria);
        const precioNum = Number(precio);
        const stockNum = stock === undefined || stock === '' ? 0 : Number(stock);
        const activoVal = activo === undefined ? 1 : Number(activo) ? 1 : 0;

        if (!nombre || !String(nombre).trim() || !Number.isInteger(categoriaId) || categoriaId <= 0 || Number.isNaN(precioNum) || precioNum < 0) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Los campos nombre, id_categoria y precio (>= 0) son obligatorios.'
            });
        }

        if (!Number.isInteger(stockNum) || stockNum < 0) {
            return res.status(400).json({
                ok: false,
                mensaje: 'El stock debe ser un número entero mayor o igual a 0.'
            });
        }

        const [categorias] = await pool.query(
            'SELECT id_categoria FROM categoria WHERE id_categoria = ?',
            [categoriaId]
        );

        if (categorias.length === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'La categoría seleccionada no existe.'
            });
        }

        const [result] = await pool.query(
            `INSERT INTO articulo (id_categoria, nombre, descripcion, precio, stock, imagen_url, activo)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                categoriaId,
                String(nombre).trim(),
                descripcion !== undefined && String(descripcion).trim() !== '' ? String(descripcion).trim() : null,
                precioNum,
                stockNum,
                imagen_url !== undefined && String(imagen_url).trim() !== '' ? String(imagen_url).trim() : null,
                activoVal
            ]
        );

        const [rows] = await pool.query(
            `${ARTICULO_SELECT} WHERE a.id_articulo = ?`,
            [result.insertId]
        );

        return res.status(201).json({
            ok: true,
            mensaje: '¡Artículo creado con éxito!',
            producto: rows[0]
        });
    } catch (error) {
        next(error);
    }
};

// Actualizar precio, stock y datos del artículo (RF-18)
export const actualizarProducto = async (req, res, next) => {
    try {
        const idArticulo = Number(req.params.id);

        if (!Number.isInteger(idArticulo) || idArticulo <= 0) {
            return res.status(400).json({
                ok: false,
                mensaje: 'El identificador del artículo no es válido.'
            });
        }

        const [existentes] = await pool.query(
            'SELECT * FROM articulo WHERE id_articulo = ?',
            [idArticulo]
        );

        if (existentes.length === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Artículo no encontrado.'
            });
        }

        const actual = existentes[0];
        const nuevoNombre = req.body.nombre !== undefined ? String(req.body.nombre).trim() : actual.nombre;
        const nuevaDescripcion = req.body.descripcion !== undefined
            ? (String(req.body.descripcion).trim() || null)
            : actual.descripcion;
        const nuevaCategoria = req.body.id_categoria !== undefined ? Number(req.body.id_categoria) : actual.id_categoria;
        const nuevoPrecio = req.body.precio !== undefined ? Number(req.body.precio) : Number(actual.precio);
        const nuevoStock = req.body.stock !== undefined ? Number(req.body.stock) : Number(actual.stock);
        const nuevaImagen = req.body.imagen_url !== undefined
            ? (String(req.body.imagen_url).trim() || null)
            : actual.imagen_url;
        const nuevoActivo = req.body.activo !== undefined ? (Number(req.body.activo) ? 1 : 0) : actual.activo;

        if (!nuevoNombre || !Number.isInteger(nuevaCategoria) || nuevaCategoria <= 0 || Number.isNaN(nuevoPrecio) || nuevoPrecio < 0) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Los datos de nombre, categoría y precio (>= 0) deben ser válidos.'
            });
        }

        if (!Number.isInteger(nuevoStock) || nuevoStock < 0) {
            return res.status(400).json({
                ok: false,
                mensaje: 'El stock debe ser un número entero mayor o igual a 0.'
            });
        }

        const [categorias] = await pool.query(
            'SELECT id_categoria FROM categoria WHERE id_categoria = ?',
            [nuevaCategoria]
        );

        if (categorias.length === 0) {
            return res.status(404).json({
                ok: false,
                mensaje: 'La categoría indicada no existe.'
            });
        }

        await pool.query(
            `UPDATE articulo
             SET id_categoria = ?, nombre = ?, descripcion = ?, precio = ?, stock = ?, imagen_url = ?, activo = ?
             WHERE id_articulo = ?`,
            [nuevaCategoria, nuevoNombre, nuevaDescripcion, nuevoPrecio, nuevoStock, nuevaImagen, nuevoActivo, idArticulo]
        );

        const [rows] = await pool.query(
            `${ARTICULO_SELECT} WHERE a.id_articulo = ?`,
            [idArticulo]
        );

        return res.status(200).json({
            ok: true,
            mensaje: '¡Artículo actualizado con éxito!',
            producto: rows[0]
        });
    } catch (error) {
        next(error);
    }
};

// Cambiar estado lógico activo/inactivo (RF-19)
const actualizarEstadoActivo = async (idArticulo, activoValor) => {
    const [result] = await pool.query(
        'UPDATE articulo SET activo = ? WHERE id_articulo = ?',
        [activoValor, idArticulo]
    );

    if (result.affectedRows === 0) {
        return null;
    }

    const [rows] = await pool.query(
        `${ARTICULO_SELECT} WHERE a.id_articulo = ?`,
        [idArticulo]
    );
    return rows[0];
};

export const inactivarProducto = async (req, res, next) => {
    try {
        const idArticulo = Number(req.params.id);
        if (!Number.isInteger(idArticulo) || idArticulo <= 0) {
            return res.status(400).json({ ok: false, mensaje: 'ID de artículo inválido.' });
        }

        const producto = await actualizarEstadoActivo(idArticulo, 0);
        if (!producto) {
            return res.status(404).json({ ok: false, mensaje: 'Artículo no encontrado.' });
        }

        return res.status(200).json({
            ok: true,
            mensaje: '¡Artículo inactivado con éxito!',
            producto
        });
    } catch (error) {
        next(error);
    }
};

export const cambiarEstadoProducto = async (req, res, next) => {
    try {
        const idArticulo = Number(req.params.id);
        if (!Number.isInteger(idArticulo) || idArticulo <= 0) {
            return res.status(400).json({ ok: false, mensaje: 'ID de artículo inválido.' });
        }

        const [existentes] = await pool.query(
            'SELECT activo FROM articulo WHERE id_articulo = ?',
            [idArticulo]
        );
        if (existentes.length === 0) {
            return res.status(404).json({ ok: false, mensaje: 'Artículo no encontrado.' });
        }

        const nuevoEstado = req.body.activo !== undefined
            ? (Number(req.body.activo) ? 1 : 0)
            : (Number(existentes[0].activo) === 1 ? 0 : 1);

        const producto = await actualizarEstadoActivo(idArticulo, nuevoEstado);

        return res.status(200).json({
            ok: true,
            mensaje: nuevoEstado === 1 ? '¡Artículo activado con éxito!' : '¡Artículo inactivado con éxito!',
            producto
        });
    } catch (error) {
        next(error);
    }
};

// Registrar entrada de mercancía en transacción e incrementar stock (HU-07)
export const registrarEntradaMercancia = async (req, res, next) => {
    const idUsuario = Number(req.usuario?.id_usuario ?? req.usuario?.id);
    const idArticulo = Number(req.body.id_articulo);
    const cantidad = Number(req.body.cantidad);
    const observacion = req.body.observacion !== undefined && String(req.body.observacion).trim() !== ''
        ? String(req.body.observacion).trim()
        : null;

    if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
        return res.status(401).json({ ok: false, mensaje: 'Usuario no autenticado.' });
    }

    if (!Number.isInteger(idArticulo) || idArticulo <= 0 || !Number.isInteger(cantidad) || cantidad <= 0) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Debes seleccionar un artículo válido e ingresar una cantidad entera mayor a 0.'
        });
    }

    let connection;

    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [articulos] = await connection.query(
            'SELECT id_articulo, nombre, stock FROM articulo WHERE id_articulo = ? FOR UPDATE',
            [idArticulo]
        );

        if (articulos.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                ok: false,
                mensaje: 'El artículo seleccionado no existe.'
            });
        }

        const [entradaResult] = await connection.query(
            `INSERT INTO entrada_mercancia (id_articulo, id_usuario, cantidad, observacion, fecha_entrada)
             VALUES (?, ?, ?, ?, NOW())`,
            [idArticulo, idUsuario, cantidad, observacion]
        );

        await connection.query(
            'UPDATE articulo SET stock = stock + ? WHERE id_articulo = ?',
            [cantidad, idArticulo]
        );

        await connection.commit();

        const [rows] = await pool.query(
            `SELECT
                e.id_entrada,
                e.id_articulo,
                a.nombre AS articulo,
                c.nombre AS categoria,
                a.stock AS stock_actual,
                e.id_usuario,
                u.nombre AS usuario,
                e.cantidad,
                e.observacion,
                e.fecha_entrada
             FROM entrada_mercancia e
             INNER JOIN articulo a ON e.id_articulo = a.id_articulo
             INNER JOIN categoria c ON a.id_categoria = c.id_categoria
             INNER JOIN usuario u ON e.id_usuario = u.id_usuario
             WHERE e.id_entrada = ?`,
            [entradaResult.insertId]
        );

        return res.status(201).json({
            ok: true,
            mensaje: 'Entrada de mercancía registrada y stock actualizado.',
            entrada: rows[0]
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

// Consultar historial de entradas de mercancía (HU-07)
export const obtenerEntradasMercancia = async (req, res, next) => {
    try {
        const { id_articulo } = req.query;
        const condiciones = [];
        const params = [];

        if (id_articulo !== undefined && String(id_articulo).trim() !== '') {
            const articuloId = Number(id_articulo);
            if (!Number.isInteger(articuloId) || articuloId <= 0) {
                return res.status(400).json({
                    ok: false,
                    mensaje: 'El filtro id_articulo debe ser un número entero positivo.'
                });
            }
            condiciones.push('e.id_articulo = ?');
            params.push(articuloId);
        }

        const whereClause = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
        const [entradas] = await pool.query(
            `SELECT
                e.id_entrada,
                e.id_articulo,
                a.nombre AS articulo,
                c.nombre AS categoria,
                a.stock AS stock_actual,
                e.id_usuario,
                u.nombre AS usuario,
                e.cantidad,
                e.observacion,
                e.fecha_entrada
             FROM entrada_mercancia e
             INNER JOIN articulo a ON e.id_articulo = a.id_articulo
             INNER JOIN categoria c ON a.id_categoria = c.id_categoria
             INNER JOIN usuario u ON e.id_usuario = u.id_usuario
             ${whereClause}
             ORDER BY e.fecha_entrada DESC, e.id_entrada DESC`,
            params
        );

        return res.status(200).json({
            ok: true,
            total: entradas.length,
            entradas
        });
    } catch (error) {
        next(error);
    }
};

import React, { useEffect, useState, useCallback } from 'react';
import clienteAxios from '../../api/axios';

const IMAGENES_SUGERIDAS = [
  '/images/bicicleta_montana.jpg',
  '/images/biclicleta_ruta.jpg',
  '/images/casco_urbano.jpg',
  '/images/lus_delantera.jpg',
  '/images/guante_ciclismo.jpg',
];

const FORM_INICIAL = {
  id_categoria: '',
  nombre: '',
  descripcion: '',
  precio: '',
  stock: '0',
  imagen_url: '',
};

const formatCOP = (value) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

export default function AdminProductosTab() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [buscar, setBuscar] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('todas');
  const [estadoFiltro, setEstadoFiltro] = useState('todos');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [form, setForm] = useState(FORM_INICIAL);
  const [guardando, setGuardando] = useState(false);

  const cargarCategorias = useCallback(async () => {
    try {
      const { data } = await clienteAxios.get('/categorias');
      const lista = Array.isArray(data?.categorias)
        ? data.categorias
        : Array.isArray(data?.data)
        ? data.data
        : [];
      setCategorias(lista);
      setForm((prev) =>
        prev.id_categoria || lista.length === 0
          ? prev
          : { ...prev, id_categoria: String(lista[0].id_categoria) }
      );
    } catch {
      setCategorias([]);
    }
  }, []);

  const cargarProductos = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const params = {};
      if (buscar.trim()) params.buscar = buscar.trim();
      if (categoriaFiltro !== 'todas') params.categoria = categoriaFiltro;
      if (estadoFiltro !== 'todos') params.estado = estadoFiltro;

      const { data } = await clienteAxios.get('/admin/productos', { params });
      setProductos(Array.isArray(data?.productos) ? data.productos : []);
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
          'No se pudo cargar el listado administrativo de artículos.'
      );
      setProductos([]);
    } finally {
      setCargando(false);
    }
  }, [buscar, categoriaFiltro, estadoFiltro]);

  useEffect(() => {
    cargarCategorias();
  }, [cargarCategorias]);

  useEffect(() => {
    cargarProductos();
  }, [cargarProductos]);

  const abrirNuevoProducto = () => {
    setEditandoId(null);
    setForm({
      ...FORM_INICIAL,
      id_categoria: categorias[0] ? String(categorias[0].id_categoria) : '',
    });
    setMostrarFormulario((prev) => (editandoId ? true : !prev));
    setError('');
    setMensaje('');
  };

  const iniciarEdicion = (producto) => {
    setEditandoId(producto.id_articulo);
    setForm({
      id_categoria: String(producto.id_categoria),
      nombre: producto.nombre || '',
      descripcion: producto.descripcion || '',
      precio: String(producto.precio ?? ''),
      stock: String(producto.stock ?? 0),
      imagen_url: producto.imagen_url || '',
    });
    setMostrarFormulario(true);
    setError('');
    setMensaje('');
  };

  const cancelarEdicion = () => {
    setEditandoId(null);
    setMostrarFormulario(false);
    setForm({
      ...FORM_INICIAL,
      id_categoria: categorias[0] ? String(categorias[0].id_categoria) : '',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    setGuardando(true);

    try {
      const payload = {
        id_categoria: Number(form.id_categoria),
        nombre: form.nombre.trim(),
        descripcion: form.descripcion.trim() || null,
        precio: Number(form.precio),
        stock: Number(form.stock),
        imagen_url: form.imagen_url.trim() || null,
      };

      if (editandoId) {
        const { data } = await clienteAxios.put(`/admin/productos/${editandoId}`, payload);
        setMensaje(data?.mensaje || 'Artículo actualizado con éxito.');
      } else {
        const { data } = await clienteAxios.post('/admin/productos', payload);
        setMensaje(data?.mensaje || 'Artículo creado con éxito.');
      }

      cancelarEdicion();
      await cargarProductos();
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
          'No se pudo guardar el artículo. Verifica los campos ingresados.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const handleCambiarEstado = async (producto) => {
    setError('');
    setMensaje('');
    const nuevoActivo = Number(producto.activo) === 1 ? 0 : 1;

    try {
      const { data } = await clienteAxios.patch(
        `/admin/productos/${producto.id_articulo}/estado`,
        { activo: nuevoActivo }
      );
      setMensaje(data?.mensaje || 'Estado actualizado.');
      await cargarProductos();
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
          'No se pudo cambiar el estado del artículo.'
      );
    }
  };

  return (
    <div className="admin-seccion">
      {mensaje && <div className="admin-alerta admin-alerta--exito">{mensaje}</div>}
      {error && <div className="admin-alerta admin-alerta--error">{error}</div>}

      {/* Formulario desplegable de creación / edición (RF-17, RF-18) */}
      {mostrarFormulario && (
        <section className="admin-card">
          <div className="admin-card-cabecera">
            <h3>
              {editandoId
                ? `Editar Artículo #${editandoId}`
                : 'Nuevo Producto'}
            </h3>
            <button
              type="button"
              className="admin-btn admin-btn--chico admin-btn--secundario"
              onClick={cancelarEdicion}
            >
              Cerrar
            </button>
          </div>

          <form className="admin-form-grid" onSubmit={handleSubmit}>
            <div className="admin-campo">
              <label htmlFor="prod-nombre">Nombre:</label>
              <input
                id="prod-nombre"
                type="text"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                required
                placeholder="Ej. Bicicleta Gravel 700c"
              />
            </div>

            <div className="admin-campo">
              <label htmlFor="prod-categoria">Categoría:</label>
              <select
                id="prod-categoria"
                value={form.id_categoria}
                onChange={(e) => setForm({ ...form, id_categoria: e.target.value })}
                required
              >
                <option value="">Selecciona una categoría</option>
                {categorias.map((cat) => (
                  <option key={cat.id_categoria} value={String(cat.id_categoria)}>
                    {cat.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="admin-campo">
              <label htmlFor="prod-precio">Precio (COP):</label>
              <input
                id="prod-precio"
                type="number"
                min="0"
                step="100"
                value={form.precio}
                onChange={(e) => setForm({ ...form, precio: e.target.value })}
                required
              />
            </div>

            <div className="admin-campo">
              <label htmlFor="prod-stock">Stock:</label>
              <input
                id="prod-stock"
                type="number"
                min="0"
                step="1"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                required
              />
            </div>

            <div className="admin-campo admin-campo--ancho">
              <label htmlFor="prod-imagen">Ruta de Imagen (imagen_url):</label>
              <input
                id="prod-imagen"
                type="text"
                list="imagenes-sugeridas"
                value={form.imagen_url}
                onChange={(e) => setForm({ ...form, imagen_url: e.target.value })}
                placeholder="/images/bicicleta_montana.jpg"
              />
              <datalist id="imagenes-sugeridas">
                {IMAGENES_SUGERIDAS.map((img) => (
                  <option key={img} value={img} />
                ))}
              </datalist>
            </div>

            <div className="admin-campo admin-campo--ancho">
              <label htmlFor="prod-descripcion">Descripción:</label>
              <textarea
                id="prod-descripcion"
                rows={2}
                value={form.descripcion}
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                placeholder="Características principales del artículo"
              />
            </div>

            <div className="admin-form-acciones">
              <button type="submit" className="admin-btn admin-btn--primario" disabled={guardando}>
                {guardando
                  ? 'Guardando...'
                  : editandoId
                  ? 'Guardar Cambios'
                  : 'Crear Artículo'}
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--secundario"
                onClick={cancelarEdicion}
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Búsqueda, filtros y listado completo (RF-19, RF-20) */}
      <section className="admin-card">
        <div className="admin-card-cabecera">
          <h3>Catálogo de Productos ({productos.length})</h3>
          <button
            type="button"
            className="admin-btn admin-btn--primario"
            onClick={abrirNuevoProducto}
          >
            {mostrarFormulario && !editandoId ? 'Ocultar formulario' : '+ Nuevo Producto'}
          </button>
        </div>

        <div className="admin-filtros">
          <div className="admin-campo">
            <label htmlFor="admin-buscar">Buscar por nombre:</label>
            <input
              id="admin-buscar"
              type="text"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              placeholder="Buscar artículo..."
            />
          </div>

          <div className="admin-campo">
            <label htmlFor="admin-filtro-cat">Categoría:</label>
            <select
              id="admin-filtro-cat"
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value)}
            >
              <option value="todas">Todas</option>
              {categorias.map((cat) => (
                <option key={cat.id_categoria} value={String(cat.id_categoria)}>
                  {cat.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="admin-campo">
            <label htmlFor="admin-filtro-estado">Estado:</label>
            <select
              id="admin-filtro-estado"
              value={estadoFiltro}
              onChange={(e) => setEstadoFiltro(e.target.value)}
            >
              <option value="todos">Todos (activos e inactivos)</option>
              <option value="activos">Solo activos</option>
              <option value="inactivos">Solo inactivos</option>
            </select>
          </div>
        </div>

        {cargando ? (
          <p>Cargando artículos...</p>
        ) : productos.length === 0 ? (
          <p>No se encontraron artículos con los filtros seleccionados.</p>
        ) : (
          <div className="admin-tabla-wrapper">
            <table className="admin-tabla">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Artículo</th>
                  <th>Categoría</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {productos.map((prod) => {
                  const activo = Number(prod.activo) === 1;
                  return (
                    <tr key={prod.id_articulo}>
                      <td>#{prod.id_articulo}</td>
                      <td>
                        <div className="admin-prod-celda">
                          <img
                            src={prod.imagen_url || '/images/bicicleta_montana.jpg'}
                            alt={prod.nombre}
                            className="admin-prod-thumb"
                          />
                          <div>
                            <strong>{prod.nombre}</strong>
                            {prod.descripcion && (
                              <div className="admin-subtexto">{prod.descripcion}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>{prod.categoria}</td>
                      <td>{formatCOP(prod.precio)}</td>
                      <td>{prod.stock}</td>
                      <td>
                        <span
                          className={`admin-badge ${
                            activo ? 'admin-badge--activo' : 'admin-badge--inactivo'
                          }`}
                        >
                          {activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td>
                        <div className="admin-acciones-celda">
                          <button
                            type="button"
                            className="admin-btn admin-btn--chico admin-btn--secundario"
                            onClick={() => iniciarEdicion(prod)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className={`admin-btn admin-btn--chico ${
                              activo ? 'admin-btn--peligro' : 'admin-btn--exito'
                            }`}
                            onClick={() => handleCambiarEstado(prod)}
                          >
                            {activo ? 'Inactivar' : 'Activar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

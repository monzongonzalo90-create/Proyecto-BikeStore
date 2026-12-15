import React, { useEffect, useState, useCallback } from 'react';
import clienteAxios from '../../api/axios';

export default function AdminEntradasTab() {
  const [articulos, setArticulos] = useState([]);
  const [entradas, setEntradas] = useState([]);
  const [filtroArticulo, setFiltroArticulo] = useState('');
  const [idArticulo, setIdArticulo] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [observacion, setObservacion] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const cargarArticulos = useCallback(async () => {
    try {
      const { data } = await clienteAxios.get('/admin/productos');
      const lista = Array.isArray(data?.productos) ? data.productos : [];
      setArticulos(lista);
      setIdArticulo((prev) => (prev || lista.length === 0 ? prev : String(lista[0].id_articulo)));
    } catch {
      setArticulos([]);
    }
  }, []);

  const cargarEntradas = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const params = {};
      if (filtroArticulo) params.id_articulo = filtroArticulo;
      const { data } = await clienteAxios.get('/admin/entradas', { params });
      setEntradas(Array.isArray(data?.entradas) ? data.entradas : []);
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
          'No se pudo cargar el historial de entradas de mercancía.'
      );
      setEntradas([]);
    } finally {
      setCargando(false);
    }
  }, [filtroArticulo]);

  useEffect(() => {
    cargarArticulos();
  }, [cargarArticulos]);

  useEffect(() => {
    cargarEntradas();
  }, [cargarEntradas]);

  const handleRegistrarEntrada = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    setGuardando(true);

    try {
      const { data } = await clienteAxios.post('/admin/entradas', {
        id_articulo: Number(idArticulo),
        cantidad: Number(cantidad),
        observacion: observacion.trim() || null,
      });

      setMensaje(data?.mensaje || 'Entrada de mercancía registrada con éxito.');
      setCantidad('1');
      setObservacion('');
      await Promise.all([cargarArticulos(), cargarEntradas()]);
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
          'No se pudo registrar la entrada de mercancía.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const totalUnidadesStock = articulos.reduce(
    (acc, art) => acc + (Number(art.stock) || 0),
    0
  );
  const articulosBajoStock = articulos.filter(
    (art) => Number(art.activo) === 1 && Number(art.stock) <= 5
  );

  return (
    <div className="admin-seccion">
      {/* Estado actual de inventario */}
      <div className="admin-kpi-grid">
        <div className="admin-kpi-card admin-kpi-card--navy">
          <div className="admin-kpi-label">Artículos en Inventario</div>
          <div className="admin-kpi-valor">{articulos.length}</div>
          <div className="admin-kpi-sub">Referencias registradas en catálogo</div>
        </div>
        <div className="admin-kpi-card admin-kpi-card--success">
          <div className="admin-kpi-label">Unidades Totales</div>
          <div className="admin-kpi-valor">{totalUnidadesStock} uds</div>
          <div className="admin-kpi-sub">Existencias acumuladas en bodega</div>
        </div>
        <div className="admin-kpi-card admin-kpi-card--warning">
          <div className="admin-kpi-label">Stock Bajo (≤ 5 uds)</div>
          <div className="admin-kpi-valor">{articulosBajoStock.length}</div>
          <div className="admin-kpi-sub">Artículos activos por reabastecer</div>
        </div>
      </div>

      {/* Formulario de ingreso de mercancía (HU-07) */}
      <section className="admin-card">
        <h3>Registrar Entrada de Mercancía (HU-07)</h3>

        {mensaje && <div className="admin-alerta admin-alerta--exito">{mensaje}</div>}
        {error && <div className="admin-alerta admin-alerta--error">{error}</div>}

        <form className="admin-form-grid" onSubmit={handleRegistrarEntrada}>
          <div className="admin-campo">
            <label htmlFor="entrada-articulo">Artículo:</label>
            <select
              id="entrada-articulo"
              value={idArticulo}
              onChange={(e) => setIdArticulo(e.target.value)}
              required
            >
              <option value="">Selecciona un artículo</option>
              {articulos.map((art) => (
                <option key={art.id_articulo} value={String(art.id_articulo)}>
                  #{art.id_articulo} — {art.nombre} (Stock actual: {art.stock})
                </option>
              ))}
            </select>
          </div>

          <div className="admin-campo">
            <label htmlFor="entrada-cantidad">Cantidad a ingresar:</label>
            <input
              id="entrada-cantidad"
              type="number"
              min="1"
              step="1"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              required
            />
          </div>

          <div className="admin-campo admin-campo--ancho">
            <label htmlFor="entrada-observacion">Observación:</label>
            <input
              id="entrada-observacion"
              type="text"
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
              placeholder="Ej. Reposición proveedor / Factura #458"
            />
          </div>

          <div className="admin-form-acciones">
            <button
              type="submit"
              className="admin-btn admin-btn--primario"
              disabled={guardando || !idArticulo}
            >
              {guardando ? 'Registrando...' : 'Registrar Entrada'}
            </button>
          </div>
        </form>
      </section>

      {/* Tabla de estado actual de existencias */}
      <section className="admin-card">
        <h3>Estado Actual de Existencias</h3>
        {articulos.length === 0 ? (
          <p>No hay artículos registrados en inventario.</p>
        ) : (
          <div className="admin-tabla-wrapper">
            <table className="admin-tabla">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Artículo</th>
                  <th>Categoría</th>
                  <th>Stock Disponible</th>
                  <th>Nivel</th>
                </tr>
              </thead>
              <tbody>
                {articulos.map((art) => {
                  const stockNum = Number(art.stock) || 0;
                  const activo = Number(art.activo) === 1;
                  return (
                    <tr key={art.id_articulo}>
                      <td>#{art.id_articulo}</td>
                      <td>
                        <strong>{art.nombre}</strong>
                      </td>
                      <td>{art.categoria}</td>
                      <td>{stockNum} uds</td>
                      <td>
                        <span
                          className={`admin-badge ${
                            !activo
                              ? 'admin-badge--inactivo'
                              : stockNum <= 5
                              ? 'admin-badge--bajo'
                              : 'admin-badge--activo'
                          }`}
                        >
                          {!activo
                            ? 'Inactivo'
                            : stockNum === 0
                            ? 'Agotado'
                            : stockNum <= 5
                            ? 'Stock bajo'
                            : 'Óptimo'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Historial de entradas de mercancía */}
      <section className="admin-card">
        <div className="admin-card-cabecera">
          <h3>Historial de Entradas de Mercancía ({entradas.length})</h3>
          <div className="admin-campo">
            <label htmlFor="filtro-entrada-articulo">Filtrar por artículo:</label>
            <select
              id="filtro-entrada-articulo"
              value={filtroArticulo}
              onChange={(e) => setFiltroArticulo(e.target.value)}
            >
              <option value="">Todos los artículos</option>
              {articulos.map((art) => (
                <option key={art.id_articulo} value={String(art.id_articulo)}>
                  {art.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        {cargando ? (
          <p>Cargando historial de entradas...</p>
        ) : entradas.length === 0 ? (
          <p>No hay movimientos registrados para mostrar.</p>
        ) : (
          <div className="admin-tabla-wrapper">
            <table className="admin-tabla">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Fecha</th>
                  <th>Artículo</th>
                  <th>Categoría</th>
                  <th>Ingreso</th>
                  <th>Stock Actual</th>
                  <th>Responsable</th>
                  <th>Observación</th>
                </tr>
              </thead>
              <tbody>
                {entradas.map((ent) => (
                  <tr key={ent.id_entrada}>
                    <td>#{ent.id_entrada}</td>
                    <td>
                      {ent.fecha_entrada
                        ? new Date(ent.fecha_entrada).toLocaleString('es-CO')
                        : '—'}
                    </td>
                    <td>
                      <strong>{ent.articulo}</strong>
                    </td>
                    <td>{ent.categoria}</td>
                    <td>
                      <span className="admin-badge admin-badge--activo">
                        +{ent.cantidad}
                      </span>
                    </td>
                    <td>{ent.stock_actual}</td>
                    <td>{ent.usuario}</td>
                    <td>{ent.observacion || 'Sin observación'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

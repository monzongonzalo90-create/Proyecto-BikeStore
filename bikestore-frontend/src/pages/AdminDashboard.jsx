import React, { useCallback, useContext, useEffect, useState } from 'react';
import clienteAxios from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import AdminProductosTab from '../components/organisms/AdminProductosTab';
import AdminEntradasTab from '../components/organisms/AdminEntradasTab';
import AdminUsuariosTab from '../components/organisms/AdminUsuariosTab';
import { exportarInformeCSV, exportarInformePDF } from '../utils/exportarInformes';
import './AdminDashboard.css';

const METRICAS_INICIALES = {
  ventasTotales: 0,
  cantidadPedidos: 0,
  articulosActivos: 0,
  usuariosActivos: 0,
  productosMasVendidos: [],
  alertasOperativas: [],
  resumenReciente: [],
};

const RESUMEN_INFORME_INICIAL = {
  totalRegistros: 0,
  pedidosUnicos: 0,
  totalUnidades: 0,
  totalIngresos: 0,
};

const formatCOP = (value) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const AdminDashboard = () => {
  const { user } = useContext(AuthContext);
  const [pestana, setPestana] = useState('resumen'); // 'resumen' | 'productos' | 'entradas' | 'usuarios'

  const [categorias, setCategorias] = useState([]);
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');

  const [metrics, setMetrics] = useState(METRICAS_INICIALES);
  const [informe, setInforme] = useState([]);
  const [resumenInforme, setResumenInforme] = useState(RESUMEN_INFORME_INICIAL);
  const [loading, setLoading] = useState(true);
  const [errorResumen, setErrorResumen] = useState('');

  const cargarCategorias = useCallback(async () => {
    try {
      const { data } = await clienteAxios.get('/categorias');
      const lista = Array.isArray(data?.categorias)
        ? data.categorias
        : Array.isArray(data?.data)
        ? data.data
        : [];
      setCategorias(lista);
    } catch {
      setCategorias([]);
    }
  }, []);

  const cargarDatosReales = useCallback(
    async (filtrosOverride = null) => {
      if (!user || user.rol !== 'admin') return;

      const fInicio = filtrosOverride ? filtrosOverride.fechaInicio : fechaInicio;
      const fFin = filtrosOverride ? filtrosOverride.fechaFin : fechaFin;
      const fCat = filtrosOverride ? filtrosOverride.categoriaFiltro : categoriaFiltro;

      setLoading(true);
      setErrorResumen('');

      try {
        const params = {};
        if (fInicio) params.fechaInicio = fInicio;
        if (fFin) params.fechaFin = fFin;
        if (fCat) params.id_categoria = fCat;

        const [resMetricas, resInformes] = await Promise.all([
          clienteAxios.get('/admin/dashboard/metricas', { params }),
          clienteAxios.get('/admin/informes/ventas', { params }),
        ]);

        const dataM = resMetricas.data || {};
        setMetrics({
          ventasTotales: Number(dataM.ventasTotales || 0),
          cantidadPedidos: Number(dataM.cantidadPedidos || 0),
          articulosActivos: Number(dataM.articulosActivos || 0),
          usuariosActivos: Number(dataM.usuariosActivos || 0),
          productosMasVendidos: Array.isArray(dataM.productosMasVendidos)
            ? dataM.productosMasVendidos
            : [],
          alertasOperativas: Array.isArray(dataM.alertasOperativas)
            ? dataM.alertasOperativas
            : [],
          resumenReciente: Array.isArray(dataM.resumenReciente)
            ? dataM.resumenReciente
            : [],
        });

        const dataInf = resInformes.data || {};
        setInforme(Array.isArray(dataInf.informe) ? dataInf.informe : []);
        setResumenInforme(dataInf.resumen || RESUMEN_INFORME_INICIAL);
      } catch (err) {
        setErrorResumen(
          err.response?.data?.mensaje ||
            'No fue posible obtener las métricas e informes desde el servidor.'
        );
      } finally {
        setLoading(false);
      }
    },
    [user, fechaInicio, fechaFin, categoriaFiltro]
  );

  useEffect(() => {
    if (user?.rol === 'admin') {
      cargarCategorias();
      cargarDatosReales();
    }
  }, [user, cargarCategorias, cargarDatosReales]);

  // Protección adicional de rol en componente (RF-31)
  if (!user || user.rol !== 'admin') {
    return (
      <div className="admin-contenedor">
        <div className="admin-alerta admin-alerta--error">
          Acceso denegado: esta sección es exclusiva para usuarios con rol administrador.
        </div>
      </div>
    );
  }

  const handleAplicarFiltros = (e) => {
    e.preventDefault();
    cargarDatosReales();
  };

  const handleLimpiarFiltros = () => {
    setFechaInicio('');
    setFechaFin('');
    setCategoriaFiltro('');
    cargarDatosReales({ fechaInicio: '', fechaFin: '', categoriaFiltro: '' });
  };

  const categoriaNombreActual =
    categorias.find((c) => String(c.id_categoria) === String(categoriaFiltro))?.nombre ||
    'Todas';

  const topProducto = metrics.productosMasVendidos[0];
  const maxVendidos = Math.max(
    ...metrics.productosMasVendidos.map((item) => Number(item.vendidos || 0)),
    1
  );

  return (
    <div className="admin-contenedor">
      {/* Encabezado del Panel Administrativo */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '20px',
          paddingBottom: '14px',
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: '1.6rem', color: '#0f172a' }}>
            Panel Administrativo — BikeStore
          </h2>
          <p style={{ margin: '6px 0 0', color: '#475569' }}>
            Bienvenido, <strong>{user.nombre}</strong> (Rol: <strong>{user.rol}</strong>)
          </p>
        </div>

        <span
          style={{
            backgroundColor: '#eff6ff',
            color: '#1d4ed8',
            border: '1px solid #bfdbfe',
            padding: '6px 12px',
            borderRadius: '999px',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}
        >
          {loading ? 'Consultando servidor...' : 'Conectado a MySQL (datos reales)'}
        </span>
      </div>

      {/* Pestañas de navegación del panel */}
      <nav className="admin-tabs" aria-label="Secciones administrativas">
        <button
          type="button"
          className={`admin-tab ${pestana === 'resumen' ? 'admin-tab--activa' : ''}`}
          onClick={() => setPestana('resumen')}
        >
          Dashboard e Informes
        </button>
        <button
          type="button"
          className={`admin-tab ${pestana === 'productos' ? 'admin-tab--activa' : ''}`}
          onClick={() => setPestana('productos')}
        >
          Gestión de Productos
        </button>
        <button
          type="button"
          className={`admin-tab ${pestana === 'entradas' ? 'admin-tab--activa' : ''}`}
          onClick={() => setPestana('entradas')}
        >
          Entradas de Mercancía
        </button>
        <button
          type="button"
          className={`admin-tab ${pestana === 'usuarios' ? 'admin-tab--activa' : ''}`}
          onClick={() => setPestana('usuarios')}
        >
          Gestión de Usuarios
        </button>
      </nav>

      {pestana === 'productos' && <AdminProductosTab />}

      {pestana === 'entradas' && <AdminEntradasTab />}

      {pestana === 'usuarios' && <AdminUsuariosTab />}

      {pestana === 'resumen' && (
        <div className="admin-seccion">
          {/* Filtros de Dashboard e Informes */}
          <section className="admin-card">
            <h3>Filtros de Métricas e Informes</h3>
            <form className="admin-filtros" onSubmit={handleAplicarFiltros}>
              <div className="admin-campo">
                <label htmlFor="dash-fecha-inicio">Fecha inicio:</label>
                <input
                  id="dash-fecha-inicio"
                  type="date"
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                />
              </div>

              <div className="admin-campo">
                <label htmlFor="dash-fecha-fin">Fecha fin:</label>
                <input
                  id="dash-fecha-fin"
                  type="date"
                  value={fechaFin}
                  onChange={(e) => setFechaFin(e.target.value)}
                />
              </div>

              <div className="admin-campo">
                <label htmlFor="dash-categoria">Categoría:</label>
                <select
                  id="dash-categoria"
                  value={categoriaFiltro}
                  onChange={(e) => setCategoriaFiltro(e.target.value)}
                >
                  <option value="">Todas las categorías</option>
                  {categorias.map((cat) => (
                    <option key={cat.id_categoria} value={String(cat.id_categoria)}>
                      {cat.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="admin-form-acciones">
                <button type="submit" className="admin-btn admin-btn--primario" disabled={loading}>
                  Aplicar Filtros
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn--secundario"
                  onClick={handleLimpiarFiltros}
                  disabled={loading}
                >
                  Limpiar
                </button>
              </div>
            </form>

            {errorResumen && (
              <div className="admin-alerta admin-alerta--error">
                {errorResumen}{' '}
                <button
                  type="button"
                  className="admin-btn admin-btn--chico admin-btn--secundario"
                  onClick={() => cargarDatosReales()}
                  style={{ marginLeft: '8px' }}
                >
                  Reintentar
                </button>
              </div>
            )}
          </section>

          {/* Tarjetas de métricas */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '16px',
            }}
          >
            <div className="admin-card" style={{ borderLeft: '5px solid #0f766e' }}>
              <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>
                VENTAS TOTALES
              </div>
              <div style={{ fontSize: '1.65rem', fontWeight: 700, color: '#0f172a', margin: '8px 0' }}>
                {formatCOP(metrics.ventasTotales)}
              </div>
              <div style={{ fontSize: '0.82rem', color: '#0f766e' }}>
                Pedidos no cancelados en el periodo
              </div>
            </div>

            <div className="admin-card" style={{ borderLeft: '5px solid #2563eb' }}>
              <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>
                CANTIDAD DE PEDIDOS
              </div>
              <div style={{ fontSize: '1.65rem', fontWeight: 700, color: '#0f172a', margin: '8px 0' }}>
                {metrics.cantidadPedidos} pedidos
              </div>
              <div style={{ fontSize: '0.82rem', color: '#2563eb' }}>
                Artículos activos: {metrics.articulosActivos} | Usuarios activos: {metrics.usuariosActivos}
              </div>
            </div>

            <div className="admin-card" style={{ borderLeft: '5px solid #d97706' }}>
              <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>
                PRODUCTO MÁS VENDIDO
              </div>
              <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0f172a', margin: '8px 0' }}>
                {topProducto ? topProducto.nombre : 'Sin ventas registradas'}
              </div>
              <div style={{ fontSize: '0.82rem', color: '#b45309' }}>
                {topProducto
                  ? `${topProducto.vendidos} unidades (${formatCOP(topProducto.ingreso)})`
                  : 'Sin rotación en el rango seleccionado'}
              </div>
            </div>
          </div>

          {/* Productos más vendidos + Alertas */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '20px',
            }}
          >
            <div className="admin-card">
              <h3>Productos Más Vendidos</h3>
              {metrics.productosMasVendidos.length === 0 ? (
                <p>No hay ventas registradas para los filtros aplicados.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {metrics.productosMasVendidos.map((item) => {
                    const porcentaje = Math.round((Number(item.vendidos || 0) / maxVendidos) * 100);
                    return (
                      <div key={item.id_articulo || item.nombre}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: '0.9rem',
                            marginBottom: '6px',
                          }}
                        >
                          <span>
                            <strong>{item.nombre}</strong>{' '}
                            <span style={{ color: '#64748b' }}>({item.categoria})</span>
                          </span>
                          <span style={{ fontWeight: 600 }}>{item.vendidos} uds</span>
                        </div>
                        <div
                          style={{
                            height: '10px',
                            backgroundColor: '#f1f5f9',
                            borderRadius: '999px',
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              width: `${Math.max(porcentaje, 8)}%`,
                              height: '100%',
                              backgroundColor: '#2563eb',
                              borderRadius: '999px',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="admin-card">
              <h3>Alertas de Bajo Stock y Operación (RF-24)</h3>
              {metrics.alertasOperativas.length === 0 ? (
                <p>No hay alertas de bajo stock ni pedidos pendientes.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {metrics.alertasOperativas.map((alerta, index) => (
                    <div
                      key={alerta.id || index}
                      style={{
                        padding: '12px 14px',
                        borderRadius: '8px',
                        backgroundColor: '#fffbeb',
                        border: '1px solid #fde68a',
                        color: '#78350f',
                        fontSize: '0.9rem',
                      }}
                    >
                      <strong>{alerta.tipo}:</strong> {alerta.mensaje}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Informe detallado y exportación Excel/PDF (RF-25, RF-26) */}
          <section className="admin-card">
            <div className="admin-card-cabecera">
              <div>
                <h3>Informe Detallado de Ventas</h3>
                <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>
                  Registros filtrados listos para análisis y exportación.
                </p>
              </div>

              <div className="admin-export-grupo">
                <button
                  type="button"
                  className="admin-btn admin-btn--exito"
                  disabled={loading || informe.length === 0}
                  onClick={() =>
                    exportarInformeCSV(informe, resumenInforme, {
                      fechaInicio,
                      fechaFin,
                      categoriaNombre: categoriaNombreActual,
                    })
                  }
                >
                  Exportar Excel (.csv)
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn--peligro"
                  disabled={loading || informe.length === 0}
                  onClick={() =>
                    exportarInformePDF(informe, resumenInforme, {
                      fechaInicio,
                      fechaFin,
                      categoriaNombre: categoriaNombreActual,
                    })
                  }
                >
                  Exportar PDF (.pdf)
                </button>
              </div>
            </div>

            <div className="admin-resumen-chips">
              <span className="admin-chip">Líneas: {resumenInforme.totalRegistros}</span>
              <span className="admin-chip">Pedidos únicos: {resumenInforme.pedidosUnicos}</span>
              <span className="admin-chip">Unidades vendidas: {resumenInforme.totalUnidades}</span>
              <span className="admin-chip">Ingresos: {formatCOP(resumenInforme.totalIngresos)}</span>
            </div>

            {loading ? (
              <p>Cargando informe de ventas...</p>
            ) : informe.length === 0 ? (
              <p>No existen ventas registradas con los filtros actuales.</p>
            ) : (
              <div className="admin-tabla-wrapper">
                <table className="admin-tabla">
                  <thead>
                    <tr>
                      <th>Pedido</th>
                      <th>Fecha</th>
                      <th>Cliente</th>
                      <th>Artículo</th>
                      <th>Categoría</th>
                      <th>Cant.</th>
                      <th>Precio Unit.</th>
                      <th>Subtotal</th>
                      <th>Pago</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {informe.map((fila, idx) => (
                      <tr key={`${fila.id_pedido}-${fila.id_articulo}-${idx}`}>
                        <td>
                          <strong>{fila.referencia}</strong>
                        </td>
                        <td>
                          {fila.fecha ? new Date(fila.fecha).toLocaleString('es-CO') : '—'}
                        </td>
                        <td>{fila.cliente}</td>
                        <td>{fila.articulo}</td>
                        <td>{fila.categoria}</td>
                        <td>{fila.cantidad}</td>
                        <td>{formatCOP(fila.precio_unitario)}</td>
                        <td>
                          <strong>{formatCOP(fila.subtotal)}</strong>
                        </td>
                        <td>
                          {fila.metodo_pago} ({fila.estado_pago})
                        </td>
                        <td>{fila.estado_pedido}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;

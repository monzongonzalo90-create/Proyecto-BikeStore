import React, { useCallback, useEffect, useState } from 'react';
import clienteAxios from '../../api/axios';
import { exportarInformeCSV, exportarInformePDF } from '../../utils/exportarInformes';

const RESUMEN_INICIAL = {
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

export default function AdminInformesTab({ categorias = [] }) {
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [informe, setInforme] = useState([]);
  const [resumen, setResumen] = useState(RESUMEN_INICIAL);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargarInforme = useCallback(
    async (override = null) => {
      const fInicio = override ? override.fechaInicio : fechaInicio;
      const fFin = override ? override.fechaFin : fechaFin;
      const fCat = override ? override.categoriaFiltro : categoriaFiltro;
      const fEst = override ? override.estadoFiltro : estadoFiltro;

      setCargando(true);
      setError('');
      try {
        const params = {};
        if (fInicio) params.fechaInicio = fInicio;
        if (fFin) params.fechaFin = fFin;
        if (fCat) params.id_categoria = fCat;
        if (fEst) params.estado = fEst;

        const { data } = await clienteAxios.get('/admin/informes/ventas', { params });
        setInforme(Array.isArray(data?.informe) ? data.informe : []);
        setResumen(data?.resumen || RESUMEN_INICIAL);
      } catch (err) {
        setError(
          err.response?.data?.mensaje ||
            'No fue posible generar el informe de ventas.'
        );
        setInforme([]);
      } finally {
        setCargando(false);
      }
    },
    [fechaInicio, fechaFin, categoriaFiltro, estadoFiltro]
  );

  useEffect(() => {
    cargarInforme();
  }, [cargarInforme]);

  const handleAplicar = (e) => {
    e.preventDefault();
    cargarInforme();
  };

  const handleLimpiar = () => {
    setFechaInicio('');
    setFechaFin('');
    setCategoriaFiltro('');
    setEstadoFiltro('');
    cargarInforme({
      fechaInicio: '',
      fechaFin: '',
      categoriaFiltro: '',
      estadoFiltro: '',
    });
  };

  const categoriaNombre =
    categorias.find((c) => String(c.id_categoria) === String(categoriaFiltro))?.nombre ||
    'Todas';

  return (
    <div className="admin-seccion">
      <section className="admin-card">
        <h3>Filtros de Informes de Ventas (RF-25)</h3>
        <form className="admin-filtros" onSubmit={handleAplicar}>
          <div className="admin-campo">
            <label htmlFor="inf-fecha-inicio">Fecha inicio:</label>
            <input
              id="inf-fecha-inicio"
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
            />
          </div>

          <div className="admin-campo">
            <label htmlFor="inf-fecha-fin">Fecha fin:</label>
            <input
              id="inf-fecha-fin"
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
            />
          </div>

          <div className="admin-campo">
            <label htmlFor="inf-categoria">Categoría:</label>
            <select
              id="inf-categoria"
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

          <div className="admin-campo">
            <label htmlFor="inf-estado">Estado de pedido:</label>
            <select
              id="inf-estado"
              value={estadoFiltro}
              onChange={(e) => setEstadoFiltro(e.target.value)}
            >
              <option value="">Todos</option>
              <option value="pagado">pagado</option>
              <option value="completado">completado</option>
              <option value="pendiente">pendiente</option>
              <option value="cancelado">cancelado</option>
            </select>
          </div>

          <div className="admin-form-acciones">
            <button type="submit" className="admin-btn admin-btn--primario" disabled={cargando}>
              Aplicar Filtros
            </button>
            <button
              type="button"
              className="admin-btn admin-btn--secundario"
              onClick={handleLimpiar}
              disabled={cargando}
            >
              Limpiar
            </button>
          </div>
        </form>

        {error && <div className="admin-alerta admin-alerta--error">{error}</div>}
      </section>

      <section className="admin-card">
        <div className="admin-card-cabecera">
          <div>
            <h3>Detalle de Ventas e Exportación (RF-26)</h3>
            <p className="admin-topbar__sub">
              Exporta exactamente los registros filtrados en pantalla.
            </p>
          </div>

          <div className="admin-export-grupo">
            <button
              type="button"
              className="admin-btn admin-btn--exito"
              disabled={cargando || informe.length === 0}
              onClick={() =>
                exportarInformeCSV(informe, resumen, {
                  fechaInicio,
                  fechaFin,
                  categoriaNombre,
                })
              }
            >
              Exportar Excel (.csv)
            </button>
            <button
              type="button"
              className="admin-btn admin-btn--peligro"
              disabled={cargando || informe.length === 0}
              onClick={() =>
                exportarInformePDF(informe, resumen, {
                  fechaInicio,
                  fechaFin,
                  categoriaNombre,
                })
              }
            >
              Exportar PDF (.pdf)
            </button>
          </div>
        </div>

        <div className="admin-resumen-chips">
          <span className="admin-chip">Líneas: {resumen.totalRegistros}</span>
          <span className="admin-chip">Pedidos únicos: {resumen.pedidosUnicos}</span>
          <span className="admin-chip">Unidades vendidas: {resumen.totalUnidades}</span>
          <span className="admin-chip">Ingresos: {formatCOP(resumen.totalIngresos)}</span>
        </div>

        {cargando ? (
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
                    <td>{fila.fecha ? new Date(fila.fecha).toLocaleString('es-CO') : '—'}</td>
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
  );
}

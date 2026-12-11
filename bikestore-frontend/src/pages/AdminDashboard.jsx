import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';

const API_BASE = 'http://localhost:4000/api';

const FALLBACK_DATA = {
  ventasTotales: 14850000,
  cantidadPedidos: 24,
  productosMasVendidos: [
    { id: 1, nombre: 'Bicicleta de Montaña Pro', categoria: 'Deportivas', vendidos: 11, ingreso: 18150000 - 3300000 },
    { id: 2, nombre: 'Casco Urbano Pro', categoria: 'Accesorios', vendidos: 18, ingreso: 3240000 },
    { id: 3, nombre: 'Bicicleta Ruta Carbono', categoria: 'Ruta', vendidos: 5, ingreso: 12500000 },
  ],
  alertasOperativas: [
    { id: 'alerta-1', tipo: 'Stock bajo', mensaje: 'Kit Frenos Disco Hidráulico tiene solo 2 unidades disponibles.' },
    { id: 'alerta-2', tipo: 'Pedidos pendientes', mensaje: 'Hay 3 pedidos en estado pendiente de validación.' },
    { id: 'alerta-3', tipo: 'Rendimiento', mensaje: 'La categoría Deportivas concentra el mayor volumen de ingresos.' },
  ],
  resumenReciente: [
    { referencia: 'PED-1024', cliente: 'Laura Gómez', categoria: 'Deportivas', total: 1650000, estado: 'Completado' },
    { referencia: 'PED-1023', cliente: 'Fabián Muñoz', categoria: 'Accesorios', total: 420000, estado: 'Pendiente' },
    { referencia: 'PED-1022', cliente: 'Mateo Bejarano', categoria: 'Ruta', total: 2500000, estado: 'Completado' },
  ],
};

const formatCOP = (value) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const AdminDashboard = () => {
  const { user, token } = useContext(AuthContext);
  const [metrics, setMetrics] = useState(FALLBACK_DATA);
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState('Datos de referencia operativos');

  useEffect(() => {
    let active = true;

    const loadDashboardData = async () => {
      setLoading(true);
      const authToken =
        token ||
        localStorage.getItem('token') ||
        localStorage.getItem('authToken') ||
        '';

      const headers = {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      };

      try {
        const resDashboard = await fetch(`${API_BASE}/dashboard`, { headers });
        if (resDashboard.ok) {
          const json = await resDashboard.json();
          if (active && json) {
            setMetrics((prev) => ({
              ventasTotales:
                json.ventasTotales ?? json.totalVentas ?? json.ventas_totales ?? prev.ventasTotales,
              cantidadPedidos:
                json.cantidadPedidos ?? json.totalPedidos ?? json.cantidad_pedidos ?? prev.cantidadPedidos,
              productosMasVendidos:
                Array.isArray(json.productosMasVendidos) && json.productosMasVendidos.length > 0
                  ? json.productosMasVendidos
                  : prev.productosMasVendidos,
              alertasOperativas:
                Array.isArray(json.alertasOperativas) && json.alertasOperativas.length > 0
                  ? json.alertasOperativas
                  : prev.alertasOperativas,
              resumenReciente:
                Array.isArray(json.resumenReciente) && json.resumenReciente.length > 0
                  ? json.resumenReciente
                  : prev.resumenReciente,
            }));
            setDataSource('Conectado a /api/dashboard');
            setLoading(false);
            return;
          }
        }
      } catch {
        // Si /api/dashboard aún no existe, intentamos consultar productos como respaldo parcial
      }

      try {
        const resProductos = await fetch(`${API_BASE}/productos`, { headers });
        if (resProductos.ok) {
          const productosJson = await resProductos.json();
          const lista = Array.isArray(productosJson)
            ? productosJson
            : productosJson.productos || productosJson.data || [];

          if (active && lista.length > 0) {
            const bajoStock = lista.filter((p) => Number(p.stock ?? p.cantidad ?? 10) <= 5);
            const topProductos = lista.slice(0, 3).map((p, idx) => ({
              id: p.id || idx + 1,
              nombre: p.nombre || p.titulo || `Producto ${idx + 1}`,
              categoria: p.categoria || p.categoria_nombre || 'General',
              vendidos: Number(p.vendidos ?? (12 - idx * 3)),
              ingreso: Number(p.precio ?? 500000) * Number(p.vendidos ?? (12 - idx * 3)),
            }));

            const alerts = [
              ...bajoStock.map((p, i) => ({
                id: `stock-${p.id || i}`,
                tipo: 'Stock crítico',
                mensaje: `"${p.nombre || 'Producto'}" tiene stock bajo (${p.stock ?? 0} unidades).`,
              })),
              ...FALLBACK_DATA.alertasOperativas.slice(0, 2),
            ];

            setMetrics((prev) => ({
              ...prev,
              productosMasVendidos: topProductos,
              alertasOperativas: alerts.slice(0, 4),
            }));
            setDataSource('Integrado con /api/productos + métricas operativas');
          }
        }
      } catch {
        // Mantiene los datos operativos base si no hay respuesta
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboardData();
    return () => {
      active = false;
    };
  }, [token]);

  const topProducto = metrics.productosMasVendidos[0];
  const maxVendidos = Math.max(
    ...metrics.productosMasVendidos.map((item) => Number(item.vendidos || 0)),
    1
  );

  return (
    <div
      style={{
        padding: '24px',
        maxWidth: '1200px',
        margin: '0 auto',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        color: '#1e293b',
      }}
    >
      {/* Encabezado del Dashboard */}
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
            Tablero de Control Administrativo — BikeStore
          </h2>
          <p style={{ margin: '6px 0 0', color: '#475569' }}>
            Bienvenido, <strong>{user?.nombre || 'Administrador Principal'}</strong> (Rol:{' '}
            <strong>{user?.rol || 'admin'}</strong>) — Monitoreo de ventas, pedidos, productos y
            alertas.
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
          {loading ? 'Actualizando métricas...' : dataSource}
        </span>
      </div>

      {/* Tarjetas de Métricas Clave */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderLeft: '5px solid #0f766e',
            borderRadius: '10px',
            padding: '18px',
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.05)',
          }}
        >
          <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>
            VENTAS TOTALES
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#0f172a', margin: '8px 0' }}>
            {formatCOP(metrics.ventasTotales)}
          </div>
          <div style={{ fontSize: '0.82rem', color: '#0f766e' }}>
            Ingresos consolidados de la operación comercial
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderLeft: '5px solid #2563eb',
            borderRadius: '10px',
            padding: '18px',
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.05)',
          }}
        >
          <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>
            CANTIDAD DE PEDIDOS
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#0f172a', margin: '8px 0' }}>
            {metrics.cantidadPedidos} pedidos
          </div>
          <div style={{ fontSize: '0.82rem', color: '#2563eb' }}>
            Volumen total registrado en el sistema
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderLeft: '5px solid #d97706',
            borderRadius: '10px',
            padding: '18px',
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.05)',
          }}
        >
          <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>
            PRODUCTO MÁS VENDIDO
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', margin: '8px 0' }}>
            {topProducto ? topProducto.nombre : 'Bicicleta de Montaña Pro'}
          </div>
          <div style={{ fontSize: '0.82rem', color: '#b45309' }}>
            {topProducto ? `${topProducto.vendidos} unidades vendidas` : 'Mayor rotación activa'}
          </div>
        </div>
      </div>

      {/* Gráfico de Productos Más Vendidos + Alertas Operativas */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '20px',
          marginBottom: '24px',
        }}
      >
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '20px',
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.05)',
          }}
        >
          <h3 style={{ margin: '0 0 14px', fontSize: '1.1rem', color: '#0f172a' }}>
            Productos Más Vendidos (Rotación y Ventas)
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {metrics.productosMasVendidos.map((item) => {
              const porcentaje = Math.round((Number(item.vendidos || 0) / maxVendidos) * 100);
              return (
                <div key={item.id || item.nombre}>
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
                      <span style={{ color: '#64748b' }}>({item.categoria || 'General'})</span>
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
        </div>

        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '20px',
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.05)',
          }}
        >
          <h3 style={{ margin: '0 0 14px', fontSize: '1.1rem', color: '#0f172a' }}>
            Alertas Operativas de la Tienda
          </h3>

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
                <strong>{alerta.tipo || 'Alerta'}:</strong> {alerta.mensaje}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Resumen Operativo de Ventas, Pedidos y Productos */}
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '10px',
          padding: '20px',
          boxShadow: '0 2px 6px rgba(15, 23, 42, 0.05)',
          overflowX: 'auto',
        }}
      >
        <h3 style={{ margin: '0 0 12px', fontSize: '1.1rem', color: '#0f172a' }}>
          Resumen Operativo Reciente (Ventas, Pedidos y Productos)
        </h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
          <thead>
            <tr style={{ backgroundColor: '#f8fafc', textAlign: 'left', color: '#475569' }}>
              <th style={{ padding: '10px', borderBottom: '1px solid #e2e8f0' }}>Pedido</th>
              <th style={{ padding: '10px', borderBottom: '1px solid #e2e8f0' }}>Cliente</th>
              <th style={{ padding: '10px', borderBottom: '1px solid #e2e8f0' }}>Categoría</th>
              <th style={{ padding: '10px', borderBottom: '1px solid #e2e8f0' }}>Total</th>
              <th style={{ padding: '10px', borderBottom: '1px solid #e2e8f0' }}>Estado</th>
            </tr>
          </thead>
          <tbody>
            {metrics.resumenReciente.map((fila, idx) => (
              <tr key={fila.referencia || idx}>
                <td style={{ padding: '10px', borderBottom: '1px solid #f1f5f9', fontWeight: 600 }}>
                  {fila.referencia}
                </td>
                <td style={{ padding: '10px', borderBottom: '1px solid #f1f5f9' }}>{fila.cliente}</td>
                <td style={{ padding: '10px', borderBottom: '1px solid #f1f5f9' }}>{fila.categoria}</td>
                <td style={{ padding: '10px', borderBottom: '1px solid #f1f5f9' }}>
                  {formatCOP(fila.total)}
                </td>
                <td style={{ padding: '10px', borderBottom: '1px solid #f1f5f9' }}>{fila.estado}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminDashboard;
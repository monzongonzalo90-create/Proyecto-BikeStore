import React, { useContext, useState, useEffect } from 'react';
import clienteAxios from '../api/axios';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import './Carrito.css';

const formatearMoneda = (valor) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Number(valor) || 0);

const Checkout = ({ onVolverAlCarrito, onIrALogin, onIrACatalogo }) => {
  const { carrito, totalItems, totalPagar, vaciarCarrito } = useContext(CartContext);
  const { user, token } = useContext(AuthContext);

  const [direccionEnvio, setDireccionEnvio] = useState('');
  const [metodoPago, setMetodoPago] = useState('Tarjeta de Crédito/Débito');
  const [titular, setTitular] = useState(user?.nombre || '');
  const [numeroCuenta, setNumeroCuenta] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [confirmacion, setConfirmacion] = useState(null);

  useEffect(() => {
    if (user?.nombre && !titular) {
      setTitular(user.nombre);
    }
  }, [user, titular]);

  // RF-12: Confirmación con número único de pedido
  if (confirmacion) {
    const { comprobante, mensaje } = confirmacion;

    return (
      <div className="bs-container">
        <section className="checkout-confirmacion">
          <div className="checkout-confirmacion-banner">
            <h2>¡Compra Confirmada!</h2>
            <p>{mensaje}</p>
            <p>
              <strong>Número único de pedido: #{comprobante.id_pedido}</strong>
            </p>
          </div>

          <div className="checkout-meta">
            <div>
              <strong>Cliente:</strong> {comprobante.cliente}
            </div>
            <div>
              <strong>Correo:</strong> {comprobante.correo}
            </div>
            <div>
              <strong>Estado del pedido:</strong> {comprobante.estado_pedido}
            </div>
            <div>
              <strong>Estado del pago:</strong> {comprobante.estado_pago}
            </div>
            <div>
              <strong>Método de pago:</strong> {comprobante.metodo_pago}
            </div>
            <div>
              <strong>Cuenta / Tarjeta:</strong> {comprobante.cuenta_simulada}
            </div>
            <div>
              <strong>Dirección de envío:</strong> {comprobante.direccion_envio}
            </div>
            <div>
              <strong>Fecha:</strong>{' '}
              {comprobante.fecha
                ? new Date(comprobante.fecha).toLocaleString('es-CO')
                : 'Reciente'}
            </div>
          </div>

          <h3>Detalle del Pedido</h3>
          <ul className="checkout-lista">
            {comprobante.items.map((item) => (
              <li key={item.id_articulo}>
                <span>
                  {item.nombre} × {item.cantidad} ({formatearMoneda(item.precio_unitario)} c/u)
                </span>
                <strong>{formatearMoneda(item.subtotal)}</strong>
              </li>
            ))}
          </ul>

          <div className="checkout-total-linea">
            <span>Total Pagado:</span>
            <span>{formatearMoneda(comprobante.total)}</span>
          </div>

          <p className="checkout-nota-academica">
            Comprobante generado bajo flujo de pago simulado con fines académicos (Proyecto BikeStore ADSO SENA).
          </p>

          {onIrACatalogo && (
            <button
              type="button"
              className="bs-btn bs-btn--primary"
              onClick={onIrACatalogo}
            >
              Seguir comprando en el catálogo
            </button>
          )}
        </section>
      </div>
    );
  }

  if (carrito.length === 0) {
    return (
      <div className="bs-container">
        <div className="carrito-vacio">
          <h2>No tienes artículos para pagar</h2>
          <p>Agrega artículos desde el catálogo antes de ir al checkout.</p>
          {onIrACatalogo && (
            <button
              type="button"
              className="bs-btn bs-btn--primary"
              onClick={onIrACatalogo}
            >
              Ir al Catálogo
            </button>
          )}
        </div>
      </div>
    );
  }

  const handleConfirmarCompra = async (e) => {
    e.preventDefault();
    setError('');

    if (!user || !token) {
      setError('Debes iniciar sesión para finalizar tu compra.');
      return;
    }

    setCargando(true);
    try {
      const payload = {
        items: carrito.map((item) => ({
          id_articulo: item.id_articulo ?? item.id,
          cantidad: item.cantidad,
        })),
        metodo_pago: metodoPago,
        direccion_envio: direccionEnvio,
        titular,
        numero_cuenta: numeroCuenta,
      };

      const { data } = await clienteAxios.post('/pedidos/checkout', payload);
      setConfirmacion(data);
      vaciarCarrito();
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
          err.response?.data?.message ||
          'No se pudo procesar el pedido. Verifica tus datos e intenta nuevamente.'
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <section className="checkout-contenedor">
      <span className="carrito-vacio__eyebrow">FINALIZAR COMPRA</span>
      <h2>Resumen de Pedido y Pago Simulado</h2>

      <div className="checkout-grid">
        {/* RF-09: Resumen previo del pedido */}
        <div className="checkout-card">
          <h3>
            Resumen del Pedido ({totalItems} {totalItems === 1 ? 'ítem' : 'ítems'})
          </h3>
          <ul className="checkout-lista">
            {carrito.map((item) => {
              const articuloId = item.id_articulo ?? item.id;
              return (
                <li key={articuloId}>
                  <span>
                    {item.nombre} × {item.cantidad} ({formatearMoneda(item.precio)} c/u)
                  </span>
                  <strong>{formatearMoneda(item.precio * item.cantidad)}</strong>
                </li>
              );
            })}
          </ul>

          <div className="checkout-total-linea">
            <span>Total a Pagar:</span>
            <span>{formatearMoneda(totalPagar)}</span>
          </div>

          {onVolverAlCarrito && (
            <button
              type="button"
              className="bs-btn bs-btn--outline"
              onClick={onVolverAlCarrito}
            >
              ← Volver al Carrito
            </button>
          )}
        </div>

        {/* RF-10 y RF-11: Datos de envío y pago simulado */}
        <div className="checkout-card">
          <h3>Datos de Envío y Pago</h3>

          <div className="checkout-nota-academica">
            <strong>Pago simulado académico:</strong> Esta pasarela simula la validación de pago para el proyecto BikeStore ADSO SENA. No se realizan cargos financieros reales.
          </div>

          {error && <div className="alert-error">{error}</div>}

          {!user || !token ? (
            <div>
              <p style={{ color: 'var(--text-muted)', marginTop: 0 }}>
                Para generar tu pedido y descontar el inventario debes iniciar sesión con tu cuenta.
              </p>
              {onIrALogin && (
                <button
                  type="button"
                  className="bs-btn bs-btn--primary"
                  onClick={onIrALogin}
                >
                  Iniciar Sesión para Pagar
                </button>
              )}
            </div>
          ) : (
            <form onSubmit={handleConfirmarCompra}>
              <div className="checkout-campo">
                <label htmlFor="checkout-direccion">Dirección de envío:</label>
                <input
                  id="checkout-direccion"
                  type="text"
                  value={direccionEnvio}
                  onChange={(e) => setDireccionEnvio(e.target.value)}
                  required
                  placeholder="Ej. Calle 45 # 12-30, Bogotá"
                />
              </div>

              <div className="checkout-campo">
                <label htmlFor="checkout-metodo">Método de pago:</label>
                <select
                  id="checkout-metodo"
                  value={metodoPago}
                  onChange={(e) => setMetodoPago(e.target.value)}
                >
                  <option value="Tarjeta de Crédito/Débito">Tarjeta de Crédito/Débito</option>
                  <option value="PSE / Cuenta Bancaria">PSE / Cuenta Bancaria</option>
                  <option value="Transferencia Bancolombia / Nequi">
                    Transferencia Bancolombia / Nequi
                  </option>
                </select>
              </div>

              <div className="checkout-campo">
                <label htmlFor="checkout-titular">Nombre del titular:</label>
                <input
                  id="checkout-titular"
                  type="text"
                  value={titular}
                  onChange={(e) => setTitular(e.target.value)}
                  required
                  placeholder="Nombre como aparece en la cuenta"
                />
              </div>

              <div className="checkout-campo">
                <label htmlFor="checkout-cuenta">Número de tarjeta o cuenta simulada:</label>
                <input
                  id="checkout-cuenta"
                  type="text"
                  value={numeroCuenta}
                  onChange={(e) => setNumeroCuenta(e.target.value)}
                  required
                  minLength={4}
                  placeholder="Ej. 4532 1234 5678 9012"
                />
              </div>

              <div className="checkout-acciones">
                <button
                  type="submit"
                  className="bs-btn bs-btn--primary"
                  style={{ width: '100%' }}
                  disabled={cargando}
                >
                  {cargando ? 'Procesando pago...' : 'Confirmar y Pagar'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default Checkout;

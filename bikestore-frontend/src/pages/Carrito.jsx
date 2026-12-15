import React, { useContext } from 'react';
import { CartContext } from '../context/CartContext';
import './Carrito.css';

const formatearMoneda = (valor) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Number(valor) || 0);

const Carrito = ({ onIrACheckout, onIrACatalogo }) => {
  const {
    carrito,
    actualizarCantidad,
    eliminarDelCarrito,
    totalItems,
    totalPagar,
    vaciarCarrito,
  } = useContext(CartContext);

  if (carrito.length === 0) {
    return (
      <div className="carrito-vacio">
        <h2>Tu carrito está vacío</h2>
        <p>Explora el catálogo y agrega tus bicicletas o accesorios favoritos.</p>
        {onIrACatalogo && (
          <button
            type="button"
            className="btn-carrito-primario"
            onClick={onIrACatalogo}
          >
            Ir al Catálogo
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="carrito-contenedor">
      <h2>Carrito de Compras ({totalItems} {totalItems === 1 ? 'artículo' : 'artículos'})</h2>

      <table className="carrito-tabla">
        <thead>
          <tr>
            <th>Artículo</th>
            <th>Precio Unitario</th>
            <th>Cantidad</th>
            <th>Subtotal</th>
            <th>Acción</th>
          </tr>
        </thead>
        <tbody>
          {carrito.map((item) => {
            const articuloId = item.id_articulo ?? item.id;
            const enTopeStock = item.cantidad >= item.stock;

            return (
              <tr key={articuloId}>
                <td>
                  <strong>{item.nombre}</strong>
                  <div className="carrito-stock-info">
                    Stock disponible: {item.stock}
                  </div>
                </td>
                <td>{formatearMoneda(item.precio)}</td>
                <td>
                  <div className="carrito-cantidad-controles">
                    <button
                      type="button"
                      className="btn-cantidad"
                      aria-label={`Disminuir cantidad de ${item.nombre}`}
                      onClick={() => actualizarCantidad(articuloId, item.cantidad - 1)}
                    >
                      -
                    </button>
                    <span className="carrito-cantidad-valor">{item.cantidad}</span>
                    <button
                      type="button"
                      className="btn-cantidad"
                      aria-label={`Aumentar cantidad de ${item.nombre}`}
                      onClick={() => actualizarCantidad(articuloId, item.cantidad + 1)}
                      disabled={enTopeStock}
                    >
                      +
                    </button>
                  </div>
                  {enTopeStock && (
                    <small className="carrito-stock-tope">Máximo disponible</small>
                  )}
                </td>
                <td>{formatearMoneda(item.precio * item.cantidad)}</td>
                <td>
                  <button
                    type="button"
                    className="btn-eliminar-item"
                    onClick={() => eliminarDelCarrito(articuloId)}
                  >
                    Eliminar
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="carrito-resumen-acciones">
        <button
          type="button"
          className="btn-vaciar-carrito"
          onClick={vaciarCarrito}
        >
          Vaciar Carrito
        </button>

        <div className="carrito-total-bloque">
          <h3>Total a Pagar: {formatearMoneda(totalPagar)}</h3>
          <button
            type="button"
            className="btn-proceder-pago"
            onClick={onIrACheckout}
          >
            Proceder al Pago
          </button>
        </div>
      </div>
    </div>
  );
};

export default Carrito;

import React, { useContext } from 'react';
import { CartContext } from '../context/CartContext';
import './Carrito.css';

const IMAGEN_FALLBACK = '/images/bicicleta_montana.jpg';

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
      <div className="bs-container">
        <div className="carrito-vacio">
          <span className="carrito-vacio__eyebrow">CARRITO DE COMPRAS</span>
          <h2>Tu carrito está vacío</h2>
          <p>Explora el catálogo y agrega tus bicicletas o accesorios favoritos.</p>
          {onIrACatalogo && (
            <button
              type="button"
              className="bs-btn bs-btn--primary"
              onClick={onIrACatalogo}
            >
              Explorar catálogo
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="carrito-contenedor">
      <div className="carrito-encabezado">
        <div>
          <span className="carrito-vacio__eyebrow">TU COMPRA</span>
          <h2>
            Carrito de Compras ({totalItems}{' '}
            {totalItems === 1 ? 'artículo' : 'artículos'})
          </h2>
        </div>
        {onIrACatalogo && (
          <button
            type="button"
            className="bs-btn bs-btn--outline bs-btn--sm"
            onClick={onIrACatalogo}
          >
            ← Seguir comprando
          </button>
        )}
      </div>

      <div className="carrito-layout">
        {/* Columna izquierda: ítems */}
        <section className="carrito-items-panel" aria-label="Artículos en el carrito">
          {carrito.map((item) => {
            const articuloId = item.id_articulo ?? item.id;
            const enTopeStock = item.cantidad >= item.stock;
            const imgSrc = item.imagen_url || item.imagen || IMAGEN_FALLBACK;

            return (
              <article key={articuloId} className="carrito-item-card">
                <div className="carrito-item-thumb">
                  <img
                    src={imgSrc}
                    alt={item.nombre}
                    onError={(e) => {
                      if (!e.currentTarget.src.endsWith(IMAGEN_FALLBACK)) {
                        e.currentTarget.src = IMAGEN_FALLBACK;
                      }
                    }}
                  />
                </div>

                <div className="carrito-item-info">
                  {item.categoria && (
                    <span className="carrito-item-cat">{item.categoria}</span>
                  )}
                  <h3>{item.nombre}</h3>
                  <p className="carrito-item-precio">
                    {formatearMoneda(item.precio)} <span>c/u</span>
                  </p>
                  <p className="carrito-stock-info">
                    Stock disponible: {item.stock} unidad(es)
                  </p>
                </div>

                <div className="carrito-item-controles">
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

                  <strong className="carrito-item-subtotal">
                    {formatearMoneda(item.precio * item.cantidad)}
                  </strong>

                  <button
                    type="button"
                    className="btn-eliminar-item"
                    onClick={() => eliminarDelCarrito(articuloId)}
                  >
                    Eliminar
                  </button>
                </div>
              </article>
            );
          })}

          <div className="carrito-pie-lista">
            <button
              type="button"
              className="btn-vaciar-carrito"
              onClick={vaciarCarrito}
            >
              Vaciar carrito
            </button>
          </div>
        </section>

        {/* Columna derecha: resumen de compra */}
        <aside className="carrito-resumen-card">
          <h3>Resumen de compra</h3>

          <div className="carrito-resumen-linea">
            <span>Artículos ({totalItems})</span>
            <span>{formatearMoneda(totalPagar)}</span>
          </div>
          <div className="carrito-resumen-linea">
            <span>Envío en Colombia</span>
            <span>Incluido en confirmación</span>
          </div>

          <div className="carrito-resumen-total">
            <span>Total a pagar</span>
            <strong>{formatearMoneda(totalPagar)}</strong>
          </div>

          <button
            type="button"
            className="bs-btn bs-btn--primary carrito-btn-pago"
            onClick={onIrACheckout}
          >
            Proceder al Pago
          </button>

          <p className="carrito-nota-segura">
            Compra protegida · Stock verificado antes de confirmar el pedido.
          </p>
        </aside>
      </div>
    </div>
  );
};

export default Carrito;

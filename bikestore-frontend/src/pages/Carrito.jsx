import React, { useContext } from 'react';
import { CartContext } from '../context/CartContext';
import './Carrito.css';

const Carrito = ({ onIrACheckout }) => {
  const { carrito, actualizarCantidad, eliminarDelCarrito, totalPagar, vaciarCarrito } =
    useContext(CartContext);

  if (carrito.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '40px' }}>
        <h2>Tu carrito está vacío 🚲</h2>
        <p>Explora el catálogo y agrega tus bicicletas o accesorios favoritos.</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '20px' }}>
      <h2>Carrito de Compras</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '20px' }}>
        <thead>
          <tr style={{ background: '#f4f4f4', textAlign: 'left' }}>
            <th style={{ padding: '10px' }}>Producto</th>
            <th style={{ padding: '10px' }}>Precio</th>
            <th style={{ padding: '10px' }}>Cantidad</th>
            <th style={{ padding: '10px' }}>Subtotal</th>
            <th style={{ padding: '10px' }}>Acción</th>
          </tr>
        </thead>
        <tbody>
          {carrito.map((item) => (
            <tr key={item.id} style={{ borderBottom: '1px solid #ddd' }}>
              <td style={{ padding: '10px' }}>{item.nombre}</td>
              <td style={{ padding: '10px' }}>${item.precio.toLocaleString()}</td>
              <td style={{ padding: '10px' }}>
                <button
                  onClick={() => actualizarCantidad(item.id, item.cantidad - 1)}
                  style={{ padding: '2px 8px', marginRight: '5px' }}
                >
                  -
                </button>
                <span>{item.cantidad}</span>
                <button
                  onClick={() => actualizarCantidad(item.id, item.cantidad + 1)}
                  disabled={item.cantidad >= item.stock}
                  style={{ padding: '2px 8px', marginLeft: '5px' }}
                >
                  +
                </button>
              </td>
              <td style={{ padding: '10px' }}>
                ${(item.precio * item.cantidad).toLocaleString()}
              </td>
              <td style={{ padding: '10px' }}>
                <button
                  onClick={() => eliminarDelCarrito(item.id)}
                  style={{ background: '#e74c3c', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: '4px' }}
                >
                  Eliminar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button
          onClick={vaciarCarrito}
          style={{ background: '#95a5a6', color: '#fff', border: 'none', padding: '8px 15px', borderRadius: '4px' }}
        >
          Vaciar Carrito
        </button>
        <div style={{ textAlign: 'right' }}>
          <h3>Total a Pagar: ${totalPagar.toLocaleString()}</h3>
          <button
            onClick={onIrACheckout}
            style={{ background: '#2ecc71', color: '#fff', border: 'none', padding: '10px 20px', fontSize: '16px', borderRadius: '4px', cursor: 'pointer' }}
          >
            Proceder al Pago
          </button>
        </div>
      </div>
    </div>
  );
};

export default Carrito;
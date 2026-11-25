import React, { createContext, useState, useEffect } from 'react';

export const CartContext = createContext();

export const CartProvider = ({ children }) => {
  // Cargar el carrito guardado en localStorage o iniciar vacío
  const [carrito, setCarrito] = useState(() => {
    const carritoGuardado = localStorage.getItem('bikestore_cart');
    return carritoGuardado ? JSON.parse(carritoGuardado) : [];
  });

  // Guardar en localStorage cada vez que cambie el carrito (RF-08)
  useEffect(() => {
    localStorage.setItem('bikestore_cart', JSON.stringify(carrito));
  }, [carrito]);

  // RF-05: Agregar producto al carrito
  const agregarAlCarrito = (producto, cantidad = 1) => {
    setCarrito((prev) => {
      const existe = prev.find((item) => item.id === producto.id);
      if (existe) {
        return prev.map((item) =>
          item.id === producto.id
            ? { ...item, cantidad: Math.min(item.cantidad + cantidad, producto.stock) }
            : item
        );
      }
      return [...prev, { ...producto, cantidad: Math.min(cantidad, producto.stock) }];
    });
  };

  // RF-07: Actualizar cantidad de un producto
  const actualizarCantidad = (id, nuevaCantidad) => {
    if (nuevaCantidad <= 0) {
      eliminarDelCarrito(id);
      return;
    }
    setCarrito((prev) =>
      prev.map((item) => (item.id === id ? { ...item, cantidad: nuevaCantidad } : item))
    );
  };

  // Eliminar producto del carrito
  const eliminarDelCarrito = (id) => {
    setCarrito((prev) => prev.filter((item) => item.id !== id));
  };

  // Vaciar carrito tras la compra
  const vaciarCarrito = () => {
    setCarrito([]);
  };

  // RF-06: Cálculos de totales
  const totalItems = carrito.reduce((acc, item) => acc + item.cantidad, 0);
  const totalPagar = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

  return (
    <CartContext.Provider
      value={{
        carrito,
        agregarAlCarrito,
        actualizarCantidad,
        eliminarDelCarrito,
        vaciarCarrito,
        totalItems,
        totalPagar,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
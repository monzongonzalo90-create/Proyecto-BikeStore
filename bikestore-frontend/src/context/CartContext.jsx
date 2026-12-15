import React, { createContext, useState, useEffect } from 'react';

export const CartContext = createContext();

const CART_STORAGE_KEY = 'bikestore_cart';
const getArticuloId = (item) => item?.id_articulo ?? item?.id;

const leerCarritoInicial = () => {
  try {
    const carritoGuardado = localStorage.getItem(CART_STORAGE_KEY);
    if (!carritoGuardado) return [];
    const parsed = JSON.parse(carritoGuardado);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    localStorage.removeItem(CART_STORAGE_KEY);
    return [];
  }
};

export const CartProvider = ({ children }) => {
  // Cargar el carrito guardado en localStorage o iniciar vacío (RF-08)
  const [carrito, setCarrito] = useState(leerCarritoInicial);

  // Guardar en localStorage cada vez que cambie el carrito (RF-08)
  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(carrito));
  }, [carrito]);

  // RF-05: Agregar producto al carrito acumulando sin superar el stock
  const agregarAlCarrito = (producto, cantidad = 1) => {
    const articuloId = getArticuloId(producto);
    const stockMax = Number(producto?.stock) || 0;
    const cantidadNum = Number(cantidad) || 0;

    if (!articuloId || stockMax <= 0 || cantidadNum <= 0) return;

    setCarrito((prev) => {
      const existe = prev.find((item) => getArticuloId(item) === articuloId);
      if (existe) {
        return prev.map((item) =>
          getArticuloId(item) === articuloId
            ? {
                ...item,
                id: articuloId,
                id_articulo: articuloId,
                stock: stockMax,
                precio: Number(producto.precio) || Number(item.precio) || 0,
                cantidad: Math.min(item.cantidad + cantidadNum, stockMax),
              }
            : item
        );
      }

      return [
        ...prev,
        {
          ...producto,
          id: articuloId,
          id_articulo: articuloId,
          precio: Number(producto.precio) || 0,
          stock: stockMax,
          cantidad: Math.min(cantidadNum, stockMax),
        },
      ];
    });
  };

  // RF-07: Actualizar cantidad respetando límite de stock y eliminando al bajar a 0
  const actualizarCantidad = (id, nuevaCantidad) => {
    const cantidadNum = Number(nuevaCantidad);
    if (Number.isNaN(cantidadNum) || cantidadNum <= 0) {
      eliminarDelCarrito(id);
      return;
    }

    setCarrito((prev) =>
      prev.map((item) => {
        if (getArticuloId(item) !== id) return item;
        const stockMax = Number(item.stock) || 0;
        const cantidadAjustada = stockMax > 0 ? Math.min(cantidadNum, stockMax) : cantidadNum;
        return { ...item, cantidad: cantidadAjustada };
      })
    );
  };

  // Eliminar producto del carrito
  const eliminarDelCarrito = (id) => {
    setCarrito((prev) => prev.filter((item) => getArticuloId(item) !== id));
  };

  // Vaciar carrito tras la compra o acción del usuario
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

import React, { useContext, useState } from "react";
import BadgeDisponibilidad from "../atoms/BadgeDisponibilidad";
import { CartContext } from "../../context/CartContext";

export default function TarjetaProducto({ producto }) {
  const { carrito, agregarAlCarrito } = useContext(CartContext);
  const [agregado, setAgregado] = useState(false);

  const {
    id,
    id_articulo,
    nombre,
    precio,
    stock,
    disponible,
    imagen,
    categoria,
  } = producto;

  const productoId = id ?? id_articulo;
  const stockNum = Number(stock) || 0;
  const itemEnCarrito = carrito.find((item) => item.id === productoId);
  const cantidadEnCarrito = itemEnCarrito ? itemEnCarrito.cantidad : 0;
  const sinStock = !disponible || stockNum <= 0 || cantidadEnCarrito >= stockNum;

  const precioFormateado = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(precio) || 0);

  const handleAgregar = () => {
    if (sinStock) return;
    agregarAlCarrito({ ...producto, id: productoId, stock: stockNum }, 1);
    setAgregado(true);
    setTimeout(() => setAgregado(false), 1200);
  };

  return (
    <article className="tarjeta-producto" data-id={productoId}>
      <div className="tarjeta-producto__media">
        <img
          src={imagen || "/images/bici-placeholder.png"}
          alt={nombre}
          className="tarjeta-producto__imagen"
          loading="lazy"
        />
      </div>

      <div className="tarjeta-producto__cuerpo">
        {categoria && (
          <span className="tarjeta-producto__categoria">{categoria}</span>
        )}
        <h3 className="tarjeta-producto__titulo">{nombre}</h3>
        <p className="tarjeta-producto__precio">{precioFormateado}</p>
        <BadgeDisponibilidad disponible={disponible} stock={stockNum} />

        <button
          type="button"
          onClick={handleAgregar}
          disabled={sinStock}
          style={{
            marginTop: "10px",
            padding: "8px 12px",
            borderRadius: "4px",
            border: "none",
            cursor: sinStock ? "not-allowed" : "pointer",
            background: sinStock ? "#bdc3c7" : agregado ? "#27ae60" : "#2980b9",
            color: "#fff",
            fontWeight: "bold",
          }}
        >
          {stockNum <= 0
            ? "Sin stock"
            : cantidadEnCarrito >= stockNum
            ? "Máximo en carrito"
            : agregado
            ? "¡Agregado!"
            : "Agregar al carrito"}
        </button>
      </div>
    </article>
  );
}

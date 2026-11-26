import BadgeDisponibilidad from "../atoms/BadgeDisponibilidad";
import React from "react";

export default function TarjetaProducto({ producto }) {
  const {
    id_articulo,
    nombre,
    precio,
    stock,
    disponible,
    imagen,
    categoria,
  } = producto;

  const precioFormateado = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(precio) || 0);

  return (
    <article className="tarjeta-producto" data-id={id_articulo}>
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
        <BadgeDisponibilidad disponible={disponible} stock={stock} />
      </div>
    </article>
  );
}
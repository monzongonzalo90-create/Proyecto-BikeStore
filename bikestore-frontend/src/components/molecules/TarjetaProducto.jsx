import React, { useContext, useState } from "react";
import BadgeDisponibilidad from "../atoms/BadgeDisponibilidad";
import { CartContext } from "../../context/CartContext";

const IMAGEN_FALLBACK = "/images/bicicleta_montana.jpg";

export default function TarjetaProducto({ producto, onVerDetalle = null }) {
  const { carrito, agregarAlCarrito } = useContext(CartContext);
  const [agregado, setAgregado] = useState(false);

  const {
    id_articulo,
    id,
    nombre,
    descripcion,
    precio,
    stock,
    disponible,
    imagen,
    imagen_url,
    categoria,
  } = producto;

  const articuloId = id_articulo ?? id;
  const stockNum = Number(stock) || 0;
  const itemEnCarrito = carrito.find(
    (item) => (item.id_articulo ?? item.id) === articuloId
  );
  const cantidadEnCarrito = itemEnCarrito ? itemEnCarrito.cantidad : 0;
  const sinStock = !disponible || stockNum <= 0 || cantidadEnCarrito >= stockNum;

  const precioFormateado = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(precio) || 0);

  const handleAgregar = () => {
    if (sinStock) return;
    agregarAlCarrito(
      {
        ...producto,
        id: articuloId,
        id_articulo: articuloId,
        stock: stockNum,
      },
      1
    );
    setAgregado(true);
    setTimeout(() => setAgregado(false), 1200);
  };

  const abrirDetalle = () => {
    if (onVerDetalle) {
      onVerDetalle(producto);
    }
  };

  return (
    <article className="tarjeta-producto" data-id={articuloId}>
      <div
        className={`tarjeta-producto__media ${onVerDetalle ? "tarjeta-producto__media--clickable" : ""}`}
        onClick={abrirDetalle}
      >
        <img
          src={imagen_url || imagen || IMAGEN_FALLBACK}
          alt={nombre}
          className="tarjeta-producto__imagen"
          loading="lazy"
          onError={(e) => {
            if (!e.currentTarget.src.endsWith(IMAGEN_FALLBACK)) {
              e.currentTarget.src = IMAGEN_FALLBACK;
            }
          }}
        />
      </div>

      <div className="tarjeta-producto__cuerpo">
        {categoria && (
          <span className="tarjeta-producto__categoria">{categoria}</span>
        )}
        <h3 className="tarjeta-producto__titulo">
          {onVerDetalle ? (
            <button
              type="button"
              className="tarjeta-producto__titulo-btn"
              onClick={abrirDetalle}
            >
              {nombre}
            </button>
          ) : (
            nombre
          )}
        </h3>
        {descripcion && (
          <p className="tarjeta-producto__descripcion">{descripcion}</p>
        )}
        <p className="tarjeta-producto__precio">{precioFormateado}</p>
        <BadgeDisponibilidad disponible={disponible} stock={stockNum} />

        <div className="tarjeta-producto__acciones">
          <button
            type="button"
            onClick={handleAgregar}
            disabled={sinStock}
            className={`tarjeta-producto__boton ${
              sinStock
                ? "tarjeta-producto__boton--deshabilitado"
                : agregado
                ? "tarjeta-producto__boton--agregado"
                : ""
            }`}
          >
            {stockNum <= 0
              ? "Sin stock"
              : cantidadEnCarrito >= stockNum
              ? "Máximo en carrito"
              : agregado
              ? "¡Agregado!"
              : "Agregar al carrito"}
          </button>

          {onVerDetalle && (
            <button
              type="button"
              className="tarjeta-producto__detalle-btn"
              onClick={abrirDetalle}
            >
              Detalle
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

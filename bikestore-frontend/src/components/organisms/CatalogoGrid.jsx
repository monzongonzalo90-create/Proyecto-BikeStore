import React from "react";
import EstadoCatalogo from "../atoms/EstadoCatalogo";
import TarjetaProducto from "../molecules/TarjetaProducto";

export default function CatalogoGrid({
  productos = [],
  cargando = false,
  error = "",
  onReintentar,
}) {
  if (cargando) {
    return <EstadoCatalogo estado="cargando" />;
  }

  if (error) {
    return (
      <EstadoCatalogo
        estado="error"
        mensaje={error}
        onReintentar={onReintentar}
      />
    );
  }

  if (!productos.length) {
    return (
      <EstadoCatalogo
        estado="vacio"
        mensaje="No hay productos disponibles para mostrar en este momento."
      />
    );
  }

  return (
    <section className="catalogo-grid" aria-label="Catálogo de productos">
      {productos.map((item) => (
        <TarjetaProducto key={item.id_articulo} producto={item} />
      ))}
    </section>
  );
}
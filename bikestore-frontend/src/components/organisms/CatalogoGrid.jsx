import React from "react";
import EstadoCatalogo from "../atoms/EstadoCatalogo";
import TarjetaProducto from "../molecules/TarjetaProducto";

export default function CatalogoGrid({
  productos = [],
  cargando = false,
  error = "",
  onReintentar,
  mensajeVacio = "",
  onLimpiarFiltros = null,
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
      <div className="catalogo-vacio-wrapper">
        <EstadoCatalogo
          estado="vacio"
          mensaje={
            mensajeVacio ||
            "No hay productos disponibles para mostrar en este momento."
          }
        />
        {onLimpiarFiltros && (
          <button
            type="button"
            className="btn-reintentar"
            onClick={onLimpiarFiltros}
          >
            Ver todas las categorías
          </button>
        )}
      </div>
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

import React from "react";
export default function EstadoCatalogo({ estado, mensaje, onReintentar }) {
  if (estado === "cargando") {
    return (
      <div className="estado-catalogo" role="status" aria-live="polite">
        <p className="estado-catalogo__titulo">Cargando catálogo de productos...</p>
        <p className="estado-catalogo__texto">
          Estamos consultando las bicicletas y accesorios disponibles.
        </p>
      </div>
    );
  }

  if (estado === "error") {
    return (
      <div className="estado-catalogo estado-catalogo--error" role="alert">
        <p className="estado-catalogo__titulo">No fue posible cargar el catálogo</p>
        <p className="estado-catalogo__texto">
          {mensaje || "Ocurrió un inconveniente al obtener los productos."}
        </p>
        {onReintentar && (
          <button
            type="button"
            className="btn-reintentar"
            onClick={onReintentar}
          >
            Reintentar
          </button>
        )}
      </div>
    );
  }

  if (estado === "vacio") {
    return (
      <div className="estado-catalogo">
        <p className="estado-catalogo__titulo">No hay artículos disponibles</p>
        <p className="estado-catalogo__texto">
          {mensaje ||
            "En este momento no contamos con productos disponibles en el catálogo."}
        </p>
      </div>
    );
  }

  return null;
}
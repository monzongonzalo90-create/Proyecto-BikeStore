import React from "react";

export default function BadgeDisponibilidad({ disponible, stock }) {
  const estaDisponible = Boolean(disponible) && Number(stock) > 0;

  return (
    <span
      className={`badge-disponibilidad ${
        estaDisponible ? "badge--disponible" : "badge--agotado"
      }`}
    >
      {estaDisponible ? `Disponible (${stock})` : "Sin disponibilidad"}
    </span>
  );
}
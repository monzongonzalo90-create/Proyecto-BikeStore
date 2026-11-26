import React, { useEffect, useState, useCallback } from "react";
import CatalogoGrid from "../components/organisms/CatalogoGrid";
import "./Catalogo.css";

const API_URL = "http://localhost:4000/api/productos";

export default function Catalogo() {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargarCatalogo = useCallback(async () => {
    setCargando(true);
    setError("");

    try {
      const respuesta = await fetch(API_URL);

      if (!respuesta.ok) {
        throw new Error(`Error HTTP ${respuesta.status}`);
      }

      const data = await respuesta.json();
      const lista = Array.isArray(data)
        ? data
        : Array.isArray(data.productos)
        ? data.productos
        : [];

      const productosNormalizados = lista.map((item) => ({
        id: item.id ?? item.id_articulo,
        id_articulo: item.id ?? item.id_articulo,
        nombre: item.nombre,
        descripcion: item.descripcion ?? "",
        precio: Number(item.precio) || 0,
        stock: Number(item.stock) || 0,
        disponible: Number(item.stock) > 0,
        categoria: item.categoria ?? "General",
        imagen: item.imagen_url || "/images/default-bike.jpg",
        imagen_url: item.imagen_url || null,
        activo: item.activo,
      }));

      setProductos(productosNormalizados);
    } catch (err) {
      console.error("Error al cargar el catálogo desde la API:", err);
      setError("No se pudieron cargar los productos del catálogo.");
      setProductos([]);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarCatalogo();
  }, [cargarCatalogo]);

  return (
    <main className="catalogo-contenedor">
      <header className="catalogo-encabezado">
        <h1>Catálogo de Productos — BikeStore</h1>
        <p>Explora las bicicletas y accesorios disponibles en nuestra tienda.</p>
      </header>

      <CatalogoGrid
        productos={productos}
        cargando={cargando}
        error={error}
        onReintentar={cargarCatalogo}
      />
    </main>
  );
}
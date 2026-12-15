import React, { useEffect, useState, useCallback } from "react";
import clienteAxios from "../api/axios";
import CatalogoGrid from "../components/organisms/CatalogoGrid";
import "./Catalogo.css";

const IMAGEN_FALLBACK = "/images/bicicleta_montana.jpg";

export default function Catalogo() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState("todas");
  const [ordenPrecio, setOrdenPrecio] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargarCategorias = useCallback(async () => {
    try {
      const { data } = await clienteAxios.get("/categorias");
      const lista = Array.isArray(data?.categorias)
        ? data.categorias
        : Array.isArray(data?.data)
        ? data.data
        : [];
      setCategorias(lista);
    } catch (err) {
      console.error("Error al cargar categorías:", err);
      setCategorias([]);
    }
  }, []);

  const cargarCatalogo = useCallback(async () => {
    setCargando(true);
    setError("");

    try {
      const params = {};
      if (categoriaSeleccionada && categoriaSeleccionada !== "todas") {
        params.categoria = categoriaSeleccionada;
      }
      if (ordenPrecio) {
        params.orden = ordenPrecio;
      }

      const { data } = await clienteAxios.get("/productos", { params });
      const lista = Array.isArray(data?.productos)
        ? data.productos
        : Array.isArray(data)
        ? data
        : [];

      const productosNormalizados = lista.map((item) => {
        const idArticulo = item.id_articulo ?? item.id;
        const stockNum = Number(item.stock) || 0;
        const activoNum = item.activo === undefined ? 1 : Number(item.activo);

        return {
          id_articulo: idArticulo,
          id: idArticulo,
          id_categoria: item.id_categoria ?? null,
          nombre: item.nombre,
          descripcion: item.descripcion ?? "",
          precio: Number(item.precio) || 0,
          stock: stockNum,
          disponible: stockNum > 0 && activoNum === 1,
          categoria: item.categoria ?? "General",
          imagen: item.imagen_url || IMAGEN_FALLBACK,
          imagen_url: item.imagen_url || null,
          activo: activoNum,
        };
      });

      setProductos(productosNormalizados);
    } catch (err) {
      console.error("Error al cargar el catálogo desde la API:", err);
      setError(
        err.response?.data?.mensaje ||
          "No se pudieron cargar los productos del catálogo."
      );
      setProductos([]);
    } finally {
      setCargando(false);
    }
  }, [categoriaSeleccionada, ordenPrecio]);

  useEffect(() => {
    cargarCategorias();
  }, [cargarCategorias]);

  useEffect(() => {
    cargarCatalogo();
  }, [cargarCatalogo]);

  const limpiarFiltros = () => {
    setCategoriaSeleccionada("todas");
    setOrdenPrecio("");
  };

  const hayFiltroActivo =
    categoriaSeleccionada !== "todas" || ordenPrecio !== "";

  return (
    <main className="catalogo-contenedor">
      <header className="catalogo-encabezado">
        <h1>Catálogo de Productos — BikeStore</h1>
        <p>Explora las bicicletas y accesorios disponibles en nuestra tienda.</p>
      </header>

      <section className="catalogo-controles" aria-label="Filtros y ordenamiento">
        <div className="catalogo-filtro">
          <label htmlFor="filtro-categoria">Categoría:</label>
          <select
            id="filtro-categoria"
            value={categoriaSeleccionada}
            onChange={(e) => setCategoriaSeleccionada(e.target.value)}
          >
            <option value="todas">Todas las categorías</option>
            {categorias.map((cat) => (
              <option key={cat.id_categoria} value={String(cat.id_categoria)}>
                {cat.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="catalogo-filtro">
          <label htmlFor="orden-precio">Ordenar por precio:</label>
          <select
            id="orden-precio"
            value={ordenPrecio}
            onChange={(e) => setOrdenPrecio(e.target.value)}
          >
            <option value="">Destacados</option>
            <option value="precio_asc">Menor a mayor precio</option>
            <option value="precio_desc">Mayor a menor precio</option>
          </select>
        </div>

        {hayFiltroActivo && (
          <button
            type="button"
            className="btn-limpiar-filtros"
            onClick={limpiarFiltros}
          >
            Limpiar filtros
          </button>
        )}
      </section>

      <CatalogoGrid
        productos={productos}
        cargando={cargando}
        error={error}
        onReintentar={cargarCatalogo}
        mensajeVacio={
          categoriaSeleccionada !== "todas"
            ? "No hay artículos disponibles en la categoría seleccionada."
            : "No hay productos disponibles para mostrar en este momento."
        }
        onLimpiarFiltros={hayFiltroActivo ? limpiarFiltros : null}
      />
    </main>
  );
}

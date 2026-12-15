import React, { useEffect, useState } from 'react';
import clienteAxios from '../api/axios';
import TarjetaProducto from '../components/molecules/TarjetaProducto';

const IMAGEN_FALLBACK = '/images/bicicleta_montana.jpg';

export default function Inicio({
  onIrACatalogo,
  onSeleccionarCategoria,
  onVerDetalle,
}) {
  const [destacados, setDestacados] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;

    const cargarInicio = async () => {
      setCargando(true);
      try {
        const [resProd, resCat] = await Promise.allSettled([
          clienteAxios.get('/productos'),
          clienteAxios.get('/categorias'),
        ]);

        if (activo && resProd.status === 'fulfilled') {
          const lista = Array.isArray(resProd.value.data?.productos)
            ? resProd.value.data.productos
            : [];
          const normalizados = lista.slice(0, 4).map((item) => {
            const idArticulo = item.id_articulo ?? item.id;
            const stockNum = Number(item.stock) || 0;
            const activoNum = item.activo === undefined ? 1 : Number(item.activo);
            return {
              id_articulo: idArticulo,
              id: idArticulo,
              id_categoria: item.id_categoria ?? null,
              nombre: item.nombre,
              descripcion: item.descripcion ?? '',
              precio: Number(item.precio) || 0,
              stock: stockNum,
              disponible: stockNum > 0 && activoNum === 1,
              categoria: item.categoria ?? 'General',
              imagen: item.imagen_url || IMAGEN_FALLBACK,
              imagen_url: item.imagen_url || null,
              activo: activoNum,
            };
          });
          setDestacados(normalizados);
        }

        if (activo && resCat.status === 'fulfilled') {
          const cats = Array.isArray(resCat.value.data?.categorias)
            ? resCat.value.data.categorias
            : Array.isArray(resCat.value.data?.data)
            ? resCat.value.data.data
            : [];
          setCategorias(cats);
        }
      } finally {
        if (activo) setCargando(false);
      }
    };

    cargarInicio();
    return () => {
      activo = false;
    };
  }, []);

  return (
    <div className="bs-container">
      {/* Hero principal */}
      <section className="bs-hero">
        <div>
          <span className="bs-hero__eyebrow">TIENDA ESPECIALIZADA DE CICLISMO</span>
          <h1>Equipa cada ruta con bicicletas y accesorios de alto desempeño</h1>
          <p>
            Descubre modelos MTB, ruta, iluminación, cascos e indumentaria con
            disponibilidad en tiempo real y despacho a todo Colombia.
          </p>
          <div className="bs-hero__actions">
            <button
              type="button"
              className="bs-btn bs-btn--primary"
              onClick={onIrACatalogo}
            >
              Explorar catálogo
            </button>
            {categorias[0] && (
              <button
                type="button"
                className="bs-btn bs-btn--outline"
                onClick={() => onSeleccionarCategoria(String(categorias[0].id_categoria))}
              >
                Ver {categorias[0].nombre}
              </button>
            )}
          </div>
        </div>

        <div className="bs-hero__media">
          <img
            src="/images/biclicleta_ruta.jpg"
            alt="Bicicleta destacada BikeStore"
            onError={(e) => {
              if (!e.currentTarget.src.endsWith(IMAGEN_FALLBACK)) {
                e.currentTarget.src = IMAGEN_FALLBACK;
              }
            }}
          />
        </div>
      </section>

      {/* Beneficios de confianza */}
      <section className="bs-trust-grid" aria-label="Garantías BikeStore">
        <div className="bs-trust-card">
          <strong>Envíos a todo Colombia</strong>
          <span>Cobertura nacional con seguimiento desde la confirmación de tu pedido.</span>
        </div>
        <div className="bs-trust-card">
          <strong>Compra segura</strong>
          <span>Inventario validado en tiempo real y comprobante único por cada orden.</span>
        </div>
        <div className="bs-trust-card">
          <strong>Asesoría especializada</strong>
          <span>Selección curada para montaña, ruta y movilidad urbana.</span>
        </div>
      </section>

      {/* Categorías rápidas */}
      {categorias.length > 0 && (
        <section>
          <div className="bs-section-head">
            <h2>Explora por categoría</h2>
          </div>
          <div className="bs-category-pills">
            {categorias.map((cat) => (
              <button
                key={cat.id_categoria}
                type="button"
                className="bs-category-pill"
                onClick={() => onSeleccionarCategoria(String(cat.id_categoria))}
              >
                {cat.nombre}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Productos destacados */}
      <section>
        <div className="bs-section-head">
          <h2>Artículos destacados</h2>
          <button
            type="button"
            className="bs-btn bs-btn--outline bs-btn--sm"
            onClick={onIrACatalogo}
          >
            Ver todo el catálogo
          </button>
        </div>

        {cargando ? (
          <div className="estado-catalogo">Cargando artículos destacados...</div>
        ) : destacados.length === 0 ? (
          <div className="estado-catalogo">
            No hay artículos disponibles en este momento.
          </div>
        ) : (
          <div className="catalogo-grid">
            {destacados.map((item) => (
              <TarjetaProducto
                key={item.id_articulo}
                producto={item}
                onVerDetalle={onVerDetalle}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

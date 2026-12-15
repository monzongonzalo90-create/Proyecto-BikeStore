import React, { useContext, useEffect, useState } from 'react';
import clienteAxios from '../api/axios';
import BadgeDisponibilidad from '../components/atoms/BadgeDisponibilidad';
import { CartContext } from '../context/CartContext';

const IMAGEN_FALLBACK = '/images/bicicleta_montana.jpg';

export default function DetalleProducto({
  productoId,
  productoInicial = null,
  onVolverInicio,
  onVolverCatalogo,
  onIrACarrito,
}) {
  const { carrito, agregarAlCarrito } = useContext(CartContext);
  const [producto, setProducto] = useState(productoInicial);
  const [imagenActiva, setImagenActiva] = useState(
    productoInicial?.imagen_url || productoInicial?.imagen || IMAGEN_FALLBACK
  );
  const [cantidad, setCantidad] = useState(1);
  const [agregado, setAgregado] = useState(false);
  const [cargando, setCargando] = useState(!productoInicial);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!productoId) return;
    let activo = true;

    const cargarDetalle = async () => {
      if (!productoInicial) setCargando(true);
      setError('');
      try {
        const { data } = await clienteAxios.get(`/productos/${productoId}`);
        if (activo && data?.producto) {
          const item = data.producto;
          const idArt = item.id_articulo ?? item.id;
          const stockNum = Number(item.stock) || 0;
          const activoNum = item.activo === undefined ? 1 : Number(item.activo);
          const normalizado = {
            ...item,
            id_articulo: idArt,
            id: idArt,
            precio: Number(item.precio) || 0,
            stock: stockNum,
            disponible: stockNum > 0 && activoNum === 1,
            imagen: item.imagen_url || IMAGEN_FALLBACK,
          };
          setProducto(normalizado);
          setImagenActiva(normalizado.imagen_url || normalizado.imagen || IMAGEN_FALLBACK);
        }
      } catch (err) {
        if (activo && !productoInicial) {
          setError(
            err.response?.data?.mensaje ||
              'No fue posible cargar el detalle del artículo.'
          );
        }
      } finally {
        if (activo) setCargando(false);
      }
    };

    cargarDetalle();
    return () => {
      activo = false;
    };
  }, [productoId, productoInicial]);

  if (cargando) {
    return (
      <div className="bs-container">
        <div className="estado-catalogo">Cargando detalle del producto...</div>
      </div>
    );
  }

  if (error || !producto) {
    return (
      <div className="bs-container">
        <div className="estado-catalogo estado-catalogo--error">
          <p>{error || 'Artículo no encontrado.'}</p>
          <button
            type="button"
            className="bs-btn bs-btn--navy"
            onClick={onVolverCatalogo}
          >
            Volver al catálogo
          </button>
        </div>
      </div>
    );
  }

  const idArticulo = producto.id_articulo ?? producto.id;
  const stockNum = Number(producto.stock) || 0;
  const itemEnCarrito = carrito.find(
    (item) => (item.id_articulo ?? item.id) === idArticulo
  );
  const cantidadEnCarrito = itemEnCarrito ? itemEnCarrito.cantidad : 0;
  const cupoDisponible = Math.max(stockNum - cantidadEnCarrito, 0);
  const sinCupo = !producto.disponible || stockNum <= 0 || cupoDisponible <= 0;

  const imagenPrincipal = producto.imagen_url || producto.imagen || IMAGEN_FALLBACK;
  const miniaturas = Array.from(
    new Set([imagenPrincipal, IMAGEN_FALLBACK])
  );

  const precioFormateado = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Number(producto.precio) || 0);

  const handleAgregar = () => {
    if (sinCupo) return;
    const cantidadAAgregar = Math.min(Math.max(cantidad, 1), cupoDisponible);
    agregarAlCarrito(
      { ...producto, id: idArticulo, id_articulo: idArticulo, stock: stockNum },
      cantidadAAgregar
    );
    setCantidad(1);
    setAgregado(true);
    setTimeout(() => setAgregado(false), 1500);
  };

  return (
    <div className="bs-container">
      {/* Miga de pan */}
      <nav className="bs-breadcrumb" aria-label="Ruta de navegación">
        <button type="button" onClick={onVolverInicio}>
          Inicio
        </button>
        <span>/</span>
        <button type="button" onClick={onVolverCatalogo}>
          Catálogo
        </button>
        <span>/</span>
        <span>{producto.categoria || 'Artículo'}</span>
        <span>/</span>
        <strong>{producto.nombre}</strong>
      </nav>

      <section className="bs-detalle-layout">
        {/* Galería */}
        <div className="bs-detalle-galeria">
          <div className="bs-detalle-marco">
            <img
              src={imagenActiva || IMAGEN_FALLBACK}
              alt={producto.nombre}
              onError={(e) => {
                if (!e.currentTarget.src.endsWith(IMAGEN_FALLBACK)) {
                  e.currentTarget.src = IMAGEN_FALLBACK;
                }
              }}
            />
          </div>

          <div className="bs-detalle-thumbs">
            {miniaturas.map((thumb, idx) => (
              <button
                key={`${thumb}-${idx}`}
                type="button"
                className={`bs-detalle-thumb ${
                  imagenActiva === thumb ? 'bs-detalle-thumb--active' : ''
                }`}
                onClick={() => setImagenActiva(thumb)}
                aria-label={`Vista ${idx + 1} de ${producto.nombre}`}
              >
                <img src={thumb} alt={`${producto.nombre} miniatura ${idx + 1}`} />
              </button>
            ))}
          </div>
        </div>

        {/* Información y compra */}
        <div className="bs-detalle-info">
          <span className="bs-detalle-cat">{producto.categoria || 'General'}</span>
          <h1>{producto.nombre}</h1>
          <p className="bs-detalle-precio">{precioFormateado}</p>
          <BadgeDisponibilidad disponible={producto.disponible} stock={stockNum} />

          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            {producto.descripcion ||
              'Artículo seleccionado del catálogo oficial BikeStore con disponibilidad verificada.'}
          </p>

          <div className="bs-detalle-specs">
            <h3>Ficha técnica y respaldo</h3>
            <ul>
              <li>Código de referencia: #{idArticulo}</li>
              <li>Categoría: {producto.categoria || 'General'}</li>
              <li>Stock total en tienda: {stockNum} unidad(es)</li>
              {cantidadEnCarrito > 0 && (
                <li>Ya tienes {cantidadEnCarrito} unidad(es) en tu carrito</li>
              )}
              <li>Envíos a todo Colombia con seguimiento y compra segura</li>
            </ul>
          </div>

          <div className="bs-detalle-compra">
            <div className="bs-qty-box" aria-label="Selector de cantidad">
              <button
                type="button"
                disabled={sinCupo || cantidad <= 1}
                onClick={() => setCantidad((c) => Math.max(1, c - 1))}
              >
                -
              </button>
              <span>{sinCupo ? 0 : Math.min(cantidad, cupoDisponible)}</span>
              <button
                type="button"
                disabled={sinCupo || cantidad >= cupoDisponible}
                onClick={() => setCantidad((c) => Math.min(cupoDisponible, c + 1))}
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="bs-btn bs-btn--primary"
              disabled={sinCupo}
              onClick={handleAgregar}
            >
              {stockNum <= 0
                ? 'Sin stock'
                : cupoDisponible <= 0
                ? 'Máximo ya en carrito'
                : agregado
                ? '¡Agregado al carrito!'
                : 'Agregar al carrito'}
            </button>

            {onIrACarrito && cantidadEnCarrito > 0 && (
              <button
                type="button"
                className="bs-btn bs-btn--outline"
                onClick={onIrACarrito}
              >
                Ir al carrito ({cantidadEnCarrito})
              </button>
            )}
          </div>

          <div>
            <button
              type="button"
              className="bs-btn bs-btn--outline bs-btn--sm"
              onClick={onVolverCatalogo}
            >
              ← Volver al catálogo
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

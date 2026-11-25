import React, { useState, useEffect } from 'react';
import clienteAxios from '../api/axios';

const Catalogo = () => {
  const [productos, setProductos] = useState([]);
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('');
  const [ordenPrecio, setOrdenPrecio] = useState('');
  const [loading, setLoading] = useState(true);

  // Cargar productos desde el backend al montar el componente
  useEffect(() => {
    const obtenerProductos = async () => {
      try {
        const respuesta = await clienteAxios.get('/productos'); // Asegúrate que la ruta coincida con tu backend
        setProductos(respuesta.data);
        setLoading(false);
      } catch (error) {
        console.error("Error al cargar el catálogo:", error);
        setLoading(false);
      }
    };
    obtenerProductos();
  }, []);

  // Lógica de filtrado y ordenamiento
  const productosFiltrados = productos
    .filter(prod => categoriaSeleccionada ? prod.categoria_id == categoriaSeleccionada : true)
    .sort((a, b) => {
      if (ordenPrecio === 'asc') return a.precio - b.precio;
      if (ordenPrecio === 'desc') return b.precio - a.precio;
      return 0;
    });

  if (loading) return <div className="loading">Cargando catálogo de Bike Store...</div>;

  return (
    <div className="catalogo-container">
      <h1>Catálogo de Bicicletas y Accesorios</h1>

      {/* Controles de Filtros y Ordenamiento (RF-03, RF-04) */}
      <div className="filtros-bar">
        <select 
          value={categoriaSeleccionada} 
          onChange={(e) => setCategoriaSeleccionada(e.target.value)}
        >
          <option value="">Todas las categorías</option>
          <option value="1">Bicicletas Deportivas</option>
          <option value="2">Accesorios</option>
        </select>

        <select 
          value={ordenPrecio} 
          onChange={(e) => setOrdenPrecio(e.target.value)}
        >
          <option value="">Ordenar por precio</option>
          <option value="asc">Menor a Mayor Precio</option>
          <option value="desc">Mayor a Menor Precio</option>
        </select>
      </div>

      {/* Cuadrícula de Productos (RF-01, RF-02) */}
      <div className="productos-grid">
        {productosFiltrados.length > 0 ? (
          productosFiltrados.map(prod => (
            <div key={prod.id} className="producto-card">
              <img src={prod.imagen || 'https://via.placeholder.com/200'} alt={prod.nombre} />
              <h3>{prod.nombre}</h3>
              <p className="precio">${prod.precio}</p>
              <p className={`stock ${prod.stock > 0 ? 'disponible' : 'agotado'}`}>
                {prod.stock > 0 ? `Disponibles: ${prod.stock}` : 'Agotado'}
              </p>
              <button className="btn-comprar" disabled={prod.stock <= 0}>
                Agregar al Carrito
              </button>
            </div>
          ))
        ) : (
          <p className="no-results">No se encontraron productos disponibles.</p>
        )}
      </div>
    </div>
  );
};

export default Catalogo;
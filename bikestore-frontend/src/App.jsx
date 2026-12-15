import React, { useState, useContext } from 'react';
import { AuthProvider, AuthContext } from './context/AuthContext';
import { CartProvider, CartContext } from './context/CartContext';
import Inicio from './pages/Inicio';
import Catalogo from './pages/Catalogo';
import DetalleProducto from './pages/DetalleProducto';
import Carrito from './pages/Carrito';
import Checkout from './pages/Checkout';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';

function ContenidoApp() {
  const [vistaActual, setVistaActual] = useState('inicio');
  const [volverACheckout, setVolverACheckout] = useState(false);
  const [busquedaInput, setBusquedaInput] = useState('');
  const [busquedaCatalogo, setBusquedaCatalogo] = useState('');
  const [categoriaCatalogo, setCategoriaCatalogo] = useState('todas');
  const [productoDetalle, setProductoDetalle] = useState(null);

  const { user, logout } = useContext(AuthContext);
  const { totalItems } = useContext(CartContext);

  const irACatalogo = (categoria = 'todas', busqueda = busquedaCatalogo) => {
    setCategoriaCatalogo(categoria);
    setBusquedaCatalogo(busqueda);
    setVistaActual('catalogo');
  };

  const abrirDetalleProducto = (producto) => {
    setProductoDetalle(producto);
    setVistaActual('detalle');
  };

  const manejarBuscar = (e) => {
    e.preventDefault();
    setBusquedaCatalogo(busquedaInput.trim());
    setVistaActual('catalogo');
  };

  const manejarLoginExitoso = (usuario) => {
    if (volverACheckout) {
      setVolverACheckout(false);
      setVistaActual('checkout');
      return;
    }

    if (usuario?.rol === 'admin') {
      setVistaActual('admin');
    } else {
      setVistaActual('inicio');
    }
  };

  const manejarLogout = () => {
    logout();
    setVolverACheckout(false);
    setVistaActual('login');
  };

  return (
    <div className="bs-app-shell">
      {/* Franja superior de confianza */}
      <div className="bs-trust-bar">
        <div className="bs-trust-bar__inner">
          <span className="bs-trust-item">✓ Envíos a todo Colombia</span>
          <span className="bs-trust-item">✓ Compra segura</span>
          <span className="bs-trust-item">✓ Asesoría especializada</span>
        </div>
      </div>

      {/* Header principal */}
      <header className="bs-header">
        <div className="bs-header__inner">
          <button
            type="button"
            className="bs-brand"
            onClick={() => setVistaActual('inicio')}
          >
            <span className="bs-brand__icon" aria-hidden="true">
              B
            </span>
            <span>BIKESTORE</span>
          </button>

          <nav className="bs-nav" aria-label="Navegación principal">
            <button
              type="button"
              className={`bs-nav__btn ${vistaActual === 'inicio' ? 'bs-nav__btn--active' : ''}`}
              onClick={() => setVistaActual('inicio')}
            >
              Inicio
            </button>
            <button
              type="button"
              className={`bs-nav__btn ${
                vistaActual === 'catalogo' || vistaActual === 'detalle'
                  ? 'bs-nav__btn--active'
                  : ''
              }`}
              onClick={() => irACatalogo('todas', '')}
            >
              Catálogo
            </button>
            {user?.rol === 'admin' && (
              <button
                type="button"
                className={`bs-nav__btn ${vistaActual === 'admin' ? 'bs-nav__btn--active' : ''}`}
                onClick={() => setVistaActual('admin')}
              >
                Panel Admin
              </button>
            )}
          </nav>

          <form className="bs-search" onSubmit={manejarBuscar} role="search">
            <input
              type="search"
              value={busquedaInput}
              onChange={(e) => setBusquedaInput(e.target.value)}
              placeholder="Buscar bicicletas, cascos, luces..."
              aria-label="Buscar en catálogo"
            />
            <button type="submit">Buscar</button>
          </form>

          <div className="bs-header__actions">
            <button
              type="button"
              className="bs-cart-pill"
              onClick={() => setVistaActual('carrito')}
            >
              <span>Carrito</span>
              <span className="bs-cart-pill__count">{totalItems}</span>
            </button>

            {!user ? (
              <>
                <button
                  type="button"
                  className="bs-btn bs-btn--outline bs-btn--sm"
                  onClick={() => {
                    setVolverACheckout(false);
                    setVistaActual('login');
                  }}
                >
                  Mi cuenta
                </button>
                <button
                  type="button"
                  className="bs-btn bs-btn--primary bs-btn--sm"
                  onClick={() => setVistaActual('registro')}
                >
                  Registrarse
                </button>
              </>
            ) : (
              <>
                <span className="bs-user-chip">
                  {user.nombre} · {user.rol}
                </span>
                <button
                  type="button"
                  className="bs-btn bs-btn--outline bs-btn--sm"
                  onClick={manejarLogout}
                >
                  Cerrar sesión
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Vistas de la tienda */}
      <main className="bs-main">
        {vistaActual === 'inicio' && (
          <Inicio
            onIrACatalogo={() => irACatalogo('todas', '')}
            onSeleccionarCategoria={(catId) => irACatalogo(catId, '')}
            onVerDetalle={abrirDetalleProducto}
          />
        )}

        {vistaActual === 'catalogo' && (
          <Catalogo
            categoriaInicial={categoriaCatalogo}
            busquedaInicial={busquedaCatalogo}
            onCategoriaChange={setCategoriaCatalogo}
            onBusquedaChange={(texto) => {
              setBusquedaCatalogo(texto);
              setBusquedaInput(texto);
            }}
            onVerDetalle={abrirDetalleProducto}
          />
        )}

        {vistaActual === 'detalle' && (
          <DetalleProducto
            productoId={productoDetalle?.id_articulo ?? productoDetalle?.id}
            productoInicial={productoDetalle}
            onVolverInicio={() => setVistaActual('inicio')}
            onVolverCatalogo={() => setVistaActual('catalogo')}
            onIrACarrito={() => setVistaActual('carrito')}
          />
        )}

        {vistaActual === 'carrito' && (
          <Carrito
            onIrACheckout={() => setVistaActual('checkout')}
            onIrACatalogo={() => irACatalogo('todas', '')}
          />
        )}

        {vistaActual === 'checkout' && (
          <Checkout
            onVolverAlCarrito={() => setVistaActual('carrito')}
            onIrALogin={() => {
              setVolverACheckout(true);
              setVistaActual('login');
            }}
            onIrACatalogo={() => irACatalogo('todas', '')}
          />
        )}

        {vistaActual === 'login' && (
          <Login
            onLoginSuccess={manejarLoginExitoso}
            onIrARegistro={() => setVistaActual('registro')}
            onIrAInicio={() => setVistaActual('inicio')}
          />
        )}

        {vistaActual === 'registro' && (
          <Register
            onIrALogin={() => setVistaActual('login')}
            onIrAInicio={() => setVistaActual('inicio')}
          />
        )}

        {vistaActual === 'admin' &&
          (user?.rol === 'admin' ? (
            <AdminDashboard />
          ) : (
            <div className="bs-container">
              <div className="estado-catalogo estado-catalogo--error">
                Acceso denegado: esta sección es exclusiva para administradores.
              </div>
            </div>
          ))}
      </main>

      {/* Footer consistente */}
      <footer className="bs-footer">
        <div className="bs-footer__inner">
          <div>
            <div className="bs-footer__brand">BIKESTORE</div>
            <span>Proyecto Didáctico BikeStore — ADSO SENA · Envíos a todo Colombia</span>
          </div>
          <div className="bs-footer__links">
            <button type="button" onClick={() => setVistaActual('inicio')}>
              Inicio
            </button>
            <button type="button" onClick={() => irACatalogo('todas', '')}>
              Catálogo
            </button>
            <button type="button" onClick={() => setVistaActual('carrito')}>
              Carrito ({totalItems})
            </button>
            {!user && (
              <button type="button" onClick={() => setVistaActual('login')}>
                Mi cuenta
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <ContenidoApp />
      </CartProvider>
    </AuthProvider>
  );
}

export default App;

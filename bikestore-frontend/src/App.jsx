import React, { useState, useContext } from 'react';
import { AuthProvider, AuthContext } from './context/AuthContext';
import { CartProvider, CartContext } from './context/CartContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Catalogo from './pages/Catalogo';
import Carrito from './pages/Carrito';
import AdminDashboard from './pages/AdminDashboard';

function ContenidoApp() {
  const [vistaActual, setVistaActual] = useState('catalogo');
  const { user, logout } = useContext(AuthContext);
  const { totalItems } = useContext(CartContext);

  const manejarLoginExitoso = (usuario) => {
    if (usuario?.rol === 'admin') {
      setVistaActual('admin');
    } else {
      setVistaActual('catalogo');
    }
  };

  const manejarLogout = () => {
    logout();
    setVistaActual('login');
  };

  return (
    <div className="App">
      <nav
        style={{
          padding: '10px 20px',
          background: '#2c3e50',
          color: '#fff',
          display: 'flex',
          gap: '15px',
          alignItems: 'center',
        }}
      >
        <strong style={{ fontSize: '18px' }}>BikeStore</strong>
        <button onClick={() => setVistaActual('catalogo')}>Catálogo</button>
        <button onClick={() => setVistaActual('carrito')}>
          Ver Carrito ({totalItems})
        </button>

        {user?.rol === 'admin' && (
          <button onClick={() => setVistaActual('admin')}>Panel Admin</button>
        )}

        {!user ? (
          <>
            <button onClick={() => setVistaActual('login')}>Iniciar Sesión</button>
            <button onClick={() => setVistaActual('registro')}>Registrarse</button>
          </>
        ) : (
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px', alignItems: 'center' }}>
            <span>
              {user.nombre} ({user.rol})
            </span>
            <button onClick={manejarLogout}>Cerrar Sesión</button>
          </div>
        )}
      </nav>

      <main style={{ padding: '20px' }}>
        {vistaActual === 'catalogo' && <Catalogo />}
        {vistaActual === 'carrito' && (
          <Carrito onIrACheckout={() => alert('Próximo paso: Checkout')} />
        )}
        {vistaActual === 'login' && (
          <Login
            onLoginSuccess={manejarLoginExitoso}
            onIrARegistro={() => setVistaActual('registro')}
          />
        )}
        {vistaActual === 'registro' && (
          <Register onIrALogin={() => setVistaActual('login')} />
        )}
        {vistaActual === 'admin' && (
          user?.rol === 'admin' ? (
            <AdminDashboard />
          ) : (
            <p>Acceso denegado: esta sección es exclusiva para administradores.</p>
          )
        )}
      </main>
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

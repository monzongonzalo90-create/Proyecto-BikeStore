import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import './Login.css';

const Register = ({ onIrALogin, onIrAInicio }) => {
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const { registrar } = useContext(AuthContext);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    setCargando(true);

    const resultado = await registrar({ nombre, correo, password });
    setCargando(false);

    if (!resultado.success) {
      setError(resultado.message);
      return;
    }

    setMensaje(resultado.message);
    setNombre('');
    setCorreo('');
    setPassword('');
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-card__header">
          <span className="login-card__eyebrow">BIKESTORE · NUEVA CUENTA</span>
          <h2>Crear Cuenta</h2>
          <p className="login-card__sub">
            Regístrate como cliente para realizar tus compras en línea.
          </p>
        </div>

        {mensaje && <div className="alert-success">{mensaje}</div>}
        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="registro-nombre">Nombre Completo</label>
            <input
              id="registro-nombre"
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
              placeholder="Ej. Laura Gómez"
            />
          </div>

          <div className="form-group">
            <label htmlFor="registro-correo">Correo Electrónico</label>
            <input
              id="registro-correo"
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              required
              placeholder="correo@ejemplo.com"
            />
          </div>

          <div className="form-group">
            <label htmlFor="registro-password">Contraseña</label>
            <input
              id="registro-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="Mínimo 6 caracteres"
            />
          </div>

          <button type="submit" className="btn-submit" disabled={cargando}>
            {cargando ? 'Registrando...' : 'Crear cuenta'}
          </button>
        </form>

        <div className="login-links">
          {onIrALogin && (
            <p>
              ¿Ya tienes cuenta?{' '}
              <button type="button" className="btn-link" onClick={onIrALogin}>
                Iniciar Sesión
              </button>
            </p>
          )}
          {onIrAInicio && (
            <button
              type="button"
              className="btn-link btn-link--muted"
              onClick={onIrAInicio}
            >
              ← Volver al inicio de la tienda
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Register;

import React, { useState } from 'react';
import clienteAxios from '../api/axios';
import './Login.css';

const Register = ({ onIrALogin }) => {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    setCargando(true);

    try {
      const respuesta = await clienteAxios.post('/auth/register', {
        nombre,
        email,
        password,
      });
      setMensaje(respuesta.data?.mensaje || '¡Usuario registrado con éxito!');
      setNombre('');
      setEmail('');
      setPassword('');
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          'No se pudo completar el registro.'
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h2>Bike Store - Registro de Usuario</h2>

        {mensaje && <div className="alert-success">{mensaje}</div>}
        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Nombre Completo:</label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
              placeholder="Ej. Laura Gómez"
            />
          </div>

          <div className="form-group">
            <label>Correo Electrónico:</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="correo@ejemplo.com"
            />
          </div>

          <div className="form-group">
            <label>Contraseña:</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="********"
            />
          </div>

          <button type="submit" className="btn-submit" disabled={cargando}>
            {cargando ? 'Registrando...' : 'Registrarse'}
          </button>
        </form>

        {onIrALogin && (
          <p style={{ marginTop: '12px' }}>
            ¿Ya tienes cuenta?{' '}
            <button type="button" onClick={onIrALogin}>
              Iniciar Sesión
            </button>
          </p>
        )}
      </div>
    </div>
  );
};

export default Register;
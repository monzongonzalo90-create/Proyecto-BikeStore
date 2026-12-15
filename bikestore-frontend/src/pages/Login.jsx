import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import './Login.css';

const Login = ({ onLoginSuccess, onIrARegistro }) => {
  const [modo, setModo] = useState('login'); // 'login' | 'recuperar'
  const [pasoRecuperacion, setPasoRecuperacion] = useState(1); // 1: solicitar, 2: restablecer
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const { login, recuperarPassword, restablecerPassword } = useContext(AuthContext);

  const cambiarModo = (nuevoModo) => {
    setModo(nuevoModo);
    setPasoRecuperacion(1);
    setError('');
    setMensaje('');
    setPassword('');
    setResetToken('');
    setNuevaPassword('');
    setConfirmarPassword('');
  };

  const handleSubmitLogin = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    setCargando(true);

    const resultado = await login(correo, password);
    setCargando(false);

    if (!resultado.success) {
      setError(resultado.message);
    } else if (onLoginSuccess) {
      onLoginSuccess(resultado.usuario);
    }
  };

  const handleSolicitarRecuperacion = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    setCargando(true);

    const resultado = await recuperarPassword(correo);
    setCargando(false);

    if (!resultado.success) {
      setError(resultado.message);
      return;
    }

    setResetToken(resultado.resetToken);
    setMensaje(resultado.message);
    setPasoRecuperacion(2);
  };

  const handleRestablecerPassword = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');

    if (nuevaPassword !== confirmarPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setCargando(true);
    const resultado = await restablecerPassword({
      token: resetToken,
      nuevaPassword,
    });
    setCargando(false);

    if (!resultado.success) {
      setError(resultado.message);
      return;
    }

    setMensaje(resultado.message);
    setModo('login');
    setPasoRecuperacion(1);
    setPassword('');
    setResetToken('');
    setNuevaPassword('');
    setConfirmarPassword('');
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h2>
          {modo === 'login'
            ? 'Bike Store - Iniciar Sesión'
            : 'Bike Store - Recuperar Contraseña'}
        </h2>

        {mensaje && <div className="alert-success">{mensaje}</div>}
        {error && <div className="alert-error">{error}</div>}

        {modo === 'login' ? (
          <>
            <form onSubmit={handleSubmitLogin}>
              <div className="form-group">
                <label htmlFor="login-correo">Correo Electrónico:</label>
                <input
                  id="login-correo"
                  type="email"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  required
                  placeholder="correo@ejemplo.com"
                />
              </div>

              <div className="form-group">
                <label htmlFor="login-password">Contraseña:</label>
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="********"
                />
              </div>

              <button type="submit" className="btn-submit" disabled={cargando}>
                {cargando ? 'Ingresando...' : 'Ingresar'}
              </button>
            </form>

            <div className="login-links">
              <button
                type="button"
                className="btn-link"
                onClick={() => cambiarModo('recuperar')}
              >
                ¿Olvidaste tu contraseña?
              </button>

              {onIrARegistro && (
                <p>
                  ¿No tienes cuenta?{' '}
                  <button
                    type="button"
                    className="btn-link"
                    onClick={onIrARegistro}
                  >
                    Regístrate aquí
                  </button>
                </p>
              )}
            </div>
          </>
        ) : pasoRecuperacion === 1 ? (
          <>
            <form onSubmit={handleSolicitarRecuperacion}>
              <div className="form-group">
                <label htmlFor="recuperar-correo">Correo registrado:</label>
                <input
                  id="recuperar-correo"
                  type="email"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  required
                  placeholder="correo@ejemplo.com"
                />
              </div>

              <button type="submit" className="btn-submit" disabled={cargando}>
                {cargando ? 'Generando código...' : 'Generar código de recuperación'}
              </button>
            </form>

            <div className="login-links">
              <button
                type="button"
                className="btn-link"
                onClick={() => cambiarModo('login')}
              >
                Volver a iniciar sesión
              </button>
            </div>
          </>
        ) : (
          <>
            <form onSubmit={handleRestablecerPassword}>
              <div className="form-group">
                <label htmlFor="recuperar-token">Código de recuperación:</label>
                <input
                  id="recuperar-token"
                  type="text"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  required
                  placeholder="Pega el código de recuperación"
                />
              </div>

              <div className="form-group">
                <label htmlFor="nueva-password">Nueva Contraseña:</label>
                <input
                  id="nueva-password"
                  type="password"
                  value={nuevaPassword}
                  onChange={(e) => setNuevaPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Mínimo 6 caracteres"
                />
              </div>

              <div className="form-group">
                <label htmlFor="confirmar-password">Confirmar Contraseña:</label>
                <input
                  id="confirmar-password"
                  type="password"
                  value={confirmarPassword}
                  onChange={(e) => setConfirmarPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Repite tu nueva contraseña"
                />
              </div>

              <button type="submit" className="btn-submit" disabled={cargando}>
                {cargando ? 'Actualizando...' : 'Restablecer Contraseña'}
              </button>
            </form>

            <div className="login-links">
              <button
                type="button"
                className="btn-link"
                onClick={() => cambiarModo('login')}
              >
                Volver a iniciar sesión
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Login;

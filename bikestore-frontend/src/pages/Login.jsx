import React, { useState, useContext } from 'react';
import { AuthContext } from "../context/AuthContext";
import './Login.css'; // Opcional para tus estilos personalizados

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useContext(AuthContext);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const resultado = await login(email, password);
    if (!resultado.success) {
      setError(resultado.message);
    } else {
      // Redirección exitosa o actualización de estado global
      alert('¡Inicio de sesión exitoso!');
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h2>Bike Store - Iniciar Sesión</h2>
        {error && <div className="alert-error">{error}</div>}
        
        <form onSubmit={handleSubmit}>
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
              placeholder="********"
            />
          </div>

          <button type="submit" className="btn-submit">Ingresar</button>
        </form>
      </div>
    </div>
  );
};

export default Login;
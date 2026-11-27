import React, { createContext, useState, useEffect } from 'react';
import clienteAxios from '../api/axios';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('usuario');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(false);
  }, [token]);

  const login = async (email, password) => {
    try {
      const response = await clienteAxios.post('/auth/login', { email, password });
      const { token: nuevoToken, usuario } = response.data;

      localStorage.setItem('token', nuevoToken);
      localStorage.setItem('usuario', JSON.stringify(usuario));
      setToken(nuevoToken);
      setUser(usuario);

      return { success: true, usuario };
    } catch (error) {
      const mensajeError =
        error.response?.data?.error ||
        error.response?.data?.message ||
        'Error al conectar con el servidor';
      console.error('Error en el login:', mensajeError);
      return {
        success: false,
        message: mensajeError,
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
import React, { createContext, useState, useEffect } from 'react';
import clienteAxios from '../api/axios';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Verificar si hay token almacenado al recargar la página
    if (token) {
      // Opcional: Validar token con el backend si dispones de un endpoint /perfil o /verify
      setLoading(false);
    } else {
      setLoading(false);
    }
  }, [token]);

  // Función de inicio de sesión
  const login = async (email, password) => {
    try {
      const response = await clienteAxios.post('/auth/login', { email, password });
      const { token, usuario } = response.data;
      
      localStorage.setItem('token', token);
      setToken(token);
      setUser(usuario);
      return { success: true };
    } catch (error) {
      console.error("Error en el login:", error.response?.data?.message || error.message);
      return { 
        success: false, 
        message: error.response?.data?.message || "Error al conectar con el servidor" 
      };
    }
  };

  // Función de cierre de sesión
  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
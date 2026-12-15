import React, { createContext, useState, useEffect } from 'react';
import clienteAxios from '../api/axios';

export const AuthContext = createContext();

const obtenerMensajeError = (error, fallback) =>
  error.response?.data?.mensaje ||
  error.response?.data?.message ||
  error.response?.data?.error ||
  fallback;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('usuario');
    if (!savedUser) return null;
    try {
      return JSON.parse(savedUser);
    } catch {
      localStorage.removeItem('usuario');
      return null;
    }
  });
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(false);
  }, [token]);

  const login = async (correo, password) => {
    try {
      const response = await clienteAxios.post('/auth/login', { correo, password });
      const { token: nuevoToken, usuario } = response.data;

      localStorage.setItem('token', nuevoToken);
      localStorage.setItem('usuario', JSON.stringify(usuario));
      setToken(nuevoToken);
      setUser(usuario);

      return { success: true, usuario };
    } catch (error) {
      const mensajeError = obtenerMensajeError(error, 'Error al conectar con el servidor');
      console.error('Error en el login:', mensajeError);
      return {
        success: false,
        message: mensajeError,
      };
    }
  };

  const registrar = async ({ nombre, correo, password }) => {
    try {
      const response = await clienteAxios.post('/auth/register', {
        nombre,
        correo,
        password,
      });
      return {
        success: true,
        message: response.data?.mensaje || '¡Usuario registrado con éxito!',
      };
    } catch (error) {
      return {
        success: false,
        message: obtenerMensajeError(error, 'No se pudo completar el registro.'),
      };
    }
  };

  const recuperarPassword = async (correo) => {
    try {
      const response = await clienteAxios.post('/auth/recuperar-password', { correo });
      return {
        success: true,
        message: response.data?.mensaje || 'Código de recuperación enviado.',
        notaFallback: response.data?.notaFallback || '',
        verificationToken: response.data?.verificationToken || '',
        enviadoPorCorreo: Boolean(response.data?.enviadoPorCorreo),
        modoFallback: Boolean(response.data?.modoFallback),
      };
    } catch (error) {
      return {
        success: false,
        message: obtenerMensajeError(error, 'No se pudo iniciar la recuperación de contraseña.'),
      };
    }
  };

  const restablecerPassword = async ({ verificationToken, codigo, nuevaPassword }) => {
    try {
      const response = await clienteAxios.post('/auth/restablecer-password', {
        verificationToken,
        codigo,
        nuevaPassword,
      });
      return {
        success: true,
        message: response.data?.mensaje || 'Contraseña actualizada correctamente.',
      };
    } catch (error) {
      return {
        success: false,
        message: obtenerMensajeError(error, 'No se pudo restablecer la contraseña.'),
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
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        registrar,
        recuperarPassword,
        restablecerPassword,
        logout,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

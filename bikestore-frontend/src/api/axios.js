import axios from 'axios';

const clienteAxios = axios.create({
  baseURL: 'http://localhost:4000/api', // Conexión con Express
  headers: {
    'Content-Type': 'application/json'
  }
});

// Interceptor para inyectar el Token JWT en las peticiones que lo requieran
clienteAxios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export default clienteAxios;
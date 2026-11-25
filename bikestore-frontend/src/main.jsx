import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';

// Renderizamos la aplicación principal dentro del div con id "root" que está en el index.html
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
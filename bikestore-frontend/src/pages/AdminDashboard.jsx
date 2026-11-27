import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const AdminDashboard = () => {
  const { user } = useContext(AuthContext);

  return (
    <div style={{ padding: '20px' }}>
      <h2>Panel de Administración - BikeStore</h2>
      <p>
        Bienvenido, <strong>{user?.nombre || 'Administrador'}</strong> (Rol:{' '}
        <strong>{user?.rol || 'admin'}</strong>).
      </p>
      <p>Desde aquí puedes gestionar los productos y usuarios del sistema.</p>
    </div>
  );
};

export default AdminDashboard;
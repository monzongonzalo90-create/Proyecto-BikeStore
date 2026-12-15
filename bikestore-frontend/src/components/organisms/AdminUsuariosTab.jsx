import React, { useCallback, useContext, useEffect, useState } from 'react';
import clienteAxios from '../../api/axios';
import { AuthContext } from '../../context/AuthContext';

export default function AdminUsuariosTab() {
  const { user: usuarioActual } = useContext(AuthContext);
  const [usuarios, setUsuarios] = useState([]);
  const [buscar, setBuscar] = useState('');
  const [rolFiltro, setRolFiltro] = useState('');
  const [activoFiltro, setActivoFiltro] = useState('todos');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const cargarUsuarios = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const params = {};
      if (buscar.trim()) params.buscar = buscar.trim();
      if (rolFiltro) params.rol = rolFiltro;
      if (activoFiltro !== 'todos') params.activo = activoFiltro;

      const { data } = await clienteAxios.get('/usuarios', { params });
      setUsuarios(Array.isArray(data?.usuarios) ? data.usuarios : []);
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
          'No se pudo cargar el listado de usuarios.'
      );
      setUsuarios([]);
    } finally {
      setCargando(false);
    }
  }, [buscar, rolFiltro, activoFiltro]);

  useEffect(() => {
    cargarUsuarios();
  }, [cargarUsuarios]);

  const handleCambiarRol = async (usuario, nuevoRol) => {
    setError('');
    setMensaje('');
    try {
      const { data } = await clienteAxios.patch(
        `/usuarios/${usuario.id_usuario}/rol`,
        { rol: nuevoRol }
      );
      setMensaje(data?.mensaje || 'Rol actualizado.');
      await cargarUsuarios();
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
          'No se pudo cambiar el rol del usuario.'
      );
    }
  };

  const handleCambiarEstado = async (usuario) => {
    setError('');
    setMensaje('');
    const nuevoActivo = Number(usuario.activo) === 1 ? 0 : 1;

    try {
      const { data } = await clienteAxios.patch(
        `/usuarios/${usuario.id_usuario}/estado`,
        { activo: nuevoActivo }
      );
      setMensaje(data?.mensaje || 'Estado actualizado.');
      await cargarUsuarios();
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
          'No se pudo actualizar el estado del usuario.'
      );
    }
  };

  const handleEliminar = async (usuario) => {
    const confirmado = window.confirm(
      `¿Seguro que deseas eliminar la cuenta de "${usuario.nombre}" (${usuario.correo})?`
    );
    if (!confirmado) return;

    setError('');
    setMensaje('');

    try {
      const { data } = await clienteAxios.delete(`/usuarios/${usuario.id_usuario}`);
      setMensaje(data?.mensaje || 'Usuario eliminado.');
      await cargarUsuarios();
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
          'No se pudo eliminar la cuenta.'
      );
    }
  };

  const miId = Number(usuarioActual?.id_usuario ?? usuarioActual?.id);

  return (
    <div className="admin-seccion">
      <section className="admin-card">
        <h3>Gestión de Usuarios ({usuarios.length})</h3>

        {mensaje && <div className="admin-alerta admin-alerta--exito">{mensaje}</div>}
        {error && <div className="admin-alerta admin-alerta--error">{error}</div>}

        <div className="admin-filtros">
          <div className="admin-campo">
            <label htmlFor="usr-buscar">Buscar por nombre o correo:</label>
            <input
              id="usr-buscar"
              type="text"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              placeholder="Ej. Laura o @bikestore.local"
            />
          </div>

          <div className="admin-campo">
            <label htmlFor="usr-rol">Filtrar por rol:</label>
            <select
              id="usr-rol"
              value={rolFiltro}
              onChange={(e) => setRolFiltro(e.target.value)}
            >
              <option value="">Todos los roles</option>
              <option value="admin">Administrador (admin)</option>
              <option value="cliente">Cliente (cliente)</option>
            </select>
          </div>

          <div className="admin-campo">
            <label htmlFor="usr-estado">Filtrar por estado:</label>
            <select
              id="usr-estado"
              value={activoFiltro}
              onChange={(e) => setActivoFiltro(e.target.value)}
            >
              <option value="todos">Todos</option>
              <option value="1">Activos</option>
              <option value="0">Inactivos</option>
            </select>
          </div>
        </div>

        {cargando ? (
          <p>Cargando usuarios...</p>
        ) : usuarios.length === 0 ? (
          <p>No se encontraron usuarios con los criterios indicados.</p>
        ) : (
          <div className="admin-tabla-wrapper">
            <table className="admin-tabla">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => {
                  const activo = Number(u.activo) === 1;
                  const esMiCuenta = Number(u.id_usuario) === miId;

                  return (
                    <tr key={u.id_usuario}>
                      <td>#{u.id_usuario}</td>
                      <td>
                        <strong>{u.nombre}</strong>
                        {esMiCuenta && (
                          <span className="admin-subtexto" style={{ marginLeft: '6px' }}>
                            (Tu sesión)
                          </span>
                        )}
                      </td>
                      <td>{u.correo}</td>
                      <td>
                        <select
                          aria-label={`Rol de ${u.nombre}`}
                          value={u.rol}
                          disabled={esMiCuenta}
                          onChange={(e) => handleCambiarRol(u, e.target.value)}
                        >
                          <option value="cliente">cliente</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td>
                        <span
                          className={`admin-badge ${
                            activo ? 'admin-badge--activo' : 'admin-badge--inactivo'
                          }`}
                        >
                          {activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td>
                        <div className="admin-acciones-celda">
                          <button
                            type="button"
                            disabled={esMiCuenta}
                            className={`admin-btn admin-btn--chico ${
                              activo ? 'admin-btn--secundario' : 'admin-btn--exito'
                            }`}
                            onClick={() => handleCambiarEstado(u)}
                          >
                            {activo ? 'Desactivar' : 'Activar'}
                          </button>
                          <button
                            type="button"
                            disabled={esMiCuenta}
                            className="admin-btn admin-btn--chico admin-btn--peligro"
                            onClick={() => handleEliminar(u)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import './Dashboard.css';

function DashboardAdmin() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  // Estado para saber qué usuario se está editando (almacena el ID)
  const [editingId, setEditingId] = useState(null); 
  // Estado para almacenar los datos temporales mientras se edita
  const [editFormData, setEditFormData] = useState({}); 

  // --- Lógica de Verificación y Carga (Mantenida) ---
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) {
      navigate("/");
      return; // Detener si no hay usuario
    }
    
    // Función para obtener usuarios y verificar admin
    const fetchData = async () => {
      // 1. Verificar Admin
      const google_id = user.google_id;
      try {
        const adminCheck = await axios.get(`http://localhost:5000/api/check-admin?google_id=${google_id}`);
        if (!adminCheck.data.isAdmin) {
          navigate("/dashboard");
          return; // Detener si no es admin
        }
      } catch (error) {
        console.error("Error al verificar el rol:", error);
        // Opcional: Redirigir o mostrar un error si falla la verificación
      }

      // 2. Obtener lista de usuarios
      try {
        const usersResponse = await axios.get("http://localhost:5000/api/users");
        setUsers(usersResponse.data);
      } catch (error) {
        console.error("Error al obtener usuarios:", error);
      }
    };
    fetchData();
  }, [navigate]);

  // --- Lógica de Edición Mejorada ---

  // 1. Manejar el click en "Editar"
  const handleEditClick = (user) => {
    setEditingId(user.id); // Establece el ID del usuario a editar
    // Inicializa el formulario temporal con los datos actuales del usuario
    setEditFormData({
      name: user.name,
      email: user.email,
      picture_url: user.picture_url,
    });
  };

  // 2. Manejar los cambios en los campos del formulario
  const handleEditFormChange = (event) => {
    const { name, value } = event.target;
    setEditFormData({
      ...editFormData,
      [name]: value, // Actualiza la propiedad específica (name, email o picture_url)
    });
  };

  // 3. Manejar el click en "Guardar" (Sustituye a `handleUpdate`)
  const handleSaveClick = (id) => {
    // Aquí puedes añadir validaciones si es necesario
    const updatedUser = editFormData;

    axios
      .put(`http://localhost:5000/api/users/${id}`, updatedUser)
      .then((response) => {
        alert("Usuario actualizado correctamente");
        // Actualiza la lista de usuarios con los nuevos datos
        setUsers(users.map(user => user.id === id ? { ...user, ...updatedUser } : user));
        setEditingId(null); // Sale del modo edición
        setEditFormData({}); // Limpia los datos temporales
      })
      .catch((error) => {
        console.error("Error al actualizar usuario:", error);
        alert("Error al actualizar usuario");
      });
  };

  // 4. Manejar el click en "Cancelar"
  const handleCancelClick = () => {
    setEditingId(null); // Sale del modo edición
    setEditFormData({}); // Limpia los datos temporales
  };
  
  // --- Lógica de Eliminación (Mantenida) ---
  const handleDelete = (id) => {
    if (!window.confirm("¿Estás seguro de que quieres eliminar a este usuario?")) return;
    axios
      .delete(`http://localhost:5000/api/users/${id}`)
      .then(() => {
        setUsers(users.filter(user => user.id !== id));
        alert("Usuario eliminado correctamente");
      })
      .catch((error) => {
        console.error("Error al eliminar usuario:", error);
        alert("Error al eliminar usuario");
      });
  };

  // --- Otras Funciones (Mantenidas) ---
  const handleRedirectToDashboard = () => {
    navigate("/dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    navigate("/");
  };

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(search.toLowerCase()) ||
    user.email.toLowerCase().includes(search.toLowerCase())
  );

  // --- Renderizado con Edición Condicional ---

  return (
    <div className="dashboard-admin">
      <header className="admin-header">
        <h1>Admin Panel 🛠️</h1>
        <div className="header-actions">
          <button onClick={handleRedirectToDashboard} className="btn-secondary">Ir al Dashboard</button>
          <button onClick={handleLogout} className="btn-primary">Cerrar sesión</button>
        </div>
      </header>

      <div className="search-container">
        <input
          type="text"
          placeholder="Buscar por nombre o correo..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
      </div>

      <table className="user-table">
        <thead>
          <tr>
            <th>Foto</th>
            <th>Nombre</th>
            <th>Email</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {filteredUsers.map((user) => (
            <tr key={user.id} className={user.id === editingId ? 'editing-row' : ''}>
              <td>
                {/* Permite editar la URL de la foto solo cuando se está editando */}
                {user.id === editingId ? (
                  <input
                    type="text"
                    name="picture_url"
                    value={editFormData.picture_url}
                    onChange={handleEditFormChange}
                  />
                ) : (
                  <img src={user.picture_url} alt="Foto perfil" width="50" />
                )}
              </td>
              <td>
                {/* Campo de Nombre editable */}
                {user.id === editingId ? (
                  <input
                    type="text"
                    name="name"
                    value={editFormData.name}
                    onChange={handleEditFormChange}
                  />
                ) : (
                  <span>{user.name}</span>
                )}
              </td>
              <td>
                {/* Campo de Email editable */}
                {user.id === editingId ? (
                  <input
                    type="email"
                    name="email"
                    value={editFormData.email}
                    onChange={handleEditFormChange}
                  />
                ) : (
                  <span>{user.email}</span>
                )}
              </td>
              <td className="actions-cell">
                {user.id === editingId ? (
                  // Botones en modo edición
                  <>
                    <button onClick={() => handleSaveClick(user.id)} className="btn-save">Guardar</button>
                    <button onClick={handleCancelClick} className="btn-cancel">Cancelar</button>
                  </>
                ) : (
                  // Botones en modo normal
                  <>
                    <button onClick={() => handleEditClick(user)} className="btn-edit">Editar</button>
                    <button onClick={() => handleDelete(user.id)} className="btn-delete">Eliminar</button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      
      {filteredUsers.length === 0 && (
        <p className="no-results">No se encontraron usuarios.</p>
      )}
    </div>
  );
}

export default DashboardAdmin;
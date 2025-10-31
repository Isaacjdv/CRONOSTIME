import React, { useEffect } from 'react';
import './App.css';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { useNavigate } from 'react-router-dom';
import { Routes, Route } from 'react-router-dom';

// Importamos los componentes de Login y Dashboard desde las nuevas ubicaciones
import Login from './components/Login/Login'; // Ruta actualizada
import Dashboard from './components/Dashboard/Dashboard'; // Ruta actualizada
import DashboardAdmin from './components/Dashboard/Dashboard_Admin/Dashboard'; // Ruta al Dashboard Admin

const clientId = "126978574578-1ec6b3pg4bvid19bqun3dqjfdj6s1k41.apps.googleusercontent.com"; // Tu Client ID

function App() {
  const navigate = useNavigate();

  // Verificar si el usuario ya está logueado y redirigir según su rol
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (user) {
      // Verificar el rol del usuario (consulta al backend si es admin)
      const google_id = user.google_id;

      // Hacer la llamada para verificar si el usuario es admin
      fetch(`http://localhost:5000/api/check-admin?google_id=${google_id}`)
        .then(response => response.json())
        .then(data => {
          if (data.isAdmin) {
            navigate("/dashboard/dashboard_admin"); // Redirigir al Dashboard Admin si el rol es admin
          } else {
            navigate("/dashboard"); // Redirigir a Dashboard si no es admin
          }
        })
        .catch(error => console.error("Error al verificar rol:", error));
    }
  }, [navigate]);

  return (
    <GoogleOAuthProvider clientId={clientId}>
      <Routes>
        {/* Definimos la ruta para Login */}
        <Route path="/" element={<Login />} />

        {/* Definimos la ruta para Dashboard */}
        <Route path="/dashboard" element={<Dashboard />} />

        {/* Definimos la ruta para Dashboard Admin */}
        <Route path="/dashboard/dashboard_admin" element={<DashboardAdmin />} />
      </Routes>
    </GoogleOAuthProvider>
  );
}

export default App;

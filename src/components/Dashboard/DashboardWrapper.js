import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Dashboard from './Dashboard';

function DashboardWrapper() {
  const navigate = useNavigate();
  
  // Usamos useState para el usuario, leyendo de localStorage
  const [user, setUser] = useState(() => {
    return JSON.parse(localStorage.getItem("user"));
  });

  useEffect(() => {
    // Si el estado 'user' se vuelve null, redirigimos
    if (!user) {
      navigate("/");
    }
  }, [user, navigate]);

  if (!user) {
    return (
      <div className="loading-screen">
        <h1>Redirigiendo...</h1>
        <div className="spinner"></div>
      </div>
    );
  }

  // Pasamos 'user' (el objeto) y 'setUser' (la función) a Dashboard
  return <Dashboard user={user} setUser={setUser} />;
}

export default DashboardWrapper;
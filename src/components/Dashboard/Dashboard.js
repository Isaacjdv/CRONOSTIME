import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

// Están en la MISMA carpeta que Dashboard.js
import Clima from "./Clima";
import "./Dashboard.css";

// Avatar está un nivel ARRIBA (fuera de /Dashboard)
import Avatar from "../Avatar";

function Dashboard() {
  const navigate = useNavigate();
  const [preferences, setPreferences] = useState([]);
  const [userPreferenceName, setUserPreferenceName] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false); // <-- CAMBIO 1: Nuevo estado para el modal "Sobre Nosotros"
  const [hasWelcomeMessage, setHasWelcomeMessage] = useState(false);

  const user = JSON.parse(localStorage.getItem("user"));

  // Redirigir si no hay usuario
  useEffect(() => {
    if (!user) navigate("/");
  }, [user, navigate]);

  // Verificar si el usuario está en la base de datos o agregarlo
  useEffect(() => {
    const checkAndAddUser = async () => {
      try {
        const res = await fetch(
          `http://localhost:5000/api/user-exists?google_id=${user.google_id}`
        );
        const data = await res.json();

        if (!data.exists) {
          const addUserRes = await fetch("http://localhost:5000/api/save-user", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              google_id: user.google_id,
              name: user.name,
              email: user.email,
              picture_url: user.picture_url,
            }),
          });

          const addUserData = await addUserRes.json();
          if (
            addUserData.message === "Usuario guardado correctamente" &&
            !hasWelcomeMessage
          ) {
            alert("¡Bienvenido! El usuario no estaba registrado, ahora lo hemos agregado.");
            setHasWelcomeMessage(true);
          }
        } else {
          if (!hasWelcomeMessage) {
            alert("¡Bienvenido de nuevo! Ya estás registrado.");
            setHasWelcomeMessage(true);
          }
        }
      } catch (err) {
        console.error("Error al verificar/agregar el usuario:", err);
      }
    };

    if (user && !hasWelcomeMessage) {
      checkAndAddUser();
    }
  }, [user, hasWelcomeMessage]);

  // Obtener preferencia del usuario desde la base de datos
  useEffect(() => {
    const fetchUserPreference = async () => {
      try {
        const res = await fetch(
          `http://localhost:5000/api/user-preference?google_id=${user.google_id}`
        );
        const data = await res.json();

        if (data.preferencia === null) {
          setShowModal(true);
        } else {
          setUserPreferenceName(
            preferences.find((p) => p.id === data.preferencia)?.nombre || "Sin preferencia"
          );
        }
      } catch (err) {
        console.error("Error obteniendo preferencia:", err);
      }
    };

    if (user) fetchUserPreference();
  }, [user, preferences]);

  // Obtener catálogo de preferencias
  useEffect(() => {
    const fetchPreferences = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/preferences");
        const data = await res.json();

        if (Array.isArray(data)) setPreferences(data);
        else setPreferences([]);
      } catch (err) {
        console.error(err);
        setPreferences([]);
      }
    };
    if (user) fetchPreferences();
  }, [user]);

  // Guardar preferencia
  const savePreference = async (prefId) => {
    if (!prefId) return;
    try {
      await fetch("http://localhost:5000/api/set-preference", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ google_id: user.google_id, preference_id: prefId }),
      });

      const updatedUser = { ...user, preferencia: parseInt(prefId, 10) };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      setUserPreferenceName(
        preferences.find((p) => p.id === prefId)?.nombre || "Sin preferencia"
      );
      setShowModal(false);
    } catch (err) {
      console.error(err);
    }
  };

  if (!user) return null;

  return (
    <div className="main-container">
      {/* Navbar */}
      <div className="navbar">
        <ul>
          <li>
            <button aria-current="page" onClick={() => window.location.reload()}>
              Clima
            </button>
          </li>
          <li>
            <button onClick={() => navigate("/socialpost")}>Post</button>
          </li>
          <li>
            {/* // <-- CAMBIO 2: Modificar el onClick para usar el nuevo estado */}
            <button onClick={() => setShowAboutModal(true)}>Sobre Nosotros</button>
          </li>
        </ul>
      </div>

      {/* Dashboard */}
      <div className="dashboard-container">
        <h2>Bienvenido, {user.name}!</h2>

        <div className="profile-info" aria-live="polite">
          <Avatar
            src={user?.picture_url}
            name={user?.name}
            size={64}
            className="profile-img"
          />
          <p className="email">Email: {user.email}</p>
        </div>

        <div className="info-right">
          {userPreferenceName && (
            <div className="preference-info" aria-live="polite">
              <p>Tu preferencia de clima: {userPreferenceName}</p>
              <button
                onClick={() => setShowModal(true)}
                className="change-preference-btn"
              >
                Cambiar preferencia
              </button>
            </div>
          )}
        </div>

        <div className="clima-recomendacion">
          <div className="clima-box">
            <Clima userPreferenceName={userPreferenceName} />
          </div>

          {showModal && (
            <div className="modal-overlay" role="presentation">
              <div
                className="modal-container"
                role="dialog"
                aria-modal="true"
                aria-labelledby="pref-title"
              >
                <h3 id="pref-title">Selecciona tu preferencia de clima</h3>
                {preferences.map((p) => (
                  <div key={p.id} className="modal-option">
                    <button
                      onClick={() => savePreference(p.id)}
                      className="modal-btn"
                    >
                      {p.nombre}
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => setShowModal(false)}
                  className="close-btn"
                >
                  Cerrar
                </button>
              </div>
            </div>
          )}

          {/* // <-- CAMBIO 3: Añadir el nuevo modal "Sobre Nosotros" */}
          {showAboutModal && (
            <div className="modal-overlay" role="presentation">
              <div
                className="modal-container"
                role="dialog"
                aria-modal="true"
                aria-labelledby="about-title"
              >
                <h3 id="about-title">Sobre Nosotros</h3>
                
                {/* Aquí va el contenido que querías inventar */}
                <p>
                  ¡Somos una aplicación genial! 
                  Nos dedicamos a conectar a las personas con la información 
                  climática más relevante según sus preferencias. 
                  Nuestro objetivo es que nunca te pille una tormenta desprevenido.
                </p>
                
                <button
                  onClick={() => setShowAboutModal(false)} // Cierra este modal
                  className="close-btn"
                >
                  Entendido
                </button>
              </div>
            </div>
          )}
          {/* // <-- FIN DEL CAMBIO 3 */}

        </div>

        <button
          onClick={() => {
            localStorage.removeItem("user");
            navigate("/");
          }}
          className="logout-btn"
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}

export default Dashboard;
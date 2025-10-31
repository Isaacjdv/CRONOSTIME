import React, { useState, useEffect } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { jwtDecode } from "jwt-decode";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import './Login.css'; // Usaremos el nuevo CSS de abajo

// Lista de frases
const weatherPhrases = [
  "El clima perfecto para empezar un nuevo proyecto.",
  "Sea con sol o con lluvia, siempre es un buen día para iniciar sesión.",
  "Que tu día sea tan claro como un cielo despejado.",
  "Incluso en un día nublado, tu panel de control te espera.",
];

function Login() {
  const navigate = useNavigate();
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  // ... (Toda tu lógica de useEffect para sesión y rotador de frases)
  // ... (y tus funciones handleLoginSuccess y handleLoginError)
  // ESTO NO CAMBIA:
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (user) {
      const google_id = user.google_id;
      axios
        .get(`http://localhost:5000/api/check-admin?google_id=${google_id}`)
        .then((response) => {
          if (response.data.isAdmin) {
            navigate("/dashboard/dashboard_admin");
          } else {
            navigate("/dashboard");
          }
        })
        .catch((error) => {
          console.error("Error al verificar el rol:", error);
          navigate("/");
        });
    }
  }, [navigate]);

  useEffect(() => {
    const totalDuration = 5000;
    const fadeDuration = 500;
    const intervalId = setInterval(() => {
      setIsVisible(false);
      setTimeout(() => {
        setPhraseIndex((prevIndex) => (prevIndex + 1) % weatherPhrases.length);
        setIsVisible(true);
      }, fadeDuration);
    }, totalDuration);
    return () => clearInterval(intervalId);
  }, []);

  const handleLoginSuccess = (credentialResponse) => {
    const userData = jwtDecode(credentialResponse.credential);
    localStorage.setItem(
      "user",
      JSON.stringify({
        google_id: userData.sub,
        name: userData.name,
        email: userData.email,
        picture_url: userData.picture,
      })
    );
    const google_id = userData.sub;
    axios
      .get(`http://localhost:5000/api/check-admin?google_id=${google_id}`)
      .then((response) => {
        if (response.data.isAdmin) {
          navigate("/dashboard/dashboard_admin");
        } else {
          navigate("/dashboard");
        }
      })
      .catch((error) => {
        console.error("Error al verificar el rol:", error);
        navigate("/dashboard");
      });
  };

  const handleLoginError = () => {
    console.log("Error en el login");
  };
  // -----------------------------------------------------------------


  // --- ¡AQUÍ ESTÁ EL CAMBIO DE ESTRUCTURA! ---
  return (
    <div className="login-container">
      
      {/* La tarjeta de "vidrio" que flota encima */}
      <div className="login-card">
        
        {/* El logo va DENTRO de la tarjeta ahora */}
        <img 
          src="https://png.pngtree.com/png-clipart/20230409/original/pngtree-sun-cartoon-cute-doodle-png-image_9040453.png" 
          alt="Logo de Clima" 
          className="branding-logo" 
        />
        
        <h2>Iniciar Sesión</h2>
        <p className="login-subtitle">Usa tu cuenta de Google para un acceso rápido.</p>
        
        <div className="google-button-wrapper">
          <GoogleLogin 
            onSuccess={handleLoginSuccess} 
            onError={handleLoginError}
            theme="filled_black" // <-- ¡CAMBIO CLAVE! Tema oscuro para mejor contraste
            size="large"
            shape="rectangular"
            width="300px" 
          />
        </div>

        {/* La frase rotativa va al final de la tarjeta */}
        <p className={`weather-phrase ${isVisible ? 'visible' : ''}`}>
          {weatherPhrases[phraseIndex]}
        </p>

      </div>
    </div>
  );
}

export default Login;
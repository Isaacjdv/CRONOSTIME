import React, { useState, useEffect, useMemo } from "react";
import { getClothingRecommendation } from "./Api_Ia";
import "./Dashboard.css";

function formatClock(date){
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function formatDay(date){
  return date.toLocaleDateString([], { weekday: "long", day: "2-digit", month: "short" });
}

function Clima({ userPreferenceName }) {
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);         // intradía (próximas ~24h)
  const [recommendation, setRecommendation] = useState(null);
  const [loadingWeather, setLoadingWeather] = useState(true);
  const [loadingRecommendation, setLoadingRecommendation] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [selectedClimate, setSelectedClimate] = useState("");
  const [nearbyPlaces, setNearbyPlaces] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [now, setNow] = useState(new Date());

  // Reloj en vivo
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Rangos por tipo de clima
  const climateRanges = useMemo(
    () => ({
      cold: [-10, 13],
      mild: [14, 25],
      hot: [26, 50],
    }),
    []
  );

  // Asignar tinte según temperatura actual
  useEffect(() => {
    if (!weather?.main?.temp) return;
    const t = weather.main.temp;
    let mode = "mild";
    if (t <= climateRanges.cold[1]) mode = "cold";
    else if (t >= climateRanges.hot[0]) mode = "hot";
    document.body.dataset.climate = mode; // activa el theme tint
  }, [weather, climateRanges]);

  useEffect(() => {
    const fetchWeather = async (lat, lon) => {
      try {
        setLoadingWeather(true);
        setErrorMsg("");
        const apiKey = "9bf47a010fcbace08247bd044ebaccf8";

        // Tiempo actual
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric&lang=es`;
        const res = await fetch(url);
        const data = await res.json();
        if (!res.ok) throw new Error(data?.message || "Error clima");
        setWeather(data);

        // Pronóstico 3h (~8 puntos = 24h)
        const fUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric&lang=es`;
        const fRes = await fetch(fUrl);
        const fData = await fRes.json();
        const next = Array.isArray(fData?.list) ? fData.list.slice(0, 8) : [];
        const cleaned = next.map((i) => ({
          ts: i.dt * 1000,
          temp: i.main?.temp ?? 0,
          label: new Date(i.dt * 1000).toLocaleTimeString([], { hour: "2-digit" }),
        }));
        setForecast(cleaned);

        // Recomendación IA
        setLoadingRecommendation(true);
        const reco = await getClothingRecommendation(
          { temp: data.main.temp, description: data.weather?.[0]?.description || "" },
          userPreferenceName
        );
        setRecommendation(reco);
      } catch (err) {
        console.error(err);
        setErrorMsg("No se pudo obtener el clima.");
      } finally {
        setLoadingRecommendation(false);
        setLoadingWeather(false);
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setUserLocation({ lat: latitude, lon: longitude });
          fetchWeather(latitude, longitude);
        },
        (err) => {
          console.error(err);
          setErrorMsg("Activa la ubicación para ver el clima de tu zona.");
          setLoadingWeather(false);
        }
      );
    } else {
      setErrorMsg("Tu navegador no soporta geolocalización.");
      setLoadingWeather(false);
    }
  }, [userPreferenceName]);

  // Obtener lugares cercanos por clima
  const getNearbyCities = async (climate) => {
    if (!userLocation) return;
    const { lat, lon } = userLocation;
    const list = await fetchNearbyLocations(lat, lon);
    const [minT, maxT] = climateRanges[climate] || [];
    const filtered = list.filter((p) => p.temperature >= minT && p.temperature <= maxT);
    setNearbyPlaces(filtered);
  };

  // TTS – leer recomendación
  const speakRecommendation = () => {
    if (!recommendation) return;
    const synth = window.speechSynthesis;
    if (!isSpeaking) {
      const speech = new SpeechSynthesisUtterance(recommendation);
      speech.rate = 1.2;
      speech.onend = () => setIsSpeaking(false);
      synth.speak(speech);
      setIsSpeaking(true);
    } else {
      synth.cancel();
      setIsSpeaking(false);
    }
  };

  // Lugares cercanos (OpenWeather "find")
  const fetchNearbyLocations = async (lat, lon) => {
    const apiKey = "9bf47a010fcbace08247bd044ebaccf8";
    const url = `https://api.openweathermap.org/data/2.5/find?lat=${lat}&lon=${lon}&cnt=10&units=metric&appid=${apiKey}`;
    try {
      const response = await fetch(url);
      const data = await response.json();
      if (data && Array.isArray(data.list)) {
        return data.list.map((place) => ({
          name: place.name,
          weather: place.weather?.[0]?.main || "—",
          temperature: place.main?.temp ?? 0,
          coord: place.coord,
        }));
      }
      return [];
    } catch (error) {
      console.error("Error al obtener lugares cercanos:", error);
      return [];
    }
  };

  // Datos para chart
  const temps = forecast.map((d) => d.temp);
  const minT = temps.length ? Math.min(...temps, weather?.main?.temp ?? 0) : (weather?.main?.temp ?? 0);
  const maxT = temps.length ? Math.max(...temps, weather?.main?.temp ?? 0) : (weather?.main?.temp ?? 0);
  const pad = 2;
  const yMin = Math.floor(minT - pad);
  const yMax = Math.ceil(maxT + pad);

  // Generar paths SVG
  function buildPaths(data, w = 600, h = 180, left = 28, right = 10, top = 10, bottom = 24){
    const innerW = w - left - right;
    const innerH = h - top - bottom;
    if (!data.length) return { line: "", area: "", ticks: [], xlabels: [] };

    const x = (i) => left + (i * innerW) / (data.length - 1 || 1);
    const y = (t) => top + innerH - ((t - yMin) / (yMax - yMin || 1)) * innerH;

    const points = data.map((d, i) => [x(i), y(d.temp)]);
    const line = points.map(([px, py], i) => (i ? `L${px},${py}` : `M${px},${py}`)).join(" ");
    const area = `${line} L${left + innerW},${top + innerH} L${left},${top + innerH} Z`;

    const ticks = Array.from({ length: 4 }, (_, i) => {
      const v = yMin + ((yMax - yMin) * i) / 3;
      return { y: y(v), v: Math.round(v) };
    });
    const xlabels = data.map((d, i) => (i % 2 === 0 ? { x: x(i), label: d.label } : null)).filter(Boolean);

    return { line, area, ticks, xlabels, points };
  }

  const svg = buildPaths(forecast);

  return (
    <section className="clima card-like" aria-live="polite">
      {/* Loader de clima: solo visible mientras loadingWeather === true */}
      {loadingWeather && (
        <div className="clima-loader">
          <img
            src="https://i.gifer.com/VAyR.gif"
            alt="Cargando clima"
            className="gif"
            width="200"
            height="200"
          />
          <p className="muted">Obteniendo tu clima actual…</p>
        </div>
      )}

      {/* Error */}
      {!loadingWeather && errorMsg && (
        <div className="clima-error">
          <p className="status err">⚠️ {errorMsg}</p>
        </div>
      )}

      {/* Contenido clima */}
      {weather && (
        <>
          <header className="clima-hd">
            <div className="title-wrap">
              <h3 className="title">Clima en {weather.name}</h3>
              <span className="pill">{weather.weather?.[0]?.description || "—"}</span>
            </div>
            <div className="metrics">
              <span className="big">{Math.round(weather.main.temp)}°C</span>
              <span className="muted">
                {formatDay(now)} · <span className="time">{formatClock(now)}</span>
              </span>
              <span className="muted">Viento: {weather.wind?.speed ?? "—"} m/s</span>
            </div>
          </header>

          {/* Gráfica intradía */}
          {forecast.length > 0 && (
            <div className="chart-wrap">
              <h4 className="chart-title">
                Pronóstico intradía (3h)
                <span className="temp-legend">
                  {Math.round(yMin)}°–{Math.round(yMax)}°
                </span>
              </h4>
              <svg className="chart" viewBox="0 0 640 220" role="img" aria-label="Pronóstico de temperatura intradía">
                {/* grid horizontal */}
                <g className="grid">
                  {svg.ticks.map((t, i) => (
                    <g key={i}>
                      <line x1="30" x2="630" y1={t.y} y2={t.y} />
                      <text className="tick" x="4" y={t.y + 4}>{t.v}°</text>
                    </g>
                  ))}
                </g>
                {/* área + línea */}
                <path className="area" d={svg.area} />
                <path className="line" d={svg.line} />
                {/* puntos */}
                {svg.points?.map(([px, py], i) => (
                  <circle key={i} className="dot" cx={px} cy={py} r="3.2" />
                ))}
                {/* etiquetas X */}
                {svg.xlabels.map((l, i) => (
                  <text key={i} className="tick" x={l.x} y="210" textAnchor="middle">{l.label}</text>
                ))}
              </svg>
            </div>
          )}

          {/* Recomendación IA + botón audio */}
          <div className="reco">
            {loadingRecommendation && (
              <div className="reco-loader">
                <img
                  src="https://i.gifer.com/4FB4.gif"
                  alt="Generando recomendación"
                  className="gif"
                  width="160"
                  height="160"
                />
                <p className="muted">Pensando tu outfit ideal…</p>
              </div>
            )}

            {!loadingRecommendation && recommendation && (
              <>
                <p className="reco-text">💡 {recommendation}</p>
                <button
                  className={`btn speak-btn ${isSpeaking ? "speaking" : ""}`}
                  onClick={speakRecommendation}
                  aria-pressed={isSpeaking}
                >
                  <span className="icon" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24">
                      <path
                        fill="currentColor"
                        d="M3 10v4h4l5 5V5L7 10H3m13.5 2a4.5 4.5 0 0 0-4.5-4.5v2a2.5 2.5 0 0 1 0 5v2a4.5 4.5 0 0 0 4.5-4.5m3 0A7.5 7.5 0 0 0 12 4.5v2a5.5 5.5 0 0 1 0 11v2A7.5 7.5 0 0 0 19.5 12Z"
                      />
                    </svg>
                  </span>
                  <span>{isSpeaking ? "Detener" : "Escuchar recomendación"}</span>
                </button>

                {isSpeaking && (
                  <div className="gif-overlay">
                    <video
                      className="mp4"
                      width="180"
                      height="180"
                      muted
                      playsInline
                      autoPlay
                      loop
                    >
                      <source src="https://i.gifer.com/YQDs.mp4" type="video/mp4" />
                    </video>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Segmented control + lugares cercanos */}
          <div className="nearby">
            <div className="segmented-wrap" role="group" aria-label="Selecciona el clima">
              <button
                type="button"
                className={`segmented ${selectedClimate === "cold" ? "active" : ""}`}
                onClick={async () => { setSelectedClimate("cold"); await getNearbyCities("cold"); }}
                aria-pressed={selectedClimate === "cold"}
              >
                🧊 Frío
              </button>
              <button
                type="button"
                className={`segmented ${selectedClimate === "mild" ? "active" : ""}`}
                onClick={async () => { setSelectedClimate("mild"); await getNearbyCities("mild"); }}
                aria-pressed={selectedClimate === "mild"}
              >
                🌤️ Templado
              </button>
              <button
                type="button"
                className={`segmented ${selectedClimate === "hot" ? "active" : ""}`}
                onClick={async () => { setSelectedClimate("hot"); await getNearbyCities("hot"); }}
                aria-pressed={selectedClimate === "hot"}
              >
                🔥 Caliente
              </button>
            </div>

            {selectedClimate && (
              <>
                <h4 className="subtitle">
                  Lugares cercanos con clima <strong>{selectedClimate}</strong>
                </h4>

                {nearbyPlaces.length > 0 ? (
                  <ul className="nearby-list">
                    {nearbyPlaces.map((place, i) => (
                      <li key={`${place.name}-${i}`} className="nearby-item">
                        <span className="strong">{place.name}</span>
                        <span className="muted">{place.weather}</span>
                        <span className="temp">{Math.round(place.temperature)}°C</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">No se encontraron lugares cercanos con ese clima.</p>
                )}
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}

export default Clima;

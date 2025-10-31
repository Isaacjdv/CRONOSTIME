import './Dashboard.css'; // Importamos el archivo CSS
const AI21_API_KEY = 'ec595b93-8d52-46fb-b6d7-be1b0ddfce08'; // Nueva API Key de AI21

// Función para obtener lugares cercanos con temperaturas más altas o frías según la preferencia del usuario
export const getNearbyLocationsWithTemperature = async (userLocation, userPreference) => {
  try {
    // Coordenadas de la ubicación del usuario (latitud y longitud)
    const lat = userLocation.latitude;
    const lon = userLocation.longitude;

    // API de OpenWeatherMap - Obtención de ciudades cercanas
    const cities = [
      { name: 'Calacali', lat: -0.1333, lon: -78.2167 },
      { name: 'Tumbaco', lat: -0.25, lon: -78.4333 },
      { name: 'Cumbayá', lat: -0.2167, lon: -78.4500 },
      { name: 'Quito', lat: -0.1807, lon: -78.4678 }
    ];

    const weatherPromises = cities.map(city => {
      const url = `https://api.openweathermap.org/data/2.5/weather?lat=${city.lat}&lon=${city.lon}&appid=YOUR_API_KEY&units=metric&lang=es`;
      return fetch(url).then(res => res.json());
    });

    const weatherData = await Promise.all(weatherPromises);

    // Filtramos las ciudades con mayor temperatura si el usuario prefiere calor
    const sortedCities = weatherData
      .map((data, index) => ({
        city: cities[index].name,
        temp: data.main.temp
      }))
      .sort((a, b) => userPreference === "calor" ? b.temp - a.temp : a.temp - b.temp); // Filtrar por preferencia

    // Devuelve la ciudad más adecuada según la preferencia del usuario
    return sortedCities[0];
  } catch (error) {
    console.error("Error obteniendo lugares cercanos:", error);
    return null;
  }
};

// Función para obtener la recomendación de vestimenta
export const getClothingRecommendation = async (climateData, userPreference) => {
  try {
    const prompt = `
      El clima de hoy es el siguiente: la temperatura es de ${climateData.temp}°C y el estado del clima es ${climateData.description}.
      La preferencia del usuario es: ${userPreference} (calor o frío). 
      Con base en esto, crees que el usuario tendra un buen día en base a su preferencia vs el clima actual ?  ¿cómo debería vestirse el usuario hoy? Crea una recomendación de vestimenta completamente única, acorde a su preferencia y al clima de hoy.
      Imagina cómo será el día para él y qué tipo de ropa sería ideal para sentirse cómodo y disfrutar del día, hazlo en 50 palabras no uses asteriscos 
    `;

    const response = await fetch("https://api.ai21.com/studio/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${AI21_API_KEY}`, // Usar la API Key de AI21
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "jamba-large", // Usar el modelo jamba-large de AI21
        messages: [
          { role: "user", content: prompt }
        ],
        max_tokens: 150, // Aumentar el límite de tokens para una respuesta más elaborada
      }),
    });

    const data = await response.json();

    // Verificar si la respuesta contiene la recomendación
    if (data && data.choices && data.choices[0]) {
      return data.choices[0].message.content.trim(); // Extraer la recomendación generada por la IA
    } else {
      throw new Error('No se pudo obtener la recomendación');
    }
  } catch (error) {
    console.error("Error de AI21:", error);

    // Si no hay recomendación, genera un chiste aleatorio
    const jokePrompt = "Cuéntame un chiste";
    const jokeResponse = await fetch("https://api.ai21.com/studio/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${AI21_API_KEY}`, // Usar la API Key de AI21
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "jamba-large", // Usar el modelo jamba-large
        messages: [
          { role: "user", content: jokePrompt }
        ],
        max_tokens: 50, // Limitar el chiste
      }),
    });

    const jokeData = await jokeResponse.json();
    return jokeData.choices[0].message.content.trim(); // Retorna el chiste si ocurre un error
  }
};

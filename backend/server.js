import express from "express";
import mysql from "mysql2";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

// Conexión a la base de datos
const db = mysql.createConnection({
  host: "localhost",
  user: "root", // Asegúrate de que tu usuario MySQL sea el correcto
  password: "", // Asegúrate de que tu contraseña MySQL sea la correcta
  database: "google_login_db", // Tu base de datos
});

// Conectar a la base de datos
db.connect((err) => {
  if (err) {
    console.error("Error conectando a la base de datos:", err);
    return;
  }
  console.log("Conectado a la base de datos MySQL");
});

// Endpoint para verificar si el usuario ya existe
app.get("/api/user-exists", (req, res) => {
  const google_id = req.query.google_id;

  if (!google_id) {
    return res.status(400).json({ error: "El google_id es requerido" });
  }

  const query = "SELECT * FROM users WHERE google_id = ?";
  db.query(query, [google_id], (err, results) => {
    if (err) {
      console.error("Error al verificar usuario:", err);
      return res.status(500).json({ error: "Error al verificar usuario" });
    }

    if (results.length > 0) {
      return res.json({ exists: true });
    }
    res.json({ exists: false });
  });
});

// Endpoint para guardar o actualizar el usuario
app.post("/api/save-user", (req, res) => {
  const { google_id, name, email, picture_url, rol_id = 2 } = req.body;

  const query = `
    INSERT INTO users (google_id, name, email, picture_url, rol_id)
    VALUES (?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      name = VALUES(name),
      email = VALUES(email),
      picture_url = VALUES(picture_url),
      login_timestamp = CURRENT_TIMESTAMP
  `;

  db.query(query, [google_id, name, email, picture_url, rol_id], (err, result) => {
    if (err) {
      console.error("Error al insertar/actualizar usuario:", err);
      return res.status(500).json({ error: "Error al guardar usuario" });
    }
    res.json({ message: "Usuario guardado correctamente" });
  });
});

// Endpoint para obtener las preferencias
app.get("/api/preferences", (req, res) => {
  const query = "SELECT * FROM preferencias";
  db.query(query, (err, results) => {
    if (err) {
      console.error("Error obteniendo preferencias:", err);
      return res.status(500).json({ error: "Error obteniendo preferencias" });
    }
    res.json(results); // Aseguramos que siempre se devuelva un array
  });
});

// Endpoint para actualizar la preferencia del usuario
app.post("/api/set-preference", (req, res) => {
  const { google_id, preference_id } = req.body;

  if (!google_id || !preference_id) {
    return res.status(400).json({ error: "Faltan parámetros" });
  }

  const query = "UPDATE users SET preferencia = ? WHERE google_id = ?";
  db.query(query, [preference_id, google_id], (err, result) => {
    if (err) {
      console.error("Error actualizando preferencia:", err);
      return res.status(500).json({ error: "Error actualizando preferencia" });
    }
    res.json({ message: "Preferencia actualizada correctamente" });
  });
});

// Endpoint para obtener las preferencias de un usuario específico
app.get("/api/user-preference", (req, res) => {
  const google_id = req.query.google_id;

  if (!google_id) {
    return res.status(400).json({ error: "El google_id es requerido" });
  }

  const query = "SELECT preferencia FROM users WHERE google_id = ?";
  db.query(query, [google_id], (err, results) => {
    if (err) {
      console.error("Error obteniendo preferencia:", err);
      return res.status(500).json({ error: "Error obteniendo preferencia" });
    }

    if (results.length === 0) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    const userPreference = results[0].preferencia;

    res.json({ preferencia: userPreference || null });
  });
});

// Endpoint para verificar si el usuario tiene rol de administrador (rol=1)
app.get("/api/check-admin", (req, res) => {
  const google_id = req.query.google_id;

  if (!google_id) {
    return res.status(400).json({ error: "El google_id es requerido" });
  }

  const query = "SELECT rol_id FROM users WHERE google_id = ?";
  db.query(query, [google_id], (err, results) => {
    if (err) {
      console.error("Error al verificar rol:", err);
      return res.status(500).json({ error: "Error al verificar rol" });
    }

    if (results.length === 0) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    const userRole = results[0].rol_id;
    if (userRole === 1) { // Si es admin
      res.json({ isAdmin: true });
    } else {
      res.json({ isAdmin: false });
    }
  });
});

// Endpoint para obtener todos los usuarios (solo admin)
app.get("/api/users", (req, res) => {
  const query = "SELECT id, name, email, picture_url FROM users";
  db.query(query, (err, results) => {
    if (err) {
      console.error("Error obteniendo usuarios:", err);
      return res.status(500).json({ error: "Error obteniendo usuarios" });
    }
    res.json(results); // Aseguramos que siempre se devuelvan los usuarios en formato JSON
  });
});

// Endpoint para actualizar un usuario
app.put("/api/users/:id", (req, res) => {
  const userId = req.params.id;
  const { name, email, picture_url } = req.body;

  const query = `
    UPDATE users
    SET name = ?, email = ?, picture_url = ?
    WHERE id = ?
  `;
  
  db.query(query, [name, email, picture_url, userId], (err, result) => {
    if (err) {
      console.error("Error actualizando usuario:", err);
      return res.status(500).json({ error: "Error actualizando usuario" });
    }
    res.json({ message: "Usuario actualizado correctamente" });
  });
});

// Endpoint para eliminar un usuario
app.delete("/api/users/:id", (req, res) => {
  const userId = req.params.id;

  const query = "DELETE FROM users WHERE id = ?";
  
  db.query(query, [userId], (err, result) => {
    if (err) {
      console.error("Error eliminando usuario:", err);
      return res.status(500).json({ error: "Error eliminando usuario" });
    }
    res.json({ message: "Usuario eliminado correctamente" });
  });
});

// Iniciar el servidor
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});

// Endpoint para verificar si el usuario tiene rol de administrador (rol=1)
app.get("/api/check-admin", (req, res) => {
  const google_id = req.query.google_id;

  if (!google_id) {
    return res.status(400).json({ error: "El google_id es requerido" });
  }

  const query = "SELECT rol_id FROM users WHERE google_id = ?";
  db.query(query, [google_id], (err, results) => {
    if (err) {
      console.error("Error al verificar rol:", err);
      return res.status(500).json({ error: "Error al verificar rol" });
    }

    if (results.length === 0) {
      // Si el usuario no existe, devolver false
      return res.json({ isAdmin: false });
    }

    const userRole = results[0].rol_id;
    if (userRole === 1) { // Si es admin
      res.json({ isAdmin: true });
    } else {
      res.json({ isAdmin: false });
    }
  });
});

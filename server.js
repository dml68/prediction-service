// ===== 1. Importar librerías =====
const express = require("express");          // framework web
const ort = require("onnxruntime-node");     // motor para ejecutar el modelo ONNX
const path = require("path");                // construir rutas de archivos
const fs = require("fs");                    // leer archivos del disco

// ===== 2. Configuración =====
const PORT = 3002;   // puerto acordado en el contrato
const modelPath = path.join(__dirname, "modelo", "modelo.onnx");
const normPath  = path.join(__dirname, "modelo", "normalizacion.json");

// Parámetros de normalización (medias y desviaciones del entrenamiento)
const norm = JSON.parse(fs.readFileSync(normPath, "utf8"));

// ===== 3. Crear la aplicación Express =====
const app = express();
app.use(express.json());   // middleware: convierte el body JSON de las peticiones en un objeto JS

let session;   // aquí guardaremos el modelo cargado

// ===== 4. Endpoints =====

// ¿Está vivo el servicio?
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "prediction-service" });
});

// ¿Qué features espera el modelo y en qué orden?
app.get("/features", (req, res) => {
  res.json({ features: norm.features });
});

// Hacer una predicción
app.post("/predictions", async (req, res) => {
  try {
    const { features } = req.body || {};

    // 4.1 Validar: tiene que ser un array de 7 números válidos
    if (
      !Array.isArray(features) ||
      features.length !== norm.mean.length ||
      !features.every(v => typeof v === "number" && Number.isFinite(v))
    ) {
      return res.status(400).json({
        error: `Se esperan ${norm.mean.length} valores numéricos`
      });
    }

    // 4.2 Normalizar igual que en Kaggle: (valor - media) / desviación
    const datos = features.map((valor, i) => (valor - norm.mean[i]) / norm.scale[i]);

    // 4.3 Construir el tensor: 1 fila x 7 columnas, float32
    const tensor = new ort.Tensor("float32", Float32Array.from(datos), [1, datos.length]);

    // 4.4 Ejecutar el modelo
    const resultado = await session.run({ [session.inputNames[0]]: tensor });
    const prediccion = resultado[session.outputNames[0]].data[0];

    // 4.5 Responder
    res.json({ prediction: prediccion });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al ejecutar la predicción" });
  }
});

// ===== 5. Arrancar: primero cargar el modelo, luego aceptar peticiones =====
async function iniciar() {
  session = await ort.InferenceSession.create(modelPath);
  console.log("Modelo ONNX cargado correctamente");

  app.listen(PORT, () => {
    console.log(`Servidor en http://localhost:${PORT}`);
  });
}

iniciar().catch(error => {
  console.error("Error al iniciar el servidor:", error);
  process.exit(1);
});
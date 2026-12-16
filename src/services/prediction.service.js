const ort = require("onnxruntime-node");
const path = require("path");
const fs = require("fs");

// Rutas de los archivos del modelo (desde src/services/ subimos dos niveles)
const modelPath = path.join(__dirname, "../../modelo/modelo.onnx");
const normPath  = path.join(__dirname, "../../modelo/normalizacion.json");

// Parámetros de normalización del entrenamiento
const norm = JSON.parse(fs.readFileSync(normPath, "utf8"));

let session = null;   // sesión ONNX (el modelo cargado en memoria)

// Cargar el modelo UNA sola vez al arrancar
async function initModel() {
  session = await ort.InferenceSession.create(modelPath);
  console.log("Modelo ONNX cargado correctamente");
}

// ¿Está el modelo listo?
function isReady() {
  return session !== null;
}

// Nombres de las features
function getFeatures() {
  return norm.features;
}

// Hacer una predicción
async function predict(features) {
  // 1. Validar
  if (
    !Array.isArray(features) ||
    features.length !== norm.mean.length ||
    !features.every(v => typeof v === "number" && Number.isFinite(v))
  ) {
    const error = new Error(`Se esperan ${norm.mean.length} valores numéricos`);
    error.status = 400;
    throw error;
  }

  // 2. Normalizar
  const datos = features.map((valor, i) => (valor - norm.mean[i]) / norm.scale[i]);

  // 3. Construir tensor [1, 7]
  const tensor = new ort.Tensor("float32", Float32Array.from(datos), [1, datos.length]);

  // 4. Ejecutar inferencia
  const resultado = await session.run({ [session.inputNames[0]]: tensor });

  // 5. Devolver el valor predicho
  return resultado[session.outputNames[0]].data[0];
}

module.exports = { initModel, isReady, getFeatures, predict };
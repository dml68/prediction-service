const ort = require("onnxruntime-node");
const path = require("path");
const fs = require("fs");
const Prediction = require("../models/prediction.model");

// Rutas de los archivos del modelo
const modelPath = path.join(__dirname, "../../modelo/modelo.onnx");
const normPath  = path.join(__dirname, "../../modelo/normalizacion.json");

// Parámetros de normalización del entrenamiento
const norm = JSON.parse(fs.readFileSync(normPath, "utf8"));

let session = null;

// Cargar el modelo una sola vez
async function initModel() {
  session = await ort.InferenceSession.create(modelPath);
  console.log("Modelo ONNX cargado correctamente");
}

// ¿Modelo listo?
function isReady() {
  return session !== null;
}

// Nombres de las features
function getFeatures() {
  return norm.features;
}

// Predicción
async function predict(features) {
  if (
    !Array.isArray(features) ||
    features.length !== norm.mean.length ||
    !features.every(v => typeof v === "number" && Number.isFinite(v))
  ) {
    const error = new Error(`Se esperan ${norm.mean.length} valores numéricos`);
    error.status = 400;
    throw error;
  }

  const datos = features.map((valor, i) => (valor - norm.mean[i]) / norm.scale[i]);
  const tensor = new ort.Tensor("float32", Float32Array.from(datos), [1, datos.length]);
  const resultado = await session.run({ [session.inputNames[0]]: tensor });

  return resultado[session.outputNames[0]].data[0];
}

// Guardar la predicción en MongoDB
async function savePrediction(data) {
  return await Prediction.create(data);
}

module.exports = { initModel, isReady, getFeatures, predict, savePrediction };
const Prediction = require("../models/prediction.model");

const mongoose = require("mongoose");

// Esquema: qué campos tiene cada predicción guardada
const predictionSchema = new mongoose.Schema(
  {
    features:      { type: [Number], required: true },  // las 7 entradas SIN normalizar
    prediction:    { type: Number, required: true },    // resultado del modelo
    dataId:        { type: String },                     // id de la muestra en acquisition-service
    source:        { type: String },                     // quién la pidió (orchestrator)
    correlationId: { type: String },                     // para seguir la petición entre servicios
    modelVersion:  { type: String },
    latencyMs:     { type: Number }
  },
  { timestamps: true }   // añade createdAt y updatedAt automáticamente
);

// Guardar una predicción en MongoDB
async function savePrediction(data) {
  return await Prediction.create(data);
}

module.exports = { initModel, isReady, getFeatures, predict, savePrediction };
const mongoose = require("mongoose");

// Esquema: qué campos tiene cada predicción guardada
const predictionSchema = new mongoose.Schema(
  {
    features:      { type: [Number], required: true },
    prediction:    { type: Number, required: true },
    dataId:        { type: String },
    source:        { type: String },
    correlationId: { type: String },
    modelVersion:  { type: String },
    latencyMs:     { type: Number }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Prediction", predictionSchema);
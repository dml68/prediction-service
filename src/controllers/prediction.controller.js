const predictionService = require("../services/prediction.service");

const MODEL_VERSION = process.env.MODEL_VERSION || "v1.0";

// GET /health → ¿está vivo el proceso?
function getHealth(req, res) {
  res.json({ status: "ok", service: "prediction-service" });
}

// GET /ready → ¿puede predecir? (modelo cargado)
function getReady(req, res) {
  if (predictionService.isReady()) {
    return res.json({ ready: true, modelVersion: MODEL_VERSION });
  }
  res.status(503).json({
    ready: false,
    modelVersion: MODEL_VERSION,
    message: "Model is not ready"
  });
}

// GET /features
function getFeatures(req, res) {
  res.json({ features: predictionService.getFeatures() });
}

// POST /predictions
async function predict(req, res) {
  const inicio = Date.now();   // para medir la latencia

  try {
    if (!predictionService.isReady()) {
      return res.status(503).json({ error: "Model is not ready" });
    }

    const { features, meta = {} } = req.body || {};

    // 1-4. Validar, normalizar, tensor e inferencia (en el servicio)
    const prediccion = await predictionService.predict(features);
    const latencyMs = Date.now() - inicio;

    // 5. Guardar en MongoDB
    const doc = await predictionService.savePrediction({
      features,
      prediction: prediccion,
      dataId: meta.dataId,
      source: meta.source,
      correlationId: meta.correlationId,
      modelVersion: MODEL_VERSION,
      latencyMs
    });

    // 6. Responder según el contrato
    res.status(201).json({
      predictionId: doc._id,
      prediction: prediccion,
      timestamp: doc.createdAt,
      latencyMs
    });

  } catch (error) {
    console.error(error);
    res.status(error.status || 500).json({
      error: error.status === 400 ? error.message : "Error al ejecutar la predicción"
    });
  }
}

module.exports = { getHealth, getReady, getFeatures, predict };
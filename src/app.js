const express = require("express");
const predictionRoutes = require("./routes/prediction.routes");

const app = express();

app.use(express.json());        // entender bodies JSON
app.use("/", predictionRoutes); // enchufar las rutas

module.exports = app;
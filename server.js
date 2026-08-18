require("dotenv").config();
const path = require("node:path");
const express = require("express");
const cors = require("cors");

const authRoutes = require("./src/routes/auth");
const invoiceRoutes = require("./src/routes/invoices");
const payRoutes = require("./src/routes/pay");
const facturama = require("./src/facturama");

const app = express();
app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/status", (req, res) => {
  res.json({
    ok: true,
    facturama_conectado: facturama.isConfigured(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/", payRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor real corriendo en http://localhost:${PORT}`);
  console.log(`Facturama conectado: ${facturama.isConfigured() ? "si" : "no (usando folios locales)"}`);
});

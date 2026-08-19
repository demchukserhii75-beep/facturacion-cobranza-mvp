require("dotenv").config();
const path = require("node:path");
const express = require("express");
const cors = require("cors");

const { init } = require("./db");
const authRoutes = require("./routes/auth");
const invoiceRoutes = require("./routes/invoices");
const payRoutes = require("./routes/pay");
const facturama = require("./facturama");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

app.use(async (req, res, next) => {
  try {
    await init();
    next();
  } catch (err) {
    next(err);
  }
});

app.get("/api/status", (req, res) => {
  res.json({ ok: true, facturama_conectado: facturama.isConfigured() });
});

app.use("/api/auth", authRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/", payRoutes);

module.exports = app;

const express = require("express");
const path = require("node:path");
const { db } = require("../db");

const router = express.Router();

router.get("/pay/:token", async (req, res) => {
  const result = await db.execute({ sql: "SELECT id FROM invoices WHERE pay_token = ?", args: [req.params.token] });
  if (result.rows.length === 0) {
    return res.status(404).sendFile(path.join(__dirname, "..", "..", "public", "pay-not-found.html"));
  }
  res.sendFile(path.join(__dirname, "..", "..", "public", "pay.html"));
});

router.get("/api/pay/:token", async (req, res) => {
  const result = await db.execute({ sql: "SELECT * FROM invoices WHERE pay_token = ?", args: [req.params.token] });
  const invoice = result.rows[0];
  if (!invoice) return res.status(404).json({ error: "Link de pago no encontrado" });
  res.json({ invoice });
});

// Esta es la forma real que tomaria el webhook de Klu (o del banco) cuando confirma un pago.
// Por ahora lo dispara el boton "confirmar pago" de la pagina publica, pero la firma del
// endpoint ya es la de un webhook real: recibe el token, valida, y actualiza el estado en la DB.
router.post("/api/webhooks/payment-confirmed", async (req, res) => {
  const { token } = req.body || {};
  const result = await db.execute({ sql: "SELECT * FROM invoices WHERE pay_token = ?", args: [token] });
  const invoice = result.rows[0];
  if (!invoice) return res.status(404).json({ error: "Link de pago no encontrado" });

  if (invoice.status === "pagada") {
    return res.json({ invoice });
  }

  const paid_at = new Date().toISOString();
  await db.execute({ sql: "UPDATE invoices SET status = 'pagada', paid_at = ? WHERE id = ?", args: [paid_at, invoice.id] });
  const updated = await db.execute({ sql: "SELECT * FROM invoices WHERE id = ?", args: [invoice.id] });
  res.json({ invoice: updated.rows[0] });
});

module.exports = router;

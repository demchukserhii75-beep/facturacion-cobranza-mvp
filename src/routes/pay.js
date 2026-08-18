const express = require("express");
const path = require("node:path");
const db = require("../db");

const router = express.Router();

router.get("/pay/:token", (req, res) => {
  const invoice = db.prepare("SELECT * FROM invoices WHERE pay_token = ?").get(req.params.token);
  if (!invoice) {
    return res.status(404).sendFile(path.join(__dirname, "..", "..", "public", "pay-not-found.html"));
  }
  res.sendFile(path.join(__dirname, "..", "..", "public", "pay.html"));
});

router.get("/api/pay/:token", (req, res) => {
  const invoice = db.prepare("SELECT * FROM invoices WHERE pay_token = ?").get(req.params.token);
  if (!invoice) return res.status(404).json({ error: "Link de pago no encontrado" });
  res.json({ invoice });
});

// Esta es la forma real que tomaria el webhook de Klu (o del banco) cuando confirma un pago.
// Por ahora lo dispara el boton "confirmar pago" de la pagina publica, pero la firma del
// endpoint ya es la de un webhook real: recibe el token, valida, y actualiza el estado en la DB.
router.post("/api/webhooks/payment-confirmed", (req, res) => {
  const { token } = req.body || {};
  const invoice = db.prepare("SELECT * FROM invoices WHERE pay_token = ?").get(token);
  if (!invoice) return res.status(404).json({ error: "Link de pago no encontrado" });

  if (invoice.status === "pagada") {
    return res.json({ invoice });
  }

  const paid_at = new Date().toISOString();
  db.prepare("UPDATE invoices SET status = 'pagada', paid_at = ? WHERE id = ?").run(paid_at, invoice.id);
  const updated = db.prepare("SELECT * FROM invoices WHERE id = ?").get(invoice.id);
  res.json({ invoice: updated });
});

module.exports = router;

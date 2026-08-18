const express = require("express");
const db = require("../db");
const { requireAuth } = require("../auth");
const facturama = require("../facturama");
const { createPaymentLink } = require("../payments");

const router = express.Router();

router.use(requireAuth);

router.get("/", (req, res) => {
  const rows = db
    .prepare("SELECT * FROM invoices WHERE user_id = ? ORDER BY id DESC")
    .all(req.user.sub);
  res.json({ invoices: rows });
});

router.post("/", async (req, res) => {
  const { client_name, client_rfc, concept, amount } = req.body || {};
  const subtotal = Number(amount);

  if (!client_name || !concept || !subtotal || subtotal <= 0) {
    return res.status(400).json({ error: "Falta cliente, concepto o el monto no es valido" });
  }

  const iva = Math.round(subtotal * 0.16 * 100) / 100;
  const total = Math.round((subtotal + iva) * 100) / 100;
  const created_at = new Date().toISOString();

  const cfdi = await facturama.createCfdi({
    clientName: client_name,
    clientRfc: client_rfc,
    concept,
    subtotal,
    iva,
    total,
  });

  const publicBaseUrl = `${req.protocol}://${req.get("host")}`;

  const info = db
    .prepare(
      `INSERT INTO invoices
        (user_id, client_name, client_rfc, concept, subtotal, iva, total,
         facturama_id, facturama_uuid, folio, pdf_url, xml_url, facturama_status,
         status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pendiente', ?)`
    )
    .run(
      req.user.sub,
      client_name,
      client_rfc || null,
      concept,
      subtotal,
      iva,
      total,
      cfdi.facturama_id,
      cfdi.uuid,
      cfdi.folio,
      cfdi.pdf_url,
      cfdi.xml_url,
      cfdi.status,
      created_at
    );

  const invoiceId = Number(info.lastInsertRowid);
  const link = await createPaymentLink({ invoiceId, publicBaseUrl });

  db.prepare("UPDATE invoices SET pay_token = ?, payment_link = ?, payment_provider = ? WHERE id = ?").run(
    link.token,
    link.url,
    link.provider,
    invoiceId
  );

  const invoice = db.prepare("SELECT * FROM invoices WHERE id = ?").get(invoiceId);
  res.status(201).json({ invoice, facturama_message: cfdi.message });
});

module.exports = router;

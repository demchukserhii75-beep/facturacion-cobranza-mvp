const express = require("express");
const { db } = require("../db");
const { hashPassword, verifyPassword, signToken } = require("../auth");

const router = express.Router();

router.post("/register", async (req, res) => {
  const { business_name, email, password } = req.body || {};
  if (!business_name || !email || !password) {
    return res.status(400).json({ error: "Falta nombre del negocio, email o contrasena" });
  }

  const existing = await db.execute({ sql: "SELECT id FROM users WHERE email = ?", args: [email] });
  if (existing.rows.length > 0) {
    return res.status(409).json({ error: "Ya existe una cuenta con ese email" });
  }

  const password_hash = await hashPassword(password);
  const created_at = new Date().toISOString();
  const info = await db.execute({
    sql: "INSERT INTO users (business_name, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
    args: [business_name, email, password_hash, created_at],
  });

  const user = { id: Number(info.lastInsertRowid), email, business_name };
  res.status(201).json({ token: signToken(user), user });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "Falta email o contrasena" });
  }

  const result = await db.execute({ sql: "SELECT * FROM users WHERE email = ?", args: [email] });
  const user = result.rows[0];
  if (!user) {
    return res.status(401).json({ error: "Email o contrasena incorrectos" });
  }

  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) {
    return res.status(401).json({ error: "Email o contrasena incorrectos" });
  }

  res.json({
    token: signToken(user),
    user: { id: user.id, email: user.email, business_name: user.business_name },
  });
});

module.exports = router;

const path = require("node:path");
const fs = require("node:fs");
const { createClient } = require("@libsql/client");

const usingTurso = Boolean(process.env.TURSO_DATABASE_URL);

let url = process.env.TURSO_DATABASE_URL;
if (!usingTurso) {
  // En Vercel el disco es de solo lectura (no se puede crear data/app.db), asi que sin Turso
  // configurado usamos una base en memoria: la app funciona para probarla, pero cada
  // invocacion nueva de la funcion serverless empieza en blanco. Conectar Turso soluciona esto.
  try {
    const dataDir = path.join(__dirname, "..", "data");
    fs.mkdirSync(dataDir, { recursive: true });
    url = `file:${path.join(dataDir, "app.db")}`;
  } catch {
    url = ":memory:";
  }
}

const db = createClient(
  usingTurso ? { url, authToken: process.env.TURSO_AUTH_TOKEN } : { url }
);

let readyPromise = null;

function init() {
  if (!readyPromise) {
    readyPromise = db.batch(
      [
        `CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          business_name TEXT NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          created_at TEXT NOT NULL
        )`,
        `CREATE TABLE IF NOT EXISTS invoices (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          client_name TEXT NOT NULL,
          client_rfc TEXT,
          concept TEXT NOT NULL,
          subtotal REAL NOT NULL,
          iva REAL NOT NULL,
          total REAL NOT NULL,
          facturama_id TEXT,
          facturama_uuid TEXT,
          folio TEXT,
          pdf_url TEXT,
          xml_url TEXT,
          facturama_status TEXT NOT NULL DEFAULT 'no_conectado',
          pay_token TEXT UNIQUE,
          payment_link TEXT,
          payment_provider TEXT NOT NULL DEFAULT 'interno',
          status TEXT NOT NULL DEFAULT 'pendiente',
          created_at TEXT NOT NULL,
          paid_at TEXT
        )`,
      ],
      "write"
    );
  }
  return readyPromise;
}

module.exports = { db, init, usingTurso };

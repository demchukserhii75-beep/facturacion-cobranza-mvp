const crypto = require("node:crypto");

const KLU_API_KEY = process.env.KLU_API_KEY || "";
const KLU_API_BASE_URL = process.env.KLU_API_BASE_URL || "";

function isKluConfigured() {
  return Boolean(KLU_API_KEY && KLU_API_BASE_URL);
}

// Klu es una institucion financiera regulada (IFPE) - sus llaves de API solo se entregan
// despues de que el negocio se da de alta con ellos. Hasta que el cliente tenga esas llaves,
// esta funcion genera un link de pago real y funcional que corre en nuestro propio backend
// (misma logica que tendria un link de Klu: token unico, pagina publica, webhook al pagar).
// El dia que haya llaves de Klu, este es el unico archivo que cambia.
async function createPaymentLink({ invoiceId, publicBaseUrl }) {
  if (isKluConfigured()) {
    // Punto de enganche real para Klu una vez que el cliente tenga cuenta y llaves.
    // La forma exacta del request la da Klu en su portal de desarrolladores al darse de alta.
    throw new Error("Integracion con Klu configurada pero no implementada todavia - agregar llamada real aqui");
  }

  const token = crypto.randomBytes(8).toString("hex");
  return {
    provider: "interno",
    token,
    url: `${publicBaseUrl}/pay/${token}`,
  };
}

module.exports = { createPaymentLink, isKluConfigured };

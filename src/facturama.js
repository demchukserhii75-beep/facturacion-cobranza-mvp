const crypto = require("node:crypto");

const BASE_URL = process.env.FACTURAMA_BASE_URL || "https://apisandbox.facturama.mx";
const USER = process.env.FACTURAMA_USER || "";
const PASS = process.env.FACTURAMA_PASS || "";

const ISSUER_RFC = process.env.ISSUER_RFC || "EKU9003173C9";
const ISSUER_NAME = process.env.ISSUER_NAME || "EMPRESA DE PRUEBAS SA DE CV";
const ISSUER_FISCAL_REGIME = process.env.ISSUER_FISCAL_REGIME || "601";

function isConfigured() {
  return Boolean(USER && PASS);
}

function buildCfdiPayload({ clientName, clientRfc, concept, subtotal, iva, total }) {
  return {
    NameId: "1",
    Serie: "COB",
    Currency: "MXN",
    CfdiType: "I",
    PaymentForm: "99",
    PaymentMethod: "PPD",
    ExpeditionPlace: "01000",
    Issuer: {
      Rfc: ISSUER_RFC,
      Name: ISSUER_NAME,
      FiscalRegime: ISSUER_FISCAL_REGIME,
    },
    Receiver: {
      Rfc: clientRfc || "XAXX010101000",
      Name: clientName,
      CfdiUse: "G03",
      FiscalRegime: "616",
      TaxZipCode: "01000",
    },
    Items: [
      {
        ProductCode: "80101500",
        Description: concept,
        UnitPrice: subtotal,
        Quantity: 1,
        Subtotal: subtotal,
        TaxObject: "02",
        Taxes: [
          { Name: "IVA", Base: subtotal, Rate: 0.16, Total: iva, IsRetention: false },
        ],
        Total: total,
      },
    ],
  };
}

// Llama de verdad al sandbox de Facturama (https://apisandbox.facturama.mx/3/cfdis) cuando
// hay credenciales configuradas. Sin credenciales, genera un folio local claramente marcado
// como "no timbrado" en vez de simular un exito falso.
async function createCfdi(invoiceData) {
  const payload = buildCfdiPayload(invoiceData);

  if (!isConfigured()) {
    return {
      connected: false,
      status: "no_conectado",
      facturama_id: null,
      uuid: null,
      folio: "LOCAL-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
      pdf_url: null,
      xml_url: null,
      raw: null,
      message: "Sin FACTURAMA_USER/FACTURAMA_PASS configurados. Este folio es local, no es un CFDI valido.",
    };
  }

  const authHeader = "Basic " + Buffer.from(`${USER}:${PASS}`).toString("base64");
  const res = await fetch(`${BASE_URL}/3/cfdis`, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const body = await res.json().catch(() => null);

  if (!res.ok) {
    return {
      connected: true,
      status: "error_facturama",
      facturama_id: null,
      uuid: null,
      folio: null,
      pdf_url: null,
      xml_url: null,
      raw: body,
      message: body?.Message || `Facturama respondio ${res.status}`,
    };
  }

  return {
    connected: true,
    status: "timbrada",
    facturama_id: body?.Id || null,
    uuid: body?.Complement?.TaxStamp?.Uuid || body?.Uuid || null,
    folio: body?.Folio || payload.Folio || null,
    pdf_url: body?.Id ? `${BASE_URL}/api/Cfdi/pdf/issued/${body.Id}` : null,
    xml_url: body?.Id ? `${BASE_URL}/api/Cfdi/xml/issued/${body.Id}` : null,
    raw: body,
    message: "CFDI timbrado en el sandbox de Facturama",
  };
}

module.exports = { createCfdi, isConfigured, buildCfdiPayload };

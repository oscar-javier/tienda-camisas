const crypto = require("node:crypto");
const { verificarLimitePeticiones } = require("./_rate-limit.js");

const PROVEEDOR_SIMULACION = "estampa_demo_simulator";
const CLAVES_SENSIBLES = new Set([
  "card",
  "cardnumber",
  "pan",
  "cvv",
  "cvc",
  "securitycode",
  "exp",
  "expiry",
  "expiration",
  "expirationdate",
]);

function calcularFirmaHmac(payloadCanonico, secreto) {
  if (!secreto) {
    throw new Error("PAYMENT_WEBHOOK_SECRET no está configurado");
  }
  return crypto.createHmac("sha256", String(secreto)).update(String(payloadCanonico)).digest("hex");
}

function verificarFirmaHmac(payloadCanonico, firmaRecibida, secreto) {
  const firmaLimpia = String(firmaRecibida || "").trim().toLowerCase();
  if (!secreto || !/^[a-f0-9]{64}$/.test(firmaLimpia)) return false;
  const esperada = calcularFirmaHmac(payloadCanonico, secreto);
  return crypto.timingSafeEqual(Buffer.from(esperada, "hex"), Buffer.from(firmaLimpia, "hex"));
}

function contieneDatosSensiblesTarjeta(cuerpo) {
  if (!cuerpo || typeof cuerpo !== "object") return false;
  const pendientes = [cuerpo];
  const visitados = new Set();
  while (pendientes.length) {
    const actual = pendientes.pop();
    if (!actual || typeof actual !== "object" || visitados.has(actual)) continue;
    visitados.add(actual);
    for (const [clave, valor] of Object.entries(actual)) {
      const claveNormalizada = clave.toLowerCase().replace(/[^a-z]/g, "");
      if (CLAVES_SENSIBLES.has(claveNormalizada)) return true;
      if (valor && typeof valor === "object") pendientes.push(valor);
    }
  }
  return false;
}

function responderJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  if (typeof res.json === "function") return res.json(data);
  res.end(JSON.stringify(data));
  return data;
}

async function leerCuerpoJson(req) {
  if (req && req.body && typeof req.body === "object") return req.body;
  if (req && typeof req.body === "string") return JSON.parse(req.body);
  if (!req || typeof req.on !== "function") return {};
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 32_768) reject(new Error("Payload demasiado grande"));
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

async function handler(req, res) {
  const rateLimit = verificarLimitePeticiones(req, res, { limite: 20, ventanaMs: 60_000 });
  if (!rateLimit.permitido) {
    return;
  }

  if (!req || req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return responderJson(res, 405, { ok: false, error: "Método no permitido" });
  }

  let cuerpo;
  try {
    cuerpo = await leerCuerpoJson(req);
  } catch (_error) {
    return responderJson(res, 400, { ok: false, error: "JSON inválido" });
  }

  if (contieneDatosSensiblesTarjeta(cuerpo)) {
    return responderJson(res, 400, {
      ok: false,
      error: "Modo simulación: no envíes número completo de tarjeta ni código de seguridad al servidor.",
    });
  }

  const token = String(cuerpo.payment_token || "").trim();
  const last4 = String(cuerpo.card_last4 || "").trim();
  const amount = Number(cuerpo.amount);
  if (
    !/^tok_estampa_[a-zA-Z0-9_-]{6,128}$/.test(token) ||
    !/^\d{4}$/.test(last4) ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    return responderJson(res, 400, { ok: false, error: "Parámetros de simulación incompletos o inválidos." });
  }

  const firmaHeader = req.headers && (req.headers["x-payment-signature"] || req.headers["X-Payment-Signature"]);
  if (firmaHeader !== undefined) {
    const secreto = process.env.PAYMENT_WEBHOOK_SECRET;
    if (!secreto) {
      return responderJson(res, 503, { ok: false, error: "Verificación HMAC no configurada." });
    }
    const canonico = `${token}:${last4}:${amount.toFixed(2)}`;
    if (!verificarFirmaHmac(canonico, firmaHeader, secreto)) {
      return responderJson(res, 401, { ok: false, error: "Firma HMAC de simulación inválida." });
    }
  }

  const paymentReference = `sim_pay_${crypto.createHash("sha256").update(token).digest("hex").slice(0, 20)}`;
  return responderJson(res, 200, {
    ok: true,
    payment_reference: paymentReference,
    payment_provider: PROVEEDOR_SIMULACION,
    payment_status: "autorizado",
    card_last4: last4,
    simulated: true,
  });
}

handler.calcularFirmaHmac = calcularFirmaHmac;
handler.verificarFirmaHmac = verificarFirmaHmac;
handler.contieneDatosSensiblesTarjeta = contieneDatosSensiblesTarjeta;

module.exports = handler;

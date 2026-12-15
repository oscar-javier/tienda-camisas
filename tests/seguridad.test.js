const test = require("node:test");
const assert = require("node:assert/strict");
const seguridad = require("../js/seguridad.js");
const { verificarLimitePeticiones, limpiarRegistrosRateLimit } = require("../api/_rate-limit.js");
const pagosCliente = require("../integrations/pagos.js");
const confirmarPagoHandler = require("../api/confirmar-pago.js");

test("calcularHuellaSha256 genera hash deterministico de 64 caracteres hex", async () => {
  const h1 = await seguridad.calcularHuellaSha256({ orden: "ORD-101", total: 450 });
  const h2 = await seguridad.calcularHuellaSha256({ orden: "ORD-101", total: 450 });
  assert.equal(h1.length, 64);
  assert.equal(h1, h2);
});

test("cifrarDatoSensible y descifrarDatoSensible protegen informacion con AES-256-GCM", async () => {
  const paquete = await seguridad.cifrarDatoSensible({ direccion: "Col. Trejo, SPS", telefono: "9999-0000" }, "clave-secreta-demo");
  assert.equal(paquete.alg, "AES-256-GCM");
  assert.ok(paquete.iv);
  assert.ok(paquete.salt);

  const recuperado = await seguridad.descifrarDatoSensible(paquete, "clave-secreta-demo");
  assert.deepEqual(recuperado, { direccion: "Col. Trejo, SPS", telefono: "9999-0000" });

  await assert.rejects(() => seguridad.descifrarDatoSensible(paquete, "clave-incorrecta"));
});

test("puedeVerFactura restringe acceso al propietario del pedido o administrador", () => {
  const pedido = { id: "ord-1", userId: "u-10", contact: { email: "cliente@estampahn.hn" } };
  assert.equal(seguridad.puedeVerFactura({ id: "u-10", role: "cliente" }, pedido), true);
  assert.equal(seguridad.puedeVerFactura({ id: "u-99", role: "cliente", email: "otro@estampahn.hn" }, pedido), false);
  assert.equal(seguridad.puedeVerFactura({ id: "u-admin", role: "admin" }, pedido), true);
  assert.equal(seguridad.puedeVerFactura(null, pedido), false);
});

test("verificarLimitePeticiones bloquea exceso de solicitudes con codigo 429 y Retry-After", () => {
  limpiarRegistrosRateLimit();
  const req = { headers: { "x-forwarded-for": "190.5.10.20" } };
  const headers = {};
  const res = {
    statusCode: 200,
    setHeader(k, v) {
      headers[k] = v;
    },
    end() {},
  };

  assert.equal(verificarLimitePeticiones(req, res, { limite: 2, ventanaMs: 60_000, ahora: 1000 }).permitido, true);
  assert.equal(verificarLimitePeticiones(req, res, { limite: 2, ventanaMs: 60_000, ahora: 2000 }).permitido, true);

  const bloqueado = verificarLimitePeticiones(req, res, { limite: 2, ventanaMs: 60_000, ahora: 3000 });
  assert.equal(bloqueado.permitido, false);
  assert.equal(res.statusCode, 429);
  assert.ok(Number(headers["Retry-After"]) >= 1);
  limpiarRegistrosRateLimit();
});

test("tokenizarTarjeta genera token de demostración sin exponer PAN ni CVV", () => {
  const res = pagosCliente.tokenizarTarjeta({
    card: "4242 4242 4242 4242",
    exp: "12/30",
    cvv: "123",
    holder: "Oscar Valdez",
  });
  assert.equal(res.ok, true);
  assert.match(res.tokenPayload.token, /^tok_estampa_/);
  assert.equal(res.tokenPayload.last4, "4242");
  assert.equal(res.tokenPayload.brand, "Visa");
  assert.equal("card" in res.tokenPayload, false);
  assert.equal("cvv" in res.tokenPayload, false);
  assert.equal("exp" in res.tokenPayload, false);
});

test("confirmar-pago rechaza datos de tarjeta y valida firma HMAC-SHA256", async () => {
  limpiarRegistrosRateLimit();
  const secretoPrevio = process.env.PAYMENT_WEBHOOK_SECRET;
  process.env.PAYMENT_WEBHOOK_SECRET = "test-payment-secret";

  const crearRes = () => ({
    statusCode: 0,
    headers: {},
    body: null,
    setHeader(k, v) {
      this.headers[k] = v;
    },
    json(data) {
      this.body = data;
      return data;
    },
    end(raw) {
      this.body = JSON.parse(raw);
      return this.body;
    },
  });

  try {
    const resPci = crearRes();
    await confirmarPagoHandler(
      {
        method: "POST",
        headers: { "x-forwarded-for": "190.5.10.55" },
        body: {
          payment_token: "tok_estampa_123456",
          card_last4: "4242",
          amount: 500,
          card: "4242424242424242",
          cvv: "123",
        },
      },
      resPci,
    );
    assert.equal(resPci.statusCode, 400);
    assert.match(resPci.body.error, /PAN|código de seguridad/);

    const canonico = "tok_estampa_abcdef123456:4242:500.00";
    const firmaValida = confirmarPagoHandler.calcularFirmaHmac(canonico, process.env.PAYMENT_WEBHOOK_SECRET);
    const resFirmaMala = crearRes();
    await confirmarPagoHandler(
      {
        method: "POST",
        headers: {
          "x-forwarded-for": "190.5.10.56",
          "x-payment-signature": "0".repeat(64),
        },
        body: { payment_token: "tok_estampa_abcdef123456", card_last4: "4242", amount: 500 },
      },
      resFirmaMala,
    );
    assert.equal(resFirmaMala.statusCode, 401);

    const resOk = crearRes();
    await confirmarPagoHandler(
      {
        method: "POST",
        headers: {
          "x-forwarded-for": "190.5.10.57",
          "x-payment-signature": firmaValida,
        },
        body: { payment_token: "tok_estampa_abcdef123456", card_last4: "4242", amount: 500 },
      },
      resOk,
    );
    assert.equal(resOk.statusCode, 200);
    assert.equal(resOk.body.ok, true);
    assert.equal(resOk.body.payment_status, "autorizado");
    assert.equal(resOk.body.card_last4, "4242");
    assert.match(resOk.body.payment_reference, /^sim_pay_/);
    assert.equal(resOk.body.simulated, true);
  } finally {
    if (secretoPrevio === undefined) delete process.env.PAYMENT_WEBHOOK_SECRET;
    else process.env.PAYMENT_WEBHOOK_SECRET = secretoPrevio;
    limpiarRegistrosRateLimit();
  }
});

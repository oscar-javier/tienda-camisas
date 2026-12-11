const test = require("node:test");
const assert = require("node:assert/strict");
const seguridad = require("../js/seguridad.js");
const { verificarLimitePeticiones, limpiarRegistrosRateLimit } = require("../api/_rate-limit.js");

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

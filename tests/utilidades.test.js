const test = require("node:test");
const assert = require("node:assert/strict");

globalThis.window = {};
const {
  formatearMoneda,
  escaparHtml,
  normalizarTexto,
  esCorreoValido,
} = require("../js/utilidades.js");

test("formatearMoneda formatea valores numericos y maneja entradas invalidas", () => {
  assert.equal(formatearMoneda(350), "L 350.00");
  assert.equal(formatearMoneda(199.5), "L 199.50");
  assert.equal(formatearMoneda(1000), "L 1,000.00");
  assert.equal(formatearMoneda("no-valido"), "L 0.00");
});

test("escaparHtml neutraliza caracteres especiales para prevenir XSS", () => {
  const entrada = `<script>alert("xss")</script>'&`;
  assert.equal(escaparHtml(entrada), "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;&#39;&amp;");
});

test("normalizarTexto elimina acentos, mayusculas y espacios extremos", () => {
  assert.equal(normalizarTexto("  Camisa Algodón Clásica  "), "camisa algodon clasica");
});

test("esCorreoValido distingue correos validos e invalidos", () => {
  assert.equal(esCorreoValido("cliente@estampahn.com"), true);
  assert.equal(esCorreoValido("correo-invalido@"), false);
  assert.equal(esCorreoValido(""), false);
});

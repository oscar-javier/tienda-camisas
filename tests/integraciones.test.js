const test = require("node:test");
const assert = require("node:assert/strict");
const whatsapp = require("../integrations/whatsapp.js");

test("construirResumenPersonalizacion formatea estilo de camisa, color, talla, diseño y texto", () => {
  const resumen = whatsapp.construirResumenPersonalizacion({
    estilo: "Oversize",
    color: "Negro",
    talla: "xl",
    diseno: "Escudo Running",
    texto: "SPS 10K",
  });

  assert.match(resumen, /Estilo de la camisa: Oversize/);
  assert.match(resumen, /Color: Negro/);
  assert.match(resumen, /Talla: XL/);
  assert.match(resumen, /Diseño: Escudo Running/);
  assert.match(resumen, /Texto estampado: "SPS 10K"/);
});

test("generarUrlWhatsApp construye enlace wa.me codificado con numero limpio", () => {
  const url = whatsapp.generarUrlWhatsApp(
    { estilo: "Polo", color: "Blanco", talla: "M", diseno: "Logo" },
    "+504 9876-5432",
  );

  assert.ok(url.startsWith("https://wa.me/50498765432?text="));
  const decodificado = decodeURIComponent(url.split("?text=")[1]);
  assert.match(decodificado, /Estilo de la camisa: Polo/);
  assert.match(decodificado, /Color: Blanco/);
});

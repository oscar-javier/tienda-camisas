const { describe, test } = require("node:test");
const assert = require("node:assert/strict");

globalThis.window = globalThis.window || {};
require("../js/precios.js");

const { REGLAS_PRECIO, calcularPrecioUnitarioCamisa } = globalThis.window.EstampaPrecios;

describe("Cálculo de precio unitario de camisas (js/precios.js)", () => {
  test("devuelve el precio base cuando no hay personalización ni talla extra", () => {
    const total = calcularPrecioUnitarioCamisa(
      { price: 350, design: "original" },
      { size: "M", design: "original", text: "" }
    );
    assert.equal(total, 350);
  });

  test("suma el recargo por texto personalizado", () => {
    const total = calcularPrecioUnitarioCamisa(
      { price: 350, design: "original" },
      { size: "L", design: "original", text: "Estampa HN" }
    );
    assert.equal(total, 350 + REGLAS_PRECIO.extraTextoPersonalizado);
  });

  test("no cobra recargo de texto cuando text es vacío o indefinido", () => {
    const total = calcularPrecioUnitarioCamisa(
      { price: 350, design: "original" },
      { size: "S", design: "original" }
    );
    assert.equal(total, 350);
  });

  test("suma el recargo por cambio de diseño respecto al diseño base", () => {
    const total = calcularPrecioUnitarioCamisa(
      { price: 350, design: "original" },
      { size: "M", design: "minimal-geometrico", text: "" }
    );
    assert.equal(total, 350 + REGLAS_PRECIO.extraCambioDiseno);
  });

  test("no cobra recargo de diseño si el diseño elegido es igual al base", () => {
    const total = calcularPrecioUnitarioCamisa(
      { price: 400, design: "retro-90" },
      { size: "M", design: "retro-90", text: "" }
    );
    assert.equal(total, 400);
  });

  test("aplica recargo por talla XL y XXL", () => {
    const totalXL = calcularPrecioUnitarioCamisa(
      { price: 350, design: "original" },
      { size: "XL", design: "original", text: "" }
    );
    const totalXXL = calcularPrecioUnitarioCamisa(
      { price: 350, design: "original" },
      { size: "XXL", design: "original", text: "" }
    );
    assert.equal(totalXL, 350 + REGLAS_PRECIO.extraTallaGrande);
    assert.equal(totalXXL, 350 + REGLAS_PRECIO.extraTallaGrande);
  });

  test("acumula correctamente diseño personalizado, texto y talla XXL", () => {
    const total = calcularPrecioUnitarioCamisa(
      { price: 380, design: "original" },
      { size: "XXL", design: "urbano-neon", text: "Catracho" }
    );
    const esperado =
      380 +
      REGLAS_PRECIO.extraCambioDiseno +
      REGLAS_PRECIO.extraTextoPersonalizado +
      REGLAS_PRECIO.extraTallaGrande;
    assert.equal(total, esperado);
  });

  test("maneja entradas incompletas o nulas sin devolver NaN", () => {
    const total = calcularPrecioUnitarioCamisa(null);
    assert.equal(Number.isNaN(total), false);
    assert.equal(total, 0);
  });
});

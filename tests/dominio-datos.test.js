const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function cargarDominioDatosAislado() {
  const rutaArchivo = path.join(__dirname, "..", "js", "dominio-datos.js");
  const codigo = fs.readFileSync(rutaArchivo, "utf8");

  const contexto = {
    console,
    Math,
    Date,
    JSON,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    setTimeout,
    clearTimeout,
    document: {
      querySelector: () => null,
      querySelectorAll: () => [],
      documentElement: { cloneNode: () => ({ querySelector: () => ({ textContent: "" }), querySelectorAll: () => [], outerHTML: "" }) },
    },
    localStorage: {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    },
    COLORS: {
      Blanco: "#ffffff",
      Negro: "#111111",
      "Azul marino": "#1b365d",
    },
    lum: (hex) => (hex === "#ffffff" ? 1 : 0.1),
    esc: (valor) =>
      String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;"),
    S: { qaRunning: false },
    perfilesAcceso: { tienePermiso: () => false },
    EstampaCarrito: {
      limpiarTextoPersonalizado: (t) => String(t || "").trim(),
      suscribir: () => {},
      agregarItemCarrito: () => ({ ok: true }),
      actualizarCantidadCarrito: () => {},
      calcularDesgloseCarrito: () => ({ total: 0 }),
    },
    EstampaCatalogo: {
      buscarYOrdenarProductos: () => [],
      coincideFiltrosProducto: () => true,
      ordenarProductos: (arr) => arr,
      crearCacheCatalogo: () => ({ obtener: async () => ({ datos: [] }), invalidar: () => {} }),
    },
    EstampaPrecios: {
      calcularPrecioUnitarioCamisa: () => 250,
    },
    calcularPrecioUnitarioCamisa: () => 250,
    buscarYOrdenarProductos: () => [],
  };

  contexto.window = contexto;
  contexto.globalThis = contexto;

  vm.createContext(contexto);
  vm.runInContext(
    `${codigo}\n;globalThis.__exportsDominio = { esRegistroConIdValido, esEstructuraDbValida, validarContrasena, verificarConsistenciaPuntos, shirtSVG };`,
    contexto,
    { filename: rutaArchivo },
  );

  return contexto.__exportsDominio;
}

const dominio = cargarDominioDatosAislado();

describe("Funciones puras de dominio y validación (js/dominio-datos.js)", () => {
  test("esRegistroConIdValido acepta IDs string no vacíos o numéricos finitos", () => {
    assert.equal(dominio.esRegistroConIdValido({ id: "u-101" }), true);
    assert.equal(dominio.esRegistroConIdValido({ id: 42 }), true);
    assert.equal(dominio.esRegistroConIdValido({ id: "   " }), false);
    assert.equal(dominio.esRegistroConIdValido({ id: NaN }), false);
    assert.equal(dominio.esRegistroConIdValido(null), false);
    assert.equal(dominio.esRegistroConIdValido([]), false);
  });

  test("esEstructuraDbValida verifica integridad de colecciones y settings", () => {
    const dbValida = {
      users: [{ id: "u-1", name: "Oscar" }],
      products: [{ id: "p-1", name: "Camisa" }],
      orders: [{ id: "o-1", total: 300 }],
      cart: [],
      coupons: [],
      mails: [],
      settings: { checks: {} },
    };

    assert.equal(dominio.esEstructuraDbValida(dbValida), true);
    assert.equal(dominio.esEstructuraDbValida({ ...dbValida, users: [{ sinId: true }] }), false);
    assert.equal(dominio.esEstructuraDbValida({ ...dbValida, settings: [] }), false);
    assert.equal(dominio.esEstructuraDbValida(null), false);
  });

  test("validarContrasena exige longitud mínima y combinación de mayúsculas, minúsculas y números", () => {
    assert.equal(dominio.validarContrasena("Abc1234"), "La contraseña debe tener al menos 8 caracteres.");
    assert.equal(dominio.validarContrasena("A".repeat(73)), "Contraseña demasiado larga.");
    assert.equal(dominio.validarContrasena("todominuscula1"), "Usa mayúsculas, minúsculas y números.");
    assert.equal(dominio.validarContrasena("SinNumeros"), "Usa mayúsculas, minúsculas y números.");
    assert.equal(dominio.validarContrasena("Segura2026"), "");
  });

  test("verificarConsistenciaPuntos concilia saldo disponible y pendiente contra el ledger", () => {
    const usuarioConsistente = {
      points: 70,
      pending: 20,
      ledger: [
        { type: "ganado", pts: 50 },
        { type: "liberado", pts: 40 },
        { type: "canjeado", pts: -20 },
        { type: "pendiente", pts: 60 },
      ],
    };

    assert.equal(dominio.verificarConsistenciaPuntos(usuarioConsistente), true);
    assert.equal(dominio.verificarConsistenciaPuntos({ ...usuarioConsistente, points: 99 }), false);
    assert.equal(dominio.verificarConsistenciaPuntos({ ...usuarioConsistente, pending: 0 }), false);
  });

  test("shirtSVG genera vista previa vectorial escapando caracteres HTML peligrosos", () => {
    const svg = dominio.shirtSVG("Negro", "🦜", '<script>alert(1)</script>');
    assert.match(svg, /^<svg class="shirt"/);
    assert.match(svg, /fill="#111111"/);
    assert.match(svg, /fill="#ffffff"/);
    assert.ok(!svg.includes("<script>"));
    assert.match(svg, /&lt;script&gt;/);
  });
});

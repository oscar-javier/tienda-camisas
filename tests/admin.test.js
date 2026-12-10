const test = require("node:test");
const assert = require("node:assert/strict");

const {
  validarPrecioYStock,
  validarDatosNuevoProducto,
  calcularResumenVentas,
} = require("../js/admin.js");

test("validarPrecioYStock acepta precios positivos y stock no negativo", () => {
  assert.equal(validarPrecioYStock(350, 10).ok, true);
  assert.equal(validarPrecioYStock(420, 0).ok, true);
  assert.equal(validarPrecioYStock(0, 5).ok, false);
  assert.equal(validarPrecioYStock(350, -1).ok, false);
});

test("validarDatosNuevoProducto valida campos requeridos y rechaza datos incompletos", () => {
  const opciones = { categoriasValidas: ["Basicas"] };
  const productoValido = validarDatosNuevoProducto(
    {
      name: "  Camisa Algodon Premium  ",
      category: "Basicas",
      price: 390,
      stock: 15,
    },
    opciones,
  );
  const productoInvalido = validarDatosNuevoProducto(
    {
      name: "",
      category: "Basicas",
      price: -50,
      stock: -3,
    },
    opciones,
  );

  assert.equal(productoValido.ok, true);
  assert.deepEqual(productoValido.datos, {
    name: "Camisa Algodon Premium",
    category: "Basicas",
    design: "",
    precio: 390,
    stock: 15,
  });
  assert.equal(productoInvalido.ok, false);
});

test("calcularResumenVentas suma pedidos pagados y maneja listas vacías", () => {
  const pedidos = [
    { id: "o1", total: 500, status: "Pagado", ts: 1 },
    { id: "o2", total: 850, status: "Pendiente", ts: 3 },
    { id: "o3", total: 350, status: "Pagado", ts: 2 },
  ];

  const resumen = calcularResumenVentas(pedidos);
  const resumenVacio = calcularResumenVentas([]);

  assert.equal(resumen.totalOrdenes, 3);
  assert.equal(resumen.ventasPagadas, 850);
  assert.deepEqual(
    resumen.ordenesRecientes.map((pedido) => pedido.id),
    ["o2", "o3", "o1"],
  );
  assert.deepEqual(resumenVacio, {
    totalOrdenes: 0,
    ventasPagadas: 0,
    ordenesRecientes: [],
  });
});

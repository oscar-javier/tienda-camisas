const test = require("node:test");
const assert = require("node:assert/strict");

const {
  buscarYOrdenarProductos,
  coincideFiltrosProducto,
  ordenarProductos,
  registrarCriterioOrden,
} = require("../js/catalogo.js");

const muestraProductos = [
  {
    id: "p1",
    name: "Camisa Blanca Clásica",
    cat: "Basicas",
    price: 350,
    stock: 10,
    colors: ["Blanco"],
    sizes: ["M", "L"],
  },
  {
    id: "p2",
    name: "Camisa Negra Oversize",
    cat: "Urbana",
    price: 480,
    stock: 4,
    colors: ["Negro"],
    sizes: ["XL"],
  },
  {
    id: "p3",
    name: "Polo Azul Marino",
    cat: "Formal",
    price: 520,
    stock: 0,
    colors: ["Azul marino"],
    sizes: ["M"],
  },
];

test("buscarYOrdenarProductos busca todas las palabras sin distinguir acentos", () => {
  const encontrados = buscarYOrdenarProductos(muestraProductos, { q: "clasica blanca" });
  assert.deepEqual(encontrados.map((producto) => producto.id), ["p1"]);
  assert.deepEqual(buscarYOrdenarProductos(muestraProductos, { q: "polo blanca" }), []);
});

test("coincideFiltrosProducto combina categoría, color, talla y rango de precio", () => {
  assert.equal(
    coincideFiltrosProducto(muestraProductos[1], {
      cat: "Urbana",
      color: "Negro",
      size: "XL",
      min: "400",
      max: "500",
    }),
    true,
  );
  assert.equal(
    coincideFiltrosProducto(muestraProductos[1], {
      cat: "Urbana",
      color: "Negro",
      size: "M",
      min: "400",
      max: "500",
    }),
    false,
  );
});

test("ordenarProductos ordena por precio ascendente y descendente sin mutar el arreglo original", () => {
  const original = [...muestraProductos];
  const asc = ordenarProductos(muestraProductos, "pa");
  const desc = ordenarProductos(muestraProductos, "pd");

  assert.deepEqual(asc.map((producto) => producto.id), ["p1", "p2", "p3"]);
  assert.deepEqual(desc.map((producto) => producto.id), ["p3", "p2", "p1"]);
  assert.deepEqual(muestraProductos, original);
});

test("registrarCriterioOrden permite extender los criterios sin modificar el núcleo", () => {
  registrarCriterioOrden("stock-desc", (a, b) => (b.stock || 0) - (a.stock || 0));
  const ordenados = buscarYOrdenarProductos(muestraProductos, { sort: "stock-desc" });

  assert.deepEqual(ordenados.map((producto) => producto.id), ["p1", "p2", "p3"]);
});

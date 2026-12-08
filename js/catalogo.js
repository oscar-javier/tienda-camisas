(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.EstampaCatalogo = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";

  const INDICE_BUSQUEDA_PRODUCTOS = new WeakMap();

  const ORDEN_CATALOGO = Object.freeze({
    precioAscendente: "pa",
    precioDescendente: "pd",
    nombreAscendente: "n",
    mejorValorados: "r",
  });

  const normalizarTexto = (texto) =>
    String(texto || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();

  // Registro extensible de comparadores de ordenamiento (Principio Abierto/Cerrado - OCP)
  const comparadoresOrden = new Map([
    [ORDEN_CATALOGO.precioAscendente, (a, b) => a.price - b.price],
    [ORDEN_CATALOGO.precioDescendente, (a, b) => b.price - a.price],
    [ORDEN_CATALOGO.nombreAscendente, (a, b) => a.name.localeCompare(b.name, "es")],
    [ORDEN_CATALOGO.mejorValorados, (a, b) => b.rating - a.rating],
  ]);

  function registrarCriterioOrden(criterio, comparador) {
    if (typeof comparador === "function") {
      comparadoresOrden.set(criterio, comparador);
    }
  }

  function obtenerTextoIndexadoProducto(producto) {
    let textoIndexado = INDICE_BUSQUEDA_PRODUCTOS.get(producto);
    if (!textoIndexado) {
      textoIndexado = normalizarTexto(`${producto.name} ${producto.cat} ${producto.tags || ""}`);
      INDICE_BUSQUEDA_PRODUCTOS.set(producto, textoIndexado);
    }
    return textoIndexado;
  }

  function coincideFiltrosProducto(producto, filtros = {}, palabrasBusqueda = []) {
    if (filtros.cat && producto.cat !== filtros.cat) return false;
    if (filtros.color && (!Array.isArray(producto.colors) || !producto.colors.includes(filtros.color))) return false;
    if (filtros.size && (!Array.isArray(producto.sizes) || !producto.sizes.includes(filtros.size))) return false;
    if (filtros.min !== "" && filtros.min != null && producto.price < Number(filtros.min)) return false;
    if (filtros.max !== "" && filtros.max != null && producto.price > Number(filtros.max)) return false;

    if (palabrasBusqueda.length > 0) {
      const textoProducto = obtenerTextoIndexadoProducto(producto);
      return palabrasBusqueda.every((palabra) => textoProducto.includes(palabra));
    }
    return true;
  }

  function ordenarProductos(productos, criterioOrden) {
    const copia = [...productos];
    const comparador = comparadoresOrden.get(criterioOrden);
    if (comparador) {
      copia.sort(comparador);
    }
    return copia;
  }

  function buscarYOrdenarProductos(productos, filtros = {}) {
    const lista = Array.isArray(productos) ? productos : [];
    const palabrasBusqueda = normalizarTexto(filtros.q).split(/\s+/).filter(Boolean);
    const filtrados = lista
      .filter((producto) => producto && producto.active !== false)
      .filter((producto) => coincideFiltrosProducto(producto, filtros, palabrasBusqueda));
    return ordenarProductos(filtrados, filtros.sort || "rel");
  }

  return Object.freeze({
    ORDEN_CATALOGO,
    normalizarTexto,
    registrarCriterioOrden,
    coincideFiltrosProducto,
    ordenarProductos,
    buscarYOrdenarProductos,
  });
});

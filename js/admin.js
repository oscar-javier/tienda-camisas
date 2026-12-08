(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.EstampaAdmin = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";

  const normalizar = (texto) =>
    String(texto || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();

  function validarPrecioYStock(precioCrudo, stockCrudo) {
    if (String(precioCrudo || "").trim() === "") {
      return { ok: false, error: "Ingresa un precio válido (mínimo L 1)." };
    }
    const precio = Number(precioCrudo);
    if (!Number.isFinite(precio) || precio < 1) {
      return { ok: false, error: "El precio debe ser de al menos L 1." };
    }
    if (String(stockCrudo == null ? "" : stockCrudo).trim() === "") {
      return { ok: false, error: "Ingresa el stock disponible." };
    }
    const stock = Number(stockCrudo);
    if (!Number.isInteger(stock) || stock < 0) {
      return { ok: false, error: "El stock debe ser un entero mayor o igual a 0." };
    }
    return { ok: true, precio, stock };
  }

  function validarDatosNuevoProducto(
    { name, category, design, price, stock },
    { categoriasValidas = [], productosExistentes = [] } = {},
  ) {
    const nombreLimpio = String(name || "").trim();
    const categoriaLimpia = String(category || "").trim();
    const disenoLimpio = String(design || "").trim();

    if (nombreLimpio.length < 2 || nombreLimpio.length > 80) {
      return { ok: false, error: "El nombre debe tener entre 2 y 80 caracteres." };
    }
    if (!categoriasValidas.includes(categoriaLimpia)) {
      return { ok: false, error: "Selecciona una categoría válida." };
    }
    if (disenoLimpio.length > 12) {
      return { ok: false, error: "El icono/diseño no puede superar 12 caracteres." };
    }
    const valores = validarPrecioYStock(price, stock);
    if (!valores.ok) {
      return valores;
    }
    if (productosExistentes.some((p) => normalizar(p.name) === normalizar(nombreLimpio))) {
      return { ok: false, error: "Ya existe una camisa con ese nombre." };
    }
    return {
      ok: true,
      datos: {
        name: nombreLimpio,
        category: categoriaLimpia,
        design: disenoLimpio,
        precio: valores.precio,
        stock: valores.stock,
      },
    };
  }

  function calcularResumenVentas(ordenes = []) {
    const lista = Array.isArray(ordenes) ? ordenes : [];
    const ventasPagadas = lista
      .filter((orden) => orden && orden.status === "Pagado")
      .reduce((total, orden) => total + (Number(orden.total) || 0), 0);
    const ordenesRecientes = [...lista].sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 10);
    return {
      totalOrdenes: lista.length,
      ventasPagadas,
      ordenesRecientes,
    };
  }

  return Object.freeze({
    validarPrecioYStock,
    validarDatosNuevoProducto,
    calcularResumenVentas,
  });
});

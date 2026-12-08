(function () {
  "use strict";

  const REGLAS_PRECIO = Object.freeze({
    extraTextoPersonalizado: 35,
    extraCambioDiseno: 50,
    extraTallaGrande: 20,
    tallasConRecargo: Object.freeze(["XL", "XXL"]),
    montoEnvioGratis: 1000,
    costoEnvioEstandar: 80,
    factorIsvIncluido: 15 / 115,
    lempirasPorPuntoGanado: 10,
    puntosPorLempiraCanjeado: 10,
    porcentajeMaximoCanje: 0.5,
  });

  function calcularPrecioUnitarioCamisa(producto, configuracion = {}) {
    let precioFinal = Number(producto && producto.price) || 0;
    if (configuracion.text) {
      precioFinal += REGLAS_PRECIO.extraTextoPersonalizado;
    }
    if ((configuracion.design || "") !== (producto && producto.design ? producto.design : "")) {
      precioFinal += REGLAS_PRECIO.extraCambioDiseno;
    }
    if (REGLAS_PRECIO.tallasConRecargo.includes(configuracion.size)) {
      precioFinal += REGLAS_PRECIO.extraTallaGrande;
    }
    return precioFinal;
  }

  const apiPrecios = Object.freeze({
    REGLAS_PRECIO,
    calcularPrecioUnitarioCamisa,
  });

  if (typeof module === "object" && module.exports) {
    module.exports = apiPrecios;
  }
  if (typeof globalThis !== "undefined" && globalThis.window) {
    globalThis.window.EstampaPrecios = apiPrecios;
  }
})();

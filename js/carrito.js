(function (root, factory) {
  const preciosApi =
    typeof module === "object" && module.exports
      ? require("./precios.js")
      : root.EstampaPrecios;
  const api = factory(preciosApi);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.EstampaCarrito = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function (EstampaPrecios) {
  "use strict";

  const LIMITES_CARRITO = Object.freeze({
    cantidadMinima: 1,
    cantidadMaxima: 10,
  });

  const redondear2 = (valor) => Math.round((Number(valor) + Number.EPSILON) * 100) / 100;

  const limpiarTextoPersonalizado = (texto) =>
    String(texto || "")
      .replace(/[^\p{L}\p{N} .,!¡?¿&'\-]/gu, "")
      .slice(0, 20)
      .trim();

  // Patrón Observer para notificar cambios del carrito a la UI
  const observadores = new Set();

  function suscribir(observador) {
    if (typeof observador !== "function") return () => {};
    observadores.add(observador);
    return () => observadores.delete(observador);
  }

  function notificar(carrito, evento = "actualizado") {
    const lista = Array.isArray(carrito) ? carrito : [];
    const totalUnidades = lista.reduce((acc, item) => acc + (Number(item.qty) || 0), 0);
    for (const observador of observadores) {
      try {
        observador({ carrito: lista, totalUnidades, evento });
      } catch (_err) {
        // Aislar fallos de suscriptores de UI
      }
    }
  }

  // Patrón Strategy (OCP) para reglas de descuento extensibles
  const estrategiasDescuento = new Map();

  function registrarEstrategiaDescuento(nombre, estrategia) {
    if (typeof estrategia === "function") {
      estrategiasDescuento.set(nombre, estrategia);
    }
  }

  registrarEstrategiaDescuento("cuponPorcentaje", ({ subtotal, codigoCupon, cuponesDisponibles = [] }) => {
    if (!codigoCupon) return { coupon: null, descuento: 0 };
    const codigoNormalizado = String(codigoCupon).trim().toUpperCase();
    const cuponActivo =
      cuponesDisponibles.find((item) => item && item.code === codigoNormalizado && item.active) || null;
    const descuento = cuponActivo ? redondear2((subtotal * Number(cuponActivo.pct || 0)) / 100) : 0;
    return { coupon: cuponActivo, descuento };
  });

  registrarEstrategiaDescuento("canjePuntos", ({ montoDisponible, puntosSolicitados, usuario }) => {
    const reglas = EstampaPrecios.REGLAS_PRECIO;
    const monto = Number(montoDisponible);
    const puntosSolicitadosEnteros = Number(puntosSolicitados);
    if (
      !usuario ||
      !usuario.verified ||
      !Number.isFinite(monto) ||
      monto < 0 ||
      !Number.isFinite(puntosSolicitadosEnteros) ||
      puntosSolicitadosEnteros <= 0
    ) {
      return { puntosUsados: 0, descuento: 0 };
    }
    const topePuntosPorPedido = Math.floor(
      monto * reglas.porcentajeMaximoCanje * reglas.puntosPorLempiraCanjeado,
    );
    const puntosUsados = Math.max(
      0,
      Math.min(Math.floor(puntosSolicitadosEnteros), Number(usuario.points || 0), topePuntosPorPedido),
    );
    return {
      puntosUsados,
      descuento: redondear2(puntosUsados / reglas.puntosPorLempiraCanjeado),
    };
  });

  function calcularDescuentoCupon(subtotal, codigoCupon, cuponesDisponibles = []) {
    const estrategia = estrategiasDescuento.get("cuponPorcentaje");
    return estrategia({ subtotal, codigoCupon, cuponesDisponibles });
  }

  function calcularDescuentoPuntos(montoDisponible, puntosSolicitados, usuario) {
    const estrategia = estrategiasDescuento.get("canjePuntos");
    return estrategia({ montoDisponible, puntosSolicitados, usuario });
  }

  function agregarItem(carrito, itemSolicitado, { producto, disenosValidos = [] } = {}) {
    if (!producto) return { ok: false, error: "Producto inexistente." };
    if (!Array.isArray(producto.colors) || !producto.colors.includes(itemSolicitado.color)) {
      return { ok: false, error: "Color no disponible." };
    }
    if (!Array.isArray(producto.sizes) || !producto.sizes.includes(itemSolicitado.size)) {
      return { ok: false, error: "Talla no disponible." };
    }

    const disenoSolicitado = itemSolicitado.design || "";
    const disenoSeleccionado = disenosValidos.some((d) => d[0] === disenoSolicitado)
      ? disenoSolicitado
      : producto.design || "";
    const textoPersonalizado = limpiarTextoPersonalizado(itemSolicitado.text);
    const cantidad = Math.max(
      LIMITES_CARRITO.cantidadMinima,
      Math.min(
        LIMITES_CARRITO.cantidadMaxima,
        Number.parseInt(itemSolicitado.qty, 10) || LIMITES_CARRITO.cantidadMinima,
      ),
    );

    const lineaExistente = carrito.find(
      (linea) =>
        linea.pid === producto.id &&
        linea.color === itemSolicitado.color &&
        linea.size === itemSolicitado.size &&
        linea.design === disenoSeleccionado &&
        linea.text === textoPersonalizado,
    );

    if (lineaExistente) {
      lineaExistente.qty = Math.min(LIMITES_CARRITO.cantidadMaxima, lineaExistente.qty + cantidad);
    } else {
      carrito.push({
        pid: producto.id,
        color: itemSolicitado.color,
        size: itemSolicitado.size,
        design: disenoSeleccionado,
        text: textoPersonalizado,
        qty: cantidad,
      });
    }

    notificar(carrito, "item_agregado");
    return { ok: true };
  }

  function actualizarCantidad(carrito, indice, nuevaCantidad) {
    const linea = carrito[indice];
    if (!linea) return false;
    linea.qty = Math.max(0, Math.min(LIMITES_CARRITO.cantidadMaxima, Number(nuevaCantidad) || 0));
    if (linea.qty === 0) {
      carrito.splice(indice, 1);
    }
    notificar(carrito, "cantidad_actualizada");
    return true;
  }

  function construirLineas(items, resolverProducto) {
    return (Array.isArray(items) ? items : [])
      .map((it) => {
        const p = resolverProducto(it.pid);
        if (!p) return null;
        const unit = EstampaPrecios.calcularPrecioUnitarioCamisa(p, it);
        return { ...it, p, unit, line: redondear2(unit * it.qty) };
      })
      .filter(Boolean);
  }

  function calcularDesglose(items, { coupon = "", redeem = 0, u = null, resolverProducto, cuponesDisponibles = [] } = {}) {
    const reglas = EstampaPrecios.REGLAS_PRECIO;
    const lines = construirLineas(items, resolverProducto);
    const subtotal = redondear2(lines.reduce((acumulado, linea) => acumulado + linea.line, 0));

    const { coupon: cuponAplicado, descuento: descuentoCupon } = calcularDescuentoCupon(
      subtotal,
      coupon,
      cuponesDisponibles,
    );
    const subtotalTrasCupon = redondear2(subtotal - descuentoCupon);

    const { puntosUsados, descuento: descuentoPuntos } = calcularDescuentoPuntos(
      subtotalTrasCupon,
      redeem,
      u,
    );
    const subtotalNeto = redondear2(subtotalTrasCupon - descuentoPuntos);

    const costoEnvio =
      lines.length === 0 ? 0 : subtotalNeto >= reglas.montoEnvioGratis ? 0 : reglas.costoEnvioEstandar;
    const total = redondear2(subtotalNeto + costoEnvio);

    return {
      lines,
      subtotal,
      coupon: cuponAplicado,
      cd: descuentoCupon,
      usedPts: puntosUsados,
      pr: descuentoPuntos,
      ship: costoEnvio,
      total,
      isv: redondear2(total * reglas.factorIsvIncluido),
      earn: Math.floor(subtotalNeto / reglas.lempirasPorPuntoGanado),
    };
  }

  function sanitizarMetadatosPago(pago = {}) {
    const last4 = String(pago.last4 || "").replace(/\D/g, "").slice(-4);
    return Object.freeze({
      method: String(pago.method || "cash"),
      provider: String(pago.provider || (pago.method === "card" ? "estampa_demo_simulator" : "manual")),
      paymentReference: String(pago.paymentReference || ""),
      paymentStatus: String(pago.paymentStatus || "pendiente"),
      brand: String(pago.brand || ""),
      last4: /^\d{4}$/.test(last4) ? last4 : "",
    });
  }

  return Object.freeze({
    LIMITES_CARRITO,
    limpiarTextoPersonalizado,
    suscribir,
    notificar,
    registrarEstrategiaDescuento,
    calcularDescuentoCupon,
    calcularDescuentoPuntos,
    agregarItem,
    actualizarCantidad,
    construirLineas,
    calcularDesglose,
    sanitizarMetadatosPago,
  });
});

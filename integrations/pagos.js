(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.EstampaPagos = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";

  const PROVEEDOR_SIMULACION = "estampa_demo_simulator";
  const TARJETAS_SIMULACION = Object.freeze({
    rechazada: "4000000000000002",
    sinFondos: "4000000000009995",
  });

  function validarLuhn(numero) {
    const digitos = String(numero || "").replace(/\D/g, "");
    if (digitos.length < 13 || digitos.length > 19) return false;
    let suma = 0;
    let alternar = false;
    for (let i = digitos.length - 1; i >= 0; i -= 1) {
      let n = Number(digitos[i]);
      if (alternar) {
        n *= 2;
        if (n > 9) n -= 9;
      }
      suma += n;
      alternar = !alternar;
    }
    return suma % 10 === 0;
  }

  function validarVencimiento(exp) {
    const match = /^(\d{2})\/(\d{2})$/.exec(String(exp || "").trim());
    if (!match) return false;
    const mes = Number(match[1]);
    const anio = 2000 + Number(match[2]);
    if (mes < 1 || mes > 12) return false;
    const ahora = new Date();
    const finMes = new Date(anio, mes, 0, 23, 59, 59);
    return finMes >= ahora;
  }

  function detectarMarca(numero) {
    const digitos = String(numero || "").replace(/\D/g, "");
    if (/^4/.test(digitos)) return "Visa";
    if (/^(5[1-5]|2[2-7])/.test(digitos)) return "Mastercard";
    if (/^3[47]/.test(digitos)) return "Amex";
    return "Tarjeta";
  }

  function generarSufijoAleatorio() {
    const c = typeof globalThis !== "undefined" ? globalThis.crypto : null;
    if (!c || typeof c.getRandomValues !== "function") {
      throw new Error("Web Crypto API no disponible para generar un token de simulación");
    }
    const bytes = new Uint8Array(12);
    c.getRandomValues(bytes);
    return Array.from(bytes)
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }

  function tokenizarTarjeta({ card, exp, cvv, holder } = {}) {
    const pan = String(card || "").replace(/\D/g, "");
    if (!validarLuhn(pan)) {
      return { ok: false, error: "Número de tarjeta inválido." };
    }
    if (!validarVencimiento(exp)) {
      return { ok: false, error: "Fecha de vencimiento inválida o vencida (MM/AA)." };
    }
    if (!/^\d{3,4}$/.test(String(cvv || ""))) {
      return { ok: false, error: "CVV inválido." };
    }
    if (String(holder || "").trim().length < 2) {
      return { ok: false, error: "Escribe el nombre que aparece en la tarjeta." };
    }

    const estadoSimulado =
      pan === TARJETAS_SIMULACION.rechazada
        ? "rechazada"
        : pan === TARJETAS_SIMULACION.sinFondos
          ? "sin_fondos"
          : "autorizable";

    return {
      ok: true,
      tokenPayload: Object.freeze({
        token: `tok_estampa_${generarSufijoAleatorio()}`,
        provider: PROVEEDOR_SIMULACION,
        brand: detectarMarca(pan),
        last4: pan.slice(-4),
        estadoSimulado,
        creadoEn: new Date().toISOString(),
      }),
    };
  }

  function crearResultadoSimulado(tokenPayload) {
    return {
      ok: true,
      pago: {
        method: "card",
        provider: PROVEEDOR_SIMULACION,
        paymentReference: `sim_pay_${tokenPayload.token.slice(-16)}`,
        paymentStatus: "autorizado",
        brand: tokenPayload.brand || "Tarjeta",
        last4: tokenPayload.last4,
      },
    };
  }

  async function confirmarPagoTokenizado(tokenPayload, { monto = 0, moneda = "HNL", fetchImpl } = {}) {
    if (!tokenPayload || !tokenPayload.token || !/^\d{4}$/.test(String(tokenPayload.last4 || ""))) {
      return { ok: false, error: "Token de pago inválido." };
    }
    if (tokenPayload.estadoSimulado === "rechazada") {
      return { ok: false, error: "Pago rechazado por el banco emisor (simulación)." };
    }
    if (tokenPayload.estadoSimulado === "sin_fondos") {
      return { ok: false, error: "Fondos insuficientes (simulación)." };
    }

    const amount = Number(monto);
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: "Monto de simulación inválido." };
    }

    const fetcher = fetchImpl || (typeof fetch === "function" ? fetch : null);
    const ubicacion = typeof window !== "undefined" ? window.location : null;
    const esHttp = Boolean(ubicacion && /^https?:$/.test(ubicacion.protocol));
    const esLocal = Boolean(ubicacion && ["localhost", "127.0.0.1"].includes(ubicacion.hostname));
    if (!fetcher || !esHttp || (esLocal && globalThis.FAST)) {
      return crearResultadoSimulado(tokenPayload);
    }

    let respuesta;
    try {
      respuesta = await fetcher("/api/confirmar-pago", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payment_token: tokenPayload.token,
          card_last4: tokenPayload.last4,
          amount,
          currency: moneda,
        }),
      });
    } catch (error) {
      if (esLocal && !fetchImpl) return crearResultadoSimulado(tokenPayload);
      return { ok: false, error: error && error.message ? error.message : "No se pudo contactar el simulador de pagos." };
    }

    if (esLocal && [404, 405, 501].includes(respuesta.status) && !fetchImpl) {
      return crearResultadoSimulado(tokenPayload);
    }
    let data;
    try {
      data = await respuesta.json();
    } catch (_error) {
      return { ok: false, error: "El simulador devolvió una respuesta inválida." };
    }
    if (!respuesta.ok || !data || !data.ok || !data.payment_reference) {
      return { ok: false, error: (data && data.error) || "No se pudo confirmar la simulación de pago." };
    }

    return {
      ok: true,
      pago: {
        method: "card",
        provider: data.payment_provider || PROVEEDOR_SIMULACION,
        paymentReference: data.payment_reference,
        paymentStatus: data.payment_status || "autorizado",
        brand: tokenPayload.brand || "Tarjeta",
        last4: tokenPayload.last4,
      },
    };
  }

  return Object.freeze({
    PROVEEDOR_SIMULACION,
    TARJETAS_SIMULACION,
    validarLuhn,
    validarVencimiento,
    detectarMarca,
    tokenizarTarjeta,
    confirmarPagoTokenizado,
  });
});

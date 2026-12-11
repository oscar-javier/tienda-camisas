(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.EstampaCookies = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";

  const NOMBRE_COOKIE_CONSENTIMIENTO = "estampa_cookie_consent";
  const DIAS_EXPIRACION_DEFECTO = 180;

  function esContextoSeguro(ubicacion) {
    const loc = ubicacion || (typeof window !== "undefined" ? window.location : null);
    if (!loc) return true;
    return loc.protocol === "https:" || loc.hostname === "localhost" || loc.hostname === "127.0.0.1";
  }

  function construirCadenaCookie(nombre, valor, opciones = {}) {
    const nombreLimpio = String(nombre || "").trim();
    if (!nombreLimpio) {
      throw new Error("El nombre de la cookie es obligatorio");
    }

    const dias = Number.isFinite(opciones.dias) ? opciones.dias : DIAS_EXPIRACION_DEFECTO;
    const maxAge = Math.max(0, Math.round(dias * 86400));
    const partes = [
      `${encodeURIComponent(nombreLimpio)}=${encodeURIComponent(String(valor ?? ""))}`,
      "Path=/",
      `Max-Age=${maxAge}`,
      "SameSite=Strict",
    ];

    const usarSecure = opciones.secure === undefined ? esContextoSeguro(opciones.location) : Boolean(opciones.secure);
    if (usarSecure) {
      partes.push("Secure");
    }

    return partes.join("; ");
  }

  function guardarCookie(nombre, valor, opciones = {}, doc = typeof document !== "undefined" ? document : null) {
    const cadena = construirCadenaCookie(nombre, valor, opciones);
    if (doc && typeof doc.cookie === "string") {
      doc.cookie = cadena;
    }
    return cadena;
  }

  function leerCookie(nombre, doc = typeof document !== "undefined" ? document : null) {
    if (!doc || typeof doc.cookie !== "string" || !doc.cookie) return null;
    const claveBuscada = encodeURIComponent(String(nombre || "").trim()) + "=";
    const pares = doc.cookie.split(";");
    for (const par of pares) {
      const limpio = par.trim();
      if (limpio.startsWith(claveBuscada)) {
        return decodeURIComponent(limpio.slice(claveBuscada.length));
      }
    }
    return null;
  }

  function eliminarCookie(nombre, doc = typeof document !== "undefined" ? document : null) {
    return guardarCookie(nombre, "", { dias: 0 }, doc);
  }

  function obtenerConsentimiento(doc = typeof document !== "undefined" ? document : null) {
    const raw = leerCookie(NOMBRE_COOKIE_CONSENTIMIENTO, doc);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && typeof parsed.esenciales === "boolean") {
        return {
          esenciales: true,
          preferencias: Boolean(parsed.preferencias),
          actualizadoEn: Number(parsed.actualizadoEn) || 0,
        };
      }
    } catch (_) {
      return null;
    }
    return null;
  }

  function guardarConsentimiento({ preferencias = false } = {}, opciones = {}, doc = typeof document !== "undefined" ? document : null) {
    const estado = {
      esenciales: true,
      preferencias: Boolean(preferencias),
      actualizadoEn: Date.now(),
    };
    guardarCookie(NOMBRE_COOKIE_CONSENTIMIENTO, JSON.stringify(estado), opciones, doc);
    return estado;
  }

  return Object.freeze({
    NOMBRE_COOKIE_CONSENTIMIENTO,
    construirCadenaCookie,
    guardarCookie,
    leerCookie,
    eliminarCookie,
    obtenerConsentimiento,
    guardarConsentimiento,
  });
});

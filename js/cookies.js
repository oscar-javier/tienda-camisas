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
  const VERSION_POLITICA_COOKIES = "2026.1";
  const DIAS_EXPIRACION_DEFECTO = 180;

  const CATALOGO_COOKIES = Object.freeze({
    esenciales: Object.freeze([
      "estampa_cookie_consent",
      "sb-auth-token",
      "estampa_cart_state",
    ]),
    preferencias: Object.freeze(["estampa_pref_tema", "estampa_pref_vista"]),
    analitica: Object.freeze(["estampa_metricas_uso"]),
  });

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
          analitica: Boolean(parsed.analitica),
          versionPolitica: String(parsed.versionPolitica || VERSION_POLITICA_COOKIES),
          fechaAceptacion: String(parsed.fechaAceptacion || ""),
          actualizadoEn: Number(parsed.actualizadoEn) || 0,
        };
      }
    } catch (_) {
      return null;
    }
    return null;
  }

  function tienePermisoCategoria(categoria, doc = typeof document !== "undefined" ? document : null) {
    if (categoria === "esenciales") return true;
    const estado = obtenerConsentimiento(doc);
    if (!estado) return false;
    if (categoria === "preferencias") return Boolean(estado.preferencias);
    if (categoria === "analitica") return Boolean(estado.analitica);
    return false;
  }

  function purgarCookiesNoAutorizadas(estado, doc = typeof document !== "undefined" ? document : null) {
    if (!estado || !estado.preferencias) {
      for (const nombre of CATALOGO_COOKIES.preferencias) {
        eliminarCookie(nombre, doc);
      }
    }
    if (!estado || !estado.analitica) {
      for (const nombre of CATALOGO_COOKIES.analitica) {
        eliminarCookie(nombre, doc);
      }
    }
  }

  function guardarCookieOpcional(
    categoria,
    nombre,
    valor,
    opciones = {},
    doc = typeof document !== "undefined" ? document : null,
  ) {
    if (categoria !== "preferencias" && categoria !== "analitica") {
      throw new Error("Categoría opcional no válida");
    }
    if (!tienePermisoCategoria(categoria, doc)) {
      return { guardada: false, motivo: "bloqueo_previo_sin_consentimiento" };
    }
    const cadena = guardarCookie(nombre, valor, opciones, doc);
    return { guardada: true, cadena };
  }

  function guardarConsentimiento(
    { preferencias = false, analitica = false } = {},
    opciones = {},
    doc = typeof document !== "undefined" ? document : null,
  ) {
    const ahora = new Date();
    const estado = {
      esenciales: true,
      preferencias: Boolean(preferencias),
      analitica: Boolean(analitica),
      versionPolitica: VERSION_POLITICA_COOKIES,
      fechaAceptacion: ahora.toISOString(),
      actualizadoEn: ahora.getTime(),
    };
    guardarCookie(NOMBRE_COOKIE_CONSENTIMIENTO, JSON.stringify(estado), opciones, doc);
    purgarCookiesNoAutorizadas(estado, doc);
    return estado;
  }

  return Object.freeze({
    NOMBRE_COOKIE_CONSENTIMIENTO,
    VERSION_POLITICA_COOKIES,
    CATALOGO_COOKIES,
    construirCadenaCookie,
    guardarCookie,
    leerCookie,
    eliminarCookie,
    obtenerConsentimiento,
    tienePermisoCategoria,
    purgarCookiesNoAutorizadas,
    guardarCookieOpcional,
    guardarConsentimiento,
  });
});

(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.EstampaSeguridad = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";

  function obtenerCrypto() {
    const c = typeof globalThis !== "undefined" ? globalThis.crypto : null;
    if (!c || !c.subtle || typeof c.getRandomValues !== "function") {
      throw new Error("Web Crypto API no disponible en este entorno");
    }
    return c;
  }

  function bytesAHex(buffer) {
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  function bytesABase64(bytes) {
    let binario = "";
    for (const byte of bytes) {
      binario += String.fromCharCode(byte);
    }
    if (typeof btoa === "function") {
      return btoa(binario);
    }
    return Buffer.from(bytes).toString("base64");
  }

  function base64ABytes(base64) {
    if (typeof atob === "function") {
      const binario = atob(base64);
      const salida = new Uint8Array(binario.length);
      for (let i = 0; i < binario.length; i += 1) {
        salida[i] = binario.charCodeAt(i);
      }
      return salida;
    }
    return new Uint8Array(Buffer.from(base64, "base64"));
  }

  async function calcularHuellaSha256(datos) {
    const c = obtenerCrypto();
    const texto = typeof datos === "string" ? datos : JSON.stringify(datos ?? null);
    const codificado = new TextEncoder().encode(texto);
    const digest = await c.subtle.digest("SHA-256", codificado);
    return bytesAHex(digest);
  }

  async function derivarClaveAes(secreto, saltBytes) {
    const c = obtenerCrypto();
    const baseKey = await c.subtle.importKey(
      "raw",
      new TextEncoder().encode(String(secreto || "")),
      "PBKDF2",
      false,
      ["deriveKey"],
    );
    return c.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: saltBytes,
        iterations: 100_000,
        hash: "SHA-256",
      },
      baseKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    );
  }

  async function cifrarDatoSensible(payload, secreto) {
    const c = obtenerCrypto();
    const salt = c.getRandomValues(new Uint8Array(16));
    const iv = c.getRandomValues(new Uint8Array(12));
    const clave = await derivarClaveAes(secreto, salt);
    const plano = new TextEncoder().encode(JSON.stringify(payload));
    const cifrado = await c.subtle.encrypt({ name: "AES-GCM", iv }, clave, plano);

    return {
      alg: "AES-256-GCM",
      salt: bytesABase64(salt),
      iv: bytesABase64(iv),
      data: bytesABase64(new Uint8Array(cifrado)),
    };
  }

  async function descifrarDatoSensible(paquete, secreto) {
    if (!paquete || paquete.alg !== "AES-256-GCM" || !paquete.salt || !paquete.iv || !paquete.data) {
      throw new Error("Paquete cifrado inválido");
    }
    const c = obtenerCrypto();
    const salt = base64ABytes(paquete.salt);
    const iv = base64ABytes(paquete.iv);
    const datosCifrados = base64ABytes(paquete.data);
    const clave = await derivarClaveAes(secreto, salt);
    const descifrado = await c.subtle.decrypt({ name: "AES-GCM", iv }, clave, datosCifrados);
    return JSON.parse(new TextDecoder().decode(descifrado));
  }

  function puedeVerFactura(usuario, pedido) {
    if (!usuario || typeof usuario !== "object" || !pedido || typeof pedido !== "object") {
      return false;
    }
    const rol = String(usuario.role || "").toLowerCase();
    if (rol === "admin") return true;

    const idUsuario = String(usuario.id || "").trim();
    const correoUsuario = String(usuario.email || "").trim().toLowerCase();
    const propietarioPedido = String(pedido.userId || pedido.user_id || "").trim();
    const correoPedido = String((pedido.contact && pedido.contact.email) || pedido.email || "").trim().toLowerCase();

    if (idUsuario && propietarioPedido && idUsuario === propietarioPedido) {
      return true;
    }
    if (correoUsuario && correoPedido && correoUsuario === correoPedido) {
      return true;
    }
    return false;
  }

  return Object.freeze({
    calcularHuellaSha256,
    cifrarDatoSensible,
    descifrarDatoSensible,
    puedeVerFactura,
  });
});

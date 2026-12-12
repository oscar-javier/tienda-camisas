(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.EstampaWhatsApp = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";

  const TELEFONO_TIENDA_DEFECTO = "50499990000";

  const ESTILOS_DISPONIBLES = Object.freeze([
    "Cuello redondo clásica",
    "Oversize",
    "Polo",
    "Manga larga",
    "Deportiva (Dry-Fit)",
    "Cuello en V",
  ]);

  const COLORES_DISPONIBLES = Object.freeze([
    "Blanco",
    "Negro",
    "Azul Marino",
    "Rojo",
    "Verde Bosque",
    "Gris",
  ]);

  const TALLAS_DISPONIBLES = Object.freeze(["S", "M", "L", "XL", "XXL"]);

  function limpiarTelefono(telefono) {
    const soloDigitos = String(telefono || TELEFONO_TIENDA_DEFECTO).replace(/\D/g, "");
    return soloDigitos || TELEFONO_TIENDA_DEFECTO;
  }

  function sanitizarTexto(valor, maxLen = 120) {
    return String(valor || "")
      .replace(/[\r\n\t]+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim()
      .slice(0, maxLen);
  }

  function construirResumenPersonalizacion(seleccion = {}) {
    const estilo = sanitizarTexto(seleccion.estilo || "Cuello redondo clásica", 40);
    const color = sanitizarTexto(seleccion.color || "Blanco", 30);
    const talla = sanitizarTexto(seleccion.talla || "M", 10).toUpperCase();
    const diseno = sanitizarTexto(seleccion.diseno || "Personalizado", 50);
    const texto = sanitizarTexto(seleccion.texto || "", 40);
    const notas = sanitizarTexto(seleccion.notas || "", 140);

    const lineas = [
      "Hola Estampa HN, quiero cotizar una camisa personalizada:",
      `- Estilo de la camisa: ${estilo}`,
      `- Color: ${color}`,
      `- Talla: ${talla}`,
      `- Diseño: ${diseno}`,
    ];

    if (texto) {
      lineas.push(`- Texto estampado: "${texto}"`);
    }
    if (notas) {
      lineas.push(`- Detalles adicionales: ${notas}`);
    }

    return lineas.join("\n");
  }

  function generarUrlWhatsApp(seleccion = {}, telefono = TELEFONO_TIENDA_DEFECTO) {
    const numero = limpiarTelefono(telefono);
    const mensaje = construirResumenPersonalizacion(seleccion);
    return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
  }

  return Object.freeze({
    TELEFONO_TIENDA_DEFECTO,
    ESTILOS_DISPONIBLES,
    COLORES_DISPONIBLES,
    TALLAS_DISPONIBLES,
    limpiarTelefono,
    construirResumenPersonalizacion,
    generarUrlWhatsApp,
  });
});

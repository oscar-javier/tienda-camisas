(function (root) {
  function formatearMoneda(monto) {
    const numero = Number(monto);
    if (!Number.isFinite(numero)) return "L 0.00";
    return `L ${numero.toFixed(2)}`;
  }

  function escaparHtml(texto) {
    return String(texto ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizarTexto(texto) {
    return String(texto ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function esCorreoValido(correo) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(correo ?? "").trim());
  }

  const apiUtilidades = {
    formatearMoneda,
    escaparHtml,
    normalizarTexto,
    esCorreoValido,
  };

  if (root && root.window) {
    root.window.EstampaUtilidades = apiUtilidades;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = apiUtilidades;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);

(function (root) {
  function formatearMoneda(monto) {
    const numero = Number(monto);
    if (!Number.isFinite(numero)) return "L 0.00";
    return (
      "L " +
      numero.toLocaleString("es-HN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    );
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
    const valor = String(correo ?? "").trim();
    if (!valor || valor.length > 254 || /\s/.test(valor)) return false;
    const partes = valor.split("@");
    if (partes.length !== 2) return false;
    const [usuario, dominio] = partes;
    return Boolean(usuario && dominio && !dominio.startsWith(".") && !dominio.endsWith(".") && dominio.includes("."));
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

const registrosPorIp = new Map();

function obtenerIpCliente(req) {
  const forwarded = req && req.headers && req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return (req && req.socket && req.socket.remoteAddress) || "127.0.0.1";
}

function verificarLimitePeticiones(req, res, { limite = 60, ventanaMs = 60_000, ahora = Date.now() } = {}) {
  const ip = obtenerIpCliente(req);
  const entrada = registrosPorIp.get(ip);

  if (!entrada || ahora - entrada.inicioVentana >= ventanaMs) {
    registrosPorIp.set(ip, { inicioVentana: ahora, conteo: 1 });
    if (res && typeof res.setHeader === "function") {
      res.setHeader("X-RateLimit-Limit", String(limite));
      res.setHeader("X-RateLimit-Remaining", String(Math.max(0, limite - 1)));
    }
    return { permitido: true, restantes: Math.max(0, limite - 1) };
  }

  entrada.conteo += 1;
  const restantes = Math.max(0, limite - entrada.conteo);
  const segundosRestantes = Math.max(1, Math.ceil((ventanaMs - (ahora - entrada.inicioVentana)) / 1000));

  if (res && typeof res.setHeader === "function") {
    res.setHeader("X-RateLimit-Limit", String(limite));
    res.setHeader("X-RateLimit-Remaining", String(restantes));
  }

  if (entrada.conteo > limite) {
    if (res && typeof res.setHeader === "function") {
      res.setHeader("Retry-After", String(segundosRestantes));
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.statusCode = 429;
      const cuerpo = JSON.stringify({
        status: "error",
        error: "Demasiadas peticiones. Intenta de nuevo en unos segundos.",
        retryAfterSeconds: segundosRestantes,
      });
      if (typeof res.json === "function") {
        res.json(JSON.parse(cuerpo));
      } else if (typeof res.end === "function") {
        res.end(cuerpo);
      }
    }
    return { permitido: false, restantes: 0, retryAfterSeconds: segundosRestantes };
  }

  return { permitido: true, restantes };
}

function limpiarRegistrosRateLimit() {
  registrosPorIp.clear();
}

module.exports = {
  obtenerIpCliente,
  verificarLimitePeticiones,
  limpiarRegistrosRateLimit,
};

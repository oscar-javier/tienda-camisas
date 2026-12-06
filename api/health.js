module.exports = function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    ok: true,
    status: "healthy",
    service: "estampa-hn-api",
    verification: "LEARN-CAP-0D656C92",
    timestamp: new Date().toISOString(),
  });
};

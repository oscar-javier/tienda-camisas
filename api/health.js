const { verificarLimitePeticiones } = require("./_rate-limit.js");

function handler(req, res) {
  const limite = verificarLimitePeticiones(req, res, { limite: 60, ventanaMs: 60_000 });
  if (!limite.permitido) return;

  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  const payload = {
    status: "ok",
    service: "estampa-hn",
    version: process.env.npm_package_version || "2.0.0",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    supabaseConfigured: Boolean(supabaseUrl && supabaseKey),
  };

  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.statusCode = 200;

  if (typeof res.json === "function") {
    return res.json(payload);
  }
  return res.end(JSON.stringify(payload));
}

module.exports = handler;

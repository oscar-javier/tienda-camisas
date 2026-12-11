const { verificarLimitePeticiones } = require("./_rate-limit.js");

module.exports = function handler(req, res) {
  const limite = verificarLimitePeticiones(req, res, { limite: 20, ventanaMs: 60_000 });
  if (!limite.permitido) return;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.status(401).send(
    '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/login"><title>401 - Acceso restringido</title></head><body><p>Sesión requerida. <a href="/login">Ir a iniciar sesión</a></p></body></html>'
  );
};

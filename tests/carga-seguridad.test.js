const test = require("node:test");
const assert = require("node:assert/strict");
const catalogo = require("../js/catalogo.js");
const whatsapp = require("../integrations/whatsapp.js");
const { verificarLimitePeticiones, limpiarRegistrosRateLimit } = require("../api/_rate-limit.js");

test("carga: buscarYOrdenarProductos filtra y ordena 500 productos en menos de 100 ms", () => {
  const productos = Array.from({ length: 500 }, (_, i) => ({
    id: `p-${i}`,
    name: `Camisa Estampa Edición ${i}`,
    cat: i % 2 === 0 ? "Gráficas" : "Deportivas",
    colors: ["Negro", "Blanco"],
    sizes: ["S", "M", "L", "XL"],
    price: 250 + (i % 150),
    rating: 4 + (i % 10) / 10,
    active: true,
  }));

  const inicio = performance.now();
  const resultado = catalogo.buscarYOrdenarProductos(productos, {
    q: "estampa",
    cat: "Deportivas",
    color: "Negro",
    size: "L",
    sort: "pa",
  });
  const duracionMs = performance.now() - inicio;

  assert.equal(resultado.length, 250);
  assert.ok(duracionMs < 100, `Tiempo excesivo: ${duracionMs.toFixed(2)} ms`);
});

test("concurrencia: crearCacheCatalogo deduplica 50 peticiones simultaneas hacia red", async () => {
  let llamadasRed = 0;
  const cache = catalogo.crearCacheCatalogo({ ttlMs: 30_000, staleMs: 60_000 });
  const fetcher = async () => {
    llamadasRed += 1;
    await new Promise((r) => setTimeout(r, 15));
    return [{ id: "p-1", name: "Camisa Oficial" }];
  };

  const respuestas = await Promise.all(Array.from({ length: 50 }, () => cache.obtener(fetcher)));
  assert.equal(llamadasRed, 1);
  assert.equal(respuestas.length, 50);
  assert.equal(respuestas[0].datos[0].id, "p-1");
});

test("seguridad: rate limiter mitiga rafaga de 100 peticiones desde una misma IP", () => {
  limpiarRegistrosRateLimit();
  const req = { headers: { "x-forwarded-for": "181.210.45.90" } };
  const res = { statusCode: 200, setHeader() {}, end() {} };

  let permitidas = 0;
  let bloqueadas = 0;
  for (let i = 0; i < 100; i += 1) {
    const r = verificarLimitePeticiones(req, res, { limite: 30, ventanaMs: 60_000, ahora: 5000 });
    if (r.permitido) permitidas += 1;
    else bloqueadas += 1;
  }

  assert.equal(permitidas, 30);
  assert.equal(bloqueadas, 70);
  assert.equal(res.statusCode, 429);
  limpiarRegistrosRateLimit();
});

test("seguridad: sanitizacion en WhatsApp neutraliza saltos de linea e inyeccion de parametros", () => {
  const url = whatsapp.generarUrlWhatsApp({
    estilo: "Gráficas\n&phone=0000",
    diseno: "Logo\r\nMalicioso",
    texto: "Equipo\t2026",
  });

  const parsedUrl = new URL(url);
  const mensaje = decodeURIComponent(url.split("?text=")[1]);
  assert.equal(parsedUrl.searchParams.has("phone"), false);
  assert.match(mensaje, /Estilo de la camisa: Gráficas &phone=0000/);
  assert.match(mensaje, /Diseño: Logo Malicioso/);
  assert.match(mensaje, /Texto estampado: "Equipo 2026"/);
});

const test = require("node:test");
const assert = require("node:assert/strict");
const cookies = require("../js/cookies.js");

function crearDocumentoMock() {
  let almacen = "";
  return {
    get cookie() {
      return almacen;
    },
    set cookie(cadena) {
      const [par] = String(cadena).split(";");
      const idx = par.indexOf("=");
      const clave = par.slice(0, idx);
      const valor = par.slice(idx + 1);
      const mapa = new Map(
        almacen
          ? almacen.split("; ").map((item) => {
              const i = item.indexOf("=");
              return [item.slice(0, i), item.slice(i + 1)];
            })
          : [],
      );
      if (cadena.includes("Max-Age=0")) {
        mapa.delete(clave);
      } else {
        mapa.set(clave, valor);
      }
      almacen = [...mapa.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
    },
  };
}

test("construirCadenaCookie aplica SameSite=Strict, Path=/ y Secure por defecto", () => {
  const cadena = cookies.construirCadenaCookie("sesion_tema", "oscuro", { dias: 7 });
  assert.match(cadena, /^sesion_tema=oscuro;/);
  assert.match(cadena, /Path=\//);
  assert.match(cadena, /Max-Age=604800/);
  assert.match(cadena, /SameSite=Strict/);
  assert.match(cadena, /Secure$/);
});

test("bloqueo previo impide escribir cookies opcionales antes de aceptacion explicita", () => {
  const doc = crearDocumentoMock();
  assert.equal(cookies.tienePermisoCategoria("esenciales", doc), true);
  assert.equal(cookies.tienePermisoCategoria("preferencias", doc), false);
  assert.equal(cookies.tienePermisoCategoria("analitica", doc), false);

  const intentoPref = cookies.guardarCookieOpcional("preferencias", "estampa_pref_tema", "oscuro", {}, doc);
  const intentoAna = cookies.guardarCookieOpcional("analitica", "estampa_metricas_uso", "1", {}, doc);

  assert.equal(intentoPref.guardada, false);
  assert.equal(intentoAna.guardada, false);
  assert.equal(cookies.leerCookie("estampa_pref_tema", doc), null);
  assert.equal(cookies.leerCookie("estampa_metricas_uso", doc), null);
});

test("guardarConsentimiento registra version de politica, fecha ISO y permite revocar purgado opcionales", () => {
  const doc = crearDocumentoMock();

  const aceptado = cookies.guardarConsentimiento({ preferencias: true, analitica: true }, {}, doc);
  assert.equal(aceptado.esenciales, true);
  assert.equal(aceptado.preferencias, true);
  assert.equal(aceptado.analitica, true);
  assert.equal(aceptado.versionPolitica, cookies.VERSION_POLITICA_COOKIES);
  assert.ok(!Number.isNaN(Date.parse(aceptado.fechaAceptacion)));

  assert.equal(cookies.guardarCookieOpcional("preferencias", "estampa_pref_tema", "oscuro", {}, doc).guardada, true);
  assert.equal(cookies.guardarCookieOpcional("analitica", "estampa_metricas_uso", "activo", {}, doc).guardada, true);
  assert.equal(cookies.leerCookie("estampa_pref_tema", doc), "oscuro");
  assert.equal(cookies.leerCookie("estampa_metricas_uso", doc), "activo");

  // Revocar opcionales purga las cookies opcionales previamente guardadas
  const revocado = cookies.guardarConsentimiento({ preferencias: false, analitica: false }, {}, doc);
  assert.equal(revocado.preferencias, false);
  assert.equal(revocado.analitica, false);
  assert.equal(cookies.leerCookie("estampa_pref_tema", doc), null);
  assert.equal(cookies.leerCookie("estampa_metricas_uso", doc), null);
});

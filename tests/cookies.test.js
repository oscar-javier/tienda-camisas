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

test("guardarConsentimiento y obtenerConsentimiento persisten y leen preferencias", () => {
  const doc = crearDocumentoMock();
  assert.equal(cookies.obtenerConsentimiento(doc), null);

  const guardado = cookies.guardarConsentimiento({ preferencias: true }, {}, doc);
  assert.equal(guardado.esenciales, true);
  assert.equal(guardado.preferencias, true);

  const leido = cookies.obtenerConsentimiento(doc);
  assert.equal(leido.esenciales, true);
  assert.equal(leido.preferencias, true);
});

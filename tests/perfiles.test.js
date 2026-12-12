const { describe, test } = require("node:test");
const assert = require("node:assert/strict");

const { RegistroPerfilesAcceso, perfilesAcceso } = require("../js/perfiles.js");

describe("Control de acceso y perfiles (js/perfiles.js)", () => {
  test("devuelve perfil invitado por defecto cuando el rol no existe", () => {
    const perfil = perfilesAcceso.obtener("desconocido");
    assert.equal(perfil.rol, "invitado");
    assert.equal(perfil.puedeVerQa, false);
    assert.equal(perfil.puedeAdministrar, false);
  });

  test("asigna permisos correctos a cliente, tester y admin", () => {
    assert.equal(perfilesAcceso.tienePermiso({ role: "cliente" }, "puedeVerQa"), false);
    assert.equal(perfilesAcceso.tienePermiso({ role: "cliente" }, "puedeAdministrar"), false);

    assert.equal(perfilesAcceso.tienePermiso({ role: "tester" }, "puedeVerQa"), true);
    assert.equal(perfilesAcceso.tienePermiso({ role: "tester" }, "puedeAdministrar"), false);

    assert.equal(perfilesAcceso.tienePermiso({ role: "admin" }, "puedeVerQa"), false);
    assert.equal(perfilesAcceso.tienePermiso({ role: "admin" }, "puedeAdministrar"), true);
  });

  test("deniega cualquier permiso cuando el usuario es nulo o indefinido", () => {
    assert.equal(perfilesAcceso.tienePermiso(null, "puedeVerQa"), false);
    assert.equal(perfilesAcceso.tienePermiso(undefined, "puedeAdministrar"), false);
  });

  test("permite registrar nuevos roles sin modificar el registro base", () => {
    const registro = new RegistroPerfilesAcceso().registrar("soporte", {
      etiqueta: "Soporte",
      rutaAcceso: "#soporte",
      puedeVerQa: true,
      puedeAdministrar: false,
    });
    assert.equal(registro.listarDisponibles().length, 1);
    assert.equal(registro.tienePermiso({ role: "soporte" }, "puedeVerQa"), true);
  });
});

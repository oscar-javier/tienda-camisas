(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.EstampaCatalogo = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";

  const INDICE_BUSQUEDA_PRODUCTOS = new WeakMap();
  const TTL_CACHE_CATALOGO_MS = 60 * 1000;
  const VENTANA_STALE_MS = 5 * 60 * 1000;

  const ORDEN_CATALOGO = Object.freeze({
    precioAscendente: "pa",
    precioDescendente: "pd",
    nombreAscendente: "n",
    mejorValorados: "r",
  });

  const normalizarTexto = (texto) =>
    String(texto || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();

  const comparadoresOrden = new Map([
    [ORDEN_CATALOGO.precioAscendente, (a, b) => a.price - b.price],
    [ORDEN_CATALOGO.precioDescendente, (a, b) => b.price - a.price],
    [ORDEN_CATALOGO.nombreAscendente, (a, b) => a.name.localeCompare(b.name, "es")],
    [ORDEN_CATALOGO.mejorValorados, (a, b) => b.rating - a.rating],
  ]);

  function registrarCriterioOrden(criterio, comparador) {
    if (typeof comparador === "function") {
      comparadoresOrden.set(criterio, comparador);
    }
  }

  function obtenerTextoIndexadoProducto(producto) {
    let textoIndexado = INDICE_BUSQUEDA_PRODUCTOS.get(producto);
    if (!textoIndexado) {
      textoIndexado = normalizarTexto(`${producto.name} ${producto.cat} ${producto.tags || ""}`);
      INDICE_BUSQUEDA_PRODUCTOS.set(producto, textoIndexado);
    }
    return textoIndexado;
  }

  function coincideFiltrosProducto(producto, filtros = {}, palabrasBusqueda = []) {
    if (filtros.cat && producto.cat !== filtros.cat) return false;
    if (filtros.color && (!Array.isArray(producto.colors) || !producto.colors.includes(filtros.color))) return false;
    if (filtros.size && (!Array.isArray(producto.sizes) || !producto.sizes.includes(filtros.size))) return false;
    if (filtros.min !== "" && filtros.min != null && producto.price < Number(filtros.min)) return false;
    if (filtros.max !== "" && filtros.max != null && producto.price > Number(filtros.max)) return false;

    if (palabrasBusqueda.length > 0) {
      const textoProducto = obtenerTextoIndexadoProducto(producto);
      return palabrasBusqueda.every((palabra) => textoProducto.includes(palabra));
    }
    return true;
  }

  function ordenarProductos(productos, criterioOrden) {
    const copia = [...productos];
    const comparador = comparadoresOrden.get(criterioOrden);
    if (comparador) {
      copia.sort(comparador);
    }
    return copia;
  }

  function buscarYOrdenarProductos(productos, filtros = {}) {
    const lista = Array.isArray(productos) ? productos : [];
    const palabrasBusqueda = normalizarTexto(filtros.q).split(/\s+/).filter(Boolean);
    const filtrados = lista
      .filter((producto) => producto && producto.active !== false)
      .filter((producto) => coincideFiltrosProducto(producto, filtros, palabrasBusqueda));
    return ordenarProductos(filtrados, filtros.sort || "rel");
  }

  function crearCacheCatalogo({
    ttlMs = TTL_CACHE_CATALOGO_MS,
    staleMs = VENTANA_STALE_MS,
    reloj = () => Date.now(),
  } = {}) {
    let entrada = null;
    let promesaEnVuelo = null;

    function guardar(datos) {
      if (!Array.isArray(datos)) return null;
      entrada = {
        datos: [...datos],
        actualizadoEn: reloj(),
      };
      return [...entrada.datos];
    }

    function invalidar() {
      entrada = null;
    }

    function estado() {
      if (!entrada) return { estado: "miss", datos: null };
      const edad = reloj() - entrada.actualizadoEn;
      if (edad <= ttlMs) {
        return { estado: "fresh", datos: [...entrada.datos] };
      }
      if (edad <= ttlMs + staleMs) {
        return { estado: "stale", datos: [...entrada.datos] };
      }
      return { estado: "expired", datos: null };
    }

    async function obtener(fetcher, { onRevalidate } = {}) {
      const actual = estado();
      if (actual.estado === "fresh") {
        return { datos: actual.datos, origen: "cache-fresh" };
      }

      const ejecutarFetch = () => {
        if (!promesaEnVuelo) {
          promesaEnVuelo = Promise.resolve()
            .then(() => fetcher())
            .then((remoto) => {
              if (Array.isArray(remoto)) {
                const copia = guardar(remoto);
                if (typeof onRevalidate === "function") {
                  onRevalidate(copia);
                }
                return copia;
              }
              return null;
            })
            .finally(() => {
              promesaEnVuelo = null;
            });
        }
        return promesaEnVuelo;
      };

      if (actual.estado === "stale") {
        void ejecutarFetch().catch(() => {});
        return { datos: actual.datos, origen: "cache-stale" };
      }

      const frescos = await ejecutarFetch();
      return { datos: frescos, origen: "network" };
    }

    return Object.freeze({
      guardar,
      invalidar,
      estado,
      obtener,
    });
  }

  return Object.freeze({
    ORDEN_CATALOGO,
    TTL_CACHE_CATALOGO_MS,
    VENTANA_STALE_MS,
    normalizarTexto,
    registrarCriterioOrden,
    coincideFiltrosProducto,
    ordenarProductos,
    buscarYOrdenarProductos,
    crearCacheCatalogo,
  });
});

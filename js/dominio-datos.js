// Estado local, semillas, catálogo, autenticación y checkout de Estampa HN
  var db = null,
    APP_READY = false;
  var advertenciaAlmacenamiento = "";
  var ultimaAdvertenciaMostrada = "";

  function esRegistroConIdValido(registro) {
    if (!registro || typeof registro !== "object" || Array.isArray(registro)) return false;
    if (!Object.prototype.hasOwnProperty.call(registro, "id")) return false;
    return (
      (typeof registro.id === "string" && registro.id.trim().length > 0) ||
      (typeof registro.id === "number" && Number.isFinite(registro.id))
    );
  }

  function esEstructuraDbValida(datos) {
    return Boolean(
      datos &&
        typeof datos === "object" &&
        !Array.isArray(datos) &&
        Array.isArray(datos.users) &&
        datos.users.every(esRegistroConIdValido) &&
        Array.isArray(datos.products) &&
        datos.products.every(esRegistroConIdValido) &&
        Array.isArray(datos.orders) &&
        datos.orders.every(esRegistroConIdValido) &&
        Array.isArray(datos.cart) &&
        Array.isArray(datos.coupons) &&
        Array.isArray(datos.mails) &&
        datos.settings &&
        typeof datos.settings === "object" &&
        !Array.isArray(datos.settings),
    );
  }

  function mostrarAdvertenciaAlmacenamiento() {
    if (!advertenciaAlmacenamiento || !APP_READY || advertenciaAlmacenamiento === ultimaAdvertenciaMostrada) return;
    ultimaAdvertenciaMostrada = advertenciaAlmacenamiento;
    toast(advertenciaAlmacenamiento, "warn");
  }

  function clasificarErrorAlmacenamiento(error) {
    if (error instanceof SyntaxError) {
      return "Los datos guardados estaban dañados y se restauró el estado inicial.";
    }
    if (error && error.name === "QuotaExceededError") {
      return "El almacenamiento del navegador está lleno; los cambios no persistirán.";
    }
    return "No se pudo acceder al almacenamiento local del navegador.";
  }

  function reportarErrorAlmacenamiento(operacion, error) {
    advertenciaAlmacenamiento = clasificarErrorAlmacenamiento(error);
    console.warn("[EstampaHN] Error al " + operacion + " almacenamiento:", advertenciaAlmacenamiento, error);
    mostrarAdvertenciaAlmacenamiento();
  }

  function load() {
    try {
      const datosCrudos = localStorage.getItem(KEY);
      if (datosCrudos) {
        const datos = JSON.parse(datosCrudos);
        if (esEstructuraDbValida(datos)) {
          datos.v = Number(datos.v) || 1;
          db = datos;
          advertenciaAlmacenamiento = "";
          ultimaAdvertenciaMostrada = "";
          return true;
        }
        reportarErrorAlmacenamiento("validar", new SyntaxError("Estructura de datos incompleta"));
      }
    } catch (error) {
      reportarErrorAlmacenamiento("leer", error);
    }
    try {
      const elementoSemilla = $("#seed-data");
      const datosCrudos = elementoSemilla ? elementoSemilla.textContent.trim() : "";
      if (datosCrudos && datosCrudos !== "null") {
        const datos = JSON.parse(datosCrudos);
        if (!esEstructuraDbValida(datos)) throw new SyntaxError("Estructura de datos iniciales incompleta");
        db = datos;
        save();
        return true;
      }
    } catch (error) {
      reportarErrorAlmacenamiento("leer los datos iniciales", error);
    }
    return false;
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
      if (APP_READY) {
        advertenciaAlmacenamiento = "";
        ultimaAdvertenciaMostrada = "";
      }
      return true;
    } catch (error) {
      reportarErrorAlmacenamiento("guardar", error);
      return false;
    }
  }
  function exportable() {
    const c = JSON.parse(JSON.stringify(db));
    c.session = null;
    c.cart = [];
    c.lock = {};
    return c;
  }
  function buildHtml() {
    const c = document.documentElement.cloneNode(true);
    $$("[data-dyn]", c).forEach((e) => (e.innerHTML = ""));
    c.querySelector("#seed-data").textContent = JSON.stringify(exportable()).replace(/</g, "\\u003c");
    c.querySelector("body").className = "";
    return "<!doctype html>\n" + c.outerHTML;
  }
  function download(name, text, type) {
    const b = new Blob([text], { type: type || "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
  }

  var CATALOGO_BASE = [
    { id: 1, name: "Guara Roja", cat: "Gráficas", price: 289, design: "🦜", tags: "guacamaya ave honduras tropical", rating: 4.8, colors: ["Blanco", "Negro", "Azul marino", "Rojo"], sizes: ["S", "M", "L", "XL", "XXL"] },
    { id: 2, name: "Roatán Vibes", cat: "Gráficas", price: 299, design: "🏝", tags: "isla playa caribe verano", rating: 4.7, colors: ["Negro", "Blanco", "Verde", "Gris"], sizes: ["S", "M", "L", "XL", "XXL"] },
    { id: 3, name: "Café de Copán", cat: "Gráficas", price: 279, design: "☕", tags: "cafe copan cafetero", rating: 4.6, colors: ["Azul marino", "Turquesa", "Blanco", "Amarillo"], sizes: ["S", "M", "L", "XL", "XXL"] },
    { id: 4, name: "Tiburón Ballena", cat: "Gráficas", price: 299, design: "🦈", tags: "mar oceano utila animal", rating: 4.5, colors: ["Rojo", "Negro", "Gris", "Blanco"], sizes: ["M", "L", "XL"] },
    { id: 5, name: "Minimal Montaña", cat: "Minimalistas", price: 259, design: "⛰", tags: "montana naturaleza aventura", rating: 4.4, colors: ["Verde", "Azul marino", "Negro", "Amarillo"], sizes: ["S", "M", "L", "XL", "XXL"] },
    { id: 6, name: "Línea Sol", cat: "Minimalistas", price: 249, design: "☀", tags: "sol simple verano", rating: 4.2, colors: ["Blanco", "Negro", "Azul marino", "Rojo"], sizes: ["S", "M", "L", "XL", "XXL"] },
    { id: 7, name: "Luna Simple", cat: "Minimalistas", price: 249, design: "🌙", tags: "luna noche simple", rating: 4.3, colors: ["Negro", "Blanco", "Verde", "Gris"], sizes: ["S", "M", "L", "XL", "XXL"] },
    { id: 8, name: "Fútbol Catracho", cat: "Deportivas", price: 289, design: "⚽", tags: "futbol seleccion catracho deporte", rating: 4.9, colors: ["Azul marino", "Turquesa", "Blanco", "Amarillo"], sizes: ["S", "M", "L", "XL", "XXL"] },
    { id: 9, name: "Running Club", cat: "Deportivas", price: 269, design: "🏃", tags: "correr maraton deporte", rating: 4.1, colors: ["Rojo", "Negro", "Gris", "Blanco"], sizes: ["S", "M", "L", "XL", "XXL"] },
    { id: 10, name: "Gym Mode", cat: "Deportivas", price: 279, design: "💪", tags: "gimnasio pesas fitness", rating: 4.5, colors: ["Verde", "Azul marino", "Negro", "Amarillo"], sizes: ["S", "M", "L", "XL", "XXL"] },
    { id: 11, name: "Equipo de Trabajo", cat: "Corporativas", price: 239, design: "🤝", tags: "empresa uniforme equipo", rating: 4.0, colors: ["Blanco", "Negro", "Azul marino", "Rojo"], sizes: ["S", "M", "L", "XL", "XXL"] },
    { id: 12, name: "Camisa Lisa Personalizada", cat: "Corporativas", price: 219, design: "", tags: "logo empresa lisa evento", rating: 4.3, colors: ["Negro", "Blanco", "Verde", "Gris"], sizes: ["S", "M", "L", "XL", "XXL"] },
    { id: 13, name: "Baleada Lover", cat: "Humor", price: 269, design: "🌮", tags: "comida baleada gracioso", rating: 4.8, colors: ["Azul marino", "Turquesa", "Blanco", "Amarillo"], sizes: ["S", "M", "L", "XL", "XXL"] },
    { id: 14, name: "Modo Lunes", cat: "Humor", price: 259, design: "😴", tags: "lunes sueno gracioso", rating: 4.2, colors: ["Rojo", "Negro", "Gris", "Blanco"], sizes: ["S", "M", "L", "XL", "XXL"] },
    { id: 15, name: "Dev Mode", cat: "Humor", price: 289, design: "💻", tags: "programador codigo tecnologia", rating: 4.7, colors: ["Verde", "Azul marino", "Negro", "Amarillo"], sizes: ["S", "M", "L", "XL", "XXL"] },
    { id: 16, name: "Gamer Nivel Máx", cat: "Humor", price: 289, design: "🎮", tags: "videojuegos gamer control", rating: 4.6, colors: ["Blanco", "Negro", "Azul marino", "Rojo"], sizes: ["S", "M", "L", "XL", "XXL"] },
  ];
  function mulberry(a) {
    return function () {
      a = Math.trunc(a + 0x6d2b79f5);
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t = Math.trunc(t ^ (t + Math.imul(t ^ (t >>> 7), t | 61)));
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var USUARIOS_MOCK_INICIALES = [
    ["Carlos Mejía", true],
    ["María Fernanda López", true],
    ["José Reyes", true],
    ["Ana Sofía Paz", true],
    ["Luis Cárcamo", false],
    ["Daniela Ordóñez", true],
    ["Kevin Zelaya", true],
    ["Gabriela Banegas", false],
  ];
  var CIUDADES_DEMO = ["San Pedro Sula", "Tegucigalpa", "La Ceiba", "Choloma", "Comayagua"];
  var COLONIAS_DEMO = ["Las Brisas", "El Prado", "Los Álamos", "Kennedy"];
  var TEXTOS_CAMISA_DEMO = ["Papá", "Team HN", "Catracho", "Los Pibes"];
  var CUENTAS_BASE = [
    ["Cliente", "cliente@estampahn.hn", "Cliente1234!", "cliente"],
    ["Tester QA", "tester@estampa.hn", "Tester1234!", "tester"],
    ["Administrador", "admin@estampa.hn", "Admin1234!", "admin"],
  ];

  async function crearUsuarioSemilla(nombre, correo, clave, verificado, rol = "cliente") {
    const salt = rndHex(16);
    const usuario = {
      id: uid("u"),
      name: nombre,
      email: correo,
      salt,
      hash: await hashPw(clave, salt),
      verified: verificado,
      role: rol,
      points: 0,
      pending: 0,
      ledger: [],
      createdAt: now() - (crypto.getRandomValues(new Uint32Array(1))[0] % (60)) * 864e5,
      verify: null,
    };
    db.users.push(usuario);
    return usuario;
  }

  async function sincronizarCuentasBase() {
    db.users = Array.isArray(db.users) ? db.users : [];
    let seModificaronCuentas = false;
    const usuarioAdminAnterior = db.users.find(
      (usuario) =>
        String(usuario.email || "").trim().toLowerCase() === "admin@estampahn.hn" && usuario.role === "admin",
    );
    const usuarioAdminActual = db.users.find(
      (usuario) => String(usuario.email || "").trim().toLowerCase() === "admin@estampa.hn",
    );
    if (usuarioAdminAnterior && !usuarioAdminActual) {
      usuarioAdminAnterior.email = "admin@estampa.hn";
      seModificaronCuentas = true;
    }

    for (const [nombre, correo, clave, rol] of CUENTAS_BASE) {
      const usuarioExistente = db.users.find(
        (usuario) => String(usuario.email || "").trim().toLowerCase() === correo,
      );
      if (!usuarioExistente) {
        await crearUsuarioSemilla(nombre, correo, clave, true, rol);
        seModificaronCuentas = true;
      } else if (rol === "tester" && usuarioExistente.role === rol) {
        const hashClaveAnterior = await hashPw("Camisa123!", usuarioExistente.salt);
        if (usuarioExistente.hash === hashClaveAnterior) {
          usuarioExistente.salt = rndHex(16);
          usuarioExistente.hash = await hashPw(clave, usuarioExistente.salt);
          seModificaronCuentas = true;
        }
      }
    }
    if (seModificaronCuentas) save();
  }

  function generarPedidosIniciales(usuariosCompra, generadorAleatorio) {
    const elegirAlAzar = (lista) => lista[Math.floor(generadorAleatorio() * lista.length)];
    const listaOrdenada = [...usuariosCompra].sort(() => generadorAleatorio() - 0.5);

    listaOrdenada.forEach((usuario) => {
      const articulos = [];
      const cantidadLineas = 1 + Math.floor(generadorAleatorio() * 3);
      for (let i = 0; i < cantidadLineas; i++) {
        const producto = elegirAlAzar(db.products);
        articulos.push({
          pid: producto.id,
          color: elegirAlAzar(producto.colors),
          size: elegirAlAzar(producto.sizes),
          design: producto.design,
          text: generadorAleatorio() < 0.25 ? elegirAlAzar(TEXTOS_CAMISA_DEMO) : "",
          qty: 1 + Math.floor(generadorAleatorio() * 3),
        });
      }
      const metodoPago = elegirAlAzar(["card", "card", "transfer", "cod"]);
      createOrder({
        u: usuario,
        items: articulos,
        ts: now() - Math.floor(generadorAleatorio() * 55 + 1) * 864e5,
        coupon: generadorAleatorio() < 0.2 ? "BIENVENIDO10" : "",
        redeem: 0,
        contact: {
          name: usuario.name,
          email: usuario.email,
          phone: "9" + String(Math.floor(1e7 + generadorAleatorio() * 9e6)).slice(0, 7),
          dept: elegirAlAzar(DEPTS),
          city: elegirAlAzar(CIUDADES_DEMO),
          addr: "Col. " + elegirAlAzar(COLONIAS_DEMO) + ", casa " + (1 + Math.floor(generadorAleatorio() * 90)),
        },
        pay: {
          method: metodoPago,
          brand: metodoPago === "card" ? elegirAlAzar(["Visa", "Mastercard"]) : "",
          last4: metodoPago === "card" ? String(1000 + Math.floor(generadorAleatorio() * 8999)) : "",
        },
      });
    });

    for (let i = 0; i < 3; i++) {
      const producto = elegirAlAzar(db.products);
      createOrder({
        u: null,
        items: [{ pid: producto.id, color: producto.colors[0], size: "M", design: producto.design, text: "", qty: 1 + i }],
        ts: now() - (i + 2) * 864e5 * 3,
        coupon: "",
        redeem: 0,
        contact: {
          name: "Invitado " + (i + 1),
          email: "invitado" + (i + 1) + "@example.hn",
          phone: "99998888",
          dept: "Cortés",
          city: "San Pedro Sula",
          addr: "Barrio Guamilito, 3a calle",
        },
        pay: { method: "card", brand: "Visa", last4: "4242" },
      });
    }
  }

  async function seed() {
    db = {
      v: 1,
      seq: 1000,
      users: [],
      products: [],
      orders: [],
      coupons: [],
      mails: [],
      cart: [],
      session: null,
      lock: {},
      settings: { checks: {} },
    };
    db.products = CATALOGO_BASE.map((producto) => ({
      ...producto,
      colors: producto.colors.slice(),
      sizes: producto.sizes.slice(),
      stock: 20,
      active: true,
    }));
    db.coupons = [
      { code: "BIENVENIDO10", pct: 10, active: true },
      { code: "CATRACHO15", pct: 15, active: true },
      { code: "VENCIDO", pct: 20, active: false },
    ];

    const demo = await crearUsuarioSemilla("Oscar Demo", "demo@estampa.hn", "Demo1234!", true);
    for (const [nombre, correo, clave, rol] of CUENTAS_BASE) {
      await crearUsuarioSemilla(nombre, correo, clave, true, rol);
    }
    const nuevo = await crearUsuarioSemilla("Nuevo Sin Verificar", "nuevo@estampa.hn", "Nuevo1234!", false);

    const usuariosMock = [];
    for (const [nombre, verificado] of USUARIOS_MOCK_INICIALES) {
      const correo =
        norm(nombre)
          .replace(/[^a-z ]/g, "")
          .split(" ")[0] + "@example.hn";
      usuariosMock.push(await crearUsuarioSemilla(nombre, correo, "Camisa123!", verificado));
    }

    const cuentaClienteBase = db.users[0] || nuevo;
    generarPedidosIniciales([cuentaClienteBase, cuentaClienteBase, cuentaClienteBase, cuentaClienteBase, cuentaClienteBase, ...usuariosMock, ...usuariosMock, nuevo], mulberry(42));
    sendVerification(nuevo, true);
    db.mails.forEach((m) => (m.read = true));
    save();
  }

  function obtenerProductoPorId(idProducto) {
    return db.products.find((producto) => producto.id === idProducto || String(producto.id) === String(idProducto));
  }
  var P = obtenerProductoPorId;

  function esProductoSupabaseValido(producto) {
    return Boolean(
      producto &&
        typeof producto === "object" &&
        !Array.isArray(producto) &&
        ((typeof producto.id === "string" && producto.id.trim()) ||
          (typeof producto.id === "number" && Number.isFinite(producto.id))) &&
        typeof producto.name === "string" &&
        producto.name.trim() &&
        typeof producto.category === "string" &&
        producto.category.trim() &&
        Number.isFinite(Number(producto.price)) &&
        Number(producto.price) >= 0 &&
        Number.isInteger(Number(producto.stock)) &&
        Number(producto.stock) >= 0 &&
        Array.isArray(producto.sizes) &&
        producto.sizes.length > 0 &&
        producto.sizes.every((size) => typeof size === "string") &&
        (producto.image_url == null || typeof producto.image_url === "string") &&
        typeof producto.active === "boolean",
    );
  }

  function sincronizarProductosRecibidos(productos) {
    if (!Array.isArray(productos) || S.qaRunning) return false;
    const productosValidos = productos.filter(esProductoSupabaseValido);
    if (!productosValidos.length) return false;

    productosValidos.forEach((productoRemoto) => {
      const productoLocal =
        db.products.find((producto) => producto.supabaseId === productoRemoto.id) ||
        db.products.find(
          (producto) => !producto.supabaseId && norm(producto.name) === norm(productoRemoto.name),
        );
      const datosLocales = {
        ...(productoLocal || {}),
        id: productoLocal ? productoLocal.id : uid("p"),
        supabaseId: String(productoRemoto.id),
        name: productoRemoto.name,
        cat: productoRemoto.category,
        price: Number(productoRemoto.price),
        stock: Number(productoRemoto.stock),
        sizes: productoRemoto.sizes.slice(),
        image_url:
          typeof productoRemoto.image_url === "string" && productoRemoto.image_url.trim()
            ? productoRemoto.image_url.trim()
            : (productoLocal && productoLocal.image_url) || "",
        active: productoRemoto.active,
        colors:
          productoLocal && Array.isArray(productoLocal.colors) && productoLocal.colors.length
            ? productoLocal.colors
            : ["Blanco", "Negro", "Azul marino", "Rojo"],
        design: productoLocal && typeof productoLocal.design === "string" ? productoLocal.design : "",
        tags: norm(
          [productoLocal && productoLocal.tags, productoRemoto.name, productoRemoto.category].filter(Boolean).join(" "),
        ),
        rating: productoLocal && Number.isFinite(productoLocal.rating) ? productoLocal.rating : 4,
      };

      if (productoLocal) Object.assign(productoLocal, datosLocales);
      else db.products.push(datosLocales);
    });
    return true;
  }

  const cacheCatalogoRemoto =
    window.EstampaCatalogo && typeof window.EstampaCatalogo.crearCacheCatalogo === "function"
      ? window.EstampaCatalogo.crearCacheCatalogo()
      : null;

  function invalidarCacheCatalogoRemoto() {
    if (cacheCatalogoRemoto) {
      cacheCatalogoRemoto.invalidar();
    }
  }

  async function sincronizarCatalogoSupabase() {
    const api = window.EstampaSupabase;
    if (
      S.qaRunning ||
      location.hash === "#tester" ||
      location.hash === "#autotest" ||
      !api ||
      typeof api.disponible !== "function" ||
      !api.disponible() ||
      typeof api.obtenerProductos !== "function"
    ) {
      return;
    }

    const aplicarProductos = (lista) => {
      if (S.qaRunning || !sincronizarProductosRecibidos(lista)) return;
      save();
      if (!["auth", "access", "checkout", "verify"].includes(S.view)) renderAll();
    };

    try {
      if (cacheCatalogoRemoto) {
        const resultado = await cacheCatalogoRemoto.obtener(() => api.obtenerProductos(), {
          onRevalidate: aplicarProductos,
        });
        aplicarProductos(resultado.datos);
        return;
      }
      const productosRemotos = await api.obtenerProductos();
      aplicarProductos(productosRemotos);
    } catch (error) {
      console.warn("[EstampaHN] No se pudo sincronizar el catálogo de Supabase:", error);
    }
  }

  async function sincronizarProductoSupabaseEnSegundoPlano(producto, archivoImagen) {
    const api = window.EstampaSupabase;
    if (
      !api ||
      typeof api.disponible !== "function" ||
      !api.disponible() ||
      typeof api.guardarProducto !== "function"
    ) {
      return;
    }

    try {
      if (archivoImagen && typeof api.subirImagenProducto === "function") {
        const resImg = await api.subirImagenProducto(archivoImagen);
        if (resImg && resImg.ok && resImg.url) {
          producto.image_url = resImg.url;
          save();
          renderAll();
        } else if (resImg && !resImg.localOnly) {
          toast("Imagen no subida: " + (resImg.error || "error de almacenamiento"), "warn");
        }
      }

      const resultado = await api.guardarProducto(producto);
      if (!resultado || !resultado.ok) {
        if (resultado && resultado.localOnly) {
          toast("Sin sesión activa en Supabase: cierra sesión y vuelve a entrar en #admin.", "warn");
          return;
        }
        const detalle = resultado && resultado.error ? resultado.error : "respuesta inválida";
        console.warn("[EstampaHN] El producto quedó local; Supabase no confirmó el guardado:", detalle);
        toast("Guardado localmente; Supabase no sincronizó: " + detalle, "warn");
        return;
      }

      const productoActual = P(producto.id);
      if (productoActual && resultado.data && resultado.data.id) {
        productoActual.supabaseId = String(resultado.data.id);
        if (resultado.data.image_url) productoActual.image_url = resultado.data.image_url;
        save();
        renderAll();
      }
      toast("Cambios guardados en Supabase", "ok");
    } catch (error) {
      console.warn("[EstampaHN] El producto quedó local; no se pudo conectar con Supabase:", error);
      toast("Guardado localmente; no se pudo conectar con Supabase.", "warn");
    }
  }

  function guardarProductoLocal(producto, archivoImagen) {
    const guardado = save();
    renderAll();
    toast(
      guardado ? "Producto guardado localmente" : "Producto actualizado, pero no se pudo guardar localmente.",
      guardado ? "ok" : "warn",
    );
    invalidarCacheCatalogoRemoto(); void sincronizarProductoSupabaseEnSegundoPlano(producto, archivoImagen);
  }
  var user = () => {
    const s = db.session;
    if (!s) return null;
    if (s.exp < now()) {
      db.session = null;
      save();
      return null;
    }
    return db.users.find((u) => u.id === s.uid) || null;
  };
  var esAdministrador = (usuario = user()) =>
    window.perfilesAcceso.tienePermiso(usuario, "puedeAdministrar");
  var esTester = (usuario = user()) => Boolean(usuario && usuario.role === "tester");
  var puedeAccederQa = (usuario = user()) => window.perfilesAcceso.tienePermiso(usuario, "puedeVerQa");
  function mail(to, subject, body, meta) {
    db.mails.push({ id: uid("m"), to, subject, body, ts: now(), read: false, meta: meta || null });
  }
  function validarContrasena(contrasena) {
    contrasena = contrasena || "";
    if (contrasena.length < 8) return "La contraseña debe tener al menos 8 caracteres.";
    if (contrasena.length > 72) return "Contraseña demasiado larga.";
    if (!/[a-z]/.test(contrasena) || !/[A-Z]/.test(contrasena) || !/\d/.test(contrasena))
      return "Usa mayúsculas, minúsculas y números.";
    return "";
  }
  var pwErr = validarContrasena;
  async function register({ name, email, password }) {
    name = String(name || "")
      .trim()
      .replace(/\s+/g, " ");
    email = String(email || "")
      .trim()
      .toLowerCase();
    if (name.length < 2 || name.length > 60) return { ok: false, error: "Nombre inválido (2 a 60 caracteres)." };
    if (!EMAIL.test(email) || email.length > 120) return { ok: false, error: "Correo electrónico inválido." };
    const pe = pwErr(password);
    if (pe) return { ok: false, error: pe };
    if (db.users.some((u) => u.email === email)) return { ok: false, error: "Ese correo ya está registrado." };
    const apiSupa = window.EstampaSupabase;
    if (!S.qaRunning && apiSupa && typeof apiSupa.registrarUsuario === "function") {
      const resReg = await apiSupa.registrarUsuario(name, email, password);
      if (!resReg.ok && !resReg.localOnly && resReg.error && !/already registered/i.test(resReg.error)) {
        return { ok: false, error: resReg.error };
      }
    }
    const salt = rndHex(16);
    const u = {
      id: uid("u"),
      name,
      email,
      salt,
      hash: await hashPw(password, salt),
      verified: false,
      role: "cliente",
      points: 0,
      pending: 0,
      ledger: [],
      createdAt: now(),
      verify: null,
    };
    db.users.push(u);
    sendVerification(u, true);
    db.session = { uid: u.id, exp: now() + SESSION_MS };
    save();
    return { ok: true, user: u };
  }
  function sendVerification(u, force) {
    if (u.verified) return { ok: false, error: "La cuenta ya está verificada." };
    const v = u.verify;
    if (v && !force) {
      if (now() - v.sent < 30000) return { ok: false, error: "Espera 30 segundos para reenviar el código." };
      if ((v.sends || 1) >= 5) return { ok: false, error: "Límite de reenvíos alcanzado." };
    }
    const code = code6();
    u.verify = { code, exp: now() + 15 * 60000, sent: now(), tries: 0, sends: ((v && v.sends) || 0) + 1 };
    mail(
      u.email,
      "Verifica tu correo - Estampa HN",
      "Hola " +
        u.name +
        ",\n\nTu código de verificación es: " +
        code +
        "\nVence en 15 minutos.\n\nSi no creaste esta cuenta, ignora este mensaje.",
      { code },
    );
    save();
    return { ok: true };
  }
  function verifyCode(u, code) {
    if (u.verified) return { ok: true };
    const v = u.verify;
    if (!v) return { ok: false, error: "Solicita un código de verificación." };
    if (v.exp < now()) return { ok: false, error: "El código expiró. Solicita uno nuevo." };
    if (v.tries >= 5) return { ok: false, error: "Demasiados intentos. Solicita un código nuevo." };
    if (String(code || "").trim() !== v.code) {
      v.tries++;
      save();
      return { ok: false, error: "Código incorrecto." };
    }
    u.verified = true;
    u.verify = null;
    if (u.pending > 0) {
      u.points += u.pending;
      u.ledger.push({ ts: now(), type: "liberado", pts: u.pending, ref: "Verificación" });
      u.pending = 0;
    }
    mail(
      u.email,
      "¡Correo verificado!",
      "Hola " +
        u.name +
        ", tu correo fue verificado. Tus puntos pendientes ya están disponibles (" +
        u.points +
        " pts).",
    );
    save();
    return { ok: true };
  }
  async function login(email, password) {
    email = String(email || "")
      .trim()
      .toLowerCase();
    const lk = db.lock[email];
    if (lk && lk.until > now())
      return {
        ok: false,
        error: "Cuenta bloqueada temporalmente. Intenta en " + Math.ceil((lk.until - now()) / 1000) + " s.",
      };
    const u = db.users.find((x) => x.email === email);
    const h = await hashPw(String(password || ""), u ? u.salt : "sin-usuario");
    if (!u || h !== u.hash) {
      const l = (db.lock[email] = db.lock[email] || { n: 0, until: 0 });
      l.n++;
      if (l.n >= 5) {
        l.until = now() + 60000;
        l.n = 0;
      }
      save();
      return { ok: false, error: "Correo o contraseña incorrectos." };
    }
    delete db.lock[email];
    db.session = { uid: u.id, exp: now() + SESSION_MS };
    save();
    const apiSupabase = window.EstampaSupabase;
    if (!S.qaRunning && apiSupabase && typeof apiSupabase.iniciarSesion === "function") {
      const resAuth = await apiSupabase.iniciarSesion(u.email, password);
      if ((!resAuth || !resAuth.ok) && esAdministrador(u)) {
        const detalle = resAuth && resAuth.error ? resAuth.error : "sin respuesta";
        toast("Sesión local activa, pero Supabase Auth falló: " + detalle, "warn");
      } else if (resAuth && resAuth.ok) {
        void sincronizarPedidosSupabase();
      }
    }
    return { ok: true, user: u };
  }
  function logout() {
    if (!S.qaRunning && window.EstampaSupabase && typeof window.EstampaSupabase.cerrarSesion === "function") {
      window.EstampaSupabase.cerrarSesion();
    }
    db.session = null;
    save();
  }
  var cleanText = window.EstampaCarrito.limpiarTextoPersonalizado;
  var unitPrice = (producto, configuracion) => calcularPrecioUnitarioCamisa(producto, configuracion);

  window.EstampaCarrito.suscribir(({ totalUnidades }) => {
    const badge = document.querySelector("[data-cart-count]");
    if (badge) badge.textContent = String(totalUnidades);
  });

  function agregarAlCarrito(itemSolicitado) {
    const producto = obtenerProductoPorId(itemSolicitado.pid);
    const resultado = window.EstampaCarrito.agregarItem(db.cart, itemSolicitado, {
      producto,
      disenosValidos: DESIGNS,
    });
    if (resultado.ok) save();
    return resultado;
  }
  var cartAdd = agregarAlCarrito;

  function actualizarCantidadCarrito(indice, nuevaCantidad) {
    if (window.EstampaCarrito.actualizarCantidad(db.cart, indice, nuevaCantidad)) {
      save();
    }
  }
  var cartSet = actualizarCantidadCarrito;

  function cartLines(items) {
    return window.EstampaCarrito.construirLineas(items, P);
  }

  function calcularDescuentoCupon(subtotal, codigoCupon) {
    return window.EstampaCarrito.calcularDescuentoCupon(subtotal, codigoCupon, db.coupons);
  }

  var calcularDescuentoPuntos = window.EstampaCarrito.calcularDescuentoPuntos;

  function calcularDesglosePedido(items, { coupon = "", redeem = 0, u = null } = {}) {
    return window.EstampaCarrito.calcularDesglose(items, {
      coupon,
      redeem,
      u,
      resolverProducto: P,
      cuponesDisponibles: db.coupons,
    });
  }
  var totals = calcularDesglosePedido;
  function registrarCanjePuntos(usuario, puntosCanjeados, numeroOrden, fechaMarca) {
    if (!usuario || puntosCanjeados <= 0) return;
    usuario.points -= puntosCanjeados;
    usuario.ledger.push({
      ts: fechaMarca,
      type: "canjeado",
      pts: -puntosCanjeados,
      ref: numeroOrden,
    });
  }

  function registrarPuntosGanados(usuario, puntosGanados, numeroOrden, fechaMarca) {
    if (!usuario || puntosGanados <= 0) return;
    if (usuario.verified) {
      usuario.points += puntosGanados;
      usuario.ledger.push({
        ts: fechaMarca,
        type: "ganado",
        pts: puntosGanados,
        ref: numeroOrden,
      });
    } else {
      usuario.pending += puntosGanados;
      usuario.ledger.push({
        ts: fechaMarca,
        type: "pendiente",
        pts: puntosGanados,
        ref: numeroOrden,
      });
    }
  }

  function createOrder({ u: usuario, contact, pay, coupon, redeem, items, ts }) {
    const fechaOrden = ts || now();
    const desglose = calcularDesglosePedido(items, {
      coupon,
      redeem,
      u: usuario,
    });
    const numeroOrden = "EHN-" + ++db.seq;

    const lineasOrden = items.map((item) => {
      const producto = obtenerProductoPorId(item.pid);
      return {
        pid: item.pid,
        name: producto ? producto.name : item.pid,
        color: item.color,
        size: item.size,
        design: item.design,
        text: item.text || "",
        qty: item.qty,
        unit: producto ? calcularPrecioUnitarioCamisa(producto, item) : 0,
      };
    });

    const orden = {
      id: uid("o"),
      no: numeroOrden,
      ts: fechaOrden,
      userId: usuario ? usuario.id : null,
      guest: !usuario,
      contact,
      items: lineasOrden,
      subtotal: desglose.subtotal,
      cd: desglose.cd,
      coupon: desglose.coupon ? desglose.coupon.code : null,
      usedPts: desglose.usedPts,
      pr: desglose.pr,
      ship: desglose.ship,
      total: desglose.total,
      isv: desglose.isv,
      earn: usuario ? desglose.earn : 0,
      pay,
      status:
        pay.method === "card"
          ? pay.paymentStatus === "pagado"
            ? "Pagado"
            : "Pendiente de pago"
          : pay.method === "transfer"
            ? "Pendiente de pago"
            : "Contra entrega",
    };
    db.orders.push(orden);
    registrarCanjePuntos(usuario, desglose.usedPts, numeroOrden, fechaOrden);
    registrarPuntosGanados(usuario, desglose.earn, numeroOrden, fechaOrden);
    return orden;
  }
  var TARJETAS_PRUEBA = {
    rechazada: "4000000000000002",
    sinFondos: "4000000000009995",
  };
  var METODOS_PAGO_VALIDOS = ["card", "transfer", "cod"];

  function validarNumeroTarjetaLuhn(numeroTarjeta) {
    const digitos = String(numeroTarjeta).replace(/\D/g, "");
    if (digitos.length < 13 || digitos.length > 19) return false;
    let suma = 0;
    let duplicar = false;
    for (let i = digitos.length - 1; i >= 0; i--) {
      let valor = +digitos[i];
      if (duplicar) {
        valor *= 2;
        if (valor > 9) valor -= 9;
      }
      suma += valor;
      duplicar = !duplicar;
    }
    return suma % 10 === 0;
  }
  var luhn = validarNumeroTarjetaLuhn;

  function detectarMarcaTarjeta(numeroTarjeta) {
    if (/^4/.test(numeroTarjeta)) return "Visa";
    if (/^(5[1-5]|2[2-7])/.test(numeroTarjeta)) return "Mastercard";
    if (/^3[47]/.test(numeroTarjeta)) return "Amex";
    return "Tarjeta";
  }
  var brand = detectarMarcaTarjeta;

  function validarFechaVencimiento(fechaTexto) {
    const coincidencia = /^(\d{2})\/(\d{2})$/.exec(String(fechaTexto || "").trim());
    if (!coincidencia) return false;
    const mes = +coincidencia[1];
    const anio = +coincidencia[2];
    if (mes < 1 || mes > 12) return false;
    return new Date(2000 + anio, mes, 1) > new Date();
  }
  var expOk = validarFechaVencimiento;

  function validarDatosContacto(contacto) {
    if (!contacto || String(contacto.name || "").trim().length < 2) return "Escribe tu nombre completo.";
    if (!EMAIL.test(String(contacto.email || "").trim())) return "Correo electrónico inválido.";
    const telefonoLimpio = String(contacto.phone || "").replace(/\D/g, "");
    if (telefonoLimpio.length < 8 || telefonoLimpio.length > 11) return "Teléfono inválido (8 dígitos).";
    if (!DEPTS.includes(contacto.dept)) return "Selecciona un departamento.";
    if (String(contacto.city || "").trim().length < 2) return "Escribe tu ciudad.";
    if (String(contacto.addr || "").trim().length < 5) return "Escribe una dirección de entrega más completa.";
    return "";
  }
  var validateContact = validarDatosContacto;

  var sanitizarMetadatosPago = window.EstampaCarrito.sanitizarMetadatosPago;

  function descartarDatosTarjeta(datosPago) {
    for (const campo of ["card", "exp", "cvv", "holder"]) {
      if (datosPago) datosPago[campo] = "";
      if (S.co) S.co[campo] = "";
      const entrada = document.querySelector(`[data-in="${campo}"]`);
      if (entrada) entrada.value = "";
    }
  }

  async function procesarPagoTarjeta(datosPago, monto = 0) {
    const adaptador = typeof window !== "undefined" ? window.EstampaPagos : null;
    if (!adaptador || typeof adaptador.tokenizarTarjeta !== "function") {
      descartarDatosTarjeta(datosPago);
      return { ok: false, error: "El simulador de pagos no está disponible." };
    }

    let tokenizado;
    try {
      tokenizado = adaptador.tokenizarTarjeta(datosPago);
    } finally {
      descartarDatosTarjeta(datosPago);
    }
    if (!tokenizado.ok) return tokenizado;
    if (!globalThis.FAST) await sleep(400);
    const confirmacion = await adaptador.confirmarPagoTokenizado(tokenizado.tokenPayload, { monto });
    if (!confirmacion.ok) return confirmacion;
    return {
      ok: true,
      pago: sanitizarMetadatosPago(confirmacion.pago),
    };
  }

  function construirTextoCorreoPedido(orden, usuario) {
    const detallePuntos = usuario
      ? usuario.verified
        ? "Ganaste " + orden.earn + " puntos."
        : "Tienes " + orden.earn + " puntos pendientes: verifica tu correo para activarlos."
      : "Compra como invitado: crea una cuenta para acumular puntos en próximas compras.";
    return (
      "Gracias por tu compra, " +
      orden.contact.name +
      ".\nPedido: " +
      orden.no +
      "\nTotal: " +
      Lps(orden.total) +
      " (" +
      orden.status +
      ")\n" +
      detallePuntos
    );
  }

  async function checkout({ contact, pay, coupon, redeem }) {
    const usuarioActual = user();
    if (!db.cart.length) return { ok: false, error: "Tu carrito está vacío." };

    const errorContacto = validarDatosContacto(contact);
    if (errorContacto) return { ok: false, error: errorContacto };

    if (!METODOS_PAGO_VALIDOS.includes(pay && pay.method)) {
      return { ok: false, error: "Selecciona un método de pago." };
    }

    const desglosePreCheckout = calcularDesglosePedido(db.cart, {
      coupon,
      redeem,
      u: usuarioActual,
    });

    for (const itemCarrito of db.cart) {
      const prodLocal = obtenerProductoPorId(itemCarrito.pid);
      if (prodLocal && typeof prodLocal.stock === "number" && prodLocal.stock < itemCarrito.qty) {
        return {
          ok: false,
          error: `Stock insuficiente para ${prodLocal.name} (disponible: ${prodLocal.stock}).`,
        };
      }
    }

    const contactoLimpio = {
      name: contact.name.trim(),
      email: contact.email.trim().toLowerCase(),
      phone: contact.phone.trim(),
      dept: contact.dept,
      city: contact.city.trim(),
      addr: contact.addr.trim(),
    };

    let registroPago = sanitizarMetadatosPago({ method: pay.method });
    if (pay.method === "card") {
      const resultadoPago = await procesarPagoTarjeta({ ...pay }, desglosePreCheckout.total);
      if (!resultadoPago.ok) return resultadoPago;
      registroPago = resultadoPago.pago;
    }

    let supabaseOrderId = null;
    const apiSupa = window.EstampaSupabase;
    if (usuarioActual && !S.qaRunning && apiSupa && typeof apiSupa.crearPedido === "function") {
      const itemsParaServidor = db.cart
        .map((item) => {
          const prod = obtenerProductoPorId(item.pid);
          if (!prod || !prod.supabaseId) return null;
          return {
            product_id: prod.supabaseId,
            size: item.size || "M",
            custom_text: item.text || "",
            quantity: item.qty,
            unit_price: calcularPrecioUnitarioCamisa(prod, item),
          };
        })
        .filter(Boolean);

      if (itemsParaServidor.length) {
        const estadoRemoto = "pendiente";
        const resRemoto = await apiSupa.crearPedido({
          items: itemsParaServidor,
          total: desglosePreCheckout.total,
          shipping_address: `${contactoLimpio.dept}, ${contactoLimpio.city} - ${contactoLimpio.addr}`,
          notes: `Cliente: ${contactoLimpio.name} | Tel: ${contactoLimpio.phone} | Pago: ${registroPago.method}`,
          status: estadoRemoto,
          payment_reference: registroPago.paymentReference || null,
          payment_provider: registroPago.provider || (registroPago.method === "card" ? "estampa_demo_simulator" : "manual"),
          payment_status: "pendiente",
          card_last4: registroPago.last4 || null,
        });

        if (!resRemoto.ok && !resRemoto.localOnly) {
          return { ok: false, error: resRemoto.error || "No se pudo confirmar el pedido en el servidor." };
        }
        if (resRemoto.ok && resRemoto.data && resRemoto.data.order_id) {
          supabaseOrderId = resRemoto.data.order_id;
        }
      }
    }

    for (const itemCarrito of db.cart) {
      const prodLocal = obtenerProductoPorId(itemCarrito.pid);
      if (prodLocal && typeof prodLocal.stock === "number") {
        prodLocal.stock = Math.max(0, prodLocal.stock - itemCarrito.qty);
      }
    }

    const ordenCreada = createOrder({
      u: usuarioActual,
      contact: contactoLimpio,
      pay: registroPago,
      coupon,
      redeem,
      items: db.cart,
    });
    if (supabaseOrderId) {
      ordenCreada.supabaseOrderId = supabaseOrderId;
    }

    db.cart = [];
    mail(
      ordenCreada.contact.email,
      "Confirmación de pedido " + ordenCreada.no,
      construirTextoCorreoPedido(ordenCreada, usuarioActual),
    );
    save();
    return { ok: true, order: ordenCreada };
  }
  var ORDEN_CATALOGO = window.EstampaCatalogo.ORDEN_CATALOGO;
  var coincideFiltrosProducto = window.EstampaCatalogo.coincideFiltrosProducto;
  var ordenarProductos = window.EstampaCatalogo.ordenarProductos;
  var buscarYOrdenarProductos = window.EstampaCatalogo.buscarYOrdenarProductos;
  var search = buscarYOrdenarProductos;

  function verificarConsistenciaPuntos(usuario) {
    const sumarMovimientosPorTipo = (tipo) =>
      usuario.ledger
        .filter((movimiento) => movimiento.type === tipo)
        .reduce((acumulado, movimiento) => acumulado + movimiento.pts, 0);

    const puntosCalculados =
      sumarMovimientosPorTipo("ganado") +
      sumarMovimientosPorTipo("liberado") +
      sumarMovimientosPorTipo("canjeado");
    const pendientesCalculados = sumarMovimientosPorTipo("pendiente") - sumarMovimientosPorTipo("liberado");

    return usuario.points === puntosCalculados && usuario.pending === pendientesCalculados;
  }

  function shirtSVG(cn, design, text) {
    const c = COLORS[cn] || "#ccc",
      ink = lum(c) < 0.5 ? "#ffffff" : "#1d1b20",
      t = String(text || "").slice(0, 20);
    const fs = t.length > 10 ? 14 : t.length > 6 ? 18 : 22;
    return (
      '<svg class="shirt" viewBox="0 0 200 220" role="img" aria-label="Camisa ' +
      esc(cn) +
      '"><path d="M62 18 L18 44 L34 88 L56 78 L56 200 Q56 206 62 206 L138 206 Q144 206 144 200 L144 78 L166 88 L182 44 L138 18 Q128 40 100 40 Q72 40 62 18 Z" fill="' +
      c +
      '" stroke="rgba(0,0,0,.28)" stroke-width="2"/><path d="M56 78 L34 88 L18 44 L40 31 Z" fill="rgba(0,0,0,.07)"/><path d="M144 78 L166 88 L182 44 L160 31 Z" fill="rgba(0,0,0,.07)"/><path d="M62 18 Q72 40 100 40 Q128 40 138 18" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="3"/>' +
      (design ? '<text x="100" y="125" font-size="54" text-anchor="middle">' + esc(design) + "</text>" : "") +
      (t
        ? '<text x="100" y="' +
          (design ? 162 : 128) +
          '" font-size="' +
          fs +
          '" font-weight="800" text-anchor="middle" fill="' +
          ink +
          '" font-family="Impact,Arial Black,sans-serif"' +
          (t.length > 10 ? ' textLength="84" lengthAdjust="spacingAndGlyphs"' : "") +
          ">" +
          esc(t) +
          "</text>"
        : "") +
      "</svg>"
    );
  }

  "use strict";
  var $ = (s, r = document) => r.querySelector(s),
    $$ = (s, r = document) => [...r.querySelectorAll(s)];

  var { formatearMoneda, escaparHtml, normalizarTexto } = window.EstampaUtilidades;
  var formatearLempiras = formatearMoneda;
  var Lps = formatearLempiras;
  var esc = escaparHtml;

  var now = () => Date.now(),
    r2 = (n) => Math.round(n * 100) / 100;
  var norm = normalizarTexto;
  var fdate = (t) => new Date(t).toLocaleString("es-HN", { dateStyle: "medium", timeStyle: "short" });
  var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  globalThis.FAST = false;
  var _id = 0;
  var uid = (p) => p + Date.now().toString(36) + (++_id).toString(36) + Math.floor(Math.random() * 1e4).toString(36);
  var KEY = "estampa_hn_db_v1";
  var EMAIL = /^[^\s@<>()]{1,64}@[^\s@<>()]+\.[A-Za-z]{2,}$/;
  var SIZES = ["S", "M", "L", "XL", "XXL"];
  var COLORS = {
    Blanco: "#f5f5f5",
    Negro: "#1a1a1a",
    "Azul marino": "#1f3a5f",
    Rojo: "#c0392b",
    Verde: "#2e7d4f",
    Amarillo: "#f1c40f",
    Gris: "#8d99a6",
    Turquesa: "#1abc9c",
  };
  var CATS = ["Gráficas", "Minimalistas", "Deportivas", "Corporativas", "Humor"];
  var DESIGNS = [
    ["", "Sin diseño"],
    ["🦜", "Guara"],
    ["🏝", "Isla"],
    ["☕", "Café"],
    ["🦈", "Tiburón"],
    ["⛰", "Montaña"],
    ["☀", "Sol"],
    ["🌙", "Luna"],
    ["⚽", "Fútbol"],
    ["🏃", "Running"],
    ["💪", "Gym"],
    ["🤝", "Equipo"],
    ["🌮", "Baleada"],
    ["😴", "Lunes"],
    ["💻", "Dev"],
    ["🎮", "Gamer"],
    ["🔥", "Fuego"],
    ["⭐", "Estrella"],
  ];
  var DEPTS = [
    "Atlántida",
    "Choluteca",
    "Colón",
    "Comayagua",
    "Copán",
    "Cortés",
    "El Paraíso",
    "Francisco Morazán",
    "Gracias a Dios",
    "Intibucá",
    "Islas de la Bahía",
    "La Paz",
    "Lempira",
    "Ocotepeque",
    "Olancho",
    "Santa Bárbara",
    "Valle",
    "Yoro",
  ];
  var { REGLAS_PRECIO, calcularPrecioUnitarioCamisa } = window.EstampaPrecios;
  var LIMITES_CARRITO = window.EstampaCarrito.LIMITES_CARRITO;
  var SESSION_MS = 30 * 60 * 1000;
  function generarHexAleatorio(cantidadBytes) {
    const bytes = new Uint8Array(cantidadBytes);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(bytes);
    else bytes.forEach((_, indice) => (bytes[indice] = Math.random() * 256));
    return hex(bytes);
  }
  var rndHex = generarHexAleatorio;

  function generarCodigoVerificacion() {
    if (window.crypto && crypto.getRandomValues) {
      const bytes = new Uint32Array(1);
      crypto.getRandomValues(bytes);
      return String(100000 + (bytes[0] % 900000));
    }
    return String(100000 + Math.floor(Math.random() * 900000));
  }
  var code6 = generarCodigoVerificacion;
  var hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  var enc = new TextEncoder();
  async function generarHashContrasena(contrasena, salt) {
    if (window.crypto && crypto.subtle) {
      const k = await crypto.subtle.importKey("raw", enc.encode(contrasena), "PBKDF2", false, ["deriveBits"]);
      const bits = await crypto.subtle.deriveBits(
        { name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 60000 },
        k,
        256,
      );
      return "pbkdf2$" + hex(bits);
    }
    let a = 2166136261,
      s = salt + contrasena,
      out = "";
    for (let r = 0; r < 8; r++) {
      for (let i = 0; i < s.length; i++) {
        a ^= s.charCodeAt(i) + r;
        a = Math.imul(a, 16777619) >>> 0;
      }
      out += a.toString(16).padStart(8, "0");
    }
    return "weak$" + out;
  }
  var hashPw = generarHashContrasena;
  function lum(h) {
    const n = parseInt(h.slice(1), 16),
      r = (n >> 16) & 255,
      g = (n >> 8) & 255,
      b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }
  function toast(m, k) {
    const t = document.createElement("div");
    t.className = "toast " + (k || "");
    t.textContent = m;
    const c = $("#toasts");
    if (!c) return;
    c.appendChild(t);
    setTimeout(() => t.remove(), 3200);
  }

  function go(v) {
    if (v !== "access") limpiarHashAcceso();
    S.view = v;
    S.err = "";
    S.ov = null;
    renderAll();
    window.scrollTo(0, 0);
  }
  function limpiarHashAcceso() {
    S.accessRole = null;
    if (window.perfilesAcceso.listarDisponibles().some((perfil) => perfil.rutaAcceso === location.hash)) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }
  async function sincronizarPedidosSupabase() {
    const api = window.EstampaSupabase;
    const usuarioActual = user();
    if (!usuarioActual || S.qaRunning || location.hash === "#tester" || location.hash === "#autotest" || !api || typeof api.obtenerPedidos !== "function") return;
    try {
      const remotos = await api.obtenerPedidos();
      if (S.qaRunning || location.hash === "#tester" || location.hash === "#autotest") return;
      if (!Array.isArray(remotos) || !remotos.length) return;
      const mapaEstado = {
        pagado: "Pagado",
        pendiente: "Pendiente de pago",
        enviado: "Enviado",
        entregado: "Entregado",
        cancelado: "Cancelado",
      };
      let huboCambios = false;
      const esAdminActual = esAdministrador(usuarioActual);
      for (const ord of remotos) {
        const estadoLocal = mapaEstado[ord.status] || "Pendiente de pago";
        const esPedidoPropio = !esAdminActual || ord.es_propio !== false;
        const nombreCliente = ord.customer_name || (esPedidoPropio ? usuarioActual.name : "Cliente Estampa HN");
        const correoCliente = ord.customer_email || (esPedidoPropio ? usuarioActual.email : "");
        const existente = db.orders.find((local) => local.supabaseOrderId === ord.id);
        if (existente) {
          if (existente.status !== estadoLocal) {
            existente.status = estadoLocal;
            huboCambios = true;
          }
          if (ord.customer_name && existente.contact && existente.contact.name !== ord.customer_name) {
            existente.contact.name = ord.customer_name;
            existente.contact.email = correoCliente;
            huboCambios = true;
          }
          continue;
        }
        db.orders.push({
          id: "supa_" + ord.id,
          supabaseOrderId: ord.id,
          no: "EHN-" + String(ord.id).slice(0, 6).toUpperCase(),
          ts: ord.created_at ? Date.parse(ord.created_at) || now() : now(),
          userId: esPedidoPropio ? usuarioActual.id : ord.user_id || "remoto",
          guest: false,
          contact: {
            name: nombreCliente,
            email: correoCliente,
            phone: "",
            dept: "",
            city: "",
            addr: ord.shipping_address || "",
          },
          items: Array.isArray(ord.order_items)
            ? ord.order_items.map((it) => ({
                pid: it.product_id,
                name: "Camisa personalizada",
                color: "",
                size: it.size || "M",
                design: "",
                text: it.custom_text || "",
                qty: it.quantity || 1,
                unit: Number(it.unit_price) || 0,
              }))
            : [],
          subtotal: Number(ord.total) || 0,
          cd: 0,
          coupon: null,
          usedPts: 0,
          pr: 0,
          ship: 0,
          total: Number(ord.total) || 0,
          isv: 0,
          earn: 0,
          pay: { method: "card", brand: "Supabase", last4: "SYNC" },
          status: mapaEstado[ord.status] || "Pendiente de pago",
        });
        huboCambios = true;
      }
      if (huboCambios) {
        save();
        if (["account", "admin"].includes(S.view)) renderMain();
      }
    } catch (error) {
      console.warn("[EstampaHN] No se pudieron sincronizar pedidos remotos:", error);
    }
  }

  function aplicarRutaPathnameInicial() {
    const ruta = (window.location.pathname || "/").replace(/\/+$/, "") || "/";
    if (ruta === "/login") {
      S.accessRole = null;
      S.view = "auth";
      S.authMode = "login";
    } else if (ruta === "/admin") {
      const usuarioActual = user();
      if (esAdministrador(usuarioActual)) {
        S.view = "admin";
      } else {
        S.accessRole = "admin";
        S.view = "access";
        S.authMode = "login";
      }
    }
  }


  function inicializarAsistenteWhatsApp() {
    const wa = window.EstampaWhatsApp;
    const toggleBtn = document.getElementById("waToggleBtn");
    const closeBtn = document.getElementById("waCloseBtn");
    const panel = document.getElementById("waPanel");
    const link = document.getElementById("waEnviarLink");
    if (!wa || !toggleBtn || !panel || !link) return;

    const actualizarEnlace = () => {
      link.href = wa.generarUrlWhatsApp({
        estilo: document.getElementById("waEstilo")?.value,
        color: document.getElementById("waColor")?.value,
        talla: document.getElementById("waTalla")?.value,
        diseno: document.getElementById("waDiseno")?.value,
        texto: document.getElementById("waTexto")?.value,
      });
    };

    const alternar = (abrir) => {
      const visible = typeof abrir === "boolean" ? abrir : panel.hidden;
      panel.hidden = !visible;
      panel.style.display = visible ? "block" : "none";
      toggleBtn.setAttribute("aria-expanded", String(visible));
      if (visible) actualizarEnlace();
    };

    toggleBtn.addEventListener("click", () => alternar());
    if (closeBtn) closeBtn.addEventListener("click", () => alternar(false));
    panel.addEventListener("input", actualizarEnlace);
    panel.addEventListener("change", actualizarEnlace);
    actualizarEnlace();
  }

  function inicializarAvisoCookies() {
    const g = window.EstampaCookies;
    const banner = document.getElementById("cookieBanner");
    const cfg = document.getElementById("cookieConfigPanel");
    const chkPref = document.getElementById("chkCookiePreferencias");
    const chkAna = document.getElementById("chkCookieAnalitica");
    const openBtn = document.getElementById("openCookieSettingsBtn");
    const configBtn = banner && banner.querySelector('[data-cookie-act="toggle-config"]');
    if (!g || !banner) return;

    const abrir = (conPanel = false) => {
      const actual = g.obtenerConsentimiento();
      if (chkPref) chkPref.checked = Boolean(actual && actual.preferencias);
      if (chkAna) chkAna.checked = Boolean(actual && actual.analitica);
      if (cfg) cfg.hidden = !conPanel;
      if (configBtn) configBtn.setAttribute("aria-expanded", String(conPanel));
      banner.hidden = false;
      banner.style.display = "flex";
    };

    if (!g.obtenerConsentimiento()) abrir(false);
    if (openBtn) openBtn.addEventListener("click", () => abrir(true));

    banner.addEventListener("click", (e) => {
      const act = e.target.closest("[data-cookie-act]")?.dataset.cookieAct;
      if (!act) return;
      if (act === "toggle-config" && cfg) {
        cfg.hidden = !cfg.hidden;
        if (configBtn) configBtn.setAttribute("aria-expanded", String(!cfg.hidden));
        return;
      }
      const prefs =
        act === "accept"
          ? { preferencias: true, analitica: true }
          : act === "reject"
            ? { preferencias: false, analitica: false }
            : { preferencias: Boolean(chkPref?.checked), analitica: Boolean(chkAna?.checked) };
      g.guardarConsentimiento(prefs);
      banner.hidden = true;
      banner.style.display = "none";
    });
  }

  function registrarServiceWorkerPwa() {
    if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }
  function actualizarVistaPorHash() {
    const perfil = window.perfilesAcceso.listarDisponibles().find((opcion) => opcion.rutaAcceso === location.hash);
    if (perfil) {
      const usuarioActual = user();
      if (perfil.puedeAdministrar && esAdministrador(usuarioActual)) {
        S.accessRole = null;
        S.view = "admin";
        S.err = "";
        renderAll();
        return;
      }
      if (perfil.puedeVerQa && puedeAccederQa(usuarioActual)) {
        S.accessRole = null;
        S.view = "qa";
        S.err = "";
        renderAll();
        return;
      }
      S.accessRole = perfil.puedeAdministrar || perfil.puedeVerQa ? perfil.rol : null;
      S.view = S.accessRole ? "access" : "auth";
      S.authMode = "login";
      S.err = "";
      renderAll();
      return;
    }
    if (S.accessRole) {
      S.accessRole = null;
      if (S.view === "access") S.view = "shop";
      S.err = "";
      renderAll();
    }
  }
  window.addEventListener("hashchange", () => {
    if (APP_READY) actualizarVistaPorHash();
  });
  var ACCIONES_NAVEGACION = {
    nav: (el) => {
      let v = el.dataset.v;
      if (v === "account" && !user()) v = "auth";
      if (v === "admin" && !esAdministrador()) {
        S.accessRole = "admin";
        v = "access";
      }
      if (v === "qa" && !puedeAccederQa()) {
        toast("Acceso restringido a perfiles QA", "err");
        v = "shop";
      }
      go(v);
    },
    backToShop: () => go("shop"),
    scrollShop: () => {
      const s = $("#shop");
      if (s) s.scrollIntoView({ behavior: "smooth" });
    },
    ov: (el) => {
      const o = el.dataset.o;
      if (o === "mail")
        db.mails.forEach((m) => {
          if (!user() || m.to === user().email || S.mailAll) m.read = true;
        });
      S.ov = o;
      if (o === "mail") save();
      renderOverlay();
      badges();
    },
    closeOv: (el, e) => {
      if (el.dataset.force || e.target === el) {
        S.ov = null;
        renderOverlay();
      }
    },
    filtersToggle: () => {
      S.filtersOpen = !S.filtersOpen;
      const f = $("#filters");
      if (f) f.classList.toggle("open", S.filtersOpen);
    },
    fCat: (el) => {
      S.f.cat = el.dataset.v;
      S.shown = 12;
      renderFilters();
      renderGrid();
    },
    fColor: (el) => {
      S.f.color = S.f.color === el.dataset.v ? "" : el.dataset.v;
      S.shown = 12;
      renderFilters();
      renderGrid();
    },
    fSize: (el) => {
      S.f.size = S.f.size === el.dataset.v ? "" : el.dataset.v;
      S.shown = 12;
      renderFilters();
      renderGrid();
    },
    fClear: () => {
      S.f = { q: "", cat: "", color: "", size: "", min: "", max: "", sort: "rel" };
      S.shown = 12;
      const q = $("#q");
      if (q) q.value = "";
      renderFilters();
      renderGrid();
    },
    more: () => {
      S.shown += 12;
      renderGrid();
    },
  };

  var ACCIONES_CARRITO = {
    openProd: (el) => {
      const p = P(el.dataset.id);
      S.modal = {
        pid: p.id,
        color: p.colors[0],
        size: p.sizes.includes("M") ? "M" : p.sizes[0],
        design: p.design,
        text: "",
        qty: 1,
      };
      S.ov = "prod";
      renderOverlay();
    },
    oColor: (el) => {
      S.modal.color = el.dataset.v;
      renderOverlay();
    },
    oSize: (el) => {
      S.modal.size = el.dataset.v;
      renderOverlay();
    },
    oDesign: (el) => {
      S.modal.design = el.dataset.v;
      renderOverlay();
    },
    oQty: (el) => {
      S.modal.qty = Math.max(1, Math.min(10, S.modal.qty + +el.dataset.d));
      renderOverlay();
    },
    addCart: () => {
      const r = cartAdd(S.modal);
      if (!r.ok) {
        toast(r.error, "err");
        return;
      }
      toast("Agregado al carrito", "ok");
      S.ov = "cart";
      renderOverlay();
      badges();
    },
    cQty: (el) => {
      const i = +el.dataset.i;
      cartSet(i, db.cart[i].qty + +el.dataset.d);
      renderOverlay();
      badges();
    },
    cDel: (el) => {
      cartSet(+el.dataset.i, 0);
      renderOverlay();
      badges();
    },
    goCheckout: () => {
      const u = user();
      if (u) {
        S.co.name = S.co.name || u.name;
        S.co.email = S.co.email || u.email;
      }
      S.view = "checkout";
      S.err = "";
      S.ov = null;
      renderAll();
      window.scrollTo(0, 0);
    },
    payM: (el) => {
      S.co.pay = el.dataset.v;
      renderMain();
    },
    fillCard: () => {
      Object.assign(S.co, {
        card: "4242 4242 4242 4242",
        exp: "12/30",
        cvv: "123",
        holder: S.co.holder || "Cliente Prueba",
      });
      renderMain();
    },
  };

  var ACCIONES_SESION = {
    authMode: (el) => {
      S.authMode = el.dataset.v;
      S.err = "";
      renderMain();
    },
    logout: () => {
      logout();
      toast("Sesión cerrada");
      go("shop");
    },
    resend: () => {
      const u = user();
      if (!u) return;
      const r = sendVerification(u, false);
      toast(r.ok ? "Código reenviado (revisa ✉)" : r.error, r.ok ? "ok" : "err");
      badges();
    },
    useCode: (el) => {
      S.vcode = el.dataset.code;
      S.ov = null;
      S.view = "verify";
      renderAll();
    },
    mailAll: () => {
      S.mailAll = !S.mailAll;
      renderOverlay();
    },
    regFromGuest: () => {
      S.authMode = "register";
      go("auth");
    },
  };

  var ACCIONES_QA = {
    runAll: () => runTests(),
    runGroup: (el) => runTests(+el.dataset.g),
  };

  var ACCIONES_DATOS = {
    saveHtml: () => {
      download("tienda-camisas.html", buildHtml(), "text/html");
      toast("HTML descargado con los datos actuales", "ok");
    },
    exportJson: () => download("estampa-hn-datos.json", JSON.stringify(exportable(), null, 1), "application/json"),
    reset: async () => {
      if (!confirm("¿Restablecer todos los datos a los datos mock iniciales?")) return;
      try {
        localStorage.removeItem(KEY);
      } catch (e) {}
      await seed();
      S.qa = {};
      toast("Datos restablecidos", "ok");
      renderAll();
    },
  };

  var ACCIONES_ADMIN = {
    saveProduct: (el) => guardarPrecioStockProducto(el),
    deleteProduct: (el) => eliminarProductoCatalogo(el),
  };

  var ACT = {
    ...ACCIONES_NAVEGACION,
    ...ACCIONES_CARRITO,
    ...ACCIONES_SESION,
    ...ACCIONES_QA,
    ...ACCIONES_DATOS,
    ...ACCIONES_ADMIN,
  };

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const f = ACT[el.dataset.act];
    if (f) {
      if (el.tagName === "A") e.preventDefault();
      f(el, e);
    }
  });
  var qT = 0;
  function actualizarFiltroCatalogo(elemento) {
    const mapaFiltros = { q: "q", sort: "sort", min: "min", max: "max" };
    const claveFiltro = mapaFiltros[elemento.dataset.in];
    if (!claveFiltro) return false;

    S.f[claveFiltro] = claveFiltro === "q" ? elemento.value.slice(0, 60) : elemento.value;
    if (claveFiltro === "q") {
      clearTimeout(qT);
      qT = setTimeout(() => {
        if (S.view !== "shop") {
          S.view = "shop";
          S.ov = null;
          renderAll();
        } else {
          S.shown = 12;
          renderGrid();
        }
      }, 150);
    } else {
      if (claveFiltro === "min" || claveFiltro === "max") S.shown = 12;
      renderGrid();
    }
    return true;
  }

  function actualizarVistaPreviaModal() {
    if (!S.modal) return;
    const producto = P(S.modal.pid);
    if (!producto) return;
    const vistaPrevia = $("#mprev");
    const precio = $("#mprice");
    if (vistaPrevia) {
      vistaPrevia.innerHTML = shirtSVG(S.modal.color, S.modal.design, S.modal.text);
    }
    if (precio) {
      precio.textContent = Lps(unitPrice(producto, S.modal) * S.modal.qty);
    }
  }

  function actualizarPersonalizacionProducto(elemento) {
    if (elemento.dataset.in !== "mtext" || !S.modal) return false;
    const textoSaneado = cleanText(elemento.value).slice(0, 20);
    if (elemento.value !== textoSaneado) elemento.value = textoSaneado;
    S.modal.text = textoSaneado;
    actualizarVistaPreviaModal();
    return true;
  }

  function actualizarResumenCheckout(campo, elemento) {
    const usuarioActual = user();
    const desglose = totals(db.cart, {
      coupon: S.co.coupon,
      redeem: usuarioActual ? +S.co.redeem : 0,
      u: usuarioActual,
    });
    const resumen = $("#summary");
    const posicion = campo === "coupon" ? elemento.selectionStart : null;
    if (resumen) resumen.innerHTML = summaryHtml(desglose, usuarioActual);

    const elementoActualizado = $("#c_" + campo);
    if (elementoActualizado) {
      elementoActualizado.focus();
      if (posicion !== null) {
        try {
          elementoActualizado.setSelectionRange(posicion, posicion);
        } catch (error) {
          console.warn("[EstampaHN] No se pudo restaurar la posición del cursor:", error);
        }
      }
    }

    const botonPago = $('form[data-form="checkout"] .btn.pri');
    if (botonPago && !S.busy) botonPago.textContent = "Confirmar y pagar " + Lps(desglose.total);
  }

  function actualizarCampoCheckout(elemento) {
    if (elemento.dataset.in !== "co" || !elemento.name) return false;
    const campo = elemento.name;
    let valor = elemento.value;
    if (campo === "card") {
      valor = valor
        .replace(/\D/g, "")
        .slice(0, 19)
        .replace(/(.{4})/g, "$1 ")
        .trim();
    } else if (campo === "exp") {
      const digitos = valor.replace(/\D/g, "").slice(0, 4);
      valor = digitos.length > 2 ? digitos.slice(0, 2) + "/" + digitos.slice(2) : digitos;
    } else if (campo === "cvv") {
      valor = valor.replace(/\D/g, "").slice(0, 4);
    }
    if (elemento.value !== valor) elemento.value = valor;
    S.co[campo] = valor;

    if (campo === "coupon" || campo === "redeem") actualizarResumenCheckout(campo, elemento);
    return true;
  }

  function actualizarEstadoOrdenAdmin(elemento) {
    if (elemento.dataset.in !== "orderStatus" || !elemento.dataset.id) return false;
    const orden = db.orders.find((item) => item.id === elemento.dataset.id);
    if (!orden) return true;
    orden.status = elemento.value;
    save();
    const mapaRemoto = {
      Pagado: "pagado",
      "Pendiente de pago": "pendiente",
      "Contra entrega": "pendiente",
      Enviado: "enviado",
      Entregado: "entregado",
      Cancelado: "cancelado",
    };
    const api = window.EstampaSupabase;
    if (orden.supabaseOrderId && api && typeof api.actualizarEstadoPedido === "function") {
      api.actualizarEstadoPedido(orden.supabaseOrderId, mapaRemoto[orden.status] || "pendiente");
    }
    toast(`Estado actualizado a ${orden.status}`, "ok");
    renderMain();
    return true;
  }

  function actualizarRevisionQa(elemento) {
    if (elemento.dataset.in !== "chk") return false;
    db.settings.checks[elemento.dataset.id] = elemento.checked;
    save();
    return true;
  }

  function importarDatosArchivo(elemento, evento) {
    if (elemento.dataset.in !== "import" || evento.type !== "change") return false;
    const archivo = elemento.files[0];
    if (!archivo) return true;
    const lector = new FileReader();
    lector.onload = () => {
      try {
        const datos = JSON.parse(lector.result);
        if (!esEstructuraDbValida(datos))
          throw new Error("Formato inválido");
        datos.session = null;
        datos.lock = {};
        if (!datos.settings.checks || typeof datos.settings.checks !== "object" || Array.isArray(datos.settings.checks)) {
          datos.settings.checks = {};
        }
        db = datos;
        save();
        toast("Datos importados", "ok");
        renderAll();
      } catch (error) {
        toast("Archivo no válido", "err");
      }
    };
    lector.readAsText(archivo);
    return true;
  }

  function onInput(evento) {
    const elemento = evento.target && evento.target.closest("[data-in]");
    if (!elemento) return;
    if (actualizarFiltroCatalogo(elemento)) return;
    if (actualizarPersonalizacionProducto(elemento)) return;
    if (actualizarCampoCheckout(elemento)) return;
    if (actualizarEstadoOrdenAdmin(elemento)) return;
    if (actualizarRevisionQa(elemento)) return;
    importarDatosArchivo(elemento, evento);
  }
  document.addEventListener("input", onInput);
  document.addEventListener("change", onInput);
  async function procesarFormularioLogin(formulario) {
    const datos = new FormData(formulario);
    const resultado = await login(datos.get("email"), datos.get("password"));
    if (!resultado.ok) {
      S.err = resultado.error;
      renderMain();
      return;
    }

    toast("¡Bienvenido!", "ok");
    if (location.pathname === "/login" && window.history && typeof window.history.replaceState === "function") {
      window.history.replaceState(null, "", "/");
    }
    const regresarAlCheckout = db.cart.length && S.back === "checkout";
    S.back = "";
    if (regresarAlCheckout) {
      ACT.goCheckout();
    } else {
      go("account");
    }
  }

  async function procesarFormularioAccesoRestringido(formulario) {
    const rolRuta = S.accessRole;
    const perfilRuta = window.perfilesAcceso.obtener(rolRuta);
    const datos = new FormData(formulario);
    const resultado = await login(datos.get("email"), datos.get("password"));
    if (!resultado.ok) {
      S.err = resultado.error;
      renderMain();
      return;
    }

    const autorizado = perfilRuta.puedeAdministrar
      ? esAdministrador(resultado.user)
      : perfilRuta.puedeVerQa
        ? puedeAccederQa(resultado.user)
        : false;
    if (!autorizado) {
      logout();
      S.err =
        perfilRuta.puedeAdministrar
          ? "Acceso denegado: se requieren permisos de administrador"
          : "Acceso denegado: se requieren permisos para el panel QA";
      renderAll();
      return;
    }

    limpiarHashAcceso();
    toast("Acceso autorizado", "ok");
    go(perfilRuta.puedeAdministrar ? "admin" : "qa");
  }

  async function procesarFormularioRegistro(formulario) {
    const datos = new FormData(formulario);
    const resultado = await register({
      name: datos.get("name"),
      email: datos.get("email"),
      password: datos.get("password"),
    });
    if (!resultado.ok) {
      S.err = resultado.error;
      renderMain();
      return;
    }

    toast("Cuenta creada. Verifica tu correo.", "ok");
    S.vcode = "";
    go("verify");
    badges();
  }

  function procesarFormularioVerificacion(formulario) {
    const usuarioActual = user();
    if (!usuarioActual) {
      go("auth");
      return;
    }

    const codigo = new FormData(formulario).get("code");
    const resultado = verifyCode(usuarioActual, codigo);
    if (!resultado.ok) {
      S.err = resultado.error;
      renderMain();
      return;
    }

    S.vcode = "";
    toast("Correo verificado ✔", "ok");
    go("account");
  }

  async function procesarFormularioCheckout(formulario) {
    if (!formulario || formulario.dataset.form !== "checkout" || S.busy) return;
    S.busy = true;
    renderMain();
    const c = S.co;
    const resultado = await checkout({
      contact: { name: c.name, email: c.email, phone: c.phone, dept: c.dept, city: c.city, addr: c.addr },
      pay: { method: c.pay, card: c.card, exp: c.exp, cvv: c.cvv, holder: c.holder },
      coupon: c.coupon,
      redeem: +c.redeem || 0,
    });
    S.busy = false;
    if (!resultado.ok) {
      S.err = resultado.error;
      toast(resultado.error, "err");
      renderMain();
      window.scrollTo(0, 0);
      return;
    }

    S.last = resultado.order;
    Object.assign(S.co, { card: "", exp: "", cvv: "", coupon: "", redeem: 0 });
    go("done");
    badges();
  }

  var MANEJADORES_FORMULARIO = {
    login: procesarFormularioLogin,
    restrictedAccess: procesarFormularioAccesoRestringido,
    register: procesarFormularioRegistro,
    createProduct: procesarFormularioCrearProducto,
    verify: procesarFormularioVerificacion,
    checkout: procesarFormularioCheckout,
  };

  document.addEventListener("submit", async (evento) => {
    const formulario = evento.target;
    const manejador = formulario && MANEJADORES_FORMULARIO[formulario.dataset.form];
    if (!manejador) return;
    evento.preventDefault();
    S.err = "";
    await manejador(formulario);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && S.ov) {
      S.ov = null;
      renderOverlay();
    }
  });
  window.addEventListener("storage", (e) => {
    if (e.key === KEY && e.newValue && !S.qaRunning) {
      try {
        const datosSincronizados = JSON.parse(e.newValue);
        if (esEstructuraDbValida(datosSincronizados)) {
          db = datosSincronizados;
          renderAll();
        }
      } catch (error) {
        console.warn("[EstampaHN] Error al sincronizar almacenamiento entre pestañas:", error);
      }
    }
  });
  setInterval(() => {
    if (db && db.session && db.session.exp < now() && !S.qaRunning) {
      db.session = null;
      save();
      toast("Tu sesión expiró por inactividad");
      if (["account", "verify", "checkout", "admin", "qa"].includes(S.view)) go("shop");
      else renderHeader();
    }
  }, 30000);
  ["click", "keydown"].forEach((ev) =>
    document.addEventListener(
      ev,
      () => {
        if (db && db.session && !S.qaRunning) db.session.exp = now() + SESSION_MS;
      },
      { passive: true },
    ),
  );

  var puedeUsarPuenteQA = () =>
    S.qaRunning ||
    ["#tester", "#admin"].includes(window.location.hash) ||
    esTester(user()) ||
    esAdministrador(user());

  window.__EstampaQA = Object.freeze({
    obtenerDb: () => (puedeUsarPuenteQA() ? db : null),
    S,
    TESTS,
    indiceGrupoPorClave,
    $,
    $$,
    norm,
    uid,
    esc,
    money: Lps,
    prod: P,
    user,
    login,
    logout,
    register,
    addToCart: cartAdd,
    setCartQuantity: cartSet,
    totals,
    checkout,
    verifyCode,
    sendVerification,
    save,
    load,
    seed,
    renderAll,
    cartLines,
    luhn,
    expOk,
    search,
    cardHtml,
    accountChip,
    shirtSVG,
    verificarConsistenciaPuntos,
    r2,
    storageKey: KEY,
  });

  inicializarAvisoCookies();
  inicializarAsistenteWhatsApp();

  (async () => {
    if (!load()) await seed();
    await sincronizarCuentasBase();
    db.settings = db.settings || { checks: {} };
    db.settings.checks = db.settings.checks || {};
    db.lock = db.lock || {};
    db.cart = db.cart || [];
    APP_READY = true;
    actualizarVistaPorHash();
    renderAll();
    mostrarAdvertenciaAlmacenamiento();
    void sincronizarCatalogoSupabase();
    if (location.hash === "#autotest") {
      await runTests();
      document.body.setAttribute("data-qa", JSON.stringify(S.qa));
    }
  })();

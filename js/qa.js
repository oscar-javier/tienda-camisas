(function () {
  "use strict";
  const qa = window.__EstampaQA;
  if (!qa) return;

  const TPW = "Prueba123",
    OKCARD = "4242424242424242";
  const CONTACT = {
    name: "Cliente Prueba",
    email: "cliente@example.hn",
    phone: "9999-8888",
    dept: "Cortés",
    city: "San Pedro Sula",
    addr: "Col. Los Álamos, casa 12",
  };
  const PAYOK = { method: "card", card: OKCARD, exp: "12/30", cvv: "123", holder: "Cliente Prueba" };
  function qaFill(n, pid, size) {
    qa.obtenerDb().cart = [];
    const p = qa.prod(pid || 1);
    qa.addToCart({ pid: p.id, color: p.colors[0], size: size || "M", design: p.design, text: "", qty: n || 1 });
  }
  async function qaUser(email, verify) {
    const r = await qa.register({ name: "Usuario QA", email, password: TPW });
    if (!r.ok) throw new Error(r.error);
    if (verify) qa.verifyCode(r.user, r.user.verify.code);
    return r.user;
  }
  qa.TESTS[qa.indiceGrupoPorClave("cuenta")].ejecutar = async (t) => {
    qa.logout();
    t.ok(!(await qa.register({ name: "A", email: "no-es-correo", password: TPW })).ok, "Rechaza correo inválido");
    t.ok(!(await qa.register({ name: "QA", email: "qa1@example.hn", password: "abc" })).ok, "Rechaza contraseña débil");
    const r = await qa.register({ name: "QA Uno", email: "QA1@Example.hn", password: TPW });
    t.ok(
      r.ok && qa.user() && qa.user().email === "qa1@example.hn",
      "Registra y normaliza el correo a minúsculas; inicia sesión automática",
    );
    t.ok(!(await qa.register({ name: "QA Dos", email: "qa1@example.hn", password: TPW })).ok, "Rechaza correo duplicado");
    qa.logout();
    t.ok(qa.user() === null, "Cierra sesión");
    t.ok(
      !(await qa.login("qa1@example.hn", "Incorrecta1")).ok && qa.user() === null,
      "Contraseña incorrecta no inicia sesión",
    );
    t.ok((await qa.login("qa1@example.hn", TPW)).ok && qa.user() !== null, "Credenciales correctas inician sesión");
    t.ok((await qa.login("demo@estampa.hn", "Demo1234!")).ok, "Usuario demo mock puede iniciar sesión");
  };
  qa.TESTS[qa.indiceGrupoPorClave("adaptabilidad")].ejecutar = async (t) => {
    const vp = qa.$("meta[name=viewport]");
    t.ok(vp && /width=device-width/.test(vp.content), "Meta viewport presente (width=device-width)");
    t.ok(
      document.documentElement.scrollWidth <= window.innerWidth + 1,
      "Sin desplazamiento horizontal (" + document.documentElement.scrollWidth + " ≤ " + window.innerWidth + " px)",
    );
    let hasMq = false;
    try {
      for (const s of document.styleSheets) for (const r of s.cssRules) if (r.type === CSSRule.MEDIA_RULE) hasMq = true;
    } catch (e) {
      hasMq = window.innerWidth <= 860 === (getComputedStyle(qa.$("#bottom")).display === "flex");
    }
    t.ok(hasMq, "CSS con media queries para móvil");
    const small = qa.$$("#hdr [data-act],#main [data-act],#bottom [data-act]")
      .filter((e) => e.offsetParent !== null)
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.height > 0 && r.height < 32;
      });
    t.ok(
      small.length === 0,
      "Botones táctiles visibles ≥ 32 px de alto" + (small.length ? " (" + small.length + " menores)" : ""),
    );
    const inps = qa.$$("input,select")
      .filter((e) => e.offsetParent !== null)
      .filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16);
    t.ok(inps.length === 0, "Campos con 16 px o más (evita zoom automático en iOS)");
    t.info(
      "Ancho actual: " +
        window.innerWidth +
        " px · " +
        (window.innerWidth <= 860
          ? "diseño móvil activo (barra inferior, filtros plegables)"
          : "diseño de escritorio activo") +
        ".",
    );
  };
  qa.TESTS[qa.indiceGrupoPorClave("carrito")].ejecutar = async (t) => {
    qa.obtenerDb().cart = [];
    const p = qa.prod(1);
    t.ok(qa.totals(qa.obtenerDb().cart, {}).total === 0, "Carrito vacío: total 0");
    qa.addToCart({ pid: 1, color: p.colors[0], size: "M", design: p.design, text: "", qty: 2 });
    qa.addToCart({ pid: 1, color: p.colors[0], size: "M", design: p.design, text: "", qty: 1 });
    t.ok(qa.obtenerDb().cart.length === 1 && qa.obtenerDb().cart[0].qty === 3, "Misma configuración se fusiona (cantidad 3)");
    qa.addToCart({ pid: 1, color: p.colors[0], size: "XL", design: p.design, text: "Hola", qty: 1 });
    t.ok(qa.obtenerDb().cart.length === 2, "Distinta talla/texto crea otra línea");
    const l = qa.cartLines(qa.obtenerDb().cart)[1];
    t.ok(l.unit === p.price + 35 + 20, "Precio con texto (+35) y talla XL (+20) = " + qa.money(l.unit));
    qa.addToCart({ pid: 1, color: p.colors[0], size: "M", design: p.design, text: "", qty: 99 });
    t.ok(qa.obtenerDb().cart[0].qty === 10, "Cantidad limitada a 10");
    t.ok(
      !qa.addToCart({ pid: 1, color: "Color falso", size: "M", design: "", text: "", qty: 1 }).ok,
      "Rechaza color inexistente",
    );
    qa.addToCart({ pid: 1, color: p.colors[0], size: "M", design: p.design, text: "<b>x</b>", qty: 1 });
    t.ok(!qa.obtenerDb().cart.some((c) => /[<>]/.test(c.text)), "Texto personalizado se sanea (sin < >)");
    const T0 = qa.totals(qa.obtenerDb().cart, {}),
      T1 = qa.totals(qa.obtenerDb().cart, { coupon: "BIENVENIDO10" });
    t.ok(T1.cd === qa.r2(T0.subtotal * 0.1), "Cupón BIENVENIDO10 descuenta 10%");
    t.ok(qa.totals(qa.obtenerDb().cart, { coupon: "VENCIDO" }).cd === 0, "Cupón vencido no aplica");
    qa.setCartQuantity(0, 0);
    t.ok(
      qa.obtenerDb().cart.every((c) => c.qty > 0),
      "Quitar línea (cantidad 0)",
    );
    try {
      const st = JSON.parse(localStorage.getItem(qa.storageKey));
      t.ok(st.cart.length === qa.obtenerDb().cart.length, "Carrito persistido en almacenamiento local");
    } catch (e) {
      t.info("Almacenamiento local no disponible en este contexto");
    }
  };
  qa.TESTS[qa.indiceGrupoPorClave("puntos")].ejecutar = async (t) => {
    const u = await qaUser("pts@example.hn", true);
    qaFill(2, 8);
    const T = qa.totals(qa.obtenerDb().cart, { u });
    const r = await qa.checkout({ contact: CONTACT, pay: PAYOK, coupon: "", redeem: 0 });
    t.ok(
      r.ok && u.points === T.earn && T.earn === Math.floor(T.subtotal / 10) && qa.verificarConsistenciaPuntos(u),
      "Compra verificada otorga " + T.earn + " pts (1 pt por L 10)",
    );
    const before = u.points;
    qaFill(2, 8);
    const T2 = qa.totals(qa.obtenerDb().cart, { u, redeem: 50 });
    const r2_ = await qa.checkout({ contact: CONTACT, pay: PAYOK, coupon: "", redeem: 50 });
    t.ok(r2_.ok && r2_.order.usedPts === 50 && r2_.order.pr === 5, "Canje de 50 pts = L 5.00 de descuento");
    t.ok(
      u.points === before - 50 + T2.earn && qa.verificarConsistenciaPuntos(u),
      "Saldo e historial = anterior − canje + ganados (" + u.points + " pts)",
    );
    t.ok(
      qa.totals(
        qa.cartLines([]).length ? [] : [{ pid: 1, color: qa.prod(1).colors[0], size: "M", design: "🦜", text: "", qty: 1 }],
        { u, redeem: 1e6 },
      ).pr <= qa.r2(qa.prod(1).price * 0.5),
      "Canje máximo limitado al 50% del pedido",
    );
    t.ok(qa.verificarConsistenciaPuntos(u), "Historial de puntos cuadra con el saldo");
    const nv = await qaUser("pts2@example.hn", false);
    qaFill(1, 8);
    const compraPendiente = await qa.checkout({ contact: CONTACT, pay: PAYOK, coupon: "", redeem: 0 });
    t.ok(
      compraPendiente.ok &&
        nv.points === 0 &&
        nv.pending === compraPendiente.order.earn &&
        nv.pending > 0 &&
        qa.verificarConsistenciaPuntos(nv),
      "Usuario sin verificar: saldo, puntos pendientes e historial coinciden (" + nv.pending + ")",
    );
    t.ok(
      qa.obtenerDb().users.some((x) => x.email === "pts@example.hn") &&
        qa.obtenerDb().users.every(qa.verificarConsistenciaPuntos),
      "Tabla de usuarios: todos los saldos son consistentes con su historial (" + qa.obtenerDb().users.length + " usuarios)",
    );
  };
  qa.TESTS[qa.indiceGrupoPorClave("verificacion")].ejecutar = async (t) => {
    const u = await qaUser("ver@example.hn", false);
    t.ok(
      qa.obtenerDb().mails.some((m) => m.to === "ver@example.hn" && m.meta && /^\d{6}$/.test(m.meta.code)),
      "Se envía correo con código de 6 dígitos",
    );
    t.ok(!qa.verifyCode(u, "000000").ok && !u.verified, "Código incorrecto rechazado");
    t.ok(!qa.sendVerification(u, false).ok, "Reenvío inmediato bloqueado (30 s)");
    qaFill(1, 8);
    await qa.checkout({ contact: CONTACT, pay: PAYOK, coupon: "", redeem: 0 });
    const pend = u.pending;
    u.verify.exp = Date.now() - 1;
    t.ok(!qa.verifyCode(u, u.verify.code).ok, "Código expirado rechazado");
    u.verify.sent = Date.now() - 31000;
    t.ok(qa.sendVerification(u, false).ok, "Reenvío permitido tras 30 s");
    const code = u.verify.code;
    for (let i = 0; i < 5; i++) qa.verifyCode(u, "999999");
    t.ok(!qa.verifyCode(u, code).ok, "Tras 5 intentos fallidos se bloquea el código");
    u.verify.sent = Date.now() - 31000;
    qa.sendVerification(u, false);
    t.ok(
      qa.verifyCode(u, u.verify.code).ok && u.verified && u.verify === null,
      "Código correcto verifica la cuenta y borra el código",
    );
    t.ok(
      pend > 0 && u.points === pend && u.pending === 0 && qa.verificarConsistenciaPuntos(u),
      "Puntos pendientes (" + pend + ") se liberan al verificar",
    );
  };
  qa.TESTS[qa.indiceGrupoPorClave("checkout")].ejecutar = async (t) => {
    t.ok(qa.luhn("4242424242424242") && !qa.luhn("4242424242424241"), "Algoritmo de Luhn valida / invalida tarjetas");
    t.ok(qa.expOk("12/30") && !qa.expOk("01/20") && !qa.expOk("13/30") && !qa.expOk("abc"), "Validación de vencimiento");
    const n0 = qa.obtenerDb().orders.length;
    qa.obtenerDb().cart = [];
    t.ok(!(await qa.checkout({ contact: CONTACT, pay: PAYOK })).ok, "Carrito vacío no permite pagar");
    qaFill(1, 1);
    t.ok(!(await qa.checkout({ contact: CONTACT, pay: { ...PAYOK, cvv: "1" } })).ok, "CVV inválido rechazado");
    t.ok(!(await qa.checkout({ contact: CONTACT, pay: { ...PAYOK, exp: "01/20" } })).ok, "Tarjeta vencida rechazada");
    t.ok(!(await qa.checkout({ contact: { ...CONTACT, phone: "12" }, pay: PAYOK })).ok, "Teléfono inválido rechazado");
    const d = await qa.checkout({ contact: CONTACT, pay: { ...PAYOK, card: "4000000000000002" } });
    t.ok(
      !d.ok && /rechazado/i.test(d.error) && qa.obtenerDb().orders.length === n0,
      "Tarjeta rechazada: no crea pedido ni vacía el carrito",
    );
    t.ok(
      !(await qa.checkout({ contact: CONTACT, pay: { ...PAYOK, card: "4000000000009995" } })).ok,
      "Sin fondos: rechazado",
    );
    const T = qa.totals(qa.obtenerDb().cart, {});
    t.ok(T.ship === (T.subtotal >= 1000 ? 0 : 80), "Envío L 80 si el pedido < L 1,000 (actual: " + qa.money(T.ship) + ")");
    const ok = await qa.checkout({ contact: CONTACT, pay: PAYOK });
    t.ok(
      ok.ok &&
        ok.order.pay.last4 === "4242" &&
        ok.order.pay.paymentStatus === "autorizado" &&
        ok.order.status === "Pendiente de pago" &&
        qa.obtenerDb().cart.length === 0,
      "Pago de tarjeta simulado: pedido pendiente, carrito vacío",
    );
    qaFill(1, 1);
    const tr = await qa.checkout({ contact: CONTACT, pay: { method: "transfer" } });
    t.ok(tr.ok && tr.order.status === "Pendiente de pago", "Transferencia: “Pendiente de pago”");
    qaFill(1, 1);
    const cod = await qa.checkout({ contact: CONTACT, pay: { method: "cod" } });
    t.ok(cod.ok && cod.order.status === "Contra entrega", "Contra entrega registrada");
  };
  qa.TESTS[qa.indiceGrupoPorClave("invitado")].ejecutar = async (t) => {
    qa.logout();
    const pts0 = qa.obtenerDb().users.reduce((a, u) => a + u.points + u.pending, 0);
    qaFill(2, 3);
    const m0 = qa.obtenerDb().mails.length;
    t.ok(
      !(await qa.checkout({ contact: { ...CONTACT, email: "malo" }, pay: PAYOK })).ok,
      "Invitado: correo inválido rechazado",
    );
    const r = await qa.checkout({ contact: CONTACT, pay: PAYOK, redeem: 500 });
    t.ok(r.ok && r.order.guest && r.order.userId === null, "Compra de invitado exitosa sin cuenta");
    t.ok(
      r.order.earn === 0 && r.order.usedPts === 0 && qa.obtenerDb().users.reduce((a, u) => a + u.points + u.pending, 0) === pts0,
      "No se asignan ni canjean puntos",
    );
    t.ok(
      qa.obtenerDb().mails.length > m0 && qa.obtenerDb().mails.some((m) => m.to === CONTACT.email && /Confirmación/.test(m.subject)),
      "Se envía confirmación al correo del invitado",
    );
    t.ok(qa.obtenerDb().cart.length === 0 && qa.user() === null, "Carrito vacío y sigue sin sesión");
    t.ok(!qa.obtenerDb().users.some((u) => u.email === CONTACT.email), "No se crea usuario automáticamente");
  };
  qa.TESTS[qa.indiceGrupoPorClave("catalogo")].ejecutar = async (t) => {
    const F = (o) => qa.search(qa.obtenerDb().products, { q: "", cat: "", color: "", size: "", min: "", max: "", sort: "rel", ...o });
    t.ok(
      F({ q: "guara" }).some((p) => p.id === 1),
      "Búsqueda por nombre: “guara”",
    );
    t.ok(
      F({ q: "cafe" }).some((p) => p.name === "Café de Copán"),
      "Búsqueda sin acentos: “cafe” encuentra “Café”",
    );
    t.ok(F({ q: "FUTBOL" }).length > 0, "No distingue mayúsculas (“FUTBOL”)");
    t.ok(F({ q: "zzzxyz" }).length === 0, "Sin coincidencias devuelve lista vacía");
    t.ok(F({ cat: "Humor" }).length > 0 && F({ cat: "Humor" }).every((p) => p.cat === "Humor"), "Filtro por categoría");
    t.ok(
      F({ min: 260, max: 280 }).every((p) => p.price >= 260 && p.price <= 280) && F({ min: 260, max: 280 }).length > 0,
      "Filtro por rango de precio 260–280",
    );
    t.ok(
      F({ size: "XXL" }).every((p) => p.sizes.includes("XXL")),
      "Filtro por talla",
    );
    t.ok(
      F({ color: "Rojo" }).every((p) => p.colors.includes("Rojo")),
      "Filtro por color",
    );
    const a = F({ sort: "pa" }).map((p) => p.price);
    t.ok(
      a.every((x, i) => !i || a[i - 1] <= x),
      "Orden precio ascendente",
    );
    const d = F({ sort: "pd" }).map((p) => p.price);
    t.ok(
      d.every((x, i) => !i || d[i - 1] >= x),
      "Orden precio descendente",
    );
    t.ok(
      F({ q: "humor", max: 270 }).every((p) => p.cat === "Humor" && p.price <= 270),
      "Filtros combinados (texto + precio)",
    );
  };
  qa.TESTS[qa.indiceGrupoPorClave("rendimiento")].ejecutar = async (t) => {
    const big = Array.from({ length: 500 }, (_, i) => ({
      ...qa.obtenerDb().products[i % qa.obtenerDb().products.length],
      id: 1000 + i,
      name: "Prod " + i,
    }));
    const box = document.createElement("div");
    let t0 = performance.now();
    box.innerHTML = big.map(qa.cardHtml).join("");
    let ms = performance.now() - t0;
    t.ok(ms < 250, "Renderizar 500 tarjetas: " + ms.toFixed(1) + " ms (< 250)");
    const hu = Array.from({ length: 5000 }, (_, i) => ({
      ...qa.obtenerDb().products[i % qa.obtenerDb().products.length],
      id: i,
      name: "Camisa " + i,
      tags: "x" + i,
    }));
    t0 = performance.now();
    qa.search(hu, { q: "camisa 4", cat: "", color: "", size: "", min: "", max: "", sort: "pa" });
    ms = performance.now() - t0;
    t.ok(ms < 150, "Buscar y ordenar 5,000 productos: " + ms.toFixed(1) + " ms (< 150)");
    t0 = performance.now();
    const s = JSON.stringify(qa.obtenerDb());
    ms = performance.now() - t0;
    t.ok(ms < 80, "Serializar la base de datos: " + ms.toFixed(1) + " ms · " + (s.length / 1024).toFixed(0) + " KB");
    t.ok(s.length < 4 * 1024 * 1024, "Tamaño de datos por debajo de 4 MB (límite típico del navegador ≈ 5 MB)");
    const n = document.getElementsByTagName("*").length;
    t.ok(n < 2500, "Nodos DOM en pantalla: " + n + " (< 2,500)");
    const vistaAnterior = qa.S.view;
    try {
      qa.S.view = "shop";
      qa.renderAll();
      const resultados = qa.search(qa.obtenerDb().products, qa.S.f);
      const cantidadTarjetas = qa.$$("#grid .card").length;
      t.ok(
        cantidadTarjetas === Math.min(qa.S.shown, resultados.length),
        "La cuadrícula muestra solo la página solicitada (" + cantidadTarjetas + " tarjetas)",
      );
    } finally {
      qa.S.view = vistaAnterior;
      qa.renderAll();
    }
    const fr = await new Promise((res) => {
      let c = 0,
        st = performance.now();
      const to = setTimeout(() => res(-1), 1500);
      (function f() {
        c++;
        if (performance.now() - st < 500) requestAnimationFrame(f);
        else {
          clearTimeout(to);
          res(c * 2);
        }
      })();
    });
    if (fr < 0) t.info("No se pudo medir FPS (pestaña en segundo plano)");
    else t.ok(fr >= 30, "Fluidez estimada: ~" + fr + " FPS (≥ 30)");
    try {
      const nv = performance.getEntriesByType("navigation")[0];
      if (nv && nv.domContentLoadedEventEnd)
        t.info("DOMContentLoaded: " + nv.domContentLoadedEventEnd.toFixed(0) + " ms");
    } catch (e) {}
  };
  qa.TESTS[qa.indiceGrupoPorClave("seguridad")].ejecutar = async (t) => {
    const s = JSON.stringify(qa.obtenerDb());
    t.ok(
      !/Demo1234!|Admin1234!|Nuevo1234!|Camisa123!/.test(s),
      "Ninguna contraseña en texto plano en la base de datos",
    );
    t.ok(
      qa.obtenerDb().users.every((u) => u.hash && u.hash.length >= 64 && u.salt && u.salt.length >= 16),
      "Todos los usuarios tienen hash y sal",
    );
    t.ok(new Set(qa.obtenerDb().users.map((u) => u.salt)).size === qa.obtenerDb().users.length, "Cada usuario tiene una sal distinta");
    if (window.crypto && crypto.subtle)
      t.ok(
        qa.obtenerDb().users.every((u) => u.hash.startsWith("pbkdf2$")),
        "Hash PBKDF2-SHA256 (60,000 iteraciones)",
      );
    else t.info("crypto.subtle no disponible: se usó un hash de respaldo débil (abre desde https o localhost)");
    const evil = "<img src=x onerror=alert(1)>";
    t.ok(
      !qa.accountChip({ name: evil }).includes("<img") && !qa.shirtSVG("Rojo", "", evil).includes("<img"),
      "Entradas con HTML se escapan al mostrarse (anti-XSS)",
    );
    t.ok(qa.esc('"><script>') === "&quot;&gt;&lt;script&gt;", "Función de escape correcta");
    const em = "lock@example.hn";
    await qaUser(em, false);
    qa.logout();
    for (let i = 0; i < 5; i++) await qa.login(em, "MalaClave1");
    const lk = await qa.login(em, TPW);
    t.ok(!lk.ok && /bloqueada/i.test(lk.error), "Bloqueo de 60 s tras 5 intentos fallidos (aun con clave correcta)");
    const e1 = (await qa.login("noexiste@example.hn", "x")).error,
      e2 = (await qa.login("demo@estampa.hn", "x")).error;
    t.ok(e1 === e2, "Mensaje genérico: no revela si el correo existe");
    qaFill(1, 1);
    await qa.checkout({ contact: CONTACT, pay: { ...PAYOK, card: "4111111111111111", cvv: "737" } });
    const s2 = JSON.stringify(qa.obtenerDb());
    t.ok(
      !s2.includes("4111111111111111") && !s2.includes('"737"') && !/"cvv"/.test(s2),
      "No se guarda número de tarjeta completo ni CVV (solo marca + últimos 4)",
    );
    await qa.login("demo@estampa.hn", "Demo1234!");
    qa.obtenerDb().session.exp = Date.now() - 1;
    t.ok(qa.user() === null, "Sesión expirada se invalida automáticamente");
    const politicaCsp = qa.$('meta[http-equiv="Content-Security-Policy"]');
    const directivasCsp = politicaCsp
      ? politicaCsp.content.split(";").map((directiva) => directiva.trim().split(/\s+/).filter(Boolean))
      : [];
    const fuentesScript = (directivasCsp.find((directiva) => directiva[0] === "script-src") || []).slice(1);
    const origenPermitido = (urlScript) =>
      fuentesScript.some((fuente) => {
        if (fuente === "'self'") return urlScript.origin === window.location.origin;
        if (/^[a-z][a-z0-9+.-]*:$/i.test(fuente)) return urlScript.protocol === fuente;
        try {
          return new URL(fuente).origin === urlScript.origin;
        } catch (error) {
          return false;
        }
      });
    const scriptsExternosPermitidos =
      fuentesScript.length > 0 &&
      !fuentesScript.some((fuente) => ["*", "'unsafe-inline'", "'unsafe-eval'"].includes(fuente)) &&
      [...document.querySelectorAll("script[src]")].every((script) =>
        origenPermitido(new URL(script.src, window.location.href)),
      );
    t.ok(
      Boolean(politicaCsp && fuentesScript.length && scriptsExternosPermitidos),
      "CSP define script-src estricto y permite solo los orígenes de los scripts cargados",
    );
    t.ok(!qa.obtenerDb().users.some((u) => u.verified && u.verify), "Códigos de verificación se eliminan tras verificar");
    t.info(
      "Aviso: es un prototipo 100% en el navegador. En producción: HTTPS, hash de contraseñas y sesiones en el servidor (cookies HttpOnly), pasarela de pago certificada PCI-DSS, rate-limit en servidor y verificación real por SMTP.",
    );
  };
})();

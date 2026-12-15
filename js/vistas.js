// Vistas HTML, renderizadores y estado de interfaz de Estampa HN
  var S = {
    view: "shop",
    f: { q: "", cat: "", color: "", size: "", min: "", max: "", sort: "rel" },
    shown: 12,
    ov: null,
    modal: null,
    filtersOpen: false,
    authMode: "login",
    accessRole: null,
    err: "",
    busy: false,
    co: {
      name: "",
      email: "",
      phone: "",
      dept: "",
      city: "",
      addr: "",
      pay: "card",
      card: "",
      exp: "",
      cvv: "",
      holder: "",
      coupon: "",
      redeem: 0,
    },
    last: null,
    qa: {},
    qaRunning: false,
    mailAll: true,
  };

  var accountChip = (u) => "<span>👤 " + esc(u.name.split(" ")[0]) + "</span>";
  function cartCount() {
    return db.cart.reduce((a, c) => a + c.qty, 0);
  }
  function unread() {
    return db.mails.filter((m) => !m.read).length;
  }
  function renderizarBotonesSesion(usuario) {
    const enlaceAdmin = esAdministrador(usuario)
      ? '<button class="btn" data-act="nav" data-v="admin">🛠️ Panel Admin</button>'
      : "";
    const enlaceQa = puedeAccederQa(usuario)
      ? '<button class="btn" data-act="nav" data-v="qa">🧪 Pruebas QA</button>'
      : "";
    return (
      '<nav class="dnav fila-flex-wrap"><button class="btn" data-act="nav" data-v="shop">Tienda</button>' +
      enlaceAdmin +
      enlaceQa +
      '<button class="btn" data-act="nav" data-v="account">' +
      (usuario ? accountChip(usuario) : "Cuenta") +
      "</button></nav>"
    );
  }
  function renderizarBadgeCarrito(cantidad) {
    return '<span class="badge cartN">' + (cantidad || "") + "</span>";
  }
  function renderizarNavegacionMovil(usuario) {
    const esAdmin = esAdministrador(usuario);
    const puedeVerQa = puedeAccederQa(usuario);
    const opcionesMovil = [
      ["shop", "🛍", "Tienda"],
      ["cart", "🛒", "Carrito"],
      ["account", "👤", usuario ? "Cuenta" : "Entrar"],
      ...(esAdmin ? [["admin", "🛠️", "Admin"]] : []),
      ...(puedeVerQa ? [["qa", "🧪", "Pruebas"]] : []),
    ];
    return opcionesMovil
      .map(
        ([v, i, t]) =>
          '<button class="' +
          (S.view === v ? "on" : "") +
          (v === "account" && !usuario ? " entrar" : "") +
          '" data-act="' +
          (v === "cart" ? "ov" : "nav") +
          '" data-v="' +
          v +
          '" data-o="cart"><span class="i">' +
          i +
          "</span>" +
          t +
          (v === "cart" ? renderizarBadgeCarrito(cartCount()) : "") +
          "</button>",
      )
      .join("");
  }
  function renderHeader() {
    const usuario = user();
    const cantidadCarrito = cartCount();
    $("#hdr").innerHTML =
      '<header class="top"><div class="wrap hbar"><button class="logo btn" style="border:0;background:none" data-act="nav" data-v="shop" aria-label="Inicio">👕 Estampa<b>HN</b></button>' +
      '<div class="search"><input id="q" type="search" placeholder="Buscar camisas (ej. café, fútbol, humor)…" value="' +
      esc(S.f.q) +
      '" autocomplete="off" data-in="q" aria-label="Buscar"></div>' +
      renderizarBotonesSesion(usuario) +
      '<div class="hicons fila-flex"><button class="btn" data-act="ov" data-o="mail" aria-label="Correos">✉<span class="badge mailN"></span></button><button class="btn" data-act="ov" data-o="cart" aria-label="Carrito">🛒' +
      renderizarBadgeCarrito(cantidadCarrito) +
      "</button></div></div></header>";
    $("#bottom").innerHTML = renderizarNavegacionMovil(usuario);
    badges();
  }
  function badges() {
    const c = cartCount(),
      m = unread();
    $$(".cartN").forEach((e) => (e.textContent = c || ""));
    $$(".mailN").forEach((e) => (e.textContent = m || ""));
  }
  function renderMain() {
    const v = S.view,
      u = user();
    let h = "";
    if (S.view === "shop") h = shopView();
    else if (v === "auth") h = authView();
    else if (v === "verify") h = verifyView(u);
    else if (v === "checkout") h = checkoutView(u);
    else if (v === "done") h = doneView();
    else if (v === "account") h = u ? accountView(u) : authView();
    else if (v === "access") h = accessView(S.accessRole);
    else if (v === "admin") h = adminView(u);
    else if (v === "qa") {
      if (!puedeAccederQa(u)) {
        S.view = "shop";
        h = shopView();
      } else {
        h = qaView();
      }
    }
    $("#main").innerHTML = h;
    if (S.view === "shop") {
      renderFilters();
      renderGrid();
    }
    if (S.view === "qa") renderQa();
  }
  function renderAll() {
    renderHeader();
    renderMain();
    renderOverlay();
    document.body.classList.toggle("lock", !!S.ov);
  }

  function shopView() {
    return (
      '<section class="hero"><div><h1>Camisas que cuentan tu historia</h1><p>Elige un diseño, cambia el color, agrega tu texto y estréna. <b>Envío gratis desde L 1,000</b> · Gana <b>1 punto por cada L 10</b> en compras.</p><button class="btn pri" data-act="scrollShop">Ver camisas</button></div><div>' +
      shirtSVG("Azul marino", "🦜", "Catracho") +
      "</div></section>" +
      '<div class="shop" id="shop"><aside class="filters ' +
      (S.filtersOpen ? "open" : "") +
      '" id="filters"></aside><section><div class="bar"><button class="btn ghost fbtn" data-act="filtersToggle">⚙ Filtros</button><span class="sp" id="count"></span><select data-in="sort" aria-label="Ordenar" style="width:auto"><option value="rel">Relevancia</option><option value="r">Mejor valoradas</option><option value="pa">Precio: menor a mayor</option><option value="pd">Precio: mayor a menor</option><option value="n">Nombre A-Z</option></select></div><div id="grid" class="grid"></div><div id="more" style="text-align:center;margin:16px"></div></section></div>'
    );
  }
  function renderFilters() {
    const f = S.f,
      el = $("#filters");
    if (!el) return;
    el.innerHTML =
      '<h3>Categoría</h3><div class="chips"><button class="chip ' +
      (!f.cat ? "on" : "") +
      '" data-act="fCat" data-v="">Todas</button>' +
      CATS.map(
        (c) =>
          '<button class="chip ' +
          (f.cat === c ? "on" : "") +
          '" data-act="fCat" data-v="' +
          esc(c) +
          '">' +
          esc(c) +
          "</button>",
      ).join("") +
      "</div>" +
      '<h3>Color</h3><div class="chips">' +
      Object.keys(COLORS)
        .map(
          (c) =>
            '<button class="sw ' +
            (f.color === c ? "on" : "") +
            '" style="background:' +
            COLORS[c] +
            '" title="' +
            esc(c) +
            '" aria-label="' +
            esc(c) +
            '" data-act="fColor" data-v="' +
            esc(c) +
            '"></button>',
        )
        .join("") +
      "</div>" +
      '<h3>Talla</h3><div class="chips">' +
      SIZES.map(
        (s) =>
          '<button class="chip ' +
          (f.size === s ? "on" : "") +
          '" data-act="fSize" data-v="' +
          s +
          '">' +
          s +
          "</button>",
      ).join("") +
      "</div>" +
      '<h3>Precio (L)</h3><div class="row2"><input type="number" inputmode="numeric" min="0" placeholder="Mín" data-in="min" value="' +
      esc(f.min) +
      '" aria-label="Precio mínimo"><input type="number" inputmode="numeric" min="0" placeholder="Máx" data-in="max" value="' +
      esc(f.max) +
      '" aria-label="Precio máximo"></div>' +
      '<p style="margin:14px 0 0"><button class="btn sm ghost" data-act="fClear">Limpiar filtros</button></p>';
    const sel = $("select[data-in=sort]");
    if (sel) sel.value = f.sort;
  }
  function cardHtml(p) {
    return (
      '<article class="card"><button class="imgbtn" data-act="openProd" data-id="' +
      p.id +
      '" aria-label="Personalizar ' +
      esc(p.name) +
      '">' +
      (p.image_url
        ? '<img src="' +
          esc(p.image_url) +
          '" alt="' +
          esc(p.name) +
          '" style="width:100%;height:160px;object-fit:cover;border-radius:10px">'
        : shirtSVG(p.colors[0], p.design, "")) +
      '</button><div class="cinfo"><h3>' +
      esc(p.name) +
      '</h3><div class="meta">' +
      esc(p.cat) +
      " · ★ " +
      p.rating.toFixed(1) +
      '</div><div class="pr">Desde ' +
      Lps(p.price) +
      '</div><button class="btn sm pri" data-act="openProd" data-id="' +
      p.id +
      '">Personalizar</button></div></article>'
    );
  }
  function renderGrid() {
    const g = $("#grid");
    if (!g) return;
    const r = search(db.products, S.f);
    $("#count").textContent = r.length + (r.length === 1 ? " camisa" : " camisas");
    g.innerHTML = r.length
      ? r.slice(0, S.shown).map(cardHtml).join("")
      : '<div class="empty" style="grid-column:1/-1"><b>Sin resultados</b><br>Prueba con otra búsqueda o limpia los filtros.</div>';
    $("#more").innerHTML =
      r.length > S.shown ? '<button class="btn" data-act="more">Ver más (' + (r.length - S.shown) + ")</button>" : "";
  }
  function renderOverlay() {
    const o = $("#overlay");
    if (!S.ov) {
      o.innerHTML = "";
      document.body.classList.remove("lock");
      return;
    }
    let h = "";
    if (S.ov === "prod" && S.modal) h = prodModal();
    else if (S.ov === "cart") h = cartDrawer();
    else if (S.ov === "mail") h = mailModal();
    o.innerHTML = h;
    document.body.classList.toggle("lock", !!S.ov);
  }
  function renderizarSelectorOpciones(opciones, valorActivo, atributoData) {
    return opciones
      .map((opcion) => {
        const valor = Array.isArray(opcion) ? opcion[0] : opcion;
        const seleccionado = valorActivo === valor ? " on" : "";
        if (atributoData === "oColor") {
          return (
            '<button class="sw' +
            seleccionado +
            '" style="background:' +
            COLORS[valor] +
            '" aria-label="' +
            esc(valor) +
            '" data-act="' +
            atributoData +
            '" data-v="' +
            esc(valor) +
            '"></button>'
          );
        }
        if (atributoData === "oSize") {
          return (
            '<button class="chip' +
            seleccionado +
            '" data-act="' +
            atributoData +
            '" data-v="' +
            esc(valor) +
            '">' +
            esc(valor) +
            "</button>"
          );
        }
        const titulo = Array.isArray(opcion) ? opcion[1] : valor;
        return (
          '<button class="chip' +
          seleccionado +
          '" data-act="' +
          atributoData +
          '" data-v="' +
          esc(valor) +
          '" title="' +
          esc(titulo) +
          '">' +
          (esc(valor) || "∅") +
          "</button>"
        );
      })
      .join("");
  }
  function prodModal() {
    const m = S.modal,
      p = P(m.pid),
      it = { ...m, pid: p.id };
    return (
      '<div class="ov" data-act="closeOv"><div class="modal" role="dialog" aria-modal="true" aria-label="Personalizar ' +
      esc(p.name) +
      '"><button class="xbtn" data-act="closeOv" data-force="1" aria-label="Cerrar">✕</button><div class="in"><div class="pgrid"><div class="prev" id="mprev">' +
      shirtSVG(m.color, m.design, m.text) +
      "</div><div>" +
      "<h2>" +
      esc(p.name) +
      '</h2><div class="meta">' +
      esc(p.cat) +
      " · ★ " +
      p.rating.toFixed(1) +
      "</div>" +
      '<label>Color: <span class="mut">' +
      esc(m.color) +
      '</span></label><div class="chips">' +
      renderizarSelectorOpciones(p.colors, m.color, "oColor") +
      "</div>" +
      '<label>Talla <span class="mut">(XL/XXL +L 20)</span></label><div class="chips">' +
      renderizarSelectorOpciones(p.sizes, m.size, "oSize") +
      "</div>" +
      '<label>Diseño <span class="mut">(cambiar diseño +L 50)</span></label><div class="chips">' +
      renderizarSelectorOpciones(DESIGNS, m.design, "oDesign") +
      "</div>" +
      '<label for="mtext">Texto personalizado <span class="mut">(máx. 20, +L 35)</span></label><input id="mtext" maxlength="20" data-in="mtext" value="' +
      esc(m.text) +
      '" placeholder="Ej. Papá, Team HN…" autocomplete="off">' +
      '<label>Cantidad</label><div class="qty"><button data-act="oQty" data-d="-1" aria-label="Menos">−</button><b id="mq">' +
      m.qty +
      '</b><button data-act="oQty" data-d="1" aria-label="Más">+</button></div>' +
      '<p class="pr" style="font-size:1.4rem;margin:12px 0 4px" id="mprice">' +
      Lps(unitPrice(p, it) * m.qty) +
      '</p><button class="btn pri" style="width:100%" data-act="addCart">Agregar al carrito</button></div></div></div></div></div>'
    );
  }
  function renderizarItemCarrito(linea, indice) {
    return (
      '<div class="line">' +
      shirtSVG(linea.color, linea.design, linea.text) +
      "<div><b>" +
      esc(linea.p.name) +
      '</b><div class="meta">' +
      esc(linea.color) +
      " · " +
      esc(linea.size) +
      (linea.text ? " · “" + esc(linea.text) + "”" : "") +
      '</div><div class="qty"><button data-act="cQty" data-i="' +
      indice +
      '" data-d="-1" aria-label="Menos">−</button><b>' +
      linea.qty +
      '</b><button data-act="cQty" data-i="' +
      indice +
      '" data-d="1" aria-label="Más">+</button><button class="btn sm ghost" data-act="cDel" data-i="' +
      indice +
      '">Quitar</button></div></div><b>' +
      Lps(linea.line) +
      "</b></div>"
    );
  }
  function cartDrawer() {
    const desglose = totals(db.cart, {});
    const contenidoCarrito = desglose.lines.length
      ? desglose.lines.map(renderizarItemCarrito).join("")
      : '<div class="empty">Tu carrito está vacío.<br><button class="btn sm" style="margin-top:10px" data-act="closeOv" data-force="1">Seguir comprando</button></div>';
    return (
      '<div class="ov right" data-act="closeOv"><aside class="drawer" role="dialog" aria-modal="true" aria-label="Carrito"><div class="fila-flex-entre" style="padding:14px;border-bottom:1px solid var(--line)"><h2 style="margin:0">Tu carrito</h2><button class="btn sm ghost" data-act="closeOv" data-force="1">Cerrar ✕</button></div><div class="body">' +
      contenidoCarrito +
      '</div><div class="foot">' +
      renderizarFilaResumen("Subtotal", "<b>" + Lps(desglose.subtotal) + "</b>") +
      '<div class="texto-pequeno-muted">Envío calculado en el pago · Gratis desde L 1,000</div><button class="btn pri" style="width:100%;margin-top:10px" data-act="goCheckout" ' +
      (desglose.lines.length ? "" : "disabled") +
      ">Ir a pagar</button></div></aside></div>"
    );
  }
  function mailModal() {
    const u = user();
    let ms = [...db.mails].sort((a, b) => b.ts - a.ts);
    if (!S.mailAll && u) ms = ms.filter((m) => m.to === u.email);
    return (
      '<div class="ov" data-act="closeOv"><div class="modal" role="dialog" aria-modal="true" aria-label="Bandeja de correos simulada"><button class="xbtn" data-act="closeOv" data-force="1" aria-label="Cerrar">✕</button><div class="in"><h2>✉ Bandeja simulada</h2><p class="mut sm">Aquí aparecen los correos que “enviaría” el sistema (verificación y confirmaciones). ' +
      '<button class="chip ' +
      (S.mailAll ? "on" : "") +
      '" data-act="mailAll">Ver todos</button></p>' +
      (ms.length
        ? ms
            .slice(0, 40)
            .map(
              (m) =>
                '<div class="mail"><b>' +
                esc(m.subject) +
                '</b><div class="meta">Para: ' +
                esc(m.to) +
                " · " +
                fdate(m.ts) +
                "</div><pre>" +
                esc(m.body) +
                "</pre>" +
                (m.meta && m.meta.code
                  ? '<button class="btn sm pri" data-act="useCode" data-code="' +
                    esc(m.meta.code) +
                    '" data-to="' +
                    esc(m.to) +
                    '">Verificar con este código</button>'
                  : "") +
                "</div>",
            )
            .join("")
        : '<div class="empty">Sin correos.</div>') +
      "</div></div></div>"
    );
  }
  function authView() {
    const reg = S.authMode === "register";
    return (
      '<div class="panel auth-panel" style="margin:20px auto;max-width:520px"><div class="chips" style="margin-bottom:10px"><button class="chip ' +
      (!reg ? "on" : "") +
      '" data-act="authMode" data-v="login">Iniciar sesión</button><button class="chip ' +
      (reg ? "on" : "") +
      '" data-act="authMode" data-v="register">Crear cuenta</button></div>' +
      (S.err ? '<div class="alert err" role="alert">' + esc(S.err) + "</div>" : "") +
      (reg
        ? '<form class="auth-form" data-form="register" novalidate><label for="rn">Nombre completo</label><input id="rn" name="name" autocomplete="name" maxlength="60" required><label for="re">Correo electrónico</label><input id="re" name="email" type="email" autocomplete="email" required><label for="rp">Contraseña</label><input id="rp" name="password" type="password" autocomplete="new-password" required><div class="mut sm">Mínimo 8 caracteres, con mayúscula, minúscula y número.</div><button type="submit" class="btn pri btn-submit">Crear cuenta</button></form>'
        : '<form class="auth-form" data-form="login" novalidate><label for="le">Correo electrónico</label><input id="le" name="email" type="email" autocomplete="username" required><label for="lp">Contraseña</label><input id="lp" name="password" type="password" autocomplete="current-password" required><button type="submit" class="btn pri btn-entrar-form">Entrar</button></form>') +
      "</div>"
    );
  }
  function accessView(rol) {
    const perfil = window.perfilesAcceso.obtener(rol);
    return (
      '<div class="panel auth-panel" style="margin:20px auto;max-width:520px"><h2>' +
      "Acceso " +
      esc(perfil.etiqueta) +
      "</h2><p class=\"mut\">Ingresa con tu cuenta autorizada para continuar.</p>" +
      (S.err ? '<div class="alert err" role="alert">' + esc(S.err) + "</div>" : "") +
      '<form class="auth-form" data-form="restrictedAccess" novalidate><label for="accessEmail">Correo electrónico</label><input id="accessEmail" name="email" type="email" autocomplete="username" required><label for="accessPassword">Contraseña</label><input id="accessPassword" name="password" type="password" autocomplete="current-password" required><button type="submit" class="btn pri">Entrar</button></form><button class="btn ghost sm" style="margin-top:10px" data-act="backToShop">Volver a la tienda</button></div>'
    );
  }
  function verifyView(u) {
    if (!u) return authView();
    if (u.verified)
      return '<div class="panel" style="margin-top:20px"><div class="alert ok">Tu correo ya está verificado ✔</div><button class="btn pri" data-act="nav" data-v="shop">Ir a la tienda</button></div>';
    return (
      '<div class="panel" style="margin-top:20px;max-width:520px;margin-inline:auto"><h2>Verifica tu correo</h2><p>Enviamos un código de 6 dígitos a <b>' +
      esc(u.email) +
      '</b>. En este prototipo el correo aparece en la bandeja simulada.</p><button class="btn" data-act="ov" data-o="mail">✉ Abrir bandeja simulada</button>' +
      (S.err ? '<div class="alert err" role="alert">' + esc(S.err) + "</div>" : "") +
      '<form data-form="verify" novalidate><label for="vc">Código de verificación</label><input id="vc" name="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="000000" value="' +
      esc(S.vcode || "") +
      '"><p><button class="btn pri" style="width:100%">Verificar</button></p></form><button class="btn ghost sm" data-act="resend">Reenviar código</button></div>'
    );
  }
  function renderizarBadgeEstadoOrden(estado) {
    const claseEstado = estado === "Pagado" ? "ok" : "no";
    return `<span class="tag ${claseEstado}">${esc(estado)}</span>`;
  }

  function renderizarTablaOrdenesCliente(ordenes) {
    if (!ordenes.length) return '<div class="empty">Aún no tienes pedidos.</div>';
    const filas = ordenes
      .map(
        (orden) =>
          `<tr><td>${esc(orden.no)}</td><td>${fdate(orden.ts)}</td><td>${Lps(orden.total)}</td><td>${renderizarBadgeEstadoOrden(orden.status)}</td><td>+${orden.earn}${orden.usedPts ? " / −" + orden.usedPts : ""}</td></tr>`,
      )
      .join("");
    return `<div class="tabla-scroll"><table class="tbl"><thead><tr><th>Pedido</th><th>Fecha</th><th>Total</th><th>Pago</th><th>Puntos</th></tr></thead><tbody>${filas}</tbody></table></div>`;
  }

  function renderizarHistorialPuntos(movimientos) {
    const movimientosRecientes = movimientos.slice(-8).reverse();
    const filas = movimientosRecientes.length
      ? movimientosRecientes
          .map(
            (movimiento) =>
              `<tr><td>${fdate(movimiento.ts)}</td><td>${esc(movimiento.type)}</td><td>${movimiento.pts > 0 ? "+" : ""}${movimiento.pts}</td><td>${esc(movimiento.ref)}</td></tr>`,
          )
          .join("")
      : '<tr><td colspan="4" class="mut">Sin movimientos</td></tr>';
    return `<div class="tabla-scroll"><table class="tbl"><thead><tr><th>Fecha</th><th>Tipo</th><th>Pts</th><th>Ref.</th></tr></thead><tbody>${filas}</tbody></table></div>`;
  }

  function gestionCatalogoView() {
    const filasProductos = db.products
      .map((producto) => {
        const id = esc(String(producto.id));
        const stock = Number.isInteger(Number(producto.stock)) && Number(producto.stock) >= 0 ? Number(producto.stock) : 20;
        return (
          '<tr data-product-row data-id="' +
          id +
          '"><td>' +
          (producto.image_url
            ? '<img src="' +
              esc(producto.image_url) +
              '" alt="' +
              esc(producto.name) +
              '" style="width:56px;height:56px;object-fit:cover;border-radius:6px">'
            : "") +
          '<b>' +
          esc(producto.name) +
          '</b><div class="mut sm">' +
          esc(producto.cat) +
          '</div><input type="file" name="image" accept="image/png,image/jpeg,image/webp" aria-label="Imagen de ' +
          esc(producto.name) +
          '"></td><td><input type="number" name="price" min="1" step="0.01" required value="' +
          esc(producto.price) +
          '" aria-label="Precio de ' +
          esc(producto.name) +
          '"></td><td><input type="number" name="stock" min="0" step="1" required value="' +
          stock +
          '" aria-label="Stock de ' +
          esc(producto.name) +
          '"></td><td><button type="button" class="btn sm pri" data-act="saveProduct" data-id="' +
          id +
          '">Guardar</button> <button type="button" class="btn sm" data-act="deleteProduct" data-id="' +
          id +
          '">Eliminar</button></td></tr>'
        );
      })
      .join("");

    return (
      '<section class="panel" style="margin-top:16px"><h3>Gestión de catálogo y precios</h3>' +
      '<form data-form="createProduct" novalidate><div class="cols2">' +
      '<div><label for="newProductName">Nombre</label><input id="newProductName" name="name" maxlength="80" required></div>' +
      '<div><label for="newProductCategory">Categoría</label><select id="newProductCategory" name="category" required>' +
      CATS.map((categoria) => '<option value="' + esc(categoria) + '">' + esc(categoria) + "</option>").join("") +
      "</select></div>" +
      '<div><label for="newProductPrice">Precio (L.)</label><input id="newProductPrice" name="price" type="number" min="1" step="0.01" required></div>' +
      '<div><label for="newProductStock">Stock</label><input id="newProductStock" name="stock" type="number" min="0" step="1" required></div>' +
      '<div><label for="newProductDesign">Icono/diseño</label><input id="newProductDesign" name="design" maxlength="12" placeholder="Ej. 🦜"></div>' +
      '<div><label for="newProductImage">Imagen</label><input id="newProductImage" name="image" type="file" accept="image/png,image/jpeg,image/webp"></div>' +
      '</div><button type="submit" class="btn pri" style="margin-top:12px">Agregar camisa</button></form>' +
      '<div class="tabla-scroll" style="margin-top:16px"><table class="tbl"><thead><tr><th>Camisa</th><th>Precio (L.)</th><th>Stock</th><th>Acción</th></tr></thead><tbody>' +
      filasProductos +
      "</tbody></table></div></section>"
    );
  }

  function accountView(u = user()) {
    if (!u) return authView();
    const misOrdenes = db.orders.filter((orden) => orden.userId === u.id).sort((a, b) => b.ts - a.ts);
    const alertaVerificacion = u.verified
      ? ""
      : '<div class="alert warn">Verifica tu correo para activar tus puntos y canjearlos. <button class="btn sm" data-act="nav" data-v="verify">Verificar ahora</button></div>';

    return (
      '<div class="two" style="margin-top:20px"><div><div class="panel"><h2>Hola, ' +
      esc(u.name) +
      '</h2><p class="mut">' +
      esc(u.email) +
      " · " +
      (u.verified ? '<span class="tag ok">Correo verificado</span>' : '<span class="tag no">Sin verificar</span>') +
      (u.role === "admin" ? ' · <span class="tag ok">Admin</span>' : "") +
      "</p>" +
      alertaVerificacion +
      '<button class="btn" data-act="logout">Cerrar sesión</button></div>' +
      `<div class="panel"><h3>Mis pedidos (${misOrdenes.length})</h3>${renderizarTablaOrdenesCliente(misOrdenes)}</div></div>` +
      '<div><div class="panel"><h3>Mis puntos</h3><div style="font-size:2.2rem;font-weight:800;color:var(--ac)">' +
      u.points +
      ' <span style="font-size:1rem" class="mut">pts</span></div><div class="mut sm">≈ ' +
      Lps(u.points / 10) +
      " de descuento · Pendientes: " +
      u.pending +
      '</div><p class="sm mut">1 punto por cada L 10 · 100 puntos = L 10 · Máx. 50% del pedido.</p>' +
      renderizarHistorialPuntos(u.ledger) +
      "</div></div></div>"
    );
  }
  function adminView(usuario = user()) {
    if (!esAdministrador(usuario)) {
      S.view = "shop";
      return shopView();
    }
    const ordenesRecientes = [...db.orders].sort((a, b) => b.ts - a.ts).slice(0, 10);
    const ventasPagadas = db.orders
      .filter((orden) => orden.status === "Pagado")
      .reduce((total, orden) => total + orden.total, 0);
    const filasOrdenes = ordenesRecientes.length
      ? ordenesRecientes
          .map(
            (orden) =>
              (() => {
              const estados = ["Pagado", "Pendiente de pago", "Contra entrega", "Enviado", "Entregado", "Cancelado"];
              const opciones = estados
                .map((est) => `<option value="${esc(est)}"${orden.status === est ? " selected" : ""}>${esc(est)}</option>`)
                .join("");
              return `<tr><td>${esc(orden.no)}</td><td>${esc(orden.contact.name)}</td><td>${fdate(orden.ts)}</td><td>${Lps(orden.total)}</td><td><select data-in="orderStatus" data-id="${esc(orden.id)}" aria-label="Estado de ${esc(orden.no)}">${opciones}</select></td></tr>`;
            })(),
          )
          .join("")
      : '<tr><td colspan="5" class="mut">No hay pedidos.</td></tr>';
    const gestionCatalogo = gestionCatalogoView();

    return (
      '<h2 style="margin-top:20px">Panel de administración</h2><p class="mut">Gestiona productos, precios, stock y pedidos registrados.</p>' +
      gestionCatalogo +
      '<div class="two"><div class="panel"><h3>Usuarios</h3><b>' +
      db.users.length +
      '</b><p class="mut sm">Cuentas registradas</p></div><div class="panel"><h3>Pedidos</h3><b>' +
      db.orders.length +
      '</b><p class="mut sm">Ventas pagadas: ' +
      Lps(ventasPagadas) +
      '</p></div></div><div class="panel"><h3>Pedidos recientes</h3><div class="tabla-scroll"><table class="tbl"><thead><tr><th>Pedido</th><th>Cliente</th><th>Fecha</th><th>Total</th><th>Estado</th></tr></thead><tbody>' +
      filasOrdenes +
      "</tbody></table></div></div>"
    );
  }

  var validarPrecioYStock = window.EstampaAdmin.validarPrecioYStock;

  function procesarFormularioCrearProducto(formulario) {
    if (!esAdministrador(user())) {
      toast("Acceso restringido a administradores", "err");
      return;
    }

    const datos = new FormData(formulario);
    const name = String(datos.get("name") || "").trim();
    const category = String(datos.get("category") || "").trim();
    const design = String(datos.get("design") || "").trim();
    const inputImagen = formulario.querySelector('input[name="image"]');
    const archivoImagen = inputImagen && inputImagen.files ? inputImagen.files[0] : null;
    const valores = validarPrecioYStock(datos.get("price"), datos.get("stock"));
    if (name.length < 2 || name.length > 80) {
      toast("El nombre debe tener entre 2 y 80 caracteres.", "err");
      return;
    }
    if (!CATS.includes(category)) {
      toast("Selecciona una categoría válida.", "err");
      return;
    }
    if (design.length > 12) {
      toast("El icono/diseño no puede superar 12 caracteres.", "err");
      return;
    }
    if (!valores.ok) {
      toast(valores.error, "err");
      return;
    }
    if (db.products.some((producto) => norm(producto.name) === norm(name))) {
      toast("Ya existe una camisa con ese nombre.", "err");
      return;
    }

    const producto = {
      id: uid("p"),
      name,
      cat: category,
      price: valores.precio,
      stock: valores.stock,
      design,
      tags: norm(name + " " + category),
      rating: 4,
      colors: ["Blanco", "Negro", "Azul marino", "Rojo"],
      sizes: SIZES.slice(),
      active: true,
    };
    db.products.push(producto);
    guardarProductoLocal(producto, archivoImagen);
  }

  function guardarPrecioStockProducto(elemento) {
    if (!esAdministrador(user())) {
      toast("Acceso restringido a administradores", "err");
      return;
    }

    const producto = P(elemento.dataset.id);
    const fila = elemento.closest("[data-product-row]");
    if (!producto || !fila) {
      toast("No se encontró el producto seleccionado.", "err");
      return;
    }
    const precio = fila.querySelector('input[name="price"]');
    const stock = fila.querySelector('input[name="stock"]');
    const inputImagen = fila.querySelector('input[name="image"]');
    const archivoImagen = inputImagen && inputImagen.files ? inputImagen.files[0] : null;
    const valores = validarPrecioYStock(precio && precio.value, stock && stock.value);
    if (!valores.ok) {
      toast(valores.error, "err");
      return;
    }

    producto.price = valores.precio;
    producto.stock = valores.stock;
    guardarProductoLocal(producto, archivoImagen);
  }

  function eliminarProductoCatalogo(elemento) {
    if (!esAdministrador(user())) {
      toast("Acceso restringido a administradores", "err");
      return;
    }

    const idProducto = elemento.dataset.id;
    const indice = db.products.findIndex((producto) => String(producto.id) === String(idProducto));
    if (indice === -1) {
      toast("No se encontró el producto seleccionado.", "err");
      return;
    }

    const [eliminado] = db.products.splice(indice, 1);
    db.cart = db.cart.filter((item) => String(item.pid) !== String(idProducto));
    save();
    renderAll();
    toast("Producto eliminado localmente", "ok");

    const api = window.EstampaSupabase;
    if (api && typeof api.disponible === "function" && api.disponible() && typeof api.eliminarProducto === "function") {
      Promise.resolve()
        .then(() => api.eliminarProducto(eliminado))
        .then((res) => {
          if (res && res.ok) {
            toast("Producto eliminado de Supabase", "ok");
          } else if (res && res.localOnly) {
            toast("Eliminado localmente (sin sesión activa en Supabase)", "warn");
          } else {
            toast(
              "Eliminado localmente; Supabase no confirmó: " + (res && res.error ? res.error : ""),
              "warn",
            );
          }
        })
        .catch((error) => {
          console.warn("[EstampaHN] El producto quedó eliminado localmente; Supabase no confirmó:", error);
          toast("Eliminado localmente; Supabase no confirmó el borrado.", "warn");
        });
    }
  }

  function renderizarFilaResumen(etiqueta, valor, claseExtra) {
    const clases = claseExtra ? " " + claseExtra : "";
    return '<div class="tot' + clases + '"><span>' + etiqueta + "</span><span>" + valor + "</span></div>";
  }
  function checkoutView(u) {
    const c = S.co,
      T = totals(db.cart, { coupon: c.coupon, redeem: u ? +c.redeem : 0, u });
    if (!T.lines.length)
      return '<div class="empty" style="margin-top:20px">Tu carrito está vacío.<br><button class="btn pri" style="margin-top:10px" data-act="nav" data-v="shop">Ir a la tienda</button></div>';
    const inp = (id, lbl, extra) =>
      '<div><label for="c_' +
      id +
      '">' +
      lbl +
      '</label><input id="c_' +
      id +
      '" name="' +
      id +
      '" data-in="co" value="' +
      esc(c[id]) +
      '" ' +
      (extra || "") +
      "></div>";
    return (
      '<h2 style="margin-top:20px">Finalizar compra</h2><div class="two"><form data-form="checkout" novalidate>' +
      (u
        ? '<div class="alert ok">Comprando como <b>' +
          esc(u.name) +
          "</b>" +
          (u.verified
            ? ". Ganarás <b>" + T.earn + " puntos</b>."
            : ". <b>Verifica tu correo</b> para activar los " + T.earn + " puntos de esta compra.") +
          "</div>"
        : '<div class="alert info"><b>Compra como invitado</b> sin crear cuenta, o <button type="button" class="btn sm" data-act="nav" data-v="auth">inicia sesión</button> para acumular puntos.</div>') +
      (S.err ? '<div class="alert err" role="alert">' + esc(S.err) + "</div>" : "") +
      '<div class="panel"><h3>Datos de contacto y entrega</h3><div class="cols2">' +
      inp("name", "Nombre completo", 'autocomplete="name"') +
      inp("email", "Correo", 'type="email" autocomplete="email"') +
      inp("phone", "Teléfono", 'type="tel" inputmode="tel" autocomplete="tel" placeholder="9999-8888"') +
      '<div><label for="c_dept">Departamento</label><select id="c_dept" name="dept" data-in="co"><option value="">Selecciona…</option>' +
      DEPTS.map((d) => "<option " + (c.dept === d ? "selected" : "") + ">" + d + "</option>").join("") +
      "</select></div>" +
      inp("city", "Ciudad", 'autocomplete="address-level2"') +
      inp("addr", "Dirección", 'autocomplete="street-address"') +
      "</div></div>" +
      '<div class="panel"><h3>Método de pago</h3><div class="pay">' +
      [
        ["card", "💳 Tarjeta"],
        ["transfer", "🏦 Transferencia"],
        ["cod", "💵 Contra entrega"],
      ]
        .map(
          ([k, t]) =>
            '<button type="button" class="chip ' +
            (c.pay === k ? "on" : "") +
            '" data-act="payM" data-v="' +
            k +
            '">' +
            t +
            "</button>",
        )
        .join("") +
      "</div>" +
      (c.pay === "card"
        ? '<div class="cols2">' +
          inp(
            "card",
            "Número de tarjeta",
            'inputmode="numeric" autocomplete="cc-number" placeholder="4242 4242 4242 4242" maxlength="23"',
          ) +
          inp("holder", "Nombre en la tarjeta", 'autocomplete="cc-name"') +
          inp("exp", "Vence (MM/AA)", 'inputmode="numeric" autocomplete="cc-exp" placeholder="12/30" maxlength="5"') +
          inp("cvv", "CVV", 'inputmode="numeric" autocomplete="cc-csc" maxlength="4" type="password"') +
          '</div><p class="sm mut">Tarjetas de demostración: <code>4242 4242 4242 4242</code> aprueba la simulación · <code>4000 0000 0000 0002</code> rechaza · <code>4000 0000 0000 9995</code> simula fondos insuficientes. <button type="button" class="btn sm ghost" data-act="fillCard">Autocompletar</button></p><p class="sm mut">🔒 Solo simulación: no se realiza un cargo real ni implica certificación PCI-DSS. PAN, CVV y vencimiento no se envían a Supabase; se guardan solo metadatos de demostración y los últimos 4 dígitos.</p>'
        : c.pay === "transfer"
          ? '<div class="alert info">Recibirás los datos bancarios por correo. El pedido se despacha al confirmar el depósito.</div>'
          : '<div class="alert info">Pagas en efectivo al recibir tu pedido.</div>') +
      "</div>" +
      '<button class="btn pri" style="width:100%;min-height:48px" ' +
      (S.busy ? "disabled" : "") +
      ">" +
      (S.busy ? "Procesando pago…" : "Confirmar y pagar " + Lps(T.total)) +
      "</button></form>" +
      '<aside class="panel" id="summary">' +
      summaryHtml(T, u) +
      "</aside></div>"
    );
  }
  function summaryHtml(T, u) {
    const c = S.co;
    const filasProductos = T.lines
      .map((linea) =>
        renderizarFilaResumen(
          linea.qty +
            "× " +
            esc(linea.p.name) +
            ' <span class="mut">(' +
            esc(linea.color) +
            ", " +
            esc(linea.size) +
            ")</span>",
          Lps(linea.line),
          "sm",
        ),
      )
      .join("");
    const descuentoCupon = T.cd
      ? renderizarFilaResumen(
          "Cupón " + esc(T.coupon.code) + " (−" + T.coupon.pct + "%)",
          "−" + Lps(T.cd),
          "descuento",
        )
      : "";
    const descuentoPuntos = T.pr
      ? renderizarFilaResumen(
          "Puntos canjeados (" + T.usedPts + ")",
          "−" + Lps(T.pr),
          "descuento",
        )
      : "";
    return (
      "<h3>Resumen</h3>" +
      filasProductos +
      '<hr style="border:0;border-top:1px solid var(--line)">' +
      renderizarFilaResumen("Subtotal", Lps(T.subtotal)) +
      descuentoCupon +
      descuentoPuntos +
      renderizarFilaResumen("Envío", T.ship ? Lps(T.ship) : "Gratis") +
      renderizarFilaResumen("Total", '<b class="monto-destacado">' + Lps(T.total) + "</b>", "g") +
      renderizarFilaResumen("ISV (15%) incluido", Lps(T.isv), "mut sm") +
      '<label for="c_coupon">Cupón</label><div class="fila-flex"><input id="c_coupon" name="coupon" data-in="co" value="' +
      esc(c.coupon) +
      '" placeholder="BIENVENIDO10" autocapitalize="characters"></div>' +
      (c.coupon && !T.coupon ? '<div class="sm" style="color:var(--err)">Cupón inválido o vencido.</div>' : "") +
      (u && u.verified
        ? '<label for="c_redeem">Canjear puntos (tienes ' +
          u.points +
          ')</label><input id="c_redeem" name="redeem" type="number" min="0" max="' +
          u.points +
          '" data-in="co" value="' +
          esc(c.redeem) +
          '">'
        : "")
    );
  }
  function doneView() {
    const o = S.last;
    if (!o) return "";
    return (
      '<div class="panel" style="margin:20px auto;max-width:640px"><div class="alert ok"><b>¡Pedido ' +
      esc(o.no) +
      " confirmado!</b></div><p>Enviamos la confirmación a <b>" +
      esc(o.contact.email) +
      "</b> (revisa la bandeja simulada).</p>" +
      '<div class="tot"><span>Total</span><b>' +
      Lps(o.total) +
      '</b></div><div class="tot"><span>Estado</span><span>' +
      esc(o.status) +
      '</span></div><div class="tot"><span>Pago</span><span>' +
      esc(
        o.pay.method === "card"
          ? o.pay.brand + " ••••" + o.pay.last4
          : o.pay.method === "transfer"
            ? "Transferencia"
            : "Contra entrega",
      ) +
      "</span></div>" +
      (o.guest
        ? '<div class="alert info">Compraste como invitado: no se acumularon puntos. <button class="btn sm" data-act="regFromGuest">Crear cuenta</button></div>'
        : '<div class="alert ok">Puntos de este pedido: <b>' +
          o.earn +
          "</b>" +
          (user() && !user().verified ? " (pendientes hasta verificar tu correo)" : "") +
          "</div>") +
      '<button class="btn pri" data-act="nav" data-v="shop">Seguir comprando</button> <button class="btn" data-act="ov" data-o="mail">✉ Ver correo</button></div>'
    );
  }

  var GROUPS = [
    { clave: "cuenta", titulo: "Registro e inicio de sesión" },
    { clave: "adaptabilidad", titulo: "Adaptabilidad móvil" },
    { clave: "carrito", titulo: "Carrito de compras" },
    { clave: "puntos", titulo: "Usuarios y puntos de compra" },
    { clave: "verificacion", titulo: "Verificación de correos" },
    { clave: "checkout", titulo: "Proceso de pago" },
    { clave: "invitado", titulo: "Compra como invitado" },
    { clave: "catalogo", titulo: "Búsqueda y filtros" },
    { clave: "rendimiento", titulo: "Rendimiento y fluidez" },
    { clave: "seguridad", titulo: "Seguridad de datos" },
  ];
  var indiceGrupoPorClave = (clave) => GROUPS.findIndex((grupo) => grupo.clave === clave);
  GROUPS.forEach((grupo) => {
    grupo.g = indiceGrupoPorClave(grupo.clave);
  });
  var MANUAL = [
    {
      grupo: "cuenta",
      idAnterior: 1,
      revisiones: [
        "Registrar una cuenta nueva desde computadora y desde teléfono",
        "Cerrar sesión y volver a entrar",
        "Probar 5 contraseñas incorrectas y ver el bloqueo temporal",
      ],
    },
    {
      grupo: "adaptabilidad",
      idAnterior: 2,
      revisiones: [
        "Abrir en el teléfono real y recorrer tienda, carrito y pago",
        "Rotar el teléfono (vertical/horizontal)",
        "Probar la vista responsiva desde las DevTools del navegador (375 px)",
      ],
    },
    {
      grupo: "carrito",
      idAnterior: 3,
      revisiones: [
        "Agregar varias camisas personalizadas y cambiar cantidades",
        "Recargar la página: el carrito debe mantenerse",
        "Aplicar el cupón BIENVENIDO10",
      ],
    },
    {
      grupo: "puntos",
      idAnterior: 4,
      revisiones: [
        "Comprar con el usuario demo y ver los puntos en Cuenta",
        "Canjear puntos en una segunda compra",
        "Revisar la tabla de usuarios y puntos en este panel",
      ],
    },
    {
      grupo: "verificacion",
      idAnterior: 5,
      revisiones: [
        "Registrar usuario y abrir ✉ para ver el código",
        "Probar un código incorrecto y uno correcto",
        "Comprar sin verificar y ver los puntos pendientes liberarse",
      ],
    },
    {
      grupo: "checkout",
      idAnterior: 6,
      revisiones: [
        "Pagar con 4242… (aprobada), 4000…0002 (rechazada) y 4000…9995 (sin fondos)",
        "Probar transferencia y contra entrega",
        "Intentar pagar con tarjeta vencida o CVV vacío",
      ],
    },
    {
      grupo: "invitado",
      idAnterior: 7,
      revisiones: [
        "Comprar sin iniciar sesión y confirmar el correo de pedido",
        "Verificar que no se asignan puntos",
        "Probar con correo inválido",
      ],
    },
    {
      grupo: "catalogo",
      idAnterior: 8,
      revisiones: [
        "Buscar “café”, “futbol”, “xyz”",
        "Combinar categoría + talla + color + rango de precio",
        "Cambiar el orden por precio",
      ],
    },
    {
      grupo: "rendimiento",
      idAnterior: 9,
      revisiones: [
        "Navegar con la lista completa sin tirones",
        "Medir carga en un teléfono de gama baja",
        "Revisar que “Ver más” cargue rápido",
      ],
    },
    {
      grupo: "seguridad",
      idAnterior: 10,
      revisiones: [
        "Intentar escribir <script> en nombre y texto de camisa",
        "Revisar que no existan contraseñas en texto plano (Exportar JSON)",
        "Dejar la sesión inactiva 30 min y confirmar que expira",
      ],
    },
  ].map((grupoManual) => ({
    ...grupoManual,
    g: indiceGrupoPorClave(grupoManual.grupo),
  }));
  var TESTS = GROUPS.map((grupo) => ({
    grupo: grupo.clave,
    g: indiceGrupoPorClave(grupo.clave),
    ejecutar: null,
  }));
  var qaScriptPromise = null;
  function cargarSuiteQA() {
    if (TESTS.every((prueba) => typeof prueba.ejecutar === "function")) {
      return Promise.resolve();
    }
    if (!qaScriptPromise) {
      qaScriptPromise = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "/js/qa.js";
        script.onload = () => {
          if (TESTS.every((prueba) => typeof prueba.ejecutar === "function")) {
            resolve();
          } else {
            qaScriptPromise = null;
            reject(new Error("La suite QA se cargó incompleta."));
          }
        };
        script.onerror = () => {
          qaScriptPromise = null;
          reject(new Error("No se pudo cargar js/qa.js."));
        };
        document.head.appendChild(script);
      });
    }
    return qaScriptPromise;
  }
  async function runTests(only) {
    if (S.qaRunning) return;
    S.qaRunning = true;
    globalThis.FAST = true;
    try {
      await cargarSuiteQA();
    } catch (error) {
      globalThis.FAST = false;
      S.qaRunning = false;
      toast("No se pudieron cargar las pruebas QA: " + error.message, "err");
      renderQaResults();
      return;
    }
    const snap = JSON.stringify(db);
    const grupos = only ? [GROUPS[only - 1]] : GROUPS;
    for (const grupo of grupos) {
      const items = [],
        t = { ok: (c, m) => items.push({ k: c ? "ok" : "fail", m }), info: (m) => items.push({ k: "info", m }) };
      const t0 = performance.now();
      const prueba = TESTS.find((item) => item.grupo === grupo.clave);
      if (typeof prueba.ejecutar !== "function") {
        items.push({ k: "info", m: "Pruebas automáticas no cargadas (js/qa.js)." });
      } else {
        try {
          await prueba.ejecutar(t);
        } catch (e) {
          items.push({ k: "fail", m: "Excepción: " + ((e && e.message) || e) });
        }
      }
      S.qa[prueba.g + 1] = { items, ms: performance.now() - t0 };
      db = JSON.parse(snap);
      renderQaResults();
    }
    db = JSON.parse(snap);
    save();
    globalThis.FAST = false;
    S.qaRunning = false;
    renderQaResults();
    renderHeader();
  }
  function qaSummary() {
    let p = 0,
      f = 0,
      info = 0;
    Object.values(S.qa).forEach((r) =>
      r.items.forEach((i) => {
        if (i.k === "ok") p++;
        else if (i.k === "fail") f++;
        else if (i.k === "info") info++;
      }),
    );
    return { p, f, info };
  }
  function renderizarGrupoResultadoQa(grupo) {
    const numeroGrupo = grupo.g + 1;
    const resultado = S.qa[numeroGrupo];
    const fallos = resultado ? resultado.items.filter((item) => item.k === "fail").length : 0;
    const soloInformacion = resultado && resultado.items.length > 0 && resultado.items.every((item) => item.k === "info");
    let estadoGrupo = '<span class="tag no">pendiente</span>';
    if (resultado) {
      estadoGrupo = fallos
        ? `<span class="tag bad">${fallos} fallo(s)</span>`
        : soloInformacion
          ? '<span class="tag no">no disponible</span>'
          : '<span class="tag ok">OK</span>';
    }

    const grupoManual = MANUAL.find((item) => item.grupo === grupo.clave);
    const revisionesManuales = grupoManual.revisiones
      .map((revision, indiceRevision) => {
        const id = grupo.clave + "-" + indiceRevision;
        const idAnterior = grupoManual.idAnterior + "-" + indiceRevision;
        const marcado = (db.settings.checks[id] === undefined ? db.settings.checks[idAnterior] : db.settings.checks[id])
          ? "checked"
          : "";
        return `<label style="display:flex;gap:8px;align-items:flex-start;font-weight:400;margin:4px 0"><input type="checkbox" style="width:20px;min-height:20px;margin-top:2px" data-in="chk" data-id="${id}" ${marcado}><span>${esc(revision)}</span></label>`;
      })
      .join("");

    let contenidoResultado = "";
    if (resultado) {
      contenidoResultado =
        resultado.items.map((item) => `<div class="res ${item.k}"><span>${esc(item.m)}</span></div>`).join("") +
        `<div class="mut sm">${resultado.ms.toFixed(0)} ms</div>`;
    }

    const abierto = resultado ? "open" : "";
    return `<details class="grp" ${abierto}><summary>${numeroGrupo}. ${esc(grupo.titulo)} ${estadoGrupo} <button class="btn sm" data-act="runGroup" data-g="${numeroGrupo}">Ejecutar</button></summary><div class="gb">${contenidoResultado}<h3 style="margin-top:12px">Revisión manual</h3>${revisionesManuales}</div></details>`;
  }

  function qaResultsHtml() {
    const sm = qaSummary();
    const gruposEjecutados = Object.keys(S.qa).length;
    let claseResumen = "info";
    let textoResumen = "Aún no se ha ejecutado";
    if (gruposEjecutados > 0) {
      claseResumen = sm.f ? "err" : sm.p === 0 && sm.info > 0 ? "info" : "ok";
      textoResumen = sm.f
        ? sm.f + " verificación(es) fallida(s)"
        : sm.p === 0 && sm.info > 0
          ? "Pruebas automáticas no cargadas"
          : "Todo en verde";
    }
    const indicadorEjecucion = S.qaRunning ? " · ejecutando…" : "";
    const filasGrupos = GROUPS.map(renderizarGrupoResultadoQa).join("");

    return `<div class="alert ${claseResumen}"><b>${textoResumen}</b> · ${sm.p} correctas${indicadorEjecucion}</div>${filasGrupos}`;
  }
  function qaView() {
    const u = user();
    if (!puedeAccederQa(u)) {
      S.view = "shop";
      return shopView();
    }
    const herramientasAdministrativas = esAdministrador(u)
      ? '<div class="panel" style="margin-top:16px"><h3>Usuarios y puntos</h3><div class="tabla-scroll" id="qaUsers"></div></div>' +
        '<div class="panel"><h3>Datos guardados</h3><p class="sm mut" id="qaData"></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-act="saveHtml">💾 Descargar HTML con los datos actuales</button><button class="btn" data-act="exportJson">Exportar JSON</button><label class="btn" style="margin:0;cursor:pointer">Importar JSON<input type="file" accept="application/json" data-in="import" style="display:none"></label><button class="btn" data-act="reset" style="border-color:var(--err);color:var(--err)">Restablecer datos mock</button></div><p class="sm mut">Los datos viven en el almacenamiento del navegador y además se incrustan dentro del HTML al descargarlo: ese archivo arranca ya con todo lo que registraste.</p></div>' +
        '<div class="panel"><h3>Cuentas y tarjetas de prueba</h3><div class="scroll"><table class="tbl"><tr><th>Rol</th><th>Correo</th><th>Contraseña</th></tr><tr><td>Demo (pruebas automáticas)</td><td>demo@estampa.hn</td><td>Demo1234!</td></tr><tr><td>Cliente</td><td>cliente@estampahn.hn</td><td>Cliente1234!</td></tr><tr><td>Tester QA</td><td>tester@estampa.hn</td><td>Tester1234!</td></tr><tr><td>Administrador</td><td>admin@estampa.hn</td><td>Admin1234!</td></tr><tr><td>Sin verificar</td><td>nuevo@estampa.hn</td><td>Nuevo1234!</td></tr><tr><td>Otros mock</td><td>carlos@example.hn, maria@example.hn…</td><td>Camisa123!</td></tr></table></div><p class="sm mut">Cupones: BIENVENIDO10 (10%), CATRACHO15 (15%). Tarjetas: 4242 4242 4242 4242 aprueba, 4000 0000 0000 0002 rechaza, 4000 0000 0000 9995 sin fondos.</p></div>'
      : "";
    const importadorTester = esTester(u)
      ? '<div class="panel"><h3>Validación de importación</h3><label class="btn" style="margin:0;cursor:pointer">Importar JSON<input type="file" accept="application/json" data-in="import" style="display:none"></label></div>'
      : "";
    return (
      '<h2 style="margin-top:20px">🧪 Panel de pruebas (QA)</h2><p class="mut">Las pruebas automáticas se ejecutan sobre una copia: al terminar, tus datos reales se restauran.</p>' +
      '<div class="panel"><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-act="runAll">▶ Ejecutar las 10 pruebas</button></div></div>' +
      importadorTester +
      '<div id="qaRes">' +
      qaResultsHtml() +
      "</div>" +
      herramientasAdministrativas
    );
  }
  function renderQaResults() {
    const e = $("#qaRes");
    if (e) {
      const open = $$("details.grp", e).map((d) => d.open);
      e.innerHTML = qaResultsHtml();
      $$("details.grp", e).forEach((d, i) => {
        if (open[i]) d.open = true;
      });
    }
  }
  function renderQa() {
    const e = $("#qaUsers");
    if (!e) return;
    e.innerHTML =
      '<table class="tbl"><tr><th>Usuario</th><th>Correo</th><th>Verificado</th><th>Puntos</th><th>Pendientes</th><th>Pedidos</th><th>Historial</th></tr>' +
      db.users
        .map(
          (u) =>
            "<tr><td>" +
            esc(u.name) +
            (esAdministrador(u) ? " ★" : "") +
            "</td><td>" +
            esc(u.email) +
            "</td><td>" +
            (u.verified ? '<span class="tag ok">Sí</span>' : '<span class="tag no">No</span>') +
            "</td><td><b>" +
            u.points +
            "</b></td><td>" +
            u.pending +
            "</td><td>" +
            db.orders.filter((o) => o.userId === u.id).length +
            "</td><td>" +
            (verificarConsistenciaPuntos(u) ? '<span class="tag ok">consistente</span>' : '<span class="tag bad">descuadre</span>') +
            "</td></tr>",
        )
        .join("") +
      "</table>";
    const d = $("#qaData");
    if (d)
      d.textContent =
        db.users.length +
        " usuarios · " +
        db.orders.length +
        " pedidos (invitados: " +
        db.orders.filter((o) => o.guest).length +
        ") · " +
        db.products.length +
        " productos · " +
        db.mails.length +
        " correos · ~" +
        (JSON.stringify(db).length / 1024).toFixed(0) +
        " KB";
  }

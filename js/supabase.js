(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.EstampaSupabase = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function (root) {
  "use strict";

  const SUPABASE_URL = "https://yglnbiklmdhexpczewwv.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_RwO07Eu5T9_MK70rV0AUcA_5OzV9xKX";
  const BUCKET_PRODUCTOS = "productos";
  const TIPOS_IMAGEN_PERMITIDOS = ["image/png", "image/jpeg", "image/webp"];
  const MAX_TAMANO_IMAGEN = 5 * 1024 * 1024;

  function crearRepositorios(cliente) {
    const authRepo = {
      async registrarUsuario(name, email, password) {
        if (!cliente) return { ok: false, localOnly: true };
        try {
          const { data, error } = await cliente.auth.signUp({
            email,
            password,
            options: { data: { full_name: name } },
          });
          if (error) return { ok: false, error: error.message };
          return { ok: true, user: data ? data.user : null };
        } catch (error) {
          return { ok: false, error: error && error.message ? error.message : "Error de red al registrar cuenta" };
        }
      },

      async iniciarSesion(email, password) {
        if (!cliente) return { ok: false, error: "Cliente Supabase no disponible" };
        try {
          const { error } = await cliente.auth.signInWithPassword({ email, password });
          if (error) return { ok: false, error: error.message };
          return { ok: true };
        } catch (error) {
          return { ok: false, error: error && error.message ? error.message : "Error de red" };
        }
      },

      async cerrarSesion() {
        if (!cliente) return;
        try {
          const { error } = await cliente.auth.signOut();
          if (error) console.warn("[EstampaHN] No se pudo cerrar sesión en Supabase:", error.message);
        } catch (error) {
          console.warn("[EstampaHN] No se pudo cerrar sesión en Supabase:", error);
        }
      },

      async obtenerSesionActual() {
        if (!cliente) return null;
        try {
          const { data, error } = await cliente.auth.getSession();
          if (error || !data || !data.session) return null;
          return data.session;
        } catch (_) {
          return null;
        }
      },
    };

    const productosRepo = {
      async listar() {
        if (!cliente) return null;
        try {
          const { data, error } = await cliente
            .from("products")
            .select("id, name, category, price, stock, sizes, image_url, active")
            .order("created_at", { ascending: true });
          if (error) return null;
          return data;
        } catch (_) {
          return null;
        }
      },

      async subirImagen(archivo) {
        if (!cliente) return { ok: false, localOnly: true };
        if (typeof File === "undefined" || !(archivo instanceof File)) {
          return { ok: false, error: "Archivo de imagen no válido" };
        }
        if (!TIPOS_IMAGEN_PERMITIDOS.includes(archivo.type)) {
          return { ok: false, error: "Formato no permitido. Usa PNG, JPG o WEBP." };
        }
        if (archivo.size > MAX_TAMANO_IMAGEN) {
          return { ok: false, error: "La imagen supera el límite de 5 MB." };
        }

        const sesion = await authRepo.obtenerSesionActual();
        if (!sesion) return { ok: false, localOnly: true };

        try {
          const extensionArchivo = (archivo.name.split(".").pop() || "")
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");
          const extension = extensionArchivo || (archivo.type === "image/jpeg" ? "jpg" : archivo.type.split("/")[1]);
          const sufijoAleatorio =
            globalThis.crypto && typeof globalThis.crypto.randomUUID === "function"
              ? globalThis.crypto.randomUUID().slice(0, 8)
              : Date.now().toString(36);
          const rutaArchivo = `camisas/${Date.now()}-${sufijoAleatorio}.${extension}`;

          const { error: errorSubida } = await cliente.storage
            .from(BUCKET_PRODUCTOS)
            .upload(rutaArchivo, archivo, { cacheControl: "3600", contentType: archivo.type, upsert: true });

          if (errorSubida) return { ok: false, error: errorSubida.message };

          const { data: urlData } = cliente.storage.from(BUCKET_PRODUCTOS).getPublicUrl(rutaArchivo);
          return { ok: true, url: urlData && urlData.publicUrl ? urlData.publicUrl : "" };
        } catch (error) {
          return { ok: false, error: error && error.message ? error.message : "Error subiendo imagen" };
        }
      },

      async guardar(producto) {
        if (!cliente) return { ok: false, localOnly: true };
        if (!producto || typeof producto !== "object") {
          return { ok: false, error: "Datos del producto inválidos" };
        }

        const precio = Number(producto.price);
        const stock = Number(producto.stock);
        const nombre = String(producto.name || "").trim();
        if (!nombre || !Number.isFinite(precio) || precio < 1 || !Number.isInteger(stock) || stock < 0) {
          return { ok: false, error: "Nombre, precio o stock inválidos" };
        }

        const sesion = await authRepo.obtenerSesionActual();
        if (!sesion) return { ok: false, localOnly: true };

        const imageUrl = String(producto.image_url || producto.imageUrl || "").trim();
        const payload = {
          name: nombre,
          category: String(producto.cat || "Camisas").trim() || "Camisas",
          price: precio,
          stock,
          sizes:
            Array.isArray(producto.sizes) && producto.sizes.every((talla) => typeof talla === "string")
              ? producto.sizes
              : ["S", "M", "L", "XL"],
          active: producto.active !== false,
        };
        if (imageUrl) payload.image_url = imageUrl;

        try {
          let idObjetivo = producto.supabaseId || null;
          if (!idObjetivo) {
            const { data: existente, error: errorBusqueda } = await cliente
              .from("products")
              .select("id")
              .eq("name", payload.name)
              .maybeSingle();
            if (errorBusqueda) return { ok: false, error: errorBusqueda.message };
            if (existente) idObjetivo = existente.id;
          }

          const consulta = idObjetivo
            ? cliente.from("products").update(payload).eq("id", idObjetivo).select().single()
            : cliente.from("products").insert(payload).select().single();
          const { data, error } = await consulta;
          if (error) return { ok: false, error: error.message };
          return { ok: true, data };
        } catch (error) {
          return { ok: false, error: error && error.message ? error.message : "Error de conexión" };
        }
      },

      async eliminar(producto) {
        if (!cliente) return { ok: false, localOnly: true };
        if (!producto || typeof producto !== "object") {
          return { ok: false, error: "Producto no válido" };
        }

        const sesion = await authRepo.obtenerSesionActual();
        if (!sesion) return { ok: false, localOnly: true };

        try {
          let consulta = cliente.from("products").delete();
          if (producto.supabaseId) {
            consulta = consulta.eq("id", producto.supabaseId);
          } else {
            consulta = consulta.eq("name", String(producto.name || "").trim());
          }
          const { error } = await consulta;
          if (error) return { ok: false, error: error.message };
          return { ok: true };
        } catch (error) {
          return { ok: false, error: error && error.message ? error.message : "Error de conexión" };
        }
      },
    };

    const pedidosRepo = {
      async crear(datosPedido) {
        if (!cliente) return { ok: false, localOnly: true };
        if (!datosPedido || !Array.isArray(datosPedido.items) || !datosPedido.items.length) {
          return { ok: false, error: "El carrito está vacío" };
        }

        const sesion = await authRepo.obtenerSesionActual();
        if (!sesion) return { ok: false, localOnly: true };

        const itemsRemotos = datosPedido.items.filter((item) => Boolean(item.product_id));
        if (!itemsRemotos.length) {
          return { ok: false, localOnly: true };
        }

        try {
          const { data, error } = await cliente.rpc("crear_pedido_seguro", {
            p_items: itemsRemotos,
            p_total: Number(datosPedido.total) || 0,
            p_shipping_address: String(datosPedido.shipping_address || "").trim(),
            p_notes: datosPedido.notes ? String(datosPedido.notes).trim() : null,
            p_status: String(datosPedido.status || "pendiente"),
            p_payment_reference: datosPedido.payment_reference || null,
            p_payment_provider: datosPedido.payment_provider || "manual",
            p_payment_status: datosPedido.payment_status || "pendiente",
            p_card_last4: datosPedido.card_last4 || null,
          });
          if (error) return { ok: false, error: error.message };
          return { ok: true, data };
        } catch (error) {
          return { ok: false, error: error && error.message ? error.message : "Error de conexión al registrar pedido" };
        }
      },

      async listar() {
        if (!cliente) return null;
        const sesion = await authRepo.obtenerSesionActual();
        if (!sesion) return null;
        const uidActual = sesion.user ? sesion.user.id : null;

        try {
          const { data, error } = await cliente
            .from("orders")
            .select("id, user_id, status, total, shipping_address, notes, created_at, order_items(id, product_id, size, custom_text, quantity, unit_price)")
            .order("created_at", { ascending: false });

          if (error) return null;

          const lista = Array.isArray(data) ? data : [];
          const userIds = Array.from(new Set(lista.map((o) => o.user_id).filter(Boolean)));
          const mapaPerfiles = {};
          if (userIds.length) {
            try {
              const { data: perfiles } = await cliente
                .from("profiles")
                .select("id, full_name, email")
                .in("id", userIds);
              if (Array.isArray(perfiles)) {
                for (const p of perfiles) {
                  mapaPerfiles[p.id] = p;
                }
              }
            } catch (_) {}
          }

          return lista.map((ord) => {
            const perfil = ord.user_id ? mapaPerfiles[ord.user_id] : null;
            return Object.assign({}, ord, {
              es_propio: Boolean(uidActual && ord.user_id === uidActual),
              customer_name: perfil && perfil.full_name ? perfil.full_name : "",
              customer_email: perfil && perfil.email ? perfil.email : "",
            });
          });
        } catch (_) {
          return null;
        }
      },

      async actualizarEstado(orderId, estadoRemoto) {
        if (!cliente || !orderId) return { ok: false, localOnly: true };
        const estadosPermitidos = ["pendiente", "pagado", "enviado", "entregado", "cancelado"];
        if (!estadosPermitidos.includes(estadoRemoto)) {
          return { ok: false, error: "Estado de pedido inválido" };
        }

        const sesion = await authRepo.obtenerSesionActual();
        if (!sesion) return { ok: false, localOnly: true };

        try {
          const { error } = await cliente
            .from("orders")
            .update({ status: estadoRemoto })
            .eq("id", orderId);
          if (error) return { ok: false, error: error.message };
          return { ok: true };
        } catch (error) {
          return { ok: false, error: error && error.message ? error.message : "Error actualizando pedido" };
        }
      },
    };

    return Object.freeze({ authRepo, productosRepo, pedidosRepo });
  }

  let cliente = null;
  try {
    const sb = root && root.supabase;
    if (sb && typeof sb.createClient === "function") {
      cliente = sb.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
  } catch (error) {
    console.warn("[EstampaHN] No se pudo inicializar Supabase, operando en modo local:", error);
  }

  const repos = crearRepositorios(cliente);

  return {
    cliente,
    crearRepositorios,
    authRepo: repos.authRepo,
    productosRepo: repos.productosRepo,
    pedidosRepo: repos.pedidosRepo,
    disponible() {
      return Boolean(cliente);
    },
    registrarUsuario: (name, email, password) => repos.authRepo.registrarUsuario(name, email, password),
    iniciarSesion: (email, password) => repos.authRepo.iniciarSesion(email, password),
    cerrarSesion: () => repos.authRepo.cerrarSesion(),
    obtenerProductos: () => repos.productosRepo.listar(),
    subirImagenProducto: (archivo) => repos.productosRepo.subirImagen(archivo),
    guardarProducto: (producto) => repos.productosRepo.guardar(producto),
    eliminarProducto: (producto) => repos.productosRepo.eliminar(producto),
    crearPedido: (datosPedido) => repos.pedidosRepo.crear(datosPedido),
    obtenerPedidos: () => repos.pedidosRepo.listar(),
    actualizarEstadoPedido: (orderId, estadoRemoto) => repos.pedidosRepo.actualizarEstado(orderId, estadoRemoto),
  };
});

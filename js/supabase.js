(function () {
  "use strict";

  const SUPABASE_URL = "https://yglnbiklmdhexpczewwv.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_RwO07Eu5T9_MK70rV0AUcA_5OzV9xKX";
  const BUCKET_PRODUCTOS = "productos";
  const TIPOS_IMAGEN_PERMITIDOS = ["image/png", "image/jpeg", "image/webp"];
  const MAX_TAMANO_IMAGEN = 5 * 1024 * 1024;

  let cliente = null;
  try {
    if (window.supabase && typeof window.supabase.createClient === "function") {
      cliente = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
  } catch (error) {
    console.warn("[EstampaHN] No se pudo inicializar Supabase, operando en modo local:", error);
  }

  window.EstampaSupabase = {
    cliente,
    disponible() {
      return Boolean(cliente);
    },
    async registrarUsuario(name, email, password) {
      if (!cliente) return { ok: false, localOnly: true };
      try {
        const { data, error } = await cliente.auth.signUp({
          email,
          password,
          options: { data: { full_name: name } },
        });
        if (error) {
          return { ok: false, error: error.message };
        }
        return { ok: true, user: data ? data.user : null };
      } catch (error) {
        return { ok: false, error: error && error.message ? error.message : "Error de red al registrar cuenta" };
      }
    },    async iniciarSesion(email, password) {
      if (!cliente) return { ok: false, error: "Cliente Supabase no disponible" };
      try {
        const { error } = await cliente.auth.signInWithPassword({ email, password });
        if (error) {
          console.warn("[EstampaHN] Error en Supabase Auth:", error.message);
          return { ok: false, error: error.message };
        }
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
    async obtenerProductos() {
      if (!cliente) return null;
      try {
        const { data, error } = await cliente
          .from("products")
          .select("id, name, category, price, stock, sizes, image_url, active")
          .order("created_at", { ascending: true });
        if (error) {
          console.warn("[EstampaHN] Error leyendo productos desde Supabase:", error.message);
          return null;
        }
        return data;
      } catch (error) {
        console.warn("[EstampaHN] No se pudo conectar con Supabase:", error);
        return null;
      }
    },
    async subirImagenProducto(archivo) {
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

      try {
        const { data: sesion, error: errorSesion } = await cliente.auth.getSession();
        if (errorSesion || !sesion || !sesion.session) {
          return { ok: false, localOnly: true };
        }

        const extensionArchivo = (archivo.name.split(".").pop() || "")
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "");
        const extension = extensionArchivo || (archivo.type === "image/jpeg" ? "jpg" : archivo.type.split("/")[1]);
        const rutaArchivo = `camisas/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;

        const { error: errorSubida } = await cliente.storage
          .from(BUCKET_PRODUCTOS)
          .upload(rutaArchivo, archivo, { cacheControl: "3600", contentType: archivo.type, upsert: true });

        if (errorSubida) {
          return { ok: false, error: errorSubida.message };
        }

        const { data: urlData } = cliente.storage.from(BUCKET_PRODUCTOS).getPublicUrl(rutaArchivo);
        return { ok: true, url: urlData && urlData.publicUrl ? urlData.publicUrl : "" };
      } catch (error) {
        return { ok: false, error: error && error.message ? error.message : "Error subiendo imagen" };
      }
    },
    async guardarProducto(producto) {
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
      if (imageUrl) {
        payload.image_url = imageUrl;
      }

      try {
        const { data: sesion, error: errorSesion } = await cliente.auth.getSession();
        if (errorSesion || !sesion || !sesion.session) return { ok: false, localOnly: true };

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
        console.warn("[EstampaHN] No se pudo guardar el producto en Supabase:", error);
        return { ok: false, error: error && error.message ? error.message : "Error de conexión" };
      }
    },
    async eliminarProducto(producto) {
      if (!cliente) return { ok: false, localOnly: true };
      if (!producto || typeof producto !== "object") {
        return { ok: false, error: "Producto no válido" };
      }

      try {
        const { data: sesion, error: errorSesion } = await cliente.auth.getSession();
        if (errorSesion || !sesion || !sesion.session) return { ok: false, localOnly: true };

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
    async crearPedido(datosPedido) {
      if (!cliente) return { ok: false, localOnly: true };
      if (!datosPedido || !Array.isArray(datosPedido.items) || !datosPedido.items.length) {
        return { ok: false, error: "El carrito está vacío" };
      }

      try {
        const { data: sesion, error: errorSesion } = await cliente.auth.getSession();
        if (errorSesion || !sesion || !sesion.session) {
          return { ok: false, localOnly: true };
        }

        const itemsRemotos = datosPedido.items.filter((item) => Boolean(item.product_id));
        if (!itemsRemotos.length) {
          return { ok: false, localOnly: true };
        }

        const { data, error } = await cliente.rpc("crear_pedido_seguro", {
          p_items: itemsRemotos,
          p_total: Number(datosPedido.total) || 0,
          p_shipping_address: String(datosPedido.shipping_address || "").trim(),
          p_notes: datosPedido.notes ? String(datosPedido.notes).trim() : null,
          p_status: String(datosPedido.status || "pendiente"),
        });

        if (error) {
          return { ok: false, error: error.message };
        }
        return { ok: true, data };
      } catch (error) {
        return { ok: false, error: error && error.message ? error.message : "Error de conexión al registrar pedido" };
      }
    },
    async obtenerPedidos() {
      if (!cliente) return null;
      try {
        const { data: sesion, error: errorSesion } = await cliente.auth.getSession();
        if (errorSesion || !sesion || !sesion.session) return null;
        const uidActual = sesion.session.user ? sesion.session.user.id : null;

        const { data, error } = await cliente
          .from("orders")
          .select("id, user_id, status, total, shipping_address, notes, created_at, order_items(id, product_id, size, custom_text, quantity, unit_price)")
          .order("created_at", { ascending: false });

        if (error) {
          console.warn("[EstampaHN] Error leyendo pedidos desde Supabase:", error.message);
          return null;
        }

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
      } catch (error) {
        console.warn("[EstampaHN] No se pudieron cargar los pedidos remotos:", error);
        return null;
      }
    },
    async actualizarEstadoPedido(orderId, estadoRemoto) {
      if (!cliente || !orderId) return { ok: false, localOnly: true };
      const estadosPermitidos = ["pendiente", "pagado", "enviado", "entregado", "cancelado"];
      if (!estadosPermitidos.includes(estadoRemoto)) {
        return { ok: false, error: "Estado de pedido inválido" };
      }

      try {
        const { data: sesion, error: errorSesion } = await cliente.auth.getSession();
        if (errorSesion || !sesion || !sesion.session) return { ok: false, localOnly: true };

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
})();

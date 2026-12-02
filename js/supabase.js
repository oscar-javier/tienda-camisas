(function () {
  "use strict";

  const SUPABASE_URL = "https://yglnbiklmdhexpczewwv.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_RwO07Eu5T9_MK70rV0AUcA_5OzV9xKX";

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
    async iniciarSesion(email, password) {
      if (!cliente) return false;
      try {
        const { error } = await cliente.auth.signInWithPassword({ email, password });
        return !error;
      } catch (error) {
        console.warn("[EstampaHN] No se pudo iniciar sesión en Supabase:", error);
        return false;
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
          .select("id, name, category, price, stock, sizes, active")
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

      try {
        const { data: sesion, error: errorSesion } = await cliente.auth.getSession();
        if (errorSesion || !sesion || !sesion.session) return { ok: false, localOnly: true };

        const { data: existente, error: errorBusqueda } = await cliente
          .from("products")
          .select("id")
          .eq("name", payload.name)
          .maybeSingle();
        if (errorBusqueda) return { ok: false, error: errorBusqueda.message };

        const consulta = existente
          ? cliente.from("products").update(payload).eq("id", existente.id).select().single()
          : cliente.from("products").insert(payload).select().single();
        const { data, error } = await consulta;
        if (error) return { ok: false, error: error.message };
        return { ok: true, data };
      } catch (error) {
        console.warn("[EstampaHN] No se pudo guardar el producto en Supabase:", error);
        return { ok: false, error: error && error.message ? error.message : "Error de conexión" };
      }
    },
  };
})();

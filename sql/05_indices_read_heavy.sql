-- Índices para optimizar consultas read-heavy del catálogo, pedidos e historial
CREATE INDEX IF NOT EXISTS idx_products_active_created_at
  ON public.products (active, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_products_category_active
  ON public.products (category)
  WHERE active = TRUE;

CREATE INDEX IF NOT EXISTS idx_orders_user_id_created_at
  ON public.orders (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_status_created_at
  ON public.orders (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id
  ON public.order_items (order_id);

CREATE INDEX IF NOT EXISTS idx_profiles_role
  ON public.profiles (role);

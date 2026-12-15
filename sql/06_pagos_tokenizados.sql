-- Migración Etapa 3: guardar metadatos de pago de forma minimizada.
-- No almacenar PAN, CVV ni fecha de vencimiento en PostgreSQL.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_reference TEXT,
  ADD COLUMN IF NOT EXISTS payment_provider TEXT NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'pendiente'
    CHECK (payment_status IN ('pendiente', 'autorizado', 'pagado', 'rechazado', 'reembolsado')),
  ADD COLUMN IF NOT EXISTS card_last4 TEXT
    CHECK (card_last4 IS NULL OR card_last4 ~ '^[0-9]{4}$');

CREATE INDEX IF NOT EXISTS idx_orders_payment_reference
  ON public.orders (payment_reference)
  WHERE payment_reference IS NOT NULL;

DROP POLICY IF EXISTS "Cliente crea sus propios pedidos" ON public.orders;
CREATE POLICY "Cliente crea sus propios pedidos"
  ON public.orders FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND payment_reference IS NULL
    AND payment_provider = 'manual'
    AND payment_status = 'pendiente'
    AND card_last4 IS NULL
  );

DROP FUNCTION IF EXISTS public.crear_pedido_seguro(JSONB, NUMERIC, TEXT, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.crear_pedido_seguro(
  p_items JSONB,
  p_total NUMERIC,
  p_shipping_address TEXT,
  p_notes TEXT DEFAULT NULL,
  p_status TEXT DEFAULT 'pendiente',
  p_payment_reference TEXT DEFAULT NULL,
  p_payment_provider TEXT DEFAULT 'manual',
  p_payment_status TEXT DEFAULT 'pendiente',
  p_card_last4 TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_order_id UUID;
  v_item JSONB;
  v_product RECORD;
  v_qty INTEGER;
  v_unit_price NUMERIC(10, 2);
  v_last4_limpio TEXT;
  v_payment_reference TEXT;
  v_payment_provider TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión para registrar un pedido en la nube';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'El carrito está vacío';
  END IF;

  IF p_total IS NULL OR p_total < 0 THEN
    RAISE EXCEPTION 'Total de pedido inválido';
  END IF;

  IF p_status IS DISTINCT FROM 'pendiente' OR p_payment_status IS DISTINCT FROM 'pendiente' THEN
    RAISE EXCEPTION 'Los pagos de demostración no pueden marcar pedidos como pagados';
  END IF;

  v_last4_limpio := NULLIF(TRIM(COALESCE(p_card_last4, '')), '');
  IF v_last4_limpio IS NOT NULL AND v_last4_limpio !~ '^[0-9]{4}$' THEN
    RAISE EXCEPTION 'card_last4 debe contener exactamente 4 dígitos numéricos';
  END IF;

  v_payment_provider := COALESCE(NULLIF(TRIM(COALESCE(p_payment_provider, '')), ''), 'manual');
  IF v_payment_provider NOT IN ('manual', 'estampa_demo_simulator') THEN
    RAISE EXCEPTION 'Proveedor de pago no habilitado en modo demostración';
  END IF;
  v_payment_reference := NULLIF(TRIM(COALESCE(p_payment_reference, '')), '');

  INSERT INTO public.orders (
    user_id,
    status,
    total,
    shipping_address,
    notes,
    payment_reference,
    payment_provider,
    payment_status,
    card_last4
  )
  VALUES (
    v_user_id,
    'pendiente',
    p_total,
    p_shipping_address,
    p_notes,
    v_payment_reference,
    v_payment_provider,
    'pendiente',
    v_last4_limpio
  )
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := COALESCE((v_item->>'quantity')::INTEGER, 0);
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Cantidad inválida en el carrito';
    END IF;

    SELECT id, name, price, stock, active
      INTO v_product
      FROM public.products
      WHERE id = (v_item->>'product_id')::UUID
      FOR UPDATE;

    IF NOT FOUND OR NOT v_product.active THEN
      RAISE EXCEPTION 'Uno de los productos ya no está disponible';
    END IF;

    IF v_product.stock < v_qty THEN
      RAISE EXCEPTION 'Stock insuficiente para % (disponible: %)', v_product.name, v_product.stock;
    END IF;

    v_unit_price := GREATEST(v_product.price, COALESCE((v_item->>'unit_price')::NUMERIC, v_product.price));

    INSERT INTO public.order_items (order_id, product_id, size, custom_text, quantity, unit_price)
    VALUES (
      v_order_id,
      v_product.id,
      COALESCE(NULLIF(TRIM(v_item->>'size'), ''), 'M'),
      NULLIF(TRIM(COALESCE(v_item->>'custom_text', '')), ''),
      v_qty,
      v_unit_price
    );

    UPDATE public.products
      SET stock = stock - v_qty
      WHERE id = v_product.id;
  END LOOP;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'status', 'pendiente',
    'payment_reference', v_payment_reference,
    'payment_provider', v_payment_provider,
    'payment_status', 'pendiente',
    'card_last4', v_last4_limpio
  );
END;
$$;

REVOKE ALL ON FUNCTION public.crear_pedido_seguro(JSONB, NUMERIC, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.crear_pedido_seguro(JSONB, NUMERIC, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- Función transaccional para crear pedidos validando stock y precios en el servidor
CREATE OR REPLACE FUNCTION public.crear_pedido_seguro(
  p_items JSONB,
  p_total NUMERIC,
  p_shipping_address TEXT,
  p_notes TEXT DEFAULT NULL,
  p_status TEXT DEFAULT 'pendiente'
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
  v_status_valido TEXT;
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

  v_status_valido := CASE
    WHEN p_status IN ('pendiente', 'pagado', 'enviado', 'entregado', 'cancelado') THEN p_status
    ELSE 'pendiente'
  END;

  INSERT INTO public.orders (user_id, status, total, shipping_address, notes)
  VALUES (v_user_id, v_status_valido, p_total, p_shipping_address, p_notes)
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
    'status', v_status_valido
  );
END;
$$;

REVOKE ALL ON FUNCTION public.crear_pedido_seguro(JSONB, NUMERIC, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.crear_pedido_seguro(JSONB, NUMERIC, TEXT, TEXT, TEXT) TO authenticated;

INSERT INTO public.products (name, description, category, price, stock, sizes, image_url, active)
SELECT v.name, v.description, v.category, v.price, v.stock, v.sizes, v.image_url, v.active
FROM (
  VALUES
    (
      'Camisa Básica Algodón Premium',
      'Camisa 100% algodón peinado ideal para estampado DTF o serigrafía.',
      'Básicas',
      280.00,
      25,
      ARRAY['S', 'M', 'L', 'XL'],
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&q=80',
      TRUE
    ),
    (
      'Camisa Oversize Negra Urbana',
      'Corte relajado de alto gramaje (220g) con cuello reforzado.',
      'Oversize',
      390.00,
      18,
      ARRAY['M', 'L', 'XL'],
      'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=600&q=80',
      TRUE
    ),
    (
      'Camisa Personalizada Full Print',
      'Incluye estampado frontal y trasero a todo color con diseño propio.',
      'Personalizadas',
      450.00,
      15,
      ARRAY['S', 'M', 'L', 'XL'],
      'https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=600&q=80',
      TRUE
    ),
    (
      'Polo Corporativo Bordado',
      'Tela piqué transpirable con opción de logotipo bordado en pecho.',
      'Corporativas',
      420.00,
      20,
      ARRAY['S', 'M', 'L', 'XL'],
      'https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?w=600&q=80',
      TRUE
    ),
    (
      'Camisa Edición Catracha Café de Altura',
      'Estampado tipográfico inspirado en el café hondureño en algodón suave.',
      'Temáticas',
      340.00,
      22,
      ARRAY['S', 'M', 'L', 'XL', 'XXL'],
      'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=600&q=80',
      TRUE
    ),
    (
      'Camisa Deportiva Dry-Fit Sublimada',
      'Poliéster microperforado de secado rápido para equipos y eventos.',
      'Deportivas',
      360.00,
      30,
      ARRAY['S', 'M', 'L', 'XL'],
      'https://images.unsplash.com/photo-1562157873-818bc0726f68?w=600&q=80',
      TRUE
    )
) AS v(name, description, category, price, stock, sizes, image_url, active)
WHERE NOT EXISTS (
  SELECT 1 FROM public.products p WHERE p.name = v.name
);

INSERT INTO public.profiles (id, email, full_name, role)
SELECT
  u.id,
  u.email,
  v.full_name,
  v.role
FROM auth.users u
JOIN (
  VALUES
    ('admin@estampa.hn', 'Admin Tienda', 'admin'),
    ('tester@estampa.hn', 'Tester QA', 'tester'),
    ('cliente@estampa.hn', 'Cliente Demo', 'cliente')
) AS v(email, full_name, role)
  ON lower(u.email) = lower(v.email)
ON CONFLICT (id) DO UPDATE
SET
  role = EXCLUDED.role,
  full_name = EXCLUDED.full_name;
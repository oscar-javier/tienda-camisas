# Estampa HN — Tienda de Camisas Personalizadas

**Código de verificación:** `LEARN-CAP-0D656C92`
**URL en producción:** https://tienda-camisas-five.vercel.app

## Descripción del Proyecto
Plataforma web progresiva (PWA) de comercio electrónico para la venta y personalización de camisas. Permite a los clientes explorar el catálogo, configurar tallas, colores, diseños y texto personalizado, cotizar estilos de camisa vía WhatsApp, aplicar cupones/puntos y registrar pedidos, mientras que los administradores gestionan productos, precios, stock, imágenes y estados de órdenes en tiempo real con **Supabase**.

## Arquitectura y Tecnologías
- **Frontend:** HTML5, CSS3 responsivo, JavaScript modular (`js/app.js` < 30 KB), Service Worker (`sw.js`) y `manifest.webmanifest`
- **Backend y Almacenamiento:** Supabase (PostgreSQL, Row Level Security, RPC atómico, Auth y Storage) con caché *Stale-While-Revalidate* y respaldo en `localStorage`
- **Serverless, Contenedores y Seguridad:** Vercel Functions (`/api/health`, `/api/admin-guard`, `/api/confirmar-pago`) con *rate limiting*, Docker + Nginx (`Dockerfile`, `docker-compose.yml`), cabeceras CSP/HSTS/X-Frame-Options, Web Crypto `AES-256-GCM` y cookies `SameSite=Strict`
- **Pagos:** flujo de simulación para pruebas; no procesa cargos reales ni representa certificación PCI-DSS. Para producción se requiere integrar un proveedor de pagos real.
- **Calidad y CI/CD:** GitHub Actions + pruebas unitarias (`node --test`) + cobertura (`c8`) + Playwright E2E

## Roles y Rutas Principales
- `/` — Tienda principal, catálogo y cotizador rápido por WhatsApp
- `/login` — Inicio de sesión y registro de clientes
- `#admin` — Panel administrativo prioritario para catálogo, precios, stock y pedidos (rol `admin`)
- `#tester` — Suite de pruebas automatizadas QA bajo carga diferida (rol `tester`)
- `/api/health` — Healthcheck JSON del servicio en producción

## Guía de Arranque y Scripts (`package.json`)
- `npm test` — Ejecuta todas las suites de pruebas unitarias, seguridad y carga con `node --test`
- `npm run coverage` — Ejecuta las pruebas generando reporte de cobertura con `c8`
- `npm run qa:e2e` — Ejecuta las pruebas end-to-end en Chromium con Playwright
- `npm run docker:up` — Construye y levanta el contenedor Nginx de producción en `http://localhost:8080`
- `npm run docker:down` — Detiene y elimina los contenedores locales

## Scripts SQL de Base de Datos (`sql/`)
1. `sql/01_schema_y_rls.sql` — Tablas (`profiles`, `products`, `orders`, `order_items`), triggers y políticas RLS
2. `sql/02_seed_data.sql` — Catálogo inicial de productos y datos semilla idempotentes
3. `sql/03_checkout_rpc.sql` — Función transaccional RPC para creación atómica de pedidos y descuento de stock
4. `sql/04_storage_y_categorias.sql` — Bucket de imágenes de productos y validación de categorías
5. `sql/05_indices_read_heavy.sql` — Índices compuestos para acelerar consultas frecuentes de catálogo y pedidos
6. `sql/06_pagos_tokenizados.sql` — Metadatos de demostración de pago sin PAN, CVV ni vencimiento

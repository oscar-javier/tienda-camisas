# Estampa HN — Tienda de Camisas Personalizadas

**Código de verificación:** `LEARN-CAP-0D656C92`
**URL en producción:** https://tienda-camisas-five.vercel.app

## Descripción del Proyecto
Plataforma web progresiva (PWA) de comercio electrónico para la venta y personalización de camisas. Permite a los clientes explorar el catálogo, configurar tallas, colores, diseños y texto personalizado, aplicar cupones/puntos y registrar pedidos, mientras que los administradores gestionan productos, precios, stock, imágenes y estados de órdenes en tiempo real con **Supabase**.

## Arquitectura y Tecnologías
- **Frontend:** HTML5, CSS3 responsivo (`@media`), JavaScript modular, Service Worker (`sw.js`) y `manifest.webmanifest`
- **Backend y Almacenamiento:** Supabase (PostgreSQL, Row Level Security, RPC atómico, Auth y Storage) con respaldo resiliente en `localStorage`
- **Serverless & Seguridad:** Vercel Functions (`/api/health`, `/api/admin-guard`), HSTS, `X-Frame-Options`, `X-Content-Type-Options` y CSP
- **Calidad y CI/CD:** GitHub Actions + pruebas unitarias (`node --test`) + Playwright E2E

## Endpoints y Rutas Principales
- `/` — Tienda principal y personalizador interactivo
- `/login` — Inicio de sesión y registro de clientes
- `/admin` — Portal administrativo protegido por rol y guardia HTTP 401
- `/api/health` — Healthcheck JSON del servicio en producción

## Estructura del Proyecto
- `index.html` y `login.html` — Vistas principales, metadatos SEO/Open Graph y carga de módulos
- `404.html`, `robots.txt`, `manifest.webmanifest`, `sw.js` — Soporte PWA, SEO y manejo de rutas inexistentes
- `api/health.js` y `api/admin-guard.js` — Funciones serverless en Vercel
- `css/styles.css` — Estilos y diseño responsivo
- `js/perfiles.js` — Control de acceso declarativo por rol y rutas protegidas
- `js/precios.js` — Reglas de negocio y cálculo de precios unitarios
- `js/supabase.js` — Cliente Supabase, autenticación remota, pedidos y CRUD de productos/imágenes
- `js/app.js` — Estado de la aplicación, catálogo, carrito, checkout y vistas principales
- `js/qa.js` — Suite de pruebas automatizadas ejecutadas desde `#tester`
- `sql/01_schema_y_rls.sql` a `sql/04_storage_y_categorias.sql` — Esquema PostgreSQL, políticas RLS, semillas, RPC de checkout y Storage
- `docs/arquitectura.md` y `docs/adr/` — Diagrama C4 y registros de decisiones de arquitectura (ADR)
- `.github/workflows/ci.yml` y `.github/scripts/qa-e2e.cjs` — Pipeline de validación continua
- `vercel.json` — Configuración de cabeceras de seguridad y rewrites de producción
- `verificacion.txt` — Archivo de verificación de autoría del proyecto

# Estampa HN â€” Tienda de Camisas Personalizadas

**CÃ³digo de verificaciÃ³n:** `LEARN-CAP-0D656C92`

## DescripciÃ³n del Proyecto
Plataforma web de comercio electrÃ³nico para la venta y personalizaciÃ³n de camisas. Permite a los clientes explorar el catÃ¡logo, configurar tallas, colores, diseÃ±os y texto personalizado, aplicar cupones/puntos y simular pagos, mientras que los administradores gestionan productos, precios, stock e imÃ¡genes en tiempo real con sincronizaciÃ³n en **Supabase**.

## Arquitectura y TecnologÃ­as
- **Frontend:** HTML5, CSS3, JavaScript modular
- **Backend y Almacenamiento:** Supabase con respaldo resiliente en `localStorage`
- **Calidad y CI/CD:** GitHub Actions + Playwright
- **Despliegue:** Vercel

## Estructura del Proyecto
- `index.html` â€” Estructura principal, CSP y carga de scripts
- `css/styles.css` â€” Estilos y diseÃ±o responsivo
- `js/perfiles.js` â€” Control de acceso declarativo por rol y rutas protegidas
- `js/precios.js` â€” Reglas de negocio y cÃ¡lculo de precios unitarios
- `js/supabase.js` â€” Cliente Supabase, autenticaciÃ³n remota, CRUD de productos y subida de imÃ¡genes
- `js/app.js` â€” Estado de la aplicaciÃ³n, catÃ¡logo, carrito, checkout y vistas principales
- `js/qa.js` â€” Suite de pruebas automatizadas ejecutadas desde `#tester`
- `sql/01_schema_y_rls.sql` â€” Esquema de tablas y polÃ­ticas RLS
- `sql/02_seed_data.sql` â€” Datos semilla y asignaciÃ³n de rol administrador
- `.github/workflows/ci.yml` y `.github/scripts/qa-e2e.cjs` â€” Pipeline de validaciÃ³n continua
- `vercel.json` â€” ConfiguraciÃ³n de cabeceras y rutas para producciÃ³n
- `verificacion.txt` â€” Archivo de verificaciÃ³n de autorÃ­a del proyecto

## Funcionalidades Principales
- CatÃ¡logo interactivo con filtros por categorÃ­a, bÃºsqueda, tallas, colores y personalizaciÃ³n en vivo.
- Carrito de compras, cÃ¡lculo de ISV incluido, cupones de descuento y programa de lealtad por puntos.
- Sistema de roles con rutas restringidas.
- Panel administrativo con CRUD completo de productos.

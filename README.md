# Estampa HN Ã¢â‚¬â€ Tienda de Camisas Personalizadas

**CÃƒÂ³digo de verificaciÃƒÂ³n:** `LEARN-CAP-0D656C92`

## DescripciÃƒÂ³n del Proyecto
Plataforma web de comercio electrÃƒÂ³nico para la venta y personalizaciÃƒÂ³n de camisas. Permite a los clientes explorar el catÃƒÂ¡logo, configurar tallas, colores, diseÃƒÂ±os y texto personalizado, aplicar cupones/puntos y simular pagos, mientras que los administradores gestionan productos, precios, stock e imÃƒÂ¡genes en tiempo real con sincronizaciÃƒÂ³n en **Supabase**.

## Arquitectura y TecnologÃƒÂ­as
- **Frontend:** HTML5, CSS3, JavaScript modular
- **Backend y Almacenamiento:** Supabase con respaldo resiliente en `localStorage`
- **Calidad y CI/CD:** GitHub Actions + Playwright
- **Despliegue:** Vercel

## Estructura del Proyecto
- `index.html` Ã¢â‚¬â€ Estructura principal, CSP y carga de scripts
- `css/styles.css` Ã¢â‚¬â€ Estilos y diseÃƒÂ±o responsivo
- `js/perfiles.js` Ã¢â‚¬â€ Control de acceso declarativo por rol y rutas protegidas
- `js/precios.js` Ã¢â‚¬â€ Reglas de negocio y cÃƒÂ¡lculo de precios unitarios
- `js/supabase.js` Ã¢â‚¬â€ Cliente Supabase, autenticaciÃƒÂ³n remota, CRUD de productos y subida de imÃƒÂ¡genes
- `js/app.js` Ã¢â‚¬â€ Estado de la aplicaciÃƒÂ³n, catÃƒÂ¡logo, carrito, checkout y vistas principales
- `js/qa.js` Ã¢â‚¬â€ Suite de pruebas automatizadas ejecutadas desde `#tester`
- `sql/01_schema_y_rls.sql` Ã¢â‚¬â€ Esquema de tablas y polÃƒÂ­ticas RLS
- `sql/02_seed_data.sql` Ã¢â‚¬â€ Datos semilla y asignaciÃƒÂ³n de rol administrador
- `.github/workflows/ci.yml` y `.github/scripts/qa-e2e.cjs` Ã¢â‚¬â€ Pipeline de validaciÃƒÂ³n continua
- `vercel.json` Ã¢â‚¬â€ ConfiguraciÃƒÂ³n de cabeceras y rutas para producciÃƒÂ³n
- `verificacion.txt` Ã¢â‚¬â€ Archivo de verificaciÃƒÂ³n de autorÃƒÂ­a del proyecto

## Funcionalidades Principales
- CatÃƒÂ¡logo interactivo con filtros por categorÃƒÂ­a, bÃƒÂºsqueda, tallas, colores y personalizaciÃƒÂ³n en vivo.
- Carrito de compras, cÃƒÂ¡lculo de ISV incluido, cupones de descuento y programa de lealtad por puntos.
- Sistema de roles con rutas restringidas.
- Panel administrativo con CRUD completo de productos.
$contenido = @'
# Estampa HN — Tienda de Camisas Personalizadas

**Código de verificación:** `LEARN-CAP-0D656C92`

## Descripción del Proyecto
Plataforma web de comercio electrónico para la venta y personalización de camisas. Permite a los clientes explorar el catálogo, configurar tallas, colores, diseños y texto personalizado, aplicar cupones/puntos y simular pagos, mientras que los administradores gestionan productos, precios, stock e imágenes en tiempo real con sincronización en **Supabase**.

## Arquitectura y Tecnologías
- **Frontend:** HTML5, CSS3, JavaScript modular
- **Backend y Almacenamiento:** Supabase con respaldo resiliente en `localStorage`
- **Calidad y CI/CD:** GitHub Actions + Playwright
- **Despliegue:** Vercel

## Estructura del Proyecto
- `index.html` — Estructura principal, CSP y carga de scripts
- `css/styles.css` — Estilos y diseño responsivo
- `js/perfiles.js` — Control de acceso declarativo por rol y rutas protegidas
- `js/precios.js` — Reglas de negocio y cálculo de precios unitarios
- `js/supabase.js` — Cliente Supabase, autenticación remota, CRUD de productos y subida de imágenes
- `js/app.js` — Estado de la aplicación, catálogo, carrito, checkout y vistas principales
- `js/qa.js` — Suite de pruebas automatizadas ejecutadas desde `#tester`
- `sql/01_schema_y_rls.sql` — Esquema de tablas y políticas RLS
- `sql/02_seed_data.sql` — Datos semilla y asignación de rol administrador
- `.github/workflows/ci.yml` y `.github/scripts/qa-e2e.cjs` — Pipeline de validación continua
- `vercel.json` — Configuración de cabeceras y rutas para producción
- `verificacion.txt` — Archivo de verificación de autoría del proyecto

## Funcionalidades Principales
- Catálogo interactivo con filtros por categoría, búsqueda, tallas, colores y personalización en vivo.
- Carrito de compras, cálculo de ISV incluido, cupones de descuento y programa de lealtad por puntos.
- Sistema de roles con rutas restringidas.
- Panel administrativo con CRUD completo de productos.
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$limpio = ($contenido -replace "`r`n", "`n") -replace '[ \t]+(?=\n)', ''
[System.IO.File]::WriteAllText((Resolve-Path README.md), $limpio, $utf8NoBom)
git diff --check
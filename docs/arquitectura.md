# Arquitectura del Sistema — Estampa HN

## 1. Vista de Contenedores (C4 — Nivel 2)

```text
+-------------------------------------------------------------------+
|                     Cliente Web / PWA (Navegador)                 |
|  - Núcleo y Enrutador: js/app.js (< 30 KB)                        |
|  - Dominio y Persistencia Local: js/dominio-datos.js              |
|  - Vistas y Componentes UI: js/vistas.js                          |
|  - Catálogo y Caché SWR (TTL): js/catalogo.js                     |
|  - Carrito, Precios y Admin: js/carrito.js, js/precios.js, admin  |
|  - Seguridad y Cookies: js/seguridad.js, js/cookies.js            |
|  - Integración Desacoplada: integrations/whatsapp.js              |
+-----------------------+---------------------------+---------------+
                        | HTTPS / REST / RPC        | Enlace wa.me
                        v                           v
+---------------------------------------+   +-----------------------+
|      Vercel Edge & Serverless         |   |   WhatsApp Business   |
|  - Cabeceras CSP, HSTS, X-Frame-DENY  |   |  (Cotización guiada)  |
|  - /api/health & /api/admin-guard     |   +-----------------------+
|  - Rate Limiting por IP (_rate-limit) |
+-----------------------+---------------+
                        | TLS / JWT
                        v
+---------------------------------------+
|         Supabase (PostgreSQL)         |
|  - Auth + RLS por rol (cliente/admin) |
|  - Índices read-heavy (05_indices)    |
|  - Checkout atómico RPC (03_checkout) |
+---------------------------------------+
```

## 2. Decisiones Arquitectónicas Aplicadas

1. **Separación de Responsabilidades y Bundle Ligero:** `js/app.js` coordina eventos, rutas y ciclo de vida (< 30 KB). Delegan las vistas (`js/vistas.js`), el estado local y checkout (`js/dominio-datos.js`) y las reglas de negocio a módulos independientes.
2. **Optimización Read-Heavy:** `js/catalogo.js` ofrece caché en memoria con TTL de 60 s y una ventana *Stale-While-Revalidate* de 5 min; deduplica las peticiones de red simultáneas. La consulta de productos está respaldada por índices compuestos en PostgreSQL (`sql/05_indices_read_heavy.sql`).
3. **Defensa en Profundidad:**
   - `vercel.json` establece `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY` y `Cross-Origin-Opener-Policy`.
   - `api/_rate-limit.js` limita peticiones por IP con una ventana fija en las funciones serverless.
   - `js/cookies.js` crea cookies de preferencias con `SameSite=Strict` y `Secure` en contextos seguros.
   - `js/seguridad.js` implementa cifrado autenticado `AES-256-GCM`, huellas de integridad `SHA-256` y control de propiedad de facturas.
4. **Integraciones Desacopladas:** `integrations/whatsapp.js` encapsula la sanitización de campos y la generación de cotizaciones para WhatsApp sin acoplar la lógica del dominio al servicio externo.

# Arquitectura del Sistema — Estampa HN

## 1. Vista de Contenedores (C4 — Nivel 2)

```text
+-------------------------------------------------------------------+
|                     Cliente Web / PWA (Navegador)                 |
|  - Núcleo y Enrutador: js/app.js (< 30 KB)                        |
|  - Dominio y Persistencia Local: js/dominio-datos.js              |
|  - Vistas y Componentes UI: js/vistas.js                          |
|  - Catálogo y Caché SWR (TTL): js/catalogo.js                     |
|  - Roles y Permisos: js/perfiles.js (cliente / tester / admin)    |
|  - Carrito, Precios y Admin: js/carrito.js, js/precios.js, admin  |
|  - Seguridad y Cookies: js/seguridad.js, js/cookies.js            |
|  - Integración Desacoplada: integrations/whatsapp.js              |
|  - Suite QA Diferida (solo #tester): js/qa.js                     |
+-----------------------+---------------------------+---------------+
                        | HTTPS / REST / RPC        | Enlace wa.me
                        v                           v
+---------------------------------------+   +-----------------------+
|   Vercel Edge / Serverless / Docker   |   |   WhatsApp Business   |
|  - Cabeceras CSP, HSTS, X-Frame-DENY  |   |  (Cotización guiada)  |
|  - /api/health & /api/admin-guard     |   +-----------------------+
|  - Rate Limiting por IP (_rate-limit) |
|  - Imagen Nginx sin js/qa.js          |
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

1. **Separación de Responsabilidades y Bundle Ligero:** `js/app.js` actúa exclusivamente como coordinador de eventos, rutas y ciclo de vida (< 30 KB), delegando vistas (`js/vistas.js`), estado (`js/dominio-datos.js`) y reglas de negocio a módulos independientes bajo principios SOLID.
2. **Aislamiento de Roles y Contenedores:** El perfil `admin` accede directamente al panel de gestión de catálogo, precios y pedidos sin permisos de QA; el perfil `tester` ejecuta la suite diferida `js/qa.js`, la cual se excluye del contenedor Nginx de producción (`Dockerfile`).
3. **Optimización Read-Heavy:** El catálogo implementa caché en memoria con TTL (60 s fresco) y patrón *Stale-While-Revalidate* (ventana de 5 min) con deduplicación de peticiones concurrentes, respaldado por índices compuestos en PostgreSQL (`sql/05_indices_read_heavy.sql`).
4. **Defensa en Profundidad e Integraciones Desacopladas:** Cabeceras `CSP`, `HSTS` y `X-Frame-Options: DENY` en `vercel.json`, *rate limiting* por IP en `api/_rate-limit.js`, cookies `SameSite=Strict; Secure` (`js/cookies.js`), cifrado `AES-256-GCM` (`js/seguridad.js`) y adaptador `integrations/whatsapp.js` para cotizar estilos de camisa por WhatsApp.

# ADR-004: Simulación de Pagos y Consentimiento de Cookies

- **Estado:** Aceptado
- **Fecha:** 2026-12-14
- **Contexto:** Estampa HN requiere demostrar un flujo de checkout sin almacenar datos sensibles de tarjeta en PostgreSQL/Supabase y permitir el consentimiento explícito de cookies opcionales.

## Decisión

1. **Simulación de pagos, no procesamiento real:**
   - `integrations/pagos.js` valida tarjetas de prueba en el navegador y crea un identificador aleatorio de simulación. El PAN, el CVV y el vencimiento no forman parte del token ni del payload enviado al endpoint.
   - `api/confirmar-pago.js` aplica límite de peticiones, rechaza campos de tarjeta y ofrece una respuesta simulada. Si se envía firma HMAC, la valida con `PAYMENT_WEBHOOK_SECRET` y comparación en tiempo constante; no hay secreto predeterminado en el código.
   - `js/carrito.js` conserva únicamente método, proveedor de demostración, referencia, estado, marca y últimos cuatro dígitos. `sql/06_pagos_tokenizados.sql` limita los metadatos de pedidos y mantiene los pedidos de demostración pendientes.
   - Este flujo no se conecta a un adquirente o vault y no acredita cumplimiento PCI-DSS. Antes de aceptar pagos reales debe integrarse un proveedor que tokenice directamente en sus campos/SDK y confirmar el cargo en servidor usando sus credenciales secretas.
2. **Consentimiento granular de cookies:**
   - `js/cookies.js` clasifica cookies esenciales, de preferencias y analíticas, bloquea la escritura opcional antes del consentimiento y elimina cookies opcionales cuando se revoca el permiso.
   - El banner permite aceptar, rechazar o configurar las categorías opcionales y registra la versión y fecha de la política.

## Consecuencias

- **Positivas:** las pruebas del checkout no necesitan transmitir PAN/CVV al API de demostración o persistirlos en pedidos; las opciones de cookies son explícitas y revocables.
- **Limitaciones:** el endpoint genera referencias simuladas; no autoriza ni liquida dinero. La firma HMAC solo es útil para una integración de confianza con un proveedor, nunca debe colocarse como secreto en el cliente.
- **Requisito de producción:** reemplazar la simulación por un proveedor real, validar su firma en backend y configurar `PAYMENT_WEBHOOK_SECRET` únicamente en el entorno serverless.

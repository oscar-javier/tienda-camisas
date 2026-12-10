# ADR-003: Arquitectura Híbrida (Serverless en Vercel, RPC Transaccional y Caché PWA)

* **Estado:** Aceptado
* **Fecha:** 2026-12-10
* **Contexto del Proyecto:** Estampa HN (`tienda-camisas`)

## Contexto y Problema

El storefront funciona principalmente como una aplicación web estática (HTML, CSS y JavaScript modular) respaldada por Supabase, pero requiere resolver tres necesidades críticas sin introducir la complejidad operativa de un servidor monolítico tradicional:

1. **Verificación y resguardo del lado del servidor:** Exponer endpoints ligeros para monitoreo de salud (`api/health.js`) y validación administrativa (`api/admin-guard.js`) sin filtrar secretos en el cliente.
2. **Integridad transaccional en el checkout:** Evitar condiciones de carrera, sobreventa de inventario o manipulación de precios en el navegador al confirmar pedidos.
3. **Disponibilidad offline y rendimiento de carga:** Garantizar que los módulos estáticos y vistas principales sigan accesibles ante intermitencias de red mediante capacidades PWA.

## Decisión

Adoptar una **arquitectura híbrida de tres capas ligeras**:

1. **Funciones Serverless en Vercel (`api/`):**
   * Utilizar funciones sin servidor bajo `api/` (`api/health.js` y `api/admin-guard.js`), enrutadas mediante `vercel.json`, para ejecutar lógica aislada bajo demanda con escalado automático y cero mantenimiento de infraestructura.
2. **Lógica transaccional delegada a PostgreSQL RPC (`crear_pedido_seguro`):**
   * Centralizar la creación de órdenes, validación de stock y cálculo definitivo en el procedimiento almacenado `crear_pedido_seguro` (`sql/03_checkout_rpc.sql`), invocado desde `pedidosRepo` en `js/supabase.js`.
3. **Estrategia de Caché Versionada en Service Worker (`sw.js`):**
   * Mantener un precaché explícito de los activos críticos y módulos JS (`perfiles.js`, `precios.js`, `carrito.js`, `catalogo.js`, `admin.js`, `supabase.js`, `app.js`) bajo el identificador de versión `estampa-hn-v2`, invalidando cachés obsoletos en el evento `activate` y operando con prioridad de red y respaldo offline.

## Alternativas Consideradas

* **Backend dedicado (Node.js/Express en contenedor permanente):** Descartado para el despliegue principal por incrementar costos fijos y tiempo de configuración frente a la carga intermitente de una tienda en etapa inicial.
* **Validación de stock y creación de pedidos exclusivamente desde el cliente:** Descartado por riesgo de inconsistencia ante compras concurrentes y exposición de reglas críticas de negocio.
* **Cache-First estricto para todo el tráfico:** Descartado porque puede servir versiones desactualizadas del catálogo o del estado de sesión tras un despliegue.

## Consecuencias

### Positivas
* **Atomicidad garantizada:** Toda orden se confirma o revierte en una única transacción ACID dentro de PostgreSQL.
* **Separación clara de responsabilidades:** El frontend gestiona UI y estado local; `api/` resuelve verificaciones ligeras en el borde; Supabase gestiona datos, RLS y transacciones.
* **Carga rápida y resiliencia:** El Service Worker (`estampa-hn-v2`) reduce la latencia de recursos estáticos y habilita navegación básica sin conexión.

### Trade-offs y Mitigaciones
* **Cold starts en Vercel Functions:** Las funciones en `api/` pueden experimentar latencia inicial tras periodos de inactividad; se mitiga manteniendo las dependencias mínimas en Node.js puro.
* **Invalidación manual de caché:** Cada incorporación o renombrado de módulos requiere incrementar la versión en `sw.js` (`estampa-hn-v2` → `v3`), regla documentada en el flujo de Pull Requests.

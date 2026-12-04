# ADR-001: Persistencia de datos

## Contexto

La aplicación necesita persistencia compartida para que catálogo y datos comerciales no dependan del navegador de una sola persona. También debe conservar una experiencia local cuando la conexión remota no está disponible. Actualmente, Supabase se integra con el catálogo, mientras que parte del estado y el checkout permanecen en `localStorage`.

## Decision

Usar Supabase PostgreSQL como fuente principal con respaldo hibrido en localStorage.

## Consecuencias

- Los datos compartidos y autoritativos deben guardarse y validarse en PostgreSQL.
- `localStorage` puede conservar estado de interfaz y servir como respaldo temporal; no debe considerarse una autoridad para precios, stock, pedidos o pagos.
- Las operaciones comerciales deben validarse en el servidor y ser consistentes con RLS y transacciones de base de datos.
- La sincronización debe resolver conflictos y comunicar fallos sin presentar datos locales como confirmados remotamente.
- El checkout y los pedidos todavía usan estado local; completar esta decisión requiere implementar y probar su persistencia remota antes de tratarla como funcionalidad disponible.

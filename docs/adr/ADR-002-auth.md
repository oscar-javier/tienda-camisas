# ADR-002: Autenticación y control de acceso

## Contexto

La aplicación tiene los roles cliente, tester y admin. Las rutas y funciones de interfaz deben adaptarse al rol, pero las comprobaciones ejecutadas en el navegador pueden manipularse y no protegen por sí mismas los datos remotos. Supabase proporciona identidad autenticada y PostgreSQL permite aplicar autorización mediante políticas RLS.

## Decision

El control de acceso se basa en Supabase Auth para autenticar usuarios, `public.profiles` para asociar el rol (`cliente`, `tester` o `admin`) y políticas RLS para autorizar el acceso a los datos. `js/perfiles.js` aplica guardias de rutas en la interfaz como control de navegación y experiencia de usuario; la autorización efectiva de operaciones remotas corresponde a RLS.

## Consecuencias

- Cada usuario debe autenticarse con Supabase Auth y tener un perfil asociado cuyo rol se administre de forma controlada.
- Las políticas RLS deben verificar la identidad y el rol en cada operación protegida; ocultar botones o bloquear rutas en JavaScript no sustituye esas políticas.
- El rol `tester` habilita los flujos de QA previstos, pero no debe implicar privilegios administrativos sobre datos de producción.
- Las sesiones o roles guardados en `localStorage` no se consideran prueba de identidad ni autorización para acciones remotas.
- Las credenciales de demostración y los puentes de QA deben mantenerse fuera de los despliegues de producción.
- La implementación y las políticas deben probarse por rol, incluyendo accesos denegados, en una instancia Supabase de prueba.

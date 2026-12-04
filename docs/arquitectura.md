# Arquitectura del Sistema — Estampa HN

## Diagrama de Contexto (C4)

```mermaid
C4Context
  title Diagrama de Contexto del Sistema - Estampa HN

  Person(cliente, "Cliente", "Explora el catálogo, personaliza camisas, gestiona su carrito y realiza pedidos.")
  Person(admin, "Administrador", "Gestiona productos, precios, stock e imágenes desde #admin.")
  Person(tester, "Tester QA", "Ejecuta la suite de pruebas automatizadas y valida flujos desde #tester.")

  System(webapp, "Estampa HN Web App", "Aplicación web en HTML5, CSS3 y JavaScript, desplegada en Vercel.")

  System_Ext(supabase, "Supabase Cloud", "Provee Auth, PostgreSQL con RLS y Storage para imágenes.")
  System_Ext(github, "GitHub Actions CI", "Ejecuta validación de sintaxis, pruebas unitarias con node:test y pruebas E2E con Playwright.")

  Rel(cliente, webapp, "Navega, personaliza y realiza pedidos usando", "HTTPS")
  Rel(admin, webapp, "Gestiona el catálogo usando", "HTTPS")
  Rel(tester, webapp, "Ejecuta pruebas QA usando", "HTTPS")
  Rel(webapp, supabase, "Autentica usuarios, consulta y sincroniza productos, y sube imágenes mediante", "HTTPS / REST")
  Rel(github, webapp, "Valida el código y los flujos antes de integrar cambios")
```

## Flujo de Contenedores y Módulos

```mermaid
flowchart TD
  Browser["Navegador web - Estampa HN"]
  AppJS["js/app.js - Estado, catálogo, carrito, vistas y checkout"]
  PreciosJS["js/precios.js - Reglas y cálculo de precios"]
  PerfilesJS["js/perfiles.js - Perfiles, permisos y guardias de rutas"]
  SupaJS["js/supabase.js - Adaptador para Auth, productos y Storage"]
  LocalStore[("localStorage - Persistencia local y respaldo")]
  SupaAuth[("Supabase Auth")]
  SupaDB[("Supabase PostgreSQL con RLS")]
  SupaBucket[("Supabase Storage - bucket productos")]

  Browser --> AppJS
  AppJS --> PreciosJS
  AppJS --> PerfilesJS
  AppJS --> SupaJS
  AppJS <--> LocalStore
  SupaJS --> SupaAuth
  SupaJS <--> SupaDB
  SupaJS --> SupaBucket
```

## Estado actual y alcance

El catálogo de productos y las operaciones de autenticación y almacenamiento de imágenes se integran con Supabase. El estado local y el checkout todavía dependen del navegador; por tanto, el diagrama representa los componentes y la dirección arquitectónica, no implica que pedidos y pagos ya estén persistidos o procesados en el servidor.

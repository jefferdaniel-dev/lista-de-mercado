# Backlog

Estados: `pending` · `in_progress` · `blocked` · `done` · `descartada`
Responsable: **usuario** (requiere su cuenta o datos privados) · **agente** (vía `/hiruzen`).

**Siguiente: ninguna.** Fase 2 (Firebase) por definir con el usuario.

## Fase 1 — MVP local (localStorage)

### T2.1 · Lista personal fuera del repo — `done`
Criterio de aceptación:
- El contenido actual de `src/data/seed-items.json` se mueve a `private/mi-lista.json`; `private/` en `.gitignore`.
- `src/data/seed-items.json` queda `[]`; las pruebas de storage se ajustan (sin datos → `[]`, `parseItems(seed)` válido) y pasan.
- `git status` no muestra `private/`.

### P1 · Repo en GitHub + Vercel — `done`
- Usuario: creó el repo público https://github.com/jefferdaniel-dev/lista-de-mercado.
- Agente: commit inicial y push a `main` (con aprobación del usuario).
- Usuario: en vercel.com (Hobby) → Add New Project → importar el repo → Deploy. Hecho el 2026-12-08: https://lista-de-mercado-cyan.vercel.app

### T1 · Base Next.js + tema Tokyo Night + Vitest — `done`
Criterio de aceptación:
- Proyecto Next.js (App Router, TypeScript, Tailwind, ESLint, carpeta `src/`, alias `@/*`) en la raíz del repo, sin borrar `CLAUDE.md`, `.claude/` ni `brain/`.
- `src/app/globals.css` define la paleta Tokyo Night (D7) como variables CSS y tokens de Tailwind; `layout.tsx` con `lang="es"`, título "Lista del mercado" y fondo/texto del tema.
- Vitest + Testing Library + jsdom configurados; `npm test` corre `vitest run`. Una prueba mínima de la página pasa.
- `npm run build` y `npm run lint` pasan. `.gitignore` ignora `.env*` salvo `.env.example`.

### T2 · Modelo, almacenamiento y filtros — `done`
Criterio de aceptación:
- `src/lib/types.ts` con el modelo de D5 y las listas cerradas de categorías y frecuencias.
- `src/lib/storage.ts`: cargar/guardar productos, filtros y vista en `localStorage`; JSON corrupto o con forma inválida devuelve los valores por defecto sin lanzar (D4). Sin datos guardados, carga `src/data/seed-items.json` (D6).
- `src/lib/filters.ts`: función pura que aplica búsqueda (sin distinguir mayúsculas ni tildes), ocultar comprados, categoría y frecuencia; filtros por defecto = todo visible.
- Sin pérdida de datos (D4): formato versionado `{ version: 1, items }`; datos guardados nunca se reemplazan por el seed; items inválidos se descartan uno a uno conservando los válidos, y el texto original se respalda en `lista-mercado:items-backup:<ISO>` (últimos 5). `loadItems` devuelve `{ items, canSave }`. `parseItems` estricto (para Cargar JSON) exportado.
- Pruebas unitarias de storage y filtros pasan, incluida la de recarga: guardar, volver a cargar y obtener los mismos items.

### T3 · Interfaz: tabla, tarjetas, filtros y edición — `done`
Se dividió en T3a (lógica: modelo v2, migración, cálculo) y T3b (interfaz); ambas `done`.
Criterio de aceptación:
- Modelo v2 (D10): `amount`, `unit`, `note`, `price`, `priceMode`, `discount` en `types.ts`; migración v1→v2 en `storage.ts` con pruebas (cantidades de ejemplo de D10 y textos que no se entienden); cálculo de total por item y resumen Gastado / Por comprar / Total lista en una función pura con pruebas.
- Vista de detalle (D11) para editar precio, peso y descuento rápido; el resumen se actualiza al instante al marcar o cambiar un precio.
- Selector de vista Tabla / Tarjetas. Tabla con columnas Producto (emoji + nombre que abre el detalle), Comprado (checkbox), Cantidad, Precio (total y precio unitario/descuento), Frecuencia, Categoría y acciones; tarjetas más grandes con los mismos datos, sin títulos de grupo: el círculo ✓ marca o desmarca y tocar la tarjeta abre el detalle (D11). Vista "modo compra" en móvil (filas grandes, mismo patrón).
- Frecuencia y categoría como etiquetas de color del tema (como en Notion).
- Barra de filtros: búsqueda, "Ocultar comprados", categoría, frecuencia y botón "Restablecer filtros". Contador de productos visibles / total.
- Marcar o desmarcar "Comprado" se refleja al instante en ambas vistas y respeta los filtros (con "Ocultar comprados" el producto desaparece). Persiste al recargar.
- Agregar, editar y eliminar productos (eliminar pide confirmación).
- Al montar, la app lee lo guardado antes de escribir nada (prueba: con datos guardados, montar la app no los reemplaza por el seed). Pide `navigator.storage.persist()` si existe. Si `loadItems` devuelve `canSave: false`, no guarda y muestra un aviso que invita a descargar el JSON (D4).
- Botón "Descargar JSON" que baja la lista actual (con los cambios del usuario) como `lista-del-mercado-AAAA-MM-DD.json`, con el mismo formato de `src/data/seed-items.json` (D9).
- Botón "Cargar JSON": elige un archivo, lo valida con la misma validación de `storage.ts` y, tras confirmar, reemplaza la lista. El archivo puede ser v1 o v2 (se migra igual que lo guardado). Si el archivo es inválido o pesa más de `MAX_IMPORT_BYTES` muestra un error y la lista no cambia; antes de reemplazar respalda la lista actual y, si el archivo trae 0 productos, lo advierte en la confirmación (D9).
- Responsive: a 375 px la tabla se desplaza en horizontal y las tarjetas van en una columna; en escritorio, cuadrícula.
- Ajustes en `storage.ts` (observaciones de FURY en T2): `saveItems` devuelve `boolean` y la UI avisa si no se pudo guardar; claves de backup con sufijo que no es fecha ISO se ignoran al ordenar/podar; `id` con tope de 200 caracteres.
- Observaciones de FURY en T3a: `itemTotal` devuelve `null` si el subtotal o el descuento no son finitos; en un arreglo plano, un objeto con campos v2 (`amount`) nunca se interpreta como v1; el formulario valida con los mismos límites de `toItem`.
- Pruebas con Testing Library de: ocultar comprado al marcarlo, restablecer filtros, cambio de vista, agregar producto, descargar JSON, cargar JSON válido e inválido. `npm run build` pasa.

### T4 · Menú de dos semanas — `done`
Criterio de aceptación (D13):
- Navegación "Mercado / Menú" en ambas páginas; `/menu` muestra Semana 1 · Mercado grande y Semana 2 · Mercado pequeño, sin fechas.
- Cada semana: 7 días × 5 comidas; cada comida con plato de adultos y plato del bebé opcional; comida vacía se ve como "sin planear".
- Tocar una comida permite escribir o borrar los dos platos; el cambio se ve al instante y persiste al recargar.
- Datos del menú en `storage.ts` con versión propia (`lista-mercado:menu`), validación estricta, topes de tamaño y sin pérdida (mismas reglas de D4); la lista de productos no cambia.
- Escritorio (desde md): cuadrícula opción A; móvil: opción C (día por día). Editor de comida como diálogo accesible, igual que el detalle de producto. Responsive a 375 px sin desborde horizontal de la página.
- Pruebas con Testing Library: navegar entre páginas, editar una comida y verla tras recargar, cambiar de semana. `npm run build` pasa.

## Fase 2 — Firebase (pendiente de definir con el usuario)
- Login (Firebase Auth) y lista por usuario en Firestore; reglas que impidan leer listas ajenas.

## Fase 3 — IA y precios (pendiente de definir con el usuario)
- Agente con LangGraph y scraping de Olímpica, Carulla, Jumbo y S Mercado para comparar precios.

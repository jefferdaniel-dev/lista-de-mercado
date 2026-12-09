# Backlog

Estados: `pending` · `in_progress` · `blocked` · `done` · `descartada`
Responsable: **usuario** (requiere su cuenta o datos privados) · **agente** (vía `/hiruzen`).

**Siguiente: T7.** Fase 2 (Firebase) por definir con el usuario.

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

### T5 · Menú en Descargar/Cargar JSON — `done`
Pedido del usuario (2026-12-08): el menú solo vive en el navegador y no se puede respaldar ni pasar a otro dispositivo.
Criterio de aceptación:
- "Descargar JSON" (página Mercado) baja un solo archivo con la lista y el menú: `{ version: 2, items, menu: { version: 1, weeks } }`. El nombre del archivo no cambia.
- "Cargar JSON" acepta ese archivo y reemplaza lista y menú tras confirmar; la confirmación dice que también se reemplaza el menú cuando el archivo lo trae.
- Archivos sin `menu` (los v1 y v2 que ya existen, incluido el de la lista personal) se siguen cargando igual y el menú actual no cambia.
- Un `menu` inválido en el archivo: error y nada cambia (ni lista ni menú). Validación con las mismas reglas de `loadMenu` (forma exacta 2×7×5, platos ≤ 200 caracteres, objetos reconstruidos).
- Antes de reemplazar el menú se respalda el actual (como con la lista, D4).
- Pruebas con Testing Library: descargar incluye el menú; cargar con menú lo reemplaza; cargar sin menú lo conserva; menú inválido no cambia nada. Pruebas de storage del nuevo parser. `npm run build` pasa.

### T6 · Pie de autoría, menú sin tipo de mercado y frecuencia múltiple — `done`
Pedido del usuario (2026-12-08). Criterio de aceptación:
- **Pie de página** en Mercado y Menú (componente compartido, desde `layout.tsx`): "© 2026 jefferdaniel-dev · Licencia MIT"; "jefferdaniel-dev" enlaza a https://github.com/jefferdaniel-dev y "Licencia MIT" al archivo LICENSE del repo (https://github.com/jefferdaniel-dev/lista-de-mercado/blob/main/LICENSE). Enlaces externos con `rel="noopener noreferrer"`. Archivo `LICENSE` (MIT, "Copyright (c) 2026 jefferdaniel-dev") en la raíz y sección "Licencia" al final del README.
- **Menú sin tipo de mercado:** se quita todo texto "Mercado grande" / "Mercado pequeño" de la UI del menú (botones de semana → solo "Semana 1" / "Semana 2", título del día, subtítulo del editor) y se quita la franja "Se compran los productos…". Lo demás queda igual.
- **Frecuencia de selección múltiple en los filtros:** el filtro de frecuencia pasa a un grupo de opciones (Semanal, Quincenal, Ocasional) donde se pueden marcar varias; sin ninguna marcada se ven todas. "Restablecer filtros" las desmarca. `Filters.frequency` pasa a `Frequency[]`; `filterItems` muestra los productos cuya frecuencia esté en la selección. Los filtros guardados con el formato anterior (texto) se convierten al cargar ("" → [], "Semanal" → ["Semanal"]); valores inválidos se descartan. Controles accesibles (casillas con label o botones con aria-pressed, ≥ 40 px) y compactos en móvil.
- Pruebas: pie visible con sus enlaces en ambas páginas; el menú no muestra "Mercado grande" ni la franja; marcar Semanal y Quincenal deja ver ambos y oculta Ocasional; restablecer las desmarca; filtros guardados en formato anterior se convierten. `npm run build` pasa.

### T7 · Historial de compras — `pending` (planeada, sin construir)
Pedido del usuario (2026-12-08): guardar lo que se compró cada día con su precio, para ver después la variación de precios.
Idea a confirmar con el usuario antes de escribir el criterio:
- Botón "Guardar compra de hoy" (página Mercado) que toma los productos marcados como comprados y guarda un registro: `{ date: "AAAA-MM-DD", items: [{ id, name, category, amount, unit, price, priceMode, discount, total }], spent }`.
- Los registros se acumulan en `storage.ts` con su propia clave y versión (`lista-mercado:history`), sin pérdida (D4); si ya hay un registro de esa fecha, preguntar si se reemplaza o se agrega.
- "Descargar historial" baja un JSON con todos los registros (y se incluye en el respaldo general de D14).
- Comparación simple, más adelante: por producto, precio de la última compra vs. la anterior.
- Respuestas del usuario (2026-12-08):
  - Guardar no desmarca nada por sí solo; los comprados se desmarcan solo cuando el usuario lo pide con un botón (o se le pregunta después de guardar/descargar). Pendiente: elegir entre botón aparte o pregunta tras guardar.
  - No se guarda el tipo de mercado.
  - Los registros del historial se pueden borrar (con confirmación y respaldo antes, D4). Editar no se pidió.
- Después (Fase 3): página o pestaña de estadísticas con gráficas de variación de precio y análisis con IA, usando este historial.

### T8 · Desmarcar todos los comprados — `done`
Pedido del usuario (2026-12-08): un botón para desmarcar todos los productos y no hacerlo uno a uno.
Criterio de aceptación:
- Se quita el botón "Restablecer filtros" (D17). En su lugar de la grilla de filtros va "Desmarcar todos": siempre visible, deshabilitado si no hay comprados.
- Afecta a todos los productos comprados de la lista, aunque los filtros los oculten.
- Pide confirmación con el conteo: "¿Desmarcar 12 productos comprados?" (singular: "¿Desmarcar 1 producto comprado?"). Si se cancela, no cambia nada.
- Al aceptar, `bought` pasa a `false` en todos; precios, cantidades y demás datos quedan iguales. Se guarda como cualquier otro cambio (persiste al recargar) y el resumen de gasto se actualiza al instante.
- Sirve también para T7: después de guardar la compra, el usuario desmarca con este botón.
- Pruebas: con 2 comprados (uno oculto por filtro) y confirmación aceptada, ambos quedan sin marcar y se conservan sus precios; al cancelar no cambia nada; sin comprados el botón está deshabilitado; ya no existe "Restablecer filtros". `npm run build` pasa.

### T9 · Historial de precio en el detalle del producto — `pending` (planeada; depende de T7)
Pedido del usuario (2026-12-08): al abrir un producto, ver sus últimas compras y el precio más bajo y más alto, si hay historial.
Idea (sin construir):
- Sección "Historial de precio" en el detalle, solo si el producto tiene al menos 1 registro en el historial de T7; con 1 registro muestra solo la última compra.
- Se compara el **precio unitario efectivo** (por kg o por unidad, ya con descuento), no el total, para que 2 kg y 1 kg sean comparables. Registros con otra unidad no se mezclan.
- Muestra: últimas 3–5 compras (fecha y precio unitario), mínimo y máximo con su fecha, promedio, y el precio actual frente al promedio ("8 % más caro que tu promedio").
- Con 3 o más registros: tendencia simple (sube / baja / estable, con umbral de ±5 %) y mini gráfica de línea. Usa la mediana si hay valores atípicos.
- El producto se identifica por `id` (estable); si se renombra, el historial sigue.
- Cálculos en una función pura de `src/lib` con pruebas; sin dependencias nuevas.

### T10 · Emoji sugerido según el nombre — `done`
Pedido del usuario (2026-12-08): al crear un producto, que el emoji por defecto no estorbe y que se sugieran emojis según el nombre.
Idea (sin construir):
- En producto nuevo el campo Emoji arranca vacío y muestra 🛒 como marcador tenue (placeholder); si se deja vacío se guarda 🛒, como hoy.
- Mientras se escribe el nombre, aparecen 1–4 sugerencias tocables bajo el campo ("banano" → 🍌). Tocar una la pone en el campo.
- Diccionario local de palabras del mercado (frutas, verduras, carnes, nevera, abarrotes, aseo) en `src/lib`; coincidencia sin tildes, mayúsculas ni plural (banano/bananos/Banano).
- Sin API ni dependencias nuevas. Pruebas: "Bananos" sugiere 🍌; nombre sin coincidencia no muestra sugerencias; tocar la sugerencia la deja en el campo.
- Respuestas del usuario (2026-12-08): se sugieren emojis (el exacto y los parecidos), no productos de la lista; nada se pone solo: el usuario toca la sugerencia, y si el campo queda vacío al guardar se usa 🛒.
Criterio de aceptación:
- Producto nuevo: el campo Emoji arranca vacío con placeholder 🛒 (tenue). Al guardar vacío se guarda 🛒. Producto existente: el campo muestra su emoji como hoy.
- Bajo el campo Emoji, mientras el nombre coincide con el diccionario, aparecen hasta 4 botones de sugerencia (el exacto primero, luego parecidos), cada uno con `aria-label` "Usar emoji <emoji>" y al menos 40 px. Tocar uno lo pone en el campo; nada se pone solo.
- Diccionario en `src/lib/emoji.ts` (función pura `suggestEmojis(name): string[]`), con productos comunes del mercado colombiano por categoría (frutas, verduras, carnes, nevera, abarrotes, aseo, bebé). Coincidencia sin tildes, sin mayúsculas y con singular/plural ("banano", "Bananos", "BANANO" → 🍌 primero). Sin dependencias ni API.
- Pruebas: `suggestEmojis` (exacto primero, plural, tildes, sin coincidencia → []); en el detalle: nuevo arranca vacío y guarda 🛒 si se deja vacío; escribir "Bananos" muestra la sugerencia 🍌 y tocarla la deja en el campo; no se pone sola. `npm run build` pasa.

### T11 · Paquete A de UX: que no se pierda lo que haces — `done`
Origen: auditoría UX/UI del 2026-12-08; el usuario eligió el paquete A.
Criterio de aceptación:
- **Deshacer al marcar oculto:** si "Ocultar comprados" está activo y se marca un producto (en cualquier vista), aparece un aviso abajo "<Nombre> marcado" con botón "Deshacer" (`role="status"`, botón ≥40 px). Dura ~5 s o hasta la siguiente acción; "Deshacer" lo desmarca. Sin el filtro activo no aparece aviso (el producto sigue a la vista).
- **Deshacer al borrar una comida:** "Borrar esta comida" sigue borrando al instante, pero muestra el aviso "Comida borrada" con "Deshacer", que la restaura tal cual (adultos y bebé).
- Un solo componente de aviso compartido por ambas páginas; sin dependencias. Las confirmaciones existentes (eliminar producto, desmarcar todos, cargar JSON) no cambian.
- **Descartar cambios en el detalle:** si el formulario del producto cambió y se cierra con Escape, la flecha de volver o tocando el fondo, se pregunta "¿Descartar los cambios?"; al cancelar, el detalle sigue abierto con lo escrito. Sin cambios, cierra sin preguntar. Guardar no pregunta.
- **Plato del bebé:** en el editor de comida, marcar "El bebé come lo mismo" y luego desmarcarlo devuelve el plato del bebé que estaba escrito antes.
- Pruebas (Testing Library, sin setTimeout como espera; usar timers falsos de Vitest para la duración): aviso y deshacer al marcar con el filtro; sin aviso sin filtro; deshacer al borrar comida; descartar pregunta solo con cambios y cancelar conserva lo escrito; el plato del bebé vuelve. `npm run build` pasa.

## Fase 2 — Firebase (pendiente de definir con el usuario)
- Login (Firebase Auth) y lista por usuario en Firestore; reglas que impidan leer listas ajenas.

## Fase 3 — IA y precios (pendiente de definir con el usuario)
- Página de estadísticas: variación de precios por producto y gasto por compra, a partir del historial de T7.
- Agente con LangGraph y scraping de Olímpica, Carulla, Jumbo y S Mercado para comparar precios.

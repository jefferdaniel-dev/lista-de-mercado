# Backlog

Estados: `pending` · `in_progress` · `blocked` · `done` · `descartada`
Responsable: **usuario** (requiere su cuenta o datos privados) · **agente** (vía `/hiruzen`).

**Siguiente:** que el usuario revise y fusione el PR #6 (T30). Después T27 (configuración del hogar) y Firebase (T21 a T24).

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

### T7 · Historial de compras — `done`
Criterio de aceptación (respuestas del usuario del 2026-12-08):
- Botón "Guardar compra de hoy" en Mercado; deshabilitado si no hay comprados. Guarda `{ id, date: "AAAA-MM-DD", items: [{ id, name, emoji, category, amount, unit, price, priceMode, discount, total }], spent }` con los productos marcados como comprados.
- Si ya hay una compra con la fecha de hoy, pregunta "Ya guardaste una compra hoy. ¿Reemplazarla o agregar otra?" con las opciones Reemplazar / Agregar otra / Cancelar.
- Tras guardar, pregunta "Compra guardada. ¿Desmarcar los N comprados para el próximo mercado?"; Sí desmarca todos (como D17, sin otra confirmación), No los deja.
- Página nueva `/historial` y tercera pestaña "Historial" en la navegación: lista de compras de la más reciente a la más antigua (fecha, número de productos, gasto); cada una se despliega con sus productos y precios. Estado vacío explicando cómo guardar una compra.
- Borrar una compra: confirmación "¿Borrar la compra del <fecha>?" y respaldo previo (D4). "Descargar historial" baja un JSON con todas.
- Persistencia en `storage.ts`: clave `lista-mercado:history` con versión, validación de forma (registros inválidos se descartan sin romper) y respaldo antes de sobrescribir datos dañados. El respaldo general de "Descargar JSON"/"Cargar JSON" incluye el historial como campo opcional (D14), compatible con archivos sin historial.
- Sin dependencias nuevas. Pruebas: guardar, mismo día (reemplazar/agregar/cancelar), desmarcar tras guardar (sí/no), lista y detalle en /historial, borrar con confirmación, descargar historial, datos dañados, JSON general con y sin historial. `npm run build` pasa.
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

### T9 · Historial de precio en el detalle del producto — `done`
Pedido del usuario (2026-12-08): al abrir un producto, ver sus últimas compras y el precio más bajo y más alto, si hay historial. El usuario eligió la versión completa con mini gráfica.
Criterio de aceptación:
- En el detalle de un producto existente, sección "Historial de precio" solo si el producto (por `id`, así sigue aunque se renombre) aparece en al menos una compra guardada con `total` no nulo y la misma unidad que tiene hoy. Registros con otra unidad o sin precio no se mezclan ni se cuentan.
- Se compara el precio unitario efectivo: `total / amount` (por kg, por und, etc., ya con descuento), mostrado como "$ X / kg".
- Con 1 registro: solo "Última compra: <fecha> · $ X / <unidad>".
- Con 2 o más: últimas 5 compras (fecha y precio unitario, más reciente primero), mínimo y máximo con su fecha, promedio; y si el producto tiene precio hoy, "N % más caro/barato que tu promedio" (o "igual a tu promedio" dentro de ±1 %).
- Con 3 o más: tendencia "Sube / Baja / Estable" comparando la mediana de la mitad reciente con la de la mitad antigua (umbral ±5 %), y una mini gráfica de línea SVG (sin dependencias) con texto alternativo que resume mínimo, máximo y tendencia.
- Dos compras del mismo producto el mismo día cuentan como registros separados.
- Cálculos en una función pura en `src/lib/` (p. ej. `priceHistory.ts`) con pruebas: sin historial, otra unidad, sin precio, 1, 2 y 3+ registros, tendencia con umbral, comparación con el precio actual. Pruebas de la sección en el detalle por rol/texto. Tokens del tema; legible a 375 px. `npm run build` pasa.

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

### T12 · Paquete C de UX: pulido — `done`
Origen: auditoría de INO del 2026-12-08; el usuario eligió los paquetes B y C.
Criterio de aceptación:
- **Contraste:** el texto "+ Planear" del menú y el borde del círculo ✓ sin marcar usan `fg-dark` (≥4,5:1 sobre el fondo); los bordes de campos de formulario usan `comment` (≥3:1) en lugar de `terminal-black`. Solo tokens existentes.
- **Errores junto al campo:** en el detalle del producto, cada error de validación se muestra debajo del campo que lo causa, el campo recibe `aria-invalid="true"` y `aria-describedby` al mensaje, y al intentar guardar el foco va al primer campo con error.
- **Menú abre en hoy:** en móvil, `/menu` abre en el día de la semana actual (lunes a domingo según el reloj del dispositivo) y en la última semana elegida, que se recuerda en `localStorage` (clave propia en `storage.ts`, valor inválido → Semana 1).
- **Señal al descargar:** tras "Descargar JSON" aparece el mensaje de estado "Respaldo descargado: N productos y menú" con el mismo estilo que el de la carga.
- Pruebas para cada punto (contraste por clases de token donde no se pueda medir). `npm run build` pasa.

### T13 · Paquete B de UX: la lista a la vista en el celular (diseño B1) — `done`
Origen: auditoría de INO; el usuario eligió la versión B1 del canvas (artboard `MobileB1`). Solo cambia por debajo de 640 px (`sm`); el escritorio queda igual.
Criterio de aceptación:
- Encabezado compacto: título "Lista del mercado" y debajo una sola línea "$ X gastado · $ Y falta · N/M"; a la derecha un botón "⋯" (`aria-label="Más acciones"`, `aria-expanded`) que abre un menú con Guardar compra de hoy, Descargar JSON, Cargar JSON y Desmarcar todos (mismas confirmaciones que hoy). El menú se cierra con Escape, al tocar fuera o al elegir una opción.
- Fila con el buscador y un botón "Filtros · N" (N = filtros activos: categoría, cada frecuencia marcada y Ocultar comprados; la búsqueda no cuenta). Abre un panel desde abajo (`role="dialog"`, título "Filtros y vista", foco atrapado, Escape y "Listo" lo cierran y devuelven el foco) con Categoría, Frecuencia, Ocultar comprados y el selector de vista. Los cambios se aplican al instante, como hoy.
- Las tarjetas de resumen grandes y la fila de filtros completa no se muestran en móvil; el primer producto queda visible sin desplazarse a 375×812 con la lista de ejemplo.
- Botón flotante "+ Agregar" abajo a la derecha (≥44 px), que no tape el aviso de Deshacer (T11) ni el último producto (espacio al final de la lista).
- Desde 640 px todo se ve como hoy. Tokens del tema, foco visible, áreas táctiles ≥40 px.
- Pruebas: el menú ⋯ abre/cierra y sus acciones funcionan; el contador de filtros; el panel aplica filtros, atrapa el foco y lo devuelve; el botón flotante abre el alta. `npm run build` pasa.

### T14 · Correcciones de la validación final (INO + JIRAIYA) — `done`
Origen: QA de JIRAIYA y auditoría de INO tras T7/T12/T13 (2026-12-08).
Criterio de aceptación:
- Pestañas: Mercado y Menú escuchan el evento `storage`; cuando otra pestaña guarda la lista, los filtros/vista o el menú, la pestaña abierta recarga ese estado desde `storage.ts` antes de su siguiente cambio, sin escribir nada al recibirlo. Marcar en una pestaña vieja ya no borra lo marcado en otra (D4).
- Menú ⋯ (móvil): tocar fuera solo cierra el menú; el toque no marca, no abre el detalle ni activa nada de lo que está debajo (capa transparente bajo el menú, como el panel de filtros).
- Diálogo de mismo día: "Agregar otra" es el botón principal y "Reemplazar" secundario. El texto dice qué se reemplaza: con una compra hoy, "La compra de hoy (N productos, $ X) se reemplazará por esta."; con varias, "Las K compras de hoy se reemplazarán por esta.". El foco inicial sigue en Cancelar.
- Historial: el `aria-label` de Borrar y la confirmación incluyen productos y gasto: "¿Borrar la compra del <fecha> (N productos, $ X)?". "Descargar historial" relee lo guardado (`loadHistory`) en vez del estado de la página.
- Contraste: los bordes que hoy usan `border-comment` (campos, botones secundarios, Filtros, ⋯, segmentos, casillas) y el placeholder del buscador llegan a ≥3:1 sobre `bg` y `bg-dark` usando tokens del tema (p. ej. `fg-dark` con opacidad); sin hex sueltos. Se actualizan las pruebas de borde de T12.
- Pruebas: evento `storage` recarga lista/menú sin escribir; marcar tras un cambio externo conserva ambos cambios; toque fuera del ⋯ no activa lo de debajo; textos del diálogo con 1 y con varias compras; orden de botones; etiqueta y confirmación de Borrar; descarga relee lo guardado. `npm run build` pasa.

### T15 · Pausar productos sin borrarlos — `done`
Pedido del usuario (2026-12-08): poder deshabilitar un producto que no se va a comprar por un tiempo, sin eliminarlo y sin que haga ruido. Eligió: sección plegada al final y el interruptor solo en el detalle.
Criterio de aceptación:
- Campo nuevo `paused: boolean` en `Item`. Sube `ITEMS_VERSION` a 3 y migra v2 (y v1) con `paused: false`, con prueba, respaldo y sin perder datos (D4). El JSON exportado lo incluye; importar archivos v1/v2 sigue funcionando.
- En el detalle, interruptor "No lo compro por ahora" (`role="switch"` o casilla con label). Pausar un producto comprado lo desmarca.
- Los pausados no aparecen en la lista principal: van a una sección plegada "Pausados (N)" al final (botón con `aria-expanded`), atenuados, en la vista actual (tabla, tarjetas o modo compra). Tocar uno abre su detalle para reactivarlo.
- No suman a gastado/falta/total ni al N/M, no cuentan para "Desmarcar todos" ni para "Guardar compra de hoy", y no se pueden marcar como comprados mientras estén pausados.
- Los filtros (búsqueda, categoría, frecuencia) también se aplican a la sección de pausados; "Ocultar comprados" no la afecta. Sin pausados no se muestra la sección.
- Pruebas: migración v2→v3, pausar/reactivar desde el detalle, sección plegada, exclusión de totales y de Guardar compra, filtros sobre pausados. `npm run build` pasa.

### T16 · Pausa: datos coherentes entre pestañas y al reactivar — `done`
Origen: QA de JIRAIYA sobre T15 (2026-12-08); el usuario pidió corregir antes de publicar.
Criterio de aceptación:
- Si otra pestaña pausa o reactiva un producto mientras su detalle está abierto aquí, Guardar sin tocar el interruptor conserva el `paused` actual (misma regla que `bought` en T14). Si el usuario tocó el interruptor, gana su valor.
- Un producto nunca queda pausado y comprado a la vez: `toItem` normaliza `paused: true` a `bought: false` al cargar o importar (con prueba de que no se pierde ningún otro campo), y reactivar un pausado lo deja desmarcado.
- Pruebas: pausa hecha en otra pestaña con el detalle abierto sobrevive a Guardar; tocar el interruptor gana; v3 con `paused:true, bought:true` carga desmarcado; reactivar deja `bought:false`. `npm run build` pasa.

### T17 · Dos modos de vista: Lista y Modo compra — `done`
Pedido del usuario (2026-12-08): revisar si sobran vistas desde la experiencia de usuario. Eligió unir Tabla y Tarjetas en "Lista" y dejar "Modo compra".
Criterio de aceptación:
- El selector de vista ofrece solo "Lista" y "Modo compra" (escritorio en la fila de filtros; móvil en el panel "Filtros y vista").
- "Lista" muestra la tabla desde 640 px y las tarjetas por debajo, solo con CSS (sin `matchMedia` ni diferencia de hidratación). "Modo compra" queda como hoy.
- `View` pasa a `"list" | "shop"`. `loadView` lee los valores guardados viejos: `"table"` y `"cards"` se leen como `"list"`; `"shop"` sigue igual; inválido → `"list"`. Por defecto `"list"` en cualquier ancho. Solo cambia la preferencia de vista; ningún producto se toca.
- La sección "Pausados" sigue la misma regla (tabla o tarjetas según el ancho en Lista; filas de compra en Modo compra).
- Pruebas: el selector tiene solo dos opciones; `loadView` con "table", "cards", "shop", inválido y vacío; Lista renderiza tabla y tarjetas con las clases responsive correctas; pausados en Lista. Las pruebas existentes que eligen "Tabla" o "Tarjetas" se ajustan a "Lista". `npm run build` pasa.

### T18 · Pendientes de datos y pestañas — `done`
Pedido del usuario (2026-12-09): cerrar los pendientes menores antes de la Fase 2. Eligió: "Cargar JSON" acepta el archivo de solo historial; preguntar si el producto se eliminó en otra pestaña.
Criterio de aceptación:
- "Cargar JSON" acepta también el archivo de "Descargar historial" (`{ version: 1, purchases }`): confirma "¿Reemplazar el historial de compras por las N compras del archivo? La lista y el menú no cambian." (singular con 1), respalda el historial actual y reemplaza solo el historial. Cancelar, un archivo inválido o un respaldo fallido no cambian nada. Lo que descarga `/historial` vuelve a entrar igual.
- "Descargar historial" muestra un aviso de estado: "Historial descargado: N compras. Para restaurarlo, usa Cargar JSON en Mercado."
- Si otra pestaña elimina el producto cuyo detalle está abierto, el detalle sigue siendo el de ese producto (no cambia a "Agregar producto") y conserva lo escrito. Guardar pregunta "Este producto se eliminó en otra pestaña. ¿Agregarlo de nuevo?": sí lo agrega con el mismo `id`; no, cierra sin agregarlo.
- Al volver con Atrás/Adelante a una página restaurada de la caché del navegador (`pageshow` con `persisted`), Mercado, Menú e Historial releen lo guardado sin escribir.
- Una compra con ids de producto repetidos se conserva y se muestra completa, sin claves de React duplicadas.
- Pruebas de cada punto, más dos que faltaban: tras un cambio externo, tocar la casilla de comprado en el detalle hace ganar el valor del usuario; el historial de precio sigue al producto renombrado. `npm run build` pasa.

### T19 · Pendientes de experiencia, accesibilidad y limpieza — `done`
Pedido del usuario (2026-12-09). Eligió el botón flotante centrado abajo.
Criterio de aceptación:
- Móvil: "+ Agregar" centrado abajo en Lista y a la izquierda en Modo compra (centrado tapaba precios), sin tapar los ✓ ni los precios al desplazar, ni el aviso de Deshacer ni el último producto.
- Al agregar un producto aparece el aviso de estado "<nombre> agregado". Los avisos de éxito se quitan con la siguiente acción o a los 6 s; los de error se quedan hasta la siguiente acción.
- El aviso de descarga dice "Respaldo descargado: N productos, menú e historial" cuando el archivo trae historial.
- El botón dice "Filtros" sin filtros activos y "Filtros · N" con ellos. El panel muestra los títulos "Categoría", "Frecuencia" y "Vista".
- El panel se cierra al pasar a ≥640 px. Cerrarlo tocando el fondo devuelve el foco a Filtros.
- El foco no se pierde en `body` tras Deshacer ni tras Desmarcar todos en escritorio: pasa al encabezado.
- `aria-controls` del menú ⋯ solo está mientras el menú está abierto.
- El menú de comidas marca el día de hoy con el texto "hoy" (chip en móvil, encabezado en escritorio) y `aria-current="date"`.
- Contraste: borde de las tarjetas ≥3:1 y texto del pie ≥4,5:1, con tokens.
- Los puntos de la mini gráfica se ven redondos en cualquier ancho. En escritorio, las columnas de la tabla de Pausados se alinean con la principal.
- Limpieza: `plural` y `BUTTON` en un solo lugar; sin la clase `sm:grid-cols` inalcanzable de `ItemCards` ni el parámetro `fallback` de `loadView`; pruebas señaladas por KAKASHI en T15/T17 con una intención cada una y nombre fiel.
- De la revisión de T18 (DANZO): un archivo con `items` nunca se interpreta como solo historial, con prueba de que un respaldo general dañado no toca el historial; cargar un historial de 0 compras avisa que quedará vacío; si otra pestaña cambia la semana del menú con el editor de una comida abierto, no se pierde lo escrito y se guarda en la semana en que se abrió.
- Pruebas de cada comportamiento, más cerrar el panel tocando el fondo y la línea de resumen con lista vacía. Verificación en navegador a 375 y 1280 px. `npm run build` pasa.

### T20 · Dividir `ShoppingList.tsx` — `done`
Pedido del usuario (2026-12-09): dividirlo antes de Firebase, sin cambiar nada de lo que se ve o hace.
Criterio de aceptación:
- Refactor puro: mismos textos, clases, roles, orden del DOM, foco, confirmaciones, claves y orden de respaldo y guardado.
- Las pruebas existentes pasan sin modificarse: son el control. Solo se agregan pruebas si una pieza nueva tiene lógica sin cubrir.
- Lógica en hooks (`src/hooks/`): `useShoppingData` (leer, sincronizar entre pestañas y guardar productos, filtros y vista), `useNotices` (avisos de éxito y error), `useBackup` (descargar y cargar JSON), `useSavePurchase` (guardar la compra y compra del mismo día).
- Pantalla en componentes propios: filtros con su panel móvil, menú ⋯, diálogo de compra del mismo día, resumen de gasto y listado con Pausados.
- `ShoppingList.tsx` queda como coordinador, de unas 350 líneas o menos. Cada pieza tiene una responsabilidad; sin contexto global, capas, interfaces ni dependencias nuevas.
- La carga y el guardado de productos, filtros y vista quedan solo en `useShoppingData`, que es lo que cambiará con Firestore.
- `npm run lint` y `npm run build` pasan. Comprobación en navegador a 375 y 1280 px.

### Pendientes descartados (2026-12-09, con su razón)
- `storage` con `key === null`: la app nunca llama `localStorage.clear()`; releer vaciaría la pantalla y conservar la copia en memoria protege los datos.
- Carrera de milisegundos entre recarga y clic, y recarga externa con `saveFailed`: sin reproducción; Firebase reemplaza este mecanismo en la Fase 2.
- "Pausados" desaparece si los filtros dejan 0: se mantiene, para no sumar ruido.
- Botón del nombre de 24 px en tarjetas: toda la tarjeta abre el detalle.
- Fondo sin `inert`: los diálogos ya tienen `aria-modal` y foco atrapado.

## Antes de Firebase (pedido del usuario, 2026-12-10)

### T25 · Bienvenida "Barriga Llena" con usuario de prueba — `done` (rama `bienvenida-barriga-llena`, sin commit ni publicar)
D22. Diseño de referencia: tableros Welcome, WelcomeMobile, WelcomeEmail(Mobile), Guest(Mobile) del canvas.
Criterio de aceptación:
1. Si no hay sesión elegida, cualquier ruta (`/`, `/menu`, `/historial`) muestra la bienvenida en lugar de la app: osito animado, "Barriga Llena", "Planea qué comer, haz el mercado y mira cuánto gastas." y tres botones: Continuar con Google, Continuar con correo, Seguir como invitado. No se ve la lista.
2. El osito es propio, en SVG con animación CSS: nevera vacía con un limón → nube con la lista → cruza con el carrito lleno → con gorro y delantal revuelve la olla, nevera llena. Corre una vez (unos 8 s) y queda cocinando. Con "reducir movimiento" se ve directo el final quieto. Tocarlo la repite. Los botones se usan desde el primer momento.
3. "Seguir como invitado" guarda la elección y abre la app. Muestra un aviso que se puede cerrar: "Estás usando la app sin cuenta. Puedes usarla con tranquilidad. Tus datos se guardan solo en este navegador: si borras los datos del navegador o cambias de dispositivo, no los verás.", con "Entendido" (no vuelve a salir) y "Crear cuenta". En la navegación queda "Sin cuenta · Entrar", que vuelve a la bienvenida.
4. "Continuar con correo" abre el formulario (Crear cuenta por defecto, cambia a Entrar; Mostrar/Ocultar contraseña; Volver). Mientras no haya Firebase: entrar con el usuario de prueba sintético `prueba@barrigallena.test` / `prueba1234` abre la app; otros datos dan "Correo o contraseña incorrectos". Google, Crear cuenta y Olvidé mi contraseña avisan "Disponible cuando conectemos las cuentas".
5. Con sesión de prueba, la navegación muestra el correo y "Salir", que vuelve a la bienvenida.
6. Los datos (lista, menú, historial) no cambian al entrar, salir o elegir invitado: siguen en `localStorage` como hoy (D4). La sesión se guarda en `storage.ts`.
7. La pestaña dice "Barriga Llena". Colores desde tokens del tema (agregar los del osito a `globals.css`). Accesible: botones con texto, foco visible, contraste, `aria-label` en la escena.

### T26 · Categorías mejores y propias — `done` (rama `bienvenida-barriga-llena`, sin commit)
D23. Aprobada por el usuario el 2026-12-10.
Criterio de aceptación:
1. Categorías de fábrica, en este orden: Frutas y verduras, Carnes y pescado, Lácteos y huevos, Panadería, Despensa, Bebidas, Congelados, Aseo del hogar, Cuidado personal, Bebé, Mascotas, Otros.
2. Migración sin pérdida (D4), con prueba: la lista pasa a la versión 4. Frutas y Verduras → Frutas y verduras; Carnes → Carnes y pescado; Abarrotes → Despensa; Limpieza → Aseo del hogar. "Nevera" se conserva como categoría propia, al final de la lista, con sus productos. Lo mismo al leer el filtro guardado, el historial y un respaldo JSON antiguo. Se guarda copia antes de migrar, como en migraciones anteriores.
3. La lista de categorías (nombre y orden) se guarda en `storage.ts` y va en el respaldo JSON. Un respaldo sin lista de categorías sigue cargando. Toda categoría que use un producto está siempre en la lista.
4. "Categorías" en el menú "⋯" abre un panel para agregar, renombrar, subir o bajar y eliminar. Nombres de 1 a 40 caracteres, sin repetir (sin distinguir mayúsculas), máximo 50 categorías y siempre al menos una.
5. Al eliminar una categoría con productos se elige a cuál pasan, con el conteo a la vista ("3 productos pasan a…"). Sin productos se elimina directo. Renombrar cambia la categoría de sus productos. El filtro activo se ajusta solo. El historial no cambia: guarda el nombre que tenía cada producto al comprarlo.
6. En el detalle del producto, el selector de Categoría muestra la lista en su orden y termina en "+ Nueva categoría", que crea una y la deja elegida. Un producto nuevo empieza en "Otros", o en la primera categoría si "Otros" no existe.
7. Filtros, tabla, tarjetas y Modo compra muestran las categorías nuevas. Accesible y responsive, con tokens del tema.

### T30 · Modo compra como vista principal — `done` (rama `modo-compra-principal`, PR #6) (pedido del usuario, 2026-12-27)
Origen: prueba con un usuario externo, que marcó toda la compra en "Lista" y nunca usó Modo compra. El usuario confirmó: abrir en Modo compra en celular y computador, pasar una vez a Modo compra a quien ya tenga "Lista" guardada, renombrar "Lista" a "Organizar" y avisar si alguien marca productos en Organizar. Ajusta T17, D11 y D24. Rehecha sobre main tras T29 (el primer intento partía de un main viejo).
Criterio de aceptación:
1. Sin vista guardada, la app abre en Modo compra, en cualquier ancho.
2. El selector muestra "Modo compra | Organizar", en ese orden, en celular y computador. "Organizar" se ve y funciona como la "Lista" de hoy (D24: Pausar, Editar, Eliminar, acciones con lo filtrado; tabla desde 640 px, filas por debajo). Los textos de la UI que nombran la vista "Lista" pasan a "Organizar".
3. Migración única de la preferencia de vista, con prueba: `View` pasa a `"shop" | "organize"`. Al leer, `"list"`, `"table"` y `"cards"` se leen como `"shop"`; `"organize"` y `"shop"` siguen igual; inválido o vacío → `"shop"`. Quien elige Organizar después lo conserva al recargar. Los filtros de Organizar siguen en `lista-mercado:filters-list` (la clave no cambia, así que no se pierden) y los de Modo compra en `lista-mercado:filters`. Ningún producto, filtro ni historial se toca (D4).
4. En Organizar, al marcar un producto como comprado aparece un aviso corto: "¿Estás comprando? Usa Modo compra para ver tu avance y guardar la compra.", con un botón "Ir a Modo compra" que cambia la vista y otro "Cerrar aviso" (×), porque el aviso no se cierra solo. Vale para cualquier forma de marcar en Organizar (fila, tabla y "Comprado" en el detalle). Aparece una vez por visita (hasta recargar); cerrarlo no lo vuelve a mostrar; desmarcar no lo muestra. Cerrarlo no mueve la página. No tapa el botón Agregar ni el aviso de Deshacer.
5. Todo lo demás de Modo compra queda igual (progreso, ayuda, "Terminar y guardar compra", "Desmarcar todos").
6. Pruebas por rol y texto: vista por defecto, orden y nombres del selector, migración de cada valor viejo, filtros por vista intactos tras la migración, aviso en Organizar (aparece al marcar por fila y por detalle, no al desmarcar, una sola vez, el botón cambia la vista). Las pruebas existentes que dependen de "Lista" por defecto eligen "Organizar" de forma explícita. Accesible y responsive (320 px), con tokens del tema. `npm run build` pasa.

### T29 · Celular más cómodo — `done` (rama `mejoras-celular`, PR abierto, 2026-12-14)
Hecho según el diseño aprobado por el usuario el 2026-12-14 (D24): barra con oso y ☰ en todas las secciones, filtros por vista, pausar rápido y en lote, botón redondo "Agregar" abajo a la derecha que se encoge al bajar, filas unificadas y categorías revisadas (D23). Lo que sigue es el plan original.
Pedido del usuario: (1) el menú "⋯" y el encabezado se pierden en el celular; deberían ir arriba junto a los filtros. (2) Encabezado fijo en el celular. (3) "No lo compro por ahora" con un color distinto (amarillo/naranja) para que se note que pausa. (4) El botón de agregar: ¿a la izquierda?, ¿un "+" que al tocarlo agregue?
Arreglo urgente ya hecho (2026-12-10): el "⋯" se queda en la fila del título y su menú dentro de la pantalla (ver log). Lo demás se planea **con diseño**: opciones en el canvas de diseño (celular, con letra normal y grande) para que el usuario elija antes de escribir el criterio. Visto en la prueba: con letra grande las pestañas Mercado/Menú/Historial se salen por la derecha; incluirlo en el diseño.
Evaluación de UX (orquestador; punto de partida para el diseño):
1 y 2. Una barra fija arriba en el celular con buscador, Filtros y "⋯" en una sola fila; "⋯" a la derecha, donde la gente busca el menú de más opciones. El título, el resumen y las pestañas Mercado/Menú/Historial siguen desplazándose para no comerse la pantalla; al bajar, la barra muestra una línea corta con "falta $…" para no perder el total. Barra baja (≤ 56 px). En computador no cambia. Causa confirmada con captura del usuario (2026-12-10): el resumen del celular creció en T28 ("· N sin precio") y, con la letra grande del teléfono, el encabezado (`flex-wrap` en `ShoppingList.tsx:171`) baja el "⋯" a otra fila a la izquierda; el panel del menú se abre alineado a la derecha del botón (`MoreMenu.tsx:83`, `right-0`) y queda cortado fuera de la pantalla. Es un error, no solo diseño: las opciones del menú no se pueden leer. Criterio extra: el panel nunca sale de la pantalla, con cualquier tamaño de letra.
3. "No lo compro por ahora" como interruptor: apagado neutro; encendido en amarillo (token `yellow`, tinte de fondo y borde), con ícono ⏸ y una línea "No cuenta en los totales ni en la compra". El color acompaña al texto y al ícono, no los reemplaza (accesible para quien no distingue colores). La etiqueta "Pausado" en la sección Pausados usa el mismo amarillo.
4. Botón redondo "+" de 56 px abajo a la derecha (patrón conocido de agregar en apps móviles), con `aria-label="Agregar producto"`. Hoy va a la izquierda en Modo compra para no tapar precios; con el relleno inferior actual ya no los tapa, así que va siempre a la derecha, sobre la barra "Terminar y guardar compra". Riesgo: solo ícono se entiende un poco menos la primera vez; la lista vacía mantiene el botón con texto "+ Agregar producto".

### T27 · Configuración del hogar — `pending` (propuesta por aprobar)
- Botón de configuración con: número de adultos, niños y bebés, y tamaño de porción por adulto. Hoy el código no guarda cantidades: solo hay dos campos fijos por comida, "Adultos" y "Bebé · opcional".
- Los campos del menú siguen esa configuración: sin niños ni bebés no aparecen. Apagar uno no borra los platos ya escritos.
- La porción por adulto la usará el cálculo de cantidades de la Fase 3.

### T28 · Que la app se explique sola — `done` (rama `bienvenida-barriga-llena`, sin commit)
Origen: auditoría de INO (2026-12-10). El usuario confirmó el 2026-12-10: selector de vista visible en el celular, botón fijo para terminar la compra, frecuencia con textos claros y aviso con Deshacer al pausar.
Criterio de aceptación:
1. Producto nuevo: el campo Nombre va primero y recibe el foco; al editar uno existente el orden sigue como en D11.
2. En el celular, "Lista | Modo compra" se ve junto al buscador, sin abrir Filtros; Filtros queda solo para filtrar. En computador no cambia. (Ajusta T13 y T17.)
3. En Modo compra hay un botón fijo abajo, "Terminar y guardar compra", que hace lo mismo que "Guardar compra de hoy" y se deshabilita si no hay nada marcado. No tapa el botón "+ Agregar" ni el contenido final de la lista.
4. "Descargar JSON" pasa a "Guardar copia de seguridad" y "Cargar JSON" a "Restaurar copia", en todos los textos donde aparecen (incluido el mensaje del Historial). El formato del archivo no cambia.
5. Menú: al cerrar el editor de un plato con cambios sin guardar, se pregunta antes de descartarlos. Un texto corto aclara que el menú no agrega productos a la lista.
6. La frecuencia se muestra como "Cada semana", "Cada 15 días" y "De vez en cuando" en etiquetas, filtros y detalle. Los valores guardados (Semanal, Quincenal, Ocasional) no cambian.
7. Al pausar un producto aparece un aviso corto que dice qué pasa con él, con Deshacer, igual que al eliminar.
8. El resumen del celular muestra cuántos productos están "sin precio", como en computador.
9. En el celular, "Eliminar producto" no se ve aplastado.
10. Accesible y responsive (320 px), con tokens del tema.

## Fase 2 — Firebase (D21)
El criterio detallado de cada tarea se escribe al empezarla. Todas llevan ronda completa de validación (autenticación y Firebase).

### T21 · Entrar con Google y control de acceso — `pending`
Se desarrolla y prueba con el emulador local de Firebase (Java ya instalado), sin tocar el proyecto real. Para publicarla, el usuario debe crear el proyecto de Firebase y poner las variables de `.env.example` en Vercel.
- Entrar y salir con Google; sin cuenta, pendiente, bloqueado o con el registro cerrado, la app sigue en `localStorage` y lo explica.
- `users/{uid}`, `config/access` y reglas de Firestore con pruebas: registro cerrado por defecto, nadie cambia su propio estado ni rol.
- Hasta T24, aprobar y abrir o cerrar el registro se hace en la consola de Firebase.

### T22 · Lista, menú e historial en la nube — `pending`
- Persona aprobada: su lista se sincroniza entre dispositivos y funciona sin internet. La primera vez pregunta si sube lo del navegador, con respaldo.

### T23 · Compartir la lista en tiempo real — `pending`
- Invitar con enlace, ver los cambios de los demás al momento, quitar personas y salir de una lista.

### T24 · Pantalla de administración — `pending`
- Aprobar, bloquear, nombrar administrador e interruptor "Permitir registros nuevos".

## Fase 3 — IA y precios (pendiente de definir con el usuario)
- Página de estadísticas: variación de precios por producto y gasto por compra, a partir del historial de T7.
- Agente con LangGraph y scraping de Olímpica, Carulla, Jumbo y S Mercado para comparar precios.

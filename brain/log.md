# Log

## 2026-12-08 · Fase 0 — Fundación
- Creados: `CLAUDE.md`, `.claude/settings.json`, `.claude/agents/*` (piccolo, rock-lee, shikamaru, fury, kakashi, juez), `.claude/commands/hiruzen.md`, `brain/*`. Repo git iniciado (rama `main`, sin commits).
- Decisiones D1–D8. El usuario pasó su lista de Notion (capturas): define el modelo (D5) y los datos iniciales (D6). Todo en capa gratuita (D3).

## 2026-12-08 · T1 — Base Next.js + Tokyo Night + Vitest (done)
- PICCOLO: create-next-app (Next 16.5.1, React 19.3.1, Tailwind 4.3.3) generado en carpeta temporal y movido a la raíz; Vitest 5 + Testing Library + jsdom. `@types/node` subió a ^24 porque Vitest 5 lo exige.
- Archivos: package.json, tsconfig.json, next.config.ts (tal cual el scaffold), eslint.config.mjs, .gitignore (+ `!.env.example`), vitest.config.mts, vitest.setup.ts, src/app/{globals.css,layout.tsx,page.tsx,page.test.tsx}.
- Validación: ROCK LEE PASS (npm test 1/1, lint y build OK); SHIKAMARU PASS.
- Datos de prueba de Notion (62 productos) copiados a `src/data/seed-items.json` para T2 (D6).

## 2026-12-08 · T2 — intento 1 (FAIL de FURY)
- ROCK LEE PASS (19 pruebas en src/lib, lint y build). FURY FAIL: un segundo incidente no se respaldaba si ya existía backup; si fallaba el backup la UI podía pisar el original; objetos del JSON con campos extra (`__proto__`) sin reconstruir; ids duplicados; sin topes de tamaño; seed devuelto por referencia.
- Sin JUEZ: el hallazgo ya da la causa raíz con archivo y línea (culpa CÓDIGO). Reintento 1 a PICCOLO con backups por fecha (últimos 5), `loadItems → { items, canSave }`, objetos reconstruidos, ids únicos, topes y `MAX_IMPORT_BYTES`. Criterio de T3 ampliado (respaldo antes de importar, aviso si `canSave` es false).
- Diseño propuesto en canvas (escritorio + móvil) a la espera de aprobación del usuario antes de T3.

## 2026-12-08 · T2 — Modelo, almacenamiento y filtros (done, reintento 1)
- Archivos: src/lib/{types.ts,storage.ts,filters.ts,storage.test.ts,filters.test.ts}, src/data/seed-items.json.
- Reintento 1: backups por incidente `items-backup:<ISO>` (5), `loadItems → { items, canSave }`, objetos reconstruidos (sin `__proto__`/campos extra), ids únicos, topes, `MAX_IMPORT_BYTES`, seed validado.
- Validación: ROCK LEE PASS (npm test 32/32, lint, build); FURY PASS. Observaciones menores de FURY pasan al criterio de T3.
- Diseño: canvas con 4 pantallas (escritorio tabla/tarjetas, móvil, tarjetas para marcar, modo compra móvil) esperando elección del usuario.

## 2026-12-08 · Diseño, T2.1 y preparación del repo
- Diseño en canvas de claude.ai (privado): escritorio tabla/tarjetas, móvil, tarjetas para marcar, modo compra móvil y detalle con precio/peso/descuento; resumen Gastado / Por comprar / Total lista. Aprobado por el usuario para T3. Decisiones D10 (modelo v2 con precio) y D11.
- T2.1 (done): lista personal movida a `private/mi-lista.json` (ignorada); `seed-items.json` = `[]`; pruebas ajustadas. npm test 32/32, lint y build OK (PICCOLO; verificado `git check-ignore`).
- FURY revisión previa a publicar: PASS. Corregido `brain/decisions.md`, que un reemplazo de texto del orquestador había duplicado; quitados ejemplos de la lista personal y la URL del canvas.
- Repo público creado por el usuario: jefferdaniel-dev/lista-de-mercado; `origin` configurado (D12).

## 2026-12-08 · P1 y T3a — repo publicado y modelo v2 (done)
- P1: commit inicial d167d54 y push a main (31 archivos). Vercel: pendiente del usuario (importar el repo en su cuenta Hobby).
- T3a (PICCOLO, opus): src/lib/{types,quantity,pricing,storage}.ts + pruebas. Modelo v2 (amount/unit/note/price/priceMode/discount), migración v1→v2 con backup, parseQuantity, itemTotal/spendSummary/formatCOP. npm test 65/65.
- Verificación local del orquestador: las 62 cantidades de la lista personal migran (62/62) con un test temporal ya borrado; no tocó el repo.
- ROCK LEE: FAIL solo en build por ese test temporal borrado a mitad del build (culpa ENTORNO, del orquestador); build re-corrido por el orquestador: OK. FURY: PASS con 3 observaciones bajas (2 pasan a T3b, la 3 ya está cubierta por el aviso de canSave).

## 2026-12-08 · T3b — interfaz (en validación)
- PICCOLO (opus): src/components/{ShoppingList,ItemTable,ItemCards,ItemDetail,itemParts}.tsx + ShoppingList.test.tsx; page.tsx usa ShoppingList; View con "shop"; itemsToJson/backupItems en storage.
- Intento 1: ROCK LEE PASS (93), FURY PASS, KAKASHI FAIL (áreas táctiles < 40 px). Orquestador en navegador: desborde horizontal de toda la página por un sr-only absoluto fuera del contenedor de la tabla (789 vs 625 px).
- Reintento 1: áreas táctiles, relative en la tabla, pruebas, foco e id único (99 pruebas). KAKASHI FAIL (pruebas multi-intención). Orquestador a 375 px: desborde de la fila de descuento en el detalle, filtros que ocupan toda la primera pantalla, comprados sin tachar en la tabla.
- Reintento 2 en curso (último). Sin JUEZ: causas dadas con archivo y línea por KAKASHI y por medición en el navegador.

## 2026-12-08 · T3b — interfaz (done, reintento 2)
- Reintento 2: pruebas de una intención (ShoppingList.test.tsx), foco al eliminar desde la tabla, filtros compactos en móvil, fila de descuento sin desborde, comprados tachados en la tabla.
- Validación: KAKASHI PASS; ROCK LEE PASS en el reintento 1. Orquestador: npm test 119/119, lint, tsc y build OK; en el navegador a 375×812: sin scroll horizontal, primera tarjeta en y=609 (antes 799), botones del detalle dentro de 375 px; resumen verificado a mano (Gastado 17.100, Por comprar 92.200).
- Pendiente del usuario: conectar Vercel; cargar su lista con "Cargar JSON" desde private/mi-lista.json.

## 2026-12-08 · T4 — menú de dos semanas (done, primer intento)
- Diseño: 4 opciones en el canvas; el usuario eligió A (cuadrícula semanal) para escritorio y C (día por día) para móvil. Se quitaron del canvas las opciones descartadas (B y D). D13 registrada.
- PICCOLO: src/lib/menu.ts, src/components/{SectionNav,MenuPlanner,MealEditor}.tsx, src/app/menu/page.tsx, pruebas storage.menu.test.ts (7) y MenuPlanner.test.tsx (13); storage.ts con loadMenu/saveMenu (clave lista-mercado:menu, respaldo menu-backup:<ISO>, backupRaw con prefijo); ShoppingList.tsx con SectionNav.
- Validación: ROCK LEE PASS (109 pruebas en 5 archivos, lint, build con /menu); KAKASHI PASS; FURY PASS (48 pruebas de storage). Orquestador en navegador: 375 px sin desborde ni áreas táctiles < 40 px; editar Almuerzo, guardar y recargar conserva el plato; escritorio 1280 sin desborde. Plato de prueba borrado del localStorage del navegador.
- Observaciones no bloqueantes: prueba "starts with nothing planned" con cuatro comprobaciones; aria-label del día no anuncia el conteo; versión futura del menú necesitará migración explícita.

## 2026-12-08 · Publicación de T3 + T4
- Textos del menú genéricos ("Adultos", "Bebé · opcional", sin composición del hogar) a pedido del usuario; D13 ajustada.
- QA antes de subir: ROCK LEE PASS (npm test 139/139, lint, tsc, build con /menu); FURY PASS sobre todo el diff desde d167d54; orquestador en navegador a 375 px: navegación Mercado ↔ Menú, Semana 2, día, editor con Escape y foco de regreso, sin desborde.
- Otra sesión había hecho por error el commit de T3 (45adedc) en la rama feat/t3-interfaz y abierto el PR #1. Se agregó T4 encima y main avanzó por fast-forward hasta ese punto (sin reescribir historia). La versión anterior de D13 con la composición del hogar queda en la historia de 45adedc.

## 2026-12-08 · README
- Diseño: 3 versiones en el canvas; el usuario eligió la A (Tokyo Night) con el título de la C ("Del menú al carrito, sin perder la cuenta.") y pidió un GIF en vez de capturas.
- README.md con banner y diagrama SVG (docs/banner.svg, docs/flujo.svg), GIF de la app en móvil (docs/demo.gif, 1,2 MB) y 2 capturas de escritorio plegadas (docs/screenshots/). Todo con datos de ejemplo, grabado con Edge sin interfaz contra el build de producción.
- Pendiente anotado: al guardar el detalle en modo compra, el foco va al título en vez de volver al producto (corregido abajo).

## 2026-12-08 · Corrección de foco al cerrar diálogos (done)
- Causa: el detalle y el editor de comida devuelven el foco a document.activeElement capturado al abrir; un toque en Safari (o un clic simulado) no enfoca el botón, así que el foco caía al título o se perdía.
- PICCOLO: los botones que abren el detalle (ItemCards, ItemTable nombre y Editar) y las comidas (MenuPlanner, cuadrícula y vista de día) se enfocan a sí mismos antes de abrir. 4 pruebas nuevas (fallaban antes).
- Validación: ROCK LEE PASS (64 pruebas en 2 archivos, lint, build); KAKASHI PASS. Orquestador en navegador a 375 px: clic simulado en Bananos → Guardar → foco en Bananos, sin :focus-visible tras el toque.

## 2026-12-08 · P1 — despliegue en Vercel (done)
- El usuario inició sesión en Vercel (Hobby), conectó GitHub y verificó su identidad; el orquestador importó el repo con la configuración por defecto (Next.js, sin variables de entorno) y pulsó Deploy. Build de 51b04f9 en 36 s.
- Producción: https://lista-de-mercado-cyan.vercel.app. Verificado en el navegador: / arranca vacía y /menu carga con la navegación. README con el enlace a la app.

## 2026-12-08 · T5 — menú en Descargar/Cargar JSON (done, reintento 1)
- PICCOLO: exportJson, parseImport, parseMenu exportado y backupMenu en storage.ts; ShoppingList descarga lista + menú y carga con menú opcional.
- Intento 1: ROCK LEE PASS (158 pruebas, lint, build); FURY PASS; KAKASHI FAIL (faltan pruebas de storage de parseImport/exportJson; una prueba con dos intenciones; respaldo de un menú vacío). Sin JUEZ: causas con archivo y línea (culpa PRUEBA y CÓDIGO menor).
- Reintento 1 incluye además la observación de FURY: aviso específico si la lista se cargó pero el menú no se pudo guardar.
- Reintento 1: pruebas de parseImport/exportJson, prueba de confirmación separada, sin respaldo de menú vacío, aviso si el menú no se guarda. ROCK LEE PASS (166 pruebas, lint, build); KAKASHI PASS. Orquestador en navegador: Descargar JSON trae version 2, 76 productos y menu 2×7×5, mismo nombre de archivo.

## 2026-12-08 · T6 · Pie de autoría, menú sin tipo de mercado y frecuencia múltiple — done
- Archivos: `src/components/Footer.tsx` (+test), `src/app/layout.tsx`, `LICENSE` (MIT), `README.md` (sección Licencia), `src/lib/menu.ts`, `src/components/MenuPlanner.tsx` (+test), `src/lib/types.ts`, `src/lib/filters.ts` (+test), `src/lib/storage.ts` (`parseFrequencies` convierte el formato viejo de filtros, +test), `src/components/ShoppingList.tsx` (fieldset de casillas, +test).
- Validación: ROCK LEE PASS (178 pruebas en 9 archivos, lint, build); KAKASHI PASS (notas menores: formato de layout, corregido; contraste de `text-comment` en el pie, ya usado en otras partes); FURY PASS.
- Navegador a 375 px: casillas de 40 px sin desborde; Semanal muestra 20 de 76, Semanal + Quincenal 36 de 76, Restablecer vuelve a 76; el menú solo muestra "Semana 1" / "Semana 2", sin la franja; el pie se ve en ambas páginas.
- T7: el usuario respondió las preguntas abiertas (anotadas en tasks.md).

## 2026-12-08 · T8 · Desmarcar todos — intento 1 FAIL
- KAKASHI FAIL: faltaba la prueba de que "Restablecer filtros" ya no existe; una prueba verificaba cuatro cosas a la vez. ROCK LEE PASS (61 pruebas, lint, build). JUEZ: culpa PRUEBA, el código cumple. Reintento 1 solo en pruebas.

## 2026-12-08 · T8 · Desmarcar todos — done (reintento 1)
- Archivos: `src/components/ShoppingList.tsx` (sin "Restablecer filtros"; "Desmarcar todos" en su lugar, `uncheckAll` con confirmación y conteo, deshabilitado sin comprados), `src/components/ShoppingList.test.tsx`, `README.md` (texto de filtros), `CLAUDE.md` (descripción), `brain/decisions.md` (D17).
- Validación: ROCK LEE PASS (64 pruebas del archivo; lint y build PASS en el intento 1); KAKASHI PASS. Nota menor: no hay prueba de que el resumen de gasto cambie al desmarcar.
- Navegador a 375 px: botón de 40 px en el lugar del anterior, sin desborde; con confirmación cancelada la lista guardada no cambia.

## 2026-12-08 · T10 · Emoji sugerido según el nombre — done
- Archivos: `src/lib/emoji.ts` (+test: `suggestEmojis`, diccionario por palabra completa, sin tildes, singular/plural, máx. 4), `src/components/ItemDetail.tsx` (emoji vacío con 🛒 tenue en producto nuevo; botones "Usar emoji …" de 44 px), `src/components/ShoppingList.test.tsx` (4 pruebas).
- Validación: ROCK LEE PASS (77 pruebas, lint, build); KAKASHI PASS con notas menores. Ajustes del orquestador: placeholder con `opacity-35` (los emojis ignoran el color del texto), "plátano" sin 🫓, prueba de que "papaya"/"panela" no cruzan con "papa"/"pan". Tras ajustes: 78 pruebas, lint y build PASS.
- Navegador a 375 px: "Bananos" → 🍌, "Limón" → 🍋 🍋‍🟩, "xyz" sin sugerencias; nada se autocompleta; sin desborde.
- Auditoría UX/UI (agente aparte, datos sintéticos): 20 hallazgos priorizados, pendientes de que el usuario elija.

## 2026-12-08 · T11 · Paquete A de UX — intento 1 FAIL
- ROCK LEE PASS (211 pruebas, lint, build). KAKASHI FAIL: el aviso (z-60) quedaba sobre "Guardar" si se abría un detalle con el aviso vivo; role="status" montado ya con texto; el timer no se reiniciaba con un aviso de igual texto; prueba por clases. JUEZ: CÓDIGO (1-3), PRUEBA (4). Reintento 1 con los cuatro arreglos.
- Navegador (375 px): aviso "Bananos marcado · Deshacer" visible con botón de 44 px; "¿Descartar los cambios?" solo con cambios y cancelar conserva lo escrito. Datos del usuario restaurados y verificados iguales.

## 2026-12-08 · T11 · Paquete A de UX — done (reintento 1)
- Archivos: `src/components/UndoToast.tsx` (nuevo; región `role="status"` persistente, tarjeta con `key` por aviso, 5 s), `ShoppingList.tsx` (aviso al marcar con "Ocultar comprados"; se limpia al abrir un detalle), `ItemDetail.tsx` (`dirty` + "¿Descartar los cambios?" en Escape/flecha/fondo; `data-testid="backdrop"`), `MealEditor.tsx` (`onDelete`; el plato del bebé vuelve al desmarcar), `MenuPlanner.tsx` (borrar comida con Deshacer), pruebas en `ShoppingList.test.tsx` y `MenuPlanner.test.tsx`.
- Validación: ROCK LEE PASS (101 pruebas de los dos archivos, lint, build; suite completa 211 en el intento 1); KAKASHI PASS. Nota menor: el `role="status"` de importación (anterior a T11) se monta con texto.

## 2026-12-08 · INO · agente de auditoría UX/UI — done
- Archivos: `.claude/agents/ino.md` (nuevo), `CLAUDE.md` (línea del flujo), `README.md` (tabla de agentes), `brain/decisions.md` (D18).
- Validación: SHIKAMARU PASS. FURY FAIL (descargas a la carpeta del usuario, posibles instalaciones de paquetes, cierre de Edge por nombre, Grep sobre `private/`, rutas de Write) → corregido en el texto del agente → FURY PASS. Ajuste final: Read permitido también en su carpeta temporal (para ver sus capturas).
- Pendiente para el usuario: agregar `deny` de `Read/Grep(./private/**)` en `.claude/settings.json`.
- 2026-12-08: con aprobación del usuario, `.claude/settings.json` agrega `deny` `Read(./private/**)` (cubre también Grep y Glob).

## 2026-12-08 · Agentes de Naruto — done
- PICCOLO → YAMATO, FURY → DANZO, JUEZ → TSUNADE (agrega CULPA PRODUCTO); ROCK LEE lee el criterio de `brain/tasks.md` si no se lo pasan; HIRUZEN pasa el id de la tarea a los validadores. Nuevo `.claude/agents/jiraiya.md` (QA funcional bajo pedido). CLAUDE.md, README y D19 actualizados; nota en D2.
- Validación: SHIKAMARU PASS; revisión de seguridad PASS (riesgo residual aceptado: Bash/Write de INO y JIRAIYA solo acotados por instrucciones, como en D18). Los nombres nuevos se activan al recargar la sesión.
- T7: criterio escrito con las respuestas del usuario (página /historial, preguntar el mismo día, ofrecer desmarcar al guardar).

## 2026-12-08 · T12 · Paquete C de UX — intento 1 FAIL
- ROCK LEE FAIL por cobertura (vitest 237, lint y build PASS; faltaba prueba de bordes `comment` en campos). KAKASHI FAIL: reformateo ajeno a la tarea en `ItemDetail.tsx` (el repo no tiene prettier). TSUNADE: CÓDIGO; el aviso LF→CRLF es del entorno (autocrlf), sin cambio. Reintento 1: revertir solo el formato y agregar la prueba de bordes.

## 2026-12-08 · T12 · Paquete C de UX — done (reintento 1)
- Archivos: `ItemDetail.tsx` (errores por campo con `aria-invalid`/`aria-describedby` y foco al primero; bordes `comment`), `MenuPlanner.tsx` (abre en el día de hoy y recuerda la semana; "+ Planear" en `fg-dark`), `itemParts.tsx` (círculo ✓ `fg-dark`), `MealEditor.tsx`, `ShoppingList.tsx` ("Respaldo descargado: N productos y menú"), `SectionNav.tsx`, `storage.ts` (`loadMenuWeek`/`saveMenuWeek`, clave `lista-mercado:menu-week`), pruebas en `ShoppingList.test.tsx`, `MenuPlanner.test.tsx`, `storage.menu.test.ts` e `itemParts.test.tsx` (nuevo).
- Validación: ROCK LEE PASS (116 pruebas de los dos archivos, lint, build; suite completa 237 en el intento 1); KAKASHI PASS.
- Paquete B: tres versiones en el canvas (B1 filtros plegados, B2 chips y barra abajo, B3 navegación abajo), pendiente de que el usuario elija.

## 2026-12-08 · T7 · Historial de compras — intento 1 FAIL
- ROCK LEE PASS (284 pruebas, lint, build). KAKASHI FAIL (trampa de foco sin prueba, foco perdido tras desmarcar, foco inicial en "Reemplazar"). DANZO FAIL (borrar sobre estado viejo puede perder compras de otra pestaña; respaldo general >1 MB no se puede recargar; tope de `spent` incoherente; `MAX_PURCHASES` no se aplica al guardar).
- TSUNADE: CULPA CÓDIGO/PRUEBA. Anotado para después: unificar `plural`/`BUTTON` (tercer uso) e ids repetidos dentro de una compra importada.

## 2026-12-08 · T7 · Historial de compras — done (reintento 1)
- Archivos: `src/app/historial/page.tsx`, `PurchaseHistory.tsx` (+test), `ShoppingList.tsx` (Guardar compra de hoy, diálogo de mismo día con foco inicial en Cancelar, confirm de desmarcar con singular, foco al h1), `SectionNav.tsx` (pestaña Historial), `storage.ts` (`lista-mercado:history` v1, respaldos solo de lo quitado, relectura antes de borrar/reemplazar, `MAX_PURCHASES=500` al guardar, `MAX_IMPORT_BYTES=5_000_000`, tope de `spent` coherente, historial opcional en el JSON general), `types.ts`, pruebas en `storage.history.test.ts` (nuevo), `storage.test.ts`, `ShoppingList.test.tsx`.
- Validación: ROCK LEE PASS (294 pruebas, lint, build con /historial), KAKASHI PASS, DANZO PASS.
- Pendientes menores anotados en tasks.md (re-importar "Descargar historial", ids repetidos, `plural` duplicado).

## 2026-12-08 · T13 · Paquete B (B1) — intento 1 FAIL
- ROCK LEE: comandos en verde (312 pruebas, lint, build); FAIL por puntos visuales sin prueba (TSUNADE: ENTORNO, se verifican en navegador). KAKASHI FAIL: role=menu sin teclado de menú, foco con matchMedia en chooseSameDay, "+" leído en el flotante, URL sin restaurar en pruebas.
- TSUNADE: CÓDIGO/PRUEBA; además `pb-24` deja que el flotante tape la última tarjeta con Deshacer visible → `pb-40`. Anotados menores en tasks.md.

## 2026-12-08 · T13 · Paquete B de UX (diseño B1) — done (reintento 1)
- Archivos: `ShoppingList.tsx` (resumen en una línea, menú ⋯ como disclosure, botón "Filtros · N" con panel inferior "Filtros y vista", `FilterControls`, botón flotante "+ Agregar", `pb-40`, foco tras el diálogo de mismo día por ref), `ShoppingList.mobile.test.tsx` (nuevo).
- Validación: ROCK LEE PASS (317 pruebas, lint, build); KAKASHI PASS. Navegador (build de producción en 127.0.0.1:3107, datos sintéticos aislados, borrados al final): a 375×812 el primer producto se ve sin desplazar; con Deshacer visible el aviso ocupa 738–796 px y el flotante 668–716 px, sin tapar la última tarjeta (termina en 603); a 1280 px el escritorio queda igual.

## 2026-12-08 · Validación final INO + JIRAIYA (tras T7, T12, T13)
- JIRAIYA FAIL: pestaña vieja de Mercado pisa cambios de otra (alta, D4); toque fuera del ⋯ activa lo de debajo (media); "Reemplazar" quita todas las compras del día; "Descargar historial" usa estado viejo. Resto de T6–T13 en verde en el navegador (datos dañados, migraciones, JSON, móvil, regresiones).
- INO: además, "Reemplazar" como acción principal sin decir qué se pierde; compras del mismo día indistinguibles al borrar; bordes `comment` 2,76:1 (< 3:1 pedido en T12). Menores anotados en tasks.md.
- El usuario aprobó T14 con ese alcance.

## 2026-12-08 · T14 · intento 1 FAIL
- ROCK LEE PASS (332 pruebas, lint, build), KAKASHI PASS. DANZO FAIL (media): el detalle abierto guarda `bought` viejo si otra pestaña marcó el producto.
- TSUNADE: CÓDIGO; conservar `bought` actual si el usuario no tocó la casilla, con prueba; prueba extra con JSON dañado (no escribe `KEYS.items`, sí respaldo). Bajos anotados en tasks.md.

## 2026-12-08 · T14 · Correcciones de la validación final — done (reintento 1)
- Archivos: `ShoppingList.tsx` y `MenuPlanner.tsx` (listener `storage` que relee sin escribir; capa bajo el menú ⋯; diálogo de mismo día con texto de lo que se reemplaza y "Agregar otra" principal), `ItemDetail.tsx` (conserva `bought` actual si no se tocó la casilla; bordes `fg-dark/60`, placeholder `fg-dark`), `PurchaseHistory.tsx` (Borrar con productos y gasto; descarga relee), `MealEditor.tsx`, `SectionNav.tsx`, `storage.ts` (`export const KEYS`), pruebas en ShoppingList, ShoppingList.mobile, MenuPlanner y PurchaseHistory.
- Validación: ROCK LEE PASS (334 pruebas, lint, build), KAKASHI PASS (contraste 3,77:1 sobre bg, 3,85:1 sobre bg-dark), DANZO PASS en el reintento. Bajos anotados en tasks.md.

## 2026-12-08 · T9 · Historial de precio en el detalle — done
- Archivos: `src/lib/priceHistory.ts` (+test, 20 pruebas), `ItemDetail.tsx` (sección "Historial de precio" con últimas 5, mín/máx, promedio, comparación con el precio actual, tendencia y mini gráfica SVG), `ItemDetail.priceHistory.test.tsx` (10 pruebas).
- Validación: ROCK LEE PASS (364 pruebas, lint, build), KAKASHI PASS. Menores anotados en tasks.md.
- El usuario pidió T15 (pausar productos): sección plegada al final, interruptor solo en el detalle.

## 2026-12-08 · T15 · Pausar productos — done
- Archivos: `types.ts` (`Item.paused`), `storage.ts` (`ITEMS_VERSION=3`, migración v1/v2 con respaldo), `filters.ts`, `ItemDetail.tsx` (interruptor "No lo compro por ahora"), `itemParts.tsx`, `ItemTable.tsx`, `ItemCards.tsx` (prop `paused`), `ShoppingList.tsx` (activos vs pausados, sección plegada "Pausados (N)"), `ShoppingList.paused.test.tsx` (nuevo, 29 pruebas), fixtures con `paused: false`.
- Validación: ROCK LEE PASS (402 pruebas, lint, build), KAKASHI PASS, DANZO PASS. Bajos anotados en tasks.md. Aviso de ROCK LEE: `act(...)` sin envolver en una prueba de pausados.

## 2026-12-08 · QA de JIRAIYA sobre T9 y T15
- PASS: 90 de 93 comprobaciones en navegador (build de producción en 127.0.0.1:3107, datos sintéticos). Sin pérdida de datos ni errores de JS. Migraciones v1/v2→v3, JSON, pausados en las tres vistas, totales, filtros, pestañas, historial de precio con 0–6 compras y regresiones en verde.
- Fallos bajos, ya anotados: reactivar un pausado+comprado vuelve comprado; guardar el detalle en otra pestaña despausa; puntos de la mini gráfica ovalados. Detalle visual: la tabla de Pausados no alinea columnas con la principal.

## 2026-12-08 · T16 · ROCK LEE FAIL descartado por el orquestador
- ROCK LEE: 406 pruebas, lint y build en verde, sin avisos de act; FAIL por falta de prueba de "tocar el interruptor gana" tras una pausa externa.
- Orquestador: con un interruptor de dos estados, el valor del usuario tras tocarlo coincide con el que dejó la otra pestaña, así que esa prueba no distingue la regla; la prueba sugerida esperaba `paused:false`, contrario a lo que hace el usuario. Cubren el caso "encender el interruptor y guardar persiste paused: true", "pausar un producto comprado lo desmarca" y "reactivar desde la sección de pausados".

## 2026-12-08 · T16 · Pausa coherente entre pestañas y al reactivar — done
- Archivos: `ItemDetail.tsx` (`paused` sigue la regla de `bought` de T14; nunca pausado y comprado), `storage.ts` (`toItem` normaliza `paused:true` → `bought:false`), pruebas en `storage.test.ts` y `ShoppingList.paused.test.tsx` (cambios externos en `act`).
- Validación: ROCK LEE comandos en verde (406 pruebas, lint, build; FAIL de cobertura descartado, ver entrada anterior), DANZO PASS.

## 2026-12-08 · Commit bc53802 (T9, T15, T16) publicado en Vercel
- El usuario eligió para T17 la opción 1: vistas "Lista" (tabla ≥640 px, tarjetas en móvil) y "Modo compra".

## 2026-12-08 · T17 · Dos modos de vista: Lista y Modo compra — done
- Archivos: `types.ts` (`View = "list" | "shop"`), `storage.ts` (`parseView` lee "table"/"cards" como "list"), `ShoppingList.tsx` (`VIEWS` con dos opciones; componente `Items`: tabla `max-sm:hidden`, tarjetas `sm:hidden`; sin `matchMedia`), `src/test-utils/viewport.ts` + `vitest.setup.ts` (simulación de ancho en jsdom), pruebas ajustadas.
- Validación: ROCK LEE PASS (418 pruebas, lint, build), KAKASHI PASS. Navegador (build de producción en 127.0.0.1:3107, datos sintéticos borrados al final): a 375 px Lista muestra tarjetas sin desplazamiento horizontal y la vista guardada "cards" abre en Lista; el panel ofrece solo Lista y Modo compra; a 1280 px Lista muestra la tabla, también en Pausados.

## 2026-12-09 · T18 · Pendientes de datos y pestañas — done
- Archivos: `ShoppingList.tsx` (`replaceHistory` para el archivo de solo historial; `editing.snapshot` y pregunta al guardar un producto eliminado en otra pestaña; `pageshow`), `PurchaseHistory.tsx` (aviso de descarga, `pageshow`, `key` con índice), `MenuPlanner.tsx` (`pageshow`), `ShoppingList.data.test.tsx` (nuevo) y pruebas de Menú e Historial.
- El orquestador corrigió antes de validar: "Eliminar producto" no hacía nada si otra pestaña ya lo había eliminado; ahora cierra el detalle (prueba primero).
- Validación: DANZO PASS, con 4 observaciones bajas pasadas al criterio de T19. ROCK LEE FAIL por una prueba faltante (ida y vuelta del archivo de historial). El orquestador la agregó sin pasar por TSUNADE, porque la causa era explícita y no cambiaba código de la app; ROCK LEE revalidó: PASS (443 pruebas, lint). Build en verde.
- Sin verificar en navegador: la restauración real desde la caché de Atrás/Adelante.

## 2026-12-09 · T19 · Pendientes de experiencia, accesibilidad y limpieza — done
- Archivos: `ShoppingList.tsx` (avisos de 6 s, panel, foco, flotante), `MenuPlanner.tsx` ("hoy", editor ligado a su semana), `ItemDetail.tsx` (puntos de la gráfica), `ItemTable.tsx` (`table-fixed` y `colgroup`), `ItemCards.tsx` y `Footer.tsx` (contraste), `PurchaseHistory.tsx`, `storage.ts` (`loadView` sin `fallback`), `shared.ts` (nuevo: `plural` y `BUTTON`), `src/test-utils/contrast.ts` (nuevo) y pruebas.
- "hoy" marca el día de la semana en la semana visible (1 o 2): el menú no tiene fechas (D13), así que no se sabe cuál de las dos es la actual.
- Contraste calculado con los tokens: borde de tarjetas 3,93:1 (antes 1,91); pie 8,10:1 (antes 2,76).
- Navegador (build en 127.0.0.1:3107, datos sintéticos borrados al final; 375, 1000 y 1280 px). El orquestador corrigió cuatro fallos que las pruebas no veían: en Modo compra el flotante centrado tapaba precios (ahora a la izquierda); el aviso de éxito no se veía con la lista desplazada (fijo arriba en móvil, región siempre montada); la lista saltaba arriba al guardar si el navegador no enfoca el botón al tocarlo; un nombre largo sin espacios se salía del aviso.
- Validación: ROCK LEE y KAKASHI PASS, y PASS de nuevo tras esas correcciones (511 pruebas, lint, build).
- Atrás/Adelante (T18): al volver se ven los datos nuevos, pero el navegador recargó la página en vez de restaurarla de su caché; ese camino solo está cubierto por pruebas con eventos simulados.

## 2026-12-09 · T20 · Dividir `ShoppingList.tsx` — done
- `ShoppingList.tsx` pasa de 1059 a 328 líneas. Nuevos: `src/hooks/` (`useShoppingData`, `useNotices`, `useBackup`, `useSavePurchase`) y `ListFilters`, `MoreMenu`, `SameDayDialog`, `SpendSummary`, `ItemsView` en `src/components/`. `shared.ts` suma `PRIMARY`, `randomId` y `today`.
- YAMATO se cortó a mitad por el límite de uso; se retomó desde lo hecho, sin pérdida.
- Validación: ROCK LEE PASS (511 pruebas sin modificar, lint), KAKASHI PASS, build en verde. Navegador (127.0.0.1:3107, datos sintéticos borrados al final): a 375 px marcar, guardar compra, compra del mismo día, filtros, Modo compra, Pausados y cargar historial; a 1280 px tabla y Desmarcar todos.
- Única diferencia: si la lista se vacía y se vuelve a llenar, Pausados aparece cerrado y el panel de filtros no se reabre.
- Para la Fase 2: los hooks importan `plural`, `randomId` y `today` desde `components/shared.ts` (mejor en `src/lib`); sin aserción de texto, desde antes, los avisos "Lista cargada", límite de compras y fallo al guardar compra o historial; `ItemDetail.tsx` sigue en 701 líneas.

## 2026-12-10 · T25 · Bienvenida "Barriga Llena" con usuario de prueba — done (rama `bienvenida-barriga-llena`, sin commit)
- Diseño: el usuario descartó los login A, B y C y eligió una pantalla limpia con un osito propio (no Bubu y Dudu, que tienen dueño) y el nombre "Barriga Llena". Canvas: tableros Welcome, WelcomeEmail y Guest.
- Archivos nuevos: `BearScene.tsx`, `Welcome.tsx`, `AuthGate.tsx`, `GuestNotice.tsx`, `src/hooks/useSession.ts`, `src/lib/auth.ts` (usuario de prueba sintético) y sus pruebas. Cambian `storage.ts` (claves `session` y `guest-notice-seen`, validadas), `types.ts` (`Session`), `layout.tsx` (título, `AuthGate`, pie dentro de la puerta), `SectionNav.tsx` (acceso de invitado o correo con "Salir") y `globals.css` (tokens del osito y de Google, animación).
- Validación: SHIKAMARU y DANZO PASS. KAKASHI FAIL: la escena perdía su descripción dentro del botón; el ancho fijo la recortaba en celulares angostos; la escena quieta seguía animada; faltaban contexto en Mostrar/Ocultar, `<main>`, h1 y `min-h-dvh`. TSUNADE: culpa de CÓDIGO, descartó como fallo la pantalla vacía mientras se lee la sesión (intencional). YAMATO corrigió; KAKASHI dejó solo la sangría, que corrigió el orquestador. ROCK LEE PASS (536 pruebas, lint), build en verde.
- Navegador (build en 127.0.0.1:3107, datos borrados al final): 320, 375 y 1280 px sin desborde; escena de 400 px en computador; la historia llega al osito cocinando; correo con datos falsos da error y con el de prueba entra; Salir y "Sin cuenta · Entrar" vuelven a la bienvenida; invitado ve el aviso y "Entendido" lo cierra; `/menu` y `/historial` sin sesión muestran la bienvenida; no se crearon ni tocaron otras claves.
- Sin verificar: "reducir movimiento" en un navegador real (solo la regla CSS), y lectores de pantalla reales.
- Diferencias aceptadas: el aviso de invitado va arriba de la navegación; su "Crear cuenta" lleva a la bienvenida, no al formulario.
- Ajuste pedido por el usuario tras verla en local: en pantallas anchas el osito del carrito se veía fuera de la escena desde el inicio. Ahora la escena se recorta a su recuadro, el carrito arranca invisible y la cocina se desvanece mientras cruza (cambio de escena) y vuelve con la nevera llena. KAKASHI y ROCK LEE PASS (536 pruebas, lint), build en verde; revisado en navegador a 1324 y 375 px cuadro por cuadro.
- Un servidor de verificación del orquestador quedó vivo en `localhost:3000` y tapó el `npm run dev` del usuario; se cerró. Los servidores propios se apagan por PID del puerto.

## 2026-12-10 · T26 Categorías mejores y propias — done (rama `bienvenida-barriga-llena`, sin commit)
- Archivos: `src/lib/categories.ts` (nuevo), `src/components/CategoriesPanel.tsx` (nuevo), `src/lib/types.ts`, `src/lib/storage.ts`, `src/hooks/useShoppingData.ts`, `src/hooks/useBackup.ts`, `ShoppingList.tsx`, `MoreMenu.tsx`, `ListFilters.tsx`, `ItemDetail.tsx`, `itemParts.tsx` y sus pruebas (nuevas: `categories.test.ts`, `storage.categories.test.ts`, `CategoriesPanel.test.tsx`, `ShoppingList.categories.test.tsx`).
- Lista v4 y historial v2 con migración y copia previa; lista de categorías en `lista-mercado:categories` y en el respaldo JSON. Botón "Categorías" también en la fila de escritorio (el "⋯" es solo móvil). Color de etiqueta por hash del nombre sobre tokens.
- Ronda 1: SHIKAMARU PASS, ROCK LEE PASS (602), KAKASHI FAIL (errores sin `aria-describedby`, validación duplicada), DANZO FAIL (nombres que solo cambian en mayúsculas o espacios dejaban un respaldo que la app no podía volver a cargar; tope de categorías). TSUNADE: CÓDIGO.
- Reintento: se recorta la categoría al leer; repetidos se detectan tras recortar sin pasar a minúsculas (si una copia trae "Otros" y "otros", el usuario las une eliminando una); `reconcileCategories` nunca pasa el tope y solo quita categorías sin uso. KAKASHI, ROCK LEE y DANZO PASS. `npm test` 610 pruebas, lint y build en verde.
- Navegador (127.0.0.1:3107, datos sintéticos, borrados al final): lista v3 vieja se convierte (filtro "Abarrotes" → "Despensa", "Nevera" al final, copia creada); eliminar "Nevera" pide destino y mueve "Leche" a "Lácteos y huevos"; a 375 px "+ Nueva categoría" avisa repetido ("otros") y crea "Snacks" ya elegida, sin desborde.
- Pendiente fuera de T26 (DANZO, ya existía antes): `saveItems` y el alta de productos no limitan a 2000 productos; si se guardaran más, al leer solo se rescatan 2000.

## 2026-12-10 · T28 Que la app se explique sola — done (rama `bienvenida-barriga-llena`, sin commit)
- Usuario confirmó: selector de vista visible en el celular, botón fijo para terminar la compra, frecuencia "Cada semana · Cada 15 días · De vez en cuando" (solo texto) y aviso con Deshacer al pausar.
- Archivos: `src/lib/types.ts` (FREQUENCY_LABELS), `useBackup.ts`, `useSavePurchase.ts`, `ShoppingList.tsx`, `ListFilters.tsx`, `ItemDetail.tsx`, `itemParts.tsx`, `ItemCards.tsx`, `ItemTable.tsx`, `UndoToast.tsx`, `MoreMenu.tsx`, `PurchaseHistory.tsx`, `MealEditor.tsx`, `MenuPlanner.tsx`; prueba nueva `ShoppingList.clarity.test.tsx` y ajustes en otras.
- En el celular "Lista | Modo compra" va en su propia fila bajo el buscador (a 320 px no cabe en la misma). La confirmación del menú usa `window.confirm`, como el detalle. El input oculto de archivo conserva `aria-label="Archivo JSON"`.
- Ronda 1: ROCK LEE PASS (631), SHIKAMARU PASS, KAKASHI FAIL (barra fija tapaba el final en ≥640 px; `Tag` confundía una categoría "Semanal" con frecuencia; aviso sobre la barra; prueba mal nombrada). TSUNADE: CÓDIGO y PRUEBA.
- Reintento: padding inferior según vista, `Tag` con prop `frequency`/`category`, `UndoToast raised` en Modo compra, prueba dividida. KAKASHI y ROCK LEE PASS (633 pruebas, lint); build en verde.
- Navegador (127.0.0.1:3107, datos sintéticos borrados al final): a 1024 px la última fila termina en 546 px y la barra empieza en 695; el aviso de pausa ("… en pausa: no cuenta en los totales ni en la compra. Lo ves en «Pausados».") termina en 672, sobre la barra; categoría "Semanal" se ve tal cual. A 375 px: selector de vista visible, resumen con "5 sin precio", "+ Agregar" sobre la barra, sin desborde, "Eliminar producto" a ancho completo.
- Nota: marcar un producto no muestra aviso; el aviso aparece al pausar o eliminar.

## 2026-12-10 · PR #2 (T25, T26, T28) fusionado y publicado
- Commit d80addc en `bienvenida-barriga-llena`, PR #2 fusionado a main con merge commit 580e0c8 a pedido del usuario. Vercel publicó en producción; https://lista-de-mercado-cyan.vercel.app sirve "Barriga Llena" con la bienvenida y sin errores en consola. No se tocaron datos de producción.

## 2026-12-10 · Arreglo: menú "⋯" cortado en el celular (rama `arreglo-menu-celular`)
- Reportado por el usuario con captura de producción: con letra grande, el resumen largo (T28 sumó "· N sin precio") bajaba el "⋯" a otra fila a la izquierda y su menú se abría fuera de la pantalla.
- Cambio: en móvil el encabezado ya no envuelve (título `min-w-0 flex-1`, menú `shrink-0`); el panel tiene `max-w-[calc(100vw-2rem)]`. Escritorio igual. Archivos: `ShoppingList.tsx`, `MoreMenu.tsx`.
- Navegador (127.0.0.1:3107, 78 productos sintéticos, 73 sin precio, Modo compra): a 360 px con letra 100% y 130% el botón queda en la fila del título y el panel dentro de la pantalla; a 1280 px sin cambios. Pruebas de ShoppingList (191) y lint en verde; build en verde.

## 2026-12-14 · T29 Celular más cómodo — done (rama `mejoras-celular`, PR abierto, sin fusionar)
- Aprobado por el usuario con el diseño del celular (modo lista y modo compra). Pidió no dañar el escritorio, llevar la misma barra al escritorio y decidir si los filtros van en ella (no van: D24).
- Archivos: `SectionNav.tsx` (barra con ☰ y panel lateral), `BearScene.tsx` (`BearFace`), `ShoppingList.tsx`, `ItemCards.tsx`, `ItemTable.tsx`, `ItemsView.tsx`, `itemParts.tsx`, `ListFilters.tsx`, `ItemDetail.tsx`, `MenuPlanner.tsx`, `PurchaseHistory.tsx`, `useShoppingData.ts`, `categories.ts`, `storage.ts`, `seed-items.json`; se borra `MoreMenu.tsx`. Pruebas nuevas: `ShoppingList.quick.test.tsx`, `storage.seed.test.ts`; ayudante `test-utils/menu.ts`.
- Datos: lista v5 y categorías v2 con copia antes de migrar (D4, D23); filtros de Lista en clave nueva, los de Modo compra en la de siempre (D24). Ejemplos de primera visita (D6).
- `npx vitest run` 659 pruebas, lint y build en verde.


## 2026-12-15 · PR #4 (T29) fusionado y publicado; arreglo del pie en el celular (rama `arreglo-boton-agregar`)
- PR #4 unido a main con merge commit b622afc a pedido del usuario; Vercel publicó producción. Revisado en vivo a 500 px y 1280 px.
- Visto en vivo: en el celular, con una lista corta, el botón Agregar tapaba "Licencia MIT" del pie. Cambio: el espacio para lo fijo de abajo pasa de `main` (`pb-40`) al pie (`Footer.tsx`), según `data-bottom-ui` de `main` (Lista `pb-24`, Modo compra `pb-40`, solo bajo 640 px). Con la lista vacía no hay nada fijo y el pie no suma espacio. Escritorio igual.
- `npx vitest run` 661 pruebas, lint y build en verde.
- Pedido del usuario en la misma rama: "Reanudar todos (N)" en las acciones con lo filtrado cuando el filtro incluye pausados; en las filas del celular en Lista, Pausar, Editar y Eliminar a la vista (se quita el menú ⋯) y sin cantidad ni precio, que siguen en Modo compra y en el detalle (D24 actualizada). Íconos `EditIcon` y `TrashIcon` compartidos con la tabla. Escritorio igual.
- `npx vitest run` 665 pruebas, lint y build en verde.

## 2026-12-27 · T30 · Modo compra como vista principal — done (rama `modo-compra-principal`, PR #6)
- Primer intento hecho sobre un `main` local viejo (sin T29): el PR #6 quedó con conflictos. Se trajo `main` a la rama tomando su versión completa y T30 se rehízo encima.
- Archivos: `types.ts` (`View = "shop" | "organize"`), `storage.ts` (solo `organize`/`shop`; lo demás → `shop`; `filtersKey` igual, así los filtros de Organizar siguen en `filters-list`), `useShoppingData.ts` (filtros por vista `shop`/`organize`, inicio en `shop`), `ListFilters.tsx`, `ShoppingList.tsx` (aviso desde `toggle()` y `save()`), `Footer.tsx` (`data-bottom-ui="organize"`), comentarios en `ItemsView.tsx` e `ItemCards.tsx`; nuevos `ShopHint.tsx`, `useShopHint.ts`, `ShoppingList.shopMode.test.tsx`. Las pruebas existentes fijan `organize` en su `beforeEach`.
- Aviso en `top-[4.5rem]` bajo la barra fija (z-30, bajo la barra, el panel ☰ y los diálogos); cerrar enfoca el título sin desplazar.
- Validación: ROCK LEE PASS (`npm test` 690 pruebas, lint, build), KAKASHI PASS. Del primer intento (sobre el main viejo) quedaron aplicadas las correcciones de KAKASHI (aviso desde el detalle, `preventScroll`).
- Navegador (build en 127.0.0.1:3107, 12 productos sintéticos, borrados al final; 320 y 1280 px): vista vieja "list" abre en Modo compra; el filtro guardado de Lista ("Despensa") aparece en Organizar ("Filtros · 1"); el aviso sale al marcar por el emoji y por la casilla de la tabla, una sola vez; cerrarlo deja la página en 500 px y el foco en el título; "Ir a Modo compra" cambia y guarda la vista; sin desborde horizontal a 320 px. Mientras está abierto cubre el título y el selector (celular) o parte de los filtros (computador).
- Observaciones de KAKASHI, no bloqueantes: la prueba "no aparece al marcar en Modo compra" no cubre la guarda `view === "organize"`; `README.md` aún dice "Descargar/Cargar JSON" (anterior a T30).

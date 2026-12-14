# Log

Entradas del 2026-12-08 y 2026-12-09: en `brain/archivo/log-2026-12-08-a-09.md`.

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

# Backlog

Estados: `pending` · `in_progress` · `blocked` · `done` · `descartada`
Responsable: **usuario** (requiere su cuenta o datos privados) · **agente** (vía `/hiruzen`).

**Siguiente:** diseñar T29 en el canvas (celular más cómodo, prioritaria) y que el usuario elija; luego su criterio. Después T27 (configuración del hogar) y Firebase (T21 a T24).

## Fase 1 — MVP local (localStorage)

Tareas T1 a T20 (y T2.1, P1): todas `done`; el detalle está en `brain/archivo/tareas-fase1.md`.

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

### T29 · Celular más cómodo — `pending` · PRIORITARIA (pedido del usuario, 2026-12-10)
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

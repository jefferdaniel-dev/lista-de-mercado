# Reglas del proyecto

Proyecto: lista del mercado web y móvil (responsive). Vista de tabla y vista de tarjetas, filtros con actualización inmediata y botón para desmarcar todos los comprados. Por ahora los datos viven en el navegador (`localStorage`).
Stack: Next.js (App Router) + TypeScript + Tailwind CSS, desplegable en Vercel. Pruebas con Vitest + Testing Library. Colores del tema Tokyo Night (VS Code).
Fases futuras (no se construyen antes de su tarea): Firebase (Auth + Firestore, una lista por usuario), agente con LangGraph y scraping de precios (Olímpica, Carulla, Jumbo, S Mercado) para comparar.

## Comandos
- `npm run dev` — servidor local en http://localhost:3000
- `npm run build` — build de producción (lo que corre Vercel)
- `npm run lint` — ESLint
- `npm test` — Vitest una vez; `npx vitest run <ruta>` para un solo archivo

## Comunicación
- Español, directo, sin relleno. Explica un tecnicismo en una frase la primera vez.
- Agrupa las preguntas al usuario en un solo mensaje, ordenadas por lo que más bloquea.
- Si hay una forma más simple de lograr lo mismo, dilo antes de seguir.

## Flujo de trabajo (orquestador + subagentes)
- Trabajo guiado por `brain/tasks.md`. Una tarea a la vez, vía `/hiruzen` (orquestador).
- HIRUZEN delega: YAMATO implementa; ROCK LEE corre pruebas y build; SHIKAMARU vigila el alcance; DANZO la seguridad; KAKASHI las buenas prácticas de front; TSUNADE diagnostica un FAIL antes de reintentar. Bajo pedido del usuario: INO audita la UX/UI y JIRAIYA hace QA funcional, ambos en el navegador.
- Antes de escribir el criterio de una tarea nueva, confirmar con el usuario el comportamiento esperado en sus propias palabras; si admite dos lecturas, preguntar.
- Leer `brain/decisions.md` y las últimas entradas de `brain/log.md` antes de empezar. Lo terminado y el log viejo van a `brain/archivo/` (no se lee en cada tarea).
- Prueba primero (falla), luego el código mínimo que la hace pasar.
- Al validar se corre solo el archivo de prueba tocado (`npx vitest run <ruta>`), más `npm run build` si cambió código de la app.
- Al terminar: actualizar estado en `brain/tasks.md` y agregar entrada en `brain/log.md`.

## Validación proporcional
- Ronda completa (ROCK LEE, SHIKAMARU, DANZO, KAKASHI) si el cambio toca autenticación, Firebase, variables de entorno, despliegue o permisos de `.claude/`.
- En los demás cambios con código: ROCK LEE y uno más según el riesgo (KAKASHI para UI, SHIKAMARU para alcance). Solo documentación: SHIKAMARU o KAKASHI.
- En un reintento repite quien dio FAIL y ROCK LEE si cambió algo que se ejecuta.
- El orquestador compara cada informe con el diff y la salida real; no repite pruebas que ya corrió un validador salvo que algo no cuadre.

## Alcance mínimo
- Implementar solo lo que pide el criterio de aceptación de la tarea actual.
- Sin archivos, funciones, dependencias ni configuración que la tarea no use; sin abstracciones "por si acaso".
- El acceso a datos vive en un solo módulo (`src/lib/storage.ts`) para que Firebase lo reemplace después sin tocar la UI; no se crean interfaces ni capas extra para eso.
- Los datos del usuario nunca se pierden (D4): cambiar el modelo `Item` exige subir la versión y migrar en `storage.ts` con prueba; nunca se reemplazan datos guardados por los de ejemplo.

## Seguridad
- Nunca leer, imprimir, copiar ni commitear `.env*` ni secretos. Las variables se documentan en `.env.example` sin valores reales.
- La configuración de Firebase y claves de IA vendrán de variables de entorno; las claves de servidor nunca con prefijo `NEXT_PUBLIC_`.
- Los datos de ejemplo son sintéticos.

## Código
- UI en español; código e identificadores en inglés.
- Componentes de cliente (`"use client"`) solo donde haya estado o eventos.
- Colores siempre desde los tokens del tema (`src/app/globals.css`); nada de hex sueltos en componentes.
- Accesible: controles con label, botones con texto o `aria-label`, foco visible, contraste del tema.
- Responsive mobile-first: la tabla se desplaza en horizontal en pantallas angostas; las tarjetas pasan a una columna.
- Sin comentarios dirigidos a agentes ni notas de proceso. Comentarios solo para un "por qué" no obvio.
- Pruebas con Testing Library por rol, label o texto; sin `setTimeout` como espera.

## Reportes de agentes
- Conclusión, no volcado. Evidencia citable (`ruta:línea` o salida del comando).
- Separar lo confirmado de lo supuesto. Nunca reportar en verde lo que no se corrió.
- Si la premisa de la tarea es falsa, decirlo y detenerse.

## Git
- Commits, push y despliegues (`vercel`, `gh`) solo cuando el usuario lo pida.
- Nunca reescribir historia ni forzar push.

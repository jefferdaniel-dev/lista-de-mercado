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

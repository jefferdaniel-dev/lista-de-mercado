<p align="center">
  <img src="docs/banner.svg" alt="Lista del mercado: del menú al carrito, sin perder la cuenta" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white" alt="TypeScript 5">
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/pruebas-334_%E2%9C%93-3fb950?logo=vitest&logoColor=white" alt="334 pruebas">
  <img src="https://img.shields.io/badge/Vercel-Hobby-000000?logo=vercel&logoColor=white" alt="Vercel Hobby">
  <img src="https://img.shields.io/badge/costo-%240_%C2%B7_capa_gratuita-9d7cd8" alt="Costo: $0, capa gratuita">
</p>

<p align="center">
  <a href="https://lista-de-mercado-cyan.vercel.app">🌐 Abrir la app</a> · <a href="#️-cómo-funciona">⚙️ Cómo funciona</a> · <a href="#️-cómo-se-llevará-a-cabo">🗺️ Hoja de ruta</a> · <a href="#-empezar">🚀 Empezar</a>
</p>

## ✨ Qué hace

<table>
  <tr>
    <td width="50%">📋 <b>Tabla, tarjetas y modo compra</b><br>Tres vistas: planear en el computador y marcar rápido en el supermercado.</td>
    <td width="50%">⚡ <b>Filtros al instante</b><br>Con "Ocultar comprados", lo que marcas desaparece en el momento. "Desmarcar todos" deja la canasta lista para el siguiente mercado.</td>
  </tr>
  <tr>
    <td>💰 <b>Precios y gasto en vivo</b><br>Precio por kg o total, descuentos, y cuánto llevas gastado y cuánto falta.</td>
    <td>🍽️ <b>Menú de dos semanas</b><br>7 días × 5 comidas, con un plato aparte y opcional para el bebé.</td>
  </tr>
  <tr>
    <td>💾 <b>Tus datos no se pierden</b><br>Guardado versionado con respaldo automático, y descarga o carga en JSON.</td>
    <td>🌙 <b>Tema Tokyo Night</b><br>Los colores del tema de VS Code, accesible y responsive.</td>
  </tr>
</table>

## 🎬 Así se usa

<table>
  <tr>
    <td width="40%" align="center">
      <img src="docs/demo.gif" alt="Demo en el celular: marcar productos, ocultar comprados, poner precio con descuento y planear una comida del menú" width="300">
    </td>
    <td>
      <ol>
        <li><b>Marcas ✓</b> lo que echas al carrito y el <b>Gastado</b> sube al instante.</li>
        <li><b>"Ocultar comprados"</b> deja a la vista solo lo que falta.</li>
        <li><b>Tocas un producto</b> para poner el precio por kg y un <b>descuento</b>; el total se recalcula mientras escribes.</li>
        <li>En <b>Menú</b> eliges el día, escribes el plato y, si el bebé come lo mismo, lo marcas con un toque.</li>
        <li>Cambias a la <b>Semana 2</b>, la del mercado pequeño.</li>
      </ol>
    </td>
  </tr>
</table>

<details>
<summary>🖥️ Ver en computador</summary>
<br>
<p align="center">
  <img src="docs/screenshots/escritorio-tarjetas.png" alt="Vista de tarjetas en escritorio con el resumen de gasto" width="100%">
</p>
<p align="center">
  <img src="docs/screenshots/escritorio-menu.png" alt="Menú de la semana en escritorio" width="100%">
</p>
</details>

<sub>La demo y las capturas usan datos de ejemplo.</sub>

## ⚙️ Cómo funciona

<p align="center">
  <img src="docs/flujo.svg" alt="Flujo: planeas el menú, armas la lista, compras y se guarda solo" width="100%">
</p>

- **Ciclo de dos semanas.** La Semana 1 es el mercado grande: productos *Semanal* y *Quincenal*, incluidas las carnes. La Semana 2 es el mercado pequeño: solo productos *Semanal*.
- **Precio a tu manera.** Cada producto tiene cantidad o peso, unidad, precio por unidad o total, y descuento en % o en pesos. Arriba ves **Gastado**, **Por comprar** y **Total lista**.
- **Sin servidor, por ahora.** Todo vive en tu navegador (`localStorage`) con formato versionado.
  - Si un dato se daña, se conservan los válidos y el original se respalda antes de escribir.
  - Si cambia el formato, se migra sin perder nada.
- **Copia de seguridad.** "Descargar JSON" guarda tu lista y "Cargar JSON" la restaura en otro dispositivo.

## 🗺️ Cómo se llevará a cabo

| Fase | Qué trae | Estado |
|---|---|---|
| **1 · MVP local** | Lista, filtros, precios, menú de dos semanas y datos en el navegador | ✅ Hecho |
| **2 · Firebase** | Inicio de sesión y una lista por usuario en Firestore, sincronizada entre dispositivos | 🔜 Siguiente |
| **3 · IA y precios** | Un agente con LangGraph arma el mercado a partir del menú y compara precios en Olímpica, Carulla, Jumbo y S Mercado | 🧪 Planeado |

Todo usa planes gratuitos: Vercel Hobby y Firebase Spark.

## 🚀 Empezar

```bash
git clone https://github.com/jefferdaniel-dev/lista-de-mercado.git
cd lista-de-mercado
npm install
npm run dev      # http://localhost:3000
```

| Comando | Para qué |
|---|---|
| `npm run dev` | Servidor local |
| `npm test` | Pruebas (Vitest + Testing Library) |
| `npm run lint` | ESLint |
| `npm run build` | Build de producción, el mismo que corre Vercel |

La app arranca vacía. Agrega productos o carga un JSON con "Cargar JSON".

## 🥷 Cómo se construye

Cada tarea pasa por un equipo de agentes de [Claude Code](https://claude.com/claude-code). Escriben la prueba primero y guardan su memoria en [`brain/`](brain), con tareas, decisiones y bitácora.

| Agente | Rol |
|---|---|
| 🧙 **HIRUZEN** | Orquestador: toma una tarea de `brain/tasks.md`, delega y decide |
| 🌳 **YAMATO** | Implementa, con la prueba primero |
| 🥋 **ROCK LEE** | Corre pruebas, lint y build |
| 🦌 **SHIKAMARU** | Vigila que no se haga más de lo pedido |
| 🕶️ **DANZO** | Seguridad: secretos, datos y XSS |
| 👁️ **KAKASHI** | Buenas prácticas de front y accesibilidad |
| 🌸 **INO** | Auditoría de UX/UI: usa la app como un usuario real, bajo pedido |
| 🐸 **JIRAIYA** | QA funcional en el navegador: casos límite, datos y regresiones, bajo pedido |
| 💉 **TSUNADE** | Diagnostica un fallo antes de reintentar |

Las reglas del proyecto están en [`CLAUDE.md`](CLAUDE.md) y los agentes en [`.claude/agents/`](.claude/agents).

## 🧰 Stack

Next.js (App Router) · React · TypeScript · Tailwind CSS · Vitest + Testing Library · Vercel

## 📄 Licencia

MIT © 2026 [jefferdaniel-dev](https://github.com/jefferdaniel-dev). Ver [LICENSE](LICENSE).

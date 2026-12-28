<div align="center">

<img src="docs/readme/portada.svg" alt="Lista del mercado: del menú al carrito, sin perder la cuenta" width="100%">

<p><b>Del menú al carrito, sin perder la cuenta.</b><br>Planea el menú de dos semanas, arma la lista y lleva en el supermercado cuánto vas gastando y cuánto falta.</p>

<p>
<img src="https://img.shields.io/badge/Next.js-F7768E?style=flat-square&logo=nextdotjs&logoColor=1A1B26" alt="Next.js">
<img src="https://img.shields.io/badge/React-F7768E?style=flat-square&logo=react&logoColor=1A1B26" alt="React">
<img src="https://img.shields.io/badge/TypeScript-7AA2F7?style=flat-square&logo=typescript&logoColor=1A1B26" alt="TypeScript">
<img src="https://img.shields.io/badge/Tailwind_CSS-F7768E?style=flat-square&logo=tailwindcss&logoColor=1A1B26" alt="Tailwind CSS">
<img src="https://img.shields.io/badge/Vitest-9ECE6A?style=flat-square&logo=vitest&logoColor=1A1B26" alt="Vitest">
<img src="https://img.shields.io/badge/Vercel-7DCFFF?style=flat-square&logo=vercel&logoColor=1A1B26" alt="Vercel">
<img src="https://img.shields.io/badge/Claude_Code-BB9AF7?style=flat-square&logo=anthropic&logoColor=1A1B26" alt="Claude Code">
</p>

<a href="https://lista-de-mercado-cyan.vercel.app">🌐 Abrir la app</a> · <a href="#-así-se-ve">🎬 Así se ve</a> · <a href="#-qué-hace">✨ Qué hace</a> · <a href="#️-cómo-funciona">⚙️ Cómo funciona</a> · <a href="#-empezar">🚀 Empezar</a> · <a href="#-pendientes">✅ Pendientes</a>

</div>

## 🎬 Así se ve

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

## 🧪 Pruebas

Cada tarea se escribe con la prueba primero. Las pruebas usan Vitest y Testing Library, y antes de subir un cambio corren también el lint y el build:

```bash
npm test
npm run lint
npm run build
```

## ✅ Pendientes

- [x] **Fase 1 · MVP local:** lista, filtros, precios, menú de dos semanas y datos en el navegador
- [ ] **Fase 2 · Firebase:** inicio de sesión y una lista por usuario en Firestore, sincronizada entre dispositivos
- [ ] **Fase 3 · IA y precios:** un agente con LangGraph arma el mercado a partir del menú y compara precios en Olímpica, Carulla, Jumbo y S Mercado

Todo usa planes gratuitos: Vercel Hobby y Firebase Spark.

## 📚 Documentación

| Archivo | Qué tiene |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Reglas del proyecto |
| [.claude/agents/](.claude/agents) | Los agentes que construyen la app |
| [brain/](brain) | Tareas, decisiones y bitácora |

### Cómo se construye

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

## 📄 Licencia

MIT © 2026 [jefferdaniel-dev](https://github.com/jefferdaniel-dev). Ver [LICENSE](LICENSE).

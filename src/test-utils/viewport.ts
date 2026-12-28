// jsdom no aplica Tailwind: este CSS imita las reglas responsive de la lista para que
// solo una de las dos presentaciones (tabla o tarjetas) quede accesible, como en el navegador.
// También esconde en escritorio lo fijo de celular (el botón redondo de agregar).
const RULES = {
  wide: String.raw`.sm\:hidden > ul, .sm\:hidden.fixed { display: none; }`,
  narrow: String.raw`.max-sm\:hidden { display: none; }`,
};

export function setViewport(size: keyof typeof RULES) {
  let style = document.getElementById("viewport-sim");
  if (!style) {
    style = document.createElement("style");
    style.id = "viewport-sim";
    document.head.appendChild(style);
  }
  style.textContent = RULES[size];
}

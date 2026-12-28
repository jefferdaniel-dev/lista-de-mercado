const LINK = "underline underline-offset-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-blue";

export default function Footer() {
  return (
    // En el celular, Mercado deja cosas fijas abajo: el pie suma espacio para que no tapen el texto ni el último producto.
    <footer className="mt-auto border-t border-bg-highlight px-4 py-4 text-center text-xs text-fg-dark max-sm:[main[data-bottom-ui=organize]~&]:pb-24 max-sm:[main[data-bottom-ui=shop]~&]:pb-40">
      © 2026{" "}
      <a href="https://github.com/jefferdaniel-dev" target="_blank" rel="noopener noreferrer" className={LINK}>
        jefferdaniel-dev
      </a>{" "}
      ·{" "}
      <a
        href="https://github.com/jefferdaniel-dev/lista-de-mercado/blob/main/LICENSE"
        target="_blank"
        rel="noopener noreferrer"
        className={LINK}
      >
        Licencia MIT
      </a>
    </footer>
  );
}

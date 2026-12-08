import Link from "next/link";

const LINKS = [
  { id: "mercado", href: "/", icon: "🛒", label: "Mercado" },
  { id: "menu", href: "/menu", icon: "🍽️", label: "Menú" },
] as const;

export default function SectionNav({ current }: { current: "mercado" | "menu" }) {
  return (
    <nav
      aria-label="Secciones"
      className="flex w-fit gap-1 rounded-xl border border-terminal-black p-1"
    >
      {LINKS.map((link) => (
        <Link
          key={link.id}
          href={link.href}
          aria-current={link.id === current ? "page" : undefined}
          className={`flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold ${
            link.id === current ? "bg-blue text-bg-dark" : "text-fg-dark hover:text-fg"
          }`}
        >
          <span aria-hidden="true">{link.icon}</span>
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

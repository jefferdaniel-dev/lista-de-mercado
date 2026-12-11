"use client";

import Link from "next/link";
import { useSession } from "@/hooks/useSession";
import { saveSession } from "@/lib/storage";

const LINKS = [
  { id: "mercado", href: "/", icon: "🛒", label: "Mercado" },
  { id: "menu", href: "/menu", icon: "🍽️", label: "Menú" },
  { id: "historial", href: "/historial", icon: "🧾", label: "Historial" },
] as const;

const leave = () => saveSession(null);

export default function SectionNav({ current }: { current: "mercado" | "menu" | "historial" }) {
  const { session } = useSession();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav aria-label="Secciones" className="flex w-fit gap-1 rounded-xl border border-fg-dark/60 p-1">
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
      {session?.kind === "test" && (
        <div className="flex items-center gap-3 text-sm text-fg-dark">
          <span className="min-w-0 break-all">{session.email}</span>
          <button type="button" onClick={leave} className="min-h-11 px-1 font-semibold text-blue hover:text-cyan">
            Salir
          </button>
        </div>
      )}
      {session?.kind === "guest" && (
        <button type="button" onClick={leave} className="min-h-11 text-sm text-fg-dark hover:text-fg">
          Sin cuenta · <span className="font-semibold text-blue">Entrar</span>
        </button>
      )}
    </div>
  );
}

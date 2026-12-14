"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useSession } from "@/hooks/useSession";
import { saveSession } from "@/lib/storage";
import { BearFace } from "./BearScene";

const LINKS = [
  { id: "mercado", href: "/", icon: "🛒", label: "Mercado" },
  { id: "menu", href: "/menu", icon: "🍽️", label: "Menú" },
  { id: "historial", href: "/historial", icon: "🧾", label: "Historial" },
] as const;

type Section = (typeof LINKS)[number]["id"];

export type MenuAction = { label: string; onSelect: () => void };

const leave = () => saveSession(null);

const ICON_BUTTON =
  "flex size-11 flex-none items-center justify-center rounded-lg text-fg hover:bg-bg-highlight focus-visible:outline-2 focus-visible:outline-blue";

function Links({ current, stacked = false }: { current: Section; stacked?: boolean }) {
  return (
    <nav aria-label="Secciones" className={stacked ? "flex flex-col gap-1" : "flex gap-1"}>
      {LINKS.map((link) => (
        <Link
          key={link.id}
          href={link.href}
          aria-current={link.id === current ? "page" : undefined}
          className={`flex items-center gap-2 rounded-lg font-semibold ${
            stacked ? "h-12 px-3 text-base" : "h-10 px-3.5 text-sm"
          } ${link.id === current ? "bg-blue text-bg-dark" : "text-fg-dark hover:bg-bg-highlight hover:text-fg"}`}
        >
          <span aria-hidden="true">{link.icon}</span>
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

function Account({ stacked = false }: { stacked?: boolean }) {
  const { session } = useSession();
  if (session?.kind === "test") {
    return (
      <div className={`flex items-center gap-3 text-sm text-fg-dark ${stacked ? "justify-between" : ""}`}>
        <span className="min-w-0 break-all">{session.email}</span>
        <button type="button" onClick={leave} className="min-h-11 px-1 font-semibold text-blue hover:text-cyan">
          Salir
        </button>
      </div>
    );
  }
  if (session?.kind === "guest") {
    return (
      <button type="button" onClick={leave} className="min-h-11 text-left text-sm text-fg-dark hover:text-fg">
        Sin cuenta · <span className="font-semibold text-blue">Entrar</span>
      </button>
    );
  }
  return null;
}

function SideMenu({
  current,
  actions,
  onClose,
}: {
  current: Section;
  actions: MenuAction[];
  onClose: () => void;
}) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.querySelector<HTMLElement>("button")?.focus();
  }, []);
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-bg-dark/80"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex h-full w-[min(20rem,85vw)] flex-col gap-5 overflow-y-auto border-l border-bg-highlight bg-bg p-4 shadow-2xl"
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
          if (e.key === "Tab") {
            const focusable = [...e.currentTarget.querySelectorAll<HTMLElement>("a, button:not(:disabled)")];
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }
        }}
      >
        <div className="flex items-center gap-2.5">
          <BearFace className="w-9" />
          <h2 id={titleId} className="flex-1 text-lg font-bold">
            Barriga Llena
          </h2>
          <button type="button" aria-label="Cerrar menú" onClick={onClose} className={ICON_BUTTON}>
            <span aria-hidden="true" className="text-xl">
              ✕
            </span>
          </button>
        </div>
        <div className="flex flex-col gap-1.5">
          <p className="px-3 text-xs font-semibold tracking-wide text-fg-dark">SECCIONES</p>
          <Links current={current} stacked />
        </div>
        {actions.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <p className="px-3 text-xs font-semibold tracking-wide text-fg-dark">AJUSTES</p>
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={() => {
                  onClose();
                  action.onSelect();
                }}
                className="h-12 rounded-lg px-3 text-left text-base text-fg hover:bg-bg-highlight"
              >
                {action.label}
              </button>
            ))}
          </div>
        )}
        <div className="mt-auto border-t border-bg-highlight px-3 pt-3">
          <Account stacked />
        </div>
      </div>
    </div>
  );
}

// Barra de arriba de todas las secciones. En celular las secciones y los ajustes van en el menú ☰;
// en escritorio las secciones y la cuenta se ven siempre, y ☰ solo aparece si hay ajustes.
export default function SectionNav({ current, actions = [] }: { current: Section; actions?: MenuAction[] }) {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  function close() {
    setOpen(false);
    menuButton.current?.focus();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-bg-highlight bg-bg-dark">
      <div className="mx-auto flex h-15 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-blue"
        >
          <BearFace className="w-9 flex-none" />
          <span className="truncate text-lg font-bold text-fg">Barriga Llena</span>
        </Link>
        <div className="ml-auto flex items-center gap-4 max-sm:hidden">
          <Links current={current} />
          <Account />
        </div>
        <button
          ref={menuButton}
          type="button"
          aria-label="Abrir menú"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className={`${ICON_BUTTON} ml-auto sm:ml-0 ${actions.length === 0 ? "sm:hidden" : ""}`}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>
      {open && <SideMenu current={current} actions={actions} onClose={close} />}
    </header>
  );
}

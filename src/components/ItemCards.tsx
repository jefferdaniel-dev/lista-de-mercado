"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Item } from "@/lib/types";
import { CheckCircle, PauseButton, Price, StatusPill, Tag, quantityLabel } from "./itemParts";

type Props = {
  items: Item[];
  variant: "cards" | "shop";
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  onDelete?: (id: string) => void;
  onPause?: (id: string) => void;
  paused?: boolean;
};

const MENU_ITEM = "h-11 w-full rounded-lg px-3 text-left text-sm hover:bg-bg-highlight";

// ⋯ de cada fila de la Lista: Editar y Eliminar, para que la fila no se llene de botones.
function RowMenu({ item, onOpen, onDelete }: { item: Item; onOpen: (id: string) => void; onDelete: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function run(action: () => void) {
    setOpen(false);
    button.current?.focus();
    action();
  }

  return (
    // Abierto sube por encima de las filas de abajo, que también tienen botones con z-10.
    <div className={`relative flex-none ${open ? "z-40" : "z-10"}`}>
      <button
        ref={button}
        type="button"
        aria-label={`Más opciones: ${item.name}`}
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)}
        className="flex size-11 items-center justify-center rounded-lg text-xl text-fg-dark hover:bg-bg-highlight"
      >
        <span aria-hidden="true">⋯</span>
      </button>
      {open && <div aria-hidden="true" onClick={() => setOpen(false)} className="fixed inset-0 z-20" />}
      {open && (
        <div
          id={menuId}
          className="absolute right-0 top-full z-30 mt-1 flex w-40 flex-col rounded-xl border border-fg-dark/60 bg-bg-dark p-1 shadow-2xl"
        >
          <button type="button" onClick={() => run(() => onOpen(item.id))} className={`${MENU_ITEM} text-fg`}>
            Editar
          </button>
          <button type="button" onClick={() => run(() => onDelete(item.id))} className={`${MENU_ITEM} text-red`}>
            Eliminar
          </button>
        </div>
      )}
    </div>
  );
}

const CHECK = (
  <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12l5 5L20 7" />
  </svg>
);

// Filas compactas para celular. El botón del nombre se estira (after:inset-0) para que tocar la fila
// abra el detalle; los botones de la fila quedan por encima (z-10) y hacen solo lo suyo.
// En la Lista el emoji es el botón de comprado; en Modo compra lo es el círculo de la derecha.
export default function ItemCards({ items, variant, onToggle, onOpen, onDelete, onPause, paused = false }: Props) {
  const shop = variant === "shop";
  return (
    <ul className="flex flex-col rounded-xl border border-bg-highlight">
      {items.map((item) => (
        <li
          key={item.id}
          className={`relative flex min-h-16 items-center gap-3 border-b border-bg-highlight px-3 py-2.5 first:rounded-t-xl last:rounded-b-xl last:border-b-0 hover:bg-bg-highlight/60 ${
            item.bought ? "bg-bg-dark" : "bg-bg"
          }`}
        >
          {shop || paused ? (
            <span
              aria-hidden="true"
              className={`flex size-11 flex-none items-center justify-center text-3xl leading-none ${item.bought ? "opacity-60" : ""}`}
            >
              {item.emoji}
            </span>
          ) : (
            <button
              type="button"
              aria-label={`Comprado: ${item.name}`}
              aria-pressed={item.bought}
              onClick={() => onToggle(item.id)}
              className={`relative z-10 flex size-11 flex-none items-center justify-center rounded-full text-2xl leading-none ${
                item.bought ? "bg-bg-highlight" : "border border-fg-dark/60 bg-bg-highlight/40 hover:border-green"
              }`}
            >
              <span aria-hidden="true" className={item.bought ? "opacity-60" : ""}>
                {item.emoji}
              </span>
              {item.bought && (
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full bg-green text-bg-dark ring-2 ring-bg-dark"
                >
                  {CHECK}
                </span>
              )}
            </button>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.focus();
                  onOpen(item.id);
                }}
                className={`min-w-0 truncate text-left text-base font-semibold after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-blue ${
                  item.bought ? "text-fg-dark line-through" : "text-fg"
                }`}
              >
                {item.name}
              </button>
              <Price item={item} className={item.bought ? "opacity-70" : ""} />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-sm text-fg-dark">
              <span className="mr-0.5">{quantityLabel(item)}</span>
              {!shop && <StatusPill item={item} />}
              {!shop && <Tag frequency={item.frequency} />}
              <Tag category={item.category} />
            </div>
          </div>
          {shop && !paused && (
            <CheckCircle
              checked={item.bought}
              label={`Comprado: ${item.name}`}
              onToggle={() => onToggle(item.id)}
              className="relative z-10"
            />
          )}
          {!shop && onPause && <PauseButton item={item} onPause={onPause} className="relative z-10" />}
          {!shop && onDelete && <RowMenu item={item} onOpen={onOpen} onDelete={onDelete} />}
        </li>
      ))}
    </ul>
  );
}

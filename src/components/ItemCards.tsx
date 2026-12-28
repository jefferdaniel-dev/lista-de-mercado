"use client";

import type { Item } from "@/lib/types";
import { CheckCircle, EditIcon, PauseButton, Price, StatusPill, Tag, TrashIcon, quantityLabel } from "./itemParts";

type Props = {
  items: Item[];
  variant: "cards" | "shop";
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  onDelete?: (id: string) => void;
  onPause?: (id: string) => void;
  paused?: boolean;
};

const ICON_BUTTON = "inline-flex size-11 flex-none items-center justify-center rounded-lg hover:bg-bg-highlight";

const CHECK = (
  <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12l5 5L20 7" />
  </svg>
);

// Filas compactas para celular. El botón del nombre se estira (after:inset-0) para que tocar la fila
// abra el detalle; los botones de la fila quedan por encima (z-10) y hacen solo lo suyo.
// En Organizar el emoji es el botón de comprado y a la derecha van Pausar, Editar y Eliminar a la vista;
// la cantidad y el precio solo salen en Modo compra, para que el nombre tenga espacio.
// En Modo compra el botón de comprado es el círculo de la derecha.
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
              {shop && <Price item={item} className={item.bought ? "opacity-70" : ""} />}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-sm text-fg-dark">
              {shop && <span className="mr-0.5">{quantityLabel(item)}</span>}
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
          {!shop && (
            <div className="relative z-10 -mr-1.5 flex flex-none items-center">
              {onPause && <PauseButton item={item} onPause={onPause} />}
              <button
                type="button"
                aria-label={`Editar ${item.name}`}
                title="Editar"
                onClick={(e) => {
                  e.currentTarget.focus();
                  onOpen(item.id);
                }}
                className={`${ICON_BUTTON} text-fg-dark`}
              >
                <EditIcon />
              </button>
              {onDelete && (
                <button
                  type="button"
                  aria-label={`Eliminar ${item.name}`}
                  title="Eliminar"
                  onClick={() => onDelete(item.id)}
                  className={`${ICON_BUTTON} text-red`}
                >
                  <TrashIcon />
                </button>
              )}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

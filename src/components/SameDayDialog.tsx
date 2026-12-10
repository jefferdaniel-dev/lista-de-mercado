"use client";

import { useEffect, useId, useRef } from "react";
import { formatCOP } from "@/lib/pricing";
import type { Purchase } from "@/lib/types";
import { BUTTON, PRIMARY, plural } from "./shared";

export default function SameDayDialog({
  todays,
  onChoose,
}: {
  todays: Purchase[];
  onChoose: (choice: "replace" | "add" | "cancel") => void;
}) {
  const titleId = useId();
  const descId = useId();
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-bg-dark/80 p-4"
      onKeyDown={(e) => {
        if (e.key === "Escape") onChoose("cancel");
        // Con tres botones, Tab no debe salir del diálogo.
        if (e.key === "Tab") {
          const buttons = [...e.currentTarget.querySelectorAll("button")];
          const edge = e.shiftKey ? buttons[0] : buttons[buttons.length - 1];
          if (document.activeElement === edge) {
            e.preventDefault();
            (e.shiftKey ? buttons[buttons.length - 1] : buttons[0]).focus();
          }
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="flex w-full max-w-sm flex-col gap-4 rounded-xl border border-fg-dark/60 bg-bg p-5 shadow-2xl"
      >
        <p id={titleId}>Ya guardaste una compra hoy. ¿Reemplazarla o agregar otra?</p>
        <p id={descId} className="text-sm text-fg-dark">
          {todays.length === 1
            ? `La compra de hoy (${plural(todays[0].items.length, "producto")}, ${formatCOP(todays[0].spent)}) se reemplazará por esta.`
            : `Las ${todays.length} compras de hoy se reemplazarán por esta.`}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" ref={first} onClick={() => onChoose("cancel")} className={`${BUTTON} sm:flex-1`}>
            Cancelar
          </button>
          <button type="button" onClick={() => onChoose("replace")} className={`${BUTTON} sm:flex-1`}>
            Reemplazar
          </button>
          <button type="button" onClick={() => onChoose("add")} className={`${PRIMARY} sm:flex-1`}>
            Agregar otra
          </button>
        </div>
      </div>
    </div>
  );
}

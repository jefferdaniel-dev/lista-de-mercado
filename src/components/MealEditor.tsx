"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { BABY_SAME, type Meal } from "@/lib/menu";

type Props = {
  meal: Meal;
  mealName: string;
  icon: string;
  dayName: string;
  weekLabel: string;
  onSave: (meal: Meal) => void;
  onDelete: () => void;
  onClose: () => void;
};

const FOCUSABLE = "button, input, select, textarea, [href], [tabindex]:not([tabindex='-1'])";
const FIELD =
  "rounded-lg border border-fg-dark/60 bg-bg px-3 py-3 text-base text-fg placeholder:text-fg-dark";
const MAX_DISH = 200;

export default function MealEditor({ meal, mealName, icon, dayName, weekLabel, onSave, onDelete, onClose }: Props) {
  const [adult, setAdult] = useState(meal.adult);
  const [baby, setBaby] = useState(meal.baby);
  const typedBaby = useRef("");
  const panel = useRef<HTMLDivElement>(null);
  const firstField = useRef<HTMLTextAreaElement>(null);
  const title = `${mealName} · ${dayName}`;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    firstField.current?.focus();
    return () => {
      if (previous && previous !== document.body && previous.isConnected) previous.focus();
    };
  }, []);

  const dirty = adult !== meal.adult || baby !== meal.baby;

  function requestClose() {
    if (dirty && !window.confirm("¿Descartar los cambios?")) return;
    onClose();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave({ adult: adult.trim(), baby: baby.trim() });
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.stopPropagation();
      requestClose();
      return;
    }
    if (event.key !== "Tab" || !panel.current) return;
    const nodes = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (n) => !n.hasAttribute("disabled"),
    );
    if (nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <>
      <div aria-hidden="true" className="fixed inset-0 z-40 bg-bg-dark/70" onClick={requestClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onKeyDown={onKeyDown}
        className="fixed inset-0 z-50 flex flex-col bg-bg-dark text-fg sm:left-auto sm:w-[440px] sm:border-l sm:border-bg-highlight sm:shadow-2xl"
      >
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center gap-3 border-b border-bg-highlight px-4 py-3.5">
            <button
              type="button"
              aria-label="Cerrar"
              onClick={requestClose}
              className="flex size-11 flex-none items-center justify-center rounded-lg border border-fg-dark/60 text-fg hover:bg-bg-highlight"
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <span aria-hidden="true" className="text-3xl leading-none">
              {icon}
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <h2 className="truncate text-lg font-bold">{title}</h2>
              <span className="text-xs text-fg-dark">{weekLabel}</span>
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
            <label className="flex flex-col gap-1.5 text-sm text-fg-dark">
              Adultos
              <textarea
                ref={firstField}
                rows={3}
                maxLength={MAX_DISH}
                placeholder="Ej. Pollo, arroz y ensalada"
                value={adult}
                onChange={(e) => setAdult(e.target.value)}
                className={`${FIELD} border-blue`}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm text-fg-dark">
              <span>
                <span aria-hidden="true">👶</span> Bebé · opcional
              </span>
              <textarea
                rows={2}
                maxLength={MAX_DISH}
                placeholder="Ej. Puré de ahuyama con pollo"
                value={baby}
                onChange={(e) => setBaby(e.target.value)}
                className={FIELD}
              />
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={baby === BABY_SAME}
                onChange={(e) => {
                  if (e.target.checked) {
                    if (baby !== BABY_SAME) typedBaby.current = baby;
                    setBaby(BABY_SAME);
                  } else {
                    setBaby(typedBaby.current);
                  }
                }}
                className="size-5 accent-blue"
              />
              El bebé come lo mismo (en puré)
            </label>
            <p className="rounded-lg border border-bg-highlight bg-bg px-3.5 py-3 text-sm leading-relaxed text-fg-dark">
              Más adelante la IA usará estos platos para calcular las cantidades del mercado de cada semana.
            </p>
            <button
              type="button"
              onClick={onDelete}
              className="h-11 rounded-lg border border-red font-semibold text-red hover:bg-red/10"
            >
              Borrar esta comida
            </button>
          </div>

          <div className="border-t border-bg-highlight px-4 pb-4 pt-3">
            <button
              type="submit"
              className="h-13 w-full rounded-xl bg-blue text-base font-bold text-bg-dark hover:bg-cyan"
            >
              Guardar
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

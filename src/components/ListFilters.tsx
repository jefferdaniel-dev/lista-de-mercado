"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FREQUENCIES, FREQUENCY_LABELS, type Filters, type View } from "@/lib/types";
import { BUTTON, PRIMARY } from "./shared";

const VIEWS: { value: View; label: string }[] = [
  { value: "shop", label: "Modo compra" },
  { value: "organize", label: "Organizar" },
];

const FIELD = "h-10 rounded-lg border border-fg-dark/60 bg-bg px-3 text-sm text-fg placeholder:text-fg-dark";

function FilterControls({
  filters,
  categories,
  onFilters,
  onUncheck,
  boughtCount,
  titled = false,
}: {
  filters: Filters;
  categories: string[];
  onFilters: (next: Filters) => void;
  onUncheck?: () => void;
  boughtCount: number;
  // En el panel móvil los títulos se ven; en escritorio solo Categoría y Frecuencia.
  titled?: boolean;
}) {
  return (
    <>
      <label className="flex min-w-0 flex-col gap-1.5 text-xs text-fg-dark sm:flex-[1_1_150px]">
        <span className={titled ? "" : "sr-only sm:not-sr-only"}>Categoría</span>
        <select
          value={filters.category}
          onChange={(e) => onFilters({ ...filters, category: e.target.value })}
          className={FIELD}
        >
          <option value="">Categoría: todas</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <fieldset className="col-span-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 sm:col-auto">
        <legend
          className={
            titled
              ? "mb-1.5 text-xs text-fg-dark"
              : "sr-only sm:not-sr-only sm:mb-1.5 sm:text-xs sm:text-fg-dark"
          }
        >
          Frecuencia
        </legend>
        {FREQUENCIES.map((f) => (
          <label
            key={f}
            className="flex h-10 min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-fg-dark/60 px-2 text-sm sm:px-3"
          >
            <input
              type="checkbox"
              checked={filters.frequency.includes(f)}
              onChange={(e) =>
                onFilters({
                  ...filters,
                  frequency: e.target.checked
                    ? FREQUENCIES.filter((x) => x === f || filters.frequency.includes(x))
                    : filters.frequency.filter((x) => x !== f),
                })
              }
              className="size-4.5 accent-blue"
            />
            {FREQUENCY_LABELS[f]}
          </label>
        ))}
      </fieldset>
      <label className="flex h-10 min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-fg-dark/60 px-2 text-sm sm:px-3">
        <input
          type="checkbox"
          checked={filters.hideBought}
          onChange={(e) => onFilters({ ...filters, hideBought: e.target.checked })}
          className="size-4.5 accent-blue"
        />
        Ocultar comprados
      </label>
      {onUncheck && (
        <button
          type="button"
          disabled={boughtCount === 0}
          onClick={onUncheck}
          className="h-10 min-w-0 rounded-lg border border-red px-2 text-sm text-red hover:bg-red/10 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent sm:px-3.5"
        >
          Desmarcar todos
        </button>
      )}
    </>
  );
}

function ViewToggle({ view, onView }: { view: View; onView: (next: View) => void }) {
  const viewId = useId();
  return (
    <div className="flex w-full flex-col gap-1.5 sm:ml-auto sm:w-auto">
      <span id={viewId} className="sr-only">
        Vista
      </span>
      <div
        role="group"
        aria-labelledby={viewId}
        className="flex gap-1 rounded-xl border border-fg-dark/60 bg-bg p-1"
      >
        {VIEWS.map((v) => (
          <button
            key={v.value}
            type="button"
            aria-pressed={view === v.value}
            onClick={() => onView(v.value)}
            className={`h-10 flex-1 whitespace-nowrap rounded-md px-3.5 text-sm font-semibold sm:flex-none ${
              view === v.value ? "bg-blue text-bg-dark" : "text-fg-dark hover:text-fg"
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function FilterPanel({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.querySelector<HTMLElement>("select, input, button")?.focus();
  }, []);
  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-bg-dark/80 sm:hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[85dvh] w-full flex-col gap-4 overflow-y-auto rounded-t-2xl border border-fg-dark/60 bg-bg p-4 shadow-2xl"
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
          if (e.key === "Tab") {
            const focusable = [...e.currentTarget.querySelectorAll<HTMLElement>("select, input, button:not(:disabled)")];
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
        <h2 id={titleId} className="text-lg font-bold">
          Filtros
        </h2>
        <div className="grid grid-cols-2 gap-2">{children}</div>
        <button type="button" onClick={onClose} className={PRIMARY}>
          Listo
        </button>
      </div>
    </div>
  );
}

export default function ListFilters({
  filters,
  categories,
  view,
  onFilters,
  onView,
  onUncheck,
  boughtCount,
}: {
  filters: Filters;
  categories: string[];
  view: View;
  onFilters: (next: Filters) => void;
  onView: (next: View) => void;
  onUncheck: () => void;
  boughtCount: number;
}) {
  const [panelOpen, setPanelOpen] = useState(false);
  const filtersButton = useRef<HTMLButtonElement>(null);

  // El panel es solo para pantallas angostas: al pasar a escritorio se cierra.
  useEffect(() => {
    if (!panelOpen) return;
    const query = window.matchMedia?.("(min-width: 640px)");
    if (!query) return;
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setPanelOpen(false);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [panelOpen]);

  function closePanel() {
    setPanelOpen(false);
    filtersButton.current?.focus();
  }

  const activeFilters = (filters.category ? 1 : 0) + filters.frequency.length + (filters.hideBought ? 1 : 0);

  return (
    <>
      <section
        aria-label="Filtros"
        className="flex flex-wrap items-end gap-2 sm:gap-3 sm:rounded-xl sm:border sm:border-bg-highlight sm:bg-bg-dark sm:p-4"
      >
        <label className="flex min-w-0 flex-[1_1_0] flex-col gap-1.5 text-xs text-fg-dark sm:flex-[1_1_220px]">
          <span className="sr-only sm:not-sr-only">Buscar</span>
          <input
            type="search"
            placeholder="Ej. brócoli"
            maxLength={100}
            value={filters.search}
            onChange={(e) => onFilters({ ...filters, search: e.target.value })}
            className={FIELD}
          />
        </label>
        <button
          ref={filtersButton}
          type="button"
          aria-haspopup="dialog"
          onClick={() => setPanelOpen(true)}
          className={`${BUTTON} flex-none sm:hidden`}
        >
          {activeFilters === 0 ? "Filtros" : `Filtros · ${activeFilters}`}
        </button>
        <div className="hidden sm:contents">
          <FilterControls
            filters={filters}
            categories={categories}
            onFilters={onFilters}
            onUncheck={onUncheck}
            boughtCount={boughtCount}
          />
        </div>
        <ViewToggle view={view} onView={onView} />
      </section>

      {panelOpen && (
        <FilterPanel onClose={closePanel}>
          <FilterControls
            filters={filters}
            categories={categories}
            onFilters={onFilters}
            boughtCount={boughtCount}
            titled
          />
        </FilterPanel>
      )}
    </>
  );
}

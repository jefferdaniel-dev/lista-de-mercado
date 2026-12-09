"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { DEFAULT_FILTERS, filterItems } from "@/lib/filters";
import { formatCOP, spendSummary } from "@/lib/pricing";
import {
  MAX_IMPORT_BYTES,
  backupItems,
  backupMenu,
  exportJson,
  loadFilters,
  loadItems,
  loadMenu,
  loadView,
  parseImport,
  saveFilters,
  saveItems,
  saveMenu,
  saveView,
} from "@/lib/storage";
import {
  CATEGORIES,
  FREQUENCIES,
  type Category,
  type Filters,
  type Item,
  type View,
} from "@/lib/types";
import { plannedCount } from "@/lib/menu";
import ItemCards from "./ItemCards";
import ItemDetail from "./ItemDetail";
import ItemTable from "./ItemTable";
import SectionNav from "./SectionNav";
import UndoToast from "./UndoToast";

const VIEWS: { value: View; label: string }[] = [
  { value: "table", label: "Tabla" },
  { value: "cards", label: "Tarjetas" },
  { value: "shop", label: "Modo compra" },
];

const BUTTON =
  "h-10 rounded-lg border border-terminal-black bg-bg-dark px-3.5 text-sm text-fg hover:bg-bg-highlight";
const PRIMARY = "h-10 rounded-lg bg-blue px-4 text-sm font-semibold text-bg-dark hover:bg-cyan";
const FIELD = "h-10 rounded-lg border border-terminal-black bg-bg px-3 text-sm text-fg";

const randomId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

function uniqueId(items: Item[]): string {
  let id = randomId();
  while (items.some((i) => i.id === id)) id = randomId();
  return id;
}

function SummaryFigure({
  label,
  value,
  className,
  children,
}: {
  label: string;
  value: string;
  className: string;
  children?: React.ReactNode;
}) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1 rounded-xl border px-3 py-2.5 sm:px-4 sm:py-3.5 ${className}`}>
      <dt id={id} className="text-xs text-fg-dark sm:text-sm">
        {label}
      </dt>
      <dd aria-labelledby={id} className="text-base font-bold tabular-nums sm:text-2xl">
        {value}
      </dd>
      {children}
    </div>
  );
}

function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function ShoppingList() {
  const [loaded, setLoaded] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [canSave, setCanSave] = useState(true);
  const [saveFailed, setSaveFailed] = useState(false);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [view, setView] = useState<View>("table");
  const [editing, setEditing] = useState<{ id: string | null; newId: string } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ id: string; name: string; key: number } | null>(null);
  const noticeCount = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // localStorage solo existe en el navegador: se lee tras montar para no romper la hidratación,
  // y nada se escribe antes de esta lectura.
  useEffect(() => {
    const stored = loadItems();
    const mobile = window.matchMedia?.("(max-width: 639px)").matches ?? false;
    /* eslint-disable react-hooks/set-state-in-effect -- sincroniza con localStorage tras montar */
    setItems(stored.items);
    setCanSave(stored.canSave);
    setFilters(loadFilters());
    setView(loadView(mobile ? "cards" : "table"));
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    navigator.storage?.persist?.().catch(() => {});
  }, []);

  function commit(next: Item[]) {
    setUndo(null);
    setItems(next);
    if (canSave) setSaveFailed(!saveItems(next));
  }

  function updateFilters(next: Filters) {
    setFilters(next);
    saveFilters(next);
  }

  function changeView(next: View) {
    setView(next);
    saveView(next);
  }

  function toggle(id: string) {
    const target = items.find((i) => i.id === id);
    commit(items.map((i) => (i.id === id ? { ...i, bought: !i.bought } : i)));
    // Con el filtro activo, el producto marcado sale de la vista: se ofrece deshacer.
    if (target && !target.bought && filters.hideBought) setUndo({ id, name: target.name, key: ++noticeCount.current });
  }

  function undoToggle() {
    if (undo) commit(items.map((i) => (i.id === undo.id ? { ...i, bought: false } : i)));
  }

  function uncheckAll() {
    const count = items.filter((i) => i.bought).length;
    if (count === 0 || !window.confirm(`¿Desmarcar ${plural(count, "producto")} comprado${count === 1 ? "" : "s"}?`))
      return;
    commit(items.map((i) => (i.bought ? { ...i, bought: false } : i)));
  }

  function remove(id: string): boolean {
    const target = items.find((i) => i.id === id);
    if (!target || !window.confirm(`¿Eliminar "${target.name}" de la lista?`)) return false;
    commit(items.filter((i) => i.id !== id));
    return true;
  }

  // El botón que se tocó desaparece con la fila: el foco pasa al encabezado de la lista.
  function removeFromTable(id: string) {
    if (remove(id)) heading.current?.focus();
  }

  function save(item: Item) {
    const exists = items.some((i) => i.id === item.id);
    commit(exists ? items.map((i) => (i.id === item.id ? item : i)) : [...items, item]);
    setEditing(null);
  }

  function download() {
    const blob = new Blob([exportJson(items)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `lista-del-mercado-${today()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Revocar en el mismo tick puede cancelar la descarga en algunos navegadores.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImportError(null);
    setImportStatus(null);
    if (file.size > MAX_IMPORT_BYTES) {
      setImportError("El archivo es demasiado grande (máximo 1 MB). La lista no cambió.");
      return;
    }
    let parsed: ReturnType<typeof parseImport> = null;
    try {
      parsed = parseImport(JSON.parse(await file.text()));
    } catch {
      parsed = null;
    }
    if (!parsed) {
      setImportError(
        "El archivo no es válido: no es una lista del mercado en JSON (o su menú no es válido). Ni la lista ni el menú cambiaron.",
      );
      return;
    }
    const { items: next, menu } = parsed;
    const replaceNote = menu ? " También se reemplazará el menú actual." : "";
    const message =
      next.length === 0
        ? `El archivo trae 0 productos: la lista quedará vacía. ¿Reemplazar la lista actual?${replaceNote}`
        : `El archivo trae ${plural(next.length, "producto")}. ¿Reemplazar la lista actual (${plural(items.length, "producto")})?${replaceNote}`;
    if (!window.confirm(message)) return;
    if (items.length > 0 && !backupItems(items)) {
      setImportError("No se pudo respaldar la lista actual. Descarga el JSON antes de cargar otro.");
      return;
    }
    if (menu) {
      const current = loadMenu();
      const hasMeals = current.menu.some((week) => plannedCount(week) > 0);
      if (!current.canSave || (hasMeals && !backupMenu(current.menu))) {
        setImportError("No se pudo respaldar el menú actual. Descarga el JSON antes de cargar otro.");
        return;
      }
    }
    commit(next);
    const menuFailed = menu !== null && !saveMenu(menu);
    if (menuFailed) setSaveFailed(true);
    setImportStatus(
      `Lista cargada: ${plural(next.length, "producto")}.${menuFailed ? " El menú no se pudo guardar en este navegador." : ""}`,
    );
  }

  const visible = filterItems(items, filters);
  const summary = spendSummary(items);
  const boughtCount = items.filter((i) => i.bought).length;
  const editingItem = editing?.id ? (items.find((i) => i.id === editing.id) ?? null) : null;
  const openNew = () => {
    setUndo(null);
    setEditing({ id: null, newId: uniqueId(items) });
  };
  const openItem = (id: string) => {
    setUndo(null);
    setEditing({ id, newId: id });
  };
  const openFile = () => fileInput.current?.click();

  const storageWarning = !canSave
    ? "No se pudieron respaldar los datos guardados, así que los cambios no se guardarán en este navegador. Descarga el JSON para no perder tus cambios."
    : saveFailed
      ? "No se pudo guardar en este navegador. Descarga el JSON para no perder tus cambios."
      : null;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
      <SectionNav current="mercado" />
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 ref={heading} tabIndex={-1} className="text-2xl font-bold sm:text-3xl">
            Lista del mercado
          </h1>
          {loaded && (
            <p className="text-sm text-fg-dark">
              {visible.length} de {items.length} productos visibles · {items.length - boughtCount} por
              comprar
            </p>
          )}
        </div>
        {loaded && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={download} className={BUTTON}>
              Descargar JSON
            </button>
            <button type="button" onClick={openFile} className={BUTTON}>
              Cargar JSON
            </button>
            <button type="button" onClick={openNew} className={PRIMARY}>
              <span aria-hidden="true">+ </span>Agregar producto
            </button>
          </div>
        )}
      </header>

      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        aria-label="Archivo JSON"
        onChange={importFile}
        className="sr-only"
        tabIndex={-1}
      />

      {storageWarning && (
        <p role="alert" className="rounded-xl border border-yellow/40 bg-yellow/10 px-4 py-3 text-sm text-yellow">
          {storageWarning}
        </p>
      )}
      {importError && (
        <p role="alert" className="rounded-xl border border-red/40 bg-red/10 px-4 py-3 text-sm text-red">
          {importError}
        </p>
      )}
      {importStatus && (
        <p role="status" className="rounded-xl border border-green/40 bg-green/10 px-4 py-3 text-sm text-green">
          {importStatus}
        </p>
      )}

      {!loaded ? (
        <p className="text-fg-dark">Cargando…</p>
      ) : (
        <>
          <section aria-label="Resumen de gasto">
            <dl className="grid grid-cols-3 gap-2 sm:gap-3">
              <SummaryFigure
                label="Gastado"
                value={formatCOP(summary.spent)}
                className="border-green/40 bg-green/10 text-green"
              />
              <SummaryFigure
                label="Por comprar"
                value={formatCOP(summary.pending)}
                className="border-bg-highlight bg-bg-dark text-yellow"
              />
              <SummaryFigure
                label="Total lista"
                value={formatCOP(summary.total)}
                className="border-bg-highlight bg-bg-dark text-fg"
              >
                {summary.missingPrice > 0 && (
                  <dd className="text-xs text-yellow">{summary.missingPrice} sin precio</dd>
                )}
              </SummaryFigure>
            </dl>
          </section>

          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-terminal-black px-4 py-10 text-center">
              <p className="text-lg font-semibold">Tu lista está vacía.</p>
              <p className="text-sm text-fg-dark">
                Agrega tu primer producto o carga una lista guardada en JSON.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" onClick={openNew} className={PRIMARY}>
                  Agregar producto
                </button>
                <button type="button" onClick={openFile} className={BUTTON}>
                  Cargar JSON
                </button>
              </div>
            </div>
          ) : (
            <>
              <section
                aria-label="Filtros"
                className="grid grid-cols-2 gap-2 rounded-xl border border-bg-highlight bg-bg-dark p-3 sm:flex sm:flex-wrap sm:items-end sm:gap-3 sm:p-4"
              >
                <label className="col-span-2 flex flex-col gap-1.5 text-xs text-fg-dark sm:flex-[1_1_220px]">
                  <span className="sr-only sm:not-sr-only">Buscar</span>
                  <input
                    type="search"
                    placeholder="Ej. brócoli"
                    maxLength={100}
                    value={filters.search}
                    onChange={(e) => updateFilters({ ...filters, search: e.target.value })}
                    className={FIELD}
                  />
                </label>
                <label className="flex min-w-0 flex-col gap-1.5 text-xs text-fg-dark sm:flex-[1_1_150px]">
                  <span className="sr-only sm:not-sr-only">Categoría</span>
                  <select
                    value={filters.category}
                    onChange={(e) =>
                      updateFilters({ ...filters, category: e.target.value as Category | "" })
                    }
                    className={FIELD}
                  >
                    <option value="">Categoría: todas</option>
                    {CATEGORIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <fieldset className="col-span-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 sm:col-auto">
                  <legend className="sr-only sm:not-sr-only sm:mb-1.5 sm:text-xs sm:text-fg-dark">
                    Frecuencia
                  </legend>
                  {FREQUENCIES.map((f) => (
                    <label
                      key={f}
                      className="flex h-10 min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-terminal-black px-2 text-sm sm:px-3"
                    >
                      <input
                        type="checkbox"
                        checked={filters.frequency.includes(f)}
                        onChange={(e) =>
                          updateFilters({
                            ...filters,
                            frequency: e.target.checked
                              ? FREQUENCIES.filter((x) => x === f || filters.frequency.includes(x))
                              : filters.frequency.filter((x) => x !== f),
                          })
                        }
                        className="size-4.5 accent-blue"
                      />
                      {f}
                    </label>
                  ))}
                </fieldset>
                <label className="flex h-10 min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-terminal-black px-2 text-sm sm:px-3">
                  <input
                    type="checkbox"
                    checked={filters.hideBought}
                    onChange={(e) => updateFilters({ ...filters, hideBought: e.target.checked })}
                    className="size-4.5 accent-blue"
                  />
                  Ocultar comprados
                </label>
                <button
                  type="button"
                  disabled={boughtCount === 0}
                  onClick={uncheckAll}
                  className="h-10 min-w-0 rounded-lg border border-red px-2 text-sm text-red hover:bg-red/10 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent sm:px-3.5"
                >
                  Desmarcar todos
                </button>
                <div
                  role="group"
                  aria-label="Vista"
                  className="col-span-2 flex gap-1 rounded-xl border border-terminal-black bg-bg p-1 sm:ml-auto"
                >
                  {VIEWS.map((v) => (
                    <button
                      key={v.value}
                      type="button"
                      aria-pressed={view === v.value}
                      onClick={() => changeView(v.value)}
                      className={`h-10 flex-1 whitespace-nowrap rounded-md px-3.5 text-sm font-semibold sm:flex-none ${
                        view === v.value ? "bg-blue text-bg-dark" : "text-fg-dark hover:text-fg"
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </section>

              {view === "shop" && (
                <div className="flex items-center gap-3">
                  <div
                    role="progressbar"
                    aria-label="Productos comprados"
                    aria-valuemin={0}
                    aria-valuemax={items.length}
                    aria-valuenow={boughtCount}
                    className="h-2 flex-1 overflow-hidden rounded bg-bg-highlight"
                  >
                    <div
                      className="h-full rounded bg-green"
                      style={{ width: `${Math.round((boughtCount / items.length) * 100)}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-green">
                    {boughtCount}/{items.length}
                  </span>
                </div>
              )}

              {view !== "table" && (
                <p className="text-sm text-fg-dark">
                  Toca ✓ para marcar como comprado. Toca el producto para poner precio, peso o
                  descuento.
                </p>
              )}

              {visible.length === 0 ? (
                <p className="rounded-xl border border-dashed border-terminal-black p-8 text-center text-fg-dark">
                  No hay productos con estos filtros.
                </p>
              ) : view === "table" ? (
                <ItemTable items={visible} onToggle={toggle} onOpen={openItem} onDelete={removeFromTable} />
              ) : (
                <ItemCards items={visible} variant={view} onToggle={toggle} onOpen={openItem} />
              )}
            </>
          )}
        </>
      )}

      <UndoToast
        message={undo ? `${undo.name} marcado` : null}
        noticeKey={undo?.key ?? 0}
        onUndo={undoToggle}
        onDismiss={() => setUndo(null)}
      />

      {editing && (
        <ItemDetail
          key={editing.newId}
          item={editingItem}
          newId={editing.newId}
          fallbackFocus={heading}
          onSave={save}
          onDelete={(id) => {
            if (remove(id)) setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </main>
  );
}

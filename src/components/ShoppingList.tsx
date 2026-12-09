"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { DEFAULT_FILTERS, filterItems } from "@/lib/filters";
import { formatCOP, itemTotal, spendSummary } from "@/lib/pricing";
import {
  MAX_IMPORT_BYTES,
  MAX_PURCHASES,
  backupItems,
  backupHistory,
  backupMenu,
  exportJson,
  loadFilters,
  loadHistory,
  loadItems,
  loadMenu,
  loadView,
  parseImport,
  saveFilters,
  saveHistory,
  saveItems,
  saveMenu,
  saveView,
  KEYS,
} from "@/lib/storage";
import {
  CATEGORIES,
  FREQUENCIES,
  type Category,
  type Filters,
  type Item,
  type Purchase,
  type View,
} from "@/lib/types";
import { plannedCount } from "@/lib/menu";
import ItemCards from "./ItemCards";
import ItemDetail from "./ItemDetail";
import ItemTable from "./ItemTable";
import SectionNav from "./SectionNav";
import UndoToast from "./UndoToast";

const VIEWS: { value: View; label: string }[] = [
  { value: "list", label: "Lista" },
  { value: "shop", label: "Modo compra" },
];

const BUTTON =
  "h-10 rounded-lg border border-fg-dark/60 bg-bg-dark px-3.5 text-sm text-fg hover:bg-bg-highlight";
const PRIMARY = "h-10 rounded-lg bg-blue px-4 text-sm font-semibold text-bg-dark hover:bg-cyan";
const FIELD = "h-10 rounded-lg border border-fg-dark/60 bg-bg px-3 text-sm text-fg placeholder:text-fg-dark";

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

// Los pausados quedan fuera de las cuentas y de las compras.
function newPurchase(items: Item[]): Purchase {
  const bought = items.filter((i) => i.bought);
  return {
    id: randomId(),
    date: today(),
    items: bought.map((i) => ({
      id: i.id,
      name: i.name,
      emoji: i.emoji,
      category: i.category,
      amount: i.amount,
      unit: i.unit,
      price: i.price,
      priceMode: i.priceMode,
      discount: i.discount,
      total: itemTotal(i),
    })),
    spent: spendSummary(bought).spent,
  };
}

function FilterControls({
  filters,
  view,
  onFilters,
  onView,
  onUncheck,
  boughtCount,
}: {
  filters: Filters;
  view: View;
  onFilters: (next: Filters) => void;
  onView: (next: View) => void;
  onUncheck?: () => void;
  boughtCount: number;
}) {
  return (
    <>
      <label className="flex min-w-0 flex-col gap-1.5 text-xs text-fg-dark sm:flex-[1_1_150px]">
        <span className="sr-only sm:not-sr-only">Categoría</span>
        <select
          value={filters.category}
          onChange={(e) => onFilters({ ...filters, category: e.target.value as Category | "" })}
          className={FIELD}
        >
          <option value="">Categoría: todas</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <fieldset className="col-span-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 sm:col-auto">
        <legend className="sr-only sm:not-sr-only sm:mb-1.5 sm:text-xs sm:text-fg-dark">Frecuencia</legend>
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
            {f}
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
      <div
        role="group"
        aria-label="Vista"
        className="col-span-2 flex gap-1 rounded-xl border border-fg-dark/60 bg-bg p-1 sm:ml-auto"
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
    </>
  );
}

// En Lista, la tabla y las tarjetas se alternan solo con CSS (640 px): display:none saca la
// presentación oculta del árbol de accesibilidad, así que no hay controles duplicados.
function Items({
  items,
  view,
  paused,
  onToggle,
  onOpen,
  onDelete,
}: {
  items: Item[];
  view: View;
  paused?: boolean;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  if (view === "shop") {
    return <ItemCards paused={paused} items={items} variant="shop" onToggle={onToggle} onOpen={onOpen} />;
  }
  return (
    <>
      <div className="max-sm:hidden">
        <ItemTable paused={paused} items={items} onToggle={onToggle} onOpen={onOpen} onDelete={onDelete} />
      </div>
      <div className="sm:hidden">
        <ItemCards paused={paused} items={items} variant="cards" onToggle={onToggle} onOpen={onOpen} />
      </div>
    </>
  );
}

function MenuAction({ label, disabled, onSelect }: { label: string; disabled?: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onSelect}
      className="h-11 rounded-lg px-3 text-left text-sm text-fg hover:bg-bg-highlight disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
    >
      {label}
    </button>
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
      onMouseDown={(e) => {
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
          Filtros y vista
        </h2>
        <div className="grid grid-cols-2 gap-2">{children}</div>
        <button type="button" onClick={onClose} className={PRIMARY}>
          Listo
        </button>
      </div>
    </div>
  );
}

function SameDayDialog({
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

export default function ShoppingList() {
  const [loaded, setLoaded] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [canSave, setCanSave] = useState(true);
  const [saveFailed, setSaveFailed] = useState(false);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [view, setView] = useState<View>("list");
  const [editing, setEditing] = useState<{ id: string | null; newId: string } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ id: string; name: string; key: number } | null>(null);
  const [sameDay, setSameDay] = useState<Purchase[] | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [pausedOpen, setPausedOpen] = useState(false);
  const noticeCount = useRef(0);
  const moreButton = useRef<HTMLButtonElement>(null);
  const saveOrigin = useRef<HTMLElement | null>(null);
  const menuId = useId();
  const pausedId = useId();
  const filtersButton = useRef<HTMLButtonElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // localStorage solo existe en el navegador: se lee tras montar para no romper la hidratación,
  // y nada se escribe antes de esta lectura.
  useEffect(() => {
    const readItems = () => {
      const stored = loadItems();
      setItems(stored.items);
      setCanSave(stored.canSave);
    };
    /* eslint-disable react-hooks/set-state-in-effect -- sincroniza con localStorage tras montar */
    readItems();
    setFilters(loadFilters());
    setView(loadView());
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    navigator.storage?.persist?.().catch(() => {});

    // Otra pestaña guardó: se relee para no pisar su cambio con el siguiente guardado de esta.
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEYS.items) readItems();
      else if (e.key === KEYS.filters) setFilters(loadFilters());
      else if (e.key === KEYS.view) setView(loadView());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuOpen(false);
      moreButton.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  function runFromMenu(action: () => void) {
    setMenuOpen(false);
    moreButton.current?.focus();
    action();
  }

  function closePanel() {
    setPanelOpen(false);
    filtersButton.current?.focus();
  }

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

  const active = items.filter((i) => !i.paused);

  function toggle(id: string) {
    const target = items.find((i) => i.id === id);
    commit(items.map((i) => (i.id === id ? { ...i, bought: !i.bought } : i)));
    // Con el filtro activo, el producto marcado sale de la vista: se ofrece deshacer.
    if (target && !target.bought && filters.hideBought) setUndo({ id, name: target.name, key: ++noticeCount.current });
  }

  function undoToggle() {
    if (undo) commit(items.map((i) => (i.id === undo.id ? { ...i, bought: false } : i)));
  }

  const clearBought = () =>
    commit(items.map((i) => (i.bought && !i.paused ? { ...i, bought: false } : i)));

  function uncheckAll() {
    const count = active.filter((i) => i.bought).length;
    if (count === 0 || !window.confirm(`¿Desmarcar ${plural(count, "producto")} comprado${count === 1 ? "" : "s"}?`))
      return;
    clearBought();
  }

  // Safari no enfoca un botón al tocarlo: el origen explícito evita perder el foco.
  function startSavePurchase(origin?: HTMLElement) {
    if (!active.some((i) => i.bought)) return;
    saveOrigin.current = origin ?? (document.activeElement as HTMLElement | null);
    setImportStatus(null);
    const history = loadHistory();
    if (!history.canSave) {
      setImportError("No se pudo respaldar el historial guardado, así que no se guardó la compra. Descarga el JSON antes de seguir.");
      return;
    }
    setImportError(null);
    const todays = history.purchases.filter((p) => p.date === today());
    if (todays.length > 0) setSameDay(todays);
    else savePurchase(history.purchases, "add");
  }

  function chooseSameDay(choice: "replace" | "add" | "cancel") {
    setSameDay(null);
    saveOrigin.current?.focus();
    if (choice === "cancel") return;
    const history = loadHistory();
    if (!history.canSave) {
      setImportError("No se pudo respaldar el historial guardado, así que no se guardó la compra. Descarga el JSON antes de seguir.");
      return;
    }
    savePurchase(history.purchases, choice);
  }

  function savePurchase(purchases: Purchase[], mode: "replace" | "add") {
    const purchase = newPurchase(active);
    const kept = mode === "replace" ? purchases.filter((p) => p.date !== purchase.date) : purchases;
    const removed = purchases.filter((q) => !kept.includes(q));
    if (removed.length > 0 && !backupHistory(removed)) {
      setImportError("No se pudo respaldar el historial, así que no se guardó la compra. Descarga el historial antes de reemplazar.");
      return;
    }
    if (!saveHistory([...kept, purchase])) {
      setImportError(
        kept.length >= MAX_PURCHASES
          ? `Llegaste al límite de ${MAX_PURCHASES} compras. Descarga el historial y borra las antiguas.`
          : "No se pudo guardar la compra en este navegador.",
      );
      return;
    }
    const count = purchase.items.length;
    setImportStatus(`Compra guardada: ${plural(count, "producto")}, ${formatCOP(purchase.spent)}.`);
    const question =
      count === 1
        ? "Compra guardada. ¿Desmarcar el producto comprado para el próximo mercado?"
        : `Compra guardada. ¿Desmarcar los ${count} comprados para el próximo mercado?`;
    if (window.confirm(question)) {
      clearBought();
      heading.current?.focus();
    }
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
    setImportError(null);
    setImportStatus(`Respaldo descargado: ${plural(items.length, "producto")} y menú`);
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImportError(null);
    setImportStatus(null);
    if (file.size > MAX_IMPORT_BYTES) {
      setImportError(`El archivo es demasiado grande (máximo ${MAX_IMPORT_BYTES / 1_000_000} MB). La lista no cambió.`);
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
        "El archivo no es válido: no es una lista del mercado en JSON (o su menú o historial no son válidos). No cambió nada.",
      );
      return;
    }
    const { items: next, menu, history } = parsed;
    const replaceNote =
      (menu ? " También se reemplazará el menú actual." : "") +
      (history ? " También se reemplazará el historial de compras." : "");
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
    if (history) {
      const current = loadHistory();
      if (!current.canSave || (current.purchases.length > 0 && !backupHistory(current.purchases))) {
        setImportError("No se pudo respaldar el historial actual. Descarga el JSON antes de cargar otro.");
        return;
      }
    }
    commit(next);
    const menuFailed = menu !== null && !saveMenu(menu);
    const historyFailed = history !== undefined && !saveHistory(history);
    if (menuFailed || historyFailed) setSaveFailed(true);
    setImportStatus(
      `Lista cargada: ${plural(next.length, "producto")}.${menuFailed ? " El menú no se pudo guardar en este navegador." : ""}${historyFailed ? " El historial no se pudo guardar en este navegador." : ""}`,
    );
  }

  const filtered = filterItems(items, filters);
  const visible = filtered.filter((i) => !i.paused);
  const pausedVisible = filtered.filter((i) => i.paused);
  const summary = spendSummary(active);
  const boughtCount = active.filter((i) => i.bought).length;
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
  const activeFilters = (filters.category ? 1 : 0) + filters.frequency.length + (filters.hideBought ? 1 : 0);

  const storageWarning = !canSave
    ? "No se pudieron respaldar los datos guardados, así que los cambios no se guardarán en este navegador. Descarga el JSON para no perder tus cambios."
    : saveFailed
      ? "No se pudo guardar en este navegador. Descarga el JSON para no perder tus cambios."
      : null;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 pb-40 pt-6 sm:px-6 sm:py-8">
      <SectionNav current="mercado" />
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 ref={heading} tabIndex={-1} className="text-2xl font-bold sm:text-3xl">
            Lista del mercado
          </h1>
          {loaded && (
            <p className="hidden text-sm text-fg-dark sm:block">
              {visible.length} de {active.length} productos visibles · {active.length - boughtCount} por
              comprar
            </p>
          )}
          {loaded && (
            <p className="text-sm text-fg-dark sm:hidden">
              {formatCOP(summary.spent)} gastado · {formatCOP(summary.pending)} falta · {boughtCount}/{active.length}
            </p>
          )}
        </div>
        {loaded && (
          <div className="relative sm:hidden">
            <button
              ref={moreButton}
              type="button"
              aria-label="Más acciones"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              onClick={() => setMenuOpen(!menuOpen)}
              className={`${BUTTON} w-11 px-0 text-lg`}
            >
              <span aria-hidden="true">⋯</span>
            </button>
            {menuOpen && (
              <div
                data-testid="menu-backdrop"
                aria-hidden="true"
                onClick={() => setMenuOpen(false)}
                className="fixed inset-0 z-40"
              />
            )}
            {menuOpen && (
              <div
                id={menuId}
                onBlur={(e) => {
                  const next = e.relatedTarget as Node | null;
                  if (next && !e.currentTarget.contains(next)) setMenuOpen(false);
                }}
                className="absolute right-0 top-full z-50 mt-1 flex w-56 flex-col rounded-xl border border-fg-dark/60 bg-bg p-1 shadow-2xl"
              >
                <MenuAction label="Guardar compra de hoy" disabled={boughtCount === 0} onSelect={() => runFromMenu(() => startSavePurchase())} />
                <MenuAction label="Descargar JSON" onSelect={() => runFromMenu(download)} />
                <MenuAction label="Cargar JSON" onSelect={() => runFromMenu(openFile)} />
                <MenuAction label="Desmarcar todos" disabled={boughtCount === 0} onSelect={() => runFromMenu(uncheckAll)} />
              </div>
            )}
          </div>
        )}
        {loaded && (
          <div className="hidden flex-wrap gap-2 sm:flex">
            <button type="button" onClick={download} className={BUTTON}>
              Descargar JSON
            </button>
            <button type="button" onClick={openFile} className={BUTTON}>
              Cargar JSON
            </button>
            <button
              type="button"
              disabled={boughtCount === 0}
              onClick={(e) => startSavePurchase(e.currentTarget)}
              className={`${BUTTON} disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-bg-dark`}
            >
              Guardar compra de hoy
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
          <section aria-label="Resumen de gasto" className="hidden sm:block">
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
            <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-fg-dark/60 px-4 py-10 text-center">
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
                className="flex items-end gap-2 sm:flex-wrap sm:gap-3 sm:rounded-xl sm:border sm:border-bg-highlight sm:bg-bg-dark sm:p-4"
              >
                <label className="flex min-w-0 flex-[1_1_0] flex-col gap-1.5 text-xs text-fg-dark sm:flex-[1_1_220px]">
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
                <button
                  ref={filtersButton}
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setPanelOpen(true)}
                  className={`${BUTTON} flex-none sm:hidden`}
                >
                  Filtros · {activeFilters}
                </button>
                <div className="hidden sm:contents">
                  <FilterControls
                    filters={filters}
                    view={view}
                    onFilters={updateFilters}
                    onView={changeView}
                    onUncheck={uncheckAll}
                    boughtCount={boughtCount}
                  />
                </div>
              </section>

              {panelOpen && (
                <FilterPanel onClose={closePanel}>
                  <FilterControls
                    filters={filters}
                    view={view}
                    onFilters={updateFilters}
                    onView={changeView}
                    boughtCount={boughtCount}
                  />
                </FilterPanel>
              )}

              {view === "shop" && (
                <div className="flex items-center gap-3">
                  <div
                    role="progressbar"
                    aria-label="Productos comprados"
                    aria-valuemin={0}
                    aria-valuemax={active.length}
                    aria-valuenow={boughtCount}
                    className="h-2 flex-1 overflow-hidden rounded bg-bg-highlight"
                  >
                    <div
                      className="h-full rounded bg-green"
                      style={{ width: `${active.length === 0 ? 0 : Math.round((boughtCount / active.length) * 100)}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-green">
                    {boughtCount}/{active.length}
                  </span>
                </div>
              )}

              {view === "shop" && (
                <p className="text-sm text-fg-dark">
                  Toca ✓ para marcar como comprado. Toca el producto para poner precio, peso o
                  descuento.
                </p>
              )}

              {visible.length === 0 ? (
                <p className="rounded-xl border border-dashed border-fg-dark/60 p-8 text-center text-fg-dark">
                  {active.length === 0 ? "Todos los productos están pausados." : "No hay productos con estos filtros."}
                </p>
              ) : (
                <Items items={visible} view={view} onToggle={toggle} onOpen={openItem} onDelete={removeFromTable} />
              )}

              {pausedVisible.length > 0 && (
                <section className="flex flex-col gap-3">
                  <button
                    type="button"
                    aria-expanded={pausedOpen}
                    aria-controls={pausedId}
                    onClick={() => setPausedOpen(!pausedOpen)}
                    className={`${BUTTON} flex items-center justify-between gap-2 text-left font-semibold`}
                  >
                    Pausados ({pausedVisible.length})
                    <span aria-hidden="true">{pausedOpen ? "▴" : "▾"}</span>
                  </button>
                  <div id={pausedId} hidden={!pausedOpen} className="opacity-70">
                    {pausedOpen && (
                      <Items paused items={pausedVisible} view={view} onToggle={toggle} onOpen={openItem} onDelete={removeFromTable} />
                    )}
                  </div>
                </section>
              )}
            </>
          )}
        </>
      )}

      {loaded && items.length > 0 && (
        <button
          type="button"
          onClick={openNew}
          className={`fixed right-4 z-30 h-12 rounded-full bg-blue px-5 text-sm font-semibold text-bg-dark shadow-lg hover:bg-cyan sm:hidden ${
            undo ? "bottom-24" : "bottom-4"
          }`}
        >
          <span aria-hidden="true">+ </span>Agregar
        </button>
      )}

      <UndoToast
        message={undo ? `${undo.name} marcado` : null}
        noticeKey={undo?.key ?? 0}
        onUndo={undoToggle}
        onDismiss={() => setUndo(null)}
      />

      {sameDay && <SameDayDialog todays={sameDay} onChoose={chooseSameDay} />}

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

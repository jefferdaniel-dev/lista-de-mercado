"use client";

import { useEffect, useRef, useState } from "react";
import { categoryNameError, moveCategory, removeCategory, renameCategory } from "@/lib/categories";
import { filterItems } from "@/lib/filters";
import { formatCOP, spendSummary } from "@/lib/pricing";
import { backupItems } from "@/lib/storage";
import type { Item, View } from "@/lib/types";
import { useBackup } from "@/hooks/useBackup";
import { useNotices } from "@/hooks/useNotices";
import { useSavePurchase } from "@/hooks/useSavePurchase";
import { useShopHint } from "@/hooks/useShopHint";
import { useShoppingData } from "@/hooks/useShoppingData";
import CategoriesPanel from "./CategoriesPanel";
import ItemDetail from "./ItemDetail";
import ItemsView from "./ItemsView";
import ListFilters from "./ListFilters";
import SameDayDialog from "./SameDayDialog";
import SectionNav from "./SectionNav";
import ShopHint from "./ShopHint";
import { BUTTON, PRIMARY, plural, randomId } from "./shared";
import SpendSummary from "./SpendSummary";
import UndoToast from "./UndoToast";

function uniqueId(items: Item[]): string {
  let id = randomId();
  while (items.some((i) => i.id === id)) id = randomId();
  return id;
}

export default function ShoppingList() {
  const {
    loaded,
    items,
    categories,
    canSave,
    saveFailed,
    filters,
    view,
    commit: commitItems,
    markSaveFailed,
    updateFilters,
    updateCategoryFilter,
    changeView,
  } = useShoppingData();
  const notices = useNotices();
  const shopHint = useShopHint();
  const [editing, setEditing] = useState<{ id: string | null; newId: string; snapshot: Item | null } | null>(null);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  // Deshacer vuelve a la lista de antes: cualquier otro cambio cierra el aviso, así nunca pisa algo nuevo.
  const [undo, setUndo] = useState<{ message: string; previous: Item[]; key: number } | null>(null);
  const [compactAdd, setCompactAdd] = useState(false);
  const noticeCount = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  function commit(next: Item[], nextCategories?: string[]) {
    setUndo(null);
    commitItems(next, nextCategories);
  }

  const active = items.filter((i) => !i.paused);

  // El botón de agregar se encoge a un círculo al bajar, para no tapar la lista.
  useEffect(() => {
    const onScroll = () => setCompactAdd(window.scrollY > 120);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const offerUndo = (message: string, previous: Item[]) =>
    setUndo({ message, previous, key: ++noticeCount.current });

  const pausedMessage = (name: string) =>
    `${name} en pausa: no cuenta en los totales ni en la compra. Lo ves en «Pausados».`;

  function toggle(id: string) {
    notices.clear();
    const target = items.find((i) => i.id === id);
    commit(items.map((i) => (i.id === id ? { ...i, bought: !i.bought } : i)));
    if (view === "organize" && target && !target.bought) shopHint.offer();
    // Con el filtro activo, el producto marcado sale de la vista: se ofrece deshacer.
    if (target && !target.bought && filters.hideBought) offerUndo(`${target.name} marcado`, items);
  }

  // Pausado y comprado a la vez no es válido: pausar desmarca.
  function togglePause(id: string) {
    const target = items.find((i) => i.id === id);
    if (!target) return;
    notices.clear();
    commit(items.map((i) => (i.id === id ? { ...i, paused: !i.paused, bought: false } : i)));
    if (!target.paused) offerUndo(pausedMessage(target.name), items);
  }

  // El botón Deshacer desaparece con el aviso: el foco pasa al encabezado.
  function undoLast() {
    if (!undo) return;
    commit(undo.previous);
    heading.current?.focus();
  }

  const clearBought = () =>
    commit(items.map((i) => (i.bought && !i.paused ? { ...i, bought: false } : i)));

  // En escritorio el botón queda deshabilitado al desmarcar y pierde el foco: pasa al encabezado.
  function uncheckAll(focusHeading = false) {
    const count = active.filter((i) => i.bought).length;
    if (count === 0 || !window.confirm(`¿Desmarcar ${plural(count, "producto")} comprado${count === 1 ? "" : "s"}?`))
      return;
    notices.clear();
    clearBought();
    if (focusHeading) heading.current?.focus();
  }

  const { sameDay, startSavePurchase, chooseSameDay } = useSavePurchase({ active, notices, clearBought, heading });
  const { download, importFile } = useBackup({ items, categories, commit, markSaveFailed, notices });

  function remove(id: string): boolean {
    const target = items.find((i) => i.id === id);
    if (!target || !window.confirm(`¿Eliminar "${target.name}" de la lista?`)) return false;
    notices.clear();
    commit(items.filter((i) => i.id !== id));
    return true;
  }

  // El botón que se tocó desaparece con la fila: el foco pasa al encabezado de la lista.
  function removeFromTable(id: string) {
    if (remove(id)) heading.current?.focus();
  }

  function save(item: Item) {
    const exists = items.some((i) => i.id === item.id);
    if (!exists && editing?.id && !window.confirm("Este producto se eliminó en otra pestaña. ¿Agregarlo de nuevo?")) {
      setEditing(null);
      return;
    }
    notices.clear();
    const before = items.find((i) => i.id === item.id);
    commit(exists ? items.map((i) => (i.id === item.id ? item : i)) : [...items, item]);
    setEditing(null);
    if (view === "organize" && item.bought && !before?.bought) shopHint.offer();
    if (!exists) notices.showStatus(`${item.name} agregado`);
    else if (item.paused && before?.paused === false) offerUndo(pausedMessage(item.name), items);
  }

  const counts: Record<string, number> = {};
  for (const i of items) counts[i.category] = (counts[i.category] ?? 0) + 1;

  // Devuelve el error de validación, o null si la creó.
  function addCategory(name: string): string | null {
    const clean = name.trim();
    const error = categoryNameError(clean, categories);
    if (error) return error;
    commit(items, [...categories, clean]);
    return null;
  }

  function renameCategoryTo(from: string, to: string) {
    const next = renameCategory(categories, items, from, to);
    commit(next.items, next.categories);
    updateCategoryFilter(from, to);
  }

  function removeCategoryTo(name: string, destination: string | null) {
    const next = removeCategory(categories, items, name, destination);
    commit(next.items, next.categories);
    updateCategoryFilter(name, "");
  }

  const filtered = filterItems(items, filters);
  const visible = filtered.filter((i) => !i.paused);
  const pausedVisible = filtered.filter((i) => i.paused);
  const hiddenBought = filters.hideBought
    ? filterItems(items, { ...filters, hideBought: false }).filter((i) => i.bought && !i.paused).length
    : 0;
  // Las acciones en lote solo salen con un filtro de verdad, nunca sobre la lista entera.
  const narrowed = filters.search.trim() !== "" || filters.category !== "" || filters.frequency.length > 0;

  function pauseFiltered() {
    const ids = new Set(visible.map((i) => i.id));
    notices.clear();
    commit(items.map((i) => (ids.has(i.id) ? { ...i, paused: true, bought: false } : i)));
    offerUndo(`${plural(ids.size, "producto")} en pausa. Los ves en «Pausados».`, items);
  }

  function resumeFiltered() {
    const ids = new Set(pausedVisible.map((i) => i.id));
    notices.clear();
    commit(items.map((i) => (ids.has(i.id) ? { ...i, paused: false, bought: false } : i)));
    offerUndo(`${plural(ids.size, "producto")} de vuelta en la lista`, items);
  }

  function deleteFiltered() {
    const ids = new Set(filtered.map((i) => i.id));
    if (!window.confirm(`¿Eliminar ${plural(ids.size, "producto")} de la lista?`)) return;
    notices.clear();
    // Copia antes de borrar en lote, además del Deshacer.
    backupItems(items);
    commit(items.filter((i) => !ids.has(i.id)));
    offerUndo(`${plural(ids.size, "producto")} eliminado${ids.size === 1 ? "" : "s"}`, items);
    heading.current?.focus();
  }
  const summary = spendSummary(active);
  const boughtCount = active.filter((i) => i.bought).length;
  // Si otra pestaña elimina el producto, el detalle sigue con el que se abrió.
  const editingItem = editing?.id ? (items.find((i) => i.id === editing.id) ?? editing.snapshot) : null;
  const openNew = () => {
    notices.clear();
    setUndo(null);
    setEditing({ id: null, newId: uniqueId(items), snapshot: null });
  };
  const openItem = (id: string) => {
    notices.clear();
    setUndo(null);
    setEditing({ id, newId: id, snapshot: items.find((i) => i.id === id) ?? null });
  };
  // Foco: de vuelta a quien abrió el panel (el botón del menú ☰).
  const categoriesOpener = useRef<HTMLElement | null>(null);
  const openCategories = () => {
    categoriesOpener.current = document.activeElement as HTMLElement | null;
    setCategoriesOpen(true);
  };
  const closeCategories = () => {
    setCategoriesOpen(false);
    const back = categoriesOpener.current;
    (back?.isConnected ? back : heading.current)?.focus();
  };
  const openFile = () => fileInput.current?.click();
  const switchView = (next: View) => {
    shopHint.close();
    changeView(next);
  };
  // El botón que se tocó desaparece con el aviso: el foco pasa al encabezado.
  const goToShop = () => {
    switchView("shop");
    heading.current?.focus();
  };
  const closeShopHint = () => {
    shopHint.close();
    heading.current?.focus({ preventScroll: true });
  };
  const shopping = view === "shop";

  const storageWarning = !canSave
    ? "No se pudieron respaldar los datos guardados, así que los cambios no se guardarán en este navegador. Guarda una copia de seguridad para no perder tus cambios."
    : saveFailed
      ? "No se pudo guardar en este navegador. Guarda una copia de seguridad para no perder tus cambios."
      : null;

  return (
    <>
      <SectionNav
        current="mercado"
        actions={
          loaded
            ? [
                { label: "Categorías", onSelect: openCategories },
                { label: "Guardar copia de seguridad", onSelect: download },
                { label: "Restaurar copia", onSelect: openFile },
              ]
            : []
        }
      />
      {/* Lo que va fijo abajo en el celular (botón Agregar, barra de guardar) lo despeja el pie de página (Footer). */}
      <main
        data-bottom-ui={loaded && items.length > 0 ? (shopping ? "shop" : "organize") : undefined}
        className={`mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 pb-8 pt-6 sm:px-6 sm:pt-8 ${shopping ? "sm:pb-28" : "sm:pb-8"}`}
      >
        <header className="flex items-start justify-between gap-3 sm:items-center sm:gap-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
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
                {formatCOP(summary.spent)} gastado · {formatCOP(summary.pending)} por comprar · {boughtCount} de{" "}
                {active.length}
                {summary.missingPrice > 0 && ` · ${summary.missingPrice} sin precio`}
              </p>
            )}
          </div>
          {loaded && (
            <button type="button" onClick={openNew} className={`${PRIMARY} flex-none max-sm:hidden`}>
              <span aria-hidden="true">+ </span>Agregar producto
            </button>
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
        {notices.error && (
          <p role="alert" className="rounded-xl border border-red/40 bg-red/10 px-4 py-3 text-sm text-red">
            {notices.error}
          </p>
        )}
        {/* Siempre montada para que los lectores de pantalla anuncien el aviso. */}
        <p
          role="status"
          className={
            notices.status
              ? "rounded-xl border border-green/40 bg-green/10 px-4 py-3 text-sm text-green [overflow-wrap:anywhere] max-sm:pointer-events-none max-sm:fixed max-sm:inset-x-4 max-sm:top-[4.5rem] max-sm:z-40 max-sm:bg-bg-dark max-sm:shadow-lg"
              : "sr-only"
          }
        >
          {notices.status}
        </p>

        {!loaded ? (
          <p className="text-fg-dark">Cargando…</p>
        ) : (
          <>
            <SpendSummary summary={summary} />

            {items.length === 0 ? (
              <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-fg-dark/60 px-4 py-10 text-center">
                <p className="text-lg font-semibold">Tu lista está vacía.</p>
                <p className="text-sm text-fg-dark">
                  Agrega tu primer producto o restaura una copia de seguridad.
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button type="button" onClick={openNew} className={PRIMARY}>
                    Agregar producto
                  </button>
                  <button type="button" onClick={openFile} className={BUTTON}>
                    Restaurar copia
                  </button>
                </div>
              </div>
            ) : (
              <>
                <ListFilters
                  filters={filters}
                  categories={categories}
                  view={view}
                  onFilters={updateFilters}
                  onView={switchView}
                />

                {!shopping && narrowed && filtered.length > 0 && (
                  <div
                    role="group"
                    aria-label="Acciones con lo filtrado"
                    className="flex flex-wrap items-center gap-2 rounded-xl border border-bg-highlight bg-bg-dark px-3 py-2"
                  >
                    <span className="min-w-0 flex-[1_1_10rem] text-sm text-fg-dark">
                      {plural(filtered.length, "producto")} con este filtro
                    </span>
                    {visible.length > 0 && (
                      <button type="button" onClick={pauseFiltered} className={BUTTON}>
                        Pausar todos ({visible.length})
                      </button>
                    )}
                    {pausedVisible.length > 0 && (
                      <button type="button" onClick={resumeFiltered} className={BUTTON}>
                        Reanudar todos ({pausedVisible.length})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={deleteFiltered}
                      className="h-10 rounded-lg border border-red px-3.5 text-sm text-red hover:bg-red/10"
                    >
                      Eliminar todos ({filtered.length})
                    </button>
                  </div>
                )}

                {shopping && (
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
                    <button
                      type="button"
                      disabled={boughtCount === 0}
                      onClick={() => uncheckAll(true)}
                      className="h-10 flex-none rounded-lg px-2 text-sm font-semibold text-red hover:bg-red/10 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
                    >
                      Desmarcar todos
                    </button>
                  </div>
                )}

                {shopping && (
                  <p className="text-sm text-fg-dark">
                    Toca ✓ para marcar como comprado. Toca el producto para poner precio, peso o
                    descuento.
                  </p>
                )}

                <ItemsView
                  visible={visible}
                  pausedVisible={pausedVisible}
                  activeCount={active.length}
                  hiddenBought={hiddenBought}
                  view={view}
                  onToggle={toggle}
                  onOpen={openItem}
                  onDelete={removeFromTable}
                  onPause={togglePause}
                />
              </>
            )}
          </>
        )}

        {loaded && items.length > 0 && (
          <div
            className={`pointer-events-none fixed inset-x-0 z-30 flex justify-end px-4 sm:hidden ${
              undo ? (shopping ? "bottom-40" : "bottom-24") : shopping ? "bottom-20" : "bottom-4"
            }`}
          >
            <button
              type="button"
              aria-label="Agregar producto"
              onClick={(e) => {
                // Safari no enfoca el botón al tocarlo; sin esto, al cerrar el detalle la lista salta arriba.
                e.currentTarget.focus();
                openNew();
              }}
              className={`pointer-events-auto flex h-14 items-center justify-center gap-2 rounded-full bg-blue font-semibold text-bg-dark shadow-lg hover:bg-cyan ${
                compactAdd ? "w-14" : "px-5"
              }`}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              {!compactAdd && <span aria-hidden="true">Agregar</span>}
            </button>
          </div>
        )}

        {loaded && items.length > 0 && shopping && (
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-bg-highlight bg-bg-dark px-4 py-3">
            <button
              type="button"
              disabled={boughtCount === 0}
              onClick={(e) => startSavePurchase(e.currentTarget)}
              className="mx-auto block h-12 w-full max-w-md rounded-xl bg-blue px-4 text-base font-bold text-bg-dark hover:bg-cyan disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-blue"
            >
              Terminar y guardar compra
            </button>
          </div>
        )}

        <ShopHint
          open={shopHint.open && !shopping && !notices.status}
          onShop={goToShop}
          onClose={closeShopHint}
        />

        <UndoToast
          message={undo?.message ?? null}
          noticeKey={undo?.key ?? 0}
          raised={shopping}
          onUndo={undoLast}
          onDismiss={() => setUndo(null)}
        />

        {categoriesOpen && (
          <CategoriesPanel
            categories={categories}
            counts={counts}
            onAdd={addCategory}
            onRename={renameCategoryTo}
            onMove={(name, delta) => commit(items, moveCategory(categories, name, delta))}
            onRemove={removeCategoryTo}
            onClose={closeCategories}
          />
        )}

        {sameDay && <SameDayDialog todays={sameDay} onChoose={chooseSameDay} />}

        {editing && (
          <ItemDetail
            key={editing.newId}
            item={editingItem}
            newId={editing.newId}
            categories={categories}
            onAddCategory={addCategory}
            fallbackFocus={heading}
            onSave={save}
            onDelete={(id) => {
              if (!items.some((i) => i.id === id) || remove(id)) setEditing(null);
            }}
            onClose={() => setEditing(null)}
          />
        )}
      </main>
    </>
  );
}

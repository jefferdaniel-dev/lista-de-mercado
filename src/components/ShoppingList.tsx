"use client";

import { useRef, useState } from "react";
import { filterItems } from "@/lib/filters";
import { formatCOP, spendSummary } from "@/lib/pricing";
import type { Item } from "@/lib/types";
import { useBackup } from "@/hooks/useBackup";
import { useNotices } from "@/hooks/useNotices";
import { useSavePurchase } from "@/hooks/useSavePurchase";
import { useShoppingData } from "@/hooks/useShoppingData";
import ItemDetail from "./ItemDetail";
import ItemsView from "./ItemsView";
import ListFilters from "./ListFilters";
import MoreMenu from "./MoreMenu";
import SameDayDialog from "./SameDayDialog";
import SectionNav from "./SectionNav";
import { BUTTON, PRIMARY, plural, randomId } from "./shared";
import SpendSummary from "./SpendSummary";
import UndoToast from "./UndoToast";

function uniqueId(items: Item[]): string {
  let id = randomId();
  while (items.some((i) => i.id === id)) id = randomId();
  return id;
}

export default function ShoppingList() {
  const { loaded, items, canSave, saveFailed, filters, view, commit: commitItems, markSaveFailed, updateFilters, changeView } =
    useShoppingData();
  const notices = useNotices();
  const [editing, setEditing] = useState<{ id: string | null; newId: string; snapshot: Item | null } | null>(null);
  const [undo, setUndo] = useState<{ id: string; name: string; key: number } | null>(null);
  const noticeCount = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  function commit(next: Item[]) {
    setUndo(null);
    commitItems(next);
  }

  const active = items.filter((i) => !i.paused);

  function toggle(id: string) {
    notices.clear();
    const target = items.find((i) => i.id === id);
    commit(items.map((i) => (i.id === id ? { ...i, bought: !i.bought } : i)));
    // Con el filtro activo, el producto marcado sale de la vista: se ofrece deshacer.
    if (target && !target.bought && filters.hideBought) setUndo({ id, name: target.name, key: ++noticeCount.current });
  }

  // El botón Deshacer desaparece con el aviso: el foco pasa al encabezado.
  function undoToggle() {
    if (!undo) return;
    commit(items.map((i) => (i.id === undo.id ? { ...i, bought: false } : i)));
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
  const { download, importFile } = useBackup({ items, commit, markSaveFailed, notices });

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
    commit(exists ? items.map((i) => (i.id === item.id ? item : i)) : [...items, item]);
    setEditing(null);
    if (!exists) notices.showStatus(`${item.name} agregado`);
  }

  const filtered = filterItems(items, filters);
  const visible = filtered.filter((i) => !i.paused);
  const pausedVisible = filtered.filter((i) => i.paused);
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
  const openFile = () => fileInput.current?.click();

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
          <MoreMenu
            boughtCount={boughtCount}
            onSavePurchase={() => startSavePurchase()}
            onDownload={download}
            onOpenFile={openFile}
            onUncheck={() => uncheckAll()}
          />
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
            ? "rounded-xl border border-green/40 bg-green/10 px-4 py-3 text-sm text-green [overflow-wrap:anywhere] max-sm:pointer-events-none max-sm:fixed max-sm:inset-x-4 max-sm:top-4 max-sm:z-40 max-sm:bg-bg-dark max-sm:shadow-lg"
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
              <ListFilters
                filters={filters}
                view={view}
                onFilters={updateFilters}
                onView={changeView}
                onUncheck={() => uncheckAll(true)}
                boughtCount={boughtCount}
              />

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

              <ItemsView
                visible={visible}
                pausedVisible={pausedVisible}
                activeCount={active.length}
                view={view}
                onToggle={toggle}
                onOpen={openItem}
                onDelete={removeFromTable}
              />
            </>
          )}
        </>
      )}

      {loaded && items.length > 0 && (
        <div
          // En Modo compra los precios llegan hasta el centro: el botón va a la izquierda para no taparlos.
          className={`pointer-events-none fixed inset-x-0 z-30 flex px-4 sm:hidden ${
            view === "shop" ? "justify-start" : "justify-center"
          } ${undo ? "bottom-24" : "bottom-4"}`}
        >
          <button
            type="button"
            onClick={(e) => {
              // Safari no enfoca el botón al tocarlo; sin esto, al cerrar el detalle la lista salta arriba.
              e.currentTarget.focus();
              openNew();
            }}
            className="pointer-events-auto h-12 rounded-full bg-blue px-4 text-sm font-semibold text-bg-dark shadow-lg hover:bg-cyan"
          >
            <span aria-hidden="true">+ </span>Agregar
          </button>
        </div>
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
            if (!items.some((i) => i.id === id) || remove(id)) setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </main>
  );
}

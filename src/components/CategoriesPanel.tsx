"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { categoryNameError } from "@/lib/categories";
import { BUTTON, PRIMARY, plural } from "./shared";

const FIELD = "h-10 min-w-0 rounded-lg border border-fg-dark/60 bg-bg px-3 text-sm text-fg placeholder:text-fg-dark";
const ICON = "h-10 min-w-10 rounded-lg border border-fg-dark/60 bg-bg-dark px-2 text-sm text-fg hover:bg-bg-highlight";
const DISABLED = "aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-bg-dark";
const FOCUSABLE = "input, select, button:not(:disabled)";

type Props = {
  categories: string[];
  counts: Record<string, number>;
  onAdd: (name: string) => void;
  onRename: (from: string, to: string) => void;
  onMove: (name: string, delta: -1 | 1) => void;
  onRemove: (name: string, destination: string | null) => void;
  onClose: () => void;
};

export default function CategoriesPanel({ categories, counts, onAdd, onRename, onMove, onRemove, onClose }: Props) {
  const titleId = useId();
  const addErrorId = useId();
  const renameErrorId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const addField = useRef<HTMLInputElement>(null);
  const pendingFocus = useRef<string | null>(null);
  const [addValue, setAddValue] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renameError, setRenameError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<{ name: string; destination: string } | null>(null);

  useEffect(() => {
    addField.current?.focus();
  }, []);

  // Tras cambiar la fila, el foco vuelve al botón que se usó (o a su nuevo nombre).
  useEffect(() => {
    const label = pendingFocus.current;
    if (!label || renaming !== null) return;
    pendingFocus.current = null;
    [...(panel.current?.querySelectorAll("button") ?? [])].find((b) => b.getAttribute("aria-label") === label)?.focus();
  });

  const count = (name: string) => counts[name] ?? 0;

  function add() {
    const error = categoryNameError(addValue, categories);
    setAddError(error);
    if (error) return;
    onAdd(addValue.trim());
    setAddValue("");
  }

  function startRename(name: string) {
    setRemoving(null);
    setRenaming(name);
    setRenameValue(name);
    setRenameError(null);
  }

  function cancelRename() {
    if (renaming) pendingFocus.current = `Renombrar ${renaming}`;
    setRenaming(null);
    setRenameError(null);
  }

  function saveRename() {
    if (!renaming) return;
    const error = categoryNameError(renameValue, categories, renaming);
    setRenameError(error);
    if (error) return;
    const next = renameValue.trim();
    if (next !== renaming) onRename(renaming, next);
    pendingFocus.current = `Renombrar ${next}`;
    setRenaming(null);
  }

  function startRemove(name: string) {
    if (categories.length <= 1) return;
    if (count(name) === 0) {
      onRemove(name, null);
      addField.current?.focus();
      return;
    }
    setRenaming(null);
    const others = categories.filter((c) => c !== name);
    setRemoving({ name, destination: others.includes("Otros") ? "Otros" : others[0] });
  }

  function confirmRemove(name: string, destination: string) {
    onRemove(name, destination);
    setRemoving(null);
    addField.current?.focus();
  }

  function cancelRemove(name: string) {
    pendingFocus.current = `Eliminar ${name}`;
    setRemoving(null);
  }

  function move(name: string, delta: -1 | 1) {
    const index = categories.indexOf(name);
    if (index + delta < 0 || index + delta >= categories.length) return;
    pendingFocus.current = `${delta < 0 ? "Subir" : "Bajar"} ${name}`;
    onMove(name, delta);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.stopPropagation();
      if (renaming) cancelRename();
      else if (removing) {
        cancelRemove(removing.name);
      } else onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const nodes = [...e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function onEnter(e: KeyboardEvent<HTMLInputElement>, action: () => void) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    action();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-bg-dark/80 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        className="flex max-h-[90dvh] w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-t-2xl border border-fg-dark/60 bg-bg p-4 shadow-2xl sm:rounded-2xl sm:p-5"
      >
        <h2 id={titleId} className="text-lg font-bold">
          Categorías
        </h2>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-end gap-2">
            <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-xs text-fg-dark">
              Nueva categoría
              <input
                ref={addField}
                type="text"
                value={addValue}
                aria-invalid={addError ? true : undefined}
                aria-describedby={addError ? addErrorId : undefined}
                onChange={(e) => setAddValue(e.target.value)}
                onKeyDown={(e) => onEnter(e, add)}
                className={FIELD}
              />
            </label>
            <button type="button" onClick={add} className={PRIMARY}>
              Agregar
            </button>
          </div>
          {addError && (
            <p id={addErrorId} role="alert" className="text-sm text-red">
              {addError}
            </p>
          )}
        </div>

        <ul className="flex flex-col gap-2">
          {categories.map((name, index) => (
            <li key={name} className="flex flex-col gap-2 rounded-xl border border-bg-highlight bg-bg-dark p-2.5">
              {renaming === name ? (
                <div className="flex flex-col gap-1.5">
                  <label className="flex flex-col gap-1.5 text-xs text-fg-dark">
                    Nuevo nombre de {name}
                    <input
                      type="text"
                      value={renameValue}
                      autoFocus
                      aria-invalid={renameError ? true : undefined}
                      aria-describedby={renameError ? renameErrorId : undefined}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => onEnter(e, saveRename)}
                      className={FIELD}
                    />
                  </label>
                  {renameError && (
                    <p id={renameErrorId} role="alert" className="text-sm text-red">
                      {renameError}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <button type="button" onClick={saveRename} className={PRIMARY}>
                      Guardar nombre
                    </button>
                    <button type="button" onClick={cancelRename} className={BUTTON}>
                      Cancelar renombrado
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                    <span className="font-semibold">{name}</span>{" "}
                    <span className="text-sm text-fg-dark">{plural(count(name), "producto")}</span>
                  </span>
                  <button
                    type="button"
                    aria-label={`Subir ${name}`}
                    aria-disabled={index === 0}
                    onClick={() => move(name, -1)}
                    className={`${ICON} ${DISABLED}`}
                  >
                    <span aria-hidden="true">↑</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Bajar ${name}`}
                    aria-disabled={index === categories.length - 1}
                    onClick={() => move(name, 1)}
                    className={`${ICON} ${DISABLED}`}
                  >
                    <span aria-hidden="true">↓</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Renombrar ${name}`}
                    onClick={() => startRename(name)}
                    className={ICON}
                  >
                    Renombrar
                  </button>
                  <button
                    type="button"
                    aria-label={`Eliminar ${name}`}
                    aria-disabled={categories.length <= 1}
                    onClick={() => startRemove(name)}
                    className="h-10 rounded-lg border border-red px-2 text-sm text-red hover:bg-red/10 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-transparent"
                  >
                    Eliminar
                  </button>
                </div>
              )}

              {removing?.name === name && (
                <div className="flex flex-col gap-2 border-t border-bg-highlight pt-2">
                  <label className="flex flex-col gap-1.5 text-xs text-fg-dark">
                    {`${count(name) === 1 ? "1 producto pasa" : `${count(name)} productos pasan`} a…`}
                    <select
                      value={removing.destination}
                      onChange={(e) => setRemoving({ name, destination: e.target.value })}
                      className={FIELD}
                    >
                      {categories
                        .filter((c) => c !== name)
                        .map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                    </select>
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => confirmRemove(name, removing.destination)}
                      className={PRIMARY}
                    >
                      Mover y eliminar
                    </button>
                    <button
                      type="button"
                      onClick={() => cancelRemove(name)}
                      className={BUTTON}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>

        {categories.length <= 1 && (
          <p className="text-sm text-fg-dark">Debe quedar al menos una categoría.</p>
        )}

        <button type="button" onClick={onClose} className={PRIMARY}>
          Cerrar
        </button>
      </div>
    </div>
  );
}

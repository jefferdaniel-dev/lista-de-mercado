"use client";

import { useEffect, useId, useRef, useState } from "react";
import { BUTTON } from "./shared";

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

export default function MoreMenu({
  boughtCount,
  onSavePurchase,
  onDownload,
  onOpenFile,
  onUncheck,
  onCategories,
}: {
  boughtCount: number;
  onSavePurchase: () => void;
  onDownload: () => void;
  onOpenFile: () => void;
  onUncheck: () => void;
  onCategories: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const moreButton = useRef<HTMLButtonElement>(null);
  const menuId = useId();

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

  return (
    <div className="relative shrink-0 sm:hidden">
      <button
        ref={moreButton}
        type="button"
        aria-label="Más acciones"
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? menuId : undefined}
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
          className="absolute right-0 top-full z-50 mt-1 flex w-56 max-w-[calc(100vw-2rem)] flex-col rounded-xl border border-fg-dark/60 bg-bg p-1 shadow-2xl"
        >
          <MenuAction label="Guardar compra de hoy" disabled={boughtCount === 0} onSelect={() => runFromMenu(onSavePurchase)} />
          <MenuAction label="Guardar copia de seguridad" onSelect={() => runFromMenu(onDownload)} />
          <MenuAction label="Restaurar copia" onSelect={() => runFromMenu(onOpenFile)} />
          <MenuAction label="Categorías" onSelect={() => runFromMenu(onCategories)} />
          <MenuAction label="Desmarcar todos" disabled={boughtCount === 0} onSelect={() => runFromMenu(onUncheck)} />
        </div>
      )}
    </div>
  );
}

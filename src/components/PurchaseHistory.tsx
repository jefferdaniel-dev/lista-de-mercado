"use client";

import { useEffect, useId, useRef, useState } from "react";
import { formatCOP } from "@/lib/pricing";
import { backupHistory, historyToJson, loadHistory, saveHistory } from "@/lib/storage";
import type { Purchase } from "@/lib/types";
import SectionNav from "./SectionNav";
import { BUTTON, plural } from "./shared";

const DATE = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", year: "numeric" });

function readableDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return DATE.format(new Date(y, m - 1, d));
}

const purchaseLabel = (p: Purchase) =>
  `${readableDate(p.date)} (${plural(p.items.length, "producto")}, ${formatCOP(p.spent)})`;

function PurchaseRow({
  purchase,
  canDelete,
  onDelete,
}: {
  purchase: Purchase;
  canDelete: boolean;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const date = readableDate(purchase.date);
  return (
    <li className="rounded-xl border border-bg-highlight bg-bg-dark">
      <div className="flex items-stretch gap-1 p-1.5">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panel}
          onClick={() => setOpen(!open)}
          className="flex min-h-11 min-w-0 flex-1 flex-col gap-0.5 rounded-lg px-3 py-1.5 text-left hover:bg-bg-highlight sm:flex-row sm:items-center sm:justify-between sm:gap-4"
        >
          <span className="font-semibold">
            <span aria-hidden="true">{open ? "▾ " : "▸ "}</span>
            {date}
          </span>
          <span className="text-sm text-fg-dark">
            {plural(purchase.items.length, "producto")} · {formatCOP(purchase.spent)}
          </span>
        </button>
        <button
          type="button"
          disabled={!canDelete}
          aria-label={`Borrar la compra del ${purchaseLabel(purchase)}`}
          onClick={onDelete}
          className="h-11 flex-none rounded-lg px-3 text-sm text-red hover:bg-red/10 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
        >
          Borrar
        </button>
      </div>
      {open && (
        <ul id={panel} className="flex flex-col divide-y divide-bg-highlight border-t border-bg-highlight px-4">
          {purchase.items.map((item, i) => (
            // Una compra puede traer el mismo id de producto más de una vez.
            <li key={`${item.id}-${i}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span className="min-w-0">
                <span aria-hidden="true">{item.emoji} </span>
                {item.name}
                <span className="text-fg-dark">
                  {" "}
                  · {item.amount} {item.unit}
                </span>
              </span>
              <span className="flex-none tabular-nums">
                {item.total === null ? (
                  <span className="text-yellow">Sin precio</span>
                ) : (
                  formatCOP(item.total)
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export default function PurchaseHistory() {
  const [loaded, setLoaded] = useState(false);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [canSave, setCanSave] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const readHistory = () => {
      const stored = loadHistory();
      setPurchases(stored.purchases);
      setCanSave(stored.canSave);
    };
    /* eslint-disable react-hooks/set-state-in-effect -- sincroniza con localStorage tras montar */
    readHistory();
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */

    // Al volver con Atrás/Adelante el navegador puede restaurar la página de su caché con datos viejos.
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) readHistory();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  function remove(purchase: Purchase) {
    if (!window.confirm(`¿Borrar la compra del ${purchaseLabel(purchase)}?`)) return;
    // Se relee: otra pestaña pudo guardar compras desde que se abrió la página.
    const current = loadHistory();
    if (!current.canSave) {
      setError("No se pudo respaldar el historial guardado, así que no se borró nada. Descarga el historial antes de borrar.");
      return;
    }
    if (!backupHistory(current.purchases.filter((p) => p.id === purchase.id))) {
      setError("No se pudo respaldar el historial, así que no se borró nada. Descarga el historial antes de borrar.");
      return;
    }
    const next = current.purchases.filter((p) => p.id !== purchase.id);
    if (!saveHistory(next)) {
      setError("No se pudo guardar el cambio en este navegador.");
      return;
    }
    setError(null);
    setStatus(null);
    setPurchases(next);
    heading.current?.focus();
  }

  function download() {
    const { purchases: current } = loadHistory();
    const blob = new Blob([historyToJson(current)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "historial-de-compras.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Revocar en el mismo tick puede cancelar la descarga en algunos navegadores.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setError(null);
    setStatus(`Historial descargado: ${plural(current.length, "compra")}. Para restaurarlo, usa Restaurar copia en Mercado.`);
  }

  // Más reciente primero; con la misma fecha, la última guardada.
  const sorted = [...purchases].reverse().sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      <SectionNav current="historial" />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 ref={heading} tabIndex={-1} className="text-2xl font-bold sm:text-3xl">
            Historial de compras
          </h1>
          {purchases.length > 0 && (
            <button type="button" onClick={download} className={BUTTON}>
              Descargar historial
            </button>
          )}
        </header>

        {!canSave && (
          <p role="alert" className="rounded-xl border border-yellow/40 bg-yellow/10 px-4 py-3 text-sm text-yellow">
            No se pudo respaldar el historial guardado, así que no se puede borrar nada en este navegador.
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-xl border border-red/40 bg-red/10 px-4 py-3 text-sm text-red">
            {error}
          </p>
        )}

        {status && (
          <p role="status" className="rounded-xl border border-green/40 bg-green/10 px-4 py-3 text-sm text-green">
            {status}
          </p>
        )}

        {!loaded ? (
          <p className="text-fg-dark">Cargando…</p>
        ) : purchases.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-fg-dark/60 px-4 py-10 text-center">
            <p className="text-lg font-semibold">Aún no hay compras guardadas.</p>
            <p className="text-sm text-fg-dark">
              En Mercado, abre Modo compra, marca lo que compraste y toca «Terminar y guardar compra». Aquí verás cada compra
              con sus precios.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {sorted.map((p) => (
              <PurchaseRow key={p.id} purchase={p} canDelete={canSave} onDelete={() => remove(p)} />
            ))}
          </ul>
        )}
      </main>
    </>
  );
}

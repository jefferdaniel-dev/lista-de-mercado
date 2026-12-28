"use client";

import { useId, useState } from "react";
import type { Item, View } from "@/lib/types";
import ItemCards from "./ItemCards";
import ItemTable from "./ItemTable";
import { BUTTON } from "./shared";

// En Organizar, la tabla y las tarjetas se alternan solo con CSS (640 px): display:none saca la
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

export default function ItemsView({
  visible,
  pausedVisible,
  activeCount,
  view,
  onToggle,
  onOpen,
  onDelete,
}: {
  visible: Item[];
  pausedVisible: Item[];
  activeCount: number;
  view: View;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [pausedOpen, setPausedOpen] = useState(false);
  const pausedId = useId();
  return (
    <>
      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-fg-dark/60 p-8 text-center text-fg-dark">
          {activeCount === 0 ? "Todos los productos están pausados." : "No hay productos con estos filtros."}
        </p>
      ) : (
        <Items items={visible} view={view} onToggle={onToggle} onOpen={onOpen} onDelete={onDelete} />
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
              <Items paused items={pausedVisible} view={view} onToggle={onToggle} onOpen={onOpen} onDelete={onDelete} />
            )}
          </div>
        </section>
      )}
    </>
  );
}

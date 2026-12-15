import type { Item } from "@/lib/types";
import { PauseButton, Price, Tag, quantityLabel, unitPriceLabel } from "./itemParts";

type Props = {
  items: Item[];
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onPause: (id: string) => void;
  paused?: boolean;
};

const CELL = "border-b border-bg-highlight px-4 py-2.5";
const HEAD = "border-b border-bg-highlight px-4 py-3 font-semibold";

export default function ItemTable({ items, onToggle, onOpen, onDelete, onPause, paused = false }: Props) {
  return (
    <div className="relative overflow-x-auto rounded-xl border border-bg-highlight bg-bg-dark">
      <table className="w-full min-w-[60rem] table-fixed border-collapse text-sm">
        {/* Anchos fijos: la tabla de Pausados es otra tabla y debe alinear sus columnas con la principal. */}
        <colgroup>
          <col />
          <col className="w-[6.5rem]" />
          <col className="w-32" />
          <col className="w-36" />
          <col className="w-[7.5rem]" />
          <col className="w-32" />
          <col className="w-40" />
        </colgroup>
        <thead>
          <tr className="text-left text-xs uppercase tracking-wide text-fg-dark">
            <th scope="col" className={HEAD}>Producto</th>
            <th scope="col" className={HEAD}>Comprado</th>
            <th scope="col" className={HEAD}>Cantidad</th>
            <th scope="col" className={`${HEAD} text-right`}>Precio</th>
            <th scope="col" className={HEAD}>Frecuencia</th>
            <th scope="col" className={HEAD}>Categoría</th>
            <th scope="col" className={HEAD}>
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className={`hover:bg-bg-highlight/40 ${item.bought ? "opacity-70" : ""}`}>
              <td className={CELL}>
                <span aria-hidden="true" className="mr-2">
                  {item.emoji}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.focus();
                    onOpen(item.id);
                  }}
                  className={`inline-flex min-h-10 max-w-full items-center text-left [overflow-wrap:anywhere] hover:text-cyan ${
                    item.bought
                      ? "text-fg-dark line-through"
                      : "text-fg underline decoration-terminal-black underline-offset-4"
                  }`}
                >
                  {item.name}
                </button>
              </td>
              <td className={CELL}>
                {paused ? (
                  <span className="text-yellow">Pausado</span>
                ) : (
                  <label className="flex size-10 cursor-pointer items-center justify-center">
                    <input
                      type="checkbox"
                      aria-label={`Comprado: ${item.name}`}
                      checked={item.bought}
                      onChange={() => onToggle(item.id)}
                      className="size-5 cursor-pointer accent-green"
                    />
                  </label>
                )}
              </td>
              <td className={`${CELL} text-fg-dark`}>{quantityLabel(item)}</td>
              <td className={`${CELL} text-right`}>
                <span className="flex flex-col items-end gap-0.5">
                  <Price item={item} />
                  <span className="text-xs text-fg-dark">
                    {unitPriceLabel(item)}
                  </span>
                </span>
              </td>
              <td className={CELL}>
                <Tag frequency={item.frequency} />
              </td>
              <td className={CELL}>
                <Tag category={item.category} />
              </td>
              <td className={`${CELL} whitespace-nowrap text-right`}>
                <button
                  type="button"
                  aria-label={`Editar ${item.name}`}
                  onClick={(e) => {
                    e.currentTarget.focus();
                    onOpen(item.id);
                  }}
                  className="inline-flex size-10 items-center justify-center rounded-lg text-fg-dark hover:bg-bg-highlight"
                >
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                  </svg>
                </button>
                <PauseButton item={item} onPause={onPause} />
                <button
                  type="button"
                  aria-label={`Eliminar ${item.name}`}
                  onClick={() => onDelete(item.id)}
                  className="inline-flex size-10 items-center justify-center rounded-lg text-red hover:bg-bg-highlight"
                >
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 6h18" />
                    <path d="M8 6V4h8v2" />
                    <path d="M19 6l-1 14H6L5 6" />
                  </svg>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

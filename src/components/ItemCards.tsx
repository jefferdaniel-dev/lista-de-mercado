import type { Item } from "@/lib/types";
import { CheckCircle, Price, Tag, quantityLabel } from "./itemParts";

type Props = {
  items: Item[];
  variant: "cards" | "shop";
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  paused?: boolean;
};

// El botón del nombre se estira (after:inset-0) para que tocar toda la tarjeta abra el detalle;
// el círculo ✓ queda por encima (z-10) y solo marca o desmarca.
export default function ItemCards({ items, variant, onToggle, onOpen, paused = false }: Props) {
  const shop = variant === "shop";
  return (
    <ul
      className={
        shop
          ? "flex flex-col overflow-hidden rounded-xl border border-bg-highlight"
          : "grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(260px,1fr))]"
      }
    >
      {items.map((item) => (
        <li
          key={item.id}
          className={`relative flex ${
            shop
              ? "min-h-16 items-center gap-3.5 border-b border-bg-highlight px-4 py-2.5 last:border-b-0"
              : "flex-col gap-3.5 rounded-2xl border p-4"
          } ${
            item.bought
              ? "bg-bg-dark opacity-70"
              : shop
                ? "bg-bg"
                : "border-terminal-black bg-bg-highlight/40"
          } ${!shop && item.bought ? "border-bg-highlight" : ""} hover:bg-bg-highlight/60`}
        >
          <div className="flex w-full items-center gap-3">
            <span aria-hidden="true" className="flex-none text-3xl leading-none">
              {item.emoji}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-baseline justify-between gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.focus();
                    onOpen(item.id);
                  }}
                  className={`min-w-0 truncate text-left text-base font-semibold after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-blue ${
                    item.bought ? "text-fg-dark line-through" : "text-fg"
                  }`}
                >
                  {item.name}
                </button>
                {shop && <Price item={item} />}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm text-fg-dark">
                <span>{quantityLabel(item)}</span>
                {shop && <Tag label={item.category} />}
              </div>
            </div>
            {!paused && (
              <CheckCircle
                checked={item.bought}
                label={`Comprado: ${item.name}`}
                onToggle={() => onToggle(item.id)}
                className="relative z-10"
              />
            )}
          </div>
          {!shop && (
            <div className="flex w-full items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <Tag label={item.frequency} />
                <Tag label={item.category} />
              </div>
              <Price item={item} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

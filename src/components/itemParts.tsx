import { formatCOP, itemTotal } from "@/lib/pricing";
import type { Category, Frequency, Item } from "@/lib/types";

const TAG_TONES: Record<Frequency | Category, string> = {
  Semanal: "bg-orange/15 text-orange border-orange/35",
  Quincenal: "bg-yellow/15 text-yellow border-yellow/35",
  Ocasional: "bg-blue/15 text-blue border-blue/35",
  Frutas: "bg-red/15 text-red border-red/35",
  Verduras: "bg-green/15 text-green border-green/35",
  Carnes: "bg-magenta/15 text-magenta border-magenta/35",
  Nevera: "bg-cyan/15 text-cyan border-cyan/35",
  Abarrotes: "bg-teal/15 text-teal border-teal/35",
  Limpieza: "bg-fg-dark/15 text-fg-dark border-fg-dark/35",
};

export function Tag({ label }: { label: Frequency | Category }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TAG_TONES[label]}`}
    >
      {label}
    </span>
  );
}

const NUMBER = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 3 });

export const formatAmount = (n: number) => NUMBER.format(n);

export function quantityLabel(item: Item): string {
  const base = `${formatAmount(item.amount)} ${item.unit}`;
  return item.note ? `${base} · ${item.note}` : base;
}

export function priceLabel(item: Item): string {
  const total = itemTotal(item);
  return total === null ? "Sin precio" : formatCOP(total);
}

export function unitPriceLabel(item: Item): string {
  if (item.price === null) return "";
  const base = item.priceMode === "unit" ? `${formatCOP(item.price)} / ${item.unit}` : "precio total";
  if (!item.discount || item.discount.value === 0) return base;
  const off =
    item.discount.type === "pct"
      ? `${formatAmount(item.discount.value)} %`
      : formatCOP(item.discount.value);
  return `${base} · −${off}`;
}

export function Price({ item, className = "" }: { item: Item; className?: string }) {
  const missing = item.price === null;
  return (
    <span
      className={`whitespace-nowrap tabular-nums ${
        missing ? "text-sm italic text-fg-dark" : "font-bold text-fg"
      } ${className}`}
    >
      {priceLabel(item)}
    </span>
  );
}

export function CheckCircle({
  checked,
  label,
  onToggle,
  disabled = false,
  className = "",
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={checked}
      disabled={disabled}
      onClick={onToggle}
      className={`flex size-11 flex-none items-center justify-center rounded-full disabled:cursor-not-allowed disabled:opacity-40 ${
        checked ? "bg-green" : "border-2 border-fg-dark bg-transparent hover:border-green"
      } ${className}`}
    >
      {checked && (
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-bg-dark"
        >
          <path d="M5 12l5 5L20 7" />
        </svg>
      )}
    </button>
  );
}

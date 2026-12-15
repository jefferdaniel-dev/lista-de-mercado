import type { ReactNode } from "react";
import { formatCOP, itemTotal } from "@/lib/pricing";
import { FREQUENCY_LABELS, type Category, type Frequency, type Item } from "@/lib/types";

// La frecuencia va en gris: el amarillo queda solo para "Pausado" y el verde para "Comprado".
const FREQUENCY_TONE = "bg-fg-dark/10 text-fg-dark border-fg-dark/35";

// Las categorías son del usuario: el color sale del nombre, así cada una conserva el suyo.
const CATEGORY_TONES = [
  "bg-red/15 text-red border-red/35",
  "bg-green/15 text-green border-green/35",
  "bg-magenta/15 text-magenta border-magenta/35",
  "bg-cyan/15 text-cyan border-cyan/35",
  "bg-teal/15 text-teal border-teal/35",
  "bg-fg-dark/15 text-fg-dark border-fg-dark/35",
];

function categoryTone(name: string): string {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0;
  return CATEGORY_TONES[hash % CATEGORY_TONES.length];
}

export function Tag(props: { frequency: Frequency } | { category: Category }) {
  const isFrequency = "frequency" in props;
  const tone = isFrequency ? FREQUENCY_TONE : categoryTone(props.category);
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tone}`}
    >
      {isFrequency ? FREQUENCY_LABELS[props.frequency] : props.category}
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

export function StatusPill({ item }: { item: Item }) {
  if (item.paused) {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-yellow/40 bg-yellow/15 px-2 py-0.5 text-xs font-semibold text-yellow">
        <PauseIcon size={11} />
        Pausado
      </span>
    );
  }
  if (!item.bought) return null;
  return (
    <span className="whitespace-nowrap rounded-full border border-green/40 bg-green/15 px-2 py-0.5 text-xs font-semibold text-green">
      Comprado
    </span>
  );
}

const icon = (size: number, children: ReactNode) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);

export const PauseIcon = ({ size = 18 }: { size?: number }) => icon(size, <path d="M9 5v14M15 5v14" />);
export const PlayIcon = ({ size = 18 }: { size?: number }) => icon(size, <path d="M7 5l12 7-12 7z" />);
export const EditIcon = ({ size = 18 }: { size?: number }) =>
  icon(
    size,
    <>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </>,
  );
export const TrashIcon = ({ size = 18 }: { size?: number }) =>
  icon(
    size,
    <>
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
    </>,
  );

// Pausar: el producto sale de la compra y de los totales, pero no se borra. Reanudar lo devuelve.
export function PauseButton({
  item,
  onPause,
  className = "",
}: {
  item: Item;
  onPause: (id: string) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={`${item.paused ? "Reanudar" : "Pausar"} ${item.name}`}
      title={item.paused ? "Reanudar" : "Pausar"}
      onClick={() => onPause(item.id)}
      className={`inline-flex size-11 flex-none items-center justify-center rounded-lg hover:bg-bg-highlight sm:size-10 ${
        item.paused ? "text-yellow" : "text-fg-dark"
      } ${className}`}
    >
      {item.paused ? <PlayIcon /> : <PauseIcon />}
    </button>
  );
}

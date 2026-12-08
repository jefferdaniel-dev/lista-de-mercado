import type { Item } from "./types";

export function itemTotal(item: Item): number | null {
  if (item.price === null) return null;
  const subtotal = item.priceMode === "unit" ? item.price * item.amount : item.price;
  const discount = !item.discount
    ? 0
    : item.discount.type === "pct"
      ? (subtotal * item.discount.value) / 100
      : item.discount.value;
  if (!Number.isFinite(subtotal) || !Number.isFinite(discount)) return null;
  return Math.max(0, Math.round(subtotal - discount));
}

export function spendSummary(items: Item[]): {
  spent: number;
  pending: number;
  total: number;
  missingPrice: number;
} {
  let spent = 0;
  let pending = 0;
  let missingPrice = 0;
  for (const item of items) {
    const total = itemTotal(item);
    if (total === null) missingPrice++;
    else if (item.bought) spent += total;
    else pending += total;
  }
  return { spent, pending, total: spent + pending, missingPrice };
}

const COP = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

export function formatCOP(n: number): string {
  return `$ ${COP.format(n)}`;
}

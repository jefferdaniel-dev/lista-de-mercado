import type { Purchase, Unit } from "./types";

export type PriceEntry = { date: string; unitPrice: number };
export type Trend = "up" | "down" | "flat";
export type Comparison = { kind: "pricier" | "cheaper" | "same"; percent: number };

export type PriceHistory = {
  /** Cronológico, el más antiguo primero (para la gráfica). */
  entries: PriceEntry[];
  /** Hasta 5, el más reciente primero. */
  recent: PriceEntry[];
  stats: { min: PriceEntry; max: PriceEntry; average: number } | null;
  trend: Trend | null;
  comparison: Comparison | null;
};

const RECENT = 5;
const TREND_THRESHOLD = 0.05;
const SAME_THRESHOLD = 0.01;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function trendOf(entries: PriceEntry[]): Trend {
  const half = Math.floor(entries.length / 2);
  const older = median(entries.slice(0, half).map((e) => e.unitPrice));
  const newer = median(entries.slice(entries.length - half).map((e) => e.unitPrice));
  if (older === 0) return newer > 0 ? "up" : "flat";
  const change = (newer - older) / older;
  return change > TREND_THRESHOLD ? "up" : change < -TREND_THRESHOLD ? "down" : "flat";
}

// Solo cuentan compras del mismo producto (por id), con precio y en la unidad actual.
export function priceHistory(
  purchases: Purchase[],
  itemId: string,
  unit: Unit,
  currentUnitPrice: number | null,
): PriceHistory | null {
  const entries: PriceEntry[] = [];
  for (const purchase of purchases) {
    for (const line of purchase.items) {
      if (line.id === itemId && line.unit === unit && line.total !== null) {
        entries.push({ date: purchase.date, unitPrice: line.total / line.amount });
      }
    }
  }
  if (entries.length === 0) return null;
  // Estable: el empate de fecha conserva el orden guardado.
  entries.sort((a, b) => a.date.localeCompare(b.date));
  const recent = entries.slice(-RECENT).reverse();
  if (entries.length === 1) return { entries, recent, stats: null, trend: null, comparison: null };

  let min = entries[0];
  let max = entries[0];
  let sum = 0;
  for (const e of entries) {
    if (e.unitPrice < min.unitPrice) min = e;
    if (e.unitPrice > max.unitPrice) max = e;
    sum += e.unitPrice;
  }
  const average = sum / entries.length;

  let comparison: Comparison | null = null;
  if (currentUnitPrice !== null && average > 0) {
    const diff = (currentUnitPrice - average) / average;
    comparison =
      Math.abs(diff) <= SAME_THRESHOLD
        ? { kind: "same", percent: 0 }
        : { kind: diff > 0 ? "pricier" : "cheaper", percent: Math.round(Math.abs(diff) * 100) };
  }
  return {
    entries,
    recent,
    stats: { min, max, average },
    trend: entries.length >= 3 ? trendOf(entries) : null,
    comparison,
  };
}

import type { Unit } from "./types";

export const MAX_AMOUNT = 100_000;

// "keep": la palabra original se conserva en la nota (p. ej. "Paca" ≈ paquete).
const UNIT_WORDS: Record<string, { unit: Unit; keep?: boolean }> = {
  und: { unit: "und" },
  unds: { unit: "und" },
  un: { unit: "und" },
  u: { unit: "und" },
  unidad: { unit: "und" },
  unidades: { unit: "und" },
  kg: { unit: "kg" },
  kgs: { unit: "kg" },
  kilo: { unit: "kg" },
  kilos: { unit: "kg" },
  g: { unit: "g" },
  gr: { unit: "g" },
  grs: { unit: "g" },
  gramo: { unit: "g" },
  gramos: { unit: "g" },
  lb: { unit: "lb" },
  lbs: { unit: "lb" },
  libra: { unit: "lb" },
  libras: { unit: "lb" },
  l: { unit: "L" },
  lt: { unit: "L" },
  lts: { unit: "L" },
  litro: { unit: "L" },
  litros: { unit: "L" },
  ml: { unit: "ml" },
  paquete: { unit: "paquete" },
  paquetes: { unit: "paquete" },
  paca: { unit: "paquete", keep: true },
  pacas: { unit: "paquete", keep: true },
};

const NUM = String.raw`(\d+(?:[.,]\d+)?)`;

function toAmount(text: string): number | null {
  const n = Number(text.replace(",", "."));
  return Number.isFinite(n) && n > 0 && n <= MAX_AMOUNT ? n : null;
}

function unitWord(word: string) {
  return Object.hasOwn(UNIT_WORDS, word.toLowerCase()) ? UNIT_WORDS[word.toLowerCase()] : null;
}

function numberWithUnit(amountText: string, word: string) {
  const amount = toAmount(amountText);
  const unit = unitWord(word);
  if (amount === null || !unit) return null;
  return { amount, unit: unit.unit, note: unit.keep ? word : "" };
}

export function parseQuantity(text: string): { amount: number; unit: Unit; note: string } {
  const source = text.trim().replace(/\s+/g, " ");
  const fallback = { amount: 1, unit: "und" as Unit, note: source };
  let m: RegExpMatchArray | null;

  // "2 bolsas = 1.5 Kg": manda la medida; lo de la izquierda queda como nota.
  if ((m = source.match(new RegExp(String.raw`^(.+?)\s*=\s*${NUM}\s*(\p{L}+)$`, "iu")))) {
    const parsed = numberWithUnit(m[2], m[3]);
    return parsed ? { ...parsed, note: m[1] } : fallback;
  }
  // "2 X 15" → 2 und, nota "x15".
  if ((m = source.match(new RegExp(String.raw`^${NUM}\s*x\s*${NUM}$`, "i")))) {
    const amount = toAmount(m[1]);
    return amount === null ? fallback : { amount, unit: "und", note: `x${m[2]}` };
  }
  // "X3" → 3 und.
  if ((m = source.match(new RegExp(String.raw`^x\s*${NUM}$`, "i")))) {
    const amount = toAmount(m[1]);
    return amount === null ? fallback : { amount, unit: "und", note: "" };
  }
  // "5" → 5 und.
  if ((m = source.match(new RegExp(String.raw`^${NUM}$`)))) {
    const amount = toAmount(m[1]);
    return amount === null ? fallback : { amount, unit: "und", note: "" };
  }
  // "2 kg", "1 Paca" o "1 Botella 3L" (lo que no es unidad va a la nota).
  if ((m = source.match(new RegExp(String.raw`^${NUM}\s*(.+)$`, "u")))) {
    const amount = toAmount(m[1]);
    if (amount === null) return fallback;
    return numberWithUnit(m[1], m[2]) ?? { amount, unit: "und", note: m[2] };
  }
  // "Paquete x12" → 1 paquete, nota "x12".
  if ((m = source.match(/^(\p{L}+)\s+(.+)$/u))) {
    const unit = unitWord(m[1]);
    if (unit) return { amount: 1, unit: unit.unit, note: unit.keep ? source : m[2] };
  }
  return fallback;
}

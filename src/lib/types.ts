export const MAX_ITEMS = 2000;

export const FREQUENCIES = ["Semanal", "Quincenal", "Ocasional"] as const;

export const UNITS = ["und", "kg", "g", "lb", "L", "ml", "paquete"] as const;

export type Category = string;
export type Frequency = (typeof FREQUENCIES)[number];

// Solo lo que se muestra: los valores guardados siguen siendo los de FREQUENCIES.
export const FREQUENCY_LABELS: Record<Frequency, string> = {
  Semanal: "Cada semana",
  Quincenal: "Cada 15 días",
  Ocasional: "De vez en cuando",
};
export type Unit = (typeof UNITS)[number];

export type PriceMode = "unit" | "total";

export type Discount = { type: "pct" | "amount"; value: number };

export type Item = {
  id: string;
  name: string;
  emoji: string;
  bought: boolean;
  amount: number;
  unit: Unit;
  note: string;
  price: number | null;
  priceMode: PriceMode;
  discount: Discount | null;
  paused: boolean;
  frequency: Frequency;
  category: Category;
};

export type Filters = {
  search: string;
  hideBought: boolean;
  category: Category | "";
  frequency: Frequency[];
};

export type View = "shop" | "organize";

export type PurchaseItem = Pick<
  Item,
  "id" | "name" | "emoji" | "category" | "amount" | "unit" | "price" | "priceMode" | "discount"
> & { total: number | null };

export type Purchase = {
  id: string;
  date: string;
  items: PurchaseItem[];
  spent: number;
};

export type Session = { kind: "guest" } | { kind: "test"; email: string };

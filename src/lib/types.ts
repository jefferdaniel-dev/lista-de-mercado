export const CATEGORIES = [
  "Frutas",
  "Verduras",
  "Carnes",
  "Nevera",
  "Abarrotes",
  "Limpieza",
] as const;

export const FREQUENCIES = ["Semanal", "Quincenal", "Ocasional"] as const;

export const UNITS = ["und", "kg", "g", "lb", "L", "ml", "paquete"] as const;

export type Category = (typeof CATEGORIES)[number];
export type Frequency = (typeof FREQUENCIES)[number];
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

export type View = "table" | "cards" | "shop";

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

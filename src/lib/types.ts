export const CATEGORIES = [
  "Frutas",
  "Verduras",
  "Carnes",
  "Nevera",
  "Abarrotes",
  "Limpieza",
] as const;

export const FREQUENCIES = ["Semanal", "Quincenal", "Ocasional"] as const;

export type Category = (typeof CATEGORIES)[number];
export type Frequency = (typeof FREQUENCIES)[number];

export type Item = {
  id: string;
  name: string;
  emoji: string;
  bought: boolean;
  quantity: string;
  frequency: Frequency;
  category: Category;
};

export type Filters = {
  search: string;
  hideBought: boolean;
  category: Category | "";
  frequency: Frequency | "";
};

export type View = "table" | "cards";

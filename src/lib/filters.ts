import type { Filters, Item } from "./types";

export const DEFAULT_FILTERS: Filters = {
  search: "",
  hideBought: false,
  category: "",
  frequency: [],
};

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

export function filterItems(items: Item[], filters: Filters): Item[] {
  const search = normalize(filters.search.trim());
  return items.filter(
    (item) =>
      (!search || normalize(item.name).includes(search)) &&
      (!filters.hideBought || item.paused || !item.bought) &&
      (!filters.category || item.category === filters.category) &&
      (filters.frequency.length === 0 || filters.frequency.includes(item.frequency)),
  );
}

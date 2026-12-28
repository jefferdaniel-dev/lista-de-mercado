import { beforeEach, describe, expect, it, vi } from "vitest";
import seed from "@/data/seed-items.json";
import { DEFAULT_CATEGORIES } from "./categories";
import { loadItems, parseItems, saveItems } from "./storage";

vi.unmock("@/data/seed-items.json");

beforeEach(() => localStorage.clear());

describe("productos de ejemplo", () => {
  it("la primera visita trae diez productos válidos, con precio, sin comprar ni pausar y en categorías de fábrica", () => {
    const { items, canSave } = loadItems();
    expect(canSave).toBe(true);
    expect(items).toHaveLength(10);
    expect(parseItems(seed)).toEqual(items);
    for (const item of items) {
      expect(item.id.startsWith("ejemplo-")).toBe(true);
      expect(item.price).toBeGreaterThan(0);
      expect(item.bought).toBe(false);
      expect(item.paused).toBe(false);
      expect(DEFAULT_CATEGORIES).toContain(item.category);
    }
  });

  it("con una lista guardada, aunque esté vacía, nunca vuelven", () => {
    saveItems([]);
    expect(loadItems().items).toEqual([]);
  });
});

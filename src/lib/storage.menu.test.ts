import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyMenu, withMeal } from "./menu";
import { loadMenu, saveMenu } from "./storage";

const KEY = "lista-mercado:menu";
const BACKUP = "lista-mercado:menu-backup:";
const backups = () => Object.keys(localStorage).filter((k) => k.startsWith(BACKUP));
const planned = withMeal(emptyMenu(), 1, 2, 3, { adult: "Sopa", baby: "Puré" });

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("menu storage", () => {
  it("returns an empty menu when nothing is saved", () => {
    expect(loadMenu()).toEqual({ menu: emptyMenu(), canSave: true });
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("saves and loads the menu with its own version", () => {
    expect(saveMenu(planned)).toBe(true);
    expect(JSON.parse(localStorage.getItem(KEY) ?? "null").version).toBe(1);
    expect(loadMenu()).toEqual({ menu: planned, canSave: true });
  });

  it("backs up corrupt JSON and keeps an empty menu", () => {
    localStorage.setItem(KEY, "{no es json");
    expect(loadMenu()).toEqual({ menu: emptyMenu(), canSave: true });
    expect(backups().map((k) => localStorage.getItem(k))).toEqual(["{no es json"]);
    expect(localStorage.getItem(KEY)).toBe("{no es json");
  });

  it("keeps the valid meals, drops extra fields and backs up the original", () => {
    const raw = JSON.parse(JSON.stringify({ version: 1, weeks: planned }));
    raw.weeks[0][0][0] = { adult: "Arepa", baby: "", extra: 1 };
    raw.weeks[0][0][1] = { adult: 5, baby: "" };
    const text = JSON.stringify(raw);
    localStorage.setItem(KEY, text);
    const { menu, canSave } = loadMenu();
    expect(canSave).toBe(true);
    expect(menu[0][0][0]).toEqual({ adult: "Arepa", baby: "" });
    expect(menu[0][0][1]).toEqual({ adult: "", baby: "" });
    expect(menu[1][2][3]).toEqual({ adult: "Sopa", baby: "Puré" });
    expect(backups().map((k) => localStorage.getItem(k))).toEqual([text]);
  });

  it("rejects dishes over 200 characters", () => {
    const raw = JSON.parse(JSON.stringify({ version: 1, weeks: emptyMenu() }));
    raw.weeks[0][0][0] = { adult: "a".repeat(201), baby: "" };
    raw.weeks[0][0][1] = { adult: "a".repeat(200), baby: "" };
    localStorage.setItem(KEY, JSON.stringify(raw));
    const { menu } = loadMenu();
    expect(menu[0][0][0].adult).toBe("");
    expect(menu[0][0][1].adult).toHaveLength(200);
  });

  it("does not overwrite unreadable data when the backup fails", () => {
    localStorage.setItem(KEY, "{no es json");
    const set = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, k, v) {
      if (k.startsWith(BACKUP)) throw new Error("full");
      set.call(this, k, v);
    });
    expect(loadMenu().canSave).toBe(false);
  });

  it("reports a failed save", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    expect(saveMenu(planned)).toBe(false);
  });
});

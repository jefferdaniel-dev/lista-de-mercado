import { describe, expect, it } from "vitest";
import { suggestEmojis } from "./emoji";

describe("suggestEmojis", () => {
  it("pone el emoji exacto primero", () => {
    expect(suggestEmojis("banano")[0]).toBe("🍌");
  });

  it("acepta plural y mayúsculas", () => {
    expect(suggestEmojis("Bananos")[0]).toBe("🍌");
    expect(suggestEmojis("BANANO")[0]).toBe("🍌");
  });

  it("acepta plural con es", () => {
    expect(suggestEmojis("limones")[0]).toBe("🍋");
  });

  it("ignora tildes", () => {
    expect(suggestEmojis("limón")).toEqual(suggestEmojis("limon"));
    expect(suggestEmojis("Limón")[0]).toBe("🍋");
    expect(suggestEmojis("Café")[0]).toBe("☕");
  });

  it("agrega parecidos de la misma familia después del exacto", () => {
    expect(suggestEmojis("limón")).toEqual(["🍋", "🍋‍🟩"]);
  });

  it("encuentra la palabra dentro de un nombre largo", () => {
    expect(suggestEmojis("Leche deslactosada")[0]).toBe("🥛");
  });

  it("devuelve máximo 4", () => {
    for (const name of ["banano", "leche", "pollo", "papa", "arroz", "jabon"]) {
      expect(suggestEmojis(name).length).toBeLessThanOrEqual(4);
    }
  });

  it("sin coincidencia o vacío devuelve []", () => {
    expect(suggestEmojis("xyzzy")).toEqual([]);
    expect(suggestEmojis("   ")).toEqual([]);
  });

  it("no confunde palabras que empiezan igual", () => {
    expect(suggestEmojis("papaya")).not.toContain("🥔");
    expect(suggestEmojis("panela")).not.toContain("🍞");
  });

  it("cubre una palabra de cada categoría", () => {
    for (const name of ["manzana", "tomate", "carne", "huevos", "arroz", "jabon", "panales"]) {
      expect(suggestEmojis(name).length, name).toBeGreaterThan(0);
    }
  });
});

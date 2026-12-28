import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Item } from "@/lib/types";
import { inShop } from "@/test-utils/menu";
import { setViewport } from "@/test-utils/viewport";
import ShoppingList from "./ShoppingList";

const KEY = "lista-mercado:items";

const item = (over: Partial<Item>): Item => ({
  id: "x",
  name: "Leche",
  emoji: "🥛",
  bought: false,
  amount: 1,
  unit: "und",
  note: "",
  price: 5000,
  priceMode: "total",
  discount: null,
  paused: false,
  frequency: "Semanal",
  category: "Lácteos y huevos",
  ...over,
});

const leche = item({ id: "l" });
const queso = item({ id: "q", name: "Queso", emoji: "🧀" });
const pan = item({ id: "p", name: "Pan", emoji: "🍞", category: "Panadería" });

const store = (items: Item[]) => localStorage.setItem(KEY, JSON.stringify({ version: 5, items }));
const saved = (): Item[] => JSON.parse(localStorage.getItem(KEY) ?? "null").items;
const backups = () => Object.keys(localStorage).filter((k) => k.startsWith("lista-mercado:items-backup:"));
const category = () => screen.getByLabelText("Categoría");
const batch = () => screen.queryByRole("group", { name: "Acciones con lo filtrado" });

async function mount() {
  render(<ShoppingList />);
  await screen.findByRole("region", { name: "Resumen de gasto" });
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("lista-mercado:view", JSON.stringify("organize"));
  store([leche, queso, pan]);
});
afterEach(() => vi.restoreAllMocks());

describe("filtros por vista", () => {
  it("Organizar y Modo compra guardan cada una sus filtros", async () => {
    await mount();
    inShop();
    fireEvent.change(category(), { target: { value: "Panadería" } });
    fireEvent.click(screen.getByRole("button", { name: "Organizar" }));
    expect(category()).toHaveValue("");
    expect(screen.getByRole("button", { name: "Leche" })).toBeInTheDocument();
    inShop();
    expect(category()).toHaveValue("Panadería");
  });

  it("un filtro puesto en Organizar no aparece en Modo compra", async () => {
    await mount();
    fireEvent.change(category(), { target: { value: "Panadería" } });
    inShop();
    expect(category()).toHaveValue("");
  });
});

describe("pausar rápido en Organizar", () => {
  it("en la tabla, Pausar lo manda a Pausados y ofrece Deshacer", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Pausar Leche" }));
    expect(saved().find((i) => i.id === "l")?.paused).toBe(true);
    expect(screen.getByRole("button", { name: "Pausados (1)" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Deshacer" }));
    expect(saved().find((i) => i.id === "l")?.paused).toBe(false);
  });

  it("en las filas del celular, Pausar y Reanudar están a un toque", async () => {
    setViewport("narrow");
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Pausar Leche" }));
    fireEvent.click(screen.getByRole("button", { name: "Reanudar Leche" }));
    expect(saved().find((i) => i.id === "l")).toMatchObject({ paused: false, bought: false });
    expect(screen.queryByRole("button", { name: /^Pausados/ })).not.toBeInTheDocument();
  });

  it("pausar un comprado lo desmarca", async () => {
    store([{ ...leche, bought: true }]);
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Pausar Leche" }));
    expect(saved()[0]).toMatchObject({ paused: true, bought: false });
  });

  it("Modo compra no muestra Pausar: solo el botón de comprado", async () => {
    setViewport("narrow");
    await mount();
    inShop();
    expect(screen.queryByRole("button", { name: "Pausar Leche" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Editar Leche" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Eliminar Leche" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Comprado: Leche" })).toBeInTheDocument();
  });
});

describe("botones de cada fila en el celular", () => {
  beforeEach(() => setViewport("narrow"));

  it("Pausar, Editar y Eliminar están a la vista, sin menú ⋯", async () => {
    await mount();
    expect(screen.getByRole("button", { name: "Pausar Leche" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar Leche" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Eliminar Leche" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Más opciones/ })).not.toBeInTheDocument();
  });

  it("Editar abre el detalle", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Editar Leche" }));
    expect(screen.getByRole("dialog", { name: "Detalle de Leche" })).toBeInTheDocument();
  });

  it("Eliminar pide confirmación y lo quita", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Eliminar Leche" }));
    expect(confirm).toHaveBeenCalledWith('¿Eliminar "Leche" de la lista?');
    expect(saved().map((i) => i.id)).toEqual(["q", "p"]);
  });

  it("los pausados también tienen los tres botones", async () => {
    store([{ ...leche, paused: true }, queso]);
    await mount();
    expect(screen.getByRole("button", { name: "Reanudar Leche" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar Leche" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Eliminar Leche" })).toBeInTheDocument();
  });

  it("Organizar no muestra cantidad ni precio; Modo compra sí", async () => {
    await mount();
    const row = () => within(screen.getByRole("button", { name: "Leche" }).closest("li")!);
    expect(row().queryByText("1 und")).not.toBeInTheDocument();
    expect(row().queryByText(/5\.000/)).not.toBeInTheDocument();
    inShop();
    expect(row().getByText("1 und")).toBeInTheDocument();
    expect(row().getByText(/5\.000/)).toBeInTheDocument();
  });
});

describe("acciones con lo filtrado", () => {
  it("sin filtro no aparecen, para no tocar la lista entera", async () => {
    await mount();
    expect(batch()).not.toBeInTheDocument();
  });

  it("con un filtro dicen cuántos productos tocan", async () => {
    await mount();
    fireEvent.change(category(), { target: { value: "Lácteos y huevos" } });
    const group = within(batch()!);
    expect(group.getByText("2 productos con este filtro")).toBeInTheDocument();
    expect(group.getByRole("button", { name: "Pausar todos (2)" })).toBeInTheDocument();
    expect(group.getByRole("button", { name: "Eliminar todos (2)" })).toBeInTheDocument();
  });

  it("Pausar todos pausa solo lo filtrado y se puede deshacer", async () => {
    await mount();
    fireEvent.change(category(), { target: { value: "Lácteos y huevos" } });
    fireEvent.click(within(batch()!).getByRole("button", { name: "Pausar todos (2)" }));
    expect(saved().map((i) => [i.id, i.paused])).toEqual([
      ["l", true],
      ["q", true],
      ["p", false],
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Deshacer" }));
    expect(saved().every((i) => !i.paused)).toBe(true);
  });

  it("si el filtro incluye pausados, Reanudar todos los devuelve y se puede deshacer", async () => {
    store([{ ...leche, paused: true }, { ...queso, paused: true }, { ...pan, paused: true }]);
    await mount();
    fireEvent.change(category(), { target: { value: "Lácteos y huevos" } });
    const group = within(batch()!);
    expect(group.queryByRole("button", { name: /^Pausar todos/ })).not.toBeInTheDocument();
    fireEvent.click(group.getByRole("button", { name: "Reanudar todos (2)" }));
    expect(saved().map((i) => [i.id, i.paused])).toEqual([
      ["l", false],
      ["q", false],
      ["p", true],
    ]);
    expect(screen.getByText("2 productos de vuelta en la lista")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Deshacer" }));
    expect(saved().every((i) => i.paused)).toBe(true);
  });

  it("sin pausados en el filtro no sale Reanudar todos", async () => {
    await mount();
    fireEvent.change(category(), { target: { value: "Lácteos y huevos" } });
    expect(within(batch()!).queryByRole("button", { name: /^Reanudar todos/ })).not.toBeInTheDocument();
  });

  it("Eliminar todos pide confirmación, guarda una copia y se puede deshacer", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    await mount();
    fireEvent.change(category(), { target: { value: "Lácteos y huevos" } });
    fireEvent.click(within(batch()!).getByRole("button", { name: "Eliminar todos (2)" }));
    expect(confirm).toHaveBeenCalledWith("¿Eliminar 2 productos de la lista?");
    expect(saved().map((i) => i.id)).toEqual(["p"]);
    expect(backups()).toHaveLength(1);
    expect(screen.getByText("2 productos eliminados")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Deshacer" }));
    expect(saved().map((i) => i.id)).toEqual(["l", "q", "p"]);
  });

  it("si cancela la confirmación no borra nada", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    await mount();
    fireEvent.change(category(), { target: { value: "Lácteos y huevos" } });
    fireEvent.click(within(batch()!).getByRole("button", { name: "Eliminar todos (2)" }));
    expect(saved()).toHaveLength(3);
    expect(backups()).toHaveLength(0);
  });

  it("en Modo compra no aparecen", async () => {
    await mount();
    inShop();
    fireEvent.change(category(), { target: { value: "Lácteos y huevos" } });
    expect(batch()).not.toBeInTheDocument();
  });
});

describe("Ocultar comprados", () => {
  it("si oculta todo lo que queda, dice cuántos comprados ocultó y cómo verlos", async () => {
    store([{ ...leche, bought: true }]);
    await mount();
    inShop();
    fireEvent.click(screen.getByRole("switch", { name: "Ocultar comprados" }));
    expect(screen.getByText("Ocultaste 1 comprado. Apaga «Ocultar comprados» para verlo.")).toBeInTheDocument();
  });
});

import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import type { Item, Purchase, PurchaseItem } from "@/lib/types";
import ShoppingList from "./ShoppingList";

const papa: Item = {
  id: "p",
  name: "Papa",
  emoji: "🥔",
  bought: false,
  amount: 2,
  unit: "kg",
  note: "",
  price: 3000,
  priceMode: "unit",
  discount: null,
  paused: false,
  frequency: "Semanal",
  category: "Verduras",
};

const line = (over: Partial<PurchaseItem> = {}): PurchaseItem => ({
  id: "p",
  name: "Papa",
  emoji: "🥔",
  category: "Verduras",
  amount: 2,
  unit: "kg",
  price: null,
  priceMode: "total",
  discount: null,
  total: 4000,
  ...over,
});

let seq = 0;
const buy = (date: string, over: Partial<PurchaseItem> = {}): Purchase => ({
  id: `c${seq++}`,
  date,
  items: [line(over)],
  spent: 0,
});

async function openDetail(item: Item, purchases: Purchase[]) {
  localStorage.setItem("lista-mercado:items", JSON.stringify({ version: 3, items: [item] }));
  localStorage.setItem("lista-mercado:history", JSON.stringify({ version: 1, purchases }));
  render(<ShoppingList />);
  await screen.findByRole("region", { name: "Resumen de gasto" });
  fireEvent.click(screen.getByRole("button", { name: "Papa" }));
  return within(screen.getByRole("dialog", { name: "Detalle de Papa" }));
}

const section = (dialog: ReturnType<typeof within>) =>
  dialog.queryByRole("region", { name: "Historial de precio" });

beforeEach(() => localStorage.clear());

describe("Historial de precio en el detalle", () => {
  it("no aparece sin compras guardadas", async () => {
    const dialog = await openDetail(papa, []);
    expect(section(dialog)).not.toBeInTheDocument();
  });

  it("no aparece si las compras son de otra unidad o sin precio", async () => {
    const dialog = await openDetail(papa, [
      buy("2026-11-01", { unit: "und" }),
      buy("2026-11-02", { total: null }),
    ]);
    expect(section(dialog)).not.toBeInTheDocument();
  });

  it("no aparece al agregar un producto nuevo", async () => {
    localStorage.setItem("lista-mercado:history", JSON.stringify({ version: 1, purchases: [buy("2026-11-01")] }));
    render(<ShoppingList />);
    await screen.findByRole("region", { name: "Resumen de gasto" });
    fireEvent.click(screen.getAllByRole("button", { name: /Agregar producto/ })[0]);
    const dialog = within(screen.getByRole("dialog", { name: "Agregar producto" }));
    expect(dialog.queryByRole("region", { name: "Historial de precio" })).not.toBeInTheDocument();
  });

  it("con un registro muestra solo la última compra", async () => {
    const dialog = await openDetail(papa, [buy("2026-11-01")]);
    const region = within(section(dialog)!);
    expect(region.getByText(/Última compra: 1 de nov de 2026 · \$ 2\.000 \/ kg/)).toBeInTheDocument();
    expect(region.queryByText(/Mínimo/)).not.toBeInTheDocument();
    expect(region.queryByRole("img")).not.toBeInTheDocument();
  });

  it("con dos registros muestra mínimo, máximo, promedio y comparación sin tendencia", async () => {
    const dialog = await openDetail(papa, [
      buy("2026-10-01", { total: 2000 }),
      buy("2026-11-01", { total: 4000 }),
    ]);
    const region = within(section(dialog)!);
    expect(region.getByText(/Mínimo: \$ 1\.000 \/ kg · 1 de oct de 2026/)).toBeInTheDocument();
    expect(region.getByText(/Máximo: \$ 2\.000 \/ kg · 1 de nov de 2026/)).toBeInTheDocument();
    expect(region.getByText(/Promedio: \$ 1\.500 \/ kg/)).toBeInTheDocument();
    expect(region.getByText("100 % más caro que tu promedio")).toBeInTheDocument();
    expect(region.queryByText(/Tendencia/)).not.toBeInTheDocument();
    expect(region.queryByRole("img")).not.toBeInTheDocument();
  });

  it("lista las últimas 5 compras, la más reciente primero", async () => {
    const purchases = [1, 2, 3, 4, 5, 6].map((m) => buy(`2026-0${m}-10`, { total: 2000 * m }));
    const dialog = await openDetail(papa, purchases);
    const items = within(within(section(dialog)!).getByRole("list")).getAllByRole("listitem");
    expect(items).toHaveLength(5);
    expect(items[0]).toHaveTextContent("10 de jun de 2026");
    expect(items[4]).toHaveTextContent("10 de feb de 2026");
  });

  it("con tres registros muestra la tendencia y la gráfica con texto alternativo", async () => {
    const dialog = await openDetail(papa, [
      buy("2026-09-01", { total: 2000 }),
      buy("2026-10-01", { total: 2200 }),
      buy("2026-11-01", { total: 3000 }),
    ]);
    const region = within(section(dialog)!);
    expect(region.getByText("Tendencia: Sube")).toBeInTheDocument();
    expect(
      region.getByRole("img", { name: /mínimo \$ 1\.000 \/ kg.*máximo \$ 1\.500 \/ kg.*tendencia: sube/i }),
    ).toBeInTheDocument();
  });

  it("los puntos de la gráfica son círculos HTML, no se deforman con el ancho del SVG", async () => {
    const dialog = await openDetail(papa, [
      buy("2026-09-01", { total: 2000 }),
      buy("2026-10-01", { total: 2200 }),
      buy("2026-11-01", { total: 3000 }),
    ]);
    const chart = within(section(dialog)!).getByRole("img");
    expect(chart.querySelector("svg circle")).toBeNull();
    const dots = chart.querySelectorAll("span.rounded-full");
    expect(dots).toHaveLength(3);
    for (const dot of dots) expect(dot).toHaveClass("size-2");
  });

  it("dice que está más barato que el promedio", async () => {
    const dialog = await openDetail({ ...papa, price: 500 }, [
      buy("2026-10-01", { total: 2000 }),
      buy("2026-11-01", { total: 2000 }),
    ]);
    expect(within(section(dialog)!).getByText("50 % más barato que tu promedio")).toBeInTheDocument();
  });

  it("dice igual a tu promedio dentro de ±1 %", async () => {
    const purchases = [buy("2026-10-01"), buy("2026-11-01")];
    const dialog = await openDetail({ ...papa, price: 2000 }, purchases);
    expect(within(section(dialog)!).getByText("Igual a tu promedio")).toBeInTheDocument();
  });

  it("sin precio actual no compara con el promedio", async () => {
    const dialog = await openDetail({ ...papa, price: null }, [buy("2026-10-01"), buy("2026-11-01")]);
    expect(within(section(dialog)!).queryByText(/promedio$/)).not.toBeInTheDocument();
  });
});

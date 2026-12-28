import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetShopHint } from "@/hooks/useShopHint";
import { DEFAULT_FILTERS } from "@/lib/filters";
import type { Item } from "@/lib/types";
import { setViewport } from "@/test-utils/viewport";
import ShoppingList from "./ShoppingList";

const HINT = "¿Estás comprando? Usa Modo compra para ver tu avance y guardar la compra.";

const item = (over: Partial<Item>): Item => ({
  id: "p",
  name: "Papa",
  emoji: "🥔",
  bought: false,
  amount: 1,
  unit: "und",
  note: "",
  price: null,
  priceMode: "unit",
  discount: null,
  paused: false,
  frequency: "Semanal",
  category: "Frutas y verduras",
  ...over,
});

const stored = [item({}), item({ id: "l", name: "Leche", category: "Lácteos y huevos" })];
const storeView = (view: string) => localStorage.setItem("lista-mercado:view", JSON.stringify(view));
const storedView = () => JSON.parse(localStorage.getItem("lista-mercado:view") ?? "null");

async function mount() {
  const rendered = render(<ShoppingList />);
  await screen.findByRole("region", { name: "Resumen de gasto" });
  return rendered;
}

const viewButton = (name: string) => within(screen.getByRole("group", { name: "Vista" })).getByRole("button", { name });
const hint = () => screen.queryByText(HINT);
const mark = (name: string) => fireEvent.click(screen.getByRole("checkbox", { name: `Comprado: ${name}` }));

async function mountOrganize() {
  storeView("organize");
  return mount();
}

beforeEach(() => {
  localStorage.clear();
  resetShopHint();
  localStorage.setItem("lista-mercado:items", JSON.stringify({ version: 5, items: stored }));
});

describe("Modo compra como vista principal", () => {
  it.each(["narrow", "wide"] as const)("sin vista guardada abre en Modo compra (%s)", async (width) => {
    setViewport(width);
    await mount();
    expect(viewButton("Modo compra")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("progressbar", { name: "Productos comprados" })).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it.each(["narrow", "wide"] as const)("el selector muestra Modo compra y Organizar, en ese orden (%s)", async (width) => {
    setViewport(width);
    await mount();
    const names = within(screen.getByRole("group", { name: "Vista" }))
      .getAllByRole("button")
      .map((b) => b.textContent);
    expect(names).toEqual(["Modo compra", "Organizar"]);
  });

  it.each(["list", "table", "cards"])("quien tenía guardado %s abre en Modo compra sin perder productos", async (old) => {
    storeView(old);
    const before = localStorage.getItem("lista-mercado:items");
    await mount();
    expect(viewButton("Modo compra")).toHaveAttribute("aria-pressed", "true");
    expect(localStorage.getItem("lista-mercado:items")).toBe(before);
  });

  it.each([
    ["Organizar", "papa"],
    ["Modo compra", "leche"],
  ])("tras la migración, %s conserva sus filtros", async (view, search) => {
    storeView("list");
    localStorage.setItem("lista-mercado:filters-list", JSON.stringify({ ...DEFAULT_FILTERS, search: "papa" }));
    localStorage.setItem("lista-mercado:filters", JSON.stringify({ ...DEFAULT_FILTERS, search: "leche" }));
    await mount();
    fireEvent.click(viewButton(view));
    expect(screen.getByRole("searchbox")).toHaveValue(search);
  });

  it("Organizar se conserva al recargar", async () => {
    const first = await mount();
    fireEvent.click(viewButton("Organizar"));
    expect(storedView()).toBe("organize");
    first.unmount();
    await mount();
    expect(viewButton("Organizar")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("table")).toBeInTheDocument();
  });
});

describe("aviso al marcar en Organizar", () => {
  it("no aparece antes de marcar", async () => {
    await mountOrganize();
    expect(hint()).not.toBeInTheDocument();
  });

  it("aparece al marcar, dentro de una región de estado, con botón para ir a Modo compra", async () => {
    await mountOrganize();
    mark("Papa");
    const region = hint()!.closest<HTMLElement>("[role='status']")!;
    expect(region).not.toBeNull();
    expect(within(region).getByRole("button", { name: "Ir a Modo compra" })).toBeInTheDocument();
  });

  it("aparece también en las tarjetas de pantalla angosta", async () => {
    setViewport("narrow");
    await mountOrganize();
    fireEvent.click(screen.getByRole("button", { name: "Comprado: Papa" }));
    expect(hint()).toBeInTheDocument();
  });

  it("desmarcar no lo muestra", async () => {
    localStorage.setItem(
      "lista-mercado:items",
      JSON.stringify({ version: 5, items: [item({ bought: true })] }),
    );
    await mountOrganize();
    mark("Papa");
    expect(hint()).not.toBeInTheDocument();
  });

  const toggleInDetail = () => {
    fireEvent.click(screen.getByRole("button", { name: "Papa" }));
    const dialog = within(screen.getByRole("dialog", { name: "Detalle de Papa" }));
    fireEvent.click(dialog.getByLabelText("Comprado"));
    fireEvent.click(dialog.getByRole("button", { name: "Guardar" }));
  };

  it("aparece al activar Comprado en el detalle y guardar", async () => {
    await mountOrganize();
    toggleInDetail();
    expect(hint()).toBeInTheDocument();
  });

  it("desmarcar desde el detalle no lo muestra", async () => {
    localStorage.setItem(
      "lista-mercado:items",
      JSON.stringify({ version: 5, items: [item({ bought: true })] }),
    );
    await mountOrganize();
    toggleInDetail();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(hint()).not.toBeInTheDocument();
  });

  it("no aparece al marcar en Modo compra", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Comprado: Papa" }));
    expect(hint()).not.toBeInTheDocument();
  });

  it("el botón cambia a Modo compra, quita el aviso y lleva el foco al encabezado", async () => {
    await mountOrganize();
    mark("Papa");
    fireEvent.click(screen.getByRole("button", { name: "Ir a Modo compra" }));
    expect(viewButton("Modo compra")).toHaveAttribute("aria-pressed", "true");
    expect(storedView()).toBe("shop");
    expect(hint()).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });

  it("aparece una sola vez: ni en la siguiente marca ni al volver a la página", async () => {
    const first = await mountOrganize();
    mark("Papa");
    fireEvent.click(screen.getByRole("button", { name: "Cerrar aviso" }));
    expect(hint()).not.toBeInTheDocument();
    mark("Leche");
    expect(hint()).not.toBeInTheDocument();
    first.unmount();
    await mount();
    mark("Papa");
    mark("Papa");
    expect(hint()).not.toBeInTheDocument();
  });

  it("si se cambia de vista con el selector, no reaparece", async () => {
    await mountOrganize();
    mark("Papa");
    fireEvent.click(viewButton("Modo compra"));
    fireEvent.click(viewButton("Organizar"));
    expect(hint()).not.toBeInTheDocument();
  });

  it("queda arriba para no tapar el botón Agregar ni el aviso de Deshacer", async () => {
    setViewport("narrow");
    await mountOrganize();
    fireEvent.click(screen.getByRole("switch", { name: "Ocultar comprados" }));
    fireEvent.click(screen.getByRole("button", { name: "Comprado: Papa" }));
    expect(hint()!.closest("[role='status']")).toHaveClass("fixed", "top-[4.5rem]", "z-30");
    expect(screen.getByRole("button", { name: "Deshacer" })).toBeInTheDocument();
  });

  it("Cerrar aviso lleva el foco al título sin mover la página", async () => {
    await mountOrganize();
    mark("Papa");
    const heading = screen.getByRole("heading", { level: 1 });
    const focus = vi.spyOn(heading, "focus");
    fireEvent.click(screen.getByRole("button", { name: "Cerrar aviso" }));
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(heading).toHaveFocus();
  });

  it("espera mientras hay un aviso de éxito arriba", async () => {
    await mountOrganize();
    fireEvent.click(screen.getByRole("button", { name: "Agregar producto" }));
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.change(dialog.getByLabelText("Nombre"), { target: { value: "Pan" } });
    fireEvent.click(dialog.getByLabelText("Comprado"));
    fireEvent.click(dialog.getByRole("button", { name: "Guardar" }));
    expect(screen.getByText("Pan agregado")).toBeInTheDocument();
    expect(hint()).not.toBeInTheDocument();
    mark("Leche");
    expect(screen.queryByText("Pan agregado")).not.toBeInTheDocument();
    expect(hint()).toBeInTheDocument();
  });
});

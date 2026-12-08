import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import ShoppingList from "./ShoppingList";
import MenuPlanner from "./MenuPlanner";

const KEY = "lista-mercado:menu";

beforeEach(() => localStorage.clear());

const grid = () => screen.getByRole("region", { name: "Cuadrícula de la semana" });
const dayView = () => screen.getByRole("region", { name: "Menú del día" });

async function mount() {
  const view = render(<MenuPlanner />);
  await screen.findByRole("region", { name: "Cuadrícula de la semana" });
  return view;
}

function openCell(meal: string, day: string) {
  fireEvent.click(within(grid()).getByRole("button", { name: new RegExp(`^${meal} · ${day}`) }));
  return screen.getByRole("dialog", { name: `${meal} · ${day}` });
}

function planLunch(adult: string, baby = "") {
  const dialog = openCell("Almuerzo", "Lunes");
  fireEvent.change(within(dialog).getByLabelText("Adultos"), { target: { value: adult } });
  if (baby) fireEvent.change(within(dialog).getByLabelText(/Bebé · opcional/), { target: { value: baby } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Guardar" }));
}

describe("section navigation", () => {
  it("marks Menú as the current page on /menu", async () => {
    await mount();
    const nav = screen.getByRole("navigation", { name: "Secciones" });
    expect(within(nav).getByRole("link", { name: /Menú/ })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: /Mercado/ })).not.toHaveAttribute("aria-current");
    expect(within(nav).getByRole("link", { name: /Mercado/ })).toHaveAttribute("href", "/");
  });

  it("marks Mercado as the current page on the list", () => {
    render(<ShoppingList />);
    const nav = screen.getByRole("navigation", { name: "Secciones" });
    expect(within(nav).getByRole("link", { name: /Mercado/ })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: /Menú/ })).toHaveAttribute("href", "/menu");
  });
});

describe("MenuPlanner", () => {
  it("starts with nothing planned and no dates", async () => {
    await mount();
    expect(screen.getByRole("heading", { level: 1, name: "Menú de dos semanas" })).toBeInTheDocument();
    expect(
      screen.getByText("0 de 35 comidas planeadas"),
    ).toBeInTheDocument();
    expect(within(grid()).getAllByText("+ Planear")).toHaveLength(35);
    expect(within(grid()).getAllByRole("columnheader")).toHaveLength(8);
  });

  it("shows what is bought in week 1 and week 2", async () => {
    await mount();
    const week1 = screen.getByRole("button", { name: "Semana 1 · Mercado grande" });
    const week2 = screen.getByRole("button", { name: "Semana 2 · Mercado pequeño" });
    expect(week1).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Se compran los productos Semanal y Quincenal (incluye carnes).")).toBeInTheDocument();
    fireEvent.click(week2);
    expect(week2).toHaveAttribute("aria-pressed", "true");
    expect(week1).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("Se compran solo los productos Semanal (verduras y frescos).")).toBeInTheDocument();
  });

  it("returns focus to the grid meal button after saving", async () => {
    await mount();
    const dialog = openCell("Almuerzo", "Lunes");
    fireEvent.click(within(dialog).getByRole("button", { name: "Guardar" }));
    expect(document.activeElement).toBe(within(grid()).getByRole("button", { name: /^Almuerzo · Lunes/ }));
  });

  it("returns focus to the day view meal button after Escape", async () => {
    await mount();
    const button = within(dayView()).getByRole("button", { name: /^Almuerzo/ });
    fireEvent.click(button);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(document.activeElement).toBe(button);
  });

  it("edits a meal and shows it right away", async () => {
    await mount();
    planLunch("Pollo y arroz", "Puré de ahuyama");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const cell = within(grid()).getByRole("button", { name: /^Almuerzo · Lunes/ });
    expect(cell).toHaveTextContent("Pollo y arroz");
    expect(cell).toHaveTextContent("👶 Puré de ahuyama");
    expect(screen.getByText(/1 de 35 comidas planeadas/)).toBeInTheDocument();
  });

  it("keeps the meal after reloading", async () => {
    const first = await mount();
    planLunch("Lentejas");
    first.unmount();
    await mount();
    expect(within(grid()).getByRole("button", { name: /^Almuerzo · Lunes/ })).toHaveTextContent("Lentejas");
    expect(JSON.parse(localStorage.getItem(KEY) ?? "null").version).toBe(1);
  });

  it("keeps each week separate", async () => {
    await mount();
    planLunch("Lentejas");
    fireEvent.click(screen.getByRole("button", { name: "Semana 2 · Mercado pequeño" }));
    expect(within(grid()).getByRole("button", { name: /^Almuerzo · Lunes/ })).toHaveTextContent("+ Planear");
  });

  it("clears a meal with Borrar esta comida", async () => {
    await mount();
    planLunch("Lentejas", "Puré");
    const dialog = openCell("Almuerzo", "Lunes");
    fireEvent.click(within(dialog).getByRole("button", { name: "Borrar esta comida" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(grid()).getByRole("button", { name: /^Almuerzo · Lunes/ })).toHaveTextContent("+ Planear");
    expect(screen.getByText(/0 de 35 comidas planeadas/)).toBeInTheDocument();
  });

  it("fills the baby dish when the baby eats the same", async () => {
    await mount();
    const dialog = openCell("Cena", "Martes");
    const baby = within(dialog).getByLabelText(/Bebé · opcional/);
    fireEvent.click(within(dialog).getByRole("checkbox", { name: "El bebé come lo mismo (en puré)" }));
    expect(baby).toHaveValue("Lo mismo, en puré");
  });

  it("closes the editor with Escape without saving and returns focus", async () => {
    await mount();
    const cell = within(grid()).getByRole("button", { name: /^Almuerzo · Lunes/ });
    cell.focus();
    const dialog = openCell("Almuerzo", "Lunes");
    fireEvent.change(within(dialog).getByLabelText("Adultos"), { target: { value: "x" } });
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(cell).toHaveTextContent("+ Planear");
    expect(cell).toHaveFocus();
  });

  it("limits each dish to 200 characters", async () => {
    await mount();
    const dialog = openCell("Almuerzo", "Lunes");
    expect(within(dialog).getByLabelText("Adultos")).toHaveAttribute("maxlength", "200");
    expect(within(dialog).getByLabelText(/Bebé · opcional/)).toHaveAttribute("maxlength", "200");
  });

  it("shows the selected day on mobile with its count", async () => {
    await mount();
    planLunch("Lentejas");
    const days = within(dayView()).getByRole("group", { name: "Día" });
    expect(within(days).getByRole("button", { name: "Lunes" })).toHaveAttribute("aria-pressed", "true");
    expect(within(days).getByRole("button", { name: "Lunes" })).toHaveTextContent("1/5");
    fireEvent.click(within(days).getByRole("button", { name: "Martes" }));
    expect(within(dayView()).getByRole("heading", { level: 2, name: /Martes/ })).toBeInTheDocument();
    expect(within(dayView()).getAllByText("+ Planear")).toHaveLength(5);
  });

  it("edits a meal from the mobile day view", async () => {
    await mount();
    fireEvent.click(within(dayView()).getByRole("button", { name: /^Cena/ }));
    const dialog = screen.getByRole("dialog", { name: "Cena · Lunes" });
    fireEvent.change(within(dialog).getByLabelText("Adultos"), { target: { value: "Sopa" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Guardar" }));
    expect(within(dayView()).getByRole("button", { name: /^Cena/ })).toHaveTextContent("Sopa");
  });
});

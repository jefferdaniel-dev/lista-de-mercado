import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyMenu, withMeal } from "@/lib/menu";
import ShoppingList from "./ShoppingList";
import MenuPlanner from "./MenuPlanner";

const KEY = "lista-mercado:menu";

beforeEach(() => localStorage.clear());
afterEach(() => vi.useRealTimers());

// 2026-12-09 es miércoles (getDay() = 3 → índice 2); 2026-12-13 es domingo (0 → 6).
function setToday(iso: string) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${iso}T12:00:00`));
}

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

  it("switches between Semana 1 and Semana 2", async () => {
    await mount();
    const week1 = screen.getByRole("button", { name: "Semana 1" });
    const week2 = screen.getByRole("button", { name: "Semana 2" });
    expect(week1).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(week2);
    expect(week2).toHaveAttribute("aria-pressed", "true");
    expect(week1).toHaveAttribute("aria-pressed", "false");
  });

  it("does not mention the market type or which products are bought", async () => {
    await mount();
    expect(screen.queryByText(/Mercado grande|Mercado pequeño/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Se compran/)).not.toBeInTheDocument();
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
    fireEvent.click(screen.getByRole("button", { name: "Semana 2" }));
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

  it("undoes Borrar esta comida, restoring adults and baby", async () => {
    await mount();
    planLunch("Lentejas", "Puré");
    const dialog = openCell("Almuerzo", "Lunes");
    fireEvent.click(within(dialog).getByRole("button", { name: "Borrar esta comida" }));
    const toast = screen.getByRole("status");
    expect(toast).toHaveTextContent("Comida borrada");
    fireEvent.click(within(toast).getByRole("button", { name: "Deshacer" }));
    const cell = within(grid()).getByRole("button", { name: /^Almuerzo · Lunes/ });
    expect(cell).toHaveTextContent("Lentejas");
    expect(cell).toHaveTextContent("Puré");
    expect(JSON.parse(localStorage.getItem(KEY) ?? "null").weeks[0][0][2]).toEqual({ adult: "Lentejas", baby: "Puré" });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("the deleted-meal notice disappears when another meal is opened", async () => {
    await mount();
    planLunch("Lentejas");
    const dialog = openCell("Almuerzo", "Lunes");
    fireEvent.click(within(dialog).getByRole("button", { name: "Borrar esta comida" }));
    expect(screen.getByRole("status")).toHaveTextContent("Comida borrada");
    openCell("Cena", "Martes");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("the deleted-meal notice disappears after 5 seconds", async () => {
    await mount();
    planLunch("Lentejas");
    const dialog = openCell("Almuerzo", "Lunes");
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      fireEvent.click(within(dialog).getByRole("button", { name: "Borrar esta comida" }));
      act(() => {
        vi.advanceTimersByTime(5100);
      });
      expect(screen.getByRole("status")).toBeEmptyDOMElement();
    } finally {
      vi.useRealTimers();
    }
  });

  it("restores the previous baby dish when the same-as-adults box is unchecked", async () => {
    await mount();
    const dialog = openCell("Cena", "Martes");
    const baby = within(dialog).getByLabelText(/Bebé · opcional/);
    fireEvent.change(baby, { target: { value: "Papilla" } });
    const box = within(dialog).getByRole("checkbox", { name: "El bebé come lo mismo (en puré)" });
    fireEvent.click(box);
    expect(baby).toHaveValue("Lo mismo, en puré");
    fireEvent.click(box);
    expect(baby).toHaveValue("Papilla");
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
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const dialog = openCell("Almuerzo", "Lunes");
    fireEvent.change(within(dialog).getByLabelText("Adultos"), { target: { value: "x" } });
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(confirm).toHaveBeenCalledWith("¿Descartar los cambios?");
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
    setToday("2026-12-07");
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
    setToday("2026-12-07");
    await mount();
    fireEvent.click(within(dayView()).getByRole("button", { name: /^Cena/ }));
    const dialog = screen.getByRole("dialog", { name: "Cena · Lunes" });
    fireEvent.change(within(dialog).getByLabelText("Adultos"), { target: { value: "Sopa" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Guardar" }));
    expect(within(dayView()).getByRole("button", { name: /^Cena/ })).toHaveTextContent("Sopa");
  });
});

describe("menú abre en hoy y recuerda la semana", () => {
  const dayButton = (name: string) => within(screen.getByRole("group", { name: "Día" })).getByRole("button", { name });

  it("selecciona el día de hoy en la vista móvil", async () => {
    setToday("2026-12-09");
    await mount();
    expect(dayButton("Miércoles")).toHaveAttribute("aria-pressed", "true");
    expect(dayButton("Lunes")).toHaveAttribute("aria-pressed", "false");
    expect(within(dayView()).getByRole("heading", { level: 2 })).toHaveTextContent("Miércoles");
  });

  it("el domingo cae en el último día", async () => {
    setToday("2026-12-13");
    await mount();
    expect(dayButton("Domingo")).toHaveAttribute("aria-pressed", "true");
  });

  it("recuerda la semana elegida al volver", async () => {
    const first = await mount();
    fireEvent.click(screen.getByRole("button", { name: "Semana 2" }));
    first.unmount();
    await mount();
    expect(screen.getByRole("button", { name: "Semana 2" })).toHaveAttribute("aria-pressed", "true");
    expect(JSON.parse(localStorage.getItem("lista-mercado:menu-week") ?? "null")).toBe(1);
  });

  it("un valor guardado inválido abre la Semana 1", async () => {
    localStorage.setItem("lista-mercado:menu-week", JSON.stringify(7));
    await mount();
    expect(screen.getByRole("button", { name: "Semana 1" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("día de hoy", () => {
  const todayHeader = () => within(grid()).getByRole("columnheader", { current: "date" });
  const todayChip = () => within(within(dayView()).getByRole("group", { name: "Día" })).getByRole("button", { current: "date" });

  it("el encabezado de escritorio del día de hoy dice hoy y marca aria-current", async () => {
    setToday("2026-12-09");
    await mount();
    expect(todayHeader()).toHaveTextContent("Miércoles");
    expect(todayHeader()).toHaveTextContent("hoy");
  });

  it("el chip móvil del día de hoy dice hoy y marca aria-current", async () => {
    setToday("2026-12-09");
    await mount();
    expect(todayChip()).toHaveAccessibleName("Miércoles");
    expect(todayChip()).toHaveTextContent("hoy");
  });

  it("solo un día se marca como hoy en cada vista", async () => {
    setToday("2026-12-09");
    await mount();
    expect(within(grid()).getAllByText("hoy")).toHaveLength(1);
    expect(within(dayView()).getAllByText("hoy")).toHaveLength(1);
  });

  it("el domingo se marca el último día", async () => {
    setToday("2026-12-13");
    await mount();
    expect(todayHeader()).toHaveTextContent("Domingo");
  });

  it("el día de hoy se marca también en la Semana 2", async () => {
    setToday("2026-12-09");
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Semana 2" }));
    expect(todayHeader()).toHaveTextContent("Miércoles");
  });

  it("elegir otro día en el selector móvil no mueve la marca de hoy", async () => {
    setToday("2026-12-09");
    await mount();
    fireEvent.click(within(screen.getByRole("group", { name: "Día" })).getByRole("button", { name: "Lunes" }));
    expect(todayChip()).toHaveAccessibleName("Miércoles");
  });
});

describe("editor de comida y cambio de semana desde otra pestaña", () => {
  const otherTabPicksWeek2 = () => {
    localStorage.setItem("lista-mercado:menu-week", JSON.stringify(1));
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: "lista-mercado:menu-week", newValue: "1" }));
    });
  };

  it("conserva lo escrito cuando otra pestaña cambia la semana", async () => {
    await mount();
    const dialog = openCell("Almuerzo", "Lunes");
    fireEvent.change(within(dialog).getByLabelText("Adultos"), { target: { value: "Sopa" } });
    otherTabPicksWeek2();
    expect(within(screen.getByRole("dialog")).getByLabelText("Adultos")).toHaveValue("Sopa");
  });

  it("Guardar escribe en la semana en que se abrió el editor", async () => {
    await mount();
    const dialog = openCell("Almuerzo", "Lunes");
    fireEvent.change(within(dialog).getByLabelText("Adultos"), { target: { value: "Sopa" } });
    otherTabPicksWeek2();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Guardar" }));
    const weeks = JSON.parse(localStorage.getItem(KEY)!).weeks;
    expect(weeks[0][0][2].adult).toBe("Sopa");
    expect(weeks[1][0][2].adult).toBe("");
  });

  it("Borrar esta comida borra la de la semana en que se abrió el editor", async () => {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, weeks: withMeal(emptyMenu(), 0, 0, 2, { adult: "Sopa", baby: "" }) }));
    await mount();
    openCell("Almuerzo", "Lunes");
    otherTabPicksWeek2();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Borrar esta comida" }));
    expect(JSON.parse(localStorage.getItem(KEY)!).weeks[0][0][2].adult).toBe("");
  });
});

describe("contraste", () => {
  it("+ Planear usa fg-dark", async () => {
    await mount();
    expect(screen.getAllByText("+ Planear")[0]).toHaveClass("text-fg-dark");
    expect(screen.getAllByText("+ Planear")[0]).not.toHaveClass("text-comment");
  });

  it("el campo del bebé del editor usa un borde con contraste y placeholder fg-dark", async () => {
    await mount();
    const field = within(openCell("Almuerzo", "Lunes")).getByLabelText(/Bebé · opcional/);
    expect(field).toHaveClass("border-fg-dark/60", "placeholder:text-fg-dark");
    expect(field).not.toHaveClass("border-comment", "border-terminal-black", "placeholder:text-comment");
  });

  it("los bordes de los selectores usan un borde con contraste", async () => {
    await mount();
    expect(screen.getByRole("group", { name: "Semana" })).toHaveClass("border-fg-dark/60");
    expect(screen.getByRole("group", { name: "Semana" })).not.toHaveClass("border-comment");
  });
});

describe("cambios desde otra pestaña", () => {
  const menuWith = (adult: string) =>
    JSON.stringify({ version: 1, weeks: withMeal(emptyMenu(), 0, 0, 2, { adult, baby: "" }) });
  const storageEvent = (key: string) =>
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key, newValue: localStorage.getItem(key) }));
    });

  it("recarga el menú que guardó otra pestaña, sin escribir", async () => {
    await mount();
    localStorage.setItem(KEY, menuWith("Sopa"));
    const spy = vi.spyOn(Storage.prototype, "setItem");
    storageEvent(KEY);
    expect(within(grid()).getByRole("button", { name: /^Almuerzo · Lunes/ })).toHaveTextContent("Sopa");
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it("planear tras un cambio externo conserva ambos cambios", async () => {
    await mount();
    localStorage.setItem(KEY, menuWith("Sopa"));
    storageEvent(KEY);
    const dialog = openCell("Cena", "Martes");
    fireEvent.change(within(dialog).getByLabelText("Adultos"), { target: { value: "Pasta" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Guardar" }));
    const weeks = JSON.parse(localStorage.getItem(KEY)!).weeks;
    expect(weeks[0][0][2].adult).toBe("Sopa");
    expect(weeks[0][1][4].adult).toBe("Pasta");
  });
});

describe("volver con Atrás/Adelante a una página de la caché", () => {
  it("relee el menú guardado sin escribir", async () => {
    await mount();
    localStorage.setItem(KEY, JSON.stringify({ version: 1, weeks: withMeal(emptyMenu(), 0, 0, 2, { adult: "Sopa", baby: "" }) }));
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    act(() => {
      window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
    });
    expect(screen.getByText("1 de 35 comidas planeadas")).toBeInTheDocument();
    expect(setItem).not.toHaveBeenCalled();
    setItem.mockRestore();
  });
});

describe("cerrar el editor con cambios sin guardar", () => {
  it("avisa que el menú no agrega productos a la lista", async () => {
    await mount();
    expect(screen.getByText(/no agrega productos a la lista del mercado/)).toBeInTheDocument();
  });

  it("pregunta antes de descartar y conserva el editor si se cancela", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await mount();
    const dialog = openCell("Almuerzo", "Lunes");
    fireEvent.change(within(dialog).getByLabelText("Adultos"), { target: { value: "Sopa" } });
    for (const close of [
      () => fireEvent.click(within(dialog).getByRole("button", { name: "Cerrar" })),
      () => fireEvent.keyDown(dialog, { key: "Escape" }),
      () => fireEvent.click(document.querySelector("[aria-hidden='true'].fixed.inset-0")!),
    ]) {
      close();
      expect(screen.getByRole("dialog", { name: "Almuerzo · Lunes" })).toBeInTheDocument();
    }
    expect(confirm).toHaveBeenCalledTimes(3);
    expect(within(dialog).getByLabelText("Adultos")).toHaveValue("Sopa");
    confirm.mockReturnValue(true);
    fireEvent.click(within(dialog).getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(localStorage.getItem(KEY)).toBeNull();
    confirm.mockRestore();
  });

  it("cierra sin preguntar si no hay cambios", async () => {
    const confirm = vi.spyOn(window, "confirm");
    await mount();
    const dialog = openCell("Almuerzo", "Lunes");
    fireEvent.click(within(dialog).getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
    confirm.mockRestore();
  });

  it("guardar no pregunta", async () => {
    const confirm = vi.spyOn(window, "confirm");
    await mount();
    planLunch("Sopa");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
    confirm.mockRestore();
  });
});

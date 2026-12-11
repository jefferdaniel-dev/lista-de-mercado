import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CategoriesPanel from "./CategoriesPanel";

function setup(over: Partial<React.ComponentProps<typeof CategoriesPanel>> = {}) {
  const mocks = {
    onAdd: vi.fn(),
    onRename: vi.fn(),
    onMove: vi.fn(),
    onRemove: vi.fn(),
    onClose: vi.fn(),
  };
  const props = {
    categories: ["Frutas", "Bebidas", "Otros"],
    counts: { Frutas: 3, Bebidas: 0, Otros: 1 },
    ...mocks,
    ...over,
  };
  render(<CategoriesPanel {...props} />);
  return mocks;
}

const add = (name: string) => {
  fireEvent.change(screen.getByLabelText("Nueva categoría"), { target: { value: name } });
  fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
};

describe("CategoriesPanel", () => {
  it("es un diálogo modal con el foco dentro y muestra el conteo de productos", () => {
    setup();
    const dialog = screen.getByRole("dialog", { name: "Categorías" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    expect(within(dialog).getByText("3 productos")).toBeInTheDocument();
    expect(within(dialog).getByText("1 producto")).toBeInTheDocument();
    expect(within(dialog).getByText("0 productos")).toBeInTheDocument();
  });

  it("Escape cierra", () => {
    const { onClose } = setup();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });

  it("Tab no sale del diálogo", () => {
    setup();
    const dialog = screen.getByRole("dialog");
    screen.getByRole("button", { name: "Cerrar" }).focus();
    fireEvent.keyDown(dialog, { key: "Tab" });
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    expect(document.activeElement).not.toBe(screen.getByRole("button", { name: "Cerrar" }));
  });

  it("agrega con el nombre sin espacios sobrantes y limpia el campo", () => {
    const { onAdd } = setup();
    add("  Snacks ");
    expect(onAdd).toHaveBeenCalledWith("Snacks");
    expect(screen.getByLabelText("Nueva categoría")).toHaveValue("");
  });

  it.each([
    ["vacío", "  ", /escribe un nombre/i],
    ["repetido sin distinguir mayúsculas", "bebidas", /ya existe/i],
    ["demasiado largo", "a".repeat(41), /hasta 40/i],
  ])("al agregar un nombre %s muestra el error y no agrega", (_n, name, message) => {
    const { onAdd } = setup();
    add(name);
    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(screen.getByLabelText("Nueva categoría")).toHaveAccessibleDescription(screen.getByRole("alert").textContent!);
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("con 50 categorías no deja agregar", () => {
    const categories = Array.from({ length: 50 }, (_, i) => `C${i}`);
    const { onAdd } = setup({ categories, counts: {} });
    add("Otra");
    expect(screen.getByRole("alert")).toHaveTextContent(/máximo 50/i);
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("sube y baja con botones nombrados por categoría y no pasa los bordes", () => {
    const { onMove } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Subir Bebidas" }));
    expect(onMove).toHaveBeenLastCalledWith("Bebidas", -1);
    fireEvent.click(screen.getByRole("button", { name: "Bajar Bebidas" }));
    expect(onMove).toHaveBeenLastCalledWith("Bebidas", 1);
    onMove.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Subir Frutas" }));
    fireEvent.click(screen.getByRole("button", { name: "Bajar Otros" }));
    expect(onMove).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Subir Frutas" })).toHaveAttribute("aria-disabled", "true");
  });

  it("renombra desde su propio campo, con error visible si el nombre no sirve", () => {
    const { onRename } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Renombrar Bebidas" }));
    const field = screen.getByLabelText("Nuevo nombre de Bebidas");
    expect(field).toHaveFocus();
    fireEvent.change(field, { target: { value: "frutas" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar nombre" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/ya existe/i);
    expect(field).toHaveAccessibleDescription(/ya existe/i);
    expect(onRename).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { value: "Jugos" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(onRename).toHaveBeenCalledWith("Bebidas", "Jugos");
  });

  it("Escape al renombrar cancela el renombrado y no cierra el panel", () => {
    const { onClose } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Renombrar Bebidas" }));
    fireEvent.keyDown(screen.getByLabelText("Nuevo nombre de Bebidas"), { key: "Escape" });
    expect(screen.queryByLabelText("Nuevo nombre de Bebidas")).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Renombrar Bebidas" })).toHaveFocus();
  });

  it("al renombrar permite cambiar solo las mayúsculas", () => {
    const { onRename } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Renombrar Bebidas" }));
    fireEvent.change(screen.getByLabelText("Nuevo nombre de Bebidas"), { target: { value: "BEBIDAS" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar nombre" }));
    expect(onRename).toHaveBeenCalledWith("Bebidas", "BEBIDAS");
  });

  it("elimina directo una categoría sin productos", () => {
    const { onRemove } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Eliminar Bebidas" }));
    expect(onRemove).toHaveBeenCalledWith("Bebidas", null);
  });

  it("con productos pide el destino, con el conteo a la vista", () => {
    const { onRemove } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Eliminar Frutas" }));
    expect(onRemove).not.toHaveBeenCalled();
    const destination = screen.getByLabelText("3 productos pasan a…");
    // Otros es el destino por defecto y la categoría eliminada no se ofrece.
    expect(destination).toHaveValue("Otros");
    expect(within(destination).queryByRole("option", { name: "Frutas" })).not.toBeInTheDocument();
    fireEvent.change(destination, { target: { value: "Bebidas" } });
    fireEvent.click(screen.getByRole("button", { name: "Mover y eliminar" }));
    expect(onRemove).toHaveBeenCalledWith("Frutas", "Bebidas");
  });

  it("usa singular con un producto y se puede cancelar", () => {
    const { onRemove } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Eliminar Otros" }));
    expect(screen.getByLabelText("1 producto pasa a…")).toHaveValue("Frutas");
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByLabelText("1 producto pasa a…")).not.toBeInTheDocument();
    expect(onRemove).not.toHaveBeenCalled();
  });

  it("no deja eliminar la última categoría", () => {
    const { onRemove } = setup({ categories: ["Otros"], counts: { Otros: 0 } });
    const button = screen.getByRole("button", { name: "Eliminar Otros" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(button);
    expect(onRemove).not.toHaveBeenCalled();
    expect(screen.getByText(/al menos una categoría/i)).toBeInTheDocument();
  });
});

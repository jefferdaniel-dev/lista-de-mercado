import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_IMPORT_BYTES } from "@/lib/storage";
import type { Item } from "@/lib/types";
import ShoppingList from "./ShoppingList";

const KEY = "lista-mercado:items";
const BACKUP = "lista-mercado:items-backup:";

const item = (over: Partial<Item>): Item => ({
  id: "x",
  name: "Leche",
  emoji: "🥛",
  bought: false,
  amount: 1,
  unit: "und",
  note: "",
  price: null,
  priceMode: "unit",
  discount: null,
  frequency: "Semanal",
  category: "Nevera",
  ...over,
});

const papa = item({ id: "p", name: "Papa", emoji: "🥔", amount: 2, unit: "kg", price: 3000, category: "Verduras" });
const leche = item({ id: "l", name: "Leche", price: 5000, priceMode: "total", frequency: "Quincenal" });
const arrozV1 = { id: "a", name: "Arroz", emoji: "🍚", bought: false, quantity: "2 kg", frequency: "Ocasional", category: "Abarrotes" };

const store = (items: Item[]) =>
  localStorage.setItem(KEY, JSON.stringify({ version: 2, items }));
const saved = (): Item[] => JSON.parse(localStorage.getItem(KEY) ?? "null").items;
const nbsp = (text: string | null | undefined) => text?.replace(/\s/g, " ");
const summary = (label: string) =>
  nbsp(
    within(screen.getByRole("region", { name: "Resumen de gasto" })).getByRole("definition", {
      name: label,
    }).textContent,
  );
const liveTotal = (form: ReturnType<typeof within>) => nbsp(form.getByTestId("live-total").textContent);

async function mount() {
  render(<ShoppingList />);
  await screen.findByRole("region", { name: "Resumen de gasto" });
}

function setView(name: "Tabla" | "Tarjetas" | "Modo compra") {
  fireEvent.click(screen.getByRole("button", { name }));
}

function openNewForm() {
  fireEvent.click(screen.getAllByRole("button", { name: /Agregar producto/ })[0]);
  return within(screen.getByRole("dialog", { name: "Agregar producto" }));
}

function openPapaDetail() {
  setView("Tarjetas");
  fireEvent.click(screen.getByRole("button", { name: "Papa" }));
  return within(screen.getByRole("dialog", { name: "Detalle de Papa" }));
}

async function loadFile(content: string, name = "lista.json") {
  const file = new File([content], name, { type: "application/json" });
  await act(async () => {
    fireEvent.change(screen.getByLabelText("Archivo JSON"), { target: { files: [file] } });
  });
}

const urlApi = {
  createObjectURL: Object.getOwnPropertyDescriptor(URL, "createObjectURL"),
  revokeObjectURL: Object.getOwnPropertyDescriptor(URL, "revokeObjectURL"),
};
const storageApi = Object.getOwnPropertyDescriptor(navigator, "storage");

function restore(target: object, key: string, descriptor: PropertyDescriptor | undefined) {
  if (descriptor) Object.defineProperty(target, key, descriptor);
  else Reflect.deleteProperty(target, key);
}

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  restore(URL, "createObjectURL", urlApi.createObjectURL);
  restore(URL, "revokeObjectURL", urlApi.revokeObjectURL);
  restore(navigator, "storage", storageApi);
});

describe("carga inicial", () => {
  it("lista vacía muestra el estado vacío con Agregar producto y Cargar JSON", async () => {
    await mount();
    const empty = screen.getByText("Tu lista está vacía.").parentElement!;
    expect(within(empty).getByRole("button", { name: "Agregar producto" })).toBeInTheDocument();
    expect(within(empty).getByRole("button", { name: "Cargar JSON" })).toBeInTheDocument();
  });

  it("montar con datos guardados no los reemplaza", async () => {
    store([papa]);
    const before = localStorage.getItem(KEY);
    await mount();
    expect(localStorage.getItem(KEY)).toBe(before);
  });

  it("muestra los productos guardados", async () => {
    store([papa]);
    await mount();
    expect(screen.getByRole("button", { name: "Papa" })).toBeInTheDocument();
  });

  it("pide almacenamiento persistente si el navegador lo permite", async () => {
    const persist = vi.fn().mockResolvedValue(true);
    Object.defineProperty(navigator, "storage", { value: { persist }, configurable: true });
    await mount();
    expect(persist).toHaveBeenCalled();
  });
});

describe("tabla", () => {
  const pechuga = item({ id: "c", name: "Pechuga", amount: 3.5, unit: "kg", note: "3 pechugas", price: 16000, discount: { type: "pct", value: 10 } });

  it("muestra la cantidad con unidad y nota", async () => {
    store([pechuga]);
    await mount();
    setView("Tabla");
    expect(screen.getByText("3,5 kg · 3 pechugas")).toBeInTheDocument();
  });

  it("muestra el precio unitario con el descuento", async () => {
    store([pechuga]);
    await mount();
    setView("Tabla");
    expect(nbsp(screen.getByText(/16\.000 \/ kg/).textContent)).toBe("$ 16.000 / kg · −10 %");
  });

  it("muestra el total del producto", async () => {
    store([pechuga]);
    await mount();
    setView("Tabla");
    const row = screen.getByRole("button", { name: "Pechuga" }).closest("tr")!;
    expect(within(row).getByText(/50\.400/)).toBeInTheDocument();
  });

  it("el nombre de un producto comprado se ve tachado", async () => {
    store([{ ...papa, bought: true }]);
    await mount();
    setView("Tabla");
    expect(screen.getByRole("button", { name: "Papa" })).toHaveClass("line-through");
  });
});

describe("comprado y filtros", () => {
  it("con Ocultar comprados, marcar un producto lo quita de la vista", async () => {
    store([papa, leche]);
    await mount();
    setView("Tabla");
    fireEvent.click(screen.getByLabelText("Ocultar comprados"));
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    expect(screen.queryByRole("button", { name: "Papa" })).not.toBeInTheDocument();
  });

  it("marcar comprado persiste", async () => {
    store([papa, leche]);
    await mount();
    setView("Tabla");
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    expect(saved().find((i) => i.id === "p")?.bought).toBe(true);
  });

  it("el círculo ✓ de la tarjeta refleja el estado comprado", async () => {
    store([papa]);
    await mount();
    setView("Tarjetas");
    const check = screen.getByRole("button", { name: "Comprado: Papa" });
    fireEvent.click(check);
    expect(check).toHaveAttribute("aria-pressed", "true");
  });

  it("marcar comprado mueve el valor de Por comprar a Gastado", async () => {
    store([papa, leche]);
    await mount();
    setView("Tarjetas");
    expect(summary("Por comprar")).toBe("$ 11.000");
    fireEvent.click(screen.getByRole("button", { name: "Comprado: Papa" }));
    expect([summary("Gastado"), summary("Por comprar"), summary("Total lista")]).toEqual([
      "$ 6.000",
      "$ 5.000",
      "$ 11.000",
    ]);
  });

  it("el contador refleja los productos visibles", async () => {
    store([papa, leche]);
    await mount();
    fireEvent.change(screen.getByLabelText("Buscar"), { target: { value: "pap" } });
    expect(screen.getByText(/1 de 2 productos visibles/)).toBeInTheDocument();
  });

  it("restablecer filtros vuelve a los valores por defecto", async () => {
    store([papa, leche]);
    await mount();
    fireEvent.change(screen.getByLabelText("Buscar"), { target: { value: "pap" } });
    fireEvent.change(screen.getByLabelText("Frecuencia"), { target: { value: "Semanal" } });
    fireEvent.click(screen.getByRole("button", { name: "Restablecer filtros" }));
    expect(screen.getByText(/2 de 2 productos visibles/)).toBeInTheDocument();
    expect(screen.getByLabelText("Buscar")).toHaveValue("");
    expect(screen.getByLabelText("Frecuencia")).toHaveValue("");
  });
});

describe("vistas", () => {
  it("la vista Tabla muestra la tabla y marca su botón", async () => {
    store([papa]);
    await mount();
    setView("Tabla");
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tabla" })).toHaveAttribute("aria-pressed", "true");
  });

  it("la vista Tarjetas quita la tabla y muestra el círculo ✓", async () => {
    store([papa]);
    await mount();
    setView("Tarjetas");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Comprado: Papa" })).toBeInTheDocument();
  });

  it("el Modo compra muestra el progreso de comprados", async () => {
    store([papa]);
    await mount();
    setView("Modo compra");
    expect(screen.getByRole("progressbar", { name: "Productos comprados" })).toBeInTheDocument();
  });

  it("la vista elegida se recuerda", async () => {
    store([papa]);
    await mount();
    setView("Modo compra");
    expect(JSON.parse(localStorage.getItem("lista-mercado:view") ?? "null")).toBe("shop");
  });
});

describe("agregar producto", () => {
  function fillArroz(form: ReturnType<typeof within>) {
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Arroz" } });
    fireEvent.change(form.getByLabelText("Cantidad o peso"), { target: { value: "2" } });
    fireEvent.change(form.getByLabelText("Unidad"), { target: { value: "kg" } });
    fireEvent.change(form.getByLabelText("Precio por kg"), { target: { value: "4.200" } });
  }

  it("al guardar aparece en la lista y el resumen se actualiza", async () => {
    await mount();
    const form = openNewForm();
    fillArroz(form);
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(screen.getByRole("button", { name: "Arroz" })).toBeInTheDocument();
    expect(summary("Por comprar")).toBe("$ 8.400");
  });

  it("al guardar persiste", async () => {
    await mount();
    const form = openNewForm();
    fillArroz(form);
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved()).toEqual([expect.objectContaining({ name: "Arroz", amount: 2, unit: "kg", price: 4200 })]);
  });

  it("rechaza valores fuera de los límites del modelo", async () => {
    await mount();
    const form = openNewForm();
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Arroz" } });
    fireEvent.change(form.getByLabelText("Cantidad o peso"), { target: { value: "0" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(form.getByRole("alert")).toHaveTextContent(/cantidad/i);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("nunca reutiliza un id existente", async () => {
    store([papa]);
    await mount();
    vi.spyOn(crypto, "randomUUID")
      .mockReturnValueOnce("p" as `${string}-${string}-${string}-${string}-${string}`)
      .mockReturnValueOnce("nuevo" as `${string}-${string}-${string}-${string}-${string}`);
    const form = openNewForm();
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Arroz" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved().map((i) => i.id)).toEqual(["p", "nuevo"]);
  });
});

describe("detalle", () => {
  it("calcula en vivo el total con descuento en porcentaje", async () => {
    store([papa]);
    await mount();
    const form = openPapaDetail();
    fireEvent.change(form.getByLabelText("Precio por kg"), { target: { value: "5000" } });
    fireEvent.change(form.getByLabelText("Descuento"), { target: { value: "10" } });
    expect(liveTotal(form)).toBe("$ 9.000");
  });

  it("calcula en vivo el total con descuento en pesos", async () => {
    store([papa]);
    await mount();
    const form = openPapaDetail();
    fireEvent.click(form.getByRole("button", { name: "En pesos" }));
    fireEvent.change(form.getByLabelText("Descuento"), { target: { value: "1.500" } });
    expect(liveTotal(form)).toBe("$ 4.500");
  });

  it("calcula en vivo el total con precio total", async () => {
    store([papa]);
    await mount();
    const form = openPapaDetail();
    fireEvent.click(form.getByRole("button", { name: "Precio total" }));
    fireEvent.change(form.getByLabelText("Precio total"), { target: { value: "7000" } });
    expect(liveTotal(form)).toBe("$ 7.000");
  });

  it("guardar persiste precio y descuento", async () => {
    store([papa]);
    await mount();
    const form = openPapaDetail();
    fireEvent.click(form.getByRole("button", { name: "En pesos" }));
    fireEvent.change(form.getByLabelText("Descuento"), { target: { value: "1.500" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved()[0]).toMatchObject({ price: 3000, discount: { type: "amount", value: 1500 } });
  });

  it("guardar actualiza el resumen", async () => {
    store([papa]);
    await mount();
    const form = openPapaDetail();
    fireEvent.click(form.getByRole("button", { name: "Precio total" }));
    fireEvent.change(form.getByLabelText("Precio total"), { target: { value: "7000" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(summary("Por comprar")).toBe("$ 7.000");
  });

  it("al abrirse, el foco entra al diálogo", async () => {
    store([papa]);
    await mount();
    openPapaDetail();
    expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement);
  });

  it("Escape lo cierra sin guardar", async () => {
    store([papa]);
    await mount();
    const form = openPapaDetail();
    fireEvent.change(form.getByLabelText("Precio por kg"), { target: { value: "9999" } });
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(saved()[0].price).toBe(3000);
  });

  it("al guardar, el foco vuelve al producto aunque el clic no lo enfocara", async () => {
    store([papa]);
    await mount();
    setView("Tarjetas");
    const opener = screen.getByRole("button", { name: "Papa" });
    fireEvent.click(opener);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Guardar" }));
    expect(document.activeElement).toBe(opener);
  });

  it("con Escape, el foco vuelve al producto en la tabla aunque el clic no lo enfocara", async () => {
    store([papa]);
    await mount();
    setView("Tabla");
    const opener = screen.getByRole("button", { name: "Editar Papa" });
    fireEvent.click(opener);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(document.activeElement).toBe(opener);
  });

  it("al eliminar desde el detalle el foco vuelve al encabezado", async () => {
    store([papa, leche]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    setView("Tabla");
    const opener = screen.getByRole("button", { name: "Papa" });
    opener.focus();
    fireEvent.click(opener);
    fireEvent.click(screen.getByRole("button", { name: "Eliminar producto" }));
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
  });
});

describe("eliminar desde la tabla", () => {
  it("cancelar la confirmación conserva el producto", async () => {
    store([papa, leche]);
    await mount();
    setView("Tabla");
    vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Eliminar Papa" }));
    expect(screen.getByRole("button", { name: "Papa" })).toBeInTheDocument();
  });

  it("confirmar elimina el producto y persiste", async () => {
    store([papa, leche]);
    await mount();
    setView("Tabla");
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Eliminar Papa" }));
    expect(screen.queryByRole("button", { name: "Papa" })).not.toBeInTheDocument();
    expect(saved().map((i) => i.id)).toEqual(["l"]);
  });

  it("tras eliminar, el foco vuelve al encabezado", async () => {
    store([papa, leche]);
    await mount();
    setView("Tabla");
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const button = screen.getByRole("button", { name: "Eliminar Papa" });
    button.focus();
    fireEvent.click(button);
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
  });
});

describe("descargar JSON", () => {
  function setupDownload() {
    const result = { blob: undefined as Blob | undefined, download: "" };
    URL.createObjectURL = vi.fn((b: Blob) => {
      result.blob = b;
      return "blob:lista";
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      result.download = this.download;
    });
    return result;
  }

  it("usa el nombre lista-del-mercado-AAAA-MM-DD.json", async () => {
    store([papa]);
    await mount();
    const result = setupDownload();
    fireEvent.click(screen.getByRole("button", { name: "Descargar JSON" }));
    expect(result.download).toMatch(/^lista-del-mercado-\d{4}-\d{2}-\d{2}\.json$/);
  });

  it("el archivo trae la lista actual en formato v2", async () => {
    store([papa]);
    await mount();
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    const result = setupDownload();
    fireEvent.click(screen.getByRole("button", { name: "Descargar JSON" }));
    expect(JSON.parse(await result.blob!.text())).toEqual({ version: 2, items: [{ ...papa, bought: true }] });
  });

  it("libera la URL temporal después de la descarga", async () => {
    store([papa]);
    await mount();
    setupDownload();
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    fireEvent.click(screen.getByRole("button", { name: "Descargar JSON" }));
    vi.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:lista");
  });
});

describe("cargar JSON", () => {
  it("la confirmación dice cuántos productos trae", async () => {
    store([papa]);
    await mount();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await loadFile(JSON.stringify({ version: 2, items: [leche] }));
    expect(confirm.mock.calls[0][0]).toMatch(/1 producto\b/);
  });

  it("un v2 confirmado reemplaza la lista y persiste", async () => {
    store([papa]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await loadFile(JSON.stringify({ version: 2, items: [leche] }));
    expect(await screen.findByRole("button", { name: "Leche" })).toBeInTheDocument();
    expect(saved()).toEqual([leche]);
  });

  it("antes de reemplazar respalda la lista actual", async () => {
    store([papa]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await loadFile(JSON.stringify({ version: 2, items: [leche] }));
    const backup = Object.keys(localStorage).find((k) => k.startsWith(BACKUP));
    expect(JSON.parse(localStorage.getItem(backup!) ?? "null").items).toEqual([papa]);
  });

  it("un v1 (arreglo plano) se migra", async () => {
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await loadFile(JSON.stringify([arrozV1]));
    expect(saved()[0]).toMatchObject({ amount: 2, unit: "kg", price: null });
  });

  it("advierte en la confirmación si el archivo trae 0 productos", async () => {
    store([papa]);
    await mount();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await loadFile(JSON.stringify({ version: 2, items: [] }));
    expect(confirm.mock.calls[0][0]).toMatch(/0 productos.*vac/);
  });

  it.each([
    ["texto que no es JSON", "{ no es json"],
    ["JSON con forma inválida", JSON.stringify([{ id: "z" }])],
  ])("%s: muestra error y no cambia nada", async (_case, content) => {
    store([papa]);
    await mount();
    const confirm = vi.spyOn(window, "confirm");
    await loadFile(content);
    expect(screen.getByRole("alert")).toHaveTextContent(/no es válido/i);
    expect(confirm).not.toHaveBeenCalled();
    expect(saved()).toEqual([papa]);
  });

  it("un archivo demasiado grande se rechaza sin leerlo", async () => {
    store([papa]);
    await mount();
    const file = new File(["x"], "grande.json");
    Object.defineProperty(file, "size", { value: MAX_IMPORT_BYTES + 1 });
    const text = vi.spyOn(file, "text");
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Archivo JSON"), { target: { files: [file] } });
    });
    expect(screen.getByRole("alert")).toHaveTextContent(/grande/i);
    expect(text).not.toHaveBeenCalled();
  });
});

describe("guardado no disponible", () => {
  function mountWithoutBackup() {
    const raw = JSON.stringify({ version: 1, items: [arrozV1] });
    localStorage.setItem(KEY, raw);
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    return { raw, setItem };
  }

  it("si canSave es false muestra un aviso para descargar el JSON", async () => {
    mountWithoutBackup();
    await mount();
    expect(screen.getByRole("alert")).toHaveTextContent(/Descarga el JSON/);
  });

  it("si canSave es false no escribe la lista", async () => {
    const { raw, setItem } = mountWithoutBackup();
    await mount();
    setItem.mockClear();
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Arroz" }));
    expect(setItem.mock.calls.some(([k]) => k === KEY)).toBe(false);
    expect(localStorage.getItem(KEY)).toBe(raw);
  });

  it("si saveItems falla muestra el aviso", async () => {
    store([papa]);
    await mount();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    setView("Tabla");
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Descarga el JSON/);
  });
});

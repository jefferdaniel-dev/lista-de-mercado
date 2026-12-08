import { describe, expect, it } from "vitest";
import { parseQuantity } from "./quantity";

describe("parseQuantity", () => {
  it.each([
    ["2 kg", 2, "kg", ""],
    ["1 Paquete", 1, "paquete", ""],
    ["1 paquete", 1, "paquete", ""],
    ["5", 5, "und", ""],
    ["360 gr", 360, "g", ""],
    ["250 gr", 250, "g", ""],
    ["2 lts", 2, "L", ""],
    ["1.8 lts", 1.8, "L", ""],
    ["1,5 kg", 1.5, "kg", ""],
    ["2 Kg", 2, "kg", ""],
    ["2 bolsas = 1.5 Kg", 1.5, "kg", "2 bolsas"],
    ["Paquete x12", 1, "paquete", "x12"],
    ["2 X 15", 2, "und", "x15"],
    ["X3", 3, "und", ""],
    ["1 Botella 3L", 1, "und", "Botella 3L"],
    ["1 Paca", 1, "paquete", "Paca"],
  ])("%s", (text, amount, unit, note) => {
    expect(parseQuantity(text)).toEqual({ amount, unit, note });
  });

  it("lo que no se entiende queda como 1 und con el texto en la nota", () => {
    expect(parseQuantity("al gusto")).toEqual({ amount: 1, unit: "und", note: "al gusto" });
    expect(parseQuantity("")).toEqual({ amount: 1, unit: "und", note: "" });
  });

  it("una cantidad 0 o fuera de tope no se acepta como número", () => {
    expect(parseQuantity("0 kg")).toEqual({ amount: 1, unit: "und", note: "0 kg" });
    expect(parseQuantity("200000")).toEqual({ amount: 1, unit: "und", note: "200000" });
  });
});

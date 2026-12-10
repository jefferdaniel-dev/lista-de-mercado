import { describe, expect, it } from "vitest";
import { plural } from "./shared";

describe("plural", () => {
  it("usa el singular con 1", () => {
    expect(plural(1, "producto")).toBe("1 producto");
  });

  it("usa el plural con 0", () => {
    expect(plural(0, "compra")).toBe("0 compras");
  });

  it("usa el plural con más de 1", () => {
    expect(plural(3, "producto")).toBe("3 productos");
  });
});

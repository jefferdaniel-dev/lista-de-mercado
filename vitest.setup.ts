import "@testing-library/jest-dom/vitest";
import { beforeEach, vi } from "vitest";
import { setViewport } from "./src/test-utils/viewport";

beforeEach(() => setViewport("wide"));

// Las pruebas arrancan sin productos; los de ejemplo se prueban aparte con vi.unmock.
vi.mock("@/data/seed-items.json", () => ({ default: [] }));

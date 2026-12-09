import "@testing-library/jest-dom/vitest";
import { beforeEach } from "vitest";
import { setViewport } from "./src/test-utils/viewport";

beforeEach(() => setViewport("wide"));

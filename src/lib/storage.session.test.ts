import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  KEYS,
  loadGuestNoticeSeen,
  loadSession,
  parseSession,
  saveGuestNoticeSeen,
  saveSession,
} from "./storage";

beforeEach(() => localStorage.clear());

describe("session", () => {
  it("is null when nothing is saved", () => {
    expect(loadSession()).toBeNull();
  });

  it("round-trips a guest and a test user", () => {
    saveSession({ kind: "guest" });
    expect(loadSession()).toEqual({ kind: "guest" });
    saveSession({ kind: "test", email: "prueba@barrigallena.test" });
    expect(loadSession()).toEqual({ kind: "test", email: "prueba@barrigallena.test" });
  });

  it("clears the session with null", () => {
    saveSession({ kind: "guest" });
    saveSession(null);
    expect(localStorage.getItem(KEYS.session)).toBeNull();
    expect(loadSession()).toBeNull();
  });

  it("rejects corrupt or malformed values without throwing", () => {
    localStorage.setItem(KEYS.session, "{no json");
    expect(loadSession()).toBeNull();
    for (const bad of [null, "guest", { kind: "admin" }, { kind: "test" }, { kind: "test", email: 5 }, { kind: "test", email: "" }, { kind: "test", email: "x".repeat(300) }]) {
      expect(parseSession(bad)).toBeNull();
    }
  });

  it("does not touch the list, menu or history keys", () => {
    localStorage.setItem(KEYS.items, "A");
    localStorage.setItem(KEYS.menu, "B");
    localStorage.setItem(KEYS.history, "C");
    saveSession({ kind: "guest" });
    saveSession(null);
    expect([KEYS.items, KEYS.menu, KEYS.history].map((k) => localStorage.getItem(k))).toEqual(["A", "B", "C"]);
  });
});

describe("guest notice", () => {
  it("starts unseen and remembers it was seen", () => {
    expect(loadGuestNoticeSeen()).toBe(false);
    saveGuestNoticeSeen();
    expect(loadGuestNoticeSeen()).toBe(true);
  });

  it("does not throw without a window", () => {
    vi.stubGlobal("window", undefined);
    try {
      expect(() => saveGuestNoticeSeen()).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("ignores any stored value other than true", () => {
    localStorage.setItem(KEYS.guestNotice, "\"yes\"");
    expect(loadGuestNoticeSeen()).toBe(false);
  });
});

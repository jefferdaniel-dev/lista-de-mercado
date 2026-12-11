import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TEST_USER } from "@/lib/auth";
import { loadSession } from "@/lib/storage";
import Welcome from "./Welcome";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const openEmail = () => {
  render(<Welcome />);
  click("Continuar con correo");
};

describe("Welcome", () => {
  it("shows the name, the tagline, the scene and the three options", () => {
    render(<Welcome />);
    expect(screen.getByRole("heading", { level: 1, name: "Barriga Llena" })).toBeInTheDocument();
    expect(screen.getByText("Planea qué comer, haz el mercado y mira cuánto gastas.")).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Repetir la animación" })).toHaveAccessibleDescription(/osito/i);
    for (const name of ["Continuar con Google", "Continuar con correo", "Seguir como invitado"]) {
      expect(screen.getByRole("button", { name })).toBeEnabled();
    }
  });

  it("saves a guest session", () => {
    render(<Welcome />);
    click("Seguir como invitado");
    expect(loadSession()).toEqual({ kind: "guest" });
  });

  it("says Google is not available yet", () => {
    render(<Welcome />);
    click("Continuar con Google");
    expect(screen.getByRole("status")).toHaveTextContent("Disponible cuando conectemos las cuentas");
    expect(loadSession()).toBeNull();
  });

  it("restarts every animation when the scene is touched", () => {
    const anim = { cancel: vi.fn(), play: vi.fn() };
    const getAnimations = vi.fn(() => [anim]);
    Object.defineProperty(Element.prototype, "getAnimations", { value: getAnimations, configurable: true });
    try {
      render(<Welcome />);
      click("Repetir la animación");
      expect(getAnimations).toHaveBeenCalledWith({ subtree: true });
      expect(anim.cancel).toHaveBeenCalled();
      expect(anim.play).toHaveBeenCalled();
    } finally {
      delete (Element.prototype as { getAnimations?: unknown }).getAnimations;
    }
  });

  it("does not fail when the browser cannot list animations", () => {
    render(<Welcome />);
    click("Repetir la animación");
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });
});

describe("Welcome email form", () => {
  it("opens on Crear cuenta and can go back", () => {
    openEmail();
    expect(screen.getByRole("heading", { level: 1, name: "Crear cuenta" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /osito/i })).toBeInTheDocument();
    click("Volver");
    expect(screen.getByRole("heading", { level: 1, name: "Barriga Llena" })).toBeInTheDocument();
  });

  it("switches between Crear cuenta and Entrar", () => {
    openEmail();
    click("Entrar");
    expect(screen.getByRole("heading", { level: 1, name: "Entrar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Olvidé mi contraseña" })).toBeInTheDocument();
    click("Crear cuenta");
    expect(screen.getByRole("heading", { level: 1, name: "Crear cuenta" })).toBeInTheDocument();
  });

  it("shows and hides the password", () => {
    openEmail();
    const input = screen.getByLabelText("Contraseña");
    expect(input).toHaveAttribute("type", "password");
    click("Mostrar contraseña");
    expect(input).toHaveAttribute("type", "text");
    click("Ocultar contraseña");
    expect(input).toHaveAttribute("type", "password");
  });

  it("enters with the test user", () => {
    openEmail();
    click("Entrar");
    fill("Correo", TEST_USER.email);
    fill("Contraseña", TEST_USER.password);
    click("Entrar");
    expect(loadSession()).toEqual({ kind: "test", email: TEST_USER.email });
  });

  it("rejects other credentials", () => {
    openEmail();
    click("Entrar");
    fill("Correo", TEST_USER.email);
    fill("Contraseña", "otra-clave");
    click("Entrar");
    expect(screen.getByRole("alert")).toHaveTextContent("Correo o contraseña incorrectos");
    expect(loadSession()).toBeNull();
  });

  it("says Crear cuenta and Olvidé mi contraseña are not available yet", () => {
    openEmail();
    fill("Correo", "nuevo@correo.com");
    fill("Contraseña", "12345678");
    click("Crear cuenta");
    expect(screen.getByRole("status")).toHaveTextContent("Disponible cuando conectemos las cuentas");
    expect(loadSession()).toBeNull();

    click("Entrar");
    click("Olvidé mi contraseña");
    expect(screen.getByRole("status")).toHaveTextContent("Disponible cuando conectemos las cuentas");
  });
});

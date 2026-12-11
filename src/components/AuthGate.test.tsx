import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { TEST_USER } from "@/lib/auth";
import { KEYS, loadGuestNoticeSeen, loadSession, saveSession } from "@/lib/storage";
import AuthGate from "./AuthGate";
import SectionNav from "./SectionNav";

beforeEach(() => localStorage.clear());

const app = () => (
  <AuthGate>
    <SectionNav current="mercado" />
    <h1>Lista del mercado</h1>
  </AuthGate>
);

describe("AuthGate", () => {
  it("shows the welcome and hides the app without a session", () => {
    render(app());
    expect(screen.getByRole("heading", { level: 1, name: "Barriga Llena" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Lista del mercado" })).not.toBeInTheDocument();
  });

  it("opens the app as a guest with a dismissible notice and keeps the data", () => {
    localStorage.setItem(KEYS.items, "LISTA");
    render(app());
    fireEvent.click(screen.getByRole("button", { name: "Seguir como invitado" }));
    expect(screen.getByRole("heading", { name: "Lista del mercado" })).toBeInTheDocument();
    const notice = screen.getByRole("region", { name: "Uso sin cuenta" });
    expect(notice).toHaveTextContent(
      "Estás usando la app sin cuenta. Puedes usarla con tranquilidad. Tus datos se guardan solo en este navegador: si borras los datos del navegador o cambias de dispositivo, no los verás.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Entendido" }));
    expect(screen.queryByRole("region", { name: "Uso sin cuenta" })).not.toBeInTheDocument();
    expect(loadGuestNoticeSeen()).toBe(true);
    expect(localStorage.getItem(KEYS.items)).toBe("LISTA");
  });

  it("does not show the notice again once understood", () => {
    saveSession({ kind: "guest" });
    localStorage.setItem(KEYS.guestNotice, "true");
    render(app());
    expect(screen.getByRole("heading", { name: "Lista del mercado" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Uso sin cuenta" })).not.toBeInTheDocument();
  });

  it("returns to the welcome from the guest access and from Crear cuenta", () => {
    saveSession({ kind: "guest" });
    const { unmount } = render(app());
    fireEvent.click(screen.getByRole("button", { name: /Sin cuenta.*Entrar/ }));
    expect(loadSession()).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Barriga Llena" })).toBeInTheDocument();
    unmount();

    saveSession({ kind: "guest" });
    render(app());
    fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(screen.getByRole("heading", { level: 1, name: "Barriga Llena" })).toBeInTheDocument();
  });

  it("shows the email and Salir with the test session, and Salir returns to the welcome", () => {
    saveSession({ kind: "test", email: TEST_USER.email });
    render(app());
    expect(screen.getByText(TEST_USER.email)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Uso sin cuenta" })).not.toBeInTheDocument();
    localStorage.setItem(KEYS.items, "LISTA");
    fireEvent.click(screen.getByRole("button", { name: "Salir" }));
    expect(screen.getByRole("heading", { level: 1, name: "Barriga Llena" })).toBeInTheDocument();
    expect(localStorage.getItem(KEYS.items)).toBe("LISTA");
  });

  it("does not offer the account access when nothing gates the page", () => {
    render(<SectionNav current="mercado" />);
    expect(screen.queryByRole("button", { name: "Salir" })).not.toBeInTheDocument();
  });
});

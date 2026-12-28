import { fireEvent, screen, within } from "@testing-library/react";

// Los ajustes (Categorías, copias) viven en el menú ☰ de la barra de arriba.
export function openAppMenu() {
  fireEvent.click(screen.getByRole("button", { name: "Abrir menú" }));
  return within(screen.getByRole("dialog", { name: "Barriga Llena" }));
}

export const clickMenuAction = (name: string) => fireEvent.click(openAppMenu().getByRole("button", { name }));

// "Terminar y guardar compra" y "Desmarcar todos" viven en Modo compra.
export function inShop() {
  const shop = screen.getByRole("button", { name: "Modo compra" });
  if (shop.getAttribute("aria-pressed") !== "true") fireEvent.click(shop);
}

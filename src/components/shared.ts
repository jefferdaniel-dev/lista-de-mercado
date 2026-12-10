export const BUTTON =
  "h-10 rounded-lg border border-fg-dark/60 bg-bg-dark px-3.5 text-sm text-fg hover:bg-bg-highlight";

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const PRIMARY = "h-10 rounded-lg bg-blue px-4 text-sm font-semibold text-bg-dark hover:bg-cyan";

export const randomId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

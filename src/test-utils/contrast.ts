import { readFileSync } from "node:fs";
import { join } from "node:path";

// Lee los tokens del tema desde globals.css para calcular el contraste real de una clase.
const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
const TOKENS = new Map([...css.matchAll(/--tn-([a-z0-9-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));

type Rgb = [number, number, number];

const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

export function token(name: string): Rgb {
  const hex = TOKENS.get(name);
  if (!hex) throw new Error(`Token sin definir: ${name}`);
  return rgb(hex);
}

export function over(top: Rgb, bottom: Rgb, alpha: number): Rgb {
  return top.map((c, i) => c * alpha + bottom[i] * (1 - alpha)) as Rgb;
}

function luminance(color: Rgb): number {
  const [r, g, b] = color.map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Color (con opacidad opcional) de la clase `<prefix>-<token>[/<porcentaje>]`; el borde se mezcla sobre `base`.
export function classColor(element: Element, prefix: string, base: Rgb): Rgb {
  for (const cls of element.className.split(/\s+/)) {
    const m = cls.match(new RegExp(`^${prefix}-([a-z0-9-]+?)(?:/(\\d+))?$`));
    if (m && TOKENS.has(m[1])) return over(token(m[1]), base, m[2] ? Number(m[2]) / 100 : 1);
  }
  throw new Error(`Sin clase de color ${prefix}-<token> en "${element.className}"`);
}

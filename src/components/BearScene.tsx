import type { ReactNode } from "react";

// Colores: nombres de tokens de globals.css (--tn-* y --bear-*), nunca hex.
const v = (token: string) => `var(--${token})`;

const E = (cx: number, cy: number, rx: number, ry: number, fill: string, extra?: { opacity?: number }) => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} style={{ fill: v(fill) }} {...extra} />
);
const R = (x: number, y: number, width: number, height: number, fill: string, rx = 3, extra?: { opacity?: number }) => (
  <rect x={x} y={y} width={width} height={height} rx={rx} style={{ fill: v(fill) }} {...extra} />
);
const P = (d: string, fill?: string, stroke?: string, w = 3) =>
  stroke ? (
    <path d={d} fill="none" style={{ stroke: v(stroke) }} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
  ) : (
    <path d={d} style={{ fill: fill ? v(fill) : "none" }} />
  );
const G = (children: ReactNode, className?: string, transform?: string) => (
  <g className={className} transform={transform}>
    {children}
  </g>
);

const arm = (d: string) => (
  <>
    {P(d, undefined, "bear-fur-dark", 20)}
    {P(d, undefined, "bear-fur", 16)}
  </>
);

const SMILE = P("M-9 -92Q-4.500 -86 0 -92Q4.500 -86 9 -92", undefined, "tn-bg", 2.5);
const SAD = P("M-6 -86Q0 -92 6 -86", undefined, "tn-bg", 2.5);
const BROWS = P("M-36 -126L-24 -130M24 -130L36 -126", undefined, "bear-fur-dark", 4);

const head = (mouth: ReactNode, brows: ReactNode = null, look = 0) => (
  <>
    {E(-43, -146, 18, 17, "bear-fur")}
    {E(-43, -145, 10, 9, "bear-belly")}
    {E(43, -146, 18, 17, "bear-fur")}
    {E(43, -145, 10, 9, "bear-belly")}
    {E(0, -110, 64, 50, "bear-fur")}
    {P("M-7 -157Q-5 -168 2 -169M1 -158Q5 -166 11 -165", undefined, "bear-fur-dark", 4)}
    {E(0, -94, 23, 16, "bear-belly")}
    {E(0, -102, 7, 4.5, "tn-bg")}
    {mouth}
    {G(
      <>
        {E(-27 + look, -112, 5, 6, "tn-bg")}
        {E(27 + look, -112, 5, 6, "tn-bg")}
        {E(-25 + look, -114, 1.6, 1.8, "tn-snow")}
        {E(29 + look, -114, 1.6, 1.8, "tn-snow")}
      </>,
      "bear-blk",
    )}
    {brows}
    {E(-44, -97, 9, 6, "bear-blush")}
    {E(44, -97, 9, 6, "bear-blush")}
  </>
);

const BODY = (
  <>
    {E(-23, -6, 18, 10, "bear-fur-dark")}
    {E(23, -6, 18, 10, "bear-fur-dark")}
    {E(0, -40, 48, 39, "bear-fur")}
    {E(0, -35, 35, 29, "bear-belly")}
    {P("M-2 -31Q0 -28 2 -31", undefined, "bear-fur-dark", 2.5)}
  </>
);
const HAT = (
  <>
    {P("M-31 -154L-34 -178Q-52 -184 -44 -201Q-36 -213 -22 -206Q-13 -221 2 -217Q17 -222 25 -207Q41 -211 46 -197Q50 -183 34 -178L31 -154Q0 -146 -31 -154Z", "tn-snow")}
    {P("M-31 -163Q0 -155 31 -163M-13 -183L-12 -171M13 -183L12 -171", undefined, "tn-fg-dark", 2.5)}
  </>
);
const APRON = (
  <>
    {P("M-25 -62Q0 -55 25 -62L30 -44Q46 -38 45 -24Q38 -5 0 -4Q-38 -5 -45 -24Q-46 -38 -30 -44Z", "tn-snow")}
    {P("M-15 -32H15V-24Q15 -16 0 -16Q-15 -16 -15 -24Z", undefined, "tn-fg-dark", 2.5)}
  </>
);

const milk = (x: number, y: number) => (
  <>
    {R(x, y - 24, 14, 24, "tn-snow", 2)}
    {R(x, y - 15, 14, 7, "tn-blue", 0)}
  </>
);
const tomato = (x: number, y: number, body = "tn-red") => (
  <>
    {E(x, y - 8, 9, 8, body)}
    {P(`M${x - 4} ${y - 15}L${x} ${y - 13}L${x + 4} ${y - 15}`, undefined, "tn-green", 3)}
  </>
);
const broc = (x: number, y: number) => (
  <>
    {R(x - 3, y - 12, 6, 12, "bear-leaf", 2)}
    {E(x - 7, y - 14, 7, 6, "tn-green")}
    {E(x + 7, y - 14, 7, 6, "tn-green")}
    {E(x, y - 19, 8, 7, "tn-green")}
  </>
);
const cheese = (x: number, y: number) => (
  <>
    {P(`M${x} ${y}V${y - 9}L${x + 22} ${y - 16}V${y}Z`, "tn-yellow")}
    {E(x + 8, y - 5, 2.2, 2.2, "bear-cheese-hole")}
    {E(x + 16, y - 8, 2.2, 2.2, "bear-cheese-hole")}
  </>
);
const carrot = (x: number, y: number) => (
  <>
    {P(`M${x} ${y}L${x - 6} ${y - 25}Q${x} ${y - 30} ${x + 6} ${y - 25}Z`, "tn-orange")}
    {P(`M${x} ${y - 27}L${x - 5} ${y - 37}M${x} ${y - 27}L${x + 1} ${y - 39}M${x} ${y - 27}L${x + 6} ${y - 36}`, undefined, "tn-green", 3)}
  </>
);
const egg = (x: number, y: number) => E(x, y - 7, 5.5, 7, "bear-belly");
const lemon = (x: number, y: number) => (
  <>
    {E(x, y - 7, 10, 7, "tn-yellow")}
    {E(x + 10, y - 7, 3, 2.5, "tn-yellow")}
  </>
);

const FRIDGE = (
  <>
    {P("M30 78L4 66V252L30 244Z", "bear-fridge-side")}
    {P("M24 88L10 82V130L24 132Z", "bear-fridge-side-dark")}
    {R(28, 70, 104, 178, "tn-blue", 12)}
    {R(37, 80, 86, 158, "bear-fridge-in", 6)}
    {R(37, 130, 86, 4, "bear-fridge-shelf", 0)}
    {R(37, 184, 86, 4, "bear-fridge-shelf", 0)}
    {R(38, 246, 14, 6, "tn-terminal-black", 2)}
    {R(108, 246, 14, 6, "tn-terminal-black", 2)}
  </>
);
const FULL = (
  <>
    {G(<>{milk(44, 130)}{milk(61, 130)}{egg(84, 130)}{egg(96, 130)}{egg(108, 130)}</>, "bear-full")}
    {G(<>{broc(55, 184)}{tomato(78, 184)}{cheese(94, 184)}</>, "bear-full bear-f2")}
    {G(<>{tomato(52, 236)}{carrot(72, 236)}{carrot(86, 236)}{broc(106, 236)}</>, "bear-full bear-f3")}
  </>
);
const STOVE = (
  <>
    {R(334, 202, 96, 48, "tn-terminal-black", 8)}
    {R(344, 216, 76, 26, "tn-bg-highlight", 5)}
    {R(350, 221, 64, 14, "tn-yellow", 4, { opacity: 0.85 })}
    {E(346, 209, 2.6, 2.6, "tn-red")}
    {E(356, 209, 2.6, 2.6, "tn-fg-dark")}
    {R(330, 198, 104, 6, "tn-gray", 3)}
  </>
);
const POT = (
  <>
    {R(345, 164, 74, 35, "tn-red", 10)}
    {R(341, 160, 82, 7, "bear-pot-rim", 3.5)}
    {P("M342 178H336M422 178H428", undefined, "bear-pot-rim", 6)}
    {P("M355 175V186", undefined, "bear-pot-hi", 4)}
  </>
);
const STEAM = [372, 390, 407].map((x, i) => (
  <g key={x} className={`bear-steam bear-s${i}`}>
    {P(`M${x} 148Q${x - 7} 139 ${x} 130T${x} 112`, undefined, "tn-fg-dark", 4)}
  </g>
));
const row = (y: number, food: ReactNode, className: string) =>
  G(
    <>
      {food}
      {P(`M352 ${y - 8}H374`, undefined, "tn-gray", 4)}
      {P(`M384 ${y - 8}L388 ${y - 4}L396 ${y - 13}`, undefined, "bear-leaf", 4)}
    </>,
    className,
  );
const CLOUD = G(
  <>
    {E(283, 104, 5, 5, "tn-snow")}
    {E(294, 91, 8, 8, "tn-snow")}
    {E(322, 56, 28, 28, "tn-snow")}
    {E(352, 34, 34, 28, "tn-snow")}
    {E(388, 44, 32, 30, "tn-snow")}
    {E(398, 72, 26, 24, "tn-snow")}
    {E(358, 78, 38, 24, "tn-snow")}
    {E(350, 56, 44, 30, "tn-snow")}
    {row(40, G(tomato(334, 40)), "bear-r1")}
    {row(67, G(tomato(0, 0, "tn-orange"), undefined, "translate(334 66)"), "bear-r2")}
    {row(92, G(<>{R(327, 72, 13, 19, "tn-blue", 2)}{R(327, 79, 13, 6, "tn-snow", 0)}</>), "bear-r3")}
  </>,
  "bear-cloud",
);
const THINK = G(
  G(
    <>
      {BODY}
      {arm("M-38 -54Q-54 -42 -48 -26")}
      {G(head(<>{G(SAD, "bear-m1")}{G(SMILE, "bear-m2")}</>, G(BROWS, "bear-m1")), "bear-tilt")}
      {arm("M37 -52Q52 -56 32 -72")}
    </>,
    "bear-think",
  ),
  undefined,
  "translate(212 250)",
);
const CART = (
  <>
    {P("M46 -62H62L74 -22H136L148 -54", undefined, "tn-fg", 5)}
    {R(66, -57, 84, 30, "bear-cart", 5)}
    {P("M66 -57H150L142 -27H74ZM87 -56V-28M108 -56V-28M129 -56V-28M70 -42H146", undefined, "tn-fg", 3)}
    {E(86, -9, 8, 8, "tn-gray")}
    {E(130, -9, 8, 8, "tn-gray")}
    {E(86, -9, 3, 3, "tn-snow")}
    {E(130, -9, 3, 3, "tn-snow")}
  </>
);
const LOAD = (
  <>
    {milk(74, -54)}
    {carrot(98, -52)}
    {broc(114, -54)}
    {P("M128 -52L143 -86", undefined, "bear-bread", 12)}
    {tomato(98, -80)}
    {cheese(84, -78)}
    {egg(124, -74)}
  </>
);
const LINES = P("M-84 -130H-140M-76 -92H-170M-72 -52H-130M-60 -20H-160", undefined, "tn-blue", 5);
const RUN = G(
  G(
    <>
      {LINES}
      {G(
        <>
          {BODY}
          {G(head(SMILE, null, 4))}
          {LOAD}
          {CART}
          {arm("M32 -54Q44 -58 52 -62")}
        </>,
        undefined,
        "rotate(5)",
      )}
    </>,
    "bear-run",
  ),
  undefined,
  "translate(220 250)",
);
const STIR = G(
  <>
    {P("M88 -128L104 -70", undefined, "tn-yellow", 6)}
    {arm("M36 -54Q72 -62 92 -110")}
  </>,
  "bear-stir",
);
const CHEF = G(
  G(
    <>
      {BODY}
      {APRON}
      {arm("M-38 -54Q-58 -42 -42 -28")}
      {G(<>{head(SMILE, null, 3)}{HAT}</>, "bear-nod")}
      {STIR}
    </>,
    "bear-chef",
  ),
  undefined,
  "translate(266 250)",
);

export const BEAR_DESCRIPTION =
  "Un osito mira la nevera vacía, piensa la lista, pasa con el carrito lleno y termina cocinando con gorro de chef";

export default function BearScene({
  still = false,
  decorative = false,
  className,
}: {
  still?: boolean;
  decorative?: boolean;
  className?: string;
}) {
  return (
    <svg
      className={`${still ? "bear-still" : "bear-story"} ${className ?? ""}`}
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": BEAR_DESCRIPTION })}
      viewBox="0 0 440 258"
    >
      {P("M0 252H440", undefined, "tn-terminal-black", 4)}
      {G(
        <>
          {FRIDGE}
          {G(lemon(78, 184), "bear-lemon")}
          {FULL}
          {STOVE}
        </>,
        "bear-kitchen",
      )}
      {THINK}
      {CLOUD}
      {STEAM}
      {CHEF}
      {G(POT, "bear-kitchen")}
      {RUN}
    </svg>
  );
}

// Cara del osito para el encabezado: quieta y decorativa (el nombre de la app va al lado).
export function BearFace({ className }: { className?: string }) {
  return (
    <svg className={`bear-still ${className ?? ""}`} aria-hidden="true" viewBox="-66 -172 132 116">
      {head(SMILE)}
    </svg>
  );
}

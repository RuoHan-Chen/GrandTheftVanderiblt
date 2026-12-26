// Words for describing a storefront on Broadway. A lot is written the way you see it from the street: x runs from its left edge to the right
// in meters, y is up from the sidewalk at its door, and out is how far something stands off the wall toward you. Pure data: compile.ts turns
// walls, windows and doors into a building fit, src/world/broadwayTrim.ts draws the rest, src/world/broadwaySigns.ts the neon.
import type { Volume } from "../buildingSpecs";
import type { StreetFrame } from "./frame";

export type Side = "N" | "S";
export type Wall = "red" | "orange" | "brown" | "dark" | "gray" | "tan" | "purple" | "white" | "pink" | "cream" | "redPaint" | "black" | "slate" | "wood" | "stone" | "concrete" | "glass" | "mural" | "sky" | "tower"; // tower: curtain wall for the high-rises behind the street
export type Tone = Wall | "plum" | "ink" | "steel" | "trimWhite" | "trimCream" | "gold" | "teal" | "blue" | "navy" | "awningRed" | "maroon" | "green" | "turf" | "violet" | "rose" | "plank" | "copperRed" | "mint" | "yellow" | "roofTin" | "brass" | "orangePaint" | "deckWood" | "sage";
export type P2 = readonly [number, number];

export interface Win { x: number; y: number; w: number; h: number; arch?: number; round?: true; cols?: number; panes?: "sash" | "colonial" | "grid" | "pane" | "slim"; bar?: number; frame?: "white" | "limestone" | "iron" | "door" | "commonsRed" | "teal"; trim?: number; deep?: number }
export interface Door { x: number; w: number; h: number; name?: string; y?: number; unseen?: true; /** This far in from the wall, at the end of a notch. */ back?: number; /** Walking into it is enough, no key. */ walkIn?: true } // unseen: a way in with nothing drawn, for openings painted or modelled otherwise
export type Op =
  | { k: "box"; x: number; y: number; w: number; h: number; out: number; tone: Tone; back?: number; ground?: boolean }
  | { k: "awning"; x: number; y: number; w: number; h: number; out: number; tone: Tone; stripe?: Tone; barrel?: true }
  | { k: "arch"; x: number; y: number; w: number; band: number; out: number; tone: Tone; flat?: number }
  | { k: "poly"; pts: readonly P2[]; out: number; thick: number; tone: Tone }
  | { k: "cornice"; y: number; h: number; out: number; tone: Tone; teeth?: number; x0?: number; x1?: number }
  | { k: "deck"; open?: "right"; /* no rail on that side */ x0: number; x1: number; from: number; to: number; y: number; tone: Tone; rail?: Tone; umbrellas?: { tone: Tone; tone2?: Tone; n: number; rows?: number }; turf?: true; tables?: number }
  | { k: "gable"; x: number; y: number; w: number; h: number; depth: number; tone: Tone; back?: number; /** Its top, [along the front, back] in meters: [6, 0] is a ridge, [6, 4] a flat. */ flat?: P2 }
  | { k: "umbrella"; x: number; y: number; back: number; r: number; tone: Tone; tone2?: Tone }
  | { k: "ramp"; pts: readonly P2[]; tops: readonly number[]; deep: number; tone: Tone } // a solid with a sloping top: the height of each corner, from the floor of the lot
  | { k: "wedge"; pts: readonly P2[]; y: number; h: number; tone: Tone } // a flat-topped solid on the wall, its plan as [x, out] points
  | { k: "ridge"; x0: number; x1: number; y: number; from: number; to: number; h: number; tone: Tone } // a gable roof with its ridge along the front, from the wall back
  | { k: "tank"; x: number; y: number; back: number; r: number; h: number; tone: Tone; /** Radius at the top, for a cone. */ top?: number; /** A domed top of this height. */ dome?: number; /** Rings around it. */ bands?: number }
  | { k: "unit"; x: number; y: number; back: number; w: number; h: number; d: number; tone: Tone };

export type SignShape = "board" | "oval" | "guitar" | "boot" | "arrow" | "marquee" | "script" | "letters" | "bigG" | "pig" | "bird" | "record" | "curtain" | "pick"; // curtain: a facet of glass wall, lit at night. pick: a guitar pick
/** Lettering: west is saloon type, script handwriting in neon, slab heavy show card, tall narrow, sans plain. */
export type SignFont = "west" | "script" | "slab" | "tall" | "sans";
/** A sign: flat on the wall, or a blade standing out from it with a face each way. Lines are plain lettering in the shop's colors, no logos. */
export interface Sign {
  x: number; y: number; w: number; h: number; lines: readonly string[]; shape?: SignShape;
  blade?: number; // meters from the wall to the near edge
  font?: SignFont; fonts?: readonly SignFont[]; inks?: readonly string[]; sizes?: readonly number[]; // per line: lettering, color and share of the height
  art?: "roberts" | "robertsBoot" | "laylaFront" | "laylaWing" | "laylaBlade" | "garageMouth"
    | "stage" | "legendsSign" | "legendsMural" | "nudiesBlade" | "bettyBoots" | "rippysBlade" | "bootClock" | "bootCountry" | "redGuitar" | "recordShop" | "twelveThirty" | "oleRed"; // painted by hand in src/world/broadwaySignPieces.ts; lines still say what it reads
  flip?: true; only?: 1 | -1; // art seen from the other side is a sign of its own: flip mirrors its shapes, only draws one face of a blade (1: seen from the viewer's left)
  body?: readonly [number, number, number, number]; // the solid part of a blade behind its art: from, to, bottom, top as shares of the box, from the wall outward
  cant?: number; // a wall sign turned round its middle, degrees, positive turns its face to the viewer's right
  spin?: number; // a blade that turns on its middle: seconds for one turn
  bg: string; ink: string; tube?: string; bulbs?: true; stacked?: true; out?: number; /** Pixels per meter, less than usual for big plain lettering that would crowd the sheets. */ px?: number; neon?: number; // neon: how bright at night, 0 to 1.4
}

export interface Lot {
  /** The street it stands on, when that is not Broadway. */
  frame?: StreetFrame;
  /** Which covering of CONFIG.broadway.roofs its flat roofs have, when the photos show it. */
  cover?: number;
  id: string; name: string; side: Side; u: readonly [number, number]; /** Front wall, meters from the middle of the street. */ front?: number; depth: number;
  height: number; wall: Wall; floor?: number; /** Solid walls with no automatic window bays, for small blank utility structures. */ solidWall?: Volume["solidWall"];
  /** Extra blocks behind the front one: x range, how far back they start and end, and their top. */
  blocks?: readonly { x: readonly [number, number]; back: readonly [number, number]; y0?: number; top: number; wall: Wall; roof?: "flat" | "gable" | "shed"; }[];
  /** A piece cut out of the front of the ground floor, under the floors above: from where to where, how far back, how high. */
  notch?: { x: readonly [number, number]; back: number; h: number };
  /** The same kind of opening cut in from the back wall, for open parking bays. */
  backNotch?: { x: readonly [number, number]; back: number; h: number };
  frontDepth?: number; // where the front block ends when a taller or lower one follows
  windows: readonly Win[]; doors: readonly Door[]; ops: readonly Op[]; signs: readonly Sign[];
  /** The other street wall of a corner lot: windows on the left or right side. x there runs from the front corner back. */
  flank?: { at: "left" | "right"; windows: readonly Win[]; doors?: readonly Door[]; ops?: readonly Op[]; signs?: readonly Sign[] };
  note?: string;
  /** Doors and windows on walls the front and flank do not cover, by street position. face: E the river, W uphill, N and S across the street. y from the front sidewalk. */
  extra?: { windows?: readonly (Win & { u: number; at: number; face: "N" | "S" | "E" | "W" })[]; doors?: readonly (Door & { u: number; at: number; face: "N" | "S" | "E" | "W" })[] };
  outline?: readonly (readonly [number, number])[]; // its ground in street coordinates, when the blocks do not say it
  closed?: true; // dark at night
  follow?: true; // a long front on a slope: what stands on the sidewalk follows it down
}

export const width = (l: Pick<Lot, "u">): number => l.u[1] - l.u[0];
/** n windows spread evenly over [a, b]. */
export const row = (a: number, b: number, n: number, y: number, w: number, h: number, more: Partial<Win> = {}): Win[] =>
  Array.from({ length: n }, (_, i): Win => ({ x: +(a + ((i + 0.5) * (b - a)) / n).toFixed(2), y, w, h, ...more }));
export const box = (x: number, y: number, w: number, h: number, out: number, tone: Tone, back = 0): Op => ({ k: "box", x, y, w, h, out, tone, back });
export const awning = (x: number, y: number, w: number, tone: Tone, out = 1.2, h = 0.9, stripe?: Tone): Op => ({ k: "awning", x, y, w, h, out, tone, ...(stripe ? { stripe } : {}) });
export const cornice = (y: number, tone: Tone, h = 0.5, out = 0.35, teeth = 0, x0?: number, x1?: number): Op => ({ k: "cornice", y, h, out, tone, teeth, ...(x0 === undefined ? {} : { x0 }), ...(x1 === undefined ? {} : { x1 }) });
/** Hoods over a row of windows: round for arched ones, stepped flat ones otherwise. */
export const hoods = (wins: readonly Win[], tone: Tone, band = 0.22, out = 0.14): Op[] => wins.map((w): Op => w.round
  ? { k: "arch", x: w.x, y: w.y + w.h - (w.arch ?? w.w / 2), w: w.w + band, band, out, tone }
  : box(w.x, w.y + w.h, w.w + band * 2, band, out, tone));
export const sills = (wins: readonly Win[], tone: Tone, h = 0.14, out = 0.16): Op[] => wins.map((w) => box(w.x, w.y - h, w.w + 0.3, h, out, tone));

/** A timber or iron shop front: base, glass bays between posts, a beam above. Doors take the place of the glass where they stand. */
export function shopfront(W: number, h: number, tone: Tone, bays: number, doors: readonly Door[], o: { x0?: number; x1?: number; base?: number; beam?: number; frame?: Win["frame"]; cols?: number; out?: number; transom?: number; beamTone?: Tone } = {}): { windows: Win[]; ops: Op[] } {
  const x0 = o.x0 ?? 0, x1 = o.x1 ?? W, base = o.base ?? 0.6, beam = o.beam ?? 0.55, out = o.out ?? 0.12, pitch = (x1 - x0) / bays, windows: Win[] = [], ops: Op[] = [];
  ops.push(box((x0 + x1) / 2, h - beam, x1 - x0, beam, out + 0.06, o.beamTone ?? tone));
  for (let i = 0; i <= bays; i++) ops.push(box(x0 + i * pitch + (i === 0 ? 0.13 : i === bays ? -0.13 : 0), 0, 0.26, h - beam, out, tone));
  for (let i = 0; i < bays; i++) {
    const a = x0 + i * pitch + 0.18, b = x0 + (i + 1) * pitch - 0.18, here = doors.filter((d) => (d.y ?? 0) < 1 && d.x > a - 0.2 && d.x < b + 0.2);
    const cuts = here.map((d): P2 => [d.x - d.w / 2 - 0.16, d.x + d.w / 2 + 0.16]).sort((p, q) => p[0] - q[0]);
    let from = a;
    for (const [c, d] of [...cuts, [b, b] as P2]) {
      if (c - from > 0.5) {
        ops.push(box((from + c) / 2, 0, c - from, base, out - 0.03, tone));
        windows.push({ x: +((from + c) / 2).toFixed(2), y: base + 0.04, w: +(c - from - 0.04).toFixed(2), h: +(h - beam - base - 0.1).toFixed(2), cols: Math.max(1, Math.round((c - from) / (o.cols ?? 1.3))), panes: "pane", frame: o.frame ?? "iron", trim: 0.07, ...(o.transom ? { bar: o.transom } : {}) });
      }
      from = d;
    }
    for (const d of here) if (h - beam - d.h > 0.35) windows.push({ x: d.x, y: +(d.h + 0.16).toFixed(2), w: +(d.w + 0.1).toFixed(2), h: +(h - beam - d.h - 0.22).toFixed(2), cols: 1, panes: "pane", frame: o.frame ?? "iron", trim: 0.06 });
  }
  return { windows, ops };
}
/** A painted blade whose picture has a front and a back: the same sign twice, one for each side of the street, the second mirrored. */
export const bothWays = (sign: Sign): Sign[] => ([1, -1] as const).map((only) => ({ ...sign, only, ...(only === 1 ? { flip: true as const } : {}) }));

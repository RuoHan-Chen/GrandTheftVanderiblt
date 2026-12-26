// Which pieces of a building still stand when some are gone. Weight runs down through what a piece rests on, or sideways through a neighbor it is
// bonded to, and every meter it has to travel sideways is strain. A piece whose strain grows by more than its material takes lets go.
// What a piece hands down is also weighed: a post that has to take over from its neighbors is crushed when it is too much, and a part whose middle
// hangs out past the feet it still has tips over. Pure: no engine imports. Boxes are axis aligned, meters, y up.
export interface Block { x: number; y: number; z: number; hx: number; hy: number; hz: number; /** How much more sideways travel it takes before it lets go. */ slack: number; /** Whether others may rest on it or hold on to it. */ carries: boolean; /** Kilograms. */ mass?: number; /** Times the weight it carries in a whole building that it can take. */ strong?: number; bonds: boolean }
interface Contact { n: number; a: number; b: number; /** b rests on a; otherwise the two are bonded side by side. */ rests: boolean; x: number; z: number; hx: number; hz: number }
/** feet: what each piece rests on. sides: what it is bonded to. gives: the contacts it can pass weight to. */
export interface SupportGraph { blocks: readonly Block[]; feet: readonly (readonly Contact[])[]; sides: readonly (readonly Contact[])[]; gives: readonly (readonly Contact[])[]; contacts: number; upward: readonly number[]; downward: readonly number[]; grounded: readonly boolean[]; rest: Float32Array; /** The most each piece can carry, kg. */ bears: Float64Array }

const GAP = 0.06, FACE = 0.03, TOGETHER = 0.6, SPARE = 3;

export function supportGraph(blocks: readonly Block[]): SupportGraph {
  const feet: Contact[][] = blocks.map(() => []), sides: Contact[][] = blocks.map(() => []), gives: Contact[][] = blocks.map(() => []), grounded = blocks.map((b) => b.y - b.hy < GAP), order = blocks.map((_, i) => i).sort((i, j) => blocks[i]!.x - blocks[i]!.hx - (blocks[j]!.x - blocks[j]!.hx));
  let contacts = 0;
  for (let p = 0; p < order.length; p++) for (let q = p + 1; q < order.length; q++) {
    const i = order[p]!, j = order[q]!, A = blocks[i]!, B = blocks[j]!;
    if (B.x - B.hx > A.x + A.hx + GAP) break;
    const span = (k: "x" | "y" | "z", h: "hx" | "hy" | "hz"): [number, number] => { const lo = Math.max(A[k] - A[h], B[k] - B[h]), hi = Math.min(A[k] + A[h], B[k] + B[h]); return [(lo + hi) / 2, (hi - lo) / 2]; };
    const [cx, ox] = span("x", "hx"), [, oy] = span("y", "hy"), [cz, oz] = span("z", "hz");
    if (oy * 2 < -GAP || oz * 2 < -GAP || ox * 2 < -GAP) continue;
    let c: Contact | null = null;
    if (Math.abs(oy) * 2 <= GAP && ox > FACE && oz > FACE) { const up = B.y > A.y; if ((up ? A : B).carries) c = { n: contacts++, a: up ? i : j, b: up ? j : i, rests: true, x: cx, z: cz, hx: ox, hz: oz }; }
    else if (A.bonds && B.bonds && oy > FACE && (ox > FACE || oz > FACE)) c = { n: contacts++, a: i, b: j, rests: false, x: cx, z: cz, hx: Math.max(0, ox), hz: Math.max(0, oz) };
    if (c?.rests) { feet[c.b]!.push(c); gives[c.a]!.push(c); }
    else if (c) for (const k of [i, j]) { sides[k]!.push(c); if (blocks[k]!.carries) gives[k]!.push(c); }
  }
  const upward = blocks.map((_, i) => i).sort((i, j) => blocks[i]!.y - blocks[j]!.y), g: SupportGraph = { blocks, feet, sides, gives, contacts, upward, downward: [...upward].reverse(), grounded, rest: new Float32Array(blocks.length), bears: new Float64Array(blocks.length) };
  const whole = solve(g, () => true), carried = loads(g, () => true, whole);
  return { ...g, rest: whole.out, bears: carried.map((w, i) => Math.max(w, (blocks[i]!.mass ?? 0) * SPARE) * (blocks[i]!.strong ?? Infinity)) };
}

/** Meters of sideways travel from each piece's middle to the ground through what still stands. Infinity: nothing holds it. */
export const strain = (g: SupportGraph, stands: (i: number) => boolean): Float32Array => solve(g, stands).out;
interface Solved { out: Float32Array; /** The same, by the time weight has reached each contact. */ arrive: Float64Array }
function solve(g: SupportGraph, stands: (i: number) => boolean): Solved {
  const n = g.blocks.length, out = new Float32Array(n).fill(Infinity), arrive = new Float64Array(g.contacts).fill(Infinity), up = new Uint8Array(n);
  for (let i = 0; i < n; i++) up[i] = stands(i) ? 1 : 0;
  /** Cheapest way from the ground to the point (x, z) of piece i, going in by any contact but `skip`. */
  const reach = (i: number, x: number, z: number, skip: number): number => {
    if (g.grounded[i]) return 0;
    const feet = g.feet[i]!, sides = g.sides[i]!; let low = Infinity, best = Infinity;
    for (let k = 0; k < feet.length; k++) { const c = feet[k]!; if (c.n !== skip && arrive[c.n]! < low) low = arrive[c.n]!; }
    if (low < Infinity) { // between two feet costs nothing, past them does
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let k = 0; k < feet.length; k++) { const c = feet[k]!; if (c.n === skip || arrive[c.n]! > low + TOGETHER) continue; if (c.x - c.hx < x0) x0 = c.x - c.hx; if (c.x + c.hx > x1) x1 = c.x + c.hx; if (c.z - c.hz < z0) z0 = c.z - c.hz; if (c.z + c.hz > z1) z1 = c.z + c.hz; }
      best = low + Math.hypot(x < x0 ? x0 - x : x > x1 ? x - x1 : 0, z < z0 ? z0 - z : z > z1 ? z - z1 : 0);
    }
    for (let k = 0; k < sides.length; k++) { const c = sides[k]!; if (c.n === skip || arrive[c.n]! >= best) continue; const v = arrive[c.n]! + Math.hypot(x - c.x, z - c.z); if (v < best) best = v; }
    return best;
  };
  for (let pass = 0, moved = true; moved && pass < 24; pass++) {
    moved = false;
    for (const i of pass % 2 ? g.downward : g.upward) {
      if (!up[i]) continue;
      for (const c of g.gives[i]!) { const v = reach(i, c.x, c.z, c.n); if (v < arrive[c.n]! - 1e-3) { arrive[c.n] = v; moved = true; } }
    }
  }
  for (let i = 0; i < n; i++) if (up[i]) out[i] = reach(i, g.blocks[i]!.x, g.blocks[i]!.z, -1);
  return { out, arrive };
}

/** The standing pieces that can no longer hold, the least strained first. */
export function failing(g: SupportGraph, stands: (i: number) => boolean, now: Float32Array = strain(g, stands)): number[] {
  return g.blocks.map((_, i) => i).filter((i) => stands(i) && now[i]! > g.rest[i]! + g.blocks[i]!.slack).sort((i, j) => g.blocks[i]!.y - g.blocks[j]!.y);
}

/** Kilograms that go through each standing piece, its own included: down through its feet, more through the nearer ones, or sideways to the neighbor that holds it. */
export function loads(g: SupportGraph, stands: (i: number) => boolean, { out, arrive }: Solved = solve(g, stands)): Float64Array {
  const n = g.blocks.length, to: { i: number; share: number }[][] = g.blocks.map(() => []), waits = new Int32Array(n), load = new Float64Array(n), at = (c: Contact, x: number, z: number): number => Math.hypot(Math.max(0, Math.abs(x - c.x) - c.hx), Math.max(0, Math.abs(z - c.z) - c.hz));
  for (let i = 0; i < n; i++) {
    if (!stands(i)) continue;
    const b = g.blocks[i]!; load[i] = b.mass ?? 0;
    if (g.grounded[i] || out[i] === Infinity) continue;
    const feet = g.feet[i]!.filter((c) => arrive[c.n]! < Infinity), low = Math.min(Infinity, ...feet.map((c) => arrive[c.n]!)), good = feet.filter((c) => arrive[c.n]! <= low + TOGETHER);
    let side: Contact | null = null, cost = Infinity; for (const c of g.sides[i]!) { const v = arrive[c.n]! + Math.hypot(b.x - c.x, b.z - c.z); if (v < cost && stands(c.a === i ? c.b : c.a)) { cost = v; side = c; } }
    if (good.length && low <= cost) { const w = good.map((c) => 1 / (0.4 + at(c, b.x, b.z))), sum = w.reduce((a, v) => a + v, 0); good.forEach((c, k) => to[i]!.push({ i: c.a, share: w[k]! / sum })); }
    else if (side) to[i]!.push({ i: side.a === i ? side.b : side.a, share: 1 });
    for (const t of to[i]!) waits[t.i]!++;
  }
  // from the top down, each once everything on it is known; what goes in a ring is left out
  const ready = g.downward.filter((i) => stands(i) && !waits[i]);
  for (let k = 0; k < ready.length; k++) for (const t of to[ready[k]!]!) { load[t.i]! += load[ready[k]!]! * t.share; if (!--waits[t.i]!) ready.push(t.i); }
  return load;
}
/** The standing pieces that carry more than they can take, health (0 to 1) left in them counted in. */
export const crushed = (g: SupportGraph, stands: (i: number) => boolean, health: (i: number) => number = () => 1): number[] => {
  const load = loads(g, stands); return g.blocks.map((_, i) => i).filter((i) => stands(i) && load[i]! > g.bears[i]! * health(i));
};

export interface Tip { pieces: number[]; /** Where it turns over, and which way. */ x: number; z: number; dx: number; dz: number }
/** The parts that stand on feet they lean out past. */
export function tipping(g: SupportGraph, stands: (i: number) => boolean): Tip[] {
  const n = g.blocks.length, seen = new Uint8Array(n), out: Tip[] = [], near: number[][] = g.blocks.map(() => []);
  g.blocks.forEach((_, i) => { if (stands(i)) for (const c of [...g.feet[i]!, ...g.sides[i]!]) { const j = c.a === i ? c.b : c.a; if (stands(j)) { near[i]!.push(j); near[j]!.push(i); } } });
  for (let s = 0; s < n; s++) {
    if (seen[s] || !stands(s)) continue;
    const pieces = [s]; seen[s] = 1; for (let k = 0; k < pieces.length; k++) for (const j of near[pieces[k]!]!) if (!seen[j]) { seen[j] = 1; pieces.push(j); }
    const feet = pieces.filter((i) => g.grounded[i]).map((i) => g.blocks[i]!); if (!feet.length || pieces.length < 4) continue;
    let m = 0, x = 0, z = 0; for (const i of pieces) { const b = g.blocks[i]!, w = b.mass ?? 1; m += w; x += b.x * w; z += b.z * w; } x /= m; z /= m;
    const ring = hull(feet.flatMap((b): P[] => [[b.x - b.hx, b.z - b.hz], [b.x + b.hx, b.z - b.hz], [b.x + b.hx, b.z + b.hz], [b.x - b.hx, b.z + b.hz]]));
    let far = 0, px = 0, pz = 0, dx = 0, dz = 0; // how far outside its worst edge
    ring.forEach((a, k) => { const b = ring[(k + 1) % ring.length]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, d = (x - a[0]) * nx + (z - a[1]) * nz; if (d > far) { far = d; dx = nx; dz = nz; px = x - nx * d; pz = z - nz * d; } });
    if (far > 0.05) out.push({ pieces, x: px, z: pz, dx, dz });
  }
  return out;
}
type P = readonly [number, number];
/** Corners round a cloud of points, counterclockwise. */
function hull(points: readonly P[]): P[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o: P, a: P, b: P): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: readonly P[]): P[] => { const h: P[] = []; for (const q of list) { while (h.length > 1 && turn(h.at(-2)!, h.at(-1)!, q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half([...p].reverse())];
}

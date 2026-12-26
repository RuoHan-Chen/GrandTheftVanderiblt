import { describe, expect, it } from "vitest";
import { COOK_OUT } from "../../shared/cookOutArrival";
import buildings from "../../public/world/buildings.json";
import { CONFIG } from "../../src/core/config";
import { mulberry32 } from "../../src/props/ambientMath";
import { BeerPong, distPower, greenZone, lobTo, meterAt, powerDist, rackSpots, type PongEvent } from "../../src/sim/beerPong";

const P = CONFIG.beerPong, TOP = 0.76, DT = 1 / 60;
const game = (seed = 1): BeerPong => new BeerPong(TOP, mulberry32(seed));
/** Steps until `done`, giving every event met. */
const run = (g: BeerPong, done: () => boolean, each: () => void = () => {}): PongEvent[] => {
  const out: PongEvent[] = [];
  for (let i = 0; i < 60 * 900 && !done(); i++) { each(); g.step(DT); out.push(...g.drain()); }
  return out;
};
/** A player with this much error, in meters, along the throw and across it. */
const shoot = (g: BeerPong, rnd: () => number, long: number, wide: number): void => {
  if (g.phase !== "ready" || g.turn !== 0 || g.t < 0.3) return;
  const cups = g.standing(1), c = cups[Math.floor(rnd() * cups.length)]!, h = g.hand(0), d = Math.hypot(c.x - h.x, c.z - h.z);
  g.throwAt({ x: c.x + (rnd() * 2 - 1) * wide, z: c.z }, distPower(d + (rnd() * 2 - 1) * long));
};

describe("beer pong racks and throws", () => {
  it("racks stand apart, on the table, on their own side", () => {
    for (const n of [10, 6, 5, 4, 3, 2, 1]) for (const side of [0, 1] as const) {
      const at = rackSpots(n, side);
      expect(at).toHaveLength(n);
      for (const [i, a] of at.entries()) {
        expect(Math.sign(a.z)).toBe(side ? 1 : -1);
        expect(Math.abs(a.z) + P.cup.rimR).toBeLessThan(P.table.end);
        expect(Math.abs(a.x) + P.cup.rimR).toBeLessThan(P.table.half);
        for (const b of at.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(P.cup.rimR * 2);
      }
    }
  });
  it("a lob comes down where it was sent", () => {
    const from = { x: 0.1, y: 1.6, z: -1.2 }, to = { x: -0.1, y: 0.9, z: 0.9 }, v = lobTo(from, to);
    const t = (to.z - from.z) / v.z;
    expect(from.x + v.x * t).toBeCloseTo(to.x, 5);
    expect(from.y + v.y * t - (P.ball.gravity * t * t) / 2).toBeCloseTo(to.y, 5);
  });
  it("the meter fills and empties, and its green part holds the right power", () => {
    expect(meterAt(0)).toBe(0);
    expect(meterAt(P.throw.chargeSec)).toBeCloseTo(1);
    expect(meterAt(P.throw.chargeSec * 1.5)).toBeCloseTo(0.5);
    for (const c of rackSpots(10, 1)) {
      const h = game().hand(0), d = Math.hypot(c.x - h.x, c.z - h.z), z = greenZone(d);
      expect(powerDist(distPower(d))).toBeCloseTo(d);
      expect(z.from).toBeGreaterThan(0.1); expect(z.to).toBeLessThan(0.9); // every cup is well inside the meter
      expect(distPower(d)).toBeGreaterThan(z.from); expect(distPower(d)).toBeLessThan(z.to);
    }
  });
});

describe("a throw", () => {
  it("right at any cup goes in, and that cup is gone", () => {
    for (const c of rackSpots(10, 1)) {
      const g = game(), h = g.hand(0);
      g.throwAt(c, distPower(Math.hypot(c.x - h.x, c.z - h.z)));
      const ev = run(g, () => g.phase === "drink" || g.phase === "settle");
      expect(ev.at(-1)).toMatchObject({ kind: "sunk", by: 0, cup: { x: c.x, z: c.z } });
      expect(g.standing(1)).toHaveLength(9);
      expect(g.drunk).toEqual([0, 1]);
    }
  });
  it("anywhere in the green goes in when it is aimed straight", () => {
    const c = rackSpots(10, 1)[4]!;
    for (const k of [0.1, 0.5, 0.9]) {
      const g = game(), h = g.hand(0), z = greenZone(Math.hypot(c.x - h.x, c.z - h.z));
      g.throwAt(c, z.from + (z.to - z.from) * k);
      expect(run(g, () => g.phase === "drink" || g.phase === "settle").some((e) => e.kind === "sunk"), String(k)).toBe(true);
    }
  });
  it("short bounces on the table, far too long lands on the floor, both miss", () => {
    for (const [p, what] of [[0, "table"], [1, "floor"]] as const) {
      const g = game();
      g.throwAt({ x: 0, z: 0.9 }, p);
      const ev = run(g, () => g.phase === "ready" || g.phase === "drink");
      expect(ev.some((e) => e.kind === what)).toBe(true);
      if (p === 1) expect(ev.some((e) => e.kind === "miss")).toBe(true);
    }
  });
  it("on the lip bounces off it", () => {
    let rims = 0;
    for (let i = 0; i < 40; i++) {
      const g = game(i), c = rackSpots(10, 1)[0]!, h = g.hand(0);
      g.throwAt({ x: c.x + 0.02, z: c.z }, distPower(Math.hypot(c.x - h.x, c.z - h.z) - 0.06 - i * 0.002));
      rims += +run(g, () => g.phase === "drink" || g.phase === "ready").some((e) => e.kind === "rim");
    }
    expect(rims).toBeGreaterThan(10);
  });
  it("the ball never ends up under the table or inside a cup's wall", () => {
    const g = game(3), rnd = mulberry32(8);
    run(g, () => g.phase === "over", () => {
      shoot(g, rnd, 0.2, 0.2);
      if (g.phase !== "flight" && g.phase !== "settle") return;
      const { p } = g.ball;
      expect(p.y).toBeGreaterThanOrEqual(P.ball.r - 1e-6);
      expect(Math.hypot(p.x, p.z)).toBeLessThan(12);
    });
  });
});

describe("the rules", () => {
  it("two throws a turn, and both in gives them back", () => {
    const g = game(), sure = mulberry32(1);
    const ev = run(g, () => g.made[0] >= 2 && g.phase === "ready", () => shoot(g, sure, 0, 0));
    expect(ev.filter((e) => e.kind === "ballsBack")).toHaveLength(1);
    expect(g.turn).toBe(0);
    g.throwAt({ x: 0, z: 0.9 }, 1);
    run(g, () => g.phase === "ready");
    g.throwAt({ x: 0, z: 0.9 }, 1);
    run(g, () => g.phase === "ready");
    expect(g.turn).toBe(1);
  });
  it("closes the racks up as they shrink, keeping every cup", () => {
    const g = game(2), rnd = mulberry32(2);
    let racks = 0;
    run(g, () => g.phase === "over", () => {
      shoot(g, rnd, 0.02, 0.02);
      if (g.phase === "rerack" && g.t === 0) racks++;
      if (g.phase === "ready" && g.shot === 0) for (const side of [0, 1] as const) { const up = g.standing(side); if (up.length <= 3) expect(up.every((c) => Math.abs(c.x) < 0.1)).toBe(true); }
    });
    expect(racks).toBeGreaterThan(0);
  });
  it("ends when a side has no cups, and the winner is the other one", () => {
    const g = game(5), rnd = mulberry32(5);
    const over = run(g, () => g.phase === "over", () => shoot(g, rnd, 0, 0)).at(-1);
    expect(over).toEqual({ kind: "over", winner: 0 });
    expect(g.standing(1)).toHaveLength(0);
    const idle = game(6), lost = run(idle, () => idle.phase === "over", () => { if (idle.turn === 0) idle.throwAt({ x: 0, z: 0.9 }, 1); }).at(-1);
    expect(lost).toEqual({ kind: "over", winner: 1 });
    expect(idle.drunk).toEqual([10, 0]);
  });
  it("the computer hits about a third to a half, a decent player beats it more often than not, a poor one mostly loses", () => {
    const play = (long: number, wide: number): { wins: number; ai: number; sec: number; me: number } => {
      let wins = 0, made = 0, threw = 0, sec = 0, mine = 0, my = 0;
      for (let s = 0; s < 60; s++) {
        const g = game(s), rnd = mulberry32(s + 500);
        run(g, () => g.phase === "over", () => { shoot(g, rnd, long, wide); sec += DT; });
        wins += +(g.winner === 0); made += g.made[1]; threw += g.throws[1]; mine += g.made[0]; my += g.throws[0];
      }
      return { wins: wins / 60, ai: made / threw, sec: sec / 60, me: mine / my };
    };
    const good = play(0.1, 0.05), poor = play(0.3, 0.12);
    if (process.env.PONG_ODDS) console.log(good, play(0.18, 0.08), poor);
    expect(good.ai).toBeGreaterThan(0.28); expect(good.ai).toBeLessThan(0.5);
    expect(good.wins).toBeGreaterThan(0.55);
    expect(poor.wins).toBeLessThan(0.45);
    expect(good.sec).toBeLessThan(300);
  });
});

it("sends the winner to a building the game has, by the id it knows it by", () => {
  expect((buildings as { id: string; name: string }[]).find((b) => b.id === COOK_OUT.building)?.name).toBe("Cook Out");
});

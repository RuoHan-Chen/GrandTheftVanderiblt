import { describe, expect, it } from "vitest";
import { COOK_OUT } from "../../shared/cookOutArrival";
import { COOK_OUT_INTERIOR } from "../../shared/interiors/cookOut";
import { CONFIG } from "../../src/core/config";
import { fallAt, lidsAt, PassOut, type PassOutHost } from "../../src/systems/passOut";
import { buildPlanInterior } from "../../src/world/planInterior";

const P = CONFIG.beerPong.passOut;

function run(calm: boolean, over: Partial<PassOutHost> = {}, sec = 30) {
  const seen: { shut: number; fall: number }[] = [], log: string[] = [];
  let away = 0;
  const p = new PassOut({
    show: (shut, fall) => { seen.push({ shut, fall }); }, doze: (on) => { log.push(on ? "doze" : "up"); }, go: () => { log.push(`go ${seen.at(-1)!.shut}`); away = 90; },
    moving: () => away-- > 0, settle: () => { log.push("settle"); return true; }, wake: () => { log.push("wake"); }, ...over,
  });
  p.start(calm);
  for (let i = 0; i < sec * 60 && p.busy; i++) p.update(1 / 60);
  return { p, seen, log };
}
/** Times the eyes go from more than half open to shut. */
const closes = (seen: { shut: number }[]): number => { let open = true, n = 0; for (const { shut } of seen) { if (shut > 0.98 && open) { n++; open = false; } else if (shut < 0.5) open = true; } return n; };

describe("passing out", () => {
  it("eases the lids from one move to the next and stays at the last", () => {
    const moves = [[1, 1], [2, 0.2]] as const;
    expect([0, 0.5, 1, 2, 3, 9].map((t) => lidsAt(moves, t, 0))).toEqual([0, 0.5, 1, 0.6, 0.2, 0.2]);
  });

  it("blinks twice, falls, shuts, moves behind shut eyes, then blinks awake", () => {
    const { p, seen, log } = run(false), fell = seen.findIndex((s) => s.fall > 0), land = seen.findIndex((s) => s.fall >= 1);
    expect(log).toEqual(["doze", "go 1", "settle", "wake", "up"]);
    expect(closes(seen.slice(0, fell))).toBe(2);
    expect(land).toBeGreaterThan(fell);
    expect(Math.max(...seen.slice(fell + 5, land).map((s) => s.shut))).toBeLessThan(0.5); // the fall is seen
    expect(closes(seen)).toBe(4); // two, the shut one, and one more on waking
    expect(seen.at(-1)).toEqual({ shut: 0, fall: 0 });
    expect(p.busy).toBe(false);
  });

  it("only fades when motion is reduced, and still falls", () => {
    const { seen } = run(true);
    expect(closes(seen)).toBe(1);
    expect(seen.some((s) => s.fall >= 1)).toBe(true);
  });

  it("always opens the eyes again: the trip fails, no seat turns up, or the player leaves", () => {
    for (const bad of [{ go: () => { throw new Error("no way there"); }, moving: () => false }, { settle: () => false }]) {
      const { p, seen, log } = run(false, bad);
      expect(p.busy).toBe(false);
      expect(log.at(-1)).toBe("up");
      expect(seen.at(-1)!.shut).toBe(0);
    }
    const { p, seen, log } = run(false, {}, 3);
    expect(p.busy).toBe(true);
    p.cancel();
    expect([p.busy, seen.at(-1), log.at(-1)]).toEqual([false, { shut: 0, fall: 0 }, "up"]);
  });

  it("tips slowly and lands fast", () => {
    expect([fallAt(-1), fallAt(P.fallSec), fallAt(9)]).toEqual([0, 1, 1]);
    expect(fallAt(P.fallSec / 2)).toBeLessThan(0.3);
  });

  it("wakes up in seats the dining room has, each beside its place in the aisle", () => {
    const { seats = [] } = buildPlanInterior(COOK_OUT_INTERIOR) as { seats?: readonly { x: number; z: number }[] };
    for (const { seat, stand } of COOK_OUT.seats) {
      expect(seats.some((s) => Math.hypot(s.x - seat.x, s.z - seat.z) < 0.05)).toBe(true);
      expect(Math.hypot(seat.x - stand.x, seat.z - stand.z)).toBeLessThan(CONFIG.furniture.reach);
    }
  });
});

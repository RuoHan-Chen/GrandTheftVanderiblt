// npx tsx tests/e2e/chaffinWalk.ts
// Walks the real player (keyboard, collisions, terrain) up and down every flight and the ramp of Chaffin Place, and up to each of its doors.
import assert from "node:assert/strict";
import { CHAFFIN_FITS } from "../../shared/chaffinFit";
import { CHAFFIN_FLIGHTS, CHAFFIN_GRID } from "../../shared/chaffinSite";
import type { Stair } from "../../shared/buildingSpecs";
import { gridPoint, toGrid } from "../../shared/grid";
import type { Walker } from "../../src/player/walker";
import { openGame } from "./openGame";

type Hooks = { walker: Pick<Walker, "placeAt" | "body"> & { yaw: number }; heightAt(x: number, z: number): number };
type P = [number, number];
const routes: { name: string; from: P; to: P }[] = [];
for (const [name, s] of Object.entries(CHAFFIN_FLIGHTS as Record<string, Stair>)) {
  const grid = CHAFFIN_GRID + (s.axis === "w" ? 90 : 0) + (s.turn ?? 0), [u, w] = toGrid(grid, ...gridPoint(CHAFFIN_GRID, s.u, s.w));
  const foot = gridPoint(grid, u + s.landing! + s.tread! * (s.risers! - 1) + 1.2, w), head = gridPoint(grid, u - 0.4, w);
  routes.push({ name: `${name} up`, from: foot, to: head }, { name: `${name} down`, from: head, to: foot });
}
routes.push({ name: "ramp up", from: gridPoint(CHAFFIN_GRID, -808.5, -174.45), to: gridPoint(CHAFFIN_GRID, -815, -174.45) }, { name: "ramp down", from: gridPoint(CHAFFIN_GRID, -815, -174.45), to: gridPoint(CHAFFIN_GRID, -808.5, -174.45) });
for (const [id, m] of Object.entries(CHAFFIN_FITS)) {
  const d = m!.doors![0]!, at = (out: number): P => d.axis === "w" ? gridPoint(m!.grid, d.u, d.w - out) : gridPoint(m!.grid, d.u - out, d.w);
  routes.push({ name: `door of ${id}`, from: at(3.4), to: at(0.9) });
}

const { page, close, errors } = await openGame(undefined, { port: Number(process.env.FIT_PORT ?? 5199), width: 960, height: 540, args: [] });
const failures: string[] = [];
try {
  for (const { name, from, to } of routes) {
    const yaw = Math.atan2(to[0] - from[0], to[1] - from[1]);
    await page.evaluate(({ from, yaw }) => { const { walker, heightAt } = window as unknown as Hooks; walker.placeAt(from[0]!, heightAt(from[0]!, from[1]!) + 0.4, from[1]!, yaw); }, { from, yaw });
    await page.waitForTimeout(700);
    await page.keyboard.down("w");
    let left = Infinity, best = Infinity, still = 0, y = 0, jump = 0, last: number | undefined;
    while (left > 0.5 && still < 25) { // a second and a half without progress is a wall
      const at = await page.evaluate(() => { const { walker } = window as unknown as Hooks, p = walker.body.position; return { x: p.x, z: p.z, y: p.y - walker.body.ellipsoid.y }; });
      left = Math.hypot(at.x - to[0], at.z - to[1]);
      if (left < best - 0.1) { best = left; still = 0; } else still++;
      if (last !== undefined) jump = Math.max(jump, Math.abs(at.y - last));
      last = y = at.y;
      await page.evaluate((yaw) => { (window as unknown as Hooks).walker.yaw = yaw; }, Math.atan2(to[0] - at.x, to[1] - at.z));
      await page.waitForTimeout(60);
    }
    await page.keyboard.up("w");
    const ok = left <= 0.5;
    if (!ok) failures.push(name);
    console.log(`${ok ? "ok  " : "FAIL"} ${name}: ends at height ${y.toFixed(2)}, ${left.toFixed(2)} m short, biggest step ${jump.toFixed(2)} m`);
  }
  assert.deepEqual(failures, []);
  assert.deepEqual(errors, []);
} finally {
  await close();
}

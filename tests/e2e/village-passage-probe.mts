import { chromium } from "playwright-core";
import { createServer } from "vite";
import { gridPoint, toGrid } from "../../shared/grid";

const PORT = 5198;
const GRID = 7.1;
const U = -918;
const BASE_Y = 5.9391704080820045;
const floorAtW = (w: number) => BASE_Y + 1.573 + (2.241 - 1.573) * (w - 342) / 35;
const point = (w: number) => gridPoint(GRID, U, w);
const [sx, sz] = point(336);
const [ex, ez] = point(386);
const yaw = Math.atan2(ex - sx, ez - sz);

const server = await createServer({ server: { port: PORT, strictPort: true, hmr: false }, logLevel: "warn" });
await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let ok = false;
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript("window.__name = (f) => f;");
  await page.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = async () => {}; });
  await page.routeWebSocket("**/ws?room=lobby", (ws) => ws.close());
  await page.route("**/status?room=lobby", (route) => route.fulfill({ status: 429, json: { error: "quota" }, headers: { "access-control-allow-origin": "*" } }));
  await page.goto(`http://localhost:${PORT}/?mp=ws://localhost:${PORT}/ws`);
  await page.waitForFunction(() => {
    const g = (window as unknown as { game?: { scene: { meshes: { getTotalVertices(): number }[] } } }).game;
    return !!g && g.scene.meshes.some((m) => m.getTotalVertices() > 1000);
  }, undefined, { timeout: 60_000 });
  await page.getByRole("button", { name: "PLAY", exact: true }).click({ timeout: 480_000 });
  await page.getByLabel("CHOOSE A NAME").fill("Probe");
  await page.getByRole("button", { name: "PLAY", exact: true }).click();
  await page.locator(".u-screen").waitFor({ state: "hidden" });
  await page.evaluate(({ sx, sz, yaw }) => {
    const w = window as unknown as { walker: { placeAt(x: number, y: number, z: number, yaw: number): void }; heightAt?: (x: number, z: number) => number };
    w.walker.placeAt(sx, (w.heightAt?.(sx, sz) ?? 0) + 0.08, sz, yaw);
  }, { sx, sz, yaw });
  await page.waitForTimeout(3500);
  await page.evaluate(() => { window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW" })); window.dispatchEvent(new KeyboardEvent("keydown", { code: "ShiftLeft" })); });
  const samples: { t: number; u: number; w: number; y: number; err?: number }[] = [];
  for (let step = 0; step <= 110; step++) {
    if (step) await page.waitForTimeout(500);
    const p = await page.evaluate(() => {
      const walker = (window as unknown as { walker: { body: { position: { x: number; y: number; z: number } } } }).walker;
      return { x: walker.body.position.x, y: walker.body.position.y - 0.9, z: walker.body.position.z };
    });
    const [u, w] = toGrid(GRID, p.x, p.z);
    const sample: { t: number; u: number; w: number; y: number; err?: number } = { t: step / 2, u, w, y: p.y };
    if (w >= 342 && w <= 377) sample.err = p.y - floorAtW(w);
    samples.push(sample);
  }
  await page.evaluate(() => { window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyW" })); window.dispatchEvent(new KeyboardEvent("keyup", { code: "ShiftLeft" })); });
  const final = samples[samples.length - 1]!;
  const inside = samples.filter((s) => s.err !== undefined);
  const maxAbsErr = Math.max(...inside.map((s) => Math.abs(s.err!)));
  ok = final.w > 378 && Math.abs(final.u - U) < 4 && maxAbsErr < 0.35 && errors.length === 0;
  console.log(JSON.stringify({ ok, final, maxAbsErr, insideSamples: inside.length, samples: samples.filter((_, i) => i % 4 === 0 || i === samples.length - 1), errors }, null, 1));
} finally {
  await browser.close();
  await server.close();
}
process.exit(ok ? 0 : 1);

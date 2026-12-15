// Starts Vite, opens the game in headless Chrome, and saves a PNG per preset view into tests/e2e/out.
// Headless Chrome uses software rendering, so these check layout and appearance, never speed.
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { VIEWS } from "./views";

const OUT = resolve("tests/e2e/out");
const PORT = Number(process.env.FIT_PORT ?? 5199);
mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2);
const plantingRequested = args.includes("--planting");
const server = await createServer({ server: { port: PORT, strictPort: true, hmr: false }, logLevel: "warn" });
await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width: Number(process.env.SHOT_WIDTH ?? 1280), height: Number(process.env.SHOT_HEIGHT ?? 720) } });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript("window.__name = (f) => f;"); // tsx wraps named functions, the page has no such helper
  await page.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = async () => {}; });
  // Exercise the quota fallback to capture a deterministic local world without contacting the live lobby.
  await page.routeWebSocket("**/ws?room=lobby", (ws) => ws.close());
  await page.route("**/status?room=lobby", (route) => route.fulfill({
    status: 429, json: { error: "quota" }, headers: { "access-control-allow-origin": "*" },
  }));
  console.log("stage: goto");
  await page.goto(`http://localhost:${PORT}/?mp=ws://localhost:${PORT}/ws&shot=1${plantingRequested ? "&planting=1" : ""}`);
  console.log("stage: loaded");
  // The page exposes game and walker in dev builds. Wait until buildings.json has produced the big merged mesh.
  await page.waitForFunction(() => {
    const g = (window as unknown as { game?: { scene: { meshes: { getTotalVertices(): number }[] } } }).game;
    return !!g && g.scene.meshes.some((m) => m.getTotalVertices() > 1000);
  }, undefined, { timeout: 60_000 });

  console.log("stage: buildings ready");
  // Terrain, paths and trees load after buildings, so wait for their meshes (they may legitimately be absent).
  await page.waitForFunction(() => {
    const g = (window as unknown as { game: { scene: { meshes: { name: string }[] } } }).game;
    return g.scene.meshes.some((m) => m.name.startsWith("treeL0")) && g.scene.meshes.some((m) => m.name.startsWith("paths_"));
  }, undefined, { timeout: Number(process.env.FIT_ASSET_WAIT_MS ?? 30_000) }).catch(() => console.warn("paths or trees did not load, shooting anyway"));
  console.log("stage: before play");
  await page.getByRole("button", { name: /^PLAY/ }).first().click({ timeout: 480_000, force: true });
  console.log("stage: first play clicked");
  await page.getByLabel("CHOOSE A NAME").fill("Screenshot");
  await page.getByRole("button", { name: /^PLAY/ }).first().click();
  console.log("stage: second play clicked");
  await page.locator(".u-screen").waitFor({ state: "hidden" });
  console.log("stage: in game");

  const only = args.find((a) => !a.startsWith("--")); // optional comma-separated name prefixes, e.g. fit-kirkland or fit-village-arch,fit-village-passage
  const prefixes = only?.split(",").filter(Boolean);
  const clean = args.includes("--clean"); // hide trees, props, people, weather and the HUD so only buildings, ground and sky show
  const planting = args.includes("--planting"); // keep trees and benches while hiding people, weather and the HUD
  const suffix = clean ? "-clean" : planting ? "-planting" : "";
  const hideArg = args.find((a) => a.startsWith("--hide="))?.slice(7); // regex of mesh names to disable, to find which layer a flicker belongs to
  if (hideArg) await page.evaluate((re) => {
    const g = (window as unknown as { game: { scene: { meshes: { name: string; setEnabled(b: boolean): void }[] } } }).game;
    for (const m of g.scene.meshes) if (new RegExp(re).test(m.name)) m.setEnabled(false);
  }, hideArg);
  if (clean || planting) {
    await page.evaluate((clean) => {
      const hide = clean ? /^(treeL|coniferL|benchL|lamp|crowd|ambient|rain|player|avatar|scooter|bike|wheel)/ : /^(crowd|ambient|rain|player|avatar|scooter|bike|wheel)/;
      const g = (window as unknown as { game: { scene: { meshes: { name: string; setEnabled(b: boolean): void }[] } } }).game;
      for (const m of g.scene.meshes) if (hide.test(m.name)) m.setEnabled(false);
      const ui = document.getElementById("ui");
      if (ui) ui.style.display = "none";
      // Weather is random per run; clean shots snap to clear skies (no blend, dry ground) so colours compare across rounds and
      // single-view runs match full ones (dev-only hook from main.ts).
      (window as unknown as { snapWeather?: (k: "clear") => void }).snapWeather?.("clear");
    }, clean);
  }
  for (const v of VIEWS.filter((x) => !prefixes?.length || prefixes.some((prefix) => prefix.endsWith("$") ? x.name === prefix.slice(0, -1) : x.name.startsWith(prefix)))) {
    const frame = await page.evaluate(
      (view) => {
        const w = window as unknown as { game: { scene: { getFrameId(): number }; systems: { hour?: number }[] }; walker: { setFixedView(v: unknown): void; rescue(x: number, y: number, z: number): void }; heightAt?: (x: number, z: number) => number };
        const up = (p: number[]): number[] => [p[0]!, p[1]! + (w.heightAt?.(p[0]!, p[2]!) ?? 0), p[2]!];
        const clock = w.game.systems.find((system) => Object.hasOwn(system, "hour"));
        if (clock && view.hour !== undefined) clock.hour = view.hour;
        const stream = w.game.systems.find((system) => "areaReady" in system) as { loadRadius?: number } | undefined;
        if (stream) stream.loadRadius = 1; // fit shots need the local neighbourhood, not the full gameplay streaming radius
        const t = up(view.target);
        w.walker.rescue(t[0]!, t[1]!, t[2]!); // chunks stream around the player, so stand at the target
        w.walker.setFixedView({ pos: up(view.pos), target: t });
        return w.game.scene.getFrameId();
      },
      { pos: v.pos, target: v.target, hour: v.hour },
    );
    // Time alone does not guarantee a rendered frame after a long jump on software WebGL.
    await page.waitForFunction(({ x, z, frame }) => {
      const w = window as unknown as { game: { systems: object[]; scene: {
        activeCamera: { position: { x: number; z: number } } | null;
        getFrameId(): number;
      } } };
      const scene = w.game.scene, camera = scene.activeCamera;
      const stream = w.game.systems.find((system) => "areaReady" in system) as { areaReady?: boolean } | undefined;
      return camera && Math.hypot(camera.position.x - x, camera.position.z - z) < 0.01 && scene.getFrameId() >= frame + 8 && (!stream || stream.areaReady === true);
    }, { x: v.pos[0], z: v.pos[2], frame }, { timeout: 180000 });
    const file = `${OUT}/${v.name}${suffix}.png`;
    await page.screenshot({ path: file }); // viewport capture: canvas bounds can jitter while chunks stream on software WebGL
    console.log("wrote", file);
  }
  if (errors.length) { console.error("page errors:\n" + errors.join("\n")); failed = true; }
} finally {
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);

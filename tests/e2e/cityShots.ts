// The open city past campus: pictures, triangles and draw calls from fixed views, and a drive out of campus into it. Writes tests/e2e/out/city/*.jpg.
// Usage: npx tsx tests/e2e/cityShots.ts [part of a view name ...], every view by default. The game's quality is QUALITY (high).
import { mkdirSync } from "node:fs";
import { openGame } from "./openGame";

const OUT = "tests/e2e/out/city", only = process.argv.slice(2), t0 = Date.now(), log = (...a: unknown[]): void => console.log(((Date.now() - t0) / 1000).toFixed(1), ...a);
mkdirSync(OUT, { recursive: true });
interface Page extends Window {
  walker: { pose: { x: number; y: number; z: number; yaw: number }; yaw: number; placeAt(x: number, y: number, z: number, yaw: number): void; setFixedView(v: { pos: number[]; target: number[] } | null): void };
  heightAt(x: number, z: number): number;
  game: { engine: { _drawCalls: { current: number }; getRenderingCanvas(): HTMLCanvasElement }; scene: { getFrameId(): number; getActiveIndices(): number; getActiveMeshes(): { length: number; data: { name: string; getTotalIndices(): number; thinInstanceCount?: number }[] } }; systems: object[] };
  snapWeather?: (k: "clear") => void;
}
// name, where the player stands, heading, then the camera: meters behind and above them. up 0: the game's own camera.
const VIEWS: [string, number, number, number, number, number][] = [
  ["campus-lawn", -75, -43, 0, 0, 0], ["west-edge", -1390, -300, -Math.PI / 2, 0, 0], ["neighborhood", -1900, -500, Math.PI / 2, 0, 0], ["south", 100, -2300, 0, 0, 0],
  ["gulch-south", 1500, 500, Math.PI / 4, 0, 0], ["broadway", 2280, 1415, 1.08, 0, 0], ["broadway-north", 2100, 1700, Math.PI * 0.75, 0, 0], ["river", 2900, 1900, -Math.PI / 2, 0, 0],
  ["air-campus", 0, 0, 0.8, 300, 160], ["air-city", 1700, 800, 0.6, 250, 140], ["west-end-19th", 519, 480, -2.6, 0, 0], ["street", -1757, -420, 0.3, 0, 0], ["air-edge", 700, 300, 0.75, 120, 70],
];
const { page, errors, close } = await openGame(undefined, { port: Number(process.env.FIT_PORT ?? 5199), width: 1280, height: 720, args: [], query: `quality=${process.env.QUALITY ?? "high"}` });
log("player loaded");
const settle = async (): Promise<void> => {
  let last = -1;
  for (let i = 0; i < 20; i++) { // until the scene stops growing
    await page.waitForTimeout(300);
    const n = await page.evaluate(() => (window as unknown as { game: { scene: { meshes: unknown[] } } }).game.scene.meshes.length);
    if (n === last && i > 2) return;
    last = n;
  }
};
try {
  await page.evaluate(() => {
    const w = window as unknown as Page;
    w.snapWeather?.("clear");
    const clock = w.game.systems.find((s): s is { hour: number } => Object.hasOwn(s, "hour"));
    if (clock) clock.hour = 14;
  });
  for (const [name, x, z, yaw, back, up] of VIEWS) {
    if (only.length && !only.some((o) => name.includes(o))) continue;
    await page.evaluate(({ x, z, yaw, back, up }) => {
      const w = window as unknown as Page, y = w.heightAt(x, z);
      w.walker.setFixedView(null); w.walker.placeAt(x, y + 1, z, yaw); w.walker.yaw = yaw;
      if (up) w.walker.setFixedView({ pos: [x - Math.sin(yaw) * back, y + up, z - Math.cos(yaw) * back], target: [x + Math.sin(yaw) * back, y, z + Math.cos(yaw) * back] });
    }, { x, z, yaw, back, up });
    await settle();
    if (await page.evaluate(() => (window as unknown as Page).game.engine.getRenderingCanvas().getContext("webgl2")!.isContextLost())) throw new Error("the graphics context is gone");
    const s = await page.evaluate(() => {
      const g = (window as unknown as Page).game, m = g.scene.getActiveMeshes(), sum = (test: RegExp): number => { let n = 0; for (let i = 0; i < m.length; i++) if (test.test(m.data[i]!.name)) n += m.data[i]!.getTotalIndices() / 3; return Math.round(n); };
      const p = (window as unknown as Page).walker.pose;
      return { triangles: Math.round(g.scene.getActiveIndices() / 3), calls: g.engine._drawCalls.current, cityFar: sum(/^cityFar/), cityNear: sum(/^city_/), farMeshes: Array.from({ length: m.length }, (_, i) => m.data[i]!.name).filter((q) => q.startsWith("cityFar")).length, nearMeshes: Array.from({ length: m.length }, (_, i) => m.data[i]!.name).filter((q) => q.startsWith("city_")).length, at: [p.x, p.y, p.z].map(Math.round), ground: Math.round((window as unknown as Page).heightAt(p.x, p.z)) };
    });
    log(name, JSON.stringify(s));
    await page.screenshot({ path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 85 });
  }
  if (!only.length || only.includes("walk")) { // on foot out of campus over the seam, and into a wall
    await page.evaluate(() => { const w = window as unknown as Page; w.walker.setFixedView(null); w.walker.placeAt(-1385, w.heightAt(-1385, -300) + 1, -300, -Math.PI / 2); w.walker.yaw = -Math.PI / 2; });
    await settle();
    await page.keyboard.down("ShiftLeft"); await page.keyboard.down("KeyW");
    const track: string[] = [];
    for (let i = 0; i < 8; i++) { await page.waitForTimeout(1000); track.push(await page.evaluate(() => { const w = window as unknown as Page, p = w.walker.pose; return `${p.x.toFixed(0)},${p.z.toFixed(0)} +${(p.y - w.heightAt(p.x, p.z)).toFixed(2)}`; })); }
    await page.keyboard.up("KeyW"); await page.keyboard.up("ShiftLeft");
    log("walk", track.join(" | "));
    await page.screenshot({ path: `${OUT}/walk.jpg`, type: "jpeg", quality: 85 });
  }
  if (!only.length || only.includes("drive")) { // call a car on a city street and drive it
    await page.evaluate(() => { const w = window as unknown as Page; w.walker.setFixedView(null); w.walker.placeAt(-1757, w.heightAt(-1757, -420) + 1, -420, 0.3); w.walker.yaw = 0.3; });
    await settle();
    await page.keyboard.press("Digit4"); await page.waitForTimeout(2500);
    await page.keyboard.down("KeyW");
    const track: string[] = [];
    for (let i = 0; i < 8; i++) { await page.waitForTimeout(1000); track.push(await page.evaluate(() => { const w = window as unknown as Page & { walker: { netState: { ride: number; speed: number } } }, p = w.walker.pose, n = w.walker.netState; return `ride ${n.ride} ${p.x.toFixed(0)},${p.z.toFixed(0)} ${n.speed.toFixed(0)} m/s +${(p.y - w.heightAt(p.x, p.z)).toFixed(2)}`; })); if (i === 3) await page.screenshot({ path: `${OUT}/drive.jpg`, type: "jpeg", quality: 85 }); }
    await page.keyboard.up("KeyW");
    log("drive", track.join(" | "));
  }
  if (!only.length || only.includes("weather")) { // a snowy day, then a clear night
    for (const [name, hour, kind] of [["snow", 13, "snow"], ["night", 22, "clear"]] as const) {
      await page.evaluate(({ hour, kind }) => {
        const w = window as unknown as Page & { snapWeather(k: string): void }, x = -1757, z = -420, y = w.heightAt(x, z);
        w.snapWeather(kind); w.game.systems.find((s): s is { hour: number } => Object.hasOwn(s, "hour"))!.hour = hour;
        w.walker.placeAt(x, y + 1, z, 1); w.walker.setFixedView({ pos: [x - 40, y + 25, z - 20], target: [x + 80, y, z + 60] });
      }, { hour, kind });
      await settle();
      await page.screenshot({ path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 85 });
    }
  }
  if (!only.length || only.includes("map")) { // the full map, then zoomed out
    await page.keyboard.press("KeyM"); await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/map.jpg`, type: "jpeg", quality: 85 });
    await page.mouse.move(640, 360); for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 300);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/map-wide.jpg`, type: "jpeg", quality: 85 });
    await page.keyboard.press("KeyM");
  }
  if (errors.length) log("page errors:", errors.slice(0, 5));
} finally { await close(); }

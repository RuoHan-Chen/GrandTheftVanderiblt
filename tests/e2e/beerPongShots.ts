// Plays beer pong with the real keys and mouse in headless Chromium and photographs it: the table, a throw, a drink, the win and Cook Out.
// Run: ./node_modules/.bin/tsx tests/e2e/beerPongShots.ts <out dir> [table 0..4]
// CUPS=1 leaves the other side so many cups, for a short game, and JUMP=1 passes out without one. CALM=1 turns on Reduce camera motion, FIRST=1 first person.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "playwright-core";
import { PONG_TABLES, pongPlace } from "../../shared/pongTables";
import { COOK_OUT } from "../../shared/cookOutArrival";
import { openGame } from "./openGame";

/** In the page: a player who looks at a cup and lets go near the middle of the green. skill: odds of a good release. */
function robot(skill: number): void {
  const w = window as any, b = w.beerPong, walker = w.walker;
  const mouse = (type: string): void => b.input.setButton("Mouse0", type === "pointerdown"); // a click needs the pointer lock, which this page has not got
  let down = false, good = true;
  w.robot = { on: true };
  w.game.add({ update: () => {
    const g = b.state;
    if (!w.robot.on || !b.playing || b.gather >= 0 || g.phase !== "ready" || g.turn !== 0 || g.t < 0.7) return;
    const c = g.standing(1)[0], m = b.mark, h = g.hand(0);
    walker.yaw += Math.max(-0.02, Math.min(0.02, (c.x - m.x) * 0.25)); // turning the head, as the mouse does
    walker.pitch += Math.max(-0.02, Math.min(0.02, (c.z - m.z) * 0.12));
    const zone = b.zone, mid = (zone.from + zone.to) / 2, k = (b.charge / 1.35) % 2, meter = k > 1 ? 2 - k : k;
    if (!down && Math.hypot(c.x - m.x, c.z - m.z) < 0.02 && h) { good = Math.random() < skill; down = true; mouse("pointerdown"); }
    else if (down && b.charge > 0 && Math.abs(meter - (good ? mid : mid + 0.2)) < 0.02) { down = false; mouse("pointerup"); }
    else if (down && b.charge < 0 && g.t > 6) { down = false; mouse("pointerup"); }
  } });
}

const [out = "shots", at = "3"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const { page, errors, close } = await openGame();
const shot = (name: string): Promise<unknown> => page.screenshot({ path: join(out, `${name}.png`) });
const until = (p: Page, what: string, ms = 60_000): Promise<unknown> => p.waitForFunction(what, undefined, { timeout: ms, polling: 30 });
/** Passing out, stopped at these moments: the phase and the seconds into it. */
const MOMENTS: readonly (readonly [string, "down" | "away" | "wake", number])[] = process.env.CALM ? [["over", "down", 1.3], ["fading", "down", 1.95], ["black", "away", 0], ["clearing", "wake", 0.6]]
  : [["half-shut", "down", 0.53], ["shut", "down", 0.76], ["open-again", "down", 2.15], ["tipping", "down", 2.9], ["over", "down", 3.15], ["on-the-ground", "down", 3.5], ["closing", "down", 3.95], ["black", "away", 0], ["opening", "wake", 0.45], ["blink", "wake", 1], ["opening-again", "wake", 1.6]];
async function passOut(): Promise<void> {
  await page.evaluate(() => { const w = window as any; w.stopAt = null; w.game.add({ update: () => { const s = w.stopAt, o = w.passOut; if (s && o.phase === s[0] && o.t >= s[1]) { w.stopAt = null; w.stopped = true; w.game.paused = true; } } }); });
  await page.keyboard.down("KeyW"); // must not move anyone
  for (const [i, [name, phase, t]] of MOMENTS.entries()) {
    await page.evaluate((at) => { const w = window as any; w.stopped = false; w.stopAt = at; w.game.paused = false; }, [phase, t]);
    await until(page, "window.stopped", 40_000);
    await page.waitForTimeout(80);
    await shot(`9${String.fromCharCode(97 + i)}-${name}`);
    console.log(name, await page.evaluate("[window.walker.fall, window.walker.pose, !!window.walker.sitting, window.tipsy.level.toFixed(2)]"));
  }
  await page.evaluate("window.game.paused = false");
  await until(page, "!window.passOut.busy", 20_000);
  await page.keyboard.up("KeyW");
  await page.waitForTimeout(600);
  await shot("10-seated");
  console.log("seated", await page.evaluate("[window.walker.sitting, window.roomPeople.occupies(window.walker.sitting.x, window.walker.sitting.y, window.walker.sitting.z), window.input?.active]"));
  await page.keyboard.press("KeyE");
  await page.waitForTimeout(700);
  await shot("11-stood-up");
  console.log("up", await page.evaluate("[!!window.walker.sitting, window.walker.pose]"));
}

async function main(): Promise<void> {
  const t = pongPlace(PONG_TABLES[Number(at)]!);
  await page.evaluate(({ t }) => { const w = window as any; w.time.set(14); w.snapWeather("clear"); w.walker.placeAt(t.x - Math.sin(t.yaw) * 2.6, w.net.floorAt(t.x, t.z) + 0.3, t.z - Math.cos(t.yaw) * 2.6, t.yaw); }, { t });
  await until(page, "window.streamerStats().ready && window.beerPong.state");
  await page.evaluate(([calm, first]) => { const w = window as any; w.walker.reduceMotion = calm; if (first) w.walker.setFirstPerson(true); }, [!!process.env.CALM, !!process.env.FIRST]);
  await page.waitForTimeout(1500);
  await shot("1-table");
  if (process.env.JUMP) { await page.evaluate("window.goToCookOut()"); await passOut(); return; }
  await page.keyboard.press("KeyE");
  await until(page, "window.beerPong.playing");
  await page.waitForTimeout(400);
  if (await page.locator(".u-screen.s-sport").count()) { await shot("2-guide"); await page.keyboard.press("Escape"); }
  await until(page, "window.beerPong.gather < 0", 15_000);
  await page.evaluate(`(${robot.toString()})(${process.env.SKILL ?? 0.85})`);
  await until(page, "window.beerPong.charge > 0.5");
  await shot("3-aim");
  await until(page, "window.beerPong.state.phase === 'flight' && window.beerPong.state.t > 0.3");
  await shot("4-throw");
  await until(page, "window.beerPong.state.sunk?.side === 1 && window.beerPong.state.t > 1.3");
  await shot("5-they-drink");
  if (process.env.CUPS) await page.evaluate((n) => { (window as any).beerPong.state.cups[1].filter((c: { up: boolean }) => c.up).slice(n).forEach((c: { up: boolean }) => { c.up = false; }); }, Number(process.env.CUPS));
  else {
    await until(page, "window.beerPong.state.sunk?.side === 0 && window.beerPong.state.t > 1.4", 120_000);
    await shot("6-we-drink");
  }
  await until(page, "window.beerPong.state.winner !== null", 300_000);
  console.log(await page.evaluate("[window.beerPong.state.winner, window.beerPong.state.made, window.beerPong.state.throws]"));
  await page.waitForTimeout(900);
  await shot("7-over");
  if (await page.evaluate("window.beerPong.state.winner") === 0) {
    await until(page, "window.beerPong.finish && window.beerPong.endT > 3.9");
    await shot("8-finish");
    await passOut();
    const p = await page.evaluate("({ ...window.walker.pose, indoors: window.walker.indoors, ground: window.heightAt(window.walker.pose.x, window.walker.pose.z) })") as { x: number; y: number; z: number; indoors: boolean };
    console.log("arrived", p, "meters from the front door spot", Math.hypot(p.x - COOK_OUT.outside.x, p.z - COOK_OUT.outside.z).toFixed(2));
  }
}
try { await main(); console.log("page errors:", errors); } finally { await close(); }

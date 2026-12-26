import { describe, expect, it } from "vitest";
import { defaultFun } from "../../src/core/save";
import { touchLayout } from "../../src/ui/touchMath";
import { hintId, hintsFor, type HintCtx } from "../../src/ui/hintMath";

const base: HintCtx = { squirrel: false, indoors: false, ride: 0, seated: false, heli: "none", drone: false, flying: false, swingMode: false, fun: defaultFun() };
const label = (c: string): string => c.replace("Key", "");
const text = (c: Partial<HintCtx>): string => hintsFor({ ...base, ...c }, label).map(([k, t]) => `${k} ${t}`).join("\n");

describe("key hints", () => {
  it("keeps walking controls out of Broadway seats and restores them on foot", () => {
    for (const broadwaySeat of ["tour", "bull", "chair"] as const) {
      expect(text({ broadwaySeat, swingMode: true, lawn: "off" })).not.toMatch(/Run|Slide|swing|lawn games|Doors/);
      const buttons = touchLayout({ ...base, broadwaySeat, aiming: false });
      expect(buttons.use?.code).toBe("KeyE");
      expect(buttons.act).toBeNull();
      expect(buttons.jump).toBeNull();
    }
    expect(text({})).toContain("Run");
  });
  it("offers a sip or a bite only with something from the cafe in hand", () => {
    expect(text({ inHand: "drink" })).toContain("Mouse0 Sip your drink");
    expect(text({ inHand: "food", indoors: true })).toContain("Mouse0 Take a bite");
    expect(text({ indoors: true })).not.toMatch(/Sip|bite/);
  });
  it("changes with the situation", () => {
    const ids = [{}, { indoors: true }, { ride: 1 as const }, { ride: 3 as const }, { heli: "pilot" as const }, { heli: "rider" as const }, { drone: true }, { squirrel: true }, { swingMode: true }]
      .map((c) => hintId(hintsFor({ ...base, ...c }, label)));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("shows the right keys for each place", () => {
    expect(text({ ride: 3 })).toContain("Honk");
    expect(text({ ride: 1 })).not.toContain("Honk");
    expect(text({ ride: 4 })).toContain("carve"); expect(text({ ride: 4 })).not.toContain("Slap"); // no swings from a onewheel
    expect(text({ indoors: true })).not.toContain("Drone");
    expect(text({ heli: "pilot" })).toContain("Climb out");
    expect(text({ drone: true })).toContain("Esc Land the drone");
    expect(text({ drone: true })).not.toContain("Missile");
    for (const gone of ["Map", "Drone", "Call bike", "Punch"]) expect(text({})).not.toContain(gone); // the hotbar covers these
  });
  it("lists fun mode toys with their keys, only in swing mode", () => {
    const fun = defaultFun();
    expect(text({ swingMode: true })).toContain("Web swing");
    expect(text({ swingMode: true })).toContain("Dive");
    expect(text({ swingMode: true })).not.toContain("Wall run");
    expect(text({ swingMode: true, fun: { ...fun, toys: { ...fun.toys, swing: false } } })).not.toContain("Web swing");
    expect(text({ swingMode: false })).not.toContain("Web swing");
  });
  it("puts the more specific mode first", () => {
    expect(text({ drone: true, ride: 3 })).toContain("Land the drone");
    expect(text({ indoors: true, ride: 2 })).toContain("Hop");
  });
  it("says how to start, clear and play the lawn games", () => {
    expect(text({})).not.toContain("lawn games");
    expect(text({ lawn: "off" })).toContain("Digit0 Start lawn games");
    expect(text({ lawn: "on" })).toContain("Digit0 Clear the lawn games");
    expect(text({ lawn: "playing" })).toContain("L Leave the match");
    expect(text({ lawn: "off", ride: 3 })).not.toContain("lawn games");
  });
  it("says how to play beer pong", () => {
    expect(text({ pong: true })).toContain("Aim at a cup");
  });
  it("says how to play spikeball, on keys and on a phone", () => {
    const keys = text({ spike: true });
    for (const s of ["Click / F Hit, hold to serve", "Smash it right away", "L Leave the game"]) expect(keys).toContain(s);
    const pad = touchLayout({ ...base, aiming: false, spike: true });
    expect([pad.act?.label, pad.slide?.label, pad.jump?.label, pad.use?.label]).toEqual(["HIT", "SMASH", "JUMP", "LEAVE"]);
  });
  it("gives a phone hit, over, jump and leave buttons in a match", () => {
    const pad = touchLayout({ ...base, aiming: false, lawn: "playing" });
    expect([pad.act?.label, pad.slide?.label, pad.jump?.label, pad.use?.label]).toEqual(["HIT", "OVER", "JUMP", "LEAVE"]);
  });
});

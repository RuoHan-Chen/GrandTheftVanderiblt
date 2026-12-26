import { describe, expect, it } from "vitest";
import { defaultFun } from "../../src/core/save";
import { layoutId, touchLayout, type TouchCtx } from "../../src/ui/touchMath";

const base: TouchCtx = { squirrel: false, indoors: false, ride: 0, seated: false, heli: "none", drone: false, flying: false, swingMode: false, fun: defaultFun(), aiming: false };
const labels = (c: Partial<TouchCtx>) => Object.fromEntries(Object.entries(touchLayout({ ...base, ...c })).map(([k, v]) => [k, v?.label ?? null]));

describe("touchLayout", () => {
  it("on foot: nothing says crouch", () => {
    expect(labels({})).toEqual({ use: "USE", act: "PUNCH", slide: "SLIDE", down: "ZOOM", jump: "JUMP" });
  });
  it("jump and down become ascend and descend in a drone and a helicopter", () => {
    for (const c of [{ drone: true }, { heli: "pilot" as const }]) expect(labels(c)).toMatchObject({ jump: "ASCEND", down: "DESCEND" });
    expect(labels({ heli: "rider" })).toMatchObject({ use: "EXIT", jump: null, down: null });
  });
  it("go-kart: leave and reset buttons", () => {
    expect(touchLayout({ ...base, kart: true })).toMatchObject({ use: { label: "LEAVE", code: "KeyL" }, slide: { label: "RESET", code: "KeyK" } });
  });
  it("swing mode turns ACT into WEB and DOWN into GLIDE on the glider key", () => {
    expect(labels({ swingMode: true })).toMatchObject({ act: "WEB", down: "GLIDE" });
    expect(touchLayout({ ...base, swingMode: true }).down!.code).toBe(base.fun.keys.glider);
  });
  it("squirrel, bike, car and snowballs", () => {
    expect(labels({ squirrel: true })).toMatchObject({ act: "BITE", slide: "SEARCH", down: "EAT", jump: "HOP" });
    expect(labels({ ride: 2 })).toMatchObject({ act: "SLAP", slide: "KICK", use: "GET OFF" });
    expect(labels({ ride: 3 })).toMatchObject({ act: "HONK", jump: "DRIFT" });
    expect(labels({ snowballs: "held" })).toMatchObject({ act: "THROW" });
    expect(labels({ aiming: true })).toMatchObject({ act: "DROP" });
  });
  it("disc golf: one button throws, one cancels", () => {
    expect(touchLayout({ ...base, disc: true })).toMatchObject({ use: null, act: { label: "THROW", code: "Mouse0" }, slide: { label: "CANCEL", code: "Mouse2" } });
  });

  it("beer pong: throw, cancel and leave", () => {
    expect(labels({ pong: true })).toEqual({ use: "LEAVE", act: "THROW", slide: "CANCEL", down: null, jump: null });
  });
  it("spikeball: hit, smash, jump and leave", () => {
    expect(labels({ spike: true })).toEqual({ use: "LEAVE", act: "HIT", slide: "SMASH", down: null, jump: "JUMP" });
  });

  it("basketball: shoot and jump, and one button to drop or fetch the ball", () => {
    expect(labels({ ball: "held" })).toEqual({ use: "DROP", act: "SHOOT", slide: null, down: null, jump: "JUMP" });
    expect(labels({ ball: "loose" })).toMatchObject({ use: "FETCH" });
  });
  it("layoutId changes only when a label or key does", () => {
    expect(layoutId(touchLayout(base))).toBe(layoutId(touchLayout({ ...base })));
    expect(layoutId(touchLayout(base))).not.toBe(layoutId(touchLayout({ ...base, drone: true })));
  });
});

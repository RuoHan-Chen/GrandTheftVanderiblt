import { describe, expect, it } from "vitest";
import type { KartState } from "../../src/net/kart";
import { MAX_PLAYERS, parseKartOut, parseServerMsg } from "../../src/net/protocol";

const out = (m: object) => parseKartOut(JSON.stringify(m));
const state: KartState = {
  phase: "race", mode: "grid", left: null,
  next: [{ id: 3, name: "Cy", vote: null }],
  racers: [{ id: 1, name: "Ann", slot: 0, laps: 2, last: 26.4, best: 26.1, total: 55, penalty: 5, done: false, out: false }],
};
const msg = (s: unknown) => parseServerMsg(JSON.stringify({ t: "kart", state: s }));

describe("kart messages", () => {
  it("reads what a player may send", () => {
    for (const t of ["kjoin", "kleave", "kquit"]) expect(out({ t, extra: 1 })).toEqual({ t });
    expect(out({ t: "kvote", mode: "trial" })).toEqual({ t: "kvote", mode: "trial" });
    expect(out({ t: "klap", lap: 12, sec: 26.5 })).toEqual({ t: "klap", lap: 12, sec: 26.5 });
  });

  it("refuses the rest", () => {
    for (const m of [{ t: "kvote", mode: "drag" }, { t: "kvote" }, { t: "klap", lap: 0, sec: 26 }, { t: "klap", lap: 13, sec: 26 }, { t: "klap", lap: 1.5, sec: 26 },
      { t: "klap", lap: 1, sec: 3 }, { t: "klap", lap: 1, sec: "26" }, { t: "klap", lap: 1, sec: 1e9 }, { t: "kick" }, { t: "hi" }]) expect(out(m)).toBeNull();
    expect(parseKartOut("null")).toBeNull();
    expect(parseKartOut("{")).toBeNull();
  });

  it("reads the race state and cleans it", () => {
    expect(msg(state)).toEqual({ t: "kart", state });
    const dirty = msg({ ...state, secret: 1, racers: [{ ...state.racers[0], name: "<b>Ann</b> with a very long name", extra: 1 }] });
    expect(dirty).toMatchObject({ state: { racers: [{ name: "bAnnb with a ver" }] } });
    expect(JSON.stringify(dirty)).not.toContain("extra");
  });

  it("refuses a state that is off", () => {
    const r = state.racers[0]!;
    for (const s of [null, { ...state, phase: "x" }, { ...state, mode: "x" }, { ...state, left: -1 }, { ...state, next: Array(MAX_PLAYERS + 1).fill(state.next[0]) }, { ...state, next: [{ id: 1.5, name: "A", vote: null }] },
      { ...state, racers: Array(13).fill(r) }, { ...state, racers: [{ ...r, laps: 99 }] }, { ...state, racers: [{ ...r, best: "fast" }] }, { ...state, racers: [null] }]) expect(msg(s)).toBeNull();
  });

  it("reads the all time board, and drops a broken one", () => {
    const board = [{ name: "Kay", sec: 25.91 }, { name: "Lee", sec: 26.2 }];
    expect(parseServerMsg(JSON.stringify({ t: "ktop", board, record: true }))).toEqual({ t: "ktop", board, record: true });
    expect(parseServerMsg(JSON.stringify({ t: "ktop", board: [{ name: "Kay" }] }))).toBeNull();
  });
});

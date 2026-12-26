import { describe, expect, it } from "vitest";
import { MatchHub, parseMatchOut } from "../../src/net/matches";
import { parseServerMsg } from "../../src/net/protocol";
import { BeerPong } from "../../src/sim/beerPong";
import { SpikeballSim } from "../../src/sim/spikeballSim";
import { VolleySim } from "../../src/sim/volleySim";

const seqRng = (seed = 0.42) => {
  let x = seed;
  return () => { x = (x * 9301 + 0.49297) % 1; return x; };
};

describe("MatchHub", () => {
  it("caps Beer Pong at 2 real players and promotes host on leave", () => {
    const hub = new MatchHub(() => 0.25);
    const j1 = hub.join(1, "pong", 0);
    expect(j1.changes[0]).toMatchObject({ game: "pong", spot: 0, seats: [1, null], host: 1 });
    const j2 = hub.join(2, "pong", 0);
    expect(j2.changes[0]).toMatchObject({ seats: [1, 2], host: 1 });
    const j3 = hub.join(3, "pong", 0);
    expect(j3.full).toBe(true);
    expect(j3.changes).toEqual([]);

    const left = hub.drop(1);
    expect(left).toMatchObject({ seats: [null, 2], host: 2 });
    const empty = hub.leave(2, "pong", 0);
    expect(empty).toMatchObject({ seats: [null, null], host: 0 });
    expect(hub.active()).toEqual([]);
  });

  it("balances teams for Spikeball (4) and Volleyball (6) and allows 6 in Frisbee", () => {
    const hub = new MatchHub(() => 0.5);
    hub.join(1, "spike", 1);
    const s2 = hub.join(2, "spike", 1).changes[0]!;
    expect(s2.seats).toEqual([1, null, 2, null]); // opposite teams for 1v1
    hub.join(3, "spike", 1);
    hub.join(4, "spike", 1);
    expect(hub.join(5, "spike", 1).full).toBe(true);

    hub.join(10, "volley", 0);
    const v2 = hub.join(11, "volley", 0).changes[0]!;
    expect(v2.seats).toEqual([10, null, null, 11, null, null]); // opposite sides
    for (const id of [12, 13, 14, 15]) expect(hub.join(id, "volley", 0).full).toBeUndefined();
    expect(hub.join(16, "volley", 0).full).toBe(true);

    for (const id of [20, 21, 22, 23, 24, 25]) expect(hub.join(id, "frisbee", 2).full).toBeUndefined();
    expect(hub.join(26, "frisbee", 2).full).toBe(true);
  });

  it("leaves previous match automatically when joining a new one", () => {
    const hub = new MatchHub(() => 0.1);
    hub.join(1, "pong", 0);
    const res = hub.join(1, "spike", 3);
    expect(res.changes).toHaveLength(2);
    expect(res.changes[0]).toMatchObject({ game: "pong", spot: 0, host: 0 });
    expect(res.changes[1]).toMatchObject({ game: "spike", spot: 3, host: 1 });
    expect(hub.has(1, "pong", 0)).toBe(false);
    expect(hub.has(1, "spike", 3)).toBe(true);
  });
});

describe("match protocol parsing", () => {
  it("validates outbound and inbound match messages", () => {
    expect(parseMatchOut(JSON.stringify({ t: "mjoin", game: "pong", spot: 0 }))).toEqual({ t: "mjoin", game: "pong", spot: 0 });
    expect(parseMatchOut(JSON.stringify({ t: "mevt", game: "spike", spot: 2, ev: { k: "hit", y: 1.2 } }))).toEqual({ t: "mevt", game: "spike", spot: 2, ev: { k: "hit", y: 1.2 } });
    expect(parseMatchOut(JSON.stringify({ t: "mjoin", game: "chess", spot: 0 }))).toBeNull();
    expect(parseMatchOut(JSON.stringify({ t: "mjoin", game: "pong", spot: 99 }))).toBeNull();
    expect(parseMatchOut(JSON.stringify({ t: "mevt", game: "pong", spot: 0, ev: { k: "BAD!" } }))).toBeNull();
    expect(parseMatchOut(JSON.stringify({ t: "mevt", game: "pong", spot: 0, ev: { k: "shot", pad: "x".repeat(1200) } }))).toBeNull();

    expect(parseServerMsg(JSON.stringify({ t: "match", game: "pong", spot: 0, seats: [1, 2], host: 1, seed: 42 }))).toEqual({
      t: "match", game: "pong", spot: 0, seats: [1, 2], host: 1, seed: 42,
    });
    expect(parseServerMsg(JSON.stringify({ t: "mevt", game: "volley", spot: 1, id: 2, ev: { k: "hit" } }))).toEqual({
      t: "mevt", game: "volley", spot: 1, id: 2, ev: { k: "hit" },
    });
    expect(parseServerMsg(JSON.stringify({ t: "mfull", game: "frisbee", spot: 0 }))).toEqual({ t: "mfull", game: "frisbee", spot: 0 });
    expect(parseServerMsg(JSON.stringify({ t: "hello", id: 1, matches: true }))).toEqual({ t: "hello", id: 1, matches: true });
  });
});

describe("multi-human sport sims", () => {
  it("BeerPong manualSide1 waits for remote player throw instead of AI", () => {
    const g = new BeerPong(0.76, seqRng());
    g.manualSide1 = true;
    g.turn = 1;
    for (let i = 0; i < 600; i++) g.step(1 / 60); // 10 seconds idle: AI must not shoot
    expect(g.phase).toBe("ready");
    expect(g.throws[1]).toBe(0);

    g.throwAt({ x: 0, z: -0.7 }, 0.5, 1);
    expect(g.phase).toBe("release");
    for (let i = 0; i < 30; i++) g.step(1 / 60);
    expect(g.throws[1]).toBe(1);
  });

  it("SpikeballSim syncs snapshots and supports multiple human seats", () => {
    const host = new SpikeballSim(seqRng());
    const guest = new SpikeballSim(seqRng());
    host.join(0, -2, 0);
    host.setSeatHuman(2, true);
    host.setPlayerPose(2, 0, 2, 0, Math.PI);
    host.score[0] = 5;
    host.score[1] = 3;

    guest.remoteDriven = true;
    guest.applySnapshot(host.snapshot());
    expect(guest.score).toEqual([5, 3]);
    expect(guest.server).toBe(host.server);
    expect(guest.phase).toBe(host.phase);

    host.server = 2;
    host.remoteServe(2, 0.5, Math.PI);
    expect(host.phase).toBe("toss");
  });

  it("VolleySim syncs snapshots and lets multiple human teammates play", () => {
    const host = new VolleySim(seqRng());
    const guest = new VolleySim(seqRng());
    host.join(-2, -5, 0);
    host.setSeatHuman(3, true);
    host.setPlayerPose(3, 0, 5, 0, Math.PI);
    host.score[0] = 7;
    host.score[1] = 4;

    guest.remoteDriven = true;
    guest.applySnapshot(host.snapshot());
    expect(guest.score).toEqual([7, 4]);
    expect(guest.serving).toBe(host.serving);

    host.serving = 1;
    host.players[3]!.human = true;
    host.remoteServe(3, 0.5, { du: 0, dv: -1, down: 0 });
    expect(host.tossLeft).not.toBeNull();
  });
});

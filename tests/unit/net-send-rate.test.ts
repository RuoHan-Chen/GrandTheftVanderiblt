import type { Scene } from "@babylonjs/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import type { NetPose } from "../../src/net/protocol";
import { decodePose } from "../../src/net/protocol";
import { isIdlePose, nearestDist, occupancyMaxHz, poseSendHz, remoteDelayMs, yawDelta } from "../../src/net/sendRate";
import type { Walker } from "../../src/player/walker";
import { Net } from "../../src/systems/net";

const N = CONFIG.net;

const basePose = (over: Partial<NetPose> = {}): NetPose => ({
  x: 0, y: 0, z: 0, yaw: 0, speed: 0, vy: 0,
  grounded: true, slide: false, glide: false, squirrel: false, ride: 0, down: false, punch: false,
  ...over,
});

it("computes wrapped yawDelta and nearestDist", () => {
  expect(yawDelta(0.1, Math.PI * 2 - 0.1)).toBeCloseTo(0.2, 6);
  expect(yawDelta(0, Math.PI)).toBeCloseTo(Math.PI, 6);
  expect(nearestDist({ x: 0, y: 0, z: 0 }, [])).toBe(Infinity);
  expect(nearestDist({ x: 0, y: 0, z: 0 }, [{ x: 30, y: 0, z: 40 }, { x: 3, y: 4, z: 0 }])).toBeCloseTo(5, 6);
});

it("selects send Hz and interpolation delay by distance tier and occupancy cap", () => {
  expect(poseSendHz(0, 1, N)).toBe(N.sendHz);
  expect(poseSendHz(N.nearDistM, 1, N)).toBe(N.sendHz);
  expect(poseSendHz(N.nearDistM + 0.1, 1, N)).toBe(N.midSendHz);
  expect(poseSendHz(N.midDistM, 1, N)).toBe(N.midSendHz);
  expect(poseSendHz(N.midDistM + 0.1, 1, N)).toBe(N.farSendHz);
  expect(poseSendHz(Infinity, 0, N)).toBe(N.farSendHz);

  // Crowded rooms step down close tier, never pull far tier up above farSendHz.
  expect(occupancyMaxHz(10, N)).toBe(N.sendHz - 1);
  expect(poseSendHz(5, 10, N)).toBe(N.sendHz - 1);
  expect(poseSendHz(500, 10, N)).toBe(N.farSendHz);

  expect(remoteDelayMs(5, 1, N)).toBe(N.delayMs);
  expect(remoteDelayMs(80, 1, N)).toBe(N.midDelayMs);
  expect(remoteDelayMs(200, 1, N)).toBe(N.farDelayMs);
  expect(remoteDelayMs(5, 10, N)).toBeGreaterThan(N.delayMs);
});

it("detects idle poses accurately including yaw turns, vertical velocity, and drones", () => {
  const still = basePose();
  expect(isIdlePose(null, still, N)).toBe(false);
  expect(isIdlePose(still, basePose(), N)).toBe(true);
  expect(isIdlePose(still, basePose({ x: N.idlePosEpsM * 0.5 }), N)).toBe(true);
  expect(isIdlePose(still, basePose({ x: N.idlePosEpsM * 2 }), N)).toBe(false);
  expect(isIdlePose(still, basePose({ yaw: N.idleYawEpsRad * 2 }), N)).toBe(false);
  expect(isIdlePose(still, basePose({ speed: 1 }), N)).toBe(false);
  expect(isIdlePose(still, basePose({ vy: 1 }), N)).toBe(false);

  const flying = basePose({ drone: { x: 10, y: 20, z: 30, yaw: 0 } });
  expect(isIdlePose(still, flying, N)).toBe(false);
  expect(isIdlePose(flying, basePose({ drone: { x: 10, y: 20, z: 30, yaw: 0 } }), N)).toBe(true);
  expect(isIdlePose(flying, basePose({ drone: { x: 11, y: 20, z: 30, yaw: 0 } }), N)).toBe(false);
});

class FakeSocket {
  static OPEN = 1;
  static all: FakeSocket[] = [];
  readyState = 0;
  sent: unknown[] = [];
  onopen = () => {}; onclose = () => {}; onmessage = (_e: { data: unknown }) => {};
  constructor(readonly url: string) { FakeSocket.all.push(this); }
  send(data: unknown): void { if (this.readyState !== 1) throw new Error("not open"); this.sent.push(data); }
  close(): void { this.readyState = 3; }
  open(): void { this.readyState = 1; this.onopen(); this.onmessage({ data: JSON.stringify({ t: "hello", id: 1, social: true, ping: true }) }); }
}

const posesSent = (ws: FakeSocket): NetPose[] =>
  ws.sent.filter((d): d is ArrayBuffer => d instanceof ArrayBuffer).map((b) => decodePose(b)).filter((p): p is NetPose => p !== null);

describe("Net adaptive pose send rate", () => {
  let net: Net;
  let walkerPose: { x: number; y: number; z: number };
  let walkerState: Omit<NetPose, "x" | "y" | "z">;

  const step = (sec: number, dt = 0.05): void => {
    const steps = Math.round(sec / dt);
    for (let i = 0; i < steps; i++) {
      vi.advanceTimersByTime(Math.round(dt * 1000));
      if (walkerState.speed > 0) walkerPose.x += walkerState.speed * dt;
      net.update(dt);
    }
  };

  const addFakeRemote = (id: number, x: number, y: number, z: number, bot = false): void => {
    const remotes = (net as unknown as { remotes: Map<number, { name: string; bot: boolean; shown: { x: number; y: number; z: number; yaw: number; speed: number; ride: 0; down: boolean; squirrel: boolean; vy: number; grounded: boolean }; update(): void; dispose(): void }> }).remotes;
    remotes.set(id, {
      name: `P${id}`,
      bot,
      shown: { x, y, z, yaw: 0, speed: 0, ride: 0, down: false, squirrel: false, vy: 0, grounded: true },
      update() {},
      dispose() {},
    });
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.advanceTimersByTime(1000);
    FakeSocket.all = [];
    vi.stubGlobal("WebSocket", FakeSocket);
    walkerPose = { x: 0, y: 0, z: 0 };
    walkerState = { yaw: 0, speed: 0, vy: 0, grounded: true, slide: false, glide: false, squirrel: false, ride: 0, down: false, punch: false };
    const walker = { body: { position: walkerPose }, pose: walkerPose, netState: walkerState, leaveSeat() {} };
    net = new Net({} as Scene, walker as unknown as Walker, { url: "ws://x/ws", name: "Ann" });
    net.join("lobby");
    FakeSocket.all[0]!.open();
  });

  afterEach(() => { net.dispose(); vi.unstubAllGlobals(); vi.useRealTimers(); });

  it("drops standing still to the idle heartbeat, and sends immediately on move without bursting", () => {
    const ws = FakeSocket.all[0]!;
    step(5);
    // Initial pose at t=0.05s, then heartbeats at ~2.05s and ~4.05s.
    expect(posesSent(ws).length).toBe(3);

    const beforeMove = posesSent(ws).length;
    walkerState.speed = 5;
    step(0.05); // single frame transition out of idle
    expect(posesSent(ws).length).toBe(beforeMove + 1);
    step(0.05); // must not burst extra poses from leftover sendT
    expect(posesSent(ws).length).toBe(beforeMove + 1);
  });

  it("sends at far rate when alone or only near bots, and close rate near a real player", () => {
    const ws = FakeSocket.all[0]!;
    addFakeRemote(2, 5, 0, 0, true); // bot: ignored for send rate
    walkerState.speed = 0.2; // slowly moving (so not idle), stays far from any real player
    step(2);
    const botOnly = posesSent(ws).length;
    expect(botOnly).toBeLessThanOrEqual(3); // ~1 Hz

    ws.sent.length = 0;
    addFakeRemote(3, walkerPose.x + 5, 0, 0, false); // real player right next to us
    step(1);
    expect(posesSent(ws).length).toBeGreaterThanOrEqual(7); // ~8 Hz
  });
});

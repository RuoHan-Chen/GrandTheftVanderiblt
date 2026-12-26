// Pure adaptive send-rate and interpolation-delay helpers. No engine imports.
import type { NetPose } from "./protocol";

export interface SendRateConfig {
  sendHz: number;
  minSendHz: number;
  playersPerRateStep: number;
  delayMs: number;
  nearDistM: number;
  midDistM: number;
  midSendHz: number;
  farSendHz: number;
  midDelayMs: number;
  farDelayMs: number;
  idlePosEpsM: number;
  idleYawEpsRad: number;
  idleSpeedEps: number;
  idleHeartbeatSec: number;
}

export interface Point3 { x: number; y: number; z: number }

const TAU = Math.PI * 2;

/** Smallest unsigned angle between two headings, in [0, pi]. */
export function yawDelta(a: number, b: number): number {
  const d = Math.abs((((b - a) % TAU) + TAU + Math.PI) % TAU - Math.PI);
  return d;
}

/** Distance from `me` to the nearest point in `others`, or Infinity when empty. */
export function nearestDist(me: Point3, others: Iterable<Point3>): number {
  let best = Infinity;
  for (const o of others) {
    const d = Math.hypot(o.x - me.x, o.y - me.y, o.z - me.z);
    if (d < best) best = d;
  }
  return best;
}

/** Occupancy cap for the close/mid tiers so crowded groups still step down. */
export function occupancyMaxHz(otherRealPlayers: number, cfg: Pick<SendRateConfig, "sendHz" | "minSendHz" | "playersPerRateStep">): number {
  return Math.max(cfg.minSendHz, cfg.sendHz - Math.floor(otherRealPlayers / cfg.playersPerRateStep));
}

/** Target outbound pose rate (Hz) based on nearest other real player and room occupancy. */
export function poseSendHz(nearestM: number, otherRealPlayers: number, cfg: SendRateConfig): number {
  const cap = occupancyMaxHz(otherRealPlayers, cfg);
  if (nearestM <= cfg.nearDistM) return cap;
  if (nearestM <= cfg.midDistM) return Math.min(cap, cfg.midSendHz);
  return Math.min(cap, cfg.farSendHz);
}

/** Target interpolation delay (ms) for a remote player at `distM` meters. */
export function remoteDelayMs(distM: number, otherRealPlayers: number, cfg: SendRateConfig): number {
  const capHz = occupancyMaxHz(otherRealPlayers, cfg);
  const capExtraMs = (1 / capHz - 1 / cfg.sendHz) * 1000;
  if (distM <= cfg.nearDistM) return cfg.delayMs + capExtraMs;
  if (distM <= cfg.midDistM) return Math.max(cfg.midDelayMs, cfg.delayMs + capExtraMs);
  return Math.max(cfg.farDelayMs, cfg.midDelayMs);
}

function sameDrone(a: NetPose["drone"], b: NetPose["drone"], posEpsM: number, yawEpsRad: number): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) <= posEpsM && yawDelta(a.yaw, b.yaw) <= yawEpsRad;
}

/** True when `next` is effectively identical to a stationary `prev` pose (flags are checked separately). */
export function isIdlePose(prev: NetPose | null, next: NetPose, cfg: Pick<SendRateConfig, "idlePosEpsM" | "idleYawEpsRad" | "idleSpeedEps">): boolean {
  if (!prev) return false;
  if (prev.speed > cfg.idleSpeedEps || next.speed > cfg.idleSpeedEps) return false;
  if (Math.abs(prev.vy) > cfg.idleSpeedEps || Math.abs(next.vy) > cfg.idleSpeedEps) return false;
  if (Math.hypot(next.x - prev.x, next.y - prev.y, next.z - prev.z) > cfg.idlePosEpsM) return false;
  if (yawDelta(prev.yaw, next.yaw) > cfg.idleYawEpsRad) return false;
  return sameDrone(prev.drone, next.drone, cfg.idlePosEpsM, cfg.idleYawEpsRad);
}

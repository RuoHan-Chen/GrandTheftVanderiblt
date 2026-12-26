import { CONFIG } from "../core/config";
import { smoothstep01 } from "./avatarAnim";

const B = CONFIG.luckyClub.show.ride, F = B.fall, W = B.cheer, C = CONFIG.emotes.cheer;

/** Roll about the saddle. The left hand reaches for the strap and the free arm rises as balance goes. */
export function buckPose(lean: number, roll: number, pitch: number, calm: boolean) {
  return {
    tilt: roll - lean * B.riderTilt * (calm ? 0.5 : 1), pitch: pitch * 0.65,
    legIn: -B.legSpread, legL: 0.95, legR: 0.95, kneeL: 1.1, kneeR: 1.1,
    armL: 0.15, elbowL: 0.56, armOut: 0, armR: 0.35, elbowR: 0.52,
    outR: 0.65 + B.armLift * Math.abs(lean), lean: 0.14,
  };
}

/** Keep horizontal momentum until impact. Solve the launch velocity for the pad height,
 * then absorb the landing with a small bounce, bent knees and a bracing arm. */
export function fallFrame(time: number, startHip: number, roll: number, pitch: number, calm: boolean) {
  const t = Math.min(time, F.flight), travel = t / F.flight, turn = smoothstep01(travel);
  const settle = Math.max(0, Math.min(1, (time - F.flight) / F.settle));
  const bounce = calm ? 0 : Math.sin(Math.PI * settle) * (1 - settle) * F.rebound;
  const hip = startHip + (F.matHip - startHip) * travel + 0.5 * F.gravity * t * (F.flight - t) + bounce;
  const sign = Math.sign(roll), reach = Math.sin(Math.PI * travel);
  const spread = 0.9 * turn + 0.45 * reach;
  return {
    hip, travel, side: -sign * F.sideM, done: time >= F.flight + F.settle,
    pose: {
      tilt: roll + (sign * F.roll - roll) * turn - sign * bounce,
      pitch: pitch * (1 - turn), lean: 0.14 + turn * 0.18,
      armL: 0.15 + turn, armR: 0.35 + turn * 0.7, armOut: spread * (1 - turn) + 0.12 * turn,
      outR: (0.65 + B.armLift) * (1 - turn), elbowL: 0.56 + turn * 0.32, elbowR: 0.52 + turn * 0.38,
      legIn: -B.legSpread * (1 - turn), legL: 0.95 + 0.3 * reach, legR: 0.95 - 0.5 * reach,
      kneeL: 1.1 + 0.55 * turn, kneeR: 1.1 - 0.45 * reach,
    },
  };
}

/** He stayed on. Fists up on the bull, a front flip off his side, then a cheer on the mat. time runs from the eighth second; turn: how far round the
 * bull has gone, 0 to 1; hip and travel as in fallFrame. */
export function winFrame(time: number, startHip: number, calm: boolean) {
  const seat = smoothstep01(time / 0.35), t = Math.max(0, Math.min(W.flight, time - W.seat)), travel = t / W.flight, down = Math.max(0, time - W.seat - W.flight);
  const land = Math.max(0, 1 - down / 0.3), cheer = Math.max(0, down - 0.25), beat = (cheer / (W.party - 0.25)) * W.hops, hop = down > 0.25 && !calm ? Math.abs(Math.sin(beat * Math.PI)) * W.hop : 0;
  const squat = down > 0 ? W.squat * Math.sin(Math.PI * Math.min(1, down / 0.45)) : 0, air = Math.sin(Math.PI * travel), off = smoothstep01(travel * 2.5);
  const pump = (late: number): number => C.arm + Math.sin(time * C.rate - late) * C.swing, tuck = air * 1.25;
  return {
    turn: calm ? 0 : smoothstep01(time / W.seat), travel, side: W.sideM, done: down >= W.party,
    hip: startHip + (W.stand - startHip) * travel + 0.5 * F.gravity * t * (W.flight - t) + hop - squat,
    pose: {
      tumble: calm ? 0 : Math.PI * 2 * smoothstep01((travel - 0.12) / 0.76), tilt: 0, pitch: 0, lean: 0.05 + 0.25 * land * Math.min(1, down * 9), spin: 0,
      // arms: up on the bull and on the mat, round the knees in the flip
      armL: (0.15 + (pump(0) - 0.15) * seat) * (1 - 0.55 * air), armR: (0.35 + (pump(C.stagger) - 0.35) * seat) * (1 - 0.55 * air), armOut: C.out * seat, outR: 0.65 * (1 - seat),
      elbowL: 0.56 + (C.elbow - 0.56) * seat + tuck * 0.7, elbowR: 0.52 + (C.elbow - 0.52) * seat + tuck * 0.7, shrugL: C.shrug * seat, shrugR: C.shrug * seat, chestX: C.chest * seat, mouthOpen: C.mouth * seat,
      legIn: -B.legSpread * (1 - off), legL: 0.95 * (1 - off) + tuck + squat * 2.2, legR: 0.95 * (1 - off) + tuck + squat * 2.2, kneeL: 1.1 * (1 - off) + tuck * 1.5 + squat * 4.4, kneeR: 1.1 * (1 - off) + tuck * 1.5 + squat * 4.4,
    },
  };
}

import { Color3, Mesh, StandardMaterial, Vector3, VertexData, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import type { Walker } from "../player/walker";
import type { FurnitureSeat } from "../props/furnitureSeats";
import { smoothstep01 } from "../player/avatarAnim";
import { buckPose, fallFrame, winFrame } from "../player/bullPose";
import { BullMeter } from "../ui/bullMeter";
import { celebrate } from "../ui/kickHud";
import { kevinMesh } from "../world/honkyTonk/showpieces";
import { mount, rideOn, verdict, type BullRide } from "../world/luckyClub/bull";
import { bullMesh } from "../world/luckyClub/moving";

const S = CONFIG.luckyClub.show, B = S.ride;
type Bull = NonNullable<FurnitureSeat["ride"]>["name"];

/** Furniture handles E and returns the rider to the edge of the ring. */
export class BullGame implements System {
  private seats?: readonly FurnitureSeat[];
  private seat?: FurnitureSeat;
  private bull?: Mesh;
  private ride?: BullRide;
  private meter?: BullMeter;
  private fall?: { time: number; from: Vector3; yaw: number; roll: number; pitch: number };
  private won?: { time: number; from: Vector3; yaw: number };
  private ready = 0;
  private phase = 0;
  private seed = 0;
  private best = 0;

  constructor(private scene: Scene, private events: EventBus, private input: Input, private walker: Walker,
    private available: () => readonly FurnitureSeat[], private calm: () => boolean) {}

  update(dt: number): void {
    const seats = this.available();
    if (seats !== this.seats) {
      this.seats = seats;
      this.seat = seats.find(s => s.ride);
      this.dispose();
      if (this.seat?.ride) this.build(this.seat.ride.name);
    }
    const seat = this.seat, bull = this.bull;
    if (!seat?.ride || !bull) return;
    const name = seat.ride.name, calm = this.calm();
    if (this.walker.sitting === seat && !this.fall && !this.won) {
      if (!this.ride) {
        this.ride = mount();
        this.ready = B.ready;
        this.seed = Math.random() * Math.PI * 2;
        this.meter = new BullMeter(name, this.best);
      }
      const elapsed = Math.max(0, dt - this.ready);
      this.ready = Math.max(0, this.ready - dt);
      const steer = +this.input.held("KeyD") - +this.input.held("KeyA");
      this.ride = rideOn(this.ride, elapsed, steer, this.seed, calm);
      this.meter?.update(this.ride, this.ready);
      if (this.ride.seconds >= B.win) {
        this.meter?.remove();
        this.meter = undefined;
        this.won = { time: 0, from: this.saddle(bull), yaw: seat.yaw };
        celebrate(calm, `${B.win}\u00a0SECONDS!`);
        this.events.emit("bullWin", { bull: name });
      }
    } else if (this.ride && this.walker.sitting !== seat) this.finish(name);

    this.phase += dt * Math.PI * S.bpm / 60;
    const fall = this.fall, won = this.won, r = this.ride, t = this.phase;
    // Let the motor ease back to its idle swing as the rider separates.
    const load = fall ? 1 - smoothstep01(fall.time / B.fall.flight) : won ? 1 - smoothstep01(won.time / 0.6) : r ? 1 : 0;
    const buck = r ? Math.min(1, 0.4 + r.seconds / B.win) : 0.25;
    const motion = (calm ? 0.3 : 1) * (0.25 + (buck - 0.25) * load);
    bull.position.set(seat.x, seat.y + B.pivot[name] + S.bull.lift * motion * Math.abs(Math.sin(t / 2)), seat.z);
    bull.rotation.set(S.bull.pitch * motion * Math.sin(t), seat.yaw + (S.bull.yaw + (0.12 - S.bull.yaw) * load) * Math.sin(t / 16),
      S.bull.roll * motion * Math.sin(t * 0.67) - (r?.lean ?? 0) * B.tilt * load * (calm ? 0.55 : 1));
    if (won) {
      won.time += dt;
      const saddle = this.saddle(bull), frame = winFrame(won.time, saddle.y - seat.y, calm), yaw = seat.yaw + frame.turn * Math.PI * 2;
      if (won.time < B.cheer.seat) { bull.rotation.y = yaw; won.from.copyFrom(this.saddle(bull)); }
      const dx = Math.cos(seat.yaw) * frame.side, dz = -Math.sin(seat.yaw) * frame.side;
      this.walker.body.position.set(
        won.from.x + (seat.x + dx - won.from.x) * frame.travel,
        seat.y + frame.hip - seat.height + CONFIG.student.height / 2,
        won.from.z + (seat.z + dz - won.from.z) * frame.travel);
      this.walker.setBullPose(yaw, frame.pose);
      if (frame.done) {
        this.walker.stand();
        this.finish(name);
      }
      return;
    }
    if (fall) {
      fall.time += dt;
      const frame = fallFrame(fall.time, fall.from.y - seat.y, fall.roll, fall.pitch, calm);
      const dx = Math.cos(fall.yaw) * frame.side, dz = -Math.sin(fall.yaw) * frame.side;
      this.walker.body.position.set(
        fall.from.x + (seat.x + dx - fall.from.x) * frame.travel,
        seat.y + frame.hip - seat.height + CONFIG.student.height / 2,
        fall.from.z + (seat.z + dz - fall.from.z) * frame.travel);
      this.walker.setBullPose(fall.yaw, frame.pose);
      if (frame.done) {
        this.walker.stand();
        this.finish(name);
      }
      return;
    }
    if (r) {
      const at = this.saddle(bull);
      this.walker.body.position.set(at.x, at.y - seat.height + CONFIG.student.height / 2, at.z);
      const pose = buckPose(r.lean, bull.rotation.z, bull.rotation.x, calm);
      this.walker.setBullPose(bull.rotation.y, pose);
      if (r.off) {
        this.meter?.remove();
        this.meter = undefined;
        this.fall = { time: 0, from: at, yaw: bull.rotation.y, roll: pose.tilt, pitch: pose.pitch };
      }
    }
  }

  /** Where the rider's hips are on the bull. */
  private saddle(bull: Mesh): Vector3 { return Vector3.TransformCoordinates(new Vector3(0, 0.41, -0.02), bull.computeWorldMatrix(true)); }

  private build(name: Bull): void {
    const mesh = this.bull = new Mesh(name, this.scene);
    const d = new VertexData(), data = name === "Kevin" ? kevinMesh() : bullMesh();
    d.positions = data.positions; d.indices = data.indices; d.normals = data.normals; d.colors = data.colors; d.uvs = data.uvs;
    d.applyToMesh(mesh);
    const mat = new StandardMaterial(name, this.scene);
    mat.maxSimultaneousLights = 10;
    mat.specularColor = new Color3(0.25, 0.25, 0.28);
    mat.emissiveColor = new Color3(0.1, 0.07, 0.1);
    mesh.material = mat;
    mesh.layerMask = CONFIG.render.interiorLayerMask;
    mesh.isPickable = false;
    this.best = 0;
    try { this.best = Math.max(0, Math.min(B.win, Number(localStorage.getItem("vandy.bull." + name)) || 0)); } catch { /* private browsing */ }
  }

  private finish(name: Bull): void {
    const seconds = this.ride?.seconds ?? 0;
    this.clear();
    if (!seconds) return;
    const result = verdict(seconds, this.best, name);
    this.events.emit("toast", { ...result, body: result.body + " E to ride again." });
    if (seconds > this.best) {
      this.best = seconds;
      try { localStorage.setItem("vandy.bull." + name, String(seconds)); } catch { /* keep the in-room score */ }
    }
  }

  private clear(): void {
    this.fall = undefined;
    this.won = undefined;
    this.ride = undefined;
    this.meter?.remove();
    this.meter = undefined;
  }

  dispose(): void {
    this.clear();
    this.bull?.dispose(false, true);
    this.bull = undefined;
  }
}

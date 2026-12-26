// Cars standing in the lots round 21st and Grand (shared/midtownCorner.ts), on the slope of the lot. A lot near the player draws the full
// models, one thin instanced mesh per paint; a lot farther off draws one simple mesh for all its cars. They block the player like trees do.
import { Matrix, Quaternion, Vector3, type Mesh, type Scene } from "@babylonjs/core";
import { parkedCars, type ParkedCar } from "../../shared/midtownCorner";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { Colliders } from "../props/colliders";
import type { ParkingLot } from "./parkingData";
import { buildCarMesh, buildFarCarMesh } from "./vehicleMeshes";

type HeightAt = (x: number, z: number) => number;
const P = CONFIG.midtown.parked;
interface LotCars { near: Mesh[]; far: Mesh; x0: number; x1: number; z0: number; z1: number }

/** Pure: a car's transform, wheels on the paving. */
function place(c: ParkedCar, groundAt: HeightAt): Matrix {
  const d = 1.4, across = 0.8, sin = Math.sin(c.yaw), cos = Math.cos(c.yaw);
  const front = groundAt(c.x + sin * d, c.z + cos * d), back = groundAt(c.x - sin * d, c.z - cos * d), left = groundAt(c.x - cos * across, c.z + sin * across), right = groundAt(c.x + cos * across, c.z - sin * across);
  return Matrix.Compose(Vector3.One(), Quaternion.RotationYawPitchRoll(c.yaw, -Math.atan2(front - back, 2 * d), Math.atan2(right - left, 2 * across)), new Vector3(c.x, (front + back) / 2 + CONFIG.massing.groundPaint.lift, c.z));
}

/** The cars of the lots round campus. There are thousands, so a lot has meshes only while you are near it. */
export function loadLotCars(scene: Scene, groundAt: HeightAt, lots: readonly ParkingLot[], colliders?: Colliders): System {
  const L = CONFIG.parkingLots, groups = new Map<string, ParkedCar[]>(); // a big lot is shown a piece at a time
  for (const l of lots) for (const [x, z, yaw, variant] of l.cars) { const k = `${l.id} ${Math.floor(x / L.piece)},${Math.floor(z / L.piece)}`, had = groups.get(k), car = { lot: l.id, x, z, yaw, variant }; if (had) had.push(car); else groups.set(k, [car]); }
  const all = [...groups.values()].map((cars) => {
    const xs = cars.map((c) => c.x), zs = cars.map((c) => c.z);
    return { cars, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), shown: "none" as "none" | "far" | "near", meshes: [] as Mesh[] };
  }), solid = new Set<object>();
  const instance = (mesh: Mesh, list: readonly ParkedCar[], paint?: true): Mesh => {
    const data = new Float32Array(list.length * 16);
    list.forEach((c, i) => place(c, groundAt).copyToArray(data, i * 16));
    mesh.thinInstanceSetBuffer("matrix", data, 16, true);
    if (paint) mesh.thinInstanceSetBuffer("color", new Float32Array(list.flatMap((c) => [...P.variants[c.variant]![1], 1])), 4, true);
    mesh.thinInstanceRefreshBoundingInfo(); mesh.isVisible = true; mesh.receiveShadows = true; mesh.freezeWorldMatrix(); mesh.setEnabled(true); return mesh;
  };
  return {
    update() {
      const eye = scene.activeCamera?.globalPosition;
      if (!eye) return;
      for (const lot of all) {
        const away = Math.hypot(Math.max(lot.x0 - eye.x, 0, eye.x - lot.x1), Math.max(lot.z0 - eye.z, 0, eye.z - lot.z1));
        const slack = lot.shown === "near" ? 1.15 : 1, want = away < L.near * slack ? "near" : away < L.far * (lot.shown === "none" ? 1 : 1.1) ? "far" : "none";
        if (want === lot.shown) continue;
        for (const m of lot.meshes) m.dispose();
        lot.shown = want;
        lot.meshes = want === "none" ? [] : want === "far" ? [instance(buildFarCarMesh(scene), lot.cars, true)] : P.variants.flatMap(([kind, color], v) => { const mine = lot.cars.filter((c) => c.variant === v); return mine.length ? [instance(buildCarMesh(scene, [...color], kind), mine)] : []; });
        if (want !== "none" && !solid.has(lot)) { // the ground under them is loaded by now
          solid.add(lot);
          for (const c of lot.cars) for (const e of [-1, 1]) colliders?.add({ x: c.x + Math.sin(c.yaw) * P.colliderAt * e, z: c.z + Math.cos(c.yaw) * P.colliderAt * e, r: P.colliderR, y0: groundAt(c.x, c.z), h: P.height });
        }
        return; // one lot a frame
      }
    },
  };
}

export function loadParkedCars(scene: Scene, groundAt: HeightAt, colliders?: Colliders): System {
  const cars = parkedCars(P.share, P.variants.length), lots: LotCars[] = [];
  const instance = (mesh: Mesh, name: string, list: readonly ParkedCar[]): Mesh => {
    const data = new Float32Array(list.length * 16);
    list.forEach((c, i) => place(c, groundAt).copyToArray(data, i * 16));
    mesh.name = name;
    mesh.thinInstanceSetBuffer("matrix", data, 16, true);
    mesh.thinInstanceRefreshBoundingInfo();
    mesh.isVisible = true;
    mesh.receiveShadows = true;
    mesh.freezeWorldMatrix();
    mesh.setEnabled(false);
    return mesh;
  };
  for (const lot of new Set(cars.map((c) => c.lot))) {
    const mine = cars.filter((c) => c.lot === lot), xs = mine.map((c) => c.x), zs = mine.map((c) => c.z);
    const near = P.variants.flatMap(([kind, color], v) => {
      const list = mine.filter((c) => c.variant === v);
      return list.length ? [instance(buildCarMesh(scene, [...color], kind), `parked_${lot}_${v}`, list)] : [];
    });
    const far = instance(buildFarCarMesh(scene), `parkedFar_${lot}`, mine);
    far.thinInstanceSetBuffer("color", new Float32Array(mine.flatMap((c) => [...P.variants[c.variant]![1], 1])), 4, true);
    lots.push({ near, far, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) });
    for (const c of mine) for (const e of [-1, 1])
      colliders?.add({ x: c.x + Math.sin(c.yaw) * P.colliderAt * e, z: c.z + Math.cos(c.yaw) * P.colliderAt * e, r: P.colliderR, y0: groundAt(c.x, c.z), h: P.height });
  }
  return {
    update() {
      const eye = scene.activeCamera?.globalPosition;
      if (!eye) return;
      for (const lot of lots) {
        const away = Math.hypot(Math.max(lot.x0 - eye.x, 0, eye.x - lot.x1), Math.max(lot.z0 - eye.z, 0, eye.z - lot.z1), eye.y - groundAt(lot.x0, lot.z0));
        const close = away < P.detail, seen = away < P.drawDistance;
        if (lot.far.isEnabled(false) !== (seen && !close)) lot.far.setEnabled(seen && !close);
        for (const m of lot.near) if (m.isEnabled(false) !== close) m.setEnabled(close);
      }
    },
  };
}

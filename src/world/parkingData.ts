// The parking lots round campus: outlines, lines between the stalls and who is parked, from public/world/parking.json (tools/build/parking.ts).
import { worldJson } from "../core/worldJson";

export interface ParkingLot { id: string; ring: [number, number][]; /** Each line from (x, z) to (x, z). */ lines: [number, number, number, number][]; /** x, z, heading, paint. */ cars: [number, number, number, number][] }
let asked: Promise<ParkingLot[]> | undefined;
export const loadParking = (): Promise<ParkingLot[]> => (asked ??= worldJson<ParkingLot[]>("parking.json").catch(() => []));

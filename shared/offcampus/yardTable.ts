import type { PongTable } from "../pongTables";
import type { houseDetails } from "./houseDetails";

/** The table alone: src/systems/beerPong.ts sets the cups out on it, since they come and go. */
export function pongTable(
  { box, beam }: Pick<ReturnType<typeof houseDetails>, "box" | "beam">,
  { u: px, w: pz, floor, top }: PongTable,
) {
  box(px, pz, top - 0.065, 0.84, 2.44, 0.065, "recTurf");
  box(px, pz, top, 0.8, 0.028, 0.007, "white");
  for (const side of [-1, 1]) {
    box(px + side * 0.399, pz, top, 0.027, 2.44, 0.009, "white");
    box(px, pz + side * 1.2, top, 0.8, 0.027, 0.009, "white");
    for (const x of [-0.31, 0.31])
      beam(
        [px + x, pz + side * 1.01, floor],
        [px + x, pz + side * 0.64, top - 0.06],
        0.052,
      );
  }
}

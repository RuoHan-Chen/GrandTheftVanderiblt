// npx tsx tools/build/chaffinTrees.ts
// Trees between the Chaffin Place blocks. The campus survey has every trunk there, so the lidar only extras go: they are echoes off the
// towers, the tie beams and the shrubs. Trunks the settle step pushed off a planter or bed return to their surveyed spot. The full tree
// build (trees.ts) runs this last. On its own it patches public/world/trees.json, for checkouts without the survey files.
import { readFileSync, writeFileSync } from "node:fs";
import { CHAFFIN_GRID } from "../../shared/chaffinSite";
import { gridPoint, toGrid } from "../../shared/grid";
import type { TreeOut } from "./inventory";

const BLOCK = { u: [-867, -796.5], w: [-212, -134] } as const;
/** Felled between the 2022 and the 2026 city aerial. */
const FELLED = [["Celtis", -796, -149.3]] as const;
/** Surveyed trunks: genus, u, w, and the crown radius where the photos show a wider tree than the trunk suggests. */
export const CHAFFIN_TREES: readonly (readonly [genus: string, u: number, w: number, crown?: number])[] = [
  ["Acer", -826.16, -157.1, 3.1], ["Acer", -827.82, -173.03, 2.6], ["Acer", -829.7, -175.42, 2.6], ["Gleditsia", -845.95, -158.11], ["Koelreuteria", -854.25, -153.12],
  ["Gleditsia", -849.33, -163.02], ["Koelreuteria", -845.21, -163.22], ["Cercis", -842.33, -133.23],
];
const REACH = 2; // m between a surveyed spot and where the settle step left its tree

export function fitChaffinTrees<T extends TreeOut>(trees: readonly T[]): T[] {
  const at = trees.map((t) => toGrid(CHAFFIN_GRID, t.x, t.z));
  const near = (genus: string, u: number, w: number): T | undefined => trees
    .map((t, i) => ({ t, d: Math.hypot(at[i]![0] - u, at[i]![1] - w) })).filter(({ t, d }) => t.genus === genus && d < REACH).sort((a, b) => a.d - b.d)[0]?.t;
  const felled = new Set(FELLED.map(([genus, u, w]) => near(genus, u, w)));
  const placed = new Map(CHAFFIN_TREES.map(([genus, u, w, crownRadius]) => {
    const [x, z] = gridPoint(CHAFFIN_GRID, u, w).map((v) => +v.toFixed(2)) as [number, number];
    return [near(genus, u, w), { x, z, ...(crownRadius ? { crownRadius } : {}) }];
  }));
  return trees.flatMap((t, i) => {
    const [u, w] = at[i]!, inBlock = u > BLOCK.u[0] && u < BLOCK.u[1] && w > BLOCK.w[0] && w < BLOCK.w[1];
    return felled.has(t) || (inBlock && !t.genus) ? [] : [{ ...t, ...placed.get(t) }];
  });
}

if (process.argv[1]?.endsWith("chaffinTrees.ts")) {
  const file = "public/world/trees.json", data = JSON.parse(readFileSync(file, "utf8")) as { trees: TreeOut[] }, trees = fitChaffinTrees(data.trees);
  console.log(`${data.trees.length - trees.length} trees removed from Chaffin Place`);
  writeFileSync(file, JSON.stringify({ ...data, trees }));
}

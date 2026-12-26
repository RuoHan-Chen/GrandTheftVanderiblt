// The ground as the game shapes it on load (src/world/terrain.ts): the baked grids, graded along the paths, then cut for sunken courts.
import { readFileSync } from "node:fs";
import { isDeckWay, openUnder } from "../shared/roadBridges";
import { CONFIG } from "../src/core/config";
import { gradeToPaths, type GradePath } from "../src/world/pathGrading";
import { isPeabodyBridgeWay, repairPeabodyTerrainChunk } from "../src/world/peabodyBridgeLayout";
import { applyTerrainCuts } from "../src/world/terrainCuts";
import { decodeChunk, TerrainHeights } from "../src/world/terrainMath";

export function gameTerrain(): TerrainHeights {
  const read = (file: string): Buffer => readFileSync(`public/world/${file}`);
  const heights = new TerrainHeights();
  const { chunks } = JSON.parse(read("terrain.json").toString()) as { chunks: { cx: number; cz: number; terrain: string }[] };
  for (const { cx, cz, terrain } of chunks) {
    const b = read(terrain);
    heights.set(cx, cz, repairPeabodyTerrainChunk(cx, cz, decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)));
  }
  openUnder(heights);
  gradeToPaths(heights, JSON.parse(read("paths.json").toString()) as GradePath[], { ...CONFIG.terrain.pathGrade, skip: (id) => isPeabodyBridgeWay(id) || isDeckWay(id) });
  applyTerrainCuts(heights);
  return heights;
}

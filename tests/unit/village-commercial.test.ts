import { readFileSync } from "node:fs";
import { Ray, Vector3 } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { gridPoint } from "../../shared/grid";
import { emptyMesh, type MeshData } from "../../src/world/buildingGeometry";
import { appendBuildingGeometry, type BuildingJson, type SpecJson } from "../../src/world/buildings";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";

const ID = "way/234871502";
const GRID = 97.1;
const CENTER_W = 918;

function hit(mesh: MeshData, origin: Vector3, direction: Vector3): number {
  const ray = new Ray(origin, direction);
  let closest = Infinity;
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const [a, b, c] = mesh.indices.slice(i, i + 3).map((index) => Vector3.FromArray(mesh.positions, index * 3));
    const intersection = ray.intersectsTriangle(a!, b!, c!);
    if (intersection) closest = Math.min(closest, intersection.distance);
  }
  return closest;
}

describe("Village at Vanderbilt commercial covered drive", () => {
  const buildings = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as BuildingJson[];
  const specs = JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as SpecJson[];
  const building = buildings.find((b) => b.id === ID)!;
  const spec = specs.find((s) => s.id === ID)!;
  const walls = emptyMesh(), roofs = emptyMesh();
  appendBuildingGeometry(walls, roofs, building, spec, () => 0);

  it("keeps the drive centerline open through the arch", () => {
    const a = gridPoint(GRID, 341, CENTER_W), b = gridPoint(GRID, 378, CENTER_W);
    const direction = new Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize();
    const origin = new Vector3(a[0], 3.55, a[1]);
    expect(Math.min(hit(walls, origin, direction), hit(roofs, origin, direction))).toBeGreaterThan(34);
  });

  it("matches the mesh floor to the walk collision surface", () => {
    const floorAt = buildingWalkSurfaces([building], new Map([[ID, spec]]), () => 0);
    for (const u of [342, 350, 360, 370, 377]) {
      const [x, z] = gridPoint(GRID, u, CENTER_W);
      const expected = 1.573 + (2.241 - 1.573) * (u - 342) / 35;
      const distance = hit(roofs, new Vector3(x, expected + 1.1, z), Vector3.Down());
      expect(expected + 1.1 - distance).toBeCloseTo(expected, 3);
      expect(floorAt(x, z)).toBeCloseTo(expected, 3);
    }
  });
});

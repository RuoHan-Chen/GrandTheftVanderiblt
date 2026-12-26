// An exit can open onto a vestibule a few steps above its storey: the doorway's floor height moves up by its rise.
import { describe, expect, it } from "vitest";
import { layoutInterior, type InteriorPlan } from "../../shared/interiorPlan";
import { buildPlanInterior, PLAN_DIMS } from "../../src/world/planInterior";
import { TEST_PLAN } from "../fixtures/testInterior";

const raised = (rise: number): InteriorPlan => ({
  ...TEST_PLAN,
  floors: TEST_PLAN.floors.map((f) => ({ ...f, walls: f.walls.map((w) => ({ ...w, openings: w.openings?.map((o) => (o.kind === "exit" ? { ...o, rise } : o)) })) })),
});

describe("exit rise", () => {
  it("keeps exits at their storey by default", () => {
    expect(layoutInterior(TEST_PLAN, PLAN_DIMS).exits.every((e) => e.rise === 0)).toBe(true);
  });

  it("lifts a raised exit's doorway by its rise, and nothing else", () => {
    const flat = buildPlanInterior(TEST_PLAN).exits, up = buildPlanInterior(raised(0.6)).exits;
    expect(up.length).toBeGreaterThan(0);
    expect(up).toHaveLength(flat.length);
    for (const [i, e] of up.entries()) {
      expect(e.y).toBeCloseTo(flat[i]!.y + 0.6, 6);
      expect([e.x, e.z]).toEqual([flat[i]!.x, flat[i]!.z]);
    }
  });
});

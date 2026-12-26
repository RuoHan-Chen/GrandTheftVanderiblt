import { describe, expect, it } from "vitest";
import { INTERIOR_PLANS } from "../../shared/interiors";

describe("interiors marked in progress", () => {
  it("marks only ESB", () => {
    expect(INTERIOR_PLANS.filter(p => p.inProgress).map(p => p.slug)).toEqual(["esb"]);
  });
});

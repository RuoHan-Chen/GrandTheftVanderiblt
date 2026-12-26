// Guards the /buildings page: finished building work must be recorded in docs/building-status.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { mergeStatus, parseStatusFile, scoreText, type StatusFile } from "../../shared/buildingStatus";
import { specFor } from "../../shared/buildingSpecs";
import { INTERIOR_PLANS } from "../../shared/interiors";
import { CONFIG } from "../../src/core/config";
import { withAdditions } from "../../tools/build/additions";
import { broadwayInputs, osmToInputs, roadInputs } from "../../tools/build/specs";

const slugs = (dir: string, ext: string): string[] =>
  readdirSync(dir).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length));

const files: StatusFile[] = slugs("docs/building-status", ".json").map((slug) =>
  parseStatusFile(slug, JSON.parse(readFileSync(`docs/building-status/${slug}.json`, "utf8"))));
const recorded = new Set(files.flatMap((f) => f.places.flatMap((p) => p.buildings)));
const inputs = [...osmToInputs(withAdditions(JSON.parse(readFileSync("data/osm/campus.json", "utf8")).elements)), ...broadwayInputs().filter((b) => b.id.startsWith("way/")), ...roadInputs()]; // lots the map lacks have no id to list

const HOW = "Add it to docs/building-status (see the README there) so the /buildings page turns it green.";

describe("building status", () => {
  it("lets a later file update a place and keep its earlier pushes", () => {
    const place = (score: number | null, push: string) => ({ name: "Hall", buildings: ["way/1"], score, pushes: [push] });
    const rows = mergeStatus([
      parseStatusFile("b", { date: "2026-12-09", places: [place(92, "Dec 9: refit")] }),
      parseStatusFile("a", { date: "2026-12-05", places: [place(67, "Dec 5: first fit")] }),
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.pushes).toEqual(["Dec 5: first fit", "Dec 9: refit"]);
    expect(scoreText(rows[0]!)).toBe("92/100");
  });

  it("rejects a bad file with the reason", () => {
    expect(() => parseStatusFile("x", { date: "Dec 9", places: [] })).toThrow("YYYY-MM-DD");
    expect(() => parseStatusFile("x", { date: "2026-12-09", places: [{ name: "Hall", buildings: ["Hall"], score: null }] }))
      .toThrow("not an OSM id");
    expect(() => parseStatusFile("x", { date: "2026-12-09", places: [{ name: "Hall", buildings: ["way/1"], score: 120 }] }))
      .toThrow("score");
    expect(() => parseStatusFile("x", { date: "2026-12-09", places: [{ name: "Hall", buildings: ["way/1"], score: 50, done: "no" }] }))
      .toThrow("boolean");
  });

  it("defaults done to true and lets a later file mark a place done", () => {
    const rows = mergeStatus([
      parseStatusFile("a", { date: "2026-12-08", places: [{ name: "House", buildings: ["way/1"], score: 60, done: false }] }),
      parseStatusFile("b", { date: "2026-12-15", places: [{ name: "House", buildings: ["way/1"], score: null }] }),
    ]);
    expect(rows[0]!.done).toBe(true);
    const wip = parseStatusFile("c", { date: "2026-12-08", places: [{ name: "House", buildings: ["way/1"], score: 60, done: false }] });
    expect(wip.places[0]!.done).toBe(false);
  });

  it("only lists buildings that exist", () => {
    const known = new Set(inputs.map((i) => i.id));
    expect([...recorded].filter((id) => !known.has(id))).toEqual([]);
  });

  it("has a status file for every fit report", () => {
    const have = new Set(files.map((f) => f.slug));
    expect(slugs("docs/fit-reports", ".md").filter((s) => !have.has(s)), HOW).toEqual([]);
  });

  it("records every building with hand-written massing", () => {
    const missing = inputs.filter((i) => specFor(i).massing && !recorded.has(i.id)).map((i) => `${i.id} ${i.name ?? ""}`);
    expect(missing, HOW).toEqual([]);
  });

  it("records every building with an interior", () => {
    const ids = Object.entries(CONFIG).filter(([key]) => key.endsWith("Interior")).flatMap(([, v]) => {
      const c = v as { buildingId?: string; blocks?: readonly string[] };
      return c.buildingId ? [c.buildingId] : [...(c.blocks ?? [])];
    }).concat(INTERIOR_PLANS.map((p) => p.buildingId));
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.filter((id) => !recorded.has(id)), HOW).toEqual([]);
  });
});

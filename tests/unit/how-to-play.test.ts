import { describe, expect, it } from "vitest";
import { guideSteps, newsSteps, newsView, NEWS_ID, splitKeys, stepAfter, type GuideKeys } from "../../src/ui/howToPlayData";
import { SLOTS } from "../../src/ui/hotbarMath";

const keys: GuideKeys = { swing: "R", glider: "Z", dive: "Q", map: "M" };

describe("how to play guide", () => {
  const steps = guideSteps(keys);
  it("covers walking, modes, swinging, the map, talking and pausing in order", () => {
    expect(steps.map((s) => s.id)).toEqual(["walk", "modes", "swing", "map", "talk", "pause"]);
    for (const s of steps) {
      expect(s.title.length).toBeGreaterThan(0);
      expect(s.body.length).toBeGreaterThan(0);
      expect(s.figures.length).toBeGreaterThan(0);
    }
  });
  it("shows every hotbar slot on the modes step with its number", () => {
    const slots = steps[1]!.figures.flatMap((f) => (f.kind === "slot" ? [f] : []));
    expect(slots.map((f) => f.mode)).toEqual([...SLOTS.map((s) => s.id), "meteor"]);
    expect(slots.map((f) => f.number)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8"]);
    expect(slots.map((f) => f.mode)).toContain("squirrel");
  });
  it("explains both marker shapes and uses the swing, glider and dive keys it is given", () => {
    const swing = steps[2]!;
    const text = swing.body.join(" ");
    expect(swing.figures.filter((f) => f.kind === "marker").map((f) => f.kind === "marker" && f.shape)).toEqual(["swing", "zip"]);
    expect(text).toContain("[R]");
    expect(text).toContain("[Z]");
    expect(text).toContain("[Q]");
    const rebound = guideSteps({ ...keys, swing: "F" })[2]!.body.join(" ");
    expect(rebound).toContain("[F]");
    expect(rebound).not.toContain("[R]");
  });
  it("mentions only that M opens the map", () => {
    expect(steps[3]!.body.join(" ")).toContain("[M]");
  });
  it("mentions Esc on the last step", () => {
    expect(steps.at(-1)!.body.join(" ")).toContain("[Esc]");
  });
});

describe("splitKeys", () => {
  it("turns bracketed names into keycap parts", () => {
    expect(splitKeys("Press [M] to open")).toEqual([{ text: "Press " }, { key: "M" }, { text: " to open" }]);
    expect(splitKeys("[W] [A]")).toEqual([{ key: "W" }, { text: " " }, { key: "A" }]);
  });
  it("leaves plain and unclosed text alone", () => {
    expect(splitKeys("no keys")).toEqual([{ text: "no keys" }]);
    expect(splitKeys("open [M")).toEqual([{ text: "open [M" }]);
    expect(splitKeys("")).toEqual([]);
  });
});

describe("stepAfter", () => {
  it("moves one step and stays in range", () => {
    expect(stepAfter(0, 1, 5)).toBe(1);
    expect(stepAfter(4, 1, 5)).toBe(4);
    expect(stepAfter(0, -1, 5)).toBe(0);
    expect(stepAfter(3, -1, 5)).toBe(2);
  });

  it("teaches web swing as a click, with the key only as a fallback", () => {
    const swing = guideSteps(keys).find((x) => x.id === "swing")!;
    expect(swing.body.join(" ")).toContain("[Click]");
    expect(swing.body[0]).not.toContain("[R]");
    expect(swing.body.join(" ")).toContain("No mouse? Hold [R]");
    expect(swing.figures.some((f) => f.kind === "mouse" && f.button === "left")).toBe(true);
  });
});

describe("newsView", () => {
  it("shows each news id on the first two joins only", () => {
    expect(newsView(undefined, undefined, 2)).toBe(1);
    expect(newsView(NEWS_ID, 1, 2)).toBe(2);
    expect(newsView(NEWS_ID, 2, 2)).toBeNull();
    expect(newsView(NEWS_ID, undefined, 2)).toBe(2); // saved before the count existed
    expect(newsView("an-older-week", 2, 2)).toBe(1);
  });
});

describe("newsSteps on a phone", () => {
  it("names on screen buttons, never keys or the mouse", () => {
    const text = newsSteps({ swing: "R", glider: "", dive: "", map: "" }, true).flatMap((s) => s.body).join(" ");
    expect(text).not.toMatch(/Press|press|Click|mouse|\[(E|L|R|Space)\]/);
  });
});

describe("newsSteps games", () => {
  const steps = newsSteps({ swing: "R", glider: "", dive: "", map: "M" });
  it("gives each game a PLAY spot and names its ring in the map color", () => {
    const games = steps.filter((s) => s.play);
      expect(games.map((s) => s.id)).toEqual(["kick", "basketball", "volleyball", "disc", "spikeball", "frisbee", "beerPong", "kart"]);
    for (const s of games) {
      expect(Number.isFinite(s.play!.x + s.play!.z + s.play!.yaw)).toBe(true);
      expect(s.color).toBeDefined();
      expect(splitKeys(s.body[0]!).some((p) => "mark" in p)).toBe(true);
    }
  });
});

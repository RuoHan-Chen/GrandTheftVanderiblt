import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { splitKeys } from "../../src/ui/howToPlayData";
import {
  markSportGuideSeen,
  shouldShowSportGuide,
  SPORT_GUIDE_IDS,
  sportGuideForMode,
  sportGuideHeading,
  sportGuideSteps,
  type SportGuideId,
} from "../../src/ui/sportGuides";

const EXPECTED_IDS: readonly SportGuideId[] = [
  "kick",
  "basketball",
  "volley",
  "disc",
  "spikeball",
  "frisbee",
  "dash",
  "kart",
  "beerPong",
];

const EXPECTED_COLORS: Readonly<Record<SportGuideId, string>> = {
  kick: CONFIG.ui.sportColors.fieldGoal,
  basketball: CONFIG.ui.sportColors.basketball,
  volley: CONFIG.ui.sportColors.volleyball,
  disc: CONFIG.ui.sportColors.discGolf,
  spikeball: CONFIG.ui.sportColors.spikeball,
  frisbee: CONFIG.ui.sportColors.frisbee,
  dash: CONFIG.ui.sportColors.dash,
  kart: CONFIG.kartRace.color,
  beerPong: CONFIG.ui.sportColors.beerPong,
};

const EXPECTED_PHOTO_BASES: Readonly<Record<SportGuideId, string>> = {
  kick: "kick",
  basketball: "basketball",
  volley: "volleyball",
  disc: "disc",
  spikeball: "spikeball",
  frisbee: "frisbee",
  dash: "dash",
  kart: "kart",
  beerPong: "beerpong",
};

describe("SPORT_GUIDE_IDS and sportGuideForMode", () => {
  it("lists all 9 campus sports", () => {
    expect(SPORT_GUIDE_IDS).toEqual(EXPECTED_IDS);
  });

  it("maps each sport mode kind to itself and non-sport modes to null", () => {
    for (const id of SPORT_GUIDE_IDS) {
      expect(sportGuideForMode(id)).toBe(id);
    }
    for (const other of ["race", "tag", "snow", "solo", "", "volleyball", "discGolf", "karts"]) {
      expect(sportGuideForMode(other)).toBeNull();
    }
  });
});

describe("sportGuideHeading", () => {
  it("returns short uppercase headings starting with HOW TO PLAY:", () => {
    for (const id of SPORT_GUIDE_IDS) {
      const heading = sportGuideHeading(id);
      expect(heading).toMatch(/^HOW TO PLAY: [A-Z0-9 -]+$/);
      expect(heading).toBe(heading.toUpperCase());
    }
  });
});

describe("sportGuideSteps", () => {
  it("provides exactly 2 steps with matching color, highlights, and valid /news photo paths", () => {
    for (const touch of [false, true]) {
      for (const id of SPORT_GUIDE_IDS) {
        const steps = sportGuideSteps(id, touch);
        expect(steps).toHaveLength(2);
        const base = EXPECTED_PHOTO_BASES[id];
        steps.forEach((step, idx) => {
          expect(step.id.length).toBeGreaterThan(0);
          expect(step.title.length).toBeGreaterThan(0);
          expect(step.body.length).toBeGreaterThan(0);
          expect(step.color).toBe(EXPECTED_COLORS[id]);
          expect(step.figures).toHaveLength(1);
          const fig = step.figures[0]!;
          expect(fig.kind).toBe("photo");
          if (fig.kind === "photo") {
            expect(fig.src).toMatch(/^\/news\/.+\.jpg$/);
            expect(fig.src).toBe(`/news/${base}-${idx + 1}.jpg`);
            expect(fig.caption.length).toBeGreaterThan(0);
          }
          const hasMark = step.body.some((line) => splitKeys(line).some((part) => "mark" in part));
          expect(hasMark).toBe(true);
        });
      }
    }
  });

  it("uses actual phone buttons and avoids keyboard/mouse words on touch", () => {
    const forbidden = /Press|press|Click|mouse|\[(E|L|K|Space|R)\]/;
    for (const id of SPORT_GUIDE_IDS) {
      const steps = sportGuideSteps(id, true);
      const bodyText = steps.flatMap((s) => s.body).join(" ");
      const captionText = steps.flatMap((s) => s.figures.map((f) => f.caption)).join(" ");
      expect(bodyText, id).not.toMatch(forbidden);
      expect(captionText, id).not.toMatch(forbidden);
    }

    const touchText = (id: SportGuideId): string => sportGuideSteps(id, true).flatMap((s) => s.body).join(" ");
    expect(touchText("kick")).toContain("[USE]");
    expect(touchText("basketball")).toContain("[SHOOT]");
    expect(touchText("basketball")).toContain("[FETCH]");
    expect(touchText("basketball")).toContain("[DROP]");
    expect(touchText("volley")).toContain("[HIT]");
    expect(touchText("volley")).toContain("[OVER]");
    expect(touchText("volley")).toContain("[JUMP]");
    expect(touchText("volley")).toContain("[LEAVE]");
    expect(touchText("disc")).toContain("[THROW]");
    expect(touchText("disc")).toContain("[CANCEL]");
    expect(touchText("spikeball")).toContain("[HIT]");
    expect(touchText("spikeball")).toContain("[SMASH]");
    expect(touchText("spikeball")).toContain("[LEAVE]");
    expect(touchText("frisbee")).toContain("[THROW]");
    expect(touchText("frisbee")).toContain("[CANCEL]");
    expect(touchText("kart")).toContain("laptop keyboard");
    expect(touchText("kart")).toContain("[RESET]");
    expect(touchText("kart")).toContain("[LEAVE]");
  });

  it("contains no em dashes anywhere", () => {
    for (const touch of [false, true]) {
      for (const id of SPORT_GUIDE_IDS) {
        expect(sportGuideHeading(id)).not.toContain("\u2014");
        for (const step of sportGuideSteps(id, touch)) {
          expect(step.title).not.toContain("\u2014");
          for (const line of step.body) expect(line).not.toContain("\u2014");
          for (const fig of step.figures) expect(fig.caption).not.toContain("\u2014");
        }
      }
    }
  });
});

describe("shouldShowSportGuide and markSportGuideSeen", () => {
  it("reports unseen until marked and handles undefined input", () => {
    expect(shouldShowSportGuide(undefined, "kick")).toBe(true);
    expect(shouldShowSportGuide([], "kick")).toBe(true);
    expect(shouldShowSportGuide(["basketball"], "kick")).toBe(true);
    expect(shouldShowSportGuide(["kick"], "kick")).toBe(false);
  });

  it("never mutates the input array and avoids duplicates", () => {
    const initial: readonly string[] = Object.freeze(["kick"]);
    const added = markSportGuideSeen(initial, "basketball");
    expect(added).toEqual(["kick", "basketball"]);
    expect(initial).toEqual(["kick"]);

    const dup = markSportGuideSeen(added, "kick");
    expect(dup).toEqual(["kick", "basketball"]);
    expect(dup).not.toBe(added);

    expect(markSportGuideSeen(undefined, "kart")).toEqual(["kart"]);
  });
});

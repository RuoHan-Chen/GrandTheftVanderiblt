import { K1_LAPS } from "../../shared/k1Track";
import { CONFIG } from "../core/config";
import type { GuideFigure, GuideStep } from "./howToPlayData";

// Pure data for the first-time "How to Play" popup shown when starting each campus sport.

export type SportGuideId = "kick" | "basketball" | "volley" | "disc" | "spikeball" | "frisbee" | "dash" | "kart" | "beerPong";

export const SPORT_GUIDE_IDS: readonly SportGuideId[] = [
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

const SPORT_GUIDE_SET = new Set<string>(SPORT_GUIDE_IDS);

const HEADINGS: Readonly<Record<SportGuideId, string>> = {
  kick: "HOW TO PLAY: FIELD GOALS",
  basketball: "HOW TO PLAY: BASKETBALL",
  volley: "HOW TO PLAY: VOLLEYBALL",
  disc: "HOW TO PLAY: DISC GOLF",
  spikeball: "HOW TO PLAY: SPIKEBALL",
  frisbee: "HOW TO PLAY: FRISBEE CATCH",
  dash: "HOW TO PLAY: TRACK DASH",
  kart: "HOW TO PLAY: GO-KARTS",
  beerPong: "HOW TO PLAY: BEER PONG",
};

const COLORS: Readonly<Record<SportGuideId, string>> = {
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

const photo = (base: string, n: 1 | 2, caption: string): readonly GuideFigure[] => [
  { kind: "photo", src: `/news/${base}-${n}.jpg`, caption },
];

/** Maps a started mode kind to its sport guide id, or null for non-sport modes. */
export function sportGuideForMode(kind: string): SportGuideId | null {
  return SPORT_GUIDE_SET.has(kind) ? (kind as SportGuideId) : null;
}

/** Uppercase heading shown at the top of a sport's how-to-play popup. */
export function sportGuideHeading(id: SportGuideId): string {
  return HEADINGS[id];
}

/** True when the player has not yet seen the guide for this sport. */
export function shouldShowSportGuide(seen: readonly string[] | undefined, id: SportGuideId): boolean {
  return !seen || !seen.includes(id);
}

/** Returns a new seen list containing id without mutating the input array. */
export function markSportGuideSeen(seen: readonly string[] | undefined, id: SportGuideId): string[] {
  if (!seen) return [id];
  return seen.includes(id) ? [...seen] : [...seen, id];
}

/** Two concise steps per sport: controls first, then scoring, tips and how to finish. */
export function sportGuideSteps(id: SportGuideId, touch = false): readonly GuideStep[] {
  const color = COLORS[id];
  const B = CONFIG.basketball;
  const K = CONFIG.fieldGoal;
  const V = CONFIG.lawnGames.volley;
  const S = CONFIG.spikeball;
  const D = CONFIG.discGolf;
  const T = CONFIG.dash;

  switch (id) {
    case "kick":
      return [
        {
          id: "kick-play",
          title: "Tee up and time your kick",
          color,
          body: touch
            ? [
                "Walk on the field to pick your spot, then tap [USE] to tee up the ball.",
                "Tap [USE] again to stop the sweeping needle in the {green zone} or dead center for a perfect kick.",
              ]
            : [
                "Walk on the field to pick your spot, then press [E] or [Click] to tee up the ball.",
                "Press [E] or [Click] again to stop the sweeping needle in the {green zone}. Move with [W] [A] [S] [D] while aiming to pick the ball back up.",
              ],
          figures: photo("kick", 1, "Lining up a kick with the aim fan"),
        },
        {
          id: "kick-score",
          title: "Scoring and streaks",
          color,
          body: touch
            ? [
                `Walk back farther for more points. Greens in a row build a multiplier up to {x${K.stack.max}}, and a perfect counts as two.`,
                "Walk off the field to finish and see your final score.",
              ]
            : [
                `Walk back farther for more points. Greens in a row build a multiplier up to {x${K.stack.max}}, and a perfect counts as two.`,
                "Press [L] or walk off the field to finish and see your final score.",
              ],
          figures: photo("kick", 2, "The ball on its way to the uprights"),
        },
      ];

    case "basketball":
      return [
        {
          id: "basketball-play",
          title: "Hold and release in the green",
          color,
          body: touch
            ? [
                "Face a hoop, hold [SHOOT] to fill the meter, and let go inside the {green zone}.",
                "Tap [FETCH] to get a loose ball back, or tap [DROP] while holding to put it down.",
              ]
            : [
                "Face a hoop, hold [Click] to fill the meter, and let go inside the {green zone}.",
                "Press [E] or right-click to fetch a loose ball, or press [E] while holding to drop it.",
              ],
          figures: photo("basketball", 1, "Filling the shot meter"),
        },
        {
          id: "basketball-score",
          title: "Distance, fire and stopping",
          color,
          body: touch
            ? [
                `Shots beyond ${B.threeM} m count as 3, and every ${B.timesM} m adds another multiplier. Make ${B.fire.streak} in a row to catch {fire} with a wider green zone.`,
                "Walk off the court to stop and save your best streak.",
              ]
            : [
                `Shots beyond ${B.threeM} m count as 3, and every ${B.timesM} m adds another multiplier. Make ${B.fire.streak} in a row to catch {fire} with a wider green zone.`,
                "Press [L] or walk off the court to stop and save your best streak.",
              ],
          figures: photo("basketball", 2, "The ball arcing toward the hoop"),
        },
      ];

    case "volley":
      return [
        {
          id: "volley-play",
          title: "Serve and rally 3 on 3",
          color,
          body: touch
            ? [
                "Step behind the end line and hold [HIT] to serve, letting go in the {zone}.",
                "Run to the gold ring and tap [HIT] to bump or set, [OVER] to send it straight over, or [JUMP] near the net to spike.",
              ]
            : [
                "Step behind the end line and hold [Click] to serve, letting go in the {zone}.",
                "Run to the gold ring and [Click] or press [F] to hit, right-click to send it straight over, or tap [Space] near the net to jump and spike.",
              ],
          figures: photo("volleyball", 1, "Holding to serve until the bar hits green"),
        },
        {
          id: "volley-score",
          title: "Three touches to win",
          color,
          body: touch
            ? [
                `Your team gets up to three touches to send the ball over the net. Matches are {first to ${V.points}}.`,
                "Let it drop if the landing ring says it is going out. Tap [LEAVE] or step off the court to exit.",
              ]
            : [
                `Your team gets up to three touches to send the ball over the net. Matches are {first to ${V.points}}.`,
                "Let it drop if the landing ring says it is going out. Press [L] or step off the court to exit.",
              ],
          figures: photo("volleyball", 2, "Returning the ball over the net"),
        },
      ];

    case "disc":
      return [
        {
          id: "disc-play",
          title: "Power up and curve your throw",
          color,
          body: touch
            ? [
                "Stand inside the gold ring, hold [THROW] to build power, and let go to launch toward the {target}.",
                "Steer left or right while holding to curve the disc, or tap [CANCEL] to abort the throw.",
              ]
            : [
                "Stand inside the gold ring, hold [Click] to build power, and let go to launch toward the {target}.",
                "Push [A] or [D] while holding to curve the disc, or right-click to cancel.",
              ],
          figures: photo("disc", 1, "Winding up with the flight path and target ring"),
        },
        {
          id: "disc-score",
          title: "Nine daily targets",
          color,
          body: touch
            ? [
                `Everyone plays the same {${D.round} targets} each day. Fewer throws earn more points, and faster rounds win ties.`,
                "The disc returns by itself after each shot. Walk away from the lawn to stop.",
              ]
            : [
                `Everyone plays the same {${D.round} targets} each day. Fewer throws earn more points, and faster rounds win ties.`,
                "Press [E] after a miss to call the disc back right away, or wait for it to return. Press [L] to stop.",
              ],
          figures: photo("disc", 2, "The disc flying toward the target"),
        },
      ];

    case "spikeball":
      return [
        {
          id: "spikeball-play",
          title: "Serve and play 2 on 2",
          color,
          body: touch
            ? [
                "Step back from the net and hold [HIT] to serve, letting go in the {zone}.",
                "Run to the gold ring and tap [HIT] to bump or set, or tap [SMASH] to hit the ball right away.",
              ]
            : [
                "Step back from the net and hold [Click] to serve, letting go in the {zone}.",
                "Run to the gold ring and [Click] or press [F] to hit, or right-click to smash right away.",
              ],
          figures: photo("spikeball", 1, "Smashing the ball onto the net"),
        },
        {
          id: "spikeball-score",
          title: "Rules and leaving",
          color,
          body: touch
            ? [
                `You get up to three touches before hitting the ball back onto the net. First to {${S.points}}, win by 2.`,
                "Avoid the rim, double hits, and two bad serves. Tap [LEAVE] or walk away to exit.",
              ]
            : [
                `You get up to three touches before hitting the ball back onto the net. First to {${S.points}}, win by 2.`,
                "Avoid the rim, double hits, and two bad serves. Press [L] or walk away to exit.",
              ],
          figures: photo("spikeball", 2, "Popping the ball up for your partner"),
        },
      ];

    case "beerPong":
      return [
        {
          id: "beerPong-play",
          title: "Aim, hold, let go in the green",
          color,
          body: touch
            ? [
                "Drag to put the {ring} over a cup, hold [THROW] to build power, and let go in the {green zone}.",
                "The meter fills and empties again, so wait for it. Tap [CANCEL] to lower your arm.",
              ]
            : [
                "Look at a cup to put the {ring} over it, hold [Click] to build power, and let go in the {green zone}.",
                "The meter fills and empties again, so wait for it. Right-click lowers your arm.",
              ],
          figures: photo("beerpong", 1, "Lining up a throw at the last rack"),
        },
        {
          id: "beerPong-score",
          title: "Clear all ten cups",
          color,
          body: [
            "Two throws a turn, and both in gives them back. When they hit one of yours you drink it, and aiming gets harder.",
            touch ? "Win and tradition takes you to {Cook Out}. Tap [LEAVE] to walk away." : "Win and tradition takes you to {Cook Out}. Press [L] to walk away.",
          ],
          figures: photo("beerpong", 2, "Drinking one that they made"),
        },
      ];

    case "frisbee":
      return [
        {
          id: "frisbee-play",
          title: "Throw to the circle",
          color,
          body: touch
            ? [
                "Hold [THROW] to build power and let go to toss the disc to anyone in the {circle}.",
                "Steer left or right while holding to curve your throw, or tap [CANCEL] to abort.",
              ]
            : [
                "Hold [Click] to build power and let go to toss the disc to anyone in the {circle}.",
                "Push [A] or [D] while holding to curve your throw, or right-click to cancel.",
              ],
          figures: photo("frisbee", 1, "Winding up for a throw to a friend"),
        },
        {
          id: "frisbee-score",
          title: "Catch streaks and pickups",
          color,
          body: touch
            ? [
                "When a throw comes to you, run to the {ring} on the grass to catch it automatically and build your streak.",
                "Walk over a dropped disc to pick it up. Walk away from the lawn to leave.",
              ]
            : [
                "When a throw comes to you, run to the {ring} on the grass to catch it automatically and build your streak.",
                "Walk over a dropped disc to pick it up, or press [E] to call it back. Press [L] to leave.",
              ],
          figures: photo("frisbee", 2, "Running to catch an incoming throw"),
        },
      ];

    case "dash":
      return [
        {
          id: "dash-play",
          title: "Line up and sprint",
          color,
          body: touch
            ? [
                `Step into a {start ring} for the 100, 200, 400, or 800 m dash and get set for the ${T.countSec}-second countdown.`,
                "Sprint counterclockwise and stay on the track until you cross the finish line.",
              ]
            : [
                `Step into a {start ring} for the 100, 200, 400, or 800 m dash, press [E], and get set for the ${T.countSec}-second countdown.`,
                "Sprint counterclockwise and stay on the track until you cross the finish line.",
              ],
          figures: photo("dash", 1, "Getting set on the starting line"),
        },
        {
          id: "dash-score",
          title: "Lanes and restarts",
          color,
          body: touch
            ? [
                "Hold your {lane} on the 200 and 400 m; in the 800 m you can cut to the inside after the first bend.",
                "Personal bests and room records are saved when you finish. Step off the track to stop early.",
              ]
            : [
                "Hold your {lane} on the 200 and 400 m; in the 800 m you can cut to the inside after the first bend.",
                "Press [K] to return to the start ring or [L] to quit early.",
              ],
          figures: photo("dash", 2, "Running down the lane toward the finish"),
        },
      ];

    case "kart":
      return [
        {
          id: "kart-play",
          title: "Check in and launch on lights out",
          color,
          body: touch
            ? [
                "Racing needs a laptop keyboard to steer and accelerate on the track.",
                "If you join in the hall on a phone, wait for all five {red lights} to go out before starting.",
              ]
            : [
                "Press [E] at the desk to check in, then vote [1] for time trial or [2] for grid race.",
                "Your kart is held on the grid until all five {red lights} go out, then launches the instant they drop.",
              ],
          figures: photo("kart", 1, "Waiting for the five red lights on the grid"),
        },
        {
          id: "kart-score",
          title: "Laps, flags and marshals",
          color,
          body: touch
            ? [
                `Races run {${K1_LAPS} laps}. Watch for blue flags in a grid race when faster karts come through to lap you.`,
                "Tap [RESET] for a marshal tow back onto the track, or tap [LEAVE] to retire.",
              ]
            : [
                `Races run {${K1_LAPS} laps}. Watch for blue flags in a grid race when faster karts come through to lap you.`,
                "Press [K] for a marshal reset onto the track, or press [L] to retire back to the lobby.",
              ],
          figures: photo("kart", 2, "Racing around the K1 Speed track"),
        },
      ];
  }
}

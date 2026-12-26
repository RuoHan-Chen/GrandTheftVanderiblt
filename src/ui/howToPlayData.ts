import { HOOP_SITES } from "../../shared/basketballHoops";
import { PONG, pongPlace } from "../../shared/pongTables";
import { CONFIG } from "../core/config";
import { ENDS, goalYaw, toWorld } from "../modes/kick";
import { frameAt, VOLLEY_RINGS } from "../props/lawnVenues";
import { ringOf } from "../sim/frisbeeCatch";
import { SLOTS, slotNumber, type HotbarId } from "./hotbarMath";

// Pure data for the HOW TO PLAY guide on the title screen: what each step says and which pictures it shows.
// howToPlay.ts draws it. Key names arrive as labels so a rebound swing, glider or dive key is shown as the player set it.

/** One picture on a step's illustration panel. */
export type GuideFigure =
  | { kind: "keys"; keys: readonly string[]; caption: string; layout?: "wasd" } // keycaps, WASD laid out as a cross
  | { kind: "mouse"; caption: string; button?: "left" } // button: which mouse button to light up
  | { kind: "slot"; mode: HotbarId; number: string; caption: string } // a hotbar slot
  | { kind: "marker"; shape: "swing" | "zip"; caption: string } // what the web crosshair draws in the world
  | { kind: "map"; caption: string }
  | { kind: "photo"; src: string; caption: string }; // a screenshot from the game, in public/news

/** Where the PLAY button puts the player, facing yaw. */
export interface GuideSpot { x: number; z: number; yaw: number }

export interface GuideStep { id: string; title: string; body: readonly string[]; figures: readonly GuideFigure[]; color?: string; play?: GuideSpot } // color: what {words} in the body are painted

/** Labels for the keys the player can rebind. */
export interface GuideKeys { swing: string; glider: string; dive: string; map: string }

// [K] in a line of text becomes a keycap, so the copy and the key stay in one place.
// {words} are painted in the step's map color.
export type GuidePart = { text: string } | { key: string } | { mark: string };

/** Splits copy like "Press [M] to open it" into text and keycap parts. An unclosed bracket stays text. */
export function splitKeys(line: string): GuidePart[] {
  const parts: GuidePart[] = [];
  const re = /\[([^\[\]]+)\]|\{([^{}]+)\}/g;
  let last = 0;
  for (let m = re.exec(line); m; m = re.exec(line)) {
    if (m.index > last) parts.push({ text: line.slice(last, m.index) });
    parts.push(m[1] ? { key: m[1] } : { mark: m[2]! });
    last = m.index + m[0].length;
  }
  if (last < line.length) parts.push({ text: line.slice(last) });
  return parts;
}

export function guideSteps(k: GuideKeys): readonly GuideStep[] {
  return [
    {
      id: "walk", title: "Walk and look around",
      body: ["Move the mouse to look around and use [W] [A] [S] [D] to walk.", "Hold [Shift] to run and tap [Space] to jump."],
      figures: [
        { kind: "keys", keys: ["W", "A", "S", "D"], caption: "Walk", layout: "wasd" },
        { kind: "keys", keys: ["Shift"], caption: "Hold to run" },
        { kind: "keys", keys: ["Space"], caption: "Jump" },
        { kind: "mouse", caption: "Look" },
      ],
    },
    {
      id: "modes", title: "Pick how you get around",
      body: ["Press [1] to [8] to switch: on foot, bike, squirrel, car, scooter, drone, web swing or meteor.", "The car needs a road beside you. Press the same number again to go back on foot.", "Hold [2] or [5] and scroll to pick the type of bike or scooter. On a phone, tap its slot again. They all ride differently: some like grass, some jump, some are just fast.", "Look beside the walks for parked ones: [E] gets you on. On a onewheel [A] and [D] lean you into the turn."],
      figures: [...SLOTS.map((s) => ({ kind: "slot" as const, mode: s.id, number: slotNumber(s), caption: s.name })), { kind: "slot", mode: "meteor", number: "8", caption: "Meteor" }],
    },
    {
      id: "swing", title: "Swing through campus",
      body: [
        `Press [7] for web swing. A diamond marker means swing: hold [Click] to attach, release to coast, and tap [Space] to hop off.`,
        `No mouse? Hold [${k.swing}] instead.`,
        "A circle marker means zip: you shoot toward that point.",
        `In the air, jump again for a double jump, press [${k.glider}] to open the glider and hold [${k.dive}] to dive.`,
      ],
      figures: [
        { kind: "marker", shape: "swing", caption: "Swing" },
        { kind: "marker", shape: "zip", caption: "Zip" },
        { kind: "mouse", button: "left", caption: "Hold to swing" },
        { kind: "keys", keys: [k.glider], caption: "Glider" },
        { kind: "keys", keys: [k.dive], caption: "Dive" },
      ],
    },
    {
      id: "map", title: "Find your way",
      body: [`Press [${k.map}] to open the map and see where you are on campus.`, "For today's speed runs, walk into a green ring marked on the map and press [E].", "Online, walk up to a player and press [O] to play tag."],
      figures: [{ kind: "keys", keys: [k.map], caption: "Open map" }, { kind: "map", caption: "Map" }],
    },
    {
      id: "talk", title: "Talk to people",
      body: ["Walk up to a student or professor and press [E] to talk.", "Press [1] or [2] to choose a reply. Walk away to end the conversation.", "Near a wild squirrel, but not too near, press [E] to feed it.", "Sit at a table with a laptop on it and press [L] to log in and play something.", "Volleyball: press [E] in a white map ring (Centennial Park, Scarritt-Bennett or Aertson lawn) or on a students' court. [J] starts or clears a game."],
      figures: [{ kind: "keys", keys: ["E"], caption: "Talk" }, { kind: "keys", keys: ["1", "2"], caption: "Choose a reply" }],
    },
    {
      id: "pause", title: "Take a break",
      body: ["Press [Esc] to pause and get the mouse back.", "Settings, your key bindings and the character screen are there."],
      figures: [{ kind: "keys", keys: ["Esc"], caption: "Pause" }],
    },
  ];
}

/** Bump this each week; the popup shows on a player's first joins per id (CONFIG.news.joins). */
export const NEWS_ID = "2026-12-w6";

/** The view number this join would be, or null once the popup for this id has had its joins. */
export function newsView(seenId: string | undefined, count: number | undefined, joins: number): number | null {
  const seen = seenId === NEWS_ID ? count ?? 1 : 0;
  return seen < joins ? seen + 1 : null;
}

// PLAY lands a few steps short of each game's gold ring, facing it.
function playSpots(): Record<"kick" | "basketball" | "volleyball" | "disc" | "spikeball" | "frisbee" | "beerPong" | "kart", GuideSpot> {
  const kick = toWorld(ENDS[0]!, { x: 0, z: -CONFIG.fieldGoal.haloM - 4 });
  const hoop = HOOP_SITES.find((h) => h.place === "Recreation and Wellness Center")!, frisbee = ringOf(CONFIG.frisbeeCatch.lawns[0]!);
  const pong = pongPlace(PONG.phiPsi), volley = VOLLEY_RINGS[0]!, vf = frameAt(volley.venue.court);
  return {
    kick: { ...kick, yaw: goalYaw(ENDS[0]!) },
    basketball: { x: hoop.x + Math.sin(hoop.yaw) * 8, z: hoop.z + Math.cos(hoop.yaw) * 8, yaw: hoop.yaw + Math.PI },
    volleyball: { x: volley.x - vf.sin * 4, z: volley.z - vf.cos * 4, yaw: vf.yaw },
    disc: { x: CONFIG.discGolf.venues[0]!.x, z: CONFIG.discGolf.venues[0]!.z - 4, yaw: 0 },
    spikeball: { x: CONFIG.sportSpots.spikeball.spots[0]!.x, z: CONFIG.sportSpots.spikeball.spots[0]!.z - 5, yaw: 0 },
    frisbee: { x: frisbee.x, z: frisbee.z - 4, yaw: 0 },
    beerPong: { x: pong.x - Math.sin(pong.yaw) * 3.6, z: pong.z - Math.cos(pong.yaw) * 3.6, yaw: pong.yaw },
    kart: { x: CONFIG.rideHail.spot.x - 4, z: CONFIG.rideHail.spot.z, yaw: Math.PI / 2 },
  };
}

/** The NEW THIS WEEK pages, shown when a player joins and from the settings panel. */
export function newsSteps(k: GuideKeys, touch = false): readonly GuideStep[] { // touch: name the on screen buttons, a phone has no keys
  const spots = playSpots(), color = CONFIG.ui.sportColors;
  const map = touch ? "Open the map with [M] on the bottom bar" : `Open the map with [${k.map}]`;
  const use = touch ? "tap [USE]" : "press [E]", stop = touch ? "" : " [L] stops.";
  const photos = (id: string, a: string, b: string): GuideFigure[] => [{ kind: "photo", src: `/news/${id}-1.jpg`, caption: a }, { kind: "photo", src: `/news/${id}-2.jpg`, caption: b }];
  return [
    {
      id: "kick", title: "Field goal kicks", color: color.fieldGoal, play: spots.kick,
      body: [`${map} and look for the {purple rings} on the football field.`, `Walk into the gold ring and ${use} to start, then pick your spot and kick.${stop}`],
      figures: photos("kick", "Lining up a kick with the aim fan", "The ball on its way"),
    },
    {
      id: "basketball", title: "Basketball", color: color.basketball, play: spots.basketball,
      body: [`${map} and look for the {orange rings} at the courts.`, `Stand in the gold ring and ${use} for a ball. ${touch ? "Hold [SHOOT]" : "Hold [Click]"} and let go in the green.${stop}`],
      figures: photos("basketball", "Filling the shot meter", "The ball arcing to the hoop"),
    },
    {
      id: "volleyball", title: "Volleyball", color: color.volleyball, play: spots.volleyball,
      body: [`${map} and look for the {white rings} at Centennial Park, Scarritt-Bennett and Aertson lawn.`, `Walk into a ring and ${use} for a 3 on 3. ${touch ? "Hold [HIT] to serve, tap it to hit" : "Hold [Click] to serve, click to hit"}.${stop}`],
      figures: photos("volleyball", "Holding to serve until the bar hits green", "Returning the ball over the net"),
    },
    {
      id: "disc", title: "Frisbee golf", color: color.discGolf, play: spots.disc,
      body: [`${map} and look for the {blue rings}: six lawns to play, from Alumni Lawn to Centennial Park.`, `Stand in the gold ring and ${use}. ${touch ? "Hold [THROW]" : "Hold [Click]"} to power up and let go to throw.${stop}`],
      figures: photos("disc", "Winding up, with the path and target ring", "The disc flying at the ring"),
    },
    {
      id: "spikeball", title: "Spikeball", color: color.spikeball, play: spots.spikeball,
      body: [`${map} and look for the {pink rings}, from Peabody to the University Club, with the most in Centennial Park.`, `Walk into a ring and ${use} to join a 2 on 2. Three touches, then back onto the net. ${touch ? "Hold [HIT] to serve, tap it to hit" : "Hold [Click] to serve, click to hit"}.${stop}`],
      figures: photos("spikeball", "Smashing it onto the net", "Popping it up for your partner"),
    },
    {
      id: "frisbee", title: "Frisbee catch", color: color.frisbee, play: spots.frisbee,
      body: [`${map} and look for the {blue rings}: nine lawns, from Alumni Lawn to Centennial Park.`, `Stand in the ring and ${use} to join a random bunch of students. ${touch ? "Hold [THROW]" : "Hold [Click]"} to power up and let go to throw to anyone, then run to the ring on the grass to catch.${stop}`],
      figures: photos("frisbee", "Winding up for a throw to a friend", "Running to catch one"),
    },
    {
      id: "beerPong", title: "Beer pong", color: color.beerPong, play: spots.beerPong,
      body: [`${map} and look for the {teal rings}: a table at each of five fraternity houses.`, `Walk up to a table and ${use}. Aim at a cup, ${touch ? "hold [THROW]" : "hold [Click]"} and let go in the green. Win, and tradition sends you to {Cook Out}.${stop}`],
      figures: photos("beerpong", "Lining up a throw", "Drinking one that they made"),
    },
    {
      id: "kart", title: "Go-karting at K1 Speed", color: CONFIG.kartRace.color, play: spots.kart,
      body: [`Walk into the {red ring} at EBI Circle and ${use} to call a ride, then ${use} again to get in.`, touch ? "Racing needs a laptop keyboard." : "At the desk press [E] to check in, then vote with [1] time trial or [2] grid race. [K] puts you back on the track and [L] retires."],
      figures: photos("kart", "Waiting for the five red lights on the grid", "Racing around the K1 Speed track"),
    },
    {
      id: "warren-moore", title: "Inside Warren and Moore",
      body: ["Warren and Moore Colleges are open inside, with halls, stairs, lounges and rooms to explore.", `Walk up to a door and ${use} to go in.`],
      figures: photos("warren-moore", "A lounge inside Moore College", "A hallway inside Warren College"),
    },
    {
      id: "memorial", title: "Memorial Gym is open", color: color.basketball,
      body: ["Step inside Memorial Gymnasium: the court, a full crowd, moving screens and the halls around it.", `Walk up to a door and ${use} to go in. Both hoops take shots: stand in the {orange ring} on the court.`],
      figures: photos("memorial", "The court from the end stands", "Courtside under the scoreboard"),
    },
  ];
}

/** Next step index when the player presses BACK (-1) or NEXT (+1), kept inside the guide. */
export const stepAfter = (index: number, delta: -1 | 1, count: number): number => Math.min(count - 1, Math.max(0, index + delta));

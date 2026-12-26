// All tunable numbers live here. Units: meters, seconds. Start values, tune by playtesting.
import { CHAFFIN_CUTS } from "../../shared/chaffinSite";
import { commonsCuts } from "../../shared/commonsCuts";
import { COURT_BENCHES } from "../../shared/warrenCourtFit";
import { courtCut } from "../../shared/offcampus/mcsCourt";
import { SUPABASE } from "../../shared/supabase";
type Rgb3 = readonly [number, number, number];
export interface TreeKind { genera: readonly string[]; shape: number; leaf?: string; green: Rgb3; autumn: readonly Rgb3[]; bark: Rgb3 }
export interface LeafStyle { half: readonly (readonly [number, number])[]; leafLength: readonly [number, number]; leafWidthRatio: readonly [number, number]; leafTwist?: number; leavesPerSpoke?: number; coreLeaves?: number; rimLeaves?: number }

export const CONFIG = {
  swim: { pace: 1.15, sprint: 2.15, drag: 7, strokeHz: 1.18, eye: .29 },
  flight: { doubleTapMs: 275, speed: 65, verticalSpeed: 20 }, // double tap Space to toggle, m/s
  // Player and ride physics run in fixed steps of 1 / hz s whatever the frame rate. maxSteps per frame caps catch up after a stall
  // (below hz / maxSteps fps the game runs slower rather than spending more frames on physics). Each step is a collision move against
  // the campus, so 60 keeps the cost of the old one move a frame; the car does its tire math in 4 substeps of its own.
  // A body moved from outside by more than snapDist meters (doors, rescue) is placed there at once instead of blended.
  physics: { hz: 60, maxSteps: 4, snapDist: 0.5 },
  // Getting out of walls (src/player/freeSpot.ts). A blocked push that lost more than lostM is checked for sinking in: more than slop (a share
  // of the body) is pushed back out to gap, in at most pushes tries,
  // against the triangles gathered padM past the body. The K key and teleports look for a floor (floorUp: 1 is level) where the
  // body fits at one of lifts above it, not under a terrace (overheadM, sheetM), and from which it can walk roamM away on a gridM grid,
  // hopping down at most dropM. Rings of ringM out to nearM, then farRingM out to maxM. K always moves at least moveM. cellM: triangle grid.
  unstick: { cellM: 1, slop: 0.002, gap: 0.004, pushes: 8, lostM: 0.002, padM: 0.5, floorUp: 0.75, lifts: [0.03, 0.12, 0.3] as const, overheadM: 0.5, sheetM: 0.05,
    gridM: 0.5, roamM: 5, dropM: 0.6, ringM: 1, nearM: 10, farRingM: 4, maxM: 80, maxAngles: 24, moveM: 1.5, solidsM: 9 },
  student: { walk: 1.4, run: 5.5, sprint: 7, jumpHeight: 1.25, stepHeight: 0.35, slopeLimitDeg: 40, radius: 0.35, height: 1.75, eyeHeight: 1.65, gravity: 20 },
  // On the ground (src/player/locomotion.ts), m/s^2: speeding up, stopping (or easing off a sprint) and turning around.
  // WASD walks at student.walk and holding Shift runs at student.sprint. Every ride is faster than a sprint on pavement. student.run is a jog pace where the running view starts to widen.
  locomotion: { groundAccel: 55, groundDecel: 70, turnAccel: 110 },
  // Jump shape (src/player/jumpPhysics.ts). student.jumpHeight is a held jump before the apex float adds a little (about 1.3 m in
  // all). Releasing Space while rising (after cutMinSec) multiplies the climb by cutMul, for a tap of about 0.6 m. Gravity is
  // apexMul times student.gravity within apexSpeed m/s of the top of a jump and fallMul times it on the way down, never past
  // terminal m/s. Speed above a run bleeds off at airBleed m/s^2. Landing faster than hardLandSpeed rolls. The camera dips
  // perSpeed m for each m/s over minSpeed (at most max), peaking at sec. Dust: puffs at fullSpeed, none under minSpeed.
  jump: { cutMul: 0.5, cutMinSec: 0.06, apexSpeed: 1.5, apexMul: 0.55, fallMul: 1.6, terminal: 30, airBleed: 2, hardLandSpeed: 14,
    dip: { minSpeed: 5, perSpeed: 0.02, max: 0.3, sec: 0.1 },
    dust: { minSpeed: 7, fullSpeed: 20, puffs: 26, lifeSec: 0.7, size: [0.25, 1.1] as const, spread: 2.2, alpha: 0.35, color: [0.78, 0.72, 0.62] as const } },
  // The fake players in the lobby (src/npc/botLobby.ts), run by the relay: scripts pressing a player's keys. turnStiff and turnDamp are a
  // spring on the view, under damped so a fast flick overshoots and corrects. reactSec: how late it notices you. pickFightSec:
  // how often it decides out of nowhere to go and hit you (within huntM). Odds are 0..1, ranges are picked from evenly.
  // count: how many are online while nobody real is; each real player takes the place of one. 0 turns them off.
  // airMs: a player off the ground longer than this is flying or swinging, out of reach.
  // Once a second (aheadMs) the relay works out where they will be for the next second, in physics steps of 1/hz, and sends a pose every sampleMs.
  bot: { count: 10, airMs: 800, aheadMs: 1000, sampleMs: 100, hz: 30, trappedSec: 4, campusM: 600, spawnTries: 6, wedgedM: 40, maxVisitors: 2, goalM: [8, 55] as const, arriveM: 1.5, leashM: 120, seekOdds: 0.1, seekM: 60, legM: 130, pathNodes: 500, turnStiff: 100, turnDamp: 18, turnMax: 9, cruiseTurn: 3.5, leadSec: 0.6, leadM: 3, goalTries: 4, feelSecs: 0.2, feelM: 8, aimDeg: 110, walkOdds: 0.05,
    standOdds: 0.7, pressOnOdds: 0.6, standSec: [5, 45] as const, lookOdds: 0.3, lookSec: [0.6, 3] as const, flickSec: [0.25, 0.9] as const, shuffleOdds: 0.35, jumpEvery: [2, 8] as const, jumpHoldSec: [0.04, 0.4] as const, hopOdds: 0.3,
    sideOdds: 0.35, sideSec: [0.3, 1.1] as const, slideEvery: [3, 10] as const, rideMinM: 22, rideOdds: 0.55, dismountM: 4, parkOdds: 0.4, offerM: 12, offerOdds: 0.5, offerSec: [5, 12] as const,
    tagOdds: 0.65, tagAnswerSec: 2, tagFearM: 16, tagEdgeM: 10, tagRestEvery: [1.5, 5] as const, tagRestSec: 0.6,
    noticeM: 18, reactSec: [0.25, 0.8] as const, visitOdds: 0.6, visitSec: 10, ignoreSec: [8, 25] as const, greetM: 2.5, greetSec: [1.5, 4] as const, emoteOdds: 0.5,
    pickFightSec: [15, 40] as const, huntM: 45, chaseSec: 10, hostileOdds: 0.5, strikeM: 1.6, fightSec: [3, 9] as const, swingSec: [0.45, 1.3] as const,
    revengeOdds: 0.7, fleeSec: [2, 5] as const, stuckSec: 0.35, giveUpSec: 1.3,
    waypointM: 2.5, crumbM: 3, hopSpeed: 5, stuckSpeed: 0.8, unstickSec: 0.7, mateM: 14, mateOdds: 0.5, stareOdds: 0.45,
    // They come and go. Every blockSec a place in the lobby is held by one player until somewhere in cutSec and then by another, each turning up
    // awaySec after the one before left, so nobody stays past blockSec; lingerSec: how much longer a fight, a game of tag or a passenger may keep them. hueChange: least degrees
    // between a newcomer's map color and that of the one it replaces. ids: theirs in the room, clear of the real players' low ones.
    blockSec: 600, cutSec: [180, 420] as const, awaySec: [10, 60] as const, lingerSec: 60, hueChange: 80, ids: [51, 254] as const,
    // Not everyone plays the same way: each bot takes one of these over the numbers above.
    personas: [
      {}, // ordinary
      { walkOdds: 0, standOdds: 0.3, standSec: [2, 12], slideEvery: [1.5, 5], jumpEvery: [0.8, 3], hopOdds: 0.55, lookOdds: 0.1, hostileOdds: 0.85, pickFightSec: [10, 25] }, // sweat
      { walkOdds: 0.45, lookOdds: 0.6, lookSec: [1.5, 6], jumpEvery: [8, 20], rideOdds: 0.25, hostileOdds: 0.1, pickFightSec: [60, 120], emoteOdds: 0.7 }, // chill
      { jumpEvery: [0.6, 2.5], hopOdds: 0.6, sideOdds: 0.7, emoteOdds: 0.9, greetSec: [2.5, 6], shuffleOdds: 0.8 }, // goof
      { walkOdds: 0.3, standOdds: 0.85, standSec: [30, 120], pickFightSec: [60, 120] }, // off doing something else
    ],
  },
  // Parkour and air feel, values borrowed from the reference game's tuning (meters, seconds).
  moves: { groundGraceSec: 0.08, coyoteSec: 0.1, jumpBufferSec: 0.13, airAccel: 18, ledgeReach: 2.5, ledgeMin: 0.7, hangDrop: 1.8, ledgeInset: 0.25, climbSec: 0.55, shimmySpeed: 1.2, regrabSec: 0.4, wallProbe: 0.7,
    mantleMin: 0.45, mantleMax: 2.1, mantleSec: 0.35, vaultMax: 1.25, vaultMaxThickness: 1.5, vaultMinSpeed: 4.0, vaultSec: 0.28, vaultClear: 0.25,
    slideSec: 0.9, slideBoost: 4.5, slideMinSpeed: 4, slideFlatDecel: 7.5, slideSlopeAccel: 28, slideMaxSpeed: 18, slideStopSpeed: 2.2, slideSteerRate: 2.0, slideCooldownSec: 0.9, slideDownhillMinSin: 0.06 },
  warrenCourtyard: {
    brick: { size: 512, width: 4.8, height: 3.2, columns: 22, courses: 48, joint: 0.009, seed: 5722, relief: 0.29 },
    soffit: [0.685,0.361,0.103,1], bulb: [1.3,1.28,1.2,1], exit: [1.8,0.027,0.009,1],
    galleryGlass: [0.225,0.257,0.249,0.207],
    trim: {
      light: [0.805,0.778,0.72,1], face: [0.698,0.675,0.641,1], shade: [0.513,0.477,0.426,1],
      dark: [0.116,0.085,0.079,1], bronze: [0.223,0.135,0.106,1], iron: [0.14,0.157,0.165,1],
    },
    garden: {
      seed: 5722, lift: 0.013, tufts: 4.8, height: 0.164, leaves: 41,
      chipsPerMeter: 37, chips: [[0.64,0.57,0.47,1],[0.93,0.88,0.75,1],[0.55,0.48,0.41,1]],
      understory: [0.196,0.361,0.19,1], heart: [0.09,0.19,0.11,1],
      greens: [[0.27,0.46,0.22,1],[0.25,0.415,0.22,1],[0.32,0.49,0.24,1],[0.16,0.34,0.19,1]],
      leafTones: [[0.69,0.49,0.24,1],[0.45,0.34,0.19,1],[0.68,0.56,0.32,1]],
      paleBark: [0.58,0.51,0.43,1], bark: [0.35,0.275,0.211,1],
    },
    frameFill: [0.63,0.59,0.52] as const, openDistance: 3.65, doorHeightReach: 2.7, swingSeconds: 0.46,
    linkEave: 6.87, sash: [0.31,0.15,0.12,1],
  } as const,
  exteriorLamps: { glow: [1.25, 0.83, 0.34] as const, fadeDegrees: 4 },
  // Sports floodlights (shared/floodlights.ts has the towers and fields). Meters.
  floodlights: {
    color: [0.97, 1, 1] as const, intensity: 1.15, paleMul: 0.5, hyper: { tint: [1.2, 1.12, 0.84] as const, paleMul: 0.6 }, glow: [1.6, 1.68, 1.75] as const, // cool white, as on the Hawkins Field night photo
    // The baked map: meters per texel, the brightest spot over a field's level, how much the towers shade it (0 dead even, 1 bare lamps),
    // how far in from the edge the heads aim (share of the field), and the cosine off the aim where a beam starts and is full.
    // falloff: how fast the light dies outside a field. paleMul: white lines and roofs take this much of it, or the night bloom turns them to neon.
    texel: 1, peak: 1.25, evenness: 0.4, aimCore: 0.45, beam: [0.2, 0.9] as const, falloff: 1.5, maxFacing: 1.3,
    far: 900,
    mast: { r: 0.17, tallR: 0.26, tallFrom: 20, sink: 0.6 },
    // One LED fixture: gap between lamps and rows, size, spread of the bank in radians per meter, and where it hangs on its cross arm.
    lamp: { gap: 0.95, rowGap: 1.0, size: [0.74, 0.62, 0.3] as const, fan: 0.12, out: 0.42, lift: 0.02, arm: 0.12 },
    halo: { size: 13, ahead: 0.5, stops: [[0, 0.75], [0.1, 0.42], [0.3, 0.13], [0.65, 0.03], [1, 0]] as const },
    steel: [0.62, 0.64, 0.66] as const, housing: [0.34, 0.36, 0.38] as const, lens: [0.86, 0.9, 0.93] as const,
  },
  alumniFairyLights: {
    // Tree beds along the lawn paths, from the Alumni Hall end to the Rand patio approach.
    perimeter: [[-166, -59], [-129, -19], [-100, -16], [-78, -48], [-64, -67], [-48, -99],
      [-55, -146], [-77, -166], [-110, -161], [-134, -148], [-144, -124], [-150, -93], [-160, -79]] as const,
    glow: [2.48, 0.90, 0.28] as const,
    diameter: 0.07, spacing: 0.29, trunkSpacing: 0.8, spacingJitter: 0.4, minHeight: 1.5, tipFraction: 0.95,
    distanceSize: { near: 22, far: 145, maxScale: 2.8 },
    canopy: { density: 7, reach: [0.72, 0.98] as const, height: [-0.85, 0.65] as const },
    realBunch: 0.03, // Hyper trees: bulbs hang this near a bunch of leaves, in crown radii
  },
  // The big spruce on the south half of Alumni Lawn (src/world/christmasTree.ts), after the one at Rockefeller Center. Clear of the volleyball court, the disc golf
  // targets and the walks, checked by tests/unit/christmas-tree.test.ts. Meters. skirt: height of the lowest tips. tier, spacing: between rows of boughs, and along a row.
  // reach: how far each bough goes, as a share of the cone. inner: where it leaves the dark core. droop: drop from root to tip. spray: half width of a full bough. solid: how much of the cone stops people.
  christmasTree: {
    x: -95, z: -120, height: 28, radius: 7, clearM: 9, seed: 1225,
    skirt: 1.1, tier: 0.42, spacing: 0.46, reach: [0.84, 1.06] as const, inner: 0.5, droop: 0.5, spray: 0.62, segments: 7, core: 0.74, trunkR: 0.55, solid: 0.82, solidSteps: 6,
    needles: { inner: [0.14, 0.36, 0.18], outer: [0.34, 0.66, 0.32], vary: 0.35, core: [0.15, 0.38, 0.19], bark: [0.3, 0.2, 0.13] } as const,
    // Bulbs hang at the tip of a bough and halfway in, with these odds. They read as ornaments by day and light up with the lamps.
    bulbs: { size: 0.25, odds: [0.85, 0.65] as const, at: [1, 0.68] as const, lift: 0.06, colors: [[1, 0.2, 0.14], [0.25, 1, 0.3], [0.28, 0.5, 1], [1, 0.8, 0.25], [1, 0.35, 0.75], [0.3, 0.95, 1]] as const },
    glow: [1, 1, 1] as const, needleGlow: [0.34, 0.34, 0.3] as const, // needles catch some of the light of the bulbs
    star: { points: 5, radius: 1.5, waist: 0.42, depth: 0.32, color: [1, 0.86, 0.42] as const },
    pool: { radius: 18, rings: 14, sides: 72, lift: 0.05, strength: 0.6, turns: 2, twist: 0.22, blend: 0.45 }, // colored light on the grass around it. turns: how many times the colors go around, twist: how far they lean per ring, blend: how much they run together
  },
  lighting: { shadowMapSize: 2048, shadowHalfExtent: 100, sunDistance: 300, shadowBias: 0.002, normalBias: 0.02, groundColor: [0.5, 0.48, 0.4] as const, fogStart: 0.38, fogEnd: 1, applyIntervalSec: 0.25, applyTurnDot: 0.995 }, // fog start and end are fractions of the stream radius
  peabodyBridge: {
    sign: { widthFraction: 0.62, bandHeight: 0.56, radius: 0.73 },
    vegetationClearance: 2.8, stairRise: 0.16, deckThickness: 0.18, girderDepth: 0.38, railHeight: 1.15, picketPitch: 0.17,
    railWidth: 0.065, postPitch: 2.35, pierPitch: 8.5,
    trussBays: 12, trussEndHeight: 2.35, trussCrownRise: 1.38, trussMember: 0.15,
    pierWidth: 0.84, portalHeight: 3.18, approachPierHeight: 1.28, meshPitch: 0.085,
    concrete: [0.72, 0.70, 0.64, 1], steel: [0.39, 0.43, 0.45, 1],
    iron: [0.18, 0.20, 0.20, 1], cap: [0.81, 0.78, 0.68, 1],
  },
  // Coplanar faces closer than gap (m), sharing minArea (m2) and looking different are separated: the smaller moves out by push (m),
  // one step more than any it lies on. push is under massing.slabOver so a pushed face does not land on a grown slab.
  coplanar: { gap: 0.006, minArea: 0.05, uvTolerance: 0.02, push: 0.013, maxSteps: 4 },
  facade: {
    bayWidth: 3.6, floorHeight: 4, texSize: 512, tileBays: 2, courses: 10, litFraction: 0.64, windowGlow: 0.525, minFloor: 2.8, maxFloor: 6,
    gradeClearance: 0.25, gradeProbe: 0.06, minWindowBand: 1.25, windowTrimFraction: 0.065,
    gableMinRect: 0.8, ridgeFrac: 0.3, ridgeMax: 4.5, ridgeMinHeight: 3, // gable only when the footprint is box-like and the wall is tall enough
    roofSlate: [0.4, 0.42, 0.47, 1] as const, roofFlat: [0.56, 0.54, 0.5, 1] as const,
    flat: true, courseShade: 0.96, // storybook walls: one flat color, barely visible courses, plain dark windows without glass gradient, mullions, sills or lintels
    // base, mortar or panel line, trim, glass
    palette: {
      // opt-in Lower Broadway (shared/broadway): painted and bare brick, then smooth stone, metal, boards and glass
      brick_bw_red: { base: [0.6, 0.27, 0.2], line: [0.75, 0.338, 0.25] },
      brick_bw_orange: { base: [0.7, 0.38, 0.25], line: [0.875, 0.475, 0.312] },
      brick_bw_brown: { base: [0.43, 0.28, 0.22], line: [0.537, 0.35, 0.275] },
      brick_bw_dark: { base: [0.25, 0.2, 0.19], line: [0.312, 0.25, 0.237] },
      brick_bw_gray: { base: [0.44, 0.44, 0.45], line: [0.55, 0.55, 0.562] },
      brick_bw_tan: { base: [0.71, 0.6, 0.46], line: [0.887, 0.75, 0.575] },
      plain_bw_purple: { base: [0.78, 0.68, 0.84], line: [0.733, 0.639, 0.790] },
      plain_bw_white: { base: [0.89, 0.88, 0.85], line: [0.837, 0.827, 0.799] },
      plain_bw_pink: { base: [0.85, 0.64, 0.61], line: [0.799, 0.602, 0.573] },
      plain_bw_cream: { base: [0.87, 0.8, 0.62], line: [0.818, 0.752, 0.583] },
      plain_bw_redPaint: { base: [0.63, 0.17, 0.15], line: [0.592, 0.160, 0.141] },
      plain_bw_black: { base: [0.13, 0.13, 0.14], line: [0.114, 0.114, 0.123] },
      plain_bw_sky: { base: [0.44, 0.57, 0.64], line: [0.35, 0.47, 0.54] }, // ribbed blue metal and paint
      plain_bw_slate: { base: [0.33, 0.39, 0.43], line: [0.29, 0.343, 0.378] },
      plain_bw_wood: { base: [0.55, 0.45, 0.35], line: [0.484, 0.396, 0.308] },
      plain_bw_stone: { base: [0.79, 0.76, 0.7], line: [0.695, 0.669, 0.616] },
      plain_bw_concrete: { base: [0.66, 0.65, 0.62], line: [0.581, 0.572, 0.546] },
      plain_bw_glass: { base: [0.2, 0.27, 0.32], line: [0.176, 0.238, 0.282] },
      plain_bw_mural: { base: [0.2, 0.35, 0.6], line: [0.176, 0.308, 0.528] },
      brick_red: { base: [0.66, 0.44, 0.27], line: [0.4, 0.26, 0.16] }, // flat tan-brown like the reference game
      brick_warm: { base: [0.66, 0.31, 0.22], line: [0.72, 0.68, 0.6] }, // brighter orange-red than brick_red, matches the Alumni Hall photos
      brick_college: { base: [0.69, 0.36, 0.28], line: [0.61, 0.55, 0.48] },
      brick_warren: { base: [0.498,0.307,0.243], line: [0.599,0.508,0.438] },
      brick_ebi: { base: [0.61, 0.36, 0.29], line: [0.72, 0.63, 0.53] },
      brick_rothschild: { base: [0.58, 0.32, 0.24], line: [0.52, 0.37, 0.29] },
      brick_peabody: { base: [0.58, 0.33, 0.27], line: [0.62, 0.55, 0.48] },
      // opt-in: Ingram Commons houses and their pale stone lower storeys, read from the university's 2025 housing photos
      brick_commons: { base: [0.7, 0.37, 0.28], line: [0.74, 0.62, 0.52] },
      stone_commons: { base: [0.87, 0.83, 0.74], line: [0.74, 0.69, 0.6] },
      brick_mayfield: { base: [0.67, 0.43, 0.3], line: [0.62, 0.52, 0.42] },
      brick_alumni_lawn: { base: [0.55, 0.34, 0.27], line: [0.70, 0.61, 0.51] },
      brick_wilson: { base: [0.59, 0.36, 0.29], line: [0.64, 0.53, 0.45] },
      brick_buttrick: { base: [0.66, 0.32, 0.24], line: [0.85, 0.82, 0.75] }, // Buttrick Hall brick (#A8523C) with cream mortar
      brick_rect: { base: [0.61, 0.37, 0.29], line: [0.72, 0.68, 0.6] }, // muted brick at Alumni Hall
      brick_alumni_wing: { base: [0.61, 0.37, 0.29], line: [0.72, 0.68, 0.6] }, // Alumni Hall wings, same brick as brick_rect
      brick_alumni_core: { base: [0.61, 0.37, 0.29], line: [0.72, 0.68, 0.6] }, // Alumni Hall cores and spine, same brick as brick_rect
      brick_calhoun: { base: [0.74, 0.43, 0.32], line: [0.74, 0.7, 0.62] },
      brick_calhoun_plain: { base: [0.74, 0.43, 0.32], line: [0.74, 0.7, 0.62] }, // opt-in: Calhoun Hall brick with no windows (openings are fitted)
      limestone_calhoun: { base: [0.9, 0.86, 0.76], line: [0.7, 0.66, 0.57] }, // opt-in: Calhoun Hall pale limestone ground storey, coursed ashlar (calhounAshlar), no windows
      brick_fgh: { base: [0.6, 0.32, 0.25], line: [0.7, 0.64, 0.55] }, // Featheringill Hall: maroon brick from the Google 3D crops
      brick_fgh_ground: { base: [0.6, 0.32, 0.25], line: [0.7, 0.64, 0.55] },
      brick_fgh_tower: { base: [0.6, 0.32, 0.25], line: [0.7, 0.64, 0.55] },
      brick_stevenson: { base: [0.6, 0.33, 0.25], line: [0.74, 0.71, 0.65] }, // Stevenson Center towers: red brick infill in a pale concrete frame
      brick_stevenson_strip: { base: [0.6, 0.33, 0.25], line: [0.74, 0.71, 0.65] }, // slab and Molecular Biology, low window strips
      brick_stevenson_plain: { base: [0.6, 0.34, 0.26], line: [0.74, 0.71, 0.65] }, // Chemistry brick, windows are fitted
      brick_stevenson_math: { base: [0.56, 0.31, 0.24], line: [0.74, 0.71, 0.65] },
      brick_stevenson_chem: { base: [0.6, 0.34, 0.26], line: [0.74, 0.71, 0.65] },
      concrete_stevenson_chem: { base: [0.8, 0.79, 0.75], line: [0.66, 0.65, 0.62] },
      brick_stevenson_top: { base: [0.6, 0.33, 0.25], line: [0.74, 0.71, 0.65] },
      concrete_mrb: { base: [0.76, 0.76, 0.73], line: [0.68, 0.68, 0.65] },
      concrete_stevenson_ground: { base: [0.8, 0.75, 0.64], line: [0.66, 0.62, 0.54] }, // cream infill panels in the recessed ground storey
      stone_stevenson_stair: { base: [0.78, 0.71, 0.58], line: [0.66, 0.6, 0.5] }, // tan concrete stair towers // pale precast on the chemistry block north face
      brick_paint_pink: { base: [0.86, 0.57, 0.62], line: [0.8, 0.52, 0.57] }, // opt-in: painted pink brick, Hillsboro Village shop row
      brick_garage_paint: { base: [0.95, 0.95, 0.93], line: [0.88, 0.88, 0.86] }, // opt-in: VA Medical Center Garage white painted brick (sv-n 2021)
      brick_nphc_buff: { base: [0.76,0.65,0.53], line: [0.82,0.75,0.66] },
      brick_nphc_brown: { base: [0.45,0.32,0.28], line: [0.72,0.63,0.57] },
      brick_garage_tan: { base: [0.79, 0.55, 0.33], line: [0.76, 0.70, 0.60] }, // opt-in: brick garage way/823263997 golden tan brick upper walls (sv-e 2025-01)
      stone_kirkland: { base: [0.66, 0.66, 0.64], line: [0.8, 0.79, 0.75] }, // Kirkland Hall grey stone ground storey
      stone_kirkland_plain: { base: [0.66, 0.66, 0.64], line: [0.8, 0.79, 0.75] },
      brick_kirkland: { base: [0.7, 0.4, 0.3], line: [0.72, 0.68, 0.6] }, // Kirkland Hall orange-red brick
      brick_kirkland_plain: { base: [0.7, 0.4, 0.3], line: [0.72, 0.68, 0.6] },
      brick_kirkland_top: { base: [0.7, 0.4, 0.3], line: [0.72, 0.68, 0.6] }, // Kirkland Hall top storey: same brick, small paired lights between white bands
      brick_garland_plain: { base: [0.63, 0.34, 0.25], line: [0.74, 0.7, 0.62] }, // opt-in: Garland Hall 2025 addition, pale orange brick of the south pavilion, no windows (openings are fitted)
      // opt-in: Garland Hall from the user's walking video (December 2026): joint colour, and the mean brick colour. Brick shades are in garlandMasonry.
      brick_garland_pavilion: { base: [0.66, 0.42, 0.29], line: [0.92, 0.82, 0.67] }, // 2025 pavilion, warm orange brown
      brick_garland_hall: { base: [0.52, 0.28, 0.21], line: [0.63, 0.51, 0.43] }, // historic wings, red brown
      stone_garland: { base: [0.9, 0.85, 0.72], line: [0.74, 0.68, 0.56] }, // cream ashlar base course of the pavilion
      // opt-in: Divinity School and Benton Chapel (1959), dark red-brown brick with a purple cast, read by eye from the Google Earth
      // frames in the private reference folder (sunlit gable ends read warmer, shaded faces purple-grey; this sits between)
      brick_divinity: { base: [0.61, 0.3, 0.205], line: [0.65, 0.57, 0.48] }, // punched windows
      brick_divinity_plain: { base: [0.61, 0.3, 0.205], line: [0.65, 0.57, 0.48] }, // no windows (tower, gable ends, plain bays)
      // opt-in: Buttrick Hall, orange red brick read from the sunlit Street View and web photos (lighter and warmer than Divinity), no windows
      brick_buttrick_plain: { base: [0.75, 0.42, 0.33], line: [0.72, 0.66, 0.6] },
      brick_divinity_aisle: { base: [0.61, 0.3, 0.205], line: [0.65, 0.57, 0.48] }, // chapel side aisles, tall narrow windows
      brick_divinity_small: { base: [0.61, 0.3, 0.205], line: [0.65, 0.57, 0.48] }, // north range, smaller punched windows in tighter rows
      brick_benton_pierced: { base: [0.62, 0.31, 0.255], line: [0.66, 0.6, 0.55] }, // chapel nave: pierced brick screen, a dense grid of small openings
      // opt-in: Benson Science Hall (1880 Second Empire) and Old Central (1859 house), read by eye from the Google Earth frames in
      // the private reference folder: Benson a bright orange-red brick, Old Central a slightly deeper red
      brick_benson: { base: [0.79, 0.41, 0.29], line: [0.84, 0.76, 0.64] }, // two tall storeys of narrow round-headed windows
      brick_benson_base: { base: [0.6, 0.31, 0.23], line: [0.7, 0.62, 0.54] }, // raised basement, darker brick, short segmental windows
      brick_benson_plain: { base: [0.79, 0.41, 0.29], line: [0.84, 0.76, 0.64] }, // no windows (west end wall, chimney breasts)
      brick_oldcentral: { base: [0.66, 0.28, 0.22], line: [0.76, 0.7, 0.62] }, // Old Central, tall white-trimmed sash windows
      var_house_white: { base: [0.86, 0.85, 0.8], line: [0.76, 0.75, 0.7] }, // shared/facadeVariety.ts
      var_house_blue: { base: [0.53, 0.63, 0.69], line: [0.45, 0.54, 0.6] }, // shared/facadeVariety.ts
      var_house_sage: { base: [0.62, 0.67, 0.55], line: [0.53, 0.58, 0.47] }, // shared/facadeVariety.ts
      var_house_brick: { base: [0.6, 0.32, 0.25], line: [0.7, 0.64, 0.55] }, // shared/facadeVariety.ts
      var_shop_cream: { base: [0.85, 0.77, 0.6], line: [0.74, 0.66, 0.5] }, // shared/facadeVariety.ts
      var_shop_charcoal: { base: [0.34, 0.34, 0.36], line: [0.26, 0.26, 0.28] }, // shared/facadeVariety.ts
      var_office_grey: { base: [0.72, 0.73, 0.73], line: [0.62, 0.63, 0.64] }, // shared/facadeVariety.ts
      var_mid_buff: { base: [0.77, 0.63, 0.45], line: [0.66, 0.53, 0.37] }, // shared/facadeVariety.ts
      var_mid_red: { base: [0.55, 0.24, 0.18], line: [0.64, 0.56, 0.5] }, // shared/facadeVariety.ts
      var_garage: { base: [0.66, 0.65, 0.62], line: [0.5, 0.5, 0.48] }, // shared/facadeVariety.ts
      var_storefront: { base: [0.32, 0.29, 0.27], line: [0.24, 0.22, 0.2] }, // shared/facadeVariety.ts
      brick_red_dark: { base: [0.42, 0.18, 0.14], line: [0.6, 0.56, 0.5] },
      concrete: { base: [0.66, 0.65, 0.62], line: [0.5, 0.5, 0.48] },
      siding_grey: { base: [0.27, 0.27, 0.28], line: [0.2, 0.2, 0.21] }, // West End strip: dark grey lap siding (Street View 2025)
      siding_tan: { base: [0.78, 0.69, 0.53], line: [0.66, 0.58, 0.44] }, // West End strip: pale tan clapboard
      stucco_salmon: { base: [0.9, 0.74, 0.66], line: [0.82, 0.66, 0.58] }, // West End strip: salmon stucco
      siding_tan_black: { base: [0.78, 0.69, 0.53], line: [0.66, 0.58, 0.44] }, // West End strip: tan clapboard, black window frames
      siding_tan_grid: { base: [0.78, 0.69, 0.53], line: [0.66, 0.58, 0.44] },
      siding_tan_band: { base: [0.78, 0.69, 0.53], line: [0.66, 0.58, 0.44] },
      siding_red: { base: [0.66, 0.2, 0.15], line: [0.55, 0.16, 0.12] }, // West End strip: red board siding
      // opt-in: plain walls of small buildings and old houses (shared/houseKit.ts), windows are fitted
      brick_house_orange: { base: [0.84, 0.49, 0.34], line: [0.75, 0.55, 0.44] },
      brick_house_salmon: { base: [0.9, 0.61, 0.46], line: [0.78, 0.6, 0.5] }, // shop band of Wesley Place
      brick_house_buff: { base: [0.94, 0.82, 0.57], line: [0.82, 0.71, 0.49] },
      brick_house_tan: { base: [0.87, 0.78, 0.57], line: [0.77, 0.69, 0.5] },
      siding_house_grey: { base: [0.68, 0.67, 0.63], line: [0.62, 0.61, 0.57] },
      brick_house_brown: { base: [0.42, 0.26, 0.21], line: [0.5, 0.39, 0.33] },
      brick_house_taupe: { base: [0.81, 0.7, 0.6], line: [0.76, 0.67, 0.58] }, // The Adelicia
      brick_house_red: { base: [0.68, 0.36, 0.28], line: [0.68, 0.51, 0.44] }, brick_house_crimson: { base: [0.65, 0.26, 0.2], line: [0.54, 0.23, 0.19] }, // Disciples Divinity House and the old house beside it
      brick_house_cream: { base: [0.93, 0.89, 0.83], line: [0.9, 0.86, 0.8] }, // painted brick, 1904 Adelicia Street
      stone_house_brown: { base: [0.63, 0.47, 0.36], line: [0.52, 0.44, 0.37] },
      stone_house_pale: { base: [0.78, 0.75, 0.68], line: [0.6, 0.57, 0.51] },
      stone_house_cream: { base: [1, 0.88, 0.76], line: [0.82, 0.71, 0.6] }, // opt-in Cook Out: pale ledge stone (web photo 2026-04)
      siding_house_white: { base: [0.93, 0.92, 0.89], line: [0.8, 0.79, 0.76] },
      siding_house_blue: { base: [0.46, 0.6, 0.8], line: [0.4, 0.53, 0.72] }, siding_house_shingle: { base: [0.4, 0.27, 0.21], line: [0.3, 0.2, 0.16] },
      greek_west_stone: { base: [0.76, 0.74, 0.69], line: [0.62, 0.6, 0.56] }, // opt-in: Greek row west, pale grey rough-faced stone house
      greek_west_buff: { base: [0.76, 0.67, 0.53], line: [0.62, 0.54, 0.42] }, // opt-in: Greek row west, buff brick ranch house
      greek_vandy_paint: { base: [0.85, 0.84, 0.8], line: [0.8, 0.79, 0.75] }, // opt-in: greek-vandy light painted walls (KA, KD, Street View 2019)
      limestone: { base: [0.82, 0.76, 0.62], line: [0.68, 0.62, 0.5] },
      brick_owen: { base: [0.76, 0.37, 0.19], line: [0.64, 0.31, 0.16] }, // opt-in: Owen Management Hall orange-red brick (Google 3D, Street View 2021, u1 and u3)
      brick_owen_ribbon: { base: [0.76, 0.37, 0.19], line: [0.64, 0.31, 0.16] },
      brick_owen_slit: { base: [0.76, 0.37, 0.19], line: [0.64, 0.31, 0.16] },
      brick_owen_top: { base: [0.76, 0.37, 0.19], line: [0.64, 0.31, 0.16] },
      brick_owen_hall: { base: [0.56, 0.27, 0.2], line: [0.48, 0.23, 0.17] }, // opt-in: Owen Victorian hall, darker red brick
      stone_owen: { base: [0.83, 0.67, 0.46], line: [0.9, 0.82, 0.68] }, // opt-in: Owen 21st Ave wing, warm buff rough stone blocks of uneven shade between pale joints (u2, u4)
      glass_owen: { base: [0.5, 0.53, 0.55], line: [0.42, 0.45, 0.47] }, // opt-in: Owen curtain wall, grey spandrel band between one glass tone
      brick_owen_plain: { base: [0.76, 0.37, 0.19], line: [0.64, 0.31, 0.16] }, // Owen blank bays, same colours without windows
      stone_scarritt: { base: [0.83, 0.72, 0.57], line: [0.66, 0.56, 0.44] }, // opt-in: Scarritt campus, brown and tan sandstone in thin ledges
      stone_archives: { base: [0.89, 0.83, 0.72], line: [0.75, 0.69, 0.59] }, // opt-in: Special Collections, pale limestone ashlar
      stone_owen_plain: { base: [0.83, 0.67, 0.46], line: [0.9, 0.82, 0.68] },
      glass_owen_white: { base: [0.98, 0.98, 0.97], line: [0.95, 0.95, 0.94] }, // opt-in: Owen white mullion grid (court, turret, stair bay, links)
      glass_owen_plain: { base: [0.36, 0.42, 0.46], line: [0.3, 0.35, 0.38] },
      // opt-in: Law School (data/reference/law-school). Pale grey stone bays on the Owen side and east wall (10-sv-owen-side, Owen u8),
      // pale stone north strip (Earth 04, 07), red brick with tall windows (11-sv-south), blank brick bands, the north tower (13-sv-north)
      stone_law: { base: [0.84, 0.82, 0.77], line: [0.74, 0.72, 0.68] }, // warm pale grey
      stone_law_north: { base: [0.77, 0.77, 0.74], line: [0.68, 0.68, 0.65] },
      brick_law: { base: [0.62, 0.33, 0.25], line: [0.7, 0.64, 0.56] },
      brick_law_plain: { base: [0.62, 0.33, 0.25], line: [0.7, 0.64, 0.56] },
      brick_law_tower: { base: [0.66, 0.39, 0.28], line: [0.72, 0.66, 0.58] },
      stone_law_base: { base: [0.68, 0.67, 0.63], line: [0.8, 0.79, 0.75] }, // rough grey stone blocks under the north tower
      // opt-in: Olin Hall (data/reference/olin-hall), raw cream board-formed concrete read by eye from the Google Earth frames
      // round 2: warm industrial grey (about #B0ABA0) from the user photos (user-fins-and-pylons, user-sv-garland-fin-base), joints darker
      concrete_olin: { base: [0.69, 0.67, 0.63], line: [0.56, 0.54, 0.5] }, // blank precast panels on the pylons, tabs and bays
      concrete_olin_ribbon: { base: [0.69, 0.67, 0.63], line: [0.56, 0.54, 0.5] }, // west fin bays: four-pane ribbon windows, dark frames
      // opt-in: FirstBank Stadium (data/reference/stadium, 2025/2026 Huber Center and South End Zone)
      stadium_charcoal: { base: [0.25, 0.27, 0.30], line: [0.18, 0.20, 0.23] },
      stadium_charcoal_plain: { base: [0.25, 0.27, 0.30], line: [0.18, 0.20, 0.23] },
      stadium_glass: { base: [0.28, 0.35, 0.41], line: [0.17, 0.20, 0.24] },
      stadium_frosted: { base: [0.91, 0.92, 0.93], line: [0.81, 0.82, 0.84] },
      stadium_tan: { base: [0.85, 0.80, 0.71], line: [0.74, 0.69, 0.60] },
      stadium_white: { base: [0.91, 0.91, 0.88], line: [0.79, 0.79, 0.76] },
      // opt-in: Jean & Alexander Heard (Central) Library: 1941 deep red-brown brick and 1969 warm precast concrete
      brick_library_plain: { base: [0.58, 0.30, 0.23], line: [0.72, 0.67, 0.60] },
      concrete_library_plain: { base: [0.80, 0.77, 0.70], line: [0.68, 0.65, 0.58] },
      // opt-in: E. Bronson Ingram Studio Art Center, orange-red brick read by eye from Street View S_near and W_s (round 2: 15% lighter, warmer); the link beside the rotunda is darker
      brick_sac: { base: [0.75, 0.41, 0.28], line: [0.8, 0.74, 0.64] },
      brick_sac_ground: { base: [0.75, 0.41, 0.28], line: [0.8, 0.74, 0.64] },
      brick_sac_top: { base: [0.75, 0.41, 0.28], line: [0.8, 0.74, 0.64] },
      brick_sac_rotunda: { base: [0.75, 0.41, 0.28], line: [0.8, 0.74, 0.64] },
      brick_sac_loggia: { base: [0.75, 0.41, 0.28], line: [0.8, 0.74, 0.64] },
      brick_sac_plain: { base: [0.75, 0.41, 0.28], line: [0.8, 0.74, 0.64] },
      brick_sac_dark: { base: [0.52, 0.31, 0.24], line: [0.62, 0.56, 0.5] },
      // opt-in: Blair School of Music orange-red brick and Ingram Center buff brick, plain walls with fitted windows only
      brick_blair_plain: { base: [0.68, 0.37, 0.27], line: [0.74, 0.63, 0.54] },
      brick_ingram_buff: { base: [0.81, 0.77, 0.70], line: [0.73, 0.69, 0.62] },
      glass_ingram: { base: [0.78, 0.80, 0.80], line: [0.66, 0.68, 0.68] }, // opt-in: Ingram lobby curtain wall, pale mullions
      glass_ingram_plain: { base: [0.50, 0.60, 0.65], line: [0.44, 0.53, 0.58] }, // opt-in: Ingram lobby glass beside fitted doors, no mullion grid
      // opt-in: Recreation and Wellness Center (shared/fitRecCenter.ts). Red brick, field house pale metal panels, blue-grey curtain glass
      brick_rec: { base: [0.64, 0.34, 0.26], line: [0.78, 0.72, 0.62] },
      brick_rec_group: { base: [0.64, 0.34, 0.26], line: [0.78, 0.72, 0.62] },
      brick_rec_ribbon: { base: [0.64, 0.34, 0.26], line: [0.78, 0.72, 0.62] },
      rec_fieldhouse: { base: [0.80, 0.81, 0.82], line: [0.70, 0.71, 0.72] },
      rec_glass: { base: [0.27, 0.35, 0.44], line: [0.22, 0.29, 0.37] },
      // opt-in: McGugin Center (shared/fitMcGuginCenter.ts). Orange-red brick, blue grey reflective curtain glass on dark mullions at the main entrance
      brick_mcgugin: { base: [0.7, 0.33, 0.27], line: [0.76, 0.7, 0.6] },
      brick_mcgugin_hall: { base: [0.7, 0.33, 0.27], line: [0.76, 0.7, 0.6] },
      brick_mcgugin_plain: { base: [0.7, 0.33, 0.27], line: [0.76, 0.7, 0.6] },
      glass_mcgugin: { base: [0.46, 0.53, 0.6], line: [0.12, 0.13, 0.15] },
      // opt-in: Branscomb Quad (shared/branscombKit.ts). Warm red brick, white breeze block screen, tan louvred plant enclosure
      brick_branscomb: { base: [0.7, 0.39, 0.31], line: [0.72, 0.66, 0.58] },
      brick_branscomb_plain: { base: [0.7, 0.39, 0.31], line: [0.72, 0.66, 0.58] },
      breeze_branscomb: { base: [0.95, 0.94, 0.91], line: [0.3, 0.3, 0.3] },
      louver_branscomb: { base: [0.7, 0.62, 0.5], line: [0.45, 0.4, 0.33] },
      brick_uclub_plain: { base: [0.62, 0.5, 0.425], line: [0.56, 0.47, 0.41] }, // opt-in University Club of Nashville tan and rose brown blend (Street View 2021, 2025)
      brick_cook_out: { base: [0.9, 0.68, 0.53], line: [0.92, 0.86, 0.76] }, // opt-in Cook Out: tan and brown brick with pale mortar (web photo 2026-04)
      brick_schulman_plain: { base: [0.63, 0.45, 0.36], line: [0.62, 0.56, 0.5] }, // opt-in Ben Schulman Center medium tan-brown brick (Street View W, N, 2021 web photo)
      metal_schulman: { base: [0.57, 0.53, 0.49], line: [0.4, 0.37, 0.34] }, // opt-in Ben Schulman Center warm taupe standing-seam cladding
      // opt-in Medical Center North: 1920s red brick (Street View 2025) and the tower's pale curtain wall frame
      brick_mcn: { base: [0.68, 0.37, 0.29], line: [0.68, 0.55, 0.48] },
      brick_mcn_pair: { base: [0.68, 0.37, 0.29], line: [0.68, 0.55, 0.48] },
      brick_mcn_plain: { base: [0.68, 0.37, 0.29], line: [0.68, 0.55, 0.48] },
      glass_mcn: { base: [0.84, 0.95, 0.95], line: [0.66, 0.8, 0.81] },
      // opt-in Baker Building (white precast finned tower, Jan 2023 Street View, Oct 2025 Earth 3D)
      baker_tower: { base: [0.91, 0.90, 0.87], line: [0.79, 0.78, 0.75] },
      baker_lower: { base: [0.90, 0.89, 0.85], line: [0.80, 0.79, 0.75] },
      baker_top: { base: [0.91, 0.90, 0.87], line: [0.79, 0.78, 0.75] },
      baker_plain: { base: [0.91, 0.90, 0.87], line: [0.81, 0.80, 0.77] },
      baker_ground: { base: [0.22, 0.22, 0.24], line: [0.16, 0.16, 0.18] },
      // opt-in Caterpillar Financial Center (red-brown brick podium + neutral off-white precast & deep blue curtain-glass tower)
      cat_podium: { base: [0.58, 0.30, 0.22], line: [0.47, 0.24, 0.18] },
      cat_podium_plain: { base: [0.58, 0.30, 0.22], line: [0.47, 0.24, 0.18] },
      cat_tower: { base: [0.86, 0.86, 0.84], line: [0.76, 0.76, 0.74] },
      cat_glass: { base: [0.18, 0.31, 0.47], line: [0.12, 0.22, 0.34] },
      cat_plain: { base: [0.86, 0.86, 0.84], line: [0.76, 0.76, 0.74] },
      // opt-in Wesley Place (red brick base; the smooth cream wall is also the 24th Annex)
      wesley_brick: { base: [0.69, 0.27, 0.18], line: [0.62, 0.40, 0.32] },
      wesley_cream_plain: { base: [0.86, 0.81, 0.72], line: [0.76, 0.71, 0.62] },
      // opt-in Aertson Midtown (limestone storefront podium, red-brown brick lower wings, warm cream upper towers, slate mansard)
      aertson_base: { base: [0.86, 0.83, 0.76], line: [0.76, 0.73, 0.66] },
      aertson_brick: { base: [0.58, 0.30, 0.22], line: [0.68, 0.60, 0.52] },
      aertson_cream: { base: [0.87, 0.82, 0.72], line: [0.77, 0.72, 0.63] },
      aertson_plain: { base: [0.87, 0.82, 0.72], line: [0.77, 0.72, 0.63] },
      aertson_slate: { base: [0.30, 0.33, 0.37], line: [0.22, 0.24, 0.28] },
      // opt-in Twenty & Grand Apartments (tan end blocks, dark brown middle, white entrance tower) and the blue corner storefront
      grand_tan: { base: [0.62, 0.54, 0.45], line: [0.52, 0.45, 0.37] },
      grand_brown: { base: [0.36, 0.28, 0.25], line: [0.28, 0.215, 0.19] },
      grand_white: { base: [0.87, 0.86, 0.84], line: [0.74, 0.73, 0.71] },
      grand_plain: { base: [0.62, 0.54, 0.45], line: [0.52, 0.45, 0.37] },
      corner_blue: { base: [0.2, 0.54, 0.72], line: [0.16, 0.45, 0.61] },
      // opt-in Kimpton Aertson Hotel (warm greige precast panel grid, crisp white piers, dark-mullioned vertical glass)
      // opt-in Kimpton Aertson Hotel stucco panels and base bricks
      kimpton_greige: { base: [0.70, 0.65, 0.59], line: [0.58, 0.54, 0.49] },
      kimpton_glass: { base: [0.22, 0.29, 0.36], line: [0.14, 0.18, 0.22] },
      kimpton_white: { base: [0.92, 0.91, 0.88], line: [0.82, 0.81, 0.78] },
      // opt-in 2525 West End (warm buff stone grid + reflective blue-grey glass, red-brown brick side wings)
      we2525_stone: { base: [0.74, 0.67, 0.56], line: [0.63, 0.57, 0.47] },
      we2525_brick: { base: [0.56, 0.29, 0.22], line: [0.66, 0.58, 0.50] },
      we2525_retail: { base: [0.80, 0.77, 0.71], line: [0.69, 0.66, 0.60] },
      we2525_plain: { base: [0.74, 0.67, 0.56], line: [0.63, 0.57, 0.47] },
      // opt-in Homewood Suites (cream limestone base, warm terracotta brick mid-floors, cream top frieze)
      homewood_brick: { base: [0.95, 0.46, 0.34], line: [0.8, 0.5, 0.4] },
      homewood_ashlar: { base: [0.96, 0.93, 0.87], line: [0.8, 0.75, 0.68] },
      brick_infinity: { base: [1, 0.88, 0.75], line: [0.98, 0.93, 0.86] }, // opt-in Infinity apartments: pale tan, white and grey brown blend
      // opt-in The Adelicia (limestone panels; its brick is brick_house_taupe, its glass Massing.wallBands)
      adelicia_podium: { base: [0.76, 0.70, 0.60], line: [0.64, 0.58, 0.49] },
      adelicia_glass: { base: [0.40, 0.58, 0.59], line: [0.22, 0.26, 0.28] },
      adelicia_plain: { base: [0.76, 0.70, 0.60], line: [0.64, 0.58, 0.49] },
      // opt-in power plant cluster (Power House, the plant west of it, its switchyard fence), lined by facadeStyles.plantWalls
      metal_plant_tan: { base: [0.86, 0.65, 0.42], line: [0.66, 0.48, 0.29] },
      metal_plant_dark: { base: [0.29, 0.27, 0.28], line: [0.18, 0.165, 0.17] },
      board_plant_fence: { base: [0.35, 0.28, 0.23], line: [0.21, 0.16, 0.13] },
      panel_plant: { base: [0.82, 0.81, 0.79], line: [0.6, 0.59, 0.57] },
      shutter_plant: { base: [0.31, 0.345, 0.31], line: [0.19, 0.215, 0.195] },
      louvre_plant: { base: [0.52, 0.59, 0.66], line: [0.3, 0.37, 0.44] },
      screen_plant_brick: { base: [0.66, 0.36, 0.28], line: [0.44, 0.22, 0.17] },
      // opt-in Centennial Sportsplex (red brick, teal ribbed halls, silver louvre boxes lined by facadeStyles.plantWalls)
      sportsplex_brick: { base: [0.84, 0.28, 0.18], line: [0.69, 0.23, 0.15] },
      sportsplex_metal: { base: [0.67, 0.89, 0.97], line: [0.50, 0.68, 0.76] },
      sportsplex_louvre: { base: [0.86, 0.88, 0.91], line: [0.52, 0.53, 0.58] },
      brick_zerfoss: { base: [0.71, 0.35, 0.27], line: [0.76, 0.66, 0.57] }, // opt-in Zerfoss Health Center red brick with light mortar (Street View N, Jan 2021)
      trim: { white: [0.93, 0.92, 0.88], stone: [0.8, 0.74, 0.62], glass: [0.22, 0.24, 0.27], cream: [0.9, 0.85, 0.75] }, // cream: opt-in Benson window surrounds
      glassDay: [0.35, 0.48, 0.6], glassIngram: [0.7, 0.8, 0.84], glassOwen: [0.36, 0.52, 0.52], glassCollege: [0.3, 0.37, 0.42], glassDivinity: [0.27, 0.333, 0.378], glassPale: [0.68, 0.66, 0.56], glassLaw: [0.52, 0.62, 0.68], glassStadium: [0.22, 0.31, 0.39], glassMcGugin: [0.56, 0.64, 0.72], glassBenson: [0.3, 0.12, 0.1], glassMcn: [0.55, 0.85, 0.87], glassCat: [0.25, 0.44, 0.66], glassDark: [0.14, 0.17, 0.22], // glassMcn = opt-in Medical Center North tower, pale green; glassCat = reflective sky-blue curtain glass; glassDark = dark architectural glazing
      // glassBenson = opt-in Benson Science Hall, dark maroon (blinds behind the glass in every Earth frame); pale = sky reflection, glassOwen = Owen curtain walls, greener (Street View 2025), glassDivinity = Divinity north range, about 10% darker than glassCollege (opt-in)
    },
    alumniMasonry: { courses: 37, bricksPerBay: 15, mortarScale: 1.14, mortarSize: 0.13 },
    uclubShades: [0.82, 0.035], // opt-in University Club brick blend: darkest shade and step, nine shades
    uclubMasonry: { size: 1024, courses: 72, bricksPerBay: 12, mortarSize: 0.18, rowShare: 0.4 }, // opt-in University Club long thin bricks; rowShare: part of the shade a whole course shares
    infinityShades: [0.82, 0.04], // opt-in Infinity apartments brick blend: darkest shade and step
    infinityMasonry: { size: 1024, courses: 50, bricksPerBay: 16, mortarSize: 0.16, rowShare: 0 }, // about 80 mm courses
    paintedVariation: 0.2, // opt-in brick_house_cream: paint evens out the shades of the bricks
    ebiMasonry: { courses: 42, bricksPerBay: 16, mortarScale: 1.16, mortarSize: 0.14 },
    // Shared Kirkland running-bond brick at 1.4x brick size (42 / 1.4 = 30 courses, 16 / 1.4 ~= 11 bricks per bay).
    uniformBrick: { courses: 30, bricksPerBay: 11, mortarSize: 0.14, shadeStart: 0.91, shadeStep: 0.019, shades: 9, seed: 1103 },
    kirklandStone: { courses: 11, blocks: 5, joint: 3, variation: 0.26 },
    calhounAshlar: { courses: 6, blocks: 3, joint: 2, variation: 0.07 }, // opt-in limestone_calhoun: smooth coursed ashlar per window bay, joint in texture pixels
    scarrittStone: { size: 512, width: 7.2, height: 8, // opt-in: tile size in pixels and meters, courses and mean blocks per window bay, joint in texture pixels, tints picked per block
      stone_scarritt: { courses: 20, blocks: 4, joint: 1, variation: 0.13, tints: [[1, 1, 1], [1.03, 1.01, 0.97], [0.96, 0.94, 0.92], [1.05, 1.04, 1.02], [0.9, 0.91, 0.93], [1.01, 0.95, 0.88]] as const },
      stone_archives: { courses: 11, blocks: 4, joint: 1, variation: 0.09, tints: [[1, 1, 1], [1.03, 1.02, 1], [0.95, 0.95, 0.96]] as const },
      stone_house_brown: { courses: 14, blocks: 5, joint: 2, variation: 0.2, tints: [[1, 1, 1], [1.18, 1.16, 1.12], [0.78, 0.76, 0.76], [1.1, 0.98, 0.86], [0.92, 0.94, 0.98]] as const },
      stone_house_cream: { courses: 24, blocks: 6, joint: 1, variation: 0.14, tints: [[1, 1, 1], [1.02, 1.01, 0.98], [0.93, 0.92, 0.9], [0.98, 0.94, 0.86]] as const },
      stone_house_pale: { courses: 14, blocks: 5, joint: 2, variation: 0.16, tints: [[1, 1, 1], [1.05, 1.04, 1.02], [0.9, 0.9, 0.9], [0.98, 0.95, 0.9]] as const },
    },
    lawStone: { courses: 16, blocks: 7, joint: 2, variation: 0.42 }, // Law School tower base: smaller, rougher bush hammered blocks (13-sv-north) // Kirkland ground storey stone, per window bay; joint in texture pixels
    // Garland Hall masonry tile (src/world/garlandMasonry.ts): size in pixels, width and height in meters. Brick: courses and Flemish
    // bond periods per tile, stretcher share of a period, joint in meters, shades with their share of the bricks. Ashlar: course
    // heights in order (repeated), block length range and joint in meters.
    garlandMasonry: { size: 1024, width: 9.6, height: 7.68, seed: 2025, courses: 96, periods: 30, stretcher: 0.64, joint: 0.021, variation: 0.14,
      ashlarCourses: [0.3, 0.15, 0.22, 0.38, 0.15, 0.3, 0.2], ashlarRepeats: 4, ashlarLength: [0.35, 0.95] as const, ashlarJoint: 0.016, ashlarVariation: 0.1,
      shades: {
        brick_garland_pavilion: [
          { tone: [0.72, 0.41, 0.26] as const, share: 5 }, { tone: [0.78, 0.52, 0.35] as const, share: 3 }, { tone: [0.61, 0.3, 0.21] as const, share: 3 },
          { tone: [0.4, 0.24, 0.21] as const, share: 1.2 }, { tone: [0.66, 0.57, 0.46] as const, share: 1 }],
        brick_garland_hall: [
          { tone: [0.53, 0.26, 0.19] as const, share: 5 }, { tone: [0.6, 0.33, 0.24] as const, share: 3 }, { tone: [0.46, 0.21, 0.17] as const, share: 3 },
          { tone: [0.36, 0.2, 0.19] as const, share: 1.2 }],
      } },
    rothschildMasonry: {
      size: 1024, width: 25.6, height: 8.32, columns: 112, courses: 104, clinker: [0.43, 0.30, 0.28] as const,
      seed: 305, variation: 0.21, clinkerFraction: 0.09, joint: 0.9,
      slate: { course: 0.5, tile: 1.4, variation: [0.91, 0.96, 1, 1.03, 1.07], seam: 0.023 },
      diaper: { brick: 0.24, course: 0.135, span: 7, depth: 0.027, low: -1.15, tint: [0.60, 0.48, 0.45, 1] as const },
    },
  },
  landmarkParts: {
    stone: [0.82, 0.77, 0.66, 1] as const, copper: [0.42, 0.56, 0.5, 1] as const, brick: [0.45, 0.2, 0.15, 1] as const, mechGray: [0.5, 0.5, 0.5, 1] as const, white: [0.94, 0.93, 0.9, 1] as const, slate: [0.25, 0.27, 0.3, 1] as const,
    trimUnderside: { shade: 0.42, minBlue: 0.55, minDown: 0.5 },
    plinthH: 1.5, bandH: 0.25, bandOut: 0.07, merlon: { w: 0.5, h: 0.5, pitch: 0.9, band: 0.35 },
    tower: { size: 5, minShaft: 14, cap: 4.5, faceSize: 2.6, bandEvery: 4 },
    colonnade: { radius: 0.45, spacing: 3.5, depth: 2.4, stylobate: 1.0, maxHeight: 9, entablature: 0.9, pediment: 0.2 },
    dome: { maxRadius: 7, drum: 3 },
    mech: { areaPer: 500, min: 2, max: 4 },
    chimney: { size: 0.8, rise: 1.5 },
  },
  westEndTower: {
    limestone: [0.75, 0.69, 0.57, 1] as const, trim: [0.87, 0.81, 0.69, 1] as const,
    shadedStone: [0.61, 0.55, 0.46, 1] as const, interior: [0.67, 0.62, 0.53, 1] as const,
    mortar: [0.68, 0.62, 0.52, 1] as const,
    bronze: [0.52, 0.32, 0.13, 1] as const, bellInterior: [0.27, 0.16, 0.07, 1] as const,
    serviceMetal: [0.42, 0.46, 0.5, 1] as const, glow: [0.37, 0.23, 0.10] as const,
    shellDepth: 0.62, reveal: 0.09, archSamples: 16, bellSegments: 32,
    shoulderPier: {
      edgeInset: 0.24, plinthWidth: 0.94, plinthDepth: 0.76, plinthHeight: 0.24,
      shaftWidth: 0.66, shaftDepth: 0.55, ribWidth: 0.28, ribDepth: 0.66,
      collarWidth: 0.80, collarDepth: 0.69, collarHeight: 0.14, collarDrop: 0.44, capRise: 0.83,
    },
  },
  stadium: {
    field: {
      y0: 0.46, h: 0.14, stripeLift: 0.05, lineW: 0.24, borderW: 0.72, hashW: 0.16, hashLen: 0.75,
      uStart: -601.1, uEnd: -491.5, wWest: -491.7, wEast: -442.8,
      goalStart: -592.0, goalEnd: -500.6, yard5: 4.572, hashOffset: 6.0,
      numInset: 8.2, numHeight: 1.83, numDigitW: 1.05, numHalfGap: 0.28, arrowOffset: 0.35, arrowLen: 0.55, arrowHalfW: 0.36,
      wordCharW: 3.05, wordCharGap: 0.72, wordCharH: 5.3, wordOutline: 0.24,
      centerLogoHalfU: 5.4, centerLogoHalfW: 4.6, centerLogoOutline: 0.38,
      turf: [0.22, 0.50, 0.21, 1] as const, turfAlt: [0.28, 0.57, 0.26, 1] as const,
      endzone: [0.68, 0.55, 0.25, 1] as const, markBorder: [0.08, 0.08, 0.09, 1] as const,
      line: [0.95, 0.95, 0.93, 1] as const, goalPost: [0.92, 0.8, 0.18, 1] as const,
      postY0: 0.60, postBaseOut: 1.8, crossbarH: 3.05, crossbarW: 5.64, uprightH: 7.6, postR: 0.13, postSides: 14,
      neckBend: 1.1, neckSteps: 8, postPadR: 0.27, postPadTop: 1.85, postPad: [0.13, 0.13, 0.14, 1] as const, // gooseneck radius, and the pad around the ground post
    },
    bowl: {
      segments: 18, tiers: 16, innerWallH: 2.2, innerWallThick: 0.6, topParapetH: 1.35, topParapetThick: 0.6,
      aisleCount: 5, aisleWidth: 1.35, aisleStep: { rise: 0.21, run: 0.29 }, portalCount: 5, portalWidth: 3.2, portalHeight: 2.5, portalTier: 0.42,
      concourseFrac: 0.58, concourseTop: 10.5, strutRadius: 0.2, braceRadius: 0.1,
      pierSpacing: 7.5, pierSize: 0.9, pierH: 3.2, wallH: 1.1, fenceH: 2.0, picketSpacing: 0.55,
      gateGap: [-561, -549] as const, towerZones: [[-579.5, -568.5], [-523.5, -512.5]] as const,
      concrete: [0.74, 0.72, 0.68, 1] as const, soffit: [0.65, 0.63, 0.60, 1] as const,
      treadStripe: [0.46, 0.46, 0.48, 1] as const, stair: [0.85, 0.83, 0.79, 1] as const,
      portalDark: [0.12, 0.13, 0.15, 1] as const, steel: [0.85, 0.85, 0.83, 1] as const,
      eastSeatStripe: [0.27, 0.28, 0.31, 1] as const,
      brick: [0.58, 0.28, 0.21, 1] as const, cap: [0.82, 0.79, 0.72, 1] as const,
      iron: [0.14, 0.14, 0.15, 1] as const,
      southTop: 12.8, southTiers: 10,
      eastTop: 22.6, westTop: 21.5,
    },
  },
  // Photo-fit massing (src/world/buildingMassing.ts): colors sampled by eye from reference photos. Pitched roofs and the tower shaft.
  massing: { paverBed: 0.012, // single paving stones lie this far (m) over their plain sheet (src/world/buildingPaving.ts)
    slabOver: 0.02, // hand-fit slabs grow this much (m) on every side and on top, so a slab flush with a wall or roof never z fights it
    collisionTris: 100, // triangles per block in the collision copy of buildings and ground (src/world/collisionTwin.ts)
    // opt-in curved ramps (Massing.pathRamps, src/world/pathRamp.ts; Buttrick Hall north door): sides reach skirt under the
    // lowest point, curb height over the walk and width, railing height over the curb, post and top rail sizes, post spacing.
    pathRamp: { skirt: 0.6, curb: 0.15, curbWidth: 0.2, railHeight: 0.85, post: 0.05, rail: 0.05, postSpacing: 1.5 },
    // opt-in mansard roofs and mansard dormers (src/world/buildingMansard.ts, Benson Science Hall): eave overhang and cornice
    // depth, deck seam pitch, rib width, lift and shade; dormer face proud of the wall line, roof overhang, frame and sill widths,
    // gap between lights, how far the glass stands proud and the arc samples. Meters, read by eye from the Google Earth frames.
    mansardFit: { overhang: 0.35, tileLift: 0.04 /* opt-in slate tiles, over the slope */, cornice: 0.55, seam: 0.9, seamRib: 0.06, seamLift: 0.02, seamDark: 0.82, dormerProud: 0.12, dormerEave: 0.15, frame: 0.18, sill: 0.25, lightGap: 0.14, glassProud: 0.02, arcSteps: 8 }, baseH: 3, baseStone: [0.58, 0.58, 0.56, 1] as const, flatRoof: [0.66, 0.66, 0.64, 1] as const, slate: [0.46, 0.48, 0.52, 1] as const, towerBrick: [0.8, 0.38, 0.27, 1] as const,
    // opt-in precast panels with funnel windows (Massing.panelWalls, src/world/facetedPanels.ts, 25th Avenue office tower): rib width at the
    // foot of the funnel, how far the funnel reaches over the window head and under the sill, joint width. Meters, by eye from Street View.
    panelWalls: { rib: 0.1, head: 0.1, drop: 1.15, line: 0.03, proud: 0.04, calm: 0.93, face: [0.97, 0.96, 0.945, 1] as const, joint: [0.8, 0.8, 0.79, 1] as const,
      blind: [0.76, 0.78, 0.81, 1] as const, back: [0.05, 0.05, 0.07, 1] as const, glass: [[0.025, 0.028, 0.045, 0.95], [0.035, 0.04, 0.06, 0.95], [0.02, 0.022, 0.038, 0.95], [0.045, 0.05, 0.07, 0.95]] as const },
    // opt-in glazing rows on fitted wall paths (Massing.wallBands, src/world/wallBands.ts, medical center): how far the panes stand proud of the
    // wall, mullion and rail sizes, the shortest wall that gets a row, and the colours read by eye from the Google Earth frames of 10/2025
    wallBands: { proud: 0.04, mullion: 0.09, rail: 0.11, minRun: 0.8, ribs: { sheet: [0.94, 0.935, 0.92, 1] as const, line: [0.87, 0.865, 0.855, 1] as const }, back: [0.12, 0.15, 0.19, 1] as const, panel: [0.8, 0.84, 0.86, 1] as const,
      accents: [[0.75, 0.3, 0.2, 1], [0.86, 0.66, 0.25, 1], [0.36, 0.56, 0.72, 1], [0.8, 0.84, 0.86, 1]] as const,
      glass: { bronze: [0.32, 0.27, 0.27, 0.7] as const, dark: [0.17, 0.2, 0.25, 0.8] as const, teal: [0.36, 0.55, 0.62, 0.7] as const, seafoam: [0.15, 0.45, 0.38, 0.94] as const, seagreen: [0.05, 0.25, 0.225, 0.92] as const /* The Adelicia, curtains drawn and open */, blue: [0.4, 0.6, 0.74, 0.7] as const,
        // Wond'ry curtain wall, sky-facing lights and shaded panels beneath the overhang.
        azure: [0.19, 0.49, 0.73, 0.86] as const, smoke: [0.075, 0.19, 0.25, 0.86] as const,
        night: [0.02, 0.05, 0.055, 0.88] as const /* its shaded ground storey */, cobalt: [0.03, 0.1, 0.24, 0.88] as const /* Caterpillar tower */, onyx: [0.02, 0.025, 0.05, 0.97] as const /* Loews smoked glass */, mint: [0.3, 0.49, 0.46, 0.82] as const /* Infinity apartments, pale blinds behind green glass */ },
      frame: { iron: [0.2, 0.2, 0.22, 1] as const, pewter: [0.46, 0.48, 0.48, 1] as const, silver: [0.8, 0.84, 0.86, 1] as const, cream: [0.86, 0.83, 0.77, 1] as const } },
    tones: {
      // opt-in Garland rock garden ground (Massing.pavements, read by eye from the walking video): paver bed as seen from afar, pine
      // straw, leaf litter over soil, sedge lawn, planter soil and the dark areaway grate
      gardenPaving: [0.7, 0.67, 0.62, 1] as const, pineStraw: [0.41, 0.26, 0.19, 1] as const, leafLitter: [0.4, 0.3, 0.22, 1] as const,
      sedgeLawn: [0.45, 0.45, 0.2, 1] as const, planterSoil: [0.38, 0.27, 0.2, 1] as const, gardenGrate: [0.13, 0.12, 0.12, 1] as const,
      houseShingle: [0.45, 0.33, 0.28, 1] as const, houseShingleGrey: [0.47, 0.46, 0.42, 1] as const, houseShingleSlate: [0.53, 0.535, 0.525, 1] as const, houseTar: [0.31, 0.275, 0.24, 1] as const, houseLawn: [0.49, 0.63, 0.31, 1] as const, rotcTile: [0.47, 0.57, 0.53, 1] as const, rotcTileDark: [0.41, 0.5, 0.47, 1] as const,
      scarrittStone: [0.81, 0.7, 0.55, 1] as const, archivesStone: [0.88, 0.82, 0.71, 1] as const, scarrittSlate: [0.61, 0.62, 0.59, 1] as const, scarrittTin: [0.6, 0.67, 0.71, 1] as const, scarrittShingle: [0.5, 0.41, 0.38, 1] as const, scarrittBronze: [0.27, 0.22, 0.17, 1] as const, // opt-in Scarritt campus: wall stones, speckled slate, lead roof deck, brown shingles, bronze plaques
      medTeal: [0.4, 0.58, 0.62, 1] as const, medPlant: [0.4, 0.38, 0.36, 1] as const, medSilver: [0.7, 0.74, 0.78, 1] as const, medCream: [0.84, 0.79, 0.7, 1] as const, medTan: [0.66, 0.6, 0.53, 1] as const,
      zerfossPrecast: [0.82, 0.68, 0.51, 1] as const, zerfossPrecastDeep: [0.54, 0.45, 0.34, 1] as const, zerfossBronze: [0.19, 0.14, 0.1, 1] as const, zerfossGlass: [0.36, 0.28, 0.22, 1] as const, zerfossGlassSky: [0.45, 0.47, 0.53, 1] as const, zerfossSail: [0.93, 0.91, 0.86, 1] as const, zerfossRust: [0.4, 0.19, 0.15, 1] as const, zerfossStone: [0.44, 0.4, 0.33, 1] as const, zerfossUnit: [0.56, 0.57, 0.58, 1] as const, /* zerfoss*: opt-in Zerfoss Health Center */ mcnCream: [0.98, 0.93, 0.81, 1] as const, mcnMint: [0.72, 0.9, 0.79, 1] as const, /* opt-in Stevenson Center (shared/fitStevenson.ts): tan ashlar, pale precast, exposed aggregate, dark glazing, lowered blinds, grey green arcade panels */ stvAshlar: [0.80, 0.71, 0.55, 1] as const, stvPrecast: [0.83, 0.77, 0.66, 1] as const, stvAggregate: [0.74, 0.65, 0.52, 1] as const, stvGlass: [0.2, 0.25, 0.28, 1] as const, stvBlind: [0.84, 0.85, 0.83, 1] as const, stvSage: [0.45, 0.57, 0.53, 1] as const, /* opt-in Medical Center North Round Wing */ ribConcrete: [0.46, 0.31, 0.24, 1] as const, mulch: [0.42, 0.30, 0.21, 1] as const, terracotta: [0.58, 0.30, 0.23, 1] as const, bronze: [0.45, 0.39, 0.35, 1] as const, deck: [0.31, 0.33, 0.31, 1] as const, alumniBrick: [0.53, 0.32, 0.26, 1] as const, copper: [0.43, 0.65, 0.66, 1] as const, helipad: [0.81, 0.36, 0.30, 1] as const, gravel: [0.59, 0.40, 0.27, 1] as const, slate: [0.42, 0.44, 0.48, 1] as const, slateBlue: [0.31, 0.34, 0.41, 1] as const, teal: [0.3, 0.52, 0.49, 1] as const, umbrellaGreen: [0.14, 0.38, 0.24, 1] as const, sage: [0.62, 0.68, 0.64, 1] as const, membrane: [0.8, 0.8, 0.77, 1] as const, iron: [0.1, 0.1, 0.11, 1] as const, patio: [0.72, 0.71, 0.67, 1] as const, stone: [0.8, 0.77, 0.68, 1] as const, limestone: [0.85, 0.82, 0.75, 1] as const, copperGreen: [0.435, 0.64, 0.56, 1] as const, door: [0.4, 0.22, 0.12, 1] as const, glass: [0.3, 0.36, 0.42, 1] as const, towerGlass: [0.56, 0.60, 0.61, 1] as const, towerGlassPale: [0.71, 0.73, 0.71, 1] as const, towerConcrete: [0.73, 0.72, 0.68, 1] as const, brick: [0.66, 0.31, 0.22, 1] as const, sacBrick: [0.75, 0.41, 0.28, 1] as const /* opt-in: Studio Art Center brick, matches brick_sac */, brickDeep: [0.42, 0.2, 0.15, 1] as const, cobble: [0.5, 0.48, 0.47, 1] as const, cobble2: [0.57, 0.55, 0.53, 1] as const, sky: [0.55, 0.7, 0.8, 1] as const, white: [0.93, 0.93, 0.9, 1] as const, paving: [0.74, 0.62, 0.45, 1] as const, ivy: [0.24, 0.3, 0.21, 1] as const, groundcover: [0.58, 0.62, 0.2, 1] as const, plaza: [0.55, 0.37, 0.32, 1] as const, garlandPanel: [0.71, 0.33, 0.24, 1] as const, garlandGlass: [0.37, 0.56, 0.61, 1] as const, olinConcrete: [0.69, 0.67, 0.63, 1] as const, olinShade: [0.5, 0.48, 0.45, 1] as const, olinGlass: [0.2, 0.23, 0.26, 1] as const,
      // opt-in Vanderbilt Bookstore and 2525 West End: cream and terracotta shop fronts, their tan window film and dark soffit (visitor
      // photos, May 2026; those and the soffit go over 1 because they are always in the canopy's shade), cool pale precast and the lot's asphalt (Google Earth, October 2025)
      shopCream: [1.22, 1.07, 0.82, 1] as const, shopTerra: [0.98, 0.49, 0.36, 1] as const, shopPale: [0.86, 0.86, 0.83, 1] as const, shopTan: [0.8, 0.7, 0.5, 1] as const,
      towerRose: [0.7, 0.38, 0.32, 1] as const, shopSoffit: [1.15, 1.13, 1.12, 1] as const, lotAsphalt: [0.25, 0.25, 0.27, 1] as const,
      // opt-in 21st Ave strip tones: painted green and blue stucco, its blue awning, a lighter brick and a weathered deck
      grandTan: [0.62, 0.54, 0.45, 1] as const, grandBrown: [0.36, 0.28, 0.25, 1] as const, cornerBlue: [0.2, 0.54, 0.72, 1] as const, signGreen: [0.05, 0.38, 0.25, 1] as const, // 21st and Grand
      stripGreen: [0.30, 0.62, 0.25, 1] as const, stripBlue: [0.60, 0.75, 0.90, 1] as const, stripAwning: [0.20, 0.35, 0.70, 1] as const, stripBrick: [0.62, 0.40, 0.30, 1] as const, stripDeck: [0.55, 0.42, 0.28, 1] as const, stripRoof: [0.2, 0.21, 0.22, 1] as const, pergolaYellow: [0.9, 0.78, 0.26, 1] as const, stuccoSalmon: [0.9, 0.74, 0.66, 1] as const, signBlue: [0.18, 0.42, 0.74, 1] as const, woodOrange: [0.64, 0.4, 0.21, 1] as const,
      // opt-in Garland Hall 2025 addition (round 4, read by eye from web IMG_0901 and img0897): coral fiber-cement cladding and
      // its joint shadow, reflective blue-teal curtain wall (mid, sky-lit upper rows, dark ground floor), dark bronze frames,
      // lighter window glass in the red wing, pale grey metal panel band, and the historic gable brick
      garlandCoral: [0.88, 0.44, 0.4, 1] as const, garlandCoralDeep: [0.56, 0.25, 0.23, 1] as const, garlandSlate: [0.36, 0.38, 0.42, 1] as const, // garlandSlate: opt-in darker slate for the Garland hip
      garlandCurtain: [0.56, 0.74, 0.88, 1] as const, garlandCurtainSky: [0.72, 0.86, 0.97, 1] as const, garlandCurtainDark: [0.3, 0.4, 0.46, 1] as const,
      garlandBronze: [0.23, 0.25, 0.26, 1] as const, garlandPane: [0.2, 0.27, 0.32, 1] as const, garlandMetal: [0.8, 0.82, 0.83, 1] as const, garlandGableBrick: [0.57, 0.33, 0.26, 1] as const,
      // opt-in Garland Hall refit against the user's walking video (December 2026): deep red panels and their joints, black frames, dark
      // rooms behind the ground floor glass, the lobby wall, green tinted round columns, warm light lines, window shades and the
      // unlit glass under them, carved stone blocks and the oak south doors
      garlandRedBrick: [0.49, 0.26, 0.2, 1] as const, garlandDarkGlass: [0.11, 0.15, 0.15, 1] as const, garlandMaroon: [0.7, 0.25, 0.27, 1] as const, garlandMaroonDeep: [0.27, 0.09, 0.1, 1] as const, garlandBlack: [0.085, 0.085, 0.09, 1] as const,
      garlandInside: [0.1, 0.095, 0.09, 1] as const, garlandLobby: [0.3, 0.32, 0.31, 1] as const, garlandGreen: [0.5, 0.72, 0.6, 1] as const,
      garlandGlow: [1, 0.86, 0.6, 1] as const, garlandShade: [0.74, 0.8, 0.74, 1] as const, garlandDim: [0.2, 0.25, 0.28, 1] as const,
      garlandCarved: [0.93, 0.87, 0.73, 1] as const, garlandOak: [0.66, 0.4, 0.19, 1] as const,
      // opt-in Divinity School: pale green weathered copper (verdigris) roofs and spire, the gable-end brick, the dark of the pierced and
      // louvered openings, and its pale slat tone (read by eye from the Google Earth frames, data/reference/divinity)
      verdigris: [0.5, 0.72, 0.64, 1] as const, divinityBrick: [0.57, 0.29, 0.235, 1] as const, buttrickBrick: [0.72, 0.4, 0.315, 1] as const, buttrickStone: [0.95, 0.89, 0.76, 1] as const, buttrickBronze: [0.22, 0.19, 0.165, 1] as const, buttrickGlass: [0.27, 0.37, 0.51, 1] as const, buttrickGranite: [0.62, 0.56, 0.52, 1] as const, buttrickBronzeCast: [0.3, 0.22, 0.15, 1] as const, /* buttrick*: opt-in Buttrick Hall cream limestone, bronze sash frames, blue grey glass, statue pedestal granite and cast bronze */ divinityLanding: [0.44, 0.43, 0.41, 1] as const, divinityDark: [0.12, 0.11, 0.11, 1] as const, divinitySlat: [0.6, 0.5, 0.45, 1] as const,
      parthenonStone: [0.87, 0.77, 0.56, 1] as const, parthenonDeep: [0.76, 0.66, 0.46, 1] as const, parthenonRoof: [0.72, 0.65, 0.50, 1] as const, parthenonPlaza: [0.80, 0.74, 0.62, 1] as const,
      // opt-in Benson Science Hall and Old Central: brick to match brick_benson, the grey-blue mansard slate, pale painted cornice
      // and dormers, Old Central's deeper brick and its pale grey standing-seam tin roof
      bensonBrick: [0.79, 0.41, 0.29, 1] as const, bensonBase: [0.6, 0.31, 0.23, 1] as const, bensonSlate: [0.54, 0.57, 0.62, 1] as const,
      shingleGray: [0.47, 0.47, 0.48, 1] as const, shingleBrown: [0.43, 0.34, 0.28, 1] as const, shingleCharcoal: [0.27, 0.28, 0.3, 1] as const, shingleTan: [0.58, 0.5, 0.41, 1] as const, tarRoof: [0.33, 0.33, 0.34, 1] as const, bensonSpire: [0.36, 0.4, 0.48, 1] as const,
      bensonTrim: [0.9, 0.85, 0.75, 1] as const, bensonDark: [0.15, 0.13, 0.12, 1] as const, bensonGlass: [0.3, 0.12, 0.1, 1] as const,
      oldCentralBrick: [0.66, 0.28, 0.22, 1] as const, oldCentralTin: [0.74, 0.76, 0.78, 1] as const, oldCentralRidge: [0.6, 0.62, 0.64, 1] as const,
      // opt-in: FirstBank Stadium (2025/2026 Huber Center and South End Zone)
      stadiumCharcoal: [0.25, 0.27, 0.30, 1] as const, stadiumFrosted: [0.91, 0.92, 0.93, 1] as const,
      stadiumTan: [0.85, 0.80, 0.71, 1] as const, stadiumGlass: [0.30, 0.42, 0.50, 1] as const,
      stadiumScreen: [0.11, 0.12, 0.14, 1] as const, stadiumTurf: [0.22, 0.50, 0.21, 1] as const,
      stadiumSoffit: [0.56, 0.36, 0.22, 1] as const, stadiumBrick: [0.58, 0.28, 0.21, 1] as const,
      stadiumGold: [0.68, 0.55, 0.26, 1] as const, stadiumWhite: [0.94, 0.94, 0.91, 1] as const,
      // opt-in Calhoun Hall: gable and arch-panel brick (about 90 percent of the lit wall brick), warm limestone, and plain warm
      // colours for the portico mural panel (simple blocks, not a copy of the artwork)
      calhounBrick: [0.7, 0.41, 0.3, 1] as const, calhounSlate: [0.64, 0.66, 0.68, 1] as const, calhounJamb: [0.2, 0.15, 0.15, 1] as const, calhounStone: [0.94, 0.91, 0.85, 1] as const, calhounOchre: [0.78, 0.6, 0.3, 1] as const, calhounOlive: [0.47, 0.52, 0.3, 1] as const, calhounRust: [0.66, 0.36, 0.22, 1] as const, calhounRing: [1.3, 1.28, 1.2, 1] as const, calhounSoffit: [0.62, 0.58, 0.52, 1] as const, calhounSill: [1.25, 1.24, 1.18, 1] as const, calhounLine: [0.28, 0.17, 0.12, 1] as const, // calhounRing: the near-white gable arch rings (over 1 so the shaded east face still reads white as in the photos); calhounSill: bright window sill blocks; calhounLine: warm brown shadow lines round the rings; calhounSoffit: shaded portico arch soffits
      // opt-in Central Library: 1941 deep brick, 1969 precast concrete, exposed-aggregate podium, dark glazing
      libraryBrick: [0.58, 0.30, 0.23, 1] as const, libraryConcrete: [0.80, 0.77, 0.70, 1] as const, libraryAggregate: [0.54, 0.43, 0.34, 1] as const, libraryDarkGlass: [0.14, 0.17, 0.20, 1] as const,
      // opt-in Blair School of Music and Ingram Center: orange-red brick, pale precast strips, dark slot glass, buff brick,
      // the blue-grey lobby curtain wall and the silver standing-seam hall roof
      blairBrick: [0.68, 0.37, 0.27, 1] as const, blairStone: [0.86, 0.83, 0.76, 1] as const, blairGlass: [0.12, 0.14, 0.17, 1] as const,
      blairBuff: [0.84, 0.78, 0.66, 1] as const, blairDark: [0.24, 0.21, 0.19, 1] as const,
      ingramGlass: [0.42, 0.52, 0.56, 1] as const, ingramMetal: [0.74, 0.77, 0.80, 1] as const,
      // opt-in Recreation and Wellness Center: red brick, cream stone, blue-grey curtain glass, pale mullions and fins, dark roof slots,
      // brown and white membrane roofs, the pale teal pool bay roof, black iron fence and lamp posts
      recBrick: [0.64, 0.34, 0.26, 1] as const, recStone: [0.86, 0.82, 0.72, 1] as const, recGlass: [0.24, 0.32, 0.41, 1] as const, recMullion: [0.86, 0.87, 0.86, 1] as const,
      villagePool: [0.31, 0.78, 0.85, 1] as const,
      recSlot: [0.36, 0.37, 0.38, 1] as const, recBrown: [0.50, 0.36, 0.27, 1] as const, recWhite: [0.86, 0.85, 0.82, 1] as const, recTeal: [0.45, 0.62, 0.58, 1] as const,
      // opt-in McGugin Center (shared/fitMcGuginCenter.ts): rust brown membrane roofs and the grey olive strip on the hall's south edge (Earth top 10/2025)
      keckGlass: [0.02, 0.03, 0.05, 1] as const, keckSign: [0.62, 0.14, 0.13, 1] as const, // opt-in Keck Center near-black mirror glass and small red lawn sign (Street View 1/2025)
      annex24Stucco: [1, 0.91, 0.72, 1] as const, // opt-in 24th Annex warm cream stucco (Street View 2021, 2025)
      uclubFrame: [0.43, 0.41, 0.37, 1] as const, uclubHip: [0.3, 0.46, 0.4, 1] as const, // opt-in University Club ballroom window bars and copper hip caps
      uclubGravel: [0.62, 0.53, 0.4, 1] as const, // opt-in University Club tan gravel roof (city aerials 2022, 2023)
      mcguginRust: [0.60, 0.42, 0.29, 1] as const, mcguginOlive: [0.56, 0.56, 0.49, 1] as const,
      recIron: [0.08, 0.08, 0.09, 1] as const, recPaving: [0.76, 0.62, 0.50, 1] as const, recMedallion: [0.58, 0.40, 0.33, 1] as const, recCourt: [0.82, 0.76, 0.56, 1] as const, recKey: [0.66, 0.36, 0.33, 1] as const, recUnit: [0.72, 0.73, 0.72, 1] as const,
      // opt-in Recreation Center fields (shared/fitRecFields.ts): artificial turf, grey track and apron, white lines, sand and tan runway,
      // light tower steel and lamp heads, dark windscreen, yellow goalposts, aluminium bleachers
      recTurf: [0.22, 0.42, 0.24, 1] as const, recTrack: [0.6, 0.6, 0.59, 1] as const, recApron: [0.66, 0.66, 0.64, 1] as const, recLine: [0.95, 0.95, 0.93, 1] as const,
      recSand: [0.80, 0.70, 0.60, 1] as const, recRunway: [0.76, 0.63, 0.44, 1] as const, recPole: [0.56, 0.57, 0.58, 1] as const, recLamp: [0.9, 0.9, 0.86, 1] as const,
      rowConcrete: [0.74, 0.69, 0.62, 1] as const, bcmGlass: [0.42, 0.39, 0.32, 1] as const, bcmAmber: [0.91, 0.69, 0.38, 1] as const,
      // opt-in Ingram Commons (shared/commonsGrounds.ts, campusFitsCommons.ts, commonsCenterFit.ts), read by eye from the 2025 and 2026 photos.
      // commonsWalk matches paths.colors.sidewalk, so fitted decks run into the draped walks.
      commonsWalk: [0.86, 0.77, 0.6, 1] as const, commonsGranite: [0.7, 0.71, 0.71, 1] as const, commonsRed: [0.86, 0.27, 0.16, 1] as const,
      commonsTrim: [0.93, 0.89, 0.8, 1] as const, commonsBrick: [0.7, 0.34, 0.25, 1] as const, commonsPane: [0.36, 0.44, 0.5, 1] as const,
      cupRed: [0.94, 0.075, 0.095, 1] as const, festoon: [0.67, 0.68, 0.67, 1] as const,
      recScreen: [0.12, 0.19, 0.16, 1] as const, recYellow: [0.93, 0.78, 0.22, 1] as const, recBench: [0.76, 0.77, 0.78, 1] as const,
      // opt-in Hawkins Field, tennis and practice fields (shared/fitHawkinsField.ts, Earth October 2025): bright turf, maroon clay and track,
      // dark padded wall, teal high wall, chairs and risers, gold V, hard court blue and green
      hawkTurf: [0.29, 0.55, 0.30, 1] as const, hawkClay: [0.39, 0.23, 0.20, 1] as const, hawkTrack: [0.43, 0.27, 0.24, 1] as const,
      hawkWall: [0.07, 0.15, 0.18, 1] as const, hawkTeal: [0.23, 0.40, 0.41, 1] as const, hawkSeat: [0.15, 0.18, 0.22, 1] as const,
      hawkRiser: [0.50, 0.52, 0.55, 1] as const, hawkGold: [0.82, 0.72, 0.46, 1] as const,
      courtBlue: [0.20, 0.33, 0.55, 1] as const, courtGreen: [0.25, 0.42, 0.33, 1] as const,
      // opt-in Baker Building, Caterpillar Financial Center, Wesley Place
      bakerWhite: [0.91, 0.90, 0.87, 1] as const, bakerDark: [0.18, 0.19, 0.21, 1] as const, bakerGlass: [0.18, 0.24, 0.30, 1] as const, bakerRoof: [0.46, 0.31, 0.22, 1] as const, bakerMetal: [0.72, 0.74, 0.76, 1] as const,
      catWhite: [0.86, 0.86, 0.84, 1] as const, catBlueGlass: [0.20, 0.34, 0.52, 1] as const, catBrick: [0.58, 0.30, 0.22, 1] as const, catDark: [0.18, 0.19, 0.21, 1] as const, catRoof: [0.29, 0.295, 0.31, 1] as const, catWingRoof: [0.92, 0.85, 0.72, 1] as const, catPodiumRoof: [0.42, 0.41, 0.39, 1] as const,
      catGranite: [0.54, 0.285, 0.225, 1] as const, catPrecast: [0.85, 0.77, 0.71, 1] as const, catFin: [0.72, 0.71, 0.65, 1] as const, catScreen: [0.58, 0.65, 0.69, 1] as const, catBeige: [0.83, 0.75, 0.65, 1] as const,
      wesleyCream: [0.86, 0.81, 0.72, 1] as const, wesleyAwning: [0.19, 0.23, 0.28, 1] as const, wesleyPrecast: [0.93, 0.84, 0.76, 1] as const, wesleyConcrete: [0.89, 0.87, 0.81, 1] as const, wesleyInside: [0.27, 0.255, 0.24, 1] as const, wesleyRoof: [0.52, 0.47, 0.40, 1] as const, wesleyShingle: [0.62, 0.55, 0.485, 1] as const,
      catDeck: [0.67, 0.63, 0.55, 1] as const, catPaver: [0.5, 0.51, 0.52, 1] as const, catBuff: [0.77, 0.7, 0.6, 1] as const, catRust: [0.65, 0.52, 0.4, 1] as const, catDrop: [0.68, 0.62, 0.53, 1] as const, deckStain: [0.49, 0.465, 0.43, 1] as const, deckMembrane: [0.8, 0.8, 0.77, 1] as const, deckWorn: [0.59, 0.56, 0.515, 1] as const, gravelDark: [0.54, 0.37, 0.25, 1] as const, catYellow: [0.9, 0.68, 0.2, 1] as const, loewsLouver: [0.31, 0.27, 0.31, 1] as const, loewsTeal: [0.24, 0.42, 0.45, 1] as const, loewsNavy: [0.1, 0.13, 0.22, 1] as const, loewsRoof: [0.7, 0.47, 0.28, 1] as const, loewsDeck: [0.55, 0.52, 0.48, 1] as const,
      // opt-in Aertson Midtown, Kimpton Aertson Hotel, 2525 West End
      aertsonStone: [0.86, 0.83, 0.76, 1] as const, aertsonBrick: [0.64, 0.32, 0.23, 1] as const, aertsonCream: [0.88, 0.84, 0.76, 1] as const, aertsonSlate: [0.30, 0.33, 0.37, 1] as const, aertsonDark: [0.18, 0.19, 0.21, 1] as const, aertsonRoof: [0.88, 0.89, 0.90, 1] as const, aertsonPool: [0.24, 0.68, 0.84, 1] as const,
      kimptonGreige: [0.62, 0.61, 0.59, 1] as const, kimptonWhite: [0.91, 0.91, 0.90, 1] as const, kimptonDark: [0.16, 0.17, 0.19, 1] as const, kimptonGlass: [0.24, 0.32, 0.40, 1] as const, kimptonRoof: [0.85, 0.86, 0.87, 1] as const,
      we2525Stone: [0.76, 0.70, 0.60, 1] as const, we2525Brick: [0.68, 0.35, 0.26, 1] as const, we2525Glass: [0.36, 0.47, 0.58, 1] as const, we2525Roof: [0.81, 0.77, 0.71, 1] as const, we2525Dark: [0.17, 0.18, 0.20, 1] as const, we2525Charcoal: [0.24, 0.26, 0.29, 1] as const,
      // opt-in Homewood Suites, The Adelicia, Centennial Sportsplex
      homewoodCream: [0.90, 0.87, 0.81, 1] as const, homewoodRoof: [0.91, 0.90, 0.88, 1] as const, homewoodStucco: [0.97, 0.94, 0.9, 1] as const, homewoodCanopy: [0.74, 0.68, 0.59, 1] as const, homewoodTrim: [0.76, 0.7, 0.61, 1] as const, homewoodCourt: [0.66, 0.45, 0.39, 1] as const, homewoodWalk: [0.7, 0.62, 0.52, 1] as const, homewoodLime: [0.78, 0.95, 0.1, 1] as const,
      // opt-in Infinity apartments and Jet's Pizza on 25th Avenue
      infinityStucco: [1, 0.985, 0.96, 1] as const, infinityTaupe: [0.9, 0.86, 0.81, 1] as const, infinityJoint: [0.84, 0.82, 0.79, 1] as const, infinityStrip: [0.6, 0.6, 0.59, 1] as const, infinityWalk: [0.79, 0.77, 0.73, 1] as const, infinityRoad: [0.26, 0.27, 0.3, 1] as const, infinityDeck: [0.56, 0.45, 0.37, 1] as const, infinityMint: [0.72, 0.82, 0.78, 1] as const, infinityNavy: [0.2, 0.23, 0.34, 1] as const, infinitySage: [0.66, 0.75, 0.7, 1] as const,
      adeliciaStone: [0.78, 0.73, 0.65, 1] as const, adeliciaTan: [0.68, 0.59, 0.47, 1] as const, adeliciaDeck: [0.80, 0.77, 0.71, 1] as const, adeliciaBronze: [0.24, 0.24, 0.26, 1] as const, adeliciaGlass: [0.42, 0.62, 0.62, 1] as const, adeliciaRoof: [0.78, 0.79, 0.80, 1] as const, adeliciaRoofDark: [0.46, 0.48, 0.50, 1] as const,
      plantMaroon: [0.47, 0.34, 0.35, 1] as const, plantPink: [0.84, 0.785, 0.77, 1] as const, plantRust: [0.72, 0.48, 0.335, 1] as const, // opt-in Power House, plant and Bryan Building roofs, switchyard gravel
      sportsplexAsphalt: [0.64, 0.63, 0.60, 1] as const, sportsplexGrass: [0.51, 0.69, 0.35, 1] as const, sportsplexChalk: [0.68, 0.79, 0.54, 1] as const, sportsplexPane: [0.34, 0.43, 0.48, 1] as const, sportsplexSeam: [0.62, 0.21, 0.14, 1] as const, sportsplexGravel: [0.58, 0.43, 0.31, 1] as const, sportsplexCream: [0.93, 0.90, 0.83, 1] as const, sportsplexTeal: [0.72, 0.90, 0.97, 1] as const, sportsplexJoint: [0.50, 0.16, 0.11, 1] as const, sportsplexRed: [1, 0.32, 0.35, 1] as const, sportsplexGlass: [0.17, 0.26, 0.35, 1] as const,
      sportsplexBrick: [0.84, 0.28, 0.18, 1] as const, sportsplexBlue: [0.44, 0.56, 0.64, 1] as const, sportsplexSage: [0.72, 0.77, 0.75, 1] as const, sportsplexRoof: [0.88, 0.89, 0.87, 1] as const, sportsplexSkylight: [0.80, 0.77, 0.71, 1] as const },
    // opt-in ground paint (Recreation Center fields): lift of layer 0 above the terrain and the step per layer, meters. Above the
    // far terrain LOD error, under the plaza lift.
    groundPaint: { lift: 0.08, step: 0.03 },
    farFields: { lift: 0.3 }, // painted grounds kept in the distant shells (src/world/farFields.ts): lift in meters
    // opt-in Garland rock garden (Massing.pavingCourses in src/world/gardenPaving.ts, Massing.gardenWalls in src/world/gardenWall.ts).
    // Meters and vertex colours, read by eye from the walking video.
    garden: {
      lift: { gardenPaving: 0.1, pineStraw: 0.06, leafLitter: 0.06, sedgeLawn: 0.06, planterSoil: 0.06, gardenGrate: 0.02 }, // over the terrain: beds lie a little below the paving
      patch: { cell: 1.7, range: [0.84, 1.14] }, // soft colour patches in the beds: size and brightness range
      jointLift: 0.009, blockLift: 0.018, // dark joint bed and block tops over the paving base
      bend: 0.004, // blocks over a sharper crease in the ground than this are folded along it
      minArea: 0.0006, // cut blocks smaller than this are left out
      // length and width of a block, gap between blocks, nick in the middle of a long side, field angle off the grid in degrees
      bonds: {
        // opt-in Ingram Commons statue terrace: red clay pavers with sandy joints
        commons: { length: 0.22, width: 0.11, gap: 0.008, notch: 0.006, angle: 45, color: [0.62, 0.3, 0.24], joint: [0.5, 0.38, 0.32], variation: [0.92, 1.05, 0.98, 1.12, 0.86, 1, 1.08, 0.95] },
        herringbone: { length: 0.3, width: 0.15, gap: 0.009, notch: 0.008, angle: 0, color: [0.82, 0.77, 0.7], joint: [0.34, 0.3, 0.26], variation: [0.97, 1.01, 0.985, 1.025, 0.955, 1, 1.02, 0.99] },
        running: { length: 0.3, width: 0.15, gap: 0.009, notch: 0.008, angle: 0, color: [0.82, 0.77, 0.7], joint: [0.34, 0.3, 0.26], variation: [0.97, 1.02, 0.985, 1.025, 0.96, 1] },
        plank: { length: 0.42, width: 0.105, gap: 0.012, notch: 0, angle: 45, color: [0.8, 0.785, 0.76], joint: [0.24, 0.23, 0.22], variation: [0.965, 1.02, 0.98, 1.03, 0.95, 1] },
        edge: { length: 0.3, width: 0.15, gap: 0.011, notch: 0, angle: 0, color: [0.81, 0.76, 0.69], joint: [0.3, 0.27, 0.23], variation: [0.97, 1.02, 0.985, 1.02, 0.96] },
        band: { length: 1.5, width: 0.3, gap: 0.012, notch: 0, angle: 0, color: [0.79, 0.74, 0.63], joint: [0.42, 0.37, 0.29], variation: [0.98, 1.02, 0.96, 1.01] },
        slab: { length: 0.6, width: 0.45, gap: 0.012, notch: 0, angle: 0, color: [0.86, 0.85, 0.83], joint: [0.36, 0.34, 0.32], variation: [0.97, 1.02, 0.99, 1.03] },
        flag: { length: 0.95, width: 0.62, gap: 0.02, notch: 0, angle: 0, color: [0.67, 0.635, 0.57], joint: [0.38, 0.35, 0.3], variation: [0.9, 1.06, 0.97, 1.1, 0.84, 1.02] }, // Benton Chapel forecourt
        // Central Library plaza: each brick takes one of the palette colors, the odd one burnt nearly black.
        plazaBrick: { length: 0.215, width: 0.108, gap: 0.007, notch: 0, angle: 90, color: [0.63, 0.29, 0.19], joint: [0.25, 0.15, 0.12], variation: [0.96, 1.04, 1],
          palette: [[0.66, 0.24, 0.17], [0.7, 0.3, 0.18], [0.62, 0.21, 0.16], [0.72, 0.38, 0.2], [0.68, 0.27, 0.19], [0.58, 0.22, 0.17], [0.71, 0.33, 0.21], [0.64, 0.25, 0.2], [0.7, 0.42, 0.24], [0.34, 0.29, 0.26], [0.67, 0.28, 0.17]] },
        grate: { length: 1.2, width: 0.07, gap: 0.03, notch: 0, angle: 0, color: [0.27, 0.26, 0.25], joint: [0.07, 0.07, 0.07], variation: [0.95, 1.05, 1] },
      },
      // loose cover scattered on the beds: pieces per square meter, length, width and lift range in meters, colours
      litter: {
        pineStraw: { perM2: 14, length: 0.26, width: 0.019, lift: 0.02, colors: [[0.55, 0.36, 0.25], [0.47, 0.29, 0.2], [0.29, 0.18, 0.13], [0.62, 0.45, 0.32]] },
        leafLitter: { perM2: 10, length: 0.12, width: 0.05, lift: 0.02, colors: [[0.47, 0.33, 0.22], [0.29, 0.21, 0.15], [0.52, 0.4, 0.28], [0.42, 0.26, 0.17], [0.47, 0.39, 0.3]] },
        sedgeLawn: { perM2: 4, length: 0.42, width: 0.09, lift: 0.035, colors: [[0.62, 0.62, 0.24], [0.4, 0.45, 0.17], [0.72, 0.68, 0.34], [0.34, 0.38, 0.15]] },
        planterSoil: { perM2: 5, length: 0.14, width: 0.09, lift: 0.02, colors: [[0.5, 0.36, 0.26], [0.27, 0.18, 0.13], [0.58, 0.42, 0.3]] },
      },
      wallFoot: 0.35, // walls reach this far under the terrain
      // proud: how far the stone faces stand off the body. courses are pairs of heights: a tall stone fills a pair one time in `tall`.
      // oneSided: no stones on the face away from the line. cap: thickness, overhang, segment length, joint. body shows in the joints and at a distance.
      walls: {
        ashlar: { oneSided: false, proud: 0.012, courses: [[0.13, 0.09], [0.16, 0.11], [0.1, 0.13]], stone: [0.24, 0.58], tall: 5, joint: 0.009, color: [0.89, 0.81, 0.68], body: [0.97, 0.92, 0.83], variation: [0.97, 1.04, 0.92, 1.01, 1.07, 0.95, 1], cap: { h: 0.09, over: 0.05, length: 1.2, joint: 0.012, color: [0.79, 0.73, 0.6], body: [0.55, 0.48, 0.38], variation: [0.98, 1.03, 1, 0.95] } },
        sill: { oneSided: true, proud: 0.012, courses: [[0.17, 0.17]], stone: [0.55, 0.95], tall: 9, joint: 0.008, color: [0.9, 0.88, 0.83], body: [0.8, 0.77, 0.71], variation: [0.98, 1.02, 0.96, 1], cap: { h: 0.08, over: 0.04, length: 1.5, joint: 0.01, color: [0.93, 0.91, 0.86], body: [0.66, 0.63, 0.57], variation: [1, 1.02, 0.98] } },
        pebble: { oneSided: false, proud: 0.008, courses: [[0.7, 0]], stone: [2.2, 2.6], tall: 1, joint: 0.012, color: [0.62, 0.46, 0.24], body: [0.6, 0.44, 0.23], variation: [1, 0.95, 1.05], cap: { h: 0.13, over: 0.03, length: 1.55, joint: 0.01, color: [0.74, 0.72, 0.67], body: [0.7, 0.68, 0.63], variation: [0.97, 1.03, 1, 0.94] } }, // Central Library plaza
        ledge: { oneSided: false, proud: 0.01, courses: [[0.6, 0]], stone: [1.2, 1.6], tall: 1, joint: 0.01, color: [0.77, 0.69, 0.55], body: [0.56, 0.49, 0.39], variation: [1, 0.97, 1.03], cap: { h: 0.07, over: 0.01, length: 1.5, joint: 0.012, color: [0.74, 0.67, 0.54], body: [0.55, 0.48, 0.38], variation: [0.97, 1.03, 1, 0.94] } },
        // opt-in Ingram Commons seat walls: red brick under a thick pale stone cap (move-in photo, August 2025)
        commons: { oneSided: false, proud: 0.01, courses: [[0.067, 0.067]], stone: [0.2, 0.21], tall: 0, joint: 0.011, color: [0.62, 0.29, 0.21], body: [0.6, 0.4, 0.32], variation: [0.9, 1.08, 0.84, 1.02, 1.12, 0.95, 0.88], cap: { h: 0.12, over: 0.05, length: 1.2, joint: 0.01, color: [0.9, 0.86, 0.78], body: [0.84, 0.8, 0.72], variation: [1, 0.97, 1.03] } },
        brick: { oneSided: true, proud: 0.01, courses: [[0.067, 0.067]], stone: [0.2, 0.21], tall: 0, joint: 0.011, color: [0.43, 0.25, 0.2], body: [0.5, 0.44, 0.39], variation: [0.9, 1.08, 0.78, 1.02, 1.16, 0.95, 0.85], cap: { h: 0.1, over: 0.02, length: 0.077, joint: 0.011, color: [0.56, 0.3, 0.22], body: [0.55, 0.48, 0.42], variation: [0.92, 1.1, 0.82, 1.04, 0.97, 1.14] } },
      },
    },
    // opt-in curtain gables and roof strips (src/world/recCenterParts.ts, Recreation Center): mullion bar width and depth, glass set out
    // from the wall line, strip lift above the roof plane. Meters.
    curtainGable: { bar: 0.14, depth: 0.16, out: 0.2, lift: 0.05 },
    roofGlass: { pane: 1.35, frame: 0.10, lift: 0.04, glazing: [0.43, 0.49, 0.53, 1] as const, frameColor: [0.59, 0.62, 0.62, 1] as const },
    canted: { bar: 0.1, proud: 0.02 }, // frame bar width and how far the bars stand off the leaning glass, m
    // opt-in shade sails (Massing.sails): hem pull toward the middle as a share of the way there, hem segments per side, mast radius, sides and rise above the corner
    sail: { sag: 0.14, segments: 8, mast: 0.09, mastSegments: 8, mastOver: 0.2 },
    // opt-in Benton Chapel south front and Divinity School cloister (Massing.gabledWalls in src/world/gabledWall.ts, Massing.chapelFront in
    // src/world/chapelFront.ts): warm limestone trim, coping overhang, then depths and bar widths in meters and colors read off the photo.
    gabledWall: { stone: [0.87, 0.79, 0.61, 1] as const, copingOver: 0.1 },
    chapelFront: {
      layer: 0.012, glassOut: 0.05, barOut: 0.05, bar: 0.055, frame: 0.09, lead: 0.016, ringSegments: 18, glassTint: [0.7, 1.5] as const,
      screenFrame: 0.07, rib: 0.018, boss: 0.035, amberTint: [0.72, 1.18] as const,
      doorOut: 0.08, bead: 0.045, paneBars: 5, pull: [0.13, 0.04, 0.34, 0.07] as const, pullAt: 1.0, // pull: off the middle, width, length, reach
      colors: {
        glass: [0.1, 0.115, 0.125, 1] as const, lead: [0.55, 0.57, 0.56, 1] as const, bronze: [0.15, 0.17, 0.155, 1] as const,
        amber: [0.9, 0.6, 0.14, 1] as const, amberDeep: [0.46, 0.27, 0.06, 1] as const,
        wood: [0.42, 0.22, 0.14, 1] as const, woodDark: [0.22, 0.12, 0.08, 1] as const, patina: [0.42, 0.6, 0.52, 1] as const,
      },
    },
    // opt-in bronze tree (Massing.bronzeTrees in src/world/bronzeTree.ts, Central Library). fork: where the trunk opens, share of the height.
    // strands twist round the trunk at the waist radius and flare at the foot. steps and forks go by branch level, turns are in radians.
    bronzeTree: {
      fork: 0.46, strands: 10, trunkSteps: 9, twist: 1.5, waist: 0.42, foot: 0.16, strand: 0.23, sink: 0.25,
      limb: [0.7, 1.15] as const, rise: [0.5, 1.35] as const, shoot: [0.28, 0.5] as const, twig: 0.014, // lengths against the crown height, start angles in radians, thinnest twig in meters
      steps: [9, 6, 4], forks: [6, 4], wander: 0.4, sway: 0.75, waves: 1.3, splay: 3, sides: [7, 5] as const,
      color: [0.17, 0.19, 0.175, 1] as const, trunkColor: [0.2, 0.215, 0.2, 1] as const,
    },
    tube: { mouth: 0.86, lip: 0.02 }, // opt-in Massing.tubes: size of the dark open end against the tube, and how far it stands proud
    // Lawn sculptures: bar facets, icosphere splits of the collar, how sharply its sleeves blend (higher is creasier), ground bite of a foot.
    sculpture: { segments: 18, collarLevel: 3, blend: 10, sink: 0.05 },
    signs: { batchSigns: 8, /* signs per atlas texture, one uploaded per frame */ cellW: 512, cellH: 256, maxCols: 4, borderPx: 8, padX: 20, padY: 16, defaultTiltDeg: 0, fontFamily: "Georgia, serif" },
    gable: { endOver: 0.1, sideOver: 0.3, seam: 0.6, rib: 0.1, ribDark: 0.78, uclubRibDark: 0.89, coping: 0.18, hipLift: 0.03, fineSeam: 0.45, fineRib: 0.06, vaAnnex: { seam: 0.8, rib: 0.25, ribDark: 0.88 }/* opt-in Volume.vaAnnexRibs */, annex24: { seam: 0.25, rib: 0.11, ribDark: 0.76 }/* opt-in Volume.annex24Tiles */ }, // fineSeam, fineRib: opt-in tighter, thinner standing seams (Volume.fineSeams, Divinity School copper). // hipLift: opt-in standing seams on hip roofs (Volume.seamedHip) float this far above the slope. pitched massing roofs: overhangs, standing seam spacing and rib width, rib darkening, end coping
    masonry: { capDepth: 0.35, copingHeight: 0.29, copingInset: 0.10, trimOut: 0.045, pinnacleInset: 0.07, pinnacleScale: 0.094, crownInset: 0.14, crownRecess: 0.95, ribWidth: 0.52, ribDepth: 0.38, gateOpening: 0.52, gateTrim: 0.56, arcadeOpening: 0.75, arcadeSpring: 0.72, cloisterSpring: 0.60, arcadeTrim: 0.13, archSegments: 12, archSpring: 0.62, archTip: 0.9, gateWall: 0.95, walkLift: 0.08 },
    collegiate: {
      window: { trim: 0.18, depth: 0.12, mullion: 0.105, tallPaneH: 2.5, clearGlass: [0.42, 0.56, 0.57, 1] as const, reveal: 0.025, wallClearance: 0.72 },
      passage: {
        throat: 0.52, transition: 0.50, vaultRibs: [0.16, 0.34, 0.5, 0.66, 0.84],
        ribWidth: 0.16, ribDepth: 0.09, lantern: { width: 0.25, height: 0.48, drop: 0.8, cap: 0.055, rod: 0.04, tone: [1, 0.82, 0.49, 1] }, portalTrim: [0.12, 0.24, 0.37], recessTrim: 0.15, foundation: 0.42,
      },
      rothschildDormerRise: 0.27,
      rothschildWindow: {
        sash: { trim: 0.105, rows: 6, panes: 3, mullion: 0.024 },
        oriel: { trim: 0.19, rows: 6, panes: 3, mullion: 0.028 },
        tracery: { trim: 0.22, rows: 9, panes: 3, mullion: 0.029 },
        frame: [0.17, 0.13, 0.11, 1] as const,
        paneTone: 0.385, paneBoost: 1 / 0.385, // glass vertex color multiplier: the grid texture's pane is dark (paneTone) and its border white
        glass: [[0.19, 0.25, 0.30, 1], [0.27, 0.34, 0.39, 1], [0.34, 0.37, 0.37, 1], [0.22, 0.26, 0.25, 1]] as const,
        spandrel: [0.71, 0.64, 0.54, 1] as const,
      },
      tower: {
        lights: [[4.05, 8.45], [9.65, 13.27], [14.25, 18.70]],
        chamberFloor: 19.55, spring: 21.5, apex: 23.8, opening: 0.73, inset: 0.13, lightWidth: 0.73,
        plinth: 4.02, belt: 24.15, beltRails: [24.15, 25.15, 26.15, 27.15],
        circleLight: { center: 0.275, width: 0.41 },
      },
      lantern: { spring: 0.51, apex: 0.86, sill: 0.2, opening: 0.72, inset: 0.16 },
      belfry: {
        spring: 0.50, apex: 0.765, sill: 0.105, opening: 0.77, inset: 0.10,
        roof: 0.81, roofThickness: 0.20, parapetSill: 0.845, parapetSpring: 0.90, parapetApex: 0.97,
        archTrim: 0.10, pierWidth: 0.22, pierDepth: 0.29, band: 0.13, pinnacle: 1.1,
        hatch: { offset: 0.42, size: 1.15, height: 0.58 },
      },
      dormer: { width: 2.14, height: 2.05, depth: 1.95, rise: 0.62, margin: 2.4, across: 0.63, sink: 0.1, capOver: 0.13 },
      door: { ironBars: 9, barWidth: 0.045, barDepth: 0.025, crossbars: [0.26, 0.71], hoodOver: 0.53, hoodRise: 0.92, hoodWidth: 0.13 },
      ashlar: { warm: [1.06, 0.97, 0.8] as const, course: 0.44, block: 1.02, joint: 0.028, face: 0.116, mortar: 0.93, variation: [0.96, 1, 0.98, 1, 0.97] },
      quoins: { rise: 0.52, short: 0.26, long: 0.51, depth: 0.065 },
      pavers: { color: [0.49, 0.46, 0.43, 1] as const, length: 0.53, width: 0.27, variation: [0.94, 1, 0.97, 1.04, 1.06, 0.98, 1.02] },
      terraceBrick: { color: [0.58, 0.42, 0.34, 1] as const, length: 0.48, width: 0.24, variation: [0.91, 0.97, 1.04, 1.08, 1.0] },
      yardBrick: { color: [0.63, 0.38, 0.3, 1] as const, length: 0.42, width: 0.21, variation: [0.78, 1.04, 0.95, 1.1, 1.0, 0.86, 1.06] }, // Sarratt and Fleming Yard: red pavers with dark ones mixed in
      redBrick: { color: [0.66, 0.34, 0.26, 1] as const, length: 0.48, width: 0.24, variation: [0.88, 1.06, 0.95, 1.12, 1.0, 0.92] },
      whiteBrick: { color: [0.86, 0.84, 0.79, 1] as const, length: 0.4, width: 0.2, variation: [0.95, 1.02, 0.98, 1.05, 0.93, 1.0, 1.03] }, // opt-in: pale brick walk between Garland Hall and the Divinity School (user, Street View)
      promenade: { color: [0.68, 0.65, 0.59, 1] as const, length: 2.2, width: 2.8, variation: [0.97, 1.02, 0.99, 1.04, 0.95] },
      promenadeBorder: { color: [0.65, 0.62, 0.57, 1] as const, length: 0.24, width: 0.48, variation: [0.94, 1.04, 0.98, 1.02, 0.96] },
    },
    dome: { segments: 40, rings: 11, rim: 0.23, crownFraction: 0.45, crownRadius: 0.50, crownLip: 0.33 },
    loggia: { inset: 0.33, radius: 0.23, fascia: 0.62 },
    portico: { cornice: { capOver: 0.27, capHeight: 0.28, lipOver: 0.14, lipHeight: 0.16 }, corinthian: { radius: 0.55, base: 0.71, capital: 0.72, entablature: 0.93, leafCount: 8 }, inset: 0.65, shaftRadius: 0.36, baseRadius: 0.49, plinth: 0.28, capital: 0.32, entablature: 0.64, segments: 12, oculus: { center: 0.43, radius: 0.47, fanWidth: 0.98, trim: 0.13 } },
    ramp: { skirt: 0.3, railHeight: 0.95, railSize: 0.055, postSpacing: 1.3, groundPostSpacing: 1 },
    parapetGable: { thick: 0.55, out: 0.14, foot: 0.6, coping: 0.2, copingOver: 0.06, skin: 0.008 }, // opt-in masonry parapet gable (Massing.parapetGables): wall depth, proud of the face, overlap below the shoulder, stone coping height and overhang, meters
    hood: { samples: 12, frame: 0.28, projection: 0.12, panelOver: 0.03, panelFoot: 0.3 }, // stone arch hood over a recessed panel, meters
    archDoor: { fanlight: { margin: 0.095, spokes: 8, rows: 3, columns: 4 }, samples: 10, frame: 0.23, projection: 0.08, leafOffset: 0.025, glazing: { span: 0.6, sill: 0.38, paneH: 0.13, gap: 0.035, rows: 3, columns: 2, depth: 0.01 } },
    laidLift: 0.04, // brick and stone paving on the ground: just proud of the walks it meets
    plazaLift: 0.18, plazaSegs: 14, // brick plaza half disc: lift over terrain (above the 0.16 curb so roads never cover it), arc segments
    planting: [0.12, 0.28, 0.12, 1] as const, gableBrick: [0.5, 0.27, 0.21, 1] as const,  // brick gable ends, 90 percent of the brick tone so they sit with the lit wall brick
    checkerH: 0.012,
     arcWallInset: 0.3, arcFillY: 0.7, capH: 0.15, capOver: 0.1, cheekTop: 1, arcHeight: 1.2, // cheek wall height over the top step, curved wall height
     // stone cap on cheek walls and retaining walls: height and overhang per side
    patioTable: { legRadius: 0.045, height: 0.73, radius: 0.42, top: 0.05, chairOffset: 0.76, seatSize: 0.39, seatHeight: 0.45, backHeight: 0.36, backThickness: 0.045 },
    cafe: {
      bronze: [0.205,0.173,0.155,1] as const, weave: [0.352,0.298,0.258,1] as const,
      radius: 0.56, top: 0.045, pedestal: 0.076, seatOffset: 0.92, seatWidth: 0.49, seatDepth: 0.43,
      tube: 0.036, foot: 0.065, backLean: 0.085, backGap: 0.055, slats: 7, openFraction: 0.23,
      pole: 0.026, edge: 2.16, rise: 0.42, shadeRadius: 1.46, panels: 8, vent: 0.24, ventRise: 0.095,
      mesh: [0.19, 0.18, 0.18, 1] as const, green: [0.065, 0.41, 0.32, 1] as const,
      teal: [0.22, 0.57, 0.59, 1] as const,
      jointed: { size: 2.12, gap: 0.022, base: [0.72, 0.69, 0.63, 1] as const },
      boards: { thickness: 0.21, size: 0.16, length: 4.8, gap: 0.009, base: [0.53, 0.53, 0.51, 1] as const },
      runningBond: { size: 0.135, length: 0.27, gap: 0.008, base: [0.62, 0.37, 0.29, 1] as const },
      aggregate: { size: 2.4, gap: 0.018, base: [0.65, 0.56, 0.46, 1] as const },
      checkerBands: { size: 0.48, gap: 0.007, base: [0.66, 0.45, 0.39, 1] as const, repeat: 8, band: 2 },
      jointTint: 0.68, tileVariation: 0.024,
    },
    umbrella: { poleH: 2.4, poleR: 0.08, capR: 1.2, capH: 0.1, rise: 0.28 }, newel: 0.5, newelH: 1.6, railW: 0.08, railH: 0.1 },
  ground: {
    grassTile: 8, speckleTile: 3, texSize: 256, patchScale: 0.045, // meters per texture tile, noise frequency for big grass patches
    grassBlades: 0, speckles: 0, patchContrast: 0.25, slabJoints: false, // flat bright lawn with soft patches, plain pavement
    promenade: { grid: 58.6, border: 0.18, mortar: "#867f77", colors: ["#c8c5bf", "#bbb9b4", "#ccc8c1", "#c4c0b9", "#bfbbb5"] },
    rowConcrete: { jointWidth: 0.03, panelLength: 1.8, corner: 0.48, curveTolerance: 0.012 },
    // Library Lawn's pebble walks: meters per texture tile, walk width, stones per tile and their radius range in meters.
    aggregateWalk: { tile: 1.5, width: 3.2, bed: "#7c5026", stones: 9000, stone: [0.006, 0.013] as const, seed: 512,
      colors: ["#bf7c36", "#d18f45", "#a2662d", "#e1a75a", "#b07132", "#cd883b", "#f4c678", "#905a29", "#c3833d", "#d9984c"] },
    brickWalk: { tile: 1.6, cells: 16, mortar: "#987869", colors: ["#a66e50", "#b17c5e", "#b88365", "#9f6853", "#8c6960"], seed: 224, courtWidth: 2.75 },
    cover: { // GIS planting areas: height above terrain, longest triangle edge, color by kind
      removed: [
        // Power House cluster: gravel patches under the fitted yard paving and switchyard.
        { grid: 60, u: [-292, -179.4], w: [155, 269] },
        // Rothschild: campus GIS beds cross the new walks and gateway.
        { grid: 58.9, u: [-342, -316.9], w: [-75, -55.9] },
        { grid: 58.6, u: [-490, -237], w: [-57, 122] },
        { grid: 5.5, u: [-303, -294], w: [174, 203] },
        { grid: 5.5, u: [-448, -394], w: [71, 128] }, // gravel round the demolished Stevenson south tower, now lawn
        { grid: 96.5, u: [236, 268], w: [64, 96] },
        { grid: 96.5, u: [272, 290], w: [128, 157] },
        { grid: 96.5, u: [288, 306], w: [120, 143] },
        { grid: 9.2, u: [-495, -427], w: [-548, -440] },
        { grid: 9.2, u: [-614, -482], w: [-508, -428] },
        { grid: 9.2, u: [-655, -600], w: [-552, -400] },
        { grid: 6.1, u: [-817, -699], w: [-577, -459] },
        { grid: 7, u: [-637, -516], w: [-414, -290] }, // Hawkins Field turf and construction dirt (painted by shared/fitHawkinsField.ts)
        { grid: 7, u: [-730, -653], w: [-364, -266] }, // tennis court site gravel (shared/fitTennis.ts)
        { grid: 7.2, u: [-555, -481], w: [-121, -21] }, // University Club demolition gravel: the club is modelled as it stood, on its lawn (stops short of the Garland Avenue tree rings)
        { grid: 59, u: [-436, -301], w: [137, 356] }, // Branscomb Quad demolition gravel: the quad is modelled as it stood, so its lawns stay green
      ] as readonly { grid: number; u: readonly [number, number]; w: readonly [number, number] }[], // under the Stevenson retaining wall; Owen court and south forecourt beds; FirstBank Stadium Huber plaza, Dudley Field, and South End Zone plaza; the two turf practice fields by the Recreation Center (painted by shared/fitRecFields.ts)
      round: { step: 0.5, reach: 4 }, // outline smoothing for mulch and dirt, applied by build:ground
      y: 0.02, maxEdge: 3, feather: 0.9, soft: ["mulch", "dirt"] as readonly string[], // soft kinds fade into the lawn over feather m
      shrubs: { spacing: 1.4, openSpacing: 1.9, openLeafyFrac: 0.6, seed: 6203, size: [1.0, 0.8, 1.0] as const, leafy: [1.3, 0.45, 1.3] as const, leafyFrac: 0.35, bloomFrac: 0.08, clumps: 40, coreScale: 0.7,
        far: [28, 110] as readonly number[], farTall: 1.4, solidTint: [0.55, 0.68, 0.8] as const, // the far level is a solid shape: it stands lower and catches more sun than the leaves of the near level
        flowers: { count: 22, size: 0.1, lift: 0.03, segments: [2, 1] as readonly number[] } }, // round flower heads on a blooming shrub, segments per level (a 10 cm ball needs few), lift is how far past the leaf ellipsoid they sit, enough to peek out without floating
      colors: { mulch: [0.42, 0.28, 0.2], ivy: [0.2, 0.36, 0.17], rock: [0.6, 0.59, 0.56], gravel: [0.68, 0.64, 0.56], dirt: [0.58, 0.45, 0.31], sand: [0.86, 0.77, 0.55], turf: [0.28, 0.55, 0.25] } as Record<string, readonly [number, number, number]>,
    },
  },
  sky: { domeRadius: 4800, sunDiscPower: 900, sunHaloPower: 10, sunHaloStrength: 0.04 },
  // The open city past the game's own buildings (src/world/skyline.ts, cityTiles.ts, cityGround.ts). Meters. reachM: half width of its
  // ground, the hills start there. easeM: how far the real ground's edge is eased into the coarse one. campus: where the game has its own
  // buildings. fog: replaces the close fog while this is drawn, so it can be seen.
  skyline: {
    reachM: 3584, easeM: 96, skirtM: 8, hillM: 170, treeM: 34, streetPieceM: 32, roadM: [8, 10, 14, 24] as const, walkM: 2.4, fog: { start: 300, end: 5600 },
    // What an unloaded chunk draws, by its distance from the player in chunks: `to` is where the level ends. cells: ground squares a side.
    // Buildings stay from wideM across or tallM high, streets from class `road`, and that share of the trees, drawn bigger. region: chunks
    // a side of one mesh, the least that is drawn or skipped as a whole.
    levels: [{ to: 7, cells: 4, wideM: 0, tallM: 0, road: 0, trees: 1 }, { to: 14, cells: 2, wideM: 18, tallM: 14, road: 1, trees: 0.35 }, { to: Infinity, cells: 1, wideM: 40, tallM: 18, road: 2, trees: 0.1 }] as const,
    region: 7, farLiftM: 0.8,
    pavedCellM: 128, pavedByM: 28, pavedFrom: 0.05, pavedTo: 0.17, // share of the land under buildings at least pavedByM across where lawn starts to give way to pavement, and where it is gone
    windows: { bayM: 3.4, floorM: 3.6, bays: 4, px: 32 }, plainUv: 0.02, // the painted windows repeat every `bays` bays and floors; plainUv is a spot of bare wall
    campus: { minX: -1454, maxX: 790, minZ: -1689, maxZ: 756 },
    water: [0.3, 0.45, 0.55] as const, road: [0.33, 0.33, 0.34] as const, walk: [0.66, 0.65, 0.62] as const, hill: [0.22, 0.34, 0.24] as const, tree: [0.27, 0.42, 0.2] as const, bark: [0.3, 0.23, 0.17] as const, trunk: 0.07, // trunk: its radius as a share of the crown's
    walls: [[0.62, 0.36, 0.27], [0.72, 0.66, 0.56], [0.55, 0.55, 0.57], [0.78, 0.76, 0.72]] as const,
    glass: [[0.42, 0.52, 0.64], [0.55, 0.6, 0.66], [0.7, 0.66, 0.6], [0.35, 0.42, 0.5]] as const,
  },
  lamps: { planted: [
    [5.4, -233, 212.1], // west side of the walk to Benton Chapel
    // Warren court, from the arch to the glass walk and the two patio approaches.
    [58.7,171.85,-51.37],[58.7,181.47,-63.44],[58.7,187.27,-72.22],[58.7,184.91,-81.93],
    [58.7,202.12,-70.04],[58.7,201.75,-86.67],[58.7,175.86,-80.15],[58.7,196.4,-55.46],
    [96.5, 278.3, 36.6], [96.5, 266.8, 35.4], [96.5, 263.3, 45.7], [96.5, 253.5, 52.7], [96.5, 270.5, 137.5], [96.5, 292.5, 137.2], [58.6, 208, 213], [58.6, 199, 206], [58.8, -113, 81.6], [58.8, -96, 107.3],
    [6.8, -75.4, 541], [6.8, -89.1, 556.2], [8.4, -86.1, 592.2], [8.4, -100.9, 587.9], // stone house at 19th and Grand and the oval walk (aerial 2026, Street View January 2025)
    [4.3, -429.8, -10]] as readonly (readonly [number, number, number])[], // grid, u, w: globe posts on the Owen north walk ivy slope (u8) and the south forecourt walks (u7)
    spacing: 28, kinds: ["sidewalk"] as readonly string[], sideGap: 0.6, maxShift: 5, furnitureGap: 1.2, height: 4.2, lodFar: [150, 380], rothschildHeight: 3.0, glow: [1.45, 1.1, 0.63] as const,
    globeHeight: 0.93, local: { range: 30, intensity: 1.5, mapSize: 1024, color: [1, 0.72, 0.40] as const },
    // Garland rock garden: dark bronze fluted posts with an eight-sided lantern, in place of the globe posts inside `clear`
    // (building grid). Meters, read off the user's walking video. The last one, by the Divinity School corner, is estimated.
    lantern: {
      grid: 6.6, // at: u, w, height of the planter soil over the terrain
      at: [[-170.5, 158.9, 0], [-154.2, 159, 0], [-199, 157.5, 0.65], [-190, 160.6, 0.43], [-207.5, 152, 0.05], [-139.2, 165.2, 0]] as readonly (readonly [number, number, number])[],
      clear: { u: [-209, -134] as const, w: [140, 166] as const }, height: 4.6, lodFar: [60, 380] as readonly number[],
      bronze: [0.27, 0.225, 0.19, 1] as const, roof: [0.2, 0.17, 0.15, 1] as const, lens: [0.8, 0.82, 0.72, 1] as const,
    },
  },
  clouds: {
    scale: 1.45, wind: [0.003, 0.0012] as const, coverage: 0.48, overcastCoverage: 0.69, softness: 0.016,
    horizonFade: [0.012, 0.12] as const, nightOpacity: 0.06, sunsetTint: 0.6,
    wisps: { stretch: [1.9, 4.6] as const, threshold: [0.49, 0.69] as const, opacity: 0.38, drift: 1.6 },
    volume: { base: 550, thickness: 150, steps: 10, extinction: 5.6, sunStep: 0.20, horizonFade: [0.035, 0.20] as const },
  },
  realism: {
    lighting: { sunSpecular: 0.42, sunMul: 1.08, ambientMul: 0.99, fogStartMul: 0.65 },
    textures: { anisotropy: 16, brickBumpLevel: 0.35, pathBumpLevel: 0.26, grassBumpLevel: 0.16, normalSize: 192, glowSize: 128, relief: 3, drySpecular: 0.045, wetSpecularBoost: 0.42, dryPower: 24, wetPower: 96, grassSheen: 0.3 },
    glass:{ fresnelPower: 5, glintPower: 320, glintStrength: 1.25, skyStrength: 1.08 },
  },
  // Hyper style: everything Realistic does, with photo scanned surfaces and physically based light. Numbers it does not name come from `realism`.
  hyper: {
    post: { fxaa: true, toneMap: true, exposure: 0.95, contrast: 1.06, bloom: { threshold: 1.0, weight: 0.22, kernel: 72, scale: 0.5 }, vignette: { weight: 0.2, stretch: 0.4 }, warmGrade: { enabled: false, globalHue: 0, globalDensity: 0, globalSaturation: 0 }, samples: 4 },
    shadows: { cascades: 4, refreshSec: 0, mapSize: 2048, lambda: 0.82, maxZ: 220, bias: 0.0012, normalBias: 0.02, filteringQuality: 0, soft: { lightSize: 0.035 } }, // filteringQuality 0 is Babylon's 64 sample filter
    ssao: { enabled: true, ratio: 1, samples: 16, radius: 1.1, totalStrength: 1.15, maxZ: 120 },
    // Light in linear units: a white surface facing the sun reflects `sun` times the game's sun intensity.
    light: { sun: 3, sky: 1.5, ground: [0.2, 0.22, 0.12] as const, groundLit: 0.34, moon: 4, lamps: 1.15, glow: 3.2, leak: 0.35, room: 1.5, polish: 1.6 },
    // Clear air scatters blue (rayleigh), haze scatters white and toward the sun (mie, mieG), ozone absorbs orange. Per meter at sea level. sun: how bright it is above the air.
    sky: { rayleigh: [5.8e-6, 13.5e-6, 33.1e-6] as const, mie: 7e-6, mieG: 0.78, ozone: [0.65e-6, 1.88e-6, 0.085e-6] as const, sun: 15, manyBounce: 0.022, night: 4, cloudSun: 1.7, cloudShade: 0.75, disc: 60, clouds: { steps: 28, detail: 0.16 } },
    // Sun through leaves. shade: how much light still filters down to a leaf the shadow map calls dark. through: what a leaf lets pass against what it reflects, per color. glare: extra when you look toward the sun through it.
    leaves: { shade: 0.3, through: [1.5, 1.45, 0.4] as const, glare: 1.6 },
    // Weather and wear on buildings, read from Street View. brickShort: the scan's bricks over a real one's length. mortar sRGB. block: a piece of limestone in meters. ground: a terrain height map of `span` meters around the camera.
    walls: { brickShort: 1.15, mortar: [0.66, 0.59, 0.5] as const, block: [0.62, 0.31] as const, streak: 0.3, wavy: 0.03, ground: { span: 420, size: 256, move: 60, rows: 12 } },
    // Trees (src/world/hyperTrees.ts) from Poly Haven models (CC0, made light by tools/build/treeModels.ts), one per crown shape of trees.shapes. Levels: near, middle, far.
    trees: {
      models: {
        round: { asset: "tree_small_02", node: "tree_small_02_LOD0", foliage: "leaves" }, tall: { asset: "fir_tree_01", node: "fir_tree_01_a_LOD0", foliage: "twig" }, small: { asset: "searsia_burchellii", node: "searsia_burchellii_medium_LOD0", foliage: "leaves" },
        broad: { asset: "jacaranda_tree", node: "jacaranda_tree_LOD0", foliage: "leaves" }, dense: { asset: "fir_sapling_medium", node: "fir_sapling_medium_a_LOD0", foliage: "twigs" }, shrub: { asset: "othonna_cerarioides", node: "othonna_cerarioides_a", foliage: "leaves" },
      },
      forShape: ["round", "tall", "small", "broad", "dense"] as const,
      woodTriangles: [9000, 1400, 160] as const, sprays: [4400, 1500, 300] as const, // per level
      // half: half the length of a spray in meters on a tree with crown radius `at`; it grows with the radius to this power. clear: sprays this close to the camera shrink away. cast: share of the sprays that throw a shadow, sized for a crown radius of castAt.
      spray: { half: 0.3, at: 4.5, power: 0.25, clear: [0.7, 1.6] as const, flutter: 0.03, farShrink: 0.92, cast: 0.5, castAt: 8 },
      lodFar: [60, 190, 760] as const, shrubFar: [40, 170] as const, leastFull: 0.45, bark: [0.31, 0.285, 0.25] as const, shrubBark: [0.3, 0.24, 0.18] as const, solidTexel: [0.965, 0.402] as const,
      genusLeaf: {
        Quercus: "oak", Acer: "maple", Platanus: "maple", Liquidambar: "maple", Liriodendron: "maple", Magnolia: "magnolia", Ilex: "magnolia", Nyssa: "magnolia", Cercis: "heart", Tilia: "heart", Catalpa: "heart", Cornus: "heart", Pyrus: "heart",
      },
    },
    // Leaf sprays and grass blades put together from photo scans of single leaves (ambientCG, CC0) by tools/build/leafSprays.ts, one texture layer each, in this order.
    // stem: which way the stalk points in the scan. mean: the average color it is brought to (sRGB), the scans are lit very differently. long: leaf length as a share of the spray. skip: scan parts that are not single leaves.
    foliage: {
      size: 1024, normal: 0.7,
      leaves: {
        oak: { scan: "LeafSet016", stem: "down", mean: [0.33, 0.42, 0.17], long: 0.21 },
        maple: { scan: "LeafSet010", stem: "down", mean: [0.34, 0.46, 0.15], long: 0.23 },
        beech: { scan: "LeafSet024", stem: "down", mean: [0.31, 0.43, 0.17], long: 0.18 },
        heart: { scan: "LeafSet004", stem: "down", mean: [0.33, 0.46, 0.18], long: 0.2 },
        magnolia: { scan: "LeafSet022", stem: "down", mean: [0.21, 0.31, 0.13], long: 0.27 },
        yellow: { scan: "LeafSet007", stem: "left", mean: [0.76, 0.58, 0.1], long: 0.19 },
        orange: { scan: "LeafSet028", stem: "left", mean: [0.66, 0.32, 0.08], long: 0.22 },
        red: { scan: "LeafSet015", stem: "down", mean: [0.5, 0.17, 0.12], long: 0.2, skip: 0.1 },
      },
      blades: { scan: "Foliage001", columns: 8 },
    },
    // Water (src/world/water.ts). Wave heights as slopes, meters otherwise. soak: how fast each color dies in the water. A pond's level lies above levelShare of its bed plus levelLift.
    water: {
      poolWave: 0.05, lakeWave: 0.09, poolDepth: 1.5, poolLift: 0.03, lakeDepth: 2.4, tile: 0.15, tileColor: [0.2, 0.42, 0.5] as const, grout: [0.5, 0.6, 0.62] as const, band: [0.03, 0.12, 0.25] as const, mud: [0.16, 0.13, 0.08] as const,
      poolSoak: [0.42, 0.075, 0.035] as const, lakeSoak: [1.3, 0.75, 1.1] as const, poolScatter: [0.02, 0.16, 0.2] as const, lakeScatter: [0.035, 0.06, 0.035] as const,
      mirrorSize: 1024, mirrorRange: 120, shoreBlur: 5, shoreSize: 2048, levelShare: 0.8, levelLift: 0.25,
    },
    // Sun shafts: haze is the share of light scattered per meter, lowHaze is added as the sun nears the horizon (below lowSun, sine of its height), forward how strongly it scatters ahead.
    shafts: { steps: 40, reach: 110, haze: 0.01, lowHaze: 0.03, lowSun: 0.5, forward: 0.62, mistHeight: 25, mirrorSteps: 48, mirrorGrow: 1.12 },
    // Overrides for `grass`: a lawn of fine blades around the camera in place of a few broad tufts.
    grass: { cell: 6, spacing: 0.27, minGap: 0.17, keep: 0.95, radiusCells: 7, max: 64000, height: 0.085, width: 0.0085, lean: 0.06, frameBudgetMs: 10, cellsPerFrame: 4, taperNear: 14, taperFar: 44, denseDist: 9, denseOffset: 0.14, spotRadius: 0.02, spotAlpha: 0.02, tipShades: [0.86, 1.02, 1.12],
      variants: [{ blades: 34, spread: 0.2, lean: 0.8, height: 0.9 }, { blades: 40, spread: 0.24, lean: 1.3, height: 0.8 }, { blades: 28, spread: 0.17, lean: 1.5, height: 1.15 }, { blades: 36, spread: 0.22, lean: 1, height: 0.7 }] },
    bodySmoothCos: 0.45, // faces of a body that meet flatter than this blend into one round surface
    fog: { clearEnd: [150, 340], startMul: [0.3, 0.6], power: [1.1, 2.2] }, // haze builds from startMul of the fog start, slowly at first. Each pair: thick fog, clear air, told apart by where the fog ends
    probe: { size: 256, refreshSec: 4, hourStep: 0.04 },
    // Photo scans (Poly Haven, CC0), one texture array layer each, in this order. size: meters one tile covers. relief: normal strength.
    // rough: added to the scanned roughness. mix: how much of the scan's own color shows. Keep plaster first: meshes that do not say what they are get layer 0.
    scans: {
      plaster: { scan: "white_stucco", size: 2, relief: 0.5, rough: 0.05, mix: 0.7, blend: true },
      brick: { scan: "red_brick", size: 1.4, relief: 1.25, rough: 0.05, mix: 1, blend: false },
      ashlar: { scan: "rustic_stone_wall", size: 3.8, relief: 1, rough: 0, mix: 0.45, blend: false },
      stone: { scan: "granular_concrete", size: 1.7, relief: 0.8, rough: 0, mix: 1, blend: true },
      slate: { scan: "grey_roof_tiles_02", size: 2.4, relief: 1.1, rough: -0.08, mix: 0.9, blend: false },
      concrete: { scan: "brushed_concrete", size: 2.5, relief: 0.8, rough: 0, mix: 0.9, blend: true },
      asphalt: { scan: "clean_asphalt", size: 1.6, relief: 1.2, rough: 0, mix: 1, blend: true },
      aggregate: { scan: "gravel_embedded_concrete", size: 1.5, relief: 1, rough: 0, mix: 1, blend: true },
      grass: { scan: "leafy_grass", size: 2.2, relief: 1.1, rough: 0.05, mix: 1, blend: true },
      soil: { scan: "dirt", size: 2, relief: 1, rough: 0, mix: 1, blend: true },
      litter: { scan: "dry_decay_leaves", size: 2, relief: 1.1, rough: 0, mix: 1, blend: true },
      bark: { scan: "bark_willow_02", size: 1.6, relief: 1.3, rough: 0, mix: 0.9, blend: false },
      wood: { scan: "weathered_planks", size: 2, relief: 0.9, rough: -0.1, mix: 0.9, blend: false },
      gravel: { scan: "gravel_floor_02", size: 1.6, relief: 1.2, rough: 0, mix: 1, blend: true },
      metal: { scan: "plastered_wall_05", size: 2, relief: 0.25, rough: -0.35, mix: 0.4, blend: true },
      glass: { scan: "plastered_wall_05", size: 3, relief: 0.03, rough: -1, mix: 0, blend: true },
      planks: { scan: "laminate_floor_02", size: 2.4, relief: 0.7, rough: -0.12, mix: 0.9, blend: false }, // the last three are indoor floors
      tile: { scan: "terrazzo_tiles", size: 2.4, relief: 0.6, rough: -0.1, mix: 0.7, blend: false },
      carpet: { scan: "dirty_carpet", size: 1.6, relief: 1.2, rough: 0.1, mix: 0.6, blend: true },
    },
    scanSize: 1024,
    // Real bodies (src/player/realBody.ts, files made by tools/build/people.ts). layers: the order of the texture array; the first normalLayers of them also have folds.
    people: {
      layers: ["plain", "teeM", "longM", "teeF", "polo", "sneaker", "boot", "brows", "short01", "short02", "short03", "short04", "afro01", "long01", "ponytail01", "bun", "bob", "braids"] as const,
      normalLayers: 7, layerSize: 1024, skinSize: 2048,
      skinMean: [[0.756, 0.414, 0.262], [0.631, 0.361, 0.239], [0.107, 0.043, 0.022], [0.132, 0.042, 0.02]], // average of each skin picture, linear: light man, light woman, dark man, dark woman
      skinTone: [[0.64, 0.52, 0.45], [1.05, 0.98, 0.92]], cloth: 0.8, // how much of the picked color light and dark skin, and cloth, give back
      skinDetail: 0.9, skinRough: 0.47, pores: [900, 0.16], folds: 1.7, creases: 0.13, sheen: 1.2, hairGain: 0.9, strands: [420, 2.5, 0.6], // strands across a hair picture, waves along it, depth
       hairShine: [0.05, 0.9],
      weave: { jersey: 0.0014, denim: 0.0011, knit: 0.0042, canvas: 0.0012 }, // meters per thread
      // Shells of hair: how many and how far the last stands off, meters. strands: hair cells across the skin picture.
      fur: { strands: 620, buzz: { layers: 6, length: 0.0045 }, fade: { layers: 9, side: 0.0022, top: 0.017 }, cover: { layers: 2, length: 0.0018 }, beard: { layers: 7, length: 0.007 } },
      crowd: { near: 15, band: 3, bodies: 14, spare: 4, holdSec: 1.5 }, // full bodies for whoever is this near (m), how many at once, how many of them stay free for scenes
      cached: 40, fingerShare: [0.8, 0.95, 0.6], thumbShare: [0.35, 0.8, 0.9], // cached: bodies kept ready; shares of a finger's curl per joint
      face: { gaze: [0.4, 0.3], lid: 0.62, lidLow: 0.16, squint: 0.16, browLift: 0.007, browTilt: 0.35, smile: [0.0055, 0.0065, 0.004], wide: 0.0045, open: 0.24, lipLift: 0.002 },
    },
  },
  pixel: { enabled: true, level: 2 }, // low-res pixel look: render at 1/level of the screen size and upscale with nearest-neighbor, never finer than the tier's own scaling
  postProcess: { enabled: true, fxaa: false, toneMap: false, bloom: { threshold: 1.0, weight: 0.12, kernel: 48, scale: 0.5 }, exposure: 1.0, contrast: 1.03, vignette: { weight: 0.25, stretch: 0.4 }, warmGrade: { enabled: true, globalHue: 30, globalDensity: 0, globalSaturation: -20 } }, // storybook look: no filmic tone map, little vignette, muted color
  // Cylinder in a Prism (Virginio Ferrari, 1980, bronze). Centre is the round planting bed in front of Furman Hall.
  sculpture: {
    x: 88.0, z: -53.5, yaw: 57.7, clearR: 2.6, collisionR: 0.94,
    plinthR: 1.02, plinthH: 0.13, blockWidth: 0.84, blockDepth: 0.72, prismH: 6.75,
    cylR: 0.33, cylH: 6.72,
    bronze: [0.32, 0.225, 0.19] as const, bronzeBright: [0.54, 0.33, 0.17] as const, stone: [0.29, 0.205, 0.16] as const,
  },
  // "Ascension" on the drum of the Stevenson library stair (src/world/ascensionStatue.ts, IMG_5734). y is the top of the drum in world meters.
  // Bronze ring, open dome on six legs with a figure crouched inside and one kneeling on top. Colours: bronze and its green patina.
  ascensionStatue: { grid: 5.5, u: -350.8, w: 169, y: 7.63, turn: 0.6, ring: { inner: 0.86, outer: 1.2, height: 0.2 }, dome: { radius: 0.92, height: 0.72, legs: 6, arch: 0.58, open: 0.72, columns: 96, rows: 10 },
    bronze: [0.3, 0.33, 0.31] as const, patina: [0.5, 0.6, 0.56] as const, specular: [0.3, 0.31, 0.3] as const, power: 20 },
  // Seated bronze on the Ingram Commons lower quad (src/world/ingramStatue.ts); its place is in shared/commonsGrounds.ts.
  ingramStatue: { scale: 1.22, sides: 14, base: [0.95, 0.08, 1.25] as const, collisionR: 0.95, color: [0.27, 0.22, 0.17] as const, specular: [0.34, 0.3, 0.25] as const, power: 20 },
  // Harold Stirling Vanderbilt statue east of Buttrick Hall (src/world/buttrickStatue.ts, buttrickStatueGeometry.ts). Laid out from
  // an April 2024 front photo on Google Maps, scaled to the 9 ft bronze (Joseph Kiselewski, 1965). grid, u, w match shared/fitButtrick.ts.
  // Statue frame: meters from the plinth top, +y up, +z toward the plaza, +x to the viewer's left (the figure's right hand). The face
  // is generic, no likeness. Sides and back are estimates: no photo shows them.
  buttrickStatue: {
    grid: 5.7, u: -252.0, w: 98.3, drawDistance: 260, specular: [0.13, 0.125, 0.115] as const, power: 14,
    pedestal: { height: 2.23, top: 0.88, bottom: 0.93, sink: 0.25 }, plinth: { size: 0.72, height: 0.1 },
    colors: {
      bronze: [0.56, 0.525, 0.51], dark: [0.13, 0.115, 0.108], shine: [0.72, 0.7, 0.67], brown: [0.45, 0.345, 0.295], pale: [0.76, 0.72, 0.68],
      green: [0.62, 0.71, 0.65], plinth: [0.52, 0.5, 0.485],
    } as const,
    // Gown rows from the hem up: y, half width, half depth, how far the front edge on the viewer's right is drawn aside, pleat depth.
    gown: {
      around: 216, inner: 24, hem: [0.235, 0.05] as const,
      rows: [
        [0, 0.4, 0.285, 0.25, 0.03], [0.12, 0.402, 0.283, 0.25, 0.031], [0.35, 0.402, 0.278, 0.244, 0.031], [0.6, 0.4, 0.272, 0.232, 0.03], [0.8, 0.398, 0.268, 0.215, 0.029],
        [0.95, 0.395, 0.264, 0.18, 0.028], [1.06, 0.392, 0.262, 0.135, 0.027], [1.15, 0.39, 0.26, 0.075, 0.026], [1.23, 0.388, 0.258, 0.03, 0.025], [1.31, 0.386, 0.256, 0.006, 0.024],
        [1.5, 0.38, 0.252, 0.004, 0.022], [1.7, 0.372, 0.246, 0.004, 0.019], [1.88, 0.362, 0.234, 0.004, 0.015], [2.0, 0.345, 0.214, 0.004, 0.011], [2.09, 0.3, 0.18, 0.004, 0.007], [2.16, 0.17, 0.12, 0.004, 0.003],
      ] as readonly (readonly number[])[],
    },
    // Sleeve stations from the shoulder to the open mouth: centre x, y, z, then the two half widths (across, then front to back turning upright).
    sleeves: {
      around: 44, steps: 6,
      right: [[0.3, 2.13, -0.01, 0.09, 0.13], [0.4, 2.04, -0.01, 0.125, 0.155], [0.49, 1.9, 0, 0.15, 0.17], [0.555, 1.75, 0.03, 0.175, 0.185], [0.575, 1.6, 0.09, 0.185, 0.2], [0.545, 1.525, 0.17, 0.165, 0.21], [0.505, 1.56, 0.255, 0.11, 0.15], [0.485, 1.615, 0.3, 0.062, 0.085]],
      left: [[-0.3, 2.13, -0.01, 0.09, 0.13], [-0.39, 2.03, -0.01, 0.12, 0.155], [-0.47, 1.87, 0.01, 0.14, 0.17], [-0.52, 1.69, 0.03, 0.16, 0.185], [-0.54, 1.53, 0.08, 0.17, 0.2], [-0.525, 1.42, 0.16, 0.16, 0.205], [-0.475, 1.405, 0.245, 0.11, 0.14], [-0.44, 1.425, 0.29, 0.062, 0.075]],
    } as { around: number; steps: number; right: readonly (readonly number[])[]; left: readonly (readonly number[])[] },
    head: { at: [0.012, 2.545, 0.035] as const, half: [0.123, 0.187, 0.15] as const, around: 80, rows: 64 },
    // Name cut in the granite: cap height, first line below the pedestal top, line spacing, widest line, all in meters.
    letters: { lines: ["HAROLD", "STIRLING", "VANDERBILT"] as const, cap: 0.059, first: 0.35, step: 0.088, width: 0.53, ink: "#ffdc78", shade: "#6d5d39" },
    granite: { texture: [1024, 1024] as const, seed: 1965, flecks: 42000, base: "#c9c4c0", colors: ["#e2ddd8", "#d2cbc5", "#a39b96", "#867e7a", "#c7b3a7", "#5d5754", "#f4f0eb"] as const },
  },
  // Bronze "Condition of Man" (1998) and its wedge of lawn between Calhoun, Garland and Benson (src/world/conditionOfManStatue.ts).
  // Sculpture frame: meters from the disc top, +y up, +z toward the east viewer (grid bearing `faces`), +x to that viewer's left (south).
  // Centennial Park landmarks (src/world/centennialPark.ts, positions in shared/centennialPark.ts). Colors read by eye from the photos.
  // Lower Broadway (shared/broadway, src/world/broadway*.ts). Tones color what is drawn on the fronts; read by eye from the photos in docs/broadway.md.
  broadway: {
    tours: {
      first: -158, spacing: 104, stopsPerSide: 4, lane: 7.85, dwell: 8, travel: 25, stagger: 88,
      reach: 5.8, heightTolerance: 1.5, draw: 185, actors: 65, crankRadius: 0.105, pedalTurns: 19,
      express: { name: "Honky Tonk Party Express", length: 12.3, floor: 1.23, seat: 0.51, radius: 0.615, height: 3.72 },
      bus: { name: "Neon Rodeo party bus", length: 7.6, floor: 0.79, seat: 0.51, radius: 0.43 },
      tavern: { name: "Pedal Tavern", length: 5.6, floor: 0.37, seat: 0.72, radius: 0.34 },
    },
    outfits: { chapter: 0.24, nightOut: 0.36, western: 0.32, tank: 0.7, match: 0.5, boots: 0.35 }, // chapter share among men, other chances conditional on outfit
    tones: {
      red: [0.6, 0.27, 0.2], orange: [0.7, 0.38, 0.25], brown: [0.43, 0.28, 0.22], dark: [0.25, 0.2, 0.19], gray: [0.44, 0.44, 0.45], tan: [0.71, 0.6, 0.46], purple: [0.78, 0.68, 0.84], plum: [0.36, 0.18, 0.33], white: [0.89, 0.88, 0.85], pink: [0.85, 0.64, 0.61], cream: [0.87, 0.8, 0.62], redPaint: [0.63, 0.16, 0.14], black: [0.13, 0.13, 0.14], slate: [0.33, 0.39, 0.43], wood: [0.55, 0.45, 0.35], stone: [0.79, 0.76, 0.7], concrete: [0.66, 0.65, 0.62], glass: [0.2, 0.27, 0.32], mural: [0.2, 0.35, 0.6], sky: [0.44, 0.57, 0.64],
      ink: [0.075, 0.075, 0.082], steel: [0.42, 0.44, 0.46], trimWhite: [0.92, 0.91, 0.87], trimCream: [0.86, 0.79, 0.63], gold: [0.83, 0.62, 0.22], teal: [0.16, 0.5, 0.52], blue: [0.13, 0.38, 0.7], navy: [0.08, 0.17, 0.36],
      awningRed: [0.64, 0.13, 0.11], maroon: [0.34, 0.1, 0.1], green: [0.17, 0.36, 0.22], turf: [0.24, 0.46, 0.2], violet: [0.5, 0.33, 0.68], rose: [0.86, 0.45, 0.52], plank: [0.4, 0.31, 0.23], copperRed: [0.68, 0.3, 0.2], mint: [0.36, 0.66, 0.5], yellow: [0.93, 0.72, 0.2],
      roofTin: [0.62, 0.65, 0.67], brass: [0.72, 0.55, 0.25], orangePaint: [0.88, 0.45, 0.12], deckWood: [0.55, 0.4, 0.27], sage: [0.47, 0.58, 0.51],
    } as Readonly<Record<string, readonly [number, number, number]>>,
    brickLane: { px: 1024, repeat: 3.2, cols: 16, rows: 32, gap: 1.6, lift: 0.085, joint: "#6b5a50", color: [158, 82, 66] as const }, // 20 by 10 cm pavers
    fifthBack: { // the walkways of shops behind Fifth + Broadway. Heights are world meters; the fold is u and how far it leans out
      slabStep: 8.1, slabLift: 0.125, brick: [0.46, 0.24, 0.18] as const, window: [0.95, 0.8, 0.56] as const, roof: -12.08,
      fold: { w: -155.45, low: -13.4, top: -9.4, at: [[-275.6, 0.5], [-266, 2.1], [-257, 0.8], [-247, 2.4], [-239, 0.9], [-230.7, 1.8]] as const },
    },
    roofs: [[0.78, 0.77, 0.74], [0.27, 0.28, 0.3], [0.5, 0.47, 0.43], [0.72, 0.71, 0.69], [0.36, 0.33, 0.31]] as const, // white sheet, tar, gravel
    campusRoofs: [0, 0, 3, 0, 2, 0, 1], // which of them round campus, where most are white
    rail: { height: 1.05, pitch: 0.7 }, umbrella: { radius: 1.35, height: 2.5 }, drawDistance: 420, fineDistance: 120,
    pavedSlope: 0.95, waterLine: -46.8, bedColor: [0.13, 0.27, 0.36], street: { lampLight: 4.3, lampFar: [70, 260] as const, bollardFar: [45, 170] as const, bannerEvery: 1, shuttleReach: 3.2, busReach: 5,
      shuttleHeight: 3, stopMapScale: 1.4,
      // Endpoints and outward unit vectors from paths.json. Start before terrain cuts off at z=384 or x=-1024.
      exits: [
        { x: 365.65, z: 386.5, dx: 0.854, dz: 0.52, width: 32, approach: 36 },
        { x: -1043.36, z: -520.82, dx: -0.693, dz: -0.721, width: 32, approach: 58 },
        { x: 633.08, z: 388.19, dx: 0.66, dz: 0.751, width: 24, approach: 35 },
      ],
    },
    crowd: [[0, 0.8], [2, 0.6], [3.5, 0.06], [8, 0.08], [11, 0.4], [14, 0.45], [17, 0.6], [20, 0.85], [24, 0.8]] as readonly (readonly [number, number])[], // hour, share of the crowd pool out on Lower Broadway
    signs: { atlas: 2048, stopAtlas: 256, stripReach: 420, pxPerM: 80, largest: 640, glassPx: 300, thick: 0.2, spinLayers: 9, proud: 0.05, glow: 1.8, pad: 6 } /* proud: this far from the map origin, faces closer than a few cm flicker */,
  },
  // 21st and Grand (src/world/midtownBuildings.ts, src/world/parkedCars.ts). Heights are meters above the part's building base, positions are
  // [u, w] or z = u, x = w in the building's grid unless noted. Read by eye from the photos in docs/twenty-grand.md.
  midtown: {
    corner: { cornice: 3.75, band: 4.12, top: 5.9, rise: 1.35 },
    poles: [[-53.4, 327.6], [-88, 327.8], [-121, 327.9], [-153, 328]] as ReadonlyArray<readonly [number, number]>, poleHeight: 10.6,
    shelter: { z: -61, x: 329.5, long: 3.2, deep: 1.3 }, billboard: { z: -79.7, x: 338.4, low: 8.6, wide: 13.6, high: 4.1 }, poleSign: { z: -93.4, x: 332.2 },
    bunting: { from: -66.2, to: -50.4, x: 359.75, y: 7.75 },
    grand: { floor: 2.42, gate: { u: -6.8, w: 415, half: 3.5, width: 2.7, height: 4.3 }, sails: [{ u: -35.4, w: 381.6, width: 2.6, height: 3 }, { u: -35.3, w: 390.4, width: 3, height: 6.6 }, { u: -35.2, w: 400.2, width: 2.6, height: 2.6 }] },
    chapel: { floor: 4.55, radius: 2.5, columns: [0.05, 0.19, 0.34, 0.66, 0.81, 0.95], height: 3.1, fountain: { x: -48.5, z: 13.3 } },
    helens: { half: 5.2, low: 4.3, crown: 6.2, door: -1.9, sign: { x: 1.2, y: 5.17, w: 0.86, h: 0.42 } },
    parked: { share: 0.52, drawDistance: 170, detail: 38, colliderR: 0.86, colliderAt: 1.25, height: 1.5,
      variants: [["sedan", [0.78, 0.79, 0.8]], ["suv", [0.12, 0.13, 0.15]], ["hatch", [0.62, 0.12, 0.13]], ["sedan", [0.16, 0.24, 0.38]], ["suv", [0.9, 0.9, 0.88]], ["pickup", [0.36, 0.38, 0.4]]] as const },
    colors: {
      paint: [0.2, 0.54, 0.72], paintDeep: [0.15, 0.42, 0.58], darkGlass: [0.09, 0.12, 0.15], muralYellow: [0.93, 0.75, 0.3], cream: [0.97, 0.9, 0.74], sunOrange: [0.94, 0.62, 0.32],
      mosaic: [[0.8, 0.24, 0.2], [0.95, 0.72, 0.24], [0.25, 0.42, 0.7], [0.92, 0.5, 0.2], [0.62, 0.32, 0.5], [0.95, 0.86, 0.6], [0.4, 0.62, 0.74], [0.72, 0.16, 0.28]] as ReadonlyArray<readonly [number, number, number]>,
      pole: [0.42, 0.33, 0.25], insulator: [0.72, 0.74, 0.76], wire: [0.1, 0.1, 0.11], steel: [0.5, 0.52, 0.54], steelDark: [0.13, 0.13, 0.14], rust: [0.4, 0.21, 0.15], white: [0.94, 0.93, 0.9],
      shelterGlass: [0.68, 0.76, 0.8], busBlue: [0.14, 0.24, 0.52], coffeeGreen: [0.03, 0.38, 0.25], flags: [[0.9, 0.3, 0.45], [0.95, 0.75, 0.2], [0.3, 0.7, 0.55], [0.5, 0.35, 0.75], [0.95, 0.5, 0.2]] as ReadonlyArray<readonly [number, number, number]>,
      shingle: [0.47, 0.38, 0.29], shingleLine: [0.34, 0.27, 0.2], precast: [0.86, 0.84, 0.81], limestone: [0.86, 0.82, 0.73], brickPale: [0.7, 0.42, 0.33], pool: [0.35, 0.66, 0.74], stucco: [0.82, 0.68, 0.5], neonRed: [1, 0.2, 0.16],
    } as const,
  },
  centennialPark: {
    drawDistance: 260, fineDistance: 150, plateDistance: 45, specular: [0.16, 0.17, 0.15] as const, power: 24,
    bedLift: 0.05, curb: { width: 0.14, height: 0.12 }, bedShrub: 0.95, annualSpacing: 0.62, massTint: 0.14, coverSpacing: 0.8, hedgeStep: 0.55,
    jet: { height: 5.2, spread: 1.5, pulse: 0.09, rate: 2.1, alpha: 0.42, drawDistance: 420 },
    // Lake Watauga (src/world/lake.ts, lakeWater.ts). level: world height of the water, under the lowest shore. The ground in it lies float below the
    // surface. bank: how far and how steeply the shore is graded, its lip over the water, the dip under it, and how near a walk is left alone. wade then easeIn: meters
    // out where swimming starts and is full. reach: feet within this of the level are in the water. ford: a ride is sink deep `over` meters out, and drag slows it.
    // mud.creek: share of the mud by the small waters. creekDepth: how much deeper than their width they are tinted.
    lake: {
      id: "relation/3513690", level: -8.72, float: 0.06, wade: 1.2, easeIn: 2, reach: 0.4, pondLift: 0.05,
      bank: { width: 4, slope: 0.35, lip: 0.06, dip: 0.32, walkGap: 0.6 },
      ford: { over: 4, sink: { car: 0.42, bike: 0.3 }, drag: 1.3 },
      mud: { width: 0.8, lift: 0.03, color: [0.42, 0.35, 0.24] as const, alpha: 0.85, creek: 0.4 }, creekDepth: 3,
      deep: [0.075, 0.125, 0.095] as const, shallow: [0.27, 0.27, 0.16] as const,
    },
    plate: { size: 1024, cell: [512, 256] as const },
    colors: {
      verdigris: [0.42, 0.62, 0.53], verdigrisDeep: [0.15, 0.28, 0.24], bronze: [0.42, 0.32, 0.23], bronzeDeep: [0.15, 0.11, 0.08],
      granite: [0.78, 0.77, 0.74], graniteDeep: [0.58, 0.57, 0.55], rough: [0.7, 0.67, 0.61], roughDeep: [0.45, 0.43, 0.39],
      concrete: [0.72, 0.69, 0.62], concreteDeep: [0.42, 0.39, 0.34], limestone: [0.83, 0.78, 0.68], tan: [0.86, 0.74, 0.55], whiteStone: [0.92, 0.91, 0.87],
      pinkGranite: [0.75, 0.57, 0.5], pinkGraniteDeep: [0.5, 0.35, 0.31], terrazzo: [0.83, 0.82, 0.78], aggregate: [0.62, 0.45, 0.33], fieldstone: [0.63, 0.56, 0.45],
      teak: [0.78, 0.45, 0.17], teakDeep: [0.58, 0.29, 0.09], slab: [0.6, 0.6, 0.58], iron: [0.09, 0.09, 0.1], globe: [0.95, 0.93, 0.86], globeStone: [0.34, 0.33, 0.32], glow: [1, 0.8, 0.42],
      plaqueBack: [0.2, 0.2, 0.18], bark: [0.6, 0.55, 0.47], barkDeep: [0.33, 0.29, 0.24], ivy: [0.2, 0.36, 0.16], leaf: [0.27, 0.48, 0.2], petalPink: [0.9, 0.5, 0.62],
      umbrellas: [[0.42, 0.66, 0.78], [0.84, 0.2, 0.14], [0.55, 0.72, 0.28], [0.95, 0.74, 0.2]] as ReadonlyArray<readonly [number, number, number]>,
      soil: [0.36, 0.26, 0.19], edging: [0.74, 0.7, 0.62], playBlue: [0.16, 0.36, 0.66], playGreen: [0.2, 0.46, 0.3], playYellow: [0.93, 0.72, 0.18], playTan: [0.72, 0.62, 0.45], water: [0.9, 0.95, 0.98],
    } as const,
    buildings: {
      // Parthenon colonnade, from the 2024 and 2026 photos and the 1:1 plan of the original: floor over the base, corner column axes, column height
      // and foot radius, then the entablature courses and the pediment rise.
      doric: { floor: 2.64, endU: 33.4, endW: 14.2, height: 10.35, radius: 0.94, architrave: 1.3, frieze: 1.32, cornice: 0.62, rise: 3.5 },
      parthenon: [0.98, 0.84, 0.6], parthenonDeep: [0.72, 0.58, 0.39], roofTile: [0.62, 0.57, 0.48],
      pavilion: { half: [18.5, 8] as const, floor: 1.2 },
      bandshell: { back: [6, -4.9], shoulder: [8.9, -0.4], prow: 4.9, low: 4.1, high: 7.4 },
      brick: [0.58, 0.29, 0.21], white: [0.93, 0.92, 0.88], membrane: [0.84, 0.83, 0.8], fascia: [0.3, 0.38, 0.31], louver: [0.55, 0.57, 0.55], cedar: [1, 0.79, 0.52],
      sandstone: [0.84, 0.69, 0.46], sandstoneRose: [0.72, 0.54, 0.46], steel: [0.2, 0.21, 0.23], metalRoof: [0.22, 0.24, 0.25], glass: [0.24, 0.33, 0.36], shingle: [0.33, 0.29, 0.26], picnic: [0.45, 0.36, 0.27],
      stripes: [[0.8, 0.24, 0.16], [0.92, 0.55, 0.15], [0.96, 0.82, 0.35], [0.3, 0.52, 0.55]] as ReadonlyArray<readonly [number, number, number]>,
    } as const,
    annuals: [[0.86, 0.12, 0.16], [0.93, 0.36, 0.5], [0.95, 0.75, 0.16], [0.52, 0.28, 0.68], [0.95, 0.94, 0.9], [0.93, 0.45, 0.14]] as ReadonlyArray<readonly [number, number, number]>,
  },
  conditionOfMan: {
    grid: 6.6, u: -127.4, w: 105.5, faces: 82, collisionR: 0.62,
    specular: [0.42, 0.42, 0.38] as const, power: 26, drawDistance: 140,
    band: {
      segments: 190, around: 28, middle: 0.55,
      // Once round from the bottom, south side first: centre x, y, z, half width, roll in degrees, half thickness, outside belly.
      // The roll gains half a turn per lap, so the strip has one side.
      stations: [
        [0.02, 0.09, -0.04, 0.225, -5, 0.044, 0.046], [0.26, 0.15, -0.03, 0.2, -12, 0.038, 0.038], [0.43, 0.33, -0.015, 0.17, -20, 0.03, 0.03],
        [0.475, 0.56, 0, 0.155, -26, 0.024, 0.024], [0.43, 0.8, 0.005, 0.15, -33, 0.023, 0.02], [0.27, 1.0, 0.04, 0.142, -44, 0.022, 0.016],
        [0.07, 1.075, 0.105, 0.132, -62, 0.021, 0.012], [-0.12, 1.01, 0.145, 0.118, -86, 0.02, 0.01], [-0.3, 0.83, 0.05, 0.132, -106, 0.021, 0.012],
        [-0.42, 0.62, -0.07, 0.155, -124, 0.022, 0.02], [-0.445, 0.4, -0.13, 0.19, -140, 0.024, 0.03], [-0.34, 0.205, -0.09, 0.225, -159, 0.036, 0.038],
        [-0.16, 0.112, -0.055, 0.235, -174, 0.043, 0.046],
      ] as readonly (readonly number[])[],
      tear: { at: 6.35, slant: 0.3, rise: 0.3, drop: 0.012, height: 0.03, nose: 1.6, rings: 18, reach: 0.3 },
      dripAt: 5.35,
      colors: {
        grey: [0.66, 0.68, 0.61], brown: [0.6, 0.51, 0.39], gold: [0.62, 0.42, 0.2], lowNorth: [0.4, 0.3, 0.21], keel: [0.31, 0.32, 0.28],
        floor: [0.46, 0.53, 0.47], hollow: [0.4, 0.32, 0.23], scuff: [0.76, 0.68, 0.57], drip: [0.92, 0.95, 0.86],
      } as const,
    },
    post: { radius: 0.105, height: 0.12, color: [0.22, 0.185, 0.155] as const },
    disc: {
      size: [0.98, 1.18] as const, thick: 0.17, sides: 72, seed: 1998, wobble: 0.028, // x (north-south), z (east-west)
      rim: [[0.985, 0, 0], [1.002, -0.08, 0.008], [1.01, -0.32, 0.016], [1.008, -0.56, 0.018], [0.996, -0.8, 0.018], [0.955, -1, 0.012], [0.4, -1, 0]] as readonly (readonly number[])[], // growth, depth, chipping
      top: [0.48, 0.48, 0.43] as const, fleck: [0.62, 0.61, 0.55] as const, edge: [0.62, 0.59, 0.5] as const,
    },
    drum: { radius: 0.25, height: 0.74, color: [0.8, 0.75, 0.63] as const, stain: [0.6, 0.52, 0.4] as const },
    figure: { sides: 9, torsoSides: 14, shine: [0.72, 0.64, 0.53] as const, radii: { head: 0.036, neck: 0.02, chest: 0.063, waist: 0.045, hip: 0.05, arm: 0.0215, thigh: 0.035, foot: 0.038 } },
    // Four faceless figures in the ring. First side then second for arms and legs; a leg is knee, ankle and toe direction.
    figures: [
      { // Striding outside the south-west edge: one arm up on the band, one hand down pulling the next, back leg trailing.
        pelvis: [0.42, 0.33, -0.31], waist: [0.415, 0.395, -0.3], chest: [0.41, 0.465, -0.275], neck: [0.4, 0.525, -0.25], head: [0.392, 0.58, -0.238],
        hipSide: [1, 0, -0.25], chestSide: [1, 0.12, 0.2], look: [-0.2, 0.75, -0.65],
        arms: [[[0.32, 0.385, -0.29], [0.272, 0.305, -0.215]], [[0.512, 0.59, -0.235], [0.532, 0.695, -0.172]]],
        legs: [[[0.375, 0.2, -0.315], [0.315, 0.09, -0.262], [-0.75, -0.6, 0.1]], [[0.5, 0.26, -0.43], [0.43, 0.215, -0.33], [-0.55, 0.1, 0.75]]],
        tone: [0.36, 0.29, 0.225],
      },
      { // Reclining on one hip, arm stretched up to the hand of the first, the other propped on the west lip.
        pelvis: [0.085, 0.155, -0.02], waist: [0.115, 0.21, -0.025], chest: [0.14, 0.275, -0.05], neck: [0.155, 0.33, -0.068], head: [0.168, 0.383, -0.085],
        hipSide: [0.55, 0.2, 0.75], chestSide: [0.98, 0.05, 0.12], look: [0.55, 0.15, -0.8],
        arms: [[[0.073, 0.21, -0.15], [0.085, 0.137, -0.215]], [[0.225, 0.312, -0.125], [0.268, 0.29, -0.2]]],
        legs: [[[-0.03, 0.2, -0.08], [-0.13, 0.15, -0.05], [-0.95, 0, 0.2]], [[-0.02, 0.185, 0.075], [-0.095, 0.133, 0.165], [-0.6, -0.1, 0.8]]],
        tone: [0.27, 0.22, 0.18],
      },
      { // Crouched on the north floor, head bowed on the knees.
        pelvis: [-0.225, 0.235, -0.01], waist: [-0.215, 0.3, -0.01], chest: [-0.165, 0.35, -0.01], neck: [-0.115, 0.355, -0.01], head: [-0.075, 0.33, -0.01],
        hipSide: [0, 0, 1], chestSide: [0, 0, 1], look: [-0.1, -1, 0],
        arms: [[[-0.085, 0.262, -0.09], [-0.075, 0.19, -0.03]], [[-0.085, 0.262, 0.07], [-0.07, 0.2, 0.01]]],
        legs: [[[-0.085, 0.29, -0.052], [-0.145, 0.165, -0.05], [1, -0.15, -0.1]], [[-0.085, 0.29, 0.034], [-0.145, 0.165, 0.04], [1, -0.15, 0.1]]],
        tone: [0.26, 0.21, 0.17],
      },
      { // Hanging upside down off the north-east edge, arms down toward the crouched one.
        pelvis: [-0.362, 0.485, 0.2], waist: [-0.352, 0.41, 0.245], chest: [-0.34, 0.325, 0.255], neck: [-0.325, 0.25, 0.235], head: [-0.312, 0.19, 0.212],
        hipSide: [1, 0.05, 0.1], chestSide: [1, -0.1, 0.05], look: [0.1, -0.4, 0.9],
        arms: [[[-0.45, 0.285, 0.225], [-0.478, 0.385, 0.165]], [[-0.25, 0.185, 0.24], [-0.212, 0.098, 0.195]]],
        legs: [[[-0.405, 0.575, 0.12], [-0.475, 0.592, 0.015], [-0.3, 0.75, -0.55]], [[-0.318, 0.58, 0.3], [-0.415, 0.6, 0.235], [-0.8, 0.35, -0.4]]],
        tone: [0.43, 0.35, 0.27],
      },
    ],
    // Drawn outline of the wedge of lawn between the mapped walks and the fitted walk behind the statue (src/world/paths.ts), as grid u, w.
    bed: {
      ring: [[-130, 103.12], [-130, 103.64], [-129.7, 104.44], [-129, 106.32], [-128, 107.68], [-127, 108.2], [-126, 108.32], [-124, 108.32], [-123, 108.14], [-122.7, 107.88],
        [-124, 106.8], [-126, 105.28], [-128, 103.92], [-129, 103.28], [-129.5, 102.98], [-129.75, 102.97]] as readonly (readonly [number, number])[],
      tip: [-130.3, 102.55] as const,
    },
    walk: { points: [[-116.5, 109.35], [-119.5, 108.4], [-122.6, 106.6], [-126.2, 103.85], [-129, 102.1], [-132.2, 100.5]] as readonly (readonly [number, number])[], width: 2 },
    cobbles: { seed: 71, size: [0.09, 0.2] as const, tries: 12000, max: 190, reach: 2.6, solid: 1.95, pack: 0.8,
      colors: [[0.86, 0.66, 0.4], [0.78, 0.54, 0.29], [0.68, 0.42, 0.24], [0.92, 0.76, 0.52], [0.74, 0.56, 0.35], [0.82, 0.69, 0.48], [0.62, 0.39, 0.25]] as const },
    plaque: { u: -129.5, w: 103.55, yaw: 128, stone: [0.4, 0.13, 0.36] as const, granite: [0.76, 0.73, 0.66] as const, plate: [0.27, 0.16] as const, rim: [0.68, 0.52, 0.26] as const,
      face: "#4a3f33", ink: "#cdbb93", texture: [512, 304] as const, lines: ["\u201cCondition of Man\u201d", "1998"] as const, readDistance: 30 },
  },
  streetProps: {
    seed: 4417, hedgeSpacing: 4.5, hedgeGap: 0.9, hedgeKeep: 0.4, hedgeReach: 7, flowerKeep: 0.05, flowerReach: 3.5,
    lewisApproach: { x: -277.6, z: -856.4, clearRadius: 3 },
    binSpacing: 70, rackSpacing: 110, bollardSpacing: 5, sideGap: 0.7, maxShift: 5, pathMargin: 0.4, maxInstances: 3000,
    lodFar: [70, 150] as readonly number[], bushFar: [25, 110] as readonly number[], // bushes drop their leaf cards sooner than racks and bins drop detail
    hedgeSize: [1.8, 0.8, 0.9] as const, flowerSize: [1.1, 0.25, 0.7] as const,
    binSize: [1.6, 1, 0.8] as const, bollardSize: [0.16, 0.85, 0.16] as const, rackSize: [0.8, 0.8, 0.8] as const,
    kissamRack: {
      size: [0.085, 0.87, 0.085] as const, collarRadius: 0.018, collisionRadius: 0.25,
      collar: [[0.035, 0.33], [0.14, 0.33], [0.21, 0.38], [0.21, 0.57], [0.14, 0.62], [0.035, 0.62]] as const,
    },
  },
  // Street furniture at its real places (public/world/props.json, src/world/siteProps.ts). r and h: what one bumps into. far: how far each detail level is drawn.
  siteProps: {
    kinds: {
      rack: { r: 0.18, h: 0.8, far: [45, 130] }, table: { r: 0.75, h: 0.75, far: [60, 160] }, chair: { r: 0.32, h: 0.5, far: [50, 140] }, hydrant: { r: 0.18, h: 0.78, far: [40, 130] },
      stop: { r: 0.08, h: 2.7, far: [50, 180] }, pole: { r: 0.18, h: 10, far: [70, 320] }, phone: { r: 0.2, h: 2.7, far: [60, 220] }, repair: { r: 0.15, h: 1.4, far: [40, 120] },
      flagpole: { r: 0.1, h: 10, far: [80, 400] },
    } as Record<"rack" | "table" | "chair" | "hydrant" | "stop" | "pole" | "phone" | "repair" | "flagpole", { r: number; h: number; far: readonly number[] }>,
    steelPoles: { at: [[-565.66, 11.13]] as readonly (readonly [number, number])[], tint: [1.8, 2.35, 3.2, 1] as const }, // mapped poles that are galvanized steel in Street View, and what turns the timber color grey
    hoopGap: 0.76, tableBench: 0.68, tableSeat: 0.45, chairTints: [[0.95, 0.94, 0.9, 1], [0.72, 0.13, 0.12, 1], [0.25, 0.26, 0.28, 1]] as const, // white, red, charcoal
    realRackGap: 150, realBinGap: 30, bedGap: 25, hedgeStep: 0.8, hedgeSize: [1.1, 1.25, 1.1] as const, // guessed racks, bins and hedges give way to real ones within these
    fence: { iron: { height: 1.5, pitch: 0.13, color: [0.1, 0.1, 0.11] }, chain: { height: 1.5, pitch: 0.4, color: [0.62, 0.64, 0.66] }, stone: { height: 0.8, pitch: 0, color: [0.66, 0.62, 0.55] } } as const,
    fenceStep: 2.4, fenceFar: 220, fenceBlock: { every: 0.4, r: 0.22 }, wallStep: 1, wallThick: 0.42, wallFoot: 0.4, wallCap: [0.76, 0.72, 0.65, 1] as const,
    colors: {
      black: [0.09, 0.09, 0.1], liner: [0.2, 0.2, 0.21], recycling: [0.16, 0.36, 0.6], concrete: [0.72, 0.7, 0.66], wood: [0.52, 0.38, 0.24], hydrant: [0.74, 0.16, 0.13], steel: [0.6, 0.62, 0.64],
      busStop: [0.13, 0.24, 0.5], paper: [0.95, 0.95, 0.93], pole: [0.36, 0.28, 0.21], insulator: [0.6, 0.58, 0.54], blueLight: [0.12, 0.36, 0.95],
    } as Record<"black" | "liner" | "recycling" | "concrete" | "wood" | "hydrant" | "steel" | "busStop" | "paper" | "pole" | "insulator" | "blueLight", readonly [number, number, number]>,
  },
  // Extra landmark parts (src/world/buildingParts2.ts): P01 stair, P03 porch, P21 mansard, P22 bell tower, P23 Gothic tower.
  landmarkParts2: {
    stair: { rise: 0.16, tread: 0.3, maxRise: 2, minWidth: 2.6, maxWidth: 6, landing: 2, cheekW: 0.5, cheekTop: 0.9 },
    porch: { width: 2.4, depth: 1.6, deckH: 0.45, steps: 3, post: 0.12, roofH: 2.6, roofT: 0.12 },
    mansard: { lowerH: 2.4, lowerAngleDeg: 70, upperRun: 1.6, upperH: 0.9, dormerEvery: 3.5, dormerSize: 1.2, minTopHalf: 0.8, dormerCap: 0.9 },
    bell: { size: 3.2, shaft: 12, ventGrid: 4, ventSize: 0.4, ventPitch: 0.6, spire: 6 },
    gothic: { size: 4, shaft: 20, bandAt: 0.75, bandH: 0.5, slotW: 0.6, slotH: 2.2, cap: 7 },
    tan: [0.72, 0.6, 0.42, 1] as const, dark: [0.12, 0.12, 0.14, 1] as const,
    // opt-in picket fence and roof railing (Massing.fences, Branscomb Quad): rail and picket thickness, post thickness and spacing, bottom rail lift, ornament panel size
    fence: { rail: 0.045, picket: 0.025, post: 0.07, postEvery: 2.4, bottom: 0.1, ornamentW: 0.5, ornamentH: 0.38, ornamentT: 0.03,
      // opt-in open scroll panels (Fence.scroll, Buttrick Hall areaway): share of the fence height they fill, stem width, leaf
      // count up the stem, leaf size and how far a leaf sits off the stem (alternating sides), all in metres
      scroll: { fill: 0.78, stem: 0.025, leaves: 6, leaf: 0.075, reach: 0.055 } },
    // Pointed-arch portal (stone frame, dark opening, side piers with pinnacles) and the low semicircular seat wall. Meters.
    portal: { width: 4.6, sideH: 5.5, apexH: 8.8, openW: 2.6, openSide: 3.0, openApex: 5.0, pierW: 0.9, pierH: 6.5, pinnacle: 1.7, out: 0.18 },
    arcWall: { height: 0.9, thick: 0.5, segs: 16 },
    // Tall stone battlement (opt-in Volume.battlement, Kirkland Hall): cornice band under the eave, solid parapet, merlons on top. Meters.
    battlement: { band: 0.5, over: 0.15, wall: 0.9, thick: 0.45, merlonW: 1.0, merlonH: 0.75, pitch: 2.0 },
  },
  // Landscape boulders (opt-in Massing.boulders, src/world/boulderGeometry.ts). Shape amounts are fractions of the rock radius.
  boulders: { core: 0.92, // size of the light rock inside each full one, drawn alone from afar
   
    bumps: 7, bumpAmp: 0.2, bumpWidth: 0.25, minRadius: 0.45,
    karstFlute: 0.08, karstFlutes: 7, karstPits: 40, karstPitDepth: 0.16, karstPitWidth: 0.018,
    ledge: 0.05, ledges: 3, flatTop: 0.55, settle: 0.25, sink: 0.08,
    faceJitter: 0.18, baseDark: 0.7, bandDark: 0.12, karstCrevice: -0.35, karstCreviceDark: 0.78,
    lichen: 0.12, lichenTint: [0.92, 1.0, 0.86] as const,
    // Planar broken faces per kind, each plane cutMin..cutMax from the centre; karst pillars sway sideways up their height.
    cuts: { granite: 5, karst: 0, dark: 2, sandstone: 3, limestone: 2, slab: 3, cobbleMoss: 0, cobbleBrown: 0, cobbleGrey: 1 } as const, cutMin: 0.62, cutMax: 0.92, karstSway: 0.1,
    colors: {
      granite: [0.66, 0.66, 0.64] as const, karst: [0.78, 0.69, 0.54] as const, dark: [0.3, 0.29, 0.27] as const,
      sandstone: [0.7, 0.58, 0.44] as const, limestone: [0.85, 0.82, 0.75] as const, slab: [0.74, 0.72, 0.66] as const,
      cobbleMoss: [0.5, 0.53, 0.29] as const, cobbleBrown: [0.66, 0.53, 0.38] as const, cobbleGrey: [0.55, 0.53, 0.47] as const,
    },
    // Hand shaped garden stones (kinds with their own mineral, src/world/carvedRock.ts and gardenStones.ts). Shape amounts are in
    // rock space (half the size box), sink and foot heights in meters, colours meant for noon sun.
    garden: {
      level: 3 as const, lump: [1.25, 1.15, 1.25] as const, rough: 0.05, snap: 0.075, lean: 0.62, sink: 0.12,
      upFace: [0.25, 0.7] as const, hollowDark: 0.42,
      foot: 0.5, footLow: 0.0, footHigh: 0.13, footWave: 0.1, footTone: [0.33, 0.24, 0.17] as const,
      // flute and notch sides are angles from +z toward +x; taper narrows the foot; around and rings are mesh counts
      pillar: { plinth: [0.88, 0.12, 0.8] as const, around: 36, rings: 10, taper: 0.17, bulge: 0.03, flute: 0.12, fluteSide: 0.95, notch: 0.09, notchSide: 0.4, crown: 0.07 },
      log: { around: 36, rings: 14, ridge: 0.09, groove: 0.3, hollow: 0.45, waist: 0.3, ragged: 0.12 },
      pedestal: { base: [0.76, 0.32, 0.72] as const, around: 28, rings: 14, rib: 0.075, course: 0.05 },
    },
    // Per mineral: base colour, face to face jitter, noise layers (freq in cycles per meter on x, y, z; up 1 for upward faces,
    // -1 for steep ones) and vein families (one about every gap meters along n).
    minerals: {
      serpentine: { base: [0.8, 0.83, 0.8], jitter: 0.07, stain: [0.4, 0.5, 0.43], layers: [
        { color: [0.55, 0.6, 0.57], freq: [4, 9, 4], lo: 0.45, hi: 0.8, amount: 0.75, up: -1 },
        { color: [0.42, 0.52, 0.45], freq: [3, 6, 7], lo: 0.2, hi: 0.62, amount: 0.9, up: 1 },
        { color: [0.2, 0.27, 0.23], freq: [9, 14, 5], lo: 0.62, hi: 0.8, amount: 0.6 }],
        specks: [{ color: [0.24, 0.3, 0.27], share: 0.1, amount: 0.28 }, { color: [0.94, 0.96, 0.94], share: 0.16, amount: 0.35 }],
        veins: [{ n: [0.35, 0.9, 0.25], gap: 0.24, width: 0.014, warp: 0.12, color: [0.24, 0.33, 0.28], missing: 0.3 }] },
      banded: { base: [0.76, 0.78, 0.77], jitter: 0.08, layers: [
        { color: [0.42, 0.46, 0.47], freq: [11, 2.2, 3], lo: 0.4, hi: 0.72, amount: 0.85 },
        { color: [0.93, 0.93, 0.9], freq: [2.5, 2, 6], lo: 0.55, hi: 0.75, amount: 0.8 }],
        specks: [{ color: [0.3, 0.33, 0.35], share: 0.12, amount: 0.22 }, { color: [0.95, 0.95, 0.93], share: 0.14, amount: 0.35 }],
        veins: [{ n: [0.92, 0.2, 0.33], gap: 0.26, width: 0.016, warp: 0.07, color: [0.95, 0.95, 0.92], missing: 0.3 }] },
      slateDark: { base: [0.34, 0.36, 0.37], jitter: 0.14, layers: [
        { color: [0.45, 0.48, 0.47], freq: [3, 10, 3], lo: 0.5, hi: 0.75, amount: 0.8 },
        { color: [0.52, 0.49, 0.42], freq: [2, 2, 2], lo: 0.55, hi: 0.8, amount: 0.7, up: 1 }],
        veins: [{ n: [0.3, 0.92, 0.25], gap: 0.24, width: 0.015, warp: 0.08, color: [0.88, 0.89, 0.87], missing: 0.4 }, { n: [0.85, 0.15, -0.5], gap: 0.7, width: 0.014, warp: 0.08, color: [0.8, 0.82, 0.8], missing: 0.35 }] },
      quartz: { base: [0.95, 0.96, 0.94], jitter: 0.05, stain: [0.62, 0.43, 0.28], layers: [
        { color: [0.74, 0.79, 0.81], freq: [2, 3, 2], lo: 0.5, hi: 0.8, amount: 0.8 },
        { color: [0.9, 0.84, 0.7], freq: [5, 5, 5], lo: 0.6, hi: 0.8, amount: 0.6 }],
        veins: [{ n: [0.4, 0.7, 0.6], gap: 0.4, width: 0.012, warp: 0.09, color: [0.66, 0.68, 0.68], missing: 0.3 }] },
      rustGranite: { base: [0.64, 0.68, 0.64], jitter: 0.045, stain: [0.84, 0.63, 0.36], layers: [
        { color: [0.5, 0.55, 0.53], freq: [2, 5, 2], lo: 0.5, hi: 0.8, amount: 0.6 },
        { color: [0.78, 0.79, 0.73], freq: [6, 4, 6], lo: 0.6, hi: 0.8, amount: 0.6 }],
        veins: [{ n: [0.25, 0.9, 0.35], gap: 0.3, width: 0.02, warp: 0.16, color: [0.95, 0.95, 0.89], missing: 0.15 }, { n: [0.85, -0.4, 0.3], gap: 0.45, width: 0.016, warp: 0.16, color: [0.95, 0.95, 0.89], missing: 0.2 }] },
      pinkGranite: { base: [0.84, 0.77, 0.71], jitter: 0.06, layers: [
        { color: [0.72, 0.5, 0.41], freq: [2.5, 4, 2.5], lo: 0.5, hi: 0.75, amount: 0.8 },
        { color: [0.92, 0.89, 0.85], freq: [4, 5, 4], lo: 0.55, hi: 0.8, amount: 0.75 }],
        veins: [{ n: [0.2, 0.85, 0.5], gap: 0.3, width: 0.015, warp: 0.08, color: [0.55, 0.38, 0.32], missing: 0.4 }] },
      lichenSlab: { base: [0.78, 0.77, 0.65], jitter: 0.1, layers: [
        { color: [0.63, 0.62, 0.49], freq: [7, 7, 7], lo: 0.5, hi: 0.72, amount: 0.8, up: 1 },
        { color: [0.85, 0.85, 0.75], freq: [3, 12, 3], lo: 0.35, hi: 0.65, amount: 0.8, up: -1 },
        { color: [0.67, 0.72, 0.59], freq: [2, 2, 2], lo: 0.5, hi: 0.75, amount: 0.7 }],
        specks: [{ color: [0.42, 0.42, 0.34], share: 0.08, amount: 0.45 }, { color: [0.85, 0.85, 0.76], share: 0.1, amount: 0.45 }], veins: [] },
      ochre: { base: [0.84, 0.64, 0.45], jitter: 0.05, layers: [
        { color: [0.72, 0.46, 0.27], freq: [1.5, 9, 1.5], lo: 0.5, hi: 0.75, amount: 0.8 },
        { color: [0.92, 0.79, 0.62], freq: [2, 4, 2], lo: 0.55, hi: 0.8, amount: 0.7 }],
        veins: [{ n: [0.25, 0.9, -0.3], gap: 0.16, width: 0.014, warp: 0.05, color: [0.6, 0.36, 0.2], missing: 0.35 }] },
      ochreRough: { base: [0.67, 0.49, 0.31], jitter: 0.13, specks: [{ color: [0.36, 0.26, 0.17], share: 0.12, amount: 0.5 }, { color: [0.9, 0.72, 0.46], share: 0.1, amount: 0.5 }], layers: [
        { color: [0.45, 0.31, 0.18], freq: [9, 9, 9], lo: 0.55, hi: 0.75, amount: 0.8 },
        { color: [0.82, 0.58, 0.33], freq: [3, 3, 3], lo: 0.5, hi: 0.75, amount: 0.7 },
        { color: [0.74, 0.67, 0.5], freq: [5, 5, 5], lo: 0.6, hi: 0.8, amount: 0.6, up: 1 }], veins: [] },
      gneiss: { base: [0.84, 0.86, 0.85], jitter: 0.08, specks: [{ color: [0.25, 0.28, 0.3], share: 0.14, amount: 0.28 }, { color: [0.97, 0.98, 0.97], share: 0.25, amount: 0.5 }, { color: [0.5, 0.54, 0.57], share: 0.16, amount: 0.35 }], layers: [
        { color: [0.45, 0.48, 0.5], freq: [23, 23, 11], lo: 0.58, hi: 0.74, amount: 0.6 },
        { color: [0.68, 0.71, 0.73], freq: [3, 5, 1.5], lo: 0.5, hi: 0.8, amount: 0.5 }], veins: [{ n: [0.75, 0.6, 0.2], gap: 0.12, width: 0.014, warp: 0.05, color: [0.3, 0.33, 0.35], missing: 0.6 }] },
      hollowLimestone: { base: [0.93, 0.91, 0.85], jitter: 0.045, stain: [0.86, 0.74, 0.55], layers: [
        { color: [0.76, 0.76, 0.72], freq: [8, 8, 8], lo: 0.6, hi: 0.8, amount: 0.6 },
        { color: [0.88, 0.8, 0.66], freq: [2, 3, 2], lo: 0.6, hi: 0.85, amount: 0.5 }],
        veins: [{ n: [0.5, 0.6, 0.62], gap: 0.42, width: 0.012, warp: 0.1, color: [0.7, 0.68, 0.62], missing: 0.35 }] },
      columnRust: { base: [0.7, 0.44, 0.24], jitter: 0.05, layers: [
        { color: [0.52, 0.32, 0.18], freq: [4, 2, 4], lo: 0.5, hi: 0.75, amount: 0.7 },
        { color: [0.82, 0.58, 0.35], freq: [5, 3, 5], lo: 0.55, hi: 0.8, amount: 0.8 }], veins: [] },
      columnGrey: { base: [0.66, 0.57, 0.45], jitter: 0.08, layers: [
        { color: [0.46, 0.38, 0.29], freq: [14, 1, 14], lo: 0.5, hi: 0.7, amount: 0.8 },
        { color: [0.76, 0.7, 0.6], freq: [10, 1.5, 10], lo: 0.6, hi: 0.8, amount: 0.7 }], veins: [] },
      columnTop: { base: [0.82, 0.76, 0.66], jitter: 0.08, layers: [{ color: [0.62, 0.45, 0.29], freq: [5, 5, 5], lo: 0.55, hi: 0.75, amount: 0.8 }], veins: [] },
      plinthStone: { base: [0.88, 0.86, 0.79], jitter: 0.03, layers: [{ color: [0.76, 0.72, 0.62], freq: [4, 8, 4], lo: 0.5, hi: 0.8, amount: 0.6 }], veins: [] },
      petrified: { base: [0.44, 0.42, 0.34], jitter: 0.22, layers: [
        { color: [0.72, 0.7, 0.6], freq: [22, 22, 1.8], lo: 0.55, hi: 0.7, amount: 0.9 },
        { color: [0.22, 0.2, 0.17], freq: [16, 16, 1.2], lo: 0.55, hi: 0.7, amount: 0.8 },
        { color: [0.66, 0.47, 0.26], freq: [10, 10, 1], lo: 0.66, hi: 0.8, amount: 0.8 },
        { color: [0.38, 0.42, 0.26], freq: [3, 3, 2], lo: 0.55, hi: 0.8, amount: 0.5, up: 1 }], veins: [] },
      petrifiedEnd: { base: [0.8, 0.56, 0.28], jitter: 0.16, layers: [{ color: [0.92, 0.8, 0.58], freq: [9, 9, 9], lo: 0.5, hi: 0.7, amount: 0.9 }, { color: [0.45, 0.28, 0.14], freq: [7, 7, 7], lo: 0.6, hi: 0.75, amount: 0.8 }], veins: [] },
      petrifiedHeart: { base: [0.78, 0.68, 0.48], jitter: 0.15, layers: [{ color: [0.36, 0.28, 0.19], freq: [12, 12, 3], lo: 0.5, hi: 0.7, amount: 0.8 }], veins: [] },
      pedestalShaft: { base: [0.78, 0.68, 0.51], jitter: 0.08, layers: [
        { color: [0.52, 0.43, 0.3], freq: [9, 3, 9], lo: 0.5, hi: 0.7, amount: 0.95 },
        { color: [0.88, 0.82, 0.68], freq: [4, 7, 4], lo: 0.55, hi: 0.8, amount: 0.7 }], veins: [] },
      pedestalBase: { base: [0.87, 0.83, 0.71], jitter: 0.06, layers: [
        { color: [0.66, 0.62, 0.49], freq: [5, 6, 5], lo: 0.52, hi: 0.78, amount: 0.7 },
        { color: [0.8, 0.66, 0.42], freq: [3, 3, 3], lo: 0.6, hi: 0.8, amount: 0.5 }], veins: [] },
    },
  },
  // Grass tufts (opt-in Massing.tufts, src/world/grassTufts.ts): blades per clump, shortest blade as a fraction of the
  // tuft height, outward lean per meter of blade, blade foot half width, colour jitter, and green and straw colours.
  grassTufts: { blades: 22, minHeight: 0.45, lean: 0.4, bladeWidth: 0.04, jitter: 0.25,
    green: [0.36, 0.47, 0.22] as const, dry: [0.66, 0.58, 0.36] as const },
  // Garland rock garden metalwork, benches and signs (opt-in Massing.gardenKit, src/world/gardenFurniture.ts). Meters, read off
  // the user's walking video. Rails: round top pipe on square posts, curb is the thin bottom rail; smooth is how far (m) each
  // way the foot line is averaged so a rail does not copy every bump in the ground.
  gardenFurniture: {
    detailLift: 0.004,
    rail: { height: 0.9, radius: 0.027, sides: 6, post: 0.045, spacing: 1.4, step: 0.45, smooth: 1.2, sink: 0.12,
      curbHeight: 0.07, curb: 0.022, plate: 0.11, plateH: 0.014 },
    label: { stake: 0.018, height: 0.36, plate: [0.2, 0.13] as const, thick: 0.012, tilt: 38, line: 0.012 },
    lectern: { post: 0.15, height: 0.98, panel: [0.92, 0.64] as const, frame: 0.028, thick: 0.05, tilt: 38, letter: 0.055, stroke: 0.012,
      layers: [0.007, 0.01, 0.0145, 0.018] as const }, // sheet, picture, hexagon, text: large faces keep more than coplanar.gap apart,
    bench: { depth: 0.6, height: 0.46, slatGap: 0.013, topSlats: 7, sideSlats: 7, slatThick: 0.022, frame: 0.03, recess: 0.09, tint: 0.16 },
    bollard: { size: 0.17, cap: 0.13, slot: 0.03 },
    bandedPost: { radius: 0.065, height: 1.05, sides: 12, bands: [0.86, 0.96] as const, band: 0.03 },
    grate: { frame: 0.06, height: 0.035, pitch: 0.13, hole: 0.066 },
    table: { height: 0.74, radius: 0.4, top: 0.022, sides: 20, stem: [0.05, 0.034] as const, foot: 0.36 },
    chair: { width: 0.54, depth: 0.5, seat: 0.44, back: 0.82, lean: 0.11, tube: 0.026, arm: 0.65, seatSlats: 8, backSlats: 9, slat: 0.03, splay: 0.05 },
    // Central Library plaza: folding steel tables and chairs in three paints. half and foot place the crossed legs, rests are the back slats.
    bistroTable: { height: 0.72, radius: 0.34, top: 0.022, sides: 20, half: 0.24, foot: 0.26, tube: 0.024 },
    foldingChair: { width: 0.42, depth: 0.36, seat: 0.45, back: 0.84, lean: 0.12, tube: 0.022, splay: 0.05, slats: 7, slat: 0.034, rests: [0.7, 0.8] as const, rest: 0.05 },
    tub: { radius: 0.34, seat: 0.4, back: 0.74, rods: 11, rod: 0.014 },
    bin: { radius: 0.27, height: 0.9, slats: 16 },
    wallLight: { white: [0.3, 0.26, 0.24] as const, dark: [0.16, 0.18, 0.12] as const }, // width, height, reach
    colors: {
      iron: [0.09, 0.09, 0.1, 1] as const, plate: [0.13, 0.135, 0.145, 1] as const, line: [0.62, 0.62, 0.6, 1] as const,
      frame: [0.2, 0.21, 0.22, 1] as const, sheet: [0.9, 0.9, 0.88, 1] as const, hexagon: [0.15, 0.15, 0.155, 1] as const,
      title: [0.93, 0.72, 0.5, 1] as const, ink: [0.3, 0.3, 0.32, 1] as const,
      rockLight: [0.72, 0.74, 0.77, 1] as const, rockDark: [0.36, 0.37, 0.41, 1] as const,
      wood: [0.62, 0.58, 0.53, 1] as const, gap: [0.2, 0.18, 0.165, 1] as const, bollard: [0.21, 0.19, 0.165, 1] as const,
      rust: [0.52, 0.27, 0.14, 1] as const, rustHole: [0.2, 0.1, 0.06, 1] as const, drain: [0.3, 0.31, 0.32, 1] as const, drainHole: [0.08, 0.08, 0.08, 1] as const,
      cafe: [0.2, 0.31, 0.24, 1] as const, cafeChair: [0.33, 0.42, 0.37, 1] as const, lawnChair: [0.12, 0.3, 0.24, 1] as const, dark: [0.14, 0.15, 0.15, 1] as const,
      teal: [0.36, 0.72, 0.68, 1] as const, yellow: [0.95, 0.7, 0.1, 1] as const, red: [0.6, 0.1, 0.13, 1] as const, gold: [0.72, 0.52, 0.16, 1] as const, // painted steel of the library plaza
      silver: [0.62, 0.64, 0.64, 1] as const, bin: [0.075, 0.075, 0.085, 1] as const, white: [0.86, 0.87, 0.87, 1] as const,
    },
  },
  // Garden plants (opt-in Massing.plants, src/world/gardenPlants.ts), December colors read by eye from the 2026-12-18 walking video.
  // Meters and shares. bedLift stands plants and litter on the bed surface; skyLean tips leaf normals up so thin leaves light evenly.
  gardenPlants: {
    bedLift: 0.1, matDrop: 0.03, skyLean: 0.55, jitter: 0.3, fold: 0.18, plainLeaf: 0.22, plumeSize: 0.014,
    // Rounded leaf outlines: share of the length, and of the width out from the midrib. half is one side of a folded leaf.
    leafShape: {
      half: [[0, 0], [0.12, 0.33], [0.5, 0.5], [0.87, 0.34], [1, 0]],
      small: [[0, 0.17], [0.46, 0.5], [0.92, 0.28], [0.98, -0.2], [0.54, -0.5], [0.03, -0.2]],
      far: [[0.02, 0.2], [0.5, 0.5], [0.97, 0.22], [0.97, -0.22], [0.5, -0.5], [0.02, -0.2]],
    } as const,
    tree: { segments: 2, wander: 0.16, twigFrom: 0.25, twigTurn: 0.75, twigLength: 0.42, twigR: 0.007, stemFoot: 0.09, stemSpread: 0.34, lean: 0.03, limbGirth: 0.5 },
    // stems, first fork, trunk radius per meter, limbs, twigs per limb, sprigs per twig, limb rise low and high, sweep, crown profile.
    trees: {
      bareTree: { stems: 1, fork: 0.26, girth: 0.0125, limbs: 17, twigs: 7, sprigs: 2, rise: [38, 66], sweep: 0.55, profile: [0.8, 1, 0.42],
        bark: [0.6, 0.55, 0.47], twig: [0.5, 0.37, 0.32], leaves: 0, leaf: [0.08, 0.04], hang: 0.5, colors: [[0.6, 0.3, 0.2]] },
      paleTree: { stems: 1, fork: 0.22, girth: 0.0135, limbs: 15, twigs: 6, sprigs: 2, rise: [30, 68], sweep: 0.7, profile: [1, 0.95, 0.4],
        bark: [0.72, 0.68, 0.6], twig: [0.66, 0.59, 0.51], leaves: 0, leaf: [0.08, 0.04], hang: 0.5, colors: [[0.6, 0.3, 0.2]] },
      redleafTree: { stems: 3, fork: 0.18, girth: 0.01, limbs: 15, twigs: 6, sprigs: 1, rise: [40, 66], sweep: 0.5, profile: [0.8, 1, 0.5],
        bark: [0.66, 0.6, 0.52], twig: [0.58, 0.48, 0.41], leaves: 34, leaf: [0.15, 0.09], hang: 0.8, colors: [[0.72, 0.24, 0.26], [0.78, 0.36, 0.32], [0.62, 0.74, 0.16], [0.6, 0.2, 0.2]] },
      yellowTree: { stems: 1, fork: 0.24, girth: 0.0115, limbs: 16, twigs: 6, sprigs: 1, rise: [22, 62], sweep: 0.35, profile: [1, 0.95, 0.4],
        bark: [0.53, 0.46, 0.38], twig: [0.55, 0.44, 0.33], leaves: 90, leaf: [0.09, 0.05], hang: 0.5, colors: [[0.76, 0.58, 0.16], [0.68, 0.5, 0.18], [0.56, 0.36, 0.16], [0.7, 0.62, 0.24]] },
      orangeTree: { stems: 1, fork: 0.33, girth: 0.0125, limbs: 16, twigs: 6, sprigs: 2, rise: [14, 60], sweep: 0.35, profile: [1, 0.85, 0.35],
        bark: [0.7, 0.65, 0.56], twig: [0.58, 0.5, 0.43], leaves: 110, leaf: [0.16, 0.09], hang: 0.6, low: 0.42, colors: [[0.78, 0.42, 0.16], [0.7, 0.3, 0.16], [0.8, 0.54, 0.22], [0.62, 0.2, 0.18]] },
      goldTree: { stems: 1, fork: 0.5, girth: 0.0095, limbs: 6, twigs: 3, sprigs: 0, rise: [35, 65], sweep: 0.4, profile: [0.8, 1, 0.6],
        bark: [0.58, 0.5, 0.42], twig: [0.52, 0.42, 0.34], leaves: 42, leaf: [0.24, 0.13], hang: 0.7, colors: [[0.9, 0.56, 0.1], [0.84, 0.44, 0.1], [0.88, 0.7, 0.18]] },
      magnolia: { stems: 4, fork: 0.24, girth: 0.0105, limbs: 24, twigs: 4, sprigs: 0, rise: [28, 60], sweep: 0.45, profile: [0.75, 1, 0.55],
        bark: [0.86, 0.83, 0.76], twig: [0.52, 0.58, 0.38], leaves: 235, leaf: [0.24, 0.1], hang: 0.12, colors: [[0.3, 0.5, 0.16], [0.4, 0.6, 0.22], [0.5, 0.68, 0.3], [0.22, 0.4, 0.14]] },
      greenTree: { stems: 3, fork: 0.12, girth: 0.0095, limbs: 24, twigs: 5, sprigs: 0, rise: [18, 58], sweep: 0.4, profile: [1, 0.95, 0.5],
        bark: [0.6, 0.56, 0.48], twig: [0.42, 0.44, 0.28], leaves: 235, leaf: [0.29, 0.13], hang: 0.15, colors: [[0.28, 0.48, 0.16], [0.38, 0.58, 0.2], [0.5, 0.68, 0.26], [0.2, 0.36, 0.13]] },
      dogwood: { stems: 1, fork: 0.24, girth: 0.014, limbs: 12, twigs: 5, sprigs: 1, rise: [30, 52], sweep: 0.2, profile: [0.85, 1.1, 0.9],
        bark: [0.72, 0.68, 0.61], twig: [0.6, 0.52, 0.46], leaves: 330, leaf: [0.165, 0.11], hang: 0.75, colors: [[0.46, 0.58, 0.18], [0.58, 0.68, 0.26], [0.36, 0.48, 0.15], [0.66, 0.68, 0.3], [0.72, 0.36, 0.2]], tips: [0.74, 0.32, 0.22] },
      tieredTree: { stems: 1, fork: 0.24, girth: 0.012, limbs: 12, twigs: 6, sprigs: 0, rise: [4, 34], sweep: -0.1, profile: [1, 0.8, 0.3],
        bark: [0.42, 0.34, 0.26], twig: [0.32, 0.38, 0.2], leaves: 210, leaf: [0.18, 0.055], hang: 0.35, colors: [[0.2, 0.4, 0.17], [0.27, 0.48, 0.2], [0.35, 0.54, 0.23], [0.15, 0.31, 0.13]] },
      purpleTree: { stems: 1, fork: 0.3, girth: 0.0135, limbs: 16, twigs: 5, sprigs: 0, rise: [24, 66], sweep: 0.4, profile: [1, 0.95, 0.42],
        bark: [0.56, 0.47, 0.4], twig: [0.38, 0.27, 0.26], leaves: 300, leaf: [0.17, 0.11], hang: 0.7, colors: [[0.33, 0.2, 0.23], [0.27, 0.16, 0.19], [0.41, 0.26, 0.27], [0.46, 0.33, 0.31]] },
      yellowShrub: { stems: 6, fork: 0.12, girth: 0.0055, limbs: 24, twigs: 5, sprigs: 0, rise: [48, 72], sweep: 0.35, profile: [0.8, 1.1, 0.95],
        bark: [0.56, 0.47, 0.33], twig: [0.62, 0.51, 0.27], leaves: 250, leaf: [0.21, 0.13], hang: 0.2, colors: [[0.78, 0.68, 0.24], [0.7, 0.6, 0.2], [0.62, 0.62, 0.24], [0.82, 0.62, 0.22]] },
    },
    // Leafy bushes, instances of the campus shrub in its drawn leaf bundles (src/world/gardenBushes.ts). One color is picked per bush.
    bushSize: [1.72, 1.16], // unit shrub scale per meter of a plant's spread and height, its outermost leaves included
    bushTint: [0.68, 0.86, 1], // the leaf bundles warm up in the sun, so the colors below start cooler to land on what was filmed
    bushFlowers: { count: 70, size: 0.05, lift: 0.045 },
    bushes: {
      redMound: { colors: [[0.56, 0.12, 0.16], [0.68, 0.18, 0.2], [0.42, 0.1, 0.13], [0.74, 0.26, 0.22]] },
      burgundyMound: { colors: [[0.5, 0.11, 0.2], [0.62, 0.17, 0.27], [0.4, 0.09, 0.16], [0.7, 0.24, 0.32]] },
      aster: { colors: [[0.24, 0.4, 0.16], [0.31, 0.48, 0.2], [0.19, 0.33, 0.13]], flower: [0.66, 0.57, 0.86] },
      asterGreen: { colors: [[0.24, 0.42, 0.16], [0.33, 0.51, 0.2], [0.19, 0.34, 0.13]] },
      evergreen: { colors: [[0.29, 0.45, 0.17], [0.38, 0.55, 0.21], [0.47, 0.63, 0.27], [0.22, 0.36, 0.13]] },
      juniper: { colors: [[0.2, 0.36, 0.14], [0.28, 0.46, 0.19], [0.36, 0.53, 0.24]] },
      brownMound: { colors: [[0.45, 0.32, 0.23], [0.54, 0.39, 0.27], [0.37, 0.26, 0.2], [0.42, 0.4, 0.24]] },
      russetMound: { colors: [[0.52, 0.29, 0.18], [0.58, 0.37, 0.21], [0.43, 0.28, 0.17], [0.42, 0.44, 0.19], [0.56, 0.2, 0.18]] },
      abelia: { colors: [[0.46, 0.5, 0.24], [0.8, 0.76, 0.56], [0.72, 0.68, 0.42], [0.84, 0.5, 0.18]] },
      heather: { colors: [[0.44, 0.27, 0.27], [0.52, 0.34, 0.32], [0.4, 0.36, 0.24]] },
      hydrangea: { colors: [[0.44, 0.11, 0.17], [0.54, 0.13, 0.2], [0.7, 0.12, 0.22], [0.5, 0.2, 0.24]] },
    },
    grasses: {
      switchgrass: { blades: 19, width: 0.015, lean: 0.2, minHeight: 0.5, root: [0.44, 0.34, 0.18], colors: [[0.78, 0.6, 0.33], [0.7, 0.52, 0.28], [0.84, 0.69, 0.42]], plumes: 7, plume: [0.72, 0.56, 0.38] },
      aromatic: { blades: 18, width: 0.012, lean: 0.3, minHeight: 0.55, root: [0.34, 0.3, 0.2], colors: [[0.5, 0.46, 0.32], [0.42, 0.42, 0.28], [0.58, 0.5, 0.36]], plumes: 8, plume: [0.52, 0.46, 0.4] },
      rosemary: { blades: 44, width: 0.014, lean: 0.34, minHeight: 0.55, root: [0.12, 0.2, 0.1], colors: [[0.24, 0.4, 0.2], [0.32, 0.48, 0.25], [0.19, 0.33, 0.16]] },
      sedgeLawn: { blades: 9, width: 0.018, lean: 0.95, minHeight: 0.6, root: [0.28, 0.34, 0.1], colors: [[0.62, 0.64, 0.22], [0.54, 0.6, 0.2], [0.7, 0.68, 0.28], [0.44, 0.55, 0.18]] },
      sedge: { blades: 13, width: 0.011, lean: 0.85, minHeight: 0.5, root: [0.36, 0.36, 0.15], colors: [[0.58, 0.6, 0.28], [0.68, 0.64, 0.34], [0.46, 0.54, 0.22]] },
      tanTuft: { blades: 14, width: 0.019, lean: 0.8, minHeight: 0.5, root: [0.36, 0.25, 0.13], colors: [[0.68, 0.52, 0.31], [0.6, 0.44, 0.25], [0.75, 0.61, 0.38], [0.55, 0.52, 0.27]] },
      liriope: { blades: 11, width: 0.023, lean: 0.75, minHeight: 0.6, root: [0.14, 0.24, 0.09], colors: [[0.28, 0.46, 0.18], [0.36, 0.54, 0.23], [0.22, 0.38, 0.15]] },
    },
    fern: { fronds: 7, pairs: 6, width: 0.085, outline: [[0, 0], [0.12, 0.85], [0.8, 1], [1, 0]], // leaflet: along the frond, out from it
      colors: [[0.36, 0.54, 0.19], [0.45, 0.62, 0.23], [0.28, 0.45, 0.15], [0.56, 0.62, 0.24]] },
    twigShrub: { stems: 16, forks: 3, r: 0.007, colors: [[0.5, 0.38, 0.32], [0.6, 0.5, 0.42], [0.44, 0.32, 0.28]] },
    sprout: { leaves: 8, size: 0.2, stem: [0.46, 0.36, 0.26], color: [0.72, 0.9, 0.16], dead: [0.86, 0.38, 0.18] },
    // Low leafy carpets, one cluster of leaves per spot.
    cover: {
      groundcover: { leaves: 8, size: 0.165, wide: 0.7, spread: 0.2, height: 0.24, colors: [[0.16, 0.33, 0.14], [0.22, 0.42, 0.18], [0.3, 0.5, 0.23], [0.13, 0.27, 0.12]] },
      cranesbill: { leaves: 7, size: 0.12, wide: 0.9, spread: 0.17, height: 0.13, colors: [[0.34, 0.5, 0.18], [0.44, 0.56, 0.22], [0.27, 0.4, 0.15], [0.52, 0.32, 0.18], [0.56, 0.2, 0.16]] },
    },
    // Spot spacing on a jittered grid (density on a patch divides it), and default clump size.
    patches: {
      switchgrass: { step: 0.46, scatter: 0.7, height: 1.05, radius: 0.36 }, aromatic: { step: 0.5, scatter: 0.7, height: 0.85, radius: 0.36 },
      rosemary: { step: 0.4, scatter: 0.6, height: 0.7, radius: 0.3 }, sedgeLawn: { step: 0.25, scatter: 0.9, height: 0.24, radius: 0.26 },
      sedge: { step: 0.7, scatter: 0.9, height: 0.27, radius: 0.16 }, tanTuft: { step: 0.47, scatter: 0.25, height: 0.27, radius: 0.18 },
      liriope: { step: 0.4, scatter: 0.6, height: 0.36, radius: 0.24 }, groundcover: { step: 0.27, scatter: 0.9 }, cranesbill: { step: 0.27, scatter: 0.9 },
      straw: { step: 0.11, scatter: 1 }, mulch: { step: 0.345, scatter: 1 }, leaves: { step: 0.335, scatter: 1 }, paleLeaves: { step: 0.25, scatter: 1 },
    },
    // Straw: pine needle bundles in combed swirls. Mulch: short brown straw and bark flecks. width is half the sliver.
    litter: {
      straw: { length: 0.27, width: 0.009, lift: 0, pile: 0.09, tilt: 0.5, cross: 1.7, mat: { cell: 0.3, rise: 0.04, colors: [[0.52, 0.29, 0.17], [0.56, 0.32, 0.185], [0.48, 0.26, 0.15]] }, colors: [[0.62, 0.35, 0.19], [0.72, 0.44, 0.25], [0.5, 0.26, 0.14], [0.8, 0.54, 0.33], [0.4, 0.2, 0.11]] },
      mulch: { length: 0.15, width: 0.012, lift: 0, pile: 0.025, tilt: 0.3, cross: 3, mat: { cell: 0.5, rise: 0.015, colors: [[0.42, 0.3, 0.21], [0.43, 0.31, 0.22], [0.41, 0.29, 0.2]] }, colors: [[0.47, 0.33, 0.23], [0.58, 0.43, 0.31], [0.34, 0.22, 0.15], [0.68, 0.54, 0.4], [0.27, 0.18, 0.13]] },
      leaf: 0.12, leaves: [[0.6, 0.4, 0.23], [0.5, 0.28, 0.15], [0.7, 0.51, 0.32], [0.4, 0.23, 0.15], [0.74, 0.42, 0.18], [0.56, 0.16, 0.14]],
      paleLeaf: 0.22, paleLeaves: [[0.84, 0.76, 0.75], [0.74, 0.64, 0.64], [0.9, 0.85, 0.82], [0.6, 0.48, 0.44]],
    },
  },
  trees: {
    // Surveyed and lidar trees are dropped inside these boxes (building grid frame) and replaced by the planted list.
    // Stevenson courtyard: the survey puts trees on the brick and hides the lower court.
    // Garland Hall (the three 6.6 boxes): the 2025 rock garden, plaza and terrace replaced everything the older survey has there.
    clearings: [
      // The Rec Center half court: the lidar read its hoop as a 3.2 m tree (shared/basketballHoops.ts).
      { grid: 6.1, u: [-1012.5, -1008.5], w: [-488, -484.5] },
      // Homewood Suites: the lidar read the walls as rows of 19 m trees. The street and court trees are planted below from the 2026 aerial.
      { grid: 58, u: [-389.5, -299], w: [-233.5, -154.5] },
      // Centennial Sportsplex: the lidar read a flagpole, the gable of the south-east hall and the boxes on the south wall as trees.
      { grid: 76.9, u: [-490, -488], w: [-354.4, -352.2] }, { grid: 76.9, u: [-475, -472.6], w: [-331.5, -317.5] }, { grid: 76.9, u: [-556, -550.6], w: [-297, -291] }, { grid: 76.9, u: [-527, -524.6], w: [-293.4, -291] },
      // Infinity apartments: the lidar read the walls and the 25th Avenue wires as rows of trees. Street trees are planted below.
      { grid: 58.6, u: [-478.5, -386.5], w: [-399, -335.2] }, { grid: 58.6, u: [-478.5, -475], w: [-335.2, -312] }, { grid: 58.6, u: [-424.5, -422], w: [-355.2, -314] },
      // 25th Avenue office tower: the lidar read the parking podium and the tower walls as rows of trees. Replanted below.
      { grid: 58.7, u: [-431.5, -386.8], w: [-355.8, -271] }, { grid: 58.7, u: [-478.5, -431], w: [-315.5, -270.5] },
      { grid: 6.1, u: [-936, -906], w: [-602, -588.4] }, // nothing in front of the track jumbotron
      { grid: 6.1, u: [-988, -972], w: [-572, -556] }, // the lidar read the throwing cage's net as a tree
      // Stevenson: the walk between Chemistry and Mathematics and on past the round building stays open (IMG_5732, IMG_5734).
      { grid: 5.5, u: [-332, -319.5], w: [113, 153.5] }, { grid: 5.5, u: [-326.6, -320.8], w: [76, 113] }, { grid: 5.5, u: [-372.5, -360.3], w: [116, 137] },
      // Stevenson: map shrubs and surveyed spindles on the brick before the Lecture Hall. Its beds are planted by hand (IMG_5732).
      { grid: 5.5, u: [-356, -333], w: [100, 121] },
      // Hawkins Field, the Jess Neely greenway and the tennis courts as rebuilt: 2022 lidar and survey trees that stood on the old stands,
      // the outfield lot, the drive and the old courts (Earth, October 2025). The greenway beds are planted in shared/fitHawkinsField.ts.
      { grid: 7, u: [-632, -508], w: [-412, -267] }, { grid: 7, u: [-515, -500], w: [-396, -310] }, { grid: 7, u: [-622, -590], w: [-442, -412] },
      { grid: 7, u: [-652, -632], w: [-428, -266] }, { grid: 7, u: [-733, -656], w: [-366, -268] },
      // Bookstore and 2525 West End: lidar read the tower's edges, the arcade's eyebrow, the restaurant and its umbrellas as trees, and the
      // young trees by 25th Avenue several times over. The real ones there are planted in shared/fitBookstore.ts.
      { grid: 58.7, u: [-625, -512], w: [-113, -100] }, { grid: 58.7, u: [-511.5, -508.6], w: [-114, -78] }, { grid: 58.7, u: [-556, -515.6], w: [-75, -70.5] },
      { grid: 58.7, u: [-648, -619], w: [-104, -65] }, { grid: 58.7, u: [-622, -554], w: [-66, -61.5] },
      // Benton Chapel steps and forecourt, the walk to Central Library, its round plaza and the bronze tree the lidar read as a maple.
      { grid: 5.4, u: [-214.4, -201.6], w: [208.2, 223.2] }, { grid: 5.4, u: [-246, -213.5], w: [210, 217.4] },
      { grid: 5.4, u: [-259, -243.6], w: [203.4, 229] }, { grid: 5.4, u: [-257, -248], w: [187.6, 199] },
      // Power House cluster: the lidar read stacks, pipes and switchgear as trees. The street trees outside the fence stay.
      { grid: 60, u: [-258, -179.4], w: [164, 231.2] }, { grid: 60, u: [-291, -253], w: [212, 266.4] },
      { grid: 60, u: [-287.6, -276], w: [178, 183] }, { grid: 60, u: [-277.4, -275], w: [170, 172] },
      // FirstBank Stadium: a lidar tree between the south uprights.
      { grid: 9.2, u: [-604, -599], w: [-472, -466] },
      // Surveyed conifers under a roof or on a step of a fitted building.
      { grid: 0, u: [-1055.0, -1053.0], w: [-286.1, -284.1] }, { grid: 0, u: [-1035.5, -1033.5], w: [-283.1, -281.1] }, { grid: 0, u: [-866.9, -864.9], w: [543.5, 545.5] }, { grid: 0, u: [-1095.5, -1093.5], w: [-56.9, -54.9] }, { grid: 0, u: [-913.5, -911.5], w: [-6.5, -4.5] }, { grid: 0, u: [-1008.3, -1006.3], w: [-244.4, -242.4] }, { grid: 0, u: [-1007.3, -1005.3], w: [-252.3, -250.3] },
      // Warren's two terraces and glazed gallery. Replace returns on roofs and paving.
      { grid: 58.7, u: [161.2,205.5], w: [-92,-43.8] },
      { grid: 6.6, u: [-135, -123.6], w: [101.6, 111.6] }, // "Condition of Man" and its bed: a lidar tree on the walk, and a survey redbud drawn as a shade tree (replanted below)
      { grid: 60.4, u: [-460, -447], w: [-46, -29] }, // KKG stair and garden
      { grid: 60.2, u: [-316, -300], w: [122, 133] }, // Kappa Sigma veranda
      // NPHC chapter markers and western stair landing.
      { grid: 58.9, u: [-360, -351], w: [20, 44] },
      { grid: 58.9, u: [-381, -377], w: [5, 10] },
      // Remove GIS tree returns in the masonry and shrubs on the court walk.
      { grid: 58.9, u: [-342, -316.9], w: [-75, -58.1] },
      // Narrow walks between the townhouse returns and the south court.
      { grid: 6.5, u: [-986, -974], w: [531, 585] },
      { grid: 6.5, u: [-931, -924], w: [542, 563] },
      { grid: 6.5, u: [-924, -914], w: [572, 594] },
      { grid: 6.5, u: [-946, -907], w: [554, 564] },
      // Townhouse balconies, pool terrace and the parking court (IMG_5990).
      { grid: 6.5, u: [-940, -913], w: [513, 545] },
      { grid: 6.5, u: [-974, -937], w: [534, 541] },
      { grid: 6.5, u: [-978, -921], w: [570, 586] },
      { grid: 6.5, u: [-971, -951], w: [543, 557] },
      { grid: 6.5, u: [-999, -981], w: [555, 565] },
      // Village apartments: keep the cross walk, pergola and parking aisle open.
      { grid: 7.1, u: [-923, -919.8], w: [407, 506] },
      { grid: 7.1, u: [-935, -929], w: [443, 456] },
      { grid: 7.1, u: [-982, -892], w: [505, 522] },
      { grid: 7.1, u: [-929, -923], w: [436, 448] },
      { grid: 7.1, u: [-896, -889], w: [406, 504] },
      { grid: 7.1, u: [-919.8, -915], w: [417, 437] },
      { grid: 7.1, u: [-927, -916], w: [473, 495] },
      { grid: 7.1, u: [-874, -861.5], w: [302, 345] },
      { grid: 7.1, u: [-882, -875], w: [341, 377] },
      { grid: 26.75, u: [-703.6, -677.2], w: [621, 637.5] },
      // Village commercial: keep the bridge deck, service apron, drive and raised terrace clear.
      { grid: 7.1, u: [-980, -902], w: [337.8, 358] },
      { grid: 7.1, u: [-998, -980], w: [336, 382] },
      { grid: 7.1, u: [-985, -882], w: [374, 386] },
      { grid: 7.1, u: [-882, -866], w: [373, 377.3] },
      // Phi Psi: open lawn at the glass front, rear service strip and patio edge.
      { grid: 58.9, u: [-361, -343], w: [-14.2, -9.5] },
      { grid: 58.9, u: [-340, -321], w: [-17.1, -15.6] },
      { grid: 58.9, u: [-355, -307], w: [-43.3, -38.8] },
      { grid: 58.9, u: [-330, -328], w: [-35, -33.5] },
      { grid: 58.9, u: [-310, -308], w: [-17.4, -16] },
      { grid: 58.9, u: [-361, -359], w: [-30, -28] },
      // Keep the tree at the planted edge of the west steps instead of in the brick approach.
      { grid: 58.8, u: [-186.6, -185.4], w: [116.7, 118] },
      // Lidar peaks on the Sarratt court steps, the north landing and the planter by the theatre.
      { grid: 58.8, u: [-183.3, -182], w: [118.8, 120] }, { grid: 58.8, u: [-179.7, -178.5], w: [95, 96.2] }, { grid: 58.8, u: [-200.8, -194.2], w: [131.6, 133.3] },
      // The stair is flanked by trees. Keep trunks off the north and east landings.
      { grid: 58.8, u: [-102, -97.5], w: [109, 118] },
      // West steps and their five-sided planter.
      { grid: 58.8, u: [-135, -127.8], w: [101, 109] },
      // Rand yard, 2026 aerial and December photos. Lidar peaks on the open lawn and plaza, where no trunk stands.
      { grid: 58.8, u: [-119.8, -118.8], w: [62.5, 63.5] }, { grid: 58.8, u: [-111.6, -110.6], w: [63.6, 64.6] },
      { grid: 58.8, u: [-103.7, -102.7], w: [73.3, 74.3] },
      // Second lidar peaks of the surveyed trees across the Neely path and east of the walkway.
      { grid: 58.8, u: [-95, -93.8], w: [89.2, 90.2] }, { grid: 58.8, u: [-95, -93.8], w: [102.6, 103.6] },
      { grid: 58.8, u: [-95.2, -94.2], w: [152.3, 153.3] }, { grid: 58.8, u: [-90, -89], w: [154.2, 155.2] },
      // Survey entries that have gone or stand elsewhere: the magnolia over the boardwalk, the maple in the raised bed,
      // the maple on the Sarratt brick, the holly in the long strip, and the pair in the ivy bed.
      { grid: 58.8, u: [-118.2, -117], w: [82.5, 83.7] }, { grid: 58.8, u: [-106.6, -105.4], w: [95.8, 97] },
      { grid: 58.8, u: [-149.5, -148.3], w: [95.5, 96.7] }, { grid: 58.8, u: [-100.2, -99], w: [105.4, 106.6] },
      { grid: 58.8, u: [-102.4, -100.6], w: [176.5, 178] },
      // Zerfoss lawn: a lidar tree sat on the sculpture.
      { grid: 6.4, u: [-466, -456], w: [85, 94] },
      // Two surveyed fringetrees fell on the diagonal walk in the game map.
      { grid: 59, u: [45.7, 46.2], w: [-10.7, -10.2] },
      { grid: 59, u: [49.3, 49.8], w: [-13.8, -13.3] },
      // Clock tower and buttresses misidentified as tree peaks. Keep the surveyed
      // shade trees outside these walls and the oak on the Old Gym lawn (5633).
      { grid: 59, u: [13.4, 19.8], w: [6.4, 23.9] },
      { grid: 59, u: [-6, -4.3], w: [-27, -15] },
      { grid: 59, u: [-6, -4.3], w: [8, 14] },
      { grid: 59, u: [26, 31], w: [-34, -28] },
      { grid: 58.9, u: [-44, -42], w: [-43, -41] },
      // IMG_5642-44: clear the service enclosure and spurious crowns on the paved court.
      { grid: 59, u: [-47, -40], w: [13.8, 18.8] },
      { grid: 59, u: [-30, -23], w: [-16, 8] },
      // Lambda Chi Alpha: keep the walk and south service court open.
      { grid: 59.1, u: [-297.2, -296.2], w: [75, 76.2] },
      { grid: 59.1, u: [-293.4, -292.2], w: [79, 80.2] },
      { grid: 59.1, u: [-288.4, -287.2], w: [84.3, 85.5] },
      // Kappa Delta: entrance walk, courtyard seating and stair landings.
      { grid: 58.9, u: [-320.2, -319.1], w: [49, 50.2] },
      { grid: 58.9, u: [-346.4, -345.2], w: [50.2, 51.4] },
      { grid: 58.9, u: [-349.5, -348.5], w: [53.6, 54.6] },
      { grid: 58.9, u: [-341, -340], w: [59.9, 60.9] },
      { grid: 58.9, u: [-347.4, -346.4], w: [43.3, 44.3] },
      { grid: 58.9, u: [-336.7, -335.7], w: [59.8, 60.8] },
      { grid: 58.9, u: [-323.2, -322.2], w: [56.4, 57.4] },
      // St. Augustine: keep the stair landing and glazed nave clear.
      { grid: 59.2, u: [-286, -285], w: [7.6, 8.6] },
      { grid: 59.2, u: [-284, -283], w: [19.3, 20.3] },
      { grid: 59.2, u: [-253, -249.5], w: [0, 1.8] },
      { grid: 59.2, u: [-242, -241], w: [-0.2, 0.6] },
      { grid: 59.2, u: [-276.3, -275.3], w: [5.6, 6.6] },
      { grid: 59.2, u: [-279.6, -278.6], w: [25, 26] },
      // Tri Delta: open sightline across the bank and clear the rear patio approach.
      { grid: 59, u: [-294.1, -293.1], w: [-12.8, -11.6] },
      { grid: 59, u: [-259.5, -257.5], w: [-20.4, -19.2] },
      { grid: 59, u: [-263, -262], w: [-13.6, -12.6] },
      // The lidar peak beside the surveyed EBI ginkgo is part of the same crown.
      { grid: 59, u: [2, 5], w: [-53, -50] },
      // Featheringill patios and the narrow walk along Jacobs Hall.
      { grid: 5.9, u: [-414.6, -408], w: [2, 23.5] },
      { grid: 5.9, u: [-411.65, -408], w: [-18.1, 2] },
      { grid: 5.9, u: [-348.9, -345.1], w: [30.55, 34] },
      { grid: 5.9, u: [-367.3, -365.3], w: [4, 19] },
      { grid: 5.9, u: [-367.3, -359], w: [12, 36.4] },
      { grid: 5.9, u: [-359, -320], w: [33.8, 36.4] },
      { grid: 5.5, u: [-392, -300], w: [153, 190] }, { grid: 5.5, u: [-446, -392], w: [108, 156] }, { grid: 6.2, u: [-334, -295], w: [262, 299] }, { grid: 6.2, u: [-367.5, -326], w: [212, 246] }, { grid: 6.2, u: [-368, -357], w: [246, 296] }, { grid: 5.5, u: [-314, -291], w: [105, 200] }, { grid: 5.5, u: [-360, -336], w: [206, 215] }, { grid: 5.5, u: [-366, -338], w: [83, 112] }, { grid: 96.5, u: [238, 266.5], w: [66, 94] }, { grid: 96.5, u: [270, 292], w: [131, 156] }, { grid: 6.6, u: [-208, -134], w: [142, 167] }, { grid: 6.6, u: [-150, -137], w: [141, 142] }, { grid: 6.6, u: [-206, -196], w: [137, 142] }, { grid: 9.2, u: [-492, -415], w: [-536, -424] }, { grid: 9.2, u: [-665, -478], w: [-552, -402] }, { grid: 9.2, u: [-575, -528], w: [-385, -358] }, { grid: 60.7, u: [-575, -534], w: [200, 224] }, { grid: 60.7, u: [-506, -497], w: [135, 166] }, { grid: 5.6, u: [-281, -270], w: [215, 224] }, { grid: 59, u: [-88.5, -81.5], w: [54.0, 77.5] }] as readonly { grid: number; u: readonly [number, number]; w: readonly [number, number] }[],
    // Hand placed trees and bushes, all on green: grid, u, w, height m, crown radius m.
    planted: [
      // Stevenson east court (IMG_5733): tall pines in the south bed, and behind the library railing a big dark evergreen and a
      // lighter one. Hyper omits conifers, so use high flat crowns on long bare trunks for the pines.
      [5.5, -379.5, 162.5, 14, 1.8, "Cornus"],
      [5.5, -355.7, 164.4, 8.7, 1.9, "Ilex"], [5.5, -355.9, 171.6, 8, 1.75, "Ilex"],
      [5.5, -374.9, 173.1, 11, 1.6, "Quercus"], [5.5, -374.9, 168.25, 15, 2, "Cornus"], [5.5, -372.1, 163.5, 16, 2.1, "Cornus"],
      [5.5, -372.6, 160.9, 12, 1.7, "Cornus"],
      // Centennial Sportsplex: hollies and small trees along the brick front (Street View N, 2026 aerial).
      [76.9, -527.6, -356.6, 6.4, 2.1, "Ilex"], [76.9, -531.4, -356.6, 6.8, 2.2, "Ilex"], [76.9, -535.2, -356.7, 6.2, 2, "Ilex"], [76.9, -547.6, -356.4, 5.4, 2], [76.9, -560.4, -356.4, 5.2, 2],
      [76.9, -576.2, -356.5, 5.8, 1.9, "Ilex"], [76.9, -580, -356.4, 6.2, 2, "Ilex"], [76.9, -583.8, -356.4, 6.2, 2, "Ilex"], [76.9, -589, -355, 5.6, 1.9, "Ilex"], [76.9, -511.5, -361, 4.2, 1],
      // Low evergreens in the same bed, by the last bench and the handrail.
      [5.5, -370.5, 169.2, 1.1, 0.75, "Ilex"], [5.5, -365.9, 158.5, 1.2, 0.35, "Ilex"], [5.5, -373.6, 165.4, 0.9, 0.6, "Ilex"],
      // The dawn redwoods in the chapel lawn, rust colored in autumn (photo from the walk, 2026-12). RustRedwood keeps them rust all year.
      [5.4, -218, 194.4, 22, 3.6, "RustRedwood"], [5.4, -218.2, 199.6, 22.3, 3.7, "RustRedwood"], [5.4, -217, 204, 20.5, 3.5, "RustRedwood"],
      [59, -236.5, 65.5, 6, 1.35], // 2304B terrace approach
      // Bookstore: the tree at the end of the cafe patio and the two young ones in the 25th Avenue hedge (Earth, October 2025).
      [58.7, -518.4, -109, 6.2, 2.2], [58.7, -510.1, -94, 6, 1.9], [58.7, -510.2, -80.4, 5.8, 1.9],
      // KA lawn, rear walk and two trees inside the iron fence (5901–03, 5917–20).
      [59.4, -306, 13.9, 14, 3.2], [59.4, -312.7, 10.45, 11.4, 3.64],
      [59.4, -334.6, 9.6, 10.6, 2.41], [59.4, -345.4, 31.28, 12.2, 2.51],
      [59.4, -336, 35.54, 12.7, 2.65], [59.4, -310.5, 33.8, 11, 2.65],
      // Lambda street tree (5827) and Kappa Delta lawn beside the ramp (5912-13).
      [59.1, -290, 65.4, 6.3, 1.65], [58.9, -318.7, 39.83, 14.8, 3.65],
      [58.9, -320.4, 36.6, 8.6, 1.9], [58.9, -320, 56.8, 6.5, 1.65],
      // Theta terrace, south walk, rear magnolias and lawn saplings (5847-55).
      [58.8, -285, 44.7, 10, 2.6], [58.8, -287, 33, 8, 2.1],
      [58.8, -282, 30.7, 7.4, 2.1, "Magnolia"], [58.8, -282, 49.6, 7, 1.65],
      [58.8, -276, 51.5, 6.2, 1.55], [58.8, -271, 51.6, 5.7, 1.5],
      [58.8, -260, 51.7, 7, 1.9, "Magnolia"], [58.8, -256.5, 48.3, 7, 1.9, "Magnolia"],
      [58.8, -256.6, 44.9, 6, 1.6, "Magnolia"], [58.8, -252.1, 30.4, 6.5, 1.8, "Magnolia"],
      [58.8, -247, 39, 5, 1.1], [58.8, -241, 35.2, 5.4, 1.15], [58.8, -241, 42, 5, 1.1],
      // Magnolia trunks inside the boardwalk bends (0610, 0614, 0618, 0663). The aerial shows one evergreen canopy.
      [58.8, -128.1, 95, 17, 5.2, "Magnolia"], [58.8, -127, 96.6, 15, 4.6, "Magnolia"], [58.8, -117.2, 89, 15, 4.1, "Magnolia"],
      // The old tree that grows through the upper deck (0610, 0614, 0662, 0664).
      [58.8, -113.3, 100.4, 13.2, 5, "Acer"],
      // Sapling where the boardwalk meets the lawn (0665).
      [58.8, -117.4, 82.6, 5, 1.2, "Cercis"],
      // Evergreen for the pine leaning over the post office planter (0632, 0633).
      [58.8, -138.8, 195.75, 6.5, 1.9, "Magnolia"],
      // Shade tree in the round bed on the Sarratt brick (0658).
      [58.8, -147, 101, 14, 4.3, "Acer"],
      // Evergreen in the planter beside the east stair (0615, 0620).
      [58.8, -100, 110.5, 2.2, 1.1, "Ilex"],
      // Magnolia in the planter at the end of the lobby steps (0625), crape myrtle in the ivy bed (0626).
      [58.8, -100.3, 173.25, 5, 1.6, "Magnolia"], [58.8, -101.2, 178.1, 5.2, 1.5, "Lagerstroemia"],
      // Keep the surveyed shade tree just outside Featheringill's south seating wall.
      [5.9, -415.25, 16.31, 14.4, 5.1],
      // Evergreens in three corners of the library court (IMG_5734).
      [5.5, -340.6, 163.6, 8, 1.9, "Ilex"], [5.5, -341, 176.6, 9, 2, "Ilex"],
      // Hedge between the lawn and the underpass, north of the path (IMG_5734).
      ...Array.from({ length: 16 }, (_, i): [number, number, number, number, number, string] => [5.5, -348.2 + (i >> 1) * 1.05, i % 2 ? 178.9 : 177.6, 1.2 + (i % 3) * 0.15, 0.95, "Ilex"]),
      // Crape myrtles in the ivy strip along Chemistry, the trees by the Mathematics walk.
      [5.5, -343.4, 159.4, 5.5, 1.7, "Lagerstroemia"], [5.5, -335.4, 160, 4.5, 1.6, "Lagerstroemia"], [5.5, -331.2, 160.3, 4, 1.4],
      [5.5, -327.2, 149, 1.7, 1.3], [5.5, -321, 144.4, 6, 1.5, "Betula"], [5.5, -327, 133, 7.5, 2.2],
      // Low junipers along the long plaza wall, and the hemlock by the slab in the pocket court (IMG_5732).
      ...Array.from({ length: 30 }, (_, i): [number, number, number, number, number, string] => { const b = ((-8 + (i >> 1) * 4.3 + (i % 2) * 2) * Math.PI) / 180, r = 11.5 + (i % 2) * 1.15; return [5.5, -352 + r * Math.cos(b), 98 + r * Math.sin(b), 0.42 + (i % 3) * 0.07, 0.68, "Ilex"]; }),
      [5.5, -370.1, 120.3, 8.4, 1.9, "Ilex"],
      // Island trees in the Jim Ayers Tower drop-off (VUMC view).
      [6.5, -753.4, 268, 5, 1.6], [6.5, -753, 271.5, 5.4, 1.7], [6.5, -753.2, 275, 5, 1.6],
      // Pine and magnolia on the west side of the round building (IMG_5732).
      [5.5, -315.5, 80.5, 12, 2.8, "Pinus"], [5.5, -320, 83.5, 5.5, 1.6, "Magnolia"],
      // Bushes along the lower lawn edges and the underpass planters.
      [5.5, -367.5, 200.5, 1.5, 0.9], [5.5, -364, 201.5, 1.5, 0.9], [5.5, -336.5, 200, 1.5, 0.9],
      // The two broad trees in the rear service yard.
      [5.5, -401.5, 132.5, 12, 4.5], [5.5, -433, 116, 13, 4.8],
      // Shrubs along the covered walk and the back wall of the nursing lawn.
      ...[225, 228, 231.5, 235, 238.5].map((w): [number, number, number, number, number] => [6.2, -356, w, 1.4, 0.9]),
      ...[-353, -350, -345, -341.5, -338, -333, -330].map((u): [number, number, number, number, number] => [6.2, u, 241, 1.3, 0.9]),
      // Young tree in the rock bed, and trees below the retaining wall (user street views).
      [5.5, -295, 115.2, 5, 1.4], [5.5, -295, 164, 6, 2], [5.5, -295, 190, 6.5, 2.2], [5.5, -306, 202, 9, 2.8],
      // Shade trees standing on the round brick plaza, and the ivy and small trees behind its long wall.
      [5.5, -352, 99, 15, 5], [5.5, -357, 105, 13, 4, "Magnolia"],
      [5.5, -352, 83.5, 13, 3.5], [5.5, -362, 87, 11, 3], [5.5, -343, 85, 10, 3],
      ...Array.from({ length: 22 }, (_, i): [number, number, number, number, number] => { const b = ((170 + i * 6.5) * Math.PI) / 180, r = 11.9 + (i % 2) * 1.4; return [5.5, -352 + r * Math.cos(b), 98 + r * Math.sin(b), 0.6 + (i % 3) * 0.2, 1.1]; }),
      // Low planting between the NMR drum and its garden fence.
      ...[-60, -40, -20, 0, 20, 45, 230, 250, 270, 290].map((b, i): [number, number, number, number, number] => [5.5, -309.8 + (13 + (i % 2)) * Math.cos((b * Math.PI) / 180), 95.6 + (13 + (i % 2)) * Math.sin((b * Math.PI) / 180), 0.8 + (i % 3) * 0.2, 1]),
      // Shrubs in the fenced garden west of the Mathematics entry.
      ...([[-302.5, 122], [-300, 125.5], [-302.5, 127], [-298, 122.5]] as const).map(([u, w], i): [number, number, number, number, number] => [5.5, u, w, 1.1 + (i % 3) * 0.4, 0.9]),
      // Garland Hall: the rock garden, plaza and terrace planting is Massing.plants (shared/garlandGarden/plants.ts).
      // Owen court (u5, u6): small multi stem trees in the grass ring and low liriope clumps, inside the clearing above.
      [96.5, 261.2, 73.1, 7.5, 2.3], [96.5, 262.9, 79.7, 7, 2.2], [96.5, 260.6, 87.0, 7.8, 2.3], [96.5, 253.7, 90.5, 7.2, 2.2], [96.5, 243.8, 85.9, 7.6, 2.3], [96.5, 242.0, 79.0, 7, 2.1],
      [96.5, 261.2, 76.1, 1.2, 0.8], [96.5, 256.9, 87.5, 1.2, 0.8], [96.5, 250.4, 89.0, 1.2, 0.8], [96.5, 243.5, 81.7, 1.2, 0.8],
      // Owen south forecourt (u7): one large tree in the oval mulch bed (the clearing above thins the stand hiding the south face), shrubs in the planter strips.
      [96.5, 283, 144, 18.5, 6],
      ...[289, 292, 295, 298, 301, 304].flatMap((u, i): [number, number, number, number, number][] => [[96.5, u, 126.75, 0.9 + (i % 2) * 0.3, 0.7], [96.5, u + 1.5, 128.55, 0.8 + (i % 3) * 0.2, 0.7]]),
      // Estimated from the screen corner, canopy bed and arch spacing. Preserve the
      // surveyed EBI ginkgo, small oaks, and the IMG_5640 magnolia west of Alumni.
      // Low, dark evergreen plantings flanking the east stair in IMG_5641.
      [59, -60.65, 26, 1.08, .77, "Ilex"], [59, -53.89, 26, 1.08, .77, "Ilex"],
      [59, -40.6, 18.6, 3.5, 1.4, "Amelanchier"],
      [59, -25, -13.8, 8.8, 2.3, "Quercus"],
      // 5624: a single larger centre tree between the two end trees.
      [58.9, -45.5, -39, 4.7, 1.7, "Quercus"],
      // 5613: keep the two fringetrees on the garden side of the path edge.
      [59, 47, -9.2, 4.7, 1.6, "Chionanthus"], [59, 50.2, -12.8, 4.7, 1.6, "Chionanthus"],
      // 5615: young trees in the planting strip along the red east wing.
      [58.9, 29, -67, 4.7, 1.55, "Prunus"],
      [58.9, 29.1, -83.6, 4.8, 1.4, "Prunus"],
      // 5608 and 5616: planting either side of the canopy and at the north stair.
      [59, -26.9, -6, 1, .94, "Ilex"], [59, -27, 3.45, 1.12, .95, "Ilex"],
      [59, 26, -21.8, 14.2, 4.1, "Acer"],
      // 5638: evergreens behind the bronze.
      [59, -73.1, 23.7, .76, .61, "Ilex"], [59, -74.4, 23, .68, .58, "Ilex"],
      [59, -72.9, 25.4, .82, .63, "Ilex"],
      // Phi Psi: small deciduous trees beside the east gate and rear screen.
      [58.9, -303.9, -18.35, 5.6, 1.85], [58.9, -345.3, -34.5, 4.2, 1.1],
      [60.2, -321.23, 123.4, 6.4, 1.26], [60.2, -304, 97.3, 5.8, 1.22], // Kappa Sigma side walks
      [60.4, -457.86, -10.48, 8.6, 1.92], [60.4, -435.42, -12.46, 6.6, 1.44],
      [60.4, -438.6, -38.4, 5.4, 1.05], [60.4, -446.98, -38.6, 6.8, 1.21],
      // ADPi entry garden, IMG_6170 and IMG_6174.
      [58.4, -402.33, 107.71, 12.3, 1.79, "Acer"],
      [58.4, -404.65, 105.89, 6.4, 1.36, "Magnolia"],
      // Alpha Chi Omega lawn and east planting bed, IMG_6167 through IMG_6173.
      [58.9, -417.83, 117.07, 15.2, 3.05, "Acer"],
      [58.9, -413.92, 113.45, 7.9, 1.12, "Acer"],
      [58.9, -408.74, 111.92, 9.4, 1.79, "Magnolia"],
      [58.9, -425.91, 115.17, 13.9, 2.8, "Acer"],
      // Chi Omega lawn, IMG_6164 through IMG_6168.
      [59.3, -446.89, 114.96, 8.7, 1.65, "Acer"],
      [59.3, -429.33, 112.36, 16.4, 3.15, "Acer"],
      // Smaller trees on Rothschild's triangular lawn, clear of the east path.
      [58.9, -320.65, -65.9, 3.6, 1.05, "Amelanchier"],
      [58.9, -333.64, -65.1, 3.4, 1.12, "Amelanchier"],
      // Warren garden. Preserve the low canopy by the arch and frame the views of each lounge.
      [58.7,165.53,-45.51,6.3,2.5,"Cercis"], [58.7,170.22,-45.46,6.4,2.45,"Cornus"],
      [58.7,174.56,-45.49,6.2,2.5,"Cornus"], [58.7,168.1,-53.8,5.4,2.1,"Cercis"],
      [58.7,174.5,-57.73,5.2,2.1,"Cornus"], [58.7,179.59,-68.58,6.25,2.62,"Quercus"],
      [58.7,172.4,-81.68,5.35,2.01,"Cercis"], [58.7,182.79,-83.23,4.42,1.45,"Cornus"],
      [58.7,192.04,-77.68,5.86,2.52,"Ulmus"], [58.7,189.11,-83.48,4.3,1.46,"Cornus"],
      [58.7,202.48,-66.96,4.9,1.44,"Lagerstroemia"], [58.7,201.5,-60.05,5.36,1.81,"Cornus"],
      [58.7,192.46,-56.36,5.05,1.85,"Lagerstroemia"], [58.7,201.83,-51.68,4.86,1.73,"Cercis"],
      [6.6, -132, 111.9, 6.2, 2.1, "Cercis"], [6.6, -132.45, 112.25, 5.6, 1.9, "Cercis"], // forked redbud south-east of "Condition of Man",
      // Homewood Suites: West End, 24th Avenue and Elliston Place, then the crape myrtles and small trees round the motor court.
      [58, -312.5, -158.1, 6.5, 2], [58, -322.4, -156.3, 6.8, 2.1], [58, -333.3, -156.7, 6.5, 2], [58, -351.8, -156.6, 6.8, 2.1], [58, -362.8, -157.3, 6.2, 1.9], [58, -373.8, -157.3, 6, 1.9],
      [58, -301.2, -225, 6, 2], [58, -301.4, -195.5, 7, 2.6], [58, -301.4, -181.5, 7.2, 2.7], [58, -301.4, -167, 6.8, 2.6],
      [58, -325.2, -230.6, 5.5, 1.7], [58, -337.6, -228, 5.8, 1.7], [58, -348.5, -225, 5.7, 1.8], [58, -360.7, -222, 5.2, 1.8], [58, -372.3, -219.2, 5.5, 1.8],
      [58, -350.2, -164.9, 4.6, 1.5, "Lagerstroemia"], [58, -353.7, -164.9, 4.8, 1.6, "Lagerstroemia"], [58, -357, -164.7, 4.4, 1.5, "Lagerstroemia"], [58, -335.6, -164.2, 5.6, 2.3, "Lagerstroemia"], [58, -368.2, -162, 4.2, 1.6, "Lagerstroemia"],
      [58, -356.7, -190.3, 3.6, 1.2, "Lagerstroemia"], [58, -309, -228.8, 5.5, 1.8],
      // Infinity apartments: crape myrtles in the 25th Avenue pits and the Reidhurst grass strip (Street View 2025, 2026 aerial).
      ...[-385.1, -378.8, -373.1, -366.7, -360.4, -354.5, -348.4, -342.4].map((w) => [58.6, -476.8, w, 5.2, 1.7, "Lagerstroemia"] as const), ...[-389.6, -383.2, -377.4, -371.3, -364.9].map((w) => [58.6, -388.1, w, 6.4, 2, "Lagerstroemia"] as const),
      // 25th Avenue office tower: two small trees by the canopy, crape myrtles beside the garage drive on Reidhurst.
      [58.7, -392.2, -335.3, 4, 0.9], [58.7, -392.3, -331.1, 4.2, 1], [58.7, -391.6, -290, 6.2, 2.3, "Lagerstroemia"], [58.7, -391.9, -275.6, 6.4, 2.4, "Lagerstroemia"], [58.7, -392.4, -304, 3.6, 0.8],
    ] as readonly (readonly [number, number, number, number, number, string?])[],
    // Hand placed benches: grid, u, w, facing degrees. Owen south forecourt, east of the doors, facing the lawn (u2, u7).
    // The pair in the Kirkland garden faces back towards the main walk (IMG_5613).
    benches: [
      ...COURT_BENCHES,
      [59, 46, -17.6, 239], [59, 46, -14.9, 239], [96.5, 279.5, 126.3, 186.5], [96.5, 283, 126.3, 186.5], [96.5, 286.5, 126.3, 186.5], [59, -87.2, 59.5, 239], [59, -87.2, 70.8, 239], [59, -87.2, 74.2, 239],
      [60, -198.7, 274.6, 240]] as readonly (readonly [number, number, number, number])[],
    flat: true, billboard: true,
    inventory: { // GIS tree inventory merge (tools/build/inventory.ts), DBH in inches
      matchRadius: 5, duplicateRadius: 1, maxHeightRatio: 2,
      height: { base: 3, perInch: 0.55, max: 20 }, crown: { base: 1, perInch: 0.2, max: 5.4 },
    },
    // Every surveyed tree of the Storybook and Realistic styles is drawn as one of these. Hyper has its own models. shape: index into shapes below.
    // leaf: a style of clumps.atlas.styles, the plain oval when left out. green and autumn: crown colors, one of the autumn ones is picked by position. bark: trunk color.
    kinds: {
      maple: { genera: ["Acer"], shape: 0, leaf: "lobed", green: [0.22, 0.5, 0.17], autumn: [[0.68, 0.19, 0.1], [0.76, 0.38, 0.1]], bark: [0.38, 0.33, 0.28] },
      oak: { genera: ["Quercus", "Willow oak"], shape: 3, leaf: "oak", green: [0.2, 0.44, 0.15], autumn: [[0.56, 0.27, 0.12], [0.62, 0.38, 0.14]], bark: [0.33, 0.28, 0.24] },
      magnolia: { genera: ["Magnolia"], shape: 4, leaf: "long", green: [0.11, 0.33, 0.13], autumn: [], bark: [0.42, 0.39, 0.35] },
      holly: { genera: ["Ilex", "Rhododendron"], shape: 10, green: [0.1, 0.3, 0.14], autumn: [], bark: [0.45, 0.43, 0.39] },
      dogwood: { genera: ["Cornus", "Viburnum", "Chionanthus", "Halesia", "Styrax"], shape: 2, green: [0.25, 0.48, 0.21], autumn: [[0.55, 0.14, 0.15], [0.62, 0.24, 0.14]], bark: [0.4, 0.34, 0.29] },
      redbud: { genera: ["Cercis", "Cercidiphyllum"], shape: 2, leaf: "heart", green: [0.27, 0.53, 0.2], autumn: [[0.76, 0.66, 0.19]], bark: [0.29, 0.22, 0.19] },
      linden: { genera: ["Tilia", "Catalpa", "Morus", "Paulownia", "Asimina"], shape: 10, leaf: "heart", green: [0.21, 0.5, 0.2], autumn: [[0.75, 0.62, 0.18]], bark: [0.39, 0.34, 0.29] },
      crapeMyrtle: { genera: ["Lagerstroemia"], shape: 8, green: [0.26, 0.5, 0.2], autumn: [[0.8, 0.36, 0.12], [0.66, 0.19, 0.12]], bark: [0.68, 0.53, 0.41] }, // smooth peeling stems
      tulipTree: { genera: ["Liriodendron", "Populus"], shape: 1, leaf: "lobed", green: [0.28, 0.56, 0.19], autumn: [[0.82, 0.67, 0.16]], bark: [0.45, 0.4, 0.34] },
      cherry: { genera: ["Prunus", "Malus", "Crataegus", "Pyrus", "Amelanchier", "Syringa", "Ligustrum", "Lonicera", "Euonymus", "Frangula", "Ptelea", "Diospyros"], shape: 0, green: [0.25, 0.47, 0.17], autumn: [[0.76, 0.39, 0.14], [0.63, 0.2, 0.14]], bark: [0.34, 0.21, 0.18] },
      elm: { genera: ["Ulmus", "Zelkova", "Celtis"], shape: 8, green: [0.24, 0.5, 0.17], autumn: [[0.73, 0.61, 0.18]], bark: [0.42, 0.37, 0.32] },
      ginkgo: { genera: ["Ginkgo"], shape: 1, leaf: "fan", green: [0.36, 0.58, 0.2], autumn: [[0.86, 0.71, 0.12]], bark: [0.47, 0.42, 0.35] },
      birch: { genera: ["Betula"], shape: 9, green: [0.31, 0.56, 0.2], autumn: [[0.84, 0.69, 0.2]], bark: [0.86, 0.81, 0.73] },
      walnut: { genera: ["Fraxinus", "Juglans", "Carya", "Koelreuteria", "Ailanthus", "Gleditsia", "Cladrastis", "Pistacia", "Gymnocladus", "Sophora", "Robina", "Aesculus", "Salix"], shape: 3, leaf: "leaflet", green: [0.3, 0.54, 0.18], autumn: [[0.77, 0.6, 0.16]], bark: [0.37, 0.32, 0.27] },
      sycamore: { genera: ["Platanus"], shape: 3, leaf: "lobed", green: [0.31, 0.53, 0.2], autumn: [[0.63, 0.46, 0.2]], bark: [0.77, 0.74, 0.65] }, // white where the bark has peeled
      beech: { genera: ["Fagus", "Carpinus", "Caprinus", "Ostrya", "Parrotia", "Hamamelis", "Hamamalis", "Castanea", "Maclura"], shape: 0, green: [0.2, 0.46, 0.16], autumn: [[0.67, 0.42, 0.15]], bark: [0.52, 0.5, 0.46] },
      sweetgum: { genera: ["Liquidambar", "Nyssa", "Sassafras", "Cotinus"], shape: 10, leaf: "lobed", green: [0.21, 0.48, 0.16], autumn: [[0.55, 0.11, 0.15], [0.71, 0.27, 0.1]], bark: [0.4, 0.35, 0.3] },
      pine: { genera: ["Pinus"], shape: 7, leaf: "needle", green: [0.21, 0.42, 0.16], autumn: [], bark: [0.5, 0.31, 0.21] },
      redwood: { genera: ["Metasequoia", "Taxodium", "RustRedwood"], shape: 5, leaf: "spray", green: [0.28, 0.48, 0.18], autumn: [[0.62, 0.31, 0.12]], bark: [0.47, 0.3, 0.22] }, // the two conifers that turn and drop their needles
      cedar: { genera: ["Juniperus", "Thuja", "xCupressocyparis", "Cupressus", "Chamaecyparis", "Cryptomeria"], shape: 6, leaf: "spray", green: [0.17, 0.37, 0.17], autumn: [], bark: [0.42, 0.28, 0.21] },
      spruce: { genera: ["Picea", "Tsuga", "Abies", "Cedrus"], shape: 5, leaf: "needle", green: [0.16, 0.35, 0.22], autumn: [], bark: [0.36, 0.28, 0.23] },
    } as Readonly<Record<string, TreeKind>>,
    replantGap: 5, // m, a surveyed conifer this close to a hand planted tree is the same tree
    // Hyper's crown shape for a genus. 0 round, 1 column, 2 umbrella, 3 lumpy, 4 layered. Unlisted genera are picked by position.
    genusShape: { Acer: 0, Celtis: 0, Tilia: 0, Liriodendron: 1, Ginkgo: 1, Betula: 1, Carpinus: 1, RustRedwood: 1, Lagerstroemia: 2, Cornus: 2, Cercis: 2, Amelanchier: 2, Quercus: 3, Ulmus: 3, Platanus: 3, Magnolia: 4, Ilex: 4 } as Readonly<Record<string, number>>,
    evergreenGenera: ["Magnolia", "Ilex"] as readonly string[],
    genusAutumn: { Ginkgo: "yellow", RustRedwood: "orange" } as Readonly<Record<string, "yellow" | "gold" | "orange" | "red">>, // always in autumn color
    coniferGenera: ["Pinus", "Thuja", "Juniperus", "Picea", "Abies", "Cedrus", "Tsuga", "Cupressus", "Cryptomeria", "Metasequoia", "Taxodium", "Chamaecyparis"] as readonly string[],
    maxHeight: 29, // m, tallest point of any tree including crown and leaf clumps
    lawn: { margin: 0.6, maxMove: 12, step: 0.75 }, // build time: a trunk on paving moves up to maxMove to lawn, margin in from its edge
    settle: { edge: 0.25, gap: 0.45, maxMove: 8, wellMove: 1.5, step: 0.25, apart: 1.6 }, // build time (tools/build/settle.ts): a trunk or bench nearer than edge to a walk or road, or in a building or water, moves up to maxMove to ground gap clear of them. One surveyed on paving only moves wellMove. apart: least distance to the next trunk or bench
    sizeMul: 1.3, // scales every tree's height and crown radius from the OSM data
    crownWide: 1.35, crownTall: 1.2, // crown-only stretch on top of sizeMul: lobe width and half height (bottom edge fixed), trunks unchanged
    trunk: { bottom: 0.14, top: 0.07, limb: 0.055, lobeReach: 0.85 }, // unit-tree diameters: the trunk is thick and tapers, limbs start at its top
    // Wood shape (src/world/treeWood.ts), unit-tree space: the trunk starts sink below the ground and swells by flare (times its
    // diameter, fading over flareLen of its height) into a root foot. A bough joins its parent at most joinShare of the parent's thickness. The trunk leans by lean (share of crown radius) and bows by bow, limbs fork off
    // above forkLow of the trunk height and reach leafyReach or bareReach of a lobe's radius out, rising by limbLift, swinging by limbSwing and kinking by kink of their length.
    // tilt: each tree also tips up to this many radians on its own. leafyTwigs: twigs per branch on leafy trees, seen when the crown is thin.
    // Leaf cover of each deciduous tree is a half normal: minLeaf + (1 - minLeaf) * max(0, 1 - |z| * leafSpread) for a standard normal z, so
    // most trees are full, fewer and fewer are thinner, and none is bare. The shader drops the big inner clumps first and keeps the small
    // outer ones: innerWeight blends that order with a hash of leafCell sized patches (unit tree) so thinning stays patchy.
    wood: { sink: 0.04, flare: 1.0, flareLen: 0.05, joinShare: 0.85, lean: [0.04, 0.2] as const, bow: 0.04, forkLow: 0.7, limbs: 4, bareLimbs: 6, leafyReach: 0.7, bareReach: 0.85, limbLift: 0.08, limbSwing: 0.12, kink: 0.12, branches: [2, 3] as const, bareBranches: [3, 5] as const, twigs: 3, leafyTwigs: 3, tilt: 0.06 },
    leafSpread: 0.45, minLeaf: 0.3, leafCell: 4, innerWeight: 0.6, thinInner: { radius: 1.2, halfHeight: 0.6 }, // thinInner: the unit crown ellipsoid that sets how deep a clump sits
    thinFar: { centerY: 0.62, minScale: 0.35 }, // far solid crowns of thin trees shrink toward centerY, down to minScale
    // Crown shapes picked by position by weight w. trunkH is where the limbs start, lobes are [x, y, z, radius, half height] ellipsoids the clumps fill: round ball, tall column, flat umbrella, lumpy cluster, layered tiers.
    shapes: [
      { w: 0.26, trunkH: 0.3, lobes: [[0, 0.62, 0, 1, 0.55]] },
      { w: 0.16, trunkH: 0.28, lobes: [[0, 0.4, 0, 0.62, 0.3], [0, 0.66, 0, 0.55, 0.3], [0, 0.9, 0, 0.4, 0.25]] },
      { w: 0.18, trunkH: 0.5, lobes: [[0, 0.78, 0, 1.05, 0.2], [0.7, 0.7, 0.2, 0.5, 0.18], [-0.65, 0.72, -0.3, 0.5, 0.18], [0.1, 0.7, -0.75, 0.45, 0.18]] },
      { w: 0.22, trunkH: 0.32, lobes: [[0.5, 0.55, 0.15, 0.55, 0.34], [-0.45, 0.6, 0.3, 0.55, 0.34], [0.05, 0.62, -0.5, 0.5, 0.32], [0, 0.88, 0.05, 0.5, 0.3]] },
      { w: 0.18, trunkH: 0.25, lobes: [[0, 0.34, 0, 0.95, 0.2], [0, 0.56, 0, 0.7, 0.2], [0, 0.78, 0, 0.45, 0.2], [0, 0.95, 0, 0.22, 0.12]] },
      // Only for kinds, never picked by position: 5 cone, 6 flame to the ground, 7 pine with tufts on a tall trunk, 8 vase of stems from low down, 9 slim clump of stems, 10 pyramid.
      { w: 0, trunkH: 0.12, lobes: [[0, 0.25, 0, 0.78, 0.17], [0, 0.44, 0, 0.56, 0.19], [0, 0.64, 0, 0.34, 0.2], [0, 0.84, 0, 0.16, 0.19]] },
      { w: 0, trunkH: 0.1, lobes: [[0, 0.28, 0, 0.55, 0.22], [0, 0.55, 0, 0.47, 0.25], [0, 0.82, 0, 0.26, 0.2]] },
      { w: 0, trunkH: 0.52, lobes: [[0.3, 0.6, 0.1, 0.42, 0.08], [-0.38, 0.69, 0.2, 0.42, 0.09], [0.1, 0.78, -0.36, 0.42, 0.09], [0, 0.93, 0.05, 0.42, 0.12]] },
      { w: 0, trunkH: 0.2, lobes: [[0.5, 0.72, 0, 0.48, 0.2], [-0.28, 0.75, 0.42, 0.48, 0.2], [-0.24, 0.7, -0.45, 0.48, 0.2], [0, 0.87, 0, 0.55, 0.18]] },
      { w: 0, trunkH: 0.14, lobes: [[0.2, 0.5, 0.1, 0.38, 0.24], [-0.22, 0.63, -0.06, 0.38, 0.27], [0.04, 0.87, 0, 0.32, 0.2]] },
      { w: 0, trunkH: 0.2, lobes: [[0, 0.36, 0, 0.8, 0.2], [0, 0.57, 0, 0.64, 0.22], [0, 0.8, 0, 0.4, 0.22]] },
    ] as readonly { w: number; trunkH: number; lobes: readonly (readonly [number, number, number, number, number])[] }[], clumps: {
      near: 300, mid: 90, midSizeMul: 1.36, rx: 1.0, ry: 0.55, cy: 0.62,
      groups: 19, minGroups: 2, groupReach: [0.4, 0.55], groupSpread: 0.3,
      sizeRange: [0.13, 0.20], barkFillRadius: 0.62, barkFillBoost: 1.0, // clumps beside the trunk and limbs grow up to 1 + boost = 2x, within fill radius of the wood
      brownFrac: 0.3, brownMix: 0.65, brown: [0.55, 0.4, 0.2] as const,
      leafRelief: 0.16,
      lightingBlend: [0.52, 1.13], shadeFilter: [0.79, 0.92, 1.45], sunFilter: [1.28, 1.0, 0.87],
      atlas: {
        tileSize: 128, variants: 4, seed: 31, rim: 12, midRim: 10, innerRing: 0.54,
        spokes: 8, leavesPerSpoke: 7, coreLeaves: 24, coreReach: 0.36,
        spokeStart: 0.10, spokeReach: [0.54, 0.72], spokeJitter: 0.86, sideSpread: 0.28,
        rimLeaves: 24, rimReach: [0.56, 0.79],
        widthScale: [0.82, 0.97], leafLength: [0.18, 0.30], leafWidthRatio: [0.55, 0.71], leafTwist: 1.46,
        alphaCut: 0.42, uvTilePadding: 0.05, overlapShade: 0.97, minOverlapShade: 0.91,
        outline: [[0, -0.48], [0.30, -0.32], [0.48, -0.03], [0.31, 0.13], [0.145, 0.45], [-0.145, 0.45], [-0.31, 0.13], [-0.48, -0.03], [-0.30, -0.32]],
        // Leaf shapes of the tree kinds, styleTiles tiles each after the plain ones. half: the right side of the outline from the tip (y -0.5) to the stalk (y 0.5). The rest replaces the numbers above.
        styleTiles: 2,
        styles: {
          lobed: { half: [[0, -0.5], [0.1, -0.25], [0.31, -0.35], [0.24, -0.12], [0.5, -0.08], [0.33, 0.08], [0.42, 0.28], [0.14, 0.26], [0.04, 0.5]], leafLength: [0.24, 0.36], leafWidthRatio: [0.9, 1.05] },
          oak: { half: [[0, -0.5], [0.24, -0.42], [0.17, -0.27], [0.44, -0.2], [0.2, -0.05], [0.48, 0.07], [0.2, 0.17], [0.32, 0.3], [0.06, 0.36], [0.04, 0.5]], leafLength: [0.27, 0.38], leafWidthRatio: [0.6, 0.72] },
          fan: { half: [[0, -0.28], [0.07, -0.46], [0.34, -0.42], [0.5, -0.18], [0.24, 0.05], [0.05, 0.25], [0.04, 0.5]], leafLength: [0.2, 0.28], leafWidthRatio: [1.05, 1.2] },
          heart: { half: [[0, -0.5], [0.27, -0.22], [0.47, 0.1], [0.42, 0.33], [0.2, 0.42], [0, 0.3]], leafLength: [0.24, 0.34], leafWidthRatio: [0.85, 1] },
          long: { half: [[0, -0.5], [0.3, -0.28], [0.48, 0], [0.32, 0.3], [0.05, 0.5]], leafLength: [0.28, 0.38], leafWidthRatio: [0.4, 0.48] },
          leaflet: { half: [[0, -0.5], [0.4, -0.1], [0.42, 0.15], [0, 0.5]], leafLength: [0.2, 0.3], leafWidthRatio: [0.32, 0.4], leavesPerSpoke: 9, rimLeaves: 34 },
          needle: { half: [[0, -0.5], [0.5, 0], [0.3, 0.5]], leafLength: [0.25, 0.35], leafWidthRatio: [0.14, 0.19], leafTwist: 0.7, leavesPerSpoke: 11, coreLeaves: 40, rimLeaves: 44 },
          spray: { half: [[0, -0.5], [0.42, -0.15], [0.45, 0.15], [0.1, 0.5]], leafLength: [0.13, 0.22], leafWidthRatio: [0.34, 0.46], leafTwist: 0.9, leavesPerSpoke: 13, coreLeaves: 44, rimLeaves: 40 },
        } as Readonly<Record<string, LeafStyle>>,
      },
    }, proxy: {
      reach: 0.77, radiusPad: 0.15, heightPad: 0.055, roughness: 0.09, lightLift: 0.11,
      coreRadius: 0.68, lobeBlend: 0.77, heightScale: 0.78,
      grainCellsPerMeter: 3, grainShade: [0.87, 0.98],
      fringeTilesPerMeter: 0.65, fringeFacing: [0.15, 0.66], fringeCut: 0.59,
      closeSubdivisions: 4, midSubdivisions: 3, farSubdivisions: 2, midTrunkSides: 5, farTrunkSides: 3,
    },
    leaves: { perNear: 8, len: 0.14, roll: 1.4, squash: 0.4 }, // fallback leaf cards
    // Buildings whose walls no tree crown may poke into (src/props/treeWalls.ts): gap m left clear, and a tree that would need to
    // shrink below minScale of its size is left out.
    crownKeepOut: { ids: ["relation/10973063", "way/544597157"] as readonly string[], gap: 0.5, minScale: 0.4 },
    coniferAspect: 6, coniferMinHeight: 7, autumnFrac: 0.2, lightFrac: 0.1, darkFrac: 0.1, buildingClearFrac: 0.9 }, // conifer when height/crownRadius and height pass these; color variant fractions
  // Modeled windows (src/world/windowModels.ts). The glass, frame, panes, blinds and night light of every window are painted once into an
  // atlas: one row per glazing, one column per room light and shade position. Out distances are meters from the wall face (or from the front of an oriel).
  windowModels: {
    light: 0.035, reflection: 0.055, mullionOut: 0.085, rim: 0.115, // recessed glass, the sheet that reflects the street, stone bars, stone surround
    sill: { drop: 0.03, over: 0.05, wide: 0.6 }, // lip under the surround, its reach past it, extra width as a share of the trim
    projects: 0.3, // a window deeper than this is an oriel: a stone box with glass on its sides too
    archSegments: 8, slimBelow: 0.62, tier: 2.6, // lights narrower than slimBelow (m) get slim panes; one taller than tier times its width is stacked
    sashWidth: 1.3, sashTier: 4, // lights up to this wide are sashes, wider ones and oriels a grid of panes; meters of height per stacked sash
    litFraction: 0.42, large: 5, litLarge: 0.8, glow: 1.2, // share of windows lit at night, and the share for those over large (square meters): lounges and stairs
    sheet: [0.5, 0.5, 0.48] as const, sheetAlpha: { dark: 0.3, lit: 0.12 },
    tints: [[1, 1, 1, 1], [0.94, 0.94, 0.93, 1], [0.98, 0.96, 0.92, 1], [0.88, 0.88, 0.87, 1]] as const,
    auto: { clear: 0.45, slabHeight: 0.9, probe: 0.02 }, // probe: step in which a facing in front of a fitted window is measured. repeated windows (types in shared/windowTypes.ts): free wall kept beside another window, and the least height of trim that rules one out
    atlas: {
      cell: [128, 256] as const, inset: 1.5, // pixels, and the pixels kept clear of the neighboring cells
      glass: { low: [0.36, 0.365, 0.36], high: [0.54, 0.545, 0.53] }, lamp: [1, 0.97, 0.86],
      // White roller shades: how far down each one hangs, evenly spaced so a tall window can share one shade between its stacked lights.
      shades: [0, 0.25, 0.5, 0.75, 1], shade: [0.93, 0.925, 0.9], hem: [0.7, 0.69, 0.66], shadeNight: 0.62,
      frame: [0.2, 0.125, 0.1], // dark bronze, on every window
      nightFloor: 0.72, // night light at the bottom of the glass
      rooms: [undefined, [1, 0.72, 0.34], [1, 0.66, 0.28], [1, 0.78, 0.44]] as readonly (readonly [number, number, number] | undefined)[], // night light, none in a dark room
      // Bars in shares of the cell: the frame around it, then columns and rows of panes. rail: the heavier meeting bar.
      glazing: {
        sash: { frame: [0.062, 0.032], cols: 1, rows: 2, bar: 0.03, rail: 0.042 },
        colonial: { frame: [0.05, 0.03], cols: 2, rows: 4, bar: 0.03, rail: 0 }, // two panes wide, four high
        grid: { frame: [0.045, 0.022], cols: 3, rows: 6, bar: 0.024, rail: 0 },
        pane: { frame: [0.03, 0.02], cols: 1, rows: 1, bar: 0, rail: 0 },
        slim: { frame: [0.06, 0.02], cols: 2, rows: 6, bar: 0.036, rail: 0 },
      },
    },
  },
  // Window architecture per building family (src/world/facade.ts). Sizes in meters inside one bay by one floor cell.
  facadeStyles: {
    byFamily: { F1: "gothic", F5: "gothic", F11: "gothic", F2: "arch", F7: "house", F3: "ribbon", F4: "ribbon", F6: "ribbon" } as Readonly<Record<string, string>>,
    window: {
      shopfront: { w: 3.2, h: 2.9, sill: 0.35 },
      punched: { w: 1.3, h: 1.9, sill: 0.9 }, gothic: { w: 1.3, h: 2.5, sill: 0.8 }, arch: { w: 1.4, h: 2.5, sill: 0.7 },
      casement: { w: 1.08, h: 1.77, sill: 0.86 },
      commons: { w: 1.36, h: 2.24, sill: 0.82 },
      wilson: { w: 1.42, h: 1.88, sill: 0.92 },
      house: { w: 0.95, h: 1.6, sill: 0.9 }, ribbon: { w: 3.0, h: 1.4, sill: 1.1 }, rect: { w: 2.04, h: 2.2, sill: 0.9 }, tall: { w: 1.2, h: 2.6, sill: 0.8 }, tri: { w: 3.0, h: 2.2, sill: 0.9 }, trilight: { w: 1.5, h: 2.0, sill: 0.9 }, sash: { w: 1.48, h: 2.24, sill: 0.82 },
      triple: { w: 3.0, h: 1.7, sill: 1.0 }, slot: { w: 1.8, h: 1.5, sill: 1.2 }, bigArch: { w: 2.2, h: 3.2, sill: 0.5 }, frame: { w: 2.9, h: 1.8, sill: 0.9 }, frameStrip: { w: 3.1, h: 0.95, sill: 1.5 }, frameTall: { w: 2.9, h: 1.2, sill: 0.6 }, frameTop: { w: 2.64, h: 2.95, sill: 0.45 }, pair: { w: 3.0, h: 2.0, sill: 0.9 }, tiny: { w: 0.6, h: 1.2, sill: 1.3 }, panel: { w: 2.5, h: 2.6, sill: 0.4 }, quad: { w: 2.4, h: 2.2, sill: 0.9 }, rect3: { w: 2.04, h: 2.2, sill: 0.9 }, kirkPair: { w: 2.1, h: 2.25, sill: 0.9 }, kirkTop: { w: 1.9, h: 1.45, sill: 0.8 }, none: { w: 0, h: 0, sill: 0 }, pierced: { w: 0.67, h: 1.4, sill: 0 }, divinitySmall: { w: 1.05, h: 1.5, sill: 1.0 }, bensonArch: { w: 1.25, h: 2.35, sill: 0.8 }, bensonLow: { w: 1.25, h: 1.6, sill: 0.95 }, wide: { w: 2.5, h: 1.2, sill: 1.1 }, grid: { w: 2.4, h: 3.0, sill: 0.5 }, owenTall: { w: 2.1, h: 3.8, sill: 0.1 }, curtain: { w: 3.5, h: 3.5, sill: 0.3 }, owenLow: { w: 1.98, h: 0.89, sill: 2.22 }, owenSlit: { w: 1.08, h: 1.06, sill: 1.41 }, owenRibbon: { w: 3.3, h: 2.63, sill: 0.46 }, owenGrid: { w: 3.05, h: 3.7, sill: 0.14 }, band: { w: 1.92, h: 1.5, sill: 1.6 },
      // opt-in Studio Art Center, sizes in the nominal 3.6 x 4 m cell. sacPair: a 2.4 x 2.4 m pair at bayWidth 4.3 and 4.8 m floors; sacLow: 2.4 x 1.0 m
      // set 1.2 m up; sacBand: a 2.4 x 2 m pair 0.6 m up a 4.4 m storey (the fitted fascia covers its top 1.6 m); sacTall: a 2 x 2.6 m pair at
      // bayWidth 2.9 and 4.3 m floors; sacOpen: a 2 x 3.3 m loggia opening
      // opt-in Recreation Center, sizes in the nominal 3.6 x 4 m cell. recGroup: a 3.2 x 2 m grouped window 1 m up a 4.85 m storey at bayWidth 4.4;
      // recRibbon: a full width ribbon 0.85 m tall, 3.9 m up the storey; recBay: the field house bay ribbon, 7.3 to 8.6 m up a 12.6 m single tile;
      // recGrid: wall-to-wall curtain glass.
      // opt-in Branscomb Quad dorm window, sizes in the nominal 3.6 x 4 m cell: about 1.2 x 1.7 m, 0.85 m up a 3.05 m storey at bayWidth 4
      branscomb: { w: 1.08, h: 2.23, sill: 1.12 }, breeze: { w: 0, h: 0, sill: 0 }, louver: { w: 0, h: 0, sill: 0 },
      // opt-in Baker Building, Caterpillar Financial Center, Wesley Place
      bakerWin: { w: 1.85, h: 1.95, sill: 1.05 }, bakerSlot: { w: 1.85, h: 4.0, sill: 0 }, bakerTop: { w: 3.6, h: 2.35, sill: 0.75 },
      catRibbon: { w: 3.6, h: 2.15, sill: 0.95 }, catGlass: { w: 3.6, h: 4.0, sill: 0 }, catPodium: { w: 2.9, h: 2.5, sill: 0.65 },
      // opt-in Aertson Midtown, Kimpton Aertson Hotel, 2525 West End
      
      aertsonShop: { w: 3.1, h: 3.2, sill: 0.15 }, aertsonWin: { w: 2.25, h: 2.35, sill: 0.7 }, aertsonMansard: { w: 1.9, h: 1.95, sill: 0.85 },
      grandWin: { w: 1.75, h: 1.75, sill: 1.15 },
      kimptonWin: { w: 1.85, h: 1.95, sill: 0.95 }, kimptonGlass: { w: 3.6, h: 4.0, sill: 0 },
      adeliciaWin: { w: 1.9, h: 2.1, sill: 0.8 }, adeliciaGlass: { w: 3.6, h: 4.0, sill: 0 },
      we2525Win: { w: 3.15, h: 2.75, sill: 0.65 }, we2525Shop: { w: 3.0, h: 3.1, sill: 0.15 },
      // opt-in Homewood Suites, The Adelicia, Centennial Sportsplex
     
      recGroup: { w: 2.62, h: 1.65, sill: 0.82 }, recRibbon: { w: 3.6, h: 0.7, sill: 3.22 }, recBay: { w: 3.6, h: 0.41, sill: 2.32 }, recGrid: { w: 3.6, h: 4.0, sill: 0 },
      sacPair: { w: 2.0, h: 2.0, sill: 0.83 }, sacLow: { w: 2.0, h: 0.83, sill: 1.0 }, sacBand: { w: 2.0, h: 1.82, sill: 0.55 }, sacTall: { w: 2.48, h: 2.42, sill: 0.65 }, sacOpen: { w: 2.48, h: 3.07, sill: 0.05 },
      // Law School, sizes scaled to the 3.6 x 4 m reference cell. lawBay: one tile per 8.3 m stone storey at bayWidth 5.3, a 4.1 x 5.8 m two-storey glazed bay
      // from 2 m, over the 1.5 m brick base course. lawGrid: 8.7 m storeys at bayWidth 4.7, a 3 x 6.4 m grid window. lawTall: one tile per 10.1 m wing at bayWidth 3.6, a 1.6 x 4.6 m
      // window from 3.8 m (estimates from 11-sv-south and Earth 03). lawTower: 3.6 m storeys at bayWidth 4, a 1.2 x 1.9 m window (13-sv-north).
      lawBay: { w: 2.78, h: 2.8, sill: 0.96 }, lawGrid: { w: 2.3, h: 2.94, sill: 0.55 }, lawTall: { w: 1.6, h: 1.82, sill: 1.5 }, lawTower: { w: 1.08, h: 2.13, sill: 1.0 }, // Owen: the owenLow, owenSlit and owenRibbon sizes assume one tile per volume (9, 6.8 and 3.5 m tall), giving 2.2 x 2 m windows at 4 m, 0.6 x 1.8 m slits at 2 m and a 2.3 m ribbon. owenTall spans the storeys between the stone piers, curtain is wall-to-wall glass. West End strip: grid is a 3.0 x 2.4 m window at bayWidth 4.55 and 3.2 m floors; band a 2.4 x 1.3 m window above a 1.4 m base // bigArch: one tall round-headed window per bay on the ground storey // Featheringill: triple-window bay, and the tower's small windows (3 per face at bayWidth 1.8)
    },
    // opt-in Branscomb Quad: dorm window meeting rail (fraction of pane height from the top; a centre mullion crosses it) and bar width (in frame widths), brick soldier head and
    // rowlock sill depth (fractions of a cell) and their tone multipliers; breeze block units per nominal cell and their hole tone; louvre slats per cell
    branscomb: { rail: 0.36, bar: 0.8, head: 0.055, sill: 0.03, headTone: 0.86, sillTone: 1.08, breezeCols: 7, breezeRows: 7, breezeHole: [0.64, 0.63, 0.6] as const, louvers: 14 },
    // opt-in Ingram Commons sash: pane bars across and down, bar and rail width (frame widths), lintel height, splay and keystone (fractions of a cell)
    commons: { columns: 3, rows: 4, bar: 0.32, rail: 0.75, lintel: 0.075, splay: 0.035, key: 0.05, sill: 0.03, stone: [0.9, 0.86, 0.77] as const, lintelTone: 0.88 },
    // opt-in power plant walls (Street View): evenly spaced lines per 3.6 x 4 m cell, their width in line spacings, and whether they run
    // across (panel joints, shutter and louvre slats) or up (ribs, boards). dots: rows of projecting brick headers instead.
    plantWalls: {
      metal_plant_tan: { count: 12, width: 0.28, across: false }, metal_plant_dark: { count: 12, width: 0.28, across: false },
      board_plant_fence: { count: 24, width: 0.16, across: false }, panel_plant: { count: 3, width: 0.03, across: true },
      shutter_plant: { count: 26, width: 0.35, across: true }, louvre_plant: { count: 8, width: 0.42, across: true },
      screen_plant_brick: { count: 20, width: 0.45, across: true, dots: 14 },
      sportsplex_louvre: { count: 9, width: 0.4, across: true },
    },
    schulmanSeams: 6, // opt-in Ben Schulman Center standing seams per bay cell (0.6 m apart in the 3.6 m cell), Street View W and S
    olinJoint: 0.012, // opt-in Olin Hall precast panel joints, width as a fraction of a bay cell
    frameStrip: { column: 0.1, line: 0.035, shade: 0.86, lights: 4 }, // Stevenson slab and Molecular Biology: column width, thin line depth (fractions of a cell), concrete tone multiplier and lights per strip
    frame: { column: 0.11, band: 0.13, mullion: 0.012, lights: 2, shade: 0.78, pairMullion: 0.08 }, // Stevenson concrete frame: column width and floor band height as fractions of a bay cell, mullion width as a fraction, lights per band, frame tone multiplier, paired-window mullion fraction
    // opt-in Benton Chapel pierced brick screen: per nominal 3.6 x 4 m cell, cols x rows small openings of w x h meters (scaled with
    // the cell like the window sizes above). At bayWidth 3.76 and 2.08 m floors this gives about 0.5 x 0.6 m holes at 1.9 x 1.04 m pitch.
    pierced: { cols: 2, rows: 2, w: 0.67, h: 1.4, dark: [0.11, 0.1, 0.1] as const, sill: 0.12, sillTone: 1.25, shadow: 0.18, shadeTone: 0.72 }, // w, h in the nominal 3.6 x 4 m cell: about 0.7 m wide by 0.73 m tall on the nave (3.75 m bays, 2.08 m floors); chapel-tower.png shows the holes a little taller than wide, so narrower than the 0.8 m the validator asked. sill: lighter brick lip under each hole (fraction of h, brightness); shadow: darker brick down one side (fraction of w, brightness)
    kirklandPier: 0.22, // Kirkland paired lights: pier between the two lights as a fraction of the pair width
    quadMullion: 0.12, quadTransom: 0.28, // Alumni wing four-light window: mullion width in meters, transom as a fraction of window height
    tripleMullion: 0.3, // Featheringill triple window mullion in meters
    // Law School windows. Fractions are of the window height from its top. lawBay: grey spandrel panel bands (3 courses each) over a 4 pane wide glass grid with
    // transoms; lawTall: three lights, grey panels below the transom (11-sv-south); lawGrid: 3 x 4 panes.
    lawBay: { panel: [0.6, 0.62, 0.62] as const, panelLine: [0.5, 0.52, 0.52] as const, panels: [[0.3, 0.55], [0.9, 1]] as const, panelCourses: 3, cols: 4, transoms: [0.15, 0.72] as const },
    lawTall: { panel: [0.58, 0.6, 0.6] as const, transom: 0.45, lights: 3 },
    lawGrid: { cols: 3, rows: 4 },
    // opt-in Studio Art Center windows (facade.ts drawSacBay): pier between paired lights as a fraction of the pair width, frame width as a fraction
    // of a cell, transom height as a fraction of the window from its top, and the loggia void colour.
    sac: { pier: 0.16, frame: 0.012, transom: 0.28, void: [0.1, 0.09, 0.09] as const },
    // opt-in Recreation Center tiles (facade.ts drawRecCell). Fractions of a cell. bay: brick ground storey top (from the cell top), fin and
    // pier widths, ribbon mullions per bay; group: lights per window, transom; ribbon: lights per bay; grid: columns and rows of panes.
    rec: { brick: [0.64, 0.34, 0.26] as const, pier: [0.56, 0.29, 0.22] as const, fin: [0.9, 0.9, 0.89] as const, mullion: [0.86, 0.87, 0.86] as const, glass: [0.2, 0.26, 0.33] as const,
      brickTop: 0.635, finW: 0.035, pierW: 0.05, frame: 0.012, bayLights: 6, groupLights: 4, groupTransom: 0.3, ribbonLights: 3, gridCols: 2, gridRows: 2 },
    triTrim: [0.78, 0.7, 0.55] as const, triMullion: 0.4, // Calhoun grouped windows: buff limestone frame, mullion width in meters
    shutter: [0.2, 0.3, 0.24] as const, spandrel: [0.36, 0.4, 0.42] as const, tracery: 0.42, owenTallRows: 3, // tracery is the fraction of window height where the transom sits
  },
  squirrelActions: {
    biteReach: 1.45, biteDelay: 0.8, startleSec: 0.46, startleHeight: 0.36,
    binReach: 1.85, heightTolerance: 0.95, refillSec: 45, capacity: 3, boostSec: 8, boostMul: 1.35,
    // A player who is a squirrel and gets hit is flung: the punch's knockdown launch times launchMul, with no steering for stunSec.
    hitLaunchMul: 1.4, hitStunSec: 0.9,
  },
  ambient: {
    rabbitCount: 3, rabbitSpeed: 0.85, rabbitFlee: 6, rabbitBolt: 4, rabbitHopHz: 2.6, rabbitHopHeight: 0.17,
    huntFirst: 12, huntInterval: 65, huntDuration: 6, huntRange: 40, huntRun: 24, huntHeight: 19, huntLow: 1.4, huntAlarm: 5,
    radius: 60, treeSearch: 25, seed: 1851, // everything lives within radius of the player
    squirrelCount: 12, speed: 1.2, fleeSpeed: 5.5, freezeDist: 6, boltDist: 2.5,
    respawnMin: 3, respawnMax: 8, spawnMin: 20, spawnMax: 55, leash: 70, idleMin: 1.5, idleMax: 4.5, forageMin: 0.5, forageMax: 2.4, noTreeFleeSec: 2,
    gaitMin: 0.6, gaitMax: 1.4, wanderTurn: 1.7, wanderCurve: 0.8, // seconds until a run becomes hops and back, new heading of a trip (rad either way) and how fast it bends (rad/s)
    // Up a tree: m/s when scared and calm, m/s round to the far side, turning rad/s, radius of the bend from ground to bark, share of the trunk they go up, chance per trip and reach in m of a calm climb.
    climbSpeed: 2.5, calmClimbSpeed: 0.9, spiralSpeed: 1.1, spinRate: 9, mountR: 0.24, climbTop: 0.92, minTrunk: 2 /* m, squirrels leave trees alone that fork lower */, climbChance: 0.3, calmTreeDist: 14,
    anim: { // blend: pose changes per second. Strides in m: base plus per m/s. Heights in m, angles in rad.
      blend: 13, yawRate: 11, runStride: [0.16, 0.1], hopStride: [0.2, 0.24], hopHeight: [0.045, 0.026], climbStride: [0.2, 0.08],
      hopAir: 0.62, runSwing: [0.6, 0.07], maxSwing: 0.95, digHz: 7, nibbleHz: 6, sitPitch: 1, alertPitch: 0.8, lookYaw: 0.8, splay: 0.6, minLeg: 0.45,
    },
    // Feeding (props/squirrelFeed.ts), meters and seconds. minM keeps clear of boltDist. The open hand is handAhead, handRight and handUp from your feet. noseM: a squirrel's nose from its middle.
    feed: {
      minM: 2.7, maxM: 6, floorM: 1, giveUpM: 20, handAhead: 0.54, handRight: 0.2, handUp: 0.27, noseM: 0.25, tossM: [1.2, 2.2], leaveM: 4.5,
      releaseSec: 0.58, flySec: 0.6, arcM: 0.5, trustSec: 1, takeSec: 0.6, eatSec: 4.5, afterSec: 1.5, standSec: 0.6, lingerSec: 0.5,
      creepSpeed: 1.6, creepSec: 1.3, creepShare: 0.65, dashSpeed: 3, nutM: 0.045,
    },
    hopHz: 6, hopHeight: 0.08, squirrelScale: 1, squirrelBuilds: [0, 1, 4, 5] as const, // SQUIRREL_BUILDS indices used for ambient squirrels, one draw call each. hopHz and hopHeight are the golden squirrels' bob
    birdCount: 20, radiusMin: 25, radiusMax: 70, speedMin: 0.1, speedMax: 0.25, altMin: 35, altMax: 65, flapHz: 3, minElevDeg: 3, birdSize: 1.2,
    leafCount: 60, leafRefill: 2.5, leafRadius: 10, fallSpeed: 0.7, sway: 0.6, leafSize: 0.13,
  },
  // Player squirrel rig animation (src/world/squirrelMesh.ts). Angles in radians, leg swing positive forward, rates per second.
  squirrelRig: {
    blend: 14, strideM: 0.75, maxHz: 9, runMin: 0.15, // gait cycles per meter is 1 / strideM, capped at maxHz
    boundSwing: 0.85, boundPitch: 0.22, boundBob: 0.035, boundFlex: 0.08, // bounding run: leg swing, body rock, hop height (m), spine stretch (fraction)
    sitAngle: 1.05, sitMin: 1.5, sitMax: 3.5, idleGapMin: 0.8, idleGapMax: 2.5, sitChance: 0.35, lookChance: 0.35, // idle: sit up, look around or flick the tail after each gap
    flickSec: 0.55, flickHz: 11, flickAmp: 0.45, lookYaw: 0.7,
    leapReach: 1.1, leapTrail: 1.2, climbPerM: 2.2, climbMinHz: 1.5, climbSwing: 0.75, climbRoll: 0.12, // climb: scramble cycles per meter, floored to climbMinHz
  },
  // Procedural student avatar and ride models. Angles in radians, swing is positive forward.
  npc: { dialog: {
    newsEvery: 3, // every third topic from a student is news or an event
    personaShare: 0.5, momentShare: 0.2, // how often a student talks about their own kind of life, and the weather or the hour; the rest is campus life
    swearShare: 0.35, saltyShare: 0.35, // share of students who swear, and how often a topic of theirs is one of the salty ones
    rangeM: 1.9, breakM: 2, // how close E offers a talk, and how far walks away from one
    lookRad: 0.6, // half angle of the view in which turning to someone else offers them instead
    lingerSec: 25, goodbyeSec: 1.5, // the caption waits this long for your reply after the line is mouthed, and after a goodbye
    recentSec: 10, // still comment on a ride or a flight this long after it
    eyeY: 1.6, mood: 0.5,
  } },
  avatar: {
    facialHair: {
      // Ellipsoids in head joint space, mirrored for the two halves of the mustache and jaw.
      mustache: [0.012, 0.143, 0.102, 0.016, 0.006, 0.008, 6],
      chin: [0, 0.084, 0.091, 0.042, 0.024, 0.025, 8],
      jaw: [0.035, 0.108, 0.090, 0.021, 0.027, 0.020, 8],
      goatee: [0, 0.088, 0.095, 0.023, 0.019, 0.021, 8],
    },
    front: { dist: 3.5, turn: 0.26, panX: 0.55, fitM: 2.1, clearM: 5, clearSide: 0.8 }, // character screen camera (m): distance, radians off their nose, sideways offset on a desktop, height kept in view on phones, open space wanted in front of them and to each side of that line
    strideM: 1.5, armRestOut: 0.09, walkSwing: 0.35, walkSwingBack: 0.15, runSwing: 1.0, // walkSwingBack: radians the walking arm swing is moved behind the body, fading out into a run
    armScale: 0.8, leanRun: 0.2, breathHz: 0.3, breathAmp: 0, // no vertical breathing: it reads as bobbing
    yawRate: 14, turnMinSpeed: 0.3, vyRef: 6, airArm: 1.0, airArmRise: 1.2, airArmOut: 0.5, airLeg: 0.5,
    // Web poses (radians, positive forward). Swing: the arm on the anchor side reaches for the web, the other trails, legs straight together, body banks away from the anchor (tilt) more with speed.
    // Superman (after a zip, until landing): torso flat, the firing arm shoots first (shootSec) then both arms stretch ahead, legs trailing. Tumble: the landing roll, a tucked forward somersault of tumbleSec seconds.
    web: { swing: { reach: 2.7, other: -0.6, lean: 0.3, leg: -0.12, knee: 0.05, out: 0.25, tiltBase: 0.12, tiltSpeed: 0.5 } },
    squirrel: { lean: 1.35, reach: 3.0, trail: -0.2, trailOut: 0.35, armOut: 0.1, leg: -1.2, knee: 0.25, elbow: 0.05, shootSec: 0.25, maxSec: 3 },
    tumble: { sec: 0.55, drop: -0.4, arm: 1.3, elbow: 1.5, leg: 1.4, knee: 1.8, lean: 0.8 },
    // Zip poses. catch: hanging on the web before the fling, body pitched toward the hit, both hands up the rope, knees tucked.
    // fling: crouched until crouchTo of the flight, then superman (the web arm ahead, the other spread wide, the web-hand leg tucked,
    // body flat along the flight), held until we touch down. pitch tips the whole body forward about the hips (radians).
    // A flip is a forward somersault, knees tucked, between crouchTo and flipTo of the flight.
    zip: {
      catch: { pitch: 0.75, elbow: 0.45, out: 0.1, lean: 0.1, leg: 0.55, knee: 0.9, nod: -0.3 }, // the arms point along the web at the hit
      crouchTo: 0.22, flipTo: 0.78,
      crouch: { pitch: 0.9, arm: 0.5, elbow: 1.7, out: 0.3, lean: 0.35, leg: 1.2, knee: 1.8 },
      fly: { pitch: 1.3, lead: 2.9, leadOut: 0.15, leadElbow: 0.1, free: 0.5, freeOut: 1.3, freeElbow: 0.3, lean: 0.1, tuck: 1.35, tuckKnee: 1.8, trail: -0.15, trailKnee: 0.15, nod: -0.6 }, // lead: the web-hand arm stretched ahead, free: the other spread wide
      flipTuck: { arm: 1.3, elbow: 1.5, leg: 1.4, knee: 1.9 },
    },
    // Flips when letting go of a swing: kinds are front, back, side left, side right. A side flip rolls the whole body sideways.
    releaseFlip: { sec: 0.65, drop: -0.25 },
    slideDrop: 0.7, slideLean: -0.7, // slideDrop 0.7 puts the hips 0.15 m above the ground (hip height 0.85): sitting, legs out front, hands braced behind
    slideLeg: 1.5, slideArm: -0.9, slideIn: 0.15, slideOut: 0.75, slideTilt: 0.2, // slide: fraction of the slide spent dropping in, fraction where the rise starts, sideways bank (rad)
    slideTuck: 0.55, slideTuckKnee: 1.3, slideNod: -0.2, // the second leg folds under (share of slideLeg, knee rad), chin up
    hangArm: 2.9, climbArm: 2.4, climbSwing: 0.5, hangSway: 0.1,
    // Joints: elbow flex in radians (always bends one way), torso twist against the hips, trunk roll, hip side shift in meters.
    elbowRest: 0.15, elbowWalk: 0.3, elbowRun: 1.2, elbowSwing: 0.4,
    twist: 0.25, roll: 0, hipShift: 0, footRoll: 0.5, headFollow: 0.6, headTwist: 0.7, idleRoll: 0, idleHz: 0.25,
    blendRate: 22, blendSec: 0.25, // 1/s, how fast the shown pose chases the target, and for how long after a state change (walking itself is not blended, or the feet would skate)
    inputRate: 8, idleBelow: 0.2, // 1/s smoothing of the acceleration and turn rate fed to the pose; speed (m/s) under which the idle clock runs
    // Planted-foot gait (avatarAnim.ts): each ankle follows a path relative to the hip and two-bone IK sets thigh and knee.
    // stride: meters per full cycle (two steps) at walk and at sprint; below walk it shrinks as (v / walk) ^ strideExp, so slow steps are short.
    // duty: share of the cycle a foot is on the ground (under 0.5 gives a flight phase). lift: ankle rise in swing. heelUp and toeOff: foot pitch
    // at heel strike and push off (radians); runStrike is the pitch a sprinter lands with (negative lands on the ball). crouch: hips lowered at
    // walk and sprint. reach: share of the full leg the IK may use, so knees never lock straight and pop.
    // runBack: a runner's stance sits this far behind the hip (lands under the body, pushes off behind). heelPhase and toePhase: share of
    // the stance until the foot is flat, and from where the heel lifts.
    // Left click near someone attacks (one of three at random); farther away the click fires the web. The windup steps in to contact distance, so the fist lands. sec for the whole move; windup, strike and recover are shares of it; reach and cone say who gets bopped.
    // Each move is the right arm drawn back (back) then struck (hit): swing, elbow bend, outR splays that arm sideways, shoulder twist, trunk lean.
    punch: { sec: 0.4, windup: 0.35, strike: 0.15, recover: 0.3, reach: 2.1, coneCos: 0.5, markY: 1.2, contact: 0.75, moves: [
      { back: { arm: -0.5, elbow: 2.1, outR: 0.1, twist: 0.45, lean: 0 }, hit: { arm: 1.55, elbow: 0, outR: 0, twist: -0.45, lean: 0.18 } }, // jab
      { back: { arm: -0.35, elbow: 1.3, outR: 0.15, twist: 0.35, lean: 0.35 }, hit: { arm: 1.9, elbow: 0.9, outR: -0.1, twist: -0.35, lean: -0.2 } }, // uppercut
      { back: { arm: 0.2, elbow: 0.5, outR: 1.5, twist: 0.7, lean: 0 }, hit: { arm: 1.4, elbow: 0.15, outR: -0.5, twist: -0.8, lean: 0.1 } }, // slap
    ] },
    mountedStrike: {
      duration: 0.42, contactSec: 0.14, reach: 1.65, coneCos: 0.48, floorTolerance: 0.75,
      slap: { arm: 1.45, elbow: 0.22, out: 0.9, twist: 0.36 },
      kick: { leg: 0.75, knee: 0.17, out: 0.95, lean: 0.16 },
    },
    // Knockdown. launch per punch move (jab back, uppercut up, slap to the attacker's left): speeds in m/s, flips in the air. Then 0 to groundMaxSec
    // on the ground by pace: the fastest walker pops straight up, the slowest takes the longest; rise is the share of it spent getting up, settle how fast the floppiness dies. drop puts the hips on the ground.
    knock: { launch: [{ fwd: 7, left: 0, up: 3.5, flips: 0 }, { fwd: 1, left: 0, up: 11, flips: 1 }, { fwd: 0.5, left: 7, up: 3.5, flips: 0 },
      { fwd: 16, left: 0, up: 6, flips: 1 }, // car bumper
      { fwd: 3.8, left: 0, up: 2.8, flips: 0 }, { fwd: 4.5, left: 0, up: 3.2, flips: 0 }, // mounted slap and kick
      { fwd: 6, left: 0, up: 3, flips: 0 }], // a dive out of the way of a bike or scooter
      groundMaxSec: 0.7, rise: 0.45, settle: 7, drop: 0.7, arm: 2.6, leg: 0.5 },
    // Cars: anyone within reach of the car's center on its leading side flies; slower cars (between minSpeed and fullSpeed) throw less far.
    ram: { launch: 3, minSpeed: 3, fullSpeed: 12, minPower: 0.4, reach: 2.6 },
    // Getting even: run after the player for sec seconds, swing within reach, otherwise give up.
    chase: { sec: 5, speedMin: 3.5, speedMax: 5.5, reach: 1.2, carReach: 2.8, carGraceSec: 10, carShakeSpeed: 2, returnSpeed: 3, grabSec: 0.4, afterPullSec: 2 }, // each person has their own run, all slower than the player's sprint of 7 and the slowest slower than a 5.5 run
    // At the player's car (center within carReach) they need carGraceSec with it slower than carShakeSpeed to pull the driver out, then pause grabSec, and keep at least afterPullSec of chase to land the hit.
    // Hand shapes: how far the thumb, index and three finger mitten are curled, 0 straight to 1 closed (bend radians per segment).
    hands: { open: { thumb: 0, index: 0, mitten: 0 }, relaxed: { thumb: 0.2, index: 0.15, mitten: 0.3 }, fist: { thumb: 0.8, index: 1, mitten: 1 },
      grip: { thumb: 0.6, index: 0.7, mitten: 0.75 }, point: { thumb: 0.8, index: 0, mitten: 1 } },
    fingerBend: 1.35, thumbBend: 0.6, thumbOppose: 0.4,
    // How far the fine joints may turn (radians), so a cutscene pose cannot break a body.
    limits: { chest: [-0.5, 0.8], chestTurn: [-0.8, 0.8], neck: [-0.5, 0.6], neckTurn: [-1, 1], shrug: [-0.15, 0.45], turn: [-1.2, 1.2], twist: [-1.6, 1.6], wrist: [-1.2, 1.2], curl: [0, 1], toe: [-0.3, 0.9] } as const,
    // Soft bends: meters each side of the joint that share both bones.
    skinBand: { chest: 0.12, elbow: 0.05, knee: 0.05, toe: 0.03 },
    // Faces. Lengths in meters on the head, angles in radians. Mood values are FACE_REST channels (player/facePose.ts).
    // nearbyM: farther from the camera than this, a face stays neutral.
    // Acting out a spoken line (player/talkScene.ts): a new gesture about every gestureSec, holding on tailSec after the last word;
    // actionSec: how long a line in *asterisks* is performed.
    // turnScale: how fast the speaker turns to the listener, as a share of the player's own turn rate. Gestures are sparse poses (radians): arm swings forward and up,
    // elbow bends, armOut splays both arms and outR the right one more, twist turns the palm, curl and indexR close fingers.
    talk: { gestureSec: 1.1, tailSec: 0.6, actionSec: 2.2, turnScale: 0.35,
      styles: {
        // Unhurried: one open hand offered, then both, then a small chopping point.
        chancellor: {
          gestures: [
            { armR: 0.55, elbowR: 1.35, outR: 0.12, twistR: 1.1, curlR: 0, nod: 0.12 },
            { armL: 0.45, armR: 0.45, elbowL: 1.3, elbowR: 1.3, armOut: 0.22, twistL: 1.2, twistR: 1.2, shrugL: 0.12, shrugR: 0.12, nod: -0.05 },
            { armR: 0.8, elbowR: 1.1, outR: -0.05, indexR: 0, curlR: 1, thumbR: 1, nod: 0.15 },
          ],
          action: { armL: 0.3, armR: 0.3, elbowL: 1.6, elbowR: 1.6, nod: 0.15 },
        },
        // A mascot: everything bigger, and a flex when the line says so.
        mrC: {
          gestures: [
            { armR: 2.6, elbowR: 0.9, outR: 0.3, curlR: 1, thumbR: 1, chestX: -0.15, nod: -0.15 },
            { armL: 1.0, armR: 1.0, elbowL: 0.7, elbowR: 0.7, armOut: 0.85, twistL: 1.2, twistR: 1.2, chestX: -0.1, nod: 0.18 },
            { armR: 1.5, elbowR: 0.15, indexR: 0, curlR: 1, thumbR: 1, chestY: -0.2, nod: 0.1 },
            { armL: 0.2, armR: 0.2, elbowL: 1.9, elbowR: 1.9, armOut: 0.6, curlL: 1, curlR: 1, chestX: 0.18, nod: 0.1 },
          ],
          action: { armL: 0.2, armR: 0.2, elbowL: 2.3, elbowR: 2.3, armOut: 1.35, curlL: 1, curlR: 1, thumbL: 1, thumbR: 1, chestX: -0.2, nod: -0.1 },
        },
      },
    },
    // Scene cues (player/actorCue.ts). easeSec: a gesture or look blends in and out. The head takes headShare of a turn and the neck
    // the rest; gazeFull: the angle at which the eyes are fully across. eyeY: eye height of an average person.
    cue: { easeSec: 0.25, headShare: 0.6, maxYaw: 1.4, maxPitch: 0.5, gazeFull: 0.7, eyeY: 1.6 },
    face: {
      previewSec: 2.5, previewLine: "Hey, good to see you! How was class?", // the character screen's smile and talk buttons
      nearbyM: 8, blinkEvery: 3.4, blinkSec: 0.16, browLift: 0.012, browTilt: 0.55, gaze: 0.004, widen: 0.45, upperLift: 0.003, jawDrop: 0.013, smileAngle: 0.75, expressBold: 0.7,
      jawFront: 0.06, jawBand: 0.035, // a big character's chin: skin in front of jawFront follows the jaw, fully from jawBand below the mouth
      tongueSwing: 0.6, tongueSize: 0.78, // rad the tongue swings to each side, and its scale
      shapes: { mid: [0.6, 0], wide: [0.45, 0.8], round: [0.75, -0.8] } as const, // [open, wide]
      moods: {
        neutral: {},
        happy: { smile: 1, eyeClose: 0.3, browL: 0.2, browR: 0.2 },
        sad: { smile: -0.8, browInner: 0.9, eyeClose: 0.25, gazeY: -0.6 },
        annoyed: { smile: -0.4, browInner: -1, browL: -0.4, browR: -0.4, eyeClose: 0.3, mouthWide: -0.3 },
        surprised: { eyeClose: -0.35, browL: 1, browR: 1, mouthOpen: 0.8, mouthWide: -0.5 },
        worried: { browInner: 0.7, browL: 0.35, browR: 0.35, smile: -0.4, mouthOpen: 0.15 },
        skeptical: { browL: -0.3, browR: 1, smile: -0.25, gazeX: 0.5, eyeClose: 0.2 },
      },
    },
    // Local player only. Keep the wearable sockets and planted legs at the original rig dimensions.
    player: {
      headScale: [1.27, 1.13, 1.18] as const, handScale: [1.12, 1.08, 1.22] as const,
      female: {
        headScale: [1.22, 1.1, 1.14], handScale: [1.08, 1.04, 1.16], neckScale: [0.85, 1, 0.9],
        shoeScale: [0.91, 1, 0.94], sleeveScale: [0.87, 0.93],
      },
      fittedSleeve: 0.85, teeLength: 0.82, poloLength: 1.35, hoodieWidth: 1.06, skirtBlend: 0.14, cupOut: 0.17, sip: { arm: 1.23, elbow: 2.01, turn: -0.37, out: 0.04, shrug: 0.43, nod: -0.12 }, // solved so the rim of the tipped cup meets the lips
      bareHeadBand: 0.82, shortHeadBand: 0.93, hatBand: 1.26,
      // Each pair runs from a stroll to a sprint. Bounce is chest travel either side of rest in meters.
      swing: [0.62, 1.06], lean: [0.105, 0.39], elbow: [0.31, 1.15], pump: [0.4, 0.63],
      pelvis: [0.075, 0.1], shoulders: [0.26, 0.4], roll: [0.0375, 0.0575], bounce: [0.028, 0.049],
      armBack: 0.13, armOut: 0.16, driveOut: 0.12, elbowOut: [0.2, 0.53], armLag: 0.18, follow: 0.8,
      idleShift: 0.034, idleSec: 5.6, idleRoll: 0.0425, idleTurn: 0.13, breathe: 0.012,
      glanceAfter: 0.8, glanceSec: 2.1, glanceYaw: 0.9, glancePitch: 0.14, relaxArm: 0.16,
    } as const,
    // Food and drink from the cafe in hand (player/heldMath.ts, heldFood.ts). Spots are meters right, up and ahead of the chest joint; the
    // base of the cup or plate goes there. Directions are right, up, ahead. seatUp clears a table. fp: the same from the first person eye.
    held: {
      seatUp: 0.17, keep: 0.03, empty: 0.06, mouthOut: 0.004, palmOut: 0.02, palmUp: 0.075, follow: 0.6, fpTurn: 0.8,
      drink: { lift: [0, 0.24, 0.8, 1], flow: [0.26, 0.78], pulls: 4 },
      mug: { sec: 2, at: [-0.15, -0.1, 0.33], fp: [-0.17, -0.27, 0.42], lips: [0, -0.1, 0.13], grip: 0.5, tilt: [0.45, 0.95], nod: -0.12, bob: 0.03, curl: 0.62, mouth: 0.25, pucker: -0.3, suck: 0.2, eyes: 0.4,
        palm: [0.9, 0, 0.3], fingers: [-0.1, 0.1, 1], palmUp: [0.75, 0, 0.6], fingersUp: [0.35, 0.75, 0.5] },
      straw: { sec: 2.6, at: [-0.15, -0.16, 0.33], fp: [-0.17, -0.34, 0.42], lips: [0, -0.08, 0.26], grip: 0.5, tilt: [0.3, 0.3], nod: 0.1, bob: 0.07, curl: 0.5, mouth: 0.3, pucker: -1, suck: 0.6, eyes: 0.35,
        palm: [0.95, 0, 0.2], fingers: [-0.1, 0.1, 1], palmUp: [0.8, 0, 0.5], fingersUp: [0.2, 0.5, 0.8] },
      plate: { sec: 2.4, at: [-0.07, -0.12, 0.33], fp: [-0.06, -0.3, 0.46], lips: [0, -0.1, 0.15], under: [-0.03, -0.022, -0.02], palm: [0, 1, 0], fingers: [0.6, 0, 0.8] },
      pearls: { count: 4, sizeM: 0.0152 }, // going up the straw, wide enough to show through it
      bite: { lipM: 0.012, lift: [0.16, 0.42, 0.62, 0.86], hand: [0, 0.14, 0.88, 1], at: 0.52, open: [0.36, 0.46, 0.5, 0.56], chew: 0.3, chewRate: 34, nod: 0.12, round: 7, tooth: 0.0022, toothM: 0.009, crumb: 1.3, pinch: { thumb: 0.3, curl: 0.35 },
        grip: [0.8, 0.3], tilt: 0.25, palm: [-0.9, -0.2, 0], fingers: [-0.3, -0.3, 0.9], palmUp: [0, 0.8, -0.5], fingersUp: [-0.85, 0.4, 0.1] },
      under: { thumb: 0.1, curl: 0.12 },
    } as const,
    skinReach: { side: 1.6, low: -0.6, high: 2.8 }, // culling box around the feet, meters at scale 1
    gait: {
      walkRef: 2.0, // m/s: the pace strideWalk belongs to, where the walk starts turning into a run (independent of student.walk)
      fullWalkAt: 0.9, // m/s: arm swing, foot lift and hip sway reach full walking size by this pace, so a slow stroll still reads as a walk
      strideWalk: 1.15, strideSprint: 2.83, strideExp: 0.35, dutyWalk: 0.55, dutyRun: 0.26, runBack: 0.1, liftWalk: 0.1, liftRun: 0.42,
      runBlend: [2.2, 4.5] as const, // m/s where the walk shape (heel strike, long contact) turns into the run shape (ball strike, flight)
      heelUp: 0.3, toeOff: 0.55, runStrike: -0.15, heelPhase: 0.15, toePhase: 0.6, crouchWalk: 0.015, crouchRun: 0.06, reach: 0.995,
      swingPoint: 0.7, swingPointWalk: 0.3, // how far the toes point down while that foot is in the air: sprinting, and the share of it walking
      heelBack: 0.075, ballFront: 0.15, // ankle to heel and to the ball of the foot (meters, bodyShapes FOOT_BACK and the shoe's widest point)
      armFwd: 0.08, accelLean: 0.012, accelLeanMax: 0.22, bank: 0.4, bankMax: 0.3, yawRateMax: 4, // lean per m/s2 of forward acceleration, and into turns (runners only)
      kickDelay: 0.8, kickEarly: 0.4, // run swing shape: how long the foot stays back, and how early the heel peaks
      // Weight. lag: radians of the step cycle the chest, shoulders and forearms trail the legs by. chestWalk, chestRun: how far the chest
      // folds as a foot takes the weight (the neck gives it back). shoulderTurn: shoulders against the hips. dragElbow: the forearm arriving late.
      lag: 0.5, chestWalk: 0.03, chestRun: 0.06, shoulderTurn: 0.09, dragElbow: 0.18,
      toeRelease: 0.12, // share of the cycle the toes take to straighten after push off
      // Starts, stops and turns: per m/s2 (up to accelMax) the chest and arms trail; per rad/s the head leads the turn and the chest follows.
      accelMax: 10, accelChest: 0.008, accelArm: 0.02, turnHead: 0.1, turnChest: 0.04,
    },
    // Standing still: weight shifts from leg to leg, the head wanders, and after stretchAfter seconds a big comedic stretch every stretchEvery.
    // stillSpeed: idle motion fades in below this (m/s). seedSec: per-person time offset. counterRoll: shoulders tip against the hip shift. breathOut: arm splay per breath.
    idle: { stillSpeed: 0.4, shiftHip: 0.035, shiftSec: 7, seedSec: 3.7, relaxHeel: 0.18, counterRoll: 0.6, breathOut: 0.012, lookAfter: 2.5, look: 0.55, lookSec: 2.7, lookEase: 0.35, lookIn: 0.5,
      stretchAfter: 9, stretchEvery: 22, stretchSec: 2.6, stretch: { edge: 0.6, toes: 0.35, rise: 0.03, armL: 2.9, armR: 2.85, elbowL: 0.45, elbowR: 0.5, out: 0.3, lean: -0.15, nod: -0.4 } },
    // Waiting at a crosswalk: look left and right for cars, tap a foot, now and then check a watch.
    wait: { lookSec: 2.4, look: 0.75, tapHz: 2.2, tap: 0.3, watchEvery: 7, watchSec: 1.6, seedSec: 5, watch: { arm: 0.55, elbow: 1.9, nod: 0.45, look: -0.25, edge: 0.3 } },
    // Chatting in pairs: the talker gestures in beats, the listener nods; they swap every turnSec and the listener laughs at the swap.
    chat: { turnSec: 3.2, beatHz: 2.1, laughSec: 0.7,
      talk: { armL: 0.35, armR: 0.45, waveL: 0.2, waveR: 0.25, elbowL: 1.15, elbowR: 1.25, beat: 0.35, out: 0.12, nod: 0.07, lean: 0.04 },
      listen: { nod: 0.13, nodHz: 0.55 }, laugh: { lean: -0.14, nod: -0.25, shake: 0, shakeHz: 9, out: 0.1 } },
    // Landing squash, scaled by impact speed from minVy to fullVy (m/s): hips drop and the trunk folds, in over inSec, out with time constant outSec.
    land: { minVy: 3, fullVy: 12, drop: 0.2, lean: 0.3, inSec: 0.05, outSec: 0.14, arm: 0.4, out: 0.35, nod: 0.15 },
    // Jump, [thigh, knee] for the lead and trailing leg when rising, at the apex and falling; arms flail once falling faster than flailFrom of vyRef.
    air: { lead: { rise: [0.95, 1.5], apex: [0.6, 1.3], fall: [0.3, 0.45] }, trail: { rise: [-0.3, 0.7], apex: [0.45, 1.2], fall: [0.12, 0.35] },
      flailFrom: 0.6, flail: 0.9, flailRate: 14, lean: 0.1, leanRise: 0.1, elbow: 0.5, nodRise: -0.15, nodFall: 0.2 },
  },
  // The avatar rig's measurements (meters), used to fit the rider to each ride. They mirror player/avatar.ts.
  riderBody: { hipY: 0.85, hipX: 0.1, thigh: 0.43, shin: 0.34, ankle: 0.08, footAhead: 0.05, shoulder: 0.5, shoulderX: 0.2, upperArm: 0.3, forearm: 0.32 },
  rideModel: {
    // grip: where each hand rests. hip and lean: where the rider's pelvis sits and how far the back tips forward.
    scooter: { wheelR: 0.1, frontZ: 0.5, rearZ: -0.5, deckY: 0.12, barY: 1.0, barZ: 0.45, gripX: 0.22, gripY: 1.0, gripZ: 0.45, hipY: 0.93, hipZ: -0.11, lean: 0.3, frontFootZ: 0.14, rearFootZ: -0.2 },
    // reach: how far ahead and behind the kicking foot meets the ground, out: how far beside the deck, dip: how much the hips drop for it.
    kickScooter: { wheelR: 0.085, frontZ: 0.42, rearZ: -0.42, deckY: 0.08, barY: 0.98, barZ: 0.36, gripX: 0.18, gripY: 0.98, gripZ: 0.36, hipY: 0.89, hipZ: -0.08, lean: 0.24, frontFootZ: 0.1, rearFootZ: -0.18,
      kick: { reach: [0.2, -0.36] as const, out: 0.16, dip: 0.08 } },
    trailScooter: { wheelR: 0.16, frontZ: 0.64, rearZ: -0.6, deckY: 0.24, barY: 1.16, barZ: 0.44, gripX: 0.3, gripY: 1.16, gripZ: 0.44, hipY: 1.02, hipZ: -0.16, lean: 0.28, frontFootZ: 0.2, rearFootZ: -0.26 },
    bike: { wheelR: 0.34, frontZ: 0.7, rearZ: -0.55, seatY: 0.8, seatZ: -0.15, barY: 0.98, barZ: 0.56, gripX: 0.245, gripY: 0.985, gripZ: 0.525, hipY: 0.92, hipZ: -0.19, lean: 0.6,
      bbY: 0.3, bbZ: -0.05, crankR: 0.16, pedalX: 0.135, metersPerCrank: 5 },
    // The other bikes share the cranks, pedals and handling of the city bike above; only the frame and the way the rider sits differ.
    roadBike: { wheelR: 0.34, frontZ: 0.66, rearZ: -0.52, seatY: 0.83, seatZ: -0.2, barY: 0.9, barZ: 0.5, gripX: 0.2, gripY: 0.925, gripZ: 0.585, hipY: 0.95, hipZ: -0.23, lean: 0.85, bbY: 0.28, bbZ: -0.05 },
    mountainBike: { wheelR: 0.36, frontZ: 0.76, rearZ: -0.56, seatY: 0.8, seatZ: -0.17, barY: 1.0, barZ: 0.46, gripX: 0.31, gripY: 1.02, gripZ: 0.44, hipY: 0.92, hipZ: -0.21, lean: 0.5, bbY: 0.32, bbZ: -0.05 },
    cruiser: { wheelR: 0.33, frontZ: 0.76, rearZ: -0.6, seatY: 0.74, seatZ: -0.26, barY: 1.0, barZ: 0.5, gripX: 0.3, gripY: 1.045, gripZ: 0.26, hipY: 0.86, hipZ: -0.3, lean: 0.12, bbY: 0.29, bbZ: 0.02 },
    bmx: { wheelR: 0.255, frontZ: 0.52, rearZ: -0.42, seatY: 0.6, seatZ: -0.2, barY: 0.74, barZ: 0.36, gripX: 0.3, gripY: 0.955, gripZ: 0.32, hipY: 0.86, hipZ: -0.24, lean: 0.55, bbY: 0.28, bbZ: -0.02 }, // hips well over the low saddle: a BMX is ridden standing
    // One wheel in the middle; frontZ and rearZ are where the board feels the slope. stance: how far the rider's body turns right of the way they roll
    // (left foot in front). The rest is their balance: twist and look turn the chest and head back toward the front, arms go out.
    onewheel: { wheelR: 0.145, tireHalf: 0.08, frontZ: 0.15, rearZ: -0.15, deckY: 0.17, footZ: 0.27, hipY: 0.87, hipX: -0.06, lean: 0.2,
      stance: 1.3, twist: -0.45, gaze: 0.15, armFront: 0.25, armBack: -0.1, armOut: 0.75, elbow: 0.4 },
  },
  // The interstate under Broadway: lane and shoulder widths, meters.
  freeway: { lane: 3.6, shoulder: 2 },
  // The railroad through the Gulch (src/world/railYard.ts), meters. gauge: between the rails; cars: which mapped tracks have freight cars standing on them, as
  // the 2026 aerial shows, with the gap between cars and the share of places taken.
  railYard: { ballast: 6.5, gauge: 1.435, rail: 0.09, railTop: 0.2, tie: [2.6, 0.22] as const, tieEvery: 0.7, step: 4,
    rust: [0.36, 0.25, 0.2] as const, tieColor: [0.3, 0.24, 0.2] as const,
    cars: { tracks: ["588447838", "19476206", "19476439"], length: 18, gap: 1.4, width: 2.9, height: 4.1, floor: 1, clear: 3.4, share: 0.7,
      colors: [[0.86, 0.85, 0.79], [0.8, 0.8, 0.76], [0.72, 0.62, 0.36], [0.5, 0.3, 0.24]] as const, dark: [0.15, 0.15, 0.16] as const } },
  // Broadway's two bridges (src/world/roadBridges.ts), off Street View and the 2026 aerial. Heights over the deck's pavement, meters.
  roadBridges: { slab: 0.3, beam: 1.05, beamW: 0.35, beams: 7, curb: 0.15, parapetW: 0.35, lineW: 0.14, column: 1.1, columns: 4, cap: 1.3, capH: 1.1, step: 8,
    colors: { asphalt: [0.37, 0.37, 0.38], concrete: [0.78, 0.75, 0.69], pale: [0.9, 0.89, 0.85], green: [0.2, 0.42, 0.33], rust: [0.4, 0.23, 0.18], pier: [0.68, 0.65, 0.59], rock: [0.55, 0.53, 0.49], rail: [0.72, 0.74, 0.76],
      dark: [0.16, 0.16, 0.18], planter: [0.5, 0.52, 0.51], leaf: [0.42, 0.5, 0.26], bloom: [0.92, 0.75, 0.24], sign: [0.05, 0.4, 0.27], barrier: [0.74, 0.7, 0.62] } as Record<string, readonly [number, number, number]> },
  pathStyle: {
    // where a wide piece of a street goes on into a narrow one (src/props/roadTaper.ts): widths that differ by least (m) or more, over perMeter meters of
    // road for each meter, short at the least and at most this share of the piece; step: points this close along it. bend: how straight on, radians.
    taper: { least: 0.3, perMeter: 6, short: 8, share: 0.45, step: 2, bend: 0.6 },
    // sidewalks moved out to the curb (src/props/curbside.ts), m: gap from the road to the walk, the most one moves, how near a road is looked for, points this
    // close. along: how much the two run the same way (cosine). middle: nearer the middle than this share of the width it is a crossing, not a sidewalk.
    curbside: { gap: 0.15, most: 3.2, reach: 4, step: 4, along: 0.94, middle: 0.25 },
    markY: 0.035, crosswalkY: 0.045, // lines sit 2 cm over the road; zebra bars clear the footway ribbons that end on the centerline
    marks: { edgeMinWidth: 5, centerMinWidth: 6, laneMinWidth: 12, edgeInset: 0.45, dash: 3, gap: 6, edgeLen: 3, clear: 0.5, zebraDepth: 3, doubleGap: 0.14 },
    stopBar: { depth: 0.5, clear: 2.4, arrowBack: 6, arrow: 2.6 }, // clear: from the middle of a crosswalk; arrowBack: turn arrow behind the bar; arrow: its length
    lineWidth: 0.12,
    yellow: [0.9, 0.72, 0.15] as const, white: [0.9, 0.9, 0.88] as const,
    zebra: { bar: 0.5, pitch: 1, depth: 3, margin: 0.8 },
    cross: { minRoad: 5, maxCos: 0.6, tol: 1, dedupe: 5 }, // maxCos: reject footways that run along the road
    steps: { joint: 0.32, jointHalf: 0.03, jointMul: 0.6 }, // treads as dark nosing lines, not real risers
  },
  // Ground-level entrance parts (src/world/buildingParts3.ts): doors, P32 canopy, P33 loading dock, P36 steeple.
  // OSM paths left out by tools/build/paths.ts: the Stevenson courtyard paving and spiral stair replace them.
  replacedPaths: ["way/723023875", "way/723023874", "way/764482809", "way/764482810", "way/764482806", "way/764482808", "way/722827997", "way/764482811", "way/764482813", "way/617554505", "way/203006128", "way/722827996",
    "way/199423339", "way/199423340", // old Owen south drives, now the fitted forecourt plaza and walks (u2, u7)
    "way/723023864", "way/723023866", "way/723023867", "way/723023868", "way/723023869", "way/723023870", "way/723023871", "way/723023872", // Owen north walk steps, replaced by the fitted flights (u8)
    "way/199423341", // old Owen service drive along 21st Ave, built over by the 21st Ave wing (lidar 2022, Earth 2025)
  ] as readonly string[],
  // Spiral stair part for photo-fit massing (src/world/spiralStair.ts).
  spiralStair: { riser: 0.18, tread: 0.2, overlap: 1.15, parapet: 1.0, wall: 0.15, drumCap: 1.0, openTop: 3, lampEvery: 3, jointFraction: 0.07, jointShade: 0.72 },
  plantGate: { seconds: 0.75, closeDistance: 3, trackOffset: 0.11, overlap: 0.08 },
  entrances: {
    // opt-in Buttrick Hall door looks (FittedDoor.buttrick; web/east-entrance.jpg, web/south-courtyard.jpg, sv-west.png), meters
    buttrick: {
      wood: [0.25, 0.14, 0.08, 1] as const, woodFrame: [0.16, 0.09, 0.05, 1] as const, panel: [0.31, 0.18, 0.1, 1] as const,
      pane: [0.15, 0.17, 0.19, 1] as const, bronze: [0.2, 0.17, 0.15, 1] as const, darkGlass: [0.13, 0.16, 0.2, 1] as const,
      glass: [0.25, 0.34, 0.45, 1] as const, rust: [0.4, 0.19, 0.11, 1] as const, metal: [0.46, 0.45, 0.43, 1] as const,
      frame: 0.12, bar: 0.07, step: 0.025,
      // entrance: small panes in rows and columns per leaf between the two height fractions of the spring; panels below
      entrance: { rows: 4, columns: 3, paneFrom: 0.46, paneTo: 0.9, gap: 0.05, panelTo: 0.4, headBars: 3 },
      court: { rail: 0.42, headBars: 2, pull: 0.32 }, // rail: mid rail as a fraction of the spring; pull: handle length
      side: { leaf: 0.64, transom: 0.5, transomLights: 3 }, // leaf: glass leaf share of the width, the rest is a sidelight; transom split into lights
      flush: { color: [0.33, 0.21, 0.14, 1] as const, lever: 0.95 }, // metal door: one flush brown leaf and its lever height
      pair: { rail: 0.32, pull: 0.3 }, // glazed double doors: push rail height as a fraction of the leaf, pull length
      service: { transom: 0.45, light: [0.55, 0.85] as const, kick: 0.25 }, // light: vision light height fractions of each leaf
    },
    painted: { color: [0.72, 0.1, 0.09, 1] as const, frame: 0.08, handle: 0.38 }, // opt-in painted door (Stevenson Mathematics), meters and fraction of the leaf width
    storefront: { metal: [0.17, 0.16, 0.15, 1] as const, silver: [0.8, 0.82, 0.83, 1] as const, darkGlass: [0.13, 0.17, 0.19, 1] as const, // silver: opt-in 2525 West End shop doors
      frame: 0.1, transom: 0.55, sidelight: 0.8 }, // opt-in storefront door (Featheringill atrium), meters
    door: { w: 1.8, h: 2.6, proud: 0.1, surround: 0.35, lintel: 0.4, houseW: 1.0, houseH: 2.1, houseOffset: 0.2, minWallH: 2.8 },
    canopy: { depth: 2.5, overhang: 0.8, thick: 0.14, clear: 3.1, post: 0.14, minWallH: 3.6 },
    dock: { bayW: 3.2, bayH: 3.0, platformH: 1.1, platformDepth: 1.2, bumper: 0.25, minWallH: 4.2, sideOffset: 0.25 },
    steeple: { minH: 3, maxH: 8, hFrac: 0.4, maxRadius: 1.5, radiusFrac: 0.3, drumFrac: 0.35, seg: 8 },
    green: [0.16, 0.29, 0.24, 1] as const,
    // opt-in West Side Row cottage doors (shared/westSideRowKit.ts): black painted leaves and cream glazed leaves (Street View Mar 2026)
    black: [0.07, 0.07, 0.08, 1] as const, cream: [0.86, 0.82, 0.72, 1] as const, cedar: [0.68, 0.34, 0.18, 1] as const, // cedar: opt-in Scarritt campus plank doors
    wood: [0.36, 0.22, 0.12, 1] as const, glass: [0.45, 0.62, 0.7, 1] as const, steel: [0.22, 0.24, 0.27, 1] as const,
    houseDoor: [0.5, 0.18, 0.15, 1] as const, rollDoor: [0.62, 0.64, 0.66, 1] as const, bumper: [0.08, 0.08, 0.08, 1] as const,
    slab: [0.62, 0.6, 0.56, 1] as const, cap: [0.3, 0.42, 0.38, 1] as const,
    siting: { approach: 0.85, approachFar: 1.65, courtReach: 45, minimumWidth: 0.68, minimumHeight: 1.1, minimumShellHeight: 2.35, jambMargin: 0.16, lintelMargin: 0.18, alignment: 0.3, slopeCost: 6 },
    // Going through a door: seconds to push in, black hold and pull back; dolly is the camera distance multiplier at the door.
    transition: { inSec: 0.45, fadeSec: 0.25, holdSec: 0.1, outSec: 0.6, dolly: 0.4, maxStep: 0.05 },
    interaction: { arriveStep: 1.1, walkInReach: 1, walkInStep: 4.2, key: "KeyE", reach: 1.65, sideReach: 0.35, heightReach: 0.55 },
  },
  // Terrain look: normalY above grassNy is pure grass, below rockNy full rock. Dirt noise above dirtThreshold ramps in worn bare patches. Tints are target colors.
  terrainLook: { grassNy: 0.94, rockNy: 0.78, rockColor: [0.6, 0.52, 0.38] as const, patchVariation: 0.22, dirtScale: 0.11, dirtOffset: [37.5, -91.25] as const, dirtThreshold: 0.68, dirtMax: 0.5, dirtColor: [0.72, 0.58, 0.38] as const },
  // Shadows are drawn once into a map fixed in the world, then reused. It is redrawn when the camera is recenterM from its middle, the sun has
  // turned lightStepDeg, or cacheSec have passed (settleSec after a redraw that may have caught the world mid load), never sooner than minRefreshSec.
  // From the air the map widens by the camera height, up to maxWidenM. The player is not in the map: feet is a soft shadow drawn by the ground shader.
  shadowFx: {
    recenterM: 10, lightStepDeg: 0.5, cacheSec: 5, settleSec: 0.75, minRefreshSec: 0.25, maxWidenM: 120,
    feet: { radius: 0.55, strength: 0.45, fadeHeight: 3 },
  },
  crowd: {
    // Distance levels (player/bodyLod.ts): the nearer shapes up to near meters from the camera, band meters of slack either way.
    // fullBodies: how many students can wear the full body at once, for holdSec after their last reason to.
    // phoneNear is near on phones. People the camera cannot see (outside its view by more than viewMarginDeg, and over viewNear meters away) are not posed or drawn, professors too.
    // Who walks every frame: those within fullRate meters or shown at the near level. The rest catch up every second frame (seen, up to near) or every third, maxStep seconds at most.
    lod: { near: 40, phoneNear: 20, band: 2, viewMarginDeg: 10, viewNear: 4, fullRate: 12, maxStep: 0.3, fullBodies: 6, holdSec: 4, moodWeight: 0.7 },
    count: 280, seed: 4242, range: 80, recycleRange: 92, spawnMin: 25, // pool size (shared by every graphics tier's crowdMul), then meters from the player: people appear 25 to 80 m away and are recycled past 92 m
    speedMin: 1, speedMax: 2.6, heightVar: 0.02, roamMinSec: 5, roamMaxSec: 15, spawnAttempts: 8,
    sepRadius: 1.4, sepStrength: 1.6, offsetMax: 1.8, offsetRate: 4, // separation push (personal space) and its smoothing, meters and 1/s
    // Spreading out: slide is the fastest a person drifts sideways to make room (m/s, so they do not skate), lane how far to either side of the route a walker likes to keep (m, each person has their own,
    // mostly on the right), doorGap and spawnGap how clear of other people a new arrival's spot must be (m)
    slide: 1.4, lane: 0.7, doorGap: 1.5, spawnGap: 2, badSpot: { radius: 3, max: 32 },
    sidestep: { radius: 7, minSpeed: 3.5, offset: 1.6 }, // step aside when the player or a ride comes at speed
    chat: { dist: 2.2, chancePerSec: 0.25, minSec: 4, maxSec: 9, cooldownSec: 15, gap: 1.5, approach: 0.35 }, // gap: how close partners stand to talk (meters; they step in from dist at approach times their pace)
    // Per-student variety, uniform in each [min, max]: stride, arm swing and swing lift multipliers, slouch (rad), extra elbow bend (rad),
    // extra arm splay (rad) and hip sway multiplier. Hashed from the slot index so it does not use up the spawn random stream.
    style: { stride: [0.9, 1.1], arms: [0.55, 1.4], lift: [0.7, 1.4], slouch: [-0.04, 0.12], elbow: [0, 0.3], out: [0, 0.06], sway: [0.5, 2.2] },
    // Standing talk circles of 2 to 5 (chance per arrival, odds of 2..5, seconds), benches along the walks, bikes and scooters on long routes, lawn life after 4pm.
    tour: { chance: 0.03, min: 6, max: 10, minSec: 45, maxSec: 90, from: 9, to: 17 }, // a guide with a crowd around them, in the daytime
    // Protest: a group of 5 to 9 students with signs, standing across from a door of one of these buildings and chanting, in the daytime. chance per arrival, at most maxGroups at once, signs
    // are boards on poles in the blanket colors, chant lines come every chantEvery seconds from each member.
    protest: { chance: 0.05, from: 10, to: 17.5, min: 5, max: 9, minSec: 120, maxSec: 300, maxGroups: 2, back: 4.5, spacing: 1.1, rowGap: 1.2, chantEvery: [6, 16] as const,
      at: ["Kirkland Hall", "Rand Hall", "Sarratt Student Center", "Buttrick Hall", "Wilson Hall"] as readonly string[] },
    avoid: { look: 0.9, turns: [0.5, 1.0, 1.5, 2.2] as const }, // meters probed ahead, and the angles tried to either side to get around something in the way
    phone: { perSec: 0.03, minSec: 6, maxSec: 20, seated: 0.55 }, // walkers look at a phone, take a call or stop to check one; share of sitters on a phone
    // Walls and raised floors as people see them (world/footing.ts): cells and tiles in meters, height steps, how far below a tile's ground they start, how near a surface must be to level,
    // what a leg steps over, headroom, the tallest thing people may stand on and how far it must go on around them, body radius, how far around the player it is kept, the share of a frame spent on it while there is something to fill in (at most maxMs milliseconds), and how long someone may take to step out of furniture. aside: how far those who follow a line on the map step around what it clips, and how fast (1/s).
    footing: { cell: 0.25, tile: 16, voxel: 0.125, below: 4, level: 0.7, step: 0.4, head: 1.7, rise: 4, wideM: 0.45, r: 0.2, reach: 80, share: 0.045, maxMs: 2.5, preparingMs: 6, outSec: 2, asideM: 1.5, asideRate: 6 },
    houseM: 9, // meters around a Greek house that count as its porch and lawn, where only its members hang out
    party: { chance: 0.4, nightMul: 1.6 }, // friends who set out together and walk to the same place: chance per arrival, which puts about 6 in 10 walkers in company
    // How people are together (npc/socialMath.ts, sources in docs/social-crowd.md). Decisions are made every tickSec, not every frame.
    social: {
      tickSec: 0.5,
      // crew: friends walking. gap between shoulders and how far the middle hangs back (m), slower by slowPer for each extra friend, odds of 2, 3 and 4, share who fall into step and how fast (1/s).
      // They go single file for fileSec where the way is narrow (looked at every probeSec), catch up at most rush m/s faster, and give up on each other when lostM apart or stuck for stuckSec.
      crew: { gap: 0.72, bend: 0.38, slowPer: 0.05, sizes: [0.6, 0.28, 0.12] as const, inStep: 0.46, sync: 1.5, fileSec: 2, fileGap: 0.95, probeSec: 0.6, look: 1.6, pull: 1.5, rush: 1.6, lostM: 9, stuckSec: 1, gesture: 0.55 },
      circle: { most: 4, splitSec: 9, apart: 0.75, joinOdds: 0.12, joinM: 6, max: 6, speed: 1.1 }, // one conversation holds most people; a passer by within joinM joins with joinOdds a tick, up to max
      // Greeting: seen from far, they wave, and with stop odds walk up (at approach of their pace) and say hello up close with a hug or a fist bump, standing gap apart. mistake: the wave was for someone else.
      greet: { range: 9, odds: 0.035, stop: 0.4, approach: 0.85, sec: 1.2, hug: 0.35, gap: { hug: 0.7, bump: 1.15 }, mistake: 0.12, mistakeSec: 1.1 },
      bye: { odds: 0.4, most: 3, awaySec: 1.2, moreSec: [2.5, 4.5] as const, turn: 0.5, circleSec: 6 }, // goodbyes that do not take: how many share, up to how many times, seconds walking off and then talking again
      laugh: { listener: 0.68 }, // people laugh most at their own lines; a listener laughs this much of that
      notice: { phone: 0.25, alone: 0.51, music: 0.61, group: 0.71 }, // share who noticed a clown on a unicycle
      // A player who stands still looking up (pitch, rad) for after seconds draws a crowd: share of passers by who look and who stop when 1 person is staring, and when full are.
      sky: { pitch: 0.35, after: 2, range: 14, full: 15, look: [0.42, 0.86] as const, stop: [0.04, 0.4] as const, sec: [5, 11] as const, maxSec: 60, bark: 0.3 },
      door: { near: 3, far: 14, least: 0.12, perExtra: 0.1, sec: 1.2, secPerExtra: 0.8, maxSec: 7, jogSpeed: 2.8, hurry: 1.7 }, // holding a door: meters to a follower, chance at the far end, seconds
      gossip: { range: 4.5, odds: 0.8 }, // people who stopped for the same thing turn to each other after
      overheard: { range: 13, lineSec: 2.4, gap: [2, 6] as const, recent: 8, laugh: 0.3 }, // meters to hear friends talk, seconds a line, pause between exchanges, and how often one ends in a laugh
    },
    // Regulars: the first count people in the pool. They come out of their haunt, wait respawnSec between walks, and know you after a few meetings (within meetM, at least meetSec apart).
    regulars: { count: 20, firstPairs: 4, respawnSec: [40, 140] as const, meetM: 7, meetSec: 60, nodAt: 3, helloAt: 6, bondM: 2.6, bondSec: 60, bondAt: 3 },
    snow: { from: 0.3, fightWeight: 6, buildWeight: 3, slow: 0.25 }, // snow level that changes the lawn games, and how often lawn spots become snowball fights and snowmen (a volleyball spot is 3 in clear weather)
    rain: { slow: 0.35, quiet: 0.6, cover: 0.6, umbrella: 0.65, from: 0.3 }, // walkers speed up by this much in rain, the crowd thins by this much, share who shelter, share of those with an umbrella (the rest cover their heads with a hand), rain level that starts it
    notice: { speed: 4.5, range: 12, turn: 1.0, waveChance: 0.08, waveRange: 3.5, waveSec: 1.2, joggers: 0.22, jog: [3.4, 4.2] as const }, // heads turn to a fast player, people wave hello, and some jog late to class
    // Memory: someone the player knocked down stays wary for sec seconds (until they are recycled out of range). While the player is within range (shrinking as the grudge fades) they stare, say a line once per approach,
    // and give the player berth meters of room.
    memory: { sec: 180, range: 9, berth: 1.2 },
    // Scared people. flee: after a hit, share of the victims who run from the player instead of chasing, for up to sec seconds or until far meters apart, at speedMul of their own run.
    // bump: a walker the player shoves into (within reach, closing, faster than minSpeed) says a line and turns to face them for stopSec, then ignores them for cooldown.
    // dodge: someone in the path of a bike or scooter faster than minSpeed (the path being lat meters wide and ahead meters long, as seconds of travel) runs sideways at speed for sec,
    // or dives (knock launch number move, with a rest of restMul of a normal one) when it is closer than diveSec away.
    flee: { share: 0.5, sec: 6, far: 28, speedMul: 0.9, look: 1.2 },
    bump: { reach: 1.4, minSpeed: 1, closing: 0.4, stopSec: 0.9, cooldown: 5 },
    // nimble: the share of walkers quick enough to dodge at all; the rest only gasp and get run over. hit: a bike or scooter faster than minSpeed that reaches someone within reach m, heading
    // at them (closing, as in bump), knocks them down: launch is the knock move (the car ram uses the same one), and the power grows from minPower to full at fullSpeed.
    dodge: { minSpeed: 3.5, lat: 1.5, ahead: 1.5, speed: 5.5, sec: 0.6, diveSec: 0.45, diveLat: 1.1, move: 6, restMul: 0.6, cooldown: 2.5, nimble: 0.5 },
    hit: { minSpeed: 2.5, reach: 1.0, closing: 0.35, launch: 3, fullSpeed: 10, minPower: 0.35 },
    // Flow: neighbors are found on a grid of cell meter buckets. Walkers keep to their right: someone heading straight at them (dot of headings below oncoming), ahead within look meters and less than width off to the side,
    // makes them edge right by up to push meters. Only walkers faster than minSpeed count.
    grid: { cell: 4 }, flow: { look: 5, width: 1.3, oncoming: -0.5, push: 0.9, minSpeed: 0.5 },
    // Motion: pace drifts by up to drift.amp (a fraction) at about drift.hz cycles a second; people with somewhere to be speed up by hurry (a fraction, at the height of a class change);
    // facing is the angle (radians) off their way they can be at full pace: past it they slow, and at twice it they stand and turn first.
    motion: { drift: { amp: 0.12, hz: 0.06 }, hurry: 0.35, facing: 0.9 },
    // Gaze: every few seconds a person glances at something (head only, the body keeps walking). Chances are weights against "nothing". cone is how far in front, as the cosine of the angle (0 is the front half),
    // mateRange the distance a walking companion still counts. An odd player (a squirrel, or flying) is far likelier to be stared at, and earns a double-take: look, away for againDelay, look again.
    gaze: { every: [3, 8] as const, range: 12, cone: 0, passRange: 5, passCone: 0.3, mateRange: 5, playerNear: 1.5, playerOdd: 14, passer: 0.8, mate: 2, none: 4, sec: [1, 2.2] as const, againOdds: 0.6, againDelay: 0.7,
      oddNear: 5, oddEvery: 0.3, oddSecMul: 1.6, head: 1.65, maxDown: 0.8, maxUp: 0.5 }, // an odd player within oddNear is noticed from any side, glances come oddEvery as far apart and last oddSecMul as long; head: eye height (m) for tipping the head down or up at what they look at, with the most it tips
    // Barks: one-liners over people's heads (text only). A pool of plates shares one atlas. life/fade in seconds, rise m/s, lift m above the head, head m above the floor for a person of average height,
    // maxDist: farther than this no bark shows, gap: seconds between barks anywhere, odds: chance a person who stops or just looks says something, plate width in meters grows by grow per meter past growFrom.
    barks: { pool: 6, life: 2.8, fadeIn: 0.15, fadeOut: 0.6, rise: 0.2, lift: 0.3, head: 1.8, maxDist: 26, gap: 0.35, odds: { stop: 0.7, look: 0.15 }, cols: 2, cellW: 512, cellH: 96, font: 56, width: 2.4, growFrom: 8, grow: 0.07 },
    // Attention: something happens at a spot (a punch, a horn, a crash, a squirrel bite) and nearby people look, or stop and watch, then neighbors copy anyone who stopped.
    // max: most people one event can turn. edgeOdds: chance to react at the very edge of reach (1 up close). Delay in seconds is baseDelay + delayPerM per meter + up to jitter.
    // Per kind: range (meters at full strength; weaker events reach 40% as far), stop (share who stop instead of just looking, up close), cooldown (seconds before the same kind turns heads again).
    attention: {
      max: 8, edgeOdds: 0.35, baseDelay: 0.15, delayPerM: 0.03, jitter: 0.35, stopSec: [3, 5] as const, lookSec: [2, 4] as const,
      spread: { range: 5, odds: 0.5, delay: 0.6 }, // a neighbor this close to someone who stopped looks too, this much later
      kinds: {
        clown: { range: 16, stop: 0.35, cooldown: 1.5 },
        bop: { range: 12, stop: 1, cooldown: 0 }, crash: { range: 30, stop: 0.7, cooldown: 1 }, scrape: { range: 18, stop: 0.15, cooldown: 3 },
        honk: { range: 22, stop: 0.1, cooldown: 4 }, bite: { range: 8, stop: 0.5, cooldown: 1 },
      },
    },
    huddle: { chance: 0.14, sizes: [0.5, 0.25, 0.15, 0.1] as const, minSec: 15, maxSec: 45, radius: 0.6, radiusPerExtra: 0.2, clearOfPlayer: 6 }, // nobody appears within clearOfPlayer m
    seats: { spacing: 55, offset: 2.3, odds: 0.5, range: 100, sitMinSec: 20, sitMaxSec: 70, hangRange: 70, groundTol: 0.15, fill: 0.5, residentMax: 70, perTick: 3 }, // groundTol: a patio chair within this many meters of the ground is one a student can sit in. fill: the chance a seat in range already has someone sitting in it (the same seats every time), residentMax: how many of those at once, perTick: how many are seated per half second
    ride: { pool: 40, chance: 0.3, minRoute: 45, banNear: 5, maxStep: 0.2, // no riding within banNear meters of steps and patios, or over a rise of maxStep in 2 m
       bike: [4.2, 5.8] as const, scooter: [3.2, 4.2] as const, bikeShare: 0.6 },
    lawn: { setupSec: 1.8, packSec: 2.4, arriveRange: 90, runMax: 5.5, leapSec: 0.5, leapHeight: 0.6, leapOdds: 0.35, holdSec: [1, 1.8] as const, minArea: 1500, range: 120, blanketArea: 600, chairArea: 1500, sitSec: [60, 240] as const, court: 6, hitSec: 0.35, volleySec: 1.3, throwSec: 1.0,
      sports: [{ at: [-103, -73], games: ["throw"] }, { at: [150, 65], games: ["throw"] }] as readonly { at: readonly [number, number]; games: readonly ("volley" | "throw")[] }[], sportAt: 40 }, // snowball fights on Alumni Lawn and Curry Field; volleyball and the rest are lawnGames
    accel: 2.5, decel: 6, // m/s2: students ease into their pace and brake at curbs (feet stay planted because the gait follows the eased speed)
    // Each student gets a random look (player/character.ts randomLook). Chances: a skin tone and natural hair color typical of the heritage, a woman one height step shorter.
    lookOdds: { heritageTone: 0.85, naturalHair: 0.75, shorterWoman: 0.6 },
  },
  // Campus day (hours of the game clock). Classes end at :50 each hour from firstEnd to lastEnd and the halls empty for passMin minutes; after lawnFrom most classes are done.
  schedule: {
    firstEnd: 8, lastEnd: 15, endMinute: 50, passMin: 12, // class ends at 8:50 ... 15:50
    lunch: { at: 12, width: 1.3 }, dinner: { at: 18.5, width: 1.1 }, // meal peaks and half widths, hours
    lawnFrom: 15.9, lawnFull: 16.6, lawnFade: [19.5, 21] as const, // people drift onto the lawns after 4pm, and go in at dusk
    awake: [7, 22.5] as const, base: { night: 0.04, day: 0.5 }, // share of the crowd out at night and in an ordinary hour (mid class, the campus is still busy)
    boost: { rush: 0.5, meal: 0.45, lawn: 0.3 }, // added to the share at a class change, at a meal and on the lawns
    doorRange: 85, mealBoostRange: 110, // meters: doors that can empty or fill, and how near a dining hall lifts the whole crowd
    spawnEvery: 0.25, rushEvery: 0.06, // seconds between arrivals, ordinary and at a class change
    doorShare: { base: 0.15, rush: 0.75, meal: 0.35 }, // chance a new student comes out of a door instead of walking in from out of sight
    enterReach: 0.9, fadeSec: 0.4, stuckSec: 3, // meters from the door point where they go inside, fade time, give-up time on a path (a walker who cannot move for this long goes inside, and nobody arrives within badSpot.radius of that spot again)
    weekend: { sleepIn: 2, lawnFrom: 11.5, lawnFull: 13, study: 0.2 }, // hours later that people are up, lawns busy from noon, and how much of a weekday's pull class buildings keep
    late: { rise: [21, 22.5] as const, fade: [1.5, 3] as const, quiet: 0.12, party: 0.3 }, // hours the night crowd comes and goes, and its share of the pool on an ordinary night and a party night
    bridge: 3.5, // meters: sidewalk ends this close count as joined
  },
  goldenSquirrels: { count: 15, seed: 4242, minSepM: 90, maxFromOriginM: 800, offset: 1, grabM: 2.5, hintM: 30, scale: 1, roamM: 8, freezeM: 4 }, // hidden at the foot of trees at least minSep apart, within maxFromOrigin of Kirkland; grabM to collect, hintM for the glint toast; they wander like ambient squirrels within roamM of their tree and freeze when you come within freezeM, never fleeing
  weather: {
    seed: 7, blockHours: 6, rainChance: 0.14, fogChance: 0.08, snowChance: 0.07, cloudyChance: 0.2, startHour: 0, // one weather roll per block of game hours
    transitionSec: 25, // real seconds to blend between kinds
    sunMul: { cloudy: 0.6, rain: 0.35, fog: 0.5, snow: 0.55 }, ambientMul: { cloudy: 0.9, rain: 0.8, fog: 0.9, snow: 0.95 },
    fogGrey: [0.55, 0.58, 0.62] as const, fogGreyBlend: { cloudy: 0.2, rain: 0.6, fog: 0.75, snow: 0.5 }, fogDistMul: { cloudy: 0.9, rain: 0.55, fog: 0.3, snow: 0.3 },
    cloud: { cloudy: 0.75, rain: 1, fog: 0.8, snow: 0.9 }, wetRate: 0.05, dryRate: 0.01, wetDarken: 0.25, // wetness moves per second
    snowFog: { color: [0.86, 0.89, 0.94] as const, amount: 0.75 }, // a bright white-blue whiteout that thickens with the snow
    snowRate: 0.004, meltRate: 0.003, depthGround: 0.2, depthRoof: 0.15, 
    // Colour alpha that tells the snow shader about a building vertex. still: whitens but does not rise, for solid shapes that would
    // tear open (rocks, rails). rise: whitens and rises even in a detail layer, for fine parts on a slab that rises (paving blocks).
    snowMark: { still: 0.98, rise: 0.96 }, // snow cover per second while it falls and after, and how white the ground gets under full cover
    snow: { flakes: 3600, boxXZ: 24, boxY: 14, fall: 2.2, drift: 0.8, size: 0.07, alpha: 0.9, wander: 0.5, carSlow: 0.35, nearFade: [0.8, 3] as const },
    rain: { streaks: 1500, boxXZ: 24, boxY: 18, fall: 22, slant: 4, length: 0.9, width: 0.012, alpha: 0.35 },
  },
  // Frame loop (core/frameTime.ts). capFps: default frame cap, 0 uncapped (players pick 30, 60 or uncapped in settings). maxDt: longest
  // step in seconds. smoothRate: share of the way the step moves toward each frame's measured time. jumpFrac: a change bigger than
  // this share of the step is taken at once. paceSlackMs: a frame this early still counts as on time.
  screenshot: { key: "KeyI" }, // copies the view without the HUD to the clipboard
  contextLoss: { retryAfterMs: 60000 }, // a second lost graphics context this soon after a reload is not reloaded again
  frame: { capFps: 0, mobileCapFps: 30, mobileIdleFps: 15, mobileIdleAfterSec: 4, capChoices: [30, 60, 0] as const, idleFps: 5, maxDt: 0.1, smoothRate: 0.1, jumpFrac: 0.35, paceSlackMs: 1.5 },
  quality: {
    tiers: {
      mobile: { brightness: 1.2, shadowMapMul: 0.5, shadows: false, lodMul: 0.5, post: false, simpleGlass: true, crowdMul: 0.4, trafficMul: 0.3, weatherMul: 0.4, lampLights: false, simpleClouds: true, simpleFoliage: true, anisotropy: 2, lampPoolSize: 512, propRefillMul: 1, scaling: 1.5, renderDistance: 1, textureScale: 0.5, gpuOnly: true, buildingCache: 2, chunksPerWorker: 2, lite: true }, // phones: no shadow pass, no post-process, no dynamic night lights, flat clouds, 1-chunk radius, half size drawn textures, no spare copies of meshes in memory, and the shortcuts in `lite` below
      low: { brightness: 1, shadowMapMul: 0.5, shadows: true, lodMul: 0.6, post: false, simpleGlass: true, crowdMul: 0.5, trafficMul: 0.75, weatherMul: 0.65, lampLights: true, simpleClouds: false, simpleFoliage: false, anisotropy: 4, lampPoolSize: 1024, propRefillMul: 1.5, scaling: 1.5, renderDistance: 3, textureScale: 0.5, gpuOnly: false, buildingCache: 8, chunksPerWorker: 8, lite: false },
      medium: { brightness: 1, shadowMapMul: 1, shadows: true, lodMul: 0.85, post: true, simpleGlass: false, crowdMul: 0.8, trafficMul: 1, weatherMul: 1, lampLights: true, simpleClouds: false, simpleFoliage: false, anisotropy: 8, lampPoolSize: 2048, propRefillMul: 1, scaling: 1.15, renderDistance: 3, textureScale: 1, gpuOnly: false, buildingCache: 8, chunksPerWorker: Infinity, lite: false },
      high: { brightness: 1, shadowMapMul: 1, shadows: true, lodMul: 1, post: true, simpleGlass: false, crowdMul: 1, trafficMul: 1, weatherMul: 1, lampLights: true, simpleClouds: false, simpleFoliage: false, anisotropy: 8, lampPoolSize: 2048, propRefillMul: 1, scaling: 1, renderDistance: 3, textureScale: 1, gpuOnly: false, buildingCache: 8, chunksPerWorker: Infinity, lite: false },
    },
    lowCores: 4, lowMemGb: 4, highCores: 8, highMemGb: 8, // below the low pair is low, at or above both high values is high
  },
  night: {
    moonIntensity: 0.21, ambientIntensity: 0.40, cloudBrightness: 0.07,
    horizon: [0.008, 0.012, 0.028] as const, zenith: [0.003, 0.005, 0.015] as const,
    nightFromDeg: 0, nightFullDeg: -12, // sun elevation where night post-processing starts and is complete
    starZenithLum: [0.02, 0.12] as const, // zenith luminance: stars full below the first, gone above the second
    starCell: 38, starDensity: 0.22, starBright: 1.6, starTwinkle: 2.5, starMinY: 0.03,
    moonSize: 0.9996, moonHalo: 24, moonHaloStrength: 0.22, moonColor: [0.85, 0.9, 1] as const,
    bloom: { threshold: 0.55, weight: 0.57 }, exposureBoost: 0.18,
    poolRadius: 13, poolLift: 0.06, poolAlpha: 0.83, poolColor: [1, 0.78, 0.4] as const,
    poolFalloff: [[0, 1], [0.35, 0.66], [0.7, 0.18], [1, 0]] as const,
    characters: { shadowBrightness: 0.34, litBrightness: 0.94, litStart: 0.06, litFull: 0.7, shadowTint: [0.88, 0.92, 1] as const, litTint: [1.04, 0.95, 0.82] as const },
    windows: { fittedGlow: 0.43 },
  },
  twilight: {
    elevations: [-15, -6, 7, 24] as const,
    gold: { horizon: [0.96, 0.57, 0.32], zenith: [0.21, 0.36, 0.68], ambientColor: [1, 0.82, 0.64], ambient: 0.65, sunlight: 0.65 },
    blue: { horizon: [0.25, 0.21, 0.36], zenith: [0.043, 0.072, 0.20], ambientColor: [0.51, 0.58, 0.92], ambient: 0.42 },
    discFade: [-1, 3] as const,
    gradient: {
      glowIn: [-13, -3] as const, glowOut: [4, 18] as const,
      beltIn: [-12, -5] as const, beltOut: [-3, 1] as const,
      sunward: [1, 0.44, 0.23], belt: [0.61, 0.36, 0.48], shadow: [0.09, 0.13, 0.26],
      heightPower: 0.33, glowHeight: 0.39, glowStrength: 0.68, coolStrength: 0.48,
      beltHeight: 0.08, beltRise: 0.8, beltHalfWidth: 0.095, beltStrength: 0.57, shadowStrength: 0.53,
    },
  } as const,
  foliage: {
    texSize: 64, texSeed: 7, texMin: 1, texMax: 1, uvScale: 5, // leaf speckle texture, tiles across each crown mesh uvScale times
    fadeNear: 0.9, fadeFar: 4.5, // meters from the camera for fully dithered and solid bark
    shrinkNear: 3, shrinkFar: 4.1, // center-of-screen clump distance in meters for invisible and full size
    shrinkEdgeStart: 0.55, shrinkEdgeFull: 0.88, // normalized screen distance from center, with 1 at the edge
    shrinkEdgeRadius: 0.32, // maximum projected radius for foliage kept by the edge fade
    staticLeafAlpha: 0.98, // reserved vertex marker above billboard radii and below the bark threshold
    ownBarkAlpha: 0.995, // marker for the bark of a tree kind, which the crown's instance color leaves alone
    proxyLeafAlpha: 0.985, // marker for the distant crown's leaf-shaped fringe
    shrubGreen: [0.2, 0.47, 0.17] as const, // the middle of the shrub tints, which Hyper turns into a tint of real leaves
    windAmp: 0.02, windSpeed: 1.6, windStart: 0.4, windFull: 1.0, // sway as a fraction of tree height, rad/s, local height (0..1) where bending starts and peaks
    charShadeLow: 0.58, charShadeHigh: 1.12, // baked shade on people: facing back to facing front
    charShadeSide: 0.16, // extra on the +x side, taken from the other, so the two sides differ
  },
  // Hand-made circle colliders (meters). Trunk radius is a fraction of crown radius, clamped.
  colliders: { trunkFrac: 0.06, trunkMin: 0.15, trunkMax: 0.5, lampR: 0.15, benchR: 0.55, binR: 0.6, bollardR: 0.12, rackR: 0.45, personR: 0.3, personH: 1.8, benchH: 0.5 },
  // Grass tufts around the camera (src/world/grass.ts): grid cell and spacing in meters, kept fraction, cells loaded each way, instance cap, blade size.
  grass: { cell: 12, spacing: 0.75, keep: 0.8, minGap: 0.6, seed: 9117, radiusCells: 4, max: 30000, pathMargin: 0.5, height: 0.095, width: 0.028, lean: 0.085, rootDepth: 0.012, cellsPerFrame: 2, frameBudgetMs: 4, fillRebuildMs: 150, dryAt: 0.56, dryTall: 0.12, bareGain: 3, tuftJitter: 0.035,
    // Tuft variants (blade count, spread radius, lean and height multipliers), each blade inside also has its own random angle, length, lean and width.
    variants: [{ blades: 5, spread: 0.22, lean: 0.8, height: 1 }, { blades: 8, spread: 0.34, lean: 1.2, height: 0.85 }, { blades: 4, spread: 0.15, lean: 1.5, height: 1.3 }, { blades: 6, spread: 0.28, lean: 1, height: 0.7 }] as const,
    profile: [[0.42, 0], [1, 0.55], [0.44, 1], [0, 0.8]] as const, bend: 0.9, // width and height multipliers from the root to the drooping tip
    dryEdge: { inset: 0.3, feather: 0.35, scale: 0.46, tint: 0.65 }, // clearance, outer fade width, and tuft width and tan tint at the dry edge
    flower: { chance: 1 / 150, minSize: 0.03, maxSize: 0.05, height: 0.045, max: 128, colors: [[1, 0.99, 0.88], [1, 0.81, 0.25]] as const },
    taperNear: 6, taperFar: 46, taperPow: 1.5, denseDist: 14, denseOffset: 0.5, refreshStep: 3, // density is full inside taperNear, falls to none at taperFar (curve power taperPow); inside denseDist every tuft gets a second bunch at denseOffset m; the field refreshes every refreshStep m of camera travel
    pavingSearchRadius: 3, // covers grass blade and shadow reach plus the paving bevel
    spotRadius: 0.32, spotAlpha: 0.055, spotColor: [0.04, 0.05, 0.02] as const, // faint dark spot under each tuft
    rootShade: 0.97, tipShades: [0.89, 1.08, 1.23] as const, // shade multipliers on the local lawn color
    brownScale: 14, brownAt: 0.45, brownSoft: 0.25, // shared lawn wear patches
    dryColors: [[0.66, 0.62, 0.37], [0.61, 0.58, 0.35], [0.70, 0.65, 0.41]] as const },
  buildingLod: { detailM: 100, shellM: 220, hysteresisM: 12 },
  // Planted sites (Garland rock garden) are cut into tiles; a tile swaps its full version for a light one past nearM. At the game's
  // pixel size a pine needle or a paving joint is then well under one pixel. Past buildingLod.detailM only the light rocks stay.
  // What phones leave out (quality tier `lite`). Trees start at their middle version (treeFar: middle, solid crown, blob, meters) and
  // nothing small is drawn past the fog or outside a cone around the view (cosHalf, all around within nearRadius). propFar scales how far
  // lamps and street props reach. One rack in rackEvery (odd, so both kinds stay) has a ride. One fairy bulb in fairyEvery is hung, fairySize times as big.
  lite: { treeFar: [45, 140, 300], nearRadius: 30, cosHalf: 0.3, propFar: 0.45, buildingLod: 0.5, rackEvery: 5, fairyEvery: 8, fairySize: 2, workerIdleMs: 1000 },
  siteLod: { tileM: 18, nearM: 20, hysteresisM: 3,
    paveScale: 2.5, // how much bigger the blocks of its paved fields are, so the bond still reads
    matScale: 2.2, // how much bigger the facets of its straw and mulch mats are
    keep: 3, // the light version keeps one leaf, blade or flower in this many, grown to cover the same area
    stoneLevel: 2 as const, stoneSkin: 3 }, // icosphere level of a far rock, and how many times fewer rings and sides a turned one gets
  fog: { start: 160, end: 420 }, // ends inside the streamed radius (3 chunks, 384 m) so the world edge never shows
  aerial: { lowSunMul: 0.78, fromDeg: 0, toDeg: 35 }, // aerial perspective: fog distances shrink to lowSunMul as the sun sinks (more air along the light path), full length above toDeg
  blueHour: { inDeg: [-12, -6] as const, outDeg: [-6, 1] as const, glowBoost: 0.3 }, // sun elevations where the blue hour rises and fades; lit windows and lamps glow this much brighter at its peak so they pop against the blue sky
  interiorLight: { nightMul: 0.72, dayMul: 1.08, skyTint: 0.25, leakFromDeg: -4, leakFullDeg: 24 }, // indoor fill follows the sky: dimmer after dark, brighter and tinted toward the sky color while daylight comes through the windows
  adminSpawnAhead: 6, // meters in front of an admin that a spawned car or helicopter is put down
  modes: { checkpointRadiusM: 8, targetsHintM: 400 },
  // Games on the lawns in good weather (src/systems/lawnGames.ts): 3 on 3 grass volleyball the player can join, with a football going around it.
  // key starts one on the closest lawn or calls it off. One starts by itself firstSec into a visit and gapSec after the last ended, between the hours, on a lawn spawnM meters away (another one each time), for playSec.
  // It packs up when the player is well out of reach of it, so the next one is on a lawn near them.
  // wet: rain, snowfall or lying snow (0..1) that is too much. drawM: people and nets show this close. leaveM: walking this far off the court is leaving the match.
  lawnGames: {
    key: "Digit0", joinKey: "KeyE", leaveKey: "KeyL", overKey: "Mouse2",
    firstSec: [15, 45] as const, gapSec: [45, 120] as const, playSec: [300, 540] as const, retrySec: 20, hours: [8.5, 19] as const, spawnM: [35, 450] as const,
    wet: 0.15, drawM: 150, popSec: 0.5, leaveM: 9, soundM: 45, turn: 9, walk: 1.5, run: 5.2, looksSeed: 1873,
    clear: { court: 13, football: 11 }, // meters around each that picnics leave free
    // Where: [x, z, yaw in degrees] on open grass, checked against the trees, paths and buildings by tests/unit/lawn-venues.test.ts. sides: how many other games share the lawn with the court.
    venues: [
      { name: "Alumni Lawn", court: [-98, -72, 60], football: [-108, -58, 60], sides: 2 },
      { name: "Wilson Lawn", court: [148, 70, 60], football: [130, 56, 150], sides: 1 },
      { name: "Wyatt Lawn", court: [349, -855, 45], football: [363, -833, 90], sides: 1 },
      { name: "Hank Ingram Lawn", court: [492, -841, 75], football: [512, -841, 165], sides: 1 },
      { name: "Commons Lawn", court: [506, -763, 105], sides: 0 },
      { name: "Peabody Esplanade", court: [362, -701, 60], football: [366, -679, 75], sides: 1 },
      { name: "Library Lawn", court: [153, -267, 90], football: [133, -287, 90], sides: 1 },
      { name: "Peabody lawn", court: [380, -525, 0], sides: 0 },
      { name: "Great Lawn", court: [-852, 0, 0], sides: 0 },
    ] as readonly { name: string; court: readonly [number, number, number]; football?: readonly [number, number, number]; sides: number }[],
    // Built by src/world/lawnGameProps.ts, meters: painted lines (lineStep apart where they bend with the grass, lift above it), a net netDrop tall of mesh squares, posts postOut past the lines.
    props: { lineW: 0.07, lineStep: 0.5, lift: 0.035, netDrop: 0.95, netPanel: 1.125, mesh: 0.16, tape: 0.07, stringW: 0.012, postOut: 0.5, postR: 0.04, guyOut: 1.1, ringR: 0.45, shadowAlpha: 0.35, spin: 14,
      white: [0.95, 0.95, 0.92] as const, string: [0.13, 0.13, 0.14] as const, post: [0.2, 0.21, 0.23] as const, gold: [0.93, 0.74, 0.16] as const, blue: [0.16, 0.3, 0.62] as const, leather: [0.42, 0.22, 0.12] as const,
      ring: { yours: [1, 0.78, 0.1], in: [0.95, 0.95, 0.95], out: [1, 0.22, 0.15] } as const },
    cheerSec: 2, easeSec: 0.1, promptM: 2.5, ringBack: 0.6, benchOut: 1.8, bodyR: 0.3, netR: 0.16, serveFrom: 0.8, // seconds of cheering after a point; of easing into a swing or a jump; how close to the lines E joins; where whoever you replaced waits; how far inside the back line you may serve from; ringBack: how far behind the back line its ring is
    // Catch: people on a circle of radius, who hold it for holdSec, throw at speed m/s (peak m above the hands), up to lead m off the catcher, who sets off breakSec before.
    football: { people: 2, radius: 8.5, lead: 2.4, holdSec: [1.2, 2.6] as const, speed: 13, peak: 1.7, breakSec: 0.3 },
    // The match. Gravity is a touch light so there is time to get under the ball. reach: heights the ball is met at (bump, set, spike), how far off a computer player still gets it,
    // and the human's, sideways and up from the feet. swingSec: a click counts for this long, so early is fine. miss: odds of a computer player fluffing it (hardPace: a ball this fast is hard).
    // overhead: a ball met higher than this over the feet is played with the hands. drawSec: the least time an arm takes to swing. cocked: how long before a spike the arm is all the way back, where it waits for the click. lunge: m/s the human is helped to the right spot for a swing. stand: how far from the feet each touch
    // is met. loose: people do not step for less. room: how far they keep from a teammate going for the ball. square: seconds before and after a touch they face it. serve.held and met: the ball in the hands and where it is hit,
    // tossSec after it goes up. backSec: it is thrown back to the server in an arc backUp high.
    // apex: how high each lob peaks. react: seconds to read a hit. humanBias, wantBias: meters closer the human and whoever it was played to count as. aim: landing depths past the net and the camera tilt between them.
    volley: { width: 8, length: 16, netH: 2.3, netClear: 0.18, ballR: 0.11, gravity: 8, bounce: 0.45, points: 11, cap: 15, deadSec: 2.4, winSec: 5,
      walk: 2.6, run: 4.6, turn: 10, hop: 5.1, hopGravity: 20, react: [0.16, 0.46] as const, letGo: 0.85, humanBias: 0.8, wantBias: 2.5, setOdds: 0.8, looks: 3,
      reach: { bump: 0.9, set: 1.96, spike: 2.68, npc: 0.8, human: 1.4, up: 2.85, overhead: 1.4 }, swingSec: 0.32, drawSec: 0.08, cocked: 0.1, lunge: 4.5, loose: 0.35, room: 1.5, square: 0.4,
      stand: { bump: { ahead: 0.5, side: 0 }, set: { ahead: 0.16, side: 0 }, spike: { ahead: 0.28, side: 0.18 }, serve: { ahead: 0.24, side: 0.18 } }, spikeJump: 0.3, spikeFrom: 3.6, spikeSpeed: { human: 17, npc: 12.5 },
      apex: { pass: 4.6, set: 4.6, setHuman: 5.4, over: 4.4 }, miss: { easy: 0.04, hard: 0.36, long: 0.08, net: 0.05 }, hardPace: 8,
      serve: { npcSec: 1.4, waitSec: 15, apex: 4.4, short: 7, long: 20, error: 0.06, chargeSec: 1.1, tossSec: 0.55, backSec: 0.8, backUp: 1.6, held: { ahead: 0.34, side: -0.04, up: 1.08 }, met: { ahead: 0.24, side: 0.18, up: 2.06 }, zoneSteps: 50, clear: 0.28 }, aim: { deep: 7, short: 2.6, level: 0.05, range: 0.5, assist: 1.6 },
      // The camera while playing (src/sim/volleyView.ts): it eases to the ball at rate per second, and waits holdSec after the mouse moves, then takes blendSec to get going again. Within leadFar m it looks up to
      // lead m past the ball, over the net. pitchShare: how much of the way up to the ball it tilts, so the ring on the grass stays in view. serveSec: turning to the net to serve. aimInside: hits nobody aimed stay this far in.
      cam: { rate: 4.5, holdSec: 0.8, blendSec: 0.4, lead: 3, leadFar: 5, pitchShare: 0.6, pitchMin: -0.25, pitchMax: 0.3, pitchRest: -0.08, serveSec: 1.2, aimInside: 0.8 } },
  },
  // Spikeball, 2 on 2 at its ring (src/systems/spikeball.ts, rules in src/sim/spikeballSim.ts). joinM: how far outside the ring E still joins. Meters, seconds, radians. Gravity is a touch light, as in volleyball, so there is time to get to the ball.
  spikeball: {
    joinKey: "KeyE", leaveKey: "KeyL", nowKey: "Mouse2", joinM: 0.5, drawM: 120, leaveM: 9, clearM: 6, looksSeed: 4177,
    netH: 0.22, netR: 0.46, rimW: 0.035, ballR: 0.065, solidH: 0.3, // rimW: how far in from the edge a ball catches the rim
    gravity: 8, bounce: 0.45, roll: 0.55, points: 11, postR: 2.1, // first to points, by two. postR: how far out everyone stands for a serve
    run: 4.5, walk: 2.4, turn: 11, react: [0.14, 0.38] as const, npcReach: 0.35, settleSec: 0.06, faceSec: 0.32, strokeSec: 0.45, followSec: 0.2, // settleSec: feet are there this long before the hit. faceSec: turning to the net before it. followSec: hardly moving after it
    // A serve: tossed from hold to meet (right, ahead, up from the feet), hit at speed. short and long: how far a tap and a full meter go. power: how it comes off the net.
    serve: { hold: [-0.12, 0.36, 1.05] as const, meet: [0.2, 0.44, 1.35] as const, tossSec: 0.42, speed: 7.5, short: 0.7, long: 2.9, power: 0.25, npcSec: 1, waitSec: 20, spread: 0.12, error: 0.07, zoneSteps: 50, chargeSec: 1.2, fromM: 1.75 },
    pop: { out: [2.3, 5.4] as const, up: [5, 4.2] as const }, // off the net, for the softest and the hardest hit: speed away from it and upward
    meet: { low: 0.4, high: 1.9, soonest: 0.14, clear: 0.55, pass: 1.05, smash: 1.72 }, // heights a ball is played at, and the best ones. clear: not right over the net
    stand: { back: 0.42, side: 0.2 }, // the ball is met this far ahead and to the right
    pass: { netM: 1.1, apex: 2.5, human: 3, wild: 2.4 }, // netM: from the middle of the net. The rest are how high it goes, to a person too
    smash: { low: 0.9, high: 2.1, speed: [6.5, 11.5] as const, npc: 0.95, human: 0.85, cut: 0.85, offM: 0.1, farM: 2, lob: 0.5, second: 0.55, steal: 0.2, looks: 3 }, // from a higher ball it is harder, all the way up at high. cut: how far off straight across it can leave the net. farM: further out than this it goes to the partner
    miss: { easy: 0.07, hard: 0.5, smash: 0.1, wildM: 3.6, far: 1.6 }, // odds of a computer player fluffing it. far: a person's smash from farM out starts to miss, and always does this much further out
    human: { run: 5.5, bias: 0.25, stretch: 1.5, swingSec: 0.35, windSec: 0.11, lookSec: 0.16, arm: 0.5, lunge: 6, low: 0.25, high: 1.88 }, // swingSec: a click counts for this long, so early is fine. windSec: the arm comes up before the hit. arm, lunge: reach, and the step into it
    shape: { beside: 1.1, nearM: 1.6, apart: 0.6, backM: 2.5, room: 0.8, clear: 0.85 }, // where people stand in a rally: the partner beside the ball near the net, the other two opposite and further back
    deadSec: 1.5, winSec: 4.5, fetchSec: 8, pickM: 0.55, pickSec: 0.35, backSpeed: 6, backSec: [0.3, 0.9] as const, cheerSec: 1.6, benchM: 3.6,
    // How a body plays it (src/player/spikeballPose.ts). inSec, outSec: the hand comes in and goes away. back, on: how far it draws back and follows through.
    pose: { inSec: 0.26, outSec: 0.3, palmOut: 0.012, palmUp: 0.06, smash: { back: 0.42, on: 0.3 }, serve: { back: 0.36, on: 0.3 }, pass: { back: 0.26, on: 0.22 }, pick: { back: 0.2, on: 0.55 },
      fromH: 1.15, perM: 0.55, dropMax: 0.4, leanPerM: 1.05, smashLean: 0.22, twist: 0.35, ready: { drop: 0.06, lean: 0.14 } },
    // The camera looks in over the net, nudged toward the ball, aside of the player's back by an angle, and holds still when the player is right by the net.
    cam: { rate: 4, ballShare: 0.22, nearM: 0.7, farM: 1.7, aside: 0.2, pitch: -0.26, pitchPerM: 0.09, pitchMax: 0.12 },
    ringR: 0.4, strings: 13, net: [0.95, 0.74, 0.1] as const, string: [0.1, 0.1, 0.11] as const, leg: [0.12, 0.12, 0.13] as const, ball: [1, 0.86, 0.1] as const,
  },
  // Beer pong at the fraternity houses' tables (shared/pongTables.ts, src/systems/beerPong.ts, rules in src/sim/beerPong.ts). Meters, seconds, radians, m/s.
  // Table frame: x to the right and z ahead of whoever has side 0, y up from the floor.
  beerPong: {
    joinKey: "KeyE", leaveKey: "KeyL", cancelKey: "Mouse2", joinM: 2.9, showM: 45, looksSeed: 77, clearM: 0.5, // joinM: from the middle of the table. showM: cups and people are there this near
    ring: { color: [0.18, 0.9, 0.77], height: 0.9, radius: 2.5, farWidth: 0, sink: 0.2 } as const,
    table: { half: 0.42, end: 1.22, bounce: 0.74, grip: 0.92 }, // half: of its width. end: half its length. bounce, grip: speed kept up from it and along it
    ball: { r: 0.02, gravity: 9.81, hz: 240, maxSec: 3.2, floorBounce: 0.55, floorSec: 0.4 }, // floorSec: watched this long once it is on the floor
    // rimR, baseR: inside radius at the top and the foot. rim: how round the lip is. gap, row: between cups side by side and row to row. mid: from the middle of the table to the middle of a rack. fill: of the drink
    cup: { h: 0.12, rimR: 0.047, baseR: 0.031, rim: 0.003, gap: 0.104, row: 0.097, mid: 0.92, bounce: 0.42, fill: 0.4, wobbleSec: 0.35, wobble: 0.16 },
    perTurn: 2, rerackAt: [6, 3], // throws in a turn, both in gives them back. Racks close up once so few cups are left
    // A throw leaves from here, at this angle. near, far: how far an empty and a full meter reach. chargeSec: to fill it, then it empties again. okM: how much too far or too short the green covers. pullM, pull: a ball coming down this near a cup is led this share of the way to it
    throw: { from: [0.13, 1.62, -1.2] as const, angle: 0.88, near: 1.5, far: 2.9, chargeSec: 1.35, okM: 0.045, pullM: 0.075, pull: 0.6, releaseSec: 0.13, settleSec: 0.75 },
    aim: { x: 0.36, z: [0.6, 1.2] as const, sway: 0.075, swayRate: [1.7, 2.3] as const, ringR: 0.045 }, // how far from the middle a throw can be aimed. sway: how far the mark drifts with everything drunk
    // The one across the table. long, wide: usual miss along and across. wild: odds of an awful one, that many times worse. drunk: worse by this share a cup. learn: a miss makes the next one this much better. ahead: worse by this share for every cup they lead by past two
    ai: { thinkSec: [0.7, 1.5] as const, windSec: 0.75, long: 0.058, wide: 0.034, wild: { odds: 0.08, by: 3 }, drunk: 0.05, learn: 0.2, ahead: 0.12 },
    sec: { drink: 2.5, miss: 0.7, rerack: 0.8, over: 2.6, finish: 2.7 }, // over: cheering before the card comes up. finish: the winner downs what is left before Cook Out
    standM: 1.62, stepSpeed: 1.6, // where the players stand, from the middle, and the walk there
    fans: [[1.45, -0.55], [1.5, 0.5]] as const, // where those watching stand: out from the middle, along the table
    cam: { at: [0.64, 2.15, -2.5] as const, easeSec: 0.35, zoom: 0.88, aimZoom: 0.72, rate: 3.2, watchRate: 2.2 }, // at: where the third person camera stands, in the table frame: over the right shoulder. zoom, aimZoom: share of the field of view, and while we throw
    // Bodies (src/player/pongPose.ts), from the feet: x right, y up, z ahead. The ball at rest and drawn back, the cup in front of the chest.
    pose: { hold: [0.2, 1.18, 0.4] as const, wound: [0.22, 1.5, 0.12] as const, over: [0.1, 1.5, 0.66] as const, inHand: [0.12, 1.22, 0.36] as const, windDrop: 0.05, windLean: 0.1, throwRise: 0.03, throwLean: 0.12, drinkLean: -0.14, headBack: 0.42, tip: 1.75, fist: 0.075, palm: 0.052, pinch: 0.105,
      reach: [0, 0.16] as const, lift: [0.2, 0.36] as const, pour: [0.36, 0.52, 0.72, 0.8] as const, tossAt: 0.88, tossV: [-0.7, 2.6, -2.3] as const, sway: 0.11, swayRate: 1.5 },
    tipsy: { easeSec: 1.6, leaveSec: 45, homeSec: 25, roll: 0.05, rate: 0.9, bob: 0.03, body: 0.09, shade: 0.75 }, // leaveSec, homeSec: to sober up after walking off, and after Cook Out. roll: of the camera. body: of our own walk. shade: how dark the edges get
    // The winner passes out (src/systems/passOut.ts). down, wake: moves of the eyelids, seconds and how far shut. fallAt: seconds in, when the body starts to go. calm: with motion reduced.
    passOut: {
      blink: { down: [[0.35, 0], [0.34, 1], [0.12, 1], [0.45, 0.1], [0.38, 1], [0.16, 1], [0.6, 0.1], [1.3, 0.2], [0.45, 1]], fallAt: 2.2, wake: [[0.6, 0.35], [0.15, 0.35], [0.34, 1], [0.2, 1], [0.8, 0]] },
      calm: { down: [[1.5, 0], [0.9, 1]], fallAt: 0.3, wake: [[1.2, 0]] },
      fallSec: 1.15, fallPower: 2.4, bodyRad: 1.45, camRad: 0.62, liftM: 0.19, clearM: 2.5, // bodyRad, camRad: how far over the body and the camera go. liftM: half a body's width, to lie on the ground. clearM: looked at for room on each side
      backSec: 1.6, shutSec: 0.5, settleSec: 3, // backSec: the camera leaves the table. shutSec: dark at least this long once there. settleSec: to find a seat before the eyes open anyway
    } as const,
    colors: { cup: [0.82, 0.09, 0.08], inside: [0.95, 0.94, 0.92], drink: [0.93, 0.66, 0.2], ball: [1, 0.98, 0.94], mark: [1, 0.86, 0.2], good: [0.1, 1, 0.45] } as const,
  },
  // Where volleyball, frisbee catch and spikeball are walked up to: a ring in the world and on the maps, on open ground checked by tests/unit/lawn-venues.test.ts.
  // apartM: how far any of their rings keeps from every other sport ring (src/ui/sportMarks.ts), one of the same sport too.
  sportSpots: {
    showM: 250, // the rings are drawn this near
    apartM: 70,
    // courts: where each ring is, at the end line of a court of its own. yaw: degrees the ring looks over that court. name: the lawn, which packs up for a disc golf round if it shares the course's name.
    volleyball: { ring: { color: [1, 1, 1], height: 1.1, radius: 2.5, farWidth: 0, sink: 0.2 }, courts: [
      { name: "Great Lawn", x: -852.1, z: -69.1, yaw: 45 }, // Centennial Park
      { name: "Parthenon lawn", x: -960.4, z: 109.7, yaw: 60 },
      { name: "Croquet Cafe lawn", x: -1034.3, z: 263.8, yaw: 75 },
      { name: "Centennial west lawn", x: -1199.9, z: 159.9, yaw: 315 },
      { name: "Scarritt-Bennett lawn", x: 461.9, z: -226.1, yaw: 45 },
      { name: "Aertson lawn", x: 445.9, z: 85.9, yaw: 45 },
    ] },
    // Frisbee catch with whoever is around, on each of frisbeeCatch.lawns.
    frisbee: { ring: { color: [0.36, 0.48, 1], height: 1.1, radius: 2.5, farWidth: 0, sink: 0.2 } },
    // Roundnet: a game at every spot. The how-to-play page starts at the first.
    spikeball: { ring: { color: [1, 0.31, 0.85], height: 1.1, radius: 2.5, farWidth: 0, sink: 0.2 }, spots: [
      { x: 370, z: -656 }, // Peabody Esplanade, by Payne
      { x: 452, z: -700 }, // by the Commons Center
      { x: 282, z: -814 }, // by West House
      { x: -192, z: -368 }, // by Vaughn House
      { x: -142, z: -448 }, // by the University Club
      { x: -876, z: 118 }, { x: -810, z: 80 }, // Centennial Park, the Great Lawn
      { x: -920, z: -142 }, // Centennial Park, by the Pavilion
      { x: -714, z: -46 }, // Centennial Park, east of the Great Lawn
      { x: -1000, z: -104 }, // Centennial Park, south of the Great Lawn
      { x: -740, z: 20 }, // Centennial Park, by the bandshell
      { x: -760, z: -100 }, // Centennial Park, by Musicians Corner
    ] },
  },
  // Frisbee catch (src/systems/frisbeeCatch.ts), one on each of the lawns, with disc golf's disc and throw. lawns: the middles of the circles they stand in, of this radius, checked for open grass by tests/unit/lawn-venues.test.ts. ringYaw: which way from the middle the ring is, the player's place. people: how many of them, at random.
  // drawM: they are there this near. leaveM: this far from the middle ends it. strength: full power as a share of disc golf's, which would clear the lawn.
  frisbeeCatch: {
    lawns: [
      { name: "Alumni Lawn", x: -156, z: -18 }, // the first one is where the guide sends people
      { name: "Kissam lawn", x: 67, z: 105 }, { name: "Centennial Park, south of the Parthenon", x: -1038, z: 60 }, { name: "Peabody Esplanade", x: 354, z: -733 }, { name: "Commons Lawn", x: 495, z: -793 },
      { name: "Centennial Park, Great Lawn", x: -907, z: 54 }, { name: "Centennial Park, west of the Parthenon", x: -1096, z: 150 }, { name: "Centennial Park, by the Croquet Cafe", x: -1153, z: 285 }, { name: "Centennial Park, south lawn", x: -985, z: -207 },
    ] as readonly { name: string; x: number; z: number }[],
    ringYaw: 1.89, radius: 6.3, people: [3, 6] as const, drawM: 110, leaveM: 32, clearM: 9, strength: 0.5, // clearM: around the middle, that picnics leave free
    run: 5, walk: 1.7, turn: 9, bodyR: 0.3, reactSec: 0.3, holdSec: [0.7, 1.6] as const, windSec: 0.55, toMe: 0.4, waitThrows: 3, // toMe: odds the next throw is to the player, who gets it for sure after waitThrows
    // toss: their own throws. loft: up from level. most: power. tries: halvings of the power until it arrives. wild: up to this far off, meters. wide: and now and then, by wideOdds, up to this far, for a friend to go after. lead: seconds of the player's run they throw ahead of, and the most meters.
    toss: { loft: 0.2, most: 0.6, tries: 12, sec: 5, wild: 1.5, wide: 5, wideOdds: 0.35, leadSec: 0.8, leadM: 3 },
    // reach: a disc is caught this many meters off, between low and high from the feet, or up to jump by leaping. best: the easiest height, fuss: what a meter off it is worth in meters of running.
    // closeM: out in front of the chest, where the hand meets it.
    // sec: the hand goes out this long before. blendSec: bringing it in.
    reach: { m: 0.95, low: 0.2, high: 2.05, jump: 2.4, best: 1.15, fuss: 0.8, sec: 0.38, hopFrom: 1.75, ahead: 0.5, side: 0.16, closeM: 0.55, blendSec: 0.34 },
    // dive: headlong for one that running does not reach. m: how much further than on foot that gets them, hopeM: they try it even when it falls this much short. low, high: of the disc. fuss: what it is worth in meters of running not to have to.
    // sec: before the catch they take off. arm: from the hips to the disc in the hand. catchM: from there it still sticks. mps: top speed in the air. lieH: of the hips, on the belly. slide: how fast that stops. lieSec, riseSec: down there, and getting up.
    dive: { m: 1.7, hopeM: 2.5, low: 0.12, high: 1.5, fuss: 3, sec: 0.42, arm: 1.12, catchM: 0.5, mps: 7, gravity: 9.8, hipMin: 0.3, hipMax: 1.05, lieH: 0.17, slide: 5, lieSec: 0.35, riseSec: 0.42, pitch: 1.48 },
    fumble: { odds: 0.07, back: 0.18, up: 1.5 }, // a friend drops one now and then: how much of its speed it keeps, going back, and how it pops up
    pick: { m: 0.95, friendM: 0.56, stopM: 0.44, side: 0.12, tilt: 0.4, lift: 0.05, stepMps: 2, sec: 0.45, blendSec: 0.55, speed: 1.5, regrabSec: 1.2, mineSec: 6, lostSec: 9 }, // picking up: how near (the player is walked the rest of the way, a friend walks it first), how long the hand goes down, up to what speed of the disc. stopM, side: where it lies from their feet. tilt, lift: the near edge comes up into the hand. mineSec: a friend leaves one meant for the player that long. lostSec: after that it comes back by itself
    saySec: 2.2, smileSec: 1.6,
  },
  // Tag (src/systems/tag.ts). outSec: seconds you may be outside the ring before you are out of the game. color marks the other players in the world and on the maps; markers grow past markerScaleM meters away. The wall follows the ground in `segments` steps.
  tag: { inviteKey: "KeyO", yesKey: "KeyY", noKey: "KeyN", quitKey: "KeyL", inviteRange: 3, radiusM: 40, outSec: 5, segments: 96, wallM: 1.2, wallAlpha: 0.35, markerLiftM: 2.5, markerScaleM: 15, highlightAlpha: 0.35, color: "#ff3326" },
  race: {
    maxSpeed: 25, // m/s: faster than this is not running or pedalling, even downhill
    ringM: 4, // radius of the start and finish rings
    color: "#3ddc84",
    ring: { color: [0.24, 0.86, 0.52], height: 1.1, radius: 4, farWidth: 0, sink: 0.2 },
    beam: { color: [0.24, 0.86, 0.52], height: 220, radius: 2.2, farWidth: 0.004, sink: 2 },
  },
  // Calling a ride to K1 Speed from EBI Circle (src/systems/rideHail.ts). Meters, seconds.
  rideHail: {
    spot: { x: -142, z: 0.8 }, // the ring, where the sidewalk meets the turnaround
    inM: 2.2, showM: 120, cancelM: 30, boardM: 4, // in the ring, how near it is drawn, walking off this far cancels, and how near the car you can get in
    ring: { color: [0.95, 0.19, 0.24], height: 1.1, radius: 2.2, farWidth: 0, sink: 0.2 },
    // In from West End on the drive (way/259811262), round the turnaround and back out. The car pulls up at point stopAt.
    path: [[-158.23, 69.07], [-151.65, 58.58], [-145.44, 47.49], [-130.53, 22.4], [-122.69, 9.45], [-122.69, 6.32], [-123.48, 3.98], [-124.95, 1.97], [-126.92, 0.49], [-129.23, -0.54], [-131.55, -0.77], [-133.93, -0.22], [-136.01, 0.82], [-137.6, 2.76], [-138.49, 4.91], [-138.76, 7.28], [-137.93, 10.44], [-135.58, 14.93], [-130.53, 22.4], [-145.44, 47.49], [-151.65, 58.58], [-158.23, 69.07]],
    stopAt: 13,
    speed: 17, brake: 6, creep: 0.6, // m/s, m/s^2, and the least it rolls while braking to the stop
    lookM: 3.5, clearM: 2.4, // it waits while the player is this near the spot that far ahead of it
    solidR: 1.1, color: [0.72, 0.7, 0.62],
  },
  // K1 Speed: the hall, its lobby desk and the race screen (src/systems/kartRace.ts). The race's own rules are in src/net/kart.ts.
  kartRace: {
    buildingId: "k1-speed", indoorY: 500, // higher than any hill: we are in an interior
    lightColor: [0.93, 0.96, 1], color: "#f0303c",
    holdSec: 2, coastSec: 2, // a marshal putting you back, and the roll after the flag
    thudFrom: 0.3, // share of the speed going into a barrier that thuds rather than scrapes
    minGapMps: 5, blueM: 10, wrongM: 6, jumpShowSec: 5, lampM: 0.4,
    dial: { maxMph: 45, labelMph: 15 }, // the speedometer while in a kart
    // The attendant behind the check-in counter (src/systems/kartRace.ts): distance behind the desk spot, look/greet ranges, pause between greetings, wave length, turn rate, look seed and lines.
    deskHost: {
      backM: 2.35, lookM: 6, greetM: 5, cooldownSec: 18, waveSec: 2, turnRate: 6, seed: 9401,
      lines: [
        "Welcome to K1 Speed! Check in right here.",
        "Helmets provided, ego optional.",
        "First lap is free. The wall is also free.",
        "Press E at the desk to get on the next grid.",
        "No bumping. Yes, we know what you're thinking.",
      ] as const,
    },
  },
  // Quests (src/systems/quests.ts, src/quests/). Meters, seconds, radians.
  quest: {
    color: "#d7ff3e",
    ring: { color: [0.84, 1, 0.24], height: 1.1, radius: 2, farWidth: 0, sink: 0.2 },
    beam: { color: [0.84, 1, 0.24], height: 220, radius: 1.6, farWidth: 0.004, sink: 2 },
    showM: 120, hideM: 20, // the giver and the standing prop are built this near, and the giver goes that much further out
    arriveM: 1.9, pickM: 2.8, // pickM is past a door's reach, so there is always a spot where E means the fridge
    jumpM: 10, // moving this far in one frame is a teleport, which leaves the fridge behind
    beamOffM: 14, // no beam this close
    foundM: 100, foundSec: 6, // the first time the player is this near the giver, a call for help drops in for this long
    mark: { overGiver: 2.3, overFridge: 0.3, overThief: 0.95, bob: 0.06, bobRate: 3, spin: 1.6 },
    wave: { nearM: 4, farM: 30, everySec: 7, sec: 2.2 },
    // The mini-fridge: its size, how solid it is, the fastest you can go with it (a sprint is student.sprint) and how much slower you turn.
    // Carried, its back is gap clear of the hips so the knees have room, its foot is up above the ground, and it tips toward you. grip: where the
    // hands hold its sides, up from its foot and in from the back edge, with pad between wrist and side. It is set down at the spot beside you.
    fridge: { w: 0.8, h: 1.1, d: 0.7, r: 0.5, maxSpeed: 4.6, turn: 0.5, gap: 0.45, up: 0.34, tip: 0.15, aheadFirst: 0.95, upFirst: -0.3, maxLift: 0.45, liftRate: 10,
      grip: { up: 0.8, in: 0.07, pad: 0.035 }, beside: { x: -0.95, z: 0.45 }, sameFloorM: 0.6,
      // Picking up and setting down: seconds, more for each meter it has to come, a hop over whatever is between past hopFromM, and how far you bend.
      move: { sec: 0.4, perM: 0.12, hopFromM: 1.3, hopPerM: 0.6, stoop: 0.5 },
      pose: { armOut: 0.3, outR: 0, lean: -0.1, twist: 0, roll: 0, curlL: 0.2, curlR: 0.2, indexL: 0.2, indexR: 0.2 } },
    give: { armL: 1.35, armR: 1.35, elbowL: 0.15, elbowR: 0.15, armOut: 0.2, lean: 0.22 }, giveSec: 1.1, giverTurn: 0.45, roomM: 1.95, stepMps: 1.3, // the volunteer shoves it over, and steps back to leave roomM for it
    card: { sec: 0.4 }, // how long the ID card takes back to your hand
    // The squirrel: far faster than a sprint, so it darts off, waits, and is caught by cutting it off or at its last stop. It lets you come noticeM near, rests restSec at each stop, and takes stealSec over the theft.
    thief: { build: 1, scale: 1.7, noticeM: 7, speed: 13, restSec: 0.1, stealSec: 1.6, grabM: 1.7, besideM: 0.75, hop: { at: 0.3, sec: 0.5, h: 0.75 } }, // it stops besideM from you and hops for the card
    outro: { sec: 16, stareSec: 6, hang: -0.36, hangRate: 8 }, // hang: how the lanyard swings clear of the chest when it sits up
  },
  // Dashes on the track (shared/track.ts, src/systems/trackDash.ts). Meters, seconds.
  dash: {
    ring: { color: [1, 0.36, 0.45], height: 0.9, radius: 2, farWidth: 0, sink: 0.2 }, showM: 250, // the start rings, this wide and drawn this near
    ringLane: 4, // the lane the start rings are in
    countSec: 3, backM: 0.3, stepSpeed: 6, steerRate: 6, gazeRate: 5, // the walk to the line during the count
    maxAvgMps: 13, slackSec: 3, relayReachM: 30, // what the relay counts: fastest average, clock difference, and how near the line the runner must be
  },
  // Field goals at FirstBank Stadium (src/modes/kick.ts, src/systems/fieldGoal.ts). The posts themselves are stadium.field. Meters, seconds, radians.
  fieldGoal: {
    grid: 9.2, // bearing of the field, the same as STADIUM_MASSING.grid
    turfY: -6.62, // world height of the turf, for the halos: the terrain under it is lower
    practiceTurfY: -0.81, // the same on the John Rich practice field: its terrain, level within 0.2 m
    haloM: 25, // how far out from the posts the halo lies
    halo: { color: [1, 0.78, 0.2], height: 1.1, radius: 4, farWidth: 0, sink: 0.2 }, showM: 400, // the race's ring in gold, drawn this near
    minM: 14, maxSlope: 1.2, leaveM: 12, // closest kick, sideways per meter out at the sharpest angle, and how far off the field ends it
    hardestM: 64, // the meter gets harder up to here (70 yards) and stays that hard
    // Shares of half the sector, and sweeps per second, from the closest kick to the hardest.
    zone: { near: 0.5, far: 0.16, upright: 1.2 }, // upright: this many times wider on a phone held upright, where the meter is narrow
    sweep: { near: 0.6, far: 1.5 },
    // The colors of the zone from the edge in: how much of it each reaches out to, and its points. perfect is a share of half the sector, the same
    // sliver from any distance. A kick is worth yards squared / perYard2 (up to hardestM) x ring points x the stack: more for each green in a row, a perfect counts as two.
    rings: { red: { share: 1, points: 1 }, orange: { share: 0.78, points: 2 }, yellow: { share: 0.56, points: 3 }, green: { share: 0.34, points: 5 } },
    perfect: { half: 0.02, points: 10 }, perYard2: 10, stack: { step: 0.25, max: 3 },
    // The kick: launch angle, how far over the bar it aims, the gap left to the post at the edge of the zone, how far outside the upright's
    // middle the nearest miss goes, how wide the worst one is, and how much speed it loses.
    gravity: 9.81, loft: { near: 0.87, far: 0.75 }, over: { near: 2.6, far: 1.6 }, cleanM: 0.06, doinkM: 0.05, missRad: 0.42, softShare: 0.3,
    ball: { radius: 0.085, halfLength: 0.14, teeY: 0.175, lean: -0.14, backspin: 15 },
    bounce: { turf: 0.55, post: 0.5, keep: 0.62, scatter: 1.3, minUp: 0.7, drag: 3.2, lieSpeed: 0.8, lieRate: 7 },
    stepSec: 1 / 240, liveSec: 10, // physics step, and how long a ball keeps moving at most
    // The kicker, right footed: the ball goes down ahead of the feet, then steps back and to the left, then the run up to the plant beside it.
    teeAhead: 0.6, stance: { back: 2.6, side: 1.5 }, plant: { back: 0.3, side: 0.14 }, stepSpeed: 2.4, stepMaxSec: 2.5,
    runSec: 0.95, runPower: 1.5, steerRate: 6, followSec: 0.6, followDrag: 5, retryM: 2.5,
    gazeRate: 5, gazeMaxPitch: 0.2, gazeRestPitch: -0.12, resultSec: 4,
    trail: { width: 0.07, length: 45, color: [1, 0.95, 0.8], alpha: 0.35 }, shadow: { radius: 0.13, alpha: 0.4, fadeM: 14 },
  },
  snow: { throwKey: "KeyF", pickupPitchDeg: 80, lookDownPitchDeg: -89, pickupReach: 2, pickupFloorTolerance: 0.3, pickupSnowMin: 0.15, projectileGravity: 9.81, projectileStepSec: 1 / 60, playerHitRadius: 0.37, seatedHitScale: 0.65, playerHitCenters: [0.37, 0.86, 1.35] as const, projectileSegments: 6, durationSec: 60, npcCount: 12, npcSpeed: 1.4, npcTurn: 1.2, npcHitRadius: 0.9, stunSec: 1.5, ringMin: 12, ringMax: 45, leash: 70, ballSpeed: 18, ballGravity: 9, ballRadius: 0.12, cooldownSec: 0.35, maxBalls: 12, ballLifeSec: 4 },
  // How each ride handles (RideSpec in src/player/moves.ts, SPECS in src/player/rideFit.ts). offRoad: share of its top speed it keeps on grass and dirt.
  // climb: share of an uphill's pull it feels. land: share of the speed a hard landing takes. airTurn: how many times quicker it turns in the air.
  // rattle: how far the frame shakes on rough ground at top speed, rad. kick: pushed along by foot, one push every sec, the foot on the ground from and to these shares of it.
  scooter: { maxSpeed: 8, reverse: 2, accel: 5, stallMin: 1.5, brake: 12, curbBump: 0.15, turnRate: 1.9, hopHeight: 0.5, drag: 1.5, offRoad: 0.5, climb: 0.7 }, // electric: quick off the line and quick to stop
  bike: { maxSpeed: 10, reverse: 2, accel: 3.5, stallMin: 1.5, brake: 8, turnRate: 1.5, hopHeight: 0.3, drag: 1, offRoad: 0.75 }, // the city bike, a bit of everything
  rideTypes: {
    roadBike: { maxSpeed: 13, reverse: 2, accel: 3.2, stallMin: 1.5, brake: 7, turnRate: 1.15, hopHeight: 0.15, drag: 0.6, offRoad: 0.4, climb: 0.85 },
    mountainBike: { maxSpeed: 9.5, reverse: 2, accel: 3.8, stallMin: 1.5, brake: 9, turnRate: 1.6, hopHeight: 0.5, drag: 1.1, offRoad: 1, climb: 0.3, land: 0.4 },
    cruiser: { maxSpeed: 9, reverse: 2, accel: 3.3, stallMin: 1.5, brake: 5, turnRate: 1.35, hopHeight: 0.15, drag: 0.15, offRoad: 0.65 },
    bmx: { maxSpeed: 8.7, reverse: 3, accel: 5.5, stallMin: 1.5, brake: 10, turnRate: 2.3, hopHeight: 1, drag: 1.1, offRoad: 0.85, land: 0, airTurn: 3.2 },
    kickScooter: { maxSpeed: 7.4, reverse: 1.5, accel: 8, stallMin: 1.5, brake: 12, turnRate: 2.8, hopHeight: 0.7, drag: 0.6, offRoad: 0.55, climb: 0.6, kick: { sec: 0.8, from: 0.25, to: 0.6 } },
    trailScooter: { maxSpeed: 11, reverse: 3, accel: 3.6, stallMin: 1.5, brake: 6, turnRate: 1.2, hopHeight: 0.25, drag: 1.2, offRoad: 1, climb: 0.3, land: 0.5, rattle: 0.03 },
  } as const,
  // Soft ground under a ride: snow counts this much of what grass does, drag is m/s2 on something with no offRoad at all, a deck this far over the ground is not grass, and how often it looks.
  softGround: { snow: 0.5, drag: 6, deckM: 0.5, everySec: 0.1, rattleHz: [23, 17] as const },
  // Leaning is steering: the heading follows the lean, which eases in at carve per second. tip: how far the nose dips when pushed on, rad.
  onewheel: { maxSpeed: 8.5, reverse: 4, accel: 3.4, stallMin: 1.5, brake: 5, turnRate: 2.5, hopHeight: 0.22, drag: 0.6, offRoad: 0.9, climb: 0.7, carve: 4, leanAngle: 0.34, tip: 0.1 },
  // Parked rides, meters east and north of the spawn point. Press E nearby to mount, E again to hop off.
  rides: { mountRange: 2, verticalReach: 2.2, callDistance: 1.6, dismountSide: 1.2, rackOffset: 0.8, steerAngle: 0.45, leanAngle: 0.2, steerRate: 8, clearR: 0.3, kissamEvery: 3, cullDist: 80, cullEverySec: 0.25, racks: [
    { kind: "scooter", dx: 6, dz: 0 }, { kind: "kickScooter", dx: 7.2, dz: 0 }, { kind: "trailScooter", dx: 8.4, dz: 0 },
    { kind: "roadBike", dx: -6, dz: 0 }, { kind: "mountainBike", dx: -7.2, dz: 0 }, { kind: "cruiser", dx: -8.4, dz: 0 }, { kind: "bmx", dx: -9.6, dz: 0 },
  ] as ReadonlyArray<{ kind: "scooter" | "kickScooter" | "trailScooter" | "roadBike" | "mountainBike" | "cruiser" | "bmx"; dx: number; dz: number }>,
    // Onewheels left beside a walk, in world meters (tests/unit/onewheel.test.ts checks each spot).
    onewheels: [
      { x: -72.6, z: -44, yaw: -2.13 }, // Alumni Hall, near where the player starts
      { x: 25.4, z: -25.4, yaw: -2.1 }, // Kirkland Hall
      { x: 37.4, z: -218, yaw: -1.44 }, // Buttrick Hall
      { x: -107.2, z: -158, yaw: 0.45 }, // Sarratt Student Center
      { x: 248.5, z: -240.2, yaw: 1.64 }, // Heard Library
      { x: 32, z: -317.5, yaw: 2.17 }, // Featheringill Hall
      { x: -216.2, z: -339.1, yaw: -2.11 }, // Branscomb Quad
      { x: -365.8, z: -340.4, yaw: -0.54 }, // Memorial Gym
      { x: -395.6, z: -164.4, yaw: -2.1 }, // Zeppos College
      { x: 124.4, z: 151.6, yaw: -2.84 }, // Kissam Center
      { x: 198.3, z: -117.3, yaw: 0.32 }, // Owen School of Management
      { x: 341.2, z: -616.5, yaw: -3.04 }, // Peabody Library
      { x: 455.3, z: -723.7, yaw: 0.78 }, // Commons Center
      { x: 373.4, z: -883.8, yaw: 2.54 }, // Wyatt Center
      { x: -520, z: -809.3, yaw: -1.46 }, // Recreation Center
      { x: -326, z: -1015.5, yaw: -1.46 }, // Blair School of Music
    ] as ReadonlyArray<{ x: number; z: number; yaw: number }> },
  // Slopes under cars, bikes and scooters (src/vehicles/slope.ts). gravity is a bit over real so rolling downhill feels quick.
  // deadGrade ignores lawn bumps, maxGrade caps cliff faces, climbCap is the most a hill holds back someone on the throttle.
  // rideTop is how far past their own top speed bikes and scooters can roll, contact how near the ground the wheels must be, and
  // restSlack the extra gap under a vehicle leaning on a bank that still gets drawn down onto the ground, restMax the most it is
  // ever drawn down.
  hills: { gravity: 14, deadGrade: 0.035, maxGrade: 1.2, climbCap: 3, rideTop: 2.2, contact: 0.8, holdSpeed: 1, restSlack: 0.3, restMax: 2 },
  // Cars, bikes and scooters leaving the ground (src/vehicles/airtime.ts). gravity m/s2 is lighter than on foot for hang time.
  // launchBoost multiplies the climb speed above minLaunch m/s at take off: 1 is pure physics. The wheels count as off the ground
  // after liftOffSec without contact. maxSlope is the steepest climb a vehicle can carry into the air (rise over run).
  airtime: {
    gravity: 13, terminal: 30, launchBoost: 1.35, minLaunch: 1, liftOffSec: 0.12, climbSmoothSec: 0.05, maxSlope: 0.6, maxDrop: 1.2,
    maxPitch: 0.55, pitchMinSpeed: 4, pitchRate: 10, // nose angle limit rad, and how fast it eases to the ground or the flight path
    airSteer: 1.2, airYawDamp: 0.5, airYawMax: 1.6, // turning in the air: rad/s2 from the steer keys, damping 1/s, cap rad/s
    softLanding: 5, landLossPerSpeed: 0.015, landLossMax: 0.25, // a touchdown faster than softLanding m/s costs forward speed
    thudSpeed: 4, thudFullSpeed: 14, squat: 0.5, // landing sound from thudSpeed, full at thudFullSpeed; car body squat as a share of the camera dip
    rampStep: 0.6, // the most a ramp can raise anything in one physics step; a taller face is a wall
  },
  // Stunt ramps (src/vehicles/ramps.ts, drawn by src/world/rampMesh.ts): foot middle x east, z north; yaw is the way up, 0 north.
  // Never on campus: these are all in Centennial Park, across West End Avenue.
  ramps: [
    { x: -770, z: 84, yaw: 0, length: 9, width: 5.5, height: 2.6 },
    { x: -758, z: -114, yaw: 1.571, length: 9, width: 5.5, height: 2.6 },
    { x: -716, z: 54, yaw: 5.498, length: 6, width: 4.5, height: 1.8 },
    { x: -788, z: 72, yaw: 0, length: 3.5, width: 3, height: 1.1 }, // bike sized, beside the first
    { x: -626, z: -120, yaw: 1.571, length: 3.5, width: 3, height: 1.1 }, // bike sized
  ] as ReadonlyArray<{ x: number; z: number; yaw: number; length: number; width: number; height: number }>,
  rampLook: { segments: 8, skin: 0.02, sink: 0.1, plank: [0.62, 0.45, 0.26], plankDark: [0.55, 0.39, 0.22], side: [0.3, 0.22, 0.14], lip: [0.95, 0.45, 0.08] } as const,
  // The player's car physics (src/vehicles/carPhysics.ts). Mass kg, inertia kg m^2, lengths m, forces N, rpm, angles rad.
  carPhysics: {
    mass: 1300, inertia: 2000, cgToFront: 1.2, cgToRear: 1.5, cgHeight: 0.55, substeps: 4,
    // Tires: grip mu (times the surface), force peaks at peakSlip and falls toward slide times peak as the tire slides.
    mu: 1.7, peakSlip: 0.14, slide: 0.85, slideDecay: 1.5,
    surface: { road: 1, grass: 0.75, snow: 0.5 }, // grip multipliers; snow blends in with the weather's snow amount
    // Engine and gearbox. torqueCurve is [rpm, N m] points. Shift up above shiftUpRpm, down below shiftDownRpm (Loaded: on throttle).
    torqueCurve: [[1000, 240], [2500, 310], [4000, 350], [5500, 330], [6500, 290]] as ReadonlyArray<readonly [number, number]>,
    idleRpm: 900, shiftUpRpm: 6000, shiftDownRpm: 2000, shiftDownRpmLoaded: 3000,
    ratios: [3.3, 2.1, 1.5, 1.15, 0.92] as readonly number[], reverseRatio: 3.2, finalDrive: 3.7, wheelRadius: 0.33, efficiency: 0.85,
    maxSpeed: 40.23, reverseSpeed: 5, limiterBand: 2, reverseBelow: 0.5, // top speed 90 mph, eased off over limiterBand m/s
    tractionControl: 0.95, // drive force never over this share of the rear grip, so a launch does not just spin the wheels
    // Brakes split brakeFront to the front. The handbrake drags the rear and cuts its sideways grip to handbrakeGrip.
    brakeForce: 16000, brakeFront: 0.65, handbrakeForce: 3500, handbrakeGrip: 0.28, engineBrake: 1200,
    // Loose rear (only while the handbrake is held): traction control is off and the car slides down to looseCrawl m/s before it
    // rolls like a toy. Rear sideways grip: handbrakeGrip coasting on the handbrake, and with throttle donutGrip at a standstill
    // rising to powerSlideGrip by powerSlideSpeed m/s; spinning tires keep at least spinLateral of it. The handbrake only drags
    // the rear when off the throttle.
    // Held donut and drift (Space, W and a steer key; see carStep): speed is kept, building to donutSpeed m/s at donutAccel m/s2
    // from slower; the path turns at donutYaw rad/s or as fast as a slide of driftLatG g allows at that speed, whichever is less;
    // the body swings out to donutSlip rad sideways at donutSettle 1/s. stability 1/s eases a car more than stabilityFrom rad
    // sideways back into line when the handbrake is let go.
    donutYaw: 3.2, donutSpeed: 8, donutAccel: 6, donutSlip: 0.8, donutSettle: 4,
    donutRevs: 2.2, donutRevsBelow: 300, // in a held slide the revs read as if the wheels turned donutRevs times faster, short of the shift
    driftLatG: 2.5, stability: 4, stabilityFrom: 0.1,
    donutGrip: 0.12, powerSlideGrip: 0.68, powerSlideSpeed: 15, spinLateral: 0.35, looseCrawl: 0.6,
    rolling: 0.015, aero: 0.42, // rolling resistance share of weight, air drag N per (m/s)^2
    // Steering: maxSteer at a standstill, divided by 1 + speed / steerFalloff; turns at steerRate rad/s; countersteer leans the wheels
    // into a slide by this share of the slide angle, so drifts can be caught on a keyboard.
    maxSteer: 0.7, steerFalloff: 16, steerRate: 5, countersteer: 0.35,
    // At speed full lock is also held to limitSteer times the angle the grip can just hold (so a held key turns as tight as the
    // road allows, washing a little wide rather than spinning). frontGrip and rearGrip scale each axle's grip.
    limitSteer: 1.7, rearGrip: 1.4, frontGrip: 1.15,
    rearHold: 0, // share of its sideways grip the rear keeps however hard it brakes or drives (off the handbrake)
    lowSpeed: 1.5, accelFilter: 8, // below lowSpeed m/s the car rolls without slip; accelFilter 1/s smooths the load shift
    scrapeLoss: 0.15, hitYawKeep: 0.3, // a wall hit keeps the motion along the wall less this share, and this share of the spin
    skidFrom: 0.8, skidMinSpeed: 3, // marks start at skidFrom times peakSlip, full strength by skidMinSpeed m/s
    bodyRollPerAcc: 0.0045, maxBodyRoll: 0.07, bodyPitchPerAcc: 0.003, maxBodyPitch: 0.05, // rad per m/s^2 of smoothed acceleration, capped
    chaseDriftShare: 0.55, chaseTurnAhead: 0.14, chaseShakeFrom: 30, chaseShakeAmp: 0.035, chaseShakePerSpeed: 0.003, // car chase camera v2
  },
  // The K1 Speed go-kart you drive (src/player/walker.ts mountKart, src/vehicles/kartContact.ts). radius: its collision circle.
  // colliderY: half height of the collider, kept low so it is widest at barrier height; clearance: how far it floats over the floor.
  // eye and camHeight: heights of the first and third person view; the chase camera turns to the kart's heading at camRate 1/s once
  // the mouse has rested camRestSec. A wall takes wallScrape of the speed into it and gives wallBounce back, and the nose swings
  // along the wall by wallAlign of the way each step. The driver's seat is kartModel.rider.
  // While in one, poses go out sendHz times a second and others are drawn delayMs in the past.
  kart: {
    radius: 0.65, colliderY: 0.35, clearance: 0.04, camDistance: 4.2, camHeight: 1.4, eye: 0.95, camRate: 7, camRestSec: 0.65,
    wallScrape: 0.25, wallBounce: 0.15, wallAlign: 0.25, wallMinSpeed: 0.3,
    tagHeight: 1.6, sendHz: 30, delayMs: 90, netSec: 0.05, // netSec: a typical trip through the relay. Others are drawn this and the delay ahead of what we last heard, so a bump happens to both at once
    // Karts touch as two circles each, offset meters ahead of and behind the middle. We move share of the overlap ourselves and
    // trade speed like equal weights with bounce springiness, never more than maxKick m/s at once.
    contact: { offset: 0.42, radius: 0.55, share: 0.5, bounce: 0.2, maxKick: 4 },
    helmets: [[0.85, 0.08, 0.08], [0.08, 0.3, 0.85], [0.95, 0.75, 0.05], [0.1, 0.6, 0.2], [0.95, 0.4, 0.05], [0.55, 0.15, 0.75],
      [0.05, 0.7, 0.75], [0.95, 0.3, 0.6], [0.9, 0.9, 0.9], [0.55, 0.8, 0.1], [0.08, 0.08, 0.1], [0.45, 0.05, 0.12]] as const,
  },
  // The kart's handling, same shape as carPhysics: 270 kg with the driver, electric (flat torque, one ratio), slicks on dusty
  // polished concrete, brakes on the rear.
  kartPhysics: {
    mass: 270, inertia: 80, cgToFront: 0.6, cgToRear: 0.47, cgHeight: 0.12, substeps: 4,
    mu: 1.18, peakSlip: 0.105, slide: 0.76, slideDecay: 1.5,
    surface: { road: 1, grass: 1, snow: 1 },
    torqueCurve: [[0, 46], [3200, 46], [5000, 30], [6500, 22]] as ReadonlyArray<readonly [number, number]>,
    idleRpm: 0, shiftUpRpm: 9000, shiftDownRpm: 0, shiftDownRpmLoaded: 0,
    ratios: [4] as readonly number[], reverseRatio: 2.5, finalDrive: 1, wheelRadius: 0.127, efficiency: 0.9,
    maxSpeed: 18, reverseSpeed: 3, limiterBand: 2, reverseBelow: 0.5,
    tractionControl: 0.95,
    brakeForce: 1600, brakeFront: 0, handbrakeForce: 700, handbrakeGrip: 0.45, engineBrake: 220,
    donutYaw: 3.2, donutSpeed: 5, donutAccel: 4, donutSlip: 0.6, donutSettle: 4,
    donutRevs: 1.5, donutRevsBelow: 300,
    driftLatG: 0.85, stability: 6, stabilityFrom: 0.1,
    donutGrip: 0.3, powerSlideGrip: 0.75, powerSlideSpeed: 9, spinLateral: 0.5, looseCrawl: 0.6,
    rolling: 0.02, aero: 0.3,
    maxSteer: 0.5, steerFalloff: 32, steerRate: 9, countersteer: 0.3,
    limitSteer: 1.65, rearGrip: 1.55, frontGrip: 1.15, rearHold: 0.98, // sharper turn-in and rear-only brakes, still stable on a key
    lowSpeed: 1.2, accelFilter: 10,
    scrapeLoss: 0.1, hitYawKeep: 0.5,
    skidFrom: 0.85, skidMinSpeed: 3,
    bodyRollPerAcc: 0.001, maxBodyRoll: 0.015, bodyPitchPerAcc: 0.001, maxBodyPitch: 0.012,
    chaseDriftShare: 0.4, chaseTurnAhead: 0.08, chaseShakeFrom: 99, chaseShakeAmp: 0, chaseShakePerSpeed: 0,
  },
  // The player's car (top speed 90 mph). radius is the collision radius, reverse the top backing speed, seated hides the rider.
  // Tire marks behind the player's car (src/vehicles/skidMarks.ts). A wheel marks while its skid amount is at least from;
  // strips are width m wide, a quad every minStep m, lift m above the ground. Up to maxQuads in a ring (one draw call), each dark
  // for lifeSec less fadeSec, then fading out. track is the wheel's distance from the middle. A jump over maxGap starts a new
  // strip; a wheel more than maxStep off the terrain marks at the car's own height. fadeHz: how often the fade is redrawn.
  skid: {
    from: 0.3, width: 0.24, minStep: 0.3, maxGap: 3, lift: 0.06, maxStep: 0.5, maxQuads: 2000, lifeSec: 4, fadeSec: 3,
    track: 0.79, alpha: 0.8, color: [0.03, 0.03, 0.035] as const, fadeHz: 15,
  },
  // Tire smoke off the rear wheels while they slide (src/vehicles/tireSmoke.ts). Starts at a rear skid of from and minSpeed m/s,
  // rate puffs a second per wheel by fullSpeed m/s. Each puff lives lifeSec (min, max) seconds, grows from size[0] to size[1] m,
  // drifts out at spread m/s and up at rise m/s2, height m above the ground. At most maxPuffs at once, in one draw call.
  tireSmoke: {
    from: 0.5, minSpeed: 2, fullSpeed: 10, rate: 18, maxPuffs: 300, lifeSec: [1, 1.8] as const, size: [0.5, 2.6] as const,
    spread: 0.8, rise: 0.6, height: 0.3, alpha: 0.45, color: [0.88, 0.88, 0.88] as const,
  },
  // Wheel trails for the player's bike, scooter and car (src/systems/wheelTrails.ts, math in src/vehicles/wheelTrailMath.ts).
  // snow: in snow every wheel lays a faint dark strip; none below minCover of ground snow, alpha scales with the cover. A quad every
  // minStep m, width m wide per ride, lift m over the ground (the road, walk and plaza ribbons stand up to 8 cm proud of the terrain), up to maxQuads in a ring (one draw call), each gone lifeSec after it
  // was laid. minSpeed m/s: slower than that lays nothing. maxGap: a jump farther than this starts a new strip. maxStep: a wheel
  // more than this off the terrain (bridge, deck) marks at the ride's own height. fadeHz: how often the fade is redrawn.
  // splash: rain spray behind the wheels. Needs rain of at least minRain (0..1); puffs a second per wheel by fullSpeed m/s (none
  // under minSpeed), drops live lifeSec (min, max) s, are size (min, max) m across, flick back by back and up by up m/s (both
  // scale with speed up to fullSpeed), spread m/s sideways, fall at gravity m/s2, start height m above the ground.
  wheelTrails: {
    snow: {
      minCover: 0.1, minSpeed: 0.4, lifeSec: 5, maxQuads: 2400, minStep: 0.4, maxGap: 3, lift: 0.1, maxStep: 0.5,
      alpha: 0.42, color: [0.3, 0.36, 0.5] as const, fadeHz: 20, zUnits: 60,
      width: { scooter: 0.07, bike: 0.1, onewheel: 0.16, car: 0.22 },
    },
    splash: {
      minRain: 0.25, minSpeed: 1.5, fullSpeed: 12, max: 260, lifeSec: [0.3, 0.55] as const, size: [0.07, 0.15] as const,
      back: [1, 4] as const, up: [1.2, 2.8] as const, spread: 1.1, gravity: 9.8, height: 0.04, alpha: 0.8, color: [0.82, 0.92, 1] as const,
      rate: { scooter: 26, bike: 38, onewheel: 42, car: 46 },
    },
  },
  // Round speedometer while driving a car (src/ui/speedometer.ts). mph per m/s. The needle reads 0 to maxMph, ticks every minorMph
  // and numbers every labelMph; the outer rpm ring runs to maxRpm, red past carPhysics.shiftUpRpm. The scale starts at startDeg
  // (SVG degrees, clockwise from +x) and sweeps sweepDeg; ringR and tickR are radii in a 200 unit dial.
  speedo: { mph: 2.23694, maxMph: 100, minorMph: 5, labelMph: 20, maxRpm: 7000, startDeg: 150, sweepDeg: 240, ringR: 88, tickR: 78 },
  car: { maxSpeed: 40.23, accel: 3.5, brake: 14, turnRate: 1.3, hopHeight: 0, stallMin: 2, drag: 2, reverse: 5, radius: 1.1, camDistance: 7.5, seated: true },
  // Cars cruising roads at least minRoadWidth wide. Distances are meters from the player unless noted.
  traffic: {
    count: 16, seed: 777, minRoadWidth: 6, spotSpacing: 12, range: 140, recycleRange: 170, spawnMin: 60, warmSec: 2, spawnAttempts: 40, gap: 12, levelM: 5, // levelM: a road this far above or below you is on another level
    speed: 7, limitShare: 0.65, minSpeed: 4, busy: 20000, quiet: 0.2, // limitShare of the posted limit is what cars drive, never under minSpeed; busy: cars a day that draws the most traffic, quiet the least share
    accel: 3, brake: 12, turnAngle: 0.6, brakeReach: 8, laneHalf: 1.6, patienceSec: 6, easeRate: 6, steer: 0.7, // steer: most sideways meters per meter driven
    enterRange: 3, exitSide: 2.1, axle: 1.35, colliderR: 1, colliderH: 1.5,
    honk: { afterSec: 4, gapSec: 7, range: 45 }, // a car stopped this long honks, then again after the gap, when within range of you
    colors: [[0.72, 0.1, 0.1], [0.12, 0.25, 0.6], [0.88, 0.88, 0.86], [0.1, 0.1, 0.12], [0.9, 0.68, 0.1], [0.45, 0.47, 0.5], [0.16, 0.36, 0.22]] as const,
    // Body types and where their wheels sit: axleF and axleR m along the car from its middle, wheelX m out from the centerline, wheelR the tire radius.
    // Car i gets kinds[i % kinds.length], so the mix on the road follows this list (sedans and hatches most common).
    models: {
      sedan: { axleF: 1.35, axleR: -1.35, wheelX: 0.79, wheelR: 0.34 },
      hatch: { axleF: 1.3, axleR: -1.2, wheelX: 0.76, wheelR: 0.32 },
      suv: { axleF: 1.45, axleR: -1.45, wheelX: 0.84, wheelR: 0.38 },
      pickup: { axleF: 1.7, axleR: -1.6, wheelX: 0.86, wheelR: 0.39 },
      van: { axleF: 1.6, axleR: -1.55, wheelX: 0.86, wheelR: 0.36 },
      shuttle: { axleF: 2.35, axleR: -2.1, wheelX: 0.98, wheelR: 0.42 },
    },
    kinds: ["sedan", "hatch", "suv", "sedan", "pickup", "hatch", "van", "suv"] as const,
    shuttle: { color: [0.93, 0.92, 0.88] as const, everyM: 170, dwellSec: 8, clearM: 26, doorSide: 1.9, doorZ: 2.2, boardM: 16, board: 3, off: 2, missM: 30, missSec: 2.6 }, // the campus shuttle: meters between stops, seconds at one, and who gets on, off or misses it
  },
  // Parking lots round campus (src/props/parkingLot.ts, public/world/parking.json), m. sparse: a lot whose own lanes fill less than this share of it gets
  // rows of ours. share: stalls with a car. near and far: full cars this close, plain ones that far. piece: a big lot is shown in squares of this size.
  parkingLots: { stall: { width: 2.7, length: 5.2 }, aisle: 6.6, sparse: 0.22, share: 0.42, near: 32, far: 190, piece: 48, line: 0.1, clearWall: 0.5, clearRoad: 0.4 },
  // Cars standing in the bookstore lot (src/world/shopLotCars.ts). share is how many of the marked bays are taken, jitter (m) and skewDeg
  // keep the row from looking stamped, axle is how far from its middle a car touches the ground and carries a collider.
  parkedCars: {
    grid: 58.7, share: 0.62, jitter: 0.3, skewDeg: 5, axle: 1.35, lift: 0.1, colliderR: 0.95, colliderH: 1.5, viewDistance: 260,
    kinds: ["sedan", "suv", "hatch", "suv", "sedan", "pickup"] as const,
    colors: [[0.9, 0.9, 0.89], [0.12, 0.12, 0.14], [0.55, 0.57, 0.6], [0.8, 0.81, 0.83], [0.16, 0.24, 0.4], [0.5, 0.1, 0.1], [0.3, 0.32, 0.34]] as readonly (readonly [number, number, number])[],
  },
  // A drivable Formula SAE car after the Vanderbilt Motorsports photos, parked on the lawn south of Featheringill (src/world/fsaeMesh.ts).
  // Wheelbase 1.55 m and track 1.24 m like a typical student car. park: building grid frame (grid bearing, u, w) and yawDeg off the +w
  // direction; colliderR covers each axle. Uses the normal car physics.
  fsae: {
    axleF: 0.775, axleR: -0.775, wheelX: 0.62, wheelR: 0.24, colliderR: 0.75, colliderH: 1.1,
    body: [0.06, 0.06, 0.07] as const,
    // Lettering after the team photos (src/world/fsaeDecals.ts): plain text in a generic serif, not the university's logo.
    decals: { name: "VANDERBILT", nickname: "SHAKE AND BAKE", number: "83", tire: "RACING SLICK" },
    park: { grid: 5.9, u: -421, w: 0, yawDeg: 0 }, label: "Drive FSAE car",
    rider: { back: 0.35, hipY: 0.24 }, // the driver's hips: meters behind the car physics point and above the ground
  },
  // The electric rental kart and helmet of the K1 Speed hall (src/world/kartMesh.ts, src/world/kartDecals.ts), after photos of the OTL Superleggero.
  // The origin is the center of mass, comBack meters behind the middle of the wheelbase; everything else here is measured from the origin.
  // rearWide: how much wider the rear tires are. steer: the steering wheel's middle, tiltDeg its top leans forward. maxSteer and wheelTurn: radians
  // the front tires and the steering wheel turn at full lock. rider: the driver's hips, back behind the origin and hipY above the ground.
  // helmetUp: the middle of the head (the helmet's origin) above the avatar's head joint, in the joint's own units.
  kartModel: {
    comBack: 0.065, axleF: 0.6, axleR: -0.47, wheelFX: 0.5, wheelRX: 0.52, wheelR: 0.13, wheelW: 0.125, rearWide: 1.4,
    length: 2.03, width: 1.4, maxSteer: 0.45, wheelTurn: 0.7,
    steer: { y: 0.53, z: 0.345, halfW: 0.195, tiltDeg: 32 },
    rider: { back: 0.1, hipY: 0.165 }, helmetUp: 0.18,
    gloss: 0.3, glossPower: 28, visorAlpha: 0.5, smoothCos: 0.78, // shine of the plastic, the visor's tint, and the cosine past which an edge stays sharp
    decals: { mark: "K1", word: "SPEED" }, // plain lettering, not the company's logo
  },
  // Junctions of roads at least minWidth wide. Both crossing roads at signalWidth or more get lights, others stop signs.
  // Multiplayer: the game joins the shared lobby. npcBase: share of the normal crowd kept in a room, and npcStep: each other player takes this much more off, down to npcMin. dayMinutes: a game day in a room lasts this many real minutes (solo it is time.dayLengthMinutes). url is the relay server; ?mp=ws://localhost:8788/ws points the game at a local one.
  emotes: {
    key: "KeyG", deadZonePx: 18, cursorLimitPx: 110, easeSec: 0.22, releaseSec: 0.22,
    wheel: { inner: 78, outer: 160, margin: 6, gap: 0.035 }, // ring radii in the drawing's own units; the middle stays see-through
    duration: { wave: 2, clap: 2.4, cheer: 2, dance: 4, point: 2.5, laugh: 3.2, crawl: 8, sixSeven: 3.5, feedToss: 1.3, feedHand: 18, kick: 1.1, scuba: 5, tongue: 3.8, aura: Infinity }, // feedHand is cut short when the squirrel is done, aura holds until the player moves
    // Radians, meters and seconds; rates are radians per second. palm: forearm turn that sets which way the palm faces.
    wave: { arm: 2.5, elbow: 0.6, out: 0.3, swing: 0.22, rate: 11, shrug: 0.3, palm: -1.5, flick: 0.45, lag: 1, lookIn: 0.15 },
    // arm, elbow, out, turn bring the palms together in front of the chest; open turns the arms back out between claps.
    clap: { arm: 0.8, elbow: 0.9, out: 0.2, turn: -0.55, open: 0.4, rate: 15, uneven: 0.6, unevenRate: 3.1 },
    // A sidelong grin until outAt, then the face opens up and the tongue wags side to side while the eyes roll up from rollAt.
    // The head shakes slower than the tongue: the body's easing would swallow anything as quick.
    tongue: { outAt: 0.6, outSec: 0.18, rate: 42, rollAt: 1.1, rollSec: 0.5, glance: 0.8, lean: 0.2, neck: -0.15, shrug: 0.2, shake: 0.45, shakeRate: 17, mouth: 1, wide: 0.4, eyes: -0.35, brows: [0, 1] as const, scowl: -0.7 },
    cheer: { loadSec: 0.22, riseSec: 0.28, drop: 0.09, knee: 0.35, lean: 0.14, arm: 2.75, swing: 0.3, elbow: 0.35, out: 0.3, rate: 9, stagger: 1.8, shrug: 0.3, chest: -0.15, mouth: 0.8 },
    dance: { rate: 7, lag: 0.7, arm: 1.1, swing: 0.8, elbow: 1.2, out: 0.35, twist: 0.3, flick: 0.5, hip: 0.08, drop: 0.05, tap: 0.25, knee: 0.35, toe: 0.5, look: 0.3 },
    point: { lookSec: 0.3, rigSec: 0.3, arm: 1.55, elbow: 0.05, neck: 0.25, chest: -0.25, lean: 0.06, shrug: 0.15, rate: 7, jab: 0.12 },
    // first and later: when each burst of laughter starts and ends; second is how big the later one is.
    laugh: { intakeSec: 0.3, breath: 0.15, first: [0.45, 1.4] as const, later: [1.6, 2.7] as const, second: 0.75, edge: 0.18, rate: 11, fold: 0.3, shake: 0.12, shrug: 0.14,
      belly: { arm: 0.35, elbow: 1.55, turn: -0.75, out: 0.14 }, arm: 0.2, elbow: 0.5, headBack: -0.25, bounce: 0.03, knee: 0.12, eyes: 0.85, mouth: 0.6 },
    crawl: { rate: 5, step: 0.18, lift: 0.35, pitch: 1.35, drop: -0.42, shiftZ: -0.15, knee: 1.65, elbow: 0.42, palm: -1.55, wrist: -1.2, nod: -0.35, lookAt: 6.2, lookSec: 0.6, lookUp: -0.45 },
    sixSeven: { rate: 9, lag: 0.9, arm: 0.35, swing: 0.2, elbow: 1.45, bend: 0.4, out: 0.2, palm: 1.45, flick: 0.35, shrug: 0.18, head: 0.2 },
    // One loop is four beats: the hips cross low over wide feet, then settle on one side while the other foot steps in and back out.
    scuba: { loopSec: 44 / 30, startAt: 0.45, settleSec: 0.35, // startAt: how far into the loop it starts, so both feet are out before the first low beat
      hip: 0.17, roll: 0.26, drop: 0.14, dip: 0.03, bob: 0.035, // roll: the trunk leans back over the feet, so the head stays put
      wide: 0.29, narrow: 0.01, lift: 0.05, toe: 0.35, in: [0.04, 0.46] as const, inSec: 0.1, outSec: 0.16, // meters from the middle to each ankle; when a foot is in, in loops
      stepSec: 0.16, feet: [[0.51, 4.7], [0.24, 4.6]] as const, // when the left and right foot leave the standing pose and are back in it
      nose: { arm: 0.96, out: 1.46, turn: -1.2, elbow: 2.24, palm: 1.6, wrist: -0.3, shrug: 0.37 }, rollOut: -0.06, rollShrug: 0.08, // the hand over nose and mouth; roll*: what keeps it there as the trunk leans
      fan: { arm: 1.37, out: 0.81, turn: -0.5, elbow: 1.7, palm: 1, wrist: 0.35 }, waves: 9, wave: 0.45, waveTurn: 0.12, wavePalm: 0.3 }, // the other hand waves nine times a loop
    // Place kick, keyed by time: thigh and knee of the kicking (right) and planted leg, arms, elbows and trunk. The foot meets the ball at contactSec.
    kick: { contactSec: 0.4, armOut: 0.45, toe: -0.5, keys: {
      t: [0, 0.14, 0.27, 0.4, 0.5, 0.62, 0.82, 1.1],
      legR: [0, -0.45, -0.8, 0.2, 1.15, 1.6, 0.7, 0], kneeR: [0.1, 0.9, 1.55, 0.35, 0.08, 0.15, 0.6, 0.1],
      legL: [0, 0.3, 0.5, 0.12, -0.15, -0.25, 0.1, 0], kneeL: [0.1, 0.35, 0.3, 0.3, 0.2, 0.15, 0.25, 0.1],
      armL: [0, 0.6, 1.15, 0.7, 0.1, -0.3, -0.1, 0], armR: [0, -0.2, -0.6, -0.3, 0.5, 0.8, 0.3, 0],
      lean: [0.05, 0, -0.12, 0.05, 0.16, 0.12, 0.05, 0], twist: [0, 0.15, 0.35, 0, -0.3, -0.35, -0.1, 0],
    } },
    // Arms crossed, then the cape bursts out at capeAt. The sky, moon and camera around it are CONFIG.auraFarm.
    aura: { crossSec: 0.5, capeAt: 0.95, burstSec: 0.3, breath: 0.02, breathRate: 1.6, stance: 0.1, drop: -0.004, chest: -0.08, chin: 0.12,
      left: { arm: 0.23, elbow: 1.45, turn: -1.2, out: 0.31, wrist: 0.75 }, right: { arm: 0.31, elbow: 1.58, turn: -1.19, out: 0.51, wrist: 0.8 },
      // Meters in the space of the chest joint, x to their right. length and angle (radians from straight down, out to their left) run from the right edge of the cloth to the left.
      cape: { color: [0.97, 0.95, 0.92] as const, light: [0.6, 0.35, 0.72] as const, shade: 0.62, cols: 44, rows: 20, shoulder: 0.23, collarY: 0.4, dropY: 0.06, back: -0.19, bag: -0.17, front: 0.05,
        length: [1.08, 1.75] as const, angle: [-0.14, 1.36] as const, lift: 0.55, folds: 7, foldDepth: 0.055, ripple: 0.11, rippleRate: 7, flap: 0.09, flapRate: 2.3 } },
    feedToss: { backSec: 0.35, swingAt: 0.4, swingSec: 0.25, back: -0.7, through: 1.6, elbow: 0.25, lean: 0.12, nod: 0.15 },
    // On the right knee, left foot ahead: hips lowered by drop, then thigh and knee angles that put both feet on the ground.
    feedHand: { downSec: 0.6, drop: -0.42, legL: 1.36, kneeL: 2.06, legR: 0.52, kneeR: 2.3, lean: 0.5, arm: 0.88, elbow: 0.12, palm: 1.45, rest: { arm: 0, elbow: 1.6 }, nod: 0.25, sway: 0.02, swayRate: 1.7 },
  },
  // What surrounds the aura farm emote for the one doing it (systems/auraFarm.ts). Meters, seconds and hours of the day.
  // The camera swings to face the player from the front, starts at closeM and pulls back to holdM, camUp over the feet, or as near as leastM so the
  // head clears the skyline; the mouse orbits it. With less than frontM of room in front it starts from the nearest of `bearings` directions that has it.
  // skylineDeg: the elevations tried behind the player, treeSideM the half width of a crown.
  auraFarm: {
    swingSec: 0.7, backSec: 0.45, jumpM: 3, closeM: 4, holdM: 13, leastM: 4.5, frontM: 3, pullAt: 1.2, pullSec: 2, chestM: 1.2, headM: 1.55, camUp: 0.5, gapM: 0.4, fovDeg: 55, tiltUp: 0.1, lowM: 0.2, // lowM: the least height over the feet, so zooming out or looking up never runs into the ground
    bearings: 16, skylineDeg: [2, 5, 8, 11, 14, 18, 24, 32], skylineM: 220, treeSideM: 5,
    // It starts at `at`: plain daylight goes by in rushSec, then the hours from sunset to night in sec. Night is from `to` until dawn. step: hours.
    sky: { at: 1, from: 17.9, to: 21.4, dawn: 4.25, rushSec: 0.4, sec: 3, step: 0.05, backSec: 1.5 },
    moon: { radiusM: 1.5, maxDeg: 16, riseFrom: 0.2, riseSec: 1.3, overHead: 0.5, overSkyline: 0.35, color: [0.86, 0.87, 0.84] as const }, // overHead and overSkyline are shares of its radius. radiusM: its size measured at the player. riseFrom: share of the way to night
    music: { at: 0.45, gain: 0.7, inSec: 0.15, outSec: 0.6 },
  },
  furniture: { reach: 1.15, aimWeight: 0.6, floorTolerance: 0.35, occupiedRadius: 0.36, seatedTagLift: 0.65, seatedEyeLift: 0.61, benchSlot: 0.48, streetBenchHeight: 0.46, crowdBenchHeight: 0.46, lawnChairHeight: 0.28, chairHeight: 0.47, loungeHeight: 0.44, alumniBenchHeight: 0.51, boothSeatSpacing: 0.8, tubChair: { height: 0.46, radius: 0.31, rim: 0.09, back: 0.32 }, kissamBenchHeight: 0.46, ebiDiningHeight: 0.49, ebiLoungeHeight: 0.46, outdoorSeatHeight: 0.45, outdoorSeatSpacing: 0.7, sightHeight: 1.05 },
  // Laptops on tables. share: of the seats at a table that have one. inset: from the edge of a round table to its middle. base and lid are
  // width, height or thickness, and depth in meters, leanDeg tips the lid back. The camera zooms in over zoomSec to fovDeg, until the screen
  // fills fillH of the window's height or fillW of its width (laptop.css has the same two shares), hiding the player past hideAt of the way.
  laptop: { key: "KeyL", share: 0.22, inset: 0.21, base: [0.34, 0.018, 0.23], lid: [0.34, 0.215, 0.009], screen: [0.32, 0.2], leanDeg: 18, zoomSec: 1.1, fovDeg: 30, fillH: 0.9, fillW: 0.96, hideAt: 0.12, loginMs: 1100 },
  // Lectures on video (src/systems/lectureHall.ts); which rooms and files is in shared/lectures.ts. level: loudness at full volume settings, full up to
  // nearM from the screen and falling off beyond. gap: how far the dark surround and the picture stand off the white, meters.
  lecture: {
    level: 1, nearM: 7, gap: [0.02, 0.035] as const, surround: "#0b0b0d",
    keys: { play: "KeyR", restart: "KeyB", quieter: "Comma", louder: "Period" }, volumeStep: 0.1, volume: 0.8, hintSec: 6,
    slide: { width: 1280, everySec: 0.2, lineSec: 4.5, dots: 4 },
  },
  // Classes with a professor (src/props/liveClass.ts has the timetable, src/systems/liveClass.ts the person). Meters and seconds; start and span are shares
  // of the board's width. letter: width of a chalk letter as a share of its height. arm: how far left of the writing hand the body stands. aside: the step
  // out of the way before talking. voice: the seed of the professor's babble, and look: a person made up from the character screen's options.
  liveClass: {
    start: 0.72, span: [0.02, 0.98] as const, writeOff: 0.52, talkOff: 1.0, walkSpeed: 1.0, letterSec: 0.13, meterSec: 1.1, leastWrite: 0.8, letter: 0.5, arm: 0.28, aside: 1.9,
    breath: 0.9, wipeSec: 7, wipeStrokes: 5, restSec: 6, nearM: 22, leaveM: 26, labelLift: 0.32, catchSec: 0.8, voice: 4117,
    shoulder: 1.42, elbow: 0.55, armMost: 2.7, stroke: { hz: 1.9, up: 0.06, elbow: 0.09, out: 0.07 },
    look: { female: true, hair: 7, hairStyle: 4, skin: 4, heritage: 4, height: 2, build: 1, top: 2, cloth: 8, bottom: 0, bottomColor: 3, shoes: 0, shoeColor: 1, bag: 0, glasses: 1, hat: 0, scarf: 1, scarfColor: 6 },
    board: { px: 1536, gap: 0.04, steps: 40, smears: 14, frame: 0.02, line: 0.011, font: '"Comic Neue", "Chalkboard SE", "Segoe Print", "Bradley Hand", Barlow, sans-serif', wobble: 0.09, green: "#23423a", chalk: "#eef2ea", wood: "#7a5232" },
  },
  // Accounts (Supabase).
  // Students sitting in the chairs and benches of the room the player is in: each seat has someone in it with chance fill (always the same seats), but only the nearest max within rangeM of the player (and floorM up or down) are drawn.
  // Things that go on around campus by the wall clock (props/campusEvents.ts): a new one every everySec, on for lastSec, within the hours given. A venue is a rough place; the spot is the nearest open ground.
  campusEvents: {
    seed: 1873, everySec: 1200, lastSec: 900, range: 130, noticeM: 90, searchM: 26, clearM: 3.4, walkInM: 45, walkInSpeed: 2.4, giveUpSec: 3,
    hours: { clubs: [[10, 16]], singers: [[11, 20]], truck: [[11, 14], [17, 22]], squirrels: [[8, 18]], clown: [[9, 19]] } as Readonly<Record<"clubs" | "singers" | "truck" | "squirrels" | "clown", readonly (readonly [number, number])[]>>,
    venues: [{ name: "Alumni Lawn", x: -100, z: -72 }, { name: "Rand", x: 20, z: -185 }, { name: "the library", x: 185, z: -235 }, { name: "Kirkland", x: 0, z: -45 }, { name: "the Commons", x: 485, z: -665 }] as const,
    party: { from: 21.5, to: 2, houses: 3, guests: 10 },
    clown: { speed: 2.8, reach: 70, wheelR: 0.33, stirSec: 1.6 },
    blower: { odds: 0.6, distM: 8, sec: 40, sweep: 0.7 }, // a groundskeeper starts up beside a tour
    squirrels: 14,
  },
  // Dogs out for a walk: how many, how far the leash lets them, the pull of a squirrel (m), and the odds a tick that a passer by within petM stops to say hello.
  dogs: { count: 4, leash: 2.3, heel: 0.8, speed: 5, ease: 4, squirrelM: 7, petM: 4, petOdds: 0.3, barkSec: [1.2, 5] as const, far: 95, stride: 0.55 },
  roomPeople: { fill: 0.5, max: 24, rangeM: 25, floorM: 3.5, everySec: 0.5 },
  suggestion: { emailMax: 254, buildingMax: 80, messageMax: 1000 },
  myNpc: { calendar: { hourPx: 42 }, homeLeadMin: 2, homeStayMin: 5, walkMpm: 80, leadMin: 3, lingerMin: 3, walkMin: 15, showRange: 250, nodeMax: 60, runCap: 6, snapM: 8, tagLift: 0.35 }, // a player's own NPC (game minutes unless noted): shows up leadMin before a class and leaves lingerMin after the last, walks between buildings at walkMpm meters a minute (walkMin when a building has no walk), and from home at the start and back at the end (shows homeLeadMin before leaving, stays homeStayMin after arriving), is drawn within showRange meters, stands at the sidewalk node within nodeMax of the building, gaits no faster than runCap m/s, and jumps rather than glides when moved more than snapM in a frame
  startSpots: { jitter: 4, anchors: [[-75.5, -43.6], [-90, -58], [-103, -73], [-85, -72]] as readonly (readonly [number, number])[] }, // fresh players appear near a random anchor on Alumni Lawn (meters), then jitter by +/- this many m. Anchors are estimates, check them in game.
  chancellor: { spawnChance: 0.1, spawnMinM: 25, spawnMaxM: 90, greetM: 7, greetCooldownSec: 12, barkLifeSec: 6, heightScale: 1.06, tagLift: 0.18, wander: { speed: 1.35, idleMin: 3, idleMax: 8, rangeM: 95, nodeM: 45, turnRate: 3.6 } }, // rare roaming Chancellor NPC: rolls spawnChance once per session when playing starts, spawns on a sidewalk node between spawnMinM and spawnMaxM from the player, never despawns or hides by distance, greets within greetM with a comedic floating line
  mrC: { spawnChance: 0.1, spawnMinM: 25, spawnMaxM: 90, greetM: 7, greetCooldownSec: 12, barkLifeSec: 6, heightScale: 1.08, tagLift: 0.5, wander: { speed: 1.65, idleMin: 2, idleMax: 6, rangeM: 105, nodeM: 45, turnRate: 4.2 } }, // rare roaming Mr. C mascot NPC: same 10% once-per-session spawn roll and toast hint, never despawns or hides by distance, higher tagLift to clear his tall hat
  professors: {
    seatedHead: 0.78, // share of their standing height when they sit
    spawnRange: 95, despawnRange: 110, maxVisible: 18, phoneMaxVisible: 6, simRangeMul: 1.6, maxSimPerBuilding: 12,
    walkSpeed: 1.25, nodeMax: 75, homeWanderRadius: 55, seatRadius: 45, minSpacingM: 3.5,
    altTripChance: 0.2, sitChance: 0.34, insideChance: 0.22,
    standSec: [8, 22] as const, sitSec: [24, 52] as const, insideSec: [25, 55] as const,
    refreshSec: 0.75,
    tagLift: 0.42, tagWidth: 1.9, tagFont: 56, tagSubFont: 30, tagFadeStart: 12, tagFadeEnd: 30,
    indoorRange: 40, indoorClearM: 1.6,
  },
  mySchedule: { autosaveMs: 1200, minLoadMs: 600, maxClasses: 30, maxFileBytes: 5_000_000, maxPages: 6, lineTolerance: 2, maxPasteChars: 20_000 }, // limits for the class schedule import; lineTolerance is PDF units within which text counts as one line
  account: { ...SUPABASE, emailDomain: "vanderbilt.edu", codeLength: 6, passwordMin: 8, resendSec: 60 },
  net: { botClockCreepMs: 1, hitGapMs: 300, url: "wss://vandy-multiplayer.do-relay-experiment.workers.dev/ws", sendHz: 8, minSendHz: 3, playersPerRateStep: 10, delayMs: 200,
    // Distance tiers for client send rate and per-remote interpolation delay, plus idle heartbeat to save relay quota.
    nearDistM: 40, midDistM: 120, midSendHz: 4, farSendHz: 1, midDelayMs: 300, farDelayMs: 1100, delayEaseRate: 4,
    idlePosEpsM: 0.05, idleYawEpsRad: 0.05, idleSpeedEps: 0.05, idleHeartbeatSec: 2,
    lobby: "lobby", dayMinutes: 96, statusPollSec: 15, npcBase: 0.3, npcStep: 0.03, npcMin: 0.1, retrySec: 2,
    // A dropped connection: retry at once if it had lasted steadySec, keep the others on screen for holdSec, and say so after warnSec. Silent for pingSec: ask the relay for a sign of life, warn at weakSec, give up at deadSec.
    steadySec: 5, holdSec: 10, warnSec: 1, pingSec: 2, weakSec: 4, deadSec: 10, stallMs: 1000,
    tagHeight: 0.35, squirrelTagLift: 1.6, tagFadeStart: 15, tagFadeEnd: 40, tagWidth: 1.6, tagFont: 96, teleportM: 30 },
  // tools/build/roads.ts. Meters and radians. signalMerge: signal nodes this close are one light; cityMatch: how far the city's point may be from
  // the map's; signalReach: junction nodes a light controls; merge: street nodes this close are one junction; armLook: how far out an arm's heading is
  // read; armMin: shorter is a stub; legAngle: roads leaving within this are one leg; minHalf and setback: the stop line is setback behind the crossing road's edge,
  // taken as at least minHalf from its middle (small streets are mapped narrower than they are);
  // countReach and countAngle: matching a road to a traffic count. mph: limits where none is mapped.
  roadBuild: { signalMerge: 25, cityMatch: 60, signalReach: 22, merge: 18, armLook: 18, armMin: 8, legAngle: 0.6, minHalf: 5.5, setback: 6.5, maxLine: 36, countReach: 14, countAngle: 0.35,
    mph: { motorway: 55, primary: 35, secondary: 30, tertiary: 30, residential: 25, unclassified: 25, service: 10 } as Record<string, number> },
  // Traffic lights and stop signs. The timings are Metro Nashville's signal policy: reactSec, decelFt (ft/s2) and carFt give the yellow and all red, kept in
  // their ranges; leftSec is the least left arrow, walkMin the least walk sign, walkFt a walker's speed in ft/s. mainGreen and sideGreen are above the
  // policy's least (10 and 7 s). minCross: half the least width a walker is given time for. wander: how far to the side of an arm a car still counts.
  // stopSec: wait at a stop sign; giveWay: a car this near on the other street has priority; patienceSec: then the driver goes anyway.
  junctions: { reactSec: 1, decelFt: 10, carFt: 20, yellowRange: [3, 6] as const, redRange: [1, 6] as const, leftSec: 7, walkMin: 7, walkFt: 3.5, mainGreen: 22, sideGreen: 10,
    minCross: 5, nose: 2.2, armAngle: 0.6, wander: 5, brakeReach: 4, stopSec: 1.5, giveWay: 24, patienceSec: 10,
    // The model, in meters: a mast arm on the far side with a light over each lane, and walk signals at each end of a crosswalk (walkIn from the stop line).
    pole: { height: 6.4, armY: 5.9, radius: 0.13, armRadius: 0.1, reach: 1.4, maxOut: 9 }, maxHeads: 4, headY: 5.6, farSide: 3.5, walkIn: 3, walkPost: 2.9, lampGap: 0.36,
    sign: { post: 2.1, size: 0.76 } },
  // Road signs. curb: from the road's edge; back: how far before a junction; every: meters between speed limits on a street; crossWidth: least road width that gets a crosswalk warning.
  roadSigns: { curb: 0.9, back: 12, every: 220, minLength: 50, crossWidth: 9, crossFromLight: 30, busReach: 16, gap: 1.2, post: 2.1, cell: 128 },
  squirrel: { run: 7, jumpHeight: 1.5, jumpDist: 3, climbSpeed: 3, eyeHeight: 0.25,
    dash: 1.35, accel: 60, airAccel: 12, leapSpeed: 6, radius: 0.15, grabReach: 0.35, perchFrac: 0.65, camLift: 0.3 },
  drone: { maxSpeed: 14, boost: 2.5, verticalSpeed: 5, accel: 20, minAltitude: 0.05, maxAltitude: 120, range: 250, staticStart: 200, batterySec: 99, lostSec: 1.5, scale: 1.2, tiltDeg: 30, tiltEase: 7, propSpin: 90, radius: 0.4,
    staticScale: 0.5 }, // staticScale: how much of the FPV static grain is drawn, 1 is the full amount
  // Other players see a flying drone and its pilot (src/systems/remoteDrone.ts, src/player/droneGear.ts). The pilot stands with the radio at the chest, turns toward the
  // drone and tips the head up to it: nod is the least head tilt (radians), nodMax the most, eyeHeight the head height the tilt is measured from, faceMin the
  // nearest the drone may be (meters) before the pilot keeps the body's own facing, turnRate how fast they turn (1/s). Arms are radians as in avatarPose.
  // tagLift: meters from the drone's frame to its name tag. leanTau: seconds smoothing the drone's speed (the lean is drawn from it), since it arrives a few times a second.
  droneNet: { nod: 0.3, nodMax: 0.95, eyeHeight: 1.6, faceMin: 1.5, turnRate: 6, tagLift: 0.8, leanTau: 0.12,
    pose: { arm: 0.0, elbow: 1.9, armOut: -0.14, lean: -0.05, legIn: 0.05, sway: 0.012, swayHz: 0.4 } },
  helicopter: { maxSpeed: 40, boost: 1.8, verticalSpeed: 9, accel: 10, range: 1e9, minAltitude: 0.05, maxAltitude: 350, scale: 8, boardRange: 8, exitSide: 3, chaseDistance: 36, padR: 6, skidLift: 0.22, jumpOut: 2.5, rotorSpin: 40, soundGain: 0.5, padDu: -0.85, padDw: 0.83, paint: { hull: [0.75, 0.12, 0.12], stripe: [0.92, 0.92, 0.9], belly: [0.16, 0.18, 0.22] } as const,
    // Handling (src/vehicles/heliFlight.ts). Tilt in degrees: pitch and bank lean with body speed (per maxSpeed) and acceleration (per accel), coordinated scales the bank of a
    // level turn, clamped to the max; tiltEase 1/s smooths it, velTau s smooths the velocity it is read from (also for other pilots).
    // The rotor spins up over spinUpSec and down over spinDownSec once it touches down; it lifts off once past liftAt of full speed.
    flight: { pitchSpeedDeg: 14, pitchAccelDeg: 9, maxPitchDeg: 26, bankSpeedDeg: 16, bankAccelDeg: 10, coordinated: 0.9, maxBankDeg: 34,
      tiltEase: 5, velTau: 0.15, spinUpSec: 1.6, spinDownSec: 4.5, liftAt: 0.55, backShare: 0.35 }, // backShare: S backs up at this share of the forward speed
    // Rooftop pads, one helicopter each, in the relay's order (src/net/heli.ts HELI_COUNT). Zeppos sits on the tower deck (padDu, padDw);
    // the others on a flat roof block of the named building: grid u, w in its fit grid, top m above the building base, yawDeg the nose
    // off +u. Each has its own paint.
    pads: [
      { building: "Nicolas S. Zeppos College", paint: null },
      { building: "VA Medical Center", grid: 6, u: -782.6, w: -27.3, top: 27.6, yawDeg: 90, paint: { hull: [0.93, 0.93, 0.9], stripe: [0.12, 0.3, 0.62], belly: [0.2, 0.22, 0.26] } },
      { building: "Medical Center North", grid: 6.3, u: -526.5, w: 258, top: 58.6, yawDeg: 90, paint: { hull: [0.12, 0.13, 0.15], stripe: [0.81, 0.66, 0.38], belly: [0.08, 0.08, 0.1] } },
    ] as const,
  }, // shaped like the sky helicopter, scaled up; padDu/padDw: where it parks on the Zeppos tower roof, meters from the tower center in the building grid
  camera: {
    // Near plane (m). A tiny one leaves so little depth precision far away that roofs and walls flicker, so drone, helicopter and
    // flight views higher than airAboveM over the ground use a larger one. On foot it stays small, so walls never clip.
    nearM: 0.1, airNearM: 1, airAboveM: 15,
    // Third person feel (src/player/cameraRig.ts). The point the camera orbits trails the head: a steady mover is speed / rate m
    // behind, rateAcross 1/s sideways and rateUp 1/s up and down (lower, so a swing visibly drops and rises on screen), never more
    // than maxLag m. A jump over cutMin + cutSpeed * dt m is a cut and snaps. shoulder m to the right (shoulderAim while zoomed in),
    // full from shoulderFullDist m of camera distance, eased at shoulderRate 1/s. Walls pull the camera straight in and it eases back
    // out at wallOutRate 1/s. A screen narrower than shoulderAspect (width / height) gets less shoulder, so a phone held
    // upright keeps the player on screen.
    rig: { rateAcross: 14, rateUp: 8, maxLag: 2.5, cutMin: 4, cutSpeed: 150, shoulder: 0.8, shoulderAim: 1, shoulderAspect: 1.6, shoulderFullDist: 4, shoulderRate: 8, wallOutRate: 4,
      shoulderKey: "KeyU", recenterDelay: 0.65, recenterMinSpeed: 1.5, recenterRate: 2.8 },
    spy: { mag: 4, min: 2, max: 12, sec: 0.18, wheel: 0.0015 }, zoom: { min: 0.35, max: 2.5, speed: 0.0012, smooth: 10 }, distance: { indoor: 1.8, student: 2.4, squirrel: 1.8, scooter: 4.5, drone: 6.0 }, pitchMinDeg: -60, pitchMaxDeg: 70, fovThirdDeg: 62, fovFirstDeg: 80, blendSec: 0.2, sensitivity: 0.0025 ,
    // Speed field of view: wider with speed, the camera easing in a little as it widens (a gentle dolly zoom). See src/player/speedFov.ts.
    // Sprint (7 m/s) adds about 6 degrees, a bike about 10, a car at full speed about 22. squirrelMul: a squirrel's run counts this many times over.
    speedFov: { startSpeed: 3, scale: 14, maxDeg: 24, maxTotalDeg: 100, dolly: 0.4, sampleTau: 0.12, riseSec: 0.45, fallSec: 0.8, teleportSpeed: 150, verticalShare: 0.5, squirrelMul: 1.5, firstPersonGain: 0.6 },
    // Swing and dive camera (src/player/speedFov.ts): extra FOV by state, release kick, subtle roll toward the anchor, pull back and look-ahead.
    swingCam: {
      swingMaxDeg: 18, swingStartSpeed: 10, swingFullSpeed: 40,
      sprintMaxDeg: 14, // on foot with Shift held: the view widens to this many extra degrees as speed climbs from a run to a full sprint
      diveMaxDeg: 22, diveStartSpeed: 12, diveFullSpeed: 45,
      releaseKickDeg: 6, releaseSec: 0.4,
      rollMaxDeg: 4, rollRate: 8, pullBackM: 1.4, lookAheadM: 0.7, lookAheadRate: 6, diveLiftM: 0.45,
    } },
  time: { dayLengthMinutes: 24, startHour: 10.5, zone: "America/Chicago" }, // the world's time is the real time in zone; dayLengthMinutes and startHour now only drive the weather schedule and the old shared clock
  // Budgets from CLAUDE.md, drawn as bars on the F3 overlay.
  budgets: { drawCalls: 500, triangles: 2_000_000, textureMB: 512, fps: 60, floorFps: 30 },
  // The demolition lot (src/systems/testLot.ts, src/props/breakSite.ts): three buildings in pieces. Only there a fireball is small and breaks what it hits.
  testLot: {
    range: 90, throwSpeed: 46, throwFrom: [0.45, 1.5] as const, minSec: 0.25, cooldownSec: 1.1, ball: 0.24, strength: 0.55, scare: 5, // ball: share of the big meteor's size
    // blast: meters it reaches, push at its middle in newton seconds per square meter, how much of the throw it keeps, how far up it turns, fastest it throws anything
    blast: { radius: 3.8, power: 4600, along: 0.55, lift: 0.4, maxSpeed: 17, core: 2.4, cracks: 1.7, hurt: 0.45 }, // core: pieces this close come apart, and rubble there burns up. cracks: what stands this many times
    // further than the blast reaches is weaker after it, by hurt at the most
    tip: 0.42, // radians a second a part that goes over starts with
    step: 1 / 90, maxSteps: 3, creak: [0.12, 0.55] as const, perStorey: 0.09, sag: 0.09, sagEase: 3, chunks: 800, // creak: seconds a piece hangs on before it lets go
    solver: { gravity: 9.8, bounce: 0.12, friction: 0.62, spinDrag: 0.5, sleepSpeed: 0.42, sleepSec: 0.35, wake: 1.1, calm: 1.2, settle: 5, tired: 5, air: 0.1, cell: 1.6, maxSpeed: 30, push: 0.35, slop: 0.012 },
    // density in kg per cubic meter, cracks: a landing this fast (m/s) breaks it in four, and so does the middle of a blast; tough: how hard a knock breaks it loose (rubble.ts), slack: extra meters of strain it takes, strong: times its everyday load it can carry (supportGraph.ts), reach: its share of the blast's radius
    matter: {
      brick: { density: 1900, cracks: 6.2, tough: 4.2, slack: 1.5, strong: 2.7, reach: 1, tint: [0.66, 0.31, 0.24] as const, vary: 0.07 }, concrete: { density: 2400, cracks: 7, tough: 5.8, slack: 0.8, strong: 2.4, reach: 0.85, tint: [0.68, 0.67, 0.64] as const, vary: 0.06 },
      glass: { density: 2500, cracks: 0.6, tough: 1.4, slack: 0.4, strong: 9, reach: 1.7, tint: [0.42, 0.6, 0.66] as const, vary: 0.05 }, wood: { density: 640, cracks: 6.5, tough: 3.8, slack: 0.8, strong: 2.4, reach: 1.1, tint: [0.56, 0.37, 0.21] as const, vary: 0.1 },
      steel: { density: 7800, cracks: 99, tough: 8, slack: 1.1, strong: 2.6, reach: 0.7, tint: [0.32, 0.34, 0.38] as const, vary: 0.03 }, roof: { density: 1300, cracks: 7, tough: 4.4, slack: 0.8, strong: 4, reach: 1, tint: [0.36, 0.35, 0.37] as const, vary: 0.05 },
      sign: { density: 500, cracks: 99, tough: 3, slack: 1, strong: 9, reach: 1.2, tint: [1, 1, 1] as const, vary: 0 }, crate: { density: 300, cracks: 4, tough: 1.2, slack: 0.4, strong: 6, reach: 1.3, tint: [0.74, 0.56, 0.32] as const, vary: 0.14 },
      tank: { density: 420, cracks: 7, tough: 6, slack: 0.6, strong: 4, reach: 0.9, tint: [0.5, 0.31, 0.19] as const, vary: 0.05 },
    },
    slab: { rise: 0.14, margin: 0.9, skirt: 1.2, tone: [0.4, 0.4, 0.39] as const }, dust: { most: 90, thick: 0.62, sec: 2.6, size: 1.5, minSpeed: 3.2, dust: [0.74, 0.68, 0.6] as const, smoke: [0.13, 0.115, 0.105] as const, fire: [1, 0.42, 0.08] as const },
    burst: { size: 4.4, count: 7, flashSec: 0.28, fireSec: 0.55, smokeSec: 2.8, climb: 3.2, thick: 0.75 },
    solidFrom: 0.16, rebuildSec: 1.3, far: 330, soot: 0.8, creakSec: 0.22, tileM: 2, texture: 512, thudGapSec: 0.13, thudRange: 70, // solidFrom: half size of the smallest rubble that stops a player
  },
  meteor: {
    cooldownSec: 10, rebuildSec: 10, rebuildRiseSec: 1.7, escapeStep: 2, escapeRings: 80, escapeAngles: 24, escapeLift: 0.25, npcPower: 1.45, scenerySkirt: 0.3, treeBreakSpan: 0.66, poleBreakSpan: 0.28, shakeSec: 0.82, shakeRad: 0.058, shakeRange: 440, shakeHz: 11, shakeRoll: 0.42, approachShakeMin: 0.08, approachShakeMax: 0.74,
    flameCount: 7, flameSpacing: 2.7, skyHeight: 310, skyOffset: 120, descentSec: 3.6, smokeSize: 24, smokeRise: 29,
    wizard: { brim: 0.27, brimThickness: 0.012, crown: 0.22, hatY: 0.294, staff: 1.68, staffTilt: 0.48, view: [0.23, -0.18, 0.55] as const, hand: 0.09, orb: 0.13 },
    radius: 18, range: 500, size: 4, fragmentSpan: 7, fragmentSpeed: 7, fragmentLift: 8, fragmentSinkSec: 0.9, fragmentSpin: 2, fireSec: 0.55, smokeSec: 5, puffCount: 6, blastSize: 13, scorchGrid: 12, scorchOffset: 0.09, debrisCount: 48, debrisSec: 2.2, debrisSpeed: 18, debrisLift: 18, debrisGravity: 24, debrisSize: 1.2 },
  streaming: { loadRadiusChunks: 3, unloadRadiusChunks: 4, maxLoadsPerFrame: 2, opBudgetMs: 4, loadingBudgetMs: 40, loadingWorkers: 2, workerIdleMs: 8000, startupRenderTimeoutMs: 30000,
    workerSilentMs: 15000, workerBusyMs: 1000, cacheTimeoutMs: 4000, watchdogTicks: 5 }, // a worker that says nothing for this long is given up on, as is the browser's chunk store; checked in this many ticks. A working one speaks up every workerBusyMs
  // Things crossing the sky now and then. Times are random seconds between passes, altitudes meters above the player, radius is how far out a pass starts.
  skyTraffic: {
    birds: { everySec: [30, 70], firstSec: [8, 20], count: [5, 9], alt: [150, 240], speed: 9, radius: 450, size: 3.5, flapHz: 2.4, spread: 14 },
    heli: { everySec: [150, 300], firstSec: [40, 90], alt: [130, 220], speed: 32, radius: 1000, scale: 12, rotorSpin: 45, soundGain: 0.3, audibleM: [150, 1100] as const, paint: { hull: [0.14, 0.2, 0.32], stripe: [0.88, 0.88, 0.86], belly: [0.1, 0.1, 0.12] } as const },
    plane: { everySec: [50, 110], firstSec: [20, 45], alt: [800, 1100], speed: 190, radius: 2400, scale: 70, trail: 900 },
    minElevDeg: -6, // helicopters and planes fly while the sun is above this, birds from ambient.minElevDeg
  },
  stats: { saveSec: 30, syncSec: 60, maxSpeedMps: 80, crashGapSec: 1 }, // how often progress is saved here and to the account, and the fastest movement that still counts as travel
  features: { soloModes: false, flight: !!(import.meta as { env?: { DEV?: boolean } }).env?.DEV || (typeof location !== "undefined" && ["localhost", "127.0.0.1"].includes(location.hostname)) }, // flight (double tap Space) is for dev and localhost only; the drone and helicopter stay // speedrun (T), squirrel hunt (G) and snowballs (H): code kept, switched off for players for now
  audio: {
    heightSlackM: 2.5, // a voice or horn this far above or below you still counts as level: feet, capsule center and head all differ by less
    // Animal Crossing style babble. Voice, jaw and caption share each word and the silence after it.
    voice: {
      gain: 0.15, talkGain: 0.45, hearM: 18, maxSec: 5.5, maxSyllables: 4, // talkGain: someone you are talking with, over the passing chatter
      gapSec: 0.036, commaSec: 0.105, sentenceSec: 0.21, gapVariation: 0.31,
      rhythm: 0.29, stressLetters: 4, baseLength: 0.6, perLetter: 0.105, maxLength: 1.5, stressLength: 1.24, lastStretch: 1.27,
      unstressed: 0.68, levelVariation: 0.19, colorVariation: 0.12, phraseLift: 0.11,
      player: { hz: 255, stepSec: 0.074, tract: 1.14, bounce: 0.14, body: 0.32 },
      chancellor: { hz: 148, stepSec: 0.112, tract: 0.92, bounce: 0.05, body: 0.43 },
      mascot: { hz: 105, stepSec: 0.098, tract: 0.8, bounce: 0.17, body: 0.82 },
      student: { hz: [170, 355], stepSec: [0.058, 0.083], tract: [0.91, 1.36], bounce: 0.16, body: 0.32 },
      // First and second vowel resonances in Hz. Larger tract factors sound brighter.
      vowels: { a: [800, 1250], e: [530, 1900], i: [350, 2350], o: [500, 890], u: [370, 770] },
      q: [3.5, 5], upperGain: 1.45, bodyHz: 450, attackSec: 0.009, release: 0.36, glide: 0.32, settle: 0.86,
      bend: 0.18, fall: 0.77, rise: 1.38, jump: 1.49, punch: 1.12,
    },
    meteor: {
      approachGain: 0.75, approachLowHz: 210, approachHighHz: 1050, smoothingSec: 0.08,
      impact: { sec: 1.25, cutoff: 600, gain: 0.64, from: 110, to: 39, crackHz: 1700, crackSec: 0.11, crackGain: 0.85 },
    },
    slap: { sec: 0.12, cutoff: 1800, gain: 1.2 }, // The punch stays above what laptop speakers drop: a mid crack over a falling thump.
    thud: { sec: 0.22, cutoff: 900, gain: 1.6, from: 260, to: 70, crackHz: 2200, crackSec: 0.05, crackGain: 1.4 },
    ball: { sec: 0.12, cutoff: 700, gain: 0.8, from: 210, to: 120, crackHz: 1500, crackSec: 0.03, crackGain: 0.7 }, // a volleyball hit
    birds: 0.2, wind: 0.15,
    broadway: { bpm: 116, sampleRate: 22050, seed: 307, clubBpm: 122, doorM: 6, blockM: 42, streetGain: 0.19, barGain: 0.45, streetHz: 275, doorHz: 920, barHz: 8000, easeSec: 0.18 },
    // How loud each recording plays. The files are leveled alike, so these set the balance. The gains elsewhere in this block belong to the versions made in code, heard when a recording does not load.
    recorded: {
      punch: 1.5, slap: 1.4, volley: 1, boom: 1.4, rumble: 1.5, honk: 1.1, idle: 0.35, rev: 0.35, bike: 0.3, scooter: 0.22, onewheel: 0.25, tires: 0.25,
      bell: 0.8, bark: 0.35, singers: 0.35, blower: 0.55, music: 0.6, night: 0.27, owl: 0.23,
      bounce: 0.57, rim: 0.47, board: 0.48, net: 0.6, kick: 1.2, doink: 1.1, whoosh: 0.3, turf: 0.3, chains: 0.56, tin: 0.75,
    },
    vary: { rate: 0.05, gain: 0.12 }, // each time a recording plays its pitch and loudness are off by up to this share
    sport: {
      minSpeed: 0.3, dribble: 0.6, // m/s, softer touches are silent; a dribble is this share of a full bounce
      fullSpeed: { bounce: 8, rim: 9, board: 10, kick: 25, doink: 22, disc: 20, turf: 5, pong: 3.5 }, // m/s that plays at full level
      gain: { bounce: 0.5, rim: 0.22, board: 0.5, swish: 0.3, kick: 0.7, doink: 0.3, fanfare: 0.21, whoosh: 0.28, turf: 0.3, chains: 0.13, tin: 0.4, pop: 0.16, chime: 0.12, pong: 0.22, splash: 0.2, gulp: 0.3 },
    },
    // A tower bell, and what goes on at events. range: meters, gain: at its loudest.
    bell: { range: 650, gain: 0.3, hz: 196, sec: 5, gapSec: 1.9, strikes: 3, hours: [8, 22] as const, x: 0, z: 0 }, // three strikes as class lets out, and the hour
    singers: { range: 45, gain: 0.2, chordSec: 1.5, detune: 22 }, blower: { range: 55, gain: 0.22 }, music: { range: 80, gain: 0.35, bpm: 118 }, bark: { range: 40, gain: 0.4, gapSec: 0.42, gapVary: 0.25 }, // gapSec: between barks, give or take the share gapVary
    nightWind: { gain: 0.16, cutoffHz: 320, fadeSec: 1.5 }, // pure breeze at night when birds are silent
    owl: { minGapSec: 6, maxGapSec: 15, hz: 400, gain: 0.06, cutoffHz: 900, panMax: 0.65 }, // synthesized owl hoots at night only
    step: { walkLen: 0.8, runLen: 1.3, runSpeed: 3.6, gain: 0.25, runGain: 0.4, hardEdge: 0.4, // meters per footfall, speed that counts as running, extra meters past a path's half width that still counts as paved
      thunkHz: 700, // brick and concrete steps are cut above this, so they thud instead of slap
      loud: { grass: 1, concrete: 0.7, brick: 0.7,gravel: 1.3, wood: 1.1, tile: 1.2, carpet: 0.7, metal: 1.1, leaves: 1.2, snow: 1.3 }, // each surface's share of gain
      wet: 0.9, wetMin: 0.35, floorAbove: 0.1, floorBelow: 0.35 }, // wet: splash on soaked ground, from wetMin wetness. floorAbove, floorBelow: meters from the feet a floor is looked for, under the top of a baseboard
    rustle: { range: 16, gain: 0.6, minGapSec: 0.9, maxGapSec: 2.4 }, // meters from a trunk where leaves are heard, and the random pause between rustles
    air: { minSpeed: 8, fullSpeed: 34, gain: 0.6 }, // wind rush ramps in between these speeds while airborne or swinging
    thwip: { gain: 0.7 },
    honk: { sec: 0.4, hz: [392, 494] as const, gain: 0.35, range: 70 }, // two horn notes; heard up to range meters away
    // Any knock in a car or kart is one low thud. brush: a glancing one's share of the loudness. gapSec: touches closer than this are one knock, unless harder times as loud. minDrop: m/s lost in one frame that counts as a hard one; fullDrop is the loudest.
    crash: { sec: 0.28, cutoff: 600, gain: 1.6, thumpFrom: 190, thumpTo: 60, brush: 0.6, gapSec: 0.3, harder: 1.5, minDrop: 6, fullDrop: 18 },
    tire: { minSkid: 0.25, fullSkid: 0.9, minSpeed: 2, fullSpeed: 12, gain: 0.22, baseHz: 680, spanHz: 380, q: 3.5, recordedHz: 1020 }, // recordedHz: the pitch of the recorded squeal
    engine: { gain: 0.09, baseHz: 28, spanHz: 75, cutoff: 320, idleHz: 26, revHz: 79.5, blendHz: [36, 62] as const }, // idleHz, revHz: pulses a second in the two recordings; one gives way to the other across blendHz
    ride: { pitch: [0.55, 1.45] as const, easeSec: 0.1 }, // bike, scooter and onewheel loops: playback rate at a crawl and at top speed
  }, // per-layer gain, multiplied by the Volume setting
  ui: { speakerSightSec: 0.2, discoverRadiusM: 15, discoverCheckSec: 0.25, toastSec: 4, fadeSec: 0.4,
    discoverBanner: { inSec: 0.8, holdSec: 2.6, outSec: 1.2 }, // a newly found place's name fades in at the top center, holds, then fades out
    sensitivityRange: [0.2, 3], volumeRange: [0, 1], fovRange: [60, 110], resolutionRange: [0.25, 1], resolutionDefault: 0.8,
    minimapPx: 160, minimapRadiusM: 90, minimapMobileSec: 0.1, mapZoomMax: 14, mapLabelZoom: 3.6, mapNamesBarM: 50, // building names show once the scale bar reads this or less
    sportColors: { fieldGoal: "#c77dff", discGolf: "#4fc3f7", basketball: "#ff8c2b", dash: "#ff5d73", volleyball: "#ffffff", frisbee: "#5b7aff", spikeball: "#ff4fd8", karts: "#f0303c", beerPong: "#2ee6c5" }, // sport rings on the maps; speed runs use race.color
    shuttleColor: "#ffd36b", // the shuttle stops on the maps: the gold of their signs
     mapPxPerM: 1.6, placeNameM: 60, // HUD minimap size and view radius, mobile redraw interval, full map resolution, how close counts as "at" a place
    // HUD minimap: size multiplier (the view grows with it, so meters per pixel do not change), corner radius as a share of the half size (1 is a circle, 0 a square), zoom limits and the factor per key press (1 shows the base radius)
    minimapScale: 1.3, minimapCorner: 0.2, minimapZoom: { min: 0.5, max: 3, step: 1.25 },
    // Full map (M): start zoom as a multiple of the whole-map fit, reticle snap reach in screen pixels (capped in meters, pinned landmarks reach farther),
    // arrow key pan speed, ease speed per second, zoom per +/- press and per wheel pixel, seconds idle before the view settles on a locked place, scale bar target width, fraction of the window the whole map fills at the smallest zoom
    map: { maxDpr: 1.5, startZoom: 2.2, snapPx: 34, snapMaxM: 70, landmarkSnapMul: 1.6, panPxPerSec: 650, easePerSec: 9, zoomKeyStep: 1.35, wheelSens: 0.002, pinchMul: 8, lockIdleSec: 0.35, scaleBarPx: 130, fitMargin: 0.92 },
    // Waypoint: arrival radius, beacon size (it widens with distance by beaconFarWidth meters per meter, so it stays a visible bar from far away) and color, height of the distance label above the ground, edge arrow inset from the screen edge (more at the bottom, to clear the hotbar), how far outside an entrance the target sits
    waypoint: { reachM: 6, beaconHeightM: 700, beaconRadiusM: 1.4, beaconFarWidth: 0.012, beaconColor: [1, 0.78, 0.2] as const, labelHeightM: 7, edgeMarginPx: 56, edgeBottomPx: 130, entranceOffsetM: 3 },
    loadingAreaTasks: 20, // how many ordinary startup tasks streaming the starting area counts for on the loading bar, about its share of the time
    // Title screen background: a tour rendered offline at full detail by tools/title-video/record.mjs, so re-record after changing shots.
    // Each shot orbits a building at radius r and camera height h (meters above its ground), sweeping sweepDeg over shotSec.
    titleVideo: { src: "/title/tour.mp4", shotSec: 8, fadeSec: 1.2, fps: 30, sweepDeg: 38, fovDeg: 62, lookHeightM: 8, minClearanceM: 8, nearM: 2, shots: [
      { name: "Kirkland Hall", x: -1, z: 1, r: 120, h: 70 },
      { name: "Wyatt Center", x: 344, z: -904, r: 130, h: 70 },
      { name: "E. Bronson Ingram College", x: -72, z: 50, r: 140, h: 80 },
      { name: "Rand Hall", x: -21, z: -195, r: 120, h: 65 },
      { name: "Rothschild College", x: -349, z: -118, r: 200, h: 100 },
      { name: "Commons Houses", x: 430, z: -855, r: 230, h: 120 },
    ] },
    // Waypoint route (the golden GPS line): which ways it may follow and their cost multipliers (1 or more, so a straight line is never beaten), gaps up to joinM meters between ways are bridged, the start and goal snap to a way within snapM, it re-routes when the player is more than offRouteM off the line but no more often than minRerouteSec, the line is redrawn only after the player moved trimStepM, and its look: minimap width in px, outline extra px, full map width in meters (clamped to min and max px), colors
    route: { kinds: { road: 1.15, sidewalk: 1, steps: 1.3 } as Record<string, number>, joinM: 4, snapM: 80, offRouteM: 18, minRerouteSec: 2.5, trimStepM: 0.4, miniPx: 3, outlinePx: 1.6, fullWidthM: 3.5, fullMinPx: 3, fullMaxPx: 9, color: "#ffc933", outline: "#5a3d00", dotM: 6 },
    settingsPanelPx: 520,
    swingTip: { fadeInSec: 0.6, holdSec: 6, fadeOutSec: 1.2, topPx: 140 }, // first-time web swing note: fade in, stay, fade out, distance from the top of the screen (px)
    touch: { deadZone: 0.25, sprintAt: 0.92, lookScale: 2.3 } }, // phone controls: stick dead zone, stick fraction that sprints, drag pixels to mouse pixels
  paths: {
    // Default widths in meters by highway tag, used when OSM has no width tag.
    widths: { motorway: 12, trunk: 10, primary: 9, secondary: 8, tertiary: 7, residential: 6, unclassified: 6, living_street: 5, service: 3.5, pedestrian: 4, footway: 2, path: 1.5, cycleway: 2, track: 3, steps: 2 } as Record<string, number>,
    defaultRoadWidth: 6,
    defaultPathWidth: 1.5,
    laneWidth: 3.2, // used when OSM gives lanes but no width
    // Adjacent paving shares one height. Only raised details need extra clearance.
    heights: { lawn: 0, plaza: 0.02, water: 0.01, road: 0.02, sidewalk: 0.02, steps: 0.035, curb: 0.06 }, // nearly flush with the graded ground so feet and lamp bases do not sink; the polygon offset below keeps the layers apart
    zOffsetUnits: 12, // polygon offset that keeps the thin pavement layers over the terrain
    surfaceTile: 8,
    bevel: 0.18,
    sidewalkCorner: {
      acuteRadius: 1.5, // fillet radius (m) for acute converging sidewalk angles (<= rampStartDeg)
      obtuseRadius: 3.0, // fillet radius (m) for right angles and above (>= 90 deg)
      rampStartDeg: 45, // angle (deg) where radius begins ramping up to obtuseRadius at 90 deg
      maxAngleDeg: 165, // ignore nearly-straight bends above this interior angle
      maxSetback: 6.0, // cap tangent setback (m) on razor-sharp slivers
      curveTolerance: 0.05, // max arc chord error (m)
      overlap: 0.02, // tuck wedge base inside the sidewalk (m) to prevent rounding slits
    },
    grassEdge: { width: 0.01, wave: 0.18, frequency: 4, colorStep: 0.5 },
    tierLift: 0.008, // vertical lift (m) per path tier so merged layers stack without z-fighting
    drapeMargin: 0.004, // paving triangles the ground would come within this (m) of poking through are cut to follow it (src/world/drape.ts)
    maxSegment: 2, // path segments are split to this length (m) so the ribbon follows the terrain grid
    curbWidth: 0.25,
    streetWidth: 6, // a road this wide (m) keeps its asphalt where a building's fitted paving reaches over it
    asphaltDrives: ["way/776395716", "way/750465747", "way/1329167389", "way/467275322", "way/1474078465", "way/199423147"] as readonly string[], // narrower drives that do too, read off the 2026 aerial: clinic loop, Wesley Place, Featheringill, Baker, Stevenson
    maxMitre: 3, // mitre length cap as a multiple of half width, then the join is bevelled
    colors: {
      concrete: [0.80, 0.75, 0.67], joint: [0.57, 0.53, 0.47],
      pavers: [0.82, 0.8, 0.77], edging: [0.73, 0.70, 0.65],
      lawn: [0.49, 0.66, 0.29], plaza: [0.8, 0.7, 0.52], water: [0.36, 0.32, 0.21], road: [0.26, 0.27, 0.3], sidewalk: [0.86, 0.77, 0.6], steps: [0.7, 0.62, 0.48], curb: [0.9, 0.84, 0.72], rail: [0.57, 0.53, 0.47] } as Record<string, readonly [number, number, number]>,
  },
  terrain: {
    // Terraforming: ground is levelled across every path so grass meets the paving. Meters.
    pathGrade: {
      row: { grid: 58.6, u: [-514, -213], w: [-63, 146], feather: 12, rawWeight: 0.55 },
      // Chaffin Place: flights and retaining walls between level walks, which the grading would melt into slopes.
      surveyed: [{ grid: 6.8, u: [-868, -786], w: [-216, -128], feather: 6 }],
      kinds: ["sidewalk", "road", "steps"], sampleStep: 1, shoulder: 4, edgeMargin: 0.6, smoothWindow: 12, straightLen: 60, maxDev: 1.5 },
    // Sunken courts leveled to world height y, in a building grid frame, later entries win.
    cuts: [
      // Benton Chapel: the lidar slope runs over the south steps. A level foot for the forecourt, both flights and the terrace.
      { grid: 5.4, u: [-213.4, -199], w: [207, 223], y: 0.49, ease: 1.6 },
      // Central Library's west plaza (turned 90 degrees, so u runs east): level under the round end, then the brick arm climbs to the portal.
      { grid: 95.4, u: [202.5, 217.5], w: [245.8, 258.6], y: 0.96, ease: 2 },
      { grid: 95.4, u: [217.5, 228.6], w: [249, 255.6], y: 0.96, y1: 1.36, ease: 1.2 },
      // Garland rock garden walk: the lidar predates the 2025 garden and tilts a metre across it. Two even grades along the walk.
      { grid: 6.6, u: [-200, -178], w: [157.5, 165], y: 3.2, y1: 1.6, ease: 1.5 },
      { grid: 6.6, u: [-178, -150], w: [157.5, 165], y: 1.6, y1: 0.32, ease: 1.5 },
      // The bed keeps its height up to the Divinity School's areaway wall, where the lidar already drops into the areaway.
      { grid: 6.6, u: [-165, -150], w: [163.5, 166.4], y: 1.0, y1: 0.32, ease: 0.8 },
      // Tri Delta lower and upper landings and the opposite Phi Psi patio.
      // Leave room for the thickness of the terrain-following concrete.
      { grid: 59, u: [-295, -292.9], w: [-23.4, -18.6], y: -2, ease: 2 },
      { grid: 59, u: [-290.3, -287.5], w: [-23, -19], y: -0.88, y1: -0.76, ease: 2 },
      { grid: 58.9, u: [-308.5, -305.6], w: [-23, -18.6], y: -1.76, ease: 3 },
      // St. Augustine’s front stair. Keep the bank below the treads across
      // the full flight, with a level approach at the bottom riser.
      { grid: 59.2, u: [-294, -291.25], w: [5.15, 9.35], y: -2.01, ease: 1.5 },
      { grid: 59.2, u: [-291.25, -289.1], w: [5.15, 9.35], y: -2.01, y1: -0.71, ease: 1.5 },
      { grid: 59.2, u: [-289.1, -286.9], w: [5.25, 9.25], y: -0.69, ease: 1.2 },
      // St. Augustine’s rear apron meets the promenade flush. Keep the
      // lower door well below the stair treads and inside the retaining walls.
      { grid: 59.2, u: [-238.4, -235.1], w: [9, 29], y: 1.80, ease: 3 },
      { grid: 59.2, u: [-244, -240.6], w: [8.6, 12.8], y: 0.24, ease: 2.3 },
      // Greek Row lawns. Rotate 90 degrees to grade along the entrance walks.
      // Follow the underside of the paving and ease out into the surveyed grass.
      { grid: 148, u: [64, 76.63], w: [364.38, 377.82], y: -2.84, y1: -0.83, ease: 3.7 },
      { grid: 149.3, u: [115.62, 123.55], w: [434.5, 444.2], y: 0.025, y1: -0.20, ease: 3.2 },
      // Level the foot of each flight across its full width, allowing for
      // the concrete finish. Blend back to the surveyed lawn beyond the walk.
      { grid: 60.1, u: [-527.8, -523.9], w: [-3.5, -1], y: -7.22, ease: 2.2 }, // SAE
      { grid: 59, u: [-462.3, -458.4], w: [4.3, 6.5], y: -6.44, ease: 1.6 }, // ZBT
      { grid: 59.5, u: [-415.9, -411.9], w: [11, 13], y: -5.82, ease: 2 }, // MCS
      { grid: 59.5, u: [-391, -387.4], w: [11, 13], y: -5.32, ease: 1.5 }, // ZTA
      { grid: 58.4, u: [-386.7, -384], w: [94.8, 97.8], y: -0.84, ease: 2.5 }, // ADPi
      { grid: 58, u: [-363.3, -361], w: [76.7, 80], y: -2.10, ease: 2.2 }, // BCM
      { grid: 59.3, u: [-442.5, -436.7], w: [124.5, 127.8], y: -0.84, ease: 1.1 }, // Chi Omega
      { grid: 60.2, u: [-348.6, -345.7], w: [100.5, 104.4], y: -1.59, ease: 1.9 }, // 2402 Vanderbilt
      { grid: 59.3, u: [-447.3, -442.7], w: [92.4, 95], y: -2.38, ease: 2 }, // Chi Omega rear
      { grid: 58.9, u: [-364.5, -361.6], w: [10.1, 14.2], y: -4.8, ease: 2 }, // NPHC east
      // Trim high terrain vertices under sloping concrete without raising
      // the lower lawn beside it. The rotated frames follow the ramp grades.
      { grid: 58.8, u: [-288, -284], w: [37.6, 42], y: -1.27, ease: 2, lowerOnly: true }, // Theta
      { grid: 59.3, u: [-399.5, -394.5], w: [-30.6, -26.4], y: -6.75, y1: -6.40, ease: 2, lowerOnly: true }, // Pi Phi
      { grid: 58.8, u: [-424, -416], w: [-20, -15.5], y: -4.87, y1: -5.58, ease: 2, lowerOnly: true }, // Sigma Nu
      { grid: 58.8, u: [-406, -402], w: [-55, -50], y: -7.13, ease: 2, lowerOnly: true },
      { grid: 150.4, u: [-11, -2], w: [435.6, 440.3], y: -5.25, y1: -6.2, ease: 2, lowerOnly: true }, // KKG
      { grid: 58.5, u: [-492, -488], w: [19.4, 26], y: -6.36, y1: -6.04, ease: 2, lowerOnly: true }, // Phi Delt
      { grid: 148.5, u: [5, 18], w: [467.6, 472.5], y: -6.29, y1: -4.55, ease: 2, lowerOnly: true },
      { grid: 59.5, u: [-417, -411], w: [13, 18], y: -4.86, ease: 1.8, lowerOnly: true }, // MCS
      { grid: 149.4, u: [19, 32], w: [310, 314.4], y: -1.23, y1: -1.87, ease: 2, lowerOnly: true }, // KA
      { grid: 58.1, u: [-326, -321.5], w: [73.4, 77.6], y: -2.08, y1: -2.54, ease: 2, lowerOnly: true }, // AEPi
      { grid: 58.1, u: [-317, -309], w: [66, 75], y: -1.58, y1: -2.48, ease: 2, lowerOnly: true },
      { grid: 58.1, u: [-349, -345], w: [80.3, 84.4], y: -2.53, y1: -2.19, ease: 2, lowerOnly: true },
      { grid: 148.4, u: [104, 113], w: [395, 400], y: 0.22, y1: 0.01, ease: 2, lowerOnly: true }, // ADPi
      { grid: 59.5, u: [-385.5, -380.3], w: [55, 61], y: -4.22, ease: 2, lowerOnly: true }, // ZTA
      // Clear the former East Garage bank from the new Ayers sidewalk.
      // The pavement falls north to the emergency crossing, then the valet.
      { grid: 6.7, u: [-811, -703], w: [218, 229], y: 1.12, y1: 0.29, ease: 3.8, paved: true },
      { grid: 6.7, u: [-703, -660], w: [218, 229], y: 0.29, y1: -0.18, ease: 2.7, paved: true },
      { grid: 6.7, u: [-642, -583], w: [218, 240], y: -0.32, y1: -0.4, ease: 3, paved: true },
      { grid: 6.8, u: [-611, -594], w: [196.2, 206], y: -0.14, y1: -0.31, ease: 1.6, paved: true },
      // KKG garden and upper entrance apron.
      { grid: 60.4, u: [-456.6, -437.7], w: [-35.9, -27.1], y: -7.53, ease: 1.25 },
      { grid: 60.4, u: [-441.6, -435.8], w: [-14.5, -10], y: -5.41, ease: 1.65 },
      // Join the west service walk to the raised lawn above the AEPi court.
      { grid: 60.2, u: [-328.4, -324], w: [101.9, 106], y: -0.97, ease: 2 },
      // Kappa Sigma rear yard and foot of the promenade steps.
      { grid: 60.2, u: [-324.45, -314.24], w: [95.05, 102.18], y: -2.33, ease: 1.5 },
      { grid: 60.2, u: [-302.85, -301.85], w: [116.99, 119.77], y: -1.86, ease: 1.2 },
      // AEPi court and drive run below the uphill lawn.
      { grid: 58.1, u: [-346.8, -326.4], w: [77.3, 85.2], y: -2.46, ease: 1.8 },
      { grid: 58.1, u: [-319.7, -316], w: [62.6, 74], y: -2.12, ease: 1.5 },
      { grid: 58.1, u: [-316, -310], w: [66.8, 74], y: -2.12, y1: -2.35, ease: 1.4 },
      // Keep the Village parking stalls and bottom steps below the raised terrace.
      { grid: 6.5, u: [-940, -913], w: [510, 516], y: 12.78, y1: 13.18, ease: 3, paved: true },
      // Village pool terrace behind the clubhouse.
      { grid: 6.5, u: [-937, -916], w: [519, 532.5], y: 15.95, ease: 1.2 },
      { grid: 5.5, u: [-359, -339], w: [179, 199], y: 1.55 }, { grid: 5.5, u: [-388, -363], w: [153.5, 180.5], y: 5.9 }, { grid: 5.5, u: [-388, -372], w: [180.5, 189], y: 5.9 }, { grid: 5.5, u: [-364, -339.5], w: [153.5, 159], y: 5.9 }, { grid: 5.5, u: [-337.4, -320.2], w: [153.5, 180.5], y: 5.9 }, { grid: 5.5, u: [-320.2, -305], w: [171.3, 180.5], y: 5.9 }, { grid: 5.5, u: [-364, -336], w: [157, 181], y: 1.7 }, { grid: 5.5, u: [-302.8, -299.4], w: [170, 186.5], y: 3.2 }, { grid: 5.5, u: [-299.6, -295.5], w: [172, 180.5], y: 3.2 }, { grid: 5.5, u: [-299.6, -295.5], w: [180.5, 186], y: 3.1 }, { grid: 5.5, u: [-299.6, -295.5], w: [186, 192], y: 2.6 }, { grid: 5.5, u: [-299.6, -295.5], w: [192, 197], y: 2 },
      // Extend only under the north reading bay, leaving the tree bed beside it at terrace grade.
      { grid: 5.5, u: [-336, -333.8], w: [161, 179.4], y: 1.7 },
      // Rothschild public court. The baked slope spans both floors of the
      // covered walk. Set the lawn just below the paving and return to grade
      // under the passage floors. The main wing datum is -7.54 m.
      { grid: 58.9, u: [-341, -313], w: [-76, -54.3], y: -4.75 },
      { grid: 58.9, u: [-351, -338.412], w: [-65.7, -55.7], y: -6.22, y1: -4.79 },
      { grid: 58.9, u: [-315.586, -304.7], w: [-65.7, -55.7], y: -4.79, y1: -3.88 },
      // South Tower basement. Keep the garden above the inner retaining wall.
      { grid: 7.1, u: [-977, -928], w: [413, 431], y: 9.2, ease: 2.2 },
      { grid: 7.1, u: [-977, -958], w: [430, 485], y: 9.2, ease: 1.7 },
      { grid: 7.1, u: [-977, -929], w: [484, 502], y: 9.2, ease: 2.8 },
      // Village beach volleyball court, aligned to the four mapped corners.
      { grid: 26.75, u: [-702.6, -678.2], w: [622.1, 636.4], y: 10.63, ease: 2.4 },
      // The Village garage exits at street level, below the east parking deck.
      { grid: 7.1, u: [-997, -982], w: [356.4, 375.5], y: 5.23, y1: 5.41, ease: 2.1 },
      // Remove the terrain mound inside the circular planter at 21st and the south sidewalk.
      { grid: 7.1, u: [-995, -983], w: [337.5, 355.1], y: 5.51, ease: 2 },
      // Beta court and pavilion, with a graded transition into the east drive.
      { grid: 58.6, u: [-282, -242.5], w: [84.3, 97], y: -1.03, ease: 3.5 },
      { grid: 58.6, u: [-282, -270], w: [82, 86], y: -1.03, ease: 1.4 },
      { grid: 58.6, u: [-264, -243], w: [108, 112.8], y: -0.61, ease: 1.5 },
      { grid: 58.6, u: [-271, -262], w: [111.8, 115.9], y: -0.88, ease: 2 }, // Beta
      // Grade the 2304B service bay independently of the lower Beta gate.
      { grid: 59, u: [-243.05, -238.45], w: [83.6, 88.55], y: -0.32, ease: 1.15 },
      { grid: 59, u: [-243.48, -236.55], w: [90.6, 93.7], y: -1.03, y1: 0.52, ease: 1.1 },
      { grid: 59, u: [-237.84, -236.24], w: [85.4, 88.95], y: 0.54, y1: 0.68, ease: 0.84 },
      // KA patio and its gate sit on the same lower terrace.
      { grid: 59.4, u: [-348.1, -321], w: [29.45, 36.48], y: -4.69, ease: 1.55 },
      // Lower Lambda Chi concrete apron ends at the brick wall below Beta.
      { grid: 59.1, u: [-271.2, -259.3], w: [65, 84.85], y: -1.74, ease: 0.55 },
      // Rand. The lidar surface blends both sides of the ramp and bridges the lower entrances.
      { grid: 58.8, u: [-130, -109], w: [99, 105.9], y: 4.65, y1: 5.6 },
      // Below the dining terrace, the west steps and the east walkway ramp.
      { grid: 58.8, u: [-127.5, -103], w: [105.9, 116], y: 5.45 },
      { grid: 58.8, u: [-136, -127.5], w: [101, 116], y: 4.7 },
      { grid: 58.8, u: [-110, -101], w: [112, 143], y: 5.65 },
      { grid: 58.8, u: [-104, -95], w: [141.5, 187.5], y: 5.2 },
      { grid: 58.8, u: [-104, -98.8], w: [115, 133], y: 4.95 },
      // Bring the terrain flush to the brick forecourt and ease it down smoothly into the lawn and paths.
      { grid: 58.8, u: [-116, -100.1], w: [70.3, 93], y: 4.24, ease: 6,
        polygon: [[-110.8, 70.3], [-100.1, 70.3], [-100.1, 93], [-111.5, 93], [-116, 86.5], [-116, 84.5], [-110.8, 78.5]] },
      { grid: 58.8, u: [-100.1, -96.5], w: [70.3, 93], y: 4.24, y1: 4.02, ease: 6 },
      // Post office: the steps and the door, the corner behind the ramp, and first the ramp itself beside the sidewalk.
      { grid: 87.37, u: [-41.4, -26.4], w: [238.6, 242.8], y: 3.85, y1: 2.7 },
      { grid: 58.8, u: [-140, -133.5], w: [192.5, 202], y: 2.65, paved: true },
      { grid: 58.8, u: [-147.5, -140], w: [191, 197], y: 2.6, paved: true },
      { grid: 58.8, u: [-113.5, -102.9], w: [185.5, 192.8], y: 3.5, paved: true },
      { grid: 58.8, u: [-102.9, -95], w: [187.5, 193], y: 5.45 },
      // River stones beside the post office steps.
      { grid: 58.8, u: [-133.5, -129], w: [193.5, 204], y: 4.6 },
      // Sarratt west court: the lower brick plaza, the steps toward the drive and the landing at the north bay.
      { grid: 58.8, u: [-196, -183], w: [108, 134], y: 2.55 },
      { grid: 58.8, u: [-203.5, -196], w: [121.5, 134], y: 1.65 },
      { grid: 58.8, u: [-186, -174], w: [86, 101], y: 3.8 },
      // Drive door.
      { grid: 58.8, u: [-182, -177], w: [149, 153], y: 2.45, paved: true },
      // Owen north walk (u8) in the old hall frame (grid 59.9): flat landings and ramps under the flights, see OWEN in shared/campusFitsCore.ts.
      // Parking lot between the Ben Schulman Center and the Student Life Center: one flat plane like the real asphalt, falling
      // 2 percent to the east so the Quad Market and Student Life Center corners keep their base height. It stops at the tree
      // bank to the north-east, see fitBenSchulmanCenterForJewishLife.
      { grid: 59.4, u: [-462.5, -444], w: [143.5, 196], y: -1.18, y1: -1.55 }, { grid: 59.4, u: [-444, -429.5], w: [163.5, 190.5], y: -1.55, y1: -1.84 }, { grid: 59.4, u: [-446, -442], w: [188, 196.5], y: -1.51, y1: -1.59 },
      { grid: 59.9, u: [196.69, 197.59], w: [180.3, 187.3], y: -10.17, y1: -10.65, paved: true }, { grid: 59.9, u: [191.29, 196.69], w: [180.3, 187.3], y: -10.01, paved: true }, { grid: 59.9, u: [190.09, 191.29], w: [180.3, 187.3], y: -9.37, y1: -10.01, paved: true },
      { grid: 59.9, u: [183.09, 190.09], w: [180.3, 193.3], y: -9.21, paved: true }, { grid: 59.9, u: [179.19, 183.09], w: [186.3, 193.3], y: -7.2, y1: -9.21, paved: true }, { grid: 59.9, u: [168.09, 179.19], w: [186.3, 193.3], y: -7.05, paved: true },
      // Keep the inside corners of the landings clear on the two-metre terrain grid.
      { grid: 58.8, u: [-292, -289.4], w: [37.5, 42], y: -2.15, ease: 1.6, lowerOnly: true }, // Theta
      { grid: 59.1, u: [-269.4, -265.9], w: [59.5, 61.8], y: -0.95, ease: 1.6, lowerOnly: true }, // Lambda Chi
      { grid: 58.8, u: [-429, -424.5], w: [-55, -50], y: -7.7, y1: -6.76, ease: 2, lowerOnly: true }, // Sigma Nu
      { grid: 58, u: [-378, -372.5], w: [105, 111], y: -0.87, ease: 2, lowerOnly: true }, // BCM
      { grid: 58.6, u: [-246, -243], w: [107.5, 112], y: -0.65, ease: 1.5, lowerOnly: true }, // Beta
      // The Ingram Commons lower quad (shared/commonsGrounds.ts): the ground stays under the junction plaza, the curved stairs, the
      // switchback ramp, the main stair by Hank Ingram and Memorial's stair, so their own surfaces carry the walker.
      ...commonsCuts(),
      ...CHAFFIN_CUTS, // flights and walls between the Chaffin Place blocks
    ] as readonly { grid: number; u: readonly [number, number]; w: readonly [number, number]; y: number; y1?: number; lowerOnly?: true; paved?: true; polygon?: readonly (readonly [number, number])[]; ease?: number }[], pavedColor: [0.74, 0.71, 0.66], lodFarM: 170, manifest: "/world/terrain.json", color: [0.47, 0.64, 0.28], brown: [0.50, 0.61, 0.30], brownMix: 0.36, // warm lawn green and the softer worn patches it blends into
     buildingSkirt: 4,
    // Holes cut out of the terrain mesh (src/world/terrainHoles.ts), in a building grid frame: convex parts in (u, w), and the
    // drop to the floor below the rim (fall checks only; the owner's massing draws the walls, floor and stairs). Heights are
    // untouched, so building bases stay put. Buttrick Hall west areaway (plans.md; AREAWAY_HOLE in shared/fitButtrick.ts): the
    // well from the wall to the retaining wall's centre line, out round the stair tower, open at the south stair head and
    // running 0.6 m inside the building so no sliver shows at the wall.
    holes: [
      { grid: 5.7, depth: 2.3, parts: [
        [[-259.45, 31.05], [-237.9, 31.05], [-237.9, 33.2], [-259.45, 33.2]],
        [[-254.8, 31.3], [-254.8, 31.05], [-253.3, 29.3], [-249.7, 29.3], [-248.0, 31.05], [-248.0, 31.3]],
      ] },
      courtCut,
    ] as readonly { grid: number; depth: number; parts: readonly (readonly (readonly [number, number])[])[] }[],
    holeClear: 0.8, // street shrubs and bed plants keep this far from a hole (m)
    holeBenchClear: 9, // walkside benches keep this far from a hole and its fence (m)
    holeEps: 1e-7, // clipping tolerance in square meters: slivers smaller than this are dropped, points on an edge count as outside
  },
  funMode: {
    // The swing key picks anchors by itself, the mouse swings or zips at the crosshair. dive is its key held in the air. Never Ctrl: Ctrl+W closes the browser tab.
    keys: { swing: "KeyR", swingMouse: "Mouse0", glider: "KeyZ", ledgeGrab: "KeyY", dive: "KeyQ" }, // doubleJump has no key, it is Space in the air
    maxSpeed: 55, // global speed cap, m/s
    swing: {
      // A held press can catch a target or the end of the cooldown for this many seconds.
      inputGrace: 0.25, cooldownSec: 0.28, shootSec: 0.1,
      range: 48, webRange: 100,
      scan: { winW: 0.38, winH: 0.36, cols: 7, rows: 4, raysPerFrame: 1, everyFrames: 5, minSep: 0.045 },
      aimAssist: 1.2, minPropHeight: 2.5, floorNy: 0.9, minAnchorHeightAboveFeet: 1.8,
      // Rope lengths and clearances in meters, speeds in m/s and accelerations in m/s².
      minRope: 3, lowClear: 1.3, standoff: 4, reelSpeed: 16, bounce: 0.25,
      maxSpeed: 55, gravity: 20, steerAccel: 26, flySteer: 10, releaseBoost: 1.05, releaseMaxDescent: 7,
      // Pendulum feel. Gravity is pumpDown times stronger while falling, so each swing gains speed. Above dragStart m/s, a drag of
      // drag * (speed - dragStart)^2 m/s^2 holds the top speed near 45 instead of a hard wall. attachBoost m/s is added along the
      // heading when a web catches, below attachBoostBelow m/s, so a swing from a standstill gets going.
      poseFullSpeed: 40, // m/s at which the swing pose is fully stretched
      pumpDown: 1.35, dragStart: 30, drag: 0.09, attachBoost: 5, attachBoostBelow: 22,
      // Space while swinging lets go with jumpUp m/s up and jumpForward m/s along the travel.
      jumpUp: 7, jumpForward: 3,
      // Dive: hold the dive key in the air to fall gravityMul times harder, up to maxFall m/s, with the swing's light steering.
      dive: { gravityMul: 1.9, maxFall: 50 },
      // Automatic anchors for the swing key. Rays fan out at each elevation and azimuth (both sides) around the heading, raysPerFrame
      // at a time while the swing key is held or the player is in the air, and hits are kept keepSec. Scoring prefers anchors
      // aheadBase + aheadPerSpeed * speed meters ahead, idealHeight above the feet, within sideMax to the side, and the other side
      // from the last one. velocityHeadingMin m/s: below this the camera, not the motion, sets the heading.
      auto: {
        elevationDeg: [42, 58, 74], azimuthDeg: [18, 42], raysPerFrame: 1, burst: 4, keepSec: 0.6, // burst: rays cast at once on a press with nothing fresh
        minHeight: 5, maxBehind: 2, aheadBase: 7, aheadPerSpeed: 0.35, idealHeight: 15, sideMax: 12, sideDeadZone: 1.5,
        wAhead: 0.6, wHeight: 0.5, wSide: 0.4, alternateBonus: 0.25, velocityHeadingMin: 4,
      },
      blockFrac: 0.3, groundPop: 6, hopSpeed: 7.5, hopBelow: 12,
      // Aiming up above the character's horizontal plane swings; aiming level or below zips (dashes).
      // Zip: the web catches and we hang there catchSec with gravity off while our speed bleeds away (catchDecel 1/s), turning to
      // the hit. Then a throw lands us aimUp m above the hit: flight time is the distance at speed m/s, between minSec and maxSec.
      // cooldownSec: no new zip for this long after one fires (swings are not held back). flipChance: odds the fling does a somersault.
      // releaseFlipChance: odds of a random flip (avatar.releaseFlip) when letting go of a swing.
      zip: { catchSec: 0.16, catchDecel: 8, speed: 40, minSec: 0.22, maxSec: 1.6, aimUp: 0.3, cooldownSec: 1, flipChance: 0.15 },
      releaseFlipChance: 0.2,
    },
    doubleJump: { height: 1.5, count: 1, rollSec: 0.6 }, // second jump height m, extra jumps allowed
    glider: { sinkSpeed: 2.5, forwardSpeed: 14, turnAccel: 8 }, // fall rate m/s, forward m/s, turn accel m/s^2
  },
  // Mode hotbar (keys 1 to 7). carRoadM: the car slot needs a road lane this close to the player. pollSec: how often the slots re-check what is allowed.
  hotbar: { holdSec: 0.22, wheelPx: 40, wheelRestSec: 0.06, pickEdgePx: 8, carRoadM: 14, pollSec: 0.25, warnSec: 2.2, splitSec: 0.28, captionSec: 3.2 }, // holdSec: 2 or 5 held this long opens the ride picker; wheelPx: scroll per step in it, wheelRestSec: the least time between steps; captionSec: how long the mode name above the bar takes to fade out; warnSec: how long a refusal message floats above the bar; splitSec: the bar parting around the speedometer
  // Mode switch animations (src/systems/transitionPlan.ts). A press while one plays is ignored. *Sec are how long the runner waits at each step; the
  // drone steps are the same times the drone's own launch and landing take. Squash and stretch are scale factors (x and z, y); heights are meters.
  transition: {
    morphSec: 0.5, spawnSec: 0.4, mountSec: 0.45, dismountSec: 0.32, droneLaunchSec: 2.6, droneLandSec: 0.9, webSec: 0.7, // vanishSec runs beside the next step
    vanishSec: 0.28,
    squash: [1.35, 0.6] as const, stretch: [0.55, 1.45] as const, // the human or squirrel flattens, then stretches thin as it winks out, and the reverse coming in
    dropHeight: 3.2, carDropHeight: 4.5, bounce: 0.22, // a bike, scooter or car falls in from this high and bounces once
    mountHop: 0.32, hopOff: 0.28, // the rider's hop onto a ride and off it
    liftHeight: 1.7, spinUp: 0.4, launchAhead: 1.1, // drone launch: it is set down launchAhead m in front of the player, hovers liftHeight high before the camera goes to it, and the props reach full speed by this share of the launch
    // Drone launch beats, as shares of droneLaunchSec: the throw pose runs to throwEnd and the drone leaves the hand at release, lands by landAt, then lifts off; the goggles go on at
    // gogglesAt, and from zoomFrom the camera flies in to the drone. startScale: the size it has in the hand (share of full), arc: how high the throw lofts (m).
    droneThrow: { throwEnd: 0.6, release: 0.42, landAt: 0.58, gogglesAt: 0.5, zoomFrom: 0.8, startScale: 0.22, arc: 0.9, tumbles: 1.5, zoomFov: 0.28 },
    carBeamSec: 0.22, // a car mount takes this much longer than a bike mount: the rider shrinks into the seat and out again
    webSpins: 1, swingHop: 0.75, // swing flourish: turns of the spin and how high the player jumps (m)
    puff: { count: 14, size: [0.3, 1.0] as const, lifeSec: 0.7, color: [0.92, 0.9, 0.85] as const, alpha: 0.5, rise: 0.8, spread: 1.7 },
    sparkle: { count: 18, size: [0.12, 0.3] as const, lifeSec: 0.55, color: [1, 0.92, 0.55] as const, spread: 2.4 },
  },
  news: { joins: 2 }, // how many joins show each NEW THIS WEEK popup, in case the first one is skipped past
  foodBoostCap: { speed: 2.5, jump: 2.5 }, // the most that stacked food boosts can multiply running speed and jump strength. Items are in shared/foodDatabase.ts
  cash: {
    pay: { daily: 20, quest: 100, kart: 25, speedRun: 15, best: 30, squirrel: 25, minute: 1 }, // Commodore Cash paid for each way of earning it
    minuteSec: 60, // play time that pays `minute`, menus and the title screen not counted
  },
  save: { key: "vandy-game-save-v1", intervalSec: 30 },
  // Where a player picks up again: noted in the save every noteSec (it reaches storage with the regular save every 30 s and when the tab hides), sent to the account every accountSec (only after moving minMoveM), never beyond maxM of the origin.
  resume: { noteSec: 2, accountSec: 60, minMoveM: 5, maxM: 20000 },
  // A player who leaves stays on as a wandering NPC for lingerSec, then goes once they are farther than farM (never a pop in view), and at the latest after capSec. It strolls the sidewalks at speed m/s, resting idleMin to idleMax s between walks of up to rangeM, and starts from a walk within nodeM.
  leftBehind: { lingerSec: 120, farM: 35, capSec: 600, speed: 1.3, idleMin: 3, idleMax: 10, rangeM: 70, nodeM: 15, turnRate: 6 },
  render: {
    outdoorLayerMask: 0x0fffffff,
    interiorLayerMask: 0x10000000,
    sharedLayerMask: 0x1fffffff,
  },
  ebiInterior: {
    buildingId: "relation/10625821",
    elevation: 600,
    wallThicknessMin: 0.16,
    corridorHeight: 3.75,
    lobbyHeight: 4.3,
    greatRoomHeight: 5.6,
    diningEaveHeight: 5.2,
    diningRidgeHeight: 8.1,
    serveryHeight: 3.8,
    windowSill: 0.9,
    windowHead: 3.25,
    diningWindowHead: 4.5,
    greatRoomWindowHead: 4.6,
    doorHeight: 2.55,
    slabPad: 0.25,
    backdropColor: [0.55, 0.75, 0.95] as const, // blue sky around any interior
    ambientIntensity: 0.72,
    ambientColor: [1.0, 0.96, 0.89] as const,
    groundColor: [0.34, 0.29, 0.24] as const,
    glassEmissive: [0.68, 0.72, 0.76] as const,
    glassDiffuse: [0.78, 0.82, 0.86] as const,
    fixtureEmissive: [1.0, 0.88, 0.64] as const,
    tones: {
      plaster: [0.90, 0.86, 0.77] as const,
      limestone: [0.80, 0.76, 0.68] as const,
      mahogany: [0.29, 0.16, 0.09] as const,
      walnut: [0.22, 0.13, 0.08] as const,
      oakFloor: [0.46, 0.32, 0.19] as const,
      oakTable: [0.64, 0.47, 0.28] as const,
      stoneFloor: [0.78, 0.74, 0.67] as const,
      terrazzoStripe: [0.54, 0.26, 0.20] as const,
      carpet: [0.46, 0.17, 0.15] as const,
      greatCarpet: [0.44, 0.18, 0.16] as const,
      diningSage: [0.49, 0.54, 0.43] as const,
      greatTerracotta: [0.58, 0.27, 0.20] as const,
      morrisWall: [0.46, 0.44, 0.31] as const,
      serveryTile: [0.76, 0.72, 0.64] as const,
      granite: [0.14, 0.14, 0.15] as const,
      steel: [0.68, 0.70, 0.72] as const,
      leather: [0.46, 0.25, 0.13] as const,
      burgundyLeather: [0.38, 0.13, 0.14] as const,
      brass: [0.72, 0.56, 0.26] as const,
      iron: [0.13, 0.13, 0.14] as const,
      ceilingTile: [0.87, 0.84, 0.78] as const,
      bookTintA: [0.48, 0.18, 0.15] as const,
      bookTintB: [0.18, 0.30, 0.22] as const,
      bookTintC: [0.20, 0.24, 0.38] as const,
    },
  },
  // Alumni Hall level 1 (way/544397714). Layout from shared/alumniInteriorPlan.ts; finishes from the 2013 renovation photos.
  elevator: {
    doorHeight: 2.4, jamb: 0.12, carMargin: 0.15, depth: 1.7, slideSec: 0.5, floorSec: 0.85,
    doorHalfDepth: 0.03, floorHeight: 0.015,
    frame: [0.55, 0.38, 0.2, 1] as const, leaf: [0.66, 0.68, 0.7, 1] as const, seam: [0.3, 0.31, 0.33, 1] as const,
    carWall: [0.5, 0.34, 0.2, 1] as const, carFloor: [0.3, 0.3, 0.32, 1] as const, lamp: [1, 0.95, 0.8, 1] as const,
  },
  // Kirkland Hall interior. Plan numbers are level 1 trace pixels (shared/kirklandPlan.ts). Heights are estimates.
  kirklandInterior: {
    buildingId: "way/544397715",
    elevation: 700,
    grid: 59,
    pxPerM: 13.3,
    snapPx: 6,
    storey: 4.2,
    slab: 0.15,
    doorHeight: 2.3,
    rail: 1.05,
    treads: 12,
    footprint: [[320, 482, 366, 414], [296, 507, 414, 655], [52, 750, 655, 868], [222, 575, 868, 890], [297, 504, 890, 952]],
    footprintTop: [[296, 507, 530, 655], [52, 750, 655, 868], [222, 575, 868, 890], [297, 504, 890, 952]],
    // Front stair halls: u where flights start, turn and end; w of the outer and inner edges.
    stairs: [
      { entry: 7.7, turn: 12.3, end: 14.2, outer: 12.1, inner: 7 },
      { entry: 7.7, turn: 12.3, end: 14.2, outer: -14, inner: -9.2 },
    ],
    // Two cars; doors assumed to face the rear corridor.
    elevator: { wallPx: 432, yPx: [657, 697], halfPx: 8 },
    lights: [[401, 460], [401, 580], [401, 755], [300, 755], [500, 755], [137, 750], [665, 750], [401, 870]],
    lightRange: 16,
    lightIntensity: 0.55,
    floorColor: [0.55, 0.46, 0.36, 1],
    ceilingColor: [0.93, 0.92, 0.89, 1],
    wallColor: [0.86, 0.83, 0.76, 1],
    doorColor: [0.34, 0.22, 0.14, 1],
    stairColor: [0.62, 0.6, 0.56, 1],
    lampColor: [1, 0.95, 0.82, 1],
  },
  // K1 Speed Nashville (shared/k1Track.ts has the track). Sizes from the venue's videos and gallery, heights are estimates.
  k1Hall: {
    barrier: {
      colliderStep: 0.7, colliderHeight: 2.2, colliderSink: 0.3, // karts slide along this, the drawn rail is 0.55 m
      drawStep: 0.42, piece: 3, seam: 0.014, tongue: 0.085,
      springEvery: 3.1, springY: 0.3, springR: 0.05, postOut: 0.82, foot: 0.1,
      kerbTick: 0.36, kerbWidth: 0.24, kerbHeight: 0.03,
    },
    wallThickness: 0.4, // white is a shade blue throughout: the ambient light of every interior is warm, this hall's lamps are not
    columns: { x0: -40.5, stepX: 10, nx: 9, z0: -33.5, stepZ: 11.25, nz: 7, size: 0.26, clear: 0.55 }, // the spacing that keeps most of the grid off the track
    roof: { girderY: 5.36, girderH: 0.4, joistEvery: 2, joistH: 0.4, web: 0.9, deckBay: 10.75 },
    lamps: { nx: 9, nz: 8, y: 5.12, radius: 0.22 },
    lights: { x: [-29, 0, 29], z: [-25, 0, 25], y: 5, range: 34, intensity: 0.42 }, // nine: the tenth slot of the material is the ambient light
    gantry: { s: 5, post: 3.65, lampY: 3.05, lampGap: 0.62, lampRadius: 0.19 }, // stands a little past the line so pole position can still see its lamps
    sheet: { size: 4096, pxPerM: 44 }, // the floor and everything printed, on one texture
    screens: { fps: 4, width: 1024, height: 576 },
    rail: { height: 1.05, thickness: 0.1, post: 1.5 },
    colors: {
      white: [0.86, 0.9, 0.93, 1], red: [0.84, 0.13, 0.125, 1], black: [0.09, 0.092, 0.105, 1], seam: [0.3, 0.29, 0.28, 1], spring: [0.13, 0.13, 0.14, 1],
      steel: [0.62, 0.67, 0.73, 1], steelDark: [0.23, 0.25, 0.275, 1], panel: [0.47, 0.52, 0.58, 1], print: [0.9, 0.95, 1, 1], wall: [0.86, 0.92, 0.99, 1], wallSeam: [0.68, 0.73, 0.79, 1],
      column: [0.85, 0.91, 0.98, 1], joist: [0.55, 0.585, 0.62, 1], girder: [0.82, 0.88, 0.95, 1], rubber: [0.1, 0.1, 0.105, 1], yellow: [0.95, 0.76, 0.1, 1], blue: [0.05, 0.42, 0.72, 1],
      lampOn: [1, 1, 0.98, 1], lampOff: [0.2, 0.03, 0.03, 1], wood: [0.62, 0.45, 0.28, 1], green: [0.1, 0.5, 0.25, 1], gold: [0.83, 0.68, 0.3, 1],
    },
  },
  // Interiors written as plan data (shared/interiors), drawn by src/world/planInterior.ts. Sizes in meters.
  planInterior: {
    windowTint: [0.56, 0.79, 1] as const, windowAlpha: 0.17,
    swingSeconds: 0.38, leafDepth: 0.05,
    glazedPanelWidth: 0.9, casing: 0.09, doubleDoor: 1.55, handle: 1, transom: 0.72,
    balusterPitch: 0.18, balusterWidth: 0.025, handrailDepth: 0.075,
    snapPx: 6, slab: 0.15, doorHeight: 2.3, windowSill: 0.9, windowHead: 2.4, halfWall: 1.1, rail: 1.05, railThickness: 0.08,
    landing: 1.5, riser: 0.18, elevatorWidth: 1.1,
    spawnStep: 1.2, // how far inside a door you appear
    shellMargin: 1.5, // how far outside the walls the black box round an arena stands
    groundMargin: 40, groundDrop: 0.5, // an unseen floor under everything, so a fall lands on something
    lightDrop: 0.8, lightRange: 14, lightIntensity: 0.55, lampSize: 0.5,
    lightColor: [1.0, 0.93, 0.8] as const,
    colors: {
      floor: [0.55, 0.46, 0.36, 1] as const, ceiling: [0.93, 0.92, 0.89, 1] as const, wall: [0.86, 0.83, 0.76, 1] as const,
      door: [0.34, 0.22, 0.14, 1] as const, stair: [0.62, 0.6, 0.56, 1] as const, rail: [0.25, 0.18, 0.12, 1] as const,
      glass: [0.7, 0.8, 0.86, 1] as const, lamp: [1, 0.95, 0.82, 1] as const,
    },
    check: { cell: 0.1, stepHeight: 0.3, maxSlopeDeg: 40, minStorey: 2.6, maxDoorGap: 12 },
  },
  // Raked stands round an indoor court (shared/arena.ts), drawn by src/world/arenaPart.ts and arenaFittings.ts. Sizes in meters.
  arena: {
    layer: 0.03, // the least distance between two faces that lie one over the other, so they do not flicker
    // Moving screens: redraws a second, seconds a scene stays on, ribbon lengths a second, and where the two clocks start, seconds.
    live: { fps: 12, sceneSec: 6, ribbonSpeed: 0.02, tipoff: 3600, shotClock: 30 },
    // People in the stands (src/systems/standCrowd.ts): share of the seats taken, meters at which faces and details appear and at which they stop being drawn, how much of their color the dim house lights leave, and the share in school colors.
    crowd: { fill: 0.35, far: [14, 160] as const, shade: 0.72, turn: 0.35, size: 0.05,
      fans: 0.55, fanColors: [[0.08, 0.08, 0.09], [0.08, 0.08, 0.09], [0.78, 0.62, 0.28], [0.78, 0.62, 0.28], [0.9, 0.89, 0.86]] as readonly (readonly [number, number, number])[] },
    chord: 3.4, // longest straight piece of a curved row
    seatWidth: 0.56, benchSeat: 0.62, seatHeight: 0.45, seatBack: 0.86,
    parapet: 0.55, rail: 1.05, railPost: 2.6, deck: 0.45, nosing: 0.13, divider: 0.75, door: { width: 1.9, height: 2.3 },
    // House lights are low and the court is bright. Heights are over the court; at most ten in each list, the material's limit.
    courtLights: [[-10, -9, 15], [10, -9, 15], [-10, 9, 15], [10, 9, 15], [0, 0, 7]] as const, courtRange: 34, courtIntensity: 0.55,
    standLights: [[0, 0, 17], [0, -20, 13], [0, 20, 13], [-30, 0, 15], [30, 0, 15], [0, -29, 4], [0, 29, 4], [0, -30, 8], [0, 30, 8]] as const, standRange: 46, standIntensity: 0.46,
    colors: {
      black: [0.045, 0.045, 0.05, 1] as const, panel: [0.075, 0.075, 0.085, 1] as const, tread: [0.17, 0.165, 0.16, 1] as const, riser: [0.12, 0.118, 0.115, 1] as const,
      nosing: [0.82, 0.62, 0.12, 1] as const, chair: [0.1, 0.1, 0.11, 1] as const, chairTrim: [0.3, 0.245, 0.13, 1] as const,
      theatre: [0.2, 0.225, 0.21, 1] as const, armrest: [0.58, 0.35, 0.17, 1] as const, bench: [0.27, 0.15, 0.095, 1] as const,
      hallWall: [0.83, 0.77, 0.65, 1] as const, hallBand: [0.72, 0.58, 0.27, 1] as const, soffit: [0.27, 0.265, 0.26, 1] as const, plaster: [0.5, 0.47, 0.42, 1] as const, rail: [0.1, 0.1, 0.11, 1] as const,
      wood: [0.78, 0.6, 0.38, 1] as const, truss: [0.34, 0.31, 0.26, 1] as const, deck: [0.1, 0.1, 0.11, 1] as const,
      steel: [0.62, 0.63, 0.65, 1] as const, orange: [0.9, 0.3, 0.08, 1] as const, glass: [0.8, 0.86, 0.9, 1] as const,
      spot: [1, 0.98, 0.94, 1] as const, warm: [1, 0.86, 0.6, 1] as const, galleryWall: [0.9, 0.88, 0.82, 1] as const, gold: [0.85, 0.7, 0.36, 1] as const,
    },
  },
  // Mayfield lodge interiors. Plan and room list: shared/mayfieldInteriorPlan.ts (traced from the Mayfield C level 1 and 2 plans).
  // Furniture tuples are [x0, x1, y0, y1, base, height, color, solid]; bedroom ones are room-local meters (x from the door wall, y from the door side wall).
  mayfieldInterior: {
    blocks: ["way/544413658", "way/544413659", "way/544413655", "way/544413656", "way/544413657"],
    elevation: 800,
    grid: 0,
    groundReach: 70,
    groundThickness: 0.5,
    lightColor: [1.0, 0.93, 0.8] as const,
    lights: {
      level1: [[2.6, 8.4, 2.9, 9, 0.8], [5.0, 6.9, 2.9, 9, 0.7], [0.6, 3.8, 2.5, 5, 0.6], [-1.9, 5.3, 2.5, 5, 0.6], [-1.9, 2.75, 2.5, 5, 0.6],
        [3.0, 1.3, 2.5, 5, 0.6], [8.0, 5.0, 2.5, 5, 0.6], [8.0, 7.6, 2.5, 5, 0.6], [3.4, 3.5, 2.5, 5, 0.6]],
      level2: [[-1.9, 5.3, 5.3, 5, 0.6], [-1.9, 2.75, 5.3, 5, 0.6], [3.0, 1.3, 5.3, 5, 0.6], [8.0, 5.0, 5.3, 5, 0.6], [8.0, 7.6, 5.3, 5, 0.6],
        [3.5, 5.0, 5.2, 6, 0.6], [0.6, 3.5, 5.2, 5, 0.6], [3.4, 3.5, 5.2, 5, 0.6], [3.7, 8.2, 4.8, 8, 0.8]],
    },
    spawnStep: 1.2, // how far inside the front door you stand on arrival
    stairSoffit: 0.22, // thickness of the stair slab where it is open underneath, meters
    stairClearance: 1.9, // headroom needed under the stair for the open passage, meters
    stairTreadColorTop: [0.33, 0.34, 0.32, 1] as const,
    windowFrame: 0.06,
    transomAt: 0.42, // fraction of a window's height where the horizontal bar sits, as on the exterior sashes
    windowGlassThickness: 0.03,
    doorHeaderTrim: 0.06,
    baseboard: 0.1,
    guardCap: 0.06,
    colors: {
      wall: [0.9, 0.89, 0.84, 1], ceiling: [0.94, 0.93, 0.9, 1], floorWood: [0.62, 0.38, 0.2, 1], floorTile: [0.78, 0.79, 0.77, 1],
      oak: [0.69, 0.43, 0.17, 1], baseboard: [0.32, 0.2, 0.12, 1], carpet: [0.33, 0.34, 0.32, 1], frame: [0.1, 0.1, 0.11, 1], glass: [0.3, 0.36, 0.42, 1],
      exitDoor: [0.93, 0.93, 0.9, 1], metal: [0.1, 0.1, 0.11, 1], mattress: [0.1, 0.14, 0.3, 1], wood: [0.74, 0.5, 0.25, 1],
      woodDark: [0.55, 0.35, 0.16, 1], deskTop: [0.46, 0.56, 0.64, 1], chair: [0.38, 0.42, 0.48, 1], sofa: [0.45, 0.48, 0.52, 1],
      armchair: [0.15, 0.17, 0.2, 1], tv: [0.05, 0.05, 0.06, 1], fridge: [0.92, 0.92, 0.9, 1], counter: [0.8, 0.76, 0.68, 1],
      steel: [0.7, 0.72, 0.74, 1], porcelain: [0.95, 0.95, 0.93, 1], grass: [0.33, 0.52, 0.26, 1], lamp: [1, 0.95, 0.82, 1],
      shower: [0.78, 0.86, 0.9, 1], burner: [0.12, 0.12, 0.13, 1],
    } as Record<string, readonly number[]>,
    bedroom: {
      inset: 0.1, // furniture stays this far inside the wall center lines
      items: [
        // wardrobe: two sides, shelves, a hanging rod, on the long wall away from the door
        [0.12, 0.15, 1.84, 2.34, 0, 2.0, "woodDark", 1], [0.99, 1.02, 1.84, 2.34, 0, 2.0, "woodDark", 1],
        [0.12, 1.02, 1.84, 2.34, 1.97, 0.04, "woodDark", 0], [0.12, 1.02, 1.84, 2.34, 0.05, 0.03, "woodDark", 0],
        [0.55, 1.02, 1.84, 2.34, 0.45, 0.03, "woodDark", 0], [0.55, 1.02, 1.84, 2.34, 0.85, 0.03, "woodDark", 0], [0.55, 1.02, 1.84, 2.34, 1.25, 0.03, "woodDark", 0],
        [0.15, 0.55, 2.08, 2.12, 1.7, 0.03, "steel", 0],
        // lofted bed: posts, mattress, two drawer pedestals under it
        [1.1, 1.15, 1.35, 1.4, 0, 1.45, "metal", 0], [3.08, 3.13, 1.35, 1.4, 0, 1.45, "metal", 0],
        [1.1, 1.15, 2.29, 2.34, 0, 1.45, "metal", 0], [3.08, 3.13, 2.29, 2.34, 0, 1.45, "metal", 0],
        [1.1, 3.13, 1.35, 1.4, 1.1, 0.07, "metal", 0], [1.1, 3.13, 2.29, 2.34, 1.1, 0.07, "metal", 0],
        [1.12, 3.11, 1.4, 2.29, 1.17, 0.2, "mattress", 1],
        [1.2, 1.7, 1.55, 2.3, 0, 0.95, "wood", 1], [2.5, 3.0, 1.55, 2.3, 0, 0.95, "wood", 1],
        [1.23, 1.67, 1.52, 1.55, 0.06, 0.26, "woodDark", 0], [1.23, 1.67, 1.52, 1.55, 0.36, 0.26, "woodDark", 0], [1.23, 1.67, 1.52, 1.55, 0.66, 0.26, "woodDark", 0],
        [2.53, 2.97, 1.52, 1.55, 0.06, 0.26, "woodDark", 0], [2.53, 2.97, 1.52, 1.55, 0.36, 0.26, "woodDark", 0], [2.53, 2.97, 1.52, 1.55, 0.66, 0.26, "woodDark", 0],
        // desk against the door side wall at the far end, chair pulled out
        [2.5, 3.56, 0.1, 0.66, 0.72, 0.04, "deskTop", 1], [2.5, 2.54, 0.1, 0.66, 0, 0.72, "wood", 1], [3.52, 3.56, 0.1, 0.66, 0, 0.72, "wood", 1],
        [1.9, 2.34, 0.22, 0.64, 0.44, 0.04, "chair", 0], [1.86, 1.9, 0.22, 0.64, 0.44, 0.45, "chair", 0],
      ],
      // Where you can sit, in the same coordinates as the items: [a, b, facing a, facing b, height, kind]
      seats: [[2.12, 0.43, 1, 0, 0.48, "chair"]],
    },
    // Lodge-local meters, a and b: [a0, a1, b0, b1, base, height, color, solid]
    living: [
      // sofa against the window wall, two armchairs and a coffee table, TV on a stand by the east wall
      [2.5, 4.35, 9.4, 10.1, 0, 0.45, "sofa", 1], [2.5, 4.35, 9.95, 10.1, 0.45, 0.4, "sofa", 0],
      [2.0, 2.8, 8.5, 9.3, 0, 0.45, "armchair", 1], [2.0, 2.15, 8.5, 9.3, 0.45, 0.4, "armchair", 0],
      [4.6, 5.4, 8.5, 9.3, 0, 0.45, "armchair", 1], [5.25, 5.4, 8.5, 9.3, 0.45, 0.4, "armchair", 0],
      [3.1, 4.2, 8.7, 9.2, 0, 0.4, "woodDark", 1],
      [5.7, 6.1, 8.9, 9.9, 0, 0.5, "metal", 1], [5.9, 6.05, 9.0, 9.8, 0.55, 0.5, "tv", 0],
      // small dining table and chair in the north-east corner, clear of the stair and the bedroom 14 and 15 doors
      [5.0, 6.05, 7.75, 8.4, 0.72, 0.04, "wood", 1], [5.0, 5.05, 7.75, 7.8, 0, 0.72, "metal", 0], [6.0, 6.05, 7.75, 7.8, 0, 0.72, "metal", 0],
      [5.0, 5.05, 8.35, 8.4, 0, 0.72, "metal", 0], [6.0, 6.05, 8.35, 8.4, 0, 0.72, "metal", 0],
      [4.45, 4.9, 7.9, 8.3, 0, 0.45, "chair", 1], [4.45, 4.5, 7.9, 8.3, 0.45, 0.4, "chair", 0],
    ],
    // Sofa (two places), the two armchairs and the dining chair: [a, b, facing a, facing b, height, kind]
    livingSeats: [[2.95, 9.68, 0, -1, 0.45, "chair"], [3.9, 9.68, 0, -1, 0.45, "chair"],
      [2.45, 8.9, 1, 0, 0.45, "chair"], [4.95, 8.9, -1, 0, 0.45, "chair"], [4.7, 8.1, 1, 0, 0.45, "chair"]],
    // The toilet on each floor, facing away from its tank.
    bathSeats: [[3.825, 3.0, 0, 1, 0.42, "toilet"]],
    // The hall's north dead end holds the fridge; the alcove beside the hall holds the counters, sink and stove.
    kitchen: [
      [0.25, 0.97, 5.85, 6.5, 0, 1.75, "fridge", 1], [0.25, 0.97, 5.82, 5.85, 0.55, 0.03, "steel", 0],
      [1.25, 1.85, 3.3, 4.3, 0, 0.9, "counter", 1], [1.25, 1.85, 3.3, 4.3, 0.9, 0.04, "woodDark", 0], [1.35, 1.75, 3.45, 4.1, 0.92, 0.03, "steel", 0],
      [1.25, 1.78, 2.68, 3.28, 0, 0.9, "steel", 1], [1.3, 1.7, 2.75, 3.2, 0.9, 0.03, "burner", 0],
      [1.45, 1.85, 3.55, 4.15, 0.94, 0.28, "steel", 0], // microwave on the counter
    ],
    bath: [
      [3.6, 4.05, 2.72, 3.2, 0, 0.42, "porcelain", 1], [3.6, 4.05, 2.72, 2.88, 0.42, 0.38, "porcelain", 0], // toilet and its tank, on the south wall
      [2.05, 2.65, 2.72, 3.17, 0, 0.85, "wood", 1], [2.1, 2.6, 2.77, 3.12, 0.85, 0.04, "porcelain", 0], // vanity
      [4.0, 4.9, 3.7, 4.35, 0, 0.1, "shower", 0], [3.98, 4.02, 3.7, 4.35, 0, 1.95, "shower", 0], // shower pan and glass
    ],
  },
  alumniInterior: {
    buildingId: "way/544397714",
    elevation: 600,
    groundReach: 300,
    slabPad: 0.25,
    ceilingThickness: 0.2,
    loungePanelHeight: 2.7,
    hallWainscot: 1.05,
    baseboard: 0.14,
    panelStileSpacing: 1.15,
    windowMullions: 3,
    windowTransomFromHead: 0.75,
    doorCasing: 0.09,
    strapworkSpacing: 1.9,
    slatSoffitHeight: 3.15,
    pendantDrop: 0.73,
    // Ordering in front of the cafe hatch (systems/cafe.ts). Spots are plan (u, w) meters; face is the (du, dw) they look along.
    // makeSec the wait, walkSec each way from the till to the machine, reach how far out from the hatch you can order,
    // leaveM closes the menu, lookM baristas turn to you, rightName the chance your own name is on the cup.
    cafeOrder: {
      makeSec: 7, walkSec: 2, reach: 1.2, leaveM: 2.4, lookM: 4, rightName: 0.2, turnRate: 5, walkSpeed: 1.4,
      // Facing the counter, you order on the left (+u) and pick up on the right (-u). side: how far along the counter each spot reaches
      orderAt: [-55.8, 2], pickup: [-58.35, 2.3], serveAt: [-58.35, 3.5], side: 1.2, sill: 1, arrowM: 0.45,
      till: { at: [-55.8, 3.5], face: [0, -1] }, machine: { at: [-58.51, 5.05], face: [0, 1] }, window: { at: [-58.85, 4.19], face: [-1, 0] },
      line: [[-54.3, 1.55], [-54.3, 0.6], [-54.3, -0.35]], // back along the white felt screens of the booths
      sipKey: "Mouse0", sips: 5,
      // Behind the counter and the room past the staff door. Walk in and the barista from the side window comes over and pushes you
      // out along the way: to the corner inside the door, then out of it. warn: seconds you get at least, patience: seconds before the push even if they are not there
      // yet, armM how close they stand, giveUp seconds of pushing after which you are simply put outside.
      staff: [{ u: [-59.36, -54.78], w: [2.5, 6] }, { u: [-54.78, -52.75], w: [4.1, 8.65] }],
      corner: [-53.64, 4.6], outside: [-53.64, 1.8], warn: 1.2, patience: 2.5, armM: 0.75, chaseSpeed: 2.6, pushSpeed: 2, giveUp: 5,
    },
    cafe: { atlasSize: 1024, hatchSeconds: 0.85, hatchReach: 1.2, serviceCeiling: 2.76, tableWidth: 1.26, chairCenter: 1.55, endClearance: 2.54, ceilingBoards: 25, pendants: [0.23, 0.51, 0.77] },
    banquetteSeat: 0.46,
    stairRiser: 0.17,
    basement: {
      gym: { u: [-65.72, -48.29], w: [-25.34, -16.14] },
      treadmills: [-64.52, -62.98, -61.44],
      rackCenters: [-62.7, -52.45],
      plankWidth: 0.24, plankLength: 1.22,
      windowSill: 1.82, windowHead: 2.64,
    },
    grid: 59,
    // Floor heights above level 1, estimated from the exterior bands.
    levels: { B: -4, "1": 0, "2": 4.75, "3": 9.2, "4": 12.2 },
    storeySlab: 0.1,
    halfWall: 1.0,
    postSpacing: 0.3,
    boothGap: 0.86,
    platformHeight: 0.45,
    clearAlpha: 0.28,
    storeys: [
      { id: "B", height: 2.95, floor: "stoneTile", lights: [[-52, -21], [-57.5, -20], [-63, -21], [-57, -13], [-64.7, -6], [-64.7, 6], [-57, 11], [-57.5, 19], [-72, -3], [-72, 5]] },
      { id: "2", height: 4.3, floor: "herringbone", lights: [[-52, -21], [-62, -21], [-57, -13], [-57.1, -7], [-57.1, -0.7], [-57.1, 5.6], [-57, 12], [-53, 19.6], [-61.8, 19.6]] },
      { id: "3", height: 2.85, floor: "officeCarpet", lights: [[-55, -13], [-57, -7], [-57, -1], [-54, 5], [-60, 6], [-55, 12], [-60, 12]] },
      { id: "4", height: 2.8, floor: "oakPanel", lights: [[-57, -13], [-57, 13]] },
    ],
    storeyLight: { range: 12, intensity: 0.75 },
    // Positions are on the building grid, read off the plans. A switchback has a turn landing; the others are straight flights.
    stairs: [
      // S1 goes up its south side, across the back and returns down the north side to the floor above.
      { id: "S1", axis: "u", entry: -49.15, turn: -47.65, end: -46.65, across: [-14.65, -10.3], flight: 1.15, floors: ["B", "1", "2"] },
      // S2 is the same shape turned a quarter: entered from the south wing side, up the Kirkland side first.
      { id: "S2", axis: "w", entry: 12.85, turn: 10.35, end: 9.4, across: [-57.7, -54.8], flight: 1.05, floors: ["B", "1", "2", "3"] },
      { id: "S3", axis: "w", entry: -11.8, turn: undefined, end: -15.0, across: [-60.85, -59.95], floors: ["3", "4"] },
      { id: "S4", axis: "u", entry: -60.05, turn: undefined, end: -57.2, across: [12.9, 14.0], floors: ["3", "4"] },
    ],
    elevators: [
      { id: "E1", u: -52.62, w: -13.33, normal: [-1, 0], step: 0.9 },
      { id: "E2", u: -52.62, w: 11.79, normal: [-1, 0], step: 0.9 },
    ],
    elevatorFloors: ["B", "1", "2", "3"],
    elevatorWidth: 1.3,
    window: { sill: 0.75, head: 3.0, doorHead: 2.4 },
    // Level 2 heights measured in the Matterport tour.
    second: {
      sill: 1.25, head: 3.95, panelHeight: 3.3, u: -57.1,
      chandeliers: [-7, -0.7, 5.6], fireplaces: [-10.05, 8.72],
      // Estimated from photos 5673, 5675 and 5677. Each table has a center and chair count.
      tableRadius: 0.83,
      tables: [
        [-59.03, -4.92, 6], [-55.17, -4.92, 6], [-59.03, -0.62, 6], [-55.17, -0.62, 6],
        [-59.03, 3.68, 6], [-55.17, 3.68, 6],
        [-61.42, 17.48, 7], [-61.42, 21.72, 7], [-57.21, 17.48, 7], [-57.21, 21.72, 7],
        [-53.15, 17.48, 7], [-53.15, 21.72, 0],
      ],
      buffets: [[-58.36, 7.5], [-55.17, 7.5], [-48.99, 19.6], [-50.7, 19.6]],
      vault: { u: [-66.24, -48.47], w: [14.84, 24.35], rise: 1.46, lights: [-61.8, -53] },
    },
    lecture: { u: -57.2, w: -17.0, radii: [2.6, 3.8, 5.0, 6.2], sweep: 0.95, pitch: 0.62 },
    pointLightColor: [1.0, 0.9, 0.74] as const,
    // At most ten: the interior material lights ten at once.
    lights: [
      { zone: "lounge", along: 0.2, y: 3.9, range: 13, intensity: 0.85 },
      { zone: "lounge", along: 0.5, y: 3.9, range: 13, intensity: 0.85 },
      { zone: "lounge", along: 0.8, y: 3.9, range: 13, intensity: 0.85 },
      { zone: "bistro", along: 0.2, y: 3.1, range: 12, intensity: 0.8 },
      { zone: "bistro", along: 0.5, y: 3.1, range: 12, intensity: 0.8 },
      { zone: "bistro", along: 0.8, y: 2.25, range: 12, intensity: 0.9 },
      { zone: "hallWest", along: 0.55, y: 3.2, range: 10, intensity: 0.7 },
      { zone: "hallEast", along: 0.55, y: 3.2, range: 10, intensity: 0.7 },
      { zone: "grad", along: 0.3, y: 3.3, range: 11, intensity: 0.75 },
      { zone: "grad", along: 0.75, y: 3.3, range: 11, intensity: 0.75 },
    ],
    tones: {
      grass: [0.33, 0.55, 0.22] as const,
      plaster: [0.92, 0.89, 0.82] as const,
      cream: [0.93, 0.88, 0.74] as const,
      oakPanel: [0.42, 0.27, 0.15] as const,
      oakTrim: [0.33, 0.2, 0.11] as const,
      herringbone: [0.55, 0.37, 0.2] as const,
      herringboneDark: [0.45, 0.29, 0.15] as const,
      limestone: [0.82, 0.79, 0.72] as const,
      stoneTile: [0.72, 0.7, 0.66] as const,
      stoneBorder: [0.36, 0.35, 0.34] as const,
      bistroTile: [0.5, 0.33, 0.2] as const,
      bistroBorder: [0.16, 0.16, 0.17] as const,
      slatWood: [0.52, 0.27, 0.14] as const,
      officeCarpet: [0.38, 0.4, 0.44] as const,
      ceilingTile: [0.9, 0.89, 0.86] as const,
      lime: [0.55, 0.72, 0.16] as const,
      cafeLeather: [0.145, 0.148, 0.16] as const,
      cafeTop: [0.56, 0.31, 0.18] as const,
      felt: [0.79, 0.765, 0.72] as const,
      tableWood: [0.6, 0.42, 0.25] as const,
      leather: [0.33, 0.2, 0.13] as const,
      fabric: [0.56, 0.5, 0.45] as const,
      rug: [0.42, 0.33, 0.27] as const,
      iron: [0.12, 0.12, 0.13] as const,
      bronze: [0.55, 0.38, 0.2] as const,
      steel: [0.66, 0.68, 0.7] as const,
      granite: [0.15, 0.15, 0.16] as const,
      purpleTile: [0.34, 0.22, 0.4] as const,
      stoneWall: [0.55, 0.55, 0.56] as const,
      firebox: [0.1, 0.09, 0.08] as const,
      desk: [0.86, 0.85, 0.82] as const,
      officeChair: [0.18, 0.19, 0.21] as const,
      bookA: [0.48, 0.18, 0.15] as const,
      bookB: [0.18, 0.3, 0.22] as const,
      bookC: [0.2, 0.24, 0.38] as const,
    },
    glow: {
      candle: [1.0, 0.9, 0.66] as const,
      drum: [1.0, 0.94, 0.8] as const,
      notice: [0.22, 0.77, 0.98] as const,
      sign: [1.0, 0.86, 0.2] as const,
      menu: [0.36, 0.42, 0.5] as const,
      panel: [0.95, 0.95, 0.92] as const,
      ember: [1.0, 0.45, 0.15] as const,
      exit: [0.25, 0.95, 0.45] as const,
    },
  },
  // Casa Rosa, the pink cantina on Lower Broadway (src/world/casaRosaInterior.ts). Layout in shared/casaRosaPlan.ts, sources in docs/casa-rosa.md.
  // The parking floor under Fifth + Broadway (src/world/garageInterior.ts). lights: plan x, plan b, strength.
  garage: {
    elevation: 940, spawnStep: 1.2, lightColor: [0.93, 0.97, 1] as const, lightRange: 24,
    lights: [[8.7, 9, 1.12], [8.7, 30, 1.12], [8.7, 51, 1.12], [8.7, 72, 1.12], [25.5, 9, 1.26], [25.5, 30, 1.12], [25.5, 51, 1.12], [25.5, 72, 1.12], [38.5, 12, 1.08], [38.5, 27, 0.90]] as readonly (readonly [number, number, number])[],
    tones: {
      floor: [0.56, 0.58, 0.6] as const, ceiling: [0.86, 0.87, 0.88] as const, wall: [0.8, 0.81, 0.82] as const, column: [0.8, 0.79, 0.76] as const, band: [0.4, 0.42, 0.44] as const, stripe: [0.95, 0.72, 0.16] as const, line: [0.93, 0.92, 0.86] as const,
      white: [0.93, 0.93, 0.92] as const, dark: [0.1, 0.1, 0.12] as const, steel: [0.55, 0.57, 0.6] as const, duct: [0.66, 0.68, 0.7] as const, glass: [0.16, 0.24, 0.28] as const, red: [0.72, 0.14, 0.12] as const, orange: [0.86, 0.36, 0.14] as const,
      blue: [0.14, 0.42, 0.7] as const, green: [0.2, 0.48, 0.25] as const, yellow: [0.95, 0.76, 0.12] as const, tube: [0.95, 1, 1] as const, daylight: [0.78, 0.9, 1] as const,
    },
  },
  // The barn inside Jason Aldean's Kitchen + Rooftop Bar (shared/barnClubPlan.ts, src/world/barnClub, src/systems/barnShow.ts).
  barnClub: {
    elevation: 1000, spawnStep: 1.3, lightColor: [1, 0.82, 0.55] as const, sheet: 2048,
    // x, b, height, range, strength, color. The first four hang in the barn and follow the show.
    lights: [
      [4.6, 18.5, 8.4, 19, 1.0, [1, 0.62, 0.2]], [11.6, 18.5, 8.4, 19, 1.0, [0.5, 1, 0.4]], [4.6, 30.5, 8.4, 19, 1.0, [0.5, 1, 0.4]], [11.6, 30.5, 8.4, 19, 1.0, [1, 0.62, 0.2]],
      [8.05, 2.4, 3.2, 11, 1.2, [1, 0.8, 0.5]], [2.6, 8.6, 3.2, 10, 1.1, [1, 0.72, 0.36]], [10.4, 9.2, 3.3, 10, 0.9, [0.55, 1, 0.42]], [8.05, 38.6, 6.4, 13, 0.9, [1, 0.75, 0.4]], [5.4, 12.8, 8.0, 14, 0.9, [1, 0.72, 0.4]], [14.2, 14.6, 8.0, 13, 0.8, [1, 0.6, 0.32]],
    ] as readonly (readonly [number, number, number, number, number, readonly [number, number, number]])[],
    ribbon: { size: [2048, 48] as const, scroll: 0.02, meters: 17 },
    show: {
      beast: { y: 8.7, dip: 1.7, reach: 4.3, scale: 1.12, lamp: 0.16 }, floor: { size: [512, 760] as const, fps: 12 }, gauge: { size: [512, 512] as const, fps: 12 },
      beams: { length: 12, foot: 0.2, alpha: 0.4 }, crowd: { count: 46, seed: 77 }, fogJets: 8, corn: { gap: 0.62, seed: 5 },
      chute: { seconds: 1.7, lie: 0.35, reach: 1.7 }, // the slide: how long it takes, and how high the rider sits off it
    },
    tones: {
      black: [0.07, 0.06, 0.05] as const, plank: [0.36, 0.22, 0.13] as const, plankLight: [0.46, 0.29, 0.17] as const, plankDark: [0.22, 0.13, 0.08] as const, barnRed: [0.46, 0.11, 0.08] as const, dirt: [0.24, 0.17, 0.11] as const, dirtLight: [0.3, 0.215, 0.14] as const,
      tin: [0.52, 0.54, 0.55] as const, tinDark: [0.36, 0.38, 0.39] as const, steel: [0.56, 0.58, 0.6] as const, iron: [0.13, 0.13, 0.14] as const, tire: [0.075, 0.075, 0.08] as const, paint: [0.78, 0.2, 0.08] as const, straw: [0.95, 0.78, 0.36] as const, hay: [0.84, 0.66, 0.3] as const, twine: [0.62, 0.2, 0.12] as const,
      stalk: [0.35, 0.5, 0.2] as const, leaf: [0.2, 0.46, 0.16] as const, white: [0.94, 0.92, 0.86] as const, corn: [1, 0.8, 0.25] as const, amber: [1, 0.64, 0.18] as const, green: [0.42, 1, 0.36] as const, rust: [1, 0.36, 0.14] as const, bulb: [1, 0.86, 0.58] as const, sack: [0.8, 0.7, 0.5] as const, denim: [0.2, 0.3, 0.48] as const,
    },
  },
  // The club inside the Lucky Bastard Saloon (shared/luckyClubPlan.ts, src/world/luckyClub, src/systems/luckyShow.ts).
  luckyClub: {
    elevation: 970, spawnStep: 1.2, lightColor: [1, 0.8, 0.9] as const, sheet: 2048, rail: 1.06,
    // x, b, height, range, strength, color. The first four hang in the hall and follow the show; the material lights ten at most.
    lights: [
      [8.6, 7.4, 6.6, 17, 1.0, [1, 0.35, 0.75]], [16.4, 7.4, 6.6, 17, 1.0, [1, 0.6, 0.3]], [8.6, 14.2, 6.6, 17, 1.0, [0.35, 0.6, 1]], [16.4, 14.2, 6.6, 17, 1.0, [1, 0.35, 0.75]],
      [4.6, 1.9, 2.9, 12, 1.25, [1, 0.72, 0.5]], [14.6, 2.0, 2.9, 12, 1.15, [1, 0.6, 0.75]], [3.2, 24.4, 3.0, 11, 0.95, [1, 0.62, 0.34]], [4.8, 32.4, 3.1, 11, 0.95, [1, 0.45, 0.5]], [4.2, 25.6, 6.6, 12, 0.85, [1, 0.7, 0.42]], [4.2, 34.0, 6.6, 12, 0.85, [0.8, 0.45, 1]],
    ] as readonly (readonly [number, number, number, number, number, readonly [number, number, number]])[],
    ribbon: { size: [2048, 48] as const, scroll: 0.022, meters: 17 },
    show: {
      bpm: 124, song: 128, parts: [["groove", 48], ["break", 16], ["build", 16], ["drop", 48]] as const, colorBeats: 16, ringBeats: 16,
      rings: [4.5, 3.6, 2.7, 1.85] as const, ringHigh: 9.6, ringLow: 4.7, ringDrop: 3.6, // meters: radii, and heights over the hall floor
      floor: { px: 512, cells: 22, fps: 12 }, wall: { size: [768, 536] as const, fps: 20 }, tunnel: { size: [512, 128] as const, fps: 15 },
      ball: { radius: 0.95, y: 7.0, turn: 0.22 }, // radians a second
      beams: { count: 14, r: 5.3, y: 10.35, length: 13, foot: 0.62, alpha: 0.06 }, lasers: { count: 16, length: 17, width: 0.018, alpha: 0.5 },
      ride: { win: 8, start: 0.35, tip: 2.6, shove: 5.2, steer: 6.4, drag: 1.1, reach: 2.9, seat: 0.5, ready: 2,
        tilt: 0.82, riderTilt: 0.32, armLift: 1.55, legSpread: 0.68,
        fall: { flight: 0.63, settle: 0.44, sideM: 1.03, matHip: 0.35, gravity: 9.81, rebound: 0.09, roll: 1.39 },
        // eight seconds: fists up while the bull turns once (seat), a flip off him (flight), then a cheer on the mat with this many hops. stand: hips over the mat's foot
        cheer: { seat: 1.7, flight: 0.82, party: 1.9, sideM: 1.3, stand: 1.08, hop: 0.22, hops: 3, squat: 0.2 },
        anticipate: 0.25, deadZone: 0.1, pivot: { Kevin: 1.18, "Sir Loin": 1.28 } }, // the bull: seconds to win, and pushes in leans a second squared
      confetti: { count: 260, fall: 0.85, size: 0.075, spread: 6.6 }, // paper that comes down at the drop
      fog: { jets: 8, puffs: 12, height: 5.2, size: 2.1, alpha: 0.42 }, spots: { count: 90, size: 0.16, turn: 0.1, alpha: 0.5 },
      crowd: { count: 44, seed: 408, updateEvery: 2, near: 9 }, bull: { yaw: 0.9, pitch: 0.24, roll: 0.14, lift: 0.16 }, lightSwell: 0.22,
      music: { gain: 0.34, lookahead: 0.25, muffledHz: 420, openHz: 15000 },
    },
    tones: {
      black: [0.055, 0.045, 0.07] as const, wall: [0.2, 0.15, 0.24] as const, wallLight: [0.29, 0.21, 0.34] as const, floor: [0.17, 0.15, 0.2] as const, floorLight: [0.24, 0.21, 0.28] as const, carpet: [0.34, 0.1, 0.2] as const, ceiling: [0.09, 0.075, 0.11] as const,
      brick: [0.42, 0.2, 0.16] as const, wood: [0.4, 0.24, 0.15] as const, woodDark: [0.24, 0.14, 0.1] as const, gold: [0.88, 0.66, 0.3] as const, steel: [0.55, 0.56, 0.62] as const, cream: [0.94, 0.88, 0.76] as const, red: [0.74, 0.12, 0.13] as const,
      leather: [0.62, 0.08, 0.12] as const, plum: [0.36, 0.1, 0.34] as const, hay: [0.86, 0.68, 0.32] as const, tan: [0.72, 0.5, 0.3] as const, white: [0.95, 0.95, 0.96] as const, mirror: [0.62, 0.68, 0.78] as const,
      hot: [1, 0.24, 0.62] as const, amber: [1, 0.64, 0.2] as const, cyan: [0.3, 0.88, 1] as const, violet: [0.62, 0.36, 1] as const, bulb: [1, 0.86, 0.6] as const,
    },
  },
  aldean: { buildingId: "way/464661784", elevation: 1040, lightColor: [1, 0.82, 0.68] as const },
  // The inside of Honky Tonk Central (src/world/honkyTonkInterior.ts), planned in shared/honkyTonkPlan.ts.
  honkyTonk: {
    elevation: 980, atlasSize: 4096, proud: 0.02, /* pictures this far in front of their boards: closer than a centimeter flickers this far from the map origin */ spawnStep: 1.1, lightColor: [1, 0.86, 0.7] as const,
    rail: 1.05, arch: 0.5, dado: 1.08, // guard rails, height of the curve over an arch, plank wainscot
    repeat: { brick: 3.4, wood: 3.4, barn: 3.0, tin: 1.8, checker: 1.8, hex: 1.5, subway: 1.8 }, // meters one picture covers
    // Tints of the printed floors. Each is its own color, which also tells the footsteps what they land on.
    floors: { woodFloor: [0.98, 0.93, 0.9] as const, tileFloor: [0.96, 0.95, 0.94] as const, hexTile: [0.95, 0.94, 0.95] as const, barnBoardFloor: [0.86, 0.76, 0.7] as const },
    ceilings: { 1: [0.13, 0.1, 0.09] as const, 2: [0.16, 0.13, 0.12] as const },
    departures: { size: [1024, 512] as const, fps: 4, turn: 6, rows: 7 }, train: { size: [2048, 128] as const, scroll: -0.035, repeat: 9 }, kick: { size: [512, 512] as const, fps: 2 }, // seconds a line stays on the board; meters one train picture covers
    tones: {
      brick: [0.62, 0.29, 0.21] as const, oldBrick: [0.94, 0.88, 0.86] as const, rust: [0.7, 0.27, 0.16] as const, red: [0.74, 0.17, 0.13] as const, oak: [0.56, 0.35, 0.2] as const, walnut: [0.3, 0.18, 0.11] as const, pine: [0.74, 0.54, 0.33] as const, hay: [0.86, 0.7, 0.34] as const, straw: [0.76, 0.58, 0.26] as const,
      cream: [0.96, 0.91, 0.8] as const, brass: [0.83, 0.62, 0.28] as const, copper: [0.74, 0.42, 0.26] as const, steel: [0.62, 0.65, 0.68] as const, railcar: [0.7, 0.74, 0.77] as const, teal: [0.13, 0.45, 0.5] as const, denim: [0.22, 0.34, 0.52] as const, plum: [0.42, 0.2, 0.46] as const, green: [0.2, 0.4, 0.26] as const,
      ink: [0.07, 0.06, 0.06] as const, iron: [0.15, 0.14, 0.14] as const, dark: [0.17, 0.13, 0.11] as const, plaster: [0.86, 0.82, 0.72] as const, frost: [0.8, 0.86, 0.9] as const, chrome: [0.86, 0.88, 0.9] as const, leather: [0.42, 0.2, 0.12] as const, oxblood: [0.46, 0.1, 0.1] as const, canvas: [0.9, 0.85, 0.73] as const, felt: [0.12, 0.42, 0.3] as const, mat: [0.8, 0.25, 0.16] as const,
      porcelain: [0.97, 0.96, 0.95] as const, paper: [0.93, 0.92, 0.88] as const, money: [0.45, 0.62, 0.42] as const, lemon: [0.98, 0.85, 0.25] as const, beer: [0.93, 0.62, 0.16] as const,
      bulb: [1, 0.84, 0.52] as const, amber: [1, 0.55, 0.16] as const, hot: [1, 0.24, 0.18] as const, ice: [0.36, 0.8, 1] as const, violet: [0.68, 0.36, 1] as const, lamplit: [0.95, 0.92, 0.88] as const, // lights, and things drawn without light
    },
  },
  // Assembly Food Hall (src/world/foodHall). Lights: floor, plan x, plan b, height over the hall floor, warm or cool, range, strength.
  foodHall: {
    elevation: 900, atlasSize: 4096, spawnStep: 1.4, lightColor: [1, 0.88, 0.74] as const, rail: 1.07,
    repeat: { concrete: 5, wood: 3, brick: 2.6, subway: 1.2, checks: 1.6, green: 2.4 }, // meters one picture covers
    screen: { size: [1024, 512] as const, fps: 6, slideSec: 7 }, board: { size: [2048, 128] as const, scroll: 0.02 }, fork: { sizes: [512, 256] as const, scroll: 0.04, radius: 0.95 },
    lights: [
      [1, 10, 27.5, 4.1, "warm", 17, 0.62], [1, 26, 27.5, 4.1, "warm", 17, 0.62], [1, 42, 28.5, 4.1, "warm", 17, 0.62], [1, 10, 57.5, 4.1, "warm", 17, 0.62], [1, 26, 57.5, 4.1, "warm", 17, 0.62], [1, 42, 57.5, 4.1, "warm", 17, 0.62], [1, 22, 42, 7.5, "warm", 20, 0.62], [1, 34, 42, 7.0, "cool", 20, 0.6], [1, 45.2, 67, 2.8, "white", 10, 0.7],
      [2, 10, 27.5, 9.6, "warm", 19, 0.6], [2, 26, 27.5, 9.6, "warm", 19, 0.6], [2, 42, 28, 9.6, "warm", 19, 0.6], [2, 10, 57.5, 9.6, "warm", 19, 0.6], [2, 26, 57.5, 9.6, "warm", 19, 0.6], [2, 42, 57.5, 9.6, "warm", 19, 0.6], [2, 5, 42, 9.2, "warm", 16, 0.55], [2, 24, 42, 11.4, "cool", 20, 0.55], [2, 42, 42, 11.2, "blue", 18, 0.6],
      [3, 57, 30.8, 3.8, "warm", 13, 0.7], [3, 66, 30.8, 3.8, "warm", 13, 0.7], [3, 74, 30.8, 3.6, "warm", 12, 0.7],
    ] as readonly (readonly [1 | 2 | 3, number, number, number, "warm" | "cool" | "white" | "blue", number, number])[],
    lightTones: { warm: [1, 0.84, 0.66] as const, cool: [0.82, 0.88, 1] as const, white: [1, 0.98, 0.94] as const, blue: [0.5, 0.68, 1] as const },
    tones: {
      bronze: [0.23, 0.19, 0.17] as const, iron: [0.12, 0.12, 0.13] as const, steel: [0.6, 0.62, 0.65] as const, concrete: [0.72, 0.71, 0.69] as const, roof: [0.36, 0.36, 0.39] as const, soffit: [0.62, 0.59, 0.55] as const, plaster: [0.9, 0.88, 0.83] as const, night: [0.12, 0.14, 0.2] as const,
      oak: [0.72, 0.5, 0.31] as const, walnut: [0.42, 0.26, 0.17] as const, tread: [0.62, 0.43, 0.27] as const, marble: [0.93, 0.92, 0.89] as const, white: [0.96, 0.96, 0.94] as const, cream: [0.96, 0.9, 0.78] as const, yellow: [0.98, 0.8, 0.13] as const, red: [0.8, 0.17, 0.13] as const, teal: [0.1, 0.5, 0.52] as const, navy: [0.12, 0.2, 0.42] as const,
      mustard: [0.86, 0.62, 0.16] as const, pink: [0.95, 0.56, 0.66] as const, green: [0.2, 0.45, 0.28] as const, mint: [0.6, 0.82, 0.72] as const, orange: [0.93, 0.48, 0.15] as const, violet: [0.45, 0.32, 0.62] as const, leaf: [0.24, 0.48, 0.22] as const, leafPale: [0.46, 0.62, 0.28] as const, soil: [0.2, 0.14, 0.1] as const, glass: [0.8, 0.88, 0.9] as const,
      crust: [0.8, 0.54, 0.26] as const, toast: [0.63, 0.38, 0.17] as const, cheese: [1, 0.78, 0.25] as const, meat: [0.42, 0.2, 0.13] as const, chili: [0.76, 0.2, 0.08] as const, milk: [0.98, 0.95, 0.88] as const, cocoa: [0.32, 0.19, 0.12] as const, lettuce: [0.42, 0.68, 0.25] as const, tomato: [0.85, 0.2, 0.13] as const, shrimp: [0.98, 0.6, 0.45] as const, tray: [0.55, 0.57, 0.6] as const, paper: [0.94, 0.9, 0.82] as const,
      bulb: [1, 0.87, 0.6] as const, tube: [1, 0.96, 0.9] as const, neonBlue: [0.35, 0.62, 1] as const, neonRed: [1, 0.32, 0.22] as const, hot: [1, 0.62, 0.25] as const,
    },
  },
  // The other bars on Broadway you can walk into: Tootsies (src/world/tootsiesInterior.ts) and Robert's (src/world/robertsInterior.ts). Parts in src/world/bars.
  barInteriors: {
    tootsies: 960, roberts: 980, // how high over the real building each one floats
    sheet: 4096, spawnStep: 1.1, lightColor: [1, 0.86, 0.74] as const, dado: 1.05, rail: 1.05,
    ticker: { size: [2048, 96] as const, scroll: 0.03 },
    tones: {
      ink: [0.07, 0.055, 0.06] as const, iron: [0.17, 0.15, 0.15] as const, brass: [0.8, 0.6, 0.28] as const, chrome: [0.72, 0.75, 0.78] as const, glass: [0.8, 0.86, 0.9] as const, steel: [0.62, 0.64, 0.66] as const,
      oak: [0.5, 0.31, 0.18] as const, walnut: [0.31, 0.18, 0.12] as const, pine: [0.66, 0.46, 0.28] as const, cream: [0.96, 0.9, 0.78] as const, white: [0.95, 0.94, 0.91] as const,
      orchid: [0.62, 0.4, 0.78] as const, orchidDeep: [0.32, 0.16, 0.42] as const, orchidPale: [0.8, 0.66, 0.9] as const, violet: [0.6, 0.3, 1] as const, pink: [1, 0.42, 0.72] as const,
      red: [0.7, 0.13, 0.1] as const, oxblood: [0.36, 0.08, 0.08] as const, mustard: [0.92, 0.7, 0.22] as const, teal: [0.14, 0.5, 0.5] as const, denim: [0.2, 0.3, 0.5] as const, green: [0.18, 0.42, 0.26] as const,
      tan: [0.72, 0.5, 0.3] as const, sand: [0.86, 0.72, 0.5] as const, bologna: [0.86, 0.5, 0.48] as const, cheese: [0.98, 0.78, 0.24] as const, bread: [0.86, 0.64, 0.36] as const, beer: [0.93, 0.62, 0.16] as const, foam: [0.98, 0.95, 0.88] as const, money: [0.45, 0.62, 0.42] as const,
      bulb: [1, 0.86, 0.58] as const, amber: [1, 0.6, 0.22] as const, blue: [0.3, 0.55, 1] as const, lamplit: [0.94, 0.9, 0.87] as const,
    },
  },
  interiorFaces: { gap: 0.012, minArea: 0.015, cellM: 0.8 }, // src/world/steadyFaces.ts: surfaces closer than gap (m) are moved apart, smaller ones than minArea (m2) are left
  casaRosa: {
    elevation: 900, atlasSize: 4096, proud: 0.016, /* pictures this much further off their boards: closer than a centimeter flickers this far from the map origin */ spawnStep: 1.1, lightColor: [1, 0.84, 0.74] as const,
    dado: 1.02, rail: 1.05, arch: 0.8, // tile wainscot, stair and balcony rails, height of the curve over an arch
    repeat: { brick: 3.2, wood: 3.2, roses: 2.6, talavera: 1.2, harlequin: 1.6, damask: 1.4, tin: 1.8 }, // meters one picture covers
    // Tints of the printed floors. Each is its own color, which also tells the footsteps what they land on.
    floors: { woodFloor: [1, 0.96, 0.94] as const, tileFloor: [0.94, 0.95, 0.97] as const, harlequinTile: [0.96, 0.92, 0.95] as const, velvetCarpet: [0.6, 0.62, 0.86] as const },
    ceilings: { 1: [0.16, 0.09, 0.14] as const, 2: [0.86, 0.6, 0.68] as const },
    ticker: { size: [2048, 96] as const, scroll: 0.03 }, ball: { radius: 0.46, scroll: 0.035, size: [512, 256] as const }, danceFloor: { px: 256, cells: 8, fps: 2.5 },
    tones: {
      violetBrick: [0.66, 0.46, 0.8] as const, // the street floor is washed in violet, as in the photo
      whitewash: [0.8, 0.77, 0.75] as const, brickRed: [0.52, 0.26, 0.21] as const, weathered: [0.62, 0.6, 0.57] as const, aluminum: [0.62, 0.6, 0.55] as const,
      hot: [0.95, 0.2, 0.5] as const, rose: [0.93, 0.48, 0.62] as const, blush: [0.97, 0.76, 0.8] as const, plum: [0.2, 0.09, 0.17] as const, cream: [0.98, 0.93, 0.85] as const, gold: [0.86, 0.64, 0.3] as const, teal: [0.13, 0.56, 0.56] as const,
      navy: [0.06, 0.1, 0.26] as const, velvet: [0.2, 0.36, 0.8] as const, violet: [0.62, 0.3, 1] as const, ink: [0.07, 0.05, 0.08] as const, iron: [0.17, 0.13, 0.16] as const, trim: [0.96, 0.86, 0.84] as const, tileShade: [0.98, 0.98, 1] as const, oldBrick: [0.84, 0.76, 0.78] as const,
      tread: [0.5, 0.29, 0.21] as const, treadLight: [0.55, 0.33, 0.24] as const, wood: [0.55, 0.34, 0.22] as const, marble: [0.95, 0.9, 0.9] as const, frost: [0.8, 0.86, 0.9] as const, crystal: [0.97, 0.9, 0.97] as const, mirror: [0.72, 0.8, 0.86] as const, steel: [0.6, 0.62, 0.65] as const, porcelain: [0.97, 0.96, 0.95] as const,
      cactus: [0.27, 0.56, 0.36] as const, cactusDeep: [0.19, 0.44, 0.29] as const, agave: [0.42, 0.62, 0.55] as const, leafDeep: [0.1, 0.25, 0.14] as const, lime: [0.65, 0.85, 0.3] as const, yellowRose: [1, 0.8, 0.24] as const, bird: [0.28, 0.58, 0.95] as const, birdDeep: [0.16, 0.36, 0.7] as const,
      salsa: [0.75, 0.16, 0.1] as const, chip: [0.93, 0.72, 0.33] as const, money: [0.45, 0.62, 0.42] as const, copper: [0.72, 0.4, 0.26] as const,
      bulb: [1, 0.86, 0.58] as const, moon: [0.62, 0.8, 1] as const, paper: [0.92, 0.9, 0.92] as const, lamplit: [0.92, 0.88, 0.88] as const, // lights, and things drawn without light
    },
  },
  rothschildInterior: {
    buildingId: "relation/14057334#1",
    elevation: 600,
    lightColor: [1, 0.92, 0.82],
    courtStart: { x: -306.3823, z: -108.1575, yaw: -31.1 * Math.PI / 180 },
    groutGap: 0.0015,
    hallHeight: 7.55,
    galleryHeight: 3.65,
    arrival: 1.65,
    lights: { high: 0.86, low: 0.72, kitchen: 1.1 },
  },
  residence: {
    warren: "way/782304968", moore: "way/1050096509",
    elevation: 800, rise: 3.95, ceiling: 2.85, commonCeiling: 3.38, recess: 0.62, halfHall: 1.12, doorWidth: 1.06,
    lightColor: [1, 0.94, 0.84] as const, lampRange: 15, lampPower: 0.65,
    paper: [0.93,0.89,0.82,1], trim: [0.77,0.49,0.26,1], maple: [0.86,0.57,0.29,1],
    accent: [[0.59,0.65,0.31,1], [0.32,0.55,0.59,1], [0.53,0.42,0.36,1]],
    carpet: [0.32,0.31,0.29,1], atlasSize: 2048,
  },
  // Kissam Center levels 1 and 2 (way/1050096510). Layout from shared/kissamInteriorPlan.ts; finishes from the
  // 2016 FoodService Director tour, Vanderbilt event photos and a C210 photo the user supplied.
  kissamInterior: {
    buildingId: "way/1050096510",
    elevation: 600,
    slabPad: 0.25,
    level2Slab: 0.3,
    ceilingThickness: 0.15,
    // Great Halls, meters above the level 1 floor: the void walls rise from level 2 to the eave, then a gable.
    hallEave: 11.25,
    hallRidgeRise: 2.6,
    clerestoryFrom: 9.45,
    trussSpacing: 2.9,
    purlinSpacing: 1.1,
    hallGlassWidth: 0.62, // share of the outer gable wall that is glass below the clerestory
    wainscot: 1.0,
    baseboard: 0.12,
    chairRail: 0.9,
    stairRiser: 4.5 / 26,
    stairWidth: 2.2,
    guardHeight: 1.05,
    railPitch: 0.13,
    // Servery: counter height, depth and the navy soffit above it.
    counterHeight: 0.9,
    counterDepth: 0.8,
    counterSegments: 14,
    soffitFrom: 2.55,
    // Dining rows in the halls and lobby.
    tableLength: 2.4,
    tableDepth: 0.9,
    tableRowPitch: 2.45,
    tableGap: 0.9,
    chairPitch: 0.62,
    doorClearance: 1.8,
    tableClearance: 1.2,
    // C216: tiers step down this much per row toward the front.
    tierDrop: 0.12,
    tierDepth: 1.2,
    pitDepth: 0.9,
    // C210: raised coffer over the middle of the room.
    cofferInset: 2.2,
    cofferRise: 0.35,
    pendantDrop: 0.6,
    pointLightColor: [1.0, 0.92, 0.8] as const,
    // Ten lights per level: the interior material lights ten at once, and each level's meshes only see their own.
    // fu and fw are fractions across the zone; y is meters above that zone's floor.
    lights: [
      [
        { zone: "hallWestVoid", fu: 0.5, fw: 0.5, y: 6.5, range: 18, intensity: 0.9 },
        { zone: "hallWest", fu: 0.55, fw: 0.35, y: 3.5, range: 11, intensity: 0.7 },
        { zone: "hallEastVoid", fu: 0.5, fw: 0.5, y: 6.5, range: 18, intensity: 0.9 },
        { zone: "lobby", fu: 0.3, fw: 0.62, y: 3.5, range: 13, intensity: 0.75 },
        { zone: "lobby", fu: 0.68, fw: 0.62, y: 3.5, range: 13, intensity: 0.75 },
        { zone: "servery", fu: 0.2, fw: 0.45, y: 2.9, range: 11, intensity: 0.8 },
        { zone: "servery", fu: 0.55, fw: 0.42, y: 2.9, range: 11, intensity: 0.8 },
        { zone: "servery", fu: 0.8, fw: 0.78, y: 2.9, range: 11, intensity: 0.8 },
        { zone: "corridor", fu: 0.5, fw: 0.55, y: 3.0, range: 12, intensity: 0.6 },
        { zone: "stairWell", fu: 0.5, fw: 0.5, y: 5.5, range: 12, intensity: 0.7 },
      ],
      [
        { zone: "c210", fu: 0.3, fw: 0.5, y: 2.9, range: 10, intensity: 0.8 },
        { zone: "c210", fu: 0.72, fw: 0.5, y: 2.9, range: 10, intensity: 0.8 },
        { zone: "c216", fu: 0.35, fw: 0.5, y: 3.2, range: 11, intensity: 0.75 },
        { zone: "c216", fu: 0.8, fw: 0.5, y: 2.6, range: 10, intensity: 0.75 },
        { zone: "c211", fu: 0.6, fw: 0.5, y: 3.4, range: 12, intensity: 0.75 },
        { zone: "c217", fu: 0.4, fw: 0.5, y: 3.4, range: 12, intensity: 0.75 },
        { zone: "lobby2", fu: 0.3, fw: 0.3, y: 3.2, range: 12, intensity: 0.7 },
        { zone: "lobby2", fu: 0.4, fw: 0.75, y: 3.2, range: 12, intensity: 0.7 },
        { zone: "lobby2", fu: 0.75, fw: 0.55, y: 3.2, range: 12, intensity: 0.7 },
        { zone: "c216a", fu: 0.5, fw: 0.5, y: 2.6, range: 7, intensity: 0.5 },
      ],
    ],
    tones: {
      plank: [0.6, 0.43, 0.27] as const,
      plankSeam: [0.44, 0.3, 0.18] as const,
      lobbyTile: [0.68, 0.64, 0.58] as const,
      darkTile: [0.3, 0.3, 0.31] as const,
      grout: [0.2, 0.2, 0.21] as const,
      matTile: [0.18, 0.18, 0.19] as const,
      carpet: [0.56, 0.47, 0.37] as const,
      carpetFleck: [0.42, 0.34, 0.25] as const,
      classCarpet: [0.3, 0.33, 0.4] as const,
      loungeCarpet: [0.46, 0.43, 0.41] as const,
      plaster: [0.93, 0.91, 0.86] as const,
      ceilingTile: [0.92, 0.92, 0.9] as const,
      ceilingGrid: [0.8, 0.8, 0.78] as const,
      maple: [0.8, 0.63, 0.42] as const,
      mapleDark: [0.62, 0.45, 0.28] as const,
      walnut: [0.38, 0.25, 0.15] as const,
      truss: [0.58, 0.38, 0.2] as const,
      roofDeck: [0.7, 0.52, 0.33] as const,
      mustard: [0.82, 0.62, 0.2] as const,
      limestone: [0.83, 0.79, 0.7] as const,
      hearthStone: [0.56, 0.52, 0.47] as const,
      firebox: [0.09, 0.08, 0.07] as const,
      iron: [0.1, 0.1, 0.11] as const,
      perfSteel: [0.16, 0.16, 0.17] as const,
      steel: [0.7, 0.72, 0.74] as const,
      cobalt: [0.12, 0.22, 0.56] as const,
      subway: [0.95, 0.95, 0.93] as const,
      navy: [0.1, 0.14, 0.3] as const,
      mosaic: [0.18, 0.5, 0.56] as const,
      orangeWood: [0.86, 0.52, 0.24] as const,
      cooler: [0.24, 0.25, 0.27] as const,
      crate: [0.77, 0.6, 0.4] as const,
      greenWall: [0.32, 0.46, 0.32] as const,
      chair: [0.68, 0.5, 0.31] as const,
      teal: [0.2, 0.42, 0.46] as const,
      rust: [0.62, 0.32, 0.18] as const,
      slate: [0.42, 0.44, 0.48] as const,
      fabricPanel: [0.36, 0.38, 0.44] as const,
      whiteboard: [0.96, 0.96, 0.95] as const,
      shade: [0.94, 0.93, 0.9] as const,
      black: [0.06, 0.06, 0.07] as const,
      produceRed: [0.75, 0.14, 0.12] as const,
      produceGreen: [0.35, 0.6, 0.18] as const,
      produceYellow: [0.92, 0.78, 0.2] as const,
      produceOrange: [0.93, 0.5, 0.12] as const,
      boxBlue: [0.2, 0.35, 0.7] as const,
      boxRed: [0.78, 0.22, 0.2] as const,
      boxWhite: [0.9, 0.88, 0.84] as const,
      boxGreen: [0.25, 0.55, 0.35] as const,
      boxPurple: [0.45, 0.25, 0.55] as const,
      foodA: [0.78, 0.55, 0.25] as const,
      foodB: [0.55, 0.62, 0.25] as const,
      foodC: [0.7, 0.3, 0.18] as const,
      foodD: [0.92, 0.86, 0.68] as const,
    },
    glow: {
      panel: [0.96, 0.96, 0.93] as const,
      strip: [1.0, 0.98, 0.92] as const,
      candle: [1.0, 0.88, 0.62] as const,
      ember: [1.0, 0.45, 0.15] as const,
      exit: [0.25, 0.95, 0.45] as const,
      heatLamp: [1.0, 0.7, 0.35] as const,
      cooler: [0.85, 0.92, 1.0] as const,
      sign: [0.48, 0.42, 1.0] as const,
      menu: [0.25, 0.3, 0.42] as const,
      screen: [0.72, 0.8, 0.95] as const,
      oven: [1.0, 0.5, 0.2] as const,
    },
  },
  // Basketball (src/systems/basketball.ts). Meters, seconds and radians.
  basketball: {
    // The one hoop model, regulation size. ringR is to the middle of the bar; boardGap is from the ring's inner edge to the glass; overhang is
    // from the pole to the middle of the ring; the pole runs sunk below the court so it always meets the ground.
    hoop: { height: 3.048, ringR: 0.2366, tube: 0.009, ringSides: 28, tubeSides: 8, boardGap: 0.151, boardW: 1.83, boardH: 1.07, boardT: 0.045, boardDrop: 0.15,
      overhang: 1.28, poleR: 0.07, sunk: 0.6, squareW: 0.61, squareH: 0.46, line: 0.05, paint: 0.008, armR: 0.035, armLow: 0.0, armHigh: 0.62, bracketR: 0.02, drawM: 260, pollSec: 0.5, indoorUp: 60 }, // indoorUp: this close to the height of an indoor court is in that building
    net: { cols: 12, rows: 6, drop: 0.43, bottomR: 0.135, cord: 0.0055, hz: 120, maxSteps: 8, passes: 3, damp: 2.2, stiffen: 26, restM: 0.0006, live: 4 }, // live: nets that can swing at the same time
    // Bounce (0 to 1) and friction per surface. restSpeed: slower touches do not bounce. roll: how fast a rolling ball slows, per second.
    // netSide, netFall: how hard the net brakes the ball, per second. stepShare: the furthest the ball moves between checks, in radii.
    ball: { r: 0.119, gravity: 9.81, hz: 240, maxSteps: 24, stepShare: 0.4, restSpeed: 0.35, roll: 0.55, netSide: 32, netFall: 7,
      bounce: { floor: 0.8, ring: 0.56, board: 0.68, pole: 0.55, wall: 0.6 }, grip: { floor: 0.6, ring: 0.45, board: 0.4, pole: 0.4, wall: 0.4 },
      slopeProbe: 0.15, slopeMax: 0.6, solidPad: 2.5 },
    // aimYaw, aimM: a shot goes to a hoop this near the view and this close; without one the ball goes freeM ahead. nearer: how much closer hoops are preferred to those in the middle of the view. loft: launch angle over the
    // flattest arc that gets there, or lobM over the ring with the hands closer to it than closeM. underM: from this close the ball has to go up past the ring first.
    shot: { aimYaw: 0.8, nearer: 0.1, aimM: 100, freeM: 6, loft: 0.09, closeM: 1.5, lobM: 0.45, underM: 0.85, maxSpeed: 36, spin: 13, loadSec: 0.22, releaseSec: 0.36, followSec: 0.5, lowerSec: 0.35 },
    // Shot timing (src/sim/shotMeter.ts). The meter fills in sec. near, far: half width of the green at nearM and farM from the ring, as shares of the meter; beyond farM it goes on shrinking, faster the higher fade is;
    // moving, air, fire multiply it. Out of the green by less than closeBy, and less than half of it, the shot still drops dropChance of the time, landing dropM long; otherwise it goes
    // missM off plus perMeter for each whole meter of bad timing, up to maxM, and up to side of that sideways.
    meter: { sec: 0.95, center: 0.72, near: 0.17, far: 0.075, fade: 0.7, nearM: 2, farM: 9, moving: 0.7, air: 0.8, fire: 1.4, closeBy: 0.07, dropChance: 0.35, dropM: 0.12, missM: 0.26, perMeter: 2.6, maxM: 1.4, side: 0.4, showSec: 0.9 },
    // The ring by the crosshair: its radius as a share of the smaller side of the screen, and gapPx from the crosshair in third person. stroke: of a ring 100 wide. tagTopPx: the tag on the hoop stays this far below the top of the screen.
    meterUi: { share: 0.12, gapPx: 40, stroke: 6, tagUp: 1.05, tagTopPx: 100 },
    threeM: 6.75, timesM: 5, // the three point line, college distance; every timesM from the ring multiplies the points by one more
    fire: { streak: 3, rate: 90, max: 80, lifeSec: 0.45, size: [0.2, 0.04] as const, up: 1.1, spread: 0.35, hot: [1, 0.62, 0.1] as const, cool: [0.85, 0.12, 0.02] as const, glow: [0.55, 0.16, 0.02] as const }, // baskets in a row that light the ball, and its flames
    haloM: 4, halo: { color: [1, 0.78, 0.2], height: 1.1, radius: 1.8, farWidth: 0, sink: 0.2 }, // where a game starts, this far in front of the ring
    promptUp: 1.5, aimUp: 15, scoopBelow: 1.6, grabM: 0.95, grabUp: 2.35, catchSec: 0.26, scoopSec: 0.55, lowBall: 0.65, regrabSec: 0.45, recallSec: 8, leaveM: 120, teleportM: 4,
    ease: 11, // how fast crouch, lean and the other body values settle, per second
    // Body: hips down, waist, toes and the like for each move. spots: where the ball goes, from the feet (x right, y up, z ahead); the First ones suit the first
    // person camera. wrist angles: fingers from straight up, forward positive. palmOut, palmUp: from the wrist to the middle of the palm.
    pose: { bodyBack: 0.17, stanceDrop: 0.05, loadDrop: 0.17, scoopDrop: 0.42, holdLean: 0.08, scoopLean: 0.95, shotLean: -0.05, shotTwist: -0.12, gaze: 0.55,
      feet: 0.09, splay: 0.05, lowFoot: 0.2, lowHeel: 0.07, hipsBack: 0.22, toes: 0.045, toesSec: 0.3, toeOff: 9, dip: 0.05, moveFrom: 0.4, moveTo: 1.6, airSec: 0.08, velRate: 18, bob: 0.012, holdFollow: 0.75, holdFollowMin: -0.25, holdFollowMax: 0.7, bobHz: 0.9,
      scoopAt: 0.45, scoopUp: 0.5, catchAt: 0.35, shadowUp: 0.025, shadowM: 5,
      palmOut: 0.018, palmUp: 0.06, thumb: 0, curl: 0.16, wristBack: -0.95, wristRelease: -0.35, wristSnap: 2.15, snapSec: 0.07, guideSec: 0.12, followOut: [0, 0.03, 0.08],
      guideRest: [-0.15, 1.62, 0.3], guideRestFirst: [-0.2, 1.62, 0.42],
      spots: { hold: [0.04, 1.08, 0.34], load: [0.1, 1.66, 0.2], release: [0.12, 1.94, 0.3], holdFirst: [0.08, 1.3, 0.44], loadFirst: [0.2, 1.68, 0.46], releaseFirst: [0.22, 1.95, 0.48] } } as const,
    paint: { w: 512, h: 256, curveAt: 0.66, seam: 0.022, soft: 0.02, pebble: 0.16 }, shadow: 0.45,
    colors: { ball: "#c8642b", seam: "#1d1512", pole: [0.2, 0.21, 0.23], board: [0.93, 0.94, 0.95], line: [0.75, 0.14, 0.1], ring: [0.88, 0.3, 0.1], net: [0.94, 0.94, 0.92] } as const,
  },
  // Other players' basketball, field goals and disc golf (src/systems/remoteSports.ts): how near they are drawn and heard, meters, and how much of a throw already under way
  // is worked out at once for someone who comes in halfway, seconds.
  remoteSports: { drawM: 150, soundM: 60, catchUpSec: 5 },
  // Disc golf, on Alumni Lawn and five more.
  discGolf: {
    // aero: push is air density times area over twice the mass. lift, drag and nose are the coefficients flat, and the Slope ones per radian of attack (the least drag is at
    // dragLeast). nose is the push that tips the front up; precess turns it into lean, over the spin. ground: skips, slides, rolls and knocks.
    disc: { r: 0.137, thick: 0.026, gravity: 9.81, hz: 240, maxSteps: 24,
      aero: { push: 0.195, lift: 0.2, liftSlope: 1.9, drag: 0.085, dragSlope: 0.69, dragLeast: -0.07, nose: -0.0105, noseSlope: 0.2, precess: 14, minSpin: 12, spinDrag: 0.08, stall: 0.6 },
      ground: { probe: 0.15, slopeMax: 0.7, rollLean: 0.95, rollSpeed: 3.5, restSpeed: 0.45, slideBelow: 3, skipKeep: 0.74, bounce: 0.5, skipKick: 0.12, flatten: 0.8, spinKeep: 0.75, friction: 5.5, settle: 7, spinDrag: 2.2,
        rollFall: 1.6, rollTip: 0.35, rollTurn: 9, rollDrag: 2.4, rollOver: 1.05, rollStop: 1.1, liftOff: 0.05, wall: 0.25, graze: 0.7, tip: 0.06, tipMax: 0.6 } },
    launch: { minSpeed: 6, maxSpeed: 20, spinPerSpeed: 3.9, nose: 0.02, loft: 0.09, maxTilt: 0.5 },
    // Where rounds are played: each course's tee. lawn: the lawn games there pack up for a round (src/systems/lawnGames.ts). The first scatters its targets over spawn.field; the others
    // pick from spots, each checked against the game's colliders (4 m of open ground, nothing between it and the tee).
    venues: [
      { lawn: "Alumni Lawn", x: -104, z: -83 },
      { lawn: "Wilson Lawn", x: 150, z: 62, spots: [[133, 59], [142, 48], [143, 72], [161, 50], [162, 74], [136, 63], [145, 52], [154, 41], [146, 76], [164, 54], [129, 54], [138, 43], [139, 67], [157, 45], [149, 80], [158, 69], [167, 58], [170, 62], [151, 38], [129, 58], [138, 47], [139, 71], [157, 49], [158, 73], [132, 63], [141, 52], [160, 54], [134, 43], [161, 78], [155, 71], [147, 38], [150, 42], [148, 85], [142, 56], [170, 47], [167, 44], [134, 47], [153, 49], [156, 53], [131, 67], [162, 62], [164, 42], [150, 47], [151, 72], [165, 47], [140, 83], [173, 59]] },
      { lawn: "Wyatt Lawn", x: 353.5, z: -827.5, spots: [[350.5, -803.5], [359.5, -814.5], [333.5, -825.5], [342.5, -836.5], [351.5, -847.5], [343.5, -812.5], [361.5, -834.5], [362.5, -810.5], [354.5, -843.5], [346.5, -808.5], [364.5, -830.5], [338.5, -841.5], [339.5, -817.5], [357.5, -839.5], [344.5, -833.5], [375.5, -838.5], [368.5, -847.5], [356.5, -817.5], [348.5, -850.5], [335.5, -844.5], [336.5, -819.5], [346.5, -804.5], [338.5, -837.5], [358.5, -810.5], [350.5, -843.5], [342.5, -808.5], [353.5, -839.5], [331.5, -822.5], [340.5, -833.5], [343.5, -829.5], [371.5, -838.5], [367.5, -843.5], [352.5, -817.5], [335.5, -839.5], [373.5, -835.5], [367.5, -820.5], [364.5, -822.5], [349.5, -839.5], [355.5, -808.5], [346.5, -842.5], [365.5, -836.5], [338.5, -825.5], [344.5, -839.5]] },
      { lawn: "Library Lawn", x: 135, z: -265, spots: [[128, -242], [137, -253], [146, -264], [111, -264], [129, -286], [121, -251], [148, -284], [140, -249], [149, -260], [158, -271], [114, -260], [132, -282], [124, -247], [151, -280], [135, -278], [142, -246], [151, -257], [125, -268], [134, -255], [126, -288], [122, -270], [142, -289], [152, -276], [124, -243], [125, -264], [117, -251], [136, -249], [145, -260], [128, -282], [120, -247], [147, -280], [131, -278], [147, -257], [122, -266], [125, -284], [144, -282], [118, -270], [148, -276], [141, -285], [122, -262], [127, -278], [129, -275], [148, -272], [124, -280], [127, -272]] },
      { lawn: "Peabody lawn", x: 390, z: -525, spots: [[379, -506], [371, -539], [398, -504], [407, -515], [372, -515], [390, -537], [382, -502], [391, -513], [400, -524], [409, -535], [374, -535], [383, -546], [410, -511], [375, -511], [394, -509], [403, -520], [368, -520], [377, -531], [386, -542], [380, -527], [401, -545], [388, -515], [375, -507], [394, -505], [403, -516], [386, -538], [379, -547], [390, -509], [373, -531], [382, -542], [396, -501], [407, -532], [408, -508], [409, -529], [381, -519], [410, -525], [384, -513], [399, -516], [382, -538], [402, -512], [381, -515], [395, -541], [384, -509], [398, -512], [401, -530]] },
      { lawn: "Great Lawn", x: -840, z: 0, spots: [[-854, 4], [-836, -18], [-844, 17], [-826, -5], [-861, -5], [-852, -16], [-825, 19], [-851, 8], [-833, -14], [-841, 21], [-832, 10], [-823, -1], [-858, -1], [-849, -12], [-840, -23], [-848, 12], [-830, -10], [-829, 14], [-820, 3], [-846, -8], [-817, 7], [-839, 24], [-864, -7], [-840, -19], [-830, -6], [-829, 18], [-820, -15], [-855, 8], [-845, 21], [-836, 10], [-827, -1], [-862, -1], [-834, -10], [-833, 14], [-824, 3], [-850, -8], [-821, 7], [-818, 11], [-833, 18], [-850, -4], [-847, -22], [-840, 10], [-838, -10], [-828, 3], [-822, 11], [-833, 22], [-842, -11]] },
    ] as readonly { lawn: string; x: number; z: number; spots?: readonly (readonly number[])[] }[],
    ringR: 2.5, halo: { color: [1, 0.78, 0.2], height: 1.1, radius: 1.8, farWidth: 0, sink: 0.2 }, showM: 250, leaveM: 25, // ringR: how far from the middle of the tee still counts. leaveM: how far past the farthest target ends a round
    beam: { color: [1, 0.85, 0.35], height: 9, radius: 0.22, farWidth: 0.004, sink: 0 }, beamUp: 3.4, // the light over the target
    round: 9, // targets
    // Where the day's targets go on the first course, and how far the others are (the same meters everywhere): this far from the tee and from the one before, inside field. Every spot in it was checked in the game: 5.7 m of open grass around it, enough for the chair to roll, and nothing between it and the tee.
    spawn: { nearM: 10, farM: 25, apartM: 8, field: [[-133, -75], [-121, -99], [-109, -107], [-77, -107], [-77, -83], [-88, -66], [-101, -51], [-105, -43], [-121, -39], [-133, -51]] as [number, number][] },
    // Sizes of the targets: what is drawn is what the disc meets. farM: no part is further out than this. track: how far the chair rolls either way, at speed.
    targets: { farM: 3.2,
      basket: { r: 0.4, trayR: 0.42, trayY: 0.92, trayH: 0.2, bandY: 1.5, topY: 1.66, poleR: 0.035, catchR: 0.36, chains: 14, links: 9, inner: 0.09 },
      donut: { r: 1.0, tube: 0.3, y: 1.75 }, bin: { r: 0.34, h: 1.0 }, chair: { r: 0.4, h: 1.25, track: 3.5, speed: 1.7 },
      catcher: { reach: 0.85, low: 0.25, high: 2.45, step: 1.4, pace: 2.2, noticeM: 16 } },
    chargeSec: 1.15, tapSec: 0.12, tiltRate: 1.5, // seconds to full power, the shortest hold that counts, shares of full curve per second
    regrabSec: 1.2, fetchSec: 0.32, liveSec: 25, hitSec: 2.4, saySec: 4, popSec: 0.45, goSec: 0.3, freeM: 30, aimYaw: 0.6,
    back: { waitSec: 0.7, sec: 0.7, arc: 2.5, spin: 24 }, // the disc comes back by itself: how long it lies there, then its flight to the hand
    // How the targets take it: seconds and springs of the chains, the donut, the lid, the squirrel and the chair.
    react: { chainPush: 2.2, chainStiff: 130, chainDamp: 2.6, twirlSec: 1.8, lidSec: 0.85, petAt: 0.28, chairSpinSec: 2.1, chairRoll: 4.5, chairSlow: 2.4, glow: 0.14 },
    shadowM: 7, preview: { points: 48, hz: 120, r: 0.018, perM: 0.0032, alpha: 0.9, ring: 0.9, ringThick: 0.22 }, trail: { width: 0.11, length: 40, color: [1, 0.9, 0.55], alpha: 0.4 },
    // preview: the line a throw will take. r and perM: how thick it is at the hand and how much thicker per meter out, so it reads from the thrower. ring: radius of the mark where it lands.
    // The backhand. Spots are for the middle of the disc from the feet, x to the right of the line of the throw, y up, z along it; the First ones suit the first person camera.
    // blendSec: a disc settling into the hand. reachRate: how fast the arm goes out for one that comes. bendLow, bendHigh: right down for a disc this low, upright for one this high.
    // hand: the bearing from the disc to the hand on its rim. face, twist: the body and the shoulders from the line of the throw, positive right.
    pose: { releaseSec: 0.2, followSec: 0.34, lowerSec: 0.42, freeSec: 0.34, windRate: 9, ease: 12, blendSec: 0.22, reachRate: 16, bendLow: 0.2, bendHigh: 0.85, bendDrop: 0.52, bendLean: 1.15, palmOut: 0.012, palmUp: 0.055, under: 0.018, cup: 0.45, curl: 0.62, thumb: 0.35, nod: 0.5,
      hold: { at: [0.3, 0.98, 0.26], hand: 2.1, lean: [-0.3, 0.1] }, holdFirst: { at: [0.3, 1.27, 0.5], hand: 2.2, lean: [-0.12, 0] }, bob: 0.018,
      set: { at: [-0.12, 1.12, 0.34], hand: 1.5 }, setFirst: { at: [0.02, 1.34, 0.52], hand: 1.9 },
      back: { at: [-0.46, 1.14, -0.42], hand: 0.5 }, backFirst: { at: [-0.36, 1.37, 0.36], hand: 1.25 },
      through: { at: [-0.4, 1.16, 0.2], hand: 1.15 }, throughFirst: { at: [-0.12, 1.38, 0.5], hand: 1.7 },
      out: { at: [0.1, 1.24, 0.7], hand: 2.5 }, outFirst: { at: [0.16, 1.42, 0.66], hand: 2.5 },
      follow: [0.62, 1.52, 0.22], followFirst: [0.62, 1.5, 0.42], rest: [0.34, 0.86, 0.1],
      face: { set: -0.75, back: -1.45, out: -0.7, follow: -0.05 }, faceFirst: { set: -0.4, back: -0.75, out: -0.4, follow: 0 }, twist: { back: -0.75, out: 0.3, follow: 0.5 },
      wide: 0.2, shift: { back: -0.09, out: 0.11 }, drop: { back: 0.07, out: 0.04 }, leanBack: 0.1, leanOut: 0.14, off: { arm: 0.5, out: 0.55, elbow: 0.5 } },
  },
  // The /buildings status page (src/ui/buildingsPage.ts). Meters unless the name says pixels.
  buildingsPage: { fitPadM: 40, focusPadM: 70, zoomStep: 1.4, wheelStep: 1.2, tagRadiusPx: 9, tagFontPx: 10, tagMaxMPerPx: 1, tipOffsetPx: 12 },
  props: { nearRadius: 140, cosHalf: -0.15, refillSec: 0.25, refillMoveEps: 0.25, refillTurnDot: 0.999, treeLodFar: [70, 350, 384], treeBlobFar: 600, treeBlobSides: 11, benchLodFar: [80, 220] } // full 180 deg ahead plus slight rear overhang and 140 m rear radius so lights/shadows do not cut off,
} as const;

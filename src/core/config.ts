// All tunable numbers live here. Units: meters, seconds. Start values, tune by playtesting.
export const CONFIG = {
  flight: { doubleTapMs: 275, speed: 65, verticalSpeed: 20 }, // double tap Space to toggle, m/s
  // Player and ride physics run in fixed steps of 1 / hz s whatever the frame rate. maxSteps per frame caps catch up after a stall
  // (below hz / maxSteps fps the game runs slower rather than spending more frames on physics). Each step is a collision move against
  // the campus, so 60 keeps the cost of the old one move a frame; the car does its tire math in 4 substeps of its own.
  // A body moved from outside by more than snapDist meters (doors, rescue) is placed there at once instead of blended.
  physics: { hz: 60, maxSteps: 4, snapDist: 0.5 },
  student: { walk: 1.4, run: 5.5, sprint: 8.25, jumpHeight: 1.25, stepHeight: 0.35, slopeLimitDeg: 40, radius: 0.35, height: 1.75, eyeHeight: 1.65, gravity: 20 },
  // On the ground (src/player/locomotion.ts), m/s^2: speeding up, stopping (or easing off a sprint) and turning around.
  // WASD walks at student.walk and holding Shift runs at student.sprint. student.run is a jog pace where the running view starts to widen.
  locomotion: { groundAccel: 55, groundDecel: 70, turnAccel: 110 },
  // Jump shape (src/player/jumpPhysics.ts). student.jumpHeight is a held jump before the apex float adds a little (about 1.3 m in
  // all). Releasing Space while rising (after cutMinSec) multiplies the climb by cutMul, for a tap of about 0.6 m. Gravity is
  // apexMul times student.gravity within apexSpeed m/s of the top of a jump and fallMul times it on the way down, never past
  // terminal m/s. Speed above a run bleeds off at airBleed m/s^2. Landing faster than hardLandSpeed rolls. The camera dips
  // perSpeed m for each m/s over minSpeed (at most max), peaking at sec. Dust: puffs at fullSpeed, none under minSpeed.
  jump: { cutMul: 0.5, cutMinSec: 0.06, apexSpeed: 1.5, apexMul: 0.55, fallMul: 1.6, terminal: 30, airBleed: 2, hardLandSpeed: 14,
    dip: { minSpeed: 5, perSpeed: 0.02, max: 0.3, sec: 0.1 },
    dust: { minSpeed: 7, fullSpeed: 20, puffs: 26, lifeSec: 0.7, size: [0.25, 1.1] as const, spread: 2.2, alpha: 0.35, color: [0.78, 0.72, 0.62] as const } },
  // Parkour and air feel, values borrowed from the reference game's tuning (meters, seconds).
  moves: { groundGraceSec: 0.08, coyoteSec: 0.1, jumpBufferSec: 0.13, airAccel: 18, ledgeReach: 2.5, ledgeMin: 0.7, hangDrop: 1.8, ledgeInset: 0.25, climbSec: 0.55, shimmySpeed: 1.2, regrabSec: 0.4, wallProbe: 0.7,
    mantleMin: 0.45, mantleMax: 2.1, mantleSec: 0.35, vaultMax: 1.25, vaultMaxThickness: 1.5, vaultMinSpeed: 4.0, vaultSec: 0.28, vaultClear: 0.25,
    slideSec: 0.9, slideBoost: 4.5, slideMinSpeed: 4, slideFlatDecel: 7.5, slideSlopeAccel: 28, slideMaxSpeed: 18, slideStopSpeed: 2.2, slideSteerRate: 2.0, slideCooldownSec: 0.9, slideDownhillMinSin: 0.06 },
  lighting: { shadowMapSize: 2048, shadowHalfExtent: 80, sunDistance: 300, shadowBias: 0.0006, normalBias: 0.02, groundColor: [0.5, 0.48, 0.4] as const, fogStart: 0.38, fogEnd: 1 }, // fog start and end are fractions of the stream radius
  peabodyBridge: {
    sign: { widthFraction: 0.62, bandHeight: 0.56, radius: 0.73 },
    vegetationClearance: 2.8, stairRise: 0.16, deckThickness: 0.18, girderDepth: 0.38, railHeight: 1.15, picketPitch: 0.17,
    railWidth: 0.065, postPitch: 2.35, pierPitch: 8.5,
    trussBays: 12, trussEndHeight: 2.35, trussCrownRise: 1.38, trussMember: 0.15,
    pierWidth: 0.84, portalHeight: 3.18, approachPierHeight: 1.28, meshPitch: 0.085,
    concrete: [0.72, 0.70, 0.64, 1], steel: [0.39, 0.43, 0.45, 1],
    iron: [0.18, 0.20, 0.20, 1], cap: [0.81, 0.78, 0.68, 1],
  },
  facade: {
    bayWidth: 3.6, floorHeight: 4, texSize: 512, tileBays: 2, courses: 10, litFraction: 0.55, minFloor: 2.8, maxFloor: 6,
    gradeClearance: 0.25, gradeProbe: 0.06, minWindowBand: 1.25, windowTrimFraction: 0.065,
    gableMinRect: 0.8, ridgeFrac: 0.3, ridgeMax: 4.5, ridgeMinHeight: 3, // gable only when the footprint is box-like and the wall is tall enough
    roofSlate: [0.4, 0.42, 0.47, 1] as const, roofFlat: [0.56, 0.54, 0.5, 1] as const,
    flat: true, courseShade: 0.96, // storybook walls: one flat color, barely visible courses, plain dark windows without glass gradient, mullions, sills or lintels
    // base, mortar or panel line, trim, glass
    palette: {
      brick_red: { base: [0.66, 0.44, 0.27], line: [0.4, 0.26, 0.16] }, // flat tan-brown like the reference game
      brick_warm: { base: [0.66, 0.31, 0.22], line: [0.72, 0.68, 0.6] }, // brighter orange-red than brick_red, matches the Alumni Hall photos
      brick_college: { base: [0.69, 0.36, 0.28], line: [0.61, 0.55, 0.48] },
      brick_ebi: { base: [0.61, 0.36, 0.29], line: [0.72, 0.63, 0.53] },
      brick_rothschild: { base: [0.58, 0.32, 0.24], line: [0.52, 0.37, 0.29] },
      brick_peabody: { base: [0.58, 0.33, 0.27], line: [0.62, 0.55, 0.48] },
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
      brick_stevenson_math: { base: [0.56, 0.31, 0.24], line: [0.74, 0.71, 0.65] },
      brick_stevenson_chem: { base: [0.6, 0.34, 0.26], line: [0.74, 0.71, 0.65] },
      concrete_stevenson_chem: { base: [0.8, 0.79, 0.75], line: [0.66, 0.65, 0.62] },
      brick_stevenson_top: { base: [0.6, 0.33, 0.25], line: [0.74, 0.71, 0.65] },
      concrete_mrb: { base: [0.76, 0.76, 0.73], line: [0.68, 0.68, 0.65] },
      concrete_stevenson_ground: { base: [0.8, 0.75, 0.64], line: [0.66, 0.62, 0.54] }, // cream infill panels in the recessed ground storey
      stone_stevenson_stair: { base: [0.78, 0.71, 0.58], line: [0.66, 0.6, 0.5] }, // tan concrete stair towers // pale precast on the chemistry block north face
      brick_paint_pink: { base: [0.86, 0.57, 0.62], line: [0.8, 0.52, 0.57] }, // opt-in: painted pink brick, Hillsboro Village shop row
      brick_garage_paint: { base: [0.95, 0.95, 0.93], line: [0.88, 0.88, 0.86] }, // opt-in: VA Medical Center Garage white painted brick (sv-n 2021)
      brick_garage_tan: { base: [0.79, 0.55, 0.33], line: [0.76, 0.70, 0.60] }, // opt-in: brick garage way/823263997 golden tan brick upper walls (sv-e 2025-01)
      stone_kirkland: { base: [0.66, 0.66, 0.64], line: [0.8, 0.79, 0.75] }, // Kirkland Hall grey stone ground storey
      stone_kirkland_plain: { base: [0.66, 0.66, 0.64], line: [0.8, 0.79, 0.75] },
      brick_kirkland: { base: [0.7, 0.4, 0.3], line: [0.72, 0.68, 0.6] }, // Kirkland Hall orange-red brick
      brick_kirkland_plain: { base: [0.7, 0.4, 0.3], line: [0.72, 0.68, 0.6] },
      brick_kirkland_top: { base: [0.7, 0.4, 0.3], line: [0.72, 0.68, 0.6] }, // Kirkland Hall top storey: same brick, small paired lights between white bands
      brick_garland_plain: { base: [0.63, 0.34, 0.25], line: [0.74, 0.7, 0.62] }, // opt-in: Garland Hall 2025 addition, pale orange brick of the south pavilion, no windows (openings are fitted)
      // opt-in: Divinity School and Benton Chapel (1959), dark red-brown brick with a purple cast, read by eye from the Google Earth
      // frames in the private reference folder (sunlit gable ends read warmer, shaded faces purple-grey; this sits between)
      brick_divinity: { base: [0.6, 0.3, 0.245], line: [0.66, 0.6, 0.55] }, // punched windows
      brick_divinity_plain: { base: [0.6, 0.3, 0.245], line: [0.66, 0.6, 0.55] }, // no windows (tower, gable ends, plain bays)
      brick_divinity_aisle: { base: [0.6, 0.3, 0.245], line: [0.66, 0.6, 0.55] }, // chapel side aisles, tall narrow windows
      brick_divinity_small: { base: [0.6, 0.3, 0.245], line: [0.66, 0.6, 0.55] }, // north range, smaller punched windows in tighter rows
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
      // opt-in: Science and Engineering Building and The Wond'ry (data/reference/esb-wondry)
      brick_esb: { base: [0.6, 0.33, 0.25], line: [0.74, 0.71, 0.65] }, // red brick, white-framed rectangular windows (south face)
      brick_esb_north: { base: [0.6, 0.33, 0.25], line: [0.74, 0.71, 0.65] }, // red brick, tall narrow windows (curved north face)
      stone_esb_podium: { base: [0.73, 0.72, 0.68], line: [0.63, 0.62, 0.59] }, // pale grey precast podium, square windows
      concrete_esb_top: { base: [0.88, 0.86, 0.8], line: [0.8, 0.78, 0.72] }, // cream panel top storey
      glass_esb: { base: [0.5, 0.56, 0.6], line: [0.42, 0.47, 0.5] }, // blue-grey curtain wall of the fin towers, corners and drum
      glass_esb_pavilion: { base: [0.9, 0.9, 0.88], line: [0.84, 0.84, 0.82] }, // Wond'ry curved band, pale mullion grid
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
      brick_schulman_plain: { base: [0.63, 0.45, 0.36], line: [0.62, 0.56, 0.5] }, // opt-in Ben Schulman Center medium tan-brown brick (Street View W, N, 2021 web photo)
      metal_schulman: { base: [0.57, 0.53, 0.49], line: [0.4, 0.37, 0.34] }, // opt-in Ben Schulman Center warm taupe standing-seam cladding
      // opt-in Medical Center North: 1920s red brick (Street View 2025) and the tower's pale curtain wall frame
      brick_mcn: { base: [0.68, 0.37, 0.29], line: [0.68, 0.55, 0.48] },
      brick_mcn_pair: { base: [0.68, 0.37, 0.29], line: [0.68, 0.55, 0.48] },
      brick_mcn_plain: { base: [0.68, 0.37, 0.29], line: [0.68, 0.55, 0.48] },
      glass_mcn: { base: [0.84, 0.95, 0.95], line: [0.66, 0.8, 0.81] },
      brick_zerfoss: { base: [0.71, 0.35, 0.27], line: [0.76, 0.66, 0.57] }, // opt-in Zerfoss Health Center red brick with light mortar (Street View N, Jan 2021)
      trim: { white: [0.93, 0.92, 0.88], stone: [0.8, 0.74, 0.62], glass: [0.22, 0.24, 0.27], cream: [0.9, 0.85, 0.75] }, // cream: opt-in Benson window surrounds
      glassDay: [0.35, 0.48, 0.6], glassIngram: [0.7, 0.8, 0.84], glassOwen: [0.36, 0.52, 0.52], glassCollege: [0.3, 0.37, 0.42], glassDivinity: [0.27, 0.333, 0.378], glassPale: [0.68, 0.66, 0.56], glassLaw: [0.52, 0.62, 0.68], glassStadium: [0.22, 0.31, 0.39], glassMcGugin: [0.56, 0.64, 0.72], glassBenson: [0.3, 0.12, 0.1], glassMcn: [0.55, 0.85, 0.87], // glassMcn = opt-in Medical Center North tower, pale green
      // glassBenson = opt-in Benson Science Hall, dark maroon (blinds behind the glass in every Earth frame); pale = sky reflection, glassOwen = Owen curtain walls, greener (Street View 2025), glassDivinity = Divinity north range, about 10% darker than glassCollege (opt-in)
    },
    alumniMasonry: { courses: 37, bricksPerBay: 15, mortarScale: 1.14, mortarSize: 0.13 },
    ebiMasonry: { courses: 42, bricksPerBay: 16, mortarScale: 1.16, mortarSize: 0.14 },
    kirklandStone: { courses: 11, blocks: 5, joint: 3, variation: 0.26 },
    calhounAshlar: { courses: 6, blocks: 3, joint: 2, variation: 0.07 }, // opt-in limestone_calhoun: smooth coursed ashlar per window bay, joint in texture pixels
    lawStone: { courses: 16, blocks: 7, joint: 2, variation: 0.42 }, // Law School tower base: smaller, rougher bush hammered blocks (13-sv-north) // Kirkland ground storey stone, per window bay; joint in texture pixels
    rothschildMasonry: {
      size: 1024, width: 25.6, height: 8.32, columns: 112, courses: 104, clinker: [0.43, 0.30, 0.28] as const,
      seed: 305, variation: 0.21, clinkerFraction: 0.09, joint: 0.9,
      slate: { course: 0.5, tile: 1.4, variation: [0.91, 0.96, 1, 1.03, 1.07], seam: 0.023 },
      diaper: { brick: 0.24, course: 0.135, span: 7, depth: 0.027, low: -1.15, tint: [0.60, 0.48, 0.45, 1] as const },
    },
  },
  landmarkParts: {
    stone: [0.82, 0.77, 0.66, 1] as const, copper: [0.42, 0.56, 0.5, 1] as const, brick: [0.45, 0.2, 0.15, 1] as const, mechGray: [0.5, 0.5, 0.5, 1] as const, white: [0.94, 0.93, 0.9, 1] as const, slate: [0.25, 0.27, 0.3, 1] as const,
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
      line: [0.95, 0.95, 0.93, 1] as const, goalPost: [0.92, 0.76, 0.18, 1] as const,
      postY0: 0.60, postBaseOut: 1.8, crossbarH: 3.05, crossbarW: 5.64, uprightH: 7.6, postR: 0.13,
    },
    bowl: {
      segments: 18, tiers: 16, innerWallH: 2.2, innerWallThick: 0.6, topParapetH: 1.35, topParapetThick: 0.6,
      aisleCount: 5, aisleWidth: 1.35, portalCount: 5, portalWidth: 3.2, portalHeight: 2.5, portalTier: 0.42,
      concourseFrac: 0.58, concourseTop: 10.5, strutRadius: 0.2, braceRadius: 0.1,
      pierSpacing: 7.5, pierSize: 0.9, pierH: 3.2, wallH: 1.1, fenceH: 2.0, picketSpacing: 0.55,
      gateGap: [-561, -549] as const, towerZones: [[-579.5, -568.5], [-523.5, -512.5]] as const,
      poleRadius: 0.26, poleBankW: 4.0, poleBankH: 2.0, poleBankD: 0.65,
      concrete: [0.74, 0.72, 0.68, 1] as const, soffit: [0.65, 0.63, 0.60, 1] as const,
      treadStripe: [0.46, 0.46, 0.48, 1] as const, stair: [0.85, 0.83, 0.79, 1] as const,
      portalDark: [0.12, 0.13, 0.15, 1] as const, steel: [0.85, 0.85, 0.83, 1] as const,
      eastSeatStripe: [0.27, 0.28, 0.31, 1] as const,
      brick: [0.58, 0.28, 0.21, 1] as const, cap: [0.82, 0.79, 0.72, 1] as const,
      iron: [0.14, 0.14, 0.15, 1] as const, lampHead: [0.92, 0.93, 0.95, 1] as const,
      southTop: 12.8, southTiers: 10,
      eastTop: 22.6, westTop: 21.5, eastPoleTop: 39.7, westPoleTop: 39.8,
      eastPoles: [-594, -580, -563, -531, -515, -499] as const,
      westPoles: [-592, -574, -518, -499] as const,
    },
  },
  // Photo-fit massing (src/world/buildingMassing.ts): colors sampled by eye from reference photos. Pitched roofs and the tower shaft.
  massing: { roofPickTris: 1500,
    // opt-in mansard roofs and mansard dormers (src/world/buildingMansard.ts, Benson Science Hall): eave overhang and cornice
    // depth, deck seam pitch, rib width, lift and shade; dormer face proud of the wall line, roof overhang, frame and sill widths,
    // gap between lights, how far the glass stands proud and the arc samples. Meters, read by eye from the Google Earth frames.
    mansardFit: { overhang: 0.35, cornice: 0.55, seam: 0.9, seamRib: 0.06, seamLift: 0.02, seamDark: 0.82, dormerProud: 0.12, dormerEave: 0.15, frame: 0.18, sill: 0.25, lightGap: 0.14, glassProud: 0.02, arcSteps: 8 }, baseH: 3, baseStone: [0.58, 0.58, 0.56, 1] as const, flatRoof: [0.66, 0.66, 0.64, 1] as const, slate: [0.46, 0.48, 0.52, 1] as const, towerBrick: [0.8, 0.38, 0.27, 1] as const,
    tones: { zerfossPrecast: [0.82, 0.68, 0.51, 1] as const, zerfossPrecastDeep: [0.54, 0.45, 0.34, 1] as const, zerfossBronze: [0.19, 0.14, 0.1, 1] as const, zerfossGlass: [0.36, 0.28, 0.22, 1] as const, zerfossGlassSky: [0.45, 0.47, 0.53, 1] as const, zerfossSail: [0.93, 0.91, 0.86, 1] as const, zerfossRust: [0.4, 0.19, 0.15, 1] as const, zerfossStone: [0.44, 0.4, 0.33, 1] as const, zerfossUnit: [0.56, 0.57, 0.58, 1] as const, /* zerfoss*: opt-in Zerfoss Health Center */ mcnCream: [0.98, 0.93, 0.81, 1] as const, mcnMint: [0.72, 0.9, 0.79, 1] as const, /* opt-in Medical Center North Round Wing */ ribConcrete: [0.46, 0.31, 0.24, 1] as const, mulch: [0.42, 0.30, 0.21, 1] as const, terracotta: [0.58, 0.30, 0.23, 1] as const, bronze: [0.45, 0.39, 0.35, 1] as const, deck: [0.31, 0.33, 0.31, 1] as const, alumniBrick: [0.53, 0.32, 0.26, 1] as const, copper: [0.43, 0.65, 0.66, 1] as const, helipad: [0.81, 0.36, 0.30, 1] as const, gravel: [0.59, 0.40, 0.27, 1] as const, slate: [0.42, 0.44, 0.48, 1] as const, slateBlue: [0.31, 0.34, 0.41, 1] as const, teal: [0.3, 0.52, 0.49, 1] as const, umbrellaGreen: [0.14, 0.38, 0.24, 1] as const, sage: [0.62, 0.68, 0.64, 1] as const, membrane: [0.8, 0.8, 0.77, 1] as const, iron: [0.1, 0.1, 0.11, 1] as const, patio: [0.72, 0.71, 0.67, 1] as const, stone: [0.8, 0.77, 0.68, 1] as const, limestone: [0.85, 0.82, 0.75, 1] as const, copperGreen: [0.435, 0.64, 0.56, 1] as const, door: [0.4, 0.22, 0.12, 1] as const, glass: [0.3, 0.36, 0.42, 1] as const, towerGlass: [0.56, 0.60, 0.61, 1] as const, towerGlassPale: [0.71, 0.73, 0.71, 1] as const, towerConcrete: [0.73, 0.72, 0.68, 1] as const, brick: [0.66, 0.31, 0.22, 1] as const, sacBrick: [0.75, 0.41, 0.28, 1] as const /* opt-in: Studio Art Center brick, matches brick_sac */, brickDeep: [0.42, 0.2, 0.15, 1] as const, cobble: [0.5, 0.48, 0.47, 1] as const, cobble2: [0.57, 0.55, 0.53, 1] as const, sky: [0.55, 0.7, 0.8, 1] as const, white: [0.93, 0.93, 0.9, 1] as const, paving: [0.74, 0.62, 0.45, 1] as const, ivy: [0.24, 0.3, 0.21, 1] as const, groundcover: [0.58, 0.62, 0.2, 1] as const, plaza: [0.55, 0.37, 0.32, 1] as const, garlandPanel: [0.71, 0.33, 0.24, 1] as const, garlandGlass: [0.37, 0.56, 0.61, 1] as const, olinConcrete: [0.69, 0.67, 0.63, 1] as const, olinShade: [0.5, 0.48, 0.45, 1] as const, olinGlass: [0.2, 0.23, 0.26, 1] as const,
      // opt-in 21st Ave strip tones: painted green and blue stucco, its blue awning, a lighter brick and a weathered deck
      stripGreen: [0.30, 0.62, 0.25, 1] as const, stripBlue: [0.60, 0.75, 0.90, 1] as const, stripAwning: [0.20, 0.35, 0.70, 1] as const, stripBrick: [0.62, 0.40, 0.30, 1] as const, stripDeck: [0.55, 0.42, 0.28, 1] as const, stripRoof: [0.2, 0.21, 0.22, 1] as const, pergolaYellow: [0.9, 0.78, 0.26, 1] as const, stuccoSalmon: [0.9, 0.74, 0.66, 1] as const, signBlue: [0.18, 0.42, 0.74, 1] as const, woodOrange: [0.64, 0.4, 0.21, 1] as const,
      // opt-in Garland Hall 2025 addition (round 4, read by eye from web IMG_0901 and img0897): coral fiber-cement cladding and
      // its joint shadow, reflective blue-teal curtain wall (mid, sky-lit upper rows, dark ground floor), dark bronze frames,
      // lighter window glass in the red wing, pale grey metal panel band, and the historic gable brick
      garlandCoral: [0.88, 0.44, 0.4, 1] as const, garlandCoralDeep: [0.56, 0.25, 0.23, 1] as const, garlandSlate: [0.36, 0.38, 0.42, 1] as const, // garlandSlate: opt-in darker slate for the Garland hip
      garlandCurtain: [0.56, 0.74, 0.88, 1] as const, garlandCurtainSky: [0.72, 0.86, 0.97, 1] as const, garlandCurtainDark: [0.3, 0.4, 0.46, 1] as const,
      garlandBronze: [0.23, 0.25, 0.26, 1] as const, garlandPane: [0.2, 0.27, 0.32, 1] as const, garlandMetal: [0.8, 0.82, 0.83, 1] as const, garlandGableBrick: [0.57, 0.33, 0.26, 1] as const,
      // opt-in Divinity School: pale green weathered copper (verdigris) roofs and spire, the gable-end brick, the dark of the pierced and
      // louvered openings, and its pale slat tone (read by eye from the Google Earth frames, data/reference/divinity)
      verdigris: [0.5, 0.72, 0.64, 1] as const, divinityBrick: [0.57, 0.29, 0.235, 1] as const, divinityLanding: [0.44, 0.43, 0.41, 1] as const, divinityDark: [0.12, 0.11, 0.11, 1] as const, divinitySlat: [0.6, 0.5, 0.45, 1] as const,
      // opt-in Benson Science Hall and Old Central: brick to match brick_benson, the grey-blue mansard slate, pale painted cornice
      // and dormers, Old Central's deeper brick and its pale grey standing-seam tin roof
      bensonBrick: [0.79, 0.41, 0.29, 1] as const, bensonBase: [0.6, 0.31, 0.23, 1] as const, bensonSlate: [0.54, 0.57, 0.62, 1] as const, bensonSpire: [0.36, 0.4, 0.48, 1] as const,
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
      recSlot: [0.36, 0.37, 0.38, 1] as const, recBrown: [0.50, 0.36, 0.27, 1] as const, recWhite: [0.86, 0.85, 0.82, 1] as const, recTeal: [0.45, 0.62, 0.58, 1] as const,
      // opt-in McGugin Center (shared/fitMcGuginCenter.ts): rust brown membrane roofs and the grey olive strip on the hall's south edge (Earth top 10/2025)
      mcguginRust: [0.60, 0.42, 0.29, 1] as const, mcguginOlive: [0.56, 0.56, 0.49, 1] as const,
      recIron: [0.08, 0.08, 0.09, 1] as const, recPaving: [0.76, 0.62, 0.50, 1] as const, recMedallion: [0.58, 0.40, 0.33, 1] as const, recCourt: [0.82, 0.76, 0.56, 1] as const, recKey: [0.66, 0.36, 0.33, 1] as const, recUnit: [0.72, 0.73, 0.72, 1] as const,
      // opt-in Recreation Center fields (shared/fitRecFields.ts): artificial turf, grey track and apron, white lines, sand and tan runway,
      // light tower steel and lamp heads, dark windscreen, yellow goalposts, aluminium bleachers
      recTurf: [0.22, 0.42, 0.24, 1] as const, recTrack: [0.6, 0.6, 0.59, 1] as const, recApron: [0.66, 0.66, 0.64, 1] as const, recLine: [0.95, 0.95, 0.93, 1] as const,
      recSand: [0.80, 0.70, 0.60, 1] as const, recRunway: [0.76, 0.63, 0.44, 1] as const, recPole: [0.56, 0.57, 0.58, 1] as const, recLamp: [0.9, 0.9, 0.86, 1] as const,
      recScreen: [0.12, 0.19, 0.16, 1] as const, recYellow: [0.93, 0.78, 0.22, 1] as const, recBench: [0.76, 0.77, 0.78, 1] as const },
    // opt-in ground paint (Recreation Center fields): lift of layer 0 above the terrain and the step per layer, meters. Above the
    // far terrain LOD error, under the plaza lift.
    groundPaint: { lift: 0.08, step: 0.03 },
    // opt-in curtain gables and roof strips (src/world/recCenterParts.ts, Recreation Center): mullion bar width and depth, glass set out
    // from the wall line, strip lift above the roof plane. Meters.
    curtainGable: { bar: 0.14, depth: 0.16, out: 0.2, lift: 0.05 },
    roofGlass: { pane: 1.35, frame: 0.10, lift: 0.04, glazing: [0.43, 0.49, 0.53, 1] as const, frameColor: [0.59, 0.62, 0.62, 1] as const },
    canted: { bar: 0.1, proud: 0.02 }, // frame bar width and how far the bars stand off the leaning glass, m
    // opt-in shade sails (Massing.sails): hem pull toward the middle as a share of the way there, hem segments per side, mast radius, sides and rise above the corner
    sail: { sag: 0.14, segments: 8, mast: 0.09, mastSegments: 8, mastOver: 0.2 },
    // Lawn sculptures: bar facets, icosphere splits of the collar, how sharply its sleeves blend (higher is creasier), ground bite of a foot.
    sculpture: { segments: 18, collarLevel: 3, blend: 10, sink: 0.05 },
    signs: { cellW: 512, cellH: 256, maxCols: 4, borderPx: 8, padX: 20, padY: 16, defaultTiltDeg: 0, fontFamily: "Georgia, serif" },
    gable: { endOver: 0.1, sideOver: 0.3, seam: 0.6, rib: 0.1, ribDark: 0.78, coping: 0.18, hipLift: 0.03, fineSeam: 0.45, fineRib: 0.06 }, // fineSeam, fineRib: opt-in tighter, thinner standing seams (Volume.fineSeams, Divinity School copper). // hipLift: opt-in standing seams on hip roofs (Volume.seamedHip) float this far above the slope. pitched massing roofs: overhangs, standing seam spacing and rib width, rib darkening, end coping
    masonry: { capDepth: 0.35, copingHeight: 0.29, copingInset: 0.10, trimOut: 0.045, pinnacleInset: 0.07, pinnacleScale: 0.094, crownInset: 0.14, crownRecess: 0.95, ribWidth: 0.52, ribDepth: 0.38, gateOpening: 0.52, gateTrim: 0.56, arcadeOpening: 0.75, arcadeSpring: 0.72, cloisterSpring: 0.60, arcadeTrim: 0.13, archSegments: 12, archSpring: 0.62, archTip: 0.9, gateWall: 0.95, walkLift: 0.08, walkStep: 1.0 },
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
    parapetGable: { thick: 0.55, out: 0.14, foot: 0.6, coping: 0.2, copingOver: 0.06 }, // opt-in masonry parapet gable (Massing.parapetGables): wall depth, proud of the face, overlap below the shoulder, stone coping height and overhang, meters
    hood: { samples: 12, frame: 0.28, projection: 0.12, panelOver: 0.03, panelFoot: 0.3 }, // stone arch hood over a recessed panel, meters
    archDoor: { fanlight: { margin: 0.095, spokes: 8, rows: 3, columns: 4 }, samples: 10, frame: 0.23, projection: 0.08, leafOffset: 0.025, glazing: { span: 0.6, sill: 0.38, paneH: 0.13, gap: 0.035, rows: 3, columns: 2, depth: 0.01 } },
    plazaLift: 0.18, plazaSegs: 14, // brick plaza half disc: lift over terrain (above the 0.16 curb so roads never cover it), arc segments
    planting: [0.12, 0.28, 0.12, 1] as const, gableBrick: [0.5, 0.27, 0.21, 1] as const,  // brick gable ends, 90 percent of the brick tone so they sit with the lit wall brick
    checkerH: 0.012,
     arcWallInset: 0.3, arcFillY: 0.7, capH: 0.15, capOver: 0.1, cheekTop: 1, arcHeight: 1.2, // cheek wall height over the top step, curved wall height
     // stone cap on cheek walls and retaining walls: height and overhang per side
    patioTable: { legRadius: 0.045, height: 0.73, radius: 0.42, top: 0.05, chairOffset: 0.76, seatSize: 0.39, seatHeight: 0.45, backHeight: 0.36, backThickness: 0.045 },
    cafe: {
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
    brickWalk: { tile: 1.6, cells: 16, mortar: "#987869", colors: ["#a66e50", "#b17c5e", "#b88365", "#9f6853", "#8c6960"], seed: 224, courtWidth: 2.75 },
    cover: { // GIS planting areas: height above terrain, longest triangle edge, color by kind
      removed: [
        { grid: 5.5, u: [-303, -294], w: [174, 203] },
        { grid: 96.5, u: [236, 268], w: [64, 96] },
        { grid: 96.5, u: [272, 290], w: [128, 157] },
        { grid: 96.5, u: [288, 306], w: [120, 143] },
        { grid: 9.2, u: [-495, -427], w: [-548, -440] },
        { grid: 9.2, u: [-614, -482], w: [-508, -428] },
        { grid: 9.2, u: [-655, -600], w: [-552, -400] },
        { grid: 6.1, u: [-817, -699], w: [-577, -459] },
        { grid: 59, u: [-436, -301], w: [137, 356] }, // Branscomb Quad demolition gravel: the quad is modelled as it stood, so its lawns stay green
      ] as readonly { grid: number; u: readonly [number, number]; w: readonly [number, number] }[], // under the Stevenson retaining wall; Owen court and south forecourt beds; FirstBank Stadium Huber plaza, Dudley Field, and South End Zone plaza; the two turf practice fields by the Recreation Center (painted by shared/fitRecFields.ts)
      round: { step: 0.5, reach: 4 }, // outline smoothing for mulch and dirt, applied by build:ground
      y: 0.02, maxEdge: 2, feather: 0.9, soft: ["mulch", "dirt"] as readonly string[], // soft kinds fade into the lawn over feather m
      shrubs: { spacing: 1.4, seed: 6203, size: [1.0, 0.8, 1.0] as const, leafy: [1.3, 0.45, 1.3] as const, leafyFrac: 0.35, bloomFrac: 0.08, clumps: 40, coreScale: 0.7,
        flowers: { count: 22, size: 0.1, lift: 0.03 } }, // round flower heads on a blooming shrub, lift is how far past the leaf ellipsoid they sit, enough to peek out without floating
      colors: { mulch: [0.42, 0.28, 0.2], rock: [0.6, 0.59, 0.56], gravel: [0.68, 0.64, 0.56], dirt: [0.58, 0.45, 0.31], sand: [0.86, 0.77, 0.55], turf: [0.28, 0.55, 0.25] } as Record<string, readonly [number, number, number]>,
    },
  },
  sky: { domeRadius: 3000, sunDiscPower: 900, sunHaloPower: 10, sunHaloStrength: 0.04 },
  lamps: { planted: [[96.5, 278.3, 36.6], [96.5, 266.8, 35.4], [96.5, 263.3, 45.7], [96.5, 253.5, 52.7], [96.5, 270.5, 137.5], [96.5, 292.5, 137.2], [58.6, 208, 213], [58.6, 199, 206], [58.8, -113, 81.6], [58.8, -96, 107.3]] as readonly (readonly [number, number, number])[], // grid, u, w: globe posts on the Owen north walk ivy slope (u8) and the south forecourt walks (u7)
    spacing: 28, kinds: ["sidewalk"] as readonly string[], sideGap: 0.6, height: 4.2, lodFar: [90, 200], rothschildHeight: 3.0, glow: [1, 0.85, 0.5] as const },
  clouds: { scale: 1.1, wind: [0.006, 0.0025] as const, coverage: 0.6, overhead: { coverage: 0.5, scale: 2.2, fadeStart: 0.12, fadeEnd: 0.4 }, height: 0.26, softness: 0.025, toon: true, toonDrift: 0.4, horizonFade: [0.02, 0.28] as const, nightOpacity: 0.06, sunsetTint: 0.6 },
  pixel: { enabled: true, level: 2 }, // low-res pixel look: render at 1/level of the screen size and upscale with nearest-neighbor, never finer than the tier's own scaling
  postProcess: { enabled: true, fxaa: false, toneMap: false, bloom: { threshold: 1.0, weight: 0.12, kernel: 48, scale: 0.5 }, exposure: 1.0, contrast: 1.03, vignette: { weight: 0.25, stretch: 0.4 }, warmGrade: { enabled: true, globalHue: 30, globalDensity: 0, globalSaturation: -20 } }, // storybook look: no filmic tone map, little vignette, muted color
  // Cylinder in a Prism (Virginio Ferrari, 1980, bronze). Centre is the round planting bed in front of Furman Hall.
  sculpture: {
    x: 88.0, z: -53.5, yaw: 57.7, clearR: 2.6, collisionR: 0.94,
    plinthR: 1.02, plinthH: 0.13, blockWidth: 0.84, blockDepth: 0.72, prismH: 6.75,
    cylR: 0.33, cylH: 6.72,
    bronze: [0.32, 0.225, 0.19] as const, bronzeBright: [0.54, 0.33, 0.17] as const, stone: [0.29, 0.205, 0.16] as const,
  },
  streetProps: {
    seed: 4417, hedgeSpacing: 4.5, hedgeGap: 0.9, hedgeKeep: 0.4, hedgeReach: 7, flowerKeep: 0.05, flowerReach: 3.5,
    lewisApproach: { x: -277.6, z: -856.4, clearRadius: 3 },
    binSpacing: 70, rackSpacing: 110, bollardSpacing: 5, sideGap: 0.7, pathMargin: 0.4, maxInstances: 3000,
    lodFar: [70, 150] as readonly number[], hedgeSize: [1.8, 0.8, 0.9] as const, flowerSize: [1.1, 0.25, 0.7] as const,
    binSize: [0.5, 0.9, 0.5] as const, bollardSize: [0.16, 0.85, 0.16] as const, rackSize: [0.8, 0.8, 0.8] as const,
    kissamRack: {
      size: [0.085, 0.87, 0.085] as const, collarRadius: 0.018, collisionRadius: 0.25,
      collar: [[0.035, 0.33], [0.14, 0.33], [0.21, 0.38], [0.21, 0.57], [0.14, 0.62], [0.035, 0.62]] as const,
    },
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
    fence: { rail: 0.045, picket: 0.025, post: 0.07, postEvery: 2.4, bottom: 0.1, ornamentW: 0.5, ornamentH: 0.38, ornamentT: 0.03 },
    // Pointed-arch portal (stone frame, dark opening, side piers with pinnacles) and the low semicircular seat wall. Meters.
    portal: { width: 4.6, sideH: 5.5, apexH: 8.8, openW: 2.6, openSide: 3.0, openApex: 5.0, pierW: 0.9, pierH: 6.5, pinnacle: 1.7, out: 0.18 },
    arcWall: { height: 0.9, thick: 0.5, segs: 16 },
    // Tall stone battlement (opt-in Volume.battlement, Kirkland Hall): cornice band under the eave, solid parapet, merlons on top. Meters.
    battlement: { band: 0.5, over: 0.15, wall: 0.9, thick: 0.45, merlonW: 1.0, merlonH: 0.75, pitch: 2.0 },
  },
  // Landscape boulders (opt-in Massing.boulders, src/world/boulderGeometry.ts). Shape amounts are fractions of the rock radius.
  boulders: {
    bumps: 7, bumpAmp: 0.2, bumpWidth: 0.25, minRadius: 0.45,
    karstFlute: 0.08, karstFlutes: 7, karstPits: 40, karstPitDepth: 0.16, karstPitWidth: 0.018,
    ledge: 0.05, ledges: 3, flatTop: 0.55, settle: 0.25, sink: 0.08,
    faceJitter: 0.18, baseDark: 0.7, bandDark: 0.12, karstCrevice: -0.35, karstCreviceDark: 0.78,
    lichen: 0.12, lichenTint: [0.92, 1.0, 0.86] as const,
    // Planar broken faces per kind, each plane cutMin..cutMax from the centre; karst pillars sway sideways up their height.
    cuts: { granite: 5, karst: 0, dark: 2, sandstone: 3, limestone: 2, slab: 3 } as const, cutMin: 0.62, cutMax: 0.92, karstSway: 0.1,
    colors: {
      granite: [0.66, 0.66, 0.64] as const, karst: [0.78, 0.69, 0.54] as const, dark: [0.3, 0.29, 0.27] as const,
      sandstone: [0.7, 0.58, 0.44] as const, limestone: [0.85, 0.82, 0.75] as const, slab: [0.74, 0.72, 0.66] as const,
    },
  },
  // Grass tufts (opt-in Massing.tufts, src/world/grassTufts.ts): blades per clump, shortest blade as a fraction of the
  // tuft height, outward lean per meter of blade, blade foot half width, colour jitter, and green and straw colours.
  grassTufts: { blades: 22, minHeight: 0.45, lean: 0.4, bladeWidth: 0.04, jitter: 0.25,
    green: [0.36, 0.47, 0.22] as const, dry: [0.66, 0.58, 0.36] as const },
  trees: {
    // Surveyed and lidar trees are dropped inside these boxes (building grid frame) and replaced by the planted list.
    // Stevenson courtyard: the survey puts trees on the brick and hides the lower court.
    // Garland Hall north approach (last box): IMG_0901 shows only young planted trees between the curtain wall and the walk.
    clearings: [
      // Beta: keep the front walk and pavilion gate open.
      { grid: 58.6, u: [-272.6, -271.6], w: [118.5, 119.5] },
      { grid: 58.6, u: [-282.3, -281.3], w: [98.4, 99.4] },
      { grid: 58.6, u: [-286.3, -285.1], w: [84.8, 86] },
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
      // Kappa Delta: entrance walk, courtyard seating and stair landings.
      { grid: 58.9, u: [-320.2, -319.1], w: [49, 50.2] },
      { grid: 58.9, u: [-346.4, -345.2], w: [50.2, 51.4] },
      { grid: 58.9, u: [-349.5, -348.5], w: [53.6, 54.6] },
      { grid: 58.9, u: [-341, -340], w: [59.9, 60.9] },
      { grid: 58.9, u: [-347.4, -346.4], w: [43.3, 44.3] },
      { grid: 58.9, u: [-336.7, -335.7], w: [59.8, 60.8] },
      { grid: 58.9, u: [-323.2, -322.2], w: [56.4, 57.4] },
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
      { grid: 5.9, u: [-360.8, -358.8], w: [4, 21] },
      { grid: 5.9, u: [-367.3, -359], w: [12, 36.4] },
      { grid: 5.9, u: [-359, -320], w: [33.8, 36.4] },
      { grid: 5.5, u: [-392, -300], w: [153, 190] }, { grid: 5.5, u: [-446, -392], w: [108, 156] }, { grid: 6.2, u: [-334, -295], w: [262, 299] }, { grid: 6.2, u: [-367.5, -326], w: [212, 246] }, { grid: 6.2, u: [-368, -357], w: [246, 296] }, { grid: 5.5, u: [-314, -291], w: [105, 200] }, { grid: 5.5, u: [-360, -336], w: [206, 215] }, { grid: 5.5, u: [-366, -338], w: [83, 112] }, { grid: 96.5, u: [238, 266.5], w: [66, 94] }, { grid: 96.5, u: [270, 292], w: [131, 156] }, { grid: 6.6, u: [-150, -134], w: [141.5, 161] }, { grid: 9.2, u: [-492, -415], w: [-536, -424] }, { grid: 9.2, u: [-665, -478], w: [-552, -402] }, { grid: 9.2, u: [-575, -528], w: [-385, -358] }, { grid: 60.7, u: [-575, -534], w: [200, 224] }, { grid: 60.7, u: [-506, -497], w: [135, 166] }, { grid: 5.6, u: [-281, -270], w: [215, 224] }, { grid: 59, u: [-88.5, -81.5], w: [54.0, 77.5] }] as readonly { grid: number; u: readonly [number, number]; w: readonly [number, number] }[],
    // Hand placed trees and bushes, all on green: grid, u, w, height m, crown radius m.
    planted: [
      // The tall stand in the middle patio bed.
      [5.5, -379.5, 162.5, 28, 3.6], [5.5, -379.5, 169.5, 30, 3.8], [5.5, -375, 162, 26, 3.4], [5.5, -376, 167.5, 32, 3.8],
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
      // Small tree in the bed beside the court.
      [5.5, -367, 177.5, 6, 2],
      // Keep the surveyed shade tree just outside Featheringill's south seating wall.
      [5.9, -415.25, 16.31, 14.4, 5.1],
      // Small trees on the lower lawn, below the plaza so the patio stays in view.
      [5.5, -359, 176, 3.8, 1.5], [5.5, -343, 175, 3.8, 1.5], [5.5, -341, 164, 3.5, 1.4], [5.5, -359, 163, 3.5, 1.4],
      // Low planting in the two beds facing the underpass.
      [5.5, -347, 174, 1.3, 0.9], [5.5, -344, 176.5, 1.5, 1], [5.5, -342, 173.5, 1.3, 0.9], [5.5, -345.5, 178.5, 1.2, 0.8], [5.5, -341, 178.5, 1.3, 0.9], [5.5, -355.5, 175, 1.3, 0.9], [5.5, -355, 178.5, 1.2, 0.8],
      // Bushes: patio beds, lower lawn edges and the underpass planters.
      [5.5, -373, 170.5, 1.3, 0.8], [5.5, -380.5, 166, 1.3, 0.8], [5.5, -365.5, 179, 1.2, 0.7], [5.5, -370, 178, 1.2, 0.7],
      [5.5, -360, 172, 1.4, 0.9], [5.5, -360, 179, 1.4, 0.9], [5.5, -346, 177.5, 1.4, 0.9], [5.5, -340.5, 176.5, 1.4, 0.9], [5.5, -340, 169, 1.4, 0.9],
      [5.5, -367.5, 200.5, 1.5, 0.9], [5.5, -364, 201.5, 1.5, 0.9], [5.5, -336.5, 200, 1.5, 0.9],
      // The two broad trees in the rear service yard.
      [5.5, -401.5, 132.5, 12, 4.5], [5.5, -433, 116, 13, 4.8],
      // Shrubs along the covered walk and the back wall of the nursing lawn.
      ...[225, 228, 231.5, 235, 238.5].map((w): [number, number, number, number, number] => [6.2, -356, w, 1.4, 0.9]),
      ...[-353, -350, -345, -341.5, -338, -333, -330].map((u): [number, number, number, number, number] => [6.2, u, 241, 1.3, 0.9]),
      // Young tree in the rock bed, and trees below the retaining wall (user street views).
      [5.5, -295, 115.2, 5, 1.4], [5.5, -295, 164, 6, 2], [5.5, -295, 190, 6.5, 2.2], [5.5, -306, 202, 9, 2.8],
      // Shade trees standing on the round brick plaza, and the ivy and small trees behind its long wall.
      [5.5, -352, 99, 15, 5], [5.5, -357, 105, 13, 4], [5.5, -348, 105.5, 12, 3.8],
      [5.5, -352, 83.5, 13, 3.5], [5.5, -362, 87, 11, 3], [5.5, -343, 85, 10, 3],
      ...Array.from({ length: 22 }, (_, i): [number, number, number, number, number] => { const b = ((170 + i * 6.5) * Math.PI) / 180, r = 11.9 + (i % 2) * 1.4; return [5.5, -352 + r * Math.cos(b), 98 + r * Math.sin(b), 0.6 + (i % 3) * 0.2, 1.1]; }),
      // Low planting between the NMR drum and its garden fence.
      ...[-60, -40, -20, 0, 20, 45, 230, 250, 270, 290].map((b, i): [number, number, number, number, number] => [5.5, -309.8 + (13 + (i % 2)) * Math.cos((b * Math.PI) / 180), 95.6 + (13 + (i % 2)) * Math.sin((b * Math.PI) / 180), 0.8 + (i % 3) * 0.2, 1]),
      // Shrubs in the fenced garden west of the Mathematics entry.
      ...([[-302.5, 122], [-300, 125.5], [-302.5, 127], [-298, 122.5]] as const).map(([u, w], i): [number, number, number, number, number] => [5.5, u, w, 1.1 + (i % 3) * 0.4, 0.9]),
      // Garland Hall north approach and east strip (web IMG_0901): young trees in the pine-straw beds, low shrubs along the
      // pavilion, ornamental grasses and ferns in the west half of the corner bed (its east half is kept clear for boulders),
      // and young trees and low shrubs in the strip along the red wing. Positions are estimates.
      [6.6, -142.8, 152.3, 5.5, 1.5], [6.6, -142.4, 142.3, 5, 1.3], [6.6, -137.2, 140.6, 5.5, 1.5],
      [6.6, -147.4, 162.1, 4.5, 1.2], // young tree over the limestone pillar at the corner by the curved walk (IMG_0901)
      ...[127, 130, 133, 136].map((w): [number, number, number, number, number] => [6.6, -140, w, 0.9, 0.6]),
      ...([[-143.8, 142.4], [-139.4, 138.8], [-136.4, 141.4], [-135, 145], [-138.6, 144.1]] as const).map(([u, w]): [number, number, number, number, number] => [6.6, u, w, 0.9, 0.6]),
      ...([[-143.6, 151.2], [-141, 151.4], [-139.4, 153.2], [-143.8, 154.2], [-141.6, 154.8]] as const).map(([u, w], i): [number, number, number, number, number] => [6.6, u, w, 0.5 + (i % 2) * 0.15, 0.45]),
      // East rain garden grasses are Massing tufts (shared/fitGarlandGarden.ts); planted entries are at least 1.3 m.
      // North approach: more low shrubs and ferns in the pine-straw beds (round 4 validator, IMG_0901).
      ...([[-140, 128.5], [-140, 131.5], [-139.8, 134.4], [-137, 138.2], [-136, 143.2], [-135, 141]] as const).map(([u, w], i): [number, number, number, number, number] => [6.6, u, w, 0.7 + (i % 3) * 0.12, 0.5]),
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
    ] as readonly (readonly [number, number, number, number, number, string?])[],
    // Hand placed benches: grid, u, w, facing degrees. Owen south forecourt, east of the doors, facing the lawn (u2, u7).
    // The pair in the Kirkland garden faces back towards the main walk (IMG_5613).
    benches: [[59, 46.45, -16, 239], [59, 46.45, -13.1, 239], [96.5, 279.5, 126.3, 186.5], [96.5, 283, 126.3, 186.5], [96.5, 286.5, 126.3, 186.5], [59, -87.2, 59.5, 239], [59, -87.2, 70.8, 239], [59, -87.2, 74.2, 239]] as readonly (readonly [number, number, number, number])[],
    flat: true, billboard: true,
    inventory: { // GIS tree inventory merge (tools/build/inventory.ts), DBH in inches
      matchRadius: 5, duplicateRadius: 1, maxHeightRatio: 2,
      height: { base: 3, perInch: 0.55, max: 20 }, crown: { base: 1, perInch: 0.2, max: 5.4 },
    },
    // Index into shapes below: 0 round, 1 column, 2 umbrella, 3 lumpy, 4 layered. Unlisted genera are picked by position.
    genusShape: { Acer: 0, Celtis: 0, Tilia: 0, Liriodendron: 1, Ginkgo: 1, Betula: 1, Carpinus: 1, Lagerstroemia: 2, Cornus: 2, Cercis: 2, Amelanchier: 2, Quercus: 3, Ulmus: 3, Platanus: 3, Magnolia: 4, Ilex: 4 } as Readonly<Record<string, number>>,
    evergreenGenera: ["Magnolia", "Ilex"] as readonly string[],
    coniferGenera: ["Pinus", "Thuja", "Juniperus", "Picea", "Abies", "Cedrus", "Tsuga", "Cupressus", "Cryptomeria", "Metasequoia", "Taxodium", "Chamaecyparis"] as readonly string[],
    maxHeight: 29, // m, tallest point of any tree including crown and leaf clumps
    lawn: { margin: 0.6, maxMove: 12, step: 0.75 }, // build time: a trunk on paving moves up to maxMove to lawn, margin in from its edge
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
  // Window architecture per building family (src/world/facade.ts). Sizes in meters inside one bay by one floor cell.
  facadeStyles: {
    byFamily: { F1: "gothic", F5: "gothic", F11: "gothic", F2: "arch", F7: "house", F3: "ribbon", F4: "ribbon", F6: "ribbon" } as Readonly<Record<string, string>>,
    window: {
      shopfront: { w: 3.2, h: 2.9, sill: 0.35 },
      punched: { w: 1.3, h: 1.9, sill: 0.9 }, gothic: { w: 1.3, h: 2.5, sill: 0.8 }, arch: { w: 1.4, h: 2.5, sill: 0.7 },
      casement: { w: 1.08, h: 1.77, sill: 0.86 },
      wilson: { w: 1.42, h: 1.88, sill: 0.92 },
      house: { w: 0.95, h: 1.6, sill: 0.9 }, ribbon: { w: 3.0, h: 1.4, sill: 1.1 }, rect: { w: 2.04, h: 2.2, sill: 0.9 }, tall: { w: 1.2, h: 2.6, sill: 0.8 }, tri: { w: 3.0, h: 2.2, sill: 0.9 }, trilight: { w: 1.5, h: 2.0, sill: 0.9 }, sash: { w: 1.48, h: 2.24, sill: 0.82 },
      triple: { w: 3.0, h: 1.7, sill: 1.0 }, slot: { w: 1.8, h: 1.5, sill: 1.2 }, bigArch: { w: 2.2, h: 3.2, sill: 0.5 }, frame: { w: 2.9, h: 1.8, sill: 0.9 }, frameTall: { w: 2.9, h: 1.2, sill: 0.6 }, frameTop: { w: 2.64, h: 2.95, sill: 0.45 }, pair: { w: 3.0, h: 2.0, sill: 0.9 }, tiny: { w: 0.6, h: 1.2, sill: 1.3 }, panel: { w: 2.5, h: 2.6, sill: 0.4 }, quad: { w: 2.4, h: 2.2, sill: 0.9 }, rect3: { w: 2.04, h: 2.2, sill: 0.9 }, kirkPair: { w: 2.1, h: 2.25, sill: 0.9 }, kirkTop: { w: 1.9, h: 1.45, sill: 0.8 }, none: { w: 0, h: 0, sill: 0 }, pierced: { w: 0.67, h: 1.4, sill: 0 }, divinitySmall: { w: 1.05, h: 1.5, sill: 1.0 }, bensonArch: { w: 1.25, h: 2.35, sill: 0.8 }, bensonLow: { w: 1.25, h: 1.6, sill: 0.95 }, wide: { w: 2.5, h: 1.2, sill: 1.1 }, grid: { w: 2.4, h: 3.0, sill: 0.5 }, owenTall: { w: 2.1, h: 3.8, sill: 0.1 }, curtain: { w: 3.5, h: 3.5, sill: 0.3 }, owenLow: { w: 1.98, h: 0.89, sill: 2.22 }, owenSlit: { w: 1.08, h: 1.06, sill: 1.41 }, owenRibbon: { w: 3.3, h: 2.63, sill: 0.46 }, owenGrid: { w: 3.05, h: 3.7, sill: 0.14 }, band: { w: 1.92, h: 1.5, sill: 1.6 },
      // opt-in Studio Art Center, sizes in the nominal 3.6 x 4 m cell. sacPair: a 2.4 x 2.4 m pair at bayWidth 4.3 and 4.8 m floors; sacLow: 2.4 x 1.0 m
      // set 1.2 m up; sacBand: a 2.4 x 2 m pair 0.6 m up a 4.4 m storey (the fitted fascia covers its top 1.6 m); sacTall: a 2 x 2.6 m pair at
      // bayWidth 2.9 and 4.3 m floors; sacOpen: a 2 x 3.3 m loggia opening
      // opt-in Recreation Center, sizes in the nominal 3.6 x 4 m cell. recGroup: a 3.2 x 2 m grouped window 1 m up a 4.85 m storey at bayWidth 4.4;
      // recRibbon: a full width ribbon 0.85 m tall, 3.9 m up the storey; recBay: the field house bay ribbon, 7.3 to 8.6 m up a 12.6 m single tile;
      // recGrid: wall-to-wall curtain glass.
      // opt-in Branscomb Quad dorm window, sizes in the nominal 3.6 x 4 m cell: about 1.2 x 1.7 m, 0.85 m up a 3.05 m storey at bayWidth 4
      branscomb: { w: 1.08, h: 2.23, sill: 1.12 }, breeze: { w: 0, h: 0, sill: 0 }, louver: { w: 0, h: 0, sill: 0 },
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
    schulmanSeams: 6, // opt-in Ben Schulman Center standing seams per bay cell (0.6 m apart in the 3.6 m cell), Street View W and S
    olinJoint: 0.012, // opt-in Olin Hall precast panel joints, width as a fraction of a bay cell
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
    squirrelCount: 12, speed: 1.2, fleeSpeed: 5.5, freezeDist: 6, boltDist: 2.5, trunkReach: 0.4, climbSpeed: 2.5, climbMax: 3.5,
    respawnMin: 3, respawnMax: 8, spawnMin: 20, spawnMax: 55, leash: 70, idleMin: 1, idleMax: 3, forageMin: 1, forageMax: 3, noTreeFleeSec: 2,
    hopHz: 6, hopHeight: 0.08, squirrelScale: 1, squirrelBuilds: [0, 1, 4, 5] as const, // SQUIRREL_BUILDS indices used for ambient squirrels, one draw call each
    fleeLeapHeight: 0.35, fleeLeapSec: 0.85, fleeLeapFrac: 0.45, // while fleeing, every fleeLeapSec a leap of this height takes fleeLeapFrac of the cycle, with a small scamper in between
    climbPitch: 1.45, climbPitchSec: 0.2, // nose-up angle on a trunk in radians (about 83 degrees), and seconds of climbing to reach it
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
  avatar: {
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
    punch: { sec: 0.4, windup: 0.35, strike: 0.15, recover: 0.3, reach: 1.7, coneCos: 0.5, markY: 1.2, contact: 0.75, moves: [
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
    chase: { sec: 5, speedMin: 3.5, speedMax: 6.5, reach: 1.2, carReach: 2.8, carGraceSec: 10, carShakeSpeed: 2, returnSpeed: 3, grabSec: 0.4, afterPullSec: 2 }, // each person has their own run, all slower than the player's sprint of 8.25 and the slowest slower than a 5.5 run
    // At the player's car (center within carReach) they need carGraceSec with it slower than carShakeSpeed to pull the driver out, then pause grabSec, and keep at least afterPullSec of chase to land the hit.
    gait: {
      walkRef: 2.0, // m/s: the pace strideWalk belongs to, where the walk starts turning into a run (independent of student.walk)
      fullWalkAt: 0.9, // m/s: arm swing, foot lift and hip sway reach full walking size by this pace, so a slow stroll still reads as a walk
      strideWalk: 1.15, strideSprint: 3.2, strideExp: 0.35, dutyWalk: 0.55, dutyRun: 0.26, runBack: 0.1, liftWalk: 0.1, liftRun: 0.42,
      runBlend: [2.2, 4.5] as const, // m/s where the walk shape (heel strike, long contact) turns into the run shape (ball strike, flight)
      heelUp: 0.3, toeOff: 0.55, runStrike: -0.15, heelPhase: 0.15, toePhase: 0.6, crouchWalk: 0.015, crouchRun: 0.06, reach: 0.995,
      swingPoint: 0.7, swingPointWalk: 0.3, // how far the toes point down while that foot is in the air: sprinting, and the share of it walking
      heelBack: 0.075, ballFront: 0.15, // ankle to heel and to the ball of the foot (meters, bodyShapes FOOT_BACK and the shoe's widest point)
      armFwd: 0.08, accelLean: 0.012, accelLeanMax: 0.22, bank: 0.4, bankMax: 0.3, yawRateMax: 4, // lean per m/s2 of forward acceleration, and into turns (runners only)
      kickDelay: 0.8, kickEarly: 0.4, // run swing shape: how long the foot stays back, and how early the heel peaks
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
    bike: { wheelR: 0.34, frontZ: 0.7, rearZ: -0.55, seatY: 0.8, seatZ: -0.15, barY: 0.98, barZ: 0.56, gripX: 0.245, gripY: 0.985, gripZ: 0.525, hipY: 0.92, hipZ: -0.19, lean: 0.6,
      bbY: 0.3, bbZ: -0.05, crankR: 0.16, pedalX: 0.135, metersPerCrank: 5 },
  },
  pathStyle: {
    markY: 0.035, crosswalkY: 0.045, // lines sit 2 cm over the road; zebra bars clear the footway ribbons that end on the centerline
    marks: { edgeMinWidth: 5, centerMinWidth: 6, laneMinWidth: 12, edgeInset: 0.45, dash: 3, gap: 6, edgeLen: 3, clear: 0.5, zebraDepth: 3 },
    lineWidth: 0.12,
    yellow: [0.9, 0.72, 0.15] as const, white: [0.9, 0.9, 0.88] as const,
    zebra: { bar: 0.5, pitch: 1, depth: 3, margin: 0.8 },
    cross: { minRoad: 5, maxCos: 0.6, tol: 1, dedupe: 5 }, // maxCos: reject footways that run along the road
    road: { edgeInset: 0.5, edgeMul: 0.8, wornHalf: 0, wornMul: 1, step: 3, maxGap: 2, tint: 0.03 },
    sidewalk: { edgeInset: 0.12, edgeMul: 0.92, joint: 0, jointHalf: 0.03, jointMul: 0.72, tint: 0.015 },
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
  spiralStair: { riser: 0.18, tread: 0.2, overlap: 1.15, parapet: 1.0, wall: 0.15, drumCap: 1.0, openTop: 3 },
  entrances: {
    painted: { color: [0.72, 0.1, 0.09, 1] as const, frame: 0.08, handle: 0.38 }, // opt-in painted door (Stevenson Mathematics), meters and fraction of the leaf width
    storefront: { metal: [0.17, 0.16, 0.15, 1] as const, frame: 0.1, transom: 0.55, sidelight: 0.8 }, // opt-in storefront door (Featheringill atrium), meters
    door: { w: 1.8, h: 2.6, proud: 0.1, surround: 0.35, lintel: 0.4, houseW: 1.0, houseH: 2.1, houseOffset: 0.2, minWallH: 2.8 },
    canopy: { depth: 2.5, overhang: 0.8, thick: 0.14, clear: 3.1, post: 0.14, minWallH: 3.6 },
    dock: { bayW: 3.2, bayH: 3.0, platformH: 1.1, platformDepth: 1.2, bumper: 0.25, minWallH: 4.2, sideOffset: 0.25 },
    steeple: { minH: 3, maxH: 8, hFrac: 0.4, maxRadius: 1.5, radiusFrac: 0.3, drumFrac: 0.35, seg: 8 },
    green: [0.16, 0.29, 0.24, 1] as const,
    // opt-in West Side Row cottage doors (shared/westSideRowKit.ts): black painted leaves and cream glazed leaves (Street View Mar 2026)
    black: [0.07, 0.07, 0.08, 1] as const, cream: [0.86, 0.82, 0.72, 1] as const,
    wood: [0.36, 0.22, 0.12, 1] as const, glass: [0.45, 0.62, 0.7, 1] as const, steel: [0.22, 0.24, 0.27, 1] as const,
    houseDoor: [0.5, 0.18, 0.15, 1] as const, rollDoor: [0.62, 0.64, 0.66, 1] as const, bumper: [0.08, 0.08, 0.08, 1] as const,
    slab: [0.62, 0.6, 0.56, 1] as const, cap: [0.3, 0.42, 0.38, 1] as const,
    siting: { approach: 0.85, approachFar: 1.65, minimumWidth: 0.68, minimumHeight: 1.1, minimumShellHeight: 2.35, jambMargin: 0.16, lintelMargin: 0.18, alignment: 0.3, slopeCost: 6 },
    // Going through a door: seconds to push in, black hold and pull back; dolly is the camera distance multiplier at the door.
    transition: { inSec: 0.45, fadeSec: 0.25, holdSec: 0.1, outSec: 0.6, dolly: 0.4, maxStep: 0.05 },
    interaction: { arriveStep: 1.1, key: "KeyE", reach: 1.65, sideReach: 0.35, heightReach: 0.55 },
  },
  // Terrain look: normalY above grassNy is pure grass, below rockNy full rock. Dirt noise above dirtThreshold ramps in worn bare patches. Tints are target colors.
  terrainLook: { grassNy: 0.94, rockNy: 0.78, rockColor: [0.6, 0.52, 0.38] as const, patchVariation: 0.22, dirtScale: 0.11, dirtOffset: [37.5, -91.25] as const, dirtThreshold: 0.68, dirtMax: 0.5, dirtColor: [0.72, 0.58, 0.38] as const },
  // Shadows: cascades false falls back to the single follow-player map.
  shadowFx: {
    cascades: true, cascadeCount: 2, cascadeMapSize: 1024, cascadeDistance: 200, cascadeLambda: 0.6,
    cascadeBias: 0.0045, cascadeNormalBias: 0.03, cacheSec: 5, minRefreshSec: 1 / 30, cacheMotionEpsilon: 0.001, cacheLightAngleDeg: 3,
  },
  crowd: {
    count: 80, seed: 4242, range: 80, recycleRange: 92, spawnMin: 25, // meters from the player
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
    avoid: { look: 0.9, turns: [0.5, 1.0, 1.5, 2.2] as const }, // meters probed ahead, and the angles tried to either side to get around something in the way
    phone: { perSec: 0.03, minSec: 6, maxSec: 20, seated: 0.55 }, // walkers look at a phone, take a call or stop to check one; share of sitters on a phone
    party: { chance: 0.22, nightMul: 2.5, three: 0.3 }, // friends who come out of a door together and walk to the same place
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
    dodge: { minSpeed: 3.5, lat: 1.5, ahead: 1.5, speed: 5.5, sec: 0.6, diveSec: 0.45, diveLat: 1.1, move: 6, restMul: 0.6, cooldown: 2.5 },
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
        bop: { range: 12, stop: 1, cooldown: 0 }, crash: { range: 30, stop: 0.7, cooldown: 1 }, scrape: { range: 18, stop: 0.15, cooldown: 3 },
        honk: { range: 22, stop: 0.1, cooldown: 4 }, bite: { range: 8, stop: 0.5, cooldown: 1 },
      },
    },
    huddle: { chance: 0.14, sizes: [0.5, 0.25, 0.15, 0.1] as const, minSec: 15, maxSec: 45, radius: 0.6, radiusPerExtra: 0.2 },
    seats: { spacing: 55, offset: 2.3, odds: 0.5, range: 100, sitMinSec: 20, sitMaxSec: 70, hangRange: 70 },
    ride: { pool: 12, chance: 0.14, minRoute: 90, banNear: 5, maxStep: 0.2, // no riding within banNear meters of steps and patios, or over a rise of maxStep in 2 m
       bike: [4.2, 5.8] as const, scooter: [3.2, 4.2] as const, bikeShare: 0.6 },
    lawn: { setupSec: 1.8, packSec: 2.4, arriveRange: 90, runMax: 5.5, leapSec: 0.5, leapHeight: 0.6, leapOdds: 0.35, holdSec: [1, 1.8] as const, minArea: 1500, range: 120, blanketArea: 600, chairArea: 1500, sitSec: [60, 240] as const, court: 6, hitSec: 0.35, volleySec: 1.3, throwSec: 1.0,
      sports: [{ at: [-103, -73], games: ["volley", "throw"] }, { at: [150, 65], games: ["throw", "volley"] }] as readonly { at: readonly [number, number]; games: readonly ("volley" | "throw")[] }[], sportAt: 40 }, // Alumni Lawn and Curry Field
    accel: 2.5, decel: 6, // m/s2: students ease into their pace and brake at curbs (feet stay planted because the gait follows the eased speed)
    // Each student gets a random look (player/character.ts randomLook). Chances: a skin tone and natural hair color typical of the heritage, a woman one height step shorter.
    lookOdds: { heritageTone: 0.85, naturalHair: 0.75, shorterWoman: 0.6 },
  },
  // Campus day (hours of the game clock). Classes end at :50 each hour from firstEnd to lastEnd and the halls empty for passMin minutes; after lawnFrom most classes are done.
  schedule: {
    firstEnd: 8, lastEnd: 15, endMinute: 50, passMin: 12, // class ends at 8:50 ... 15:50
    lunch: { at: 12, width: 1.3 }, dinner: { at: 18.5, width: 1.1 }, // meal peaks and half widths, hours
    lawnFrom: 15.9, lawnFull: 16.6, lawnFade: [19.5, 21] as const, // people drift onto the lawns after 4pm, and go in at dusk
    awake: [7, 22.5] as const, base: { night: 0.04, day: 0.3 }, // share of the crowd out at night and in an ordinary hour
    boost: { rush: 0.55, meal: 0.4, lawn: 0.3 }, // added to the share at a class change, at a meal and on the lawns
    doorRange: 85, mealBoostRange: 110, // meters: doors that can empty or fill, and how near a dining hall lifts the whole crowd
    spawnEvery: 0.25, rushEvery: 0.06, // seconds between arrivals, ordinary and at a class change
    doorShare: { base: 0.15, rush: 0.75, meal: 0.35 }, // chance a new student comes out of a door instead of walking in from out of sight
    enterReach: 0.9, fadeSec: 0.4, stuckSec: 3, // meters from the door point where they go inside, fade time, give-up time on a path (a walker who cannot move for this long goes inside, and nobody arrives within badSpot.radius of that spot again)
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
    snowRate: 0.004, meltRate: 0.003, depthGround: 0.2, depthRoof: 0.15, // snow cover per second while it falls and after, and how white the ground gets under full cover
    snow: { flakes: 3600, boxXZ: 24, boxY: 14, fall: 2.2, drift: 0.8, size: 0.07, alpha: 0.9, wander: 0.5, carSlow: 0.35, nearFade: [0.8, 3] as const },
    rain: { streaks: 1500, boxXZ: 24, boxY: 18, fall: 22, slant: 4, length: 0.9, width: 0.012, alpha: 0.35 },
  },
  // Frame loop (core/frameTime.ts). capFps: default frame cap, 0 uncapped (players pick 30, 60 or uncapped in settings). maxDt: longest
  // step in seconds. smoothRate: share of the way the step moves toward each frame's measured time. jumpFrac: a change bigger than
  // this share of the step is taken at once. paceSlackMs: a frame this early still counts as on time.
  screenshot: { key: "KeyI" }, // copies the view without the HUD to the clipboard
  frame: { capFps: 0, capChoices: [30, 60, 0] as const, idleFps: 5, maxDt: 0.1, smoothRate: 0.1, jumpFrac: 0.35, paceSlackMs: 1.5 },
  quality: {
    tiers: {
      mobile: { shadowMapMul: 0.5, cascades: 1, shadows: false, lodMul: 0.5, post: false, crowdMul: 0.4, scaling: 1.5 }, // phones: no shadow pass, no post-process
      low: { shadowMapMul: 0.5, cascades: 1, shadows: true, lodMul: 0.6, post: false, crowdMul: 0.5, scaling: 1.5 },
      medium: { shadowMapMul: 1, cascades: 2, shadows: true, lodMul: 0.85, post: true, crowdMul: 0.8, scaling: 1.15 },
      high: { shadowMapMul: 1, cascades: 2, shadows: true, lodMul: 1, post: true, crowdMul: 1, scaling: 1 },
    },
    // Auto resolution. The target is the frame cap (60 when uncapped). Below slowFrac of it for slowSec coarsens a step, above fastFrac
    // for fastSec refines one, never finer than the chosen resolution or coarser than maxLevel. Coarsening again within holdSec of
    // a refine means the machine cannot hold the finer level: stop refining until the settings change. If a coarser step did not
    // raise the frame rate by minGain (the machine is slow on the CPU, not on pixels), it is undone and no more are tried.
    adapt: { slowFrac: 0.85, fastFrac: 0.95, slowSec: 1, fastSec: 4, holdSec: 6, step: 0.25, maxLevel: 3, uncappedFps: 60, minGain: 0.05 },
    lowCores: 4, lowMemGb: 4, highCores: 8, highMemGb: 8, // below the low pair is low, at or above both high values is high
  },
  night: {
    nightFromDeg: 2, nightFullDeg: -8, // sun elevation where night starts and is complete
    starZenithLum: [0.02, 0.12] as const, // zenith luminance: stars full below the first, gone above the second
    starCell: 38, starDensity: 0.22, starBright: 1.6, starTwinkle: 2.5, starMinY: 0.03,
    moonSize: 0.9996, moonHalo: 24, moonHaloStrength: 0.22, moonColor: [0.85, 0.9, 1] as const,
    bloom: { threshold: 0.55, weight: 0.65 }, exposureBoost: 0.18,
    poolRadius: 6.5, poolLift: 0.06, poolAlpha: 0.65, poolColor: [1, 0.78, 0.4] as const,
  },
  foliage: {
    texSize: 64, texSeed: 7, texMin: 1, texMax: 1, uvScale: 5, // leaf speckle texture, tiles across each crown mesh uvScale times
    fadeNear: 0.9, fadeFar: 4.5, // meters from the camera for fully dithered and solid bark
    shrinkNear: 3, shrinkFar: 4.1, // center-of-screen clump distance in meters for invisible and full size
    shrinkEdgeStart: 0.55, shrinkEdgeFull: 0.88, // normalized screen distance from center, with 1 at the edge
    shrinkEdgeRadius: 0.32, // maximum projected radius for foliage kept by the edge fade
    staticLeafAlpha: 0.98, // reserved vertex marker above billboard radii and below the bark threshold
    proxyLeafAlpha: 0.985, // marker for the distant crown's leaf-shaped fringe
    windAmp: 0.02, windSpeed: 1.6, windStart: 0.4, windFull: 1.0, // sway as a fraction of tree height, rad/s, local height (0..1) where bending starts and peaks
    charShadeLow: 0.58, charShadeHigh: 1.12, // baked shade on people: facing back to facing front
    charShadeSide: 0.16, // extra on the +x side, taken from the other, so the two sides differ
  },
  // Hand-made circle colliders (meters). Trunk radius is a fraction of crown radius, clamped.
  colliders: { trunkFrac: 0.06, trunkMin: 0.15, trunkMax: 0.5, lampR: 0.15, benchR: 0.55, binR: 0.3, bollardR: 0.12, rackR: 0.45, personR: 0.3, personH: 1.8, benchH: 0.5 },
  // Grass tufts around the camera (src/world/grass.ts): grid cell and spacing in meters, kept fraction, cells loaded each way, instance cap, blade size.
  grass: { cell: 12, spacing: 0.75, keep: 0.8, seed: 9117, radiusCells: 4, max: 30000, pathMargin: 0.5, height: 0.095, width: 0.028, lean: 0.085, rootDepth: 0.012, cellsPerFrame: 2, frameBudgetMs: 4, fillRebuildMs: 150, dryAt: 0.56, dryTall: 0.12, bareGain: 3, tuftJitter: 0.035,
    // Tuft variants (blade count, spread radius, lean and height multipliers), each blade inside also has its own random angle, length, lean and width.
    variants: [{ blades: 5, spread: 0.22, lean: 0.8, height: 1 }, { blades: 8, spread: 0.34, lean: 1.2, height: 0.85 }, { blades: 4, spread: 0.15, lean: 1.5, height: 1.3 }, { blades: 6, spread: 0.28, lean: 1, height: 0.7 }] as const,
    profile: [[0.42, 0], [1, 0.55], [0.44, 1], [0, 0.8]] as const, bend: 0.9, // width and height multipliers from the root to the drooping tip
    dryEdge: { inset: 0.3, feather: 0.35, scale: 0.46, tint: 0.65 }, // clearance, outer fade width, and tuft width and tan tint at the dry edge
    flower: { chance: 1 / 150, minSize: 0.03, maxSize: 0.05, height: 0.045, max: 128, colors: [[1, 0.99, 0.88], [1, 0.81, 0.25]] as const },
    taperNear: 6, taperFar: 46, taperPow: 1.5, denseDist: 14, denseOffset: 0.5, refreshStep: 3, // density is full inside taperNear, falls to none at taperFar (curve power taperPow); inside denseDist every tuft gets a second bunch at denseOffset m; the field refreshes every refreshStep m of camera travel
    spotRadius: 0.32, spotAlpha: 0.055, spotColor: [0.04, 0.05, 0.02] as const, // faint dark spot under each tuft
    rootShade: 0.97, tipShades: [0.89, 1.08, 1.23] as const, // shade multipliers on the local lawn color
    brownScale: 14, brownAt: 0.45, brownSoft: 0.25, // shared lawn wear patches
    dryColors: [[0.66, 0.62, 0.37], [0.61, 0.58, 0.35], [0.70, 0.65, 0.41]] as const },
  fog: { start: 160, end: 420 }, // ends inside the streamed radius (3 chunks, 384 m) so the world edge never shows
  modes: { checkpointRadiusM: 8, targetsHintM: 400 },
  snow: { throwKey: "KeyF", pickupPitchDeg: 80, lookDownPitchDeg: -89, pickupReach: 2, pickupFloorTolerance: 0.3, pickupSnowMin: 0.15, projectileGravity: 9.81, projectileStepSec: 1 / 60, playerHitRadius: 0.37, seatedHitScale: 0.65, playerHitCenters: [0.37, 0.86, 1.35] as const, projectileSegments: 6, durationSec: 60, npcCount: 12, npcSpeed: 1.4, npcTurn: 1.2, npcHitRadius: 0.9, stunSec: 1.5, ringMin: 12, ringMax: 45, leash: 70, ballSpeed: 18, ballGravity: 9, ballRadius: 0.12, cooldownSec: 0.35, maxBalls: 12, ballLifeSec: 4 },
  scooter: { maxSpeed: 8, reverse: 2, accel: 3.5, stallMin: 1.5, brake: 10, curbBump: 0.15, turnRate: 1.9, hopHeight: 0.5, drag: 1.5 },
  bike: { maxSpeed: 10, reverse: 2, accel: 3.5, stallMin: 1.5, brake: 8, turnRate: 1.5, hopHeight: 0.3, drag: 1 },
  // Parked rides, meters east and north of the spawn point. Press E nearby to mount, E again to hop off.
  rides: { mountRange: 2, verticalReach: 2.2, callDistance: 1.6, dismountSide: 1.2, rackOffset: 0.8, steerAngle: 0.45, leanAngle: 0.2, steerRate: 8, clearR: 0.3, kissamEvery: 3, cullDist: 80, cullEverySec: 0.25, racks: [
    { kind: "scooter", dx: 6, dz: 0 }, { kind: "scooter", dx: 7.2, dz: 0 }, { kind: "scooter", dx: 8.4, dz: 0 },
    { kind: "bike", dx: -6, dz: 0 }, { kind: "bike", dx: -7.2, dz: 0 }, { kind: "bike", dx: -8.4, dz: 0 },
  ] as ReadonlyArray<{ kind: "scooter" | "bike"; dx: number; dz: number }> },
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
    lowSpeed: 1.5, accelFilter: 8, // below lowSpeed m/s the car rolls without slip; accelFilter 1/s smooths the load shift
    scrapeLoss: 0.15, hitYawKeep: 0.3, // a wall hit keeps the motion along the wall less this share, and this share of the spin
    skidFrom: 0.8, skidMinSpeed: 3, // marks start at skidFrom times peakSlip, full strength by skidMinSpeed m/s
    bodyRollPerAcc: 0.0045, maxBodyRoll: 0.07, bodyPitchPerAcc: 0.003, maxBodyPitch: 0.05, // rad per m/s^2 of smoothed acceleration, capped
    chaseDriftShare: 0.55, chaseTurnAhead: 0.14, chaseShakeFrom: 30, chaseShakeAmp: 0.035, chaseShakePerSpeed: 0.003, // car chase camera v2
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
      width: { scooter: 0.07, bike: 0.1, car: 0.22 },
    },
    splash: {
      minRain: 0.25, minSpeed: 1.5, fullSpeed: 12, max: 260, lifeSec: [0.3, 0.55] as const, size: [0.07, 0.15] as const,
      back: [1, 4] as const, up: [1.2, 2.8] as const, spread: 1.1, gravity: 9.8, height: 0.04, alpha: 0.8, color: [0.82, 0.92, 1] as const,
      rate: { scooter: 26, bike: 38, car: 46 },
    },
  },
  // Round speedometer while driving a car (src/ui/speedometer.ts). mph per m/s. The needle reads 0 to maxMph, ticks every minorMph
  // and numbers every labelMph; the outer rpm ring runs to maxRpm, red past carPhysics.shiftUpRpm. The scale starts at startDeg
  // (SVG degrees, clockwise from +x) and sweeps sweepDeg; ringR and tickR are radii in a 200 unit dial.
  speedo: { mph: 2.23694, maxMph: 100, minorMph: 5, labelMph: 20, maxRpm: 7000, startDeg: 150, sweepDeg: 240, ringR: 88, tickR: 78 },
  car: { maxSpeed: 40.23, accel: 3.5, brake: 14, turnRate: 1.3, hopHeight: 0, stallMin: 2, drag: 2, reverse: 5, radius: 1.1, camDistance: 7.5, seated: true },
  // Cars cruising roads at least minRoadWidth wide. Distances are meters from the player unless noted.
  traffic: {
    count: 16, seed: 777, minRoadWidth: 6, spotSpacing: 12, range: 140, recycleRange: 170, spawnMin: 60, warmSec: 2, spawnAttempts: 40, gap: 12,
    speed: 7, accel: 3, brake: 12, brakeReach: 8, laneHalf: 1.6, patienceSec: 6, easeRate: 6,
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
    },
    kinds: ["sedan", "hatch", "suv", "sedan", "pickup", "hatch", "van", "suv"] as const,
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
  // Junctions of roads at least minWidth wide. Both crossing roads at signalWidth or more get lights, others stop signs.
  // Multiplayer: the game joins the shared lobby. npcBase: share of the normal crowd kept in a room, and npcStep: each other player takes this much more off, down to npcMin. dayMinutes: a game day in a room lasts this many real minutes (solo it is time.dayLengthMinutes). url is the relay server; ?mp=ws://localhost:8788/ws points the game at a local one.
  emotes: {
    key: "KeyG", deadZonePx: 18, cursorLimitPx: 110, easeSec: 0.18,
    wheel: { inner: 78, outer: 160, margin: 6, gap: 0.035 }, // ring radii in the drawing's own units; the middle stays see-through
    duration: { wave: 2, clap: 2.4, cheer: 2, dance: 4, point: 2.5, laugh: 3.2, crawl: 8, sixSeven: 3.5 },
    wave: { arm: 2.5, elbow: 0.6, swing: 0.35, out: 0.25, rate: 14 },
    clap: { arm: 1.25, elbow: 1.15, open: 0.45, close: -0.18, rate: 16 },
    cheer: { arm: 2.7, swing: 0.35, elbow: 0.45, out: 0.3, rate: 10 },
    dance: { arm: 1.25, swing: 0.85, elbow: 1.15, out: 0.35, twist: 0.35, hip: 0.12, drop: 0.07, knee: 0.28, rate: 9 },
    point: { arm: 1.57, jab: 0.08, elbow: 0.05, lean: 0.08, rate: 7 },
    laugh: { arm: 0.4, elbow: 1.55, in: -0.12, lean: -0.12, rock: 0.2, nod: -0.3, bounce: 0.04, knee: 0.18, rate: 15, rockRate: 3.2 },
    // All fours: thighs upright on the knees, the back tipped pitch radians forward, hands planted under the shoulders.
    crawl: { pitch: 1.3, drop: -0.36, shiftZ: -0.22, knee: 1.57, elbow: 0.08, nod: -1.05, step: 0.16, rate: 4, ease: 0.5 },
    // 6-7: forearms out, one hand going up as the other comes down.
    sixSeven: { arm: 0.35, swing: 0.28, elbow: 1.5, bend: 0.5, out: 0.14, rate: 10 },
  },
  furniture: { reach: 1.15, floorTolerance: 0.35, occupiedRadius: 0.36, seatedTagLift: 0.65, seatedEyeLift: 0.61, benchSlot: 0.48, streetBenchHeight: 0.48, crowdBenchHeight: 0.42, lawnChairHeight: 0.28, chairHeight: 0.47, loungeHeight: 0.44, alumniBenchHeight: 0.51, boothSeatSpacing: 0.8, tubChair: { height: 0.46, radius: 0.31, rim: 0.09, back: 0.32 }, kissamBenchHeight: 0.46, ebiDiningHeight: 0.49, ebiLoungeHeight: 0.46, outdoorSeatHeight: 0.45, outdoorSeatSpacing: 0.7, sightHeight: 1.05 },
  net: { url: "wss://vandy-multiplayer.do-relay-experiment.workers.dev/ws", sendHz: 5, minSendHz: 3, playersPerRateStep: 10, delayMs: 250, lobby: "lobby", dayMinutes: 96, statusPollSec: 15, npcBase: 0.3, npcStep: 0.03, npcMin: 0.1, retrySec: 2, tagHeight: 0.35, squirrelTagLift: 1.6, tagFadeStart: 15, tagFadeEnd: 40, tagWidth: 1.6, tagFont: 96, teleportM: 30 },
  junctions: { minWidth: 6, minAngle: 0.6, merge: 22, setback: 2, armMin: 6, signalWidth: 9, nose: 2.2, greenSec: 10, yellowSec: 3, clearSec: 2, stopSec: 1.5, brakeReach: 4 },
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
    // Third person feel (src/player/cameraRig.ts). The point the camera orbits trails the head: a steady mover is speed / rate m
    // behind, rateAcross 1/s sideways and rateUp 1/s up and down (lower, so a swing visibly drops and rises on screen), never more
    // than maxLag m. A jump over cutMin + cutSpeed * dt m is a cut and snaps. shoulder m to the right (shoulderAim while zoomed in),
    // full from shoulderFullDist m of camera distance, eased at shoulderRate 1/s. Walls pull the camera straight in and it eases back
    // out at wallOutRate 1/s.
    rig: { rateAcross: 14, rateUp: 8, maxLag: 2.5, cutMin: 4, cutSpeed: 150, shoulder: 0.55, shoulderAim: 0.75, shoulderFullDist: 4, shoulderRate: 8, wallOutRate: 4,
      shoulderKey: "KeyU", recenterDelay: 0.65, recenterMinSpeed: 1.5, recenterRate: 2.8 },
    spy: { mag: 4, min: 2, max: 12, sec: 0.18, wheel: 0.0015 }, zoom: { min: 0.35, max: 2.5, speed: 0.0012, smooth: 10 }, distance: { indoor: 1.8, student: 3.8, squirrel: 1.8, scooter: 4.5, drone: 6.0 }, pitchMinDeg: -60, pitchMaxDeg: 70, fovThirdDeg: 62, fovFirstDeg: 80, blendSec: 0.2, sensitivity: 0.0025 ,
    // Speed field of view: wider with speed, the camera easing in a little as it widens (a gentle dolly zoom). See src/player/speedFov.ts.
    // Sprint (8.25 m/s) adds about 7 degrees, a bike about 10, a car at full speed about 22. squirrelMul: a squirrel's run counts this many times over.
    speedFov: { startSpeed: 3, scale: 14, maxDeg: 24, maxTotalDeg: 100, dolly: 0.4, sampleTau: 0.12, riseSec: 0.45, fallSec: 0.8, teleportSpeed: 150, verticalShare: 0.5, squirrelMul: 1.5, firstPersonGain: 0.6 },
    // Swing and dive camera (src/player/speedFov.ts): extra FOV by state, release kick, subtle roll toward the anchor, pull back, look-ahead and speed lines.
    swingCam: {
      swingMaxDeg: 18, swingStartSpeed: 10, swingFullSpeed: 40,
      sprintMaxDeg: 14, // on foot with Shift held: the view widens to this many extra degrees as speed climbs from a run to a full sprint
      diveMaxDeg: 22, diveStartSpeed: 12, diveFullSpeed: 45,
      releaseKickDeg: 6, releaseSec: 0.4,
      rollMaxDeg: 4, rollRate: 8, pullBackM: 1.4, lookAheadM: 0.7, lookAheadRate: 6, diveLiftM: 0.45,
      speedLinesStart: 28, speedLinesFull: 45, speedLinesAlpha: 0.35,
    } },
  time: { dayLengthMinutes: 24, startHour: 10.5 },
  // Budgets from CLAUDE.md, drawn as bars on the F3 overlay.
  budgets: { drawCalls: 500, triangles: 2_000_000, textureMB: 512, fps: 60, floorFps: 30 },
  streaming: { loadRadiusChunks: 3, unloadRadiusChunks: 4, maxLoadsPerFrame: 2, opBudgetMs: 4, startupRenderTimeoutMs: 30000 },
  // Things crossing the sky now and then. Times are random seconds between passes, altitudes meters above the player, radius is how far out a pass starts.
  skyTraffic: {
    birds: { everySec: [30, 70], firstSec: [8, 20], count: [5, 9], alt: [150, 240], speed: 9, radius: 450, size: 3.5, flapHz: 2.4, spread: 14 },
    heli: { everySec: [150, 300], firstSec: [40, 90], alt: [130, 220], speed: 32, radius: 1000, scale: 12, rotorSpin: 45, soundGain: 0.3, audibleM: [150, 1100] as const, paint: { hull: [0.14, 0.2, 0.32], stripe: [0.88, 0.88, 0.86], belly: [0.1, 0.1, 0.12] } as const },
    plane: { everySec: [50, 110], firstSec: [20, 45], alt: [800, 1100], speed: 190, radius: 2400, scale: 70, trail: 900 },
    minElevDeg: -6, // helicopters and planes fly while the sun is above this, birds from ambient.minElevDeg
  },
  features: { soloModes: false, flight: !!import.meta.env?.DEV || (typeof location !== "undefined" && ["localhost", "127.0.0.1"].includes(location.hostname)) }, // flight (double tap Space) is for dev and localhost only; the drone and helicopter stay // speedrun (T), squirrel hunt (G) and snowballs (H): code kept, switched off for players for now
  audio: {
    slap: { sec: 0.12, cutoff: 1800, gain: 1.2 }, // The punch stays above what laptop speakers drop: a mid crack over a falling thump.
    thud: { sec: 0.22, cutoff: 900, gain: 1.6, from: 260, to: 70, crackHz: 2200, crackSec: 0.05, crackGain: 1.4 },
    birds: 0.4, wind: 0.3,
    nightWind: { gain: 0.16, cutoffHz: 320, fadeSec: 1.5 }, // pure breeze at night when birds are silent
    owl: { minGapSec: 6, maxGapSec: 15, hz: 400, gain: 0.12, cutoffHz: 900, panMax: 0.65 }, // synthesized owl hoots at night only
    step: { walkLen: 0.8, runLen: 1.3, runSpeed: 3.6, gain: 0.25, runGain: 0.4, hardEdge: 0.4 }, // meters per footfall, speed that counts as running, extra meters past a path's half width that still counts as paved
    rustle: { range: 16, gain: 0.6, minGapSec: 0.9, maxGapSec: 2.4 }, // meters from a trunk where leaves are heard, and the random pause between rustles
    air: { minSpeed: 8, fullSpeed: 34, gain: 0.6 }, // wind rush ramps in between these speeds while airborne or swinging
    thwip: { gain: 0.7 },
    honk: { sec: 0.4, hz: [392, 494] as const, gain: 0.35, range: 70 }, // two horn notes; heard up to range meters away
    crash: { sec: 0.55, cutoff: 1400, gain: 1.6, thumpFrom: 140, thumpTo: 35, clangHz: 850, clangGain: 0.9, minDrop: 6, fullDrop: 18 }, // minDrop: m/s lost in one frame that counts as a crash; fullDrop is the loudest
    tire: { minSkid: 0.25, fullSkid: 0.9, minSpeed: 2, fullSpeed: 12, gain: 0.22, baseHz: 680, spanHz: 380, q: 3.5 },
    engine: { gain: 0.09, baseHz: 28, spanHz: 75, cutoff: 320 },
    scrape: { sec: 0.16, gain: 0.55, hz: 1900, q: 2.5, cooldownSec: 0.14 },
  }, // per-layer gain, multiplied by the Volume setting
  ui: { discoverRadiusM: 15, discoverCheckSec: 0.25, toastSec: 4, fadeSec: 0.4,
    discoverBanner: { inSec: 0.8, holdSec: 2.6, outSec: 1.2 }, // a newly found place's name fades in at the top center, holds, then fades out
    sensitivityRange: [0.2, 3], volumeRange: [0, 1], fovRange: [60, 110], resolutionRange: [0.25, 1], resolutionDefault: 0.8,
    minimapPx: 160, minimapRadiusM: 90, mapZoomMax: 14, mapLabelZoom: 3.6, mapPxPerM: 1.6, placeNameM: 60, // HUD minimap size and view radius, full map resolution, how close counts as "at" a place
    // HUD minimap: size multiplier (the view grows with it, so meters per pixel do not change), corner radius as a share of the half size (1 is a circle, 0 a square), zoom limits and the factor per key press (1 shows the base radius)
    minimapScale: 1.3, minimapCorner: 0.2, minimapZoom: { min: 0.5, max: 3, step: 1.25 },
    // Full map (M): start zoom as a multiple of the whole-map fit, reticle snap reach in screen pixels (capped in meters, pinned landmarks reach farther),
    // arrow key pan speed, ease speed per second, zoom per +/- press and per wheel pixel, seconds idle before the view settles on a locked place, scale bar target width, fraction of the window the whole map fills at the smallest zoom
    map: { maxDpr: 1.5, startZoom: 2.2, snapPx: 34, snapMaxM: 70, landmarkSnapMul: 1.6, panPxPerSec: 650, easePerSec: 9, zoomKeyStep: 1.35, wheelSens: 0.002, lockIdleSec: 0.35, scaleBarPx: 130, fitMargin: 0.92 },
    // Waypoint: arrival radius, beacon size (it widens with distance by beaconFarWidth meters per meter, so it stays a visible bar from far away) and color, height of the distance label above the ground, edge arrow inset from the screen edge (more at the bottom, to clear the hotbar), how far outside an entrance the target sits
    waypoint: { reachM: 6, beaconHeightM: 700, beaconRadiusM: 1.4, beaconFarWidth: 0.012, beaconColor: [1, 0.78, 0.2] as const, labelHeightM: 7, edgeMarginPx: 56, edgeBottomPx: 130, entranceOffsetM: 3 },
    menuTour: { dwellSec: 12, sweepDeg: 55, holdSec: 1.4, fadeSec: 1.6, fovDeg: 62, radiusMul: 1.5, heightMul: 1.7, lookHeightMul: 0.5, minClearanceM: 8 }, // title screen camera: seconds per building, orbit sweep, seconds the old frame is held after a jump, seconds it cross fades into the new view; radiusMul and heightMul pull every stop's orbit out and up to show more campus, lookHeightMul lowers the aim point (a steeper look down means less haze and more ground), minClearanceM keeps the lens above the terrain
    // Waypoint route (the golden GPS line): which ways it may follow and their cost multipliers (1 or more, so a straight line is never beaten), gaps up to joinM meters between ways are bridged, the start and goal snap to a way within snapM, it re-routes when the player is more than offRouteM off the line but no more often than minRerouteSec, the line is redrawn only after the player moved trimStepM, and its look: minimap width in px, outline extra px, full map width in meters (clamped to min and max px), colors
    route: { kinds: { road: 1.15, sidewalk: 1, steps: 1.3 } as Record<string, number>, joinM: 4, snapM: 80, offRouteM: 18, minRerouteSec: 2.5, trimStepM: 0.4, miniPx: 3, outlinePx: 1.6, fullWidthM: 3.5, fullMinPx: 3, fullMaxPx: 9, color: "#ffc933", outline: "#5a3d00", dotM: 6 },
    settingsPanelPx: 520,
    swingTip: { fadeInSec: 0.6, holdSec: 6, fadeOutSec: 1.2, topPx: 140 }, // first-time web swing note: fade in, stay, fade out, distance from the top of the screen (px)
    touch: { deadZone: 0.25, sprintAt: 0.92, lookScale: 1.4 } }, // phone controls: stick dead zone, stick fraction that sprints, drag pixels to mouse pixels
  paths: {
    // Default widths in meters by highway tag, used when OSM has no width tag.
    widths: { motorway: 12, trunk: 10, primary: 9, secondary: 8, tertiary: 7, residential: 6, unclassified: 6, living_street: 5, service: 3.5, pedestrian: 4, footway: 2, path: 1.5, cycleway: 2, track: 3, steps: 2 } as Record<string, number>,
    defaultRoadWidth: 6,
    defaultPathWidth: 1.5,
    laneWidth: 3.2, // used when OSM gives lanes but no width
    // Heights above the base ground, meters. Ordered so layers never z-fight.
    heights: { lawn: 0.01, plaza: 0.014, road: 0.02, sidewalk: 0.03, steps: 0.035, curb: 0.06 }, // nearly flush with the graded ground so feet and lamp bases do not sink; the polygon offset below keeps the layers apart
    zOffsetUnits: 12, // polygon offset that keeps the thin pavement layers over the terrain
    tierLift: 0.008, // vertical lift (m) per path tier so merged layers stack without z-fighting
    maxSegment: 2, // path segments are split to this length (m) so the ribbon follows the terrain grid
    curbWidth: 0.25,
    maxMitre: 3, // mitre length cap as a multiple of half width, then the join is bevelled
    colors: { lawn: [0.49, 0.66, 0.29], plaza: [0.8, 0.7, 0.52], road: [0.26, 0.27, 0.3], sidewalk: [0.86, 0.77, 0.6], steps: [0.7, 0.62, 0.48], curb: [0.9, 0.84, 0.72] } as Record<string, readonly [number, number, number]>,
  },
  terrain: {
    // Terraforming: ground is levelled across every path so grass meets the paving. Meters.
    pathGrade: { kinds: ["sidewalk", "road", "steps"], sampleStep: 1, shoulder: 4, edgeMargin: 0.6, smoothWindow: 12, straightLen: 60, maxDev: 1.5 },
    // Sunken courts leveled to world height y, in a building grid frame, later entries win. Stevenson library courtyard
    // is last and reaches one terrain cell past its glass so the bank hides under the plaza.
    cuts: [
      { grid: 5.5, u: [-359, -339], w: [179, 199], y: 1.55 }, { grid: 5.5, u: [-388, -363], w: [153.5, 180.5], y: 5.9 }, { grid: 5.5, u: [-388, -372], w: [180.5, 189], y: 5.9 }, { grid: 5.5, u: [-364, -339.5], w: [153.5, 159], y: 5.9 }, { grid: 5.5, u: [-337.4, -320.2], w: [153.5, 180.5], y: 5.9 }, { grid: 5.5, u: [-320.2, -305], w: [171.3, 180.5], y: 5.9 }, { grid: 5.5, u: [-364, -336], w: [157, 181], y: 1.7 }, { grid: 5.5, u: [-302.8, -299.4], w: [170, 186.5], y: 3.2 }, { grid: 5.5, u: [-299.6, -295.5], w: [172, 180.5], y: 3.2 }, { grid: 5.5, u: [-299.6, -295.5], w: [180.5, 186], y: 3.1 }, { grid: 5.5, u: [-299.6, -295.5], w: [186, 192], y: 2.6 }, { grid: 5.5, u: [-299.6, -295.5], w: [192, 197], y: 2 },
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
    ] as readonly { grid: number; u: readonly [number, number]; w: readonly [number, number]; y: number; y1?: number; paved?: true; polygon?: readonly (readonly [number, number])[]; ease?: number }[], pavedColor: [0.74, 0.71, 0.66], lodFarM: 170, manifest: "/world/terrain.json", color: [0.47, 0.64, 0.28], brown: [0.50, 0.61, 0.30], brownMix: 0.36, // warm lawn green and the softer worn patches it blends into
     buildingSkirt: 4 },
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
  hotbar: { carRoadM: 14, pollSec: 0.25, warnSec: 2.2, splitSec: 0.28, captionSec: 3.2 }, // captionSec: how long the mode name above the bar takes to fade out; warnSec: how long a refusal message floats above the bar; splitSec: the bar parting around the speedometer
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
  save: { key: "vandy-game-save-v1", intervalSec: 30 },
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
    doorHeight: 2.4, jamb: 0.12, carMargin: 0.15, depth: 1.7, slideSec: 0.5,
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
  // Interiors written as plan data (shared/interiors), drawn by src/world/planInterior.ts. Sizes in meters.
  planInterior: {
    windowTint: [0.56, 0.79, 1] as const, windowAlpha: 0.17,
    swingSeconds: 0.38, leafDepth: 0.05,
    glazedPanelWidth: 0.9, casing: 0.09, doubleDoor: 1.55, handle: 1, transom: 0.72,
    balusterPitch: 0.18, balusterWidth: 0.025, handrailDepth: 0.075,
    snapPx: 6, slab: 0.15, doorHeight: 2.3, windowSill: 0.9, windowHead: 2.4, halfWall: 1.1, rail: 1.05, railThickness: 0.08,
    landing: 1.5, riser: 0.18, elevatorWidth: 1.1,
    spawnStep: 1.2, // how far inside a door you appear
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
    cafe: { hatchSeconds: 0.85, serviceCeiling: 2.76, tableWidth: 1.26, chairCenter: 1.55, endClearance: 2.54, ceilingBoards: 25, pendants: [0.23, 0.51, 0.77] },
    banquetteSeat: 0.46,
    stairRiser: 0.17,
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
      { id: "B", height: 3.7, floor: "stoneTile", lights: [[-57.5, -20], [-57.5, -13], [-65, 0], [-57, -10], [-57, 10], [-57.5, 19], [-72, -3], [-72, 5]] },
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
    elevatorFadeSec: 0.3,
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
      { zone: "bistro", along: 0.8, y: 3.1, range: 12, intensity: 0.8 },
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
  // The /buildings status page (src/ui/buildingsPage.ts). Meters unless the name says pixels.
  buildingsPage: { fitPadM: 40, focusPadM: 70, zoomStep: 1.4, wheelStep: 1.2, tagRadiusPx: 9, tagFontPx: 10, tagMaxMPerPx: 1, tipOffsetPx: 12 },
  props: { nearRadius: 70, cosHalf: 0.4, refillSec: 0.25, treeLodFar: [45, 350, 384], treeBlobFar: 600, treeBlobSides: 11, benchLodFar: [60, 150] } // last far distances stay under streaming.loadRadiusChunks * 128 m so props never draw over unloaded ground,
} as const;

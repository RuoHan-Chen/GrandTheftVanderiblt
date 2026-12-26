import { CONFIG } from "../core/config";

const F = CONFIG.facade;
const FS = CONFIG.facadeStyles;
// wall: [trim, window style], colours are in CONFIG.facade.palette
const VARIETY = {
  var_house_white: ["white", "house"],
  var_house_blue: ["white", "house"],
  var_house_sage: ["white", "pair"],
  var_house_brick: ["white", "punched"],
  var_shop_cream: ["stone", "tri"],
  var_shop_charcoal: ["glass", "wide"],
  var_office_grey: ["glass", "ribbon"],
  var_mid_buff: ["stone", "tall"],
  var_mid_red: ["white", "sash"],
  var_garage: ["glass", "band"],
  var_storefront: ["stone", "shopfront"],
} as const;
export type WallKind = "brick_commons" | "stone_commons" | "brick_warren" | keyof typeof VARIETY | "brick_alumni_lawn_plain" | "brick_alumni_lawn" | "brick_student_center" | "brick_wilson" | "brick_wilson_windows" | "brick_red" | "brick_warm" | "brick_peabody" | "brick_peabody_plain" | "brick_rect" | "brick_alumni_wing" | "brick_alumni_core" | "brick_calhoun" | "brick_calhoun_plain" | "limestone_calhoun" | "brick_fgh" | "brick_fgh_tower" | "brick_fgh_ground" | "brick_college" | "brick_ebi" | "brick_rothschild" | "brick_mayfield" | "brick_red_dark" | "brick_buttrick" | "concrete" | "limestone" | "brick_stevenson" | "brick_stevenson_math" | "brick_stevenson_chem" | "concrete_stevenson_chem" | "brick_stevenson_top" | "brick_stevenson_strip" | "brick_stevenson_plain" | "concrete_stevenson_ground" | "concrete_mrb" | "stone_stevenson_stair" | "brick_paint_pink" | "brick_garage_paint" | "brick_garage_tan" | "siding_grey" | "siding_tan" | "siding_tan_black" | "siding_tan_grid" | "siding_tan_band" | "siding_red" | "stucco_salmon" | "greek_west_stone" | "greek_west_buff"
  | "greek_vandy_paint" | "brick_owen" | "brick_owen_slit" | "brick_owen_top" | "brick_owen_ribbon" | "brick_owen_hall" | "stone_owen" | "glass_owen" | "glass_owen_white" | "brick_owen_plain" | "stone_owen_plain" | "glass_owen_plain" | "brick_kirkland" | "brick_kirkland_top" | "stone_kirkland" | "brick_kirkland_plain" | "stone_kirkland_plain" | "brick_garland_plain" | "brick_garland_pavilion" | "brick_garland_hall" | "stone_garland"
  | "stone_scarritt" | "stone_archives"
  | "brick_house_orange" | "brick_house_salmon" | "brick_house_buff" | "brick_house_tan" | "brick_house_taupe" | "brick_house_cream" | "brick_house_red" | "brick_house_crimson" | "siding_house_grey" | "brick_house_brown" | "stone_house_brown" | "stone_house_pale" | "stone_house_cream" | "siding_house_white" | "siding_house_blue" | "siding_house_shingle"
  | "stone_law" | "stone_law_north" | "brick_law" | "brick_law_plain" | "brick_law_tower" | "stone_law_base"
  | "brick_divinity" | "brick_divinity_plain" | "brick_buttrick_plain" | "brick_divinity_aisle" | "brick_divinity_small" | "brick_benton_pierced"
  | "brick_benson" | "brick_benson_base" | "brick_benson_plain" | "brick_oldcentral"
  | "concrete_olin" | "concrete_olin_ribbon"
  | "stadium_charcoal" | "stadium_charcoal_plain" | "stadium_glass" | "stadium_frosted" | "stadium_tan" | "stadium_white"
  | "brick_library_plain" | "concrete_library_plain"
  | "brick_sac" | "brick_sac_ground" | "brick_sac_top" | "brick_sac_rotunda" | "brick_sac_loggia" | "brick_sac_plain" | "brick_sac_dark"
  | "brick_blair_plain" | "brick_ingram_buff" | "glass_ingram" | "glass_ingram_plain"
  | "brick_rec" | "brick_rec_group" | "brick_rec_ribbon" | "rec_fieldhouse" | "rec_glass"
  | "brick_branscomb" | "brick_branscomb_plain" | "breeze_branscomb" | "louver_branscomb"
  | "brick_mcgugin" | "brick_mcgugin_hall" | "brick_mcgugin_plain" | "glass_mcgugin"
  | "brick_nphc_buff" | "brick_nphc_brown"
  | "brick_cook_out" | "brick_schulman_plain" | "metal_schulman" | "brick_uclub_plain"
  | "brick_zerfoss"
  | "brick_mcn" | "brick_mcn_pair" | "brick_mcn_plain" | "glass_mcn"
  | "baker_tower" | "baker_lower" | "baker_top" | "baker_plain" | "baker_ground"
  | "cat_podium" | "cat_podium_plain" | "cat_tower" | "cat_glass" | "cat_plain"
  | "wesley_brick" | "wesley_cream_plain"
  | "aertson_base" | "aertson_brick" | "aertson_cream" | "aertson_slate" | "aertson_plain"
  | "grand_tan" | "grand_brown" | "grand_white" | "grand_plain" | "corner_blue"
  | "kimpton_greige" | "kimpton_glass" | "kimpton_white"
  | "we2525_stone" | "we2525_brick" | "we2525_retail" | "we2525_plain"
  | "homewood_brick" | "homewood_ashlar" | "brick_infinity"
  | "adelicia_podium" | "adelicia_glass" | "adelicia_plain"
  | keyof typeof FS.plantWalls | BroadwayWall
  | "sportsplex_brick" | "sportsplex_metal";
type BroadwayWall = Extract<keyof typeof CONFIG.facade.palette, `brick_bw_${string}` | `plain_bw_${string}`>; // opt-in: Lower Broadway | "sportsplex_metal";
export type TrimKind = "white" | "stone" | "glass" | "cream"; // cream: opt-in (Benson)
export type WindowStyle = "commons" | "casement" | "punched" | "gothic" | "arch" | "house" | "ribbon" | "rect" | "tall" | "sash" | "tri" | "trilight" | "triple" | "slot" | "bigArch" | "wilson" | "frame" | "frameStrip" | "frameTall" | "frameTop" | "pair" | "tiny" | "panel" | "quad" | "rect3" | "wide" | "grid" | "band" | "kirkPair" | "kirkTop" | "none" | "shopfront" | "owenTall" | "curtain" | "owenLow" | "owenSlit" | "owenRibbon" | "owenGrid" | "lawBay" | "lawGrid" | "lawTall" | "lawTower" | "pierced" | "divinitySmall" | "bensonArch" | "bensonLow" | "sacPair" | "sacLow" | "sacBand" | "sacTall" | "sacOpen" | "recGroup" | "recRibbon" | "recBay" | "recGrid" | "branscomb" | "breeze" | "louver" | "bakerWin" | "bakerSlot" | "bakerTop" | "catRibbon" | "catGlass" | "catPodium" | "aertsonShop" | "aertsonWin" | "aertsonMansard" | "grandWin" | "kimptonWin" | "kimptonGlass" | "we2525Win" | "we2525Shop" | "adeliciaWin" | "adeliciaGlass";
export interface FacadeKey { wall: WallKind; trim: TrimKind; style: WindowStyle }

const KEPT_BRICK_WALLS = new Set<WallKind>([
  "brick_paint_pink",
  "brick_garage_paint",
  "brick_garage_tan",
  "brick_cook_out", // tan and brown blend, not campus red
  "brick_uclub_plain", // tan and rose blend, not campus red
  "brick_nphc_buff",
  "brick_ingram_buff",
  "brick_infinity", // pale tan blend
  "brick_house_orange", "brick_house_salmon", "brick_house_buff", "brick_house_tan", "brick_house_taupe", "brick_house_cream", "brick_house_red", "brick_house_crimson", "brick_house_brown",
]);
const EXTRA_BRICK_WALLS = new Set<WallKind>([
  "var_house_brick",
  "cat_podium",
  "cat_podium_plain",
  "wesley_brick",
  "aertson_brick",
  "we2525_brick",
]);

const UNIFORM_BRICK_TONES = new Set([
  "brick",
  "alumniBrick",
  "brickDeep",
  "commonsBrick",
  "blairBrick",
  "divinityBrick",
  "buttrickBrick",
  "calhounBrick",
  "bensonBrick",
  "bensonBase",
  "oldCentralBrick",
  "libraryBrick",
  "sacBrick",
  "recBrick",
  "catBrick",
  "aertsonBrick",
  "we2525Brick",
  "stadiumBrick",
  "stripBrick",
  "garlandGableBrick",
  "garlandRedBrick",
]);

/** Red/brown campus brick slab, solid-wall, and gable tones that should receive the shared brick texture. */
export function isUniformBrickTone(tone?: string): boolean {
  return tone !== undefined && UNIFORM_BRICK_TONES.has(tone);
}

/** Red/brown campus brick walls unified onto the shared Kirkland running-bond brick texture. */
export function isUniformBrick(wall: WallKind): boolean {
  if (KEPT_BRICK_WALLS.has(wall) || wall.startsWith("brick_bw_")) return false;
  return wall.startsWith("brick_") || EXTRA_BRICK_WALLS.has(wall);
}

export function masonryTexture(wall: WallKind) {
  if (wall === "brick_warren") return CONFIG.warrenCourtyard.brick;
  if (wall === "greek_west_stone") return { size: F.texSize, width: 6, height: 5.5 };
  if (wall in F.scarrittStone) return F.scarrittStone;
  if (wall.startsWith("brick_house_") || wall === "brick_cook_out") return F.rothschildMasonry;
  if (wall === "brick_garland_pavilion" || wall === "brick_garland_hall" || wall === "stone_garland") return F.garlandMasonry;
  return wall === "brick_nphc_buff" || wall === "brick_nphc_brown" || wall === "brick_alumni_lawn_plain" || wall === "brick_student_center" || wall === "brick_wilson" || wall === "brick_rothschild" || wall === "brick_mayfield" || wall === "brick_peabody_plain" || wall === "brick_paint_pink" || wall === "brick_garage_paint" ? F.rothschildMasonry : undefined;
}

export function wallPalette(wall: WallKind) {
  if (isUniformBrick(wall)) return F.palette.brick_kirkland;
  return F.palette[wall === "brick_alumni_lawn_plain" ? "brick_alumni_lawn" : wall === "brick_student_center" ? "brick_warm" : wall === "brick_peabody_plain" ? "brick_peabody" : wall === "brick_wilson_windows" ? "brick_wilson" : wall];
}


/** Collapse the spec vocabulary into the few facade textures we draw. Family picks the window style; trim is normalised per style to keep the material count small. */
export function facadeKey(wall: string, trim: string, family?: string): FacadeKey {
  if (wall === "brick_warren") return { wall, trim: "stone", style: "none" };
  if (wall in VARIETY) { const w = wall as keyof typeof VARIETY; return { wall: w, trim: VARIETY[w][0], style: VARIETY[w][1] }; }
  if (wall === "brick_alumni_lawn") return { wall, trim: "white", style: "casement" };
  if (wall === "brick_wilson_windows") return { wall, trim: "stone", style: "wilson" };
  if (wall === "brick_alumni_lawn_plain" || wall === "brick_student_center" || wall === "brick_wilson" || wall === "brick_rothschild" || wall === "brick_mayfield" || wall === "brick_peabody_plain") return { wall, trim: "stone", style: "punched" };
  if (wall === "brick_paint_pink") return { wall, trim: "stone", style: "punched" }; // opt-in: Hillsboro Village painted pink brick, plain masonry, no windows
  if (wall === "brick_nphc_buff" || wall === "brick_nphc_brown") return { wall, trim: "stone", style: "none" };
  if (wall === "brick_garage_tan") return { wall, trim: "stone", style: "none" }; // opt-in: brick garage way/823263997 tan brick, no windows (openings are slabs)
  if (wall === "brick_garage_paint") return { wall, trim: "stone", style: "none" }; // opt-in: VA Medical Center Garage white painted brick north wall, no windows (openings are slabs)
  if (wall === "brick_commons" || wall === "stone_commons") return { wall, trim: "white", style: "commons" }; // opt-in: Ingram Commons houses, white six over six sashes with stone sills and keystones
  if (wall === "brick_peabody") return { wall, trim: "white", style: "sash" };
  const w: WallKind = wall === "brick_red_dark" || wall === "brick_buttrick" || wall === "brick_warm" || wall === "brick_rect" || wall === "brick_alumni_wing" || wall === "brick_alumni_core" || wall === "brick_calhoun" || wall === "brick_fgh" || wall === "brick_fgh_tower" || wall === "brick_fgh_ground" || wall === "brick_college" || wall === "brick_ebi" || wall === "brick_stevenson" || wall === "brick_stevenson_math" || wall === "brick_stevenson_chem" || wall === "concrete_stevenson_chem" || wall === "brick_stevenson_top" || wall === "concrete_stevenson_ground" || wall === "stone_stevenson_stair" || wall === "concrete" || wall === "limestone" ? wall : "brick_red";
  if (wall === "siding_grey") return { wall, trim: "white", style: "rect" }; // opt-in: West End strip dark grey lap siding with big black-framed windows
  if (wall === "siding_tan") return { wall, trim: "white", style: "punched" }; // opt-in: West End strip pale tan clapboard
  if (wall === "siding_tan_black") return { wall, trim: "glass", style: "rect" }; // opt-in: West End strip tan clapboard with big black-framed windows
  if (wall === "siding_tan_grid") return { wall, trim: "glass", style: "grid" }; // opt-in: West End strip tan siding, big black windows with a 3 x 4 pane grid
  if (wall === "siding_tan_band") return { wall, trim: "glass", style: "band" }; // opt-in: West End strip tan siding, one row of short black-framed windows above a high base
  if (/^(brick|stone|siding)_house_/.test(wall)) return { wall: wall as WallKind, trim: "stone", style: "none" }; // opt-in: small buildings and old houses (shared/houseKit.ts), fitted windows only
  if (wall === "siding_red") return { wall, trim: "white", style: "pair" }; // opt-in: West End strip red board siding with white-framed grouped windows
  if (wall === "greek_west_stone") return { wall, trim: "stone", style: "none" };
  if (wall === "greek_west_buff") return { wall, trim: "stone", style: "tall" }; // opt-in: Greek row west, buff brick with tall narrow dark windows
  if (wall === "stucco_salmon") return { wall, trim: "glass", style: "wide" }; // opt-in: West End strip salmon stucco, wide dark windows
  if (wall === "greek_vandy_paint") return { wall, trim: "white", style: "punched" }; // opt-in: greek-vandy light painted walls (KA, KD)
  // opt-in: Owen Management Hall, one-storey-tall tiles stacked in three volumes: larger dark windows low, narrow slits, a top ribbon
  if (wall === "brick_owen") return { wall, trim: "glass", style: "owenLow" };
  if (wall === "brick_owen_slit") return { wall, trim: "glass", style: "owenSlit" };
  if (wall === "brick_owen_top") return { wall, trim: "glass", style: "owenRibbon" };
  if (wall === "brick_owen_ribbon") return { wall, trim: "glass", style: "wide" }; // opt-in: Owen court arc, near-continuous ribbon windows
  if (wall === "brick_owen_hall") return { wall, trim: "stone", style: "arch" }; // opt-in: Owen Victorian hall, round-arched windows
  if (wall === "stone_owen") return { wall, trim: "glass", style: "owenTall" }; // opt-in: Owen 21st Ave wing, tall glazed bays between buff stone piers
  if (wall === "glass_owen") return { wall, trim: "glass", style: "curtain" }; // opt-in: Owen curtain walls, wall-to-wall glass on a mullion grid
  if (wall === "glass_owen_white") return { wall, trim: "white", style: "owenGrid" }; // opt-in: Owen court glass, turret, stair bay and links: one pane per bay, white mullions, three rows a storey
  if (wall === "brick_owen_plain" || wall === "stone_owen_plain" || wall === "glass_owen_plain") return { wall, trim: "stone", style: "none" }; // opt-in: Owen blank bays
  if (wall === "stone_scarritt" || wall === "stone_archives") return { wall, trim: "stone", style: "none" }; // opt-in: Scarritt campus sandstone ledges and the archives' limestone ashlar, no windows
  // opt-in: Law School zones (data/reference/law-school)
  if (wall === "stone_law") return { wall, trim: "white", style: "lawBay" }; // pale stone, two-storey glazed bays with grey spandrel panels (Owen side, east wall)
  if (wall === "stone_law_north") return { wall, trim: "glass", style: "lawGrid" }; // pale stone north strip, tall grid windows
  if (wall === "brick_law") return { wall, trim: "white", style: "lawTall" }; // red brick, tall triple windows with grey lower panels
  if (wall === "brick_law_tower") return { wall, trim: "stone", style: "lawTower" }; // north tower, single windows with stone sill and head
  if (wall === "brick_law_plain" || wall === "stone_law_base") return { wall, trim: "stone", style: "none" }; // blank brick bands, rough stone tower base
  if (wall === "concrete_mrb") return { wall, trim: "stone", style: "pair" }; // opt-in: MRB III, pale panels with rows of small paired windows
  // opt-in: Olin Hall raw concrete (blank, west face glass bands, low glazed base)
  if (wall === "concrete_olin") return { wall, trim: "stone", style: "none" };
  if (wall === "concrete_olin_ribbon") return { wall, trim: "glass", style: "quad" };
  if (wall === "stadium_charcoal") return { wall, trim: "glass", style: "ribbon" };
  if (wall === "stadium_charcoal_plain" || wall === "stadium_frosted" || wall === "stadium_tan") return { wall, trim: "stone", style: "none" };
  if (wall === "stadium_glass") return { wall, trim: "glass", style: "curtain" };
  if (wall === "stadium_white") return { wall, trim: "glass", style: "ribbon" };
  if (wall === "brick_kirkland_plain" || wall === "stone_kirkland_plain") return { wall, trim: "white", style: "none" }; // opt-in: Kirkland piers, tower and blank bays, no windows
  if (wall === "brick_calhoun_plain" || wall === "limestone_calhoun") return { wall, trim: "stone", style: "none" }; // opt-in: Calhoun Hall plain brick and warm limestone, fitted windows only
  if (wall === "brick_library_plain" || wall === "concrete_library_plain") return { wall, trim: "stone", style: "none" }; // opt-in: Central Library plain brick and concrete, fitted windows only
  // opt-in: E. Bronson Ingram Studio Art Center (data/reference/e-bronson-ingram-studio-art-center), dark-framed windows on orange-red brick
  if (wall === "brick_sac") return { wall, trim: "glass", style: "sacPair" }; // wings: two tall lights per bay split by a brick pier, cast-stone sill
  if (wall === "brick_sac_ground") return { wall, trim: "glass", style: "sacLow" }; // ground storey and gallery: short paired lights set high
  if (wall === "brick_sac_top") return { wall, trim: "glass", style: "sacBand" }; // long wing top storey: wide paired lights low in the storey, under the fitted fascia band
  if (wall === "brick_sac_rotunda") return { wall, trim: "glass", style: "sacTall" }; // rotunda: tall paired lights, one group per face
  if (wall === "brick_sac_loggia") return { wall, trim: "glass", style: "sacOpen" }; // rotunda loggia: deep dark openings between brick piers
  if (wall === "brick_sac_plain" || wall === "brick_sac_dark") return { wall, trim: "stone", style: "none" }; // blank brick: gable ends, parapet blocks, the darker link beside the rotunda
  if (wall === "brick_blair_plain" || wall === "brick_ingram_buff" || wall === "glass_ingram_plain") return { wall, trim: "stone", style: "none" }; // opt-in: Blair School and Ingram Center plain brick, fitted windows only
  // opt-in: Recreation and Wellness Center (data/reference/recreation-wellness-center)
  if (wall === "brick_rec") return { wall, trim: "stone", style: "none" }; // plain red brick: core, gym, parapets
  if (wall === "brick_rec_group") return { wall, trim: "white", style: "recGroup" }; // west wing: grouped four-light windows, pale frames, stone sill
  if (wall === "brick_rec_ribbon") return { wall, trim: "white", style: "recRibbon" }; // south block: one continuous ribbon high in the storey
  if (wall === "rec_fieldhouse") return { wall, trim: "glass", style: "recBay" }; // field house bay: brick base, pale panels, dark ribbon, fins at the bay edges
  if (wall === "rec_glass") return { wall, trim: "white", style: "recGrid" }; // blue-grey curtain glass on a pale mullion grid
  if (wall === "glass_ingram") return { wall, trim: "glass", style: "curtain" }; // opt-in: Ingram Center lobby curtain wall
  // opt-in: Branscomb Quad (shared/branscombKit.ts)
  if (wall === "brick_branscomb") return { wall, trim: "white", style: "branscomb" }; // dorm rooms: one white-framed window with a meeting rail and centre mullion per room, soldier brick head
  if (wall === "brick_branscomb_plain") return { wall, trim: "stone", style: "none" }; // stair towers, ends and blank brick, fitted windows only
  if (wall === "breeze_branscomb") return { wall, trim: "white", style: "breeze" }; // white pierced concrete block screen walls and lattice posts
  if (wall === "louver_branscomb") return { wall, trim: "stone", style: "louver" }; // rooftop plant enclosure, tan louvre panels
  // opt-in: McGugin Center (shared/fitMcGuginCenter.ts), orange-red brick with dark-framed windows
  if (wall === "brick_mcgugin") return { wall, trim: "glass", style: "divinitySmall" }; // south and east brick: small dark-framed punched windows
  if (wall === "brick_mcgugin_hall") return { wall, trim: "glass", style: "quad" }; // north hall upper storey: one wide four-light window per pilaster bay
  if (wall === "brick_mcgugin_plain") return { wall, trim: "stone", style: "none" }; // blank brick, fitted openings only
  // opt-in: Ben Schulman Center (shared/fitBenSchulmanCenterForJewishLife.ts), fitted openings only
  if (wall === "brick_uclub_plain") return { wall, trim: "stone", style: "none" }; // opt-in: University Club blended tan and rose brick, fitted windows
  if (wall === "brick_schulman_plain" || wall === "brick_cook_out") return { wall, trim: "stone", style: "none" }; // medium tan-brown brick
  if (wall === "metal_schulman") return { wall, trim: "stone", style: "none" }; // warm taupe standing-seam metal cladding
  // opt-in: Medical Center North (shared/fitMedicalCenterNorth.ts)
  if (wall === "brick_mcn") return { wall, trim: "white", style: "sash" }; // 1920s red brick, one white framed sash per bay with stone sill and head
  if (wall === "brick_mcn_pair") return { wall, trim: "white", style: "pair" }; // the same brick with paired white framed windows
  if (wall === "brick_mcn_plain") return { wall, trim: "stone", style: "none" }; // blank brick and fitted openings
  if (wall === "glass_mcn") return { wall, trim: "white", style: "owenGrid" }; // pale green curtain wall of the tower
  // opt-in Baker Building (white precast finned tower)
  if (wall === "baker_tower") return { wall, trim: "glass", style: "bakerWin" };
  if (wall === "baker_lower") return { wall, trim: "glass", style: "bakerSlot" };
  if (wall === "baker_top") return { wall, trim: "glass", style: "bakerTop" };
  if (wall === "baker_plain") return { wall, trim: "stone", style: "none" };
  if (wall === "baker_ground") return { wall, trim: "glass", style: "shopfront" };
  // opt-in Caterpillar Financial Center (red-brown brick podium, white precast + reflective sky-blue curtain-glass tower)
  if (wall === "cat_podium") return { wall, trim: "glass", style: "catPodium" };
  if (wall === "cat_podium_plain") return { wall, trim: "stone", style: "none" };
  if (wall === "cat_tower") return { wall, trim: "glass", style: "catRibbon" };
  if (wall === "cat_glass") return { wall, trim: "glass", style: "catGlass" };
  if (wall === "cat_plain") return { wall, trim: "stone", style: "none" };
  // opt-in Wesley Place Retail (red brick base, smooth cream walls)
  if (wall === "wesley_brick") return { wall, trim: "stone", style: "none" };
  if (wall === "wesley_cream_plain") return { wall, trim: "stone", style: "none" };
  // opt-in Aertson Midtown
  if (wall === "aertson_base") return { wall, trim: "glass", style: "aertsonShop" };
  if (wall === "aertson_brick" || wall === "aertson_cream") return { wall, trim: "glass", style: "aertsonWin" };
  if (wall === "aertson_slate") return { wall, trim: "white", style: "aertsonMansard" };
  if (wall === "aertson_plain") return { wall, trim: "stone", style: "none" };
  // opt-in Twenty & Grand Apartments and the blue corner storefront at 21st and Grand
  if (wall === "grand_tan" || wall === "grand_brown" || wall === "grand_white") return { wall, trim: "glass", style: "grandWin" };
  if (wall === "grand_plain" || wall === "corner_blue") return { wall, trim: "stone", style: "none" };
  // opt-in Kimpton Aertson Hotel
  if (wall === "kimpton_greige") return { wall, trim: "glass", style: "kimptonWin" };
  if (wall === "kimpton_glass") return { wall, trim: "glass", style: "kimptonGlass" };
  if (wall === "kimpton_white") return { wall, trim: "stone", style: "none" };
  // opt-in 2525 West End
  if (wall === "we2525_stone" || wall === "we2525_brick") return { wall, trim: "glass", style: "we2525Win" };
  if (wall === "we2525_retail") return { wall, trim: "glass", style: "we2525Shop" };
  if (wall === "we2525_plain") return { wall, trim: "stone", style: "none" };
  // opt-in Homewood Suites
  if (wall === "homewood_brick" || wall === "homewood_ashlar") return { wall, trim: "stone", style: "none" }; // openings are fitted
  if (wall === "brick_infinity") return { wall, trim: "stone", style: "none" }; // opt-in: Infinity apartments, openings are fitted
  // opt-in The Adelicia
  if (wall === "adelicia_podium") return { wall, trim: "glass", style: "adeliciaWin" };
  if (wall === "adelicia_glass") return { wall, trim: "glass", style: "adeliciaGlass" };
  if (wall === "adelicia_plain") return { wall, trim: "stone", style: "none" };
  if (/^(brick|plain)_bw_/.test(wall)) return { wall: wall as BroadwayWall, trim: "stone", style: "none" }; // opt-in: Lower Broadway fronts, every window is modeled
  if (wall in FS.plantWalls) return { wall: wall as keyof typeof FS.plantWalls, trim: "stone", style: "none" }; // opt-in: power plant cluster, no windows (openings are fitted)
  // opt-in Centennial Sportsplex
  if (wall === "sportsplex_brick" || wall === "sportsplex_metal") return { wall, trim: "stone", style: "none" };
  if (wall === "brick_zerfoss") return { wall, trim: "stone", style: "none" }; // opt-in: Zerfoss Health Center red brick, fitted openings only
  if (wall === "glass_mcgugin") return { wall, trim: "glass", style: "curtain" }; // entrance curtain wall, dark mullions on blue grey glass
  if (wall === "brick_stevenson_plain") return { wall, trim: "stone", style: "none" }; // opt-in: Stevenson Chemistry brick, windows are fitted
  if (wall === "brick_stevenson_strip") return { wall, trim: "stone", style: "frameStrip" }; // opt-in: Stevenson slab and Molecular Biology, thin concrete lines and a low window strip per storey
  if (wall === "brick_garland_plain") return { wall, trim: "stone", style: "none" }; // opt-in: Garland Hall addition brick pavilion, plain coursed brick, fitted slot windows only
  if (wall === "brick_garland_pavilion" || wall === "brick_garland_hall" || wall === "stone_garland") return { wall, trim: "stone", style: "none" }; // opt-in: Garland Hall Flemish bond bricks and cream ashlar base (src/world/garlandMasonry.ts)
  if (wall === "brick_divinity") return { wall, trim: "stone", style: "punched" }; // opt-in: Divinity School, dark brick with small pale-framed windows
  if (wall === "brick_buttrick_plain") return { wall, trim: "stone", style: "none" }; // opt-in: Buttrick Hall plain brick, warmer and lighter than Divinity (sunlit Street View)
  if (wall === "brick_divinity_plain") return { wall, trim: "stone", style: "none" }; // opt-in: Divinity School plain brick (tower, gable ends, blank bays)
  if (wall === "brick_divinity_small") return { wall, trim: "stone", style: "divinitySmall" }; // opt-in: Divinity School north range, smaller punched windows
  if (wall === "brick_divinity_aisle") return { wall, trim: "stone", style: "tall" }; // opt-in: Benton Chapel side aisles, tall narrow windows
  if (wall === "brick_benton_pierced") return { wall, trim: "stone", style: "pierced" }; // opt-in: Benton Chapel nave, pierced brick screen
  if (wall === "brick_benson") return { wall, trim: "cream", style: "bensonArch" }; // opt-in: Benson Science Hall, tall narrow round-headed windows in pale surrounds
  if (wall === "brick_benson_base") return { wall, trim: "cream", style: "bensonLow" }; // opt-in: Benson raised basement, short segmental windows
  if (wall === "brick_benson_plain") return { wall, trim: "cream", style: "none" }; // opt-in: Benson plain brick (west end wall, tower bay sides)
  if (wall === "brick_oldcentral") return { wall, trim: "white", style: "sash" }; // opt-in: Old Central, tall white-trimmed sash windows
  if (wall === "stone_kirkland") return { wall, trim: "white", style: "arch" }; // opt-in: Kirkland Hall rough grey stone ground storey
  if (wall === "brick_kirkland") return { wall, trim: "white", style: "kirkPair" }; // opt-in: Kirkland Hall, paired round-headed lights under white hoods
  if (wall === "brick_kirkland_top") return { wall, trim: "white", style: "kirkTop" }; // opt-in: Kirkland Hall top storey, small paired lights in a white frieze
  if (wall === "limestone_rect") return { wall: "limestone", trim: "stone", style: "trilight" }; // opt-in: Furman Hall rectangular mullioned windows on limestone
  let t: TrimKind = trim === "white_column" ? "white" : trim === "glass" ? "glass" : "stone";
  const fam = family ? FS.byFamily[family] : undefined;
  const style: WindowStyle = fam === "gothic" || fam === "arch" || fam === "house" || fam === "ribbon" ? fam : t === "glass" ? "ribbon" : "punched";
  if (w === "brick_fgh") return { wall: w, trim: "stone", style: "none" }; // Fitted windows on plain brick.
  if (w === "brick_fgh_ground") return { wall: w, trim: "white", style: "bigArch" }; // opt-in: Featheringill ground storey, one big round-headed window with white frame per bay
  if (w === "brick_fgh_tower") return { wall: w, trim: "stone", style: "slot" }; // opt-in: Featheringill tower, small windows three wide
  if (w === "brick_stevenson") return { wall: w, trim: "stone", style: "frame" }; // opt-in: Stevenson towers, exposed concrete frame, brick infill, ribbon windows
  if (w === "brick_stevenson_math") return { wall: w, trim: "stone", style: "frameTall" }; // opt-in: Stevenson Mathematics, concrete columns over brick with tall window bands
  if (w === "brick_stevenson_chem") return { wall: w, trim: "white", style: "pair" }; // opt-in: Stevenson chemistry block, brick with paired white-framed windows
  if (w === "concrete_stevenson_chem") return { wall: w, trim: "white", style: "ribbon" }; // opt-in: Stevenson chemistry north face, pale concrete with near-continuous window rows
  if (w === "brick_stevenson_top") return { wall: w, trim: "stone", style: "frameTop" }; // opt-in: Stevenson top storey, tall dark recessed openings in the frame
  if (w === "concrete_stevenson_ground") return { wall: w, trim: "white", style: "panel" }; // opt-in: Stevenson recessed ground storey, cream panels with dark glazing
  if (w === "stone_stevenson_stair") return { wall: w, trim: "stone", style: "tiny" }; // opt-in: Stevenson tan stair towers, one small window per floor
  if (w === "brick_college" || w === "brick_ebi") return { wall: w, trim: "stone", style: "punched" };
  if (w === "brick_buttrick") return { wall: w, trim: "stone", style: "tall" }; // opt-in: Buttrick Hall tall 1.2 x 2.6 m windows with stone sills
  if (w === "brick_calhoun") return { wall: w, trim: "stone", style: "tri" }; // opt-in: Calhoun Hall grouped tall windows, buff trim, no floor bands
  if (w === "brick_alumni_core") return { wall: w, trim: "white", style: "rect3" }; // opt-in: Alumni Hall cores and spine, rect windows with two mullions and a transom
  if (w === "brick_alumni_wing") return { wall: w, trim: "white", style: "quad" }; // opt-in: Alumni Hall wings, grouped four-light windows 2.4 m wide
  if (w === "brick_rect") return { wall: w, trim: "white", style: "rect" }; // opt-in: Alumni Hall rectangular 3 x 4 pane windows, cream stone surround
  if (style === "gothic" || style === "arch") t = "stone";
  else if (style === "house") t = "white";
  else if (style === "ribbon" && t === "white") t = "stone";
  return { wall: w, trim: t, style };
}
/** Punched keeps the original id so older ids stay stable. */
export const facadeId = (k: FacadeKey): string => `${k.wall}/${k.trim}${k.style === "punched" ? "" : "/" + k.style}`;

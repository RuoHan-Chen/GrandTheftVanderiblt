import { DynamicTexture, Scene, StandardMaterial, Texture, Color3 } from "@babylonjs/core";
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
export type WallKind = keyof typeof VARIETY | "brick_alumni_lawn_plain" | "brick_alumni_lawn" | "brick_student_center" | "brick_aepi" | "brick_theta" | "brick_mcs" | "brick_adpi_plain" | "brick_axo_plain" | "brick_pdt_plain" | "brick_wilson" | "brick_wilson_windows" | "brick_red" | "brick_warm" | "brick_village" | "siding_village" | "concrete_village_garage" | "brick_peabody" | "brick_peabody_plain" | "brick_rect" | "brick_lambda" | "brick_chiomega" | "brick_alumni_wing" | "brick_alumni_core" | "brick_calhoun" | "brick_calhoun_plain" | "limestone_calhoun" | "brick_fgh" | "brick_sigmanu" | "brick_tridelt" | "brick_nphc_buff" | "brick_nphc_dark" | "brick_fgh_tower" | "brick_fgh_ground" | "brick_college" | "brick_ebi" | "brick_rothschild" | "brick_mayfield" | "brick_red_dark" | "brick_buttrick" | "concrete" | "limestone" | "brick_stevenson" | "brick_stevenson_math" | "brick_stevenson_chem" | "concrete_stevenson_chem" | "brick_stevenson_top" | "concrete_stevenson_ground" | "concrete_mrb" | "stone_stevenson_stair" | "brick_paint_pink" | "siding_grey" | "siding_tan" | "siding_tan_black" | "siding_tan_grid" | "siding_tan_band" | "siding_red" | "stucco_salmon" | "greek_west_stone" | "greek_west_buff"
  | "greek_vandy_paint" | "greek_kd_paint" | "greek_ka_paint" | "brick_owen" | "brick_owen_slit" | "brick_owen_top" | "brick_owen_ribbon" | "brick_owen_hall" | "stone_owen" | "glass_owen" | "glass_owen_white" | "brick_owen_plain" | "stone_owen_plain" | "glass_owen_plain" | "brick_kirkland" | "brick_kirkland_top" | "stone_kirkland" | "brick_kirkland_plain" | "stone_kirkland_plain" | "brick_garland_plain"
  | "stone_law" | "stone_law_north" | "brick_law" | "brick_law_plain" | "brick_law_tower" | "stone_law_base"
  | "brick_divinity" | "brick_divinity_plain" | "brick_divinity_aisle" | "brick_divinity_small" | "brick_benton_pierced"
  | "brick_benson" | "brick_benson_base" | "brick_benson_plain" | "brick_oldcentral"
  | "concrete_olin" | "concrete_olin_ribbon"
  | "brick_esb" | "brick_esb_north" | "stone_esb_podium" | "concrete_esb_top" | "glass_esb" | "glass_esb_pavilion"
  | "stadium_charcoal" | "stadium_charcoal_plain" | "stadium_glass" | "stadium_frosted" | "stadium_tan" | "stadium_white"
  | "brick_library_plain" | "concrete_library_plain"
  | "brick_sac" | "brick_sac_ground" | "brick_sac_top" | "brick_sac_rotunda" | "brick_sac_loggia" | "brick_sac_plain" | "brick_sac_dark"
  | "brick_blair_plain" | "brick_ingram_buff" | "glass_ingram" | "glass_ingram_plain"
  | "brick_rec" | "brick_rec_group" | "brick_rec_ribbon" | "rec_fieldhouse" | "rec_glass";
export type TrimKind = "white" | "stone" | "glass" | "cream"; // cream: opt-in (Benson)
export type WindowStyle = "casement" | "punched" | "gothic" | "arch" | "house" | "ribbon" | "rect" | "tall" | "sash" | "tri" | "trilight" | "triple" | "slot" | "bigArch" | "wilson" | "frame" | "frameTall" | "frameTop" | "pair" | "tiny" | "panel" | "quad" | "rect3" | "wide" | "grid" | "band" | "kirkPair" | "kirkTop" | "none" | "shopfront" | "owenTall" | "curtain" | "owenLow" | "owenSlit" | "owenRibbon" | "owenGrid" | "lawBay" | "lawGrid" | "lawTall" | "lawTower" | "pierced" | "divinitySmall" | "bensonArch" | "bensonLow" | "sacPair" | "sacLow" | "sacBand" | "sacTall" | "sacOpen" | "recGroup" | "recRibbon" | "recBay" | "recGrid";
export interface FacadeKey { wall: WallKind; trim: TrimKind; style: WindowStyle }

export function masonryTexture(wall: WallKind) {
  return wall === "brick_alumni_lawn_plain" || wall === "brick_student_center" || wall === "brick_wilson" || wall === "brick_rothschild" || wall === "brick_mayfield" || wall === "brick_aepi" || wall === "brick_theta" || wall === "brick_mcs" || wall === "brick_peabody_plain" || wall === "brick_axo_plain" || wall === "brick_paint_pink" || wall === "brick_chiomega" || wall === "greek_west_buff" ? F.rothschildMasonry : undefined;
}

export function wallPalette(wall: WallKind) {
  return F.palette[wall === "brick_alumni_lawn_plain" ? "brick_alumni_lawn" : wall === "brick_student_center" ? "brick_warm" : wall === "brick_peabody_plain" ? "brick_peabody" : wall === "brick_wilson_windows" ? "brick_wilson" : wall];
}


/** Collapse the spec vocabulary into the few facade textures we draw. Family picks the window style; trim is normalised per style to keep the material count small. */
export function facadeKey(wall: string, trim: string, family?: string): FacadeKey {
  if (wall in VARIETY) { const w = wall as keyof typeof VARIETY; return { wall: w, trim: VARIETY[w][0], style: VARIETY[w][1] }; }
  if (wall === "brick_alumni_lawn") return { wall, trim: "white", style: "casement" };
  if (wall === "brick_wilson_windows") return { wall, trim: "stone", style: "wilson" };
  if (wall === "brick_alumni_lawn_plain" || wall === "brick_student_center" || wall === "brick_wilson" || wall === "brick_rothschild" || wall === "brick_mayfield" || wall === "brick_peabody_plain") return { wall, trim: "stone", style: "punched" };
  if (wall === "brick_paint_pink") return { wall, trim: "stone", style: "punched" }; // opt-in: Hillsboro Village painted pink brick, plain masonry, no windows
  if (wall === "brick_village") return { wall, trim: "white", style: "casement" }; // opt-in: Village at Vanderbilt, small white-trimmed upper windows
  if (wall === "brick_village_plain") return { wall: "brick_village", trim: "white", style: "none" }; // opt-in: Village clubhouse brick, openings are fitted explicitly
  if (wall === "siding_village") return { wall, trim: "white", style: "none" }; // opt-in: Village pale clapboard; openings are fitted explicitly
  if (wall === "concrete_village_garage") return { wall, trim: "stone", style: "none" }; // opt-in: Village garage concrete frame, fitted open deck bands
  if (wall === "brick_peabody") return { wall, trim: "white", style: "sash" };
  if (wall === "brick_aepi") return { wall: "brick_aepi", trim: "stone", style: "none" }; // opt-in: detailed red brick with fitted openings only
  if (wall === "brick_theta") return { wall: "brick_theta", trim: "white", style: "none" }; // opt-in: Kappa Alpha Theta buff brick, fitted openings only
  if (wall === "brick_mcs") return { wall: "brick_mcs", trim: "stone", style: "none" }; // opt-in: Multicultural Community Space brick, fitted openings only
  if (wall === "brick_adpi_plain") return { wall, trim: "white", style: "none" }; // opt-in: Alpha Delta Pi dark red brick with fitted openings only
  if (wall === "brick_axo_plain") return { wall, trim: "white", style: "none" }; // opt-in: Alpha Chi Omega red-brown brick with fitted openings only
  if (wall === "brick_pdt_plain") return { wall, trim: "white", style: "none" }; // opt-in: Phi Delta Theta red brick with fitted openings only
  const w: WallKind = wall === "brick_red_dark" || wall === "brick_buttrick" || wall === "brick_warm" || wall === "brick_rect" || wall === "brick_lambda" || wall === "brick_alumni_wing" || wall === "brick_alumni_core" || wall === "brick_calhoun" || wall === "brick_fgh" || wall === "brick_sigmanu" || wall === "brick_tridelt" || wall === "brick_nphc_buff" || wall === "brick_nphc_dark" || wall === "brick_fgh_tower" || wall === "brick_fgh_ground" || wall === "brick_college" || wall === "brick_ebi" || wall === "brick_stevenson" || wall === "brick_stevenson_math" || wall === "brick_stevenson_chem" || wall === "concrete_stevenson_chem" || wall === "brick_stevenson_top" || wall === "concrete_stevenson_ground" || wall === "stone_stevenson_stair" || wall === "concrete" || wall === "limestone" ? wall : "brick_red";
  if (wall === "siding_grey") return { wall, trim: "white", style: "rect" }; // opt-in: West End strip dark grey lap siding with big black-framed windows
  if (wall === "siding_tan") return { wall, trim: "white", style: "punched" }; // opt-in: West End strip pale tan clapboard
  if (wall === "siding_tan_black") return { wall, trim: "glass", style: "rect" }; // opt-in: West End strip tan clapboard with big black-framed windows
  if (wall === "siding_tan_grid") return { wall, trim: "glass", style: "grid" }; // opt-in: West End strip tan siding, big black windows with a 3 x 4 pane grid
  if (wall === "siding_tan_band") return { wall, trim: "glass", style: "band" }; // opt-in: West End strip tan siding, one row of short black-framed windows above a high base
  if (wall === "siding_red") return { wall, trim: "white", style: "pair" }; // opt-in: West End strip red board siding with white-framed grouped windows
  if (wall === "greek_west_stone") return { wall, trim: "white", style: "punched" }; // opt-in: Greek row west, pale grey stone with white-framed sash windows
  if (wall === "greek_west_buff") return { wall, trim: "stone", style: "tall" }; // opt-in: Greek row west, buff brick with tall narrow dark windows
  if (wall === "stucco_salmon") return { wall, trim: "glass", style: "wide" }; // opt-in: West End strip salmon stucco, wide dark windows
  if (wall === "greek_vandy_paint") return { wall, trim: "white", style: "punched" }; // opt-in: greek-vandy light painted walls (KA, KD)
  if (wall === "greek_vandy_paint_plain") return { wall: "greek_vandy_paint", trim: "white", style: "none" }; // opt-in: light painted walls with fitted openings only
  if (wall === "greek_kd_paint") return { wall, trim: "white", style: "none" }; // opt-in: Kappa Delta painted walls, fitted openings only
  if (wall === "greek_ka_paint") return { wall, trim: "white", style: "none" }; // opt-in: Kappa Alpha painted siding, fitted openings only
  if (wall === "brick_chiomega_plain") return { wall: "brick_chiomega", trim: "white", style: "none" }; // opt-in: Chi Omega warm white painted masonry with fitted openings only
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
  // opt-in: Science and Engineering Building zones (south brick, north brick, precast podium, cream top storey, curtain glass, Wond'ry band)
  if (wall === "brick_esb") return { wall, trim: "white", style: "rect" };
  if (wall === "brick_esb_north") return { wall, trim: "white", style: "tall" };
  if (wall === "stone_esb_podium") return { wall, trim: "stone", style: "slot" };
  if (wall === "concrete_esb_top") return { wall, trim: "stone", style: "none" };
  if (wall === "glass_esb") return { wall, trim: "glass", style: "curtain" };
  if (wall === "glass_esb_pavilion") return { wall, trim: "white", style: "owenGrid" };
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
  if (wall === "brick_garland_plain") return { wall, trim: "stone", style: "none" }; // opt-in: Garland Hall addition brick pavilion, plain coursed brick, fitted slot windows only
  if (wall === "brick_divinity") return { wall, trim: "stone", style: "punched" }; // opt-in: Divinity School, dark brick with small pale-framed windows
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
  if (w === "brick_fgh" || w === "brick_sigmanu" || w === "brick_tridelt" || w === "brick_nphc_buff" || w === "brick_nphc_dark") return { wall: w, trim: "stone", style: "none" }; // Fitted windows on plain brick.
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
  if (w === "brick_lambda") return { wall: w, trim: "white", style: "rect" }; // opt-in: Lambda Chi Alpha brick, same fitted rectangular window family
  if (style === "gothic" || style === "arch") t = "stone";
  else if (style === "house") t = "white";
  else if (style === "ribbon" && t === "white") t = "stone";
  return { wall: w, trim: t, style };
}
/** Punched keeps the original id so older ids stay stable. */
export const facadeId = (k: FacadeKey): string => `${k.wall}/${k.trim}${k.style === "punched" ? "" : "/" + k.style}`;

type C3 = readonly [number, number, number];
const css = (c: C3, k = 1): string => `rgb(${Math.round(Math.min(1, c[0] * k) * 255)},${Math.round(Math.min(1, c[1] * k) * 255)},${Math.round(Math.min(1, c[2] * k) * 255)})`;

// Deterministic jitter so textures are identical every load.
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/** Window rect inside one bay cell (cell = size of one bay by one floor in pixels). */
function windowRect(k: FacadeKey, cell: number): { modern: boolean; ww: number; wh: number; wx: number; wy: number } {
  const d = FS.window[k.style];
  const ww = (cell * d.w) / F.bayWidth, wh = (cell * d.h) / F.floorHeight;
  // Canvas y grows downward; the cell's floor line is at the bottom. Window bottom sits d.sill above it.
  return { modern: k.style === "ribbon", ww, wh, wx: (cell - ww) / 2, wy: cell - (cell * d.sill) / F.floorHeight - wh };
}

/** Window outline: pointed (two arcs), segmental arch, or plain rectangle. */
function winPath(ctx: CanvasRenderingContext2D, style: WindowStyle, x: number, y: number, w: number, h: number): void {
  ctx.beginPath();
  if (style === "gothic") {
    const rise = w * Math.sin(Math.PI / 3);
    ctx.moveTo(x, y + h); ctx.lineTo(x, y + rise);
    ctx.arc(x + w, y + rise, w, Math.PI, (4 * Math.PI) / 3);
    ctx.arc(x, y + rise, w, (5 * Math.PI) / 3, 2 * Math.PI);
    ctx.lineTo(x + w, y + h);
  } else if (style === "bigArch" || style === "bensonArch") { // semicircular head
    ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 2 * Math.PI); ctx.lineTo(x + w, y + h);
  } else if (style === "kirkPair" || style === "kirkTop") { // two pointed lights split by a pier
    const lw = w * (1 - FS.kirklandPier) / 2, rise = lw * Math.sin(Math.PI / 3);
    for (const lx of [x, x + w - lw]) {
      ctx.moveTo(lx, y + h); ctx.lineTo(lx, y + rise);
      ctx.arc(lx + lw, y + rise, lw, Math.PI, (4 * Math.PI) / 3); ctx.arc(lx, y + rise, lw, (5 * Math.PI) / 3, 2 * Math.PI);
      ctx.lineTo(lx + lw, y + h); ctx.closePath();
    }
  } else if (style === "arch" || style === "bensonLow") {
    const r = w * 0.28;
    ctx.moveTo(x, y + h); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x + w / 2, y - r, x + w, y + r); ctx.lineTo(x + w, y + h);
  } else ctx.rect(x, y, w, h);
  ctx.closePath();
}

export interface BayStyle {
  tint: number; // wall brightness multiplier
  blind: number; // 0 none, else fraction of the pane covered by a lowered blind
  curtain: boolean;
  dark: boolean; // unlit, deeper glass
  lit: boolean; // glows at night
  warm: number; // 0 amber .. 1 pale yellow, tints the night glow
}

/** Pure: the style of each bay cell of a tile (row-major, tileBays squared), same for the day and glow textures. */
export function bayStyles(seed: number, count = F.tileBays * F.tileBays): BayStyle[] {
  const r = rng(seed);
  return Array.from({ length: count }, () => {
    const blind = r() < 0.3 ? 0.35 + r() * 0.45 : 0, curtain = blind === 0 && r() < 0.3, dark = r() < 0.2;
    return { tint: 0.9 + r() * 0.2, blind, curtain, dark, lit: r() < F.litFraction, warm: r() };
  });
}

/** Night glow: black except the lit window panes, each with its own warm tint. */
function drawGlow(ctx: CanvasRenderingContext2D, k: FacadeKey, size: number, styles: BayStyle[]): void {
  const n = F.tileBays, cell = size / n;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, size, size);
  if (k.style === "none") return;
  if (k.style === "pierced") { // the chapel screen glows evenly, every opening lit
    ctx.fillStyle = "rgb(255,214,150)";
    for (const [x, y, w, h] of piercedHoles(size)) ctx.fillRect(x, y, w, h);
    return;
  }
  const { wx, wy, ww, wh } = windowRect(k, cell);
  styles.forEach((s, i) => {
    if (!s.lit) return;
    const ox = (i % n) * cell, oy = Math.floor(i / n) * cell;
    ctx.fillStyle = `rgb(255,${Math.round(185 + 45 * s.warm)},${Math.round(105 + 70 * s.warm)})`;
    if (k.style === "sacPair" || k.style === "sacLow" || k.style === "sacTall" || k.style === "sacBand") { // two lights, the brick pier stays dark
      for (const [x, w] of sacLights(ox + wx, ww)) ctx.fillRect(x, oy + wy, w, wh);
      return;
    }
    winPath(ctx, k.style, ox + wx, oy + wy, ww, wh);
    ctx.fill();
    if (s.blind > 0) { ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(ox + wx, oy + wy, ww, wh * s.blind); }
  });
}

function drawWall(ctx: CanvasRenderingContext2D, k: FacadeKey, size: number, r: () => number): void {
  const pal = wallPalette(k.wall), cell = size / F.tileBays;
  // Simple flat wall: one color, faint horizontal courses, no per-brick noise. The window cell tiles cleanly.
  ctx.fillStyle = css(pal.base);
  ctx.fillRect(0, 0, size, size);
  if (k.wall === "greek_west_stone" || k.wall === "stone_kirkland" || k.wall === "stone_kirkland_plain" || k.wall === "stone_owen" || k.wall === "stone_owen_plain" || k.wall === "stone_law_base") { // rough stone: big blocks of uneven shade between pale mortar
    const s = k.wall === "stone_law_base" ? F.lawStone : k.wall === "greek_west_stone" ? F.saeStone : F.kirklandStone, course = cell / s.courses, block = cell / s.blocks;
    ctx.fillStyle = css(pal.line);
    ctx.fillRect(0, 0, size, size);
    for (let row = 0; row < F.tileBays * s.courses; row++) for (let col = 0; col <= F.tileBays * s.blocks; col++) {
      ctx.fillStyle = css(pal.base, 1 + (r() - 0.5) * s.variation);
      ctx.fillRect((col - (row % 2) / 2) * block, row * course, block - s.joint, course - s.joint);
    }
    return;
  }
  if (k.wall === "brick_fgh" || k.wall === "brick_sigmanu" || k.wall === "brick_tridelt" || k.wall === "brick_nphc_buff" || k.wall === "brick_nphc_dark" || k.wall === "brick_alumni_lawn" || k.wall === "brick_wilson_windows" || k.wall === "brick_ebi" || (!F.flat && (k.wall === "brick_rect" || k.wall === "brick_lambda" || k.wall === "brick_alumni_wing" || k.wall === "brick_alumni_core" || k.wall === "brick_calhoun" || k.wall === "brick_calhoun_plain"))) {
    const masonry = k.wall === "brick_ebi" ? F.ebiMasonry : F.alumniMasonry;
    const course = cell / masonry.courses, brick = cell / masonry.bricksPerBay;
    const joint = Math.max(1, course * masonry.mortarSize);
    ctx.fillStyle = css(pal.base, masonry.mortarScale);
    for (let row = 0; row < F.tileBays * masonry.courses; row++) {
      const y = row * course;
      ctx.fillRect(0, y, size, joint);
      for (let x = row % 2 * brick / 2; x < size; x += brick) ctx.fillRect(x, y, joint, course);
    }
    return;
  }
  if (k.wall === "limestone_calhoun") { // opt-in: Calhoun Hall ground storey, smooth coursed ashlar in running bond with fine joints
    const s = F.calhounAshlar, course = cell / s.courses, block = cell / s.blocks;
    ctx.fillStyle = css(pal.line);
    ctx.fillRect(0, 0, size, size);
    for (let row = 0; row < F.tileBays * s.courses; row++) for (let col = 0; col <= F.tileBays * s.blocks; col++) {
      ctx.fillStyle = css(pal.base, 1 + (r() - 0.5) * s.variation);
      ctx.fillRect((col - (row % 2) / 2) * block, row * course, block - s.joint, course - s.joint);
    }
    return;
  }
  if (k.wall === "concrete_olin" || k.wall === "concrete_olin_ribbon") { // opt-in: Olin Hall precast panels, thin joints at each storey and every half bay
    const j = Math.max(1, cell * FS.olinJoint);
    ctx.fillStyle = css(pal.line);
    for (let i = 0; i < F.tileBays; i++) { ctx.fillRect(0, i * cell, size, j); ctx.fillRect(i * cell, 0, j, size); ctx.fillRect(i * cell + cell / 2, 0, j, size); }
    return;
  }
  ctx.fillStyle = css(pal.base, k.wall === "siding_village" ? F.villageSidingCourseShade : F.courseShade); // course lines a shade darker than the wall
  const courses = k.wall === "siding_village" ? F.villageSidingCourses : F.courses;
  const step = cell / courses;
  for (let y = 0; y < size; y += step) ctx.fillRect(0, y, size, Math.max(1, step * 0.12));
  void r;
}

function drawMasonry(ctx: CanvasRenderingContext2D, wall: WallKind): void {
  const m = F.rothschildMasonry, pal = wallPalette(wall);
  const random = rng(m.seed);
  const clinker = wall === "brick_mayfield" ? F.palette.brick_rect.base : wall === "brick_paint_pink" || wall === "brick_chiomega" || wall === "brick_theta" ? pal.base : m.clinker; // painted brick has no dark clinkers
  const width = m.size / m.columns, height = m.size / m.courses;
  ctx.fillStyle = css(pal.line);
  ctx.fillRect(0, 0, m.size, m.size);
  for (let row = 0; row < m.courses; row++) for (let col = 0; col < m.columns; col++) {
    const x = (col - row % 2 * 0.5) * width, y = row * height;
    const brick = random() < m.clinkerFraction ? clinker : pal.base;
    ctx.fillStyle = css(brick, 1 + (random() - 0.5) * (wall === "brick_chiomega" ? 0.018 : wall === "brick_theta" ? m.variation * 0.45 : m.variation));
    ctx.fillRect(x, y, width - m.joint, height - m.joint);
    if (x < 0) ctx.fillRect(x + m.size, y, width - m.joint, height - m.joint);
  }
}

/** Pure: the small openings of the pierced brick screen (Benton Chapel) in a tile of `size` pixels, as [x, y, w, h]. */
export function piercedHoles(size: number): [number, number, number, number][] {
  const p = FS.pierced, cell = size / F.tileBays;
  const w = (cell * p.w) / F.bayWidth, h = (cell * p.h) / F.floorHeight, out: [number, number, number, number][] = [];
  for (let by = 0; by < F.tileBays; by++) for (let bx = 0; bx < F.tileBays; bx++) {
    for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) {
      const cx = (bx + (c + 0.5) / p.cols) * cell, cy = (by + (r + 0.5) / p.rows) * cell;
      out.push([cx - w / 2, cy - h / 2, w, h]);
    }
  }
  return out;
}

/** Studio Art Center paired lights: [x, width] of the two lights in a pair of total width w starting at x, split by a brick pier. */
function sacLights(x: number, w: number): [number, number][] {
  const pier = w * FS.sac.pier, light = (w - pier) / 2;
  return [[x, light], [x + light + pier, light]];
}

/** Studio Art Center window bay (opt-in sac* styles): dark frames, dark glass, a cast-stone sill; drawn even in flat mode. */
function drawSacBay(ctx: CanvasRenderingContext2D, k: FacadeKey, ox: number, oy: number, cell: number, r: { wx: number; wy: number; ww: number; wh: number }): void {
  const S = FS.sac, fr = Math.max(2, cell * S.frame), frame = css(F.palette.trim.glass), glass = css(F.palette.glassCollege);
  const x = ox + r.wx, y = oy + r.wy;
  if (k.style === "sacOpen") { // deep loggia opening: shadowed void with a lighter soffit line at its head
    ctx.fillStyle = css(S.void);
    ctx.fillRect(x, y, r.ww, r.wh);
    ctx.fillStyle = css(F.palette.trim.stone);
    ctx.fillRect(x, y, r.ww, fr);
    return;
  }
  const lights = sacLights(x, r.ww);
  for (const [lx, lw] of lights) {
    ctx.fillStyle = frame;
    ctx.fillRect(lx - fr, y - fr, lw + 2 * fr, r.wh + 2 * fr);
    ctx.fillStyle = glass;
    ctx.fillRect(lx, y, lw, r.wh);
    ctx.fillStyle = frame; // mullions and a transom
    ctx.fillRect(lx + lw / 2 - fr / 2, y, fr, r.wh);
    if (k.style !== "sacLow") ctx.fillRect(lx, y + r.wh * S.transom - fr / 2, lw, fr);
  }
  ctx.fillStyle = css(F.palette.trim.stone); // one cast-stone sill under the group
  ctx.fillRect(x - fr * 1.5, y + r.wh + fr, r.ww + fr * 3, fr * 1.6);
}

/** Recreation Center cell (opt-in rec* styles), drawn even in flat mode. Cell spans one bay by one storey. */
function drawRecCell(ctx: CanvasRenderingContext2D, k: FacadeKey, ox: number, oy: number, cell: number, r: { wx: number; wy: number; ww: number; wh: number }): void {
  const R = FS.rec, fr = Math.max(2, cell * R.frame), x = ox + r.wx, y = oy + r.wy;
  const mullions = (n: number, color: string) => { ctx.fillStyle = color; for (let i = 1; i < n; i++) ctx.fillRect(x + (r.ww * i) / n - fr / 2, y, fr, r.wh); };
  if (k.style === "recGrid") { // whole cell glass, pale bars on the cell edges and the pane lines
    ctx.fillStyle = css(R.glass); ctx.fillRect(ox, oy, cell, cell);
    ctx.fillStyle = css(R.mullion);
    for (let i = 0; i < R.gridCols; i++) ctx.fillRect(ox + (cell * i) / R.gridCols, oy, fr * 1.5, cell);
    for (let j = 0; j < R.gridRows; j++) ctx.fillRect(ox, oy + (cell * j) / R.gridRows, cell, fr * 1.5);
    return;
  }
  if (k.style === "recBay") { // pale panel (wall base), brick ground storey with darker piers, fins up both bay edges, dark ribbon
    const top = oy + cell * R.brickTop, pier = cell * R.pierW, fin = cell * R.finW;
    ctx.fillStyle = css(R.brick); ctx.fillRect(ox, top, cell, oy + cell - top);
    ctx.fillStyle = css(R.brick, F.courseShade);
    for (let c = top; c < oy + cell; c += cell / 40) ctx.fillRect(ox, c, cell, 1);
    ctx.fillStyle = css(R.pier); ctx.fillRect(ox, top, pier, oy + cell - top); ctx.fillRect(ox + cell - pier, top, pier, oy + cell - top);
    ctx.fillStyle = css(R.glass); ctx.fillRect(x, y, r.ww, r.wh);
    mullions(R.bayLights, css(R.mullion));
    ctx.fillStyle = css(R.fin); ctx.fillRect(ox, oy, fin, top - oy); ctx.fillRect(ox + cell - fin, oy, fin, top - oy);
    return;
  }
  ctx.fillStyle = css(F.palette.trim.white); // pale frame round the group or the ribbon
  ctx.fillRect(x - fr, y - fr, r.ww + 2 * fr, r.wh + 2 * fr);
  ctx.fillStyle = css(R.glass); ctx.fillRect(x, y, r.ww, r.wh);
  if (k.style === "recRibbon") { mullions(R.ribbonLights, css(F.palette.trim.white)); return; }
  mullions(R.groupLights, css(F.palette.trim.white));
  ctx.fillRect(x, y + r.wh * R.groupTransom - fr / 2, r.ww, fr);
  ctx.fillStyle = css(F.palette.trim.stone); // cast-stone sill under the group
  ctx.fillRect(x - fr * 2, y + r.wh + fr, r.ww + fr * 4, fr * 2);
}

/** Draw one tile: tileBays by tileBays cells, each one window bay on one floor (bayWidth by floorHeight meters). */
function draw(ctx: CanvasRenderingContext2D, k: FacadeKey, size: number, styles: BayStyle[]): void {
  const trim = F.palette.trim[k.trim];
  const n = F.tileBays, cell = size / n;
  drawWall(ctx, k, size, rng(k.wall.length * 977 + k.trim.length * 131 + k.style.length * 17));
  if (k.style === "none") return;
  if (k.style === "pierced") { // opt-in: dark square holes in the brick, a lighter brick lip under each and a shadow down one side
    const pal = wallPalette(k.wall);
    for (const [x, y, w, h] of piercedHoles(size)) {
      ctx.fillStyle = css(FS.pierced.dark);
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = css(pal.base, FS.pierced.shadeTone);
      ctx.fillRect(x, y, w * FS.pierced.shadow, h);
      ctx.fillStyle = css(pal.base, FS.pierced.sillTone);
      ctx.fillRect(x, y + h, w, h * FS.pierced.sill);
    }
    return;
  }
  const { ww, wh, wx, wy } = windowRect(k, cell);
  const fr = Math.max(3, cell / 40);
  styles.forEach((s, i) => {
    const ox = (i % n) * cell, oy = Math.floor(i / n) * cell;
    if (k.style === "sacPair" || k.style === "sacLow" || k.style === "sacBand" || k.style === "sacTall" || k.style === "sacOpen") { drawSacBay(ctx, k, ox, oy, cell, { wx, wy, ww, wh }); return; }
    if (k.style === "recGroup" || k.style === "recRibbon" || k.style === "recBay" || k.style === "recGrid") { drawRecCell(ctx, k, ox, oy, cell, { wx, wy, ww, wh }); return; }
    const arched = k.style === "gothic" || k.style === "arch" || k.style === "bigArch" || k.style === "kirkPair" || k.style === "kirkTop" || k.style === "bensonArch" || k.style === "bensonLow";
    if (k.style === "frame" || k.style === "frameTall" || k.style === "frameTop") { // exposed concrete frame: half columns on both cell edges and half floor bands top and bottom, so walls cut at whole bays keep the grid
      const c = cell * FS.frame.column / 2, b = cell * FS.frame.band / 2;
      ctx.fillStyle = css(trim, FS.frame.shade);
      ctx.fillRect(ox, oy, c, cell); ctx.fillRect(ox + cell - c, oy, c, cell);
      ctx.fillRect(ox, oy, cell, b); ctx.fillRect(ox, oy + cell - b, cell, b);
    }
    if (k.style === "ribbon" && k.wall !== "stadium_charcoal") { // spandrel panel under the glass band
      ctx.fillStyle = css(FS.spandrel);
      ctx.fillRect(ox, oy + wy + wh, cell, cell - wy - wh);
    }
    if (k.style === "house") { // shutters
      ctx.fillStyle = css(FS.shutter);
      ctx.fillRect(ox + wx - ww * 0.5 - fr, oy + wy, ww * 0.5, wh);
      ctx.fillRect(ox + wx + ww + fr, oy + wy, ww * 0.5, wh);
    }
    ctx.fillStyle = css(trim, arched ? 0.92 : 1);
    if (k.style === "wilson") {
      // The limestone key breaks up a brick lintel above a recessed bronze frame.
      ctx.fillStyle = css(F.palette.brick_wilson.base, 0.84);
      ctx.fillRect(ox + wx - fr, oy + wy - 2 * fr, ww + 2 * fr, wh + 3 * fr);
      ctx.fillStyle = css(trim);
      const center = ox + wx + ww / 2;
      ctx.beginPath();
      ctx.moveTo(center - fr, oy + wy - 2 * fr);
      ctx.lineTo(center + fr, oy + wy - 2 * fr);
      ctx.lineTo(center + fr / 2, oy + wy);
      ctx.lineTo(center - fr / 2, oy + wy);
      ctx.closePath();
      ctx.fill();
    } else if (arched) { // stone surround with voussoir joints
      const e = fr * 2.2;
      winPath(ctx, k.style, ox + wx - e, oy + wy - e, ww + e * 2, wh + e);
      ctx.fill();
      if (!F.flat) { ctx.strokeStyle = css(trim, 0.6); ctx.lineWidth = e * 0.9; ctx.setLineDash([fr * 1.4, fr * 1.6]); ctx.stroke(); ctx.setLineDash([]); }
    } else if (k.style === "tri") { ctx.fillStyle = css(FS.triTrim); ctx.fillRect(ox + wx - fr * 0.6, oy + wy - fr * 0.6, ww + fr * 1.2, wh + fr * 1.2); // thin buff frame
    } else { const sr = k.style === "rect" || k.style === "quad" || k.style === "rect3" ? fr * 2 : fr; ctx.fillRect(ox + wx - sr, oy + wy - sr, ww + sr * 2, wh + sr * 2); } // rect: wider cream surround
    const g = ctx.createLinearGradient(0, oy + wy, 0, oy + wy + wh);
    const gl = k.wall === "stadium_glass" || k.wall === "stadium_charcoal" ? F.palette.glassStadium : k.wall === "glass_ingram" ? F.palette.glassIngram : k.wall === "brick_benson" || k.wall === "brick_benson_base" ? F.palette.glassBenson : k.wall === "brick_divinity_small" ? F.palette.glassDivinity : k.style === "lawBay" || k.style === "lawGrid" ? F.palette.glassLaw : k.style === "curtain" || k.style === "owenTall" || k.style === "owenGrid" ? F.palette.glassOwen : k.style === "casement" || k.style === "kirkPair" || k.style === "kirkTop" || k.wall === "brick_wilson_windows" || k.wall === "brick_college" || k.wall === "brick_peabody" || k.wall === "brick_rect" || k.wall === "brick_lambda" || k.wall === "brick_alumni_wing" || k.wall === "brick_alumni_core" || k.wall === "brick_calhoun" || k.wall === "brick_ebi" || k.wall === "brick_fgh" || k.wall === "brick_fgh_tower" || k.wall === "brick_fgh_ground" || k.wall === "brick_stevenson" || k.wall === "brick_stevenson_math" || k.wall === "brick_stevenson_chem" || k.wall === "concrete_stevenson_chem" || k.wall === "brick_stevenson_top" || k.wall === "concrete_stevenson_ground" || k.wall === "stone_stevenson_stair" || k.style === "lawTall" || k.style === "lawTower" || k.wall === "brick_divinity" || k.wall === "brick_divinity_aisle" || k.wall === "concrete_olin_ribbon" ? F.palette.glassCollege : s.dark ? F.palette.glassPale : F.palette.glassDay;
    g.addColorStop(0, css(gl, F.flat ? 0.9 : 1.1));
    g.addColorStop(1, css(gl, F.flat ? 0.9 : 0.75));
    ctx.fillStyle = g;
    winPath(ctx, k.style, ox + wx, oy + wy, ww, wh);
    ctx.fill();
    ctx.save();
    winPath(ctx, k.style, ox + wx, oy + wy, ww, wh);
    ctx.clip();
    if (F.flat && k.style !== "wilson" && k.style !== "casement" && k.style !== "lawBay" && k.style !== "lawTall") { // storybook glass: a darker top band and one light diagonal glint, no gradient
      ctx.fillStyle = "rgba(0,10,30,0.28)"; ctx.fillRect(ox + wx, oy + wy, ww, wh * 0.3);
      ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.beginPath(); ctx.moveTo(ox + wx + ww * 0.15, oy + wy + wh); ctx.lineTo(ox + wx + ww * 0.55, oy + wy + wh); ctx.lineTo(ox + wx + ww * 0.95, oy + wy + wh * 0.3); ctx.lineTo(ox + wx + ww * 0.55, oy + wy + wh * 0.3); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = css(trim);
    if (k.style === "grid") { // opt-in: 3 x 4 pane grid in the frame color
      const bar = fr * 0.5;
      for (const f of [1 / 3, 2 / 3]) ctx.fillRect(ox + wx + ww * f - bar / 2, oy + wy, bar, wh);
      for (const f of [0.25, 0.5, 0.75]) ctx.fillRect(ox + wx, oy + wy + wh * f - bar / 2, ww, bar);
    } else if (k.style === "casement") {
      const bar = fr * 0.48;
      ctx.fillRect(ox + wx + ww / 2 - bar / 2, oy + wy, bar, wh);
      for (const fraction of [0.25, 0.5, 0.75]) {
        ctx.fillRect(ox + wx, oy + wy + wh * fraction - bar / 2, ww, bar);
      }
    } else if (k.style === "wilson") {
      const mid = ox + wx + ww / 2, top = oy + wy, apex = top + wh * 0.26;
      ctx.strokeStyle = css(F.palette.brick_wilson.base, 0.63);
      ctx.lineWidth = Math.max(1, fr * 0.38);
      ctx.beginPath();
      ctx.moveTo(mid, top);
      ctx.lineTo(ox + wx + ww, (top + apex) / 2);
      ctx.lineTo(mid, apex);
      ctx.lineTo(ox + wx, (top + apex) / 2);
      ctx.closePath();
      ctx.moveTo(mid, apex);
      ctx.lineTo(mid, top + wh);
      ctx.stroke();
    } else if (k.style === "trilight") { // Furman Hall: three lights and a transom, drawn even in flat style
      for (let m = 1; m < 3; m++) ctx.fillRect(ox + wx + (ww * m) / 3 - 1.5, oy + wy, 3, wh);
      ctx.fillRect(ox + wx, oy + wy + wh * 0.3 - 1.5, ww, 3);
    } else if (k.style === "sash") {
      ctx.fillRect(ox + wx + ww / 2 - 1.4, oy + wy, 2.8, wh);
      for (let row = 1; row < 4; row++) ctx.fillRect(ox + wx, oy + wy + wh * row / 4 - 1.4, ww, row === 2 ? 3.4 : 2.0);
    } else if (k.style === "tri") { // group of three with 0.4 m mullions, drawn even in flat mode
      ctx.fillStyle = css(FS.triTrim);
      const mw = cell * FS.triMullion / F.bayWidth;
      for (let m = 1; m < 3; m++) ctx.fillRect(ox + wx + (ww * m) / 3 - mw / 2, oy + wy, mw, wh);
    } else if (k.style === "quad" || k.style === "rect3") { // Alumni: four (wings) or three (cores, spine) lights and a transom, drawn even in flat mode
      const mw = Math.max(2, cell * FS.quadMullion / F.bayWidth), lights = k.style === "quad" ? 4 : 3;
      for (let m = 1; m < lights; m++) ctx.fillRect(ox + wx + (ww * m) / lights - mw / 2, oy + wy, mw, wh);
      ctx.fillRect(ox + wx, oy + wy + wh * FS.quadTransom - mw / 2, ww, mw);
    } else if (k.style === "triple") { // Featheringill: three panes divided by thin stone mullions, drawn even in flat mode
      const mw = Math.max(2, cell * FS.tripleMullion / F.bayWidth);
      for (let m = 1; m < 3; m++) ctx.fillRect(ox + wx + (ww * m) / 3 - mw / 2, oy + wy, mw, wh);
    } else if (k.style === "lawBay") { // Law School: grey spandrel bands with panel courses, then the pane grid, drawn even in flat mode
      const L = FS.lawBay, bar = Math.max(2, fr * 0.55);
      for (const [a, b] of L.panels) {
        ctx.fillStyle = css(L.panel); ctx.fillRect(ox + wx, oy + wy + wh * a, ww, wh * (b - a));
        ctx.fillStyle = css(L.panelLine);
        for (let c = 1; c < L.panelCourses; c++) ctx.fillRect(ox + wx, oy + wy + wh * (a + (b - a) * c / L.panelCourses) - bar / 4, ww, bar / 2);
      }
      ctx.fillStyle = css(trim);
      for (let m = 1; m < L.cols; m++) ctx.fillRect(ox + wx + (ww * m) / L.cols - bar / 2, oy + wy, bar, wh);
      for (const f of [...L.transoms, ...L.panels.flat()]) ctx.fillRect(ox + wx, oy + wy + wh * f - bar / 2, ww, bar);
    } else if (k.style === "lawTall") { // Law School: grey panels below the transom, three lights, drawn even in flat mode
      const L = FS.lawTall, bar = Math.max(2, fr * 0.6);
      ctx.fillStyle = css(L.panel); ctx.fillRect(ox + wx, oy + wy + wh * L.transom, ww, wh * (1 - L.transom));
      ctx.fillStyle = css(trim);
      for (let m = 1; m < L.lights; m++) ctx.fillRect(ox + wx + (ww * m) / L.lights - bar / 2, oy + wy, bar, wh);
      ctx.fillRect(ox + wx, oy + wy + wh * L.transom - bar / 2, ww, bar);
    } else if (k.style === "lawGrid") { // Law School north strip: pane grid, drawn even in flat mode
      const L = FS.lawGrid, bar = Math.max(2, fr * 0.5);
      for (let m = 1; m < L.cols; m++) ctx.fillRect(ox + wx + (ww * m) / L.cols - bar / 2, oy + wy, bar, wh);
      for (let m = 1; m < L.rows; m++) ctx.fillRect(ox + wx, oy + wy + (wh * m) / L.rows - bar / 2, ww, bar);
    } else if (k.style === "owenGrid") { // Owen white grid: transoms at a third and two thirds of the storey, drawn even in flat mode
      const bar = Math.max(3, fr * 1.1);
      for (const f of [1 / 3, 2 / 3]) ctx.fillRect(ox + wx, oy + wy + wh * f - bar / 2, ww, bar);
    } else if (k.style === "owenTall" || k.style === "curtain") { // Owen: two lights per bay and a transom per storey, drawn even in flat mode
      const bar = Math.max(2, fr * 0.6), rows = k.style === "owenTall" ? FS.owenTallRows : 2;
      ctx.fillRect(ox + wx + ww / 2 - bar / 2, oy + wy, bar, wh);
      for (let m = 1; m < rows; m++) ctx.fillRect(ox + wx, oy + wy + (wh * m) / rows - bar / 2, ww, bar);
    } else if (k.style === "frame" || k.style === "frameTall") { // Stevenson: the band reads as a row of windows, drawn even in flat mode
      const mw = Math.max(2, cell * FS.frame.mullion);
      for (let m = 1; m < FS.frame.lights; m++) ctx.fillRect(ox + wx + (ww * m) / FS.frame.lights - mw / 2, oy + wy, mw, wh);
    } else if (k.style === "pair") { // Stevenson chemistry: two windows per bay split by a wide white mullion
      const mw = cell * FS.frame.pairMullion;
      ctx.fillRect(ox + wx + ww / 2 - mw / 2, oy + wy, mw, wh);
    } else if (F.flat) { /* plain pane, no mullions */ } else if (k.style === "ribbon") for (let m = 1; m < 4; m++) ctx.fillRect(ox + wx + (ww * m) / 4 - 1.5, oy + wy, 3, wh);
    else if (k.style === "rect") { // 3 columns by 4 rows of panes
      for (let m = 1; m < 3; m++) ctx.fillRect(ox + wx + (ww * m) / 3 - 1, oy + wy, 2, wh);
      for (let m = 1; m < 4; m++) ctx.fillRect(ox + wx, oy + wy + (wh * m) / 4 - 1, ww, 2);
    } else {
      ctx.fillRect(ox + wx + ww / 2 - 1.5, oy + wy, 3, wh); // center mullion
      ctx.fillRect(ox + wx, oy + wy + wh * (arched ? FS.tracery : 0.5) - 1.5, ww, 3); // transom or meeting rail
      if (k.style === "gothic") { ctx.fillRect(ox + wx + ww / 4 - 1, oy + wy + wh * 0.1, 2, wh * 0.3); ctx.fillRect(ox + wx + (ww * 3) / 4 - 1, oy + wy + wh * 0.1, 2, wh * 0.3); } // tracery lights
    }
    ctx.restore();
    if (k.style === "tri" || (F.flat && k.style !== "sash" && k.style !== "triple" && k.style !== "lawTower")) return; // tri: no sill or lintel strips
    if (k.style !== "ribbon") ctx.fillRect(ox + wx - fr * 1.6, oy + wy + wh + fr, ww + fr * 3.2, fr * 1.4); // sill
    if (k.style === "punched" || k.style === "house" || k.style === "rect" || k.style === "sash" || k.style === "triple" || k.style === "lawTower") ctx.fillRect(ox + wx - fr * 1.6, oy + wy - fr * 2.4, ww + fr * 3.2, fr * 1.4); // lintel
  });
}

/** One lit material per facade kind, created on first use. */
export class FacadeMaterials {
  private cache = new Map<string, StandardMaterial>();
  constructor(private scene: Scene) {}

  get(k: FacadeKey): StandardMaterial {
    const id = facadeId(k);
    let m = this.cache.get(id);
    if (m) return m;
    const masonry = masonryTexture(k.wall);
    const size = masonry?.size ?? F.texSize;
    const tex = new DynamicTexture(`facade_${id}`, size, this.scene, true);
    const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
    const styles = masonry ? [] : bayStyles(id.length * 7919 + id.charCodeAt(0) * 31 + id.charCodeAt(id.length - 1));
    if (k.wall === "stadium_glass" || k.wall === "stadium_charcoal") for (const s of styles) { s.blind = 0; s.curtain = false; s.dark = false; }
    if (masonry) drawMasonry(ctx, k.wall);
    else draw(ctx, k, size, styles);
    tex.update(true);
    tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
    tex.uScale = tex.vScale = masonry ? 1 : 1 / F.tileBays;
    tex.anisotropicFilteringLevel = 8;
    m = new StandardMaterial(`facadeMat_${id}`, this.scene);
    m.diffuseTexture = tex;
    m.specularColor = new Color3(0.05, 0.05, 0.05);
    this.cache.set(id, m);
    if (masonry) return m;
    const glow = new DynamicTexture(`glow_${id}`, size, this.scene, true);
    drawGlow(glow.getContext() as unknown as CanvasRenderingContext2D, k, size, styles);
    glow.update(true);
    glow.wrapU = glow.wrapV = Texture.WRAP_ADDRESSMODE;
    glow.uScale = glow.vScale = 1 / F.tileBays;
    m.emissiveTexture = glow;
    m.emissiveColor = new Color3(0, 0, 0); // Lighting raises this after dark
    m.metadata = { glow: [1, 1, 1] };
    return m;
  }
}

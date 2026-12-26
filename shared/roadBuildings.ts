// The buildings along the two roads to Lower Broadway (shared/broadwayRoad.ts). Outlines come from the map and heights from the 2022 lidar
// (data/lidar/out/road-heights.json); this file gives the ones that are more than one plain block their shape, walls and signs.
// Shapes were read off the lidar and the 2026 Metro aerial. Wall materials are from memory of the street or guessed, not photo fitted.
import type { FeatureWindow, FittedSign, Massing, RoofTone, Slab, Volume, WallBand } from "./buildingSpecs";
import { toGrid } from "./grid";
import { clockwise } from "./wallBands";

type Span = readonly [number, number];
/** One block of a building in its own frame: a runs along the grid bearing (toward downtown), b to the right of that (south-east), meters from the
 *  outline's smallest a and b. No a and b means the whole outline. from: height it starts at, when it stands on another block. */
interface Block { a?: Span; b?: Span; outline?: readonly Span[]; from?: number; top: number; floors?: number; wall?: Wall; ground?: Wall; roof?: RoofTone; ridge?: number; along?: "u" | "w"; hip?: true; solid?: Volume["solidWall"]; battlement?: true }
type Face = "a+" | "a-" | "b+" | "b-";
/** at: middle along the wall. off: where the wall stands on the other axis. */
interface Sign { face: Face; at: number; off: number; y: number; w: number; h: number; text: string; bg: string; fg: string }
interface Look { name?: string; height?: number; grid: number; wall: Wall; ground?: Wall; blocks: readonly Block[]; signs?: readonly Sign[]; dials?: { at: Span; half: number; y: number; size: number }; rose?: { at: number; off: number; y: number; size: number }; slabs?: readonly { a: Span; b: Span; y0: number; h: number; tone: Slab["tone"] }[] }

// Few kinds on purpose: every kind is a draw call in each chunk it stands in.
const WHITE = "grand_white", BUFF = "var_mid_buff", BRICK = "var_mid_red", GREY = "var_office_grey", GLASS = "cat_glass", RIBBON = "cat_tower", GARAGE = "var_garage", GREIGE = "kimpton_greige", DARK = "kimpton_glass", TEAL = "adelicia_glass", SHOP = "var_storefront", STONE = "stone_kirkland", PIERS = "stone_law_north";
type Wall = typeof WHITE | typeof BUFF | typeof BRICK | typeof GREY | typeof GLASS | typeof RIBBON | typeof GARAGE | typeof GREIGE | typeof DARK | typeof TEAL | typeof SHOP | typeof STONE | typeof PIERS;

const plant = (a: Span, b: Span, from: number, top: number): Block => ({ a, b, from, top, solid: "medSilver" }); // machine rooms on a roof
const sign = (face: Face, at: number, off: number, y: number, w: number, h: number, text: string, bg: string, fg: string): Sign => ({ face, at, off, y, w, h, text, bg, fg });
/** A low shop: the whole outline with one sign. */
const shop = (grid: number, wall: Wall, top: number, name?: string, ...signs: Sign[]): Look => ({ name, grid, wall, ground: SHOP, blocks: [{ top }], signs });
const round = (a: number, b: number, r: number, from: number, to: number): Span[] => Array.from({ length: 7 }, (_, i): Span => { const t = ((from + ((to - from) * i) / 6) * Math.PI) / 180; return [a + r * Math.cos(t), b + r * Math.sin(t)]; });

/** By OpenStreetMap id. Cook Out has its own fit (shared/fitCookOut.ts). A building that is not here is one block with a wall picked from its id, as elsewhere in the city. */
export const ROAD_LOOKS: Readonly<Record<string, Look>> = {
  // West End Avenue from 20th to 18th, and Hayes Street behind it.
  "way/544658960": shop(58.7, BRICK, 8.4, undefined, sign("b+", 14, 25, 5.8, 9, 1.5, "AMERIGO", "#3a1f1a", "#f4e6c8")),
  "way/661155598": { grid: 60, wall: BUFF, ground: SHOP, blocks: [{ top: 6.2 }, { a: [17.5, 27.5], b: [21.5, 32.5], from: 6.2, top: 6.4, ridge: 3.8, along: "w", hip: true, roof: "shingleGray", solid: "stripBrick" }], signs: [sign("b+", 5.5, 37, 4.1, 6.5, 1.3, "SALTINE", "#1d3440", "#f3efe4")] },
  "way/575898132": shop(59.1, BRICK, 4.8, undefined, sign("b+", 4, 37, 3.4, 5.5, 1, "Pizza Hut", "#b5121b", "#ffffff")),
  "way/453786624": { grid: 58.5, wall: BRICK, blocks: [{ a: [0.2, 15.8], b: [0.2, 20.4], top: 10.4, floors: 2 }, { a: [0.6, 15], b: [20.4, 40.4], top: 9, floors: 2, ridge: 4.4, along: "w", hip: true, roof: "shingleBrown" }] },
  "way/574106122": shop(59.1, WHITE, 6.6, undefined, sign("b+", 13, 20, 4.7, 5.5, 1.3, "AT&T", "#ffffff", "#0a7fb5")),
  "way/574106121": { grid: 58.6, wall: GREY, ground: SHOP, blocks: [{ top: 16, floors: 4 }, plant([17, 23], [6, 25], 16, 18.4)], signs: [sign("b+", 13, 36, 13.4, 11, 1.6, "RENASANT BANK", "#ffffff", "#17375e")] },
  "way/683936792": { grid: 58.5, wall: BUFF, ground: SHOP, blocks: [{ top: 21.2, floors: 7 }], signs: [sign("b-", 7.5, 0, 18, 10, 1.7, "COURTYARD", "#1f2a2c", "#f3efe4")] },
  "way/817961051": { grid: 59.1, wall: BRICK, blocks: [{ a: [0.4, 12], b: [0.2, 26.4], top: 9, floors: 2, ridge: 4.5, along: "w", hip: true, roof: "shingleGray" }] },
  "way/817961060": { grid: 58.3, wall: BRICK, blocks: [{ a: [0.4, 12.4], b: [0.2, 26.6], top: 8.4, floors: 2, ridge: 3.8, along: "w", hip: true, roof: "shingleGray" }] },
  "way/779558416": { name: "Graduate by Hilton Nashville", grid: 59, wall: BUFF, ground: SHOP, blocks: [{ top: 47, floors: 13 }, plant([8, 24], [10, 28], 47, 50)], signs: [sign("a+", 14, 36.7, 41, 13, 2.2, "GRADUATE", "#24382f", "#f3e6c4")] },
  "way/683936793": { grid: 58.5, wall: BRICK, ground: SHOP, blocks: [{ top: 24, floors: 7 }] },
  "way/592153814": { grid: 58.5, wall: BRICK, ground: SHOP, blocks: [{ top: 19.8, floors: 7 }], signs: [sign("b-", 19.5, 0, 16.8, 16, 1.7, "HAYES STREET HOTEL", "#23282d", "#f3efe4")] },
  "way/770635717": { name: "Parking garage", grid: 58.6, wall: GARAGE, blocks: [{ top: 6.8, floors: 2 }] },
  "way/617443147": shop(58.1, BUFF, 5, undefined, sign("b-", 7.5, 0, 3.5, 8, 1.2, "LAS PALMAS", "#8d2a1c", "#ffe2a0")),
  "way/770635729": { grid: 58.6, wall: DARK, ground: SHOP, blocks: [{ top: 17, floors: 5 }] },
  "way/1390777179": { grid: 58.6, wall: GREIGE, ground: SHOP, blocks: [{ top: 24, floors: 7 }] },
  "way/683962484": { grid: 58.6, wall: GREY, ground: SHOP, blocks: [{ a: [0.2, 40.8], b: [5.2, 54.8], top: 28.4, floors: 7 }, { a: [6, 34.2], b: [5, 9], from: 28.4, top: 30, solid: "medSilver" }] },
  "way/778520467": { grid: 59.2, wall: BRICK, blocks: [{ a: [0.6, 13], b: [0.2, 17.8], top: 8, floors: 2, ridge: 4, along: "w", hip: true, roof: "shingleGray" }] },
  "way/778520471": { grid: 58.7, wall: BRICK, blocks: [{ a: [0.6, 13], b: [0.2, 17.8], top: 6.2, floors: 2, ridge: 3, along: "w", hip: true, roof: "shingleBrown" }] },
  "way/817961049": { grid: 58.3, wall: BRICK, blocks: [{ a: [1, 13], b: [0.4, 29], top: 8, floors: 2, ridge: 4, along: "w", hip: true, roof: "shingleGray" }] },
  "way/817961048": { grid: 58.7, wall: WHITE, blocks: [{ a: [1, 13.4], b: [6, 30.6], top: 7, floors: 2, ridge: 3.6, along: "w", hip: true, roof: "shingleGray" }] },
  // Midtown: West End Avenue and Broadway up to 16th.
  "way/592153796": { grid: 58.8, wall: BUFF, ground: SHOP, blocks: [{ a: [15.2, 45.5], b: [0.6, 48.4], top: 12, floors: 3 }, { a: [0, 15.2], b: [14.2, 23.2], top: 6.5, floors: 1 }, { a: [19, 41], b: [0.8, 48.2], from: 12, top: 50, floors: 11 }, plant([26, 36], [20, 42], 50, 54)],
    signs: [sign("b-", 30, 0.8, 45.5, 11, 2.2, "HUTTON HOTEL", "#2b2521", "#f3e9d6")] },
  "way/574106120": shop(61.4, GREY, 8.4, undefined, sign("b-", 16, 0, 6.2, 8, 1.5, "FirstBank", "#ffffff", "#1c3f6e")),
  "way/592153815": { grid: 58.2, wall: BRICK, ground: SHOP, blocks: [{ a: [22, 51.8], b: [0, 105.8], top: 13.5, floors: 3 }, { a: [0, 22], b: [71, 105.8], top: 13.5, floors: 3 }, { a: [9, 22], b: [7, 30], top: 8.3, floors: 2 },
    { a: [22, 51.8], b: [0, 20], from: 13.5, top: 32, floors: 5 }, { a: [34, 51.8], b: [20, 84], from: 13.5, top: 32, floors: 5 }, { a: [0, 51.8], b: [84, 105.8], from: 13.5, top: 32, floors: 5 }] },
  "way/1115328360": { grid: 60, wall: GREIGE, ground: SHOP, blocks: [{ top: 88, floors: 26 }, plant([18, 40], [5, 15], 88, 91)] },
  "way/575904273": { grid: 58, wall: RIBBON, ground: SHOP, blocks: [{ top: 64, floors: 16 }, { outline: [...round(11.5, 11.5, 10.8, 135, 315), ...round(31.5, 32, 10.8, -45, 135)], from: 64, top: 74, floors: 2, roof: "stadiumCharcoal" }] },
  "way/671417603": { grid: 58.1, wall: BRICK, ground: SHOP, blocks: [{ top: 21, floors: 6 }] },
  "way/575904274": { name: "Parking garage", grid: 58.7, wall: GARAGE, blocks: [{ top: 21, floors: 6 }] },
  "way/592153805": { grid: 58, wall: GREY, ground: SHOP, blocks: [{ top: 25, floors: 7 }, { a: [0, 16], b: [2.6, 45.9], from: 25, top: 34, floors: 3 }, plant([5, 14], [18, 34], 34, 38.5)],
    signs: [sign("b-", 7.5, 2.6, 31, 7, 2, "aloft", "#23282d", "#e9f2ef")] },
  "way/574113420": shop(58.4, BRICK, 9, undefined, sign("b+", 9, 24, 6.4, 6.5, 1.2, "WELLS FARGO", "#b31e30", "#ffd14f")),
  "way/575904275": { name: "Parking garage", grid: 58.3, wall: GARAGE, blocks: [{ top: 18.5, floors: 5 }] },
  "way/575904276": shop(58.5, WHITE, 6.8, "Car wash"),
  "way/574106118": { grid: 60, wall: BUFF, ground: SHOP, blocks: [{ top: 5, floors: 1 }, { outline: [[0, 21], [13, 16.6], [28, 11], [44, 6], [54, 1], [60.5, 2.4], [61, 22], [47, 26.5], [24, 35], [15.5, 41], [4.5, 40.6]], from: 5, top: 31, floors: 8 }],
    signs: [sign("a+", 12, 61, 27, 8, 1.8, "Hilton Garden Inn", "#0d4b36", "#ffffff")] },
  "way/683936766": { name: "Parking garage", grid: 59.5, wall: GARAGE, blocks: [{ top: 11, floors: 3 }] },
  "way/1001085910": { grid: 60.8, wall: TEAL, ground: SHOP, blocks: [{ outline: [[0.6, 0.2], [36, 1.2], [36, 104], [5.5, 101], [4.5, 60]], top: 17, floors: 4 }, { a: [36, 47.2], b: [1.2, 30], top: 12, floors: 3 }, { a: [36, 47.8], b: [30, 64], top: 6.2, floors: 1 }, { a: [5, 35.5], b: [2, 26], from: 17, top: 21, floors: 1 },
    { a: [14.4, 37.6], b: [26, 103], from: 17, top: 125, floors: 31 }, plant([16, 36], [28, 58], 125, 130)] },
  "way/538539533": shop(59.1, BRICK, 13.6),
  "relation/10973066": shop(59, WHITE, 6.1, undefined, sign("b-", 14, 0, 4.2, 6, 1.2, "US BANK", "#0c2074", "#ffffff")),
  "way/1320747314": { grid: 57.8, wall: DARK, ground: SHOP, blocks: [{ top: 23.5, floors: 5 }, plant([6.5, 24], [2.5, 18], 23.5, 29)] },
  "way/574108058": { grid: 58.4, wall: WHITE, ground: SHOP, blocks: [{ top: 84, floors: 25 }, plant([5, 24], [12, 32], 84, 89)],
    signs: [sign("b-", 15, 0, 79.5, 14, 2.4, "SKYHOUSE", "#f4f4f1", "#1d6fa5")] },
  "way/683962483": shop(58, WHITE, 6.3),
  "way/820354051": { grid: 58.7, wall: BRICK, blocks: [{ a: [0, 57], b: [0, 29], top: 6.6, ridge: 2.8, along: "u" }, { a: [0, 57], b: [29, 57.6], top: 6.6, ridge: 2.8, along: "u" }] },
  "way/574106117": { name: "Parking garage", grid: 60.1, wall: GARAGE, blocks: [{ top: 21.4, floors: 6 }] },
  "way/1001085907": { name: "Broadwest", grid: 60.8, wall: GLASS, ground: SHOP, blocks: [{ top: 6, floors: 1 }, { outline: [[3, 7], [33, 7], [35.6, 20], [36.6, 45], [35.4, 65], [31, 81], [14, 76.5], [3, 75]], from: 6, top: 98, floors: 21 }, plant([14, 25], [27, 76], 98, 104.5)],
    signs: [sign("b-", 18, 7, 92, 16, 2.6, "BROADWEST", "#16202b", "#ffffff")] },
  "way/538539479": { grid: 40.9, wall: BUFF, ground: SHOP, blocks: [{ top: 22, floors: 6 }] },
  "way/592153793": { grid: 62.1, wall: BUFF, blocks: [{ top: 26.4, floors: 7 }], signs: [sign("b-", 7, 22, 22.5, 9, 1.5, "PLACEMAKR", "#1d2b32", "#f1efe8")] },
  // Broadway from 16th to the interstate: brick warehouses and showrooms on the north side.
  "way/538548832": { grid: 62.3, wall: BRICK, ground: SHOP, blocks: [{ top: 13.6, floors: 3 }, { a: [0.2, 29.6], b: [5.5, 41.6], from: 13.6, top: 13.9, ridge: 2.2, along: "w", solid: "stripBrick" }] },
  "way/820354055": shop(61.3, BUFF, 8.6), "way/820354047": shop(61.3, GREY, 9.1), "way/538547887": { grid: 58.5, wall: BRICK, blocks: [{ top: 7.3, floors: 2 }] },
  "way/538547883": { grid: 61.5, wall: WHITE, ground: SHOP, blocks: [{ top: 6.8, floors: 2 }, { a: [0.4, 15.4], b: [20, 77.2], from: 6.8, top: 11.4, floors: 1 }] },
  "way/538548375": { grid: 62.1, wall: BRICK, blocks: [{ a: [0, 16.6], b: [0, 17.6], top: 5.2, ridge: 3.8, along: "w", hip: true, roof: "shingleGray" }] },
  // The Gulch: 12th to the railroad.
  "way/733672614": { grid: 60.9, wall: GARAGE, ground: SHOP, blocks: [{ top: 6, floors: 1, wall: GLASS }, { from: 6, top: 21.6, floors: 5 }], signs: [sign("b+", 20, 42.5, 6.6, 17, 2.3, "WHOLE FOODS MARKET", "#ffffff", "#00674b")] },
  "way/772536068": { name: "1200 Broadway", grid: 62.5, wall: GREIGE, ground: SHOP, blocks: [{ a: [0, 65.4], b: [21.3, 42.8], top: 34.5, floors: 9 }, { a: [44.2, 65.4], b: [0.3, 21.3], top: 34.5, floors: 9 }, { a: [0.5, 63], b: [21.8, 42.3], from: 34.5, top: 97, floors: 18 }, { a: [44.6, 63], b: [0.8, 21.8], from: 34.5, top: 97, floors: 18 }, plant([36, 62], [23, 41], 97, 103)] },
  "way/827621877": { grid: 62.5, wall: GLASS, ground: SHOP, blocks: [{ a: [0.4, 51], b: [0.4, 46.8], top: 107, floors: 27 }, { a: [51, 60], b: [0.4, 46.8], top: 42, floors: 10 }, plant([13, 32], [10, 36], 107, 110)],
    signs: [sign("b-", 25, 0.4, 101, 18, 3, "ONE22ONE", "#101a24", "#ffffff")] },
  "way/538520145": { grid: 62.4, wall: GREY, ground: SHOP, blocks: [{ top: 5.6, floors: 1 }], signs: [sign("b-", 15, 0, 3.9, 8, 1.2, "McDonald's", "#b5121b", "#ffc72c")] },
  "way/830604520": shop(62.3, WHITE, 6.4, undefined, sign("b-", 14, 0, 4.3, 8, 1.3, "TIGER MART", "#f3f3f0", "#d3551c")),
  "way/830604519": { name: "Parking deck", grid: 62.1, wall: GARAGE, blocks: [{ top: 7, floors: 2 }] },
  "way/830604514": { grid: 62, wall: GREY, blocks: [{ top: 9.9, floors: 2, roof: "stadiumWhite" }] },
  "way/766383803": { grid: 61.8, wall: BUFF, ground: SHOP, blocks: [{ top: 5, floors: 1 }, { a: [0.2, 44], b: [0.2, 34.6], from: 5, top: 13.6, floors: 2 }, { a: [0.2, 44], b: [16.5, 34.6], from: 13.6, top: 18, floors: 1 }, { a: [0.2, 8], b: [0.2, 16.5], from: 13.6, top: 18, floors: 1 }] },
  // Railroad to 8th: the Hyatt, the station, the old post office, the cathedral.
  "way/810499685": { grid: 62.1, wall: DARK, ground: SHOP, blocks: [{ top: 43, floors: 10 }, { a: [0.4, 19.5], b: [20, 78.4], from: 43, top: 103, floors: 17 }, { a: [19.5, 45], b: [60, 78.4], from: 43, top: 103, floors: 17 }],
    signs: [sign("b+", 22, 78.4, 96, 20, 3.2, "GRAND HYATT", "#151b22", "#ffffff")] },
  "way/130905896": { height: 30, grid: 62.1, wall: STONE, blocks: [ // rough gray limestone, a steep roof between two crow-stepped ends, the clock tower toward the street
    { a: [8.8, 54.4], b: [12.6, 57], top: 27, floors: 5, ridge: 8.5, along: "w", hip: true, roof: "slate" }, { a: [54.4, 60.4], b: [36.5, 57], top: 14, floors: 2 }, { a: [60.4, 70.4], b: [24.6, 57], top: 14, floors: 2 }, { a: [0.2, 70.4], b: [57, 63.6], top: 13.5, floors: 2 }, { a: [27, 36.4], b: [63.6, 68.4], top: 12, floors: 2 }, { a: [23.4, 39.8], b: [0.4, 12.6], top: 15.5, floors: 2 },
    { a: [29.5, 38.5], b: [47.5, 57.2], top: 46, floors: 8, ridge: 7, along: "w", hip: true, roof: "slate" }, { a: [28.6, 39.4], b: [9, 19.8], top: 58, floors: 9, ridge: 10, along: "w", hip: true, roof: "slate" }],
    dials: { at: [34, 14.4], half: 5.4, y: 50, size: 4.6 }, signs: [sign("b-", 31.6, 0.4, 12.2, 11, 1.5, "UNION STATION HOTEL", "#2a2f2c", "#e8d9a8")] },
  "way/188390372": { grid: 62.6, wall: BUFF, blocks: [{ a: [0.2, 19], b: [0.2, 64], top: 30, floors: 8 }, { a: [19, 33.8], b: [0.2, 59], top: 9.5, floors: 2 }, { a: [11, 30], b: [59, 98.4], top: 30, floors: 8 }, plant([11, 26], [59.5, 68], 30, 36)],
    signs: [sign("b+", 20.5, 98.4, 26, 13, 2, "HOLIDAY INN EXPRESS", "#14437c", "#ffffff")] },
  "way/130905888": { name: "Union Station baggage building", grid: 62.1, wall: BRICK, blocks: [{ a: [0.2, 5], b: [0.4, 54], top: 13.4, floors: 3 }, { a: [5, 24.8], b: [0.4, 54], top: 15.5, floors: 3, ridge: 6.8, along: "w", roof: "slate" }, { a: [0.2, 24.8], b: [54, 81.4], top: 14, floors: 3 }] },
  "way/130905893": { grid: 62.3, wall: PIERS, blocks: [ // 1934 stripped classical post office: tall glazed bays between flat stone piers, a block at each end
    { a: [0.6, 75.6], b: [1.6, 57], top: 19.5, floors: 2 }, { a: [1.4, 64.6], b: [57, 63], top: 10.5, floors: 1 }, { a: [16, 32], b: [63, 66.6], top: 10.5, floors: 1 }, { a: [6.4, 17], b: [0.3, 12], top: 22, floors: 2 }, { a: [59.4, 70.2], b: [0.3, 12], top: 22, floors: 2 }, { a: [16, 62], b: [15.4, 24], from: 19.5, top: 23.2, solid: "stone" }, { a: [14, 62], b: [40, 50], from: 19.5, top: 26, solid: "stone" }],
    signs: [sign("b-", 38, 1.6, 16.6, 22, 1.7, "FRIST ART MUSEUM", "#d8cfbd", "#3a3733")], slabs: [{ a: [17, 59.4], b: [-1.6, 1.6], y0: 0, h: 1.4, tone: "stone" }, { a: [0.4, 75.8], b: [1.3, 1.6], y0: 18.4, h: 1.4, tone: "stone" }] },
  "way/465437410": { grid: 61.8, wall: GREY, blocks: [{ a: [0.2, 28], b: [0.2, 28], top: 30, floors: 8 }, { a: [28, 51.2], b: [23, 45.4], top: 30, floors: 8 }, { a: [0.2, 28], b: [28, 51.4], top: 15.6, floors: 4 }, { a: [15.4, 54], b: [51.4, 64.4], top: 11.4, floors: 3 }, plant([11, 27.8], [7, 27.8], 30, 34), plant([28, 46], [26, 41], 30, 34)] },
  "way/465437407": { name: "Cathedral parish hall", grid: 62.6, wall: STONE, blocks: [{ top: 14.4, floors: 3 }] },
  "way/465437389": { name: "Christ Church Cathedral", height: 18, grid: 62.4, wall: STONE, blocks: [ // sandstone Gothic revival: steep nave to the street, low aisles, a square corner tower
    { a: [6.4, 19.8], b: [0.2, 33], top: 14.2, floors: 1, ridge: 8.2, along: "w", roof: "slate" }, { a: [0.2, 6.4], b: [0.2, 33], top: 8.6, floors: 1, roof: "slate" }, { a: [19.8, 26.6], b: [0.2, 22.6], top: 8.6, floors: 1, roof: "slate" }, { a: [17.4, 24], b: [25.4, 33.2], top: 28.6, floors: 4, battlement: true }],
    rose: { at: 13.1, off: 33, y: 10.6, size: 4.2 } },
  // 9th to 8th Avenue: the federal courthouse block.
  "way/130905894": { grid: 62.2, wall: PIERS, blocks: [{ top: 35, floors: 5 }, { a: [7, 94], b: [8, 26], from: 35, top: 40, solid: "stone" }], signs: [sign("b-", 50, 0, 30.6, 26, 2, "UNITED STATES COURT HOUSE", "#cfc6b4", "#3a3733")] }, // pale stone, tall window strips
  "way/130905892": { grid: 62.1, wall: GREY, blocks: [{ top: 38, floors: 9 }, { a: [8, 32], b: [8, 47], from: 38, top: 42, solid: "stone" }, plant([12, 24], [16, 36], 42, 46)] },
  "way/465437390": { grid: 61.7, wall: BRICK, ground: SHOP, blocks: [{ top: 24.4, floors: 6 }] },
  "way/130905901": { name: "Broadway galleries", grid: 61.1, wall: BRICK, ground: SHOP, blocks: [{ top: 14.9, floors: 3 }] },
  "way/465437409": { grid: 63.4, wall: BUFF, ground: SHOP, blocks: [{ top: 13.7, floors: 3 }] },
  "way/155624271": { grid: 61.7, wall: STONE, blocks: [{ a: [0.2, 18], b: [0.4, 47.6], top: 8.8, floors: 2 }, { a: [18, 48], b: [25.6, 38.4], top: 11.6, floors: 1, ridge: 6.6, along: "u", roof: "slate" }] },
};

/** Gas station roofs: open underneath, on posts. Height of the underside. */
export const ROAD_CANOPIES: Readonly<Record<string, { under: number; grid: number }>> = { "way/1133279365": { under: 5, grid: 59.5 }, "way/830604517": { under: 5.4, grid: 61.9 }, "way/651209260": { under: 3, grid: 62.8 } };
/** Mapped, but gone on the 2026 aerial: three buildings, one more on a lot now dug up, and a lane under a newer building. */
export const ROAD_GONE: ReadonlySet<string> = new Set(["way/770635727", "way/770635728", "way/778520460", "way/683970318", "way/661155596"]);
/** Stand half on the road's ground with their middle on the campus ground, whose own map left them out. */
export const ROAD_EDGE: ReadonlySet<string> = new Set(["way/779558416", "way/683936793"]);
/** Outlines that are not the mapped ones, world meters: a building that replaced the mapped one (read off the 2026 aerial), and three cut off where the
 *  ground ends north of Hayes Street, because a building whose middle has no ground under it is never loaded. */
export const ROAD_OUTLINES: Readonly<Record<string, [number, number][]>> = {
  "way/770635729": [[258.1, 462.1], [281.7, 476.5], [306.1, 436.4], [282.5, 422]],
  "way/817961052": [[494, 636], [492, 640], [470.8, 640], [479, 626]],
  "way/817962487": [[512, 640.3], [518, 644], [512, 654]],
  "way/817965619": [[577, 753], [568, 768], [558, 768], [560, 764], [549, 757], [543, 768], [514, 768], [537, 730]],
};
/** Buildings newer than the lidar flight. Heights are guesses. */
export const ROAD_NEW: Readonly<Record<string, number>> = { "way/1507813038": 3, "way/1507813039": 3, "way/1507813040": 3, "way/1507813030": 3.8, "way/1507813041": 3.5 };

const corner = (grid: number, ring: readonly Span[]): { uw: Span[]; u0: number; w0: number; u1: number; w1: number } => {
  const uw = ring.map(([x, z]): Span => toGrid(grid, x, z)), us = uw.map((p) => p[0]), ws = uw.map((p) => p[1]);
  return { uw, u0: Math.min(...us), w0: Math.min(...ws), u1: Math.max(...us), w1: Math.max(...ws) };
};
const RAIL = 1.1, SLAB = 0.55; // of a parking deck, meters
const cm = (v: number): number => +v.toFixed(2);

/** The model of a building from its table row and its outline in world meters. */
export function roadMassing(look: Look, ring: readonly Span[]): Massing {
  const { uw, u0, w0 } = corner(look.grid, ring), at = ([a, b]: Span): [number, number] => [cm(a + u0), cm(b + w0)];
  const volumes = look.blocks.map((k): Volume => {
    const shape = k.outline?.map(at) ?? (k.a ? undefined : uw.map(([u, w]): [number, number] => [cm(u), cm(w)]));
    const us = shape?.map((p) => p[0]) ?? [k.a![0] + u0, k.a![1] + u0], ws = shape?.map((p) => p[1]) ?? [k.b![0] + w0, k.b![1] + w0], wall = k.wall ?? look.wall, ground = k.from === undefined ? k.ground ?? look.ground : undefined;
    return {
      u: [cm(Math.min(...us)), cm(Math.max(...us))], w: [cm(Math.min(...ws)), cm(Math.max(...ws))], ...(shape ? { outline: shape } : {}), ...(k.from === undefined ? {} : { y0: k.from }), eave: k.top,
      roof: k.ridge ? (k.hip ? "hip" : "gable") : "flat", ...(k.ridge ? { ridge: k.ridge, ridgeAlong: k.along } : {}), roofColor: k.roof ?? "membrane", floors: k.floors ?? 1, bands: [],
      ...(k.solid || wall === GARAGE ? { solidWall: k.solid ?? "towerConcrete" } : { facade: wall, ...(ground && (k.floors ?? 1) > 1 ? { groundFacade: ground } : {}) }), ...(k.battlement ? { battlement: true } : {}),
    };
  });
  const signs = (look.signs ?? []).map((s): FittedSign => {
    const out = s.face.endsWith("+") ? 0.12 : -0.12, along = s.face.startsWith("a"), [u, w] = at(along ? [s.off + out, s.at] : [s.at, s.off + out]);
    return { u, w, y0: s.y, width: s.w, height: s.h, axis: along ? "u" : "w", ...(out < 0 ? { flip: true } : {}), text: s.text, bg: s.bg, fg: s.fg };
  });
  const d = look.dials, dials = d ? (["a+", "a-", "b+", "b-"] as const).map((f): FeatureWindow => {
    const out = f.endsWith("+") ? d.half : -d.half, along = f.startsWith("a"), [u, w] = at(along ? [d.at[0] + out, d.at[1]] : [d.at[0], d.at[1] + out]);
    return { u, w, axis: along ? "u" : "w", ...(out < 0 ? { flip: true } : {}), y: d.y - d.size / 2, width: d.size, height: d.size, round: true, trimTone: "limestone", glassTone: "white" };
  }) : [];
  const r = look.rose; // a round window over the church door, on the b+ front
  if (r) { const [u, w] = at([r.at, r.off + 0.02]); dials.push({ u, w, axis: "w", y: r.y - r.size / 2, width: r.size, height: r.size, round: true, trimTone: "limestone" }); }
  // Parking decks: a dark slot on every level between concrete rails.
  const wallBands = volumes.flatMap((v, i): WallBand[] => {
    const k = look.blocks[i]!, n = k.floors ?? 1, from = k.from ?? 0, rise = (k.top - from) / n;
    if ((k.wall ?? look.wall) !== GARAGE || k.solid) return [];
    return [{ path: clockwise(v.outline ?? [[v.u[0], v.w[0]], [v.u[0], v.w[1]], [v.u[1], v.w[1]], [v.u[1], v.w[0]]]), closed: true, y: Array.from({ length: n }, (_, f) => cm(from + f * rise + RAIL)), h: cm(rise - RAIL - SLAB), glass: "onyx", frame: "cream", pitch: 8, bar: 0.6, open: true }];
  });
  return { grid: look.grid, baseH: 0, volumes, ...(wallBands.length ? { wallBands } : {}), ...(signs.length ? { signs } : {}), ...(dials.length ? { featureWindows: dials } : {}),
    ...(look.slabs ? { slabs: look.slabs.map((s): Slab => { const [a, b] = [at([s.a[0], s.b[0]]), at([s.a[1], s.b[1]])]; return { u: [a[0], b[0]], w: [a[1], b[1]], y0: s.y0, h: s.h, tone: s.tone }; }) } : {}) };
}

/** A flat roof on two rows of posts. */
export function canopyMassing({ under, grid }: { under: number; grid: number }, ring: readonly Span[]): Massing {
  const { u0, w0, u1, w1 } = corner(grid, ring), long = u1 - u0 >= w1 - w0, L = long ? u1 - u0 : w1 - w0, n = Math.max(2, Math.round(L / 9)), P = 0.2;
  const posts = Array.from({ length: n }, (_, i) => ((i + 0.5) * L) / n).flatMap((s) => [0.25, 0.75].map((t): Slab => {
    const u = long ? u0 + s : u0 + (u1 - u0) * t, w = long ? w0 + (w1 - w0) * t : w0 + s;
    return { u: [cm(u - P), cm(u + P)], w: [cm(w - P), cm(w + P)], h: under, tone: "white" };
  }));
  return { grid, volumes: [], slabs: [...posts, { u: [cm(u0), cm(u1)], w: [cm(w0), cm(w1)], y0: under, h: 0.7, tone: "white" }] };
}

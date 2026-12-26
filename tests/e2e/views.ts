import { COMMONS_SITE_VIEWS } from "./viewsCommonsSite";
import { MEDICAL_DRIVE_VIEWS } from "./viewsMedicalDrive";
import { LANGFORD_VIEWS } from "./viewsLangford";
import { ESKIND_VIEWS } from "./viewsEskindBiomedicalLibrary";
import { MCTYEIRE_VIEWS } from "./viewsMcTyeire";
import { STUDENT_WELLBEING_VIEWS } from "./viewsStudentWellbeing";
import { fitViews, streetView, type FitSpot } from "./fitViews";
import { gridPoint } from "../../shared/grid";
import { toLocal } from "../../shared/coords";
import { CAMPUS_SITES } from "../../shared/fitCampusSites";
import { OFFCAMPUS_VIEWS } from "./offcampus";
import { BRANSCOMB_VIEWS } from "./viewsBranscomb";
import { RAND_PATIO_VIEWS } from "./viewsRandPatio";
import { STUDIO_ART_DOORS } from "../../shared/fitStudioArt";
import { REC_CENTER_DOORS, REC_CENTER_GRID } from "../../shared/fitRecCenter";
import { MCGUGIN_CENTER_VIEWS } from "./viewsMcGuginCenter";
import { SPORTS_VIEWS } from "./viewsSports";
import { STUDENT_LIFE_CENTER_VIEWS } from "./viewsStudentLifeCenter";
import { BEN_SCHULMAN_CENTER_FOR_JEWISH_LIFE_VIEWS } from "./viewsBenSchulmanCenterForJewishLife";
import { MARGARET_CUNINGGIM_WOMENS_CENTER_VIEWS } from "./viewsMargaretCuninggimWomensCenter";
import { K_C_POTTER_CENTER_VIEWS } from "./viewsKCPotterCenter";
import { B_2304G_VANDERBILT_PLACE_VIEWS } from "./viewsB2304GVanderbiltPlace";
import { CUMBERLAND_HOUSE_VIEWS } from "./viewsCumberlandHouse";
import { B_2304I_VANDERBILT_PLACE_VIEWS } from "./viewsB2304IVanderbiltPlace";
import { MEDICAL_CENTER_NORTH_VIEWS } from "./viewsMedicalCenterNorth";
import { POWER_PLANT_VIEWS } from "./viewsPowerPlant";
import { BISHOP_JOHNSON_VIEWS } from "./viewsBishopJohnson";
import { ZERFOSS_HEALTH_CENTER_VIEWS } from "./viewsZerfossHealthCenter";
import { SOUTH_GARAGE_VIEWS } from "./viewsSouthGarage";
import { CENTRAL_PARKING_GARAGE_VIEWS } from "./viewsCentralParkingGarage";
import { VA_MEDICAL_CENTER_GARAGE_VIEWS } from "./viewsVAMedicalCenterGarage";
import { WEST_GARAGE_VIEWS } from "./viewsWestGarage";
import { KENSINGTON_GARAGE_VIEWS } from "./viewsKensingtonGarage";
import { RAISED_DECK_682961621_VIEWS } from "./viewsRaisedDeck682961621";
import { BRICK_GARAGE_823263997_VIEWS } from "./viewsBrickGarage823263997";
import { BUTTRICK_VIEWS } from "./viewsButtrick";
import { PARTHENON_VIEWS } from "./viewsParthenon";
import { BAKER_BUILDING_VIEWS } from "./viewsBakerBuilding";
import { COOK_OUT_VIEWS } from "./viewsCookOut";
import { CATERPILLAR_VIEWS } from "./viewsCaterpillar";
import { WEST_END_NORTH_VIEWS } from "./viewsWestEndNorth";
import { WESLEY_PLACE_VIEWS } from "./viewsWesleyPlace";
import { AERTSON_MIDTOWN_VIEWS } from "./viewsAertsonMidtown";
import { KIMPTON_AERTSON_VIEWS } from "./viewsKimptonAertson";
import { WEST_END_2525_VIEWS } from "./views2525WestEnd";
import { HOMEWOOD_SUITES_VIEWS } from "./viewsHomewoodSuites";
import { ADELICIA_VIEWS } from "./viewsAdelicia";
import { CENTENNIAL_SPORTSPLEX_VIEWS } from "./viewsCentennialSportsplex";
import { KECK_FREE_ELECTRON_LASER_CENTER_VIEWS } from "./viewsKeckFreeElectronLaserCenter";
import { UNIVERSITY_CLUB_OF_NASHVILLE_VIEWS } from "./viewsUniversityClubOfNashville";
import { B_24TH_ANNEX_VIEWS } from "./viewsB24thAnnex";
import { VETERANS_ADMINISTRATION_VIEWS } from "./viewsVeteransAdministration";

// y values are meters ABOVE THE TERRAIN at that x,z (the harness adds terrain height). level: both count from the ground under the target, or under the camera. Named camera presets for the screenshot harness. Meters, +x east, +y up, +z north, origin at Kirkland Hall.
export interface View { name: string; pos: [number, number, number]; target: [number, number, number]; hour?: number; hfov?: number; eye?: number; level?: true | "camera"; fit?: FitSpot }

// Building centers and outward bearings in the individual Commons fit grids.
const COMMONS: { slug: string; grid: number; u: number; w: number; bearing: number; span: number; height: number }[] = [
  { slug: "west-house", grid: 6.1, u: -821, w: 375.44, bearing: 0, span: 56, height: 15 },
  { slug: "north-house", grid: 6.9, u: -741, w: 385.4, bearing: 180, span: 56, height: 20 },
  { slug: "east-house", grid: 6.1, u: -822, w: 498.72, bearing: 0, span: 56, height: 15 },
  { slug: "gillette-house", grid: 7.2, u: -736, w: 512.8, bearing: 180, span: 58, height: 21 },
  { slug: "memorial-house", grid: 6, u: -784.86, w: 541, bearing: -90, span: 38, height: 15 },
  { slug: "hank-ingram-house", grid: 7.3, u: -754.95, w: 644.5, bearing: -90, span: 68, height: 24 },
  { slug: "stambaugh-house", grid: 6.2, u: -819, w: 585.42, bearing: 0, span: 48, height: 21 },
  { slug: "murray-house", grid: 7.9, u: -833.39, w: 652, bearing: -90, span: 46, height: 19 },
  { slug: "crawford-house", grid: 6.1, u: -853.2, w: 544, bearing: 90, span: 46, height: 23 },
  { slug: "sutherland-house", grid: 6.6, u: -880, w: 592, bearing: 0, span: 48, height: 20 },
  { slug: "center", grid: 5.3, u: -668, w: 575, bearing: 180, span: 64, height: 22 },
];

function commonsViews(): View[] {
  return COMMONS.flatMap(({ slug, grid, u, w, bearing, span, height }) => {
    const [x, z] = gridPoint(grid, u, w);
    const center = slug === "center";
    const view = (angle: string, turn: number, distance: number, eye: number, aim: number, aimDistance = 0): View => {
      const [dx, dz] = gridPoint(grid + bearing + turn, distance, 0);
      const [tx, tz] = gridPoint(grid + bearing, aimDistance, 0);
      return { name: `fit-commons-${slug}-${angle}`, pos: [x + dx, eye, z + dz], target: [x + tx, aim, z + tz] };
    };
    return [
      view("front", 0, span * 0.94, 2.5, height * 0.4),
      view("rear", 180, span * 0.94, 2.5, height * 0.4),
      view("oblique", 38, span * 0.81, height * 1.46, height * 0.4),
      view("rear-oblique", 222, span * 0.82, height * 1.58, height * 0.4),
      view("top", 0, 0.8, span * 1.45, 0),
      view("approach", 0, center ? 34 : 17, 2.0, 4.4, center ? 24 : 6.5),
    ];
  });
}

// Furman Hall: 8 eye-level headings around the building (camera bearing from the center, looking back at it) and 2 birds-eye.
function furmanViews(): View[] {
  const c = toLocal({ lat: 36.147927, lon: -86.801333 });
  const ring = ([0, 45, 90, 135, 180, 225, 270, 315] as const).map((b): View => {
    const r = 40;
    return { name: `fit-furman-${["n", "ne", "e", "se", "s", "sw", "w", "nw"][b / 45]}`, pos: [c.x + r * Math.sin(b * Math.PI / 180), 2.5, c.z + r * Math.cos(b * Math.PI / 180)], target: [c.x, 9, c.z] };
  });
  return [...ring,
    { name: "fit-furman-bird-front", pos: [c.x + 35, 70, c.z - 45], target: [c.x, 8, c.z] },
    { name: "fit-furman-bird-top", pos: [c.x, 120, c.z + 0.5], target: [c.x, 0, c.z] }];
}

// Owen (way/285022929) in its 96.5 grid: +u east toward 21st Ave, +w south. Ring at 70 m around the court plus Earth-matched obliques.
function owenViews(): View[] {
  const at = (u: number, w: number, y: number): [number, number, number] => { const [x, z] = gridPoint(96.5, u, w); return [x, y, z]; };
  const c = at(270, 82, 9);
  const ring = ([0, 45, 90, 135, 180, 225, 270, 315] as const).map((b): View => {
    const r = b === 315 ? 48 : 70, rad = b * Math.PI / 180; // 70 m to the north west is inside the law school
    return { name: `fit-owen-${["n", "ne", "e", "se", "s", "sw", "w", "nw"][b / 45]}`, pos: [c[0] + r * Math.sin(rad), 2.5, c[2] + r * Math.cos(rad)], target: c };
  });
  return [...ring,
    { name: "fit-owen-bird-top", pos: [c[0], 190, c[2] + 0.5], target: [c[0], 0, c[2]] },
    { name: "fit-owen-bird-south", pos: [c[0] + 25, 95, c[2] - 120], target: c },
    { name: "fit-owen-bird-east", pos: [c[0] + 115, 70, c[2] - 10], target: c },
    { name: "fit-owen-bird-nw", pos: [c[0] - 70, 55, c[2] + 60], target: c },
    { name: "fit-owen-street-east", pos: at(322, 85, 1.8), target: at(290, 82, 12) },
    { name: "fit-owen-street-se", pos: at(320, 140, 1.8), target: at(290, 112, 8) },
    { name: "fit-owen-street-ne", pos: at(315, 30, 1.8), target: at(288, 55, 8) },
    { name: "fit-owen-court", pos: at(225, 70, 6), target: at(262, 84, 7) },
    // Court views matched to the user photos: u5 from the path by the glass looking toward the stair bay, u6 from the court mouth looking east
    // past the stair bay to the glass and turret, u1 from high over the north drive looking south.
    { name: "fit-owen-court-tour", pos: at(249.8, 92.7, 1.7), target: at(243.1, 75.1, 3) },
    { name: "fit-owen-court-stairbay", pos: at(237.8, 84.2, 1.6), target: at(258, 78.5, 7) },
    { name: "fit-owen-court-aerial", pos: at(250, 18, 75), target: at(255, 80, 6) },
    { name: "fit-owen-court-top", pos: at(252.15, 79.37, 90), target: at(252.15, 79.9, 0) },
    // Close-ups, 7 m out at 1.8 m: custom doors, the stone pier bays, the brick slots, the hall arches and the terrace steps.
    { name: "fit-owen-door-south", pos: at(274, 130.9, 1.8), target: at(274, 123.9, 2) }, // heights are above local terrain
    { name: "fit-owen-door-porch", pos: at(261.3, 46.7, 6.5), target: at(261.3, 53.7, 6.5) },
    { name: "fit-owen-door-piers", pos: at(311.4, 78, 1.8), target: at(304.4, 78, 6) },
    { name: "fit-owen-door-slots", pos: at(245, 124, 1.8), target: at(245, 117, 6) },
    { name: "fit-owen-door-arches", pos: at(238, 52, 1.8), target: at(244, 58, 6) },
    { name: "fit-owen-terrace", pos: at(311, 128, 1.8), target: at(300, 122, 3) },
    // u8: from the north turnaround up the stair walk between the north end and the Law School; u7: the south forecourt from high to the south east.
    { name: "fit-owen-north-walk", pos: at(280.5, 27, 2.5), target: at(252, 46, 4) },
    { name: "fit-owen-forecourt", pos: at(335, 175, 40), target: at(278, 124, 2) },
    { name: "fit-owen-top-north", pos: at(262, 35, 70), target: at(262, 34.5, 0) },
    { name: "fit-owen-top-south", pos: at(275, 140, 70), target: at(275, 139.5, 0) }];
}

// Law School (relation/7779786) in its 58.6 grid: +u east north east toward 21st Ave, +w south south east toward Owen.
function lawSchoolViews(): View[] {
  const at = (u: number, w: number, y: number): [number, number, number] => { const [x, z] = gridPoint(58.6, u, w); return [x, y, z]; };
  const c = at(178, 131, 8);
  const ring = ([0, 45, 90, 135, 180, 225, 270, 315] as const).map((b): View => {
    const r = [62, 72, 62, 70, 72, 72, 62, 72][b / 45]!, rad = b * Math.PI / 180;
    return { name: `fit-law-school-${["n", "ne", "e", "se", "s", "sw", "w", "nw"][b / 45]}`, pos: [c[0] + r * Math.sin(rad), 2.5, c[2] + r * Math.cos(rad)], target: c };
  });
  return [...ring,
    { name: "fit-law-school-bird-top", pos: [c[0], 190, c[2] + 0.5], target: [c[0], 0, c[2]] },
    { name: "fit-law-school-bird-nw", pos: at(110, 40, 75), target: c }, // 07-earth-low-h135: from the north west over the tall block
    { name: "fit-law-school-bird-e", pos: at(285, 140, 85), target: c }, // 05-earth-h270: from over 21st Ave
    { name: "fit-law-school-owen-side", pos: at(230, 196, 1.8), target: at(195, 176, 6) }, // 10-sv-owen-side
    { name: "fit-law-school-south-west", pos: at(165, 190, 1.8), target: at(150, 180, 5) }, // 11-sv-south, between the Owen hall and its flights
    { name: "fit-law-school-north", pos: at(225, 70, 1.8), target: at(205, 100, 6) }, // 13-sv-north
    { name: "fit-law-school-owen-walk", pos: at(203, 197, 1.8), target: at(182, 182, 4) }, // 10-sv-owen-side framing: Owen flights, planter, lamps
    // Close-ups of the new textures, 7 m out at 1.8 m (the tower one from the drive, the notch is narrower).
    { name: "fit-law-school-circle", pos: at(204, 202, 12), target: at(186, 186, 0) }, // forecourt between Owen and the Law School, from above
    { name: "fit-law-school-circle-low", pos: at(196, 196, 4), target: at(180, 184, 1) },
    { name: "fit-law-school-door-east", pos: at(242, 146.6, 2.5), target: at(212.55, 146.6, 3) }, // user entrance photos 1 to 3
    { name: "fit-law-school-door-west", pos: at(126, 143.7, 1.8), target: at(141.8, 143.7, 5) }, // user entrance photos 4 to 6
    { name: "fit-law-school-door-bays", pos: at(206, 187.4, 1.8), target: at(206, 180.35, 5) },
    { name: "fit-law-school-door-tall", pos: at(152, 187.4, 1.8), target: at(152, 180.35, 5) },
    { name: "fit-law-school-door-north", pos: at(166.5, 75.9, 1.8), target: at(166.5, 82.9, 6) },
    { name: "fit-law-school-door-stair", pos: at(207, 99, 1.8), target: at(202, 106, 1) }, // north flight, cheek walls and rails
    { name: "fit-law-school-door-tower", pos: at(207, 107, 1.8), target: at(196.7, 114.3, 6) }];
}

function peabodyView(name: string, grid: number, eye: [number, number, number], aim: [number, number, number]): View {
  const point = ([u, w, y]: [number, number, number]): [number, number, number] => {
    const [x, z] = gridPoint(grid, u, w);
    return [x, y, z];
  };
  return { name: `fit-peabody-${name}`, pos: point(eye), target: point(aim) };
}


// Calhoun Hall fit views: center at grid (u -92, w 130), 8 headings at 2.5 m eye height plus 2 birds-eye.
const CALHOUN_VIEWS: View[] = (() => {
  const [cx, cz] = gridPoint(5.2, -92, 130);
  const names = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];
  const eye = names.map((n, i): View => {
    if (n === "w") { const [dx, dz] = gridPoint(5.2, -92.5, 98); return { name: "fit-calhoun-w", pos: [dx, 2.5, dz], target: gridPoint(5.2, -92.5, 118).flatMap((v, j) => j ? [4, v] : [v]) as [number, number, number] }; } // 20 m west of the door (mid west face), facing it
    const b = i * 45 * Math.PI / 180;
    return { name: `fit-calhoun-${n}`, pos: [cx + Math.sin(b) * 52, 2.5, cz + Math.cos(b) * 52], target: [cx, 9, cz] };
  });
  return [...eye,
    { name: "fit-calhoun-bird-top", pos: [cx, 80, cz - 1], target: [cx, 0, cz] }, // 80 m: at 120 m the fog hid the plan
    { name: "fit-calhoun-bird-oblique", pos: [cx - 50, 55, cz - 50], target: [cx, 8, cz] },
    // East gable arch head on: eye level, 30 m due east of the east wing (grid u -93.5), facing west.
    { name: "fit-calhoun-east-arch", pos: [...gridPoint(5.2, -93.5, 179.4)].flatMap((v, j) => j ? [2.5, v] : [v]) as [number, number, number], target: [...gridPoint(5.2, -93.5, 150.2)].flatMap((v, j) => j ? [10, v] : [v]) as [number, number, number] },
    // Stone portico at the SE corner of the east wing (grid u -104.8, w 149.4): 15 m to the south-east at 1.8 m, facing the corner.
    (() => { const [sx, sz] = gridPoint(5.2, -104.8, 149.4); const d = 15 / Math.SQRT2; return { name: "fit-calhoun-portico", pos: [sx + d, 1.8, sz - d], target: [sx, 3, sz] } as View; })(),
    // Google Earth matches. ge-east-low-h270 (target 36.147242,-86.80124 on the gable bay, tilt 84, heading 270): Earth reports the
    // camera at 189 m over ground near 165 m, about 24 m over the ground under it, and the frame centre falls on the bay parapet
    // shoulders (about 20.5 m over the building base) with the facade verticals parallel, so the camera looks about 6 deg down from
    // about 22.5 m. The game lens is much wider (70 deg vertical, about 102 deg across against Earth's about 55), so the camera is
    // moved in along the same line to 18.8 m, where the 11.2 m bay fills the same 26 percent of the frame width as in the photo.
    // Heights: the target ground is 0.38 m over the base and the camera ground 0.76 m under it (terrain bins), so y is 20.1 at the
    // target and 23.2 at the camera. ge-portico-se-h315-t72 (target the wing SE corner, 45 m, tilt 72, heading 315: 42.8 m out toward
    // the south-east, 18 deg down) keeps the earlier clamp of about 20 m over the grade.
    (() => { const t = toLocal({ lat: 36.147242, lon: -86.80124 }); return { name: "fit-calhoun-ge-e", pos: [t.x + 18.8, 23.2, t.z], target: [t.x, 20.1, t.z] } as View; })(),
    // Close look at the east gable arch for zoom-east-gable-arch.jpg: 20 m east of the bay front (grid u -93.5, w 150.5) at 15 m
    // over the base, aimed at the arch centre (about 19.2 m over the base). Ground there is 0.8 m under the base and 0.37 m over it
    // at the bay (terrain bins), so y is 15.8 at the camera and 18.8 at the target.
    { name: "fit-calhoun-gable-arch", pos: [...gridPoint(5.2, -93.5, 170.5)].flatMap((v, j) => j ? [15.8, v] : [v]) as [number, number, number], target: [...gridPoint(5.2, -93.5, 150.5)].flatMap((v, j) => j ? [18.8, v] : [v]) as [number, number, number], hour: 12 }, // midday: the face is lit with no cast shadows across it (the references are evenly lit; 8 and 10 throw shadows)
    (() => { const t = toLocal({ lat: 36.147134, lon: -86.801257 }); const run = 45 * Math.sin(72 * Math.PI / 180), d = run / Math.SQRT2, fall = run * Math.tan(18 * Math.PI / 180); return { name: "fit-calhoun-ge-se", pos: [t.x + d, 20, t.z - d], target: [t.x, 20 - fall, t.z] } as View; })(),
    // The breezeway on grid line w 143.8 (south arch at u -104.8, north arch at u -81.2). Ground over the building base: 1.7 at the
    // south sidewalk (u -117.4), 1.1 and 0.4 at the mouths, -0.8 at u -60, 2.0 at u -125, so targets are set for a near level gaze.
    ...(() => {
      const at = (u: number, w: number, y: number): [number, number, number] => { const [x, z] = gridPoint(5.2, u, w); return [x, y, z]; };
      return [
        { name: "fit-calhoun-passage-s", pos: at(-116.8, 143.8, 1.7), target: at(-60, 143.8, 3.0), hour: 12 }, // 12 m south of the south arch, on the walk
        { name: "fit-calhoun-passage-n", pos: at(-69.2, 143.8, 1.7), target: at(-125, 143.8, 0.3), hour: 12 }, // 12 m north of the north arch
        { name: "fit-calhoun-passage-in", pos: at(-101.5, 143.2, 1.7), target: at(-80, 144.5, 2.2), hour: 12 }, // in the porch looking north: mural left, east arch right
        { name: "fit-calhoun-passage-top", pos: at(-91, 185, 42), target: at(-91, 143.8, 0), hour: 12 }, // from the east, 45 deg down: both walks reach their sidewalks
      ] satisfies View[];
    })()];
})();

// Garland Hall: 8 eye-level headings on an ellipse around the center in grid 6.6, plus two birds-eye views.
function garlandViews(): View[] {
  const grid = 6.6, cu = -170, cw = 140;
  const at = (u: number, w: number, y: number): [number, number, number] => { const [x, z] = gridPoint(grid, u, w); return [x, y, z]; };
  const names = ["south", "south-east", "east", "north-east", "north", "north-west", "west", "south-west"];
  const eye = names.map((angle, i): View => {
    const a = (i * 45 * Math.PI) / 180;
    return { name: `fit-garland-${angle}`, pos: at(cu - Math.cos(a) * 55, cw + Math.sin(a) * 55, 2.5), target: at(cu, cw, 14) };
  });
  return [...eye,
    { name: "fit-garland-addition", pos: at(-200, 182, 10), target: at(-173, 156, 11), hour: 9 },
    { name: "fit-garland-portal", pos: at(-175.3, 102, 3.4), target: at(-171.5, 123.2, 8), hour: 15 },
    { name: "fit-garland-bird-west", pos: at(cu + 30, cw - 70, 75), target: at(cu, cw, 4) },
    // Straight down with north at the top of the frame, like earth-topdown: the eye sits a hair south of the target.
    { name: "fit-garland-bird-overhead", pos: ((p) => [p[0], 150, p[2] - 1.5] as [number, number, number])(at(cu, cw, 0)), target: at(cu, cw, 0) },
    ...garlandEarthViews(),
    // Close look at the south brick pavilion and its glazed joint, 30 m out at 3 m.
    { name: "fit-garland-south-close", pos: at(-226, 151, 3), target: at(-196, 151, 10), hour: 14 },
    // Matches web IMG_0901: eye height north-east of the north end, looking south-west at the glazed corner with the red
    // wing receding on the left and the historic north pavilion's gable on the right.
    { name: "fit-garland-photo-0901", pos: at(-129, 164.6, 1.7), target: at(-155, 150, 11), hour: 10 },
    // Matches web img0897: north of the north end looking south at the glass behind the pavilion.
    { name: "fit-garland-photo-0897", pos: at(-118, 136, 1.7), target: at(-150, 146, 9), hour: 10 },
    // Eye positions of the user's walking video (December 2026): south face, east return and red wing, ground floor glass,
    // glass end with the historic gable, and the lobby doors.
    { name: "fit-garland-video-013", pos: at(-221, 160, 1.6), target: at(-198, 144, 9.5), hour: 12 },
    { name: "fit-garland-video-021", pos: at(-213.8, 161.5, 1.6), target: at(-196, 152, 10.5), hour: 12 },
    { name: "fit-garland-video-064", pos: at(-183, 161.2, 1.6), target: at(-172, 156, 5.5), hour: 11 },
    { name: "fit-garland-video-075", pos: at(-172, 167, 1.6), target: at(-164, 156, 4), hour: 11 },
    { name: "fit-garland-video-103", pos: at(-150.5, 161.4, 1.6), target: at(-152, 156, 3.6), hour: 11 },
    { name: "fit-garland-video-109", pos: at(-146.5, 161, 1.6), target: at(-148, 143, 4.5), hour: 10 },
    { name: "fit-garland-video-116", pos: at(-141.5, 152, 1.7), target: at(-147, 142.5, 3.2), hour: 13 },
    // Rock garden (shared/garlandGarden), walking north from the pavilion terrace to the plaza. Numbers are the matching
    // half seconds of the user's garden video; top looks straight down.
    { name: "fit-garland-garden-028", pos: at(-208.0, 160.4, 1.7), target: at(-190.0, 161.8, 1), hour: 12.2, hfov: 70 },
    { name: "fit-garland-garden-033", pos: at(-203.0, 160.6, 1.7), target: at(-188.0, 161.0, 0.6), hour: 12.2, hfov: 70 },
    { name: "fit-garland-garden-043", pos: at(-196.5, 162.6, 1.7), target: at(-192.5, 165.0, 0.4), hour: 12.2, hfov: 70 },
    { name: "fit-garland-garden-053", pos: at(-190.5, 163.0, 1.7), target: at(-172.0, 161.0, 1), hour: 12.2, hfov: 70 },
    { name: "fit-garland-garden-067", pos: at(-179.0, 163.0, 1.7), target: at(-164.0, 161.5, 0.8), hour: 12.2, hfov: 70 },
    { name: "fit-garland-garden-075", pos: at(-172.5, 161.8, 1.7), target: at(-162.0, 157.5, 1.6), hour: 12.2, hfov: 70 },
    { name: "fit-garland-garden-083", pos: at(-166.0, 160.5, 1.7), target: at(-156.0, 164.0, 0.6), hour: 12.2, hfov: 70 },
    { name: "fit-garland-garden-089", pos: at(-164.0, 160.3, 1.7), target: at(-152.0, 160.0, 0.6), hour: 12.2, hfov: 70 },
    { name: "fit-garland-garden-105", pos: at(-147.5, 159.2, 1.7), target: at(-139.0, 161.0, 0.4), hour: 12.2, hfov: 70 },
    { name: "fit-garland-garden-113", pos: at(-146.5, 156.5, 1.7), target: at(-144.0, 143.0, 1.4), hour: 12.2, hfov: 70 },
    { name: "fit-garland-garden-top", pos: at(-172.0, 162.0, 75), target: at(-171.5, 162.0, 0), hour: 12.2, hfov: 70 }];
}

// Matches for the Google Earth obliques in the private reference folder (earth-oblique-h<heading>, range 110 m, tilt 68):
// camera on the opposite bearing from the Earth centre 36.14653, -86.80148, at the same 22 degree look-down. The game
// camera is much wider than Earth's, so the range is cut to 55 m (51 m out, 21 m up) to frame the building the same way.
function garlandEarthViews(): View[] {
  const c = toLocal({ lat: 36.14653, lon: -86.80148 });
  return ([0, 225, 270, 315] as const).map((heading): View => {
    const b = ((heading + 180) * Math.PI) / 180;
    return { name: `fit-garland-earth-h${heading}`, pos: [c.x + Math.sin(b) * 51, 22.6, c.z + Math.cos(b) * 51], target: [c.x, 2, c.z], hour: 11 };
  });
}

// Divinity School and Benton Chapel (shared/fitDivinity.ts), grid 5.4, complex centre about (u -171, w 204). Eight eye-level
// headings, each pulled in or out to stay clear of Garland Hall (west), Owen (north-east) and the Heard Library (south-east);
// the west one stands south of Garland and looks up the walk face. Two birds-eye, the white brick walk along the west wing,
// close-ups of the custom textures and doors, and matches for the Google Earth obliques.
function divinityViews(): View[] {
  const grid = 5.4, cu = -171, cw = 204;
  const at = (u: number, w: number, y: number): [number, number, number] => { const [x, z] = gridPoint(grid, u, w); return [x, y, z]; };
  const centre = at(cu, cw, 12);
  const ring: [string, number, number][] = [["south", -222, 200], ["south-east", -215, 250], ["east", -172, 262], ["north-east", -130, 262],
    ["north", -122, 200], ["north-west", -125, 150], ["west", -209, 158], ["south-west", -225, 165]];
  return [
    ...ring.map(([angle, u, w]): View => ({ name: `fit-divinity-${angle}`, pos: at(u, w, 2.5), target: angle === "west" ? at(-175, 168, 8) : centre })),
    { name: "fit-divinity-bird-south-west", pos: at(cu - 60, cw - 60, 70), target: at(cu, cw, 4) },
    { name: "fit-divinity-bird-overhead", pos: ((p) => [p[0], 160, p[2] - 1.5] as [number, number, number])(at(cu, cw, 0)), target: at(cu, cw, 0) },
    // On the white brick walk (w 159.7..161.9 at the south end, 160.6..162.8 at the north in this grid), looking north along the wing.
    { name: "fit-divinity-walk", pos: at(-197, 161, 1.7), target: at(-155, 163.6, 6), hour: 11 },
    { name: "fit-divinity-walk-south", pos: at(-152, 161.9, 1.7), target: at(-195, 162.2, 5), hour: 15 },
    // Custom textures and doors, 7 m out at 1.8 m (the pierced screen and tower are high, so those look up from farther out).
    { name: "fit-divinity-door-north", pos: at(-138, 190.75, 1.8), target: at(-145, 190.75, 4), hour: 11 },
    { name: "fit-divinity-door-chapel", pos: at(-207, 216.25, 1.8), target: at(-199.9, 216.25, 6), hour: 14 },
    // Matches for the 2026-12 photos taken on the walk to Central Library.
    { name: "fit-divinity-chapel-front", pos: at(-244.6, 214.2, 1.65), target: at(-201.6, 216, 9.2), hour: 14 },
    { name: "fit-divinity-library-walk", pos: at(-243, 212.4, 1.65), target: at(-203, 218.5, 4.6), hour: 14 },
    { name: "fit-divinity-cloister", pos: at(-222, 190, 2), target: at(-198, 193, 4), hour: 14 },
    { name: "fit-divinity-door-east", pos: at(-162.35, 251.4, 1.8), target: at(-162.35, 244.4, 2), hour: 9 },
    { name: "fit-divinity-pierced", pos: at(-183, 242, 8), target: at(-180, 223, 15), hour: 9 },
    { name: "fit-divinity-tower", pos: at(-185, 190, 18), target: at(-171.6, 208.5, 28), hour: 11 },
    ...divinityEarthViews(),
  ];
}

// Matches for the Google Earth obliques in data/reference/divinity (oblique-h<heading>, 170 m out, tilt 62): camera on the
// opposite bearing from the complex centre at the same 28 degree look-down, range halved like the Garland matches.
function divinityEarthViews(): View[] {
  const [cx, cz] = gridPoint(5.4, -171, 204);
  return ([0, 45, 90, 135, 180, 225, 270, 315] as const).map((heading): View => {
    const b = ((heading + 180) * Math.PI) / 180, range = 85, down = (28 * Math.PI) / 180;
    const out = range * Math.cos(down);
    return { name: `fit-divinity-earth-h${String(heading).padStart(3, "0")}`, pos: [cx + Math.sin(b) * out, range * Math.sin(down), cz + Math.cos(b) * out], target: [cx, 2, cz], hour: 11 };
  });
}

// Matches for Google Earth obliques: camera on the opposite bearing from the centre at the oblique's look-down, range halved like the
// Divinity matches (the frames were taken 170 to 200 m out at tilt 65, so 25 degrees down).
function earthViews(prefix: string, grid: number, u: number, w: number, headings: readonly number[], range: number, downDeg = 25): View[] {
  const [cx, cz] = gridPoint(grid, u, w);
  return headings.map((heading): View => {
    const b = ((heading + 180) * Math.PI) / 180, down = (downDeg * Math.PI) / 180, out = range * Math.cos(down);
    return { name: `${prefix}-earth-h${String(heading).padStart(3, "0")}`, pos: [cx + Math.sin(b) * out, range * Math.sin(down), cz + Math.cos(b) * out], target: [cx, 8, cz], hour: 11 };
  });
}

// Benson Science Hall and Old Central (shared/fitBenson.ts). Benson grid 64.4, Old Central grid 70.8. The pair centre is the README
// camera point (36.147076, -86.80221). Eight eye-level headings 45 m out round the pair (named for where the camera stands), two
// birds-eye, close-ups of the doors and the tower, and matches for every Google Earth frame in data/reference/benson.
function bensonViews(): View[] {
  const b = (u: number, w: number, y: number): [number, number, number] => { const [x, z] = gridPoint(64.4, u, w); return [x, y, z]; };
  const o = (u: number, w: number, y: number): [number, number, number] => { const [x, z] = gridPoint(70.8, u, w); return [x, y, z]; };
  const pair = toLocal({ lat: 36.147076, lon: -86.80221 }), benson = toLocal({ lat: 36.1471259, lon: -86.8020690 });
  const central = toLocal({ lat: 36.1470272, lon: -86.8023583 }), link = b(-10.5, 139, 0);
  const centre: [number, number, number] = [pair.x, 10, pair.z];
  const ring = (["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"] as const).map((angle, i): View => {
    const a = (i * 45 * Math.PI) / 180;
    return { name: `fit-benson-${angle}`, pos: [pair.x + Math.sin(a) * 45, 2.5, pair.z + Math.cos(a) * 45], target: centre };
  });
  // Earth frame matches: camera on the opposite bearing at the frame's look-down (90 minus tilt), at the frame's full range (a
  // halved range as for Divinity framed the pair about 1.8 times larger than these frames do).
  const earth = (name: string, c: { x: number; z: number }, heading: number, range: number, tilt: number, aimY: number): View => {
    const r = ((heading + 180) * Math.PI) / 180, down = ((90 - tilt) * Math.PI) / 180, out = range * Math.cos(down);
    return { name, pos: [c.x + Math.sin(r) * out, range * Math.sin(down) + aimY, c.z + Math.cos(r) * out], target: [c.x, aimY, c.z], hour: 11 };
  };
  const h = (n: number): string => String(n).padStart(3, "0");
  return [
    ...ring,
    { name: "fit-benson-bird-south-west", pos: [pair.x - 45, 60, pair.z - 45], target: [pair.x, 6, pair.z] },
    { name: "fit-benson-bird-overhead", pos: [pair.x, 140, pair.z - 1.5], target: [pair.x, 0, pair.z] },
    { name: "fit-benson-door-front", pos: b(28.3, 139.5, 1.8), target: b(21.3, 139.5, 3.5), hour: 10 },
    { name: "fit-benson-door-oldcentral", pos: o(-21.9, 136, 1.8), target: o(-12, 136, 3), hour: 15 },
    { name: "fit-benson-tower", pos: b(48, 139.5, 22), target: b(16.7, 139.5, 26), hour: 10 },
    // Close-ups for the parts that read small from the Earth ranges: south mansard dormers, the darker basement band with its water
    // table on the north-east corner, and the terrace at Old Central's floor height north of the join.
    { name: "fit-benson-mansard", pos: b(2, 172, 24), target: b(0, 146, 15.5), hour: 13 },
    { name: "fit-benson-basement", pos: b(34, 116, 2.2), target: b(19, 128, 2), hour: 10 },
    { name: "fit-benson-terrace", pos: b(4, 112, 4.5), target: b(-10, 127, 2), hour: 10 },
    ...[0, 45, 90, 135, 180, 225, 270, 315].map((n) => earth(`fit-benson-earth-h${h(n)}`, pair, n, 150, 62, 2)),
    ...[45, 135, 225, 315].map((n) => earth(`fit-benson-earth-low-h${h(n)}`, pair, n, 95, 76, 6)),
    ...[60, 240].map((n) => earth(`fit-benson-earth-link-h${h(n)}`, { x: link[0], z: link[2] }, n, 55, 74, 8)),
    earth("fit-benson-earth-benson-h000", benson, 0, 90, 70, 6),
    ...[90, 180, 270].map((n) => earth(`fit-benson-earth-benson-h${h(n)}`, benson, n, 120, 68, 6)),
    // h270 looks west over Benson, so at 110 m the camera sits beside the tower; the retried frame is wider anyway.
    ...[0, 90, 180, 270].map((n) => earth(`fit-benson-earth-oldcentral-h${h(n)}`, central, n, n === 270 ? 170 : 110, 68, 4)),
  ];
}

// Olin Hall (shared/campusFitsAcademic.ts), grid 6.4, centre about (u -603, w -152). The Science and Engineering Building stands
// against the west face, so the west camera looks along the fins from Garland Ave and the south-west one from Highland.
function olinViews(): View[] {
  const grid = 6.4, cu = -603, cw = -152;
  const at = (u: number, w: number, y: number): [number, number, number] => { const [x, z] = gridPoint(grid, u, w); return [x, y, z]; };
  const centre = at(cu, cw, 15);
  const ring: [string, number, number][] = [["south", -662, -152], ["south-east", -648, -108], ["east", -603, -104], ["north-east", -558, -110],
    ["north", -545, -152], ["north-west", -560, -186], ["west", -576, -178], ["south-west", -652, -186]];
  return [
    ...ring.map(([angle, u, w]): View => ({ name: `fit-olin-hall-${angle}`, pos: at(u, w, 2.5), target: angle === "west" ? at(-606, -166, 14) : centre })),
    { name: "fit-olin-hall-bird-south-west", pos: at(cu - 60, cw - 60, 70), target: at(cu, cw, 10) },
    { name: "fit-olin-hall-bird-overhead", pos: ((p) => [p[0], 150, p[2] - 1.5] as [number, number, number])(at(cu, cw, 0)), target: at(cu, cw, 0) },
    // Close-ups of the custom facades and the south doors.
    { name: "fit-olin-hall-fins", pos: at(-636, -168, 3), target: at(-606, -164, 14), hour: 15 },
    { name: "fit-olin-hall-pylons", pos: at(-610, -122, 4), target: at(-604, -142, 16), hour: 9 },
    { name: "fit-olin-hall-door-south", pos: at(-634.5, -150, 1.8), target: at(-627, -151, 2.5), hour: 12 },
    // Matches user-fins-and-pylons: low from Garland to the north-west, the pylon tower left and the fin face receding right.
    { name: "fit-olin-hall-user-three-quarter", pos: at(-560, -192, 2), target: at(-600, -163, 17), hour: 11 },
    ...earthViews("fit-olin-hall", grid, cu, cw, [0, 45, 135, 180, 225, 270, 315], 100),
    // h090 looks east from over the Science and Engineering Building, so its camera stands far enough out to clear that roof.
    ...earthViews("fit-olin-hall", grid, cu, cw, [90], 175),
    // ge-low-nw: tilt 75, 80 m out, heading 340.
    ...earthViews("fit-olin-hall-low", grid, cu, cw, [340], 40, 15),
  ];
}

// Science and Engineering Building and The Wond'ry, grid 8, centre about (u -613, w -195). Olin closes the east side, so the east
// camera stands on Garland by the drum and looks back at the arched entry.
function esbViews(): View[] {
  const grid = 8, cu = -613, cw = -195;
  const at = (u: number, w: number, y: number): [number, number, number] => { const [x, z] = gridPoint(grid, u, w); return [x, y, z]; };
  const centre = at(cu, cw, 15);
  const ring: [string, number, number][] = [["south", -652, -195], ["south-east", -650, -150], ["east", -574, -142], ["north-east", -565, -168],
    ["north", -560, -195], ["north-west", -572, -246], ["west", -613, -252], ["south-west", -656, -246]];
  return [
    ...ring.map(([angle, u, w]): View => ({ name: `fit-esb-wondry-${angle}`, pos: at(u, w, 2.5), target: angle === "east" ? at(-592, -164, 8) : centre })),
    { name: "fit-esb-wondry-bird-south-west", pos: at(cu - 75, cw - 75, 85), target: at(cu, cw, 10) },
    { name: "fit-esb-wondry-bird-overhead", pos: ((p) => [p[0], 180, p[2] - 1.5] as [number, number, number])(at(cu, cw, 0)), target: at(cu, cw, 0) },
    // Close-ups of the custom facades and doors.
    { name: "fit-esb-wondry-door-wondry", pos: at(-582.5, -162.5, 1.8), target: at(-592.9, -160, 3.5), hour: 12 },
    { name: "fit-esb-wondry-door-patio", pos: at(-610.5, -234, 4.5), target: at(-609.2, -225.5, 4.5), hour: 12 },
    { name: "fit-esb-wondry-west-fins", pos: at(-600, -245, 3), target: at(-615, -226, 14), hour: 15 },
    { name: "fit-esb-wondry-south-podium", pos: at(-652, -205, 1.8), target: at(-637, -207, 6), hour: 12 },
    ...fitViews("esb-wondry", { grid, u: -611, w: -195, reach: 80, height: 43.8 }),
    streetView("esb-wondry", 1, "@36.1426597,-86.8059849,167a,90y,348h,105t"), // south wall from Highland
    streetView("esb-wondry", 2, "@36.1430808,-86.8065202,166a,90y,98h,105t"), // 25th Avenue
    streetView("esb-wondry", 3, "@36.1433971,-86.8058587,167a,90y,173h,105t"), // Garland
    streetView("esb-wondry", 4, "@36.1426947,-86.8064128,165a,90y,50h,105t"), // Highland and 25th
    // IMG_5375, looking across Garland at the pavilion and the glass corner above the columns.
    { name: "fit-esb-wondry-garland-start", pos: at(-543.2, -256.5, 1.8), target: at(-591, -210.8, 16.3), hfov: 60, hour: 13 },
    { name: "fit-esb-wondry-garland-end", pos: at(-547.1, -260.1, 1.8), target: at(-579.4, -215.6, 14.6), hfov: 57.6, hour: 13 },
  ];
}

// Featheringill / Jacobs Hall: center at grid (u -368, w 8) in grid 5.9, local about (-30, -367). 8 eye-level headings
// (camera bearing from the center, looking back) plus 2 birds-eye. Reaches keep each sight line clear of neighbours
// (Vaughn Home and Bryan Building crowd the north court, so n and nw stand inside it).
function featheringillViews(): View[] {
  const c = toLocal({ lat: 36.144893, lon: -86.80314 });
  const reach: Record<string, number> = { n: 44, ne: 100, e: 70, se: 85, s: 60, sw: 85, w: 56, nw: 34 };
  // Door close-ups: 7 m out along each door's outward axis, 1.8 m up, looking at the door.
  const doorView = (name: string, u: number, w: number, axis: "u" | "w", sign: 1 | -1): View => {
    const [x, z] = gridPoint(5.9, u, w), [nx, nz] = axis === "w" ? gridPoint(5.9, 0, sign) : gridPoint(5.9, sign, 0);
    return { name: `fit-featheringill-door-${name}`, pos: [x + nx * 7, 1.8, z + nz * 7], target: [x, 2.2, z] };
  };
  const doors = [
    doorView("atrium-north", -370.3, 32.8, "u", 1), doorView("jacobs-east", -336.1, 52.8, "w", 1),
    doorView("jacobs-west", -337.5, 36.4, "w", -1), doorView("westbay", -427.3, -29.85, "u", -1),
    doorView("tower-passage", -409.7, 39.4, "u", -1), doorView("northwest", -367.3, -17.85, "u", 1),
    doorView("southwest", -407.1, -16.7, "u", -1), doorView("patio", -408, 6.95, "u", -1),
    doorView("north-stair", -317.6, 36.4, "w", -1), doorView("court-ramp", -366.3, 14, "u", 1),
  ];
  const oblique = (name: string, u: number, w: number, up: number, tu: number, tw: number, ty: number): View => {
    const [x, z] = gridPoint(5.9, u, w), [tx, tz] = gridPoint(5.9, tu, tw);
    return { name: `fit-featheringill-${name}`, pos: [x, up, z], target: [tx, ty, tz] };
  };
  const eye = (["n", "ne", "e", "se", "s", "sw", "w", "nw"] as const).map((angle, i): View => {
    const [dx, dz] = gridPoint(5.9 + i * 45, reach[angle]!, 0);
    return { name: `fit-featheringill-${angle}`, pos: [c.x + dx, 2.5, c.z + dz], target: [c.x, 9, c.z] };
  });
  return [
    oblique("south-front", -423, -16.5, 2.7, -408, 9, 8.4),
    oblique("tower-west", -419, 22, 2, -406.7, 38, 12),
    oblique("bird-south", -467, 10, 70, -379, 9, 6),
    oblique("tower-top", -388, 62, 37, -406.7, 39.4, 19),
    oblique("under-tower", -409.3, 39.4, 1.67, -403.7, 39.4, 1.75),
    { ...oblique("bryan-0", -358.7, -17.85, 1.6, -367.3, -17.85, 3), hfov: 85 },
    { ...oblique("bryan-1", -358, -23, 1.65, -367.3, -17.85, 3.6), hfov: 85 },
    oblique("cafe", -360, 33.3, 2.2, -370.3, 30.4, 4.3),
    oblique("patio-north", -359.6, 34.9, 1.9, -370.3, 31.1, 3.5),
    oblique("patio-north-overview", -350, 22, 13, -364, 28, 1),
    oblique("patio-south", -413.2, 20.65, 1.85, -409.9, 14.5, 2.5),
    oblique("patio-south-overview", -425, 5, 10, -410, 12, 1.5),
    oblique("walk", -352, 30.7, 1.9, -341, 35.9, 2.3),
    oblique("dock", -386, -48, 2.1, -397, -39.1, 2.93),
    oblique("arches", -394, 66, 2, -394, 52.8, 6.5),
    ...eye, ...doors,
    { name: "fit-featheringill-bird-top", pos: [c.x, 190, c.z + 0.5], target: [c.x, 0, c.z] },
    { name: "fit-featheringill-bird-oblique", pos: [c.x + 70, 75, c.z + 85], target: [c.x, 8, c.z] }];
}

// Stevenson Center complex and Mathematics, grid 5.5 (u north, w east). Eye views stand at the Street View spots where they exist
// (s tank, w glass link, n Mathematics entry); the rest are picked to clear Engineering to the west and the medical blocks to the east.
function stevensonViews(): View[] {
  const at62 = (u: number, w: number, y: number): [number, number, number] => { const [x, z] = gridPoint(6.2, u, w); return [x, y, z]; };
  const at = (u: number, w: number, y: number): [number, number, number] => { const [x, z] = gridPoint(5.5, u, w); return [x, y, z]; };
  const eye: [string, number, number, number, number, number][] = [ // angle, eye u, w, aim u, w, aim height
    ["n", -282, 135, -330, 135, 12], ["ne", -284, 170, -345, 140, 18], ["e", -390, 182, -385, 120, 14], ["se", -452, 122, -420, 105, 10],
    ["s", -475, 96, -410, 100, 14], ["sw", -465, 58, -410, 100, 14], ["w", -393, 62, -393, 100, 9], ["nw", -340, 75, -370, 115, 14]];
  const door = (name: string, u: number, w: number, du: number, dw: number): View => ({ name: `fit-stevenson-door-${name}`, pos: at(u + du * 7, w + dw * 7, 1.8), target: at(u, w, 2.2) });
  return [...eye.map(([a, u, w, tu, tw, ty]): View => ({ name: `fit-stevenson-${a}`, pos: at(u, w, 2.5), target: at(tu, tw, ty) })),
    { name: "fit-stevenson-wall", pos: at(-278, 190, 5), target: at(-300, 180, 1) },
    { name: "fit-stevenson-wall-corner", pos: at(-288, 214, 5), target: at(-302, 192, 1.5) },
    { name: "fit-stevenson-math-front", pos: at(-272, 145, 3), target: at(-305, 145, 5) },
    { name: "fit-stevenson-math-walk", pos: at(-290, 164, 2.2), target: at(-296, 125, 1) },
    door("link", -393.05, 93.7, 0, -1), door("math", -307.3, 134.7, 1, 0),
    { name: "fit-stevenson-wall-stair", pos: at(-290, 166, 7), target: at(-303, 183, 1) },
    { name: "fit-stevenson-wall-stairtop", pos: at(-303.3, 182, 18), target: at(-303, 182, 0) },
    ...([["east", 90], ["north", 0], ["northwest", 320], ["south", 170]] as const).map(([n, b]): View => ({ name: `fit-nmr-${n}`, pos: at(-309.8 + 25 * Math.cos((b * Math.PI) / 180), 95.6 + 25 * Math.sin((b * Math.PI) / 180), 3), target: at(-309.8, 95.6, 3.5) })),
    { name: "fit-plaza-top", pos: at(-348.3, 98, 70), target: at(-348, 98, 0) },
    { name: "fit-plaza-nw", pos: at(-318, 66, 24), target: at(-355, 103, 0) },
    { name: "fit-plaza-eye", pos: at(-326, 90, 2.4), target: at(-352, 101, 1) },
    { name: "fit-nmr-above", pos: at(-318, 130, 32), target: at(-309.8, 95.6, 4) },
    { name: "fit-stevenson-math-fence", pos: at(-278, 112, 14), target: at(-303, 140, 0) },
    { name: "fit-stevenson-bird-top", pos: at(-375, 125, 230), target: at(-374, 125, 0) },
    { name: "fit-stevenson-bird-oblique", pos: at(-470, 40, 85), target: at(-385, 115, 12) },
    { name: "fit-stevenson-chem-bow", pos: at(-285, 175, 55), target: at(-345, 135, 25) },
    { name: "fit-stevenson-slab-roof", pos: at(-335, 65, 80), target: at(-390, 110, 30) },
    { name: "fit-stevenson-yard", pos: at(-470, 130, 70), target: at(-410, 128, 0) },
    { name: "fit-stevenson-yard-steps", pos: at(-399, 163, 4), target: at(-388, 157, 0.5) },
    { name: "fit-stevenson-chem-east", pos: at(-362, 225, 55), target: at(-360, 145, 27) },
    { name: "fit-stevenson-chem-east-low", pos: at(-384, 166, 31), target: at(-345, 147, 38) },
    { name: "fit-stevenson-mb-west", pos: at(-300, 130, 70), target: at(-343, 188, 27) },
    { name: "fit-stevenson-mb-east", pos: at(-375, 258, 68), target: at(-340, 190, 27) },
    { name: "fit-nursing-top", pos: at62(-326, 262, 190), target: at62(-325, 262, 0) },
    { name: "fit-nursing-front", pos: at62(-320, 312, 7), target: at62(-320, 262, 10) },
    { name: "fit-nursing-oblique", pos: at62(-345, 345, 75), target: at62(-320, 265, 6) },
    { name: "fit-nursing-porch", pos: at62(-308, 278, 2), target: at62(-315, 263, 5) },
    { name: "fit-nursing-entry", pos: at62(-309, 291, 5), target: at62(-311, 262, 8) },
    { name: "fit-nursing-roofs", pos: at62(-255, 185, 85), target: at62(-322, 248, 12) },
    { name: "fit-nurcourt-lawn", pos: at62(-345, 214, 8), target: at62(-346, 240, 4) },
    { name: "fit-nurcourt-walk", pos: at62(-359.3, 220, 2), target: at62(-359.5, 245, 2.5) },
    { name: "fit-nurcourt-alley", pos: at62(-363.8, 246, 3.2), target: at62(-363.8, 285, 3) },
    { name: "fit-nurcourt-above", pos: at62(-320, 195, 45), target: at62(-352, 240, 0) },
    { name: "fit-nurcourt-through", pos: at62(-363.7, 266, 7.6), target: at62(-362.8, 225, 1.8) },
    { name: "fit-nurcourt-corner", pos: at62(-364, 232, 3), target: at62(-357, 248, 1) },
    { name: "fit-nurcourt-nook", pos: at62(-364.5, 237, 4), target: at62(-360.5, 248, 0) },
    { name: "fit-nurcourt-nooktop", pos: at62(-364, 246, 16), target: at62(-359, 245.5, 0) },
    { name: "fit-nurcourt-joint", pos: at62(-345, 232, 14), target: at62(-345, 212, 0) },
    { name: "fit-stevenson-courtyard", pos: at(-340, 160, 13), target: at(-352, 176, 0) },
    { name: "fit-stevenson-patio", pos: at(-398, 172, 30), target: at(-358, 170, 0) },
    { name: "fit-stevenson-patio-steps", pos: at(-366, 166, 1.7), target: at(-381, 188, 1.5) },
    { name: "fit-stevenson-north-terrace", pos: at(-336, 186, 12), target: at(-326, 164, 0) },
    { name: "fit-stevenson-underpass", pos: at(-350, 209, 1.7), target: at(-351, 170, 2.2) },
    { name: "fit-stevenson-underpass-inside", pos: at(-351, 192, 1.7), target: at(-351, 169, 2.2) },
    { name: "fit-stevenson-lower-north", pos: at(-358, 176, 1.7), target: at(-338, 166, 0) },
    { name: "fit-stevenson-lower-southwest", pos: at(-343, 177, 1.7), target: at(-362, 162, 0) },
    { name: "fit-stevenson-flat-terrace", pos: at(-336, 158, 3.5), target: at(-336, 180, 0) },
    { name: "fit-stevenson-court-beds", pos: at(-348.5, 190, 2.2), target: at(-349, 170, 0.8) },
    { name: "fit-stevenson-mrb-face", pos: at(-320, 262, 35), target: at(-372, 255, 28) },
    { name: "fit-stevenson-roofs-north", pos: at(-230, 230, 130), target: at(-375, 235, 25) },
    { name: "fit-stevenson-roofs-west", pos: at(-350, 90, 120), target: at(-370, 220, 25) },
    // IMG_5734. Camera heights here include the drop from the bridge deck to the sunken lawn.
    { name: "fit-stevenson-spiral-bridge", pos: at(-350.8, 155.8, 1.65), target: at(-350.8, 169, 6.12), eye: 1.65, hfov: 89, hour: 13 },
    { name: "fit-stevenson-spiral-descent", pos: at(-352.55, 169, 5.83), target: at(-349.5, 173, 2.1), hfov: 99, hour: 13 },
    { name: "fit-stevenson-spiral-exit", pos: at(-351.75, 170.43, 2.2), target: at(-351, 184, 1.5), hfov: 88, hour: 13 },
    { name: "fit-stevenson-spiral-library", pos: at(-349.5, 165.5, 6.22), target: at(-338, 170, 1.7), hfov: 94, hour: 13 },
    { name: "fit-stevenson-spiral-glass", pos: at(-339.5, 163, 1.65), target: at(-338, 172, 1.1), hfov: 87, hour: 13 },
    { name: "fit-stevenson-spiral", pos: at(-348, 179, 1.7), target: at(-351, 169, 2.5) },
    // Stand where the user's walkthrough videos were filmed (IMG_5732, IMG_5734).
    { name: "fit-stevenson-vid-statue", pos: at(-351, 164.6, 2.2), target: at(-350.8, 172, 6), hour: 12 },
    { name: "fit-stevenson-vid-hall", pos: at(-344.8, 106.4, 1.65), target: at(-349.2, 120.8, 2.6), hour: 12, hfov: 98 },
    { name: "fit-stevenson-vid-pocket", pos: at(-366, 117, 1.65), target: at(-366.5, 137, 6), hour: 12, hfov: 98 },
    { name: "fit-stevenson-vid-plaza", pos: at(-340, 90, 1.65), target: at(-343.1, 100, 2.2), hour: 12, hfov: 98 },
    { name: "fit-stevenson-vid-rocks", pos: at(-361.6, 126, 1.65), target: at(-372.5, 125.6, 1.2), hour: 12, hfov: 103 },
    { name: "fit-stevenson-vid-corner", pos: at(-362.2, 113.4, 1.65), target: at(-368.6, 130, 4.6), hour: 12, hfov: 98 },
    { name: "fit-stevenson-vid-bow", pos: at(-363.6, 130.4, 1.65), target: at(-365.2, 137, 5.6), hour: 12, hfov: 103 },
    { name: "fit-stevenson-vid-soffit", pos: at(-350.4, 113.2, 1.65), target: at(-350.4, 120.8, 3.6), hour: 12, hfov: 103 },
    { name: "fit-stevenson-vid-arcade", pos: at(-350.5, 114, 1.65), target: at(-350.5, 120.8, 2.1), hour: 12, hfov: 102 },
    { name: "fit-stevenson-vid-entry", pos: at(-364.3, 130, 1.65), target: at(-364.3, 137, 2.8), hour: 12, hfov: 103 },
    // East courtyard: cameras solved from the video frame named after each.
    { name: "fit-stevenson-vid-terrace", pos: at(-362.58, 153.61, 1.52), target: at(-370.05, 187.80, 2.44), hour: 14.5, hfov: 93.4 }, // 5733-44
    { name: "fit-stevenson-vid-benches", pos: at(-362.88, 154.88, 1.79), target: at(-346.02, 185.44, 3.74), hour: 14.5, hfov: 93.4 }, // 5733-45
    { name: "fit-stevenson-vid-garden", pos: at(-363.07, 158.97, 4.80), target: at(-351.62, 191.39, 12.82), hour: 14.5, hfov: 93.4 }, // 5733-48
    { name: "fit-stevenson-vid-bricks", pos: at(-362.58, 160.20, 5.56), target: at(-368.00, 193.97, 11.75), hour: 14.5, hfov: 93.4 }, // 5733-49
    { name: "fit-stevenson-vid-lawn", pos: at(-363.19, 162.96, 5.40), target: at(-357.78, 197.52, 5.05), hour: 14.5, hfov: 93.4 }, // 5733-51
    { name: "fit-stevenson-vid-steps", pos: at(-363.57, 164.26, 6.11), target: at(-376.33, 196.00, 11.79), hour: 14.5, hfov: 93.4 }, // 5733-52
    { name: "fit-stevenson-vid-south", pos: at(-363.61, 164.35, 6.09), target: at(-396.61, 175.11, 8.30), hour: 14.5, hfov: 93.4 }, // 5733-53
    { name: "fit-stevenson-vid-east", pos: at(-362.57, 162.14, 5.49), target: at(-362.39, 127.69, 7.62), hour: 12, hfov: 93.4 }, // 5733-59
    { name: "fit-stevenson-vid-walk", pos: at(-323.8, 149, 1.65), target: at(-324, 125, 2.5), hour: 12, hfov: 98 },
    { name: "fit-stevenson-spiral-top", pos: at(-345, 177, 11), target: at(-350.8, 169, 0.5) },
  ];
}

// Historic Old Gym (way/544597264). The entrance faces +u, toward 23rd Avenue.
function oldGymViews(): View[] {
  const at = (u: number, w: number, y: number, grid = 62.3): [number, number, number] => {
    const [x, z] = gridPoint(grid, u, w);
    return [x, y, z];
  };
  const center = at(-134.5, -93.5, 7.5);
  const photo = toLocal({ lat: 36.148525, lon: -86.804344 });
  const photoAim = gridPoint(236.81, 30, 0);
  return [
    { name: "fit-old-gym-northeast", pos: at(-104.5, -95.0, 2), target: at(-121, -93.5, 8) },
    { name: "fit-old-gym-northwest", pos: at(-134.5, -128, 2), target: center },
    { name: "fit-old-gym-southeast", pos: at(-134.5, -66, 2), target: center },
    { name: "fit-old-gym-southwest", pos: at(-172, -93.5, 2), target: at(-149, -93.5, 7) },
    { name: "fit-old-gym-top", pos: at(-134, -93.5, 62), target: at(-134.5, -93.5, 0) },
    { name: "fit-old-gym-front-oblique", pos: at(-97, -123, 31), target: center },
    { name: "fit-old-gym-lawn-oblique", pos: [-179, 34, -29], target: [-158, 10, 22] },
    { name: "fit-old-gym-front-photo", pos: [photo.x, 1.6, photo.z], target: [photo.x + photoAim[0], 5.6, photo.z + photoAim[1]] },
    { name: "fit-old-gym-entry", pos: at(-112, -93.5, 1.7), target: at(-121, -93.5, 2.8) },
    { name: "fit-old-gym-rear-approach", pos: at(-156, -79, 1.7), target: at(-149, -90, 1.8) },
    { name: "fit-old-gym-east-ramp", pos: at(-106, -85.5, 2.1, 58.5), target: at(-112.4, -91.6, 2.0, 58.5) },
    { name: "fit-old-gym-terrace", pos: at(-154.6, -103.9, 5.5, 58.5), target: at(-143, -102.2, 2.0, 58.5) },
  ];
}

// Admissions and Financial Aid (way/544413718), between Old Gym and Carmichael College.
function financialAidSitePoint(u: number, w: number, y: number): [number, number, number] {
  const [x, z] = gridPoint(58.5, u, w);
  return [x, y, z];
}

const FINANCIAL_AID_STREET = toLocal({ lat: 36.1485224, lon: -86.8053689 });
const FINANCIAL_AID_VIEWS: View[] = [
  { name: "fit-financial-aid-west-end", pos: [-214.39, 2.5, 18.75], target: [-201.65, 6.5, -3.95] },
  { name: "fit-financial-aid-west-end-street", pos: [FINANCIAL_AID_STREET.x, 2.2, FINANCIAL_AID_STREET.z], target: [-206.4, 5.1, -0.5] },
  { name: "fit-financial-aid-lawn", pos: [-185.13, 2.3, -29], target: [-201.65, 6.5, -3.95] },
  { name: "fit-financial-aid-old-gym-gap", pos: [-176.41, 2.3, 10.35], target: [-196.5, 5, 1.0] },
  { name: "fit-financial-aid-carmichael-gap", pos: [-231.5, 2.3, -22.23], target: [-201.65, 6.5, -3.95] },
  { name: "fit-financial-aid-top", pos: [-201.65, 93, -3.45], target: [-201.65, 0, -3.95] },
  { name: "fit-financial-aid-lawn-oblique", pos: [-203.12, 41, -49.41], target: [-201.65, 6.5, -3.95] },
  { name: "fit-financial-aid-west-end-oblique", pos: [-207.73, 44, 40.42], target: [-201.65, 6.5, -3.95] },
  { name: "fit-financial-aid-entry", pos: financialAidSitePoint(-145.85, -101.4, 1.85), target: financialAidSitePoint(-152.72, -102.18, 4.85) },
  { name: "fit-financial-aid-terrace", pos: financialAidSitePoint(-156.4, -86.75, 3.6), target: financialAidSitePoint(-167.7, -95.3, 1.5) },
  { name: "fit-financial-aid-plaza", pos: financialAidSitePoint(-145.5, -91.4, 12.7), target: financialAidSitePoint(-151.3, -99.8, 1.15) },
];

const photoPoint = (u: number, w: number, y: number, grid = 64.4): View["pos"] => {
  const [x, z] = gridPoint(grid, u, w);
  return [x, y, z];
};

// E. Bronson Ingram Studio Art Center, centre local (-232.9, -475.5). 8 eye-level headings 45 to 60 m out, the Earth reference cameras
// (heading and tilt from vertical as in data/reference/e-bronson-ingram-studio-art-center/README.md; ranges shortened so the building fills
// the narrower game frame), a north-up top view and door close-ups.
function studioArtViews(): View[] {
  const c = { x: -232.9, z: -475.5 }, slug = "fit-e-bronson-ingram-studio-art-center";
  const reach: Record<string, number> = { n: 55, ne: 55, e: 50, se: 55, s: 50, sw: 60, w: 55, nw: 34 }; // nw stops short of the Global Education Office
  const eye = (["n", "ne", "e", "se", "s", "sw", "w", "nw"] as const).map((angle, i): View => {
    const [dx, dz] = gridPoint(i * 45, reach[angle]!, 0);
    return { name: `${slug}-${angle}`, pos: [c.x + dx, 2.5, c.z + dz], target: [c.x, 8, c.z], hour: 14 };
  });
  // Earth camera: looks along `heading`, `range` m from the centre, tilted `tilt` degrees from straight down.
  const earth = (name: string, heading: number, range: number, tilt: number): View => {
    const t = (tilt * Math.PI) / 180, [dx, dz] = gridPoint(heading + 180, range * Math.sin(t), 0);
    return { name: `${slug}-${name}`, pos: [c.x + dx, range * Math.cos(t), c.z + dz], target: [c.x, 0, c.z], hour: 14 };
  };
  const doors = STUDIO_ART_DOORS.map(({ name, u, w, bearing }): View => {
    const [x, z] = gridPoint(58.88, u, w), [nx, nz] = gridPoint(bearing, 1, 0);
    return { name: `${slug}-door-${name}`, pos: [x + nx * 7, 1.8, z + nz * 7], target: [x, 2.2, z], hour: 14 };
  });
  return [
    ...eye,
    earth("bird-high-sw", 45, 130, 55),
    earth("bird-low-sw", 45, 85, 75),
    earth("bird-low-ne", 225, 85, 75),
    earth("bird-mid-s", 0, 100, 68),
    earth("bird-mid-n", 180, 100, 68),
    earth("bird-mid-e", 270, 100, 68),
    { name: `${slug}-bird-top`, pos: [c.x, 120, c.z - 0.5], target: [c.x, 0, c.z], hour: 12 },
    ...doors,
  ];
}

// Recreation and Wellness Center. Earth views copy the reference table (data/reference/recreation-wellness-center/README.md): target
// lat/lon, range d at 35 deg fov scaled by 0.47 for the game fov, heading = look direction, tilt from straight down. Shots marked
// "camera moved" in the README are placed by eye. Street views stand at each panorama camera.
function recCenterViews(): View[] {
  const slug = "fit-recreation-wellness-center", c = toLocal({ lat: 36.14021, lon: -86.80851 });
  const at = (u: number, w: number, y: number): [number, number, number] => { const [x, z] = gridPoint(REC_CENTER_GRID, u, w); return [x, y, z]; };
  const eye = (["n", "ne", "e", "se", "s", "sw", "w", "nw"] as const).map((angle, i): View => {
    const [dx, dz] = gridPoint(i * 45, 125, 0);
    return { name: `${slug}-${angle}`, pos: [c.x + dx, 2.5, c.z + dz], target: [c.x, 9, c.z], hour: 14 };
  });
  const earth = (name: string, lat: number, lon: number, d: number, heading: number, tilt: number): View => {
    const p = toLocal({ lat, lon }), range = d * 0.47, t = (tilt * Math.PI) / 180;
    const [dx, dz] = gridPoint(heading + 180, range * Math.sin(t), 0);
    return { name: `${slug}-${name}`, pos: [p.x + dx, range * Math.cos(t), p.z + dz + (tilt === 0 ? -0.5 : 0)], target: [p.x, 0, p.z], hour: 13 };
  };
  const street = (name: string, lat: number, lon: number, heading: number, lift = 5): View => {
    const p = toLocal({ lat, lon }), [dx, dz] = gridPoint(heading, 30, 0);
    return { name: `${slug}-${name}`, pos: [p.x, 2.5, p.z], target: [p.x + dx, 2.5 + lift, p.z + dz], hour: 13 };
  };
  const doors = REC_CENTER_DOORS.map(({ name, u, w, bearing }): View => {
    const [x, z] = gridPoint(REC_CENTER_GRID, u, w), [nx, nz] = gridPoint(bearing, 1, 0);
    return { name: `${slug}-door-${name}`, pos: [x + nx * 7, 1.8, z + nz * 7], target: [x, 2.2, z], hour: 14 };
  });
  return [
    ...eye,
    { name: `${slug}-bird-sw`, pos: at(-1090, -560, 70), target: at(-940, -420, 5), hour: 13 },
    { name: `${slug}-bird-ne`, pos: at(-790, -280, 70), target: at(-940, -420, 5), hour: 13 },
    earth("ge-top", 36.14021, -86.80851, 520, 0, 0),
    earth("ge-obl-sw", 36.14021, -86.80851, 400, 45, 62),
    earth("ge-obl-nw", 36.14021, -86.80851, 400, 135, 62),
    earth("ge-obl-ne", 36.14021, -86.80851, 400, 225, 62),
    earth("ge-obl-se", 36.14021, -86.80851, 400, 315, 62),
    { name: `${slug}-ge-atrium-s`, pos: at(-1080, -447, 30), target: at(-1000, -447, 4), hour: 13 }, // camera moved: by eye
    { name: `${slug}-ge-atrium-se`, pos: at(-1048, -392, 36), target: at(-1002, -440, 5), hour: 13 }, // camera moved: by eye
    { name: `${slug}-ge-gable-s`, pos: at(-1105, -372, 32), target: at(-1005, -372, 10), hour: 13 }, // camera moved: by eye
    earth("ge-patio-sw", 36.13975, -86.80915, 140, 45, 55),
    earth("ge-east-walk", 36.14035, -86.80765, 100, 300, 58),
    earth("ge-westwing", 36.14025, -86.80935, 180, 90, 68),
    street("sv-south-atrium-h0", 36.13944, -86.80896, 0, 6),
    street("sv-sw-corner-h35", 36.13949, -86.80942, 35, 6),
    street("sv-south-gable-door-h350", 36.13935, -86.80806, 350, 8),
    street("sv-se-east-side-h320", 36.13930, -86.80747, 320, 4),
    ...doors,
    // Close-ups of the custom wall textures.
    { name: `${slug}-door-fieldhouse-bay`, pos: at(-940, -310, 2.0), target: at(-940, -332, 7), hour: 11 },
    { name: `${slug}-door-westwing-group`, pos: at(-905, -520, 2.0), target: at(-905, -498.3, 5), hour: 15 },
    { name: `${slug}-door-south-ribbon`, pos: at(-1014, -485, 1.8), target: at(-997.4, -485, 8), hour: 13 },
    { name: `${slug}-door-curtain-gable`, pos: at(-1040, -372, 2.0), target: at(-1009, -372, 13), hour: 13 },
    // Fields round the building (shared/fitRecFields.ts): one view from the air and one from the ground per field.
    { name: `${slug}-field-track-air`, pos: at(-1050, -547, 60), target: at(-920, -547, 0), hour: 13 },
    { name: `${slug}-field-track-ground`, pos: at(-925, -503, 4), target: at(-935, -560, 1), hour: 13 },
    { name: `${slug}-field-soccer-air`, pos: at(-885, -405, 55), target: at(-791, -405, 0), hour: 13 },
    { name: `${slug}-field-soccer-ground`, pos: at(-800, -362, 3), target: at(-790, -420, 2), hour: 13 },
    { name: `${slug}-field-practice-turf-air`, pos: at(-760, -420, 60), target: at(-760, -530, 0), hour: 13 },
    { name: `${slug}-field-turf-ground`, pos: at(-832, -549, 3), target: at(-754, -549, 1), hour: 13 },
    { name: `${slug}-field-south-air`, pos: at(-1005, -440, 55), target: at(-1082, -440, 0), hour: 13 },
    { name: `${slug}-field-south-ground`, pos: at(-1043, -500, 3), target: at(-1080, -525, 1), hour: 13 },
    { name: `${slug}-field-east-lawn`, pos: at(-1005, -265, 15), target: at(-930, -325, 1), hour: 13 },
  ];
}

function neelyViews(): View[] {
  const at = (u: number, w: number, y: number): View["pos"] => {
    const [x, z] = gridPoint(59, u, w);
    return [x, y, z];
  };
  return [
    { name: "fit-neely-w", pos: at(-102, 65.85, 2.2), target: at(-81.8, 65.85, 6.2), hour: 14 },
    { name: "fit-neely-w-portal", pos: at(-91.5, 72.5, 1.8), target: at(-81.8, 65.85, 4.0), hour: 14 },
    { name: "fit-neely-nw", pos: at(-92, 50, 2.0), target: at(-75, 58, 5.5), hour: 14 },
    { name: "fit-neely-n", pos: at(-62, 34, 2.2), target: at(-62, 55.4, 5.5), hour: 11 },
    { name: "fit-neely-ne", pos: at(-35, 44, 2.0), target: at(-45, 57, 5.5), hour: 11 },
    { name: "fit-neely-e", pos: at(-25, 69, 2.0), target: at(-39.3, 66.85, 5.0), hour: 11 },
    { name: "fit-neely-se", pos: at(-36, 95, 2.2), target: at(-61, 76.3, 5.5), hour: 14 },
    { name: "fit-neely-s", pos: at(-60, 96, 2.2), target: at(-62, 76.3, 5.0), hour: 14 },
    { name: "fit-neely-bird-sw", pos: at(-104, 102, 26), target: at(-62, 66, 4), hour: 14 },
    { name: "fit-neely-bird-ne", pos: at(-20, 28, 26), target: at(-60, 66, 4), hour: 11 },
    { name: "fit-neely-bird-top", pos: at(-61, 66, 72), target: at(-61, 65.85, 0), hour: 12 },
  ];
}

function academicApproaches(): View[] {
  const views: View[] = [];
  function pair(slug: string, grid: number, u: number, w: number, du: number, dw: number) {
    const at = (a: number, b: number, y: number): View["pos"] => {
      const [x, z] = gridPoint(grid, a, b);
      return [x, y, z];
    };
    views.push(
      { name: `fit-academic-${slug}`, pos: at(u + du, w + dw, 1.8), target: at(u, w, 3.2), hour: 14 },
      { name: `fit-academic-${slug}-oblique`, pos: at(u + 2 * du - dw, w + 2 * dw + du, 23), target: at(u, w, 4), hour: 14 },
    );
  }
  pair("stevenson", 5.5, -392, 74, -2, -13);
  pair("math", 5.5, -305, 135, 14, -5);
  pair("law", 58.6, 202, 114.3, 3, -15);
  pair("sarratt", 58.8, -142.7, 110.9, 0, -12);
  pair("wilson", 58.9, 194.1, 44.7, -14, 0);
  pair("old-gym", 58.5, -137.9, -95.03, 6, 8);
  pair("neely", 59, -82, 66.5, -16, 0);
  pair("blair", 7.3, -1084.5, -139.7, 16, 0);
  pair("wilson-music", 6.1, -1403.1, 854, 0, 14);
  return views;
}

function landmarkViews(slug: string, grid: number, u: number, w: number, span: number, height: number,
  [doorU, doorW, du, dw]: [number, number, number, number]): View[] {
  const at = (a: number, b: number, y: number): View["pos"] => {
    const [x, z] = gridPoint(grid, a, b);
    return [x, y, z];
  };
  const target = at(u, w, height * 0.4);
  const view = (angle: string, pos: View["pos"], aim = target): View =>
    ({ name: `fit-${slug}-${angle}`, pos, target: aim, hour: 14 });
  return [
    view("entry", at(doorU + du, doorW + dw, 1.75), at(doorU, doorW, 2.6)),
    view("grade", at(doorU + du / 2 + dw / 4, doorW + dw / 2 - du / 4, 1.25), at(doorU, doorW, 0.5)),
    view("top", at(u + 0.1, w, span * 1.65 + height)),
    view("front", at(u + span, w, height / 3)),
    view("back", at(u - span, w, height / 3)),
    view("left", at(u, w - span, height / 3)),
    view("right", at(u, w + span, height / 3)),
    view("oblique-a", at(u + span, w - span, height + span / 2)),
    view("oblique-b", at(u - span, w + span, height + span / 2)),
  ];
}

const siteViews = Object.values(CAMPUS_SITES).flatMap(({ recipe, massing }) => {
  if (!massing?.doors?.length || recipe === "power-house" || recipe === "plant-west" || recipe === "bishop-johnson") return []; // dedicated fit views
  const { grid, volumes, doors } = massing;
  const u = volumes.flatMap(v => v.u), w = volumes.flatMap(v => v.w);
  const height = Math.max(...volumes.map(v => v.eave + (v.ridge ?? 0)));
  const span = Math.max(Math.max(...u) - Math.min(...u), Math.max(...w) - Math.min(...w), height);
  // The camera stands 9 m out along the door's own normal, which turn swings off the grid.
  const d = doors[0]!, distance = d.flip ? -9 : 9, facing = ((d.axis === "w" ? 90 : 0) + (d.turn ?? 0)) * Math.PI / 180;
  return landmarkViews(recipe, grid, (Math.min(...u) + Math.max(...u)) / 2, (Math.min(...w) + Math.max(...w)) / 2,
    span, height, [d.u, d.w, distance * Math.cos(facing), distance * Math.sin(facing)]);
});

// The FSAE car parked outside Featheringill's south doors (CONFIG.fsae.park): a close three quarter view and a wide one with the facade.
const fsaeAt = (du: number, dw: number, y: number): [number, number, number] => { const [x, z] = gridPoint(5.9, -421 + du, 0 + dw); return [x, y, z]; };

// The rooftop helicopter pads (CONFIG.helicopter.pads): a view down onto each new pad from above and beside it.
const padAt = (grid: number, u: number, w: number, du: number, dw: number, y: number): [number, number, number] => { const [x, z] = gridPoint(grid, u + du, w + dw); return [x, y, z]; };

export const VIEWS: View[] = [
  ...VETERANS_ADMINISTRATION_VIEWS,
  ...B_24TH_ANNEX_VIEWS,
  ...UNIVERSITY_CLUB_OF_NASHVILLE_VIEWS,
  ...KECK_FREE_ELECTRON_LASER_CENTER_VIEWS,
  ...BRICK_GARAGE_823263997_VIEWS,
  ...RAISED_DECK_682961621_VIEWS,
  ...KENSINGTON_GARAGE_VIEWS,
  ...WEST_GARAGE_VIEWS,
  ...VA_MEDICAL_CENTER_GARAGE_VIEWS,
  ...CENTRAL_PARKING_GARAGE_VIEWS,
  ...SOUTH_GARAGE_VIEWS,
  ...B_2304I_VANDERBILT_PLACE_VIEWS,
  ...CUMBERLAND_HOUSE_VIEWS,
  ...B_2304G_VANDERBILT_PLACE_VIEWS,
  ...K_C_POTTER_CENTER_VIEWS,
  ...MARGARET_CUNINGGIM_WOMENS_CENTER_VIEWS,
  ...ZERFOSS_HEALTH_CENTER_VIEWS,
  ...POWER_PLANT_VIEWS,
  ...BISHOP_JOHNSON_VIEWS,
  ...MEDICAL_CENTER_NORTH_VIEWS,
  ...BEN_SCHULMAN_CENTER_FOR_JEWISH_LIFE_VIEWS,
  ...STUDENT_LIFE_CENTER_VIEWS,
  ...MCGUGIN_CENTER_VIEWS,
  ...SPORTS_VIEWS,
  { name: "heli-pad-va", pos: padAt(6, -782.6, -27.3, -40, -30, 55), target: padAt(6, -782.6, -27.3, 0, 0, 28), hour: 13 },
  { name: "heli-pad-mcn", pos: padAt(6.3, -526.5, 258, -45, -40, 85), target: padAt(6.3, -526.5, 258, 0, 0, 58), hour: 13 },
  { name: "vehicle-fsae", pos: fsaeAt(-4, 4, 2.2), target: fsaeAt(0, 0, 0.4), hour: 13 },
  { name: "vehicle-fsae-wide", pos: fsaeAt(-14, -4, 4), target: fsaeAt(6, 3, 2), hour: 13 },
  { name: "fit-photo-5638", pos: photoPoint(-77, 26, 1.65, 59), target: photoPoint(-74, 24.6, 1.23, 59), hour: 12 },
  { name: "fit-photo-5635", pos: photoPoint(-81, -1, 1.65, 59), target: photoPoint(-62, -1, 6, 59), hour: 12 },
  { name: "fit-photo-5634", pos: photoPoint(-99, -22, 1.65, 59), target: photoPoint(-62, -6, 6.5, 59), hour: 12 },
  { name: "fit-photo-5633", pos: photoPoint(-126, -70, 1.65, 59), target: photoPoint(-127, -95, 7.7, 59), hour: 12 },
  { name: "fit-photo-5630", pos: photoPoint(-112, -32, 1.65, 59), target: photoPoint(-91, -52, 14, 59), hour: 12 },
  { name: "fit-photo-5625", pos: photoPoint(-58, -29, 1.65, 59), target: photoPoint(-59, -45, 7, 59), hour: 12 },
  { name: "fit-photo-5624", pos: photoPoint(-45, -27, 1.65, 59), target: photoPoint(-45, -45, 7, 59), hour: 12 },
  { name: "fit-photo-5622", pos: photoPoint(-16, -21, 1.65, 59), target: photoPoint(-52, -2, 7, 59), hour: 12 },
  { name: "fit-photo-5619", pos: photoPoint(3, -41, 1.65, 59), target: photoPoint(-7, -61, 8, 59), hour: 12 },
  { name: "fit-photo-5615", pos: photoPoint(55, -73, 1.65, 59), target: photoPoint(22, -83, 10, 59), hour: 12 },
  { name: "fit-photo-5618", pos: photoPoint(5, -48, 1.65, 59), target: photoPoint(5, -28, 10, 59), hour: 12 },
  { name: "fit-photo-5612", pos: photoPoint(51, -1, 1.65, 59), target: photoPoint(17, 0, 15, 59), hour: 12 },
  { name: "fit-photo-5613", pos: photoPoint(39, -5, 1.65, 59), target: photoPoint(48, -15, 1.25, 59), hour: 12 },
  { name: "fit-photo-5608", pos: photoPoint(-52, -1.3, 1.65, 59), target: photoPoint(-25.9, -1.3, 10, 59), hour: 12 },
  { name: "fit-photo-5641", pos: photoPoint(-57.27, 31.15, 1.65, 59), target: photoPoint(-57.27, 24.35, 5, 59), hour: 12 },
  { name: "fit-photo-5642", pos: photoPoint(-35.7, 25.6, 1.65, 59), target: photoPoint(-46, -46, 10, 59), hour: 12 },
  { name: "fit-photo-5643", pos: [-40, 1.65, -24], target: [-22.87, 6.4, -12.22], hour: 12 },
  { name: "fit-photo-5644", pos: photoPoint(-36.25, 14.1, 1.65, 59), target: photoPoint(-45.06, 14.1, 5, 59), hour: 12 },
  { name: "fit-ebi-ginkgo", pos: photoPoint(-2, -28, 1.65, 59), target: photoPoint(-8, -50, 8, 59), hour: 12 },
  ...siteViews,
  ...landmarkViews("ingram-center", 7.3, -1082, -110, 50, 27, [-1071, -136, 1, -9]),
  ...MEDICAL_DRIVE_VIEWS, ...LANGFORD_VIEWS, ...ESKIND_VIEWS, ...MCTYEIRE_VIEWS, ...STUDENT_WELLBEING_VIEWS,
  ...landmarkViews("scarritt", 8.4, -124, 593, 128, 34, [-153.9, 575.7, 0, -13]),
  ...landmarkViews("vaughn", 82.3, -65, 307, 24, 13, [-55.4, 307.9, 13, 0]),
  ...academicApproaches(),
  { name: "fit-photo-5557", pos: photoPoint(43, 171, 1.65), target: photoPoint(17, 142, 13.8), hour: 10 },
  { name: "fit-photo-5558", pos: [68, 1.65, -66.8], target: [88, 6.5, -53.5], hour: 14 },
  { name: "fit-photo-5572", pos: [-12.19, 1.75, -283.19], target: [3.24, 9, -279.7], hour: 15 },
  { name: "fit-photo-5604", pos: [-52.49, 1.75, 5.71], target: [-59.21, 6.8, 16.84], hour: 11 },
  { name: "fit-photo-5605", pos: [-22.55, 1.75, 35.45], target: [-32.36, 7.6, 51.72], hour: 11 },
  ...OFFCAMPUS_VIEWS,
  ...BRANSCOMB_VIEWS,
  ...RAND_PATIO_VIEWS,
  ...oldGymViews(),
  ...FINANCIAL_AID_VIEWS,
  ...stevensonViews(),
  ...featheringillViews(),
  ...studioArtViews(),
  ...furmanViews(),
  ...owenViews(),
  ...lawSchoolViews(),
  ...commonsViews(), ...COMMONS_SITE_VIEWS,
  ...BUTTRICK_VIEWS,
  ...PARTHENON_VIEWS,
  ...BAKER_BUILDING_VIEWS,
  ...COOK_OUT_VIEWS,
  ...CATERPILLAR_VIEWS,
  ...WEST_END_NORTH_VIEWS,
  ...WESLEY_PLACE_VIEWS,
  ...AERTSON_MIDTOWN_VIEWS,
  ...KIMPTON_AERTSON_VIEWS,
  ...WEST_END_2525_VIEWS,
  ...HOMEWOOD_SUITES_VIEWS,
  ...ADELICIA_VIEWS,
  ...CENTENNIAL_SPORTSPLEX_VIEWS,
  ...garlandViews(),
  ...divinityViews(),
  ...bensonViews(),
  ...neelyViews(),
  ...recCenterViews(),
  ...olinViews(),
  ...esbViews(),
  peabodyView("wyatt-mall", 6.4, [-786, 442, 3.5], [-845, 442, 12]),
  peabodyView("wyatt-portico", 6.4, [-819, 421, 2.6], [-843, 442, 8.5]),
  peabodyView("wyatt-annex", 6.4, [-895, 392, 3], [-881, 414, 5]),
  peabodyView("deans-quad", 6.1, [-717, 595, 3.2], [-704, 620, 6]),
  peabodyView("administration-mall", 5.8, [-656, 436, 3.3], [-651, 398, 7]),
  peabodyView("payne-mall", 4.5, [-606, 419, 3.2], [-607, 456, 7]),
  peabodyView("mayborn-connector", 5.5, [-584, 470, 9.4], [-566, 512, 6.5]),
  peabodyView("wyatt-south", 6.4, [-926, 408, 22], [-878, 444, 11]),
  peabodyView("commons-west", 5.3, [-686, 517, 3.1], [-656, 543, 8]),
  peabodyView("commons-east-aerial", 5.3, [-650, 750, 100], [-650, 605, 6]),
  peabodyView("hobbs-lawn", 6.1, [-660, 532, 2.8], [-696, 529, 8]),
  peabodyView("jesup-mall", 4.9, [-695, 429, 2.6], [-710, 462, 7]),
  peabodyView("cohen-mall", 5.7, [-728, 429, 2.6], [-703, 392, 7]),
  peabodyView("library-mall", 4.8, [-641, 421, 2.6], [-603, 384, 7]),
  { name: "fit-commons-west-house-loggia", pos: [318.95, 2.0, -864.39], target: [323.37, 2.6, -867.27] },
  { name: "fit-commons-east-house-loggia", pos: [375.19, 2.0, -870.90], target: [370.47, 2.6, -872.96] },
  { name: "fit-commons-district", pos: [647, 109, -996], target: [460, 4, -807] },
  { name: "in-tree-crown", pos: [-8, 11, -24], target: [-8, 11, 10] }, // camera inside a tree crown (clump shrink check)
  { name: "trees-under-crown", pos: [1.7, 1.7, -71.3], target: [0.5, 8, -67.5], hour: 10.5 },
  { name: "trees-distant-row", pos: [-4, 32, -140], target: [-16, 12, 30], hour: 10.5 },
  { name: "aerial-campus", pos: [0, 420, -330], target: [0, 0, 0] }, // layout check against a map
  { name: "aerial-topdown", pos: [0, 600, -1], target: [0, 0, 0] },
  { name: "ground-kirkland", pos: [0, 3, -70], target: [0, 18, 0] }, // landmark from the south lawn
  { name: "ground-spawn", pos: [0, 1.65, -30], target: [0, 1.65, 40] }, // what the student sees on spawn
  { name: "lowflight-quad", pos: [0, 35, -120], target: [0, 0, 20] }, // paths and trees from low altitude
  // 25th Avenue Garage, matched to the surrounding sidewalks and aerial references.
  { name: "fit-garage25-west", pos: [-349, 2.3, -697], target: [-328, 9, -700] },
  { name: "fit-garage25-north", pos: [-275, 2.4, -613], target: [-275, 10, -631] },
  { name: "fit-garage25-highland-portal", pos: [-256.3, 2.1, -618.0], target: [-254.9, 4.1, -631.9] },
  { name: "fit-garage25-25th-portal", pos: [-345.5, 2.1, -706.5], target: [-332.8, 3.5, -712.3] },
  { name: "fit-garage25-east", pos: [-200, 2.4, -685], target: [-244, 13, -689] },
  { name: "fit-garage25-south", pos: [-277.97, 2.0, -766.00], target: [-250, 8, -745] },
  { name: "fit-garage25-lobby", pos: [-248.2, 1.7, -766], target: [-245.55, 2.3, -750.63] },
  { name: "fit-garage25-oblique-nw", pos: [-391, 86, -570], target: [-282, 15, -685] },
  { name: "fit-garage25-oblique-se", pos: [-160, 90, -802], target: [-280, 16, -693] },
  { name: "fit-garage25-overhead", pos: [-279, 190, -687], target: [-279, 0, -686] },
  // Highland Quad references use the October 2025 overhead, two Google Earth obliques, and March 2026 Street View.
  { name: "fit-highland-overhead", pos: [-289, 226, -858], target: [-289, 0, -857] },
  { name: "fit-highland-oblique-nw", pos: [-415, 111, -660], target: [-285, 7, -855] },
  { name: "fit-highland-oblique-sw", pos: [-411, 105, -1005], target: [-287, 9, -863] },
  { name: "fit-highland-morgan-west", pos: [-347.60, 2.5, -809.01], target: [-316, 12, -810] },
  { name: "fit-highland-morgan-east", pos: [-283, 2.5, -842], target: [-313, 14, -811] },
  { name: "fit-highland-morgan-east-stair", pos: [-294.16, 2.5, -836.56], target: [-312, 6, -810] },
  { name: "fit-highland-morgan-north", pos: [-309.41, 2.4, -754.55], target: [-316.82, 17, -812.08] },
  { name: "fit-highland-morgan-south", pos: [-355, 11, -871], target: [-316.82, 14, -812.08] },
  { name: "fit-highland-morgan-entrance", pos: [-333.72, 1.7, -815.50], target: [-322.81, 2.65, -816.90] },
  { name: "fit-highland-lewis-quad", pos: [-294.16, 2.5, -836.56], target: [-267, 9, -867] },
  { name: "fit-highland-lewis-east", pos: [-214, 2.5, -893], target: [-262, 15, -861] },
  { name: "fit-highland-lewis-north", pos: [-284, 2.5, -808.5], target: [-270, 15, -862] },
  { name: "fit-highland-lewis-south", pos: [-276.55, 2.4, -921.41], target: [-269.98, 17, -860.76] },
  { name: "fit-highland-lewis-entrance", pos: [-286.01, 1.7, -855.48], target: [-275.07, 2.65, -856.67] },
  { name: "fit-highland-lewis-stair", pos: [-273.25, 1.75, -830], target: [-274.8, 4, -842] },
  { name: "fit-highland-lewis-covered-slot", pos: [-294.16, 2.5, -836.56], target: [-274, 4, -843] },
  { name: "fit-highland-chaffin-overhead", pos: [-274, 112, -802], target: [-274, 0, -801] },
  { name: "fit-highland-chaffin-oblique-ne", pos: [-211, 54, -741], target: [-270, 3, -801] },
  { name: "fit-highland-chaffin-oblique-sw", pos: [-319, 47, -859], target: [-270, 3, -803] },
  { name: "fit-highland-chaffin-court", pos: [-294.16, 2.5, -836.56], target: [-277, 4, -801] },
  { name: "fit-highland-chaffin-east", pos: [-215.32, 2.5, -801.94], target: [-249, 3, -806] },
  { name: "fit-highland-chaffin-north-court", pos: [-279, 2.1, -813], target: [-278, 3, -795] },
  // All six Chaffin blocks in one frame. Each block has its own bearing in shared/chaffinFit.ts; this is their average.
  ...fitViews("chaffin-place", { grid: 6.8, u: -828, w: -186, reach: 60, height: 9 }),
  // One March 2026 Street View spot in the court, looking at B, C, D and E.
  ...([[1, "75y,335h,92t"], [2, "90y,75h,95t"], [3, "90y,245h,93t"], [4, "90y,155h,93t"]] as const)
    .map(([n, look]) => streetView("chaffin-place", n, `@36.1410276,-86.8058447,3a,${look}`)),
  { name: "fit-highland-mayfield-overhead", pos: [-288, 135, -905], target: [-288, 0, -904] },
  { name: "fit-highland-mayfield-oblique-w", pos: [-391, 57, -920], target: [-292, 3, -904] },
  { name: "fit-highland-mayfield-oblique-e", pos: [-195, 55, -970], target: [-285, 5, -905] },
  { name: "fit-highland-mayfield-court", pos: [-305.10, 2.5, -928.74], target: [-323, 2, -944] },
  { name: "fit-highland-mayfield-west", pos: [-368.24, 2.5, -900.48], target: [-340, 3, -897] },
  { name: "fit-highland-mayfield-east", pos: [-201.39, 2.5, -893.35], target: [-239, 3, -894] },
  { name: "fit-highland-mayfield-a-entrance", pos: [-311, 1.65, -874], target: [-321, 2.4, -867] },
  { name: "fit-highland-mayfield-b-entrance", pos: [-336.5, 1.65, -912], target: [-344, 2.6, -907] },
  { name: "fit-highland-mayfield-c-entrance", pos: [-328, 1.65, -934.5], target: [-315, 2.5, -945] },
  { name: "fit-highland-mayfield-d-entrance", pos: [-263, 1.65, -926], target: [-274, 2.5, -930] },
  { name: "fit-highland-mayfield-e-entrance", pos: [-251, 1.65, -919], target: [-244.6, 2.5, -917.7] },
  // Kirkland Hall fit views (data/reference/kirkland): 8 headings 58 m out at eye height, obliques matched to the Google Earth captures, close views of the stairs, portal and rear gable.
  { name: "fit-kirkland-n", pos: [-2.2, 2.5, 57.8], target: [-2.2, 10, -0.2] },
  { name: "fit-kirkland-ne", pos: [38.8, 2.5, 40.8], target: [-2.2, 10, -0.2] },
  { name: "fit-kirkland-e", pos: [55.8, 2.5, -0.2], target: [-2.2, 10, -0.2] },
  { name: "fit-kirkland-se", pos: [38.8, 2.5, -41.2], target: [-2.2, 10, -0.2] },
  { name: "fit-kirkland-s", pos: [-2.2, 2.5, -58.2], target: [-2.2, 10, -0.2] },
  { name: "fit-kirkland-sw", pos: [-34.7, 14, -32.7], target: [-2.2, 10, -0.2] },
  { name: "fit-kirkland-w", pos: [-48.2, 14, -0.2], target: [-2.2, 10, -0.2] },
  { name: "fit-kirkland-nw", pos: [-34.7, 14, 32.3], target: [-2.2, 10, -0.2] },
  { name: "fit-kirkland-bird-front", pos: [81.7, 75, 44.4], target: [-2.2, 8, -0.2] },
  { name: "fit-kirkland-bird-rear", pos: [-81.7, 60, -42.4], target: [-2.2, 8, -0.2] },
  { name: "fit-kirkland-oblique-front", pos: [55.3, 40, 23.1], target: [-2.2, 14, -0.2] },
  { name: "fit-kirkland-oblique-south", pos: [23.4, 55, -70.6], target: [-2.2, 10, -0.2] },
  { name: "fit-kirkland-oblique-north", pos: [-36.0, 55, 72.3], target: [-2.2, 10, -0.2] },
  { name: "fit-kirkland-bird-top", pos: [-2.2, 110, -1.2], target: [-2.2, 0, -0.2] },
  { name: "fit-kirkland-street-front", pos: [28.1, 1.8, 30.9], target: [14.2, 6, 13.2] },
  { name: "fit-kirkland-door-portal", pos: [21.7, 1.8, 14.8], target: [15.7, 4, 11.2] },
  { name: "fit-kirkland-stair-north", pos: [18.8, 2.5, 34.7], target: [8.2, 1.8, 21.3] },
  { name: "fit-kirkland-stair-south", pos: [37.9, 2.5, 2.9], target: [21.1, 1.8, -0.2] },
  { name: "fit-kirkland-rear-gable", pos: [-35.1, 2.5, -19.3], target: [-23.1, 10, -12.1] },
  // Alumni Hall fit views: eye level 42 m out from the building center on each compass heading (name = side the camera is on).
  { name: "fit-alumni-n", pos: [-47.8, 2.5, 13.5], target: [-47.8, 8, -28.5] },
  { name: "fit-alumni-ne", pos: [-18.1, 2.5, 1.2], target: [-47.8, 8, -28.5] },
  { name: "fit-alumni-e", pos: [-5.8, 2.5, -28.5], target: [-47.8, 8, -28.5] },
  { name: "fit-alumni-se", pos: [-18.1, 2.5, -58.2], target: [-47.8, 8, -28.5] },
  { name: "fit-alumni-s", pos: [-47.8, 2.5, -70.5], target: [-47.8, 8, -28.5] },
  { name: "fit-alumni-sw", pos: [-77.5, 2.5, -58.2], target: [-47.8, 8, -28.5] },
  { name: "fit-alumni-w", pos: [-89.8, 2.5, -28.5], target: [-47.8, 8, -28.5] },
  { name: "fit-alumni-nw", pos: [-77.5, 2.5, 1.2], target: [-47.8, 8, -28.5] },
  { name: "fit-alumni-bird-front", pos: [-90, 55, -75], target: [-47.8, 6, -28.5] },
  { name: "fit-alumni-bird-top", pos: [-48, 110, -29], target: [-47.8, 0, -28.5] },
  // Straight down at (u -59, w -1) with plan up (+u, bearing 59) at the top, to lay over the level 1 floor plan.
  { name: "fit-alumni-plan-top", pos: [-51.6, 42, -29.8], target: [-51.1, 0, -29.5] },
  // Close look at the north wing lawn end bay (level 1 bay under the oriel).
  { name: "fit-alumni-bay-lawn", pos: [-74.94, 2.5, -11.19], target: [-68.4, 3, -16.25] },
  // Alumni Hall oblique views matching the two Google 3D references (camera at bearing 285 and 112 degrees from the building center local (-47.8, -28.5)).
  { name: "fit-alumni-oblique-wsw", pos: [-77.7, 21, -20.5], target: [-47.8, 5, -26] },
  { name: "fit-alumni-stair-rear", pos: [-21, 6, -22], target: [-31.6, 0.5, -33.6] },
  { name: "fit-alumni-oblique-ene", pos: [-19.1, 21, -40.1], target: [-47.8, 5, -28.5] },
  { name: "fit-alumni-site-front", pos: [-104, 45, -39], target: [-52, 4.5, -29] },
  { name: "fit-alumni-site-lawn", pos: [-88.1, 4, -55.3], target: [-58.5, 3, -33] },
  { name: "fit-alumni-site-front-north", pos: [-83, 17, -8], target: [-58.2, 2.5, -31] },
  { name: "fit-alumni-site-rear", pos: [-1.7, 39, -12.7], target: [-42.4, 4.5, -24.5] },
  { name: "fit-alumni-site-rear-ground", pos: [-22.84, 1.65, -22.45], target: [-52.6, 3.5, -18.4] },
  { name: "fit-alumni-site-rear-side", pos: [-30.4, 8, -1.9], target: [-39.7, 2, -26.5] },
  { name: "fit-alumni-site-top", pos: [-48, 74, -27], target: [-50, 0, -27] },
  { name: "fit-alumni-entrances-lawn", pos: [-89.16, 1.65, -48.4], target: [-54.47, 4.5, -31.09] },
  { name: "fit-alumni-entrances-terrace", pos: [-64.58, 2.5, -37.17], target: [-54.47, 2.8, -31.09] },
  { name: "fit-alumni-entrances-edge", pos: [-70.04, 6, -28.08], target: [-56.44, 1.8, -32.28] },
  { name: "fit-alumni-entrances-kirkland", pos: [-22.84, 1.65, -22.45], target: [-52.6, 3.5, -18.4] },
  // EBI comparison views use the four aerial bearings and the sidewalk panorama positions.
  { name: "fit-ebi-campus", pos: [-65.7, 128, -108.1], target: [-72, 8, 47] },
  { name: "fit-ebi-kirkland", pos: [109.6, 128, 67.2], target: [-72, 8, 54] },
  { name: "fit-ebi-west-end", pos: [-66.4, 128, 241.8], target: [-72, 8, 56] },
  { name: "fit-ebi-23rd", pos: [-241.8, 128, 66.5], target: [-72, 8, 54] },
  { name: "fit-ebi-plan", pos: [-72, 178, 50], target: [-72, 5, 51] },
  { name: "fit-ebi-tower", pos: [-125.45, 1.65, 2.61], target: [-104.8, 16, -2.48] },
  { name: "fit-ebi-23rd-detail", pos: [-125.45, 1.65, 2.61], target: [-108.49, 7.1, 13.21] },
  { name: "fit-ebi-entrance", pos: [-12.58, 1.65, 84.62], target: [-24, 3, 79.5] },
  { name: "fit-ebi-steps", pos: [-12.58, 1.65, 84.62], target: [-25.6, 2.5, 77.1] },
  { name: "fit-ebi-overlook", pos: [-117, 81, -46], target: [-72, 7, 43] },
  { name: "fit-ebi-raised-walk", pos: [-8, 3.2, 107], target: [-25, 2.8, 94] },
  { name: "fit-ebi-north-ground", pos: [-83.99, 1.65, 121.41], target: [-63, 8, 82.5] },
  { name: "fit-ebi-south-ground", pos: [-92, 2.5, -8.5], target: [-82, 8, 26] },
  { name: "fit-ebi-west-ground", pos: [-130, 2.5, 13], target: [-108, 6, 37] },
  { name: "fit-ebi-front-path", pos: [-65, 1.65, -2.06], target: [-71.28, 3.1, 8.39] },
  { name: "fit-ebi-front-patio", pos: [-75, 32, -13.2], target: [-79.8, 1.7, 2.3] },
  { name: "fit-ebi-campus-portal", pos: [-39.5, 1.7, 11.6], target: [-56, 7.0, 23.2] },
  { name: "fit-ebi-campus-vault", pos: [-46.09, 1.75, 16.58], target: [-57.71, 1.72, 35.84] },
  { name: "fit-ebi-main-court", pos: [-71.94, 1.7, 36.02], target: [-76, 5.5, 58.0] },
  { name: "fit-ebi-cloister", pos: [-57.71, 1.75, 35.84], target: [-73.46, 1.85, 61.96] },
  { name: "fit-ebi-east-court-vault", pos: [-74.23, 1.75, 59.16], target: [-61.33, 1.7, 68.75] },
  { name: "fit-ebi-west-court-vault", pos: [-65.95, 1.75, 25.3], target: [-84.60, 2.0, 20.21] },
  { name: "fit-ebi-court-bridge", pos: [-98.33, 1.65, 23.60], target: [-104.3, 3.1, 35.0] },
  { name: "fit-ebi-court-bridge-north", pos: [-110.03, 1.65, 42.82], target: [-105.90, 3.1, 34.22] },
  { name: "fit-ebi-courtyard-new-link", pos: [-90.95, 2.78, 55.32], target: [-99.25, 2.85, 50.31] },
  { name: "fit-ebi-courtyard-new-link-west", pos: [-107.30, 3.60, 45.46], target: [-97.54, 2.75, 51.35] },
  { name: "fit-ebi-courtyard-cloister-lawn", pos: [-75.34, 9, 45.53], target: [-83.01, 2.15, 38.68] },
  { name: "fit-ebi-courtyard-west-lawns", pos: [-110.03, 11, 42.82], target: [-102.63, 2.5, 32.68] },
  { name: "fit-ebi-east-stair-court", pos: [-52.29, 1.95, 61.13], target: [-57.26, 1.55, 58.13] },
  { name: "fit-ebi-east-stair-oblique", pos: [-47.24, 7, 66.69], target: [-57.68, 1.6, 57.87] },
  { name: "fit-ebi-east-entries", pos: [-45.53, 5.1, 70.05], target: [-58.17, 3.1, 63.36] },
  { name: "fit-ebi-belfry-terrace-aerial", pos: [-115.52, 43, -31.14], target: [-99.55, 13.0, -3.41] },
  { name: "fit-ebi-belfry-circle", pos: [-127.91, 1.8, -10.59], target: [-104.33, 13.0, -2.16] },
  { name: "fit-ebi-belfry-stair", pos: [-111.94, 1.7, -19.65], target: [-98.84, 1.95, -12.33] },
  { name: "fit-ebi-belfry-roof", pos: [-107.29, 48, -27.35], target: [-104.33, 27.75, -2.16] },
  { name: "fit-ebi-belfry-chamber", pos: [-103.08, 26.10, -2.97], target: [-107.45, 27.20, 2.92] },
  { name: "fit-ebi-belfry-collar", pos: [-132.90, 31, -4.26], target: [-104.33, 23.5, -2.16] },
  { name: "fit-ebi-belfry-circle-join", pos: [-132.06, 19, 2.09], target: [-107.03, 8.5, -0.68] },
  { name: "fit-rand-sarratt-yard", pos: [-72, 32, -125], target: [-52, 5, -165], hour: 11 },
  { name: "fit-rand-sarratt-return", pos: [-59.9, 2.3, -152], target: [-76.7, 7, -166.8], hour: 10 },
  { name: "fit-rand-sarratt-cinema", pos: [-61.1, 2.3, -242.8], target: [-70.6, 4.2, -224], hour: 11 },
  { name: "fit-rand-sarratt-deck", pos: [-48, 2.4, -140], target: [-39, 6.3, -162], hour: 11 },
  { name: "fit-peabody-bridge-sign", pos: [265, 2.25, -489], target: [266.17, 8.0, -467.91], hour: 13 },
  { name: "fit-peabody-bridge-avenue", pos: [260.8, 2.15, -503], target: [266.25, 5, -467.9], hour: 14 },
  { name: "fit-peabody-bridge-overview", pos: [310, 38, -427], target: [278, 4, -464], hour: 10 },
  { name: "fit-peabody-bridge-mrb-stair", pos: [268, 11, -448], target: [244, 3, -436], hour: 12 },
  { name: "fit-peabody-bridge-mrb-entry", pos: [240.4, 7.4, -453.3], target: [244.4, 8.2, -423], hour: 12 },
  { name: "fit-peabody-bridge-mrb-gallery", pos: [244.1, 7.6, -425], target: [248.3, 7.8, -400], hour: 12 },
  { name: "fit-peabody-bridge-main-landing", pos: [241, 3.1, -461.8], target: [284, 5.3, -470], hour: 10 },
  { name: "fit-peabody-bridge-peabody-landing", pos: [325, 2.2, -474.5], target: [256, 5.3, -466.7], hour: 10 },
  { name: "fit-alumni-lawn-front-cole", pos: [-108, 2.8, -172.5], target: [-130, 6, -186], hour: 10 },
  { name: "fit-alumni-lawn-front-tolman", pos: [-109.47, 2.4, -103.44], target: [-134.12, 6, -118.14], hour: 10 },
  { name: "fit-alumni-lawn-front-mcgill", pos: [-137, 2.4, -44], target: [-167.75, 7, -61.66], hour: 10 },
  { name: "fit-alumni-lawn-cole", pos: [-111, 17, -151], target: [-136, 6, -185], hour: 10 },
  { name: "fit-alumni-lawn-tolman", pos: [-108, 17, -95], target: [-139, 6, -126], hour: 10 },
  { name: "fit-alumni-lawn-mcgill", pos: [-134, 18, -46], target: [-175, 6, -55], hour: 10 },
  { name: "fit-rand-overhead", pos: [-22, 110, -195], target: [-22, 0, -194] },
  { name: "fit-rand-oblique-campus", pos: [37, 44, -158], target: [-22, 5, -193] },
  { name: "fit-rand-oblique-service", pos: [-80, 42, -220], target: [-25, 5, -193] },
  { name: "fit-rand-patio-east", pos: [16, 29, -162], target: [-20, 2.8, -159] },
  { name: "fit-rand-patio-street-entry", pos: [-6.16, 2.5, -161.74], target: [-24.91, 2.3, -168.68] },
  { name: "fit-rand-patio-street-walls", pos: [-14.83, 2.5, -160.54], target: [-34.22, 2.1, -155.64] },
  { name: "fit-rand-patio-plan", pos: [-17, 34, -158], target: [-17, 0, -157] },
  { name: "fit-rand-terrace", pos: [-4, 2.5, -153], target: [-24, 3, -165] },
  { name: "fit-rand-concrete-service", pos: [-44.25, 2.5, -225.95], target: [-39.55, 2.5, -201.4] },
  { name: "fit-rand-concrete-overhead", pos: [-22, 104, -195], target: [-22, 0, -194] },
  { name: "fit-rand-concrete-campus", pos: [1.45, 6, -177.9], target: [9.27, 1, -208.2] },
  { name: "fit-rand-north-stairs", pos: [-23.2, 2.7, -142.8], target: [-42, 2, -152] },
  { name: "fit-rand-north-deck", pos: [-51, 8, -136], target: [-39, 2, -150] },
  { name: "fit-rand-north-plan", pos: [-39, 35, -149], target: [-39, 0, -150] },
  // Lidar massing checks (compare npm run build:specs -- --no-lidar against the default).
  // Wilson's long walls face the campus (southwest) and 21st Avenue (northeast).
  { name: "fit-wilson-campus", pos: [151, 3, 58], target: [187, 8, 81], hour: 15 },
  { name: "fit-wilson-entrance-north", pos: [166.95, 1.75, 82.96], target: [174.05, 2.1, 87.24], hour: 15 },
  { name: "fit-wilson-entrance-south", pos: [182.18, 1.75, 57.70], target: [189.29, 2.1, 61.98], hour: 15 },
  { name: "fit-wilson-avenue", pos: [226, 3, 107], target: [195, 10, 88], hour: 9 },
  { name: "fit-wilson-north-end", pos: [155.2, 12, 129.9], target: [166.8, 10, 115.3], hour: 14 },
  { name: "fit-wilson-south-end", pos: [214.6, 12, 31.4], target: [207.1, 10, 49.4], hour: 10 },
  { name: "fit-wilson-campus-oblique", pos: [128, 45, 95], target: [188, 8, 82], hour: 14 },
  { name: "fit-wilson-avenue-oblique", pos: [247, 47, 68], target: [188, 8, 82], hour: 10 },
  { name: "fit-wilson-plan", pos: [188, 115, 81], target: [188, 0, 82], hour: 12 },
  { name: "lidar-wilson", pos: [147.2, 24, 41.2], target: [189.2, 6, 83.2] },
  { name: "lidar-furman", pos: [95.5, 24, -78.0], target: [137.5, 6, -36.0] },
  { name: "lidar-calhoun", pos: [80.6, 24, -145.3], target: [122.6, 6, -103.3] },
  { name: "lidar-garland", pos: [72.2, 24, -228.0], target: [114.2, 6, -186.0] },
  { name: "lidar-buttrick", pos: [-20.7, 24, -308.4], target: [21.3, 6, -266.4] },
  { name: "fit-zeppos-nw", pos: [-493, 61, -61], target: [-431, 32, -151] },
  { name: "fit-zeppos-tower-s", pos: [-340, 49, -230], target: [-395, 43, -150] },
  { name: "fit-zeppos-bird", pos: [-381, 145, -279], target: [-435, 24, -148] },
  { name: "fit-zeppos-gate", pos: [-468, 3, -240], target: [-445, 8, -196] },
  { name: "fit-zeppos-overhead", pos: [-425.64, 170, -154.2], target: [-425.64, 2, -153.99] },
  { name: "fit-zeppos-west-end-eye", pos: [-457.13, 2.0, -107.59], target: [-443.53, 15, -132.08] },
  { name: "fit-zeppos-25th-portal", pos: [-478.40, 1.75, -178.81], target: [-459.56, 3.4, -167.45] },
  { name: "fit-zeppos-west-court", pos: [-440.55, 2.0, -158.31], target: [-453.04, 3.65, -168.05] },
  { name: "fit-zeppos-east-court", pos: [-414.01, 2.05, -134.04], target: [-410.0, 2.4, -147.58] },
  { name: "fit-zeppos-arcade", pos: [-421.6, 2.1, -135.6], target: [-416.5, 3.9, -131.4] },
  { name: "fit-zeppos-arcade-inside", pos: [-426.89, 1.72, -131.39], target: [-414.9, 2.9, -126.69] },
  { name: "fit-zeppos-campus-door", pos: [-401.3, 2.05, -183.69], target: [-410.17, 7.0, -169.18] },
  { name: "fit-zeppos-court-portal", pos: [-403.35, 1.9, -174.41], target: [-408.51, 3.3, -165.85] },
  { name: "fit-zeppos-gallery", pos: [-426.58, 1.9, -135.87], target: [-415.68, 2.68, -153.94] },
  { name: "fit-zeppos-gallery-court", pos: [-410.76, 2.2, -138.0], target: [-422.06, 3.18, -142.49] },
  { name: "fit-zeppos-pavilion-inside", pos: [-443.16, 1.8, -194.63], target: [-438.24, 2.7, -193.12] },
  { name: "fit-zeppos-tower-door", pos: [-370.20, 2.05, -123.85], target: [-379.14, 5.0, -126.92] },
  { name: "fit-zeppos-roof-crown-west", pos: [-496.67, 48, -140.78], target: [-471.78, 28, -149.13] },
  { name: "fit-zeppos-roof-crown-campus", pos: [-454.97, 48, -151.83], target: [-471.78, 28, -149.13] },
  { name: "fit-zeppos-roof-crown-street", pos: [-507.46, 1.85, -146.12], target: [-471.78, 24, -149.13] },
  { name: "fit-zeppos-roof-courts", pos: [-397.23, 87, -201.08], target: [-431.31, 17, -150.4] },
  { name: "fit-zeppos-roof-west-court", pos: [-434.01, 47, -167.21], target: [-454.25, 22, -166.58] },
  { name: "fit-zeppos-roof-top", pos: [-428.04, 110, -151.94], target: [-427.53, 18, -152.79] },
  { name: "fit-west-end-tower-pillars", pos: [-413.5, 94, -122.3], target: [-388.8, 72.5, -132.25] },
  { name: "fit-west-end-tower-taper-oblique", pos: [-368.55, 105.0, -111.7], target: [-388.42, 76.0, -132.24] },
  { name: "fit-west-end-tower-taper-overhead", pos: [-400.7, 122.0, -123.1], target: [-388.42, 83.0, -132.24] },
  { name: "fit-west-end-tower-taper-street", pos: [-448.0, 2.7, -84.4], target: [-388.42, 56.0, -132.24] },
  { name: "fit-west-end-tower-detail-west", pos: [-425.72, 81, -119], target: [-388.42, 77, -132.24] },
  { name: "fit-west-end-tower-detail-campus", pos: [-351.93, 88, -138.72], target: [-388.51, 79, -132.29] },
  { name: "fit-west-end-tower-silhouette", pos: [-512.71, 12, -102.58], target: [-388.82, 47, -131.78] },
  { name: "fit-west-end-tower-crown", pos: [-364.11, 107, -137.89], target: [-388.51, 86, -132.29] },
  { name: "fit-west-end-tower-above", pos: [-388.9, 123, -131.83], target: [-388.59, 89, -132.34] },
  { name: "fit-west-end-tower-chamber", pos: [-391.06, 82.4, -128.05], target: [-388.37, 84.65, -132.33] },
  { name: "fit-west-end-tower-balcony", pos: [-387.79, 91.3, -136.77], target: [-386.25, 90.8, -129.06] },
  { name: "fit-west-end-tower-at-night", pos: [-424.72, 66, -115], target: [-389.42, 78, -132.24], hour: 21 },
  { name: "miss-zeppos", pos: [-428, 90, -230], target: [-428, 6, -155] },
  { name: "miss-zeppos-top", pos: [-428, 180, -160], target: [-428, 0, -155] },
  { name: "miss-carmichael", pos: [-261, 90, -140], target: [-261, 6, -67] },
  { name: "miss-rothschild", pos: [-356, 50, -170], target: [-356, 6, -129] },
  // Visual samples of the campus-wide mesh build, with the camera aimed at each cluster.
  { name: "campus-fit-west", pos: [-402, 60, -189], target: [-337, 16, -108] },
  { name: "campus-fit-ingram", pos: [-150, 56, -22], target: [-73, 12, 45] },
  { name: "campus-fit-core", pos: [-110, 57, -268], target: [-53, 12, -196] },
  { name: "campus-fit-kissam", pos: [146, 67, 65], target: [93.5, 14, 130.6] },
  // Warren, Moore and Kissam share the same plan grid and court approaches.
  { name: "fit-warren-moore-overhead", pos: [89, 175, 135], target: [89, 4, 137] },
  { name: "fit-warren-moore-campus-oblique", pos: [156, 105, 27], target: [89, 10, 136] },
  { name: "fit-warren-moore-west-end-oblique", pos: [21, 105, 254], target: [89, 10, 136] },
  { name: "fit-warren-moore-kirkland-oblique", pos: [12.3, 77, 35.6], target: [85, 8, 138] },
  { name: "fit-warren-moore-21st-oblique", pos: [211, 77, 173], target: [89, 8, 136] },
  { name: "fit-warren-moore-rice", pos: [16.6, 2.7, 86.2], target: [34, 10, 103] },
  { name: "fit-warren-moore-smith", pos: [44, 2.8, 168.3], target: [50, 14, 149] },
  { name: "fit-warren-moore-elliston", pos: [176.1, 2.7, 182], target: [153, 12, 170] },
  { name: "fit-warren-moore-delbruck", pos: [148, 2.4, 115.1], target: [135, 9, 125.5] },
  { name: "fit-warren-moore-kissam", pos: [70, 2.4, 108.1], target: [94, 6, 127] },
  { name: "fit-warren-moore-kissam-lawn", pos: [83.16, 2.4, 90.35], target: [87.08, 7, 124.34] },
  { name: "fit-warren-moore-kissam-glazing", pos: [61.56, 2.4, 91.26], target: [87.08, 7, 124.34] },
  { name: "fit-warren-moore-kissam-grade", pos: [89.96, 2.3, 100.34], target: [87.08, 3.4, 124.34] },
  { name: "fit-warren-moore-kissam-east", pos: [114.58, 2.4, 128.18], target: [111.67, 4.2, 132.97] },
  { name: "fit-warren-moore-moore-entry", pos: [57.7, 2.4, 126.4], target: [54.4, 5.4, 138.8] },
  { name: "fit-warren-moore-warren-entry", pos: [130.2, 2.4, 142], target: [134.3, 4, 136] },
  { name: "fit-warren-moore-warren-court", pos: [121, 3.5, 153.2], target: [119, 7, 131] },
  { name: "fit-warren-moore-passage-west", pos: [96.4, 2.35, 116.8], target: [106.7, 3.3, 122.8] },
  { name: "fit-warren-moore-passage-east", pos: [118.1, 2.4, 129.2], target: [106.7, 3.3, 122.8] },
  { name: "fit-kissam-front-overhead", pos: [84.97, 49, 105.9], target: [84.95, 1.2, 106.66] },
  { name: "fit-kissam-front-oblique", pos: [103.22, 22, 92.02], target: [84.95, 1.2, 106.66] },
  { name: "fit-kissam-front-approach", pos: [91.19, 2.05, 96.4], target: [85.35, 4.8, 112.9] },
  { name: "fit-kissam-front-lawn-benches", pos: [72.84, 2, 95.78], target: [87.08, 4.1, 124.34] },
  { name: "fit-kissam-columns-lawn", pos: [70.49, 1.75, 90.02], target: [81.39, 2.25, 114.44] },
  { name: "fit-kissam-columns-oblique", pos: [72.7, 9, 84.46], target: [81.13, 2.35, 114.87] },
  { name: "fit-kissam-racks-delbruck", pos: [101.48, 1.8, 96.81], target: [91.64, 1.35, 107.21] },
  { name: "fit-kissam-racks-oblique", pos: [92.6, 10, 90.24], target: [93.82, 0.7, 103.62] },
  { name: "fit-kissam-racks-moore", pos: [60.22, 1.9, 112.69], target: [54.14, 1.4, 126.54] },
  { name: "campus-fit-library", pos: [171, 58, -323], target: [224, 11, -275] },
  { name: "campus-fit-peabody", pos: [418, 66, -665], target: [345, 9, -648] },
  { name: "campus-fit-commons", pos: [575, 57, -771], target: [509, 10, -722] },
  { name: "campus-fit-wyatt", pos: [396, 69, -945], target: [344, 11, -904] },
  { name: "fit-carmichael-bird", pos: [-258, 116, -73], target: [-258, 12, -67] },
  { name: "fit-carmichael-west-end", pos: [-310, 12, 1], target: [-277, 11, -32] },
  { name: "fit-carmichael-courts", pos: [-233, 57, -128], target: [-258, 13, -67] },
  { name: "fit-carmichael-west-end-east", pos: [-266.95, 2.5, 10.83], target: [-277.73, 12, -35.20] },
  { name: "fit-carmichael-west-end-street", pos: [-299.54, 2.5, -10.62], target: [-283.82, 10, -38.62] },
  { name: "fit-carmichael-24th", pos: [-295.66, 2.3, -97.80], target: [-281.16, 9, -92.62] },
  { name: "fit-carmichael-admissions", pos: [-225.00, 2.4, -48.12], target: [-236.60, 9, -58.85] },
  { name: "fit-carmichael-plaza", pos: [-205.47, 3, -114.70], target: [-244.89, 9, -100.85] },
  { name: "fit-carmichael-oblique-west", pos: [-278.35, 65, -132.40], target: [-262.05, 11, -68.39] },
  { name: "fit-carmichael-oblique-east", pos: [-244.24, 64, -1.43], target: [-261.43, 10, -68.56] },
  { name: "fit-carmichael-24th-portal", pos: [-292.35, 2.35, -105.75], target: [-278.39, 8.2, -97.92] },
  { name: "fit-carmichael-admissions-portal", pos: [-216.26, 2.5, -56.93], target: [-229.90, 8.25, -64.59] },
  { name: "fit-carmichael-court-patio", pos: [-265.63, 6.7, -88.33], target: [-243.54, 13, -72.24] },
  { name: "fit-carmichael-court-lawn", pos: [-271.77, 3.1, -63.29], target: [-266.62, 8, -64.94] },
  { name: "fit-carmichael-west-vault", pos: [-275.34, 6.65, -96.42], target: [-263.06, 5.7, -89.53] },
  { name: "fit-carmichael-east-vault", pos: [-232.51, 2.8, -65.95], target: [-246.47, 2.7, -73.78] },
  { name: "fit-carmichael-lobby-entry", pos: [-272.81, 6.8, -94.89], target: [-273.94, 6.8, -91.94] },
  { name: "fit-carmichael-joins-west-low", pos: [-278.66, 1.6, -100.08], target: [-272.86, 6.8, -94.81] },
  { name: "fit-carmichael-joins-west-vault", pos: [-274.62, 6.7, -95.80], target: [-266.52, 7, -91.26] },
  { name: "fit-carmichael-joins-lawn-west", pos: [-285.08, 1.55, -69.28], target: [-281.51, 3.85, -67.18] },
  { name: "fit-carmichael-joins-lawn-west-floor", pos: [-285.08, 5.1, -69.28], target: [-281.51, 3.85, -67.18] },
  { name: "fit-carmichael-joins-east-north", pos: [-227.64, 2.25, -55.83], target: [-231.59, 4.2, -65.33] },
  { name: "fit-carmichael-joins-east-south", pos: [-219.66, 2.65, -68.55], target: [-231.08, 3.9, -65.67] },
  { name: "fit-carmichael-joins-lawn-east", pos: [-257.74, 2.5, -50.88], target: [-251.45, 4.15, -47.25] },
  { name: "fit-carmichael-joins-west-end", pos: [-325.29, 2.35, -39.89], target: [-306.59, 2.5, -63.84] },
  { name: "fit-carmichael-joins-promenade", pos: [-279.77, 12.7, -110.51], target: [-299.85, 1.5, -73.78] },
  { name: "fit-carmichael-joins-promenade-eye", pos: [-282.94, 1.9, -105.43], target: [-297.96, 1.6, -79.04] },
  { name: "fit-rothschild-bird", pos: [-301, 106, -209], target: [-341, 12, -116] },
  { name: "fit-rothschild-courts", pos: [-307, 58, -181], target: [-341, 13, -116] },
  { name: "fit-rothschild-overhead", pos: [-333.9, 125, -109.1], target: [-333.9, 0, -108.1] },
  { name: "fit-rothschild-east-oblique", pos: [-259.3, 76, -129.1], target: [-333.8, 10, -108.2] },
  { name: "fit-rothschild-west-end-oblique", pos: [-349.5, 76, -18.7], target: [-333.8, 11, -108.2] },
  { name: "fit-rothschild-west-end", pos: [-368.7, 2.3, -53.9], target: [-352.5, 10, -80.9] },
  { name: "fit-rothschild-24th", pos: [-310.1, 2.3, -61.7], target: [-303.3, 7.5, -86.5] },
  { name: "fit-rothschild-zeppos-side", pos: [-377.1, 2.3, -131.6], target: [-368.0, 7.0, -120.4] },
  { name: "fit-rothschild-campus", pos: [-300.2, 2.5, -153.8], target: [-316.9, 9.0, -126.1] },
  { name: "fit-rothschild-gateway", pos: [-348.0, 2.3, -139.0], target: [-331.2, 9.0, -128.9] },
  { name: "fit-rothschild-public-court", pos: [-307.0, 2.2, -112.0], target: [-321.2, 5.0, -124.3] },
  { name: "fit-rothschild-west-tunnel", pos: [-326.49, 2.0, -126.06], target: [-323.17, 4.05, -123.94] },
  { name: "fit-rothschild-east-tunnel", pos: [-296.82, 2.0, -108.17], target: [-294.49, 3.6, -106.76] },
  { name: "fit-rothschild-east-mouth", pos: [-288.71, 2.5, -103.27], target: [-296.82, 3.2, -108.17] },
  { name: "fit-rothschild-west-vault-left", pos: [-326.98, 1.9, -126.36], target: [-330.07, 1.55, -124.62] },
  { name: "fit-rothschild-west-vault-right", pos: [-325.91, 1.9, -125.71], target: [-322.82, 1.55, -127.44] },
  { name: "fit-rothschild-east-vault-left", pos: [-297.49, 1.9, -108.57], target: [-300.57, 1.55, -106.84] },
  { name: "fit-rothschild-east-vault-right", pos: [-296.25, 1.9, -107.82], target: [-293.16, 1.55, -109.54] },
  { name: "fit-rothschild-main-entry", pos: [-340.2, 2.2, -130.3], target: [-344.3, 2.2, -123.9] },
  { name: "main-fit-memorial", pos: [-396, 113, -505], target: [-399, 13, -409] },
  { name: "main-fit-mcgugin", pos: [-722, 97, -687], target: [-553, 14, -632] },
  { name: "main-fit-blair", pos: [-411, 101, -1064], target: [-292, 11, -1060] },
  { name: "main-fit-law", pos: [302, 69, -77], target: [221, 13, -23] },
  { name: "main-fit-owen", pos: [246, 92, -215], target: [252, 13, -113] },
  { name: "main-fit-owen-street", pos: [326, 16, -149], target: [271, 15, -115] },
  { name: "main-fit-furman", pos: [182, 46, -85], target: [136, 13, -35] },
  { name: "main-fit-stevenson", pos: [104, 101, -510], target: [102, 17, -381] },
  { name: "main-fit-medical-north", pos: [224, 144, -591], target: [127, 18, -496] },
  { name: "main-fit-medical-hospital", pos: [148, 134, -850], target: [91, 35, -686] },
  { name: "main-fit-medical-hospital-west", pos: [-83, 149, -674], target: [96, 31, -688] },
  { name: "main-fit-old-gym", pos: [-179, 34, -29], target: [-158, 10, 22] },
  { name: "main-fit-west-houses", pos: [-430, 71, -337], target: [-334, 7, -240] },
  { name: "main-fit-central-houses", pos: [-121, 56, -174], target: [-187, 7, -107] },
  // shortcut: no scooter view yet, add it when the scooter lands in Phase 3.
  { name: "grass-close", pos: [-6.6, 0.45, -66.8], target: [-10, 0.12, -65.5], hour: 12 },
  { name: "grass-mid", pos: [0, 2, -70], target: [-16, 0.15, -55], hour: 11 },
  { name: "grass-far", pos: [10, 22, -88], target: [-12, 0, -56], hour: 11 },
  { name: "grass-lawn-morning", pos: [-88.1, 3.3, -55.3], target: [-81.3, 0.15, -49.3], hour: 11.52 },
  { name: "grass-lawn-afternoon", pos: [-88.1, 3.3, -55.3], target: [-81.3, 0.15, -49.3], hour: 17.08 },
  { name: "grass-lawn-path", pos: [-5.5, 1.25, -69], target: [-12, 0.1, -65], hour: 11.52 },
  // Featheringill / Jacobs Hall (way/178414029): L-shaped, south bar along z -420 to -360, east wing along x 0 to 22.
  { name: "fit-fgh-campus", pos: [-30, 120, -520], target: [-30, 8, -365] },
  { name: "fit-fgh-plan", pos: [-30, 190, -362], target: [-30, 5, -363] },
  { name: "fit-fgh-south", pos: [-30, 2.5, -445], target: [-30, 8, -410] },
  { name: "fit-fgh-southwest", pos: [-105, 2.5, -440], target: [-60, 8, -400] },
  { name: "fit-fgh-east", pos: [45, 2.5, -360], target: [15, 8, -362] },
  { name: "fit-fgh-north", pos: [10, 2.5, -285], target: [10, 8, -320] },
  { name: "fit-fgh-court", pos: [-30, 2.5, -345], target: [-35, 8, -375] },
  { name: "fit-fgh-ne-oblique", pos: [70, 40, -280], target: [0, 8, -360] },
  ...CALHOUN_VIEWS,
  ...stadiumViews(),
  ...memorialViews(),
  ...centralLibraryViews(),
  ...blairViews(),
];

function centralLibraryViews(): View[] {
  const at = (u: number, w: number, y: number): [number, number, number] => {
    const [x, z] = gridPoint(5.6, u, w);
    return [x, y, z];
  };
  return [
    { name: "fit-central-library-top", pos: at(-251.5, 258, 155), target: at(-251.5, 258.5, 0), hour: 12 },
    { name: "fit-central-library-bird-ne", pos: at(-200, 345, 78), target: at(-252, 258, 10), hour: 11 },
    { name: "fit-central-library-bird-se", pos: at(-305, 345, 78), target: at(-252, 258, 10), hour: 14 },
    { name: "fit-central-library-bird-sw", pos: at(-305, 175, 78), target: at(-252, 258, 10), hour: 15 },
    { name: "fit-central-library-bird-nw", pos: at(-195, 175, 78), target: at(-252, 258, 10), hour: 10 },
    { name: "fit-central-library-plaza", pos: at(-251, 212.1, 1.6), target: at(-251.5, 197, -0.6), hour: 14 }, // 2026-12 photo of the bistro plaza
    { name: "fit-central-library-nw-arm", pos: at(-245.2, 208.9, 3), target: at(-227.2, 222.9, 5), hour: 16 },
    { name: "fit-central-library-west-lawn", pos: at(-251.5, 198, 2.2), target: at(-251.5, 232, 12), hour: 14 },
    { name: "fit-central-library-nw-lawn", pos: at(-214, 204, 2.2), target: at(-240, 232, 11), hour: 10 },
    { name: "fit-central-library-sw-lawn", pos: at(-288, 204, 2.2), target: at(-264, 232, 11), hour: 15 },
    { name: "fit-central-library-east-21st", pos: at(-251.5, 326, 2.2), target: at(-251.5, 290, 13), hour: 10 },
    { name: "fit-central-library-ne-21st", pos: at(-205, 324, 2.2), target: at(-242, 286, 11), hour: 10 },
    { name: "fit-central-library-se-21st", pos: at(-296, 320, 2.2), target: at(-264, 286, 11), hour: 11 },
    { name: "fit-central-library-north-drive", pos: at(-202, 275, 2.2), target: at(-238, 270, 9), hour: 11 },
    { name: "fit-central-library-south-walk", pos: at(-292, 267, 2.2), target: at(-272, 255, 10), hour: 14 },
    { name: "fit-central-library-west-entry", pos: at(-251.5, 212, 2.0), target: at(-251.5, 229.5, 3.5), hour: 15 },
    { name: "fit-central-library-north-plaza", pos: at(-214, 288, 2.0), target: at(-234, 268, 4.5), hour: 10 },
    { name: "fit-central-library-south-plaza", pos: at(-292, 278, 2.0), target: at(-270, 268, 4.5), hour: 14 },
    { name: "fit-central-library-east-terrace", pos: at(-229, 291, 6.2), target: at(-255, 291, 4.5), hour: 10 },
    { name: "fit-central-library-sw-patio", pos: at(-273.5, 207.5, 2.2), target: at(-275.5, 221.0, 3.2), hour: 15 },
    { name: "fit-central-library-north-lobby", pos: at(-235.4, 286.0, 5.2), target: at(-235.4, 271.5, 5.0), hour: 10 },
  ];
}

function memorialViews(): View[] {
  return [
    { name: "fit-memorial-top", pos: [-399, 210, -408.5], target: [-399, 0, -409] },
    { name: "fit-memorial-bird-se", pos: [-305, 95, -555], target: [-402, 10, -406] },
    { name: "fit-memorial-bird-ne", pos: [-295, 85, -260], target: [-405, 10, -412] },
    { name: "fit-memorial-bird-nw", pos: [-520, 90, -280], target: [-395, 10, -412] },
    { name: "fit-memorial-bird-sw", pos: [-520, 95, -540], target: [-395, 10, -408] },
    { name: "fit-memorial-east-street", pos: [-324, 2.5, -408], target: [-365, 10, -416] },
    { name: "fit-memorial-ne-entry", pos: [-352, 2.5, -365], target: [-382, 8, -385] },
    { name: "fit-memorial-north-kensington", pos: [-412, 2.5, -328], target: [-408, 12, -372] },
    { name: "fit-memorial-west-parmer", pos: [-478, 2.5, -395], target: [-452, 9, -412] },
    { name: "fit-memorial-south-hawkins", pos: [-382, 8.0, -490], target: [-385, 10, -444] },
    { name: "fit-memorial-se-corner", pos: [-318, 2.5, -465], target: [-362, 10, -440] },
  ];
}

function stadiumViews(): View[] {
  const at = (u: number, w: number, y: number): [number, number, number] => {
    const [x, z] = gridPoint(9.2, u, w);
    return [x, y, z];
  };
  return [
    { name: "fit-stadium-top", pos: at(-553, -467, 260), target: at(-552, -467, 0) },
    { name: "fit-stadium-bird-ne", pos: at(-410, -310, 105), target: at(-550, -470, 8) },
    { name: "fit-stadium-bird-se", pos: at(-670, -330, 88), target: at(-540, -475, 10) },
    { name: "fit-stadium-bird-sw", pos: at(-685, -615, 95), target: at(-545, -460, 10) },
    { name: "fit-stadium-bird-nw", pos: at(-400, -610, 85), target: at(-550, -465, 10) },
    { name: "fit-stadium-west-street", pos: at(-555, -568, 2.2), target: at(-555, -520, 16) },
    { name: "fit-stadium-north-street", pos: at(-422, -496, 2.2), target: at(-456, -490, 10) },
    { name: "fit-stadium-kensington", pos: at(-418, -451, 2.2), target: at(-458, -445, 9) },
    { name: "fit-stadium-parmer", pos: at(-428, -395, 2.5), target: at(-460, -422, 6) },
    { name: "fit-stadium-south-street", pos: at(-668, -468, 2.2), target: at(-625, -468, 12) },
    { name: "fit-stadium-east-walk", pos: at(-555, -346, 3.0), target: at(-555, -396, 12) },
    { name: "fit-stadium-field-north", pos: at(-585, -467, 2.5), target: at(-470, -467, 14) },
    { name: "fit-stadium-field-south", pos: at(-505, -467, 2.5), target: at(-615, -467, 10) },
  ];
}

// Blair School of Music and the Ingram Center. Birds match the Google Earth obliques in data/reference/blair (240 m range at 35 deg
// field of view; 112 m at the game 70 deg keeps the whole complex in frame; 55 deg tilt; heading = view direction).
// Street views stand at each panorama.
function blairViews(): View[] {
  const center: [number, number] = [-290, -1061];
  const look = (x: number, z: number, heading: number, range: number): [number, number] => {
    const h = heading * Math.PI / 180;
    return [x + Math.sin(h) * range, z + Math.cos(h) * range];
  };
  const bird = (name: string, heading: number): View => {
    const [x, z] = look(center[0], center[1], heading + 180, 112);
    return { name: `fit-blair-bird-${name}`, pos: [x, 86, z], target: [center[0], 8, center[1]], hour: 13 };
  };
  const street = (name: string, x: number, z: number, heading: number): View => {
    const [tx, tz] = look(x, z, heading, 30);
    return { name: `fit-blair-${name}`, pos: [x, 2.2, z], target: [tx, 4.8, tz], hour: 13 };
  };
  return [
    // The top view goes after the birds so nearby chunks have streamed in at full detail.
    bird("s", 0), bird("sw", 45), bird("w", 90), bird("nw", 135), bird("n", 180), bird("ne", 225), bird("e", 270), bird("se", 315),
    { name: "fit-blair-top", pos: [center[0], 150, center[1] - 0.5], target: [center[0], 0, center[1]], hour: 12 },
    street("sv-ne-corner", -196.5, -1021.0, 225), street("sv-n-ingram", -244.4, -1013.7, 187),
    street("sv-n-mid", -295.4, -1017.2, 187), street("sv-n-west", -335.9, -1009.7, 200),
    street("sv-nw-corner", -379.2, -999.0, 135), street("sv-w-25th", -383.5, -1038.4, 97),
    street("sv-sw-corner", -380.0, -1099.6, 45), street("sv-s-west", -334.9, -1106.0, 7),
    street("sv-s-mid", -286.6, -1111.9, 7), street("sv-s-east", -237.2, -1117.8, 7),
    street("sv-se-corner", -207.2, -1121.4, 315), street("sv-e-24th", -191.1, -1056.1, 277),
    // Close views of the entrances.
    street("plaza-door", -286.7, -1037.2, 187.6), street("west-door", -368.4, -1029.4, 97.6), street("ingram-east-door", -208.7, -1057.8, 277.6),
  ];
}

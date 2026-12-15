import { OFFCAMPUS } from "./offcampus";
import { CAMPUS_SITES } from "./fitCampusSites";
// Reconstruction plan for every building. Pure functions, no I/O.
// Companion to docs/building-reconstruction-guide.md (family and part IDs are defined there).
// Every OSM building gets a spec: a landmark recipe, else a name rule, else a type rule, else a zone rule.

import { BUTTRICK } from "./fitButtrick";
import { FEATHERINGILL } from "./fitFeatheringill";
import { FINANCIAL_AID } from "./fitFinancialAid";
import { FURMAN } from "./fitFurman";
import { LANGFORD } from "./fitLangford";
import { NEELY } from "./fitNeely";
import { SCARRITT } from "./fitScarritt";
import { VAUGHN } from "./fitVaughn";
import { WILSON_MUSIC } from "./fitWilsonMusic";
import { CARMICHAEL } from "./carmichaelFit";
import { CHAFFIN_FITS } from "./chaffinFit";
import { HIGHLAND_TOWERS } from "./highlandTowersFit";
import { HIGHLAND_GARAGE } from "./highlandGarageFit";
import { MAYFIELD_FITS } from "./mayfieldFit";
import { KISSAM, MOORE, WARREN } from "./warrenMooreFit";
import { ZEPPOS } from "./zepposFit";
import { CALHOUN } from "./fitCalhoun";
import { COLE } from "./fitCole";
import { TOLMAN } from "./fitTolman";
import { MCGILL } from "./fitMcGill";
import { WILSON } from "./fitWilson";
import { GARLAND } from "./fitGarland";
import { DIVINITY } from "./fitDivinity";
import { BENSON, OLD_CENTRAL } from "./fitBenson";
import { STADIUM_MASSING } from "./fitStadium";
import { CENTRAL_LIBRARY } from "./fitCentralLibrary";
import { STUDIO_ART } from "./fitStudioArt";
import { BLAIR, INGRAM_CENTER } from "./fitBlair";
import { REC_CENTER } from "./fitRecCenter";

export type Family = "F1" | "F2" | "F3" | "F4" | "F5" | "F6" | "F7" | "F8" | "F9" | "F10" | "F11";
export type RoofKind = "flat" | "gable" | "hip" | "mansard";
export type Confidence = "high" | "medium" | "low";
export type SpecSource = "landmark" | "name" | "type" | "zone";
export type Zone = "core" | "peabody" | "city";

export interface BuildingInput {
  id: string;
  name?: string;
  type?: string; // OSM building=* value
  levels?: number;
  roofShape?: string;
  area: number; // m2
  lat: number;
  lon: number;
}

// Photo-fit massing: boxes in a rotated grid, optionally above a footprint shell of height `shellHeight`. u runs along bearing `grid` (degrees, 0 = north,
// clockwise), w runs 90 degrees clockwise from u. Meters. Heights are above the building base. Fitted from reference photos, see docs/photo-fit.md.
export type RoofTone = "terracotta" | "slate" | "teal" | "copper" | "bronze" | "lambdaSlate" | "sage" | "membrane" | "weatheredMembrane" | "gravel" | "helipad" | "slateBlue" | "stripRoof" | "garlandSlate" | "verdigris" | "calhounSlate" | "bensonSlate" | "oldCentralTin" | "stadiumCharcoal" | "stadiumWhite" | "ingramMetal" | "recBrown" | "recWhite" | "recTeal"; // recBrown, recWhite, recTeal: opt-in Recreation Center membrane roofs and pool bay roof; bensonSlate, oldCentralTin: opt-in Benson mansard slate and Old Central pale tin roof; verdigris: opt-in pale weathered copper (Divinity School); calhounSlate: opt-in pale speckled slate (Calhoun Hall)
// Heights above the eave and horizontal scale relative to the turret's wall ring, from eave to tip.
export type TurretRoof = readonly (readonly [height: number, scale: number, tone: SlabTone])[];
// A flat volume can use an outline. Its roof can rise or fall along u or w from the first coordinate to the last. Solid walls use a tone instead of window bays.
export interface Volume { u: [number, number]; w: [number, number]; turn?: number; outline?: [number, number][]; eave: number; roof: "flat" | "gable" | "hip"; ridge?: number; ridgeAlong?: "u" | "w"; fittedGableFront?: true; ridgeFlat?: number; ridgeColor?: RoofTone; slopeU?: number; slopeW?: number; solidWall?: "brick" | "stone" | "alumniBrick" | "towerConcrete" | "garlandPanel" | "garlandGlass" | "white" | "stripBrick" | "garlandCoral" | "garlandCurtain" | "garlandMetal" | "stadiumCharcoal" | "stadiumFrosted" | "stadiumTan" | "stadiumGlass" | "stadiumGold" | "stadiumWhite" | "libraryConcrete" | "libraryDarkGlass" | "libraryAggregate" | "blairGlass" | "ingramMetal" | "blairBrick" | "recGlass" | "chiomegaWall"; plainRoof?: true; omitRoof?: true; omitBands?: true; parapet?: boolean; battlement?: true; coping?: boolean | "slim"; copingWidth?: number; roofColor?: RoofTone; y0?: number; chamfer?: number; crown?: boolean; openCrown?: boolean; stoneRibs?: boolean; towerLights?: boolean; quoins?: boolean; dormers?: number; dormerRun?: readonly [number, number]; plainBase?: number; smoothRoof?: boolean; gableGlazing?: number; glazedHip?: true; bands?: number[]; brickDiaper?: boolean; facade?: string; groundFacade?: string; floors?: number; bayWidth?: number; blankFacade?: string; blankGroundFacade?: string; gableTone?: "white" | "slate" | "divinityBrick" | "bensonBrick" | "brickBuff"; gableRake?: true | "white"; gableTrim?: number; seamedHip?: true; fineSeams?: true; mansard?: MansardRoof; turretRoof?: TurretRoof; roofSoffit?: true; sideOver?: number; endOver?: number; roofOverhang?: number } // turn: degrees clockwise about the box centre (no outline), for a wing set off the grid. gableTone: opt-in painted (or slate hung) gable ends with red-brown rakes (sided houses), gableRake adds red-brown trim; Divinity School: gableTone "divinityBrick" is its gable brick, seamedHip: opt-in standing seams on a hip roof (copper), fineSeams: opt-in tighter, thinner seams (CONFIG gable.fineSeam)
// Plain box on the grid (patio, low wall, chimney). y0 is the base above the building base, h the height.
// turn rotates the box clockwise by degrees about its center, relative to the building grid.
// tone picks a config color (default light stone). cap adds a 0.15 m stone cap on top of a ground slab (no y0). Ground slabs follow the terrain.
// foundation extends a fixed slab down to the building skirt at exposed grades.
// faceW keeps only the chosen side of a thin, wall-backed panel.
export type SlabTone = "teal" | "terracotta" | "bronze" | "alumniBrick" | "iron" | "thetaBrickDark" | "thetaRoofDark" | "patio" | "stone" | "door" | "glass" | "brick" | "brickBuff" | "cobble" | "cobble2" | "sky" | "white" | "sage" | "paving" | "helipad" | "deck" | "towerGlass" | "towerGlassPale" | "villageGlass" | "lambdaGlassUpper" | "lambdaGlassLower" | "lambdaBrick" | "lambdaStone" | "lambdaShadow" | "brickDeep" | "towerConcrete" | "slate" | "lambdaSlate" | "copperGreen" | "limestone" | "garlandPanel" | "garlandGlass" | "umbrellaGreen" | "ribConcrete" | "mulch" | "fenceWeathered" | "ivy" | "hedgeGreen" | "lawn" | "stripGreen" | "stripBlue" | "stripAwning" | "stripBrick" | "stripDeck" | "pergolaYellow" | "stuccoSalmon" | "signBlue" | "woodOrange" | "garlandCoral" | "garlandCoralDeep" | "garlandCurtain" | "garlandCurtainSky" | "garlandCurtainDark" | "garlandBronze" | "garlandPane" | "garlandMetal" | "garlandGableBrick" | "verdigris" | "divinityBrick" | "divinityDark" | "divinitySlat" | "olinConcrete" | "olinShade" | "olinGlass" | "warmGlass" | "calhounBrick" | "calhounJamb" | "calhounStone" | "calhounOchre" | "calhounOlive" | "calhounRust" | "calhounRing" | "calhounSoffit" | "calhounSill" | "calhounLine" | "bensonBrick" | "bensonBase" | "bensonSlate" | "bensonSpire" | "bensonTrim" | "bensonDark" | "bensonGlass" | "oldCentralBrick" | "oldCentralTin" | "oldCentralRidge" | "stadiumCharcoal" | "stadiumFrosted" | "stadiumTan" | "stadiumGlass" | "stadiumScreen" | "stadiumTurf" | "stadiumSoffit" | "stadiumBrick" | "stadiumGold" | "stadiumWhite" | "libraryBrick" | "libraryConcrete" | "libraryAggregate" | "libraryDarkGlass" | "sacBrick" | "blairBrick" | "blairStone" | "blairGlass" | "blairBuff" | "blairDark" | "ingramGlass" | "ingramMetal" | "recBrick" | "recStone" | "recGlass" | "recMullion" | "recSlot" | "recBrown" | "recWhite" | "recTeal" | "recIron" | "recPaving" | "recMedallion" | "recCourt" | "recKey" | "recUnit" | "recTurf" | "recTrack" | "recApron" | "recLine" | "recSand" | "recRunway" | "recPole" | "recLamp" | "recScreen" | "recYellow" | "recBench" | "chiomegaGlass" | "chiomegaShade" | "chiomegaWall" | "chiomegaTrim" | "chiomegaRecess" | "chiomegaRearGlass" | "chiomegaWindowGlass" | "chiomegaRoofPatch" | "chiomegaRoofDark" | "chiomegaSoffit" | "axoGreen" | "villagePool" | "villagePoolTile";
/** Round stair: centre (u, w), tread band inner..outer radius, top tread height above the base at grid angle from (0 is +u, 90 is +w), winding sweep degrees down to the ground. */
export interface SpiralStair { u: number; w: number; inner: number; outer: number; top: number; from: number; sweep: number; drum?: false; smoothCheek?: true; innerCheek?: true } // drum false: an open curved flight with no central drum; smoothCheek: one sloped outer wall instead of per-step parapets; innerCheek: a matching wall on the inner edge
// onGround (opt-in, Garland rock garden): the box stands on the terrain at its centre instead of rising to the building base.
// rise (opt-in with onGround, Recreation Center fields): the box floats this far above the terrain at its centre (crossbars, rails, lamp heads).
export interface Slab { ashlar?: true; onGround?: true; rise?: number; u: [number, number]; w: [number, number]; y0?: number; h: number; turn?: number; brick?: boolean; tone?: SlabTone; cap?: boolean; capTone?: SlabTone; facadeGrade?: boolean; foundation?: true; faceW?: -1 | 1; facade?: string; checker?: { tone: SlabTone; nu: number; nw: number } }
// Entrance stair faces +u by default. Axis "w" faces +w, and flip reverses it. Rise is the total climb.
// Bare drops the side walls, for a flight whose landing another flight turns off. Risers fixes the step count of a fitted (y0) flight.
// y0 sets the foot above the building base when the flight meets a fitted landing. Trim adds newels and rails.
// turn rotates the flight clockwise by degrees about (u, w), the head of its top landing (no trim).
export interface Stair { u: number; w: number; width: number; turn?: number; railTone?: SlabTone; railBalusters?: true; flip?: boolean; axis?: "u" | "w"; rise?: number; y0?: number; trim?: boolean; light?: boolean; tone?: SlabTone; brickCheeks?: boolean; slopedCheeks?: boolean; cheekHeight?: number; cheekWidth?: number; cheekTone?: SlabTone; rails?: boolean; railSpacing?: number; minW?: number; lift?: number; tread?: number; risers?: number; follow?: [number, number]; bare?: true }
// Ramp endpoint heights correspond to the low and high coordinates on its axis, in meters above the building base.
// Canopy thickness gives an overhead cover a sloping underside.
export interface Ramp { u: [number, number]; w: [number, number]; y: [number, number]; axis?: "u" | "w"; rails?: boolean; railTone?: SlabTone; railBalusters?: true; tone?: SlabTone; foundation?: true; canopyThickness?: number }
// Paving follows terrain unless y sets the deck elevation above the building base.
export type PavementTone = "asphalt" | "ivy" | "groundcover" | "deck" | "white" | "paving" | "plaza" | "patio" | "cobble2" | "flagstone" | "promenade" | "promenadeBorder" | "terraceBrick" | "redBrick" | "whiteBrick" | "mulch" | "divinityLanding" | "villagePool" | "villagePoolTile"; // divinityLanding: opt-in dark stone landing (Divinity School); villagePool: opt-in Village pool water
export type Pavement = { points: [number, number][]; layer?: number } & (
  { y?: number; tone: PavementTone; foundation?: never } |
  { y: number; tone: "lawn" | "patio" | "paving" | "plaza"; foundation: true; finish?: "jointed" | "checkerBands" }
);
export interface ArchDoor { u: number; w: number; y: number; width: number; height: number; rise: number }
// Quarter-round fabric awning: y is the low front edge, rise climbs back to the wall, projection is out from the wall.
export interface RoundAwning { u: number; w: number; axis?: "u" | "w"; flip?: boolean; y: number; width: number; projection: number; rise: number; tone?: SlabTone }
// A fitted entrance lies on a wall and faces +u unless an axis or flip is supplied. Its y is the threshold above the building base.
export interface DoorTravel { u: number; w: number; y: number; turn: number; prompt: string }
export interface FittedDoor { name?: string; turn?: number; paint?: "green" | "navy"; u: number; w: number; y: number; width: number; height: number; axis?: "u" | "w"; flip?: boolean; arch?: number; pointed?: boolean; glazed?: boolean; storefront?: true | "ivory" | "green" | "halfGlazed"; dividedLights?: true; sidelight?: number; sidelightWidth?: number; paleGlass?: true; painted?: true; wood?: true; fanTransom?: true; fanlight?: true; fanRows?: number; fanColumns?: number; iron?: boolean; hood?: boolean; visual?: false; travel?: DoorTravel }
// Width and height include the masonry surround. Depth projects a bay from the wall. trimTone and glassTone recolour the surround and glass (opt-in).
export type RothschildWindowProfile = "sash" | "oriel" | "tracery" | "chiomegaSash";
export interface FeatureWindow { transomFraction?: number; roundTop?: true; fanlight?: true; u: number; w: number; turn?: number; y: number; width: number; height: number; axis?: "u" | "w"; flip?: boolean; arch?: number; depth?: number; columns?: number; rows?: number; trim?: number; mullion?: number; profile?: RothschildWindowProfile; lancets?: boolean; diamondLights?: true; clearGlass?: boolean; round?: boolean; plainRound?: true; crossRound?: true; recessedRound?: true; recessed?: number; paneColumns?: number; paneRows?: number; trimTone?: SlabTone; glassTone?: SlabTone; wheel?: true; doubleRing?: true; recessedFrame?: true; shutters?: true; muntinTone?: SlabTone; muntinWidth?: number }
export interface VaultSection { width: number; spring: number; height: number; round?: true; parabolic?: true; segments?: number }
export interface PassageRecess { u: number; side: -1 | 1; depth: number; width: number; height: number; rise: number }
export interface CoveredPassage {
  bearingOffset?: 90; // The spans are expressed in the passage grid after this rotation.
  u: [number, number];
  w: [number, number];
  floor: [number, number];
  steps?: { start: number; tread: number; risers: number };
  top: number;
  mouth: VaultSection;
  vault: VaultSection;
  bands: number[];
  foundation?: true;
  atGrade?: true;
  ceilingTone?: SlabTone; plainVault?: true; flatCeiling?: true; plainPortal?: true; throat?: number; transition?: number;
  portalTone?: SlabTone;
  interiorWalls?: true;
  lanterns?: number[];
  pediment?: { eave: number; ridge: number; width: number; depth: number };
  recesses: PassageRecess[];
}
// The portico rests against the wall at (u, w) and projects along its outward axis.
export interface ClassicalColumn { u: number; w: number; base: number; height: number; radius: number; tone: SlabTone; capitalTone?: SlabTone }
export interface Portico { u: number; w: number; axis?: "u" | "w"; flip?: boolean; width: number; depth: number; base: number; eave: number; ridge: number; columns: number; entablature?: number; shaftRadius?: number; roofColor?: RoofTone; cornice?: true; capital?: "corinthian"; oculus?: "round" | "fan"; gableTone?: "white"; entablatureTone?: "stone" | "white"; columnScale?: number } // gableTone: opt-in painted pediment (greek-vandy); entablatureTone/columnScale: opt-in Tri Delt portico
export interface Loggia { points: [number, number][]; width: number; roofY: number; rails?: true }
export interface Dome { u: number; w: number; base: number; radius: number; drum: number; rise: number }
// The cover extends from the arch face to the backing wall on the perpendicular axis.
export interface Arcade { u: [number, number]; w: [number, number]; y: number; top: number; bays: number; bearingOffset?: 90; trim?: number; stone?: boolean; axis?: "w"; cover?: [number, number] }
// Stone arch hood over a recessed brick panel, set on a wall face. Axis and flip pick the outward normal like FeatureWindow. Rise defaults to a semicircle.
export interface ArchHood { u: number; w: number; axis?: "u" | "w"; flip?: boolean; y: number; width: number; height: number; rise?: number; frame?: number; pointed?: true; panel?: SlabTone; frameTone?: SlabTone; panelOver?: number; recessedRing?: true; recess?: number; opening?: ArchOpening; ring?: true; point?: number; drop?: number; ringLines?: { tone: SlabTone; outer: number; inner: number; shade?: number } } // pointed: Gothic head; panel overrides the recessed panel tone; frameTone overrides the stone hood (brick corbel arches)
// ring (opt-in, Calhoun Hall): the panel is concentric with the hood and runs down to its foot, so the stone reads as an even arch ring
// of width frame (no stone sill band, no thinning at the crown).
// point (opt-in with ring, Calhoun Hall): two-centered head, the centres point * half width either side of the axis (0 round, 1
// equilateral Gothic); the ring stays concentric and rise is ignored. drop (opt-in with point) lowers both centres by drop * half
// width under the spring, for a pointed head lower than the round one whose legs meet the spring at a slant. ringLines (opt-in with ring): thin lines of tone, outer m
// wide round the extrados and inner m wide under the intrados (the dark shadow lines that outline the cream rings); shade m shifts a
// copy of the opening sideways in the same tone, leaving a recess shadow under one side of the ring that tapers out at the crown.
// Opt-in open surround (Garland west portal): instead of a filled hood, a width x height stone face with an arched hole, drawn
// as orders stepping out from the wall. The innermost hole is width x height with the given spring; each order out widens the
// hole by step on each side, raises it by step and sits depthStep further proud.
// soffit (opt-in, Calhoun Hall portico): wall thickness behind the innermost order; draws the jambs and the arch soffit back
// through the wall and a matching inner face, so an open arch reads solid from both sides. soffitTone (opt-in) tints that soffit.
export interface ArchOpening { width: number; spring: number; height: number; orders: number; step: number; depthStep: number; soffit?: number; soffitTone?: SlabTone }
// Opt-in masonry parapet gable (Garland Hall): the end wall rises above its pitched roof with corner kneelers, coped rakes
// and a flat apex. (u, w) is the gable centre on the wall face, axis and flip pick the outward normal like FeatureWindow.
// eave is the shoulder height, rise the roof's rise under it, above how far the coping clears the ridge, kneeler [width, height],
// foot how far the parapet face runs down the wall below the shoulder (default CONFIG.massing.parapetGable.foot).
// tone (opt-in, Calhoun Hall) overrides the gable brick (default garlandGableBrick).
export interface ParapetGable { u: number; w: number; axis?: "u" | "w"; flip?: boolean; width: number; eave: number; rise: number; above: number; apex: number; kneeler: [number, number]; foot?: number; tone?: SlabTone; curve?: true; copingTone?: SlabTone; uncapped?: true }
// Landscape boulder (opt-in, Garland rock garden): base centre in the grid frame, full size [width across, height, depth along u] in meters,
// turn in degrees off the grid like Slab.turn, kind picks the stone, seed makes each rock unique and stable.
export interface Boulder { u: number; w: number; size: [number, number, number]; turn?: number; kind: "granite" | "karst" | "dark" | "sandstone" | "limestone" | "slab" | "shrub" | "copper" | "hedge"; seed: number; y?: number }
// Grass tuft (opt-in, Garland rock garden): base centre in the grid frame, tip height and spread in meters, dry for straw colour.
export interface Tuft { u: number; w: number; h: number; r: number; seed: number; dry?: boolean; copper?: boolean }
// Opt-in square pyramid (Benton Chapel tower cap and spire): base centre (u, w) at height y above the building base, half the base
// width, height h, tone defaults to verdigris.
// Opt-in mansard on a "hip" volume (Benson Science Hall): ridge is the rise of the steep slopes, run their plan depth, deck the flat
// top's tone; ends false leaves the two ends along ridgeAlong without slopes (a brick end wall in endTone).
export interface MansardRoof { run: number; deck?: RoofTone; ends?: false; endTone?: SlabTone; trim?: SlabTone }
// Mansard dormer, face on the wall line (u, w as FeatureWindow, axis and flip give the facing): y is the sill over the base, rise the
// pediment height, depth how far the box runs back into the slope, lights the round-headed lights across it.
export interface MansardDormer { u: number; w: number; axis?: "u" | "w"; flip?: boolean; y: number; width: number; height: number; depth: number; rise: number; lights?: number; tone?: SlabTone; roofTone?: SlabTone }
// Opt-in curtain gable (Recreation Center field house and skylight spine): a glass face on the gable end wall line (u, w as FeatureWindow, axis
// and flip pick the outward normal), width across, glass from y0 to the eave and up to the ridge apex (eave + ridge) at its centre, with
// mullions every col meters and transoms every row meters. glass and frame override the tones (default recGlass, recMullion).
export interface CurtainGable { u: number; w: number; axis?: "u" | "w"; flip?: boolean; width: number; y0: number; eave: number; ridge: number; col: number; row: number; glass?: SlabTone; frame?: SlabTone }
// Opt-in roof strip (Recreation Center roof slots): a flat quad lying on a roof plane that contains the u direction, centred on u, width wide,
// running from (w[0], y[0]) to (w[1], y[1]) above the building base, lifted a little off the roof.
export interface RoofStrip { u: number; width: number; w: [number, number]; y: [number, number]; tone?: SlabTone }
// Opt-in ground paint (Recreation Center fields): a flat polygon in the grid draped on the terrain, layer stacks paint over paint
// (CONFIG.massing.groundPaint lift and step), tone picks the colour.
export interface GroundPaint { points: [number, number][]; tone: SlabTone; layer: number }
export interface Spire { u: number; w: number; y: number; half: number; h: number; tone?: SlabTone }
// Readable architectural sign, hanging banner, plaque, or display poster placed in the building grid.
// (u, w) is the horizontal center on the sign face and y0 is its bottom elevation above the baked building base.
// axis/flip set the outward normal (+u/-u or +w/-w). layout "stacked" draws upright vertical letters down narrow banners.
// motif adds a clean geometric graphic header (never a university logo or mark).
export interface FittedSign {
  u: number;
  w: number;
  y0: number;
  width: number;
  height: number;
  axis?: "u" | "w";
  flip?: boolean;
  tiltDeg?: number;
  text: string;
  subtitle?: string;
  layout?: "horizontal" | "stacked";
  motif?: "masks";
  bg: string;
  fg: string;
  transparent?: boolean;
  border?: string;
  twoSided?: boolean;
  fontScale?: number;
}
/** Opt-in folded-plate canopy edge: triangular cream plates repeating along u in a vertical plane at w. */
export interface FoldedCanopy { u: [number, number]; w: number; y: number; drop: number; bays: number; flip?: boolean; tone?: SlabTone }

// walks[].tone "sidewalk" (opt-in, Calhoun Hall passage): the walk ribbon takes the campus sidewalk colour (CONFIG.paths.colors)
// instead of the paving tone, so a fitted walk reads as part of the OSM sidewalk it joins.
// Opt-in sampled union roof for intersections that rectangular overlapping roof volumes cannot represent.
export interface InterlockingRoofPart { u: [number, number]; w: [number, number]; ridge: number; ridgeAlong: "u" | "w"; end?: "min" | "max" | "both"; taperEnd?: number; hipInset?: number }
export interface InterlockingRoof { eave: number; tone: RoofTone; hip: InterlockingRoofPart; gables: InterlockingRoofPart[]; step?: number; overhang?: number }
export interface RoofPatch { points: [number, number][]; y: number; tone: SlabTone }
export interface Massing { interlockingRoof?: InterlockingRoof; groundPaint?: GroundPaint[]; curtainGables?: CurtainGable[]; roofStrips?: RoofStrip[]; roofPatches?: RoofPatch[]; roundAwnings?: RoundAwning[]; stadiumBowl?: true; dormers?: MansardDormer[]; spires?: Spire[]; tufts?: Tuft[]; shrubs?: { u: number; w: number; y?: number; h: number; rx: number; rz: number; seed: number; dry?: boolean }[]; boulders?: Boulder[]; parapetGables?: ParapetGable[]; hoods?: ArchHood[]; dome?: Dome; porticos?: Portico[]; classicalColumns?: ClassicalColumn[]; loggias?: Loggia[]; foldedCanopies?: FoldedCanopy[]; grid: number; volumes: Volume[]; westEndTower?: true; shellHeight?: number; walks?: { points: [number, number][]; width: number; tone?: "sidewalk" }[]; pavements?: Pavement[]; gate?: { u: [number, number]; w: [number, number]; top: number; floor?: number }; arcade?: Arcade | Arcade[]; passages?: CoveredPassage[]; tower?: { u: number; w: number; top: number }; stair?: Stair; stairs?: Stair[]; ramps?: Ramp[]; groundRails?: [number, number][][]; slabs?: Slab[]; signs?: FittedSign[]; spirals?: SpiralStair[]; finials?: { u: number; w: number; y: number; r: number }[]; archDoors?: ArchDoor[]; doors?: FittedDoor[]; featureWindows?: FeatureWindow[]; umbrellas?: { u: number; w: number }[]; umbrellaY?: number; umbrellaTone?: "teal" | "umbrellaGreen" | "stadiumCharcoal"; patioTables?: { u: number; w: number; y: number; tone: SlabTone; shade?: "umbrellaGreen" | "teal" }[]; baseH?: number; baseTone?: "stone"; baseWarm?: true; closedEaves?: boolean; portal?: boolean; arc?: { u: number; w: number; radius: number; depth?: number; flip?: boolean; brick?: boolean; capped?: boolean; fill?: boolean }; bayWidth?: number; plaza?: { u: number; w: number; radius: number; border?: number } } // stair and portal face +u (stair.flip faces -u; light tints the steps light stone, brickCheeks makes brick cheek walls with a stone cap); arc bulges toward +u

export interface BuildingSpec {
  id: string;
  name?: string;
  family: Family;
  source: SpecSource;
  recipe?: string; // key into the guide section 5, landmarks only
  levels: number;
  floorHeight: number;
  wall: string;
  trim: string;
  roof: RoofKind;
  parapet: boolean;
  parts: string[];
  confidence: Confidence;
  needsPhoto: boolean; // true when no reference photo was seen for this building or its family
  zone: Zone;
  notes?: string;
  massing?: Massing;
  lidarMassing?: true;
  groundWall?: string; // street-level storey, shared/facadeVariety.ts
  bayWidth?: number;
}

interface FamilyDefault {
  levels: number;
  floorHeight: number;
  wall: string;
  trim: string;
  roof: RoofKind;
  parapet: boolean;
  parts: string[];
}

// Starting values from the guide section 4. Tune after checking photos.
export const FAMILY: Record<Family, FamilyDefault> = {
  F1: { levels: 3, floorHeight: 4.2, wall: "brick_red_dark", trim: "limestone", roof: "flat", parapet: true, parts: ["P01", "P04", "P05", "P06", "P30", "P31"] },
  F2: { levels: 3, floorHeight: 4.8, wall: "brick_red", trim: "white_column", roof: "flat", parapet: true, parts: ["P01", "P07", "P12", "P30", "P31"] },
  F3: { levels: 3, floorHeight: 3.8, wall: "brick_red", trim: "concrete", roof: "flat", parapet: false, parts: ["P01", "P30", "P31", "P33"] },
  F4: { levels: 3, floorHeight: 4.0, wall: "brick_red", trim: "glass", roof: "flat", parapet: false, parts: ["P30", "P31", "P32"] },
  F5: { levels: 4, floorHeight: 4.0, wall: "brick_red", trim: "limestone", roof: "gable", parapet: false, parts: ["P01", "P14", "P21", "P31"] },
  F6: { levels: 5, floorHeight: 4.0, wall: "concrete", trim: "brick_red", roof: "flat", parapet: false, parts: ["P30", "P31", "P33"] },
  F7: { levels: 2, floorHeight: 3.2, wall: "brick_red", trim: "white_column", roof: "gable", parapet: false, parts: ["P03", "P31", "P34"] },
  F8: { levels: 1, floorHeight: 6.0, wall: "concrete", trim: "brick_red", roof: "flat", parapet: false, parts: ["P30"] },
  F9: { levels: 2, floorHeight: 3.8, wall: "brick_red", trim: "glass", roof: "flat", parapet: true, parts: ["P30", "P31", "P32"] },
  F10: { levels: 1, floorHeight: 3.0, wall: "concrete", trim: "concrete", roof: "flat", parapet: false, parts: [] },
  F11: { levels: 2, floorHeight: 4.5, wall: "brick_red", trim: "limestone", roof: "gable", parapet: false, parts: ["P01", "P36"] },
};

// Families for which at least one reference photo of the style was seen. Others are flagged needsPhoto.
const FAMILY_HAS_PHOTO: Record<Family, boolean> = {
  F1: true, F2: true, F3: true, F4: true, F5: true, F6: false, F7: true, F8: true, F9: false, F10: false, F11: false,
};

// Crude zone rectangles. Replace with hand-drawn polygons when zone data exists (guide section 9).
export function zoneOf(lat: number, lon: number): Zone {
  if (lat >= 36.1395 && lat <= 36.145 && lon >= -86.8003 && lon <= -86.7955) return "peabody";
  if (lat >= 36.1335 && lat <= 36.1505 && lon >= -86.811 && lon <= -86.8003) return "core";
  return "city";
}

export interface Override extends Partial<Omit<BuildingSpec, "id" | "name" | "source" | "zone">> {
  family: Family;
  recipe: string;
}

const KIRKLAND_FLOOR = 5; // main floor sits on a full stone storey (Street View): the front and side porch door sills
// Tower shaft from the lidar crown minus a 0.2 m overhang. The round 1 report read about 15.8 m for the front face from the photos; lidar puts
// the crown edge at 15.4 m, so the lidar value is kept.
const KIRKLAND_SHAFT: [[number, number], [number, number]] = [[9, 15.2], [7.4, 13.2]];
const KIRKLAND_STAGE: [[number, number], [number, number]] = [[8.8, 15.4], [7.2, 13.4]]; // white stone crown stage
// Paired pointed lights, one pair per 4.5 m bay, with about 0.5 m stone string courses (two stacked 0.25 m bands) at each floor line.
const KIRKLAND_BRICK: Partial<Volume> = { facade: "brick_kirkland", groundFacade: "stone_kirkland", blankFacade: "brick_kirkland_plain", blankGroundFacade: "stone_kirkland_plain", bayWidth: 4.5, bands: [5, 5.25, 10, 10.25] };
// Top storey: brick between smaller window pairs, a 0.6 m white band below and the battlement's deep white band above.
const KIRKLAND_FRIEZE: Partial<Volume> = { facade: "brick_kirkland_top", blankFacade: "brick_kirkland_plain", bayWidth: 4.5, floors: 1, battlement: true, bands: [15, 15.2, 15.35] };
const kirklandFaces = <T>([[u0, u1], [w0, w1]]: [[number, number], [number, number]], at: (u: number, w: number, axis: "u" | "w", flip: boolean) => T): T[] => [
  at(u1, (w0 + w1) / 2, "u", false), at(u0, (w0 + w1) / 2, "u", true), at((u0 + u1) / 2, w1, "w", false), at((u0 + u1) / 2, w0, "w", true),
];
// A thin panel standing proud of a face: depth out along the face normal, half-width across it.
const kirklandPanel = (u: number, w: number, axis: "u" | "w", flip: boolean, half: number, depth: number, y0: number, h: number, tone: SlabTone): Slab => {
  const out = flip ? -1 : 1;
  const d: [number, number] = out > 0 ? [0, depth] : [-depth, 0];
  return axis === "u" ? { u: [u + d[0], u + d[1]], w: [w - half, w + half], y0, h, tone } : { u: [u - half, u + half], w: [w + d[0], w + d[1]], y0, h, tone };
};
// Corner buttresses: brick piers rising through the battlement with a stone cap (photos; sizes estimated).
const kirklandButtress = ([u, w]: [number, number]): Slab[] => [
  { u: [u - 0.65, u + 0.65], w: [w - 0.65, w + 0.65], y0: -1, h: KIRKLAND_FLOOR + 1, facade: "stone_kirkland_plain" },
  { u: [u - 0.65, u + 0.65], w: [w - 0.65, w + 0.65], y0: KIRKLAND_FLOOR, h: 21.4 - KIRKLAND_FLOOR, facade: "brick_kirkland_plain" },
  { u: [u - 0.5, u + 0.5], w: [w - 0.5, w + 0.5], y0: 21.4, h: 1.2, tone: "white" },
];
// Walled paths whose open mouth sits beside the central stair foot (clear of the flight), bending round into the door under each side porch (Street View, north side;
// the south side is mirrored about w = -1.5). Centre line in (u, w): a quarter ellipse, then straight in.
const KIRKLAND_PATH: [number, number][] = [
  ...[0, 10, 20, 30, 40, 50, 60, 70, 80, 90].map((a): [number, number] => [23 + 8.3 * Math.cos((a * Math.PI) / 180), -5 - 7.6 * Math.sin((a * Math.PI) / 180)]),
  [18.9, -12.6],
];
const KIRKLAND_PATHS = [KIRKLAND_PATH, KIRKLAND_PATH.map(([u, w]): [number, number] => [u, -3 - w])];
// Low stone wall 1.15 m either side of a path centre line, as short turned slabs that follow the ground.
const kirklandPathWalls = (line: [number, number][]): Slab[] => [-1.15, 1.15].flatMap((off) => {
  const side = line.map(([u, w], i): [number, number] => {
    const [au, aw] = line[Math.max(0, i - 1)]!, [bu, bw] = line[Math.min(line.length - 1, i + 1)]!;
    const len = Math.hypot(bu - au, bw - aw);
    return [u - ((bw - aw) / len) * off, w + ((bu - au) / len) * off];
  });
  return side.slice(1).map(([bu, bw], i): Slab => {
    const [au, aw] = side[i]!, u = (au + bu) / 2, w = (aw + bw) / 2, half = Math.hypot(bu - au, bw - aw) / 2 + 0.05;
    return { u: [u - half, u + half], w: [w - 0.15, w + 0.15], h: 0.65, turn: (Math.atan2(bw - aw, bu - au) * 180) / Math.PI, tone: "white" };
  });
});
// Kirkland Hall, December 2026 refit (data/reference/kirkland). Grid 59: +u is the ENE front, +w is bearing 149 (SSE, the south wing).
// The w sign was checked against OSM, lidar and photos: the tower (lidar cells over 40 m at u 8.2..15.4, w 6.9..14.1) is on +w, left of the
// portal seen from the front. Plan from the OSM vertices; heights from the class 6 lidar (roof 20 m, battlement tops 21.6 to 22 m, rear arm
// ridge 23 m, tower crown 52.6 m, porch beside the tower 4 to 5 m, rear porch 3.1 to 3.3 m). Roof shapes and colors from the Google Earth views.
const KIRKLAND: Massing = {
  grid: 59,
  baseH: 0, // the ground storey is its own stone tile (groundFacade)
  closedEaves: true,
  volumes: [
    // Cross bar (both wings and the crossing): three storeys of paired lights, then the top storey in a white frieze under the battlement.
    { u: [-3.7, 13.3], w: [-28, 25.7], eave: 15, roof: "flat", floors: 3, ...KIRKLAND_BRICK },
    { u: [-3.7, 13.3], w: [-28, 25.7], y0: 15, eave: 20, roof: "flat", roofColor: "membrane", ...KIRKLAND_FRIEZE },
    // Slate hip over the crossing, ridge along w, flat white margins at both wing ends. Extent from the top-down and the rear oblique
    // (estimate). The photos show a steeper hip than lidar, which tops out near 23 m here, so the ridge stays at the lidar height.
    { u: [-2.8, 11.4], w: [-22, 18.4], y0: 19.4, eave: 19.8, roof: "hip", ridge: 3.2, ridgeAlong: "w", solidWall: "stone", roofColor: "slate" },
    // Rear arm: flat white roof behind battlements with a light green metal gable down the middle (ridge 23 m in lidar, margins from the top-down).
    { u: [-22.6, -3.7], w: [-10.1, 6.9], eave: 20, roof: "flat", roofColor: "membrane", battlement: true, floors: 4, ...KIRKLAND_BRICK, bands: [5, 5.25, 10, 10.25, 15, 15.25] },
    { u: [-22.6, -3.7], w: [-7.1, 3.9], y0: 19.6, eave: 20.2, roof: "gable", ridge: 2.8, ridgeAlong: "u", roofColor: "copper", solidWall: "stone" },
    // Rear gable end bay: plain brick flanks around one pointed window (lidar 19.2 m at the sides, 20.8 m on the ridge line).
    { u: [-25.9, -22.6], w: [-7.8, 5.2], eave: 19, roof: "gable", ridge: 2, ridgeAlong: "u", roofColor: "copper", facade: "brick_kirkland_plain", blankFacade: "brick_kirkland_plain", floors: 4, bands: [] }, // plain brick: the plain flanks have no windows
    // Front block with the portal, and the north stair hall projection, split like the cross bar.
    { u: [13.3, 19.2], w: [-10.4, 7.4], eave: 15, roof: "flat", floors: 3, ...KIRKLAND_BRICK },
    { u: [13.3, 19.2], w: [-10.4, 7.4], y0: 15, eave: 20, roof: "flat", roofColor: "membrane", ...KIRKLAND_FRIEZE },
    // Raised centre of the front parapet over the portal, about 1 m higher and 5 m wide (photos; estimate).
    { u: [17.6, 19.35], w: [-4, 1], y0: 15, eave: 21, roof: "flat", roofColor: "membrane", ...KIRKLAND_FRIEZE },
    { u: [13.1, 14.9], w: [-15.8, -10.4], eave: 15, roof: "flat", floors: 3, ...KIRKLAND_BRICK },
    { u: [13.1, 14.9], w: [-15.8, -10.4], y0: 15, eave: 20, roof: "flat", roofColor: "membrane", ...KIRKLAND_FRIEZE },
    // Clock tower: brick to 45.5 m (stone courses, clock, cornice), then white stone to 50.9 m with a battlement (crown 52.6 m in lidar).
    { u: KIRKLAND_SHAFT[0], w: KIRKLAND_SHAFT[1], eave: KIRKLAND_FLOOR, roof: "flat", facade: "stone_kirkland_plain", blankFacade: "stone_kirkland_plain", floors: 1, bands: [] },
    { u: KIRKLAND_SHAFT[0], w: KIRKLAND_SHAFT[1], y0: KIRKLAND_FLOOR, eave: 45.5, roof: "flat", facade: "brick_kirkland_plain", blankFacade: "brick_kirkland_plain", floors: 9, bands: [20.6, 27.5, 34] },
    { u: KIRKLAND_STAGE[0], w: KIRKLAND_STAGE[1], y0: 45.5, eave: 50.9, roof: "flat", roofColor: "membrane", solidWall: "white", battlement: true },
  ],
  featureWindows: [
    ...kirklandFaces(KIRKLAND_SHAFT, (u, w, axis, flip): FeatureWindow => ({ u, w, axis, flip, y: 35.6, width: 3, height: 3, round: true })), // clock faces (estimate)
    // Rear arm: four tall pointed windows per side over two storeys of ordinary windows (earth-north).
    ...[-19.4, -15.1, -10.8, -6.5].flatMap((u): FeatureWindow[] => [
      { u, w: -10.1, axis: "w", flip: true, y: 10.6, width: 1.9, height: 7.6, arch: 0.95 },
      { u, w: 6.9, axis: "w", y: 10.6, width: 1.9, height: 7.6, arch: 0.95 },
    ]),
    // Rear gable window: about 3.6 m wide, 7.5 m tall, set high (earth-rear, 11.5 px per m on the gable face; estimate).
    { u: -25.9, w: -1.3, flip: true, y: 9.6, width: 3.6, height: 7.5, arch: 1.8, columns: 3, profile: "tracery", lancets: true, depth: 0.3 },
  ],
  slabs: [
    ...([[19.2, 7.4], [19.2, -10.4], [13.3, 25.7], [-3.7, 25.7], [13.1, -28], [-3.7, -28], [-22.6, -10.1], [-22.6, 6.9], [-25.9, -7.8], [-25.9, 5.2]] as [number, number][]).flatMap(kirklandButtress),
    // Tower: projecting white cornice over the clock stage, a tall white louvre panel with grey slats on each face, corner pinnacles.
    { u: [8.4, 15.8], w: [6.8, 13.8], y0: 40.1, h: 0.9, tone: "white" },
    ...kirklandFaces(KIRKLAND_SHAFT, (u, w, axis, flip) => [42.4, 43.4, 44.4, 45.4, 46.4].map((y) => kirklandPanel(u, w, axis, flip, 0.55, 0.26, y, 0.18, "patio"))).flat(),
    ...([[8.8, 7.2], [15.4, 7.2], [15.4, 13.4], [8.8, 13.4]] as [number, number][]).map(([u, w]): Slab => ({ u: [u - 0.5, u + 0.5], w: [w - 0.5, w + 0.5], y0: 50.9, h: 1.7, tone: "white" })),
    // Portal moldings: white colonnettes either side of the door opening.
    // Portal moldings: two steps of white colonnettes either side of the door, the outer one set further out.
    ...[-1, 1].flatMap((side): Slab[] => [
      { u: [19.2, 19.75], w: [-1.5 + side * 1.4 - 0.15, -1.5 + side * 1.4 + 0.15], y0: KIRKLAND_FLOOR, h: 3.4, tone: "white" },
      { u: [19.2, 19.55], w: [-1.5 + side * 1.85 - 0.18, -1.5 + side * 1.85 + 0.18], y0: KIRKLAND_FLOOR, h: 4.2, tone: "white" },
    ]),
    // Rear porch: a solid white box about 4.4 m wide (earth-rear). Its top stays at 3.4 m above the base, about 1.6 m over the rear grade:
    // the lidar reads 3.1 to 3.3 m there, lower than the 3 m above grade read from the photo.
    { u: [-28.4, -25.9], w: [-3.5, 0.9], y0: 0, h: 3.4, tone: "white" },
    ...KIRKLAND_PATHS.flatMap(kirklandPathWalls),
    // Side porches at the top of the curved stairs (floor 1 plan and Street View): a deck on two square stone columns,
    // with a front parapet, over the ground floor door.
    ...([[15.2, 7.4, 11.9], [14.9, -14.9, -10.4]] as const).flatMap(([back, w0, w1]): Slab[] => [
      { u: [back, 18.9], w: [w0, w1], y0: KIRKLAND_FLOOR - 0.3, h: 0.3, tone: "white" },
      { u: [18.7, 18.9], w: [w0, w1], y0: KIRKLAND_FLOOR, h: 1, tone: "white" },
      { u: [back, back + 0.05], w: [w0, w1], y0: 0, h: KIRKLAND_FLOOR - 0.3, facade: "stone_kirkland_plain" }, // stone back wall around the ground door
      ...[w0 + 0.4, w1 - 0.4].map((w): Slab => ({ u: [18.35, 18.85], w: [w - 0.25, w + 0.25], y0: 0, h: KIRKLAND_FLOOR - 0.3, tone: "stone" })),
    ]),
  ],
  hoods: [
    // Tall pointed white louvres on each tower face, slats added as slabs above.
    ...kirklandFaces(KIRKLAND_SHAFT, (u, w, axis, flip): ArchHood => ({ u, w, axis, flip, y: 41.6, width: 1.8, height: 7, pointed: true, panel: "white", frame: 0.2 })),
    // Pointed brick recess around the rear gable window, from the porch top to about 1 m over the window (round 2 report).
    { u: -25.9, w: -1.3, flip: true, y: 3.4, width: 5.5, height: 14.7, pointed: true, frame: 0.35 },
  ],
  // Central straight flight up to the pointed portal, with smooth sloped stone balustrades, and its door.
  stair: { u: 19.2, w: -1.5, width: 5, y0: 0, rise: KIRKLAND_FLOOR, light: true, brickCheeks: true, slopedCheeks: true, cheekTone: "white", tread: 0.27 },
  walks: KIRKLAND_PATHS.map((points) => ({ points: [...points, [15.2, points[points.length - 1]![1]] as [number, number]], width: 2 })),
  portal: true,
  doors: [
    { u: 19.6, w: -1.5, y: KIRKLAND_FLOOR, width: 2.2, height: 4.4, arch: 1.4, pointed: true },
    // Side porch doors: a pointed one above each porch and a plain one under it.
    ...([[15.2, 9.6], [14.9, -12.6]] as const).flatMap(([u, w]): FittedDoor[] => [
      { u, w, y: KIRKLAND_FLOOR, width: 1.6, height: 3.2, arch: 0.8, pointed: true },
      { u: u + 0.15, w, y: 0, width: 1.6, height: 3.2 }, // proud of the back wall, or the two surfaces flicker
    ]),
  ],
  // Quarter circle stairs: the foot is out front and away from the centre, the top turns in sideways onto the porch (floor 1 plan).
  spirals: ([[11.9, -90], [-14.9, 90]] as const).map(([w, sweep]): SpiralStair => ({ u: 21.6, w, inner: 2.7, outer: 5.35, top: KIRKLAND_FLOOR, from: 180, sweep, drum: false, smoothCheek: true, innerCheek: true })),
  stairs: [{ u: -28.4, w: -1.3, width: 2.4, flip: true, y0: 1.6, rise: 1.8, light: true }], // steps up the rear porch front to its top (rear grade about 1.8 m)
  arc: { u: 33.6, w: -1.5, radius: 5.2, capped: true, fill: true }, // semicircular planter at the foot of the front walk, from the top-down
};

// Alumni Hall in the OSM-aligned grid, +u toward Kirkland and +w toward the south wing.
// Class 6 CHM datum 167.33 m, baked building datum 167.35 m. Wing profiles peak near
// 13.2 m, spine near 15.9 m. Tower returns cluster around 16.9/17.6, 15.1, and 10.6/11.2 m.
// The spine slope ends near u=-51.3. The straight OSM rear edge spans the open patio.
const ALUMNI_LAWN_DECK = 2.24;
const ALUMNI_KIRKLAND_DECK = 2.12;
const ALUMNI_SOUTH_LANDING = 1.97;

const alumniDeck = (u: Slab["u"], w: Slab["w"], top: number, tone: "cobble" | "patio" | "stone" | "paving", base = 0.4): Slab[] => [
  { u, w, y0: base, h: top - base - 0.12, tone: "brick" },
  { u, w, y0: top - 0.12, h: 0.12, tone, facadeGrade: true },
];

const alumniCoping = (u: Slab["u"], w: Slab["w"], y: number, h: number): Slab[] => [
  { u, w, y0: y, h, tone: "brick" },
  { u, w, y0: y + h, h: 0.12, tone: "stone" },
];

const alumniTower = (u: Volume["u"], w: Volume["w"], eave: number, bands: number[]): Volume =>
  ({ u, w, eave, bands, roof: "flat", roofColor: "membrane", facade: "brick_alumni_core" });

const alumniParapet = ([u0, u1]: Slab["u"], [w0, w1]: Slab["w"], roof: number, h: number): Slab[] => {
  const t = 0.24;
  return [
    ...alumniCoping([u0, u0 + t], [w0, w1], roof, h),
    ...alumniCoping([u1 - t, u1], [w0, w1], roof, h),
    ...alumniCoping([u0 + t, u1 - t], [w0, w0 + t], roof, h),
    ...alumniCoping([u0 + t, u1 - t], [w1 - t, w1], roof, h),
  ];
};

const alumniOriel = (wall: number, w: number, sill: number, direction: -1 | 1): Slab[] => {
  const piece = (d0: number, d1: number, w0: number, w1: number, y: number, h: number, tone: SlabTone): Slab => ({
    u: direction > 0 ? [wall + d0, wall + d1] : [wall - d1, wall - d0],
    w: [w + w0, w + w1], y0: sill + y, h, tone,
  });
  const returns = [-1, 1].flatMap((side): Slab[] => {
    const center = w + side * 1.2;
    const turn = -side * direction * 35;
    return [
      { u: [wall + direction * 0.39 - 0.26, wall + direction * 0.39 + 0.26], w: [center - 0.09, center + 0.09], y0: sill + 1.02, h: 2.57, turn, tone: "stone" },
      { u: [wall + direction * 0.40 - 0.18, wall + direction * 0.40 + 0.18], w: [center + side * 0.13 - 0.04, center + side * 0.13 + 0.04], y0: sill + 1.21, h: 2.22, turn, tone: "glass" },
    ];
  });
  return [
    piece(0, 0.48, -1.07, 1.07, 0, 4.38, "brick"),
    piece(0, 0.2, -1.39, 1.39, 0.05, 4.3, "brick"),
    piece(0, 0.64, -1.30, 1.30, 0.05, 0.18, "stone"),
    ...[-0.86, 0, 0.86].map((d) => piece(0.12, 0.54, d - 0.18, d + 0.18, -0.32, 0.37, "stone")),
    piece(0, 0.59, -1.07, 1.07, 1.02, 2.57, "stone"),
    piece(0.59, 0.64, -0.95, 0.95, 1.21, 2.22, "glass"),
    ...[-0.6, 0, 0.6].map((d) => piece(0.62, 0.68, d - 0.045, d + 0.045, 1.21, 2.22, "stone")),
    piece(0.62, 0.68, -0.95, 0.95, 2.57, 0.09, "stone"),
    piece(0, 0.62, -1.44, 1.44, 4.38, 0.13, "stone"),
    ...returns,
  ];
};

const alumniBrickPlaza: [number, number][] = [[-44.6, -3.3], [-44.3, -6.9], [-42.8, -9.35], [-40.05, -9.1], [-37.35, -6.7], [-35.1, -3.7], [-34.35, 0.9], [-35.0, 5.35], [-36.8, 9.25], [-39.15, 11.2], [-41.65, 10.25], [-43.75, 7.12], [-44.6, 2.0]];
const roundedAlumniPlaza = alumniBrickPlaza.flatMap(([u, w], i): [number, number][] => {
  const [nextU, nextW] = alumniBrickPlaza[(i + 1) % alumniBrickPlaza.length]!;
  return [[(3 * u + nextU) / 4, (3 * w + nextW) / 4], [(u + 3 * nextU) / 4, (w + 3 * nextW) / 4]];
});

const alumniLawnCoping = (u: Slab["u"], w: Slab["w"]): Slab[] => alumniCoping(u, w, ALUMNI_LAWN_DECK, 0.52);

// Floor plan outline (level 1 sheet, 26.3 px per m so the wings span the lidar 50.5 m and rooms 100 and 117 match
// their stated areas; the plans.md 27.72 px per m reads about 5 percent small). Wall faces, not roof edges.
const ALUMNI_SPINE_U: [number, number] = [-62.1, -52.45];
const ALUMNI_SPINE_W: [number, number] = [-10.92, 9.04];
const ALUMNI_TOWER_LAWN = -62.0;
const ALUMNI_WING_U: [number, number] = [-66.82, -47.73];
const ALUMNI_BAY_FRONT: [number, number] = [-67.72, -46.83]; // 0.9 m bays, a little deeper than the 0.6 to 0.76 m plan read so they show past the eaves
const ALUMNI_E2_NORTH = -45.06;
const ALUMNI_KIRKLAND_EDGE = -46.2;
const ALUMNI_LAWN_UPPER = -68.9;
const ALUMNI_LAWN_LOWER = -76.68;
const ALUMNI_EAST_DOOR = 2.21;

// Level 1 polygonal end bay under each wing oriel: 5.2 m at the wall, 3.8 m across the front.
const alumniBay = (face: number, front: number, w: number): Volume => {
  const back = face + Math.sign(face - front) * 0.1;
  const [lo, hi] = front < face ? [front, back] : [back, front];
  const near = (u: number, d: number): [number, number] => [u, w + d];
  const pts: [number, number][] = front < face
    ? [near(front, -1.9), near(face, -2.6), near(back, -2.6), near(back, 2.6), near(face, 2.6), near(front, 1.9)]
    : [near(back, -2.6), near(face, -2.6), near(front, -1.9), near(front, 1.9), near(face, 2.6), near(back, 2.6)];
  return { u: [lo, hi], w: [w - 2.6, w + 2.6], outline: pts, eave: 4.9, roof: "flat", roofColor: "copper", bands: [], solidWall: "alumniBrick" };
};

// Five-light window, 3.4 m wide, on the front face of a level 1 end bay. dir is the outward u direction.
const alumniBayWindow = (front: number, dir: -1 | 1, w: number): Slab[] => {
  const at = (d0: number, d1: number): [number, number] => dir > 0 ? [front + d0, front + d1] : [front - d1, front - d0];
  return [
    { u: at(0, 0.04), w: [w - 1.82, w + 1.82], y0: 2.3, h: 2.25, tone: "stone" },
    { u: at(0.04, 0.07), w: [w - 1.7, w + 1.7], y0: 2.42, h: 2.0, tone: "glass" },
    ...[-1.02, -0.34, 0.34, 1.02].map((d): Slab => ({ u: at(0.04, 0.1), w: [w + d - 0.05, w + d + 0.05], y0: 2.42, h: 2.0, tone: "stone" })),
    { u: at(0.04, 0.1), w: [w - 1.7, w + 1.7], y0: 3.86, h: 0.07, tone: "stone" },
  ];
};

const ALUMNI: Massing = {
  grid: 59,
  bayWidth: 3,
  baseH: 1.62,
  baseTone: "stone",
  baseWarm: true,
  closedEaves: true,
  volumes: [
    { u: ALUMNI_WING_U, w: [-26.15, -16.04], eave: 10.52, roof: "gable", ridge: 2.68, ridgeAlong: "u", roofColor: "copper", bands: [5.25, 8.7], facade: "brick_alumni_wing" },
    { u: [-58.7, -55.3], w: [-27.25, -25.4], y0: 7.5, eave: 10.55, roof: "gable", ridge: 1.15, ridgeAlong: "w", roofColor: "copper", smoothRoof: true, solidWall: "alumniBrick" },
    { u: ALUMNI_SPINE_U, w: ALUMNI_SPINE_W, eave: 12.62, roof: "gable", ridge: 3.32, ridgeAlong: "w", roofColor: "copper", bands: [5.25, 9.42], facade: "brick_alumni_core" },
    { u: ALUMNI_WING_U, w: [14.19, 24.35], eave: 10.52, roof: "gable", ridge: 2.68, ridgeAlong: "u", roofColor: "copper", bands: [5.25, 8.7], facade: "brick_alumni_wing" },
    // Hall cores (101 and 108/111) are as wide as the plan halls. Stair S1 and elevator E2 project toward Kirkland.
    alumniTower([ALUMNI_TOWER_LAWN, -52.1], [-16.04, -10.92], 16.9, [5.25, 9.42, 13.6, 15.35]),
    alumniTower([-52.1, -48.9], [-15.66, -10.92], 14.98, [9.42, 12.65, 14.68]),
    alumniTower([-48.9, -46.13], [-15.66, -9.69], 10.62, [5.25, 9.68, 10.08]),
    alumniTower([ALUMNI_TOWER_LAWN, -52.15], [9.04, 14.19], 16.9, [5.25, 9.42, 13.6, 15.35]),
    alumniTower([-52.15, -48.9], [9.04, 13.81], 14.98, [9.42, 12.65, 14.68]),
    { ...alumniTower([-48.9, ALUMNI_E2_NORTH], [7.77, 13.81], 10.62, [5.25, 9.68, 10.08]), solidWall: "alumniBrick" },
    alumniBay(ALUMNI_WING_U[0], ALUMNI_BAY_FRONT[0], -21.3),
    alumniBay(ALUMNI_WING_U[1], ALUMNI_BAY_FRONT[1], -21.25),
    alumniBay(ALUMNI_WING_U[0], ALUMNI_BAY_FRONT[0], 19.15),
    alumniBay(ALUMNI_WING_U[1], ALUMNI_BAY_FRONT[1], 19.18),
  ],
  stairs: [
    // Stair 6: centered on the lower terrace edge between two pairs of round-capped piers. Its landing lies on the deck.
    { u: ALUMNI_LAWN_LOWER + 2, w: -1.33, width: 4.66, minW: 4.66, flip: true, y0: 1.12, rise: ALUMNI_LAWN_DECK - 1.12, light: true, brickCheeks: true, slopedCheeks: true },
    // Stair 5 runs toward the north wing from the lower terrace, tucked under the upper terrace wall.
    { u: -70.4, w: -9.25, width: 2, minW: 2, flip: true, axis: "w", y0: 0.8, rise: ALUMNI_LAWN_DECK - 0.8, light: true, brickCheeks: true, slopedCheeks: true, cheekHeight: 0.52 },
    { u: -57, w: -26.15, width: 4, flip: true, axis: "w", y0: 0.08, rise: 0.88, trim: true, light: true, brickCheeks: true },
    // East end stoop mirrors the west one at the grade there.
    { u: -57.27, w: 24.35, width: 4, axis: "w", y0: 1.33, rise: ALUMNI_EAST_DOOR - 1.33, trim: true, light: true, brickCheeks: true },
    // Stair 7 climbs from Kirkland to the terrace edge between the four piers. Its landing lies on the deck.
    { u: ALUMNI_KIRKLAND_EDGE - 2, w: -0.7, width: 3.3, y0: 1.3, rise: ALUMNI_KIRKLAND_DECK - 1.3, tread: 0.36, light: true, brickCheeks: true, cheekHeight: 0.19, rails: true },
  ],
  ramps: [
    // Railed ramp along the upper terrace wall, from the grass up onto the south side of the lower terrace.
    { u: [ALUMNI_LAWN_UPPER - 1.6, ALUMNI_LAWN_UPPER], w: [6.61, 13.1], y: [ALUMNI_LAWN_DECK, 1.4], axis: "w", rails: true, tone: "paving" },
    // The plan's railed passage runs between the terrace edge wall and the elevator block down to the walk.
    { u: [-48.9, -42.7], w: [6.4, 7.77], y: [ALUMNI_KIRKLAND_DECK, 1.32], rails: true },
  ],
  archDoors: [{ u: ALUMNI_SPINE_U[1], w: -0.7, y: ALUMNI_KIRKLAND_DECK, width: 1.96, height: 2.88, rise: 0.53 }],
  doors: [
    // The lawn detail shows a single door on the spine and a darker framed opening in each hall core.
    { u: ALUMNI_SPINE_U[0], w: -1.8, y: ALUMNI_LAWN_DECK, width: 1.5, height: 2.8, flip: true, arch: 0.15, glazed: true },
    { u: ALUMNI_TOWER_LAWN, w: -13.1, y: ALUMNI_LAWN_DECK, width: 1.7, height: 2.73, flip: true, arch: 0.22 },
    { u: ALUMNI_TOWER_LAWN, w: 11.9, y: ALUMNI_LAWN_DECK, width: 1.85, height: 2.73, flip: true, arch: 0.22 },
    { u: -57, w: -26.15, axis: "w", flip: true, y: 0.96, width: 2.1, height: 2.55, visual: false },
    { u: ALUMNI_E2_NORTH, w: 10.31, y: ALUMNI_SOUTH_LANDING, width: 2.32, height: 2.92, visual: false },
    { u: -57.27, w: 24.35, axis: "w", y: ALUMNI_EAST_DOOR, width: 2.1, height: 2.55, visual: false },
  ],
  finials: [
    { u: -46.39, w: -2.62, y: 2.77, r: 0.23 }, { u: -46.39, w: 1.22, y: 2.77, r: 0.23 },
    { u: -44.42, w: -2.62, y: 2.03, r: 0.25 }, { u: -44.42, w: 1.22, y: 2.03, r: 0.25 },
    ...[-3.92, 1.26].flatMap((w) => [{ u: -76.4, w, y: 2.96, r: 0.25 }, { u: -78.2, w, y: 1.97, r: 0.25 }]),
  ],
  pavements: [
    { tone: "patio", points: [[ALUMNI_KIRKLAND_EDGE, -15.8], [-40.2, -19], [-33, -17.2], [-29.9, -8.5], [-30.2, 12.7], [-36.9, 24.3], [-43.3, 24.3], [ALUMNI_KIRKLAND_EDGE, 16.8]] },
    { tone: "plaza", points: roundedAlumniPlaza },
  ],
  slabs: [
    // Lawn terrace (roof of basement rooms 014 to 017): a wide upper tier between the wings, then a narrow lower tier.
    ...alumniDeck([ALUMNI_LAWN_UPPER, ALUMNI_SPINE_U[0]], [-15.75, 13.11], ALUMNI_LAWN_DECK, "paving"),
    ...alumniDeck([-65.9, ALUMNI_SPINE_U[0]], [-16.04, -15.75], ALUMNI_LAWN_DECK, "paving"),
    ...alumniDeck([-65.9, ALUMNI_SPINE_U[0]], [13.11, 14.19], ALUMNI_LAWN_DECK, "paving"),
    ...alumniDeck([ALUMNI_LAWN_LOWER, ALUMNI_LAWN_UPPER], [-9.25, 6.61], ALUMNI_LAWN_DECK, "paving"),
    // Capped knee walls on every exposed edge, open at the stair 5 landing and between the stair 6 cheeks.
    ...alumniLawnCoping([ALUMNI_LAWN_UPPER, -65.9], [-15.75, -15.37]),
    ...alumniLawnCoping([ALUMNI_LAWN_UPPER, -68.52], [-15.37, -9.25]),
    ...alumniLawnCoping([ALUMNI_LAWN_UPPER, -68.52], [6.61, 12.73]),
    ...alumniLawnCoping([ALUMNI_LAWN_UPPER, -65.9], [12.73, 13.11]),
    ...alumniLawnCoping([ALUMNI_LAWN_LOWER, -71.9], [-9.25, -8.87]),
    ...alumniLawnCoping([ALUMNI_LAWN_LOWER, ALUMNI_LAWN_UPPER - 1.6], [6.23, 6.61]), // open where the ramp lands
    ...alumniLawnCoping([ALUMNI_LAWN_LOWER, ALUMNI_LAWN_LOWER + 0.38], [-8.87, -4.16]),
    ...alumniLawnCoping([ALUMNI_LAWN_LOWER, ALUMNI_LAWN_LOWER + 0.38], [1.5, 6.23]),
    // Round-capped piers at the head and foot of stair 6.
    ...[-3.92, 1.26].flatMap((w) => [
      ...alumniCoping([-76.68, -76.12], [w - 0.28, w + 0.28], 1.12, 1.72),
      ...alumniCoping([-78.48, -77.92], [w - 0.28, w + 0.28], 1.05, 0.8),
    ]),
    // Areaway in front of the south wing's lawn bay.
    ...alumniCoping([ALUMNI_LAWN_UPPER, ALUMNI_BAY_FRONT[0]], [17.27, 21.19], 1.0, 0.45),

    // Kirkland terrace between S1 and the elevator block: straight edge with a low curb, open at stair 7.
    ...alumniDeck([ALUMNI_SPINE_U[1], -48.9], [-10.92, 9.04], ALUMNI_KIRKLAND_DECK, "patio"),
    ...alumniDeck([-48.9, ALUMNI_KIRKLAND_EDGE], [-9.69, 6.4], ALUMNI_KIRKLAND_DECK, "patio"),
    // Tan border along the apron edges and dark joints on a 1.5 m grid.
    ...([[[ALUMNI_SPINE_U[1], ALUMNI_SPINE_U[1] + 0.45], [-10.92, 9.04]], [[-47.05, -46.6], [-9.69, 6.4]], [[ALUMNI_SPINE_U[1], -48.9], [-10.92, -10.47]],
      [[-48.9, -46.6], [-9.69, -9.24]], [[ALUMNI_SPINE_U[1], -46.6], [5.95, 6.4]]] as [Slab["u"], Slab["w"]][]).map(([u, w]): Slab => ({ u, w, y0: ALUMNI_KIRKLAND_DECK - 0.1, h: 0.11, tone: "paving" })),
    ...Array.from({ length: 10 }, (_, i): Slab => ({ u: [ALUMNI_SPINE_U[1] + 0.45, -47.05], w: [-8.5 + i * 1.5 - 0.03, -8.5 + i * 1.5 + 0.03], y0: ALUMNI_KIRKLAND_DECK - 0.1, h: 0.105, tone: "cobble" })),
    ...[-50.95, -49.45, -47.95].map((u): Slab => ({ u: [u - 0.03, u + 0.03], w: [-9.24, 5.95], y0: ALUMNI_KIRKLAND_DECK - 0.1, h: 0.105, tone: "cobble" })),
    ...alumniCoping([-46.6, ALUMNI_KIRKLAND_EDGE], [-9.69, -2.85], ALUMNI_KIRKLAND_DECK, 0.06),
    ...alumniCoping([-46.6, ALUMNI_KIRKLAND_EDGE], [1.45, 6.4], ALUMNI_KIRKLAND_DECK, 0.06),
    ...alumniCoping([-46.71, -46.07], [-2.94, -2.3], 1.24, 1.41),
    ...alumniCoping([-46.71, -46.07], [0.9, 1.54], 1.24, 1.41),
    ...alumniCoping([-44.75, -44.09], [-2.95, -2.29], 1.31, 0.60),
    ...alumniCoping([-44.75, -44.09], [0.89, 1.55], 1.31, 0.60),

    // Elevator block door and the short DN flight beside it. Its plain treads share a clear top landing with the double door.
    ...alumniDeck([ALUMNI_E2_NORTH, -43.7], [7.77, 13.81], ALUMNI_SOUTH_LANDING, "stone", 0.95),
    { u: [-43.7, -43.4], w: [8.45, 9.8], y0: 1.08, h: 0.74, tone: "stone" },
    { u: [-43.4, -43.1], w: [8.45, 9.8], y0: 1.08, h: 0.59, tone: "stone" },
    { u: [-43.1, -42.8], w: [8.45, 9.8], y0: 1.08, h: 0.44, tone: "stone" },
    { u: [-43.73, -43.67], w: [8.4, 8.46], y0: ALUMNI_SOUTH_LANDING, h: 0.9, tone: "iron" },
    { u: [-43.18, -43.12], w: [8.4, 8.46], y0: 1.67, h: 1.0, tone: "iron" },
    { u: [-42.81, -42.75], w: [8.4, 8.46], y0: 1.35, h: 1.13, tone: "iron" },
    { u: [-43.72, -43.12], w: [8.4, 8.46], y0: 2.62, h: 0.06, tone: "iron" },
    { u: [-43.18, -42.75], w: [8.4, 8.46], y0: 2.43, h: 0.06, tone: "iron" },
    { u: [-45.08, -44.85], w: [9.15, 11.47], y0: ALUMNI_SOUTH_LANDING, h: 2.92, tone: "stone" },
    { u: [-44.85, -44.79], w: [9.39, 10.29], y0: ALUMNI_SOUTH_LANDING, h: 2.63, tone: "door" },
    { u: [-44.85, -44.79], w: [10.33, 11.23], y0: ALUMNI_SOUTH_LANDING, h: 2.63, tone: "door" },
    { u: [-45.06, -44.87], w: [8.93, 11.76], y0: 5.95, h: 3.62, tone: "stone" },
    { u: [-44.87, -44.82], w: [9.13, 11.56], y0: 6.15, h: 3.18, tone: "glass" },
    ...[9.94, 10.75].map((w): Slab => ({ u: [-44.82, -44.77], w: [w - 0.055, w + 0.055], y0: 6.15, h: 3.18, tone: "stone" })),
    { u: [-44.82, -44.77], w: [9.13, 11.56], y0: 7.5, h: 0.09, tone: "stone" },
    ...[-1.14, -0.7, -0.26].map((w): Slab => ({ u: [ALUMNI_SPINE_U[1] + 0.15, ALUMNI_SPINE_U[1] + 0.2], w: [w - 0.13, w + 0.13], y0: 3.22, h: 0.99, tone: "glass" })),

    // Each spine oriel has a brick apron, limestone surround, and a single tall mullioned window (level 2 plan spacing).
    ...[-7.48, -0.83, 5.83].flatMap((w) => alumniOriel(ALUMNI_SPINE_U[1], w, 5.42, 1)),
    ...[-7.48, -0.83, 5.83].flatMap((w) => alumniOriel(ALUMNI_SPINE_U[0], w, 5.42, -1)),
    ...alumniOriel(ALUMNI_WING_U[0], -21.3, 4.9, -1),
    ...alumniOriel(ALUMNI_WING_U[0], 19.15, 4.9, -1),
    ...alumniBayWindow(ALUMNI_BAY_FRONT[0], -1, -21.3),
    ...alumniBayWindow(ALUMNI_BAY_FRONT[1], 1, -21.25),
    ...alumniBayWindow(ALUMNI_BAY_FRONT[0], -1, 19.15),
    ...alumniBayWindow(ALUMNI_BAY_FRONT[1], 1, 19.18),
    // Copper fascia on every eave edge hides the sky that shows through the seam strip joints.
    ...[ALUMNI_SPINE_U[0] - 0.33, ALUMNI_SPINE_U[1] + 0.29].map((u): Slab => ({ u: [u, u + 0.04], w: [ALUMNI_SPINE_W[0] - 0.1, ALUMNI_SPINE_W[1] + 0.1], y0: 12.47, h: 0.17, tone: "copperGreen" })),
    ...[-26.48, -15.78, 13.85, 24.61].map((w): Slab => ({ u: [ALUMNI_WING_U[0] - 0.1, ALUMNI_WING_U[1] + 0.1], w: [w, w + 0.04], y0: 10.37, h: 0.17, tone: "copperGreen" })),
    // Wing gables frame another oriel at each end of the Kirkland elevation.
    ...alumniOriel(ALUMNI_WING_U[1], -21.25, 4.9, 1),
    ...alumniOriel(ALUMNI_WING_U[1], 19.18, 4.9, 1),

    { u: [-58.4, -55.6], w: [-26.5, -26.15], y0: 0.96, h: 3, tone: "stone" },
    { u: [-58.05, -55.95], w: [-26.56, -26.5], y0: 0.96, h: 2.55, tone: "door" },
    // Stair window on the north hall core lawn face: 2 x 6 m, above the lawn door.
    { u: [ALUMNI_TOWER_LAWN - 0.1, ALUMNI_TOWER_LAWN], w: [-14.6, -12.4], y0: 5.4, h: 6.2, tone: "stone" },
    { u: [ALUMNI_TOWER_LAWN - 0.14, ALUMNI_TOWER_LAWN - 0.1], w: [-14.48, -12.52], y0: 5.5, h: 6.0, tone: "glass" },
    ...[-13.83, -13.17].map((w): Slab => ({ u: [ALUMNI_TOWER_LAWN - 0.17, ALUMNI_TOWER_LAWN - 0.1], w: [w - 0.05, w + 0.05], y0: 5.5, h: 6.0, tone: "stone" })),
    ...[7.0, 8.5, 10.0].map((y): Slab => ({ u: [ALUMNI_TOWER_LAWN - 0.17, ALUMNI_TOWER_LAWN - 0.1], w: [-14.48, -12.52], y0: y, h: 0.1, tone: "stone" })),
    // East end double door, drawn only: the interior test pins the six enterable doors.
    { u: [-58.67, -55.87], w: [24.35, 24.7], y0: ALUMNI_EAST_DOOR, h: 3, tone: "stone" },
    { u: [-58.32, -56.22], w: [24.7, 24.76], y0: ALUMNI_EAST_DOOR, h: 2.55, tone: "door" },
    { u: [-58.3, -55.7], w: [-27.06, -26.15], y0: 4.35, h: 3.3, tone: "stone" },
    { u: [-58.05, -55.95], w: [-27.15, -27.06], y0: 4.71, h: 2.6, tone: "glass" },
    ...[-57.35, -56.65].map((u): Slab => ({ u: [u - 0.05, u + 0.05], w: [-27.2, -27.06], y0: 4.71, h: 2.6, tone: "stone" })),

    ...alumniParapet([ALUMNI_TOWER_LAWN, -52.1], [-16.04, -10.92], 16.9, 0.57),
    ...alumniParapet([ALUMNI_TOWER_LAWN, -52.15], [9.04, 14.19], 16.9, 0.57),
    ...alumniParapet([-52.1, -48.9], [-15.66, -10.92], 14.98, 0.07),
    ...alumniParapet([-52.15, -48.9], [9.04, 13.81], 14.98, 0.07),
    ...alumniParapet([-48.9, -46.13], [-15.66, -9.69], 10.62, 0.44),
    ...alumniParapet([-48.9, ALUMNI_E2_NORTH], [7.77, 13.81], 10.62, 0.44),
    { u: [-58.25, -55.6], w: [-14.85, -11.85], y0: 16.9, h: 0.24, tone: "sky" },
    { u: [-58.85, -55.85], w: [10.25, 12.85], y0: 16.9, h: 0.24, tone: "sky" },
    { u: [-48.05, -46.58], w: [9.13, 10.43], y0: 10.62, h: 0.8, tone: "white" },
  ],
};

// Exact OSM names. Recipes are in the guide, section 5. Anything marked needsPhoto still has a plan, but only a family default.
export const LANDMARKS: Record<string, Override> = {
  "Twenty Fifth Avenue Staff Parking Garage": { family: "F6", recipe: "25th-avenue-garage", levels: 11, floorHeight: 3.12, parts: [], confidence: "medium", needsPhoto: false, massing: HIGHLAND_GARAGE },
  "Kirkland Hall": { family: "F1", recipe: "kirkland", levels: 3, parts: ["P01", "P04", "P05", "P06", "P20", "P31"], confidence: "high", massing: KIRKLAND },
  "Nicolas S. Zeppos College": { family: "F1", recipe: "zeppos", levels: 5, wall: "brick_rothschild", confidence: "high", needsPhoto: false, massing: ZEPPOS },
  "E. Bronson Ingram College": { family: "F1", recipe: "bronson-ingram", wall: "brick_ebi", needsPhoto: false },
  "Rothschild College": { family: "F1", recipe: "rothschild", wall: "brick_rothschild", levels: 4, needsPhoto: true },
  "Oliver C. Carmichael College": { family: "F1", recipe: "carmichael", levels: 5, wall: "brick_rothschild", parts: ["P05", "P31"], needsPhoto: true, massing: CARMICHAEL },
  "Benson Science Hall": { family: "F1", recipe: "benson", levels: 3, roof: "mansard", parapet: false, parts: ["P01", "P05", "P06", "P21", "P34"], confidence: "high", needsPhoto: false, wall: "brick_benson", notes: "Photo-fit from Google Earth 3D frames and lidar (shared/fitBenson.ts), joined to Old Central. Trees hide most eye-level faces.", massing: BENSON },
  "Old Central": { family: "F1", recipe: "old-central", levels: 2, roof: "hip", parapet: false, parts: [], confidence: "medium", needsPhoto: false, wall: "brick_oldcentral", notes: "Photo-fit with Benson Science Hall (shared/fitBenson.ts). Walls almost fully hidden by trees in the frames.", massing: OLD_CENTRAL },
  "Cole Hall": { family: "F1", recipe: "cole-hall", levels: 3, wall: "brick_alumni_lawn", trim: "limestone", roof: "gable", parts: [], confidence: "medium", needsPhoto: true, massing: COLE },
  "Tolman Hall": { family: "F1", recipe: "tolman-hall", levels: 3, wall: "brick_alumni_lawn", trim: "limestone", roof: "gable", parts: [], confidence: "medium", needsPhoto: true, massing: TOLMAN },
  "McGill Hall": { family: "F1", recipe: "mcgill-hall", levels: 3, wall: "brick_alumni_lawn", trim: "limestone", roof: "gable", parts: [], confidence: "medium", needsPhoto: true, massing: MCGILL },
  "Alumni Hall": { family: "F1", recipe: "alumni-hall", levels: 4, wall: "brick_rect", parts: ["P01", "P04", "P05", "P31"], confidence: "medium", needsPhoto: false, massing: ALUMNI },
  "Buttrick Hall": { family: "F1", recipe: "buttrick", levels: 4, wall: "brick_buttrick", confidence: "medium", needsPhoto: false, massing: BUTTRICK },
  "Calhoun Hall": { family: "F1", recipe: "calhoun", levels: 4, wall: "brick_calhoun", confidence: "medium", needsPhoto: false, massing: CALHOUN },
  "Garland Hall": { family: "F1", recipe: "garland", levels: 3, wall: "brick_rect", confidence: "medium", needsPhoto: false, massing: GARLAND },
  "Furman Hall": { family: "F1", recipe: "furman", levels: 4, wall: "limestone_rect", confidence: "low", needsPhoto: false, massing: FURMAN, notes: "Fresh oblique shows the two front turrets and a pale facade." },
  "Wilson Hall": { family: "F1", recipe: "wilson-hall", levels: 5, wall: "brick_wilson_windows", trim: "limestone", roof: "flat", parts: [], confidence: "medium", needsPhoto: true, massing: WILSON },
  "Neely Auditorium": { family: "F1", recipe: "neely", levels: 2, wall: "brick_blair_plain", parts: ["P01", "P11", "P07"], confidence: "high", needsPhoto: false, massing: NEELY },
  "Historic Old Gym": { family: "F1", recipe: "old-gym", levels: 2, parts: ["P01", "P04", "P21", "P23"], confidence: "medium", needsPhoto: true, notes: "OSM footprint, HABS elevations, LiDAR roof heights, and current exterior references. See shared/fitOldGym.ts." },
  "Office of Undergraduate Admissions & Financial Aid": { family: "F1", recipe: "financial-aid", levels: 3, roof: "hip", wall: "brick_benson_plain", confidence: "medium", needsPhoto: false, massing: FINANCIAL_AID },
  "Vaughn House": { family: "F1", recipe: "vaughn-house", levels: 2, roof: "gable", parapet: false, parts: ["P03", "P21", "P34", "P31"], confidence: "medium" },
  "Vaughn Home": { family: "F1", recipe: "vaughn-house", levels: 2, roof: "gable", wall: "brick_benson_plain", parapet: false, parts: ["P03", "P21", "P34", "P31"], confidence: "medium", needsPhoto: true, massing: VAUGHN },
  "Wyatt Center": { family: "F2", recipe: "wyatt", levels: 3, wall: "brick_peabody_plain", confidence: "high", needsPhoto: false },
  "Peabody Library": { family: "F2", wall: "brick_peabody", recipe: "peabody-library", levels: 2, parts: ["P01", "P07", "P10", "P11"], confidence: "high" },
  "Home Economics Building": { family: "F2", recipe: "home-economics", levels: 3, wall: "brick_peabody", parts: ["P01", "P07", "P10", "P12", "P31"], confidence: "medium" },
  "Mayborn Building": { family: "F2", recipe: "mayborn", levels: 2, wall: "brick_peabody", needsPhoto: true },
  "Peabody Administation Building": { family: "F2", wall: "brick_peabody", recipe: "peabody-generic", confidence: "medium" },
  "Payne Building": { family: "F2", recipe: "payne", levels: 3, wall: "brick_peabody", needsPhoto: true },
  "Jesup Psychology Building": { family: "F2", wall: "brick_peabody", recipe: "peabody-generic", levels: 3 },
  "Dean's Residence": { family: "F2", recipe: "commons-dean", levels: 2, wall: "brick_peabody", needsPhoto: true },
  "Hill Center": { family: "F4", recipe: "hill-center", levels: 2, wall: "brick_rect", needsPhoto: true },
  "Hobbs Laboratory": { family: "F4", recipe: "hobbs", levels: 4, wall: "brick_rothschild", needsPhoto: true },
  "Cohen Memorial Hall": { family: "F2", wall: "brick_peabody", recipe: "cohen", levels: 3, parts: ["P01", "P07", "P11", "P10"], confidence: "medium" },
  "Crawford House": { family: "F2", recipe: "peabody-dorm", levels: 6, floorHeight: 3.42, wall: "brick_peabody", confidence: "medium", needsPhoto: true },
  "East House": { family: "F2", recipe: "peabody-dorm", levels: 3, floorHeight: 4.15, wall: "brick_peabody", confidence: "medium", needsPhoto: true },
  "Gillette House": { family: "F2", recipe: "peabody-dorm", levels: 6, floorHeight: 3.14, wall: "brick_peabody", confidence: "medium", needsPhoto: false },
  "Hank Ingram House": { family: "F2", recipe: "peabody-dorm", levels: 7, floorHeight: 3.31, wall: "brick_peabody", confidence: "medium", needsPhoto: true },
  "Memorial House": { family: "F2", recipe: "peabody-dorm", levels: 5, floorHeight: 3.50, wall: "brick_peabody", confidence: "medium", needsPhoto: true },
  "Murray House": { family: "F2", recipe: "peabody-dorm", levels: 6, floorHeight: 3.49, wall: "brick_peabody", confidence: "medium", needsPhoto: true },
  "North House": { family: "F2", recipe: "peabody-dorm", levels: 6, floorHeight: 3.33, wall: "brick_peabody", confidence: "medium", needsPhoto: true },
  "Stambaugh House": { family: "F2", recipe: "peabody-dorm", levels: 5, floorHeight: 3.53, wall: "brick_peabody", confidence: "medium", needsPhoto: true },
  "Sutherland House": { family: "F2", recipe: "peabody-dorm", levels: 5, floorHeight: 3.46, wall: "brick_peabody", confidence: "medium", needsPhoto: true },
  "West House": { family: "F2", recipe: "peabody-dorm", levels: 4, floorHeight: 4.35, wall: "brick_peabody", confidence: "medium", needsPhoto: false },
  "Commons Center": { family: "F2", recipe: "commons-center", levels: 3, floorHeight: 5.75, parts: ["P07", "P30", "P31"], wall: "brick_peabody", confidence: "medium", needsPhoto: true },
  "Rand Hall": { family: "F4", recipe: "rand", levels: 3, wall: "brick_rect", confidence: "medium", needsPhoto: true },
  "Sarratt Student Center": { family: "F4", recipe: "sarratt", levels: 3, wall: "brick_warm", confidence: "medium", needsPhoto: true },
  "Olin Hall": { family: "F3", recipe: "olin-hall", levels: 6, wall: "concrete_olin", trim: "concrete", confidence: "medium", needsPhoto: false }, // gray concrete base and side walls instead of the brick_red default; massing is in campusFitsAcademic
  "Featheringill / Jacobs Hall": { family: "F3", recipe: "featheringill", levels: 3, wall: "brick_fgh", confidence: "medium", needsPhoto: false, massing: FEATHERINGILL },
  "E. Bronson Ingram Studio Art Center": { family: "F3", recipe: "studio-art", levels: 3, floorHeight: 4.8, wall: "brick_sac", confidence: "medium", needsPhoto: false, massing: STUDIO_ART },
  "Owen Graduate School of Management": { family: "F4", recipe: "owen", levels: 3, parts: ["P01", "P14", "P30", "P32"], confidence: "medium" },
  "Jean & Alexander Heard Library": { family: "F3", recipe: "central-library", levels: 4, wall: "brick_library_plain", parapet: true, confidence: "medium", needsPhoto: false, notes: "1941 Collegiate Gothic brick west block + 1969 Brutalist concrete Flowers Wing (shared/fitCentralLibrary.ts).", massing: CENTRAL_LIBRARY },
  "Eskind Biomedical Library": { family: "F3", recipe: "eskind", confidence: "low", needsPhoto: true },
  "Langford Auditorium": { family: "F3", recipe: "langford", levels: 2, wall: "brick_wilson_windows", confidence: "low", needsPhoto: true, massing: LANGFORD },
  "Light Hall": { family: "F3", recipe: "light-hall", levels: 5, confidence: "low", needsPhoto: true },
  "Stevenson Center Complex": { family: "F3", recipe: "stevenson", levels: 8, wall: "brick_stevenson", confidence: "low", needsPhoto: true },
  "Stevenson Center for Mathematics": { family: "F3", recipe: "stevenson", levels: 3, wall: "brick_stevenson_math", confidence: "low", needsPhoto: true },
  "Blair School of Music": { family: "F1", recipe: "blair", levels: 3, wall: "brick_blair_plain", confidence: "medium", needsPhoto: false, notes: "1980 brick school, 2000s slot-window blocks and west drum (shared/fitBlair.ts).", massing: BLAIR },
  "Martha River Ingram Center for the Performing Arts": { family: "F1", recipe: "ingram-center", levels: 3, wall: "brick_blair_plain", confidence: "medium", needsPhoto: true, notes: "2002 hall: glass lobby, metal hall roof, buff fly tower (shared/fitBlair.ts).", massing: INGRAM_CENTER },
  "Wilson Music Building": { family: "F3", recipe: "wilson-music", levels: 3, wall: "brick_student_center", confidence: "low", needsPhoto: true, massing: WILSON_MUSIC },
  "Kissam Center": { family: "F3", recipe: "kissam", levels: 2, floorHeight: 5, wall: "brick_ebi", confidence: "medium", needsPhoto: false, massing: KISSAM },
  "Memorial Gymnasium": { family: "F3", recipe: "memorial-gym", levels: 2, wall: "brick_garland_plain", parts: ["P01", "P30", "P33"], confidence: "medium", needsPhoto: true },
  "Vanderbilt Recreation and Wellness Center": { family: "F8", recipe: "rec-center", levels: 3, floorHeight: 5.0, wall: "brick_rec", parts: ["P30", "P32", "P33"], confidence: "medium", needsPhoto: false, notes: "Photo-fit from Google Earth 3D, Street View and lidar (shared/fitRecCenter.ts). North face and main entrance hidden by trees, inferred.", massing: REC_CENTER },
  "Medical Center East North Tower": { family: "F6", recipe: "med-center-tower", levels: 12, confidence: "low", needsPhoto: true },
  "Medical Center East South Tower": { family: "F6", recipe: "med-center-tower", levels: 12, confidence: "low", needsPhoto: true },
  "VA Medical Center": { family: "F6", recipe: "va-medical", levels: 8, confidence: "low", needsPhoto: true },
  "Moore College": { family: "F5", recipe: "warren-moore", levels: 6, floorHeight: 3.9, wall: "brick_ebi", confidence: "medium", needsPhoto: false, massing: MOORE },
  "Warren College": { family: "F5", recipe: "warren-moore", levels: 5, floorHeight: 4.25, wall: "brick_ebi", confidence: "medium", needsPhoto: false, massing: WARREN },
  "Divinity School": { family: "F3", recipe: "benton-divinity", levels: 4, parts: ["P01", "P22", "P30", "P31"], confidence: "medium", needsPhoto: false, wall: "brick_divinity", notes: "Photo-fit from Google Earth 3D frames and lidar (shared/fitDivinity.ts). No eye-level photos of the west wing face.", massing: DIVINITY },
  "Vanderbilt Law School": { family: "F3", recipe: "law-school", levels: 4, confidence: "low", needsPhoto: true },
  "Scarritt-Bennett Center": { family: "F5", recipe: "scarritt", levels: 3, wall: "stone_owen_plain", confidence: "low", needsPhoto: true, massing: SCARRITT },
};

const has = (s: string | undefined, re: RegExp): boolean => !!s && re.test(s);

interface Rule { test: (b: BuildingInput) => boolean; family: Family; levels?: number; notes?: string }

// First match wins. Name rules before type rules.
const NAME_RULES: Rule[] = [
  { test: (b) => has(b.name, /garage|parking/i) || b.type === "parking" || b.type === "garages", family: "F6", levels: 4, notes: "Parking structure" },
  { test: (b) => has(b.name, /hospital|clinic|medical|health center|research|laborator|institute|cancer|psychiatric|rehabilitation/i) || b.type === "hospital", family: "F6" },
  { test: (b) => has(b.name, /stadium|field|tennis|sportsplex|soccer|lacrosse|gym|recreation|wellness|dayani|parmer/i) || b.type === "grandstand" || b.type === "stadium" || b.type === "sports_hall", family: "F8" },
  { test: (b) => has(b.name, /chapel|church|cathedral|ministr|upper room|synagogue|jewish life|catholic|religious life/i) || b.type === "church" || b.type === "chapel" || b.type === "cathedral", family: "F11" },
  { test: (b) => has(b.name, /hotel|inn\b|suites|marriott|loews|embassy|kimpton|moxy|hilton/i) || b.type === "hotel", family: "F9", levels: 6 },
  { test: (b) => has(b.name, /\bhouse$/i) && has(b.name, /alpha|beta|delta|kappa|sigma|omega|lambda|chi|pi |theta|zeta|nphc/i), family: "F7", notes: "Fraternity or sorority house" },
  { test: (b) => has(b.name, /apartments|condo|townhome|residence/i) || b.type === "apartments" || b.type === "terrace" || b.type === "house" || b.type === "detached" || b.type === "semidetached_house", family: "F7" },
  { test: (b) => b.type === "commercial" || b.type === "retail" || b.type === "office" || b.type === "supermarket", family: "F9" },
];

const SMALL_AREA = 60; // m2, below this is a shed or kiosk

function highlandLodge(id: string): Override | undefined {
  const chaffin = CHAFFIN_FITS[id];
  const massing = chaffin ?? MAYFIELD_FITS[id];
  if (!massing) return undefined;
  const chaffinFlats = id === "way/544413649" || id === "way/544413651";
  return {
    family: "F3", recipe: chaffin ? "chaffin-place" : "mayfield-place",
    levels: chaffinFlats ? 3 : 2, floorHeight: 3,
    wall: chaffin ? "brick_rothschild" : "brick_mayfield", trim: "concrete", roof: "flat",
    parts: [], confidence: "medium", needsPhoto: false, massing,
  };
}

function levelsFor(b: BuildingInput, def: number): number {
  return b.levels && b.levels > 0 ? b.levels : def;
}

function roofFor(b: BuildingInput, def: RoofKind): RoofKind {
  const r = b.roofShape;
  return r === "gabled" ? "gable" : r === "hipped" ? "hip" : r === "flat" ? "flat" : r === "mansard" ? "mansard" : def;
}

function build(b: BuildingInput, family: Family, source: SpecSource, zone: Zone, o: Partial<BuildingSpec>, rule?: Rule): BuildingSpec {
  const d = FAMILY[family];
  const levels = levelsFor(b, o.levels ?? rule?.levels ?? d.levels);
  return {
    id: b.id,
    ...(b.name ? { name: b.name } : {}),
    family,
    source,
    ...(o.recipe ? { recipe: o.recipe } : {}),
    levels,
    floorHeight: o.floorHeight ?? d.floorHeight,
    wall: o.wall ?? d.wall,
    trim: o.trim ?? d.trim,
    roof: roofFor(b, o.roof ?? d.roof),
    parapet: o.parapet ?? d.parapet,
    parts: [...(o.parts ?? d.parts)],
    confidence: o.confidence ?? (source === "zone" ? "low" : "medium"),
    needsPhoto: o.needsPhoto ?? !FAMILY_HAS_PHOTO[family],
    zone,
    ...(o.massing ? { massing: o.massing } : {}),
    ...(o.notes ?? rule?.notes ? { notes: (o.notes ?? rule?.notes) as string } : {}),
  };
}

const STADIUM_IDS: Record<string, Override> = {
  "way/187083441": {
    family: "F8", recipe: "firstbank-stadium", levels: 3, wall: "stadium_charcoal", trim: "glass",
    roof: "flat", parts: [], confidence: "medium", needsPhoto: true,
    notes: "FirstBank Stadium curved seating bowl, West Press Box, Huber Center (North), and South End Zone (2025/2026 references and 2022 LiDAR; 88.0/100 after 3 rounds).",
    massing: STADIUM_MASSING,
  },
  "way/544597255": {
    family: "F8", recipe: "ne-gatehouse-pavilion", levels: 1, wall: "limestone", trim: "glass",
    roof: "flat", parts: [], confidence: "medium", needsPhoto: true,
    notes: "Former Parmer Field House (demolished Jan 2022); replaced by open NE paved court and 1-story gatehouse pavilion.",
  },
  "way/840679510": {
    family: "F8", recipe: "east-stadium-annex", levels: 2, wall: "brick_divinity_small", trim: "stone",
    roof: "flat", parts: [], confidence: "medium", needsPhoto: true,
  },
};

export function specFor(b: BuildingInput): BuildingSpec {
  const zone = zoneOf(b.lat, b.lon);
  const lm = STADIUM_IDS[b.id] ?? CAMPUS_SITES[b.id] ?? OFFCAMPUS[b.id] ?? HIGHLAND_TOWERS[b.id] ?? highlandLodge(b.id) ?? (b.name ? LANDMARKS[b.name] : undefined);
  if (lm) return build(b, lm.family, "landmark", zone, lm);
  if (b.area < SMALL_AREA) return build(b, "F10", "type", zone, {});
  const rule = NAME_RULES.find((r) => r.test(b));
  if (rule) return build(b, rule.family, "name", zone, {}, rule);
  // Unnamed or generic buildings: decide by zone, then size.
  if (zone === "peabody") return build(b, "F2", "zone", zone, {});
  if (zone === "core") return build(b, b.area > 400 ? "F3" : "F7", "zone", zone, {});
  return build(b, b.area > 500 ? "F9" : "F7", "zone", zone, {});
}

export interface Coverage { total: number; byFamily: Record<string, number>; bySource: Record<string, number>; needsPhoto: number; landmarks: number; missingSpec: string[] }

export function coverage(inputs: BuildingInput[], specs: BuildingSpec[]): Coverage {
  const have = new Set(specs.map((s) => s.id));
  const byFamily: Record<string, number> = {};
  const bySource: Record<string, number> = {};
  for (const s of specs) {
    byFamily[s.family] = (byFamily[s.family] ?? 0) + 1;
    bySource[s.source] = (bySource[s.source] ?? 0) + 1;
  }
  return {
    total: specs.length,
    byFamily,
    bySource,
    needsPhoto: specs.filter((s) => s.needsPhoto).length,
    landmarks: specs.filter((s) => s.source === "landmark").length,
    missingSpec: inputs.filter((i) => !have.has(i.id)).map((i) => i.id),
  };
}

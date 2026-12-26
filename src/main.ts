import { worldJson } from "./core/worldJson";
import { plantGateController } from "./systems/plantGates";
import { betaGateController } from "./world/betaGates";
import { groundSnowAt, isGroundSnowMaterial } from "./world/snowPlugin";
import { isMountedHit, isSlapHit } from "./player/mountedStrike";
import { EmoteWheel } from "./ui/emoteWheel";
import { Color3, Color4, MeshBuilder, StandardMaterial, Vector3 } from "@babylonjs/core";
import { chunkOf } from "../shared/coords";
import { chunkKey } from "./world/chunkStreamer";
import { inParkClearing, parkPlaces } from "../shared/centennialPark";
import { cornerPlaces, inCornerClearing } from "../shared/midtownCorner";
import { PLAYER_SPAWN, SPAWN } from "../shared/world";
import { CONFIG } from "./core/config";
import type { WeatherKind } from "./world/weatherMath";
import { nearPlane } from "./player/cameraRig";
import { LOAD_TASKS, type LoadTaskId, type LoadTaskState } from "./core/loadTasks";
import { Game } from "./core/game";
import { Input } from "./core/input";
import { Walker } from "./player/walker";
import { cameraYaw, chunkAvailable } from "./ui/mapMath";
import { Unstick } from "./systems/unstick";
import { TestLot } from "./systems/testLot";
import { WAGONS } from "../shared/broadway/testLot";
import { tourTrafficRoad } from "./props/broadwayTours";
import { PartyTours } from "./systems/partyTours";
import { campusStops, Shuttle } from "./systems/shuttle";
import { downtown } from "../shared/broadway/frame";
import { onRamp } from "../shared/broadway/street";
import { SafeGround } from "./systems/safeGround";
import { BuildingAccess, interiorBuildingIds } from "./systems/buildingAccess";
import { RACE_COUNT, raceSpots } from "./net/race";
import { KartRace } from "./systems/kartRace";
import { RideHail } from "./systems/rideHail";
import { EventBus } from "./core/events";
import { addRaceHud } from "./ui/raceHud";
import { DailyRace, type RacePlace } from "./systems/dailyRace";
import { QuestSystem } from "./systems/quests";
import { MOVE_IN } from "./quests/moveIn";
import { addKickHud } from "./ui/kickHud";
import { addDiscHud } from "./ui/discHud";
import { addHoopHud } from "./ui/hoopHud";
import { addVolleyHud } from "./ui/volleyHud";
import { addPongHud } from "./ui/pongHud";
import { DiscGolf, type DiscGolfHost } from "./systems/discGolf";
import { FrisbeeCatch } from "./systems/frisbeeCatch";
import { ringOf } from "./sim/frisbeeCatch";
import { RemoteSports } from "./systems/remoteSports";
import { FieldGoal } from "./systems/fieldGoal";
import { SportAudio } from "./systems/sportAudio";
import { ENDS, turfY } from "./modes/kick";
import { SoloModes } from "./systems/soloModes";
import { SnowFight } from "./systems/snowFight";
import { Tag } from "./systems/tag";
import { LawnGames } from "./systems/lawnGames";
import { Spikeball } from "./systems/spikeball";
import { BeerPong } from "./systems/beerPong";
import { Tipsy } from "./systems/tipsy";
import { PassOut } from "./systems/passOut";
import { Eyelids } from "./ui/eyelids";
import { PONG_TABLES, pongPlace } from "../shared/pongTables";
import { COOK_OUT } from "../shared/cookOutArrival";
import { VOLLEY_RINGS } from "./props/lawnVenues";
import { Screenshot } from "./systems/screenshot";
import { Snowballs } from "./systems/snowballs";
import { MeteorSandbox } from "./systems/meteorSandbox";
import { HyperLight } from "./systems/hyperLight";
import { HyperWater } from "./world/water";
import { installHyper } from "./world/hyperMaterial";
import { neutralArrays } from "./world/surfaceArrays";
import { shadowCascadeConfig } from "./systems/realismMath";
import { Lighting } from "./systems/lighting";
import { Colliders } from "./props/colliders";
import { PostProcess } from "./systems/postProcess";
import { nightAmount } from "./world/nightMath";
import { skyState } from "./world/sky";
import { graphicsStyle, Quality, resolveTier, tierSettings } from "./systems/quality";
import { defaultRenderDistance } from "./systems/qualityMath";
import { AuraFarm } from "./systems/auraFarm";
import { AmbientAudio } from "./systems/ambientAudio";
import { PlayerAudio } from "./systems/playerAudio";
import { SurfaceMap } from "./systems/playerAudioMath";
import { SkidMarks, skidCarOf, type SkidCar } from "./vehicles/skidMarks";
import { LandingDust } from "./player/landingDust";
import { TireSmoke } from "./vehicles/tireSmoke";
import { WheelTrails } from "./systems/wheelTrails";
import { Speedometer } from "./ui/speedometer";
import { SkyTraffic } from "./systems/skyTraffic";
import { Weather } from "./systems/weather";
import { loadBroadwaySigns } from "./world/broadwaySigns";
import { loadBroadwayStreet } from "./world/broadwayStreet";
import { loadStripYards } from "./world/stripYards";
import { loadLamps } from "./world/lamps";
import { loadShopLotCars } from "./world/shopLotCars";
import { loadFloodlights } from "./world/floodlights";
import { loadSiteProps } from "./world/siteProps";
import { loadStreetProps } from "./world/streetProps";
import { loadCylinderInPrism } from "./world/cylinderInPrism";
import { loadAlumniBronze } from "./world/alumniBronze";
import { loadAscensionStatue } from "./world/ascensionStatue";
import { loadButtrickStatue } from "./world/buttrickStatue";
import { loadCentennialPark } from "./world/centennialPark";
import { loadWater } from "./world/lakeWater";
import { loadParking } from "./world/parkingData";
import { loadLotCars, loadParkedCars } from "./world/parkedCars";
import { loadConditionOfMan } from "./world/conditionOfManStatue";
import { loadIngramStatue } from "./world/ingramStatue";
import { loadChristmasTree } from "./world/christmasTree";
import { Rides } from "./systems/rides";
import { adminSpawn, type SpawnId, type SpawnTargets } from "./systems/adminSpawn";
import { ModeSwitch } from "./systems/modeSwitch";
import { Traffic } from "./systems/traffic";
import { Net } from "./systems/net";
import { Chat } from "./ui/chat";
import { fetchStatus, npcScale } from "./net/lobby";
import { buildRoadNet, type Road } from "./props/roadMath";
import { greekWalkTest } from "./props/greekRow";
import { roadTest, pavedTop } from "./props/roadSurface";
import { NO_WALKS, outlines, walkTest, type Walks } from "./world/walkShapes";
import { planJunctions, walkFor } from "./props/junctions";
import type { RoadsJson } from "../shared/roads";
import { Signals } from "./world/signals";
import { RoadSigns } from "./world/roadSigns";
import { planRoadSigns } from "./props/roadSigns";
import { layoutSignals } from "./props/signalLayout";
import { Drone } from "./systems/drone";
import { BITE_HIT, tidyName } from "./net/protocol";
import { rememberGuestName } from "./core/guestName";
import { SquirrelActions } from "./player/squirrelActions";
import { loadGoldenSquirrels } from "./systems/goldenSquirrels";
import { Helicopter } from "./systems/helicopter";
import { roofHeliPad, zepposHeliPad } from "./props/heliPad";
import { fsaeParkSpot } from "./props/fsaePark";
import { rampedHeight } from "./vehicles/ramps";
import { buildRamps } from "./world/rampMesh";
import { DebugOverlay } from "./ui/debugOverlay";
import { fetchSpecs, loadBuildingChunks } from "./world/buildings";
import { terrainSurfaceAt } from "./world/buildingFacadeGrade";
import { peabodyPedestrianFloor } from "./world/peabodyBridgeLayout";
import { buildPeabodyBridge } from "./world/peabodyBridge";
import { isDeckWay, onLevel, openAir, roadDeck } from "../shared/roadBridges";
import { buildRailYard } from "./world/railYard";
import { buildRoadBridges, type RoadLine } from "./world/roadBridges";
import { loadPathChunks } from "./world/paths";
import { campusLookup, SURFACE_NAMES } from "./world/surfaces";
import { loadTerrain } from "./world/terrain";
import { type City, loadSkyline } from "./world/skyline";
import { cityChunks } from "./world/cityGround";
import { configuredHoles, holeAwareHeight } from "./world/terrainHoles";
import { ChunkManager, updateChunkCollisions } from "./world/chunkManager";
import { loadTrees } from "./world/trees";
import { loadGrass } from "./world/grass";
import { loadAmbientLife } from "./systems/ambientLife";
import { FeedSquirrel } from "./systems/feedSquirrel";
import { Basketball } from "./systems/basketball";
import { HoopBoard } from "./systems/hoopBoard";
import { TrackDash, dashSpot } from "./systems/trackDash";
import { DASHES, type DashRecords } from "./net/dashBoard";
import { addDashScreen } from "./world/dashScreen";
import { ShotMeter } from "./ui/shotMeter";
import { BasketballHoops } from "./world/basketballHoops";
import { buildingBase } from "./world/buildingBase";
import { Furniture } from "./systems/furniture";
import { sameSeat, type FurnitureSeat } from "./props/furnitureSeats";
import { LectureHall } from "./systems/lectureHall";
import { LiveClass } from "./systems/liveClass";
import { LECTURES } from "../shared/lectures";
import { CampusAudio } from "./systems/campusAudio";
import { CampusEvents } from "./systems/campusEvents";
import { Footing, StepAside } from "./world/footing";
import { FootingFeed } from "./systems/footingFeed";
import { Dogs } from "./systems/dogs";
import { Overheard } from "./systems/overheard";
import type { Mood } from "./npc/overheard";
import { readSocial, REGULAR_NAMES } from "./npc/regulars";
import { Laptops } from "./systems/laptops";
import { Crowd } from "./systems/crowd";
import { Caption } from "./ui/caption";
import { portrait } from "./player/portrait";
import { fetchDigest } from "./net/news";
import { MyNpc } from "./systems/myNpc";
import { Chancellor } from "./systems/chancellor";
import { MrC } from "./systems/mrC";
import { disguiseLabel, type Disguise } from "./player/disguise";
import { Professors } from "./systems/professors";
import { buildGraph } from "./props/sidewalkGraph";
import { Barks } from "./npc/barks";
import { Cafe } from "./systems/cafe";
import { chooseSpot, usableSpot } from "./core/resume";
import { funSettings, loadSave, writeSave } from "./core/save";
import { crashedLastTime, resetGraphics } from "./core/crashGuard";
import { Account } from "./core/account";
import { Hud } from "./ui/hud";
import type { HintCtx } from "./ui/hintMath";
import { mixLevel } from "./core/mixer";
import { Crosshair } from "./ui/crosshair";
import { SwingTip } from "./systems/swingTip";
import { Wallet } from "./systems/wallet";
import { FoodEffects } from "./systems/foodEffects";
import { isTouchDevice, safeRequestPointerLock, TouchControls } from "./ui/touch";
import { Menus, type MenuHost } from "./ui/menus";
import { Backdrop } from "./ui/backdrop";
import { Waypoints } from "./systems/waypoint";
import { WaypointBeacon } from "./systems/waypointBeacon";
import { Route } from "./systems/route";
import { MapPoser } from "./systems/mapPose";
import { MinimapZoom } from "./systems/minimapZoom";
import { WaypointHud } from "./ui/waypointHud";
import { MapData, type DistrictMap, type QuestMark } from "./ui/mapView";
import { productionGame } from "../shared/production";
import { PlayAnalytics } from "./systems/playAnalytics";
import { distToFootprint, LandmarkDiscovery } from "./systems/landmarks";
import { houseWomen } from "./props/campusPlaces";
import { StatsTracker } from "./systems/stats";
import { ResumePoint } from "./systems/resumePoint";
import { ClubShow } from "./systems/clubRoom";
import { LUCKY_VENUE } from "./systems/luckyShow";
import { BullGame } from "./systems/bullGame";
import { RoomPeople } from "./systems/roomPeople";
import { StandCrowd } from "./systems/standCrowd";
import { TimeOfDay } from "./systems/timeOfDay";
import { loadRealPeople } from "./player/realBody";
import { loadPersonTextures } from "./world/personLook";

const canvas = document.getElementById("game") as HTMLCanvasElement;
const mobile = isTouchDevice();
const save = loadSave();
const hyper = graphicsStyle(resolveTier(save.settings.quality), save.settings.style) === "hyper";
const game = new Game(canvas, mobile, hyper);
const { scene } = game;
scene.metadata = { hyper };
const hyperState = hyper ? installHyper(neutralArrays(scene)) : null; // before anything builds a material
if (hyper) { // the realistic bodies, before the first person is built; without them people keep their old shape
  await loadRealPeople().catch((e: unknown) => console.warn("no realistic bodies:", e));
  void loadPersonTextures(scene).catch((e: unknown) => console.warn("people without textures:", e));
}

// Placeholder world until terrain chunks land (P1-2): flat ground, sky color, light.
scene.clearColor = new Color4(0.55, 0.75, 0.95, 1);

const ground = MeshBuilder.CreateGround("ground", { width: 2000, height: 2000 }, scene);
const mat = new StandardMaterial("grass", scene);
mat.diffuseColor = new Color3(0.3, 0.5, 0.25);
ground.material = mat;
ground.checkCollisions = true;

let meteor: MeteorSandbox | undefined;
let streamer: ChunkManager | null = null; // set once terrain is loaded
const input = new Input(canvas);
input.setEnabled(false);
// The local review link starts in the court facing the Great Room passage.
const query = new URLSearchParams(location.search);
function lawnStart(): { x: number; z: number; yaw: number } {
  const { anchors, jitter } = CONFIG.startSpots, [ax, az] = anchors[Math.floor(Math.random() * anchors.length)]!;
  return { x: ax + (Math.random() * 2 - 1) * jitter, z: az + (Math.random() * 2 - 1) * jitter, yaw: PLAYER_SPAWN.yaw };
}
const arrival = import.meta.env.DEV && query.get("start") === "rothschild"
  ? CONFIG.rothschildInterior.courtStart : lawnStart();
const resumeOn = !(import.meta.env.DEV && query.get("start")); // a review link starts where it says
const walker = new Walker(scene, input, { x: arrival.x, y: 0, z: arrival.z });
// Publish moving seats before the walker poses and the network samples the player.
const tours = game.add(new PartyTours(scene, walker, input, game.events, (x, z) => terrainSurfaceAt(groundAt, x, z),
  (id) => net.tourOccupied(id)));
game.add(walker);
walker.enabled = false;
game.add(new DebugOverlay(game, input, {
  chunks: () => streamer?.loadedCount ?? 0,
  streaming: () => streamer,
  physics: () => ({ ms: walker.physicsMs, steps: walker.physicsSteps }),
  position: () => ({ x: walker.body.position.x, y: walker.body.position.y - CONFIG.student.height / 2, z: walker.body.position.z }),
}));
if (import.meta.env.DEV) Object.assign(window, {
  game, walker, groundAt: (x: number, z: number) => groundAt(x, z),
  streamerStats: (reset = false) => {
    if (!streamer) return null;
    if (reset) streamer.resetStats();
    return { ready: streamer.areaReady, loaded: streamer.loadedCount, maxOpMs: streamer.maxOpMs, maxFrameMs: streamer.maxFrameMs, layerMs: streamer.layerMs };
  },
});
for (const face of ["400 1em Barlow", "700 1em Barlow", "900 1em Barlow"]) void document.fonts.load(face); // canvas text (name tags, speech) cannot wait for CSS to ask
const production = productionGame(import.meta.env.PROD, import.meta.env.GAME_DEPLOYMENT,
  location.origin, import.meta.env.VITE_PRODUCTION_ORIGIN) && !query.has("mp");
if (production) void import("@vercel/analytics").then(({ inject }) => inject()); // page views on Vercel; nothing in dev, and loaded after the game starts
if (production) void import("@vercel/speed-insights").then(({ injectSpeedInsights }) => injectSpeedInsights()); // load and input timings, same gate
const graphicsReset = mobile && crashedLastTime() && resetGraphics(save.settings); // a phone that crashed on heavier settings would crash on every visit
const guestName = rememberGuestName();
const account = new Account();
void account.start(); // guests carry on; a saved session is restored in the background
// All players join the shared lobby. ?mp can point the game to a local relay.
const netUrl = query.get("mp") ?? CONFIG.net.url;
let multiplayerRoom: string = CONFIG.net.lobby;
const net = game.add(new Net(scene, walker, { url: netUrl, production, name: guestName, look: save.look, mobile }));
net.tourSeat = tours.seat;
let snowballs: Snowballs | undefined;
let basketball: Basketball | undefined;
let discGolf: DiscGolf | undefined;
const frisbees: FrisbeeCatch[] = []; // one a lawn
const frisbeeOn = (): boolean => frisbees.some((f) => f.playing);
const snowOnGround = (): boolean => weather.groundSnowCover >= CONFIG.snow.pickupSnowMin;
walker.snowPickupLook = () => net.online && snowOnGround() && !walker.indoors && !walker.riding && !walker.squirrel;
walker.meteorAiming = () => meteor?.aiming ?? false;
const baseCrowdScale = (): number => tierSettings(resolveTier(save.settings.quality)).crowdMul;
let crowdScale = 1, setCrowdScale: ((scale: number) => void) | null = null;
net.onChange = (others, on) => { // each player who joins takes some of your crowd away
  crowdScale = on ? npcScale(others.length, CONFIG.net.npcBase, CONFIG.net.npcStep, CONFIG.net.npcMin) : 1;
  setCrowdScale?.(crowdScale * baseCrowdScale());
  walker.noFly = on;
  if (!walker.canFly) walker.flying = false;
  weather.synced = on; // and the same weather
  if (on) applySky();
  else { time.offset = 0; weather.setWeather(null); snowballs?.clear(); } // an admin's time goes with them: back to real time
};
let sky: { offset: number; weather: WeatherKind | null } = { offset: 0, weather: null }; // what the room's admins set
const applySky = (): void => { time.offset = sky.offset; weather.setWeather(sky.weather); };
net.onSky = (offset, kind) => { sky = { offset, weather: kind }; applySky(); };
let dismountOnHit: (() => void) | undefined;
net.onHit = (yaw, move, from) => {
  if (walker.shielded()) return; // no ouch for a hit that cannot land
  if (move === BITE_HIT) { // a squirrel got our ankle: a startled hop, no knockdown
    walker.startle();
    game.events.emit("bop", { slap: true });
    game.events.emit("toast", { title: "Ouch!", body: `${from} bit your ankle.` });
    return;
  }
  if (isMountedHit(move) && walker.enabled && walker.ridingTwoWheeler) dismountOnHit?.();
  if (walker.hit(yaw, move)) game.events.emit("bop", { slap: isSlapHit(move) });
};
net.onQuota = () => game.events.emit("toast", { title: "Multiplayer quota reached", body: "Solo play is available until the quota resets at midnight UTC." });
// AmbientAudio is registered after `time` below so it can swap daytime birds for night owls.
let drone: Drone | null = null; // built later during loading
let lawnGames: LawnGames | null = null; // volleyball and the rest, built with the crowd
let spikeball: Spikeball | null = null; // at its rings, built with the crowd
let beerPong: BeerPong | null = null; // at the fraternity houses' tables, built with the crowd
let myNpc: MyNpc | null = null; // the signed in player's own NPC, built with the crowd
const specials: Array<{ name: string; npc: { position: { x: number; z: number } | null } }> = []; // spawned Chancellor and Mr. C, shown as map dots
const withSpecials = () => [...net.positions, ...specials.flatMap((s, i) => s.npc.position ? [{ id: -(i + 1), name: s.name, x: s.npc.position.x, z: s.npc.position.z }] : [])];
let allBuildings: readonly { id?: string; name?: string; footprint: readonly (readonly [number, number])[] }[] = [];
const mapPose = game.add(new MapPoser(() => ({ x: walker.body.position.x, z: walker.body.position.z, heliYaw: walker.heliYaw, rideYaw: walker.motion.riding ? walker.pose.yaw : null, avatarYaw: walker.netState.yaw, camYaw: (() => { const f = walker.camera.getForwardRay(1).direction; return cameraYaw(f.x, f.z); })() }))); // where we are and which way we FACE (not the camera yaw), for the maps
const helicopter = game.add(new Helicopter(scene, game.events, input, walker, (x, z) => groundAt(x, z), save.settings.volume * mixLevel(save.settings.mix, "helicopters")));
helicopter.attach(net);
let cafe: Cafe | undefined;
const hintCtx = (): HintCtx => ({ inHand: cafe?.inHand,
  broadwaySeat: walker.sitting && downtown(walker.body.position.x) ? (walker.sitting.ride ? "bull" : walker.sitting.tour ? "tour" : "chair") : undefined,
  snowballs: net.online ? (snowballs?.holdingSnowball ? "held" : snowOnGround() ? "pickup" : undefined) : undefined, squirrel: !!walker.squirrel, kart: walker.kart !== null, indoors: walker.indoors, ride: walker.netState.ride, seated: walker.seated, heli: helicopter?.seat ?? "none", drone: drone?.active ?? false, flying: walker.flying, ball: basketball?.ballAt, disc: discGolf?.playing || frisbeeOn(), lawn: lawnGames?.state, spike: spikeball?.playing, pong: beerPong?.playing, fun: funSettings(save), swingMode: walker.swingMode,
});
const hud = game.add(new Hud(game.events, { settings: save.settings, pose: () => mapPose.pose, weather: () => weather.kind, online: () => (net.online ? net.others.length + 1 : null), notice: () => net.notice, zoom: () => walker.spy, hintCtx }));
hud.minimap.others = withSpecials;
let fading = false, dozing = false; // dozing: passed out, see passOut
/** Our own line: our avatar mouths it and peeps it. */
const speakSelf = (text: string): void => {
  walker.avatarView.face.talk(text);
  game.events.emit("speech", { text, x: walker.body.position.x, y: walker.body.position.y, z: walker.body.position.z, seed: 0 });
};
const chat = mobile ? null : new Chat({ send: (t) => { if (!net.online) return false; speakSelf(t); void account.token().then((token) => net.say(t, token)); return true; }, setGameInput: (on) => input.setEnabled(on), name: () => net.name, menuOpen: () => fading || dozing || document.querySelector<HTMLElement>(".u-screen")?.hidden === false,
  pointer: { release: () => { if (document.pointerLockElement) document.exitPointerLock(); }, capture: () => { if (!document.pointerLockElement) safeRequestPointerLock(canvas); } } }); // a refused lock just waits for the next click
if (chat) {
  net.onChat = (name, text, from) => {
    chat.push(name, text);
    if (from) game.events.emit("speech", { text, x: from.x, y: from.y, z: from.z, seed: from.id });
  };
  net.onJoin = (name) => chat.joined(name);
  net.onUnsent = () => chat.notSent();
}
let adminDisguise: Disguise = null;
const setAdminDisguise = (d: Disguise): void => {
  adminDisguise = d;
  walker.setDisguise(d, save.look);
  if (net.online) void account.token().then((token) => net.setDisguise(d, token));
  game.events.emit("toast", { title: "Disguise", body: d ? `Posing as ${disguiseLabel(d)}` : "Back to your own look" });
};
if (import.meta.env.DEV) Object.assign(window, { setDisguise: setAdminDisguise });
game.events.on("accountChanged", ({ name }) => {
  net.setName(name ?? guestName);
  walker.admin = account.admin;
  if (!walker.canFly) walker.flying = false;
  if (!account.admin && adminDisguise) setAdminDisguise(null);
});
game.events.on("fade", ({ on }) => {
  fading = on;
  if (on) chat?.close();
  gateInput();
});
const gateInput = (): void => { if (played) input.setEnabled(!fading && !dozing && document.querySelector<HTMLElement>(".u-screen")?.hidden === true); };
game.events.on("screenChanged", ({ screen }) => {
  if (screen !== "none") chat?.close(); // a menu and the chat box are never open together
  if (played) input.setEnabled(!fading && !dozing && screen === "none"); // no walking around behind a menu; the world itself keeps running for the panels that do not pause
});
if (!mobile) {
  game.add(new EmoteWheel(
    () => input.active && walker.canSit && walker.kart === null && !basketball?.playing && !discGolf?.playing && !frisbeeOn() && document.querySelector<HTMLElement>(".u-screen")?.hidden === true,
    (emote) => walker.playEmote(emote),
  ));
}
const touch = new TouchControls(input, () => ({ ...hintCtx(), aiming: meteor?.aiming ?? false }));
if (mobile) game.add({ update: () => touch.refresh() });
game.add(new Crosshair(() => walker.webAim, () => walker.webMarkers, () => meteor?.aiming ?? false, () => (basketball?.playing || discGolf?.playing || frisbeeOn()) ?? false));
if (!mobile) game.add(new SwingTip(save, () => walker.swingMode)); // first-time note about the swing and zip markers
game.add({ update: () => { // shortcut: not on foot up on a roof, where walls are close; depth precision there needs a different fix
  const c = walker.camera, inAir = !walker.indoors && (!!drone?.active || helicopter.seat !== "none" || (walker.flying && !walker.inFirstPerson));
  c.minZ = nearPlane(inAir, c.position.y - groundAt(c.position.x, c.position.z));
} });
const buildingAccess = game.add(new BuildingAccess(scene, input, walker, game.events, () =>
  net.roomSettled && (walker.indoors || (streamer?.areaReady ?? true)),
));
if (import.meta.env.DEV) Object.assign(window, { buildingAccess }); // interior screenshots enter through it
const stillPlease = window.matchMedia("(prefers-reduced-motion: reduce)");
const clubShow = game.add(new ClubShow(scene, { events: game.events, input, walker }, save.settings.volume * mixLevel(save.settings.mix, "crowd"), [LUCKY_VENUE], { building: () => buildingAccess.currentBuilding, calm: () => walker.reduceMotion || stillPlease.matches })); // the club downtown
if (import.meta.env.DEV) Object.assign(window, { clubShow });
const shuttle = game.add(new Shuttle(input, walker, game.events, (x, z) => groundAt(x, z), () => streamer?.areaReady ?? true)); // before Rides, which reads E too
const wagon = game.add(new Shuttle(input, walker, game.events, (x, z) => groundAt(x, z), () => streamer?.areaReady ?? true, WAGONS)); // Broadway to the demolition lot
if (import.meta.env.DEV) Object.assign(window, { shuttle, wagon });
let unstick: Unstick | undefined; // needs the terrain and buildings
let walkOnFoot: (() => void) | undefined; // out of any ride, drone or squirrel; set once the hotbar exists
let spawnTargets: SpawnTargets | undefined; // set once the traffic and rides exist
let groundAt: (x: number, z: number) => number = () => 0; // swapped for the terrain once it loads
let mapInfo: ReturnType<MenuHost["map"]> = null, districts: readonly DistrictMap[] = [];
/** Open ground near a place, in whichever district it lies, not only the one the player is in. */
const openGround = (x: number, z: number): { x: number; z: number } | null => { const m = districts.find((q) => q.far === downtown(x)); return m?.data.landing(x, z, (px, pz) => chunkAvailable(m.open, px, pz)) ?? null; };
const waypoints = game.add(new Waypoints(game.events, () => walker.body.position, () => !walker.indoors)); // one waypoint, placed from the map
hud.minimap.waypoint = () => waypoints.current;
const route = game.add(new Route(game.events, () => walker.body.position, () => !walker.indoors)); // the golden GPS line to the waypoint
hud.minimap.route = () => route.current;
if (import.meta.env.DEV) Object.assign(window, { waypoints, route }); // screenshot scripts read the waypoint
if (!mobile) game.add(new MinimapZoom(input, hud.minimap)); // = and - zoom the minimap
game.add(new WaypointBeacon(scene, waypoints, (x, z) => groundAt(x, z), () => !walker.indoors));
game.add(new WaypointHud(scene, waypoints, (x, z) => groundAt(x, z), () => walker.body.position, () => !walker.indoors, game.events));
const backdrop = new Backdrop();
let startupComplete = false;
let warmReady: (() => boolean) | null = null;
// Do not waste frames rendering behind the opaque title video until startup chunks and grass finish streaming;
// once ready, warmUp renders briefly to compile shaders, then stops again while on the title screen.
game.preparing = () => !startupComplete && !(warmReady?.() ?? false);
game.covered = () => backdrop.active && (startupComplete || game.preparing());
const parkPlayer = (): void => { // behind the title menu the player stands still
  input.setEnabled(false);
  walker.enabled = false;
  walker.hideAvatar();
};
let played = false;
const menus: Menus = game.add(new Menus(game.events, save, canvas, {
  backdrop: (on) => {
    if (on) {
      if (played) void resume.flush();
      if (played && !net.online) time.offset = 0; // a solo admin's time ends when they go back to the title (the menus first call this before the clock exists)
      if (played && adminDisguise) setAdminDisguise(null); // disguise clears when returning to title
      backdrop.show();
      if (startupComplete) parkPlayer();
    } else {
      if (!played) resumeVisit();
      if (!played && graphicsReset) game.events.emit("toast", { title: "Graphics turned down", body: "The game crashed last time. You can change this in settings." });
      played = true;
      backdrop.hide();
      walker.enabled = true; // the first live frame puts the camera and avatar back
      input.setEnabled(true);
    }
  },
  front: (on) => {
    if (on && backdrop.active) {
      backdrop.hide();
      if (!played) walker.placeAt(arrival.x, groundAt(arrival.x, arrival.z), arrival.z, arrival.yaw); // later visits dress you where you left off
    }
    walker.showFront(on);
  },
  look: (l) => { walker.setLook(l); net.setLook(l); syncNpc(); },
  preview: (kind) => {
    const face = walker.avatarView.face;
    if (kind === "smile") face.express("happy", 1, CONFIG.avatar.face.previewSec);
    else {
      face.talk(CONFIG.avatar.face.previewLine);
      game.events.emit("speech", { text: CONFIG.avatar.face.previewLine, x: walker.body.position.x, y: walker.body.position.y, z: walker.body.position.z, seed: 0 }); // the peeps, here only
    }
  },
  account,
  guestName,
  hyper,
  multiplayer: {
    state: () => net.lobbyState,
    count: async () => {
      const status = await fetchStatus(netUrl, multiplayerRoom);
      return status && status !== "quota" ? status.online : null;
    },
    join: () => net.join(multiplayerRoom),
    leave: () => { analytics?.finish(); net.leave(); },
  },
  orbit: (turn, tip, zoom, panX, panY) => walker.orbitFront(turn, tip, zoom, panX, panY),
  frame: (x, y, h) => walker.frameFront(x, y, h),
  squirrel: (build) => {
    walker.setSquirrel(build);
    game.events.emit("modeChanged", { mode: build === null ? "student" : "squirrel" });
  },
  map: () => mapInfo && { ...mapInfo, hasShuttle: districts.length > 1 },
  progress: () => discovery.progress(),
  syncState: () => stats.state,
  get disguise() { // admins can pose as the Chancellor or Mr. C (the relay verifies the token online)
    if (!account.admin) return undefined;
    return { current: () => adminDisguise, set: (d: Disguise) => setAdminDisguise(d) };
  },
  get sky() { // admins set the room's sky from the settings; offline it just sets yours
    if (!account.admin) return undefined;
    const push = (offset: number, kind: WeatherKind | null): void => { void account.token().then((token) => net.setSky(offset, kind, token)); };
    return {
      hour: () => time.hour,
      weather: () => weather.forcedKind,
      setHour: (h: number) => { if (net.online) push((h - time.realHour + 24) % 24, sky.weather); else time.set(h); },
      setWeather: (k: WeatherKind | null) => { if (net.online) push(sky.offset, k); else weather.setWeather(k); },
    };
  },
  get admin() { return account.admin; },
  get spawn() { // admins spawn vehicles from the settings
    const t = spawnTargets;
    if (!account.admin || !t) return undefined;
    return (id: SpawnId) => {
      const ok = walker.enabled && !walker.indoors && !walker.onFootOnly && adminSpawn(id, walker.pose, t);
      game.events.emit("toast", { title: "Spawn", body: ok ? "It is in front of you. Press E to get in." : "Not now: get outside, on foot or on a ride, and make sure it is not in use." });
    };
  },
  get teleport() {
    if (walker.onFootOnly) return undefined; // no jumping around mid tag
    return import.meta.env.DEV || account.admin ? (x: number, z: number) => {
      buildingAccess?.leave();
      unstick?.land(x, z, walker.pose.yaw);
    } : undefined;
  },
  get travel() {
    if (walker.onFootOnly || race.running || (helicopter?.seat ?? "none") !== "none" || !unstick) return undefined;
    return (to: { x: number; z: number; yaw: number }) => {
      buildingAccess?.leave();
      walkOnFoot?.();
      unstick?.land(to.x, to.z, to.yaw);
    };
  },
  pose: () => mapPose.pose,
  others: withSpecials,
  race: { view: () => race.view, route: () => raceRoute.current, refresh: () => { race.refresh(); hoopBoard.refresh(); }, hoops: () => hoopBoard, me: () => (net.online ? net.name : null) },
  quest: () => questMark(),
  kicks: { board: () => fieldGoal.board, top: () => fieldGoal.top, refresh: () => net.askKicks(), me: () => (net.online ? net.name : "You") },
  discs: { board: () => discGolf?.board ?? [], top: () => discGolf?.top ?? null, refresh: () => net.askDiscs() },
  me: () => (net.online ? net.name : null),
  meId: () => net.id,
  npcRoutes: () => (myNpc ? { stand: (b) => myNpc!.standAt(b), route: (a, b) => myNpc!.routeBetween(a, b) } : null),
  waypoint: {
    get: () => waypoints?.current ?? null,
    set: (w) => waypoints?.set(w),
    clear: () => waypoints?.clear(),
    route: () => route?.current ?? null,
    entrance: (id, from) => { // the outside door of this building nearest to the player, if its chunk is loaded
      let best: { x: number; z: number; nx: number; nz: number } | null = null, bd = Infinity;
      for (const d of buildingAccess?.doors ?? []) { const dist = Math.hypot(d.x - from.x, d.z - from.z); if (d.building === id && dist < bd) { bd = dist; best = d; } }
      return best;
    },
  },
}));
/** Inside K1 Speed. The hall floats over the campus, so what stands below it does not count as near. */
function kartHall(): boolean { return walker.indoors && buildingAccess.currentBuilding === CONFIG.kartRace.buildingId; }
// Go-karting. The race system reads E, 1 and 2 at the desk, so it comes before Talk, Furniture and ModeSwitch.
const kartRace = game.add(new KartRace(scene, game.events, input, walker, net, {
  inside: kartHall,
  playing: () => menus.playing,
}));
buildingAccess.kartBoards = { live: kartRace.paint, top: kartRace.paintTop };
if (import.meta.env.DEV) Object.assign(window, { kartRace });
// The daily race: its own green path along the walkways, separate from the player's waypoint, and a ring at the start then the finish.
const raceBus = new EventBus();
const raceRoute = game.add(new Route(raceBus, () => walker.body.position, () => !walker.indoors));
const race = game.add(new DailyRace(game.events, input, {
  buildings: () => raceSpots(allBuildings),
  spot: (x, z) => openGround(x, z),
  pos: () => walker.body.position,
  allowed: () => walker.enabled && (!walker.riding || walker.ridingTwoWheeler) && !walker.squirrel && !walker.flying && !walker.seated && !walker.netState.glide && !walker.netState.web && (helicopter?.seat ?? "none") === "none",
  online: () => net.online,
  me: () => net.name,
  tagging: () => walker.onFootOnly,
  talking: () => walker.talkingTo !== null,
  guide: (goal) => raceBus.emit("waypointChanged", { waypoint: goal }),
  warp: (to) => { buildingAccess?.leave(); unstick?.land(to.x, to.z, walker.pose.yaw); },
  ask: (route) => net.askRace(route),
  post: (route, sec) => { void account.token().then((token) => net.postRace(route, sec, token)); },
  record: (text) => chat?.system(text),
}, save));
const hoopBoard = new HoopBoard(game.events, { me: () => (net.online ? net.name : null), ask: () => net.askHoops(), post: (points) => { void account.token().then((token) => net.postHoops(points, token)); }, record: (text) => chat?.system(text) }, save);
net.onHoopBoard = (board, top, record) => hoopBoard.receive(board, top, record);
game.add(new ShotMeter(scene, () => basketball?.shotView ?? null));
net.onRaceBoard = (route, board, record) => race.receive(route, board, record);
hud.minimap.race = () => ({ view: race.view, route: raceRoute.current });
const raceRing = (get: () => RacePlace | null | undefined, style: typeof CONFIG.race.ring | typeof CONFIG.race.beam) =>
  game.add(new WaypointBeacon(scene, { get current() { return get() ?? null; } }, (x, z) => groundAt(x, z), () => !walker.indoors, style));
for (let i = 0; i < RACE_COUNT; i++) raceRing(() => (race.running ? null : race.view?.races[i]?.from), CONFIG.race.ring); // the starts, until one is run
raceRing(() => race.view?.active?.to, CONFIG.race.ring);
raceRing(() => race.view?.active?.to, CONFIG.race.beam);
// Field goals at FirstBank Stadium: a gold halo in front of each end's posts.
const sportAudio = new SportAudio(game.events, save.settings.volume, save.settings.mix);
game.events.on("fieldGoal", (e) => sportAudio.fieldGoal(e));
game.events.on("basketballHit", (e) => sportAudio.basketball(e));
game.events.on("discGolf", (e) => sportAudio.discGolf(e));
game.events.on("pong", (e) => sportAudio.pong(e));
game.events.on("sport", (e) => net.tellSport(e));
/** On foot outdoors with nothing else going on. */
const onFoot = (): boolean => walker.enabled && !walker.riding && !walker.squirrel && !walker.flying && !walker.seated && !walker.sitting && !walker.down && !walker.indoors && !walker.onFootOnly && !race.running && (helicopter?.seat ?? "none") === "none";
let dashScreen: ((records: DashRecords) => void) | null = null; // the jumbotron, once the terrain is in
const foodEffects = game.add(new FoodEffects(game.events, walker, () => race.running || dash.running));
const dash: TrackDash = game.add(new TrackDash(game.events, input, walker, {
  allowed: onFoot,
  talking: () => walker.talkingTo !== null,
  me: () => (net.online ? net.name : null),
  ask: () => net.askDash(),
  start: (dist) => net.startDash(dist),
  post: (dist, sec) => { void account.token().then((token) => net.postDash(dist, sec, token)); },
  record: (text) => chat?.system(text),
  warp: (to) => { unstick?.land(to.x, to.z, walker.pose.yaw); },
  show: (records) => dashScreen?.(records),
}, save));
net.onDashBoard = (board, record) => dash.receive(board, record);
for (const d of DASHES) {
  const at = dashSpot(d);
  game.add(new WaypointBeacon(scene, { get current() { const p = walker.pose; return !dash.running && Math.hypot(p.x - at.x, p.z - at.z) < CONFIG.dash.showM ? { ...at, name: null } : null; } }, (x, z) => net.floorAt(x, z), () => !walker.indoors, CONFIG.dash.ring));
}
const freeToPlay = (): boolean => onFoot() && !dash.running;
// Quests: their own path and beam, separate from the player's waypoint and the race. The system itself starts with the world.
let quests: QuestSystem | null = null;
const questBus = new EventBus();
const questRoute = game.add(new Route(questBus, () => walker.body.position, () => !walker.indoors));
const questMark = (): QuestMark => ({ target: quests?.target ?? null, route: quests?.target ? questRoute.current : null });
hud.minimap.quest = questMark;
for (const part of ["ring", "beam"] as const) game.add(new WaypointBeacon(scene, { get current() { return quests?.[part] ?? null; } }, (x, z) => net.floorAt(x, z), () => !walker.indoors, CONFIG.quest[part]));
/** Whether each of the newer sports is being played: each adds its own below. */
const sportGames: (() => boolean)[] = [];
const sportPlaying = (): boolean => sportGames.some((on) => on());
/** A game with its own goal is on, so the quest keeps quiet. */
const inGame = (): boolean => race.running || walker.kart !== null || dash.running || walker.onFootOnly || fieldGoal.playing || (discGolf?.playing ?? false) || (basketball?.playing ?? false) || sportPlaying();
const fieldGoal = game.add(new FieldGoal(scene, game.events, input, walker, {
  allowed: freeToPlay,
  talking: () => walker.talkingTo !== null,
  upright: () => mobile && innerHeight > innerWidth,
  floorAt: (x, z) => net.floorAt(x, z),
  me: () => (net.online ? net.name : null),
  post: (kick) => { void account.token().then((token) => net.postKick(kick, token)); },
  begin: () => net.askKicks(true),
}, save));
walker.shielded = () => walker.kart !== null || sportPlaying() || dash.running || fieldGoal.playing || (basketball?.playing ?? false) || (discGolf?.playing ?? false) || lawnGames?.state === "playing";
net.onKickBoard = (board, top) => fieldGoal.receive(board, top);
for (const end of ENDS) game.add(new WaypointBeacon(scene, { get current() { const at = fieldGoal.halo(end); return at && { ...at, name: null }; } }, () => turfY(end), () => !walker.indoors, CONFIG.fieldGoal.halo));
/** The ring to walk into for a sport. A sport hides its own with `hidden` while it is on. */
const sportRing = (spot: { x: number; z: number; ring: ConstructorParameters<typeof WaypointBeacon>[4] }, hidden: () => boolean = () => false): void => {
  game.add(new WaypointBeacon(scene, { get current() { const p = walker.pose; return !hidden() && Math.hypot(p.x - spot.x, p.z - spot.z) < CONFIG.sportSpots.showM ? { x: spot.x, z: spot.z, name: null } : null; } }, (x, z) => net.floorAt(x, z), () => !walker.indoors, spot.ring));
};
// Volleyball
for (const { x, z } of VOLLEY_RINGS) sportRing({ x, z, ring: CONFIG.sportSpots.volleyball.ring }, () => lawnGames?.state === "playing");
// Frisbee catch
for (const lawn of CONFIG.frisbeeCatch.lawns) sportRing({ ...ringOf(lawn), ...CONFIG.sportSpots.frisbee }, frisbeeOn);
sportGames.push(frisbeeOn);
// Spikeball
for (const at of CONFIG.sportSpots.spikeball.spots) sportRing({ ...at, ring: CONFIG.sportSpots.spikeball.ring }, () => spikeball?.playing ?? false);
sportGames.push(() => spikeball?.playing ?? false);
// Beer pong
for (const t of PONG_TABLES) sportRing({ ...pongPlace(t), ring: CONFIG.beerPong.ring }, () => beerPong?.playing ?? false);
sportGames.push(() => beerPong?.playing ?? false);
const tipsy = game.add(new Tipsy(walker));
/** Whether someone is in a seat, set once the people are there. */
let seatOccupied: (x: number, y: number, z: number) => boolean = () => false;
const eyelids = new Eyelids();
let calmFall = false, fallSide = 1, stepBack = 0; // side: 1 to our left. stepBack: of the camera, from over the shoulder at the table
/** The campus tradition after a big win: pass out at the table and wake up in a booth at Cook Out, or at its front door while it has no interior (shared/cookOutArrival.ts). */
const passOut = game.add(new PassOut({
  show: (shut, fall, back) => {
    const B = CONFIG.beerPong.passOut;
    eyelids.show(shut, calmFall);
    walker.fall = { body: fallSide * fall * B.bodyRad, roll: calmFall ? 0 : fallSide * fall * B.camRad };
    stepBack = back;
  },
  doze: (on) => {
    dozing = on;
    if (on) chat?.close();
    else walker.shot = null;
    gateInput();
  },
  go: () => {
    const { outside: at, seats: [first] } = COOK_OUT;
    beerPong?.leave();
    walker.shot = null;
    tipsy.set(1);
    walkOnFoot?.();
    buildingAccess.sendTo({ building: COOK_OUT.building, inside: first!.stand }, () => unstick?.land(at.x, at.z, at.yaw));
  },
  moving: () => buildingAccess.moving,
  settle: () => {
    if (walker.sitting) return true;
    if (!walker.canSit) return false; // not on the ground yet
    for (const { seat, stand } of COOK_OUT.seats) {
      const free = buildingAccess.furnitureSeats.find((s) => Math.hypot(s.x - seat.x, s.z - seat.z) < CONFIG.furniture.occupiedRadius);
      if (!free || free.laptop || seatOccupied(free.x, free.y, free.z)) continue;
      const p = walker.pose, near = Math.hypot(p.x - stand.x, p.z - stand.z) < CONFIG.furniture.occupiedRadius;
      if (near) walker.sit(free); // getting up puts us back in the aisle beside it
      else walker.placeAt(stand.x, p.y, stand.z, stand.yaw);
      return near;
    }
    return true; // full house, or no house: stay on our feet
  },
  wake: () => {
    tipsy.soberIn(CONFIG.beerPong.tipsy.homeSec);
    game.events.emit("toast", { title: "Cook Out, obviously", body: "Tradition. Order something with a milkshake and act normal." });
  },
}));
const goToCookOut = (): void => {
  if (passOut.busy) return;
  const table = walker.shot, { x, y, z } = walker.pose, r = CONFIG.beerPong.passOut.clearM, chest = new Vector3(x, y + CONFIG.student.height / 2, z), left = new Vector3(-Math.cos(walker.facing), 0, Math.sin(walker.facing));
  fallSide = walker.openDistance(chest, left, r) >= walker.openDistance(chest, left.scale(-1), r) ? 1 : -1;
  calmFall = walker.reduceMotion || stillPlease.matches;
  walker.shot = (camera) => {
    const own = camera.position.clone(), fov = camera.fov;
    table?.(camera);
    Vector3.LerpToRef(camera.position, own, stepBack, camera.position);
    camera.fov += (fov - camera.fov) * stepBack;
  };
  stepBack = 0;
  passOut.start(calmFall);
};
game.events.on("screenChanged", ({ screen }) => {
  if (screen !== "title" || !passOut.busy) return;
  passOut.cancel();
  tipsy.soberIn(CONFIG.beerPong.tipsy.homeSec);
});
game.add({ // K: reset when stuck, to the closest spot with room to move, or the inside of the entrance when indoors
  update: () => {
    if (walker.kart !== null || dash.running || !input.pressed("KeyK") || race.running) return; // during a race K goes back to its start, in a kart it is the race's
    if (walker.indoors && buildingAccess) { buildingAccess.respawnInside(); return; } // back to the inside of the door you came in by
    unstick?.reset();
  },
});
if (!mobile) new Screenshot(scene, input, game.events);
const discovery = game.add(new LandmarkDiscovery(game.events, save.discovered, () => kartHall() ? { x: NaN, z: NaN } : walker.body.position));
let analytics: PlayAnalytics | undefined;
if(netUrl===CONFIG.net.url){
  // Identity binding also enforces chat permissions. Only production starts a tracker.
  const tracker=analytics=production ? new PlayAnalytics(()=>({playing:menus.playing,paused:game.paused,indoors:walker.indoors,
    ride:walker.netState.ride,swing:walker.funState==="swing",fps:scene.getEngine().getFps()}),
    data=>net.adminPacket(data),()=>discovery.nearby(),()=>({x:walker.body.position.x,z:walker.body.position.z})) : undefined;
  let generation=0, bound=account.id;
  async function bind(){
    const version=++generation;
    tracker?.disconnect();
    const token=account.id?await account.token():null;
    if(version!==generation||!net.online||account.id&&!token)return;
    net.adminPacket({t:"identity",token});
    tracker?.connect(!account.id);
  }
  net.onConnected=()=>void bind();
  net.onDisconnected=()=>{generation++;tracker?.disconnect()};
  game.events.on("accountChanged",()=>{
    if(bound===account.id)return;
    tracker?.finish();bound=account.id;
    if(net.online)void bind();
  });
  game.events.on("pauseChanged",()=>tracker?.tick());
  game.events.on("landmarkFound",({id,name})=>tracker?.count("Discovery · "+(discovery.buildingName(id)??name)));
  game.events.on("meteorImpact",()=>tracker?.count("Ability · Meteor"));
}
const stats: StatsTracker = game.add(new StatsTracker(save, production ? account : null, () => writeSave(save), () => menus.playing, () => walker.body.position, () => ({
  swinging: walker.funState === "swing", driving: walker.carState !== null, own: walker.enabled && !walker.flying && walker.heliYaw === null,
  speed: walker.motion.speed, height: walker.body.position.y - CONFIG.student.height / 2 - groundAt(walker.body.position.x, walker.body.position.z),
}), (ids) => discovery.restore(ids), game.events));
/** Where to start again: the account's saved spot, else this browser's. A car or helicopter becomes the ground below; indoors becomes the doorstep. */
const resume = game.add(new ResumePoint(save, production ? account : null, () => writeSave(save), () => menus.playing, () => {
  if (walker.indoors) { const d = buildingAccess?.doorstep; return d ? { x: d.x, y: d.y, z: d.z } : null; }
  const p = walker.pose;
  return { x: p.x, y: p.y, z: p.z };
}));
/** First time in the world this visit: stand on the closest open ground to the saved spot (a fresh player keeps the arrival lawn). */
function resumeVisit(): void {
  const s = resumeOn ? chooseSpot(account.spot, save.position) : null;
  const spot = s && openGround(s.x, s.z);
  if (spot) unstick?.land(spot.x, spot.z, arrival.yaw);
}
walker.onViewChange = (first) => { save.settings.firstPerson = first; writeSave(save); }; // the V key and the View setting are one choice
account.beforeSignOut = () => Promise.all([stats.flush(), resume.flush()]).then(() => {});
const wallet = game.add(new Wallet(game.events, save, () => menus.playing));
/** Show the signed in player's NPC, in the look their character has now, while they have added it. */
function syncNpc(): void {
  const n = account.npc;
  myNpc?.set(n?.on ? { slots: n.slots, home: n.home, look: save.look, name: tidyName(account.name) || guestName } : null);
}
account.onNpc = syncNpc;
game.events.on("accountChanged", () => { void account.loadNpc(); void account.loadSpot(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) void Promise.all([stats.flush(), resume.flush()]); });
window.addEventListener("pagehide", () => { resume.note(); writeSave(save); });
if (!mobile && CONFIG.features.soloModes) game.add(new SoloModes(game.events, input, discovery, save, () => walker.body.position));
const time = game.add(new TimeOfDay(game.events));
game.add(new AmbientAudio(game.events, save.settings.volume * mixLevel(save.settings.mix, "ambience"), () => time.hour, () => !downtown(walker.body.position.x), () => buildingAccess.broadwayBar, () => walker.body.position));
if (import.meta.env.DEV) Object.assign(window, { net, time, account, syncNpc, npcDebug: () => myNpc }); // screenshot scripts stand in for a signed in player
const tier = resolveTier(save.settings.quality);
const tierCfg = tierSettings(tier);
const style = hyper ? "hyper" : graphicsStyle(tier, save.settings.style), realistic = style !== "storybook";
scene.metadata = { ...(scene.metadata as Record<string, unknown> | null), realistic, hyper, maxAnisotropy: realistic ? Math.min(CONFIG.realism.textures.anisotropy, game.engine.getCaps().maxAnisotropy) : tierCfg.anisotropy, propRefillMul: tierCfg.propRefillMul, textureScale: tierCfg.textureScale, gpuOnly: tierCfg.gpuOnly, lite: tierCfg.lite };
const defaultRenderDist = defaultRenderDistance(tier);
const lighting = game.add(new Lighting(scene, time, () => walker.body.position, (x, z) => groundAt(x, z), tierCfg.shadowMapMul, tierCfg.shadows, tierCfg.simpleClouds, tierCfg.brightness, shadowCascadeConfig(tier, style)));
if (!mobile) game.add(new AuraFarm(game.events, save.settings.volume * mixLevel(save.settings.mix, "crowd"), walker, time, lighting.dome)); // the emote wheel is desktop only
const weather = game.add(new Weather(scene, lighting, tierCfg.weatherMul));
if (hyperState) game.add(new HyperLight(scene, hyperState, lighting.dome, () => ({ hour: time.skyHour, wet: weather.wetness, rain: weather.rainAmount, overcast: lighting.overcast, snow: weather.groundSnowCover, night: nightAmount(skyState(time.skyHour).elevationDeg), indoors: walker.indoors, ground: groundAt })));
walker.snowCover = () => weather.groundSnowCover; // snow on the ground makes the car slide more
if (import.meta.env.DEV) Object.assign(window, { setWeather: (k: "clear" | "cloudy" | "rain" | "fog" | "snow" | null) => weather.setWeather(k), snapWeather: (k: "clear" | "cloudy" | "rain" | "fog" | "snow") => weather.snapWeather(k) });
// Pipeline needs the camera, so it comes after the walker. Other cameras (drone) attach themselves.
const post = new PostProcess(scene, walker.camera);
if (import.meta.env.DEV) Object.assign(window, { postFx: (on?: boolean) => post.setEnabled(on ?? !post.enabled) });
game.add({ update: () => post.setNight(walker.indoors ? 0 : nightAmount(skyState(time.hour).elevationDeg)) }); // bloom and exposure rise after dark
game.events.on("indoorsChanged", ({ indoors, room }) => {
  lighting.setIndoors(indoors, kartHall());
  multiplayerRoom = room ?? CONFIG.net.lobby;
  analytics?.flush(false);
  net.transfer(multiplayerRoom);
});
const colliders = new Colliders();
colliders.addDynamic(tours.colliders);
if (!mobile) game.add(new SkyTraffic(scene, game.events, save.settings.volume * mixLevel(save.settings.mix, "helicopters"), () => ({ x: walker.body.position.x, y: walker.body.position.y, z: walker.body.position.z }), () => time.hour));
walker.colliders = colliders;
let campusSurface: ReturnType<typeof campusLookup> | undefined;
// The body is parked while the drone or a menu has the controls: report it as standing still so no footsteps play.
game.add(new PlayerAudio(game.events, save.settings.volume, save.settings.mix, () => (walker.enabled ? walker.motion : { ...walker.motion, hs: 0, speed: 0, swinging: false, riding: false }), () => walker.body.position, colliders, () => walker.indoors, () => walker.carState, () => {
  const { x, y, z } = walker.pose;
  if (walker.indoors) return { floor: buildingAccess.floorAt(x, y, z), snow: false, wet: 0 };
  const built = walker.builtUnder();
  return { floor: built && SURFACE_NAMES[(campusSurface ??= campusLookup())(...built)]!, snow: snowOnGround(), wet: weather.wetness };
}));
// Kart skid marks are left out: marks are laid on the terrain, far under the K1 floor.
const slidingCars = (): SkidCar[] => { const s = walker.carState, mine = s && walker.kart === null ? [skidCarOf(walker.pose, s)] : []; return [...mine, ...net.cars]; }; // ours and other players'
game.add(new SkidMarks(scene, slidingCars, rampedHeight((x, z) => terrainSurfaceAt(groundAt, x, z))));
game.add(new TireSmoke(scene, slidingCars));
game.add(new LandingDust(scene, () => walker.landing));
game.add(new Speedometer(() => walker.carState, () => walker.kart !== null));
if (import.meta.env.DEV) void import("./dev/tuningPanel").then(({ TuningPanel }) => game.add(new TuningPanel(input))); // F2, never in the production build
const quality = new Quality(game.engine, post);
const applyFrame = (): void => {
  const cap = save.settings.fpsCap ?? (mobile ? CONFIG.frame.mobileCapFps : CONFIG.frame.capFps);
  game.fpsCap = cap;
  const currentTier = resolveTier(save.settings.quality);
  scene.metadata.liveRealistic = hyper; // the materials are made once, so a style change waits for a reload
  lighting.realistic = hyper;
  quality.apply(currentTier, save.settings.resolution, hyper ? "hyper" : "storybook");
};
applyFrame();
walker.sensitivityScale = save.settings.sensitivity;
walker.fovDeg = save.settings.fov ?? CONFIG.camera.fovThirdDeg;
walker.speedFovOn = save.settings.speedFov !== false; // on unless turned off in the settings
walker.reduceMotion = save.settings.reduceMotion === true;
walker.setFirstPerson(save.settings.firstPerson, true);
walker.setFun(funSettings(save));
game.events.on("pauseChanged", (p) => { if (!p.paused) input.clearTaps(); });
const setRenderDistance = (chunks: number): void => { // fog ends inside the streamed edge, so scale it with the radius
  if (streamer) streamer.loadRadius = chunks;
  lighting.fogMul = chunks / CONFIG.streaming.loadRadiusChunks;
};
setRenderDistance(save.settings.renderDistance ?? defaultRenderDist);
game.events.on("settingsChanged", (s) => { setRenderDistance(s.renderDistance ?? defaultRenderDist); walker.setFun(s.fun ?? funSettings(save)); walker.sensitivityScale = s.sensitivity; walker.fovDeg = s.fov ?? CONFIG.camera.fovThirdDeg; walker.setFirstPerson(s.firstPerson); walker.speedFovOn = s.speedFov !== false; walker.reduceMotion = s.reduceMotion === true; applyFrame(); setCrowdScale?.(crowdScale * baseCrowdScale()); });
game.events.emit("modeChanged", { mode: "student" });
const progress = (done: number): void => game.events.emit("loadProgress", { done, total: 3 });
progress(0);

const task = (id: LoadTaskId, state: LoadTaskState): void => game.events.emit("loadTask", { id, state });

async function startupAsset<T>(id: LoadTaskId, start: () => Promise<T>): Promise<T | null> {
  task(id, "start");
  try {
    return await start();
  } catch (error) {
    console.warn(`Could not load ${LOAD_TASKS[id]} at startup`, error);
    return null;
  } finally {
    task(id, "done");
  }
}

async function prepareWorld(): Promise<void> {
  // Terrain heights are needed to drape roads and place buildings before their chunk meshes are built.
  const terrain = await startupAsset("terrain", () => loadTerrain(scene));
  let open: ReadonlySet<string> = terrain?.available ?? new Set(), city: City | null = null; // open: every chunk the player may be in, the city's too
  const heightAt = terrain?.heightAt;
  if (heightAt) {
    groundAt = heightAt;
    buildingAccess.plantGates = plantGateController(scene, heightAt, () => walker.clearWallStop());
    game.add(betaGateController(scene, colliders, heightAt, () => walker.body.position));
    buildPeabodyBridge(scene, heightAt);
    void Promise.all([worldJson<RoadLine[]>("paths.json"), worldJson<RoadsJson>("roads.json")]).then(([lines, info]) => { buildRoadBridges(scene, heightAt, lines, info); buildRailYard(scene, heightAt, lines); }).catch((e: unknown) => console.warn("no road bridges:", e));
  }
  if (hyperState) game.add(new HyperWater(scene, hyperState, groundAt));
  if (import.meta.env.DEV) Object.assign(window, { heightAt: groundAt }); // screenshot cameras sit relative to ground
  const warm = resumeOn ? usableSpot(save.position) : null; // load the area around where this browser last stood; the exact spot is found on PLAY
  const start = warm ?? arrival;
  walker.placeAt(start.x, groundAt(start.x, start.z), start.z, arrival.yaw);
  progress(1);

  let blocked = (_x: number, _z: number, _y: number) => false;
  let fittedFloorAt = (_x: number, _z: number) => -Infinity;
  let buildingSeats: FurnitureSeat[] = [];
  const skipTask = (id: LoadTaskId): Promise<null> => { task(id, "done"); return Promise.resolve(null); };
  const specs = fetchSpecs();
  const pathTask = startupAsset("paths", () => loadPathChunks(scene, terrain ?? undefined, specs));
  const [buildings, paths] = await Promise.all([
    startupAsset("buildings", () => loadBuildingChunks(scene, groundAt, (b) => { discovery.setBuildings([...b, ...[...parkPlaces(), ...cornerPlaces()].map((p) => ({ ...p, height: 0 }))]); allBuildings = b; CONFIG.helicopter.pads.forEach((p, i) => { const f = b.find((x) => x.name === p.building); if (f) helicopter.setPad(i, "grid" in p ? roofHeliPad(f.footprint, groundAt, p) : zepposHeliPad(f.footprint, groundAt)); }); }, (key, doors) => buildingAccess.setChunk(key, doors),
      (obstacles, surfaces, seats) => { blocked = obstacles; fittedFloorAt = surfaces; buildingSeats = seats; }, specs, tierCfg.simpleGlass, terrain?.grids,
      mobile ? 1 : Math.max(1, Math.min(CONFIG.streaming.loadingWorkers, navigator.hardwareConcurrency - 2)), tierCfg.buildingCache, tierCfg.chunksPerWorker)),
    pathTask,
  ]);
  backdrop.startVideo(); // the big downloads are in
  if (terrain) { // before the rest, so the workers build the starting chunks while the main thread plants trees and props
    // The open city. Indoors it is off, and phones go without: for them the world ends with the real ground. It comes last, so a chunk's stand-in goes once the real one is in.
    const skyline = !tierCfg.lite ? await loadSkyline(scene, terrain, colliders, () => walker.body.position, () => walker.indoors).catch((e: unknown) => { console.warn("no skyline:", e); return null; }) : null;
    if (skyline) { game.add(skyline); open = new Set([...terrain.available, ...cityChunks()]); }
    city = skyline;
    streamer = game.add(new ChunkManager(() => walker.body.position, open, [terrain.layer, buildings, paths, skyline].filter((layer) => layer !== null), () => !startupComplete, terrain.available));
    streamer.loadRadius = save.settings.renderDistance ?? defaultRenderDist;
    streamer.update();
    const area = streamer;
    game.add({ runWhilePreparing: true, update: () => { if (!startupComplete) game.events.emit("areaLoaded", { part: area.areaPart }); } });
  }
  const [lamps, props, siteProps, trees, grass, ambient, map, squirrels] = await Promise.all([
    startupAsset("lamps", () => loadLamps(scene, heightAt, colliders, () => !walker.indoors, lighting.cascaded ? undefined : () => walker.body.position, tierCfg.lampLights, tierCfg.lampPoolSize, () => walker.body.position)),
    startupAsset("props", () => loadStreetProps(scene, heightAt, colliders, tierCfg.simpleFoliage)),
    loadSiteProps(scene, heightAt, colliders).catch((error) => { console.warn("Could not load the street furniture", error); return null; }),
    startupAsset("trees", () => loadTrees(scene, heightAt, tierCfg.lodMul, colliders, tierCfg.shadows, tierCfg.simpleFoliage)),
    mobile ? skipTask("grass") : startupAsset("grass", async () => loadGrass(scene, terrain?.meshHeightAt, terrain && paths ? (x, z) => (chunkAvailable(terrain.available, x, z) ? paths.grassClearance(x, z) : 0) : undefined, () => !startupComplete)),
    mobile ? skipTask("ambient") : startupAsset("ambient", () => loadAmbientLife(scene, groundAt, () => walker.body.position, () => time.hour)),
    !terrain ? skipTask("map") : startupAsset("map", () => MapData.load(terrain.available, open, interiorBuildingIds)),
    mobile ? Promise.resolve(null) : loadGoldenSquirrels(scene, game.events, save, groundAt, () => walker.body.position),
  ]);

  if (terrain) { // Lower Broadway: its street furniture and neon
    game.add(loadBroadwayStreet(scene, (x, z) => terrainSurfaceAt(groundAt, x, z), colliders));
    game.add(loadBroadwaySigns(scene, (x, z) => terrainSurfaceAt(groundAt, x, z), (id) => allBuildings.find((b) => b.id === id)?.footprint, () => walker.body.position));
    game.add(loadStripYards(scene, (x, z) => terrainSurfaceAt(groundAt, x, z), () => walker.body.position, colliders));
  }
  const floods = heightAt ? loadFloodlights(scene, heightAt, colliders, () => !walker.indoors, tierCfg.lampLights) : null;
  if (terrain) loadCylinderInPrism(scene, groundAt, colliders);
  if (terrain) loadAlumniBronze(scene, groundAt, colliders);
  if (terrain) loadButtrickStatue(scene, groundAt);
  if (terrain) loadAscensionStatue(scene);
  if (terrain) loadShopLotCars(scene, groundAt, colliders);
  if (terrain) loadConditionOfMan(scene, groundAt, colliders);
  if (terrain) loadIngramStatue(scene, colliders);
  if (terrain) loadChristmasTree(scene, groundAt, colliders);
  const park = terrain ? game.add(loadCentennialPark(scene, groundAt, colliders)) : null;
  if (terrain) game.add(loadParkedCars(scene, (x, z) => terrainSurfaceAt(groundAt, x, z), colliders));
  if (terrain) void loadParking().then((lots) => game.add(loadLotCars(scene, (x, z) => terrainSurfaceAt(groundAt, x, z), lots, colliders)));
  if (terrain) {
    if (buildings) meteor = game.add(new MeteorSandbox(scene, game.events, walker, buildings, () => { if (streamer) streamer.revision++; }, groundAt, () => game.paused, colliders, [...(trees?.sets ?? []), ...(props?.sets ?? []), ...(siteProps?.sets ?? []), ...(lamps?.sets ?? []), ...(floods?.sets ?? [])], (x, z) => chunkAvailable(terrain.available, x, z), input));
    if (meteor) { const lot = game.add(new TestLot(scene, game.events, walker, (x, z) => terrainSurfaceAt(groundAt, x, z), () => lighting.shadowsMoved())); meteor.local = lot; if (import.meta.env.DEV) Object.assign(window, { testLot: lot, meteor }); }
    let colScope = "";
    game.add({ update: () => {
      const c = chunkOf(walker.body.position), r = drone?.active ? 2 : 1, k = `${c.cx},${c.cz},${r},${streamer!.revision}`;
      if (k !== colScope) { colScope = k; updateChunkCollisions(scene, c.cx, c.cz, r); }
    } });
    game.add(new SafeGround(walker, open, holeAwareHeight(configuredHoles(), terrain.heightAt))); // a sunken areaway is not a fall
    unstick = game.add(new Unstick(walker, (x, z) => chunkAvailable(open, x, z) && !city?.insideBlock(x, z) && !map?.some((m) => m.data.insideBuilding(x, z)), (x, z) => streamer!.built(x, z), groundAt)); // after the collision scope above
    if (map?.length) { // the map of the district the player stands in
      districts = map;
      for (const m of map) m.data.discovered = (name) => discovery.knows(name);
      const show = (): void => { const m = map.find((q) => q.far === downtown(walker.body.position.x)) ?? map[0]!; if (mapInfo !== m) { mapInfo = m; hud.minimap.setData(m.data); } };
      show();
      game.add({ update: show });
    }
  }
  const footbridge = terrain ? peabodyPedestrianFloor(groundAt) : () => -Infinity, deck = terrain ? roadDeck(groundAt) : () => -Infinity;
  const bridgeFloor = (x: number, z: number): number => Math.max(footbridge(x, z), deck(x, z));
  const ways = await worldJson<(Road & { id: string; kind: string; area?: boolean })[]>("paths.json").catch(() => []);
  const walks = await worldJson<Walks>("walks.json").catch(() => NO_WALKS);
  const paved = pavedTop(ways, groundAt, walkTest(walks));
  const groundSurface = (x: number, z: number): number => terrainSurfaceAt(groundAt, x, z), roadLevel = onLevel(deck, rampedHeight(groundSurface));
  const driveSurface = (x: number, z: number): number => roadLevel(x, z, walker.body.position.y); // the street the player is on, over or under a bridge (not pose: riding, that asks for this height)
  if (terrain && !hyper) game.add(loadWater(scene, ways, groundSurface, (x, z) => chunkAvailable(terrain.available, x, z)));
  walker.paved = paved;
  const groundMade = new SurfaceMap([...ways, ...outlines(walks)], CONFIG.audio.step.hardEdge);
  walker.softAt = (x, z) => bridgeFloor(x, z) === -Infinity && fittedFloorAt(x, z) === -Infinity && groundMade.at(x, z) === "grass" && !city?.streetNear(x, z, 0); // slows the rides that hate it
  walker.rideHeightAt = driveSurface;
  walker.terrainAt = groundSurface;
  buildRamps(scene, groundSurface);
  net.heightAt = roadLevel;
  const builtFloor = (x: number, z: number): number => Math.max(bridgeFloor(x, z), fittedFloorAt(x, z), paved(x, z));
  net.floorAt = (x, z) => Math.max(groundSurface(x, z), builtFloor(x, z));
  if (terrain) {
    dashScreen = addDashScreen(scene, groundAt);
    dashScreen(dash.records);
    net.askDash();
    const hoops = game.add(new BasketballHoops(scene, net.floorAt, (id) => { const b = allBuildings.find((x) => x.id === id); return b ? buildingBase(b.footprint, groundAt).baseY : null; }, colliders, () => walker.body.position));
    basketball = game.add(new Basketball(scene, game.events, input, walker, hoops, hoopBoard)); // before Talk and Rides, which read E too
    const blocked: DiscGolfHost["blocked"] = (p, r, people) => {
      if (!people && colliders.clear(p.x, p.z, r, p.y)) return null;
      const q = colliders.resolve(p.x, p.z, r, p.y, people), x = q.x - p.x, z = q.z - p.z, depth = Math.hypot(x, z);
      return depth > 1e-6 ? { x: x / depth, y: 0, z: z / depth, depth } : null;
    };
    // Disc golf: a gold halo where a round starts, and a light over the target.
    const G = CONFIG.discGolf, golf = discGolf = game.add(new DiscGolf(scene, game.events, input, walker, {
      allowed: freeToPlay,
      talking: () => walker.talkingTo !== null,
      floorAt: (x, z) => net.floorAt(x, z),
      me: () => (net.online ? net.name : null),
      begin: () => net.askDiscs(true),
      post: (throws) => { void account.token().then((token) => net.postDiscs(throws, token)); },
      record: (text) => chat?.system(text),
      blocked,
    }, save));
    const lit = (get: () => { x: number; z: number } | null, style: typeof G.halo | typeof G.beam, up: number) => game.add(new WaypointBeacon(scene, { get current() { const at = get(); return at && { x: at.x, z: at.z, name: null }; } }, (x, z) => net.floorAt(x, z) + up, () => !walker.indoors, style));
    lit(() => (lawnGames?.state === "playing" || sportPlaying() ? null : golf.halo), G.halo, 0); // not in a volleyball match: its landing ring is gold too
    lit(() => golf.target, G.beam, G.beamUp);
    net.onDiscBoard = (board, top, record) => golf.receive(board, top, record);
    CONFIG.frisbeeCatch.lawns.forEach((lawn, i) => frisbees.push(game.add(new FrisbeeCatch(lawn, scene, game.events, input, walker, { allowed: freeToPlay, talking: () => walker.talkingTo !== null, floorAt: (x, z) => net.floorAt(x, z), blocked, net }, undefined, i))));
    net.setMatchHandler("frisbee", {
      onState: (s) => frisbees[s.spot]?.onMatchState(s),
      onEvent: (spot, id, ev) => frisbees[spot]?.onMatchEvent(id, ev),
      onFull: (spot) => frisbees[spot]?.onMatchFull(),
    });
    for (const f of frisbees) colliders.addDynamic(f.peopleSource);
    const remoteSports = game.add(new RemoteSports({ scene, court: hoops, audio: sportAudio, walker, floorAt: net.floorAt, blocked: (p, r) => blocked(p, r, false), ownTarget: () => discGolf?.showing ?? null }, (id) => net.playerOf(id), () => net.delayMs));
    net.onSport = (id, event, ago) => remoteSports.receive(id, event, ago);
    if (import.meta.env.DEV) Object.assign(window, { basketball, discGolf, frisbees, fieldGoal, remoteSports, dash }); // screenshot scripts play with them
  }
  const rideHail = game.add(new RideHail(scene, game.events, input, () => walker.pose, { // before Talk and Rides, which read E too
    allowed: freeToPlay,
    talking: () => walker.talkingTo !== null,
    floorAt: (x, z) => net.floorAt(x, z),
    travel: () => buildingAccess.travelTo(CONFIG.kartRace.buildingId),
  }));
  colliders.addDynamic(rideHail.solid, true);
  if (import.meta.env.DEV) Object.assign(window, { rideHail });
  game.add(new Tag(scene, game.events, input, walker, net, driveSurface));
  if (!mobile && CONFIG.features.soloModes) game.add(new SnowFight(scene, game.events, input, walker, save, groundAt));
  snowballs = game.add(new Snowballs(scene, input, game.events, walker, groundAt, {
    connected: () => net.online,
    canThrow: () => input.active && walker.enabled && !walker.onFootOnly && !walker.down && !walker.indoors && !walker.riding
      && !walker.flying && !walker.squirrel
      && document.querySelector<HTMLElement>(".u-screen")?.hidden === true,
    snowAt: (material, x, z, up) => isGroundSnowMaterial(material) ? groundSnowAt(weather.groundSnowCover, x, z, up) : 0,
    broadcast: (shot) => {analytics?.count("Ability · Snowballs");net.throwSnowball(shot)},
    contact: (from, to, limit, thrower) => net.snowballContact(from, to, limit, thrower),
    hit: (id, yaw) => net.snowballHit(id, yaw),
  }));
  net.onSnowThrow = (shot) => snowballs?.receive(shot);
  drone = game.add(new Drone(scene, game.events, input, walker, groundAt));
  net.droneSource = () => drone?.netState ?? null; // other players see it fly
  task("crowd", "start");
  await new Promise<void>((r) => requestAnimationFrame(() => r())); // let the checklist paint before the synchronous build
  route.setWays(ways);
  raceRoute.setWays(ways);
  questRoute.setWays(ways);
  const roadData = await worldJson<RoadsJson>("roads.json").catch((e: unknown): RoadsJson => { console.warn("roads.json did not load, so no traffic lights or lanes:", e); return { ways: {}, junctions: [], turns: [], crossings: [], unpainted: [], buses: [] }; });
  const roads: Road[] = ways.filter((r) => r.kind === "road" && !r.area).map((r) => ({ ...r, ...roadData.ways[r.id ?? ""], ...(isDeckWay(r.id) && { deck: true as const }) }));
  const onStreet = roadTest(roads, CONFIG.traffic.minRoadWidth);
  const junctions = planJunctions(roadData.junctions), lightClock = (): number => Date.now() / 1000; // the wall clock, so everyone in a room sees the same light
  const onAnyRoad = roadTest(roads), onMap = (x: number, z: number): boolean => { const { cx, cz } = chunkOf({ x, z }); return !terrain || terrain.available.has(chunkKey(cx, cz)); };
  const noPole = (x: number, z: number): boolean => !onMap(x, z) || onRamp(x, z) || onAnyRoad(x, z, 0.3) || blocked(x, z, groundSurface(x, z));
  game.add(new Signals(scene, junctions, lightClock, (x, z) => terrainSurfaceAt(groundAt, x, z), noPole, colliders));
  const signPlan = planRoadSigns(roadData, roads, layoutSignals(junctions, noPole), noPole);
  game.add(new RoadSigns(scene, signPlan, groundSurface, colliders));
  shuttle.stops = campusStops(siteProps?.stops ?? [], signPlan.faces).filter(p => onMap(p.x, p.z));
  districts.find(d => !d.far)?.data.addBusStops(shuttle.stops);
  shuttle.allowed = () => !inGame() && helicopter.seat === "none";
  const onPromenade = greekWalkTest(ways);
  const npcGround = holeAwareHeight(configuredHoles(), groundSurface), footing = new Footing(npcGround); // nobody stands on the air over a sunken stairwell
  game.add(new FootingFeed(scene, footing, () => walker.body.position, () => !startupComplete));
  const footways = ways.filter((r) => r.kind === "sidewalk" && !r.area && r.points.length > 1).flatMap((r) => (isDeckWay(r.id) ? [r] : openAir(r.points).map((points) => ({ ...r, points }))));
  const peopleFloor = (x: number, z: number): number => footing.floor(x, z, Math.max(npcGround(x, z), builtFloor(x, z)));
  const stepAside = new StepAside(footing, peopleFloor), aside: StepAside["at"] = (who, x, z, dt) => stepAside.at(who, x, z, dt);
  const crowd = game.add(new Crowd(scene, npcGround, () => walker.body.position, colliders, (x, z) => {
    if (!terrain) return true;
    const { cx, cz } = chunkOf({ x, z });
    return terrain.available.has(chunkKey(cx, cz));
  }, blocked, builtFloor,
  buildRoadNet(footways), (from, to) => {
    if (!onStreet(to.x, to.z) || onStreet(from.x, from.z)) return true; // only stepping off the curb waits
    const j = junctions.find((q) => q.plan && Math.hypot(q.x - to.x, q.z - to.z) < q.radius + 6);
    return !j || walkFor(j, Math.atan2(to.x - from.x, to.z - from.z), lightClock()) === "walk";
  }, () => time.hour, () => buildingAccess.doors, ways.filter((r) => r.kind === "lawn" && r.area).map((r) => r.points as [number, number][]), { steps: ways.filter((r) => r.kind === "steps").map((r) => r.points as [number, number][]), plazas: ways.filter((r) => r.kind === "plaza" && r.area).map((r) => r.points as [number, number][]) },
  (x, z) => onPromenade(x, z, CONFIG.colliders.benchR) || inParkClearing(x, z) || inCornerClearing(x, z) || onStreet(x, z, CONFIG.colliders.benchR),
  Math.round(CONFIG.crowd.count * tierCfg.crowdMul)));
  if (tier === "mobile") crowd.lodNear = CONFIG.crowd.lod.phoneNear;
  colliders.addDynamic(crowd.colliderSource);
  crowd.addSeats(buildingSeats); // students sit in the patio chairs too
  crowd.playerSeat = () => walker.sitting;
  const sidewalks = buildGraph(footways, CONFIG.schedule.bridge);
  net.walkGraph = sidewalks; // players who leave stroll along them
  myNpc = game.add(new MyNpc(scene, peopleFloor, () => walker.body.position, () => time.hour, () => time.date.weekday,
    sidewalks, () => allBuildings));
  const chancellor = game.add(new Chancellor(scene, game.events, peopleFloor, () => walker.body.position, () => menus.playing, sidewalks));
  const mrC = game.add(new MrC(scene, game.events, peopleFloor, () => walker.body.position, () => menus.playing, sidewalks));
  myNpc.aside = chancellor.aside = mrC.aside = aside;
  lawnGames = game.add(new LawnGames(scene, game.events, input, walker, { // before Talk, Furniture and Rides, which read E too
    heightAt: groundSurface, allowed: freeToPlay, hour: () => time.hour, playing: () => menus.playing, busyLawn: () => (discGolf?.lawn ?? null),
    sky: () => ({ kind: weather.kind, rain: weather.rainAmount, snow: weather.snowAmount, cover: weather.groundSnowCover }), net,
  }));
  colliders.addDynamic(lawnGames.peopleSource);
  colliders.addDynamic(lawnGames.netSource, true);
  specials.push({ name: "Chancellor", npc: chancellor }, { name: "Mr. C", npc: mrC });
  if (import.meta.env.DEV) Object.assign(window, { lawnGames });
  spikeball = game.add(new Spikeball(scene, game.events, input, walker, { heightAt: groundSurface, allowed: () => freeToPlay() && !sportPlaying() && walker.talkingTo === null && !walker.swimming, net })); // reads E before Talk too
  colliders.addDynamic(spikeball.netSource, true);
  if (import.meta.env.DEV) Object.assign(window, { spikeball });
  beerPong = game.add(new BeerPong(scene, game.events, input, walker, { // reads E before Talk too
    baseOf: (id) => { const b = allBuildings.find((x) => x.id === id); return b ? buildingBase(b.footprint, groundAt).baseY : null; },
    allowed: () => freeToPlay() && !sportPlaying() && walker.talkingTo === null && !walker.swimming,
    tipsy, cookOut: goToCookOut, net,
  }));
  colliders.addDynamic(beerPong.peopleSource);
  if (import.meta.env.DEV) Object.assign(window, { beerPong, tipsy, passOut, goToCookOut });
  if (import.meta.env.DEV) Object.assign(window, { chancellor, mrC });
  syncNpc();
  const barks = game.add(new Barks(scene, crowd.headAt));
  barks.onShown = (text, head, npc) => { crowd.spoke(npc, text); game.events.emit("speech", { text, x: head.x, y: head.y, z: head.z, seed: npc + 100 }); };
  crowd.onSpeak = (i, kind) => barks.say(i, kind);
  crowd.playerOdd = () => walker.squirrel !== null || walker.flying;
  crowd.playerOnWheels = () => walker.ridingTwoWheeler;
  crowd.onRideHit = () => game.events.emit("bop", { slap: false, mine: true });
  crowd.playerEye = () => walker.pose.y + (walker.squirrel ? 0.2 : 1.4);
  if (import.meta.env.DEV) Object.assign(window, { barks }); // screenshot scripts trigger a bark
  game.events.on("honk", ({ x, z }) => crowd.stimulate({ kind: "honk", x, z, strength: 0.6 }));
  game.events.on("crash", ({ x, z, force }) => crowd.stimulate({ kind: "crash", x, z, strength: force }));
  game.events.on("scrape", ({ x, z, force }) => crowd.stimulate({ kind: "scrape", x, z, strength: force }));
  const P = CONFIG.avatar;
  let professors: Professors | null = null;
  const actions = new SquirrelActions();
  game.add({ update(dt) {
    actions.tick(dt);
    walker.squirrelBoost = actions.boosted;
    if (!walker.squirrel || !walker.enabled || walker.indoors || drone?.active) return;
    const body = input.pressed("Mouse0") || input.pressed("KeyF")
      ? actions.bite(() => { const { x, y, z, yaw } = walker.pose; return net.bite(x, y, z, yaw) || crowd.bite(x, y, z) || (professors?.bite(x, y, z) ?? false); })
      : input.pressed("KeyX") ? actions.search(walker.pose, props?.bins ?? [])
      : input.pressed("KeyB") ? actions.eat() : null;
    if (body) game.events.emit("toast", { title: "Squirrel business", body });
  } });
  walker.punchTarget = (x, y, z) => net.inReach(x, y, z) ?? crowd.inReach(x, y, z) ?? professors?.inReach(x, y, z) ?? null; // other players and professors are fair game too
  walker.onPunch = (x, z, yaw, move) => { if (net.strike(x, walker.pose.y, z, yaw, move, P.punch.reach, P.punch.coneCos) || crowd.punch(x, walker.pose.y, z, yaw, move) || (professors?.punch(x, walker.pose.y, z, yaw, move) ?? false)) game.events.emit("bop", { slap: move === 2, mine: true }); };
  walker.onMountedHit = (x, y, z, yaw, move) => {
    const M = P.mountedStrike;
    if (net.strike(x, y, z, yaw, move, M.reach, M.coneCos) || crowd.mountedHit(x, y, z, yaw, move) || (professors?.mountedHit(x, y, z, yaw, move) ?? false)) {
      game.events.emit("bop", { slap: isSlapHit(move), mine: true });
    }
  };
  walker.onRam = (x, z, yaw, speed) => {
    const hit = net.strike(x, walker.pose.y, z, yaw, P.ram.launch, P.ram.reach, 0) ? 1 : 0;
    if (hit + crowd.ram(x, z, yaw, speed) + (professors?.ram(x, z, yaw, speed) ?? 0) > 0) game.events.emit("bop", { slap: false });
  };
  game.add({ update: () => { // a car floors people through walker.onRam
    const { x, y, z, yaw } = walker.pose;
    if (walker.ridingTwoWheeler && walker.motion.hs > CONFIG.crowd.hit.minSpeed && net.rideInto(x, y, z, yaw)) game.events.emit("bop", { slap: false, mine: true });
  } });
  crowd.footing = footing;
  const houses = allBuildings.flatMap((b) => { const women = houseWomen(b.name); return women === null ? [] : [{ women, ring: b.footprint }]; });
  crowd.houseAt = (x, z) => {
    let near: number = CONFIG.crowd.houseM, women: boolean | null = null;
    for (const h of houses) { if (Math.hypot(h.ring[0]![0] - x, h.ring[0]![1] - z) > 90) continue; const d = distToFootprint(x, z, h.ring); if (d < near) { near = d; women = h.women; } }
    return women;
  };
  crowd.weekday = () => time.date.weekday;
  crowd.social = save.social = readSocial(save.social);
  crowd.onMet = (i, count) => {
    writeSave(save);
    if (count === CONFIG.crowd.regulars.nodAt) game.events.emit("toast", { title: `You keep running into ${REGULAR_NAMES[i]}`, body: "They have started to notice too." });
  };
  crowd.skyGazing = () => menus.playing && walker.enabled && !walker.indoors && !walker.riding && !walker.flying && walker.motion.speed < 0.2 && walker.camera.getDirection(Vector3.Forward()).y > Math.sin(CONFIG.crowd.social.sky.pitch);
  const overheard = game.add(new Overheard(crowd, (i, text) => barks.sayText(i, text), () => walker.body.position, () => !menus.playing || walker.indoors || walker.talkingTo !== null, () => {
    const h = time.hour, d = time.date.weekday, now: Mood[] = [];
    if (h >= 6 && h < 11) now.push("morning");
    if (h >= 20 || h < 4) now.push("night");
    if (d === 0 || d === 6) now.push("weekend");
    if (weather.rainAmount > 0.2) now.push("rain");
    if (weather.snowAmount > 0.2) now.push("snow");
    return now;
  }));
  overheard.onLaugh = (i) => { const at = { x: 0, y: 0, z: 0 }; if (crowd.headAt(i, at)) game.events.emit("speech", { text: "ha ha ha ha", ...at, seed: i + 100 }); };
  const events = game.add(new CampusEvents(scene, crowd, sidewalks, peopleFloor, () => walker.body.position, () => ({ unix: Date.now() / 1000, hour: time.hour, weekday: time.date.weekday }), (x, z, r) => onAnyRoad(x, z, r), () => weather.rainAmount > 0.3));
  events.onNear = (title, body) => { if (menus.playing) game.events.emit("toast", { title, body }); };
  colliders.addDynamic(events.colliderSource, true);
  const campusAudio = game.add(new CampusAudio(game.events, save.settings.volume * mixLevel(save.settings.mix, "crowd"), { sounds: () => events.sounds, pos: () => walker.body.position, time: () => ({ hour: time.hour, weekday: time.date.weekday }) }));
  const dogs = game.add(new Dogs(scene, crowd, peopleFloor, () => walker.body.position, (x, z, r) => {
    const p = walker.body.position;
    return walker.squirrel && !walker.indoors && Math.hypot(p.x - x, p.z - z) < r ? { x: p.x, z: p.z } : ambient?.squirrelNear(x, z, r) ?? null;
  }, (x, _y, z) => campusAudio.bark(Math.hypot(x - walker.body.position.x, z - walker.body.position.z))));
  if (import.meta.env.DEV) Object.assign(window, { campusEvents: events, campusAudio, dogs, overheard });
  crowd.rain = () => weather.rainAmount;
  crowd.snow = () => weather.snowAmount;
  setCrowdScale = (scale) => { crowd.scale = scale; };
  setCrowdScale(crowdScale * baseCrowdScale());
  if (import.meta.env.DEV) Object.assign(window, { crowd, footing });
  game.events.on("meteorImpact", ({ x, y, z, radius }) => { crowd.meteorBlast(x, y, z, radius); professors?.meteorBlast(x, y, z, radius); });
  crowd.playerPunching = () => walker.punching;
  crowd.playerDown = () => walker.down;
  crowd.onHitBack = (yaw, move) => { if (walker.hit(yaw, move)) game.events.emit("bop", { slap: move === 2 }); };
  const traffic = game.add(new Traffic(scene, roads.map(tourTrafficRoad), roadLevel, () => walker.pose, (visit) => { crowd.colliderSource(visit); tours.colliders(visit); }, (x, z) => {
    const { cx, cz } = chunkOf({ x, z });
    return !terrain || terrain.available.has(chunkKey(cx, cz));
  }, junctions, lightClock, Math.round(CONFIG.traffic.count * tierCfg.trafficMul), roadData.turns, true));
  if (city) traffic.streetNear = city.streetNear;
  traffic.onShuttle = (x, z, leaving) => {
    shuttle.waitingBus = leaving || downtown(x) ? undefined : { x, z };
    const S = CONFIG.traffic.shuttle;
    if (leaving) crowd.missed(x, z, S.missM, S.missSec);
    else { crowd.board(x, z, S.board, S.boardM); for (let k = 0; k < S.off; k++) crowd.alight(x + k * 0.8, z); }
  };
  colliders.addDynamic(traffic.colliderSource);
  const fsae = fsaeParkSpot();
  traffic.parkFsae(fsae.x, fsae.z, fsae.yaw);
  game.add({ update: () => { traffic.speedMul = 1 - CONFIG.weather.snow.carSlow * weather.snowAmount; } });
  traffic.onHonk = (x, y, z) => game.events.emit("honk", { x, y, z });
  crowd.playerUsesChair = (x, y, z) => {
    const seat = walker.sitting;
    return (seat?.kind === "chair" && sameSeat(seat, { x, y, z })) || net.furnitureOccupied(x, y, z);
  };
  const standCrowd = game.add(new StandCrowd(scene, () => buildingAccess.furnitureSeats));
  const roomPeople = game.add(new RoomPeople(scene,
    () => walker.indoors ? buildingAccess.furnitureSeats : buildingAccess.rooftopSeats,
    () => walker.indoors || buildingAccess.rooftopSeats.length > 0, () => walker.body.position));
  cafe = game.add(new Cafe(scene, game.events, input, walker, buildingAccess, () => net.name || null, wallet,
    { release: () => { if (document.pointerLockElement) document.exitPointerLock(); }, capture: () => { if (!document.pointerLockElement) safeRequestPointerLock(canvas); } }, (item) => foodEffects.consume(item)));
  let lastBuildingSeats: readonly FurnitureSeat[] | undefined;
  let lastCrowdSeats: readonly FurnitureSeat[] | undefined;
  let professorSeats: FurnitureSeat[] = [];
  professors = game.add(new Professors(
    scene,
    peopleFloor,
    () => walker.body.position,
    sidewalks,
    () => allBuildings,
    () => {
      if (lastBuildingSeats !== buildingSeats || lastCrowdSeats !== crowd.furnitureSeats) {
        lastBuildingSeats = buildingSeats;
        lastCrowdSeats = crowd.furnitureSeats;
        professorSeats = [...buildingSeats, ...crowd.furnitureSeats];
      }
      return professorSeats;
    },
    () => buildingAccess.currentBuilding,
    () => buildingAccess.furnitureSeats,
    (x, y, z) => roomPeople.occupies(x, y, z) || standCrowd.occupies(x, y, z),
    (x, y, z) => net.furnitureOccupied(x, y, z) || (!walker.indoors && (crowd.chairReserved(x, y, z) || crowd.seatTaken(x, z))),
  ));
  professors.aside = aside;
  if (tier === "mobile") professors.maxVisible = CONFIG.professors.phoneMaxVisible;
  if (import.meta.env.DEV) Object.assign(window, { roomPeople, standCrowd, professors }); // screenshot scripts count the sitters and professors
  quests = game.add(new QuestSystem(scene, game.events, input, walker, MOVE_IN, { // before Talk and Rides, which read E too
    playing: () => menus.playing,
    handsFree: () => onFoot() && !inGame() && !drone?.active && walker.funState === "none" && !walker.swimming && !walker.emoteKind,
    busy: () => inGame() || lawnGames?.state === "playing",
    floorAt: (x, z) => net.floorAt(x, z),
    guide: (goal) => questBus.emit("waypointChanged", { waypoint: goal && { ...goal, name: null } }),
  }, save));
  colliders.addDynamic(quests.solids, true);
  if (import.meta.env.DEV) Object.assign(window, { quests, questRoute }); // screenshot scripts follow it
  // Loaded on its own, being mostly written lines. If it will not come, the game goes on without talking.
  const talking = await Promise.all([import("./systems/talk"), import("./systems/talkPeople")]).catch((error: unknown) => { console.warn("No talking today", error); return null; });
  if (talking) game.add(new talking[0].Talk({ // before Furniture, Rides and ModeSwitch, which read E and the numbers too: talking wins over a free seat and yields to rides
    input, events: game.events, people: quests.people(talking[1].talkPeople(crowd, professors, () => walker.indoors)), instant: mobile, caption: new Caption(document.getElementById("ui")!), weather: () => weather.kind, hour: () => time.hour, digest: () => fetchDigest(netUrl),
    face: (at) => { walker.talkingTo = at; }, portrait,
    player: () => (!walker.enabled || walker.sport || document.querySelector<HTMLElement>(".u-screen")?.hidden === false ? null : {
      ...walker.pose, dancing: walker.netState.emote === "dance", flying: walker.flying, riding: walker.riding, swimming: walker.swimming, disguised: walker.disguised, squirrel: !!walker.squirrel, seated: !!walker.sitting,
    }),
  }));
  seatOccupied = (x, y, z) => net.furnitureOccupied(x, y, z) || roomPeople.occupies(x, y, z) || standCrowd.occupies(x, y, z) || professors.occupies(x, y, z) || (!walker.indoors && (crowd.chairReserved(x, y, z) || crowd.seatTaken(x, z)));
  game.add(new Furniture(scene, input, game.events, walker,
    () => walker.indoors ? buildingAccess.furnitureSeats : [...(trees?.seats ?? []), ...(siteProps?.seats ?? []), ...(park?.seats ?? []), ...crowd.furnitureSeats, ...buildingAccess.rooftopSeats, ...buildingSeats],
    (x, y, z) => seatOccupied(x, y, z),
  ));
  for (const q of LECTURES) { // before Rides, whose keys a video uses while you sit
    const room = game.add(q.format === "video" ? new LectureHall(scene, input, game.events, walker, save.settings, () => game.paused, q) : new LiveClass(scene, game.events, () => walker.pose, q));
    if (import.meta.env.DEV) Object.assign(window, { [q.format === "video" ? "lecture" : "liveClass"]: room });
  }
  game.add(new BullGame(scene, game.events, input, walker, () => buildingAccess.furnitureSeats, () => walker.reduceMotion || stillPlease.matches));
  const laptops = game.add(new Laptops(scene, input, game.events, walker, () => walker.indoors ? buildingAccess.furnitureSeats : buildingSeats,
    { name: () => net.name, capture: () => { if (!document.pointerLockElement) safeRequestPointerLock(canvas); } })); // after the walker, whose camera it borrows
  if (import.meta.env.DEV) Object.assign(window, { laptops });
  if (ambient) game.add(new FeedSquirrel(scene, game.events, input, walker, ambient, groundAt)); // before Rides, which takes every E tap
  const rides = game.add(new Rides(scene, input, walker, SPAWN, driveSurface, props?.racks, traffic, (x, z, y) => {
    const q = colliders.resolve(x, z, CONFIG.rides.clearR, y, false);
    return q.x === x && q.z === z;
  }, game.events));
  shuttle.releaseRide = () => !!rides.release();
  spawnTargets = { traffic, rides, helicopter };
  if (lighting.cascaded) game.add({ update: () => lighting.setCasters(walker.avatarView.meshes, rides.shadowRoot) });
  traffic.onEject = (x, z, car) => crowd.recruit(x, z, { door: () => traffic.door(car), enter: () => traffic.resume(car) });
  crowd.playerInCar = () => rides.driving;
  net.fsae = {
    mine: () => rides.drivingFsae,
    yield: () => rides.pullOut(walker.pose.x, walker.pose.z),
    follow: (p, dt) => traffic.followFsae(p, dt),
    rest: (at) => traffic.restFsae(at),
  };
  rides.seats = { offer: () => net.seatOffer(), action: () => net.seatAction() };
  dismountOnHit = () => rides.pullOut(walker.pose.x, walker.pose.z);
  rides.riders = { near: (x, z, range, y) => crowd.riderNear(x, z, range, y), unseat: (i) => crowd.unseat(i) };
  crowd.carSpeed = () => walker.motion.hs;
  crowd.pullOut = (x, z) => rides.pullOut(x, z);
  game.add(new WheelTrails(scene, walker, { snowCover: () => weather.groundSnowCover, rain: () => weather.rainAmount, rideKind: () => rides.rideKind, fsae: () => rides.drivingFsae, heightAt: driveSurface })); // snow tracks and rain spray behind the wheels
  const modeSwitch = game.add(new ModeSwitch(game.events, input, walker, rides, () => drone, scene, meteor, () => race.running)); // keys 1 to 7: on foot, bike, squirrel, car, scooter, drone, web swing. Holding 2 or 5 picks the type
  walkOnFoot = () => modeSwitch.select("walk");
  addKickHud(game.events, modeSwitch.dock, () => walker.reduceMotion);
  addDiscHud(game.events, modeSwitch.dock);
  addHoopHud(game.events, modeSwitch.dock);
  addVolleyHud(game.events, modeSwitch.dock);
  addPongHud(game.events, () => walker.reduceMotion);
  addRaceHud(game.events, modeSwitch.dock);
  menus.escapeHook = () => modeSwitch.escape(); // Esc lands the drone instead of pausing; the sports games stay on behind the pause menu
  task("crowd", "done");
  for (const system of [lamps?.system, floods?.system, buildings?.visibility, props, siteProps, trees, grass, ambient, squirrels]) if (system) game.add(system);
  progress(2);

  task("area", "start");
  warmReady = () => (streamer?.areaReady ?? true) && (grass?.ready ?? true);
  await game.warmUp(warmReady);
  task("area", "done");
  if (terrain) ground.dispose();
  startupComplete = true;
  parkPlayer();
  progress(3);
}

game.start();
void prepareWorld().catch((error: unknown) => {
  console.error("Could not prepare the starting area", error);
  startupComplete = true;
  parkPlayer();
  progress(3);
});

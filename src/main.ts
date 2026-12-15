import { groundSnowAt, isGroundSnowMaterial } from "./world/snowPlugin";
import { isMountedHit, isSlapHit } from "./player/mountedStrike";
import { EmoteWheel } from "./ui/emoteWheel";
import { Color3, Color4, MeshBuilder, StandardMaterial } from "@babylonjs/core";
import { chunkOf } from "../shared/coords";
import { chunkKey } from "./world/chunkStreamer";
import { PLAYER_SPAWN, SPAWN } from "../shared/world";
import { CONFIG } from "./core/config";
import { LOAD_TASKS, type LoadTaskId, type LoadTaskState } from "./core/loadTasks";
import { Game } from "./core/game";
import { Input } from "./core/input";
import { Walker } from "./player/walker";
import { chunkAvailable } from "./ui/mapMath";
import { SafeGround } from "./systems/safeGround";
import { BuildingAccess } from "./systems/buildingAccess";
import { SoloModes } from "./systems/soloModes";
import { SnowFight } from "./systems/snowFight";
import { Snowballs } from "./systems/snowballs";
import { Lighting } from "./systems/lighting";
import { Colliders } from "./props/colliders";
import { PostProcess } from "./systems/postProcess";
import { nightAmount } from "./world/nightMath";
import { skyState } from "./world/sky";
import { Quality, resolveTier, tierSettings } from "./systems/quality";
import { AmbientAudio } from "./systems/ambientAudio";
import { PlayerAudio } from "./systems/playerAudio";
import { SkyTraffic } from "./systems/skyTraffic";
import { Weather } from "./systems/weather";
import type { WeatherKind } from "./world/weatherMath";
import { loadLamps } from "./world/lamps";
import { loadStreetProps } from "./world/streetProps";
import { loadCylinderInPrism } from "./world/cylinderInPrism";
import { Rides } from "./systems/rides";
import { Traffic } from "./systems/traffic";
import { Net } from "./systems/net";
import { Chat } from "./ui/chat";
import { OnlineList } from "./ui/online";
import { fetchStatus, npcScale } from "./net/lobby";
import { buildRoadNet, type Road } from "./props/roadMath";
import { roadTest, pavedTop } from "./props/roadSurface";
import { findJunctions, lightFor } from "./props/junctions";
import { Signals } from "./world/signals";
import { Drone } from "./systems/drone";
import { SquirrelActions } from "./player/squirrelActions";
import { loadGoldenSquirrels } from "./systems/goldenSquirrels";
import { Helicopter } from "./systems/helicopter";
import { zepposHeliPad } from "./props/heliPad";
import { DebugOverlay } from "./ui/debugOverlay";
import { loadBuildingChunks } from "./world/buildings";
import { terrainSurfaceAt } from "./world/buildingFacadeGrade";
import { peabodyPedestrianFloor } from "./world/peabodyBridgeLayout";
import { buildPeabodyBridge } from "./world/peabodyBridge";
import { loadPathChunks } from "./world/paths";
import { loadTerrain } from "./world/terrain";
import { ChunkManager } from "./world/chunkManager";
import { loadTrees } from "./world/trees";
import { loadGrass } from "./world/grass";
import { loadAmbientLife } from "./systems/ambientLife";
import { Furniture } from "./systems/furniture";
import { sameSeat } from "./props/furnitureSeats";
import { Crowd } from "./systems/crowd";
import { funSettings, loadSave } from "./core/save";
import { Hud } from "./ui/hud";
import { mixLevel } from "./core/mixer";
import { Crosshair } from "./ui/crosshair";
import { TouchControls } from "./ui/touch";
import { LoadingScreen } from "./ui/loading";
import { Menus, type MenuHost } from "./ui/menus";
import { Backdrop } from "./ui/backdrop";
import { MapData } from "./ui/mapView";
import { LandmarkDiscovery } from "./systems/landmarks";
import { TimeOfDay } from "./systems/timeOfDay";

const canvas = document.getElementById("game") as HTMLCanvasElement;
const game = new Game(canvas);
const { scene } = game;

// Placeholder world until terrain chunks land (P1-2): flat ground, sky color, light.
scene.clearColor = new Color4(0.55, 0.75, 0.95, 1);

const ground = MeshBuilder.CreateGround("ground", { width: 2000, height: 2000 }, scene);
const mat = new StandardMaterial("grass", scene);
mat.diffuseColor = new Color3(0.3, 0.5, 0.25);
ground.material = mat;
ground.checkCollisions = true;

let streamer: ChunkManager | null = null; // set once terrain is loaded
const input = new Input(canvas);
input.setEnabled(false);
const walker = game.add(new Walker(scene, input, { x: PLAYER_SPAWN.x, y: 0, z: PLAYER_SPAWN.z }));
walker.enabled = false;
game.add(new DebugOverlay(game, input, {
  chunks: () => streamer?.loadedCount ?? 0,
  position: () => ({ x: walker.body.position.x, y: walker.body.position.y - CONFIG.student.height / 2, z: walker.body.position.z }),
}));
if (import.meta.env.DEV) Object.assign(window, { game, walker, streamerStats: (reset = false) => streamer && (reset && (streamer.maxFrameMs = streamer.maxOpMs = 0), { loaded: streamer.loadedCount, maxOpMs: streamer.maxOpMs, maxFrameMs: streamer.maxFrameMs, layerMs: streamer.layerMs }) }); // console debugging only
new LoadingScreen(game.events);
const save = loadSave();
// All players join the shared lobby. ?mp can point the game to a local relay.
const query = new URLSearchParams(location.search), netUrl = query.get("mp") ?? CONFIG.net.url;
const shotMode = query.has("shot"), shotPlanting = query.has("planting"); // e2e captures skip ambient actors unless planting evidence is requested
const online = new OnlineList();
const net = game.add(new Net(scene, walker, { url: netUrl, name: (query.get("name") ?? save.name ?? "").trim() || `Student${Math.floor(Math.random() * 900 + 100)}`, look: save.look }));
let snowballs: Snowballs | undefined;
const snowOnGround = (): boolean => weather.groundSnowCover >= CONFIG.snow.pickupSnowMin;
walker.snowPickupLook = () => net.online && snowOnGround() && !walker.indoors && !walker.riding && !walker.squirrel;
let crowdScale = 1, setCrowdScale: ((scale: number) => void) | null = null;
net.onChange = (others, on) => { // each player who joins takes some of your crowd away
  online.set(net.name, on ? others : null);
  crowdScale = on ? npcScale(others.length, CONFIG.net.npcBase, CONFIG.net.npcStep, CONFIG.net.npcMin) : 1;
  setCrowdScale?.(crowdScale);
  walker.noFly = on;
  if (on) walker.flying = false;
  time.synced = on; // everyone in a room sees the same time of day
  weather.synced = on; // and the same weather
  if (on) weather.setWeather(null);
  else snowballs?.clear();
};
let dismountOnHit: (() => void) | undefined;
net.onHit = (yaw, move) => {
  if (isMountedHit(move) && walker.enabled && walker.ridingTwoWheeler) dismountOnHit?.();
  if (walker.hit(yaw, move)) game.events.emit("bop", { slap: isSlapHit(move) });
};
net.onQuota = () => game.events.emit("toast", { title: "Multiplayer quota reached", body: "Solo play is available until the quota resets at midnight UTC." });
game.add(new AmbientAudio(game.events, save.settings.volume * mixLevel(save.settings.mix, "ambience")));
let drone: Drone | null = null; // built later during loading
const hud = game.add(new Hud(game.events, { settings: save.settings, pose: () => walker.pose, weather: () => weather.kind, zoom: () => walker.spy, hintCtx: () => ({
  snowballs: net.online ? (snowballs?.holdingSnowball ? "held" : snowOnGround() ? "pickup" : undefined) : undefined, squirrel: !!walker.squirrel, indoors: walker.indoors, ride: walker.netState.ride, seated: walker.seated, heli: helicopter.seat, drone: drone?.active ?? false, flying: walker.flying, fun: funSettings(save),
}) }));
hud.minimap.others = () => net.positions;
const chat = new Chat({ send: (t) => net.say(t), setGameInput: (on) => input.setEnabled(on), name: () => net.name, menuOpen: () => document.querySelector<HTMLElement>(".u-screen")?.hidden === false });
net.onChat = (name, text) => chat.push(name, text);
game.events.on("screenChanged", ({ screen }) => { if (screen !== "none") chat.close(); }); // a menu and the chat box are never open together
game.add(new EmoteWheel(
  () => input.active && walker.canSit && document.querySelector<HTMLElement>(".u-screen")?.hidden === true,
  (emote) => walker.playEmote(emote),
));
new TouchControls(input);
game.add(new Crosshair(() => walker.webAim, () => walker.webMarkers));
const helicopter = game.add(new Helicopter(scene, game.events, input, walker, (x, z) => groundAt(x, z), save.settings.volume * mixLevel(save.settings.mix, "helicopters")));
helicopter.attach(net);
const buildingAccess = game.add(new BuildingAccess(scene, input, walker, game.events));
let groundAt: (x: number, z: number) => number = () => 0; // swapped for the terrain once it loads
let mapInfo: ReturnType<MenuHost["map"]> = null;
const backdrop = game.add(new Backdrop(walker, PLAYER_SPAWN, (x, z) => groundAt(x, z)));
let startupComplete = false;
const startTitleTour = (): void => {
  input.setEnabled(false);
  streamer?.retainArea(walker.pose);
  backdrop.start();
};
let played = false;
game.add(new Menus(game.events, save, canvas, {
  backdrop: (on) => {
    if (on) {
      if (startupComplete) startTitleTour();
    } else {
      played = true;
      backdrop.stop();
      streamer?.releaseArea();
      input.setEnabled(true);
    }
  },
  front: (on) => {
    if (on && backdrop.active) {
      backdrop.hold();
      if (!played) walker.placeAt(PLAYER_SPAWN.x, groundAt(PLAYER_SPAWN.x, PLAYER_SPAWN.z), PLAYER_SPAWN.z, PLAYER_SPAWN.yaw); // later visits dress you where you left off
    }
    walker.showFront(on);
  },
  look: (l) => { walker.setLook(l); net.setLook(l); },
  multiplayer: {
    state: () => net.lobbyState,
    count: async () => {
      const status = await fetchStatus(netUrl, CONFIG.net.lobby);
      return status && status !== "quota" ? status.online : null;
    },
    join: (name) => net.join(CONFIG.net.lobby, query.get("name")?.trim() || name),
    leave: () => net.leave(),
  },
  orbit: (turn, tip, zoom, panX, panY) => walker.orbitFront(turn, tip, zoom, panX, panY),
  squirrel: (build) => {
    walker.setSquirrel(build);
    game.events.emit("modeChanged", { mode: build === null ? "student" : "squirrel" });
  },
  map: () => mapInfo,
  pose: () => walker.pose,
  others: () => net.positions,
  weather: { get: () => weather.forcedKind, set: (k) => weather.setWeather(k as WeatherKind | null) },
  time: { hour: () => time.hour, set: (h) => time.set(h), frozen: () => time.frozen, setFrozen: (on) => { time.frozen = on; } },
  teleport: (x, z) => {
    if (walker.indoors) return "Step outside first";
    walker.placeAt(x, groundAt(x, z) + 0.3, z, walker.pose.yaw);
    return null;
  },
}));
game.add({ // K: reset when stuck, to the closest open ground, or the inside of the entrance when indoors
  update: () => {
    if (!input.pressed("KeyK")) return;
    if (walker.indoors) { buildingAccess.respawnInside(); return; } // back to the inside of the door you came in by
    const p = walker.body.position, spot = mapInfo?.data.landing(p.x, p.z, (x, z) => chunkAvailable(mapInfo!.available, x, z)) ?? { x: p.x, z: p.z };
    walker.placeAt(spot.x, groundAt(spot.x, spot.z) + 0.3, spot.z, walker.pose.yaw);
  },
});
const discovery = game.add(new LandmarkDiscovery(game.events, save.discovered, () => walker.body.position));
if (CONFIG.features.soloModes) game.add(new SoloModes(game.events, input, discovery, save, () => walker.body.position));
const time = game.add(new TimeOfDay(game.events, save.timeOfDay));
if (import.meta.env.DEV) Object.assign(window, { net, time });
const tier = resolveTier(save.settings.quality);
const lighting = game.add(new Lighting(scene, time, () => walker.body.position, tierSettings(tier).shadowMapMul, tierSettings(tier).cascades, tierSettings(tier).shadows));
const weather = game.add(new Weather(scene, lighting));
if (import.meta.env.DEV) Object.assign(window, { setWeather: (k: "clear" | "cloudy" | "rain" | "fog" | "snow" | null) => weather.setWeather(k), snapWeather: (k: "clear" | "cloudy" | "rain" | "fog" | "snow") => weather.snapWeather(k) });
// Pipeline needs the camera, so it comes after the walker. Other cameras (drone) attach themselves.
const post = new PostProcess(scene, walker.camera);
if (import.meta.env.DEV) Object.assign(window, { postFx: (on?: boolean) => post.setEnabled(on ?? !post.enabled) });
game.add({ update: () => post.setNight(walker.indoors ? 0 : nightAmount(skyState(time.hour).elevationDeg)) }); // bloom and exposure rise after dark
game.events.on("indoorsChanged", ({ indoors }) => lighting.setIndoors(indoors));
const colliders = new Colliders();
game.add(new SkyTraffic(scene, game.events, save.settings.volume * mixLevel(save.settings.mix, "helicopters"), () => ({ x: walker.body.position.x, y: walker.body.position.y, z: walker.body.position.z }), () => time.hour));
walker.colliders = colliders;
game.add(new PlayerAudio(game.events, save.settings.volume, save.settings.mix, () => walker.motion, () => walker.body.position, colliders, () => walker.indoors));
const quality = game.add(new Quality(game.engine, post));
quality.apply(tier, save.settings.resolution);
walker.sensitivityScale = save.settings.sensitivity;
walker.fovDeg = save.settings.fov ?? CONFIG.camera.fovThirdDeg;
walker.speedFovOn = save.settings.speedFov !== false; // on unless turned off in the settings
walker.setFirstPerson(save.settings.firstPerson, true);
walker.setFun(funSettings(save));
game.events.on("pauseChanged", (p) => { if (!p.paused) input.clearTaps(); });
const setRenderDistance = (chunks: number): void => { // fog ends inside the streamed edge, so scale it with the radius
  if (streamer) streamer.loadRadius = chunks;
  lighting.fogMul = chunks / CONFIG.streaming.loadRadiusChunks;
};
setRenderDistance(save.settings.renderDistance ?? CONFIG.streaming.loadRadiusChunks);
game.events.on("settingsChanged", (s) => { setRenderDistance(s.renderDistance ?? CONFIG.streaming.loadRadiusChunks); walker.setFun(s.fun ?? funSettings(save)); walker.sensitivityScale = s.sensitivity; walker.fovDeg = s.fov ?? CONFIG.camera.fovThirdDeg; walker.speedFovOn = s.speedFov !== false; quality.apply(resolveTier(save.settings.quality), save.settings.resolution); });
game.events.emit("modeChanged", { mode: "student" });
const progress = (done: number): void => game.events.emit("loadProgress", { done, total: 3 });
progress(0);

const task = (id: LoadTaskId, state: LoadTaskState): void => game.events.emit("loadTask", { id, state });
if (shotMode) for (const id of ["lamps", "props", "trees", "grass", "ambient", "crowd"] as const) {
  if (id === "trees" && shotPlanting) continue;
  task(id, "start");
  task(id, "done");
}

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
  const heightAt = terrain?.heightAt;
  if (heightAt) {
    groundAt = heightAt;
    buildPeabodyBridge(scene, heightAt);
  }
  if (import.meta.env.DEV) Object.assign(window, { heightAt: groundAt }); // screenshot cameras sit relative to ground
  walker.placeAt(PLAYER_SPAWN.x, groundAt(PLAYER_SPAWN.x, PLAYER_SPAWN.z), PLAYER_SPAWN.z, PLAYER_SPAWN.yaw);
  progress(1);

  let blocked = (_x: number, _z: number, _y: number) => false;
  let fittedFloorAt = (_x: number, _z: number) => -Infinity;
  const [buildings, paths, lamps, props, trees, grass, ambient, map, squirrels] = await Promise.all([
    startupAsset("buildings", () => loadBuildingChunks(scene, groundAt, (b) => { discovery.setBuildings(b); const z = b.find((x) => x.name === "Nicolas S. Zeppos College"); if (z) helicopter.setPad(zepposHeliPad(z.footprint, groundAt)); }, (key, doors) => buildingAccess.setChunk(key, doors),
      (obstacles, surfaces) => { blocked = obstacles; fittedFloorAt = surfaces; })),
    startupAsset("paths", () => loadPathChunks(scene, heightAt)),
    shotMode ? null : startupAsset("lamps", () => loadLamps(scene, heightAt, colliders)),
    shotMode ? null : startupAsset("props", () => loadStreetProps(scene, heightAt, colliders)),
    shotMode && !shotPlanting ? null : startupAsset("trees", () => loadTrees(scene, heightAt, tierSettings(tier).lodMul, colliders, tierSettings(tier).shadows)),
    shotMode ? null : startupAsset("grass", () => loadGrass(scene, heightAt)),
    shotMode ? null : startupAsset("ambient", () => loadAmbientLife(scene, groundAt, () => walker.body.position, () => time.hour)),
    terrain ? startupAsset("map", () => MapData.load(terrain.available)) : null,
    shotMode ? null : loadGoldenSquirrels(scene, game.events, save, groundAt, () => walker.body.position),
  ]);

  if (terrain) loadCylinderInPrism(scene, groundAt, colliders);
  if (terrain) {
    const layers = [terrain.layer, buildings, paths].filter((layer) => layer !== null);
    streamer = game.add(new ChunkManager(() => walker.body.position, terrain.available, layers));
    streamer.loadRadius = save.settings.renderDistance ?? CONFIG.streaming.loadRadiusChunks;
    game.add(new SafeGround(walker, terrain.available, terrain.heightAt));
    if (map) { mapInfo = { data: map, available: terrain.available }; hud.minimap.setData(map); }
  }
  if (CONFIG.features.soloModes) game.add(new SnowFight(scene, game.events, input, walker, save, groundAt));
  snowballs = game.add(new Snowballs(scene, input, game.events, walker, groundAt, {
    connected: () => net.online,
    canThrow: () => input.active && walker.enabled && !walker.down && !walker.indoors && !walker.riding
      && !walker.flying && !walker.squirrel
      && document.querySelector<HTMLElement>(".u-screen")?.hidden === true,
    snowAt: (material, x, z, up) => isGroundSnowMaterial(material) ? groundSnowAt(weather.groundSnowCover, x, z, up) : 0,
    broadcast: (shot) => net.throwSnowball(shot),
    contact: (from, to, limit, thrower) => net.snowballContact(from, to, limit, thrower),
    hit: (id, yaw) => net.snowballHit(id, yaw),
  }));
  net.onSnowThrow = (shot) => snowballs?.receive(shot);
  drone = game.add(new Drone(scene, game.events, input, walker, groundAt));
  if (!shotMode) {
  task("crowd", "start");
  await new Promise<void>((r) => requestAnimationFrame(() => r())); // let the checklist paint before the synchronous build
  const bridgeFloor = terrain ? peabodyPedestrianFloor(groundAt) : () => -Infinity;
  const ways = await fetch("/world/paths.json").then((r) => r.json() as Promise<(Road & { kind: string; area?: boolean })[]>).catch(() => []);
  const roads = ways.filter((r) => r.kind === "road" && !r.area);
  const onStreet = roadTest(roads, CONFIG.traffic.minRoadWidth);
  const junctions = findJunctions(roads);
  const paved = pavedTop(ways, groundAt);
  walker.paved = paved;
  const signals = game.add(new Signals(scene, junctions, (x, z) => terrainSurfaceAt(groundAt, x, z), roadTest(roads), colliders));
  const crowd = game.add(new Crowd(scene, (x, z) => terrainSurfaceAt(groundAt, x, z), () => walker.body.position, colliders, (x, z) => {
    if (!terrain) return true;
    const { cx, cz } = chunkOf({ x, z });
    return terrain.available.has(chunkKey(cx, cz));
  }, blocked, (x, z) => Math.max(bridgeFloor(x, z), fittedFloorAt(x, z), paved(x, z)),
  buildRoadNet(ways.filter((r) => r.kind === "sidewalk" && !r.area && r.points.length > 1)), (from, to) => {
    if (!onStreet(to.x, to.z) || onStreet(from.x, from.z)) return true; // only stepping off the curb waits
    const j = junctions.find((q) => q.signal && Math.hypot(q.x - to.x, q.z - to.z) < q.radius + 6);
    return !j || lightFor(j, Math.atan2(to.x - from.x, to.z - from.z), signals.time) === "green"; // walk with the parallel traffic
  }, () => time.hour, () => buildingAccess.doors, ways.filter((r) => r.kind === "lawn" && r.area).map((r) => r.points as [number, number][]), { steps: ways.filter((r) => r.kind === "steps").map((r) => r.points as [number, number][]), plazas: ways.filter((r) => r.kind === "plaza" && r.area).map((r) => r.points as [number, number][]) }));
  colliders.addDynamic(crowd.colliderSource);
  const P = CONFIG.avatar;
  const actions = new SquirrelActions();
  game.add({ update(dt) {
    actions.tick(dt);
    walker.squirrelBoost = actions.boosted;
    if (!walker.squirrel || !walker.enabled || walker.indoors || drone?.active) return;
    const body = input.pressed("Mouse0") || input.pressed("KeyF")
      ? actions.bite(() => { const { x, y, z } = walker.pose; return crowd.bite(x, y, z); })
      : input.pressed("KeyX") ? actions.search(walker.pose, props?.bins ?? [])
      : input.pressed("KeyB") ? actions.eat() : null;
    if (body) game.events.emit("toast", { title: "Squirrel business", body });
  } });
  walker.punchTarget = (x, y, z) => net.inReach(x, y, z) ?? crowd.inReach(x, y, z); // other players are fair game too
  walker.onPunch = (x, z, yaw, move) => { if (net.strike(x, walker.pose.y, z, yaw, move, P.punch.reach, P.punch.coneCos) || crowd.punch(x, z, yaw, move)) game.events.emit("bop", { slap: move === 2 }); };
  walker.onMountedHit = (x, y, z, yaw, move) => {
    const M = P.mountedStrike;
    if (net.strike(x, y, z, yaw, move, M.reach, M.coneCos) || crowd.mountedHit(x, y, z, yaw, move)) {
      game.events.emit("bop", { slap: isSlapHit(move) });
    }
  };
  walker.onRam = (x, z, yaw, speed) => { if (net.strike(x, walker.pose.y, z, yaw, P.ram.launch, P.ram.reach, 0) || crowd.ram(x, z, yaw, speed)) game.events.emit("bop", { slap: false }); };
  drone.blast = (x, z, r) => crowd.blast(x, z, r);
  crowd.rain = () => weather.rainAmount;
  crowd.snow = () => weather.snowAmount;
  setCrowdScale = (scale) => { crowd.scale = scale; };
  setCrowdScale(crowdScale);
  if (import.meta.env.DEV) Object.assign(window, { crowd });
  crowd.playerPunching = () => walker.punching;
  crowd.playerDown = () => walker.down;
  crowd.onHitBack = (yaw, move) => { if (walker.hit(yaw, move)) game.events.emit("bop", { slap: move === 2 }); };
  const traffic = game.add(new Traffic(scene, roads, (x, z) => terrainSurfaceAt(groundAt, x, z), () => walker.body.position, crowd.colliderSource, (x, z) => {
    const { cx, cz } = chunkOf({ x, z });
    return !terrain || terrain.available.has(chunkKey(cx, cz));
  }, junctions, () => signals.time));
  colliders.addDynamic(traffic.colliderSource);
  game.add({ update: () => { traffic.speedMul = 1 - CONFIG.weather.snow.carSlow * weather.snowAmount; } });
  traffic.onHonk = (x, z) => game.events.emit("honk", { x, z });
  crowd.playerUsesChair = (x, y, z) => {
    const seat = walker.sitting;
    return (seat?.kind === "chair" && sameSeat(seat, { x, y, z })) || net.furnitureOccupied(x, y, z);
  };
  game.add(new Furniture(scene, input, game.events, walker,
    () => walker.indoors ? buildingAccess.furnitureSeats : [...(trees?.seats ?? []), ...crowd.furnitureSeats],
    (x, y, z) => net.furnitureOccupied(x, y, z) || (!walker.indoors && crowd.chairReserved(x, y, z)),
  ));
  const rides = game.add(new Rides(scene, input, walker, SPAWN, (x, z) => terrainSurfaceAt(groundAt, x, z), props?.racks, traffic, (x, z, y) => {
    const q = colliders.resolve(x, z, CONFIG.rides.clearR, y, false);
    return q.x === x && q.z === z;
  }, game.events));
  traffic.onEject = (x, z, car) => crowd.recruit(x, z, { door: () => traffic.door(car), enter: () => traffic.resume(car) });
  crowd.playerInCar = () => rides.driving;
  rides.seats = { offer: () => net.seatOffer(), action: () => net.seatAction() };
  dismountOnHit = () => rides.pullOut(walker.pose.x, walker.pose.z);
  rides.riders = { near: (x, z, range) => crowd.riderNear(x, z, range), unseat: (i) => crowd.unseat(i) };
  crowd.carSpeed = () => walker.motion.hs;
  crowd.pullOut = (x, z) => rides.pullOut(x, z);
  task("crowd", "done");
  }
  for (const system of [lamps?.system, props, trees, grass, ambient, squirrels]) if (system) game.add(system);
  progress(2);

  task("area", "start");
  await game.warmUp(() => (streamer?.areaReady ?? true) && (grass?.ready ?? true));
  task("area", "done");
  if (terrain) ground.dispose();
  startupComplete = true;
  startTitleTour();
  progress(3);
}

game.start();
void prepareWorld().catch((error: unknown) => {
  console.error("Could not prepare the starting area", error);
  startupComplete = true;
  startTitleTour();
  progress(3);
});

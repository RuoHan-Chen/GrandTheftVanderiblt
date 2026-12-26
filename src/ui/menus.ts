import { LOAD_TASKS } from "../core/loadTasks";
import { backTarget, escapeTarget, isSubScreen, type Screen } from "./menuNav";
import { MIX_KEYS, MIX_LABELS, mixLevel } from "../core/mixer";
import "./ui.css";
import credits from "../../CREDITS.md?raw";
import { CONFIG } from "../core/config";
import { formatClock, formatPlayed, loadPercent } from "./format";
import { WEATHER_KINDS, type WeatherKind } from "../world/weatherMath";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { keyLabel } from "../core/input";
import { defaultFun, funSettings, writeSave, type FunSettings, type FunToy, type SaveData } from "../core/save";
import { defaultLook, FACE_FIELDS, LOOK_FIELDS, LOOK_TOGGLES, normalizeLook, type Look, type RGB } from "../player/character";
import { effectiveRenderScale, STYLES } from "../systems/realismMath";
import { graphicsStyle, resolveTier, tierSettings } from "../systems/quality";
import { defaultRenderDistance, TIERS, type Tier } from "../systems/qualityMath";
import { DISGUISE_IDS, disguiseName, type Disguise } from "../player/disguise";
import { isTouchDevice, safeRequestPointerLock } from "./touch";
import { el, uiBox } from "./dom";
import { formatDistance } from "./waypointMath";
import type { SyncState } from "../systems/stats";
import type { Account } from "../core/account";
import { buildSignIn } from "./signIn";
import { buildPlanner } from "./npcPlanner";
import { campusTime } from "../net/campusTime";
import { allLandmarks } from "./landmarks";
import { buildCredits } from "./credits";
import type { LobbyState } from "../systems/net";
import { NAME_MAX, tidyName } from "../net/protocol";
import type { OtherPlayer } from "./mapMath";
import type { MapData, MapPose } from "./mapView";
import { buildWorldMap, type WaypointAccess } from "./worldMap";
import { buildRoster, fillRealOrBot, fillRoster } from "./online";
import { SPAWN_ROWS, type SpawnId } from "../systems/adminSpawn";
import { sendSuggestion } from "../core/suggestions";
import { buildGuide, type GuideView } from "./howToPlay";
import { guideSteps, newsSteps, newsView, NEWS_ID } from "./howToPlayData";
import { markSportGuideSeen, shouldShowSportGuide, sportGuideForMode, sportGuideHeading, sportGuideSteps, type SportGuideId } from "./sportGuides";

type Tab = "controls" | "graphics" | "sound" | "profile";
const TABS: readonly (readonly [Tab, string])[] = [["controls", "CONTROLS"], ["graphics", "GRAPHICS"], ["sound", "SOUND"], ["profile", "PROFILE"]];

// What the menus need from the rest of the game. main.ts supplies it so the menus never import the walker.
export interface MenuHost {
  account: Account;
  guestName: string;
  backdrop(on: boolean): void; // title screen camera
  front(on: boolean): void; // character screen camera
  orbit(turn: number, tip: number, zoom: number, panX: number, panY: number): void;
  frame(x: number, y: number, h: number): void; // Walker.frameFront
  look(l: Look): void;
  preview(face: "smile" | "talk"): void; // the character screen's avatar acts, only here
  multiplayer: { state(): LobbyState; count(): Promise<number | null>; join(): void; leave(): void };
  squirrel(build: number | null): void; // play as a squirrel of this build, or null for the student
  hyper: boolean; // the page is running the Hyper style, which only a reload turns on or off
  progress(): { found: number; total: number }; // places discovered, out of the named buildings
  syncState(): SyncState; // whether progress is reaching the account
  map(): { data: MapData; available: ReadonlySet<string>; open: ReadonlySet<string>; hasShuttle?: boolean } | null; // null until the world has loaded
  admin?: boolean;
  /** Admins only: spawn a vehicle in front of you. */
  spawn?: (id: SpawnId) => void;
  pose(): MapPose;
  teleport?: (x: number, z: number) => void;
  /** Map shuttle and PLAY in What's New: go on foot to a game. Unset while tag, a speed run or the helicopter has hold of the player. */
  travel?: (to: { x: number; z: number; yaw: number }) => void;
  /** Admins only: the hour and held weather (null: the schedule), for the whole room when online. */
  sky?: { hour(): number; weather(): WeatherKind | null; setHour(h: number): void; setWeather(k: WeatherKind | null): void };
  /** Admins only: pose as the Chancellor or Mr. C (null: your own look). */
  disguise?: { current(): Disguise; set(d: Disguise): void };
  race: NonNullable<Parameters<typeof buildWorldMap>[0]["race"]>;
  quest?: Parameters<typeof buildWorldMap>[0]["quest"];
  kicks: NonNullable<Parameters<typeof buildWorldMap>[0]["kicks"]>;
  discs: NonNullable<Parameters<typeof buildWorldMap>[0]["discs"]>;
  waypoint: WaypointAccess; // the one waypoint the map places and removes
  /** Where My NPC stands for a building and how it walks between two, for the planner's map. Null until the world has loaded. */
  npcRoutes(): { stand(building: string): { x: number; z: number } | null; route(a: string, b: string): readonly (readonly [number, number])[] | null } | null;
  others(): readonly OtherPlayer[]; // other players in the room, for the map
  me(): string | null; // your name while online, null when playing alone
  meId(): number; // your id in the room (it picks your map colour), 0 when not in one
}

// Fixed bindings shown on the Controls tab. The web swing keys above them can be rebound.
const KEYS: readonly (readonly [string, readonly (readonly [string, string])[]])[] = [
  ["Move", [["Forward", "W"], ["Back", "S"], ["Left", "A"], ["Right", "D"], ["Run", "L Shift"], ["Click (same as left click)", "J or R Shift"], ["Jump", "Space"], ...(CONFIG.features.flight ? [["Fly (C goes down)", "Backspace or Space twice"] as const] : []), ["Slide", "X"], ["Zoom (hold, wheel adjusts)", "C"], ["Punch (near someone)", "Left click or J"], ["Drift (in a car)", "Space"], ["Reset if stuck", "K"]]],
  ["Bike and scooter", [["Slap toward the camera side", "Left click or J"], ["Kick toward the camera side", "Right click"]]],
  ["Social", [["Invite someone near to tag", keyLabel(CONFIG.tag.inviteKey)], ["Sit or stand near a seat", "E"], ["Emote wheel", `Hold ${keyLabel(CONFIG.emotes.key)}`], ["Look down to pick up snow, then aim and throw", keyLabel(CONFIG.snow.throwKey)]]],
  ["Get around", [["Switch mode: on foot, bike, squirrel, car (near a road), scooter, drone, web swing, meteor", "1 to 8"], ["Pick the type of bike or scooter", "Hold 2 or 5, scroll"], ["Restore buildings (in meteor mode)", "N"], ["Door, ride, car, or helicopter", "E"], ["Call your bike", "B"], ["Honk (in a car)", "N"], ["Drone", "P"], ["First person", "V"], ["Swap shoulder", keyLabel(CONFIG.camera.rig.shoulderKey)]]],
  ["World", [["Open map (Enter sets or removes a waypoint)", "M"], ["Zoom the minimap", "= and -"], ["Copy a screenshot (without the HUD)", keyLabel(CONFIG.screenshot.key)]]],
];

// The web swing keys a player can rebind.
const SWING_KEYS: readonly (readonly [FunToy, string])[] = [["swing", "Web swing (left click works too)"], ["glider", "Glider (press in the air)"], ["dive", "Dive (hold in the air)"]];

const SAVE_NOTES: Record<SyncState, string> = {
  local: "Progress stays on this device outside production.",
  guest: "Saved on this device. Sign up to keep it.",
  saving: "Saving to your account...",
  saved: "Saved to your account.",
  failed: "Could not save to your account yet. It is kept on this device.",
};

const css = (c: RGB): string => `rgb(${c.map((v) => Math.round(v * 255)).join(",")})`;

// Pure fun-settings edits. Each returns a new object and never mutates its input.
export const setKey = (f: FunSettings, toy: FunToy, code: string | null): FunSettings => ({ ...f, keys: { ...f.keys, [toy]: code } });
export const resetKeys = (f: FunSettings): FunSettings => ({ ...f, keys: defaultFun().keys });

// Title screen, settings panel, map, character screen, credits. Esc opens and backs out, M the map.
export class Menus implements System {
  readonly runWhenPaused = true;
  private lockOpenedAt = -1e9;
  private escapeAt = -1e9;
  /** Asked first when Esc is pressed in the world. Returns true when it used the press (the drone lands), so the pause menu stays shut. */
  escapeHook: (() => boolean) | null = null;
  private readonly root = uiBox("u-screen");
  private screen: Screen = "none";
  private back: Screen = "settings"; // where sub screens return to
  private inTitle = true; // the title and its sub screens leave the world running behind them
  private tab: Tab = "controls";
  private stopCapture: (() => void) | null = null;
  private look: Look;
  private fading = false;
  private ready = false; // the world is loaded
  private tasksDone = 0;
  private areaPart = 0;
  private displayedConnection: LobbyState | null = null;
  private joiningFromTitle = false;
  private guide: GuideView | null = null;
  private sportGuideId: SportGuideId | null = null;
  private pendingSportGuide: SportGuideId | null = null;

  constructor(private readonly events: EventBus, private readonly save: SaveData, private readonly canvas: HTMLCanvasElement, private readonly host: MenuHost) {
    events.on("fade", ({ on }) => {
      this.fading = on;
      if (!on && this.pendingSportGuide) {
        const id = this.pendingSportGuide;
        this.pendingSportGuide = null;
        this.openSportGuide(id);
      }
    });
    this.look = { ...normalizeLook(save.look), build: defaultLook().build };
    this.root.hidden = true;
    document.body.classList.add("is-title"); // keep the HUD off until the title is dismissed, loading screen included
    host.backdrop(true);
    host.look(this.look);
    host.account.onChange = () => {
      const name = tidyName(host.account.name);
      events.emit("accountChanged", { name: name || null });
    };
    // The title is up at once; Play and the character screen wait for the world, with the progress on the Play button.
    events.on("loadTask", ({ state }) => {
      if (state !== "done") return;
      this.tasksDone++;
      this.updateLoading();
    });
    events.on("areaLoaded", ({ part }) => { this.areaPart = part; this.updateLoading(); });
    events.on("loadProgress", ({ done, total }) => {
      if (this.ready || !(total > 0) || done < total) return;
      this.ready = true;
      if (this.screen === "title") this.show("title");
      else this.events.emit("screenChanged", { screen: this.screen }); // systems built during loading missed the screen that is up
    });
    this.show("title");
    events.on("openScreen", ({ screen }) => { if (this.screen === "none") this.show(screen); else if (screen === this.screen) this.resume(); });
    events.on("modeStarted", ({ kind }) => {
      const id = sportGuideForMode(kind);
      if (id) this.openSportGuide(id);
    });
    events.on("sportGuide", ({ id }) => {
      const mapped = sportGuideForMode(id);
      if (mapped) this.openSportGuide(mapped);
    });
    // A click anywhere outside the settings panel (the game view, the gear) resumes.
    this.root.addEventListener("click", (e) => { if (this.screen === "settings" && e.target === this.root) this.resume(); });
    // Character screen camera: drags and scrolls on the world beside the panel move around the avatar.
    // Track pointer positions directly because touch PointerEvents leave movementX/Y at 0 or undefined.
    const world = (e: Event) => this.screen === "character" && e.target === this.root;
    const fingers = new Map<number, { x: number; y: number }>(); // one turns, two pinch to zoom and pan
    this.root.addEventListener("pointerdown", (e) => {
      if (!world(e)) return;
      this.root.setPointerCapture(e.pointerId);
      if (e.isPrimary) fingers.clear();
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    this.root.addEventListener("pointermove", (e) => {
      const was = fingers.get(e.pointerId);
      if (!world(e) || !was || !this.root.hasPointerCapture(e.pointerId)) return;
      const dx = e.clientX - was.x, dy = e.clientY - was.y, other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (other) {
        const zoom = Math.hypot(was.x - other.x, was.y - other.y) / Math.max(1, Math.hypot(e.clientX - other.x, e.clientY - other.y));
        const grow = 1 / zoom - 1, mx = (e.clientX + other.x) / 2 - this.frameMid.x, my = (e.clientY + other.y) / 2 - this.frameMid.y; // what is between the fingers stays there
        this.host.orbit(0, 0, zoom, (mx * grow - dx / 2) / innerHeight, (dy / 2 - my * grow) / innerHeight); // each finger reports its own half of the pan
      }
      else if (e.buttons & 2 || e.shiftKey) this.host.orbit(0, 0, 1, -dx / innerHeight, dy / innerHeight);
      else this.host.orbit(dx * 0.008, dy * 0.006, 1, 0, 0);
    });
    const endOrbit = (e: PointerEvent): void => { fingers.delete(e.pointerId); };
    window.addEventListener("resize", () => { if (this.screen === "character") this.frameCharacter(); });
    this.root.addEventListener("pointerup", endOrbit);
    this.root.addEventListener("pointercancel", endOrbit);
    this.root.addEventListener("wheel", (e) => { if (world(e)) { e.preventDefault(); this.host.orbit(0, 0, Math.exp(e.deltaY * 0.001), 0, 0); } }, { passive: false });
    this.root.addEventListener("contextmenu", (e) => { if (world(e)) e.preventDefault(); });
    events.on("landmarkFound", ({ id }) => {
      if (save.discovered.includes(id)) return;
      save.discovered = [...save.discovered, id];
      writeSave(save);
    });
    // Browsers swallow Esc while pointer-locked and just release the lock, so open settings on release.
    document.addEventListener("pointerlockchange", () => {
      // The dev tuning panel frees the mouse on purpose, so it does not open settings.
      if (!document.pointerLockElement && this.screen === "none" && !document.getElementById("tuning-panel") && !document.body.matches(".is-chatting, .is-laptop, .is-cafe")) {
        if (performance.now() - this.escapeAt < 100 || this.escapeHook?.()) { this.escapeAt = performance.now(); return; } // the Esc that freed the mouse landed the drone, not a pause
        this.lockOpenedAt = performance.now(); this.show("settings");
      }
    });
    window.addEventListener("keydown", (e) => {
      if (e.repeat || this.screen === "title" || this.screen === "connecting" || (this.inTitle && this.screen === "none")) return;
      if (e.code === "Escape" && performance.now() - this.lockOpenedAt < 100) return; // same Esc press already handled
      if ((this.screen === "howto" || this.screen === "news" || this.screen === "sport") && (e.code === "ArrowRight" || e.code === "ArrowLeft")) { this.guide?.go(e.code === "ArrowRight" ? 1 : -1); return; }
      if (e.code === "Escape" && this.screen === "none" && this.escapeHook?.()) { this.escapeAt = performance.now(); return; }
      let next: Screen | null = null;
      if (e.code === "Escape") next = escapeTarget(this.screen, this.back);
      else if (this.inTitle) return; // M only works in the world
      else if (e.code === "KeyM") next = this.screen === "map" ? "none" : "map";
      if (next === "none" && !this.inTitle) {
        // Back to the game. Taking the mouse can end with the browser freeing it again on this same Esc, which would open settings; mark the press as used so it does not.
        if (e.code === "Escape") this.escapeAt = performance.now();
        this.resume(); // take the mouse too, so there is no extra click
      }
      else if (next) this.show(next);
    });
  }

  // The settings panel and map leave the world running (no one hangs in midair while reading the map); the character screen, credits, and sport guide freeze it.
  // Game keys are off whenever any screen is open (main.ts, screenChanged).
  get paused(): boolean { return (this.screen === "character" || this.screen === "credits" || this.screen === "sport") && !this.inTitle; }

  private show(next: Screen): void {
    if (this.fading && this.screen === "none" && !this.inTitle) return;
    if (this.joiningFromTitle && next !== "connecting") {
      this.joiningFromTitle = false;
      this.host.multiplayer.leave();
    }
    const was = this.paused;
    this.stopCapture?.();
    if (this.screen === "character" && next !== "character") { // leaving the dressing room any way at all hands the camera back
      this.host.front(false);
      if (next === "title") this.host.backdrop(true); // and the title's camera tour picks up again
    }
    if (this.screen === "map" && next !== "map") this.fadeOutMap(); // the map fades away on its own copy while the next screen takes over at once
    if (isSubScreen(next) && !isSubScreen(this.screen)) this.back = backTarget(this.screen, this.inTitle); // remember where Back goes; a screen opened from the world (M, L) closes straight back to the game
    if (next !== "none" && document.pointerLockElement) document.exitPointerLock(); // M and L do not release the lock like Esc does, so the cursor stayed hidden
    this.screen = next;
    this.root.hidden = next === "none";
    this.root.className = `u-screen s-${next}${next === "title" ? " loading-menu-title-fit" : ""}`;
    document.body.classList.toggle("is-title", this.inTitle && next !== "none");
    this.root.replaceChildren();
    if (next !== "none") this.root.appendChild(this.build(next));
    if (next === "character") this.frameCharacter();
    this.events.emit("screenChanged", { screen: next });
    if (was !== this.paused) this.events.emit("pauseChanged", { paused: this.paused });
  }

  /** Move the open map into a throwaway layer that fades out and removes itself. */
  private fadeOutMap(): void {
    const view = this.root.firstElementChild;
    if (!view || !this.root.parentElement) return;
    const ghost = el("div", "u-screen s-map u-fadeout", "", this.root.parentElement);
    ghost.appendChild(view);
    setTimeout(() => ghost.remove(), 260);
  }

  private resume(): void {
    this.show("none");
    safeRequestPointerLock(this.canvas);
  }

  private play(): void {
    if (this.inTitle) {
      this.host.multiplayer.join();
      if (this.host.multiplayer.state() === "connecting") {
        this.joiningFromTitle = true;
        return;
      }
    }
    if (!this.canPlay) { this.show("connecting"); return; }
    this.enterWorld();
    if (this.screen === "none") safeRequestPointerLock(this.canvas);
  }

  private enterWorld(): void {
    this.joiningFromTitle = false;
    const view = this.inTitle ? newsView(this.save.newsSeen, this.save.newsCount, CONFIG.news.joins) : null; // PLAY from the in-game character screen is not a join
    this.inTitle = false;
    this.host.backdrop(false);
    if (view) { // Esc or DONE hands the mouse back
      this.save.newsSeen = NEWS_ID;
      this.save.newsCount = view;
      writeSave(this.save);
      this.back = "none";
      this.show("news");
    } else this.show("none");
  }

  private get canPlay(): boolean {
    const state = this.host.multiplayer.state();
    return state === "online" || state === "quota";
  }

  private btn(parent: HTMLElement, text: string, on: () => void, cls = ""): HTMLButtonElement {
    const b = el("button", `u-btn ${cls}`.trim(), text, parent);
    b.onclick = on;
    return b;
  }

  private build(s: Exclude<Screen, "none">): HTMLElement {
    if (s === "title") return this.titleScreen();
    if (s === "connecting") return this.connectionScreen();
    if (s === "account") return this.accountPanel();
    if (s === "settings") return this.settingsPanel();
    if (s === "map") return this.mapScreen();
    if (s === "character") return this.characterScreen();
    if (s === "howto") return this.howToPlayScreen();
    if (s === "suggest") return this.suggestionScreen();
    if (s === "npc") return this.npcScreen();
    if (s === "news") return this.newsScreen();
    if (s === "sport") return this.sportGuideScreen();
    const card = el("div", "u-panel u-card u-logcard u-creditcard");
    el("div", "u-lbl u-head", "Credits", card);
    card.appendChild(buildCredits(credits));
    this.btn(card, "BACK", () => this.show(this.back));
    return card;
  }

  private loadingPercent(): number {
    const area = CONFIG.ui.loadingAreaTasks;
    return Math.min(99, loadPercent(this.tasksDone + this.areaPart * area, Object.keys(LOAD_TASKS).length + area));
  }
  private updateLoading(): void {
    const play = this.screen === "title" ? this.root.querySelector(".u-btn.primary") : null;
    if (!(play instanceof HTMLElement) || this.ready || play.textContent === this.loadingLabel()) return;
    play.textContent = this.loadingLabel();
    play.style.setProperty("--load-progress", `${this.loadingPercent()}%`);
  }
  private loadingLabel(): string { return `LOADING ${this.loadingPercent()}%`; }

  private titleScreen(): HTMLElement {
    const box = el("div", "u-title-box");
    const mid = el("div", "u-title-mid", "", box);
    el("h1", "u-title", "Vanderbilt Simulator", mid);
    if (isTouchDevice()) el("p", "u-mobile-notice", "Works best on a laptop", mid);
    const menu = el("div", "u-menu", "", mid);
    const play = this.btn(menu, this.ready ? "PLAY" : this.loadingLabel(), () => { this.host.squirrel(null); this.play(); }, "primary");
    play.disabled = !this.ready;
    if (!this.ready) {
      play.classList.add("u-loading-button");
      play.style.setProperty("--load-progress", `${this.loadingPercent()}%`);
    }
    const refreshCount = async (): Promise<void> => {
      const count = await this.host.multiplayer.count();
      if (!play.isConnected || !this.ready) return;
      play.textContent = count === null ? "PLAY" : `PLAY · ${count} ONLINE`;
      setTimeout(() => { if (play.isConnected) void refreshCount(); }, CONFIG.net.statusPollSec * 1000);
    };
    void refreshCount();
    if (!isTouchDevice()) this.btn(menu, "HOW TO PLAY", () => this.show("howto"));
    if (this.ready) { // while loading, only the progress button, How to play and Contribute show
      this.btn(menu, "CUSTOMIZE CHARACTER", () => { this.host.squirrel(null); this.host.front(true); this.show("character"); });
      if (this.host.account.email) this.btn(menu, this.host.account.npc?.on ? "MY NPC" : "ADD NPC", () => this.show("npc")); // signed in players only: an NPC needs an account, and the planner needs the map
      this.btn(menu, "ADD SUGGESTION", () => this.show("suggest"));
    }
    this.btn(menu, "CONTRIBUTE", () => window.open("/contribute/", "_blank", "noopener")); // its own tab, to keep open beside a terminal
    el("div", "u-credit", "© OpenStreetMap contributors · Not affiliated with Vanderbilt University", box);
    return box;
  }

  private howToPlayScreen(): HTMLElement {
    const k = funSettings(this.save).keys, d = CONFIG.funMode.keys, name = (code: string | null, fallback: string) => (code ? keyLabel(code) : `${keyLabel(fallback)}?`);
    this.guide = buildGuide(guideSteps({ swing: name(k.swing, d.swing), glider: name(k.glider, d.glider), dive: name(k.dive, d.dive), map: keyLabel("KeyM") }), { onClose: () => this.show(this.back) });
    return this.guide.root;
  }

  private newsScreen(): HTMLElement {
    const k = funSettings(this.save).keys, d = CONFIG.funMode.keys;
    const steps = newsSteps({ swing: k.swing ? keyLabel(k.swing) : `${keyLabel(d.swing)}?`, glider: "", dive: "", map: keyLabel("KeyM") }, isTouchDevice());
    for (const s of steps) for (const f of s.figures) if (f.kind === "photo") new Image().src = f.src; // so a page flip does not wait on the picture
    const travel = this.inTitle ? undefined : this.host.travel;
    this.guide = buildGuide(steps, {
      onClose: () => (this.back === "none" ? this.resume() : this.show(this.back)),
      onPlay: travel && ((to) => { travel(to); this.resume(); }),
    }, "NEW THIS WEEK");
    return this.guide.root;
  }

  private openSportGuide(id: SportGuideId): void {
    if (this.inTitle || this.screen !== "none" || !shouldShowSportGuide(this.save.sportGuidesSeen, id)) return;
    if (this.fading) {
      this.pendingSportGuide = id;
      return;
    }
    this.save.sportGuidesSeen = markSportGuideSeen(this.save.sportGuidesSeen, id);
    writeSave(this.save);
    this.sportGuideId = id;
    this.back = "none";
    this.show("sport");
  }

  private sportGuideScreen(): HTMLElement {
    const id = this.sportGuideId ?? "kick";
    const steps = sportGuideSteps(id, isTouchDevice());
    for (const s of steps) for (const f of s.figures) if (f.kind === "photo") new Image().src = f.src;
    this.guide = buildGuide(steps, { onClose: () => (this.back === "none" ? this.resume() : this.show(this.back)) }, sportGuideHeading(id));
    return this.guide.root;
  }

  private suggestionScreen(): HTMLElement {
    const card = el("div", "u-panel u-card");
    const form = el("form", "", "", card);
    el("div", "u-lbl u-head", "ADD SUGGESTION", form);
    el("p", "auth-sub", "Got an idea, or a building that needs fixing? Tell us.", form);
    const L = CONFIG.suggestion;
    const field = (label: string, input: HTMLInputElement | HTMLTextAreaElement, id: string): void => {
      const box = el("div", "auth-field", "", form);
      el("label", "auth-label", label, el("div", "auth-labelrow", "", box)).htmlFor = id;
      input.id = id; input.classList.add("auth-input");
      box.appendChild(input);
    };
    const email = el("input", "", "", form), building = el("input", "", "", form), message = el("textarea", "u-suggest-text", "", form);
    email.type = "email"; email.placeholder = "you@example.com"; email.setAttribute("autocomplete", "email"); email.maxLength = L.emailMax;
    building.type = "text"; building.placeholder = "Optional, like Rand or Kirkland Hall"; building.maxLength = L.buildingMax;
    message.placeholder = "Your idea or request"; message.maxLength = L.messageMax; message.rows = 5;
    field("Your email", email, "suggest-email"); field("Building", building, "suggest-building"); field("Idea or request", message, "suggest-message");
    const note = el("div", "auth-msg", "", form);
    note.setAttribute("role", "status");
    const send = el("button", "auth-primary", "SEND", form);
    form.noValidate = true;
    form.oninput = () => { note.textContent = ""; note.classList.remove("ok"); };
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (send.disabled) return;
      send.disabled = true;
      send.textContent = "SENDING...";
      const result = await sendSuggestion({ email: email.value, building: building.value, message: message.value });
      send.disabled = false;
      send.textContent = "SEND";
      if (!form.isConnected) return;
      if (result.ok) { message.value = ""; building.value = ""; }
      note.textContent = result.ok ? "Thanks! We got it." : result.message;
      note.classList.toggle("ok", result.ok);
    };
    this.btn(card, "BACK", () => this.show("title"));
    card.onkeydown = card.onkeyup = (e) => { if (e.code !== "Escape") e.stopPropagation(); }; // typing M must not open the map
    queueMicrotask(() => { if (email.isConnected) email.focus(); });
    return card;
  }

  private connectionScreen(): HTMLElement {
    const state = this.displayedConnection = this.host.multiplayer.state();
    const card = el("div", "u-panel u-card");
    const labels: Record<LobbyState, string> = {
      connecting: "Connecting to the lobby…",
      online: "Connected to the lobby",
      full: "The lobby is full. Waiting for a spot…",
      unavailable: "The lobby is unreachable. Retrying…",
      quota: "The multiplayer quota has been reached. You can play solo until it resets.",
    };
    el("div", "u-lbl u-head", labels[state], card);
    this.btn(card, "MAIN MENU", () => this.returnToTitle());
    return card;
  }

  private returnToTitle(): void {
    this.joiningFromTitle = false;
    this.host.multiplayer.leave();
    this.inTitle = true;
    this.host.backdrop(true);
    this.show("title");
  }

  /** The panel on the right that settings and the account forms share. */
  private sidePanel(): HTMLElement {
    const card = el("div", "u-panel u-side");
    card.style.setProperty("--panel-w", `${CONFIG.ui.settingsPanelPx}px`);
    return card;
  }

  private accountPanel(): HTMLElement {
    const card = this.sidePanel();
    el("div", "u-body", "", card).appendChild(buildSignIn(this.host.account, () => this.show("settings")));
    this.btn(el("div", "u-foot", "", card), "BACK", () => this.show("settings"), "wide");
    card.onkeydown = card.onkeyup = (e) => { if (e.code !== "Escape") e.stopPropagation(); }; // typing M must not open the map
    return card;
  }

  private settingsPanel(): HTMLElement {
    const card = this.sidePanel();
    const head = el("div", "u-headrow", "", card);
    el("div", "u-lbl u-head", "SETTINGS", head);
    const credit = el("button", "u-link", "CREDITS", head);
    credit.onclick = () => this.show("credits");
    const tabs = el("div", "u-tabs", "", card);
    for (const [id, label] of TABS) {
      const t = el("button", "u-tab", label, tabs);
      t.setAttribute("aria-pressed", String(id === this.tab));
      t.onclick = () => { this.tab = id; this.show("settings"); };
    }
    const body = el("div", "u-body", "", card);
    if (this.tab === "controls") this.controlsTab(body);
    else if (this.tab === "graphics") this.graphicsTab(body);
    else if (this.tab === "sound") this.soundTab(body);
    else this.profileTab(body);
    const foot = el("div", "u-foot u-setfoot", "", card);
    this.btn(foot, "WHAT'S NEW", () => { this.back = "settings"; this.show("news"); }, "wide");
    this.btn(foot, "MAIN MENU", () => this.returnToTitle());
    this.btn(foot, "RESUME", () => this.resume(), "primary"); // the click is the user gesture pointer lock needs
    return card;
  }

  private npcScreen(): HTMLElement {
    const names = [...new Set(allLandmarks().map((l) => l.osmName))].sort();
    const leave = (): void => this.show("title");
    return buildPlanner({
      account: this.host.account, names, back: leave, today: () => campusTime(Date.now(), CONFIG.time.zone).weekday,
      stand: (b) => this.host.npcRoutes()?.stand(b) ?? null,
      route: (a, b) => this.host.npcRoutes()?.route(a, b) ?? null,
      makeMap: (plan) => {
        const info = this.host.map();
        return info ? buildWorldMap({ data: info.data, available: info.available, open: info.open, pose: () => this.host.pose(), others: () => [], waypoint: this.host.waypoint, plan, close: leave }) : null;
      },
    });
  }

  private profileTab(body: HTMLElement): void {
    const { email } = this.host.account, places = this.host.progress();
    el("div", "u-lbl u-sect", "NAME", body);
    const who = el("div", "u-sub", email ? `Signed in as ${email}` : `Playing as ${this.host.guestName}`);
    if (email) this.nameInput(body, who);
    body.appendChild(who);
    const actions = el("div", "u-foot", "", body);
    this.btn(actions, "EDIT CHARACTER", () => { this.host.squirrel(null); this.host.front(true); this.show("character"); });
    if (!email) this.btn(actions, "SIGN UP / SIGN IN", () => this.show("account"));
    else {
      const out = this.btn(actions, "LOG OUT", async () => {
        out.disabled = true;
        const result = await this.host.account.signOut();
        if (!result.ok) { out.disabled = false; who.textContent = result.message; }
        else if (this.screen === "settings") this.show("settings");
      });
    }
    el("div", "u-lbl u-sect", "STATISTICS", body);
    this.meter(body, "Places discovered", places.found, places.total);
    this.meter(body, "Golden squirrels", this.save.goldenSquirrels?.length ?? 0, CONFIG.goldenSquirrels.count);
    const tiles = el("div", "u-tiles", "", body);
    for (const [label, value] of [
      ["Time played", formatPlayed(this.save.timePlayedSec ?? 0)],
      ["Distance", formatDistance(this.save.distanceM ?? 0)],
      ["Webs swung", String(this.save.websSwung ?? 0)],
      ["People bonked", String(this.save.bonks ?? 0)],
      ["Fender benders", String(this.save.crashes ?? 0)],
      ["Top speed", `${Math.round((this.save.topSpeedMps ?? 0) * CONFIG.speedo.mph)} mph`],
      ["Highest point", formatDistance(this.save.highestM ?? 0)],
    ] as const) {
      const tile = el("div", "u-tile", "", tiles);
      el("div", "u-tile-value", value, tile); el("div", "u-sub", label, tile);
    }
    el("div", "u-sub", SAVE_NOTES[this.host.syncState()], body);
  }

  /** A labelled progress bar with its count. */
  private meter(parent: HTMLElement, label: string, value: number, total: number): void {
    const head = el("div", "u-krow", "", parent);
    el("span", "", label, head); el("span", "", `${value} / ${total}`, head);
    const bar = el("div", "u-meter", "", parent), fill = el("div", "", "", bar);
    bar.setAttribute("role", "progressbar"); bar.setAttribute("aria-label", label);
    bar.setAttribute("aria-valuemin", "0"); bar.setAttribute("aria-valuemax", String(total)); bar.setAttribute("aria-valuenow", String(value));
    fill.style.width = `${total ? Math.min(100, (value / total) * 100) : 0}%`;
    if (!value) fill.hidden = true;
  }

  /** In the world, not on the title screen: what counts as time played. */
  get playing(): boolean { return !this.inTitle; }

  private nameInput(parent: HTMLElement, status: HTMLElement): void {
    const account = this.host.account;
    const name = el("input", "u-name", "", parent);
    name.maxLength = NAME_MAX; name.placeholder = "Your name"; name.value = account.name ?? ""; name.setAttribute("aria-label", "Name");
    name.onchange = () => {
      if (!tidyName(name.value)) { name.value = account.name ?? ""; return; }
      void account.rename(name.value).then((result) => {
        status.textContent = result.ok ? "Name saved to your account." : result.message;
      });
    };
    name.onkeydown = name.onkeyup = (e) => e.stopPropagation(); // typing M must not open the map
  }

  private controlsTab(body: HTMLElement): void {
    this.slider(body, "Look sensitivity", this.save.settings.sensitivity, CONFIG.ui.sensitivityRange, 0.05, (v) => { this.save.settings.sensitivity = v; });
    this.slider(body, "Field of view", this.save.settings.fov ?? CONFIG.camera.fovThirdDeg, CONFIG.ui.fovRange, 1, (v) => { this.save.settings.fov = v; });
    const sf = el("div", "u-krow", "", body); el("span", "", "Widen view with speed", sf);
    this.pill(sf, "Widen view with speed", this.save.settings.speedFov !== false, (v) => { this.save.settings.speedFov = v; this.commit(); });
    const rm = el("div", "u-krow", "", body); el("span", "", "Reduce camera motion", rm);
    this.pill(rm, "Reduce camera motion", this.save.settings.reduceMotion === true, (v) => { this.save.settings.reduceMotion = v; this.commit(); });
    if (isTouchDevice()) return;
    for (const [title, rows] of KEYS) {
      el("div", "u-lbl u-sect", title, body);
      for (const [name, key] of rows) { const r = el("div", "u-krow", "", body); el("span", "", name, r); el("span", "u-kbd", key, r); }
    }
    this.swingKeys(body);
  }

  private swingKeys(body: HTMLElement): void {
    const edit = (fn: (f: FunSettings) => FunSettings) => { this.save.settings.fun = fn(funSettings(this.save)); this.commit(); };
    this.btn(body, "RESET KEYS", () => { edit(resetKeys); this.show("settings"); });
    el("div", "u-lbl u-sect", "Web swing (press 7)", body);
    for (const [toy, name] of SWING_KEYS) {
      const row = el("div", "u-krow", "", body);
      el("span", "", name, row);
      const cur = () => keyLabel(funSettings(this.save).keys[toy] ?? "");
      const kb = el("button", "u-kbd u-keybtn", cur(), row);
      kb.onclick = () => this.capture(kb, (code) => edit((f) => setKey(f, toy, code)), cur);
    }
    const jump = el("div", "u-krow", "", body); el("span", "", "Double jump", jump); el("span", "u-kbd", "Space in the air", jump);
  }

  private soundTab(body: HTMLElement): void {
    const percent = (v: number): string => `${Math.round(v * 100)}%`;
    this.slider(body, "Master volume", this.save.settings.volume, CONFIG.ui.volumeRange, 0.05, (v) => { this.save.settings.volume = v; }, percent);
    el("div", "u-lbl u-sect", "MIXER", body);
    for (const k of MIX_KEYS) {
      this.slider(body, MIX_LABELS[k], mixLevel(this.save.settings.mix, k), CONFIG.ui.volumeRange, 0.05, (v) => { this.save.settings.mix = { ...this.save.settings.mix, [k]: v }; }, percent);
    }
    el("div", "u-sub", "Each slider scales the master volume.", body);
  }

  private graphicsTab(body: HTMLElement): void {
    const s = this.save.settings;
    this.choice(body, "View", [["third", "Third person"], ["first", "First person"]], s.firstPerson ? "first" : "third", (v) => { s.firstPerson = v === "first"; });
    this.choice(body, "Quality", TIERS.map((t) => [t, t[0]!.toUpperCase() + t.slice(1)] as const), resolveTier(s.quality), (v) => { s.quality = v as Tier; applyStyle(); });
    const applyStyle = (): void => {
      if ((graphicsStyle(resolveTier(s.quality), s.style) === "hyper") === this.host.hyper) { refreshResolution(); return; }
      const url = new URL(location.href);
      for (const k of ["style", "q"]) url.searchParams.delete(k); // these beat the saved choice
      queueMicrotask(() => { history.replaceState(null, "", url); location.reload(); }); // once the choice is saved
    };
    const refreshResolution = () => queueMicrotask(() => {
      const tier = resolveTier(s.quality);
      setResolution(s.resolution ?? 1 / effectiveRenderScale(tier, graphicsStyle(tier, s.style) !== "storybook"));
    });
    const style = graphicsStyle(resolveTier(s.quality), s.style);
    this.choice(body, "Style", [["storybook", "Storybook"], ["hyper", "Realistic"]], style, (v) => {
      s.style = STYLES.find((o) => o === v);
      if (v === "hyper" && !tierSettings(resolveTier(s.quality)).post) s.quality = "medium"; // Realistic cannot run on Low
      applyStyle();
    });
    this.choice(body, "Render distance", [["1", "Short"], ["2", "Medium"], ["3", "Full"]], String(s.renderDistance ?? defaultRenderDistance(resolveTier(s.quality))), (v) => { s.renderDistance = Number(v); });
    const tier = resolveTier(s.quality);
    const defaultRes = 1 / effectiveRenderScale(tier, style !== "storybook");
    const defaultCap = isTouchDevice() ? CONFIG.frame.mobileCapFps : CONFIG.frame.capFps;
    // the canvas holds exactly the pixels being drawn, and a change is applied before the readout is updated
    const setResolution = this.slider(body, "Resolution", s.resolution ?? defaultRes, CONFIG.ui.resolutionRange, 0.05, (v) => { s.resolution = v; }, () => `${this.canvas.width} × ${this.canvas.height}`);
    this.choice(body, "Frame cap", CONFIG.frame.capChoices.map((f) => [String(f), f ? `${f} fps` : "Uncapped"] as const), String(s.fpsCap ?? defaultCap), (v) => { s.fpsCap = Number(v); });
    el("div", "u-sub", "Turning Realistic on or off restarts the game and brings you back to where you stood. Realistic is heavy and raises Low quality to Medium. Reload for shadow, facade detail, surface texture and crowd changes. Mobile uses Storybook.", body);
    const spawn = this.host.spawn;
    if (spawn) {
      el("div", "u-lbl u-sect", "SPAWN (ADMIN)", body);
      for (const [title, items] of SPAWN_ROWS) {
        el("div", "u-choice-label", title, body);
        const row = el("div", "u-choice", "", body);
        for (const [id, text] of items) el("button", "u-choice-btn", text, row).onclick = () => { this.resume(); spawn(id); };
      }
    }
    const disguise = this.host.disguise;
    if (disguise) {
      el("div", "u-lbl u-sect", "DISGUISE (ADMIN)", body);
      this.choice(
        body,
        "Pose as",
        [["none", "Me"], ...DISGUISE_IDS.map((d) => [d, disguiseName(d)] as const)],
        disguise.current() ?? "none",
        (v) => disguise.set(v === "none" ? null : (v as Disguise)),
      );
    }
    const sky = this.host.sky;
    if (!sky) return;
    el("div", "u-lbl u-sect", "SKY (ADMIN)", body);
    this.choice(body, "Weather", [["auto", "Auto"], ...WEATHER_KINDS.map((k) => [k, k[0]!.toUpperCase() + k.slice(1)] as const)], sky.weather() ?? "auto", (v) => sky.setWeather(v === "auto" ? null : (v as WeatherKind)));
    let wait: ReturnType<typeof setTimeout> | undefined;
    this.slider(body, "Time of day", sky.hour(), [0, 24], 0.25, (v) => { clearTimeout(wait); wait = setTimeout(() => sky.setHour(v % 24), 300); }, formatClock); // one message after the slider rests
  }

  /** A setting with a few choices side by side, lowest on the left. */
  private choice(parent: HTMLElement, label: string, opts: readonly (readonly [string, string])[], value: string, set: (v: string) => void): void {
    el("div", "u-choice-label", label, parent);
    const row = el("div", "u-choice", "", parent);
    row.setAttribute("role", "group"); row.setAttribute("aria-label", label);
    for (const [v, text] of opts) {
      const b = el("button", "u-choice-btn", text, row);
      b.setAttribute("aria-pressed", String(v === value));
      b.onclick = () => { set(v); for (const other of row.children) other.setAttribute("aria-pressed", String(other === b)); this.commit(); };
    }
  }

  private mapScreen(): HTMLElement {
    const info = this.host.map();
    if (!info) {
      const card = el("div", "u-panel u-mapcard");
      el("div", "u-sub", "The map is still loading.", card);
      this.btn(card, "CLOSE", () => (this.back === "none" && !this.inTitle ? this.resume() : this.show(this.back)));
      return card;
    }
    const travel = info.hasShuttle && !this.inTitle ? this.host.travel : undefined;
    const view = buildWorldMap({
      rideShuttle: travel && ((to) => { travel(to); this.resume(); }),
      data: info.data, available: info.available, open: info.open, pose: () => this.host.pose(), others: () => this.host.others(), waypoint: this.host.waypoint, race: this.host.race, quest: this.host.quest, kicks: this.host.kicks, discs: this.host.discs, teleport: this.inTitle ? undefined : this.host.teleport, close: () => (this.back === "none" && !this.inTitle ? this.resume() : this.show(this.back)) });
    const you = this.host.me();
    if (you) { // who is online sits beside the map (below the legend on desktop, left of it on mobile), kept current while it is open
      const roster = buildRoster(you, this.host.others(), this.host.meId());
      const panels = view.querySelector(".u-map-panels") ?? view.querySelector(".u-map-side") ?? view;
      panels.append(roster);
      const bots = this.host.admin ? el("div", "u-online u-admin-players", "", view.querySelector<HTMLElement>(".u-map-left") ?? view) : null; // admins only, under the leaderboards: which names are real people
      if (bots) fillRealOrBot(bots, this.host.others());
      const live = setInterval(() => {
        const me = this.host.me();
        if (!roster.isConnected || !me) return clearInterval(live);
        fillRoster(roster, me, this.host.others(), this.host.meId());
        if (bots) fillRealOrBot(bots, this.host.others());
      }, 1000);
    }
    return view;
  }

  private frameMid = { x: 0, y: 0 }; // where frameCharacter put the character (px)
  /** Phones: the character stands in what the panel leaves free, above it upright and beside it sideways. */
  private frameCharacter(): void {
    const card = this.root.firstElementChild;
    if (!isTouchDevice() || !card) return;
    const r = card.getBoundingClientRect(), w = this.root.clientWidth, h = this.root.clientHeight;
    const above = r.width > w / 2, top = above ? parseFloat(getComputedStyle(this.root).paddingTop) : 0, bottom = above ? r.top : h; // the padding clears the notch
    this.frameMid = above ? { x: w / 2, y: (top + bottom) / 2 } : { x: (r.right + w) / 2, y: h / 2 };
    this.host.frame(above ? 0 : r.right / 2 / w, 0.5 - (top + bottom) / 2 / h, (bottom - top) / h);
  }

  private characterScreen(): HTMLElement {
    const card = el("div", "u-panel u-side u-char");
    el("div", "u-lbl u-head", "CHARACTER", card);
    el("div", "u-sub", isTouchDevice() ? "drag to turn, pinch to zoom, two fingers to move" : "drag to turn, right drag to pan, scroll to zoom", card);
    const body = el("div", "u-body", "", card);
    el("div", "u-lbl u-sect", "NAME", body);
    const saved = el("div", "u-sub");
    if (this.host.account.email) this.nameInput(body, saved);
    else saved.textContent = this.host.guestName;
    body.appendChild(saved);
    const wear = (patch: Partial<Look>) => {
      this.look = { ...this.look, ...patch };
      this.save.look = this.look; writeSave(this.save); this.host.look(this.look);
    };
    const apply = (patch: Partial<Look>) => {
      wear(patch);
      const top = body.scrollTop;
      this.show("character"); // rebuild so the selected states update
      const next = this.root.querySelector(".u-char .u-body");
      if (next) next.scrollTop = top;
    };
    const seg = (title: string, opts: readonly string[], cur: number, onPick: (i: number) => void) => {
      el("div", "u-lbl u-sect", title.toUpperCase(), body);
      const r = el("div", "u-seg", "", body);
      opts.forEach((t, i) => this.btn(r, t.toUpperCase(), () => onPick(i)).setAttribute("aria-pressed", String(i === cur)));
    };
    for (const t of LOOK_TOGGLES) seg(t.label, t.options, Number(this.look[t.key]), (i) => apply({ female: i === 1 }));
    el("div", "u-lbl u-sect", "TRY THE FACE", body);
    const tries = el("div", "u-seg", "", body);
    for (const face of ["smile", "talk"] as const) this.btn(tries, face.toUpperCase(), () => this.host.preview(face));
    for (const f of [...FACE_FIELDS, ...LOOK_FIELDS]) {
      if (f.key === "heritage" || f.key === "build") continue; // not player choices; they only vary the other students
      if (f.key === "height" || f.key === "skin") {
        const head = el("div", "u-lbl u-sect", "", body), input = el("input", f.colors ? "u-range u-tone" : "u-range", "", body);
        head.textContent = f.label.toUpperCase();
        input.type = "range"; input.min = "0"; input.max = String(f.options.length - 1); input.step = "1";
        input.value = String(this.look[f.key]); input.setAttribute("aria-label", f.label);
        if (f.colors) input.style.background = `linear-gradient(90deg, ${f.colors.map(css).join(", ")})`;
        input.oninput = () => { wear({ [f.key]: Number(input.value) }); }; // no rebuild, or the drag would end
        continue;
      }
      if (!f.colors) { seg(f.label, f.options, this.look[f.key], (i) => apply({ [f.key]: i })); continue; }
      el("div", "u-lbl u-sect", f.label.toUpperCase(), body);
      const r = el("div", "u-swatches", "", body);
      f.colors.forEach((c, i) => {
        const b = el("button", "u-swatch", "", r);
        b.style.background = css(c); b.title = f.options[i]!; b.setAttribute("aria-label", `${f.label}: ${f.options[i]}`); b.setAttribute("aria-pressed", String(i === this.look[f.key]));
        b.onclick = () => apply({ [f.key]: i });
      });
    }
    const foot = el("div", "u-foot", "", card);
    this.btn(foot, "RESET", () => apply(defaultLook()));
    this.btn(foot, "BACK", () => this.show(this.back)); // to the menu we came from: the title, or the settings panel
    this.btn(foot, "DONE", () => {
      this.host.front(false);
      this.play(); // straight into the game, from the title or from settings
    }, "primary wide");
    return card;
  }

  private pill(parent: HTMLElement, label: string, on: boolean, set: (on: boolean) => void): void {
    const b = el("button", "u-pill", "", parent);
    b.setAttribute("role", "switch"); b.setAttribute("aria-label", label); b.setAttribute("aria-pressed", String(on));
    b.onclick = () => { const next = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(next)); set(next); };
  }

  // Capture-phase listeners swallow the next key or left click so Esc and L never reach the menu handler.
  private capture(kb: HTMLElement, done: (code: string) => void, current: () => string): void {
    this.stopCapture?.();
    kb.textContent = "press a key";
    const swallow = (e: Event) => { e.preventDefault(); e.stopPropagation(); };
    const off = () => { window.removeEventListener("keydown", onKey, true); window.removeEventListener("mousedown", onMouse, true); this.stopCapture = null; };
    const onKey = (e: KeyboardEvent) => {
      swallow(e); off();
      if (e.code === "Escape") kb.textContent = current(); else { done(e.code); this.show("settings"); }
    };
    const onMouse = (e: MouseEvent) => {
      if (e.button !== 0) return;
      swallow(e); off();
      window.addEventListener("click", swallow, { capture: true, once: true }); // eat the click that follows this mousedown
      done("Mouse0"); this.show("settings");
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("mousedown", onMouse, true);
    this.stopCapture = off; // show() calls this, so leaving the screen mid-capture never leaks listeners
  }

  private slider(card: HTMLElement, label: string, value: number, range: readonly number[], step: number, set: (v: number) => void, format?: (v: number) => string): (v: number) => void {
    const row = el("div", "u-row", "", card);
    el("span", "", label, row);
    const input = el("input", "", "", row);
    input.type = "range"; input.min = String(range[0]); input.max = String(range[1]); input.step = String(step);
    input.value = String(value); input.setAttribute("aria-label", label);
    const readout = format ? el("span", "u-readout", format(value), row) : null;
    input.oninput = () => { const v = Number(input.value); set(v); this.commit(); if (readout) readout.textContent = format!(v); };
    return (v) => { input.value = String(v); if (readout) readout.textContent = format!(v); };
  }

  private commit(): void {
    writeSave(this.save);
    this.events.emit("settingsChanged", { ...this.save.settings });
  }

  update(): void {
    if (this.joiningFromTitle || this.screen === "connecting") {
      // After an asynchronous connection, the next click on the canvas can capture the mouse.
      const state = this.host.multiplayer.state();
      if (this.canPlay) this.enterWorld();
      else if (state !== "connecting" && (this.screen !== "connecting" || this.displayedConnection !== state)) this.show("connecting");
    } // a connection lost during play only shows a note on the HUD (Net.notice)
  }
}

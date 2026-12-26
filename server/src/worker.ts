import { productionOrigin } from "../../shared/production";
import {admin, Registry, hub, internal, identity, rpc} from "./admin";
import {uuid} from "../../shared/admin";
import {places} from "./places";
function validSample(k:string){
 const cell = k.match(/^Cell · (-?\d{1,3}),(-?\d{1,3})$/);
 if (cell) return Math.abs(Number(cell[1])) <= 120 && Math.abs(Number(cell[2])) <= 120;
 return /^(?:FPS:[0-9]{1,3}|Browser · (Safari|Chrome|Firefox|Other)|Device · (Mobile|Desktop)|Ability · (Web swing|Meteor|Snowballs)|Transport · (Walk|Bike|Scooter|Car)|Exit · (Outdoors|Indoors))$/.test(k) ||
 (/^(Visit|Discovery) · /.test(k)&&places.has(k.split(" · ")[1])&&k.split(" · ").length===2);
}
import { isMountedHit, isSlapHit } from "../../src/player/mountedStrike";
// Multiplayer relay: one Durable Object per room. It tells players who is here and passes poses between them.
// Poses are relayed as they arrive (about 5 a second per player), so a room with nobody in it does no work.
import { hasRoom } from "../../src/net/seat";
import { acceptInvite, canInvite, leaveTag, passIt, TAG_IMMUNE_SEC, TAG_INVITE_SEC, TAG_ROUND_SEC, type TagGame } from "../../src/net/tag";
import buildings from "../../public/world/buildings.json";
import { ROOMS } from "../../src/net/lobby";
import { KartSession } from "../../src/net/kartSession";
import { MatchHub, parseMatchOut, type MatchMsg, type MatchOut } from "../../src/net/matches";
import { KART_TOP_SIZE, type KartMsg, type KartOut, type KartState, type KartTopMsg } from "../../src/net/kart";
import { accountOf, isAdmin, logChat, logRace, logScore } from "./chatLog";
import { ADMIN_TRIES, expired, newBudget, REFUSED_MS, spend, SPORT_BURST, SPORT_RATE, SWEEP_MS, type Budget } from "./limits";
import { DASHES, dashCounts, nearStart, noRecords, type Dash, type DashRecords } from "../../src/net/dashBoard";
import { addScore, nearHoop, possiblePoints, type HoopScore } from "../../src/net/hoops";
import { addTime, atSpot, believable, dailyRoutes, raceDay, raceSpots, raceWeek, type RaceGround, type RaceTime } from "../../src/net/race";
import { addRound, beats, roundCounts, roundPoints, type DiscScore } from "../../src/net/discBoard";
import { thrownFrom, type SportEvent } from "../../src/net/sports";
import { addVisit, KICK_GAP_MS, kickCounts, scoreKick, type KickScore } from "../../src/net/kickBoard";
import { censor, strike, type Record as Offences } from "./moderation";
import { Feeds } from "./feeds";
import { CONFIG } from "../../src/core/config";
import { BotLobby, idleCount } from "../../src/npc/botLobby";
import { readFlatMap, type FlatMap } from "../../src/npc/flatMap";
import campusBin from "./campus.bin";
import { aboard, aboardAny, board, HELI_COUNT, HELI_RESPAWN_SEC, leave as heliLeave, padHeli, respawn, type HeliState } from "../../src/net/heli";
import { BITE_HIT, cleanKey, cleanLook, cleanName, MAX_PLAYERS, PING, PONG, parseDiscOut, parseDisguiseOut, parseHi, parseHitOut, parseHeliBoard, parseHeliLeave, parseKartOut, parseSayOut, parseSkyOut, parseSeatOut, parseRaceOut, parseDashOut, type DashOut, type DashBoardMsg, parseHoopOut, type HoopOut, type HoopBoardMsg, parseKickOut, type KickOut, type KickBoard, parseTagOut, type TagOut, type TagState, type TagInvited, type TagRefused, type RaceOut, type RaceBoard, parseSportOut, type Sport, parseSnowThrow, SNOW_RELAY_MIN_MS, relayPose, decodePose, legacyRelayedPose, type DiscBoard, type DiscOut, type Disguise, type Fsae, type FsaeRest, type Heli, type Say, type Sky, type Seat, type Join, type Leave, type Hello, type Hit, type Status, type SnowThrown, type SayOut, type Unsent } from "../../src/net/protocol";

// ANY_ROOM is set only by `npm run dev`, so the tests can each have a room of their own.
export interface Env { ROOM: DurableObjectNamespace; FEEDS: DurableObjectNamespace; JOINS: RateLimit; READS: RateLimit; ANY_ROOM?: string; ADMIN_ORIGIN?: string; SUPABASE_SERVICE_ROLE_KEY?: string }
export { Feeds };
const feeds = (env: Env, path: string) => env.FEEDS.get(env.FEEDS.idFromName("daily")).fetch(`https://feeds${path}`);
const CORS = { "access-control-allow-origin": "*" }; // the game page is on another origin
let campus: FlatMap | null = null; // read once, when the first fake player is needed
interface Player { production: boolean; guest: string; account?: string; pos?: { x: number; z: number } | null; pending: Promise<void>; rate: number; packets: number; bots: boolean; id: number; key: string | null; name: string; look: object | null; disguise: Disguise; hi: boolean; social: boolean; mobile: boolean; ride: 0 | 1 | 2 | 3; squirrel: boolean; seat: number; sayAt: number; snowAt: number; budget: Budget; admin: { token: string; ok: Promise<boolean> } | null; adminTries: number; leftStart: number[]; atFinish: boolean[]; at: { x: number; z: number } | null; kickAt: number; greens: number; visit: number; hoopSince: number; discAt: number; sport: { event: SportEvent; at: number } | null; sportBudget: Budget; dash?: { dist: Dash; at: number } | null } // ride: what they are riding, from their poses. seat: id of the driver they sit with, or 0. leftStart: when they were last at the start of each daily race, not in a car (ms), or 0. at: where they last were on foot. greens: field goals in a row on green. visit: points since they last started kicking. hoopSince: when they got to a basketball hoop on foot (ms), or 0. discAt: when their round of disc golf began (ms), or 0. sport: the last thing they told the room about their ball or disc, and when (ms), for those who join later

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const room = (url.searchParams.get("room") ?? "").replace(/[^\w-]/g, "").slice(0, 32);
    const known = ROOMS.includes(room) || !!env.ANY_ROOM;
    const ip = req.headers.get("cf-connecting-ip") ?? "local";
    // Campus wifi puts many players behind one address, so these are generous. They stop scripts, not friends.
    const { success } = await (url.pathname === "/ws" ? env.JOINS : env.READS).limit({ key: ip });
    if (!success) return new Response("slow down", { status: 429, headers: CORS });
    if (url.pathname.startsWith("/admin/")) return admin(req, env); // after the limit: each call asks Supabase who it is
    if (url.pathname === "/status") { // the title screen asks how full a room is before anyone joins
      if (!room) return new Response("missing room", { status: 400, headers: CORS });
      if (!known) return new Response("no such room", { status: 404, headers: CORS });
      const headers = { ...CORS, "content-type": "application/json", "cache-control": "no-store" };
      try {
        const r = await env.ROOM.get(env.ROOM.idFromName(room)).fetch(req);
        return new Response(r.body, { status: r.status, headers });
      } catch (error) {
        // Only an explicit daily quota error permits offline play. Overload and other failures are retried.
        const quota = error instanceof Error && /\b(?:daily\b.*\b(?:quota|limit)|(?:quota|limit)\b.*\bdaily)\b/i.test(error.message);
        if (!quota) console.error(error);
        return Response.json({ error: quota ? "quota" : "unavailable" }, { status: quota ? 429 : 503, headers });
      }
    }
    if (url.pathname === "/news") {
      const r = await feeds(env, "/read");
      return new Response(r.body, { status: r.status, headers: { ...CORS, "content-type": "application/json", "cache-control": "public, max-age=3600" } });
    }
    if (url.pathname !== "/ws") return new Response("Vanderbilt Simulator multiplayer relay", { status: 200 });
    if (req.headers.get("Upgrade") !== "websocket") return new Response("expected websocket", { status: 426 });
    if (!room) return new Response("missing room", { status: 400 });
    if (!known) return new Response("no such room", { status: 404 });
    return env.ROOM.get(env.ROOM.idFromName(room)).fetch(req);
  },
  async scheduled(_event: ScheduledController, env: Env): Promise<void> { await feeds(env, "/refresh"); },
};

const sportMsg = (id: number, { event, at }: NonNullable<Player["sport"]>): string => { const ago = Date.now() - at; return JSON.stringify({ t: "sport", ...event, id, ...(ago > 0 ? { ago } : {}) } satisfies Sport); };
const SPORT_REACH_M = 25; // how far from the thrower's last pose a throw may start: poses arrive late

export class Room implements DurableObject {
  private registry=new Registry();
  private room="";
  private pulse?:ReturnType<typeof setInterval>;
  private presence(){
    if(!this.env?.SUPABASE_SERVICE_ROLE_KEY)return;
    const active=[...this.players.values()].filter(p=>p.production);
    const ids=active.map(p=>p.account||p.guest);
    const dots=active.filter(p=>p.pos).map(p=>({id:p.id,name:p.name,x:p.pos!.x,z:p.pos!.z,room:this.room,guest:!p.account,ride:p.ride}));
    if (!ids.length && !this.pulse) return;
    void internal(this.env,hub,{room:this.room,ids,dots}).catch(()=>{});
    if(!ids.length){
      clearInterval(this.pulse);
      this.pulse=undefined;
    }else if(!this.pulse)this.pulse=setInterval(()=>this.presence(),15000);
  }
  private async record(p:Player,data:string){
    const msg=JSON.parse(data);
    if(msg.t==="identity"){
      if(p.account)p.guest="guest:"+this.room+":"+crypto.randomUUID();
      p.account=undefined;
      if(typeof msg.token==="string"){
        const user=await identity(msg.token); // unverified: they count as a guest
        if(user)p.account=user.id;
      }
      if (p.production) this.presence();
      return;
    }
    if (!p.production) return;
    if(msg.t==="metrics"){
      const samples=msg.samples;
      if(samples&&Object.keys(samples).length<=64&&Object.entries(samples).every(([k,v])=>validSample(k)&&typeof v==="number"&&Number.isInteger(v)&&v>0&&v<=100))
        await rpc(this.env,"metrics",{samples});
      return;
    }
    const {sid,seq,spans,finished}=msg;
    if(!uuid.test(sid)||!Number.isSafeInteger(seq)||seq<0||!Array.isArray(spans)||spans.length>64||
       !spans.every(a=>Array.isArray(a)&&a.length===3&&a.slice(0,2).every(v=>Number.isSafeInteger(v)&&v>=0&&v<2147483647)&&["active","idle","paused"].includes(a[2])))return;
    // A signed-in heartbeat can never contribute a guest key.
    const browser = !p.account && typeof msg.browser === "string" && uuid.test(msg.browser) ? msg.browser : null;
    await rpc(this.env,"beat",{sid,seq_no:seq,who:p.account||null,place:this.room==="lobby"?"lobby":"indoors",spans,finished:finished===true,browser});
    // A guest's game name, so the dashboard's log can show it. Best effort: the beat is already stored.
    if(!p.account&&seq===0)await rpc(this.env,"tag",{sid,who:p.name}).catch(()=>{});

  }

  private players = new Map<WebSocket, Player>();
  private ids = new Set<number>();
  private helis: HeliState[] = Array.from({ length: HELI_COUNT }, padHeli);
  private fsaeAt: FsaeRest | null = null; // the one FSAE car: where it is, or was left
  private sky: Sky = { t: "sky", offset: 0, weather: null }; // what an admin set: a held weather stays until they change it or everyone leaves, the time offset until that admin leaves
  private skyBy = 0; // id of the admin who last moved the clock, or 0
  private fsaeDriver = 0; // id of who is in it, or 0
  private wreckTimers: (ReturnType<typeof setTimeout> | null)[] = Array.from({ length: HELI_COUNT }, () => null);

  private kart: KartSession | null = null;
  private readonly matches = new MatchHub(); // the karting room's races, while anyone is in
  private tag: TagGame | null = null;
  private tagImmuneUntil = 0;
  private tagEndsAt = 0;
  private tagTimer: ReturnType<typeof setTimeout> | null = null;
  private bots: BotLobby | null = null; // the lobby's fake players, while anyone real is in
  private botTimer: ReturnType<typeof setInterval> | null = null;
  private invites = new Map<string, { x: number; z: number; until: number }>(); // "from:to"
  private offences = new Map<string, Offences>(); // by account, so reconnecting does not lift a mute
  private sweeper: ReturnType<typeof setInterval> | null = null; // runs only while someone is here
  private routes: { day: string; list: { key: string; from: RaceGround; to: RaceGround }[] } | null = null;
  constructor(private state: DurableObjectState, private env: Env) {}

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url), lobby = url.searchParams.get("room") === CONFIG.net.lobby;
    if (url.pathname === "/internal") return this.registry.handle(req, this.env); // only the relay itself can reach this: the front door forwards /ws and /status alone
    if (url.pathname === "/status") {
      const bots = !lobby ? 0 : this.players.size ? this.bots?.count ?? 0 : idleCount(Date.now());
      const productionOnline = [...this.players.values()].filter((p) => p.production).length;
      return Response.json({ online: this.players.size + bots, productionOnline, max: MAX_PLAYERS + bots } satisfies Status); // fake players take nobody's place
    }
    const key = cleanKey(url.searchParams.get("key"));
    let leftStart: number[] = [], greens = 0, visit = 0, hoopSince = 0, discAt = 0;
    if (key) for (const [s, p] of this.players) if (p.key === key) { leftStart = p.leftStart; greens = p.greens; visit = p.visit; hoopSince = p.hoopSince; discAt = p.discAt; this.drop(s, p); try { s.close(); } catch { /* already gone */ } } // the same player again: their old connection is dead, whether or not we heard
    if (this.players.size >= MAX_PLAYERS) return new Response("room full", { status: 503 });
    const [client, server] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket];
    server.accept();
    server.binaryType = "arraybuffer"; // newer compatibility dates default to Blob
    this.room = (url.searchParams.get("room") || "").replace(/[^\w-]/g, "").slice(0, 32);
    const production = url.searchParams.get("build") === "production" && productionOrigin(req.headers.get("Origin"));
    const player: Player = { production, guest: "guest:" + this.room + ":" + crypto.randomUUID(), pending: Promise.resolve(), rate: 0, packets: 0, bots: url.searchParams.get("bots") === "1", id: this.freeId(), key, name: "Student", look: null, disguise: null, hi: false, social: false, mobile: false, ride: 0, squirrel: false, seat: 0, sayAt: 0, snowAt: 0, budget: newBudget(Date.now()), admin: null, adminTries: 0, leftStart, atFinish: [], at: null, kickAt: 0, greens, visit, hoopSince, discAt, sport: null, sportBudget: newBudget(Date.now(), SPORT_BURST) };
    this.players.set(server, player);
    this.sweeper ??= setInterval(() => this.sweep(), SWEEP_MS);
    this.ids.add(player.id);
    if (production) this.presence();
    server.send(JSON.stringify({ t: "hello", id: player.id, social: true, ping: true, sports: true, matches: true } satisfies Hello));
    for (const other of this.players.values()) if (other.hi) server.send(JSON.stringify({ t: "join", id: other.id, name: other.name, look: other.look, ...(other.disguise ? { disguise: other.disguise } : {}), ...(other.mobile ? { mobile: true as const } : {}) } satisfies Join));
    if (lobby) this.startBots();
    if (player.bots) for (const join of this.bots?.joins ?? []) server.send(JSON.stringify(join));
    this.helis.forEach((state, h) => server.send(JSON.stringify({ t: "heli", h, state, take: 0 } satisfies Heli)));
    server.send(JSON.stringify({ t: "fsae", at: this.fsaeAt } satisfies Fsae));
    server.send(JSON.stringify(this.sky));
    if (this.tag) server.send(JSON.stringify(this.tagState()));
    const kart = this.karting();
    if (kart) { server.send(JSON.stringify({ t: "kart", state: kart.state } satisfies KartMsg)); void this.kartTop(server); }
    for (const m of this.matches.active()) server.send(JSON.stringify({ t: "match", ...m } satisfies MatchMsg));
    for (const other of this.players.values()) if (other.hi && other.seat) server.send(JSON.stringify({ t: "seat", id: other.id, on: other.seat } satisfies Seat));
    for (const other of this.players.values()) if (other.hi && other.sport) server.send(sportMsg(other.id, other.sport));
    server.addEventListener("message", (e) => this.onMessage(server, player, e.data));
    const drop = (): void => this.drop(server, player);
    server.addEventListener("close", drop);
    server.addEventListener("error", drop);
    return new Response(null, { status: 101, webSocket: client });
  }

  private freeId(): number {
    for (let id = 1; id < 255; id++) if (!this.ids.has(id)) return id;
    return 255;
  }

  private onMessage(from: WebSocket, me: Player, data: string | ArrayBuffer): void {
    if (!this.players.has(from)) return; // kicked or already dropped
    if (!spend(me.budget, Date.now(), typeof data === "string" ? data.length : data.byteLength)) { this.expel(from, me, "too many messages"); return; }
    if (data === PING) { try { from.send(PONG); } catch { /* closing */ } return; }
    if (typeof data === "string") {
      if(this.env?.SUPABASE_SERVICE_ROLE_KEY && (data.startsWith('{"t":"identity"')||data.startsWith('{"t":"metrics"')||data.startsWith('{"t":"beat"'))){
        if(Date.now()-me.rate>15000){me.rate=Date.now();me.packets=0}
        if(data.length>16384||++me.packets>10)return;
        me.pending=me.pending.then(()=>this.record(me,data)).catch(()=>{}); // analytics never interrupts play
        return;
      }
      const hit = parseHitOut(data);
      if (hit) { // a punch lands on one player: only they hear about it
        if (this.driving(me.id) || this.driving(hit.to)) return; // nobody gets knocked out of a kart
        const mounted = isMountedHit(hit.move);
        if (!me.hi || hit.to === me.id || (mounted && me.ride !== 1 && me.ride !== 2) || (hit.move === BITE_HIT && !me.squirrel)) return;
        if (this.bots?.has(hit.to)) {
          const fall = this.bots.hit(hit.to, hit.yaw, mounted ? (isSlapHit(hit.move) ? 2 : 0) : hit.move, hit.move === BITE_HIT, Date.now());
          if (!fall) return;
          this.toBotClients(fall);
          if (hit.move !== BITE_HIT) this.clearSeats(hit.to);
          if (!me.ride) this.pass(me.id, hit.to);
          return;
        }
        for (const [s, p] of this.players) {
          if (p.id !== hit.to || !p.hi) continue;
          const move = mounted && !p.social ? (isSlapHit(hit.move) ? 2 : 0) : hit.move;
          try { s.send(JSON.stringify({ t: "hit", from: me.id, yaw: hit.yaw, move } satisfies Hit)); } catch { /* closing */ }
          if (!me.ride) this.pass(me.id, p.id);
          break;
        }
        return;
      }
      const kart = parseKartOut(data);
      if (kart) { if (me.hi) this.onKart(me, kart); return; }
      const match = parseMatchOut(data);
      if (match) { if (me.hi) this.onMatch(from, me, match); return; }
      const tag = parseTagOut(data);
      if (tag) { if (me.hi) this.onTag(from, me, tag); return; }
      const race = parseRaceOut(data);
      if (race) { if (me.hi) void this.race(from, me, race); return; }
      const dash = parseDashOut(data);
      if (dash) { if (me.hi) void this.dash(from, me, dash); return; }
      const hoops = parseHoopOut(data);
      if (hoops) { if (me.hi) void this.hoops(from, me, hoops); return; }
      const kick = parseKickOut(data);
      if (kick) { if (me.hi) void this.kick(from, me, kick); return; }
      const disc = parseDiscOut(data);
      if (disc) { if (me.hi) void this.disc(from, me, disc); return; }
      const sport = parseSportOut(data);
      if (sport) { this.sport(from, me, sport.event, sport.ago); return; }
      const snow = parseSnowThrow(data);
      if (snow) {
        const now = Date.now();
        if (me.hi && !me.ride && !me.seat && aboardAny(this.helis, me.id) < 0 && now - me.snowAt >= SNOW_RELAY_MIN_MS) {
          me.snowAt = now;
          this.broadcast(JSON.stringify({ ...snow, id: me.id } satisfies SnowThrown), from);
        }
        return;
      }
      const say = parseSayOut(data);
      if (say) { // at most one line every 400 ms per player
        const now = Date.now();
        if (me.hi && now - me.sayAt >= 400) { me.sayAt = now; void this.chat(from, me, say); }
        return;
      }
      const sky = parseSkyOut(data);
      if (sky) { if (me.hi)void this.isAdmin(me, sky.token).then((ok) => { if (ok) { this.skyBy = me.id; this.tell(this.sky = { t: "sky", offset: sky.offset, weather: sky.weather }); } }); return; }
      const dis = parseDisguiseOut(data);
      if (dis) {
        if (!me.hi) return;
        const apply = (d: Disguise): void => {
          me.disguise = d;
          this.broadcast(JSON.stringify({ t: "join", id: me.id, name: me.name, look: me.look, ...(d ? { disguise: d } : {}), ...(me.mobile ? { mobile: true as const } : {}) } satisfies Join), from);
        };
        if (dis.disguise === null) apply(null);
        else void this.isAdmin(me, dis.token).then((ok) => { if (ok) apply(dis.disguise); });
        return;
      }
      const into = parseHeliBoard(data);
      if (into) { const next = me.hi && aboardAny(this.helis, me.id) < 0 ? board(this.helis[into.h]!, me.id) : null; if (next) this.setHeli(into.h, next, 0); return; }
      const out = parseHeliLeave(data);
      if (out) { this.heliOut(out.h, me, out.grounded, out.at); return; }
      const seat = parseSeatOut(data);
      if (seat) { this.seat(me, seat); return; }
      const hi = parseHi(data);
      if (!hi) return;
      me.name = censor(cleanName(hi.name)).text; // a filtered name shows as #####
      me.look = cleanLook(hi.look);
      me.hi = true;
      me.social = hi.social === true;
      me.mobile = hi.mobile === true;
      this.broadcast(JSON.stringify({ t: "join", id: me.id, name: me.name, look: me.look, ...(me.disguise ? { disguise: me.disguise } : {}), ...(me.mobile ? { mobile: true as const } : {}) } satisfies Join), from); // a changed look is a join again
      return;
    }
    if (!me.hi) return; // poses count only from players who have introduced themselves
    const flags = new Uint8Array(data)[19]!, ride = (flags >> 4) & 3;
    if (data.byteLength >= 20) me.squirrel = !!(flags & 8); // only a squirrel may bite
    if (data.byteLength >= 20 && ride !== me.ride) { me.ride = ride as Player["ride"]; if (!ride) this.clearSeats(me.id); } // a driver who gets off takes the seats with them
    const out = relayPose(data, me.id);
    const pose = out ? decodePose(data) : null;
    if (pose) {
      this.trackRun(me, pose);
      this.kart?.seen(me.id, pose.x, pose.z);
      if (Math.abs(pose.x) <= 3000 && Math.abs(pose.z) <= 3000)
        me.pos = { x: Math.round(pose.x), z: Math.round(pose.z) };
    }
    if (out) this.broadcast(out, from, legacyRelayedPose(out));
    if (pose && this.bots) this.bots.seen(me.id, pose, Date.now(), me.seat !== 0);
    if (pose && (ride === 3 || this.fsaeDriver === me.id)) this.trackFsae(me, pose);
  }

  /** Close connections that never introduced themselves or went silent: each one holds a place in the room. */
  private sweep(): void {
    const now = Date.now();
    for (const [s, p] of this.players) if (expired(p.budget, p.hi, now)) this.expel(s, p, "idle");
  }

  private expel(ws: WebSocket, p: Player, why: string): void {
    this.drop(ws, p);
    try { ws.close(1008, why); } catch { /* already gone */ }
  }

  /** Ask Supabase once per token, and about only a few tokens per connection. */
  private async isAdmin(me: Player, token: string): Promise<boolean> {
    if (me.admin?.token !== token) {
      if (me.adminTries >= ADMIN_TRIES) return false;
      me.adminTries++;
      me.admin = { token, ok: isAdmin(token) };
    }
    const ok = await me.admin.ok;
    if (ok) me.adminTries = 0;
    return ok;
  }

  /** The races, in the karting room only. ANY_ROOM: each test has a room of its own. */
  private karting(): KartSession | null {
    if (this.room !== "k1-speed" && !(this.env?.ANY_ROOM && this.room.startsWith("k1"))) return null;
    if (!this.kart) {
      this.kart = new KartSession((state: KartState) => this.tell({ t: "kart", state }));
      this.kart.onLap = (id, name, sec) => void this.onKartLap(id, name, sec);
    }
    return this.kart;
  }

  /** The fastest laps of all time, kept in the room's storage, for someone who just came in. */
  private async kartTop(to: WebSocket): Promise<void> {
    const board = (await this.state.storage.get<RaceTime[]>("karttop")) ?? [];
    try { to.send(JSON.stringify({ t: "ktop", board } satisfies KartTopMsg)); } catch { /* closing */ }
  }

  /** A lap that counts: onto the all time board if it is quick enough, and everyone sees the new board. */
  private async onKartLap(id: number, name: string, sec: number): Promise<void> {
    const old = (await this.state.storage.get<RaceTime[]>("karttop")) ?? []; // two laps at once are safe: no message is delivered while storage is awaited
    const board = addTime(old, name, sec).slice(0, KART_TOP_SIZE);
    if (!board.some((e) => e.name === name && e.sec === sec) || old.some((e) => e.name === name && e.sec <= sec)) return;
    await this.state.storage.put("karttop", board);
    const record = sec < (old[0]?.sec ?? Infinity);
    this.tell({ t: "ktop", board, ...(record ? { record } : {}) } satisfies KartTopMsg);
    const me = [...this.players.values()].find((p) => p.id === id);
    if (record && me) this.note(me, "", `${name} set the fastest go-kart lap of all time: ${sec.toFixed(2)} s`);
  }

  private driving(id: number): boolean {
    const s = this.kart?.state;
    return !!s && (s.phase === "grid" || s.phase === "lights" || s.phase === "race") && s.racers.some((r) => r.id === id && !r.out);
  }

  private onKart(me: Player, m: KartOut): void {
    const kart = this.karting();
    if (!kart) return;
    if (m.t === "kjoin") kart.join(me.id, me.name);
    else if (m.t === "kleave") kart.leave(me.id);
    else if (m.t === "kvote") kart.vote(me.id, m.mode);
    else if (m.t === "klap") kart.lap(me.id, m.lap, m.sec);
    else kart.quit(me.id);
  }

  private onMatch(from: WebSocket, me: Player, m: MatchOut): void {
    if (m.t === "mjoin") {
      const res = this.matches.join(me.id, m.game, m.spot);
      for (const s of res.changes) this.tell({ t: "match", ...s } satisfies MatchMsg);
      if (res.full) { try { from.send(JSON.stringify({ t: "mfull", game: m.game, spot: m.spot } satisfies MatchMsg)); } catch { /* closing */ } }
      return;
    }
    if (m.t === "mleave") {
      const next = this.matches.leave(me.id, m.game, m.spot);
      if (next) this.tell({ t: "match", ...next } satisfies MatchMsg);
      return;
    }
    if (!this.matches.has(me.id, m.game, m.spot)) return;
    this.broadcast(JSON.stringify({ t: "mevt", game: m.game, spot: m.spot, id: me.id, ev: m.ev } satisfies MatchMsg), from);
  }

  private onTag(from: WebSocket, me: Player, m: TagOut): void {
    if (m.t === "tquit") { this.leaveGame(me.id); return; }
    if (m.t === "tgot") { if (this.bots?.has(m.from)) this.pass(m.from, me.id); return; }
    const other = m.t === "tinvite" ? m.to : m.from;
    if (m.t === "tinvite" && this.bots?.has(other)) { this.askBot(from, me, m); return; }
    const found = [...this.players].find(([, p]) => p.id === other && p.hi);
    if (!found) return;
    const [socket] = found, now = Date.now();
    const send = (to: WebSocket, msg: TagInvited | TagRefused): void => { try { to.send(JSON.stringify(msg)); } catch { /* closing */ } };
    if (m.t === "tinvite") {
      if (!canInvite(this.tag, me.id, m.to)) { if (this.tag && !this.tag.players.includes(me.id)) send(from, { t: "trefused", id: m.to, busy: true }); return; }
      const key = `${me.id}:${m.to}`;
      if ((this.invites.get(key)?.until ?? 0) > now) return; // already asked
      this.invites.set(key, { x: m.x, z: m.z, until: now + TAG_INVITE_SEC * 1000 });
      send(socket, { t: "tinvited", from: me.id });
      return;
    }
    const key = `${m.from}:${me.id}`, invite = this.invites.get(key);
    if (!invite || invite.until < now) return;
    this.invites.delete(key);
    if (!m.yes) { send(socket, { t: "trefused", id: me.id, busy: false }); return; }
    const next = acceptInvite(this.tag, m.from, me.id, invite.x, invite.z);
    if (next) this.setTag(next);
  }

  /** A fake player takes a moment, then joins in or says no. */
  private askBot(from: WebSocket, me: Player, { to, x, z }: Extract<TagOut, { t: "tinvite" }>): void {
    const no = (busy: boolean): void => { try { from.send(JSON.stringify({ t: "trefused", id: to, busy } satisfies TagRefused)); } catch { /* closing */ } };
    if (!canInvite(this.tag, me.id, to)) { if (this.tag && !this.tag.players.includes(me.id)) no(true); return; }
    const key = `${me.id}:${to}`, now = Date.now(), wait = CONFIG.bot.tagAnswerSec * 1000;
    if ((this.invites.get(key)?.until ?? 0) > now) return; // already asked
    this.invites.set(key, { x, z, until: now + wait });
    setTimeout(() => {
      if (!this.players.has(from)) return;
      const next = this.bots?.mayPlay(to) && Math.random() < CONFIG.bot.tagOdds ? acceptInvite(this.tag, me.id, to, x, z) : null;
      if (next) this.setTag(next); else no(false);
    }, wait);
  }

  /** `from` landed a punch on `to`: if they are playing, that makes `to` "it". */
  private pass(from: number, to: number): void {
    const passed = Date.now() >= this.tagImmuneUntil ? passIt(this.tag, from, to) : null;
    if (passed) this.setTag(passed);
  }

  private leaveGame(id: number): void {
    if (this.tag && !leaveTag(this.tag, id)) this.setTag(null);
  }

  private tagState(loser?: number): TagState {
    return { t: "tag", game: this.tag, ...(this.tag ? { left: Math.max(0, (this.tagEndsAt - Date.now()) / 1000) } : {}), ...(loser === undefined ? {} : { loser }) };
  }

  /** Change the game. The round clock starts with a new game; `loser` is set when it ran out. */
  private setTag(game: TagGame | null, loser?: number): void {
    if (game && game.it !== this.tag?.it) this.tagImmuneUntil = Date.now() + TAG_IMMUNE_SEC * 1000;
    if (game && !this.tag) {
      this.tagEndsAt = Date.now() + TAG_ROUND_SEC * 1000;
      this.tagTimer = setTimeout(() => this.setTag(null, this.tag!.it), TAG_ROUND_SEC * 1000);
    } else if (!game && this.tagTimer) { clearTimeout(this.tagTimer); this.tagTimer = null; }
    this.tag = game;
    this.tell(this.tagState(loser));
  }

  /** The day's races: worked out from the same buildings as the game, so a route nobody was given is refused. */
  private today(): NonNullable<Room["routes"]> {
    const day = raceDay(new Date());
    if (this.routes?.day !== day) {
      const pairs = dailyRoutes(day, raceSpots(buildings as unknown as Parameters<typeof raceSpots>[0]));
      this.routes = { day, list: pairs.map(([from, to]) => ({ key: `${from.id}>${to.id}`, from, to })) };
      void this.forgetOldRaces(day);
    }
    return this.routes;
  }

  private async forgetOldRaces(day: string): Promise<void> {
    const races = await this.state.storage.list({ prefix: "race:", limit: 1000 }), kicks = await this.state.storage.list({ prefix: "kick:", limit: 1000 }), hoops = await this.state.storage.list({ prefix: "hoop:", limit: 1000 }), discs = await this.state.storage.list({ prefix: "disc:", limit: 1000 });
    const old = [...races.keys(), ...kicks.keys(), ...hoops.keys(), ...discs.keys()].filter((k) => !k.startsWith(`race:${day}:`) && k !== `kick:${raceWeek(new Date())}` && k !== `disc:${day}` && k !== `hoop:${raceWeek(new Date())}`);
    for (let i = 0; i < old.length; i += 128) await this.state.storage.delete(old.slice(i, i + 128)); // 128 keys at most per call
  }

  /** Note when someone was last on foot at the start of each of the day's races. Bikes and scooters count, a car voids the run. */
  private trackRun(me: Player, pose: ReturnType<typeof decodePose>): void {
    if (!pose) return;
    me.hoopSince = me.ride === 0 && nearHoop(pose.x, pose.z) ? me.hoopSince || Date.now() : 0;
    me.at = me.ride || me.squirrel ? null : { x: pose.x, z: pose.z };
    this.today().list.forEach((race, i) => {
      if (me.ride === 3) me.leftStart[i] = 0; // no cars
      else if (atSpot(race.from, pose.x, pose.z)) me.leftStart[i] = Date.now();
      me.atFinish[i] = atSpot(race.to, pose.x, pose.z);
    });
  }

  /** Today's fastest times, kept in the room's storage. A new time is told to everyone.
   *  shortcut: the relay checks the runner was at both ends and the clock fits, not the path between; sample the poses if friends still fake times. */
  private async race(from: WebSocket, me: Player, m: RaceOut): Promise<void> {
    const { day, list } = this.today(), i = list.findIndex((r) => r.key === m.route);
    if (i < 0) return;
    const key = `race:${day}:${m.route}`;
    let board = (await this.state.storage.get<RaceTime[]>(key)) ?? [];
    const counts = m.t === "rtime" && !!me.atFinish[i] && believable(m.sec, me.leftStart[i] ?? 0, Date.now());
    const record = counts && m.sec < (board[0]?.sec ?? Infinity); // two finishes at once are safe: no message is delivered while storage is awaited
    if (counts) {
      me.leftStart[i] = 0; // one time per run
      if (m.token) void logRace(m.token, m.route, m.sec);
      await this.state.storage.put(key, (board = addTime(board, me.name, m.sec)));
    }
    if (record) this.note(me, "", `${me.name} set today's fastest time on a race route: ${m.sec.toFixed(2)} s`);
    const text = JSON.stringify({ t: "rboard", route: m.route, board, ...(record ? { record } : {}) } satisfies RaceBoard);
    for (const s of counts ? this.players.keys() : [from]) { try { s.send(text); } catch { /* closing */ } }
  }

  /** Most basketball points in a row, this week's board and the best ever, kept in the room's storage. A new best of someone's own is told to everyone.
   *  shortcut: the relay checks the player has been at a hoop long enough, not each shot; count the shots here if friends fake streaks. */
  private async hoops(from: WebSocket, me: Player, m: HoopOut): Promise<void> {
    const key = `hoop:${raceWeek(new Date())}`;
    let board = (await this.state.storage.get<HoopScore[]>(key)) ?? [], top = (await this.state.storage.get<HoopScore>("hooptop")) ?? null; // no "hoop:" in front: it outlives the week
    const counts = m.t === "bscore" && possiblePoints(m.points, me.hoopSince, Date.now()) && m.points > (board.find((e) => e.name === me.name)?.points ?? 0);
    const record = counts && m.points > (top?.points ?? 0);
    if (counts) await this.state.storage.put(key, (board = addScore(board, me.name, m.points)));
    if (counts && m.token) void logScore(m.token, "basketball", m.points);
    if (record) await this.state.storage.put("hooptop", (top = { name: me.name, points: m.points }));
    if (record) this.note(me, "", `${me.name} set a new basketball record: ${m.points} points`);
    const text = JSON.stringify({ t: "bboard", board, top, ...(record ? { record } : {}) } satisfies HoopBoardMsg);
    for (const s of counts ? this.players.keys() : [from]) { try { s.send(text); } catch { /* closing */ } }
  }

  /** The best dash ever at each distance. The relay times the run too, and a new record is told to everyone. */
  private async dash(from: WebSocket, me: Player, m: DashOut): Promise<void> {
    const now = Date.now();
    if (m.t === "tdstart") { me.dash = me.at && nearStart(me.at, m.dist) ? { dist: m.dist, at: now } : null; return; }
    let board = (await this.state.storage.get<DashRecords>("dashtop")) ?? noRecords(), record: Dash | undefined;
    if (m.t === "tdtime" && me.dash?.dist === m.dist && dashCounts(m.dist, m.sec, (now - me.dash.at) / 1000, me.at)) {
      me.dash = null; // one time per start
      const i = DASHES.indexOf(m.dist), best = board[i];
      if (!best || m.sec < best.sec) {
        record = m.dist;
        await this.state.storage.put("dashtop", (board = board.map((e, k) => (k === i ? { name: me.name, sec: m.sec } : e))));
        this.note(me, "", `${me.name} set a new ${m.dist} m dash record: ${m.sec.toFixed(2)} s`);
      }
    }
    const text = JSON.stringify({ t: "tdboard", board, ...(record ? { record } : {}) } satisfies DashBoardMsg);
    for (const s of record ? this.players.keys() : [from]) { try { s.send(text); } catch { /* closing */ } }
  }

  /** The best field goal visits of the week and the best ever, kept in the room's storage. Only the kicker hears back: the others ask when they open the map. */
  private async kick(from: WebSocket, me: Player, m: KickOut): Promise<void> {
    const key = `kick:${raceWeek(new Date())}`, now = Date.now();
    let pts = 0;
    if (m.t === "kask" && m.start) me.visit = 0;
    if (m.t === "kick" && now - me.kickAt >= KICK_GAP_MS && kickCounts(m, me.at)) {
      me.kickAt = now;
      ({ pts, greens: me.greens } = scoreKick(m, me.greens));
    }
    let board = (await this.state.storage.get<KickScore[]>(key)) ?? []; // two kicks at once are safe: no message is delivered while storage is awaited
    if (pts) await this.state.storage.put(key, (board = addVisit(board, me.name, me.visit += pts)));
    if (pts && m.t === "kick" && m.token) void logScore(m.token, "fieldgoal", me.visit);
    let top = (await this.state.storage.get<KickScore>("kicktop")) ?? null; // no "kick:" in front: it outlives the week
    if (pts && me.visit > (top?.pts ?? 0)) {
      await this.state.storage.put("kicktop", (top = { name: me.name, pts: me.visit }));
      this.note(me, "", `${me.name} set a new field goal record: ${me.visit} points`);
    }
    try { from.send(JSON.stringify({ t: "kboard", board, top } satisfies KickBoard)); } catch { /* closing */ }
  }

  /** Today's best rounds of disc golf, kept in the room's storage. The relay times them, and a round that counts is told to everyone. */
  private async disc(from: WebSocket, me: Player, m: DiscOut): Promise<void> {
    const { day } = this.today(), key = `disc:${day}`, now = Date.now();
    if (m.t === "dask" && m.start) me.discAt = now;
    let board = (await this.state.storage.get<DiscScore[]>(key)) ?? []; // two rounds at once are safe: no message is delivered while storage is awaited
    const sec = (now - me.discAt) / 1000, counts = m.t === "disc" && me.discAt > 0 && raceDay(new Date(me.discAt)) === day && roundCounts(m.throws, sec, me.at); // begun yesterday: other targets
    let record = false, top = (await this.state.storage.get<DiscScore>("disctop25")) ?? null; // no "disc:" in front: it outlives the day. 25: the record started over when targets came within 25 m
    if (counts) {
      me.discAt = 0; // one score per round
      const mine = { name: me.name, pts: roundPoints(day, m.throws), sec };
      record = beats(mine, board[0]);
      await this.state.storage.put(key, (board = addRound(board, mine)));
      if (beats(mine, top ?? undefined)) await this.state.storage.put("disctop25", (top = mine));
      if (record) this.note(me, "", `${me.name} set today's best disc golf round: ${mine.pts} points`);
      if (m.token) void logScore(m.token, "discgolf", mine.pts);
    }
    const text = JSON.stringify({ t: "dboard", board, top, ...(record ? { record } : {}) } satisfies DiscBoard);
    for (const s of counts ? this.players.keys() : [from]) { try { s.send(text); } catch { /* closing */ } }
  }

  /** Pass on what a player's ball or disc does, and keep it for those who join later. Scores do not come from here. */
  private sport(from: WebSocket, me: Player, event: SportEvent, ago: number): void {
    if (!me.hi || (event.g === "off" && !me.sport)) return;
    const now = Date.now(), p = thrownFrom(event);
    if (event.g !== "off") { // the end is always told, or their ball would stay with everyone
      if (me.ride || me.squirrel || me.seat || (p && me.at && Math.hypot(p.x - me.at.x, p.z - me.at.z) > SPORT_REACH_M)) return;
      if (!spend(me.sportBudget, now, 0, SPORT_RATE, SPORT_BURST)) return;
    }
    const told = { event, at: now - ago };
    me.sport = event.g === "off" ? null : told;
    this.broadcast(sportMsg(me.id, told), from);
  }

  /** Show a line to the room. A signed in line is recorded and shown with the account's name; a guest's goes out under their filtered nickname, unrecorded. */
  /** A line for the dashboard console that nothing else stores: guest chat, or (with no name) a new record. */
  private note(me: Player, who: string, said: string): void {
    if (me.production && this.env?.SUPABASE_SERVICE_ROLE_KEY) void rpc(this.env, "line", { who, said }).catch(() => {});
  }

  private async chat(from: WebSocket, me: Player, say: SayOut): Promise<void> {
    const refuse = (): void => { try { from.send(JSON.stringify({ t: "unsent" } satisfies Unsent)); } catch { /* closing */ } };
    const account = accountOf(say.token);
    if (say.token && !account) return refuse();
    // shortcut: a guest's mute follows the key their browser sends, so a reload lifts it; key on something sturdier if guests abuse that
    const who = account || `guest:${me.key ?? me.guest}`, record = this.offences.get(who) ?? { strikes: [], mutedUntil: 0 };
    if (Date.now() < record.mutedUntil) return refuse();
    const { text, flagged } = censor(say.text);
    const name = account ? await logChat(say.token, text) : me.name;
    if (name === null) { me.sayAt = Date.now() + REFUSED_MS; return refuse(); }
    if (flagged) { strike(record, Date.now()); this.offences.set(who, record); } // masked, and repeat offenders are muted. Only now is the account known to be theirs
    if (!account) this.note(me, censor(name).text, text);
    this.broadcast(JSON.stringify({ t: "say", id: me.id, name: censor(name).text, text } satisfies Say), from);
  }

  /** Follow the FSAE car from its driver's poses, and tell the room where it was left when they get out. */
  private trackFsae(me: Player, pose: ReturnType<typeof decodePose>): void {
    if (pose?.fsae && (!this.fsaeDriver || this.fsaeDriver === me.id)) {
      this.fsaeDriver = me.id;
      this.fsaeAt = { x: pose.x, z: pose.z, yaw: pose.yaw };
    } else if (this.fsaeDriver === me.id) this.parkFsae();
  }

  private parkFsae(): void {
    this.fsaeDriver = 0;
    this.tell({ t: "fsae", at: this.fsaeAt });
  }

  /** Board someone's ride if it has room, or get off. Everyone, the passenger included, hears the result. */
  private seat(me: Player, m: NonNullable<ReturnType<typeof parseSeatOut>>): void {
    if (!me.hi) return;
    if (m.t === "unboard") { if (me.seat) { me.seat = 0; this.tell({ t: "seat", id: me.id, on: 0 }); } return; }
    const driver = [...this.players.values()].find((p) => p.id === m.to && p.hi) ?? (this.bots?.has(m.to) ? { id: m.to, ride: this.bots.rideOf(m.to, Date.now()), seat: 0 } : undefined);
    if (!driver || driver === me || me.seat || me.ride || !driver.ride || driver.seat || driver.id === this.fsaeDriver) return; // the FSAE car has one seat
    const seated = [...this.players.values()].filter((p) => p.seat === driver.id).length;
    if (!hasRoom(driver.ride, seated)) return;
    me.seat = driver.id;
    this.tell({ t: "seat", id: me.id, on: driver.id });
  }

  /** Everyone sitting with driver `id` is out of their seat. */
  private clearSeats(id: number): void {
    for (const p of this.players.values()) if (p.seat === id) { p.seat = 0; this.tell({ t: "seat", id: p.id, on: 0 }); }
  }

  /** Someone leaves the helicopter: a pilot hands it to the first rider, or the last one out parks or crashes it. */
  private heliOut(h: number, me: Player, grounded: boolean, at: Parameters<typeof heliLeave>[3]): void {
    if (!aboard(this.helis[h]!, me.id)) return;
    const r = heliLeave(this.helis[h]!, me.id, grounded, at);
    this.setHeli(h, r.state, r.takeover);
  }

  private setHeli(h: number, state: HeliState, take: number): void {
    this.helis[h] = state;
    this.tell({ t: "heli", h, state, take });
    const timer = this.wreckTimers[h];
    if (timer) clearTimeout(timer);
    this.wreckTimers[h] = state.phase === "wreck" ? setTimeout(() => { this.wreckTimers[h] = null; this.setHeli(h, respawn(this.helis[h]!), 0); }, HELI_RESPAWN_SEC * 1000) : null;
  }

  private tell(msg: Seat | Heli | Fsae | Sky | TagState | KartMsg | KartTopMsg | MatchMsg): void {
    const text = JSON.stringify(msg);
    for (const s of this.players.keys()) { try { s.send(text); } catch { /* closing */ } }
  }

  private broadcast(msg: string | ArrayBuffer, except: WebSocket, legacy = msg): void {
    for (const [s, p] of this.players) if (s !== except) { try { s.send(p.social ? msg : legacy); } catch { /* closing */ } }
  }

  private startBots(): void {
    if (this.bots || !CONFIG.bot.count) return;
    try { this.bots = new BotLobby((campus ??= readFlatMap(campusBin)), Date.now(), Math.random, { tag: () => this.tag, punched: (from, to) => this.pass(from, to), carries: (id) => [...this.players.values()].some((p) => p.seat === id) }); } catch (error) { console.error("bots", error); return; }
    this.botTimer = setInterval(() => {
      try {
        const { joins, leaves, dropped, news } = this.bots!.tick(Date.now());
        for (const id of [...dropped, ...leaves]) this.clearSeats(id);
        for (const id of leaves) { this.leaveGame(id); this.toBotClients(JSON.stringify({ t: "leave", id } satisfies Leave)); }
        for (const join of joins) this.toBotClients(JSON.stringify(join));
        this.toBotClients(news);
      } catch (error) { console.error("bots", error); this.stopBots(); } // the lobby carries on without them
    }, CONFIG.bot.aheadMs);
  }

  private stopBots(): void {
    if (this.botTimer) clearInterval(this.botTimer);
    for (const { id } of this.bots?.joins ?? []) { this.clearSeats(id); this.leaveGame(id); this.toBotClients(JSON.stringify({ t: "leave", id } satisfies Leave)); }
    this.bots = this.botTimer = null;
  }

  /** Games from before there were fake players do not ask for them, and would not know what to do with one. */
  private toBotClients(msg: string | ArrayBuffer | null): void {
    if (msg !== null) for (const [s, p] of this.players) if (p.bots) { try { s.send(msg); } catch { /* closing */ } }
  }

  private drop(ws: WebSocket, p: Player): void {
    if (!this.players.delete(ws)) return;
    this.bots?.gone(p.id);
    if (!this.players.size) this.stopBots(); // an empty room does no work
    if (!this.players.size && this.sweeper) { clearInterval(this.sweeper); this.sweeper = null; }
    this.ids.delete(p.id);
    if (p.production) this.presence();
    this.clearSeats(p.id);
    for (const key of this.invites.keys()) if (key.split(":").includes(String(p.id))) this.invites.delete(key); // the id gets reused
    this.leaveGame(p.id);
    if (this.players.size) this.kart?.drop(p.id);
    else { this.kart?.dispose(); this.kart = null; }
    const leftMatch = this.matches.drop(p.id);
    if (leftMatch) this.tell({ t: "match", ...leftMatch } satisfies MatchMsg);
    const h = aboardAny(this.helis, p.id);
    if (h >= 0) this.heliOut(h, p, false, null); // dropped off the network: no pose, so it carries on from where it was last known
    if (p.hi) this.broadcast(JSON.stringify({ t: "leave", id: p.id } satisfies Leave), ws);
    if (this.skyBy === p.id) { this.skyBy = 0; if (this.sky.offset) this.tell(this.sky = { ...this.sky, offset: 0 }); } // the admin's time goes with them: the room is back on real time
    if (this.fsaeDriver === p.id) this.parkFsae(); // dropped off the network: it stays where it was last seen
  }
}

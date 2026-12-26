// Shared room match/seat manager for multiplayer court, table, and circle sports (beer pong, spikeball, volleyball, frisbee catch).
// Pure TypeScript, no engine imports. The relay owns seat assignment and host promotion; gameplay events are validated and relayed.

export const MATCH_GAMES = ["pong", "spike", "volley", "frisbee"] as const;
export type MatchGame = typeof MATCH_GAMES[number];

export interface MatchSpec {
  readonly max: number;
  /** Order in which empty seats are filled so 2 players face each other on opposite teams. */
  readonly order: readonly number[];
}

export const MATCH_SPECS: Record<MatchGame, MatchSpec> = {
  pong: { max: 2, order: [0, 1] },
  spike: { max: 4, order: [0, 2, 1, 3] },
  volley: { max: 6, order: [0, 3, 1, 4, 2, 5] },
  frisbee: { max: 6, order: [0, 1, 2, 3, 4, 5] },
};

export const MATCH_MAX_SPOT = 63;
export const MATCH_EVENT_MAX_BYTES = 1024;
export const MATCH_MAX_ACTIVE = 64;

export interface MatchState {
  game: MatchGame;
  spot: number;
  /** Player id in each seat, or null when the seat is open (played by an NPC). */
  seats: (number | null)[];
  /** Lowest occupied seat's player id, 0 when empty. */
  host: number;
  /** Random seed generated when the first real player joins. */
  seed: number;
}

export type MatchOut =
  | { t: "mjoin"; game: MatchGame; spot: number }
  | { t: "mleave"; game: MatchGame; spot: number }
  | { t: "mevt"; game: MatchGame; spot: number; ev: Record<string, unknown> };

export type MatchMsg =
  | ({ t: "match" } & MatchState)
  | { t: "mevt"; game: MatchGame; spot: number; id: number; ev: Record<string, unknown> }
  | { t: "mfull"; game: MatchGame; spot: number };

export const matchKey = (game: MatchGame, spot: number): string => `${game}:${spot}`;
export const isMatchGame = (v: unknown): v is MatchGame => typeof v === "string" && (MATCH_GAMES as readonly string[]).includes(v);
const validSpot = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= MATCH_MAX_SPOT;
const validEvent = (v: unknown): v is Record<string, unknown> => {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const k = (v as { k?: unknown }).k;
  if (typeof k !== "string" || !/^[a-z]{1,16}$/.test(k)) return false;
  return JSON.stringify(v).length <= MATCH_EVENT_MAX_BYTES;
};

export function parseMatchOut(text: string): MatchOut | null {
  try {
    const m = JSON.parse(text) as { t?: unknown; game?: unknown; spot?: unknown; ev?: unknown };
    if (!isMatchGame(m.game) || !validSpot(m.spot)) return null;
    if (m.t === "mjoin" || m.t === "mleave") return { t: m.t, game: m.game, spot: m.spot };
    if (m.t === "mevt" && validEvent(m.ev)) return { t: "mevt", game: m.game, spot: m.spot, ev: m.ev };
    return null;
  } catch { return null; }
}

export function cleanMatchState(raw: Record<string, unknown>): MatchState | null {
  if (!isMatchGame(raw.game) || !validSpot(raw.spot)) return null;
  const spec = MATCH_SPECS[raw.game];
  if (!Array.isArray(raw.seats) || raw.seats.length !== spec.max) return null;
  if (!raw.seats.every((s) => s === null || (Number.isInteger(s) && (s as number) > 0))) return null;
  if (!Number.isInteger(raw.host) || (raw.host as number) < 0) return null;
  if (!Number.isInteger(raw.seed) || (raw.seed as number) < 0) return null;
  return { game: raw.game, spot: raw.spot, seats: [...(raw.seats as (number | null)[])], host: raw.host as number, seed: raw.seed as number };
}

export function parseMatchMsg(raw: Record<string, unknown>): MatchMsg | null {
  if (raw.t === "match") {
    const s = cleanMatchState(raw);
    return s && { t: "match", ...s };
  }
  if (raw.t === "mfull") return isMatchGame(raw.game) && validSpot(raw.spot) ? { t: "mfull", game: raw.game, spot: raw.spot } : null;
  if (raw.t === "mevt") {
    return isMatchGame(raw.game) && validSpot(raw.spot) && Number.isInteger(raw.id) && (raw.id as number) > 0 && validEvent(raw.ev)
      ? { t: "mevt", game: raw.game, spot: raw.spot, id: raw.id as number, ev: raw.ev } : null;
  }
  return null;
}

const pickHost = (seats: readonly (number | null)[], order: readonly number[]): number => {
  for (const s of order) if (seats[s] !== null) return seats[s]!;
  return 0;
};

/** Minimal client surface a sport system needs from Net. */
export interface MatchHost {
  readonly id: number;
  readonly matchesReady: boolean;
  nameOf(id: number): string;
  poseOf(id: number): { x: number; y: number; z: number; yaw: number } | null;
  matchOf(game: MatchGame, spot: number): MatchState | null;
  setMatchHandler(game: MatchGame, handler: { onState: (s: MatchState) => void; onEvent: (spot: number, id: number, ev: Record<string, unknown>) => void; onFull?: (spot: number) => void }): void;
  joinMatch(game: MatchGame, spot: number): void;
  leaveMatch(game: MatchGame, spot: number): void;
  sendMatchEvent(game: MatchGame, spot: number, ev: Record<string, unknown>): void;
}

/** Manages all active sport matches inside one room. Pure so it can be unit tested directly. */
export class MatchHub {
  private readonly rooms = new Map<string, MatchState>();
  private readonly membership = new Map<number, string>(); // playerId -> matchKey

  constructor(private readonly rnd: () => number = Math.random) {}

  /** All currently active (non-empty) matches, for newcomers joining the room. */
  active(): MatchState[] {
    return [...this.rooms.values()].map((m) => ({ ...m, seats: [...m.seats] }));
  }

  get(game: MatchGame, spot: number): MatchState | undefined {
    return this.rooms.get(matchKey(game, spot));
  }

  /** Seat `playerId` in `(game, spot)`. Returns updated states to broadcast (including leaving any prior match), or `full: true`. */
  join(playerId: number, game: MatchGame, spot: number): { changes: MatchState[]; full?: true } {
    const key = matchKey(game, spot);
    const changes: MatchState[] = [];
    const prevKey = this.membership.get(playerId);
    if (prevKey === key) return { changes };
    let state = this.rooms.get(key);
    if (!state && this.rooms.size >= MATCH_MAX_ACTIVE) return { changes, full: true };
    const spec = MATCH_SPECS[game];
    if (state && !state.seats.includes(null)) return { changes, full: true };
    if (prevKey) {
      const left = this.leaveByKey(playerId, prevKey);
      if (left) changes.push(left);
    }
    if (!state) {
      state = { game, spot, seats: Array.from({ length: spec.max }, () => null), host: 0, seed: Math.floor(this.rnd() * 0xffffffff) >>> 0 };
      this.rooms.set(key, state);
    }
    const open = spec.order.find((s) => state!.seats[s] === null);
    if (open === undefined) return { changes, full: true };
    state.seats[open] = playerId;
    state.host = pickHost(state.seats, spec.order);
    this.membership.set(playerId, key);
    changes.push({ ...state, seats: [...state.seats] });
    return { changes };
  }

  /** Remove `playerId` from `(game, spot)`. */
  leave(playerId: number, game: MatchGame, spot: number): MatchState | null {
    return this.leaveByKey(playerId, matchKey(game, spot));
  }

  /** Remove `playerId` from whichever match they are in (used on disconnect). */
  drop(playerId: number): MatchState | null {
    const key = this.membership.get(playerId);
    return key ? this.leaveByKey(playerId, key) : null;
  }

  /** True if `playerId` currently holds a seat in `(game, spot)`. */
  has(playerId: number, game: MatchGame, spot: number): boolean {
    return this.membership.get(playerId) === matchKey(game, spot);
  }

  clear(): void {
    this.rooms.clear();
    this.membership.clear();
  }

  private leaveByKey(playerId: number, key: string): MatchState | null {
    const state = this.rooms.get(key);
    if (!state) {
      if (this.membership.get(playerId) === key) this.membership.delete(playerId);
      return null;
    }
    const idx = state.seats.indexOf(playerId);
    if (idx < 0) return null;
    state.seats[idx] = null;
    if (this.membership.get(playerId) === key) this.membership.delete(playerId);
    state.host = pickHost(state.seats, MATCH_SPECS[state.game].order);
    const snapshot: MatchState = { ...state, seats: [...state.seats] };
    if (state.host === 0) this.rooms.delete(key);
    return snapshot;
  }
}

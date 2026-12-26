import type { Scene } from "@babylonjs/core";
import { chunkOf } from "../../shared/coords";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { chunkKey, parseChunkKey, planStreaming, } from "./chunkStreamer";

/** Enable collisions only on terrain/building chunks within `radius` chunks of `(cx, cz)`, saving ~5x collision checks. */
export function updateChunkCollisions(scene: Scene, cx: number, cz: number, radius: number): void {
  for (const m of scene.meshes) {
    const c = (m.metadata as { collidableChunk?: { cx: number; cz: number; prepare?: () => void } } | null)?.collidableChunk;
    if (!c) continue;
    m.checkCollisions = Math.max(Math.abs(c.cx - cx), Math.abs(c.cz - cz)) <= radius;
    if (m.checkCollisions && c.prepare) { c.prepare(); delete c.prepare; }
  }
}

/** One kind of per-chunk content (terrain meshes, buildings, paths). Load builds it, unload frees it. */
export interface ChunkLayer {
  readonly name: string;
  /** Has content past the real ground too, where the other layers know no heights. */
  readonly anywhere?: true;
  /** Begin async work while earlier layers build. loadSteps must also work without preparation. */
  prepare?(cx: number, cz: number): Promise<void> | void;
  load(cx: number, cz: number): void;
  /** Optional incremental version of load: each yield is a safe place to stop for the frame. */
  loadSteps?(cx: number, cz: number): Generator<void>;
  unload(cx: number, cz: number): void;
  /** The loading screen is over: release anything only that rush needed. */
  settle?(): void;
}

/** Streams every layer by distance from the player. Layers must tolerate chunks that have no content. */
export class ChunkManager implements System {
  readonly runWhilePreparing = true;
  private loaded = new Set<string>();
  private preparing = new Map<string, Set<ChunkLayer>>(); // layers still working on a chunk that is not built yet
  private settled = false;
  private job: { key: string; steps: Generator<void | "wait">; ms: number } | null = null; // chunk load in progress
  revision = 0; // bumped whenever a chunk finishes loading or unloads
  /** Longest single chunk load or unload so far, in ms. The perf check reads this. */
  maxOpMs = 0;
  /** Longest time one update() spent streaming, the number that shows up as a hitch. */
  maxFrameMs = 0;
  /** Per-layer load time totals and worst case, ms, to find which layer is heavy. */
  layerMs: Record<string, { total: number; max: number; n: number; maxStepMs: number; worstChunk: string }> = {};

  resetStats(): void {
    this.maxFrameMs = this.maxOpMs = 0;
    this.layerMs = {};
  }

  constructor(
    private position: () => { x: number; z: number },
    private available: ReadonlySet<string> | null,
    private layers: readonly ChunkLayer[],
    private loading: () => boolean = () => false, // the loading screen is up: no frame rate to protect, so spend far more of each frame
    private real: ReadonlySet<string> | null = available, // chunks with real ground
  ) {}

  private layersAt(cx: number, cz: number): readonly ChunkLayer[] { return !this.real || this.real.has(chunkKey(cx, cz)) ? this.layers : this.layers.filter((l) => l.anywhere); }

  get loadedCount(): number { return this.loaded.size; }

  /** Chunks loaded around the player in each direction. Lower is faster on weak laptops; chunks past the new radius unload with the usual margin. */
  loadRadius: number = CONFIG.streaming.loadRadiusChunks;

  /** Is the chunk holding (x, z) completely built? */
  built(x: number, z: number): boolean { const c = chunkOf({ x, z }), k = chunkKey(c.cx, c.cz); return this.loaded.has(k) && this.job?.key !== k; }

  get areaReady(): boolean { return !this.job && this.areaPart === 1; }

  /** Share of the chunks around the player that are built or being built, 0 to 1. */
  get areaPart(): number {
    const missing = planStreaming(chunkOf(this.position()), this.loaded, this.available, {
      loadRadius: this.loadRadius, unloadRadius: Infinity, maxLoads: Infinity,
    }).load.length;
    return missing ? this.loaded.size / (this.loaded.size + missing) : 1;
  }

  update(): void {
    const t0 = performance.now();
    this.stream();
    this.maxFrameMs = Math.max(this.maxFrameMs, performance.now() - t0);
  }

  private stream(): void {
    const s = CONFIG.streaming, loading = this.loading();
    if (!loading && !this.settled) { this.settled = true; for (const l of this.layers) l.settle?.(); }
    const plan = planStreaming(chunkOf(this.position()), this.loaded, this.available, {
      loadRadius: this.loadRadius, unloadRadius: this.loadRadius + s.unloadRadiusChunks - s.loadRadiusChunks, maxLoads: loading ? Infinity : s.maxLoadsPerFrame,
    });
    if (loading) for (const c of plan.load) this.prepare(c.cx, c.cz); // hand the workers everything now, they run beside the rest of the setup
    // Time-sliced: the first step always runs, more only while this frame's budget lasts, so a border crossing spreads over frames.
    const start = performance.now(), budget = loading ? s.loadingBudgetMs : s.opBudgetMs;
    let ops = 0;
    const ok = (): boolean => ops++ === 0 || performance.now() - start < budget;
    for (const c of plan.unload.slice(0, s.maxLoadsPerFrame)) { if (!ok()) return; this.unloadChunk(c.cx, c.cz); }
    const queue = [...plan.load];
    while (ok()) {
      if (!this.job) {
        const next = loading ? queue.findIndex((c) => !this.prepare(c.cx, c.cz).size) : 0; // nobody is watching yet: take whichever chunk is ready
        const c = queue[next];
        if (!c) return;
        queue.splice(next, 1);
        this.loaded.add(chunkKey(c.cx, c.cz));
        this.job = { key: chunkKey(c.cx, c.cz), steps: this.loadSteps(c.cx, c.cz), ms: 0 };
      }
      const t = performance.now();
      const r = this.job.steps.next();
      this.job.ms += performance.now() - t;
      if (r.value === "wait") return;
      if (r.done) { this.maxOpMs = Math.max(this.maxOpMs, this.job.ms); this.job = null; this.revision++; }
    }
  }

  dispose(): void {
    for (const k of [...this.loaded]) { const c = parseChunkKey(k); this.unloadChunk(c.cx, c.cz); }
  }

  /** Start every layer's async work for a chunk, once. Returns the layers still at it. */
  private prepare(cx: number, cz: number): ReadonlySet<ChunkLayer> {
    const key = chunkKey(cx, cz), started = this.preparing.get(key);
    if (started) return started;
    const pending = new Set<ChunkLayer>();
    this.preparing.set(key, pending);
    for (const l of this.layersAt(cx, cz)) {
      if (!l.prepare) continue;
      const work = l.prepare(cx, cz);
      if (work) {
        pending.add(l);
        void work.catch(e => console.warn(l.name, "preparation failed", e)).finally(() => pending.delete(l));
      }
    }
    return pending;
  }

  /** Every layer's load for one chunk as steps. A layer without loadSteps runs whole in one step. */
  private *loadSteps(cx: number, cz: number): Generator<void | "wait"> {
    const pending = this.prepare(cx, cz);
    this.preparing.delete(chunkKey(cx, cz)); // this job holds it from here
    for (const l of this.layersAt(cx, cz)) {
      while (pending.has(l)) yield "wait";
      const m = this.layerMs[l.name] ??= { total: 0, max: 0, n: 0, maxStepMs: 0, worstChunk: "" };
      let layerTotal = 0;
      try {
        let start = performance.now();
        const steps = l.loadSteps ? l.loadSteps(cx, cz) : (l.load(cx, cz), null);
        for (;;) {
          const done = !steps || steps.next().done;
          const ms = performance.now() - start;
          layerTotal += ms;
          if (ms > m.maxStepMs) { m.maxStepMs = ms; m.worstChunk = chunkKey(cx, cz); }
          if (done) break;
          yield;
          start = performance.now();
        }
      } catch (e) { console.warn(`${l.name} chunk ${cx},${cz} failed to load`, e); } // one bad chunk must not stop the rest
      m.total += layerTotal; m.n++; m.max = Math.max(m.max, layerTotal);
      yield;
    }
  }

  private unloadChunk(cx: number, cz: number): void {
    const t = performance.now();
    this.loaded.delete(chunkKey(cx, cz));
    this.revision++;
    if (this.job?.key === chunkKey(cx, cz)) { this.job.steps.return(undefined); this.job = null; } // abandon a half-built chunk
    for (const l of this.layersAt(cx, cz)) {
      try { l.unload(cx, cz); } catch (e) { console.warn(`${l.name} chunk ${cx},${cz} failed to unload`, e); }
    }
    this.maxOpMs = Math.max(this.maxOpMs, performance.now() - t);
  }
}

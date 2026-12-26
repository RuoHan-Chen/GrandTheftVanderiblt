import { isTabAudioActive, watchTabAudio } from "../core/audioFocus";
import type { EventBus, GameEvents } from "../core/events";
import { CONFIG } from "../core/config";
import { mixLevel, type Mix } from "../core/mixer";
import { loadBanks, playTake, takes, type Banks } from "../core/recordings";

const T = CONFIG.audio.sport, R = CONFIG.audio.recorded;
const FILES = {
  bounce: takes("bounce", 4), rim: takes("rim", 2), board: takes("board", 3), net: takes("net", 2), kick: takes("kick", 2), doink: ["doink.ogg"],
  whoosh: takes("whoosh", 3), turf: takes("turf", 2), chains: takes("chains", 3), tin: takes("tin", 3),
} as const;

/** How loud an impact at `speed` m/s is, 0..1. Too soft or not a number is silent. */
export function impactLevel(speed: number, full: number): number {
  const v = Math.abs(speed);
  return v >= T.minSpeed ? Math.min(1, v / full) : 0;
}

/** How loud something is from so far away: full up close, nothing from soundM out. */
export const nearness = (meters: number): number => Math.max(0, 1 - meters / CONFIG.remoteSports.soundM) ** 2;

interface Rig { ctx: AudioContext; master: GainNode; hits: GainNode; noise: AudioBuffer; banks: Banks<keyof typeof FILES> }

/** Basketball, field goal and disc golf sounds: recordings, or a version made in code until they load or if they do not. Chimes are always made in code. They follow the "impacts" slider. */
export class SportAudio {
  private rig: Rig | null = null;
  private paused = false;
  private indoors = false;
  private level = 1; // of the sound being made now
  private focused = isTabAudioActive();

  constructor(events: EventBus, private volume: number, private mix?: Mix) {
    events.on("settingsChanged", (s) => { this.volume = s.volume; this.mix = s.mix; this.sync(); });
    events.on("pauseChanged", ({ paused }) => { this.paused = paused; this.sync(); });
    events.on("indoorsChanged", ({ indoors }) => { this.indoors = indoors; });
    events.on("bullWin", () => this.perfect()); // indoors, and only for the one who rode
    watchTabAudio((on) => { this.focused = on; this.sync(); });
  }

  /** Whatever make plays, as loud as it is from so many meters away. Silent indoors. */
  from(meters: number, make: () => void): void {
    if (this.indoors) return;
    this.level = nearness(meters);
    if (this.level > 0) make();
    this.level = 1;
  }

  basketball({ what, speed }: Pick<GameEvents["basketballHit"], "what" | "speed">): void {
    if (what === "floor") this.bounce(speed);
    else if (what === "ring" || what === "pole") this.rimClank(speed);
    else if (what === "net") this.swish();
    else this.backboard(speed);
  }

  fieldGoal({ what, speed }: Pick<GameEvents["fieldGoal"], "what" | "speed">): void {
    if (what === "kick") this.kick(speed);
    else if (what === "good") this.chime(3);
    else if (what === "perfect") this.perfect();
    else if (what !== "noGood") this.doink(speed);
  }

  discGolf({ what, speed }: Pick<GameEvents["discGolf"], "what" | "speed">): void {
    if (what === "throw") return this.whoosh(speed);
    if (what === "ground") return this.turf(speed);
    if (what === "wall") return this.backboard(speed);
    if (what === "pop") return this.pop();
    if (what === "best") return this.chime(5);
    if (what === "round") return this.chime(4);
    if (what === "basket") this.chains();
    else if (what === "bin") this.tin();
    else if (what === "chair") this.backboard(speed);
    else if (what === "catcher") this.dribble();
    this.chime(3);
  }

  /** Beer pong is made in code: a hollow plastic tick, a splash and gulps. */
  pong({ what, speed }: Pick<GameEvents["pong"], "what" | "speed">): void {
    const g = T.gain.pong * impactLevel(speed, T.fullSpeed.pong);
    if (what === "throw") return this.whoosh(speed);
    if (what === "table" || what === "floor") { const hz = what === "table" ? 1250 : 880; this.tone("sine", hz, hz * 0.86, g, 0.05); return this.hiss("bandpass", 2600, 1700, g * 0.4, 0.02); }
    if (what === "rim") { this.tone("triangle", 620, 480, g, 0.07); return this.hiss("bandpass", 1500, 900, g * 0.6, 0.05); }
    if (what === "sunk") { this.hiss("bandpass", 1500, 380, T.gain.splash, 0.24, 0.006); this.tone("sine", 300, 660, T.gain.splash, 0.12, 0.03); return this.chime(3); }
    if (what === "gulp") return this.tone("sine", 260, 130, T.gain.gulp, 0.13, 0, 0.02);
    if (what === "win") return this.perfect();
    [392, 370, 349, 311].forEach((hz, i) => this.tone("triangle", hz, i === 3 ? hz * 0.9 : hz, T.gain.fanfare * 0.7, i === 3 ? 0.9 : 0.26, i * 0.24)); // a small sad trombone
  }

  bounce(speed: number): void { this.ball(impactLevel(speed, T.fullSpeed.bounce)); }

  dribble(): void { this.ball(T.dribble); }

  rimClank(speed: number): void {
    const level = impactLevel(speed, T.fullSpeed.rim), g = T.gain.rim * level;
    if (this.take("rim", level)) return;
    // Uneven partials so it reads as struck metal, not a chord.
    for (const [hz, part, sec] of [[410, 1, 0.55], [1090, 0.6, 0.4], [1770, 0.4, 0.25]] as const) this.tone("triangle", hz, hz * 0.99, g * part, sec);
    this.hiss("highpass", 2500, 2500, g, 0.04);
  }

  backboard(speed: number): void {
    const level = impactLevel(speed, T.fullSpeed.board), g = T.gain.board * level;
    if (this.take("board", level)) return;
    this.tone("sine", 130, 85, g, 0.22);
    this.tone("triangle", 240, 215, g * 0.4, 0.14);
    this.hiss("lowpass", 900, 500, g, 0.08);
  }

  swish(): void {
    if (this.take("net", 1)) return;
    this.hiss("bandpass", 6500, 1800, T.gain.swish, 0.32, 0.04);
    this.hiss("highpass", 4000, 3000, T.gain.swish * 0.4, 0.2, 0.02);
  }

  kick(speed: number = T.fullSpeed.kick): void {
    const level = impactLevel(speed, T.fullSpeed.kick), g = T.gain.kick * level;
    if (this.take("kick", level)) return;
    this.tone("sine", 190, 50, g, 0.2);
    this.hiss("lowpass", 1600, 300, g * 0.8, 0.09);
  }

  doink(speed: number): void {
    const level = impactLevel(speed, T.fullSpeed.doink), g = T.gain.doink * level;
    if (this.take("doink", level)) return;
    // Hollow steel upright: a long ring with a small pitch drop.
    for (const [hz, part, sec] of [[340, 1, 1.3], [343, 0.7, 1.2], [930, 0.45, 0.7], [1820, 0.2, 0.3]] as const) this.tone("sine", hz, hz * 0.97, g * part, sec);
    this.hiss("bandpass", 2000, 1200, g, 0.05);
  }

  /** A little rising fanfare. */
  perfect(): void {
    for (const [i, hz] of [523, 659, 784, 1047].entries()) this.tone("triangle", hz, hz, T.gain.fanfare, i === 3 ? 0.9 : 0.2, i * 0.11);
  }

  /** A disc leaving the hand. */
  whoosh(speed: number): void {
    const level = impactLevel(speed, T.fullSpeed.disc), g = T.gain.whoosh * level;
    if (this.take("whoosh", level)) return;
    this.hiss("bandpass", 700, 2600, g, 0.34, 0.09);
    this.tone("triangle", 1500, 900, g * 0.12, 0.05);
  }

  /** A disc skipping off grass. */
  turf(speed: number): void {
    const level = impactLevel(speed, T.fullSpeed.turf), g = T.gain.turf * level;
    if (this.take("turf", level)) return;
    this.hiss("lowpass", 1300, 350, g, 0.11);
    this.tone("sine", 210, 120, g * 0.5, 0.07);
  }

  /** A curtain of chains: a burst of small bright links, thinning out. */
  chains(): void {
    if (this.take("chains", 1)) return;
    const g = T.gain.chains;
    for (let i = 0; i < 26; i++) {
      const hz = 2100 + Math.random() * 3800, at = Math.random() ** 1.8 * 0.9;
      this.tone("triangle", hz, hz * 0.985, g * (1 - at * 0.8) * (0.5 + Math.random() * 0.5), 0.12 + Math.random() * 0.2, at);
    }
    this.hiss("highpass", 5000, 3800, g * 1.4, 0.45);
  }

  /** A trash can taking one for the team. */
  tin(): void {
    const g = T.gain.tin;
    for (const [k, hz] of [2700, 3300, 2900, 3500].entries()) this.tone("square", hz, hz * 0.7, g * 0.05, 0.05, 0.42 + k * 0.085); // and the tenant
    if (this.take("tin", 1)) return;
    for (const [hz, level, sec] of [[182, 1, 0.5], [437, 0.55, 0.38], [741, 0.35, 0.3], [1210, 0.2, 0.2]] as const) this.tone("triangle", hz, hz * 0.96, g * level * 0.6, sec);
    this.hiss("bandpass", 1600, 700, g, 0.12);
  }

  /** Something new on the lawn. */
  pop(): void { this.tone("sine", 320, 880, T.gain.pop, 0.13); }

  /** Rising notes for a hit, more of them for something better. */
  chime(notes: number): void { [523, 659, 784, 1047, 1319].slice(0, notes).forEach((hz, i) => { this.tone("triangle", hz, hz, T.gain.chime, 0.4, 0.12 + i * 0.09, 0.008); }); }

  private ball(level: number): void {
    if (this.take("bounce", level)) return;
    const gain = T.gain.bounce * level;
    this.tone("sine", 165 + Math.random() * 15, 75, gain, 0.16);
    this.hiss("lowpass", 1200, 400, gain * 0.5, 0.05);
  }

  /** Plays a recording at 0..1 of its full level. False without one; a level of 0 counts as played, since there is nothing to hear. */
  private take(bank: keyof typeof FILES, level: number): boolean {
    if (level <= 0) return true;
    const r = this.live();
    return r !== null && playTake(r.hits, r.banks[bank], R[bank] * level * this.level);
  }

  /** Null while silent, so nothing queues up to play on unpause. */
  private live(): Rig | null {
    if (this.paused || !this.focused || this.volume <= 0 || typeof AudioContext === "undefined") return null;
    if (!this.rig) {
      const ctx = new AudioContext(), master = ctx.createGain(), hits = ctx.createGain();
      master.connect(ctx.destination); hits.connect(master);
      const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.rig = { ctx, master, hits, noise, banks: {} };
      void loadBanks(ctx, FILES, this.rig.banks);
      this.sync();
    }
    if (this.rig.ctx.state === "suspended") void this.rig.ctx.resume();
    return this.rig;
  }

  private sync(): void {
    if (!this.rig) return;
    const { ctx, master, hits } = this.rig, active = !this.paused && this.focused;
    master.gain.value = active ? this.volume : 0;
    hits.gain.value = mixLevel(this.mix, "impacts");
    if (active) { if (ctx.state === "suspended") void ctx.resume(); }
    else if (ctx.state === "running") void ctx.suspend();
  }

  private envelope(r: Rig, gain: number, start: number, sec: number, attack: number): GainNode {
    const g = r.ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(gain, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, start + sec);
    g.connect(r.hits);
    return g;
  }

  private tone(type: OscillatorType, from: number, to: number, gain: number, sec: number, delay = 0, attack = 0.004): void {
    const r = gain > 0 ? this.live() : null;
    if (!r) return;
    const t = r.ctx.currentTime + delay, osc = r.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t); osc.frequency.exponentialRampToValueAtTime(to, t + sec);
    osc.connect(this.envelope(r, gain * this.level, t, sec, attack));
    osc.start(t); osc.stop(t + sec);
  }

  private hiss(type: BiquadFilterType, from: number, to: number, gain: number, sec: number, attack = 0.004): void {
    const r = gain > 0 ? this.live() : null;
    if (!r) return;
    const t = r.ctx.currentTime, src = r.ctx.createBufferSource(), filter = r.ctx.createBiquadFilter();
    src.buffer = r.noise; filter.type = type;
    filter.frequency.setValueAtTime(from, t); filter.frequency.exponentialRampToValueAtTime(to, t + sec);
    src.connect(filter).connect(this.envelope(r, gain * this.level, t, sec, attack));
    src.start(t, Math.random() * (r.noise.duration - sec)); src.stop(t + sec);
  }
}

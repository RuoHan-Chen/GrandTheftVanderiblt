// How tipsy the player is: the camera rolls, the walk sways and the edges of the screen close in, more with every cup. It wears off by itself. Purely for laughs.
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { el, uiRoot } from "../ui/dom";

const T = CONFIG.beerPong.tipsy;

export class Tipsy implements System {
  level = 0; // 0..1, as shown
  private goal = 0;
  private sober = 0; // of the goal gone every second
  private readonly shade = el("div", "u-tipsy", "", uiRoot());

  constructor(private readonly walker: { tipsy: number }) { this.shade.setAttribute("aria-hidden", "true"); this.shade.hidden = true; }

  /** This tipsy, until told otherwise. */
  set(goal: number): void { this.goal = Math.min(1, Math.max(0, goal)); this.sober = 0; }
  /** Wears off over so many seconds from now. */
  soberIn(sec: number): void { this.sober = this.goal / sec; }

  update(dt: number): void {
    if (!this.goal && !this.level) return;
    this.goal = Math.max(0, this.goal - this.sober * dt);
    this.level += (this.goal - this.level) * (1 - Math.exp(-dt / T.easeSec));
    if (this.level < 0.004 && !this.goal) this.level = 0;
    this.walker.tipsy = this.level;
    this.shade.hidden = this.level === 0;
    this.shade.style.opacity = (this.level * T.shade).toFixed(3);
  }

  dispose(): void { this.shade.remove(); this.walker.tipsy = 0; }
}

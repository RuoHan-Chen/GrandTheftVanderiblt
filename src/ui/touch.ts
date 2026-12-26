import { CONFIG } from "../core/config";
import type { Input } from "../core/input";
import { el, uiRoot } from "./dom";
import { layoutId, touchLayout, type Slot, type TouchCtx } from "./touchMath";

const T = CONFIG.ui.touch;

/** Phone and tablet controls: left stick walks, dragging anywhere else looks, jump button on the right.
 *  Everything is sent to the game as ordinary key events, so walker and camera need no changes. */
export function isTouchDevice(): boolean {
  if (typeof window === "undefined") return false;
  const mobileUa = typeof navigator !== "undefined" && navigator.maxTouchPoints > 0 && /iPad|iPhone|iPod|Android|Mobile/i.test(navigator.userAgent);
  return matchMedia("(pointer: coarse)").matches || mobileUa || new URLSearchParams(location.search).has("touch"); // ?touch for testing on a desktop
}

/** Request pointer lock without throwing on browsers where the API is missing (iOS Safari) or returns void. */
export function safeRequestPointerLock(canvas: HTMLCanvasElement): void {
  if (isTouchDevice() || typeof canvas.requestPointerLock !== "function") return;
  try {
    void Promise.resolve(canvas.requestPointerLock()).catch(() => {});
  } catch {
    // Refused or unsupported in this browser context.
  }
}

// [slot, class, angle]. What each button says and sends follows the situation (touchMath.ts). Hold buttons stay down while touched; Mouse0 and Mouse2 go through Input. The angle is degrees from straight up toward the left, on the arc around JUMP (see .u-tpad).
const BUTTONS: readonly (readonly [Slot, string, number])[] = [
  ["use", "", 8], ["act", "", 40], ["slide", "", 72], ["down", "", 104], ["jump", "big", 0],
];

export class TouchControls {
  private held = new Set<string>();
  private shown = "";
  private readonly btns = new Map<Slot, { el: HTMLButtonElement; code: string }>();

  /** `ctx` says what the player is doing; the buttons relabel themselves to match. */
  constructor(private readonly input: Input, private readonly ctx: () => TouchCtx) {
    if (!isTouchDevice()) return;
    document.body.classList.add("is-touch");
    HTMLCanvasElement.prototype.requestPointerLock = () => Promise.resolve(); // no pointer lock on phones, and the menus ask for it after every close
    const root = el("div", "u-touch", "", uiRoot());
    this.bindLook(root, input);
    this.bindStick(root);
    const pad = el("div", "u-tpad", "", root);
    for (const [slot, cls, angle] of BUTTONS) {
      const b = el("button", `u-tbtn ${cls}`.trim(), "", pad), state = { el: b, code: "" };
      this.btns.set(slot, state);
      b.style.setProperty("--a", `${angle}deg`);
      let x = 0, y = 0;
      b.onpointermove = (e) => { // aim a disc with the thumb that is holding the throw
        if (state.code === "Mouse0" && this.held.has("Mouse0") && (this.ctx().disc || this.ctx().pong)) input.addLook((e.clientX - x) * T.lookScale, (e.clientY - y) * T.lookScale);
        x = e.clientX; y = e.clientY;
      };
      b.onpointerdown = (e) => { e.preventDefault(); x = e.clientX; y = e.clientY; b.setPointerCapture(e.pointerId); this.key(state.code, true); b.classList.add("on"); };
      const up = (): void => { this.key(state.code, false); b.classList.remove("on"); };
      b.onpointerup = up; b.onpointercancel = up;
    }
    this.refresh();
    // Fullscreen needs an in-world user gesture; attach to the touch overlay so menu taps and text inputs are untouched.
    const goFull = (): void => { if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => undefined); };
    root.addEventListener("pointerdown", goFull, { once: true });
    for (const t of ["gesturestart", "dblclick"]) document.addEventListener(t, (e) => e.preventDefault(), { passive: false }); // iOS pinch zoom and double-tap zoom
    window.addEventListener("blur", () => { for (const c of [...this.held]) this.key(c, false); });
  }

  /** Relabel the buttons when the situation changed. A held button lets go of its old key first. Call every frame. */
  refresh(): void {
    if (!this.btns.size) return;
    const layout = touchLayout(this.ctx()), id = layoutId(layout);
    if (id === this.shown) return;
    this.shown = id;
    for (const [slot, s] of this.btns) {
      const want = layout[slot];
      if (want?.code !== s.code) { if (s.code) this.key(s.code, false); s.el.classList.remove("on"); }
      s.code = want?.code ?? "";
      s.el.textContent = want?.label ?? "";
      s.el.hidden = !want;
    }
  }

  private key(code: string, down: boolean): void {
    if (!code) return;
    if (down === this.held.has(code)) return;
    if (down) this.held.add(code); else this.held.delete(code);
    if (code === "Mouse0" || code === "Mouse2") {
      this.input.setButton(code, down);
      return;
    }
    window.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { code }));
  }

  private bindLook(root: HTMLElement, input: Input): void {
    const zone = el("div", "u-tlook", "", root);
    let id = -1, x = 0, y = 0;
    zone.onpointerdown = (e) => { if (id >= 0) return; id = e.pointerId; x = e.clientX; y = e.clientY; zone.setPointerCapture(id); };
    zone.onpointermove = (e) => {
      if (e.pointerId !== id) return;
      input.addLook((e.clientX - x) * T.lookScale, (e.clientY - y) * T.lookScale);
      x = e.clientX; y = e.clientY;
    };
    const end = (e: PointerEvent): void => { if (e.pointerId === id) id = -1; };
    zone.onpointerup = end; zone.onpointercancel = end;
  }

  private bindStick(root: HTMLElement): void {
    const zone = el("div", "u-tstick", "", root), base = el("div", "u-tbase", "", zone), knob = el("div", "u-tknob", "", base);
    let id = -1;
    const set = (nx: number, ny: number): void => { // nx right, ny down, each -1..1
      const m = Math.hypot(nx, ny), on = m > T.deadZone;
      this.key("KeyD", on && nx > 0.38); this.key("KeyA", on && nx < -0.38);
      this.key("KeyS", on && ny > 0.38); this.key("KeyW", on && ny < -0.38);
      this.key("ShiftLeft", on && m > T.sprintAt);
      knob.style.transform = `translate(${nx * 50}%, ${ny * 50}%)`;
    };
    const move = (e: PointerEvent): void => {
      const r = base.getBoundingClientRect(), R = r.width / 2;
      const dx = (e.clientX - (r.left + R)) / R, dy = (e.clientY - (r.top + R)) / R, m = Math.hypot(dx, dy) || 1;
      set(dx / Math.max(1, m), dy / Math.max(1, m));
    };
    zone.onpointerdown = (e) => { if (id >= 0) return; id = e.pointerId; zone.setPointerCapture(id); move(e); };
    zone.onpointermove = (e) => { if (e.pointerId === id) move(e); };
    const end = (e: PointerEvent): void => { if (e.pointerId === id) { id = -1; set(0, 0); } };
    zone.onpointerup = end; zone.onpointercancel = end;
  }
}

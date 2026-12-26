import { el, uiRoot } from "./dom";

/** Our own eyelids: two soft black bars that meet in the middle of the screen. */
export class Eyelids {
  private readonly root = el("div", "u-lids", "", uiRoot());
  private readonly top = el("div", "u-lid", "", this.root);
  private readonly bottom = el("div", "u-lid low", "", this.root);

  constructor() { this.root.setAttribute("aria-hidden", "true"); this.root.hidden = true; }

  /** shut: 0 open to 1 closed. calm: fade to black in place of moving. */
  show(shut: number, calm: boolean): void {
    this.root.hidden = shut <= 0;
    this.root.style.opacity = calm ? shut.toFixed(3) : "1";
    const away = calm ? 0 : (1 - shut) * 100;
    this.top.style.transform = `translateY(${-away}%)`;
    this.bottom.style.transform = `translateY(${away}%)`;
  }
}

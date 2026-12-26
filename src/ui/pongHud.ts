import type { EventBus } from "../core/events";
import { el, uiRoot } from "./dom";
import { celebrate } from "./kickHud";
import { sportButton } from "./sportBar";
import { isTouchDevice } from "./touch";

/** The card at the end of a beer pong game. */
export interface PongCard { won: boolean; body: string; stats: readonly (readonly [string, string])[] }

/** What the volleyball bar does not show of beer pong: the win and lose card. */
export function addPongHud(events: EventBus, calm: () => boolean): void {
  const card = el("div", "u-panel u-pong-card", "", uiRoot());
  card.setAttribute("role", "status");
  const title = el("div", "u-pong-title", "", card), body = el("p", "", "", card), stats = el("dl", "", "", card), row = el("div", "u-pong-row", "", card);
  sportButton(row, "KeyE", "E", "Rematch").classList.add("primary");
  sportButton(row, "KeyL", "L", isTouchDevice() ? "Leave" : "Walk away");
  card.hidden = true;
  events.on("pongCard", ({ card: c }) => {
    card.hidden = !c;
    if (!c) return;
    card.dataset.tone = c.won ? "good" : "bad";
    title.textContent = c.won ? "YOU WIN" : "YOU LOSE";
    body.textContent = c.body;
    stats.replaceChildren(...c.stats.map(([name, value]) => { const d = el("div"); el("dt", "", name, d); el("dd", "", value, d); return d; }));
    row.hidden = c.won; // the winner has somewhere to be
    if (c.won) celebrate(calm(), "");
  });
}

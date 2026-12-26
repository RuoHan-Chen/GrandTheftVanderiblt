// Pure: the words on the bar while playing beer pong. The bar itself is the volleyball one (src/ui/volleyHud.ts).
import type { Phase, Side } from "./beerPong";
import type { VolleyView } from "./volleyView";

export interface PongNow {
  phase: Phase; turn: Side; shot: number; throws: number; touch: boolean; name: string; // throws: in a turn. name: of the one across the table
  charge: number; zone: { from: number; to: number }; // charge: the meter, -1 when not held
  made: readonly [number, number]; left: readonly [number, number]; // cups each side has sunk, and still has standing
  drinking: Side | null; gathering: boolean; finishing: boolean; winner: Side | null;
  said: Pick<VolleyView, "title" | "tone" | "hint"> | null; // how the last throw went
}

/** The one thing to do right now, in as few words as fit. */
export function pongView(s: PongNow): VolleyView {
  const hold = s.touch ? "Hold THROW" : "Hold click", text = s.turn === 0 ? `Throw ${Math.min(s.throws, s.shot + 1)} of ${s.throws}` : `${s.name}'s turn`;
  const say = (title: string, hint: string, tone: VolleyView["tone"] = "", more: Partial<VolleyView> = {}): VolleyView => ({ power: null, zone: null, you: s.made[0], them: s.made[1], text, title, hint, tone, ...more });
  if (s.gathering) return say("Beer pong", `${s.name} is setting up the cups`);
  if (s.finishing) return say("You win!", "House rules: the winner finishes the table", "good", { text: "Uh oh" });
  if (s.winner !== null) return s.winner === 0 ? say("You win!", "The whole yard saw that", "good", { text: "Ten cups" }) : say("You lose", `${s.name} will never shut up about this`, "bad", { text: "Ten cups" });
  if (s.phase === "rerack") return say("Re-rack!", "The cups close up", "good");
  if (s.phase === "ready" && s.turn === 0) {
    const meter = { power: Math.max(0, s.charge), zone: s.zone };
    if (s.charge < 0) return s.said ? say(s.said.title, s.said.hint, s.said.tone) : say(`Aim at a cup, ${hold.toLowerCase()}`, "", "", meter);
    if (s.charge >= s.zone.from && s.charge <= s.zone.to) return say("Let go now!", "", "good", meter);
    return say(s.charge < s.zone.from ? "Let go in the green" : "Too strong, wait for it", "", "", meter);
  }
  if (s.said) return say(s.said.title, s.said.hint, s.said.tone);
  if (s.phase === "ready") return say(`${s.name} is up`, s.left[0] === 1 ? "Last cup. Look distracting" : "Look unimpressed");
  return say(s.turn === 0 ? "It is in the air" : `${s.name} throws`, "");
}

const pick = <T>(list: readonly T[], rnd: () => number): T => list[Math.floor(rnd() * list.length)]!;
/** What is said about a throw. close: it touched a cup. */
export function remark(what: "sunk" | "miss" | "ballsBack", by: Side, close: boolean, name: string, rnd: () => number): NonNullable<PongNow["said"]> {
  if (what === "ballsBack") return by ? { title: "Balls back for them", tone: "bad", hint: `${name} gets two more. Unbelievable` } : { title: "Balls back!", tone: "good", hint: "Both in. Two more for you" };
  if (what === "sunk") return by
    ? { title: "They got one. Drink up", tone: "bad", hint: pick([`${name} points at the cup, in case you missed it`, "The cup was at a bad angle anyway", "That one was mostly foam", "A moment of silence for that cup"], rnd) }
    : { title: "Splash!", tone: "good", hint: pick([`Drink up, ${name}`, "Your physics lab finally paid off", "Somebody write that down", "Nothing but beer"], rnd) };
  if (close) return by ? { title: "Off the rim!", tone: "good", hint: `${name} blames the wind` } : { title: "Off the rim", tone: "bad", hint: pick(["That cup moved. Everyone saw it", "So close it counts, emotionally"], rnd) };
  return by ? { title: "They missed", tone: "good", hint: pick([`${name} asks if that one was practice`, `${name} blames the table`, "The lawn has been hydrated"], rnd) }
    : { title: "Missed", tone: "bad", hint: pick(["The lawn did nothing to deserve that", "Say it was a warm up", "Blow on the ball next time. It does nothing"], rnd) };
}

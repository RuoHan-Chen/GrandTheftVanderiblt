# Sport UI Framework

Every sport in the game should feel like part of the same system: same glass surfaces, same semantic colors, same keycaps, same touch rules, and the same first-time guide popup.

Use this document whenever you add a new sport or update an existing one.

## 1. Design Tokens

All sport UI uses the shared tokens defined on `#ui` in [ui.css](../src/ui/ui.css):

| Token | Value | Use |
| --- | --- | --- |
| `--panel` | `rgba(30, 25, 24, .62)` | Surface background for all sport bars, pills, and cards. Never drop to a dimmer custom alpha, because bars sit over bright grass, concrete, and white field lines. |
| `--sport-good` | `#3ddc84` | Go / green release zone, live timer, good call, personal best, made shot ring. |
| `--sport-gold` | `#ffdc4a` | Perfect hit, all-time record, celebration stamp. |
| `--sport-orange` | `#ff9a3c` | Caution / near miss / on-fire state. |
| `--sport-red` | `#ff5a4d` | Miss / red ring / fault state. |
| `--sport-purple` | `#c58cff` | Session-fastest / purple sector (racing). |
| `--sport-bar-min-h` | `62px` | Minimum height of every bottom-dock sport bar so switching sports never shifts the HUD. |

Keep panel corners concentric using `--r-in` and `--gap`, with `border-radius: calc(var(--r-in) + var(--gap))` on the outer panel and `border-radius: var(--r-in)` on inner buttons.

## 2. HUD Archetypes

Pick one of two archetypes based on the sport's layout:

### A. Bottom-Dock Sport Bar (default)
Used by: **Disc Golf**, **Frisbee Catch**, **Basketball**, **Field Goals**, **Volleyball**, **Spikeball**, **Beer Pong**, **Track Dash**, **Daily Speed Run**.

Build it with `createSportBar(dock, extraClass?)` from [sportBar.ts](../src/ui/sportBar.ts), which creates the exact three-column grid (`.u-panel.u-disc`):

- **Left (`.u-disc-side`)**: action buttons built with `sportButton(parent, code, key, label)`. Primary exit button is always `[L] Stop` (or `[L] Cancel` for timed runs). Add a second button (like `[E] Kick` or `[K] Restart`) or compact SVG indicator (like disc tilt) only when needed.
- **Center (`.u-disc-mid`)**:
  - Status headline (`.u-disc-title`, `role="status"`): `18px` bold desktop, `14px` touch, `tabular-nums`, colored via `data-tone`.
  - Secondary slot: either a short hint line (`.u-disc-text`) or a meter (`.u-disc-bar`, `aria-hidden="true"`). When a sport switches between a hint and a meter (like volleyball's serve bar), swap them inside the same line so bar height stays fixed.
- **Right (`.u-disc-side.right`)**:
  - Score row (`.u-disc-score`): large `<b>` score or timer (`26px` desktop, `22px` touch, `tabular-nums`; `var(--sport-good)` for race clocks in `.u-race-bar`) beside a short `<span>` label (`Score`, `Best X`, `You : Them`, `Time`, or `Start`).
  - Optional sub-line (`.u-disc-text`): round progress, target distance, streak, or rule reminder (`First to 11`, `Touch 1 of 3`).

### B. Dedicated Race Overlay
Used by: **Go-Karts at K1 Speed**.

Rendered by [kartHud.ts](../src/ui/kartHud.ts) (`.u-kart`) when the sport replaces normal campus chrome (`body.in-k1` hides the minimap; `body.in-kart` hides the hotbar):

- Left stack (`.u-kart-left`): lobby status, race position/lap/times, live leaderboard.
- Top right (`.u-kart-map`): compact SVG track map with player dot on top.
- Center overlays: start lights (`.u-kart-lamps`) and flag banner (`.u-kart-flag`, `role="status"`).
- Sector/lap tones use `--sport-purple`, `--sport-good`, and `--muted`.

## 3. Shared Interaction Helpers

Always use [sportBar.ts](../src/ui/sportBar.ts) instead of hand-coding button/text boilerplate:

- `sportButton(parent, code, key, label)`: sets `type="button"`, renders `<kbd>` + label, calls `e.stopPropagation()` on `pointerdown` (so touch taps never drag the camera look zone), dispatches the matching `keydown`/`keyup`, and blurs the button.
- `setSportText(node, words)`: writes `textContent` only when changed.
- `createSportBar(dock, extraClass?)`: builds the standard dock bar with proper ARIA roles and `hidden = true` initial state.

## 4. Controls and Key Conventions

Stay consistent across all sports:

- `[E]` Start / join from a ring, interact, fetch/tee up when in play.
- `[Click]` (or `[F]` where applicable) Primary action (shoot, throw, hit, hold to serve).
- Right-click Secondary action (cancel throw, send straight over, smash, fetch).
- `[Space]` Jump / spike.
- `[A]` `[D]` Aim or curve while holding.
- `[K]` Reset / restart (track dash, go-karts).
- `[L]` Stop / leave / cancel.

On touch devices (`body.is-touch`), `<kbd>` tags are automatically hidden on sport buttons, button padding grows for easier tapping, and on-screen action buttons live in [touchMath.ts](../src/ui/touchMath.ts).

## 5. Celebrations and Motion

Reuse the `.u-kick-party` stamp and confetti burst for major moments (perfect kick, personal best, all-time record):

- Mark celebration containers `aria-hidden="true"`; announce the outcome through the `role="status"` readout.
- Always honor reduced motion (`calm` class swaps the bounce stamp for a plain fade and skips confetti).
- Use `var(--sport-good)` for personal bests and `var(--sport-gold)` for perfect hits and all-time records.

## 6. Map Signifiers, Hints, and First-Time Popups

Every sport connects to four shared touchpoints:

1. **Map ring color**: add the sport's ring color in `CONFIG.ui.sportColors` (or the sport's config) in [config.ts](../src/core/config.ts) and add its ring markers to `SPORT_MARKS` in [sportMarks.ts](../src/ui/sportMarks.ts).
2. **Bottom-right key hints**: add a matching branch in `hintsFor()` in [hintMath.ts](../src/ui/hintMath.ts) when the player has sport-specific controls that are not already covered by on-screen buttons.
3. **First-time How-to-Play popup**:
   - Emit `modeStarted` with a unique `kind` (or `sportGuide` with `{ id }` for multi-phase venues like K1 Speed).
   - Add the sport's `SportGuideId`, heading, ring color, and 2-page step list in [sportGuides.ts](../src/ui/sportGuides.ts).
     - Page 1: controls and how to play, with `/news/<id>-1.jpg`.
     - Page 2: scoring, rules, and how to exit, with `/news/<id>-2.jpg`.
     - Touch copy (`touch = true`) must reference actual button labels from [touchMath.ts](../src/ui/touchMath.ts) and must not contain `Press`, `press`, `Click`, `mouse`, or keyboard-only caps like `[E]`, `[L]`, `[K]`, `[Space]`, or `[R]`.
   - [menus.ts](../src/ui/menus.ts) automatically handles saving `sportGuidesSeen`, pausing gameplay while open, deferring across fades, preloading images, and `ArrowLeft`/`ArrowRight` navigation.
4. **Screenshots and credits**: capture two real in-game `800x600` JPEG screenshots in `public/news/<id>-1.jpg` and `public/news/<id>-2.jpg` and list the sport under `## NEW THIS WEEK popup photos` in [CREDITS.md](../CREDITS.md).

## 7. Accessibility Checklist

- Status headlines and changing milestone text use `role="status"`.
- Meters, aiming SVGs, and celebration confetti use `aria-hidden="true"`.
- All numeric timers, scores, and gaps use `font-variant-numeric: tabular-nums`.
- All clickable sport buttons set `type="button"`.
- Reduced-motion preference disables bouncy stamps and confetti.

## 8. New Sport UI Checklist

- [ ] Uses `#ui` tokens (`--panel`, `--sport-good`, `--sport-gold`, `--sport-orange`, `--sport-red`, `--sport-purple`).
- [ ] Uses `createSportBar` / `sportButton` / `setSportText` (or dedicated race overlay when justified).
- [ ] Matches key conventions (`[E]` start, `[L]` stop/leave, `[K]` reset/restart).
- [ ] Touch labels added in `src/ui/touchMath.ts` and tested on narrow screens.
- [ ] Ring color in `src/core/config.ts` and markers in `src/ui/sportMarks.ts`.
- [ ] Hints added in `src/ui/hintMath.ts` (if needed).
- [ ] Two-page guide added in `src/ui/sportGuides.ts` and covered by `tests/unit/sport-guides.test.ts`.
- [ ] Two `800x600` screenshots in `public/news/` and credited in `CREDITS.md`.
- [ ] `npm test` and `npm run build` pass.

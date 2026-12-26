import type { Fence, FittedDoor, Massing, Pavement, Slab, Tube, Volume } from "./buildingSpecs";
import { CHAFFIN_GRID, CHAFFIN_SITE, joined, onBase } from "./chaffinSite";

type Span = [number, number];
type Axis = "u" | "w";

interface Wing {
  run: Span;
  depth: Span;
  bays: number;
  levels: 2 | 3;
  eave: number;
  grade: number;
  apronOutside?: number;
  // Three-story blocks only: the balcony opening and the two window centers along the run, read from March 2026 Street View.
  flat?: { balcony: Span; windows: [number, number] };
}

function rectangularPart(axis: Axis, depth: Span, run: Span): Pick<Volume, "u" | "w"> {
  return axis === "u" ? { u: depth, w: run } : { u: run, w: depth };
}

function position(axis: Axis, depth: number, run: number): [number, number] {
  return axis === "u" ? [depth, run] : [run, depth];
}

function span(center: number, width: number): Span {
  return [center - width / 2, center + width / 2];
}

// The low decks sit behind masonry piers and deep concrete fascia. The upper
// houses keep the stepped surveyed perimeter and the two flat roof terraces seen in LiDAR.
// Sizes measured on the March 2026 Street View of block B, whose corners line up with the model within 0.4 m.
const recess = 0.94;
const fasciaHeight = 0.8;
const lintelHeight = 0.77;
const fasciaDepth = 0.4;
const floorHeight = 3.06;
const landingThickness = 0.17;
const upperWindow = { width: 1.4, height: 1.06, fromEnd: 1.1, fromParty: 0.97 };
const pier = { end: 0.45, party: 0.5, wide: 1.2 };
const leafWidth = 0.95;
const lightWidth = 0.82;

function slab(axis: Axis, depth: Span, run: Span, y0: number, h: number, tone: Slab["tone"]): Slab {
  return { ...rectangularPart(axis, depth, run), y0, h, tone };
}

/** Outward from a wall face by `out`, a hair into the wall behind. */
const proud = (face: number, sign: number, out: number, into = 0.025): Span => sign < 0 ? [face - out, face + into] : [face - into, face + out];

/** Two panes in a black frame. The second one has its white vertical blinds drawn. */
function window(axis: Axis, face: number, sign: number, center: number, y: number, width: number, height: number): Slab[] {
  return [
    slab(axis, proud(face, sign, 0.045), span(center, width), y, height, "iron"),
    ...[-1, 1].map((side) => slab(axis, proud(face, sign, 0.071), span(center + side * width / 4, width / 2 - 0.085), y + 0.055, height - 0.11, side < 0 ? "glass" : "towerGlassPale")),
  ];
}

/** A floor-length sidelight with its blinds drawn. */
function sidelight(axis: Axis, face: number, center: number, y: number, height: number): Slab[] {
  return [
    slab(axis, proud(face, -1, 0.045), span(center, lightWidth), y, height, "iron"),
    slab(axis, proud(face, -1, 0.071), span(center, lightWidth - 0.13), y + 0.06, height - 0.12, "towerGlassPale"),
  ];
}

/** Neighboring townhouses are mirrored: their windows and sidelights sit in pairs beside the shared wall. */
const mirror = (bay: number): -1 | 1 => bay % 2 === 0 ? -1 : 1;

function townhouseParts(axis: Axis, wing: Wing, entryBay: number | undefined, low: number): { volumes: Volume[]; slabs: Slab[] } {
  const { run, depth: [front, rear], eave, grade, bays } = wing;
  const firstCeiling = eave - floorHeight, fasciaBottom = firstCeiling - fasciaHeight;
  const pitch = (run[1] - run[0]) / bays, edge = (i: number): number => run[0] + pitch * i;
  const isEnd = (i: number): boolean => i === 0 || i === bays;
  const half = (i: number): number => isEnd(i) ? pier.end : (i % 2 === 0 ? pier.party : pier.wide) / 2;
  const pierSpan = (i: number): Span => [i === 0 ? run[0] : edge(i) - half(i), i === bays ? run[1] : edge(i) + half(i)];
  const volumes: Volume[] = [], slabs: Slab[] = [];
  const brick = (depth: Span, along: Span, top: number): void => { volumes.push({ ...rectangularPart(axis, depth, along), eave: top, roof: "flat", roofColor: "mcguginRust", bands: [] }); };
  for (let i = 0; i <= bays; i++) {
    brick([front, front + recess + 0.02], pierSpan(i), fasciaBottom);
    brick([rear - recess - 0.02, rear], pierSpan(i), fasciaBottom);
  }
  // Concrete runs across each mirrored pair and stops short at the wide piers between them.
  const joints = Array.from({ length: bays }, (_, i) => i).filter((i) => bays > 2 && i % 2 === 1).map((i) => span(edge(i), 0.32));
  for (const band of openRuns(run, joints)) for (const [face, sign] of [[front, -1], [rear, 1]] as const) {
    slabs.push(slab(axis, proud(face, sign, 0.06, fasciaDepth), band, fasciaBottom, fasciaHeight, "patio"));
  }

  const patio = Math.max(low, grade - 0.52), wall = front + recess;
  const head = Math.min(2.1, fasciaBottom - grade - 0.13);
  for (let i = 0; i < bays; i++) {
    const side = mirror(i), shared = side < 0 ? i : i + 1;
    const inner = edge(shared) - side * (isEnd(shared) ? pier.end : half(shared)); // the pier face beside the sidelight
    const entry = i === entryBay, center = edge(i + 0.5);
    const light = entry ? center + side * (0.75 + lightWidth / 2) : inner - side * (lightWidth / 2 + 0.03);
    slabs.push(...sidelight(axis, wall, light, grade + 0.08, head));
    if (!entry) slabs.push(slab(axis, [wall - 0.08, wall + 0.02], span(light - side * (lightWidth + leafWidth) / 2, leafWidth), grade + 0.08, head, "iron"));
    // Waist-high brick screen in front of each sidelight.
    brick([front, front + 0.3], [Math.min(inner, inner - side * 0.8), Math.max(inner, inner - side * 0.8)], grade + 0.86);
    slabs.push(...window(axis, rear - recess, 1, center, patio, Math.min(pitch - 1.6, 2.3), Math.min(2.2, fasciaBottom - patio - 0.05)));

    const atEnd = isEnd(shared), upper = edge(shared) - side * (atEnd ? upperWindow.fromEnd : upperWindow.fromParty);
    const beside = edge(shared) - side * (atEnd ? 2.35 : 2.17);
    for (const [face, sign] of [[front, -1], [rear, 1]] as const) {
      slabs.push(...window(axis, face, sign, upper, eave - lintelHeight - upperWindow.height, upperWindow.width, upperWindow.height));
      slabs.push(slab(axis, proud(face, sign, 0.06), [Math.min(edge(shared), beside), Math.max(edge(shared), beside)], eave - lintelHeight, lintelHeight, "patio"));
    }
  }
  // The rear patios stand behind a low concrete wall on a brick base.
  brick([rear - 0.3, rear], run, patio + 0.05);
  slabs.push(slab(axis, [rear - 0.3, rear + 0.06], run, patio + 0.05, 0.75, "patio"));
  volumes.push(
    { ...rectangularPart(axis, [front + recess, rear - recess], run), eave: fasciaBottom, roof: "flat", roofColor: "gravel", bands: [] },
    { ...rectangularPart(axis, [front, rear], run), y0: fasciaBottom, eave, roof: "flat", roofColor: "gravel", bands: [] },
  );
  return { volumes, slabs };
}

function flatParts(axis: Axis, wing: Wing, flat: NonNullable<Wing["flat"]>, entry: boolean, low: number): { volumes: Volume[]; slabs: Slab[]; fences: Fence[] } {
  const { run, depth: [front, rear], levels, eave, grade, bays } = wing;
  const { balcony, windows: [near, far] } = flat;
  const firstCeiling = eave - (levels - 1) * floorHeight, fasciaBottom = firstCeiling - fasciaHeight;
  const pitch = (run[1] - run[0]) / bays, wall = front + recess;
  const block = (depth: Span, along: Span, extra: Partial<Volume>): Volume => ({ ...rectangularPart(axis, depth, along), eave, roof: "flat", roofColor: "gravel", bands: [], ...extra });
  const volumes = [
    block([wall, rear - recess], run, { eave: fasciaBottom }),
    block([wall, rear], run, { y0: fasciaBottom }),
    // The court wall is solid brick to the ground except for the stack of recessed balconies.
    block([front, wall + 0.02], [run[0], balcony[0]], {}),
    block([front, wall + 0.02], [balcony[1], run[1]], {}),
    block([front, wall + 0.02], balcony, { y0: eave - lintelHeight }),
  ];
  const slabs: Slab[] = [], fences: Fence[] = [];
  const wide: Span = [Math.min(balcony[0] - 0.3, near - 0.95), Math.max(balcony[1] + 0.3, near + 0.95)];
  const middle = (balcony[0] + balcony[1]) / 2;
  for (let level = 0; level < levels; level++) {
    const top = firstCeiling + level * floorHeight, roof = level === levels - 1;
    const h = roof ? lintelHeight : fasciaHeight, sill = top - h - upperWindow.height;
    // One concrete band spans the balcony and the window next to it, a short one the window at the far end.
    slabs.push(slab(axis, [front - 0.06, front + 0.3], wide, top - h, h, "patio"), slab(axis, [front - 0.06, front + 0.025], span(far, 2.1), top - h, h, "patio"));
    for (const center of [near, far]) if (sill > grade + 0.1) slabs.push(...window(axis, front, -1, center, sill, 1.3, upperWindow.height));
    if (!roof) {
      slabs.push(slab(axis, [front, wall], balcony, top - 0.17, 0.17, "patio"));
      const rail = balcony.map((along) => position(axis, front + 0.08, along));
      fences.push({ points: rail, height: 1.05, pitch: 0.13, y: top, tone: "iron" });
      slabs.push(...window(axis, wall, -1, middle, top + 0.06, 2.1, 2.08));
    } else if (!entry) slabs.push(...window(axis, wall, -1, middle, grade + 0.08, 2.1, 2.08));
  }
  // The street side was hidden by trees in every view: its bay rhythm is an estimate.
  for (let i = 0; i <= bays; i++) volumes.push(block([rear - recess - 0.02, rear], [Math.max(run[0], run[0] + pitch * i - 0.235), Math.min(run[1], run[0] + pitch * i + 0.235)], { eave: fasciaBottom }));
  slabs.push(slab(axis, [rear - fasciaDepth, rear + 0.06], run, fasciaBottom, fasciaHeight, "patio"));
  for (let i = 0; i < bays; i++) {
    const center = run[0] + pitch * (i + 0.5), patio = Math.max(low, grade - 0.52);
    slabs.push(...window(axis, rear - recess, 1, center, patio, 4.16, Math.min(2.31, fasciaBottom - patio - 0.05)));
    for (let level = 1; level < levels; level++) for (const station of [center - pitch * 0.23, center + pitch * 0.23]) {
      const top = firstCeiling + level * floorHeight;
      slabs.push(...window(axis, rear, 1, station, top - lintelHeight - upperWindow.height, 1.3, upperWindow.height));
      slabs.push(slab(axis, [rear - 0.025, rear + 0.06], span(station, 2.1), top - lintelHeight, lintelHeight, "patio"));
    }
  }
  return { volumes, slabs, fences };
}

/** `low`: the least height of a rear patio floor. */
function wingParts(axis: Axis, wing: Wing, entryBay: number | undefined, low: number): { volumes: Volume[]; slabs: Slab[]; fences: Fence[]; pavements: Pavement[] } {
  const { run, depth: [front, rear], flat } = wing;
  const pavement = (d: Span, along: Span): Pavement => ({ points: [position(axis, d[0], along[0]), position(axis, d[1], along[0]), position(axis, d[1], along[1]), position(axis, d[0], along[1])], tone: "patio" });
  return {
    fences: [], ...(flat ? flatParts(axis, wing, flat, entryBay !== undefined, low) : townhouseParts(axis, wing, entryBay, low)),
    pavements: [pavement([front - (wing.apronOutside ?? 0.38), front + recess], flat ? flat.balcony : run), pavement([rear - recess, rear + 0.95], run)],
  };
}

interface Block { u: Span; w: Span; eave: number }

/** The part of a wall line that no equally tall neighbor stands against. */
export function openRuns(run: Span, covered: readonly Span[]): Span[] {
  let open: Span[] = [run];
  for (const [a, b] of covered) open = open.flatMap(([from, to]): Span[] => [[from, Math.min(to, a)], [Math.max(from, b), to]]).filter(([from, to]) => to - from > 0.05);
  return open;
}

/** Dark metal edge along the outer walls. Block F also has a white coping, plain in every aerial. */
function roofEdges(blocks: readonly Block[], white: boolean): Slab[] {
  return blocks.flatMap((b) => (["u", "w"] as const).flatMap((axis) => ([0, 1] as const).flatMap((end) => {
    const along = axis === "u" ? "w" : "u", face = b[axis][end], sign = end === 0 ? -1 : 1;
    const covered = blocks.filter((o) => o !== b && o.eave >= b.eave && o[axis][0] < face + sign * 0.02 && o[axis][1] > face + sign * 0.02).map((o) => o[along]);
    return openRuns(b[along], covered).flatMap((run) => [
      slab(axis, proud(face, sign, 0.09, 0.1), run, b.eave - 0.09, 0.17, "stadiumCharcoal"),
      ...(white ? [slab(axis, proud(face, sign, 0.05, 0.34), run, b.eave - 0.02, 0.13, "white")] : []),
    ]);
  })));
}

/** Concrete beam that ties two blocks together at roof height, its underside a shallow arch. */
function tieBeam(axis: Axis, depth: Span, run: Span, top: number, height: number): Slab[] {
  const parts = 8, step = (run[1] - run[0]) / parts;
  return Array.from({ length: parts }, (_, i) => {
    const h = height - 0.3 * Math.sin(Math.PI * (i + 0.5) / parts);
    return slab(axis, depth, [run[0] + step * i, run[0] + step * (i + 1)], top - h, h, "patio");
  });
}

/** Vent pipes and curbed hatches, placed from the 2026 city aerial. */
function roofVents(blocks: readonly Block[], hatches: readonly [number, number][], pipes: readonly [number, number][]): { slabs: Slab[]; tubes: Tube[] } {
  const roof = (u: number, w: number): number => Math.max(...blocks.filter((b) => u > b.u[0] && u < b.u[1] && w > b.w[0] && w < b.w[1]).map((b) => b.eave));
  return {
    slabs: hatches.flatMap(([u, w]) => [
      { u: span(u, 0.75), w: span(w, 0.75), y0: roof(u, w), h: 0.25, tone: "patio" as const },
      { u: span(u, 0.4), w: span(w, 0.4), y0: roof(u, w) + 0.25, h: 0.1, tone: "stadiumCharcoal" as const },
    ]),
    tubes: pipes.map(([u, w]) => ({ from: [u, w, roof(u, w)], to: [u, w, roof(u, w) + 0.55], radius: 0.1, tone: "patio" as const })),
  };
}

interface Slot { axis: Axis; front: number; rear: number; run: Span; out: -1 | 1; eave: number; tops: readonly number[] }

/** Stair bay at the end of a flat block: solid brick with a narrow open slot beside its front corner, a concrete band and an iron rail at each landing (`tops`). */
function stairSlot({ axis, front, rear, run, out, eave, tops }: Slot): { volumes: Volume[]; slabs: Slab[] } {
  const face = out < 0 ? run[0] : run[1], back = face - out * 1.1, open: Span = [front + 0.21, front + 1.11];
  const recess: Span = out < 0 ? [face, back] : [back, face], rest: Span = out < 0 ? [back, run[1]] : [run[0], back];
  const block = (depth: Span, along: Span, extra: Partial<Volume> = {}): Volume => ({ ...rectangularPart(axis, depth, along), eave, roof: "flat", roofColor: "gravel", bands: [], ...extra });
  const across = proud(face, out, 0.06, 0.3), wrap: Span = out < 0 ? [face - 0.06, face + 0.35] : [face - 0.35, face + 0.06];
  const band = (top: number, h: number): Slab[] => [slab(axis, [front - 0.06, front + 1.45], across, top - h, h, "patio"), slab(axis, [front - 0.06, front + 0.025], wrap, top - h, h, "patio")];
  const slabs = [slab(axis, open, proud(back, out, 0.04), tops[0]! - 1.5, eave - tops[0]! + 0.7, "stadiumCharcoal"), ...band(eave, lintelHeight)];
  for (const top of tops) {
    slabs.push(...band(top, fasciaHeight), slab(axis, open, recess, top - 0.2, 0.2, "patio"));
    for (const y of [0.08, 1]) slabs.push(slab(axis, open, span(face - out * 0.06, 0.05), top + y, 0.05, "iron"));
    for (let i = 1; i < 7; i++) slabs.push(slab(axis, span(open[0] + i * 0.9 / 7, 0.025), span(face - out * 0.06, 0.025), top + 0.08, 0.95, "iron"));
  }
  return { volumes: [block([front, rear], rest), block([front, open[0]], recess), block([open[1], rear], recess), block(open, recess, { y0: eave - lintelHeight })], slabs };
}

interface Extra { volumes?: Volume[]; slabs?: Slab[]; slots?: Slot[] }

/** All heights are game heights; `base` is where the game stands this outline on the ground (checked by tests/unit/chaffin-fit.test.ts). */
function chaffin(
  base: number, axis: Axis, wings: readonly [Wing, Wing], entry: { wing: 0 | 1; bay: number; threshold: number },
  roof: { hatches: readonly [number, number][]; pipes: readonly [number, number][]; white?: true }, extra: Extra = {},
): Massing {
  const parts = wings.map((wing, index) => wingParts(axis, wing, index === entry.wing ? entry.bay : undefined, base + 0.31));
  const wing = wings[entry.wing];
  const center = wing.run[0] + (entry.bay + 0.5) * (wing.run[1] - wing.run[0]) / wing.bays;
  const front = wing.depth[0];
  const wall = front + recess;
  const [u, w] = position(axis, wall, center);
  const door: FittedDoor = { u, w, y: entry.threshold, width: 1.44, height: 2.08, axis, flip: true, visual: false };
  const landing = { ...slab(axis, [front - 0.4, wall + 0.025], span(center, 2.08), entry.threshold - landingThickness, landingThickness, "patio"), facadeGrade: true };
  // Keep the dark leaf aligned with the game entrance at the recessed wall.
  const leaf = slab(axis, [wall - 0.15, wall - 0.071], span(center, door.width), entry.threshold, door.height, "iron");
  const slots = extra.slots ?? [], built = slots.map(stairSlot);
  const blocks: Block[] = [
    ...wings.map((w) => ({ ...rectangularPart(axis, w.depth, w.run), eave: w.eave })),
    ...slots.map((s) => ({ ...rectangularPart(s.axis, [s.front, s.rear], s.run), eave: s.eave })),
  ];
  const vents = roofVents(blocks, roof.hatches, roof.pipes);
  return onBase(base, {
    grid: CHAFFIN_GRID, baseH: 0,
    volumes: [...parts.flatMap((part) => part.volumes), ...built.flatMap((b) => b.volumes), ...(extra.volumes ?? [])],
    slabs: [...parts.flatMap((part) => part.slabs), ...built.flatMap((b) => b.slabs), ...(extra.slabs ?? []), ...roofEdges(blocks, !!roof.white), ...vents.slabs, landing, leaf],
    tubes: vents.tubes, fences: parts.flatMap((part) => part.fences), pavements: parts.flatMap((part) => part.pavements),
    doors: [door],
  });
}

/** Glazed notice board on an end wall that faces +w. */
const noticeBoard = (u: Span, wall: number, y0: number): Slab[] => [
  { u, w: [wall, wall + 0.07], y0, h: 0.95, tone: "patio" },
  { u: [u[0] + 0.07, u[1] - 0.07], w: [wall + 0.02, wall + 0.09], y0: y0 + 0.07, h: 0.81, tone: "stvAggregate" },
];

const COURT_BASE = -0.349; // block D, which also carries the grounds

// Outlines, corner by corner, from the Vanderbilt GIS survey (they match the 2017 to 2026 city aerials and the roofs in the lidar; the
// OpenStreetMap ones are up to 4 m off). tools/build/demolished.ts puts them on the map. Roof heights are lidar medians.
export const CHAFFIN_FITS: Readonly<Partial<Record<string, Massing>>> = {
  // A
  "way/544413654": chaffin(-1.239, "u", [
    { run: [-226.71, -218.76], depth: [-808.09, -795.89], bays: 2, levels: 2, eave: 6.38, grade: -0.02 },
    { run: [-218.76, -202.94], depth: [-812.38, -800.12], bays: 4, levels: 2, eave: 6.38, grade: 0.05 },
  ], { wing: 1, bay: 1, threshold: 0.12 }, { hatches: [[-807.15, -216.76], [-807.15, -212.56], [-807.15, -209.16], [-807.26, -204.76]], pipes: [[-802.45, -220.66], [-802.54, -225.16], [-806.45, -210.16]] }, {
    slabs: [...tieBeam("u", [-807.5, -806.7], [-202.94, -199.05], 6.35, 1.25), ...noticeBoard([-811.91, -810.71], -202.94, 0.95)],
  }),
  // B
  "way/544413652": chaffin(-1.78, "u", [
    { run: [-199.05, -191.1], depth: [-808.1, -795.91], bays: 2, levels: 2, eave: 5.69, grade: -0.63 },
    { run: [-191.1, -175.25], depth: [-812.4, -800.14], bays: 4, levels: 2, eave: 5.69, grade: -0.61 },
  ], { wing: 1, bay: 1, threshold: -0.56 }, { hatches: [[-807.07, -187.81], [-806.96, -179.8]], pipes: [[-802.58, -195.7], [-807.29, -186.81], [-806.95, -188.81], [-807.24, -180.81], [-806.88, -178.9]] }, {
    slabs: tieBeam("u", [-811.95, -811.15], [-175.25, -170.82], 5.69, 1.35),
  }),
  // C
  "way/544413651": chaffin(-3.335, "u", [
    { run: [-170.82, -155.12], depth: [-818.51, -806.83], bays: 2, levels: 3, eave: 8.75, grade: -0.5, flat: { balcony: [-170.3, -166.75], windows: [-165.4, -159.4] } },
    { run: [-155.12, -139.86], depth: [-821.55, -809.95], bays: 2, levels: 3, eave: 7.22, grade: -2, flat: { balcony: [-153.8, -149.8], windows: [-148.7, -141.6] } },
  ], { wing: 1, bay: 0, threshold: -1.88 }, { hatches: [[-811.66, -163.45], [-814.98, -148.07]], pipes: [[-813.67, -163.5], [-814.05, -162.99], [-817.18, -148.11]] }, {
    slots: [
      { axis: "u", front: -818.51, rear: -814.27, run: [-173.33, -170.82], out: -1, eave: 8.75, tops: [-0.43, 2.63, 5.69] },
      { axis: "u", front: -821.55, rear: -818.51, run: [-157.93, -155.12], out: -1, eave: 8.75, tops: [1.1, 4.16] }, // its landings are half a storey off
      { axis: "u", front: -821.55, rear: -817.42, run: [-139.86, -137.35], out: 1, eave: 7.22, tops: [-1.96, 1.1, 4.16] },
    ],
  }),
  // D
  "way/544413653": joined(chaffin(COURT_BASE, "u", [
    { run: [-205.47, -197.45], depth: [-831.04, -818.76], bays: 2, levels: 2, eave: 7.69, grade: 1.37, apronOutside: 2.06 },
    { run: [-197.45, -181.67], depth: [-835.25, -822.98], bays: 4, levels: 2, eave: 7.69, grade: 1.38, apronOutside: 2.06 },
  ], { wing: 1, bay: 1, threshold: 1.41 }, { hatches: [[-825.16, -201.66], [-829.5, -193.78], [-829.63, -185.98]], pipes: [[-825.37, -200.76], [-830, -192.98], [-830.13, -185.08]] }, {
    slabs: noticeBoard([-830.4, -829.2], -181.67, 1.75),
  }), onBase(COURT_BASE, CHAFFIN_SITE)), // the grounds of the whole block
  // E
  "way/544413650": chaffin(-0.457, "w", [
    { run: [-855.1, -839.2], depth: [-177, -164.55], bays: 4, levels: 2, eave: 7.7, grade: 1.41 },
    { run: [-839.2, -831.1], depth: [-172.85, -160.42], bays: 2, levels: 2, eave: 7.7, grade: 1.36 },
  ], { wing: 0, bay: 2, threshold: 1.41 }, { hatches: [[-841.92, -170.82], [-849.81, -170.65]], pipes: [[-834.28, -167.19], [-834.78, -166.69], [-842.61, -170.21]] }),
  // F
  "way/544413649": chaffin(-2.614, "w", [
    { run: [-858.25, -842.95], depth: [-149.84, -138.1], bays: 2, levels: 3, eave: 9.68, grade: 0.32, flat: { balcony: [-849.36, -845.26], windows: [-850.46, -857.06] } },
    { run: [-842.95, -827.22], depth: [-146.7, -134.86], bays: 2, levels: 3, eave: 8.13, grade: -1.12, flat: { balcony: [-831.1, -827.75], windows: [-832.25, -839] } },
  ], { wing: 0, bay: 1, threshold: 0.31 }, { white: true, hatches: [[-835.28, -139.57], [-850.91, -142.93]], pipes: [[-835.4, -142.37], [-850.83, -145.73]] }, {
    slabs: [...tieBeam("w", [-145.4, -144.5], [-824.83, -821.55], 8.05, 1.6), ...tieBeam("w", [-149.7, -148.9], [-863.2, -860.82], 4.4, 1)],
    slots: [ // no picture shows these ends: the slots follow block C
      { axis: "w", front: -146.7, rear: -142.38, run: [-827.22, -824.83], out: 1, eave: 8.13, tops: [-1.05, 2.01, 5.07] },
      { axis: "w", front: -149.84, rear: -146.7, run: [-842.95, -840.22], out: 1, eave: 9.68, tops: [2.03, 5.09] },
      { axis: "w", front: -149.84, rear: -145.64, run: [-860.82, -858.25], out: -1, eave: 9.68, tops: [0.5, 3.56, 6.62] },
    ],
  }),
};

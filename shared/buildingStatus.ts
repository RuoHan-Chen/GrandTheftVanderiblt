// Which buildings count as worked on. One JSON file per finished piece of building work lives in
// docs/building-status/. The /buildings page is built from those files, so merging one to main
// turns its buildings green.

export interface StatusPlace {
  name: string;
  /** OSM ids, for example "way/544397715". */
  buildings: string[];
  /** Last recorded review score, or null when there is none. */
  score: number | null;
  outOf: number;
  /** Free text, one entry per push, for example "Dec 8: PR #28 greek-row". */
  pushes: string[];
  /** False for initial/WIP passes that are not yet finished. Defaults to true. */
  done: boolean;
}

export interface StatusFile {
  slug: string;
  /** YYYY-MM-DD. When two files cover the same place, the later one wins. */
  date: string;
  places: StatusPlace[];
}

function record(value: unknown, where: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error(`${where}: expected an object`);
  return value as Record<string, unknown>;
}

function text(value: unknown, where: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(`${where}: expected text`);
  return value;
}

function list(value: unknown, where: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${where}: expected a list`);
  return value;
}

function parsePlace(value: unknown, where: string): StatusPlace {
  const p = record(value, where);
  const buildings = list(p.buildings, `${where}.buildings`).map((id) => {
    const s = text(id, `${where}.buildings`);
    if (!/^(road\/)?(way|relation)\/\d+(#\d+)?$/.test(s)) throw new Error(`${where}: "${s}" is not an OSM id like way/123`);
    return s;
  });
  if (!buildings.length) throw new Error(`${where}: no buildings`);
  const outOf = p.outOf ?? 100;
  if (typeof outOf !== "number" || !(outOf > 0)) throw new Error(`${where}.outOf: expected a positive number`);
  const score = p.score;
  if (score !== null && (typeof score !== "number" || score < 0 || score > outOf)) {
    throw new Error(`${where}.score: expected null or a number from 0 to ${outOf}`);
  }
  const pushes = list(p.pushes ?? [], `${where}.pushes`).map((s) => text(s, `${where}.pushes`));
  if (p.done !== undefined && typeof p.done !== "boolean") throw new Error(`${where}.done: expected a boolean`);
  return { name: text(p.name, `${where}.name`), buildings, score, outOf, pushes, done: p.done ?? true };
}

export function parseStatusFile(slug: string, data: unknown): StatusFile {
  const file = record(data, slug);
  const date = text(file.date, `${slug}.date`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`${slug}.date: expected YYYY-MM-DD`);
  return { slug, date, places: list(file.places, `${slug}.places`).map((p, i) => parsePlace(p, `${slug}.places[${i}]`)) };
}

/** One row per place, sorted by name. A later file for the same buildings updates the row and adds its pushes. */
export function mergeStatus(files: readonly StatusFile[]): StatusPlace[] {
  const rows = new Map<string, StatusPlace>();
  const ordered = [...files].sort((a, b) => a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug));
  for (const file of ordered) {
    for (const place of file.places) {
      const key = [...place.buildings].sort().join(" ");
      const old = rows.get(key);
      const scored = place.score !== null || !old;
      rows.set(key, {
        ...place,
        score: scored ? place.score : old.score,
        outOf: scored ? place.outOf : old.outOf,
        pushes: [...new Set([...(old?.pushes ?? []), ...place.pushes])],
      });
    }
  }
  return [...rows.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function scoreText(place: StatusPlace): string {
  return place.score === null ? "No score" : `${place.score}/${place.outOf}`;
}

// Reads `years.json`, which `years.mjs` writes. It stands alone, so a change to one city's records doesn't make every place again.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Which buildings a place's own records know, by map id: `years` with the year, whether it is only roughly right, and who says so, and `fronts` with what the front of a listed house is made of. Undefined for a place without any. */
export function recordsOf(folder) {
  const file = join(folder, "years.json");
  if (!existsSync(file)) return undefined;
  const { read, from, fronts = {} } = JSON.parse(readFileSync(file, "utf8"));
  return {
    years: new Map(from.flatMap(({ years, source, url, rough, about = [] }) => { const loose = new Set(about); return Object.entries(years).flatMap(([y, ids]) => ids.map((id) => [id, { year: Number(y), ...((Number(y) < rough || loose.has(id)) && { about: true }), by: source, url, read }])); })),
    fronts: new Map(Object.entries(fronts).flatMap(([front, ids]) => ids.map((id) => [id, front]))),
  };
}

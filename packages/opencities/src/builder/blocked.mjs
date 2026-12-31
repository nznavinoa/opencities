// Blocks that stand across the road of a bridge. A laser scan measures the road above an anchorage, or above a house under the bridge, as the roof of what is below it, so a wall closes the road to cars and to people on foot.
import { project } from "./geo.mjs";

const { abs, floor, hypot, max, min, round } = Math;
/** How far under the road such a block ends, in meters, so the road's own beams fit over it. */
const ROOM = 2;
/** What rises higher than this over the road isn't a roof under it, but a tower or a wrong outline. In meters. */
const TOWER = 14;
/** People and cars need this much air over a road, in meters. */
const AIR = 1.8;
const pairs = (f) => Array.from({ length: f.length >> 1 }, (_, i) => [f[i * 2], f[i * 2 + 1]]);
const holds = (ring, [x, y]) => { let is = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, ay] = ring[i], [bx, by] = ring[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) is = !is; } return is; };

/** The ground in meters at a point in half meters. */
function groundOf(hills) {
  if (!hills?.steps) return () => 0;
  const { half, across, steps } = hills, up = new Float64Array(across * across), cell = (2 * half) / (across - 1), at = (v) => max(0, min(across - 1, v));
  let h = 0;
  for (let i = 0; i < up.length; i++) up[i] = (h += steps[i]) / 10;
  return ([x, y]) => {
    const r = at((half - y / 2) / cell), c = at((x / 2 + half) / cell), i = min(across - 2, floor(r)), j = min(across - 2, floor(c)), f = r - i, g = c - j, k = i * across + j;
    return (up[k] * (1 - g) + up[k + 1] * g) * (1 - f) + (up[k + across] * (1 - g) + up[k + across + 1] * g) * f;
  };
}

/** Points every 2 m along the roads of these bridges, with 80 m on each side of them: [x, y, height in meters]. */
function pointsOf({ decks = [] }, bridges, { to }) {
  const spans = bridges.map((b) => { const [p, q] = b.ends.map(([lat, lon]) => to({ lat, lon })), long = hypot(q[0] - p[0], q[1] - p[1]) || 1; return { p, long, u: [(q[0] - p[0]) / long, (q[1] - p[1]) / long], wide: b.width + 20 }; });
  const near = (x, y) => spans.some(({ p, long, u, wide }) => { const s = (x - p[0]) * u[0] + (y - p[1]) * u[1]; return s > -160 && s < long + 160 && abs((y - p[1]) * u[0] - (x - p[0]) * u[1]) < wide; });
  return decks.flatMap(([width, ...f]) => {
    const out = [];
    if (width >= 2.5) for (let i = 0; i + 5 < f.length; i += 3) for (let l = hypot(f[i + 3] - f[i], f[i + 4] - f[i + 1]), k = 0; k < l; k += 4) {
      const t = k / l, x = f[i] + (f[i + 3] - f[i]) * t, y = f[i + 1] + (f[i + 4] - f[i + 1]) * t;
      if (near(x, y)) out.push([x, y, (f[i + 2] + (f[i + 5] - f[i + 2]) * t) / 2]);
    }
    return out;
  });
}

/** Of the roads that run through a block, the lowest and the highest, in meters over the ground it stands on. Null when none does. */
function roadIn({ ring, base, top }, points, ground) {
  const xs = ring.map(([x]) => x), ys = ring.map(([, y]) => y), x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys);
  const over = points.filter((p) => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1 && holds(ring, p));
  if (!over.length) return null;
  const foot = ring.reduce((s, p) => s + ground(p), 0) / ring.length, ups = over.map((p) => p[2] - foot).filter((z) => top > z + 0.5 && base < z + AIR);
  return ups.length ? { low: min(...ups), high: max(...ups) } : null;
}

/** Ends the plain blocks under a bridge below its road. Answers how many. */
export function clearRoads(scene, bridges, center) {
  const points = pointsOf(scene, bridges, project(center)), ground = groundOf(scene.hills);
  let count = 0;
  const cut = (row, base, from) => {
    const hit = roadIn({ ring: pairs(row.slice(from)), base, top: row[from === 2 ? 1 : 0] / 2 }, points, ground), k = from === 2 ? 1 : 0;
    // Where the road is hardly over the ground, nothing fits below it.
    if (!hit || row[k] / 2 > hit.high + TOWER || hit.low - ROOM < max(3, base + 1)) return;
    row[k] = round((hit.low - ROOM) * 2); count++;
  };
  for (const r of scene.buildings ?? []) cut(r, 0, 2);
  for (const r of scene.parts ?? []) cut(r, r[1] / 2, 10);
  return count;
}

/** The names or map ids of what still stands across a road of these bridges. `built` holds the contributed buildings, which take the place of the plain ones. */
export function blockedRoads(scene, bridges, center, built = []) {
  if (!bridges.length) return [];
  const p = project(center), points = pointsOf(scene, bridges, p), ground = groundOf(scene.hills), own = new Set(built.filter((b) => b.sections?.length).map((b) => b.id)), found = new Set();
  const look = (id, base, top, ring) => { if (roadIn({ ring, base, top }, points, ground)) found.add(id || "a block without a name"); };
  for (const [id, top, ...f] of scene.buildings ?? []) if (!own.has(id)) look(id, 0, top / 2, pairs(f));
  for (const r of scene.parts ?? []) if (!own.has(r[9])) look(r[9], r[1] / 2, r[0] / 2, pairs(r.slice(10)));
  for (const b of built) for (const s of b.sections ?? []) look(b.name ?? b.id, s.base ?? 0, s.top, s.outline.map(([lat, lon]) => p.to({ lat, lon })));
  return [...found];
}

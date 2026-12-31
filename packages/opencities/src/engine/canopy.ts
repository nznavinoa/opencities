// Where the leafy trees stand in map view. They are the walking trees of explore/leaves.ts, without its outer ring of sparse trees: 80 m from a center, 57 m on a phone.
// The viewer loads them only after the first view is up, and only for a map that has trees.

/** How far beyond the ground at the bottom edge of the picture the center is, so the ring of leafy trees starts at that edge, where trees look largest. */
export const LEAD = 40;
/** How high above the ground the camera may be and still have leafy trees. */
export const REACH = 200;
/** How bright leafy trees are, beyond 240 m of the camera, against the walking ones. Seen from above, the simple crowns past the ring are darker than lit sprays. */
export const FAR = 0.6;
/** From how far from the camera a simple crown stays behind its leafy one, fully from twice as far. From there the gaps between leaves would show the ground as specks. */
export const BACKED = 30;
/** How many milliseconds of a frame the leafy trees may take to sort and grow: as while walking, and more when a picture waits for them. */
export const BUDGET = { moving: 0.75, still: 12 };

type Point = { x: number; y: number; z: number };

/**
 * The center of the leafy trees for a camera at `eye` that looks at `target`, or null when the camera is too high for any to show.
 * On the ground `LEAD` metres beyond where the bottom edge of the picture meets it, `below` radians under the line of sight, and never beyond
 * what the camera looks at, so the leafy ring covers the nearest trees on the screen. A camera high above has none, so far views cost nothing.
 */
export function canopyAt(eye: Point, target: Point, out: Point, ground: (x: number, z: number) => number = () => target.y, below = 0.33): Point | null {
  const dx = target.x - eye.x, dz = target.z - eye.z, flat = Math.hypot(dx, dz), high = eye.y - ground(eye.x, eye.z);
  if (high >= REACH) return null;
  const bottom = Math.atan2(eye.y - target.y, flat) + below;
  const edge = bottom >= Math.PI / 2 ? 0 : bottom > 0 ? Math.max(0, high) / Math.tan(bottom) : Infinity;
  const along = flat ? Math.min(edge + LEAD, flat) / flat : 0;
  out.x = eye.x + dx * along; out.z = eye.z + dz * along; out.y = ground(out.x, out.z);
  return out;
}

/** Whether map view should have leafy trees at all: a map with trees, after its first view, while nobody walks, drives, wears a headset or stands inside a building. */
export function canopyWanted(state: { trees: number; revealed: boolean; walking: boolean; riding: boolean; headset: boolean; inside: boolean }) {
  return state.trees > 0 && state.revealed && !state.walking && !state.riding && !state.headset && !state.inside;
}

import type { Blossoms } from "./data.ts";

/** Whether a place's trees are in flower on a day. `blossoms` is what its place.json says: the first and the last day of an ordinary spring, as "03-22". A season can run over New Year. */
export function inBloom(blossoms: Pick<Blossoms, "from" | "to"> | undefined, day = new Date()) {
  if (!blossoms) return false;
  const now = `${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`, { from, to } = blossoms;
  return from <= to ? now >= from && now <= to : now >= from || now <= to;
}

/** Whether to draw the flowers. A visitor's choice, `on`, wins over the calendar, and goes with them from place to place. A place without dates has no button, so it never flowers. */
export const flowers = (blossoms: Pick<Blossoms, "from" | "to"> | undefined, on: boolean | null, day = new Date()) => Boolean(blossoms) && (on ?? inBloom(blossoms, day));

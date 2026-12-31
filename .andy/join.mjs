// Joins three versions of one file where git gives up: `base`, `ours` (the branch so far) and `theirs` (the next pull request).
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as at } from "node:path";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), plain = (x) => x && typeof x === "object" && !Array.isArray(x);
/** What names a row: a building's map id, a model's name, or a source's name. Other rows are only themselves. */
const idOf = (row) => (Array.isArray(row) && typeof row[0] === "string" && /^[nwr]\d+/.test(row[0]) ? row[0] : plain(row) && (row.name ?? row.id) ? `${row.name}|${row.id}|${row.url}` : null);
/** Lists that other lists point into by number. Rows can't be mixed there, so two changes to one of them need a person. */
const COUNTED = new Set(["roads", "decks", "deckColors", "banks", "steps"]);

/** Both sides' rows: what either took out goes, what either added comes, and a row that both changed is theirs. */
function rows(base, ours, theirs) {
  const key = (r) => JSON.stringify(r), was = new Set(base.map(key)), kept = new Set(theirs.map(key)), have = new Set(ours.map(key));
  const added = theirs.filter((r) => !was.has(key(r)) && !have.has(key(r))), ids = new Map(added.filter(idOf).map((r) => [idOf(r), r])), used = new Set(), out = [];
  for (const r of ours) {
    const id = idOf(r);
    if (id && ids.has(id)) { if (!used.has(id)) { out.push(ids.get(id)); used.add(id); } continue; }
    if (was.has(key(r)) && !kept.has(key(r))) continue;
    out.push(r);
  }
  for (const r of added) { const id = idOf(r); if (id ? !used.has(id) : true) { out.push(r); if (id) used.add(id); } }
  return out;
}
function data(base, ours, theirs, path, notes) {
  if (same(ours, theirs) || same(theirs, base)) return ours;
  if (same(ours, base)) return theirs;
  if (plain(ours) && plain(theirs)) {
    const out = {};
    for (const k of new Set([...Object.keys(ours), ...Object.keys(theirs)])) { const v = data(base?.[k], ours[k], theirs[k], path ? `${path}.${k}` : k, notes); if (v !== undefined) out[k] = v; }
    return out;
  }
  const name = path.split(".").at(-1);
  if (Array.isArray(ours) && Array.isArray(theirs) && !COUNTED.has(name) && [...ours, ...theirs].every((r) => r && (typeof r === "object" || typeof r === "string"))) return rows(base ?? [], ours, theirs);
  // The places of buildings that were taken out, as numbers in the list as it once was: both sides' count.
  if (name === "gone" && Array.isArray(ours) && Array.isArray(theirs)) { const was = new Set(base ?? []), [o, t] = [new Set(ours), new Set(theirs)]; return [...new Set([...ours, ...theirs])].filter((n) => !was.has(n) || (o.has(n) && t.has(n))).sort((a, b) => a - b); }
  notes.push(`both changed ${path}, so the later one counts`);
  return theirs;
}

/** Trees are 6 bytes each: two for how far east, two for how far south, and two for the height and shape. */
function trees(base, ours, theirs) {
  const read = (b) => { const m = new Map(); for (let i = 0; i + 6 <= b.length; i += 6) { const k = b.readInt32LE(i); m.set(k, [...(m.get(k) ?? []), b.readInt16LE(i + 4)]); } return m; }, [b, o, t] = [base, ours, theirs].map(read), out = [];
  for (const k of new Set([...o.keys(), ...t.keys()])) { const [x, y, z] = [b, o, t].map((m) => String(m.get(k) ?? "")), all = z === x ? o.get(k) : t.get(k); for (const v of all ?? []) { const c = Buffer.alloc(6); c.writeInt32LE(k, 0); c.writeInt16LE(v, 4); out.push(c); } }
  return Buffer.concat(out);
}
function threeWay(texts) {
  const dir = mkdtempSync(at(tmpdir(), "andy-"));
  try {
    texts.forEach((t, i) => writeFileSync(at(dir, String(i)), t));
    let said; try { said = execFileSync("git", ["merge-file", "-p", "--diff3", "--marker-size=60", at(dir, "1"), at(dir, "0"), at(dir, "2")], { encoding: "utf8", maxBuffer: 1e9 }); } catch (e) { if (!(e.status > 0 && e.status < 128)) throw e; said = e.stdout; }
    const out = []; let hunk = null, part;
    for (const l of said.split("\n")) {
      const m = /^([<|=>])\1{59}/.exec(l)?.[1];
      if (m === "<") { hunk = { ours: [], base: [], theirs: [] }; part = "ours"; } else if (m === "|") part = "base"; else if (m === "=") part = "theirs";
      else if (m === ">") { out.push(hunk); hunk = null; } else if (hunk) hunk[part].push(l); else out.push(l);
    }
    return out;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const keyOf = (c) => createHash("sha1").update(JSON.stringify([c.base, c.ours, c.theirs])).digest("hex").slice(0, 16);
/** Whether every bracket that a piece opens also closes in it. Two halves side by side would be nonsense. */
const whole = (s) => { const open = []; for (const c of s.replace(/"[^"\n]*"|'[^'\n]*'/g, "")) { if ("([{".includes(c)) open.push(")]}"["([{".indexOf(c)]); else if (")]}".includes(c) && open.pop() !== c) return false; } return !open.length; };
const words = (lines) => lines.map((l) => (l.match(/\w+|\s+|[^\w\s]/g) ?? []).map((w) => JSON.stringify(w)).concat('"\\n"').join("\n") + "\n").join("");
/** Lines first. Where both sides changed a line, word by word, because this project's lines are long. What is left needs a file in `resolutions`, or it is a pure addition on both sides. */
function text(texts, known, open) {
  return threeWay(texts).map((l) => {
    if (typeof l === "string") return l + "\n";
    const key = keyOf(l), answer = known(key);
    if (answer !== null) return answer;
    if (!l.base.length && [l.ours, l.theirs].every((x) => whole(x.join("\n")))) return [...l.ours, ...l.theirs].map((x) => x + "\n").join("");
    const un = (xs) => xs.filter(Boolean).map((x) => JSON.parse(x)).join(""), clashes = [];
    const parts = threeWay([l.base, l.ours, l.theirs].map(words)).map((p) => {
      if (typeof p === "string") return un([p]);
      const c = { base: un(p.base), ours: un(p.ours), theirs: un(p.theirs) }, small = keyOf(c), said = known(small);
      if (said !== null) return said;
      if (!c.base && whole(c.ours) && whole(c.theirs)) return c.ours + c.theirs;
      clashes.push({ key: small, ...c }); return "";
    });
    if (clashes.length) open.push({ key, ...l, clashes });
    return parts.join("");
  }).join("").replace(/\n$/, "");
}

/** Gives { bytes, notes, open }. `open` holds the places where only a person or an agent can say what is right. */
export function joinFile(path, base, ours, theirs, known) {
  const notes = [], open = [];
  if (path.endsWith("/trees.bin") && base) return { bytes: trees(base, ours, theirs), notes, open };
  // Its lists point into each other, and `npm run trains` makes all of it at once, so half of each would be wrong.
  if (path.endsWith("/rails.json")) return { bytes: ours, notes: [`both changed ${path}, so the earlier one counts`], open };
  if (path.endsWith(".json")) try {
    const [b, o, t] = [base, ours, theirs].map((x) => (x ? JSON.parse(x.toString()) : undefined)), all = data(b, o, t, "", notes), s = ours.toString();
    return { bytes: Buffer.from((/^[{[]\s*\n/.test(s) ? JSON.stringify(all, null, 2) : JSON.stringify(all)) + (s.endsWith("\n") ? "\n" : "")), notes, open };
  } catch (e) { if (!(e instanceof SyntaxError)) throw e; }
  if ([ours, theirs].some((x) => x.subarray(0, 8000).includes(0))) return { bytes: theirs, notes: ["both changed this file and it isn't text, so the later one counts"], open };
  return { bytes: Buffer.from(text([base ?? "", ours, theirs].map(String), known, open)), notes, open };
}

/** Takes a landmark's plain block off a map, when one pull request drew the landmark and another one the block. As `addToScene` in builder/landmark.mjs does it. */
export function clearBlocks(scene, models) {
  const ids = new Set(models.filter((m) => scene.models?.some((q) => q.name === m.id)).flatMap((m) => [...(m.partly ? [] : [m.building]), ...(m.replaces ?? [])])), old = new Set(scene.gone ?? []), gone = [...old], taken = new Set();
  let at = -1;
  for (const [id] of scene.buildings) { do at++; while (old.has(at)); if (id && ids.has(id)) { gone.push(at); taken.add(id); } }
  const parts = scene.parts?.filter((p) => { const own = p[9] && ids.has(p[9]); if (own) taken.add(p[9]); return !own; });
  if (!taken.size) return null;
  return { taken: [...taken], scene: { ...scene, buildings: scene.buildings.filter(([id]) => !id || !ids.has(id)), ...(parts && { parts }), ...(gone.length && { gone: gone.sort((a, b) => a - b) }) } };
}

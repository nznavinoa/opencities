import assert from "node:assert/strict";
import test from "node:test";
import { checkPorts } from "../src/check.mjs";
import { isTerminal, portsFrom } from "../src/builder/ports.mjs";
import { yardsOf } from "../src/builder/yards.mjs";
import { BOX, CRANE, DOWN, ROWS, SHIPS, stackOf, UP, YARD } from "../src/engine/port-kinds.mjs";
import { buildPorts, craneShape, shipShape } from "../src/engine/ports.ts";

const place = { id: "us/test", center: [37.8, -122.3], reach: 2000 }, KX = 111320 * Math.cos((37.8 * Math.PI) / 180);
const at = ([east, north]) => ({ lat: 37.8 + north / 111320, lon: -122.3 + east / KX });
const way = (id, tags, points) => ({ type: "way", id, tags, geometry: points.map(at) }), crane = (id, p, tags = {}) => ({ type: "node", id, tags: { man_made: "crane", "crane:type": "portal_crane", ...tags }, ...at(p) });
const PORT = { landuse: "industrial", industrial: "port", cargo: "container" }, yard = way(1, PORT, [[-500, 0], [500, 0], [500, 400], [-500, 400], [-500, 0]]);
/** The sea south of a straight quay, in the half meters of a map. */
const scene = { inland: true, water: [[-3000, -3000, 3000, -3000, 3000, 0, -3000, 0]], roads: [], buildings: [] };
const cranes = [crane(11, [-200, 25]), crane(12, [0, 25]), crane(13, [200, 25])];
const lay = (list, map = scene) => yardsOf(portsFrom(list, place), map, place);

test("only what the map calls a container terminal counts", () => {
  for (const t of [PORT, { man_made: "container_terminal" }, { landuse: "industrial", name: "Red Hook Container Terminal" }, { landuse: "industrial", name: "コンテナターミナル" }]) assert.ok(isTerminal(t), JSON.stringify(t));
  for (const t of [{ landuse: "industrial", industrial: "port", name: "Grain Terminal" }, { ...PORT, landuse: "construction" }, { natural: "water", cargo: "container" }, { landuse: "industrial", industrial: "depot", name: "Container Terminal Depot" }, { landuse: "industrial", name: "Rail Side Container Terminal" }]) assert.ok(!isTerminal(t), JSON.stringify(t));
});
test("a port keeps its terminals and the cranes beside them", () => {
  const { terminals, cranes: kept } = portsFrom([yard, way(2, PORT, [[0, 100], [200, 100], [200, 350], [0, 350], [0, 100]]), way(3, PORT, [[0, 900], [100, 900], [100, 1000], [0, 900]]), ...cranes, crane(14, [1500, 1500]), crane(15, [0, 200], { "crane:type": "tower_crane" }), crane(16, [2, 25])], place);
  assert.deepEqual(terminals.map((t) => t[0]), ["w1"]);
  assert.deepEqual(kept.map((c) => c[0]), ["n11", "n12", "n13"]);
  assert.deepEqual(checkPorts({ source: "OpenStreetMap contributors", license: "ODbL", read: "2026-12-30", terminals, cranes: kept }, place), []);
  assert.equal(checkPorts({ source: "OpenStreetMap contributors", license: "ODbL", read: "2026-12-30", terminals, cranes: kept, note: "Hello" }, place).length, 1);
  assert.ok(checkPorts({ source: "OpenStreetMap contributors", license: "ODbL", read: "2026-12-30", terminals, cranes: [["n1", [1, 2, 3, 4]]] }, place).length);
});
test("cranes stand at the quay and face the water, and are never added where the map has them", () => {
  const all = lay([yard, ...cranes]).cranes.filter((c) => c[3] !== YARD);
  assert.deepEqual(all.map((c) => c[0]).sort((a, b) => a - b), [-2000, 0, 2000]);
  for (const [, n, turn] of all) { assert.equal(n, CRANE.edge * 10); assert.equal(turn, 2700); }
  assert.ok(lay([yard]).cranes.filter((c) => c[3] !== YARD).length > 3);
});
test("ships lie in the water along the quay, and a boom is down only over a ship", () => {
  const { ships, cranes: lifts } = lay([yard, ...cranes]);
  for (const [x, y, turn, size] of ships) { assert.ok(y / 10 + SHIPS[size].wide / 2 < 0); assert.ok(turn % 1800 === 0); assert.ok(Math.abs(x / 10) < 1500); }
  ships.forEach((a, i) => ships.slice(i + 1).forEach((b) => assert.ok(Math.abs(a[0] - b[0]) / 10 > (SHIPS[a[3]].long + SHIPS[b[3]].long) / 2)));
  for (const [x, , , what] of lifts) if (what === DOWN) assert.ok(ships.some((s) => Math.abs(s[0] - x) / 10 < SHIPS[s[3]].long / 2));
  assert.equal(lay([yard, ...cranes], { ...scene, water: [[-3000, -40, 3000, -40, 3000, 0, -3000, 0]] }).ships.length, 0);
});
test("containers stay in the terminal, off the streets, out of houses and clear of the quay", () => {
  const road = [10, -1000, 400, 1000, 400], house = ["w9", 10, 200, 500, 300, 500, 300, 600, 200, 600], { stacks, masts } = lay([yard, ...cranes], { ...scene, roads: [road], buildings: [house] });
  assert.ok(stacks.length > 20 && masts.length > 3);
  for (const [x, y, turn, bays] of stacks) {
    const [x0, x1] = [-0.5, bays - 0.5].map((b) => x / 10 + b * BOX.long * (turn ? -1 : 1)).sort((a, b) => a - b), [y0, y1] = [-1, 1].map((s) => y / 10 + (s * ROWS * BOX.wide) / 2);
    assert.ok(x0 > -500 && x1 < 500 && y0 > 35 && y1 < 400);
    assert.ok(y1 < 195 || y0 > 205); assert.ok(x1 < 100 || x0 > 150 || y1 < 250 || y0 > 300);
  }
});
test("a terminal that lies idle has its cranes only", () => {
  const idle = portsFrom([yard, ...cranes], place), made = yardsOf({ ...idle, terminals: idle.terminals.map((t) => [t[0], t[1], "idle"]) }, scene, place);
  assert.equal(made.stacks.length + made.ships.length, 0);
  assert.ok(made.cranes.length === 3 && made.cranes.every((c) => c[3] === UP));
});
test("it is the same on every visit", () => assert.deepEqual(lay([yard, ...cranes]), lay([yard, ...cranes])));
test("shapes have their real size and stay light, and everything is drawn", () => {
  const box = (g) => { g.computeBoundingBox(); return g.boundingBox; };
  for (const kind of [DOWN, UP, YARD]) assert.ok(craneShape(kind).attributes.position.count / 3 < 600);
  assert.ok(box(craneShape(DOWN)).max.x > 55 && box(craneShape(UP)).max.x < 25);
  SHIPS.forEach((s, i) => { const { min, max } = box(shipShape(i)); assert.ok(Math.abs(max.x - min.x - s.long) < 1 && Math.abs(max.z - min.z - s.wide) < 1.5, String(s.long)); assert.ok(shipShape(i).attributes.position.count / 3 < 600); });
  assert.deepEqual([0, 0.0699, 0.07, 0.9999].map(stackOf), [0, 0, 1, 5]);
  const file = lay([yard, ...cranes]), made = buildPorts(file, () => 0, { defines: {}, uniforms: {} }), [e, n, turn, bays, seed] = file.stacks[0];
  assert.ok(made.group.children.length > 2);
  const tops = Array.from({ length: bays }, (_, i) => made.top(e / 10 + i * BOX.long * (turn ? -1 : 1), -n / 10 + 2));
  assert.ok(Math.max(...tops) >= BOX.high && Math.max(...tops) <= 5 * BOX.high + 0.01, String(seed));
  assert.equal(made.top(0, -5000), -Infinity);
  made.follow(20000); assert.equal(made.group.visible, false);
  made.dispose();
});

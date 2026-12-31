import assert from "node:assert/strict";
import test from "node:test";
import { frontOf } from "../src/builder/cities/us-new-york.mjs";
import { doubtful, matchRecords, outlinesOf } from "../src/builder/years.mjs";
import { checkYears } from "../src/houses.mjs";

const square = (x, y, w, h = w) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

test("a building takes the year of the record it stands in", () => {
  const outlines = new Map([["w1", [square(0, 0, 20)]], ["w2", [square(100, 0, 20)]], ["w3", [square(500, 0, 20)]]]);
  // The first record is a little beside the house, as two maps always are. The second is a whole plot of land.
  assert.deepEqual([...matchRecords(outlines, [{ year: 1884, ring: square(3, -2, 20) }, { year: 1902, ring: square(80, -40, 90) }])], [["w1", 1884], ["w2", 1902]]);
});

test("one outline over several houses has a year only if they are about as old", () => {
  const one = new Map([["w1", [square(0, 0, 40, 20)]]]), two = (a, b) => [{ year: a, ring: square(0, 0, 20) }, { year: b, ring: square(20, 0, 20) }];
  assert.equal(matchRecords(one, two(1884, 1886)).size, 1);
  assert.equal(matchRecords(one, two(1884, 1960)).size, 0);
});

test("a building in several sections is looked at as a whole, and one without a map id is left out", () => {
  const all = outlinesOf({ buildings: [[0, 10, 0, 0, 9, 0, 9, 9], ["w1", 10, 0, 0, 9, 0, 9, 9]], parts: [[9, 0, 0, 0, 0, 0, "", "", 4, "w2", 0, 0, 9, 0, 9, 9], [9, 0, 0, 0, 0, 0, "", "", 4, "w2", 9, 0, 18, 0, 18, 9]] });
  assert.deepEqual([...all].map(([id, r]) => [id, r.length]), [["w1", 1], ["w2", 2]]);
});

test("a year that the map contradicts is left out, and so is a famous building that nothing confirms", () => {
  const years = new Map([["w1", 2008], ["w2", 1930], ["w3", 1900], ["w4", 1900]]);
  assert.deepEqual(doubtful(years, { w1: { year: "1902" }, w2: { year: "1931", wikidata: "Q1" }, w3: { wikidata: "Q2" } }), ["w1", "w3"]);
});

test("New York's words for a row house become a front", () => {
  assert.deepEqual([["Row House", "Brownstone"], ["Row House", "Philadelphia Brick"], ["Town House", "Buff Brick"], ["Row House with Commercial", "Rusticated Limestone"], ["Row House", "Not determined"], ["Model Tenement", "Brick"]].map(([a, b]) => frontOf(a, b)), ["brownstone", "brick", "pale-brick", "limestone", "row", "other"]);
});

test("the check refuses anything but years and fronts in a years.json", () => {
  const from = [{ source: "City", license: "CC0", url: "https://example.org/list", years: { 1884: ["w1"] } }], good = { read: "2026-12-31", from, fronts: { brick: ["w1"] } };
  assert.deepEqual(checkYears(good), []);
  for (const [bad, words] of [[{ ...good, owners: {} }, /owner/], [{ ...good, from: [] }, /from/], [{ ...good, from: [{ ...from[0], url: "x" }] }, /url/], [{ ...good, from: [{ ...from[0], years: { 84: ["w1"] } }] }, /year/], [{ ...good, from: [from[0], from[0]] }, /twice/]]) assert.match(checkYears(bad).join("\n"), words);
});

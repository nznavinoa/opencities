import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { checkBlossoms } from "../src/check.mjs";
import { shapeOf } from "../src/builder/plants.mjs";
import { flowers, inBloom } from "../src/engine/season.ts";
import { CHERRY, KANZAN, RED, ROUND } from "../src/engine/tree-shapes.mjs";

const on = (month, day) => new Date(2027, month - 1, day);

test("trees flower from the first day through the last one, and never in a place without dates", () => {
  const spring = { from: "03-22", to: "04-14" };
  assert.deepEqual([[3, 21], [3, 22], [4, 1], [4, 14], [4, 15], [12, 26]].map(([m, d]) => inBloom(spring, on(m, d))), [false, true, true, true, false, false]);
  assert.equal(inBloom(undefined, on(4, 1)), false);
  assert.deepEqual([[12, 31], [1, 5], [6, 1]].map(([m, d]) => inBloom({ from: "12-20", to: "01-10" }, on(m, d))), [true, true, false]);
});

test("the button wins over the calendar, but only in a place with dates", () => {
  const spring = { from: "03-22", to: "04-14" };
  assert.deepEqual([[true, on(12, 26)], [false, on(4, 1)], [null, on(4, 1)], [null, on(12, 26)]].map(([pressed, day]) => flowers(spring, pressed, day)), [true, false, true, false]);
  assert.equal(flowers(undefined, true, on(4, 1)), false);
});

test("the dates of a place need two real days, a source and the day someone looked", () => {
  const good = { from: "03-22", to: "04-14", source: "https://www.nps.gov/cherry", checked: "2026-12-26" };
  assert.deepEqual(checkBlossoms(good), []);
  for (const from of ["3-22", "02-31", "13-01", undefined, 322]) assert.match(checkBlossoms({ ...good, from }).join(), /needs "from"/, `${from}`);
  assert.match(checkBlossoms({ ...good, source: "a book" }).join(), /source of "blossoms"/);
  assert.match(checkBlossoms({ ...good, checked: undefined }).join(), /"blossoms" needs a "checked" date/);
});

test("flowering cherries are drawn as cherries, and wild ones and plums aren't", () => {
  for (const name of ["Flowering cherry", "Prunus x yedoensis", "Prunus yedoensis - Yoshino cherry", "Prunus 'Snow Goose'", "Prunus serrulata 'Snowgoose'", "Prunus subhirtella var. autumnalis"]) assert.equal(shapeOf(name), CHERRY, name);
  for (const name of ["Prunus serrulata 'Kwanzan'", "Prunus 'Kanzan'", "Prunus 'Okame'"]) assert.equal(shapeOf(name), KANZAN, name);
  for (const name of ["Prunus", "Prunus serotina", "Prunus virginiana", "Prunus avium"]) assert.equal(shapeOf(name), ROUND, name);
  assert.equal(shapeOf("Prunus cerasifera 'Thundercloud'"), RED);
});

test("no two of Washington's trees stand on the same spot", () => {
  const bytes = readFileSync(new URL("../../../places/us/washington/trees.bin", import.meta.url)), all = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), spots = new Set();
  for (let i = 0; i < all.length; i += 3) spots.add(`${all[i]},${all[i + 1]}`);
  assert.equal(all.length / 3 - spots.size, 0);
});

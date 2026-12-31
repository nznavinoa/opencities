import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { test } from "node:test";
import * as THREE from "three";
import { checkSidewalks } from "../src/check.mjs";
import { streetsOf } from "../src/engine/explore/streets.ts";
import { streetFragment, streetFragmentOf } from "../src/engine/shaders.ts";
import { KINDS, sidewalksOf, USUAL } from "../src/engine/sidewalk-kinds.mjs";
import { sidewalkGlsl } from "../src/engine/sidewalk-shaders.ts";

test("a place's own paving comes first, then its city's, then its country's", () => {
  assert.deepEqual(sidewalksOf({ id: "kr/seoul" }), ["granite", "blocks"]);
  assert.deepEqual(sidewalksOf({ id: "kr/songpa" }), ["blocks", "blocks"]);
  assert.deepEqual(sidewalksOf({ id: "us/boston", sidewalks: "bricks" }), ["bricks", "bricks"]);
  assert.deepEqual(sidewalksOf({ id: "us/boston", sidewalks: ["concrete", "bricks"] }), ["concrete", "bricks"]);
  assert.deepEqual(sidewalksOf({ id: "xx/nowhere" }), ["slabs", "slabs"]);
});

test("every usual paving is a kind we can draw, for a place we have", () => {
  for (const [id, kinds] of Object.entries(USUAL)) {
    assert.deepEqual(checkSidewalks(kinds), [], id);
    assert.ok(existsSync(new URL(`../../../places/${id}`, import.meta.url)) && readdirSync(new URL(`../../../places/${id}`, import.meta.url)).length, id);
  }
  for (const wrong of ["marble", "toString", ["bricks"], ["bricks", 3], {}, null]) assert.equal(checkSidewalks(wrong).length, 1);
});

test("only the kinds that a place needs are compiled, and plain slabs add nothing", () => {
  assert.equal(sidewalkGlsl(["slabs", "slabs"]), "");
  assert.equal(streetFragmentOf(""), streetFragment);
  for (const id of Object.keys(KINDS).filter((k) => KINDS[k])) {
    const one = sidewalkGlsl([id, id]), two = sidewalkGlsl([id, "slabs"]);
    assert.ok(one.includes("vec3 mainWalk(") && !one.includes("vec3 sideWalk("), id);
    assert.ok(two.includes("laid = false"), id);
    assert.doesNotMatch(one, /undefined|NaN/, id);
  }
});

test("the sidewalks of wide streets are told apart, and only the sidewalks have the paving", () => {
  const scene = new THREE.Scene(), roads = [[12, -100, 0, 100, 0], [6, -100, 120, 100, 120]];
  const streets = streetsOf(scene, roads, [], () => 0, { defines: {}, uniforms: {} }, false, [], undefined, false, undefined, undefined, undefined, undefined, false, undefined, ["granite", "blocks"]);
  try {
    streets.follow(0, 0, []);
    const [sides, asphalt] = scene.children, road = sides.geometry.getAttribute("aRoad"), wide = { yes: 0, no: 0 };
    for (let i = 0; i < road.count; i++) wide[road.getZ(i) > 64 ? "yes" : "no"]++;
    // aRoad holds how far across, half the street's width, and which of the two it is.
    for (let i = 0; i < road.count; i++) assert.equal(road.getZ(i) > 64, road.getY(i) / 512 >= 4.5);
    assert.ok(wide.yes && wide.no);
    assert.ok(sides.material.fragmentShader.includes("mainWalk") && !asphalt.material.fragmentShader.includes("mainWalk"));
  } finally { streets.dispose(); }
});

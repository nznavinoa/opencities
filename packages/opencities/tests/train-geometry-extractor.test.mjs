import assert from "node:assert/strict";
import { test } from "node:test";
import { extractNamedGeometry } from "../tools/extract-train-geometry.mjs";

function glb(document, binary) {
  const json = Buffer.from(JSON.stringify({ asset: { version: "2.0" }, buffers: [{ byteLength: binary.length }], ...document }));
  const jsonPadded = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 0x20)]);
  const binPadded = Buffer.concat([binary, Buffer.alloc((4 - binary.length % 4) % 4)]);
  const chunk = (type, body) => { const header = Buffer.alloc(8); header.writeUInt32LE(body.length); header.writeUInt32LE(type, 4); return Buffer.concat([header, body]); };
  const body = Buffer.concat([chunk(0x4e4f534a, jsonPadded), chunk(0x004e4942, binPadded)]);
  const header = Buffer.alloc(12); header.writeUInt32LE(0x46546c67); header.writeUInt32LE(2, 4); header.writeUInt32LE(12 + body.length, 8);
  return Buffer.concat([header, body]);
}

function sample() {
  const binary = Buffer.alloc(42), points = [[0, 0, 0], [1, 0, 0], [0, 1, 0]];
  points.flat().forEach((value, i) => binary.writeFloatLE(value, i * 4));
  binary.set([0, 1, 2], 36);
  return glb({
    scene: 0,
    scenes: [{ nodes: [0, 3] }],
    nodes: [
      { name: "Subway Wheel Assembly", translation: [10, 0, 0], children: [1] },
      { name: "wheel mesh", scale: [2, 1, 1], mesh: 0 },
      { name: "unselected", mesh: 1 },
      { name: "Other Asset", mesh: 1 },
    ],
    meshes: [
      { primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] },
      { primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] },
    ],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 36 }, { buffer: 0, byteOffset: 36, byteLength: 6 }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: "VEC3" },
      { bufferView: 1, componentType: 5121, count: 3, type: "SCALAR" },
    ],
  }, binary);
}

test("offline extractor exports only the named node subtree as transformed triangles", () => {
  const { sourceNode, triangles, positions } = extractNamedGeometry(sample(), "Subway Wheel Assembly");
  assert.equal(sourceNode, "Subway Wheel Assembly");
  assert.equal(triangles, 1);
  assert.deepEqual(positions, [10, 0, 0, 12, 0, 0, 10, 1, 0]);
});

test("offline extractor rejects missing and ambiguous node names", () => {
  assert.throws(() => extractNamedGeometry(sample(), "missing"), /No node named/);
  const ambiguous = sample();
  const jsonLength = ambiguous.readUInt32LE(12);
  const document = JSON.parse(ambiguous.subarray(20, 20 + jsonLength).toString());
  document.nodes.push({ name: "Subway Wheel Assembly", mesh: 1 });
  document.scenes[0].nodes.push(4);
  const changed = glb(document, ambiguous.subarray(28 + jsonLength));
  assert.throws(() => extractNamedGeometry(changed, "Subway Wheel Assembly"), /More than one/);
});

test("offline extractor rejects non-triangle and malformed glTF geometry", () => {
  const binary = sample(), jsonLength = binary.readUInt32LE(12);
  const document = JSON.parse(binary.subarray(20, 20 + jsonLength).toString());
  document.meshes[0].primitives[0].mode = 1;
  assert.throws(() => extractNamedGeometry(glb(document, binary.subarray(28 + jsonLength)), "Subway Wheel Assembly"), /triangle primitives/);
  assert.throws(() => extractNamedGeometry(Buffer.from("not glb"), "Subway Wheel Assembly"), /glTF Binary v2/);
});

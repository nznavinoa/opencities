import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const JSON_CHUNK = 0x4e4f534a, BIN_CHUNK = 0x004e4942;
const COMPONENTS = {
  5120: ["getInt8", 1],
  5121: ["getUint8", 1],
  5122: ["getInt16", 2],
  5123: ["getUint16", 2],
  5125: ["getUint32", 4],
  5126: ["getFloat32", 4],
};
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function chunksOf(file) {
  if (file.length < 20 || file.readUInt32LE(0) !== 0x46546c67 || file.readUInt32LE(4) !== 2 || file.readUInt32LE(8) !== file.length) {
    throw new Error("Expected a complete glTF Binary v2 (.glb) file.");
  }
  const chunks = new Map();
  for (let at = 12; at + 8 <= file.length;) {
    const length = file.readUInt32LE(at), type = file.readUInt32LE(at + 4), from = at + 8, to = from + length;
    if (to > file.length) throw new Error("The .glb contains a truncated chunk.");
    if (chunks.has(type)) throw new Error("The .glb contains a duplicate chunk.");
    chunks.set(type, file.subarray(from, to));
    at = to;
  }
  const json = chunks.get(JSON_CHUNK), bin = chunks.get(BIN_CHUNK);
  if (!json || !bin) throw new Error("The .glb needs JSON and binary chunks.");
  return { document: JSON.parse(json.toString().trim()), bin };
}

function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) =>
    [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + (i % 4)] * b[Math.floor(i / 4) * 4 + k], 0));
}

function matrixOf(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation ?? [0, 0, 0, 1], [sx, sy, sz] = node.scale ?? [1, 1, 1], [tx, ty, tz] = node.translation ?? [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1,
  ];
}

function accessorReader(document, bin) {
  return (index) => {
    const accessor = document.accessors?.[index], view = document.bufferViews?.[accessor?.bufferView], component = COMPONENTS[accessor?.componentType], width = WIDTH[accessor?.type];
    if (!accessor || !view || !component || !width || accessor.sparse || (view.buffer ?? 0) !== 0 || !Number.isInteger(accessor.count) || accessor.count < 0) {
      throw new Error("The selected mesh uses an unsupported glTF accessor.");
    }
    const [method, bytes] = component, stride = view.byteStride ?? width * bytes, start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
    if (stride < width * bytes || start < 0 || start + (accessor.count ? (accessor.count - 1) * stride + width * bytes : 0) > bin.length) {
      throw new Error("The selected mesh has an invalid glTF buffer range.");
    }
    const data = new DataView(bin.buffer, bin.byteOffset, bin.byteLength), values = new Array(accessor.count * width);
    for (let i = 0; i < accessor.count; i++) for (let j = 0; j < width; j++) {
      const value = data[method](start + i * stride + j * bytes, true);
      if (accessor.normalized && accessor.componentType !== 5126) {
        const max = accessor.componentType === 5120 ? 127 : accessor.componentType === 5121 ? 255 : accessor.componentType === 5122 ? 32767 : accessor.componentType === 5123 ? 65535 : 4294967295;
        values[i * width + j] = Math.max(accessor.componentType === 5120 || accessor.componentType === 5122 ? -1 : 0, value / max);
      } else values[i * width + j] = value;
    }
    return { values, count: accessor.count, width, componentType: accessor.componentType, normalized: accessor.normalized ?? false };
  };
}

/** Extract one named glTF node and its descendants as transformed, non-indexed triangles. */
export function extractNamedGeometry(file, nodeName) {
  if (typeof nodeName !== "string" || !nodeName.trim()) throw new Error("Choose the exact source node name with --node.");
  const { document, bin } = chunksOf(file), scene = document.scenes?.[document.scene ?? 0];
  if ((document.buffers ?? []).length !== 1 || document.buffers[0].uri) throw new Error("Expected one embedded binary buffer in the source .glb.");
  if (!scene || !Array.isArray(scene.nodes)) throw new Error("The .glb has no active scene.");
  const matches = [];
  const visit = (index, parent) => {
    const node = document.nodes?.[index];
    if (!node) throw new Error("The active scene refers to a missing glTF node.");
    const at = multiply(parent, matrixOf(node));
    if (node.name === nodeName) matches.push(node);
    for (const child of node.children ?? []) visit(child, at);
  };
  for (const index of scene.nodes) visit(index, IDENTITY);
  if (!matches.length) throw new Error(`No node named "${nodeName}" exists in the active scene.`);
  if (matches.length > 1) throw new Error(`More than one active-scene node is named "${nodeName}"; use a unique node name.`);

  const read = accessorReader(document, bin), positions = [];
  const addNode = (node, at) => {
    if (node.mesh === undefined) return;
    const mesh = document.meshes?.[node.mesh];
    if (!mesh) throw new Error("The selected node refers to a missing glTF mesh.");
    for (const primitive of mesh.primitives ?? []) {
      if ((primitive.mode ?? 4) !== 4) throw new Error("The selected mesh must use triangle primitives.");
      const positionIndex = primitive.attributes?.POSITION;
      if (positionIndex === undefined) throw new Error("A selected triangle primitive has no POSITION attribute.");
      const { values, count, width } = read(positionIndex);
      if (width !== 3) throw new Error("A selected mesh POSITION accessor must be VEC3.");
      const indexAccessor = primitive.indices === undefined ? null : read(primitive.indices);
      if (indexAccessor && (indexAccessor.width !== 1 || indexAccessor.normalized || ![5121, 5123, 5125].includes(indexAccessor.componentType))) {
        throw new Error("A selected mesh has an unsupported index accessor.");
      }
      const indices = indexAccessor?.values ?? Array.from({ length: count }, (_, i) => i);
      if (indices.length % 3) throw new Error("A selected mesh has an incomplete triangle.");
      for (const index of indices) {
        if (!Number.isInteger(index) || index < 0 || index >= count) throw new Error("A selected mesh index is outside its POSITION accessor.");
        const x = values[index * 3], y = values[index * 3 + 1], z = values[index * 3 + 2];
        positions.push(
          at[0] * x + at[4] * y + at[8] * z + at[12],
          at[1] * x + at[5] * y + at[9] * z + at[13],
          at[2] * x + at[6] * y + at[10] * z + at[14],
        );
      }
    }
  };
  const walkSelected = (index, parent, selected = false) => {
    const node = document.nodes[index], at = multiply(parent, matrixOf(node)), within = selected || node.name === nodeName;
    if (within) addNode(node, at);
    for (const child of node.children ?? []) walkSelected(child, at, within);
  };
  for (const index of scene.nodes) walkSelected(index, IDENTITY);
  if (!positions.length) throw new Error(`Node "${nodeName}" has no triangle geometry.`);
  if (!positions.every(Number.isFinite)) throw new Error(`Node "${nodeName}" contains non-finite vertex coordinates.`);
  return { sourceNode: nodeName, positions, triangles: positions.length / 9 };
}

function main(args) {
  const [source, flag, nodeName, output] = args;
  if (!source || flag !== "--node" || !nodeName || !output) {
    throw new Error("Usage: node extract-train-geometry.mjs SOURCE.glb --node EXACT_NODE_NAME OUTPUT.json");
  }
  const geometry = extractNamedGeometry(readFileSync(source), nodeName);
  writeFileSync(output, `${JSON.stringify(geometry)}\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}

import * as THREE from "three";
import { SLAB } from "./cuttings.ts";
import { platformOf, type Footing } from "./footing.ts";
import type { Rails } from "./rails.ts";
import type { StationBoard } from "./explore/signs/station-board.js";

// Estimated 8:1 name panels, with the bottom above a pedestrian's head.
const WIDTH = 2.4, HEIGHT = 0.3, DEPTH = 0.08, CLEAR = 2.1, POST_WIDTH = 0.075;
export const POST = 0.9;
export type PlatformMount = { x: number; z: number; dx: number; dz: number; left: number; right: number; ceiling?: [number, number] };

/** Try the middle first, with room to try a wider spot near a stairwell. */
export function* platformMounts({ ring, faces }: ReturnType<typeof platformOf>, cut?: Footing["cut"], suspended = false): Generator<PlatformMount> {
  let longest = 0, dx = 0, dz = 0;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length > longest) { longest = length; dx = (b.x - a.x) / length; dz = (b.z - a.z) / length; }
  });
  const along = ring.map((p) => p.x * dx + p.z * dz), across = ring.map((p) => p.z * dx - p.x * dz);
  const start = Math.min(...along), end = Math.max(...along);
  if (!faces.length || end - start < 20) return;
  const ray = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, -1, 0)), hit = new THREE.Vector3();
  const corners = ring.map((p) => new THREE.Vector3(p.x, p.y, p.z));
  const above = Math.max(1000, ...ring.map((p) => p.y + 1));
  const floor = (x: number, z: number) => {
    ray.origin.set(x, above, z);
    for (const [a, b, c] of faces) if (ray.intersectTriangle(corners[a], corners[b], corners[c], false, hit)) return hit.y;
  };
  for (const offset of [0, 15, -15, 30, -30]) {
    const at = (start + end) / 2 + offset, lo = at - WIDTH / 2, hi = at + WIDTH / 2, edges: number[] = [];
    if (lo < start || hi > end) continue;
    along.forEach((a, i) => {
      const j = (i + 1) % ring.length, b = along[j];
      if ((a < at) !== (b < at)) edges.push(across[i] + (across[j] - across[i]) * (at - a) / (b - a));
    });
    if (edges.length !== 2) continue;
    const narrow = Math.abs(edges[1] - edges[0]) < 2.5;
    if (narrow && !cut) continue;
    const side = (edges[0] + edges[1]) / 2, x = dx * at - dz * side, z = dz * at + dx * side;
    // The center is inside. No deck edge may cut through the board's footprint, even between the posts.
    if (along.some((a, i) => {
      const j = (i + 1) % ring.length, b = along[j], low = Math.max(lo, Math.min(a, b)), high = Math.min(hi, Math.max(a, b));
      if (low > high) return false;
      const u = a === b ? across[i] : across[i] + (across[j] - across[i]) * (low - a) / (b - a);
      const v = a === b ? across[j] : across[i] + (across[j] - across[i]) * (high - a) / (b - a);
      return Math.min(u, v) <= side + DEPTH / 2 && Math.max(u, v) >= side - DEPTH / 2;
    })) continue;
    const left = floor(x - dx * POST, z - dz * POST), right = floor(x + dx * POST, z + dz * POST);
    if (left === undefined || right === undefined) continue;
    const mount = { x, z, dx, dz, left, right };
    if (!narrow && !suspended) { yield mount; continue; }
    // Leave narrow decks free of posts. Both hangers need a roof on this platform's own level.
    const ceiling = (along: number, y: number) => {
      const room = cut?.(x + dx * along, z + dz * along, y);
      if (room?.roofed && room.platform !== undefined && Math.abs(room.platform - y) < 0.1) return room.roof - SLAB;
    };
    const a = ceiling(-POST, left), b = ceiling(POST, right);
    if (a !== undefined && b !== undefined) yield { ...mount, ceiling: [a, b] };
  }
}

const W = 384, GAP = 4, COLUMNS = 4, METAL = 16;
type Draw<T> = (ctx: CanvasRenderingContext2D, sign: T, width: number, height: number) => void;

function atlas<T>(labels: T[], draw: Draw<T>, w: number, h: number) {
  const sheet = document.createElement("canvas");
  sheet.width = COLUMNS * (w + 2 * GAP);
  sheet.height = Math.ceil(labels.length / COLUMNS) * (h + 2 * GAP) + METAL;
  const ctx = sheet.getContext("2d");
  if (!ctx) return;
  const faces = labels.map((_, i) => {
    const x = (i % COLUMNS) * (w + 2 * GAP) + GAP, y = Math.floor(i / COLUMNS) * (h + 2 * GAP) + GAP;
    return { u: x / sheet.width, v: 1 - (y + h) / sheet.height };
  });
  const paint = () => {
    // Reserve a strip of the same sheet for the metal posts and edges.
    ctx.fillStyle = "#687477";
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    labels.forEach((label, i) => {
      const x = (i % COLUMNS) * (w + 2 * GAP) + GAP, y = Math.floor(i / COLUMNS) * (h + 2 * GAP) + GAP;
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
      draw(ctx, label, w, h);
      ctx.restore();
    });
  };
  paint();
  const texture = new THREE.CanvasTexture(sheet);
  texture.anisotropy = 4;
  return {
    texture, faces, width: w / sheet.width, height: h / sheet.height, metal: (METAL / 2) / sheet.height,
    repaint() { paint(); texture.needsUpdate = true; },
  };
}

/** One mesh per atlas page, sharing each label across both faces and all its mounts. */
export function drawPlatformSigns<T extends PlatformMount>(signs: readonly T[], key: (sign: T) => string, draw: Draw<T>, ratioOf?: (sign: T) => number) {
  const group = new THREE.Group(), meshes: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  const painted: (() => void)[] = [];
  let disposed = false;
  function repaint() { if (!disposed) for (const paint of painted) paint(); }
  function dispose() {
    if (disposed) return;
    disposed = true;
    group.removeFromParent();
    for (const { geometry, material } of meshes) {
      geometry.dispose();
      material.map?.dispose();
      material.dispose();
    }
    group.clear();
    meshes.length = 0;
    painted.length = 0;
  }
  if (typeof document === "undefined" || !signs.length) return { group, dispose, repaint };

  type Page = { labels: T[]; mounts: { sign: T; slot: number }[]; ratio: number; w: number; h: number; slots: number };
  const pages: Page[] = [], current = new Map<number, Page>(), cells = new Map<string, { page: Page; slot: number }>();
  for (const sign of signs) {
    const label = key(sign);
    let cell = cells.get(label);
    if (!cell) {
      const ratio = ratioOf?.(sign) ?? WIDTH / HEIGHT;
      if (!Number.isFinite(ratio) || ratio <= 0) continue;
      let page = current.get(ratio);
      if (!page || page.labels.length === page.slots) {
        const h = Math.min(1024 - METAL - 2 * GAP, Math.max(1, Math.round(W / ratio)));
        const w = Math.min(W, Math.max(1, Math.round(h * ratio)));
        page = { labels: [], mounts: [], ratio, w, h, slots: COLUMNS * Math.floor((1024 - METAL) / (h + 2 * GAP)) };
        pages.push(page);
        current.set(ratio, page);
      }
      cell = { page, slot: page.labels.push(sign) - 1 };
      cells.set(label, cell);
    }
    cell.page.mounts.push({ sign, slot: cell.slot });
  }

  const unit = new THREE.BoxGeometry(), { position, normal, uv } = unit.attributes;
  for (const { labels, mounts, ratio, w, h } of pages) {
    const sheet = atlas(labels, draw, w, h);
    if (!sheet) continue;
    painted.push(sheet.repaint);
    const points: number[] = [], coords: number[] = [], indices: number[] = [];
    for (const { sign: { x, z, dx, dz, left, right, ceiling }, slot } of mounts) {
      const bottom = Math.max(left, right) + CLEAR, top = bottom + WIDTH / ratio, cell = sheet.faces[slot];
      if (ceiling && Math.min(...ceiling) <= top) continue;
      const box = (along: number, base: number, top: number, width: number, depth: number, board = false) => {
        const start = points.length / 3;
        for (let j = 0; j < position.count; j++) {
          const a = along + position.getX(j) * width, b = position.getZ(j) * depth;
          points.push(x + dx * a - dz * b, base + (0.5 + position.getY(j)) * (top - base), z + dz * a + dx * b);
          // BoxGeometry reverses the back's U axis so the name is legible from either side.
          if (board && normal.getZ(j)) coords.push(cell.u + uv.getX(j) * sheet.width, cell.v + uv.getY(j) * sheet.height);
          else coords.push(0.5, sheet.metal);
        }
        for (const index of unit.index!.array) indices.push(start + index);
      };
      box(-POST, ceiling ? top : left, ceiling?.[0] ?? bottom, POST_WIDTH, POST_WIDTH);
      box(POST, ceiling ? top : right, ceiling?.[1] ?? bottom, POST_WIDTH, POST_WIDTH);
      box(0, bottom, top, WIDTH, DEPTH, true);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(coords, 2));
    geometry.setIndex(indices);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: sheet.texture }));
    group.add(mesh);
    meshes.push(mesh);
  }
  unit.dispose();
  return { group, dispose, repaint };
}

export type NamedMount = PlatformMount & { name: string; detail?: NonNullable<Rails["platformNames"]>[number][3] };

function stationBoard({ name, detail }: NamedMount): StationBoard {
  const { system, ...label } = detail ?? {};
  return { ...label, name };
}

function drawName(ctx: CanvasRenderingContext2D, { name }: NamedMount, width: number, height: number) {
  ctx.fillStyle = "#292c30";
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const font = (px: number) => `600 ${px}px system-ui, sans-serif`;
  const size = height * 0.68, room = width - height * 0.7;
  ctx.font = font(size);
  const measured = ctx.measureText(name).width;
  if (measured > room) ctx.font = font(size * room / measured);
  ctx.fillStyle = "#fff";
  ctx.fillText(name, width / 2, height / 2);
}

/** Use a neutral nameplate unless the map identifies the platform's network. */
export function mappedPlatforms(data: Rails, fonts?: string, boards?: typeof import("./explore/signs/station-board.js"), footing?: Footing) {
  const signs: NamedMount[] = [];
  if (typeof document !== "undefined") {
    const seen = new Set<number>();
    for (const [index, , name, detail] of data.platformNames ?? []) {
      if (!Number.isInteger(index) || index < 0 || index >= data.platforms.length || seen.has(index) || !name.trim()) continue;
      seen.add(index);
      const [mount] = platformMounts(footing?.platform(index) ?? platformOf(data.platforms[index]), footing?.cuts ? footing.cut : undefined);
      if (mount) signs.push({ ...mount, name, detail: boards ? detail : undefined });
    }
  }
  return drawNames(signs, fonts, boards);
}

export function drawNames(signs: NamedMount[], fonts?: string, boards?: typeof import("./explore/signs/station-board.js")) {
  const result = drawPlatformSigns(
    signs,
    ({ name, detail }) => JSON.stringify([name, detail]),
    (ctx, sign, w, h) => sign.detail ? boards!.drawStationBoard(ctx, sign.detail.system, stationBoard(sign), w, h) : drawName(ctx, sign, w, h),
    (sign) => sign.detail ? boards!.stationBoardRatio(sign.detail.system, stationBoard(sign)) : WIDTH / HEIGHT,
  );
  if (fonts && boards) {
    const needed = new Map<string, ReturnType<typeof boards.stationBoardFonts>[number]>();
    for (const sign of signs) if (sign.detail)
      for (const font of boards.stationBoardFonts(sign.detail.system, stationBoard(sign))) needed.set(font.file, font);
    if (needed.size) void import("./explore/signs/fonts.js")
      .then(({ load }) => load([...needed.values()], { base: fonts }))
      .then(result.repaint)
      .catch((error) => console.warn("Platform sign fonts:", error));
  }
  return result;
}

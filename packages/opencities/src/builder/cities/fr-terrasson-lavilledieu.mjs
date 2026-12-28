import sharp from "sharp";
import { addFrance, franceGround, lambert93, LIDAR } from "../france.mjs";
import { inside, METERS, project } from "../geo.mjs";
import { getBytes } from "../net.mjs";
import { fitRoofs, linesOf, shapeOf } from "../prague.mjs";
import { around, EMPTY, lowered, roughness, treesIn } from "../scotland.mjs";

const WIDE = 2000, SERVICE = "https://data.geopf.fr/wms-r";
const LASER = { name: "IGN, LiDAR HD", license: "Licence Ouverte 2.0", url: "https://www.data.gouv.fr/datasets/mns-lidar-hd" };

/** What IGN knows about each square meter around a center, row by row from the northwest: the bare ground and the surface in decimeters above the sea, whether a plant stands there, and the color of the aerial photo. */
async function survey(center, half, say) {
  const n = half * 2, kx = METERS * Math.cos((center[0] * Math.PI) / 180), at = (r, c) => lambert93(center[0] + (half - r - 0.5) / METERS, center[1] + (c + 0.5 - half) / kx);
  // The survey's grid is turned a little against ours and hardly curved, so only its corners every 100 m are worked out in full.
  const STEP = 100, wide = Math.ceil(n / STEP) + 1, knots = Array.from({ length: wide * wide }, (_, k) => at(Math.floor(k / wide) * STEP, (k % wide) * STEP)), tiles = new Map();
  for (let j = 0; j + 1 < wide; j++) for (let i = 0; i + 1 < wide; i++) { const k = j * wide + i; for (const key of new Set([k, k + 1, k + wide, k + wide + 1].map((q) => knots[q].map((v) => Math.floor(v / WIDE)).join()))) (tiles.get(key) ?? tiles.set(key, []).get(key)).push(k); }
  say(`Reading ${tiles.size} squares of roofs, bare ground, plants and photos from France's laser scan...`);
  const ground = new Int16Array(n * n).fill(EMPTY), top = new Int16Array(n * n).fill(EMPTY), plant = new Uint8Array(n * n), photo = new Uint8Array(n * n * 3), queue = [...tiles];
  await Promise.all([0, 1, 2].map(async () => {
    for (let job; (job = queue.pop()); ) {
      const [key, blocks] = job, [x0, y0] = key.split(",").map((v) => v * WIDE), read = (LAYERS, FORMAT) => getBytes(`${SERVICE}?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS, STYLES: "", CRS: "EPSG:2154", BBOX: [x0, y0, x0 + WIDE, y0 + WIDE].join(","), WIDTH: WIDE, HEIGHT: WIDE, FORMAT })}`, { timeout: 90_000 });
      const levels = async (kind) => { const b = await read(`IGNF_LIDAR-HD_${kind}_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93`, "image/x-bil;bits=32"); if (b.length !== WIDE * WIDE * 4) throw new Error("France's heights came back in another form."); return new DataView(b.buffer, b.byteOffset, b.length); }, colors = async (layer, format) => sharp(await read(layer, format)).removeAlpha().toColourspace("srgb").raw().toBuffer();
      const [low, high, kinds, seen] = await Promise.all([levels("MNT"), levels("MNS"), colors("IGNF_LIDAR-HD_CLASS", "image/png"), colors("ORTHOIMAGERY.ORTHOPHOTOS", "image/jpeg")]);
      for (const k of blocks) {
        const [a, b, c, d] = [k, k + 1, k + wide, k + wide + 1].map((q) => knots[q]), first = Math.floor(k / wide) * STEP, left = (k % wide) * STEP;
        for (let j = first; j < Math.min(n, first + STEP); j++) for (let i = left; i < Math.min(n, left + STEP); i++) {
          const u = (i - left) / STEP, v = (j - first) / STEP, on = (m) => (a[m] * (1 - u) + b[m] * u) * (1 - v) + (c[m] * (1 - u) + d[m] * u) * v, x = Math.floor(on(0)) - x0, y = y0 + WIDE - 1 - Math.floor(on(1));
          if (x < 0 || y < 0 || x >= WIDE || y >= WIDE) continue;
          const from = y * WIDE + x, to = j * n + i, g = low.getFloat32(from * 4, true), t = high.getFloat32(from * 4, true), [red, green, blue] = kinds.subarray(from * 3, from * 3 + 3);
          if (g > -50 && g < 5000) ground[to] = Math.round(g * 10);
          if (t > -50 && t < 5000) top[to] = Math.round(t * 10);
          // The class map draws plants in green.
          plant[to] = green > red + 50 && green > blue + 50 ? 1 : 0;
          photo.set(seen.subarray(from * 3, from * 3 + 3), to * 3);
        }
      }
    }
  }));
  return { ground, top, plant, photo, n, half, center };
}
const kept = new Map(), once = (center, half, say) => { const key = `${center} ${half}`; if (!kept.has(key)) kept.set(key, survey(center, half, say)); return kept.get(key); };

/** The square meters of our grid inside an outline. */
function cellsIn(ring, { half, n }, on) {
  const xs = ring.map((q) => q[0] / 2 + half), ys = ring.map((q) => half - q[1] / 2), clamp = (v) => Math.max(0, Math.min(n - 1, Math.floor(v)));
  for (let r = clamp(Math.min(...ys)); r <= clamp(Math.max(...ys)); r++) for (let c = clamp(Math.min(...xs)); c <= clamp(Math.max(...xs)); c++) if (inside([(c + 0.5 - half) * 2, (half - r - 0.5) * 2], ring)) on(r * n + c);
}

const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1];
/** The slates of the Corrèze and the Dordogne, from new and dark to old and pale, and the town's faded clay tiles. */
const SLATES = ["#4a4f56", "#535860", "#5d6168", "#686b70", "#75777a"], TILES = ["#8f5f4b", "#a06c53", "#ae7a5e", "#b98a6d"], METAL = "#8d9094";
/** A roof's color, from what the tax office says it is made of and what the photo shows of its sunny half. */
function paintOf(cells, photo, known) {
  const seen = cells.map((k) => [photo[k * 3], photo[k * 3 + 1], photo[k * 3 + 2]]).filter(([r, g, b]) => !(g > r + 4 && g > b + 12)).sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]), lit = seen.slice(seen.length >> 1);
  if (lit.length < 5) return known === "canal" || known === "terracotta" ? TILES[1] : SLATES[1];
  const [r, g, b] = [0, 1, 2].map((k) => middle(lit.map((q) => q[k]))), light = (r + g + b) / 3, pick = (list, low, high) => list[Math.max(0, Math.min(list.length - 1, Math.floor(((light - low) / (high - low)) * list.length)))];
  if (r > b * 1.17 && r > g * 1.05) return pick(TILES, 90, 190);
  return known === "zinc" && light > 150 ? METAL : pick(SLATES, 70, 200);
}

/** The low tiled roofs of the newer houses rise about a meter, which `shapeOf` takes for a flat one. Where most of a roof slopes, it is read again with its heights stretched. */
function gentleRoof(ring, cells, up, { n, half }) {
  const mine = new Set(cells), core = cells.filter((k) => up[k] >= 20 && [1, -1, n, -n].every((s) => mine.has(k + s) && up[k + s] >= 20)), STRETCH = 2.5;
  if (core.length < 15) return null;
  const sloped = core.filter((k) => { const by = Math.hypot(up[k + 1] - up[k - 1], up[k + n] - up[k - n]) / 2; return by > 1.5 && by < 15; }).length;
  if (sloped < core.length * 0.6) return null;
  const roof = shapeOf(ring.slice(0, -1), core.map((k) => [((k % n) + 0.5 - half) * 2, (half - Math.floor(k / n) - 0.5) * 2, up[k] * STRETCH])), rise = roof.rise / STRETCH, top = (roof.eaves + roof.rise) / STRETCH;
  return rise > 0.6 && !roof.raised ? { eaves: top - rise, rise, shape: roof.kind, across: roof.across } : null;
}

/** Every roof's gutter, ridge and shape from the laser scan, on walls of what the national map says. Heights count from the average ground under the whole house, as the viewer's do, because the houses here stand on a steep slope. */
async function roofs(buildings, box, { center, drawn = [], say = () => {} } = {}) {
  const { half } = around(box), all = await once(center, half, say), { ground, top, plant, photo, n } = all, { to } = project(center), up = new Int16Array(n * n).fill(EMPTY), known = new Map(), said = new Set(buildings.filter((b) => b.tags?.height));
  await addFrance(buildings, center, box);
  for (let k = 0; k < up.length; k++) if (ground[k] !== EMPTY && top[k] !== EMPTY) up[k] = Math.max(0, top[k] - ground[k]);
  for (const b of buildings) {
    known.set(b, { ...b.official });
    for (const line of linesOf(b, "outer")) {
      const ring = line.filter(Boolean).map(to), cells = [];
      if (ring.length < 4) continue;
      cellsIn(ring, all, (k) => { if (up[k] !== EMPTY) cells.push(k); });
      // Under a wood the scan met leaves on the whole roof, which are far more uneven than slates.
      const high = cells.filter((k) => up[k] >= 20 && !plant[k]);
      if (high.length && middle(high.map((k) => roughness(top, n, k))) > 5) { for (const k of cells) up[k] = EMPTY; continue; }
      const foot = cells.reduce((s, k) => s + ground[k], 0) / (cells.length || 1);
      // Open ground inside an outline, such as a yard, stays open. Where a tree leans over a house, the scan saw leaves and not the roof.
      for (const k of cells) if (plant[k]) up[k] = EMPTY; else if (up[k] >= 20) up[k] = Math.max(0, Math.round(top[k] - foot));
    }
  }
  const fitted = lowered(buildings, fitRoofs(buildings, { up, n, half, center, drawn, say, paint: () => "", whose: "laser scan", stepped: true }));
  let measured = 0, gentle = 0;
  for (const b of buildings) {
    const was = known.get(b), ring = linesOf(b, "outer")[0]?.filter(Boolean).map(to);
    if (!ring) continue;
    const cells = [];
    cellsIn(ring, all, (k) => cells.push(k));
    if (!b.official?.rise && b.tags?.height && !said.has(b)) { const roof = gentleRoof(ring, cells, up, all); if (roof) { gentle++; b.official = { ...b.official, ...roof, church: false, lowered: true }; delete b.tags.height; } }
    const o = b.official;
    if (o?.rise) { measured++; o.color = paintOf(cells, photo, was.roof ?? was.likely); if (WALLS[was.wall]) o.walls = WALLS[was.wall]; }
    // The scan saw a level roof, so the typical slope that goes with its material is left out.
    else if (o && b.tags?.height) { measured++; b.official = { ...o, roof: "flat", likely: null }; }
  }
  say(`The laser scan measured ${measured} of ${buildings.length} mapped buildings, ${gentle} of them with a gentle slope.`);
  return fitted;
}
/** Bare ground at 1 m around a spot, for the walls and terraces: meters above the sea, by meters east and north of the spot. */
async function fine(center, half) {
  const wide = Math.ceil(half), { ground, n } = await once(center, wide, () => {});
  return (x, y) => { const c = Math.floor(x + wide), r = Math.floor(wide - y), v = c < 0 || r < 0 || c >= n || r >= n ? EMPTY : ground[r * n + c]; return v === EMPTY ? undefined : v / 10; };
}
const WALLS = { brick: "#a2684f", wood: "#8a7458" };

export default {
  // Terrasson-Lavilledieu. The old town climbs a steep hillside over the Vézère, and the laser scan has its bare ground, its roofs and its trees. A height every 16 m keeps the quays above the river, and wide water is leveled.
  box: [45.09, 1.245, 45.167, 1.355], ground: franceGround, groundSource: LIDAR, whole: true, calm: true, step: 16, roofs,
  // The quays, the rock under the old town, its ramparts and the terraces of the gardens.
  finer: { spots: [[45.1273, 1.3048, 300], [45.1248, 1.3022, 210], [45.1279, 1.3124, 75]], read: fine },
  source: { ...LASER, used: "Heights, shapes and colors of roofs" },
  trees: { source: { ...LASER, used: "Positions and heights of trees" }, every: true, async read(box, say = () => {}) {
    const { center, half } = around(box), { ground, top, plant, n } = await once(center, half, say), up = new Int16Array(n * n).fill(EMPTY);
    for (let k = 0; k < up.length; k++) if (ground[k] !== EMPTY && top[k] !== EMPTY) up[k] = plant[k] ? Math.max(0, top[k] - ground[k]) : 0;
    return treesIn({ up, n, half }, center, { most: 60000, rough: 0 });
  } },
};

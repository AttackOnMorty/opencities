// Draws Kaalawai Place in Honolulu: the lane down to the shore, 27 houses, their walls, hedges, lawns and pools, and plants its trees.
//   node site/scripts/art/kaalawai.mjs places/us/honolulu
// Run it again after `npm run new`, `npm run measure` or another change of the ground.
// Everything in kaalawai.json is measured in the 2020 laser scan of the US Geological Survey (HI_NOAAMauiOahu_2_B20), about 25 points to a square meter: roofs, the lane, hedges, trees, and lawns and pools from how strongly they reflect. The ids are OpenStreetMap's.
// Colors, doors, windows and the kinds of plants are typical ones. No open photo of the lane was found.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { PALM, SPREADING, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";
import { islandHouse, LOOK, topAt } from "./island-houses.mjs";
import { london, side } from "./london-kit.mjs";

const { PI, abs, cos, hypot, min, round, sin } = Math, D = JSON.parse(readFileSync(new URL("kaalawai.json", import.meta.url), "utf8")), folder = process.argv[2];
const json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), center = json("place.json").center, hills = json("scene.json").hills, p = project(center), A = (D.turn * PI) / 180;
const spot = (u, v) => ({ lat: D.at[0] + (u * sin(A) + v * cos(A)) / 111320, lon: D.at[1] + (u * cos(A) - v * sin(A)) / (111320 * cos((D.at[0] * PI) / 180)) }), half = (u, v) => p.exact(spot(u, v));
const viewed = groundOf(hills), ground = (u, v) => { const [x, y] = half(u, v); return viewed(x / 2, -y / 2); }, zero = groundFrom(hills)(half(0, 0));
const LAWN = "lawn #6f8a49", SOIL = "dull #6a6049", PAVED = "concrete #b4ada0", ASPHALT = "dull #56575a", WATER = "paint #4f9fb0", GREEN = ["planting #5b7541", "planting #6a8147", "planting #506c40"];

/** A flat piece laid on the ground. Triangles are split until they follow it. */
function lay({ s }, m, ring, lift, step) {
  const list = ShapeUtils.triangulateShape(ring.map((q) => new Vector2(...q)), []).map((t) => t.map((i) => ring[i]));
  while (list.length) {
    const t = list.pop(), long = [0, 1, 2].map((i) => hypot(t[i][0] - t[(i + 1) % 3][0], t[i][1] - t[(i + 1) % 3][1])), i = long.indexOf(Math.max(...long));
    if (long[i] > step) { const [a, b, c] = [t[i], t[(i + 1) % 3], t[(i + 2) % 3]], h = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; list.push([a, h, c], [h, b, c]); continue; }
    const turn = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]);
    if (abs(turn) > 1e-5) s.tri(m, ...(turn > 0 ? t : [t[0], t[2], t[1]]).map(([u, v]) => [u, ground(u, v) + lift, -v]));
  }
}
const box = ([w, e, s, n]) => [[w, s], [e, s], [e, n], [w, n]];

/** Hedges and bushes, as one leafy surface over the squares where the scan saw plants. */
function hedges({ s }, simple) {
  const { west, north, rows } = D.hedge, high = (r, c) => { const v = rows[r]?.charCodeAt(c) - 48; return v > 0 ? min(3.4, v / 5) : 0; }, n = rows[0].length;
  // A corner is as high as the plants around it, and a little uneven.
  const roll = (r, c) => abs(sin(r * 127.1 + c * 311.7) * 43758.5453) % 1, corner = (r, c) => { const l = [high(r - 1, c - 1), high(r - 1, c), high(r, c - 1), high(r, c)].filter(Boolean), u = west + c + (roll(r, c) - 0.5) * 0.5, v = north - r + (roll(c, r) - 0.5) * 0.5; return [u, v, l.length ? (l.reduce((a, b) => a + b) / l.length) * ([1, 0.45, 0.6, 0.72, 1][l.length]) + (roll(r + 9, c) - 0.5) * 0.35 : 0]; };
  for (let r = 0; r < rows.length; r++) for (let c = 0; c < n; c++) {
    if (!high(r, c)) continue;
    const m = simple ? GREEN[0] : GREEN[(((r >> 2) * 7 + (c >> 2) * 13) % 3)], q = [corner(r + 1, c), corner(r + 1, c + 1), corner(r, c + 1), corner(r, c)], at = ([u, v, h]) => [u, ground(u, v) + h, -v], mid = q.reduce((a, b) => a.map((v, i) => v + b[i] / 4), [0, 0, 0]);
    mid[2] += (roll(r, c + 5) - 0.3) * 0.4;
    if (simple) { s.quad(m, ...q.map(at)); } else q.forEach((a, i) => s.tri(m, at(a), at(q[(i + 1) % 4]), at(mid)));
    [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([dr, dc], i) => { if (high(r + dr, c + dc)) return; const a = q[i], b = q[(i + 1) % 4], low = ([u, v]) => [u, ground(u, v) - 0.1, -v]; s.quad(m, low(a), low(b), at(b), at(a)); });
  }
}

function draw(simple) {
  const d = london(), { k, s } = d, step = simple ? 12 : 5, lift = simple ? 0.3 : 0.14;
  // The pieces meet without overlapping, so none shows through another.
  lay(d, ASPHALT, D.lane, lift, step);
  for (const [m, list] of [[PAVED, D.paved], [SOIL, D.soil], [LAWN, D.lawn]]) for (const r of list) lay(d, m, r, lift, step);
  for (const [w, e, so, n] of D.pools) {
    const y = Math.max(...box([w, e, so, n]).map((q) => ground(...q))) + 0.1, ring = (o, h) => box([w - o, e + o, so - o, n + o]).map(([u, v]) => [u, h, -v]);
    s.skin("stone #c9c2b4", [ring(0.45, y - 1.2), ring(0.45, y)], { cap: false }); const a = ring(0.45, y), b = ring(0, y), c = ring(0, y - 0.1);
    a.forEach((q, i) => { const j = (i + 1) % 4; s.quad("stone #c9c2b4", q, a[j], b[j], b[i]); s.quad("stone #c9c2b4", b[i], b[j], c[j], c[i]); }); s.quad(WATER, ...c);
  }
  for (const [id, h] of Object.entries(D.houses)) {
    const [, w, e, so, n] = h.parts[0], c = [(w + e) / 2, (so + n) / 2], up = ground(...c) - h.ground, seed = Number(id.slice(-5)), at = c[0] < 0 ? 1 : -1;
    islandHouse(d, h, seed, { lift: up, simple, facing: at });
    if (simple) continue;
    for (const [house, a, b, y0, y1] of D.panels) if (house === id) for (let u = a; u + 1 < b; u += 1.08) for (let v = y0; v + 1.6 < y1; v += 1.72) { const q = ([x, y], o) => [x, topAt(h.parts, x, y) + up + o, -y], r = box([u, u + 1.02, v, v + 1.66]); s.quad("metal #20262f", ...r.map((x) => q(x, 0.14))); r.forEach((x, i) => { const z = r[(i + 1) % 4]; s.quad("metal #8d9092", q(x, 0.02), q(z, 0.02), q(z, 0.14), q(x, 0.14)); }); }
  }
  // Walls step down the slope, a few meters at a time.
  D.walls.forEach(([a, b, c, e, tall], i) => { const f = side([a, b], [c, e]), n = Math.max(1, round(f.long / 4)), m = i % 3 ? "stone #cbc2b0" : LOOK.rock; for (let j = 0; j < n; j++) { const u0 = (f.long * j) / n, u1 = (f.long * (j + 1)) / n, y = Math.max(ground(...f.plan(u0)), ground(...f.plan(u1))); k.block(m, f, u0, u1, y - 1.2, y + tall, -0.12, 0.12); if (!simple) k.block("stone #d9d2c3", f, u0, u1, y + tall, y + tall + 0.07, -0.17, 0.17); } });
  hedges(d, simple);
  d.lower(zero); d.turn(D.turn);
  return d.save();
}

/** Plants the trees of the scan. Any that an earlier run or the first map put on this block goes first. */
function plant() {
  const file = join(folder, "trees.bin"), b = readFileSync(file), all = Array.from({ length: b.length / 6 }, (_, i) => [0, 2, 4].map((o) => b.readInt16LE(i * 6 + o))), edge = D.edge.map((q) => half(...q));
  const within = ([x, y]) => { let on = false; edge.forEach(([a, c], i) => { const [e, f] = edge[(i + 1) % edge.length]; if (c > y !== f > y && x < ((e - a) * (y - c)) / (f - c) + a) on = !on; }); return on; };
  const kept = all.filter((t) => !within(t)), own = D.trees.map(([u, v, tall, wide]) => [...half(u, v).map(round), withShape(round(tall * 10), wide < 2.7 || tall / wide > 3.2 ? PALM : wide > 4.5 ? SPREADING : 0)]), far = ([x, y]) => hypot(x, y);
  const out = [...kept, ...own].sort((q, r) => far(q) - far(r)), to = Buffer.alloc(out.length * 6);
  out.forEach((t, i) => t.forEach((v, j) => to.writeInt16LE(v, i * 6 + j * 2)));
  writeFileSync(file, to);
  console.log(`${own.length} trees planted, ${all.length - kept.length} taken out.`);
}

if (folder) {
  const dir = mkdtempSync(join(tmpdir(), "kaalawai-")), [full, plain] = ["full.glb", "plain.glb"].map((f) => join(dir, f)), [building, ...replaces] = Object.keys(D.houses);
  writeFileSync(full, draw(false)); writeFileSync(plain, draw(true));
  await addLandmark(folder, full, {
    id: "kaalawai-place", name: "Kaalawai Place", building, replaces, houses: true, open: true, plain, at: D.at, by: "andyszy", source: "https://www.usgs.gov/3d-elevation-program", license: "ODbL-1.0", credit: "US Geological Survey 3DEP",
    notes: "Roofs, the lane, hedges, walls, lawns and pools are measured in the 2020 USGS laser scan, on OpenStreetMap's houses. Colors, doors, windows and the kinds of plants are typical ones, because no open photo of the lane was found.",
  }, console.log);
  rmSync(dir, { recursive: true });
  plant();
}

// The grounds of the Bern Switzerland Temple: the granite terrace with its curved white walls and benches, flower beds in rings of color, the half-round garden, mown lawns, walks, hedges, the rock garden and the parking.
// Walks, beds, walls, hedges, benches and parking spaces have their outlines from OpenStreetMap, in bern-temple-grounds.json. The land is swissALTI3D (Bundesamt für Landestopografie swisstopo).
// Planting, lamps, tubs and the paving follow photos on Wikimedia Commons, listed in SOURCES.md, and SWISSIMAGE of 2024. Which flower stands where, and which parking spaces are taken, is typical and not recorded.
//   node site/scripts/art/bern-temple-grounds.mjs OUT.glb
import { readFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { back, DEG, DROP, FLOOR, L, paving, PLACE, SPOT } from "./bern-temple-plan.mjs";
import { gon, inside, roll, smooth } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { abs, atan2, ceil, cos, floor, hypot, max, min, PI, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/bern-temple-grounds.mjs OUT.glb");
const plan = JSON.parse(readFileSync(new URL("./bern-temple-grounds.json", import.meta.url), "utf8")), PAVED = paving(), k = grounds(PLACE, SPOT, { land: (z) => z + 0.15 }), g = k.ground;
const LAWN = "lawn #557b38", LAWN2 = "lawn #628a42", DRIVE = "concrete #bcb8ae", GRANITE = "stone #a5a9ab", GRANITE2 = "stone #9a9ea1", LINE = "stone #7f8386", TREAD = "stone #8f9294", WHITE = "paint #f3f2ee", CAP = "paint #fbfaf7", STEEL = "metal #c1c5c7", SOIL = "dull #4a382b", BOX = "planting #4b6a35", BEECH = "planting #56703a", DARK = "metal #4a4744", CURB = "stone #b5b0a5";
const YELLOW = "planting #f3b81f", LEMON = "planting #f6da4b", RED = "planting #cf2f2b", FIRE = "planting #e2532a", CREAM = "planting #f6f1e2", VIOLET = "planting #6a4bb0", PLUM = "planting #8f5aa8", LEAF = "planting #4d7a34", SILVER = "planting #b9c4bb";
const locals = (ring) => ring.map((p) => back(...p)), mid = (r) => [0, 1].map((i) => r.reduce((t, p) => t + p[i], 0) / r.length), ccw = (r) => (r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) < 0 ? [...r].reverse() : r);
/** The part of an outline on one side of a line: a*x + b*y >= c. */
const cut = (ring, a, b, c) => { const o = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], s = a * p[0] + b * p[1] - c, t = a * q[0] + b * q[1] - c; if (s >= 0) o.push(p); if ((s >= 0) !== (t >= 0)) o.push([p[0] + ((q[0] - p[0]) * s) / (s - t), p[1] + ((q[1] - p[1]) * s) / (s - t)]); }); return o; };
/** A lawn in mown stripes that run toward the temple. */
function lawn(ring, h = 0.05, wide = 2.6) {
  const r = locals(ring), parts = ShapeUtils.triangulateShape(r.map((p) => new Vector2(...p)), []).map((q) => ccw(q.map((i) => r[i])));
  for (const c of parts) { const lo = min(...c.map((p) => p[0])), hi = max(...c.map((p) => p[0])); for (let i = floor(lo / wide); i * wide < hi; i++) { const s = cut(cut(c, 1, 0, i * wide), -1, 0, -(i + 1) * wide); if (s.length > 2) k.area(i & 1 ? LAWN : LAWN2, s.map((p) => L(...p)), h, { cell: 16 }); } }
}

// ---- Lawns ----
for (const [id, r] of Object.entries(plan.lawns)) lawn(r, 0.05, id === "w1157268527" ? 2.6 : 3);
lawn([[-12.2, 48.6], [-3, 50.8], [43, 49.2], [43.8, 30.6], [51.5, 29.5], [51.5, 9], [44.5, 9.5], [43, -8], [53, -11], [53.5, -16.5], [67, -17], [66, -26], [60, -32], [50, -39.5], [40, -43.6], [25.5, -45.6], [20.5, -40.6], [15.5, -36.9], [12.2, -36.2], [12.6, -25.6], [16.4, 24.2], [-11.4, 26.4]]);
lawn([[-24.4, -48], [-14, -43.1], [-6.7, -41.6], [-6.4, -37.2], [-15.8, -36.4], [-21, -37.6], [-26, -43]]); lawn([[1.5, -41.8], [6.6, -42.2], [20.4, -45.2], [20.6, -42.6], [16, -38.8], [10.4, -37.6], [1.7, -38]]);

// ---- Walks and the drive ----
const WIDE = { w44773624: 4.7, w44773626: 2.6, w44773628: 3.1, w44773629: 2.9, w44773639: 2.2, w1157268523: 2.3, w1157276536: 1.6, w1157276537: 1.8, w1157276538: 1.6, w1157276539: 1.4, w1157276542: 1.4, w1157476062: 1.5 };
for (const [id, w] of Object.entries(WIDE)) k.walk(plan.walks[id].length > 4 ? smooth(plan.walks[id], 1.8) : plan.walks[id], w, { m: DRIVE, h: 0.1 + (id === "w44773624" ? 0.012 : id === "w44773628" ? 0.006 : 0), every: 0 });
k.area(DRIVE, [[-5.4, -41], [0.9, -41.4], [1.3, -44], [-5.6, -43.6]], 0.106, { cell: 16 });
for (const s of [-1, 1]) { const line = smooth(plan.walks.w44773624, 1.8).filter(([, y]) => y < -39), [l, r] = k.ribbon(line, 4.9); k.curb(s < 0 ? l : r, { m: CURB, h: 0.13, thick: 0.14 }); }

// ---- The terrace: granite slabs, five steps to the doors and four down to the drive ----
const flat = (h) => () => PAVED + h, put = (list) => list.map((p) => L(...p));
const ARC = [...locals(plan.walks.w1157369253).filter(([u]) => u < -4), ...locals(plan.walks.w1157369254).filter(([u]) => u > 3).reverse()], RIM = ARC.map(([u, v]) => { const f = 1 + 0.75 / hypot(u, v + 36); return [u * f, -36 + (v + 36) * f]; });
{
  const floorOfIt = [[-13, -36.9], [13, -36.9], [13, -35.2], ...RIM.slice().reverse(), [-13, -35.2]].map((p) => L(...p));
  k.area(GRANITE, ccw(floorOfIt), 0, { level: flat(0), cell: 16 }); k.prism(GRANITE2, ccw(put([[-13, -36.9], [13, -36.9], [13, -35.2], [-13, -35.2]])), PAVED - 1.4, PAVED - 0.02, { cap: false }); k.prism(GRANITE2, ccw(floorOfIt), PAVED - 0.8, PAVED - 0.01, { cap: false });
  // Joints: rows across, columns that spread from the doors, and two curves.
  const strip = (a, b, w = 0.028) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w], f = ([u, v], s) => [...L(u + n[0] * s, v + n[1] * s), PAVED + 0.012]; k.quad(LINE, f(a, -1), f(b, -1), f(b, 1), f(a, 1)); }, reach = (v) => { let best = 13; for (let i = 0; i + 1 < RIM.length; i++) { const [a, b] = [RIM[i], RIM[i + 1]]; if ((a[1] - v) * (b[1] - v) <= 0 && a[1] !== b[1] && a[0] > 0) best = abs(a[0] + ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1])); } return best; };
  for (let v = -36.1; v < -29.5; v += 0.82) { const u = min(12.9, reach(v)) - 0.1; strip([-u, v], [u, v], 0.018); } for (let i = -7; i <= 7; i++) { const a = [i * 0.8, -29.5], b = [i * 1.75, -36.85]; strip(a, b, 0.018); }
  for (const r of [7.2, 10.4]) for (let i = 0; i < 22; i++) { const [p, q] = [i, i + 1].map((j) => { const a = PI * (0.03 + (0.94 * j) / 22); return [r * cos(a), -36.6 + r * 0.92 * sin(a)]; }); if (abs(p[0]) > 3.9 || p[1] < -29.6) strip(p, q, 0.018); }
  k.prism("paint #eceae4", ccw(put([[0, -33.35], [0.72, -32.6], [0, -31.85], [-0.72, -32.6]])), PAVED - 0.05, PAVED + 0.02);
  // Up to the doors.
  const step = (u, v0, v1, top, m = TREAD) => { k.prism(m, ccw(put([[-u, v0], [u, v0], [u, v1], [-u, v1]])), PAVED - 1.2, PAVED + top); k.prism("stone #a9acad", ccw(put([[-u - 0.01, v0 - 0.03], [u + 0.01, v0 - 0.03], [u + 0.01, v0 + 0.3], [-u - 0.01, v0 + 0.3]])), PAVED + top - 0.035, PAVED + top + 0.004, { base: true }); };
  for (let i = 0; i < 4; i++) step(3.02, -29.42 + i * 0.35, -27.6, ((i + 1) * FLOOR) / 4); k.prism(TREAD, ccw(put([[-3.9, -28.1], [3.9, -28.1], [3.9, -24.32], [-3.9, -24.32]].map(([u, v]) => [u * (v > -27 ? 1 : 0.775), v]))), PAVED - 1, PAVED + FLOOR + 0.003); k.prism(TREAD, ccw(put([[-4.4, -26.6], [4.4, -26.6], [4.4, -24.32], [-4.4, -24.32]])), PAVED - 1, PAVED + FLOOR);
  // Down to the drive, between two sloping white cheeks.
  for (let i = 0; i < 4; i++) { const v = -37 - i * 0.92; k.prism(TREAD, ccw(put([[-3.75, v - 0.98], [3.7, v - 0.98], [3.7, v], [-3.75, v]])), PAVED - 1.6, PAVED - ((i + 1) * DROP) / 4 + 0.02); }
  for (const s of [-1, 1]) { const u0 = s * 3.72, u1 = s * 4.2, a = [[-37.5, 0.62], [-38.6, 0.55], [-40.75, -0.02]], p = (u, v, z) => [...L(u, v), PAVED + z]; for (let i = 0; i < 2; i++) { const [[v0, z0], [v1, z1]] = [a[i], a[i + 1]]; for (const u of [u0, u1]) { const q = [p(u, v0, -1.6), p(u, v1, -1.6), p(u, v1, z1), p(u, v0, z0)]; k.quad(WHITE, ...q); k.quad(WHITE, ...q.slice().reverse()); } const t = [p(u0 - s * 0.04, v0, z0 + 0.03), p(u1 + s * 0.04, v0, z0 + 0.03), p(u1 + s * 0.04, v1, z1 + 0.03), p(u0 - s * 0.04, v1, z1 + 0.03)]; k.quad(CAP, ...t); k.quad(CAP, ...t.slice().reverse()); }
    for (const [v, z] of [a[0], a[2]]) { const q = [p(u0, v, -1.6), p(u1, v, -1.6), p(u1, v, z + 0.03), p(u0, v, z + 0.03)]; k.quad(WHITE, ...q); k.quad(WHITE, ...q.slice().reverse()); } }
  // Rails of steel tube.
  const rail = (u, list) => { const p = ([v, z]) => [...L(u, v), PAVED + z]; for (let i = 0; i + 1 < list.length; i++) k.bar(STEEL, p(list[i]), p(list[i + 1]), 0.045); };
  for (const u of [-1.95, 1.95]) rail(u, [[-29.62, 0], [-29.62, 0.82], [-29.4, 0.98], [-28.15, FLOOR + 0.9], [-28.02, FLOOR + 0.8], [-28.02, FLOOR]]); for (const u of [-1.6, 1.6]) rail(u, [[-41, -DROP], [-41, -DROP + 0.82], [-40.8, -DROP + 0.95], [-37.1, 0.95], [-36.9, 0.82], [-36.9, 0]]);
}
// ---- The two ramps behind the walls ----
for (const id of ["w1157369253", "w1157369254"]) {
  const line = locals(plan.walks[id]).slice(0, -1), far = line.map((p, i) => line.slice(0, i).reduce((t, q, j) => t + hypot(line[j + 1][0] - q[0], line[j + 1][1] - q[1]), 0)), all = far.at(-1), up = (i) => PAVED + 0.02 + FLOOR * min(1, max(0, far[i] - 1.6) / (all - 2.4)); const [l, r] = k.ribbon(line, 1.5);
  for (let i = 0; i + 1 < line.length; i++) { const a = [...L(...l[i]), up(i)], b = [...L(...l[i + 1]), up(i + 1)], c = [...L(...r[i + 1]), up(i + 1)], d = [...L(...r[i]), up(i)]; k.quad(GRANITE2, d, c, b, a); }
  const s = Math.sign(line[3][0]), side = s < 0 ? l : r; for (const e of [side]) for (let i = 0; i + 1 < e.length; i++) { const q = [[...L(...e[i]), PAVED - 0.5], [...L(...e[i + 1]), PAVED - 0.5], [...L(...e[i + 1]), up(i + 1)], [...L(...e[i]), up(i)]]; k.quad(GRANITE2, ...q); k.quad(GRANITE2, ...q.reverse()); }
}

// ---- The curved white walls, lower toward their ends, with stone benches before them ----
for (const id of ["w1157369249", "w1157369250"]) {
  const r = locals(plan.walls[id]), s = Math.sign(r[0][0]), bands = [[2.9, 7.0, 1.12], [7.0, 9.6, 0.8], [9.6, 12, 0.46]];
  for (const [a, b, h] of bands) { const part = ccw(cut(cut(r, s, 0, a), -s, 0, -b)); if (part.length < 3) continue; const grow = k.inset(part, -0.035); k.prism(WHITE, part.map((p) => L(...p)), PAVED - 0.3, PAVED + h - 0.05); k.prism(CAP, grow.map((p) => L(...p)), PAVED + h - 0.05, PAVED + h, { base: true }); }
  // Joints between the slabs, on the side of the terrace.
  for (const [u, v] of r.slice(14, 23)) { const h = abs(u) < 7 ? 1.05 : abs(u) < 9.6 ? 0.73 : 0.4, n = [-u, -36 - v], l = hypot(...n), p = (q, z) => [...L(u + (n[0] / l) * 0.012 - (n[1] / l) * q, v + (n[1] / l) * 0.012 + (n[0] / l) * q), PAVED + z], a = [p(-0.009, 0), p(0.009, 0), p(0.009, h), p(-0.009, h)]; k.quad("paint #bdbbb4", ...a); k.quad("paint #bdbbb4", ...a.slice().reverse()); }
  const inner = r.slice(13, 24), on = (u) => { for (let i = 0; i + 1 < inner.length; i++) { const [a, b] = [inner[i], inner[i + 1]]; if ((abs(a[0]) - u) * (abs(b[0]) - u) <= 0) return a[1] + ((b[1] - a[1]) * (u - abs(a[0]))) / (abs(b[0]) - abs(a[0]) || 1); } return inner.at(-1)[1]; };
  for (const [a, b] of [[4.2, 6.5], [6.95, 8.95]]) { const n = 6, line = Array.from({ length: n + 1 }, (_, i) => { const u = a + ((b - a) * i) / n; return [u, on(u)]; }), off = (p, i, d) => { const q = line[min(n, i + 1)], o = line[max(0, i - 1)], t = [q[0] - o[0], q[1] - o[1]], l = hypot(...t); return [s * (p[0] + (t[1] / l) * d), p[1] - (t[0] / l) * d]; }, ring = ccw([...line.map((p, i) => off(p, i, 0.12)), ...line.map((p, i) => off(p, i, 0.68)).reverse()]); k.prism(WHITE, ring.map((p) => L(...p)), PAVED - 0.1, PAVED + 0.43); k.prism(CAP, k.inset(ring, -0.03).map((p) => L(...p)), PAVED + 0.43, PAVED + 0.48, { base: true }); }
}

// ---- Plants ----
/** A tall canna: broad leaves around a stalk, with a red bloom. */
function canna(x, y, z, high = 1.25, bloom = RED) { const t = roll(x * 3 + y) * TAU; for (let i = 0; i < 6; i++) { const a = t + i * 2.4, h = high * (0.18 + 0.11 * i), d = [cos(a), sin(a)], p = (r, w, up) => [x + d[0] * r - d[1] * w, y + d[1] * r + d[0] * w, z + up], m = i % 3 ? LEAF : "planting #5f8a3c", A = p(0, 0, h), B = p(0.17, 0.085, h + 0.16), C2 = p(0.17, -0.085, h + 0.16), D = p(0.36, 0, h + 0.2); for (const q of [[A, B, D], [A, D, C2]]) { k.tri(m, ...q); k.tri(m, ...q.slice().reverse()); } } k.bar(LEAF, [x, y, z], [x, y, z + high * 0.85], 0.03); k.skin(bloom, [[gon(x, y, 0.05, 5), z + high * 0.8], [gon(x, y, 0.11, 5, 20), z + high * 0.9], [gon(x, y, 0.08, 5, 50), z + high], [gon(x, y, 0.01, 5), z + high * 1.08]]); }
/** Low rosettes of silver leaves. */
const silver = (x, y, z, r = 0.2) => { for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + x, p = (q, w, h) => [x + cos(a) * q - sin(a) * w, y + sin(a) * q + cos(a) * w, z + h], t = [p(0, 0, 0.1), p(r, 0.05, 0.3), p(r, -0.05, 0.3)]; k.tri(SILVER, ...t); k.tri(SILVER, ...t.slice().reverse()); } };
/** Flowers in a bed. `color(x, y)` picks each one. */
function sow(ring, color, { step = 0.36, high = 0.3, level = (x, y) => g(x, y) + 0.1, edge = 0.12 } = {}) {
  k.area(SOIL, ring, 0, { level, cell: 16 }); const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); let i = 0;
  for (let x = min(...xs) + step / 2; x < max(...xs); x += step) for (let y = min(...ys) + (i++ % 2 ? step : step / 2); y < max(...ys); y += step) {
    const q = [x + (roll(x * 7 + y) - 0.5) * 0.16, y + (roll(y * 5 + x) - 0.5) * 0.16]; if (!inside(q, ring)) continue; const v = min(...ring.map((a, j) => { const b = ring[(j + 1) % ring.length], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, t = max(0, min(1, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / l / l)); return hypot(a[0] + (b[0] - a[0]) * t - q[0], a[1] + (b[1] - a[1]) * t - q[1]); })); if (v < edge) continue;
    const c = color(...q, v); if (!c) continue; const z = level(...q), h = high * (0.8 + 0.45 * roll(x * 3 + y * 11)), r = step * 0.56, turn = roll(x + y) * 90; k.skin(LEAF, [[gon(...q, r * 0.75, 5, turn), z], [gon(...q, r, 5, turn), z + h * 0.6]], { cap: false }); k.skin(c, [[gon(...q, r, 5, turn), z + h * 0.58], [gon(...q, r * 0.86, 5, turn), z + h], [gon(...q, r * 0.2, 5, turn), z + h * 1.12]]);
  }
}
/** A clipped mass of leaves over an outline. */
function mass(ring0, high, m, level = g) { const ring = ccw(ring0), long = []; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / 1.1)); for (let j = 0; j < n; j++) long.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); }); const e = (p, s) => high * (0.96 + 0.08 * roll(p[0] * 5 + p[1] * 9 + s)); long.forEach((a, i) => { const b = long[(i + 1) % long.length], q = [[...a, level(...a) - 0.1], [...b, level(...b) - 0.1], [...b, level(...b) + e(b, 0)], [...a, level(...a) + e(a, 0)]]; k.quad(m, ...q); }); k.area(m, ring, high * 0.985, { level, cell: 4 }); }

// The six round beds: a yellow rim, fire red inside, cannas in the middle.
for (const id of ["w1157369262", "w1157369263", "w1157369264", "w1157369266", "w1157369267", "w1157369268"]) {
  const [x, y] = mid(plan.beds[id]), ring = gon(x, y, 1.5, 22), dome = (a, b) => g(a, b) + 0.1 + 0.3 * max(0, 1 - (hypot(a - x, b - y) / 1.5) ** 2); sow(ring, (a, b, v) => (v < 0.62 ? YELLOW : v < 1.15 ? FIRE : RED), { step: 0.31, high: 0.26, level: dome, edge: 0.1 });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + x, q = [x + 0.24 * cos(a), y + 0.24 * sin(a)]; canna(...q, dome(...q), 1.15 + 0.3 * roll(i + x)); }
}
// The half-round garden: box hedges around two quarters and a round middle, and a border of red along its rim.
{
  const oval = plan.beds.w1157369270, c = mid(oval); sow(oval, (x, y, v) => (v < 0.5 ? LEMON : v < 1.1 ? CREAM : v < 1.8 ? FIRE : RED), { step: 0.34 }); k.leafy(oval, { closed: true, wide: 0.42, high: 0.42, m: BOX }); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, q = [c[0] + 0.45 * cos(a), c[1] + 0.45 * sin(a)]; canna(...q, g(...q) + 0.1, 1.5 + 0.25 * roll(i)); }
  for (const id of ["w1157369271", "w1157369272"]) { const r = plan.beds[id], m = mid(r); sow(r, (x, y, v) => (v < 0.55 ? CREAM : v < 1.05 ? VIOLET : v < 1.6 ? LEMON : PLUM), { step: 0.35 }); k.leafy(r, { closed: true, wide: 0.42, high: 0.42, m: BOX }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, q = [m[0] + 1.1 * cos(a), m[1] + 1.1 * sin(a)]; if (inside(q, r)) silver(...q, g(...q) + 0.12, 0.26); } canna(...m, g(...m) + 0.1, 1.3); }
  const rim = plan.beds.w1157369273; sow(rim, (x, y) => { const a = atan2(y - c[1], x - c[0]) * 9; return sin(a) > 0.35 ? RED : sin(a) > -0.45 ? FIRE : sin(a * 2) > 0 ? CREAM : PLUM; }, { step: 0.33, edge: 0.06 });
  for (let i = 0; i < 9; i++) { const a = PI * (1.04 + (0.92 * i) / 8), f = [c[0] + cos(a) * 12.3 + 0.1, -46.3 + sin(a) * 11.3]; if (inside(f, rim)) canna(...f, g(...f) + 0.1, 1.15 + 0.3 * roll(i)); }
  for (const [id, w] of [["w1157268521", 1.45], ["w1157268522", 1.75], ["w1157268520", 1.5]]) k.walk(smooth(plan.walks[id], 1), w, { m: DRIVE, h: 0.095, every: 0 });
  for (const b of plan.benches.slice(4)) { const f = (atan2(c[1] + 4 - b[1], c[0] - b[0]) * 180) / PI + 90, [x, y] = b, z = g(x, y) + 0.1; for (const s of [-0.75, 0.75]) { const a = (f * PI) / 180; k.box("stone #c9c5bc", x + s * cos(a), y + s * sin(a), 0.22, 0.5, z - 0.1, z + 0.4, f); } k.box("stone #dcd8cf", x, y, 2.2, 0.56, z + 0.4, z + 0.5, f); }
}
// The raised corners beside the porch: a box hedge along the ramp, shrubs under the windows and flowers between.
for (const id of ["w1157369255", "w1157369260"]) {
  const r = ccw(plan.beds[id]), lv = () => PAVED + 0.42, loc = locals(r), s = Math.sign(mid(loc)[0]); k.prism(CURB, r, PAVED - 0.6, PAVED + 0.4); sow(r, (x, y, v) => (v < 0.75 ? null : v < 1.25 ? CREAM : v < 1.8 ? PLUM : v < 2.4 ? RED : YELLOW), { step: 0.36, level: lv });
  const curve = loc.filter(([u, v]) => abs(u) < 13.45 && abs(u) > 4.6 && v < -24.9).sort((a, b) => abs(a[0]) - abs(b[0])).map(([u, v]) => { const n = [u, v + 36], l = hypot(...n); return L(u + (n[0] / l) * 0.35, v + (n[1] / l) * 0.35); }); k.leafy(curve, { wide: 0.6, high: 0.62, m: BOX, level: lv });
  for (const [u, h] of [[5.3, 0.85], [7.1, 0.95], [8.9, 0.85], [10.6, 1.0], [12.4, 0.9]]) { const q = L(s * u, -24.95); k.bush(...q, 0.52, h, "planting #64863f", { z: lv(), sides: 9 }); } for (let i = 0; i < 7; i++) { const q = L(s * (9.4 + 0.55 * i), -26.3 - 0.75 * i); if (inside(q, r)) canna(...q, lv(), 1.25 + 0.3 * roll(i * 3)); }
}
for (const id of ["w1157369248", "w1157369259"]) mass(plan.beds[id], 0.5, BOX);
// Narrow beds along the walls of the building.
for (const [i, id] of ["w1157489700", "w1157489701", "w1157489702", "w1157489705", "w1157489706", "w1157489707", "w1157489708", "w1157489709", "w1157489710"].entries()) { const r = plan.beds[id], tones = [[CREAM, PLUM], [RED, CREAM], [YELLOW, VIOLET], [RED, YELLOW]][i % 4]; sow(r, (x, y) => (sin(y * 1.7 + x * 0.6) > 0 ? tones[0] : tones[1]), { step: 0.36, edge: 0.04 }); if (id < "w1157489702") { const c = locals(r), v0 = min(...c.map((p) => p[1])), v1 = max(...c.map((p) => p[1])), u = mid(c)[0]; for (let v = v0 + 1; v < v1; v += 2.1) k.bush(...L(u, v), 0.42, 0.75, roll(v) < 0.5 ? BOX : "planting #64863f"); } }

// White tubs with a clipped ball on a stem.
for (const [u, v] of [[-6.2, -30.9], [6.2, -30.9], [-9.1, -33.6], [9.1, -33.6], [-12.0, -35.9], [12.0, -35.9]]) {
  const [x, y] = L(u, v), z = PAVED, c = (r, h, n = 28) => [gon(x, y, r, n), z + h]; k.skin(WHITE, [c(0.78, 0), c(0.8, 0.05), c(0.8, 0.62), c(0.72, 0.64), c(0.72, 0.54)], { cap: false }); k.flat(SOIL, gon(x, y, 0.73, 20), z + 0.55); const tones = u < 0 ? [VIOLET, YELLOW] : [RED, LEMON];
  for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 0.62 * Math.sqrt((i + 3) / 23), q = [x + r * cos(a), y + r * sin(a)]; k.skin(tones[i % 3 ? 0 : 1], [[gon(...q, 0.1, 5, i * 30), z + 0.62], [gon(...q, 0.08, 5, i * 30), z + 0.71], [gon(...q, 0.01, 5), z + 0.73]]); } k.bar("dull #6d5a45", [x, y, z + 0.5], [x, y, z + 1.55], 0.075);
  const R = 0.6, n = 14; k.skin("planting #4a6c37", Array.from({ length: 9 }, (_, i) => { const t = ((i + 0.3) / 8.6) * PI, q = R * sin(t); return [Array.from({ length: n }, (_, j) => { const a = ((j + (i % 2) * 0.5) / n) * TAU, e = q * (0.95 + 0.1 * roll(i * 7 + j * 3 + x)); return [x + e * cos(a), y + e * sin(a)]; }), z + 2.02 - R * cos(t)]; }), { base: true });
}
// Clipped columns: a pair on each side of the steps, and three where the walks part.
for (const [u, v, h] of [[-5.2, -38.4, 2.5], [-6.9, -37.9, 2.6], [5.1, -38.4, 2.5], [6.8, -37.9, 2.6], [-17.8, -34.6, 2.9], [-19.6, -35.4, 2.8], [-21.4, -36.6, 2.7], [19.6, -35.0, 2.9], [21.8, -36.2, 2.8], [23.9, -37.6, 2.7]]) k.cone(...L(u, v), 0.42, h, "planting #3f6137", { column: true });

// ---- Hedges, low walls ----
for (const [id, r] of Object.entries(plan.hedges)) if (id !== "w1371898549") mass(r, id === "w1157497272" || id === "w1157497273" ? 1.5 : 1.2, roll(r[0][0]) < 0.6 ? BEECH : BOX);
k.hold(plan.low.w1157268528, (x, y) => g(x, y) + 0.34, { m: "concrete #c2beb4", cap: "concrete #cfcbc1", thick: 0.24, joint: "concrete #aaa69c", every: 2.4, deep: 0.6 }); k.hold(plan.low.w1157476066, (x, y) => g(x, y) + 0.5, { m: "concrete #c2beb4", cap: "concrete #cfcbc1", thick: 0.24, joint: "concrete #aaa69c", every: 2.4, deep: 0.6 });

// ---- Beside the building: a glass roof over the rooms below, and the stairs down ----
{
  const p = (u, v, h) => [...L(u, v), PAVED + h]; k.area("concrete #c9c6be", put([[13.3, 4.2], [16.1, 4.2], [16.1, 14.4], [13.3, 14.4]]), 0.12, { cell: 16 }); k.prism("concrete #bdbab2", ccw(put([[16.1, 4.2], [20.3, 4.2], [20.3, 14.6], [16.1, 14.6]])), PAVED - 1, PAVED + 0.3); k.prism("glass #5f7480", ccw(put([[16.35, 4.45], [20.05, 4.45], [20.05, 14.35], [16.35, 14.35]])), PAVED + 0.2, PAVED + 0.36); for (let i = 0; i <= 4; i++) k.bar(WHITE, p(16.35 + i * 0.925, 4.45, 0.38), p(16.35 + i * 0.925, 14.35, 0.38), 0.07, 0.06); for (let i = 0; i <= 9; i++) k.bar(WHITE, p(16.35, 4.45 + i * 1.1, 0.38), p(20.05, 4.45 + i * 1.1, 0.38), 0.05, 0.06);
  k.area("concrete #6f6d68", put([[13.35, -13.3], [15.7, -13.3], [15.7, -8.6], [13.35, -8.6]]), 0.1, { cell: 16 }); for (let i = 0; i < 9; i++) k.area(i % 2 ? "concrete #8b8983" : "concrete #7b7973", put([[13.45, -13.1 + i * 0.48], [15.5, -13.1 + i * 0.48], [15.5, -12.62 + i * 0.48], [13.45, -12.62 + i * 0.48]]), 0.115, { cell: 16 }); const e = (u, v, h) => { const q = L(u, v); return [...q, g(...q) + h]; }, posts = [[13.4, -13.4], [15.75, -13.4], [15.75, -11], [15.75, -8.5], [13.4, -8.5]]; posts.forEach((q, i) => { k.bar(STEEL, e(...q, 0), e(...q, 1), 0.045); if (i) for (const h of [0.35, 0.68, 1]) if (i < 4) k.bar(STEEL, e(...posts[i - 1], h), e(...q, h), 0.035); });
}

// ---- Lamps along the walks, the flagpole ----
function louver(x, y) { const z = g(x, y), t = DEG; k.box("concrete #c9c5bb", x, y, 0.5, 0.5, z - 0.2, z + 0.12, t); k.box(DARK, x, y, 0.22, 0.22, z + 0.1, z + 0.72, t); k.box("lamp #ffe6b8", x, y, 0.15, 0.15, z + 0.72, z + 1, t); for (let i = 0; i < 4; i++) k.box(DARK, x, y, 0.25, 0.25, z + 0.74 + i * 0.07, z + 0.765 + i * 0.07, t); k.box(DARK, x, y, 0.24, 0.24, z + 1, z + 1.09, t); }
for (const q of [[-17.3, -42.9], [11.8, -43], [26.4, -44.8], [45, -42.3], [60.4, -33], [-30.1, -51.3], [-12.5, 32.9], [-12.8, 47.4], [2, 55], [22, 53.8], [42.5, 52.4], [-32.4, 4.8], [-48.6, 14.4], [-65.6, 20], [-33.4, -66], [-38.8, -76.5]]) louver(...q);
{ const [x, y] = plan.flagpole; k.disc("dull #7a4a35", x, y, 0, 0.65, 0.09, 18); k.post("paint #eceeee", x, y, [[0.11, -0.2], [0.1, 1], [0.05, 11]], 10); k.post("metal #c9cdcf", x, y, [[0.02, 10.98], [0.1, 11.06], [0.1, 11.12], [0.02, 11.2]], 10); }

// ---- The rock garden beside the church ----
{
  const ring = [[44.6, 9.4], [49.6, 10.2], [50.2, 0], [49.4, -9.4], [46.4, -9.8], [43, -5], [42.4, 0.4], [44, 4]]; k.area("dull #8d8576", ring, 0.09, { cell: 16 }); 
  for (let i = 0; i < 190; i++) { const q = [42.4 + 7.8 * roll(i * 3.7), -9.8 + 20 * roll(i * 5.3)]; if (!inside(q, ring)) continue; const r = 0.16 + 0.42 * roll(i * 7.7) ** 2, z = g(...q); k.skin(["stone #d8d1c0", "stone #c5bcaa", "stone #e2dccd"][i % 3], [[gon(...q, r, 6, i * 31), z], [gon(...q, r * (0.85 + 0.2 * roll(i)), 6, i * 31 + 14), z + r * 0.55], [gon(...q, r * 0.42, 6, i * 31), z + r * (0.8 + 0.4 * roll(i * 2))]]); }
  for (const [x, y, r, h, m] of [[46.2, 6.6, 0.95, 2.3, "planting #3d6236"], [44.9, -3.4, 0.3, 2.9, "planting #6d8f35"], [47.6, 1.8, 0.28, 3.1, "planting #6d8f35"], [48.6, -6.2, 0.3, 2.8, "planting #5b8038"], [48.9, 8.4, 0.34, 3.4, "planting #48693c"]]) r > 0.5 ? k.cone(x, y, r, h, m) : k.cone(x, y, r, h, m, { column: true });
  for (const [x, y, r, h, m] of [[45.4, 1.2, 0.5, 0.75, BOX], [47.4, -2.2, 0.45, 0.7, BOX], [46.8, 4.2, 0.42, 0.65, "planting #56763c"], [44.4, -1, 0.8, 0.34, "planting #7f9a96"], [48.8, 4.2, 0.9, 0.32, "planting #86a19c"], [47.4, -7.6, 0.8, 0.36, "planting #7f9a96"], [46.2, -5.4, 0.5, 0.3, "planting #c59a34"], [49.2, -1, 0.42, 0.7, BOX]]) k.bush(x, y, r, h, m, { sides: 9 });
}

// ---- Parking: the bays along the streets ----
const TONES = ["#f0f1f0", "#23272b", "#9da3a7", "#5b6066", "#8c2a2c", "#2f4a68", "#c9c4b8", "#dfe2e4", "#3c4a40"];
for (const id of ["w1157370603", "w1157503373", "w1157503374"]) {
  const r = plan.parking[id], c = mid(r); let best = [0, 0, 0]; r.forEach((a, i) => { const b = r[(i + 1) % r.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l > best[0]) best = [l, a, b]; }); const [l, a, b] = best, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n0 = [-d[1], d[0]], s = (c[0] - a[0]) * n0[0] + (c[1] - a[1]) * n0[1] > 0 ? 1 : -1, n = n0.map((v) => v * s), many = floor(l / 2.55), turn = (atan2(n[1], n[0]) * 180) / PI, q = (u, v) => [a[0] + d[0] * u + n[0] * v, a[1] + d[1] * u + n[1] * v]; k.area("dull #8a8984", r, 0.07, { cell: 16 });
  for (let i = 0; i <= many; i++) { const u = (l * i) / many, f = [q(u - 0.05, 0.1), q(u + 0.05, 0.1), q(u + 0.05, 4.7), q(u - 0.05, 4.7)].map((p) => [...p, g(...p) + 0.09]); k.quad("paint #e5cf4a", ...(s > 0 ? f : f.reverse())); if (i < many && roll(i * 3.3 + l) < 0.5) k.car(...q(u + l / many / 2, 2.5), turn + (roll(i * 7) < 0.6 ? 180 : 0), TONES[floor(roll(i * 2.3 + l) * TONES.length)], roll(i * 9) < 0.4); }
}
k.save(out);

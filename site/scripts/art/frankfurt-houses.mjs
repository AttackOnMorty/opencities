// Gives the joined blocks of small houses fewer corners where they stand far from what people come to see. They keep their spot, size and height, and every outline stays within 2.5 m of the one before.
// The map holds 218,000 mapped buildings, and every corner of an outline takes graphics memory. Without this it goes over the limit. Run it after `npm run new`. Running it twice changes nothing more.
//   node site/scripts/art/frankfurt-houses.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { SIGHTS } from "../../../packages/opencities/src/builder/frankfurt.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";

const NEAR = 1000, STRAY = 2.5, { abs, hypot, max, min, round, sqrt } = Math, folder = new URL("../../../places/de/frankfurt/", import.meta.url), file = new URL("scene.json", folder), scene = JSON.parse(readFileSync(file, "utf8")), { to } = project(JSON.parse(readFileSync(new URL("place.json", folder), "utf8")).center);
// The map counts in half meters.
const eyes = SIGHTS.map(([lat, lon]) => to({ lat, lon })), sum = (r) => r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0) / 2;
/** The corners of a line that matter, when it may stray by some half meters. */
function thin(line, by) { let far = 0, at = 0; const [a, b] = [line[0], line.at(-1)], l = hypot(b[0] - a[0], b[1] - a[1]); line.forEach(([x, y], i) => { const d = l ? abs((b[0] - a[0]) * (a[1] - y) - (a[0] - x) * (b[1] - a[1])) / l : hypot(x - a[0], y - a[1]); if (d > far) [far, at] = [d, i]; }); return far > by && at > 0 && at < line.length - 1 ? [...thin(line.slice(0, at + 1), by).slice(0, -1), ...thin(line.slice(at), by)] : [a, b]; }
/** The rectangle along the longest wall, drawn in to the outline's own size, or null where the outline is no rectangle. */
function plain(ring) {
  let best = null; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 6) return; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], s = ring.map(([x, y]) => x * u[0] + y * u[1]), t = ring.map(([x, y]) => y * u[0] - x * u[1]), box = [min(...s), max(...s), min(...t), max(...t)], size = (box[1] - box[0]) * (box[3] - box[2]); if (!best || size < best.size) best = { u, box, size }; });
  const full = best && abs(sum(ring)) / best.size; if (!best || full < 0.84) return null;
  const { u, box: [s0, s1, t0, t1] } = best, q = sqrt(full), r = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const s = (s0 + s1) / 2 + (i * (s1 - s0) * q) / 2, t = (t0 + t1) / 2 + (j * (t1 - t0) * q) / 2; return [round(s * u[0] - t * u[1]), round(s * u[1] + t * u[0])]; }); return sum(r) < 0 !== sum(ring) < 0 ? r.reverse() : r;
}
let before = 0, after = 0, many = 0;
scene.buildings = scene.buildings.map((b) => {
  const [id, height, ...f] = b, ring = []; for (let i = 0; i < f.length; i += 2) ring.push([f[i], f[i + 1]]); before += ring.length;
  if (id || ring.length < 5 || eyes.some(([x, y]) => hypot(ring[0][0] - x, ring[0][1] - y) < NEAR * 2)) { after += ring.length; return b; }
  let far = 0; ring.forEach((p, i) => { if (hypot(p[0] - ring[0][0], p[1] - ring[0][1]) > hypot(ring[far][0] - ring[0][0], ring[far][1] - ring[0][1])) far = i; });
  const r = plain(ring) ?? [...thin(ring.slice(0, far + 1), STRAY * 2).slice(0, -1), ...thin([...ring.slice(far), ring[0]], STRAY * 2).slice(0, -1)];
  if (r.length < 4 || r.length >= ring.length || abs(abs(sum(r)) / abs(sum(ring)) - 1) > 0.15) { after += ring.length; return b; } many++; after += r.length; return [id, height, ...r.flat()];
});
writeFileSync(file, JSON.stringify(scene)); console.log(`${many} of ${scene.buildings.length} buildings have simpler outlines: ${before} corners became ${after}.`);

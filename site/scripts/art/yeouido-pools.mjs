// The water of Yeouido Hangang Park: Mulbit Plaza, a shallow pool that people walk through, and the canal that runs down to it.
// Run it with `node site/scripts/art/yeouido-pools.mjs` after `npm run pools -- places/kr/yeouido`, which keeps what this wrote.
// The outlines of the plaza, its wooden deck, the paved ground and the canal come from OpenStreetMap. The depth and the lamps in the floor come from the park's own page.
// How steps, seats, terraces, jets and weirs are spread over them is estimated from the city's photos.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { clearTrees } from "../../../packages/opencities/src/builder/pools.mjs";

const folder = process.argv[2] ?? "places/kr/yeouido", file = join(folder, "pools.json"), checked = "2026-12-30";
// Every spot below is in meters east and north of here.
const ZERO = [37.5301, 126.928], KY = 111320, KX = KY * Math.cos((ZERO[0] * Math.PI) / 180), round = (n) => Math.round(n * 1e6) / 1e6, cm = (n) => Math.round(n * 100) / 100;
const at = ([x, y]) => [round(ZERO[0] + y / KY), round(ZERO[1] + x / KX)];
/** A slanted sheet to draw on: `u` meters along it from its first corner, and `v` meters across it to the right. */
function sheet(from, along, across, wide) {
  const long = Math.hypot(along[0] - from[0], along[1] - from[1]), e = [(along[0] - from[0]) / long, (along[1] - from[1]) / long], f = [(across[0] - from[0]) / wide, (across[1] - from[1]) / wide], g = [e[1], -e[0]];
  const spot = (u, v) => [from[0] + e[0] * u + f[0] * v, from[1] + e[1] * u + f[1] * v];
  return { long, wide, spot, turn: (Math.atan2(e[0], e[1]) * 180) / Math.PI, box: (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => at(spot(u, v))),
    // A block with square corners around a spot, turned a little.
    block: (u, v, a, b, turned = 0) => { const [x, y] = spot(u, v), t = (turned * Math.PI) / 180; return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([p, q]) => { const c = p * Math.cos(t) - q * Math.sin(t), d = p * Math.sin(t) + q * Math.cos(t); return at([x + e[0] * c + g[0] * d, y + e[1] * c + g[1] * d]); }); } };
}
const PALE = "#cfc8b8", LIGHT = "#dad4c6", GRAY = "#8f8f8c", DARK = "#5d6063", DECK = "#8d5a48", BED = "#b08a62", PATH = "#8b8880";

// The plaza. The long pool runs from the city toward the river, and the paved field goes on from there.
const pool = sheet([2.9, 33.5], [97.4, 109.8], [38.9, 11.6], 39.6), field = sheet([97.4, 116.6], [142.1, 153.5], [139, 92.1], 47), L = pool.long, W = pool.wide;
const wave = []; for (let u = 30, i = 0; u <= L + 0.01; u += (L - 30) / 14, i++) wave.push([u, i % 2 ? W - 0.4 : W - 2.6]);
const basins = [
  { ring: [...[[29, 2.6], [L, 2.6]], ...[...wave].reverse()].map(([u, v]) => at(pool.spot(u, v))), depth: 0.15, rim: 0.05, floor: "granite" },
  { ring: pool.box(1, 3, 23.5, W - 1), depth: 0.3, up: 0.2, rim: 0.12, floor: "granite", paint: "#3b4c5c" },
  { ring: field.box(0.5, 0.5, field.long - 0.5, field.wide - 0.5), depth: 0.05, rim: 0.02, floor: "granite", paint: GRAY },
];
const stones = [], jets = [];
// Pale slabs between the deep end and the thin film.
for (let v = 3; v < W - 2; v += 6.1) stones.push({ ring: pool.box(24.3, v, 28.3, Math.min(W - 1, v + 5.9)), top: v % 2 > 1 ? 0.58 : 0.6, paint: LIGHT });
// Wide steps on the near side, and the wooden deck behind them, which slopes down to the lawn.
for (const [i, top] of [0.3, 0.46, 0.62].entries()) for (let n = 0, u = 0; n < 10; u = (++n * L) / 10) stones.push({ ring: pool.box(u, 1.65 - i * 0.75, u + L / 10 - 0.06, 2.4 - i * 0.75), top, paint: PALE });
for (let u = 0; u < L - 1; u += L / 6) stones.push({ ring: pool.box(u, -6, u + L / 6 - 0.05, 0.1), top: [0.04, 0.04, 0.64, 0.64], paint: DECK, wood: true });
stones.push({ ring: pool.box(-2.6, -6, 0.6, W), top: 0.5, paint: DECK, wood: true });
// Slanted slabs on the far side, each tilted its own way, with a grass bank behind them.
wave.slice(1).forEach(([u1, v1], i) => {
  const [u0, v0] = wave[i], high = [1.2, 0.7, 1.45, 0.9], h = (k) => high[k % 4], quad = (list) => list.map(([u, v]) => at(pool.spot(u, v)));
  stones.push({ ring: quad([[u0, v0 + 0.38], [u1 - 0.08, v1 + 0.38], [u1 - 0.08, W + 5.5], [u0, W + 5.5]]), top: [0.2, 0.2, h(i + 1), h(i)], paint: i % 2 ? PALE : LIGHT });
  stones.push({ ring: quad([[u0, W + 5.5], [u1, W + 5.5], [u1, W + 11.5], [u0, W + 11.5]]), top: [h(i), h(i + 1), 0.02, 0.02], grass: true });
});
// Long low blocks that lie slanted in the water, and stone cubes to sit on.
for (const [u, v, a, turned, top] of [[42, 14, 5.5, 24, 0.34], [45, 17, 5.5, 24, 0.4], [48, 20, 5.5, 24, 0.46], [74, 25, 6.5, -18, 0.34], [77.4, 22, 6.5, -18, 0.42], [98, 9, 4.5, 30, 0.38], [101, 11.4, 4.5, 30, 0.44]]) stones.push({ ring: pool.block(u, v, a, 0.55, turned), top, paint: LIGHT });
for (const [i, [u, v]] of [[35, 27], [37.3, 29.2], [38.4, 26.1], [41.5, 30.6], [44, 27.4], [58, 9], [60.1, 6.7], [63.4, 9.8], [66, 29], [68.3, 31.7], [71, 28.4], [88, 30], [90.6, 32.1], [93.1, 28.8], [112, 32], [114.4, 30.2]].entries()) stones.push({ ring: pool.block(u, v, 0.42 + 0.05 * (i % 3), 0.42 + 0.05 * (i % 3), 12 * (i % 4)), top: cm(0.5 + 0.05 * (i % 3)), paint: i % 2 ? PALE : "#b7b1a4" });
// Two rows of jets that throw water toward each other in low arches, and a ring that stands straight up.
const jet = (u, v, high, reach, way) => jets.push([...at(pool.spot(u, v)), high, ...(reach ? [reach, Math.round((pool.turn + way + 360) % 360)] : [])]);
for (let i = 0; i < 9; i++) { jet(86 + i * 1.9, 15.5, 1.9, 4.6, 90); jet(87 + i * 1.9, 24.5, 1.9, 4.6, -90); }
for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; jet(58 + Math.cos(a) * 2.6, 21 + Math.sin(a) * 2.6, 1.2); }
// The paved ground around the pools, with its lawns. The canal passes under it on its way to the pool, so without it the canal would end in the grass.
const { areas, lawns } = JSON.parse(readFileSync(new URL("yeouido-paving.json", import.meta.url), "utf8"));
for (const [, ring] of areas) stones.push({ ring, top: 0.07, paint: PATH });
// Its edge follows a curve that our square field leaves, so a strip fills the gap on both sides.
for (const [v0, v1] of [[-2, -0.2], [field.wide + 0.2, field.wide + 2]]) stones.push({ ring: field.box(-0.4, v0, field.long + 0.3, v1), top: 0.06, paint: PATH });
for (const [, ring] of lawns) stones.push({ ring, top: 0.16, grass: true });
// Rows of low dark blocks across the paved field.
for (let u = 5; u < field.long - 3; u += 5.2) for (let v = 4; v < field.wide - 3; v += 3.4) stones.push({ ring: field.block(u, v + (Math.round(u / 5.2) % 2 ? 1.2 : 0), 0.34, 0.95), top: 0.32, paint: DARK });

const sources = [
  { url: "https://hangang.seoul.go.kr/archives/639", checked, used: "Depth and the lamps in the floor" },
  { url: "https://mediahub.seoul.go.kr/archives/2011538", checked, used: "What the steps, seats and terraces look like" },
  { url: "https://www.openstreetmap.org/relation/6033901", checked, used: "Where the plaza lies" },
];
const notes = "The number and places of the jets, seats and slanted stones are estimated. The real water runs from April to October. Here it runs all year.";
const plaza = { id: "mulbit-plaza", name: "Mulbit Plaza", by: "andyszy", replaces: ["r6033901", ...areas.map(([id]) => id)], sources, notes, basins, stones, jets };

/** A canal of a few levels, 5 m wide, each a step lower than the one before. The banks slope down to the lawn. */
function canal(id, way, line, parts) {
  const run = [0]; line.slice(1).forEach((p, i) => run.push(run[i] + Math.hypot(p[0] - line[i][0], p[1] - line[i][1])));
  const all = run.at(-1), HALF = 2.5, DROP = 0.25, DEEP = 0.18, basins = [], stones = [], falls = [];
  const spot = (s, v) => {
    const i = Math.min(line.length - 2, Math.max(0, run.findIndex((r) => r >= s - 1e-6) - 1)), t = (s - run[i]) / (run[i + 1] - run[i]);
    const dir = (k) => { const a = line[Math.max(0, k - 1)], b = line[Math.min(line.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const [a, b] = [dir(i), dir(i + 1)], d = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], l = Math.hypot(...d);
    return at([line[i][0] + (line[i + 1][0] - line[i][0]) * t + (d[1] / l) * v, line[i][1] + (line[i + 1][1] - line[i][1]) * t - (d[0] / l) * v]);
  };
  for (let k = 0; k < parts; k++) {
    const from = (all * k) / parts, to = (all * (k + 1)) / parts - (k < parts - 1 ? 0.7 : 0), up = cm((parts - 1 - k) * DROP), cuts = [from, ...run.filter((r) => r > from + 1.5 && r < to - 1.5), to];
    basins.push({ ring: [...cuts.map((s) => spot(s, -HALF)), ...[...cuts].reverse().map((s) => spot(s, HALF))], depth: DEEP, up, rim: 0.14, floor: "stone", paint: BED });
    const top = cm(up + DEEP + 0.12);
    cuts.slice(1).forEach((s, i) => { for (const side of [-1, 1]) stones.push({ ring: [[cuts[i], HALF + 0.34], [s, HALF + 0.34], [s, HALF + 3.2], [cuts[i], HALF + 3.2]].map(([u, v]) => spot(u, v * side)), top: [top, top, 0.02, 0.02], grass: true }); });
    if (k < parts - 1) falls.push({ from: spot(to + 0.36, -HALF), to: spot(to + 0.36, HALF), top: cm(up + DEEP), low: cm(up - DROP + DEEP) });
  }
  return { id, name: "Mulbit Plaza canal", by: "andyszy", sources: [sources[1], { url: `https://www.openstreetmap.org/way/${way}`, checked, used: "Where the canal runs" }], notes: "Its width, depth and weirs are estimated from photos.", basins, stones, falls };
}
const upper = canal("mulbit-canal-upper", 1430203317, [[421.6, -256.7], [413.6, -249.6], [402.2, -237.9], [388.5, -221.4], [378.9, -209.7], [364.6, -192.2], [358.1, -183.5], [344.1, -163.3], [330.8, -139.5], [320.2, -118], [313.4, -103.8], [307.3, -91.1], [296.7, -69.9], [289.4, -57.3]], 4);
const lower = canal("mulbit-canal-lower", 1430203318, [[286.5, -52.4], [283.7, -48], [268.8, -26.6], [239.4, 11.9], [225.5, 26.8], [206, 44.3], [193.7, 54.9], [181.7, 64.2], [167.4, 73.7], [165.1, 75.2]], 3);
// The wall where the water goes under the promenade, on its way to the pool.
const mouth = sheet([164.6, 75.5], [163.9, 76], [163, 73], 3);
lower.stones.push({ ring: mouth.block(0, 0, 0.35, 3.3), top: 0.62, paint: LIGHT });

const mine = [plaza, upper, lower], { pools = [], ...rest } = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { read: checked };
const kept = pools.filter((p) => !mine.some((m) => m.id === p.id || m.replaces?.includes(p.id)));
writeFileSync(file, `{"source":"OpenStreetMap contributors","license":"ODbL","read":"${rest.read}","pools":[\n${[...mine, ...kept].map((p) => JSON.stringify(p)).join(",\n")}\n]}\n`);
for (const p of mine) console.log(`${p.name}: ${p.basins.length} pools, ${p.stones.length} stones, ${p.jets?.length ?? 0} jets and ${p.falls?.length ?? 0} falls.`);
clearTrees(folder, console.log);

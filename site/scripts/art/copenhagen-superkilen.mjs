// The ground of two squares in Superkilen, Copenhagen: the red facets of Den Røde Plads and the white lines of Den Sorte Plads.
//   BY=your-github-username node --experimental-strip-types site/scripts/art/copenhagen-superkilen.mjs
// Their shapes are read from the architects' plan, which Forgemind ArchiMedia shares on Wikimedia Commons under CC BY 2.0. places/dk/copenhagen/SOURCES.md has the link and the photos.
import { ShapeUtils, Vector2 } from "three";
import { along, paver } from "./paving.mjs";
import { picture, roll, wrap } from "./ribbon.mjs";
import { area, cut, fill, inset, inside } from "./square.mjs";

const place = paver("places/dk/copenhagen", "copenhagen-superkilen.mjs"), UP = 0.24;

// Corners that the plan and the map both show: a spot on the plan, 1,967 by 900 pixels, and the same one in meters east and north of the place's center.
const SAME = [[609.3, 580, -2238, 2398], [613.5, 463.3, -2280, 2409], [166.4, 382.9, -2342, 2249], [64.5, 517.1, -2303, 2203.5], [175.8, 592.2, -2268, 2233], [430.2, 461, -2295.5, 2342], [882.9, 369.2, -2294, 2512], [198.8, 528.6, -2289, 2253], [330.3, 586.1, -2256.5, 2296], [352.4, 530.3, -2276, 2308], [440.5, 561.7, -2258, 2338.5], [457.1, 524.1, -2270.5, 2346.5]];
/** From the plan to the map: moved, turned and stretched to fit all of those corners, and then pulled the last meter or two to the nearest ones. */
const onMap = (() => {
  const N = [0, 1, 2].map((i) => [0, 1, 2].map((j) => SAME.reduce((s, c) => s + [c[0], c[1], 1][i] * [c[0], c[1], 1][j], 0))), det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const fit = [2, 3].map((k) => { const r = [0, 1, 2].map((i) => SAME.reduce((s, c) => s + [c[0], c[1], 1][i] * c[k], 0)); return [0, 1, 2].map((j) => det(N.map((row, i) => row.map((v, q) => (q === j ? r[i] : v)))) / det(N)); }), flat = (x, y) => fit.map(([a, b, c]) => a * x + b * y + c);
  const off = SAME.map(([x, y, e, n]) => { const p = flat(x, y); return [x, y, e - p[0], n - p[1]]; });
  return ([x, y]) => { let [w, e, n] = [0, 0, 0]; for (const o of off) { const t = 1 / ((x - o[0]) ** 2 + (y - o[1]) ** 2 + 1); w += t; e += t * o[2]; n += t * o[3]; } const p = flat(x, y); return [p[0] + e / w, p[1] + n / w]; };
})();

// Den Røde Plads. The plan was read in two halves, each with pixels of its own.
const A = ([x, y]) => onMap([59 + 0.2768 * x, 378 + 0.24485 * y]), B = ([x, y]) => onMap([393.4 + 0.2768 * x, 450 + 0.1773 * y]);
const RED = "#a5402f", ORANGE = "#bd6440", DARK = "#74302f", ROSE = "#a9606a";
const outline = [...[[388, 20], [512, 62], [1335, 62]].map(A), ...[[133, 62], [795, 75], [790, 400], [780, 733], [228, 418], [172, 630]].map(B), ...[[1060, 622], [980, 850], [845, 790], [840, 762], [775, 735], [780, 715], [650, 665], [505, 615], [422, 875], [20, 568]].map(A)];
const facets = [
  [A, ROSE, [[370, 50], [505, 100], [500, 125], [350, 86]], [[520, 65], [665, 62], [660, 95], [540, 95]], [[690, 88], [830, 90], [830, 122], [670, 120]], [[930, 88], [1040, 92], [1030, 125], [930, 128]], [[410, 190], [600, 190], [590, 218], [400, 218]], [[760, 195], [1010, 195], [1000, 222], [750, 220]]],
  [A, DARK, [[830, 62], [925, 62], [925, 88], [835, 88]], [[1060, 62], [1335, 62], [1335, 92], [1070, 95]], [[310, 130], [480, 165], [470, 190], [295, 170]], [[610, 125], [820, 125], [770, 190], [590, 190]]],
  [A, ORANGE, [[600, 185], [760, 195], [745, 222], [585, 220]], [[300, 180], [390, 215], [390, 245], [285, 200]], [[392, 252], [578, 255], [550, 312], [386, 302]], [[745, 255], [940, 255], [948, 322], [860, 318], [735, 275]], [[960, 225], [1068, 235], [1068, 275], [985, 260]], [[205, 262], [385, 395], [388, 525]], [[540, 365], [645, 340], [645, 375], [612, 490], [515, 475]], [[512, 562], [625, 580], [650, 665], [510, 600]], [[918, 412], [1055, 440], [1055, 492], [872, 598]], [[1066, 312], [1211, 375], [1211, 400], [1150, 375], [1066, 345]], [[1055, 492], [1085, 505], [1070, 565], [1058, 560]], [[1150, 530], [1175, 540], [1155, 600], [1130, 590]]],
  [A, ROSE, [[258, 208], [395, 255], [388, 300], [248, 235]], [[386, 302], [550, 312], [540, 365], [386, 400]], [[175, 330], [192, 318], [400, 655], [420, 872]], [[612, 490], [872, 598], [902, 708], [622, 582]], [[1070, 200], [1211, 255], [1211, 290], [1070, 240]], [[1105, 512], [1135, 522], [1115, 585], [1088, 572]], [[1120, 395], [1211, 425], [1211, 470], [1090, 425]]],
  [A, DARK, [[578, 255], [710, 255], [690, 285], [555, 312]], [[940, 258], [1065, 312], [1062, 360], [946, 322]], [[1070, 240], [1211, 290], [1211, 312], [1068, 275]], [[780, 318], [946, 322], [918, 412], [735, 345]], [[165, 500], [215, 525], [320, 805], [235, 740]], [[388, 525], [516, 475], [512, 562], [400, 655]], [[1058, 560], [985, 845], [902, 708]], [[1085, 505], [1105, 512], [1088, 572], [1070, 565]], [[1135, 522], [1150, 530], [1130, 590], [1115, 585]]],
  [B, ORANGE, [[30, 0], [133, 55], [133, 125], [20, 60]], [[242, 68], [655, 74], [655, 134], [242, 128]], [[530, 325], [650, 325], [645, 445], [515, 380]], [[490, 480], [625, 540], [612, 585], [480, 515]], [[0, 255], [120, 310], [92, 410], [0, 365]], [[645, 452], [665, 462], [650, 525], [632, 512]], [[690, 475], [712, 485], [700, 550], [680, 540]]],
  [B, ROSE, [[133, 62], [242, 68], [242, 126], [133, 126]], [[655, 74], [795, 76], [795, 136], [655, 134]], [[535, 188], [650, 190], [650, 246], [555, 246]], [[120, 316], [240, 318], [235, 358], [92, 415]], [[510, 382], [600, 425], [585, 490], [495, 445]], [[715, 485], [740, 495], [728, 570], [702, 555]], [[35, 385], [62, 398], [45, 460], [20, 448]], [[60, 215], [85, 225], [75, 295], [55, 285]], [[30, 180], [55, 190], [40, 262], [15, 250]]],
  [B, DARK, [[235, 358], [225, 400], [75, 475], [92, 415]], [[240, 320], [530, 325], [512, 370], [235, 358]], [[230, 395], [498, 440], [465, 555], [228, 418]], [[620, 440], [645, 452], [630, 512], [610, 500]], [[665, 462], [690, 475], [678, 540], [655, 528]], [[0, 470], [75, 480], [60, 565], [0, 530]]],
  // The parking bays, one after the other.
  ...[DARK, RED, DARK, RED, DARK, ORANGE, RED, ROSE, RED, ORANGE, RED, ROSE, ORANGE, RED, ORANGE, DARK, RED, DARK, RED, ORANGE, RED, ROSE, ORANGE, ROSE].map((color, i) => [B, color, [[145 + i * 25, 250], [170 + i * 25, 250], [170 + i * 25, 322], [145 + i * 25, 322]]]),
];
const thirds = (P) => ShapeUtils.triangulateShape(P.map(([x, y]) => new Vector2(x, y)), []).map((t) => { const q = t.map((i) => P[i]); return area(q) > 0 ? q : q.reverse(); });
// Every facet cuts its part out of what is there already, so nothing lies on top of anything else.
let pieces = thirds(area(outline) > 0 ? outline : outline.reverse()).map((P) => [RED, P]);
for (const [read, color, ...shapes] of facets) for (const T of shapes.flatMap((s) => thirds(s.map(read)))) pieces = pieces.flatMap(([old, P]) => {
  const out = [];
  let rest = P;
  for (const [i, a] of T.entries()) { const b = T[(i + 1) % 3], f = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), away = cut(rest, (p) => -f(p)); if (away.length > 2) out.push([old, away]); rest = cut(rest, f); if (rest.length < 3) return [[old, P]]; }
  return [...out, [color, rest]].filter(([, q]) => q.length > 2 && area(q) > 0.01);
});

// Bricks laid on their long side: 24 cm by 5.5 cm.
const L = 0.24, S = 0.055, rgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
const bricks = Object.fromEntries(await Promise.all([RED, ORANGE, DARK, ROSE].map(async (c, k) => [c, await picture({ long: 8 * L, wide: 24 * S, pixels: [896, 616], surface: "paint", color(s, u) {
  const row = Math.floor(u / S), x = wrap(s / L + (row % 2) / 2, 8), one = Math.floor(x), joint = Math.min((x - one) * L, wrap(u, S)) < 0.007;
  return rgb(c).map((v) => v * (joint ? 0.68 : 0.88 + 0.24 * roll(one + 9 * k, row)));
} })])));
const red = along([[-2290, 2200], [-2262, 2410]]), square = outline;
await place.model({
  at: [-2292, 2300], id: "superkilen-red-square", name: "Den Røde Plads", building: "w103063440",
  notes: "The red square of Superkilen. Its facets are read from the architects' plan (CC BY 2.0) and fitted to the map's corners, to about 2 m. Since 2018 it is paved in bricks of four reds, says the city. Their shades and size are estimated. Simplified: the small stripes, and the parking area, which has red asphalt. Left out: the cycle path's edge lines, signs, benches and play equipment.",
}, (to) => { for (const [color, P] of pieces) fill(to, P, [], bricks[color], red, { up: UP, plain: `stone ${color}`, step: 4 }); rim(to, square, "stone #7a4037"); });

// Den Sorte Plads. Its lines flow around islands like water around stones.
const C = ([x, y]) => onMap([727.8 + 0.3737 * x, 351 + 0.18574 * y]), black = [[665.5, 370], [882.9, 370], [882.9, 474.5], [872, 474.5], [859, 495], [665.5, 492]].map(onMap), ways = along([onMap([665.5, 431]), onMap([882.9, 431])]), o = ways.at(0, 0), e = [ways.at(1, 0)[0] - o[0], ways.at(1, 0)[1] - o[1]], own = ([x, y]) => [(x - o[0]) * e[0] + (y - o[1]) * e[1], (x - o[0]) * e[1] - (y - o[1]) * e[0]];
const islands = [[C([33, 408]), 9, 4.2], [C([205, 430]), 6.5, 4.2], [C([290, 305]), 8, 3], [C([125, 215]), 5, 3.4], [onMap([696, 390]), 5, 3.6]].map(([p, a, b]) => [...own(p), a, b]);
const flow = (s, u) => islands.reduce((v, [x, y, a, b]) => { const r = ((s - x) / a) ** 2 + ((u - y) / b) ** 2; return r > 1 ? v - (u - y) / r : v; }, u), dry = (s, u) => islands.some(([x, y, a, b]) => ((s - x) / a) ** 2 + ((u - y) / b) ** 2 < 1.02), GAP = 0.75, LINE = 0.06;
const asphalt = await picture({ long: 3, wide: 3, pixels: [512, 512], color: (s, u) => [62, 63, 67].map((v) => v * (0.86 + 0.28 * roll(Math.floor(s * 110), Math.floor(u * 110)))) });
await place.model({
  at: ways.at(ways.long / 2, 0), id: "superkilen-black-square", name: "Den Sorte Plads", building: "w154917035",
  notes: "The black square of Superkilen. Its outline and islands are read from the architects' plan (CC BY 2.0) and fitted to the map's corners, to about 2 m. The white lines flow around the islands by a formula, as they do in openly licensed photos of 2013 and 2022, so no single line is exact. Their spacing, 75 cm where nothing is in the way, is estimated. Left out: the mound at the north end, the fountain, the octopus slide and other furniture.",
}, (to) => {
  fill(to, black, [], asphalt, ways, { up: UP, edge: "stone #6c6c6c", plain: "stone #55565a", step: 1.5 });
  const half = 24, step = 1, rows = new Map();
  for (let s = 0; s <= ways.long; s += step) {
    const found = [];
    // Where the flow passes each line's own number, from left to right.
    for (let u = -half, last = flow(s, u); u < half; u += 0.1) { const now = flow(s, u + 0.1), k = Math.floor(Math.max(now, last) / GAP); if (now !== last && Math.abs(now - last) < GAP && k * GAP > Math.min(now, last)) { const v = u + (0.1 * (k * GAP - last)) / (now - last); if (!dry(s, v)) found.push([k, v]); } last = now; }
    rows.set(s, found);
  }
  const strips = new Map(); for (let s = 0; s <= ways.long; s += step) strips.set(s, inside(black, [], along([ways.at(s, -half), ways.at(s, half)]), 0, 0.25).map(([a, b]) => [a - half, b - half]));
  const holds = (s, u) => strips.get(s)?.some(([a, b]) => u > a + 0.3 && u < b - 0.3);
  // Each piece joins the line that ends where it starts. A line that breaks off within 6 m isn't drawn.
  const lines = [], ends = new Map();
  for (let s = 0; s + step <= ways.long; s += step) for (const [k, u] of rows.get(s)) {
    const next = rows.get(s + step)?.filter(([q, v]) => q === k && Math.abs(v - u) < 1.2).sort((a, b) => Math.abs(a[1] - u) - Math.abs(b[1] - u))[0];
    if (!next || !holds(s, u) || !holds(s + step, next[1])) continue;
    const from = `${s} ${k} ${u}`, line = ends.get(from) ?? []; if (!line.length) lines.push(line);
    line.push([s, u, next[1]]); ends.set(`${s + step} ${k} ${next[1]}`, line);
  }
  for (const [s, u, v] of lines.filter((l) => l.length > 6).flat()) {
    const at = (a, b) => to.put(...ways.at(a, b), UP + 0.03), slant = Math.hypot(1, v - u) * LINE, [p, q, r, t] = [at(s, u - slant), at(s, u + slant), at(s + step, v + slant), at(s + step, v - slant)];
    to.near.tri("paint #dfdfda", p, r, q); to.near.tri("paint #dfdfda", p, t, r);
  }
});
function rim({ near, put }, ring, edge) { ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3)), at = (k, h) => put(p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n, h); for (let k = 0; k < n; k++) { const [a, b, c, d] = [at(k, UP), at(k + 1, UP), at(k + 1, -0.05), at(k, -0.05)]; near.tri(edge, a, c, b); near.tri(edge, a, d, c); } }); }
for (const [ring, line] of [[square, red], [black, ways]]) for (let u = -90; u <= 90; u += 3.6) for (const [a, b] of inside(inset(ring, 0), [], line, u)) if (b - a > 4) place.hold(line, a + 1.6, b - 1.6, u, 1.8, UP - 0.01);
place.finish("Paving of two squares in Superkilen");

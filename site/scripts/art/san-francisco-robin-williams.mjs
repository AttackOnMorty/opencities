// The Robin Williams Tunnel, on the freeway north of the Golden Gate Bridge: two half-round tubes of four lanes each, with the rainbows over their south ends.
// Run with: node site/scripts/art/san-francisco-robin-williams.mjs. It can run again at any time, and has to after `npm run roads`, which leaves tunnels out.
// It changes `hills`, `decks`, `oneWay` and `models` in scene.json, `tunnels` in place.json, the two tubes in models/ and their names in facts.json.
// Heights are the USGS 3D Elevation Program's bare ground of 2018, every meter. The survey of 2023 stops at the Golden Gate.
import { evened, meters, putGround, putModel, putRoads, roadHeight, save, shape, survey, tube } from "./san-francisco-tunnels.mjs";

const { PI, cos, sin, min, abs, ceil, round } = Math;
const ground = await survey("CA_NoCal_Wildfires_B5b_QL1_2018", [["USGS_1m_x54y419_CA_NoCal_Wildfires_B5b_QL1_2018.tif", 419]], [37.8395, -122.4915], [37.8498, -122.4815]);
/** The survey has the road itself up to this many meters from an opening. */
const CLEAR = 8;
/** Each tube, with its way on OpenStreetMap and the height of the wall over the road at each end. */
const TUBES = [
  { id: "robin-williams-tunnel-southbound", building: "w513534048", bore: tube([37.84319, -122.48593], [37.8459, -122.48663]), tall: [14.6, 12.9] },
  { id: "robin-williams-tunnel-northbound", building: "w27092098", bore: tube([37.84325, -122.48556], [37.84596, -122.48626]), tall: [14.2, 13.3] },
];
for (const t of TUBES) {
  const { a, b, way, long } = t.bore, out = (p, m) => roadHeight(ground, [p[0] + way[0] * m, p[1] + way[1] * m]), [low, high] = [out(a, -CLEAR), out(b, CLEAR)];
  t.grade = (high - low) / (long + CLEAR * 2);
  t.from = low + t.grade * CLEAR; t.to = high - t.grade * CLEAR;
}
// The road is 16 m wide on the map. The ground is finer up to about 130 m from each opening.
await putGround(TUBES.flatMap(({ bore: { south, north } }) => [[...south, 60], [south[0] - 0.0006, south[1] + 0.00012, 60], [...north, 60], [north[0] + 0.0006, north[1] - 0.00012, 60]]), evened(ground, TUBES.map((t) => t.bore), 12.3, CLEAR, TUBES.map((t) => t.grade)));

/** A half circle, because a tunnel's opening can be 7 m high at most. Its middle lies a little under the road. */
const R = 7.1, SINK = 0.15, HALF = 12.6, DEEP = 10.5, PARTS = 36, PROUD = 0.2;
/** From the outside in, each band 0.6 m wide. */
const RAINBOW = ["#c4483d", "#dc7f36", "#e8c548", "#5d9b57", "#3e78b4", "#6d5397"], BAND = 0.6;
/** The south and the north walls. */
const WALLS = ["#a9aaa2", "#84917a"], CAP = "#96978f", RING = "#8b8c86", INSIDE = "#a5a49c", LAMP = "#fff2bc", FLOOR = "#4c4d50";
const NOTES = "The ends, the grade and the height of the walls come from the USGS bare ground of 2018, 1 m apart. The half-round openings, the four lanes in each tube and the rainbows on the south ends only are described by the Sausalito Historical Society and KQED. The size of the opening, the width and shades of the six bands and the shades of the walls, plain in the south and green with grey in the north, are estimated.";
const tunnels = TUBES.map(({ id, building, bore, tall, from, to }) => {
  const { long } = bore, body = shape(bore);
  putRoads(bore, 14, from, to);
  const angle = (i) => PI - (PI * i) / PARTS, floor = (on) => ((to - from) * on) / long - SINK, arch = (r, i, on, up) => [r * cos(angle(i)), up + r * sin(angle(i)), on];
  for (const [end, turn] of [[0, 1], [1, -1]]) {
    const WALL = WALLS[end], at = end ? long : 0, up = floor(at), top = up + SINK + tall[end], face = (r, i, out = 0) => { const [x, y] = arch(r, i, 0, up); return [x * turn, y, at + out * turn]; };
    // The painted rings stand a little proud of the wall, and hide where its few large faces end. Many small faces would each catch the light in their own way, because corners are rounded to 10 cm.
    const rings = end ? [[RING, 0.9]] : [...RAINBOW].reverse().map((c) => [c, BAND]), rim = R + rings.reduce((s, [, wide]) => s + wide, 0);
    let r = R;
    for (const [color, wide] of rings) { for (let i = 0; i < PARTS; i++) body.quad(color, [face(r, i + 1, -PROUD), face(r, i, -PROUD), face(r + wide, i, -PROUD), face(r + wide, i + 1, -PROUD)]); r += wide; }
    for (let i = 0; i < PARTS; i++) body.quad(rings.at(-1)[0], [face(rim, i + 1, -PROUD), face(rim, i, -PROUD), face(rim, i), face(rim, i + 1)]);
    const step = PARTS / 6, hole = (i) => face((R + rim) / 2 + 0.1, i), edge = (i) => { const c = cos(angle(i)), s = sin(angle(i)), k = min(abs(c) > 1e-6 ? HALF / abs(c) : Infinity, s > 1e-6 ? (top - up) / s : Infinity); return [c * k * turn, up + s * k, at]; };
    for (let i = 0; i < PARTS; i += step) {
      const [p, q] = [edge(i), edge(i + step)], corner = abs(abs(p[0]) - HALF) < 0.01 !== abs(abs(q[0]) - HALF) < 0.01 ? [turn * (i < PARTS / 2 ? -HALF : HALF), top, at] : null;
      body.quad(WALL, [hole(i + step), hole(i), p, corner ?? q]);
      if (corner) body.quad(WALL, [hole(i + step), corner, q, q]);
    }
    // Its base, sides and top reach into the hill.
    const box = (color, w, e, low, high, out, back) => {
      const p = (x, y, on) => [x * turn, y, at + on * turn];
      body.quad(color, [p(w, low, back), p(w, low, out), p(w, high, out), p(w, high, back)]);
      body.quad(color, [p(e, low, out), p(e, low, back), p(e, high, back), p(e, high, out)]);
      body.quad(color, [p(w, high, out), p(e, high, out), p(e, high, back), p(w, high, back)]);
      return p;
    };
    box(WALL, -HALF, HALF, up - 1, top, 0, DEEP);
    const p = box(CAP, -HALF - 0.3, HALF + 0.3, top, top + 0.5, -0.3, DEEP);
    body.quad(CAP, [p(-HALF - 0.3, top, -0.3), p(HALF + 0.3, top, -0.3), p(HALF + 0.3, top + 0.5, -0.3), p(-HALF - 0.3, top + 0.5, -0.3)]);
    for (const s of [-1, 1]) { const [w, e] = s < 0 ? [-HALF, -R] : [R, HALF]; body.quad(WALL, [p(w, up - 1, 0), p(e, up - 1, 0), p(e, up, 0), p(w, up, 0)]); }
  }
  // The inside, with a row of lamps on each side of its crown.
  const parts = ceil(long / 40), on = (k) => -PROUD + ((long + PROUD * 2) * k) / parts;
  for (let k = 0; k < parts; k++) {
    body.quad(FLOOR, [[-R, floor(on(k)), on(k)], [R, floor(on(k)), on(k)], [R, floor(on(k + 1)), on(k + 1)], [-R, floor(on(k + 1)), on(k + 1)]]);
    for (let i = 0; i < PARTS; i++) body.quad(INSIDE, [arch(R, i, on(k), floor(on(k))), arch(R, i, on(k + 1), floor(on(k + 1))), arch(R, i + 1, on(k + 1), floor(on(k + 1))), arch(R, i + 1, on(k), floor(on(k)))]);
    for (const x of [-2.6, 2.6]) { const y = (s) => floor(s) + Math.sqrt(R * R - (abs(x) + 0.15) ** 2) - 0.12; body.quad(LAMP, [[x - 0.15, y(on(k)), on(k)], [x - 0.15, y(on(k + 1)), on(k + 1)], [x + 0.15, y(on(k + 1)), on(k + 1)], [x + 0.15, y(on(k)), on(k)]], "lit"); }
  }
  putModel(id, `Robin Williams Tunnel, ${id.split("-").at(-1)}`, building, bore.south, body, NOTES, "Robin Williams Tunnel");
  console.log(`${id}: ${round(long)} m long, from ${from.toFixed(1)} to ${to.toFixed(1)} m.`);
  return { from: [...bore.south, meters(from)], to: [...bore.north, meters(to)], levels: [0], width: 14.4, approach: 5, bare: true };
});
save(tunnels);

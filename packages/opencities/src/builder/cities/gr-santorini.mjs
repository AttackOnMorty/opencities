import { GLO30, glo30 } from "../glo30.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";
import { sentinelPhoto } from "../sentinel.mjs";

/** The same clear day as the photo of the ground, in PHOTOS in ground.mjs. */
const DAY = "S2C_35SLA_20260615_0_L2A";

const KY = 111320, KX = KY * Math.cos((36.43 * Math.PI) / 180);
const areaOf = (r) => r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0) / 2;
/** The part of a ring where `f` is positive. */
const keep = (ring, f) => ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], a = f(p), b = f(q), k = a / (a - b); return [...(a >= 0 ? [p] : []), ...(a >= 0 !== b >= 0 ? [[p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]] : [])]; });

/** Seen from above, a flight of cave houses on the cliff is one white shape, and Microsoft's outlines join it. Drawn as one block it would be a wall six floors high, so an outline on a slope steeper than 1 in 5 that falls more than 3.5 m is cut into houses about 7 m wide and 6 m deep, each on its own step. Where one house ends and the next begins is our estimate. */
export function terraces(pieces, heightAt) {
  return pieces.flatMap((piece) => {
    const [lon0, lat0] = piece.ring[0], ring = piece.ring.map(([lon, lat]) => [(lon - lon0) * KX, (lat - lat0) * KY]), up = ([x, y]) => heightAt(lat0 + y / KY, lon0 + x / KX), all = ring.map(up);
    if (Math.max(...all) - Math.min(...all) < 3.5 || Math.abs(areaOf(ring)) < 90) return [piece];
    const mx = ring.reduce((n, q) => n + q[0], 0) / ring.length, my = ring.reduce((n, q) => n + q[1], 0) / ring.length, fall = [up([mx + 15, my]) - up([mx - 15, my]), up([mx, my + 15]) - up([mx, my - 15])], long = Math.hypot(...fall);
    if (long < 6) return [piece];
    // `u` runs along the cliff and `v` up it.
    const v = fall.map((n) => n / long), u = [v[1], -v[0]], along = (d) => (q) => q[0] * d[0] + q[1] * d[1], us = ring.map(along(u)), vs = ring.map(along(v)), cells = [];
    const cut = (list, size) => { const lo = Math.min(...list), n = Math.max(1, Math.round((Math.max(...list) - lo) / size)), step = (Math.max(...list) - lo) / n; return Array.from({ length: n }, (_, i) => [lo + i * step, lo + (i + 1) * step]); };
    cut(vs, 6).forEach(([a, b], row) => cut(us, 7).forEach(([c, d], i, { length }) => {
      // Every other row starts half a house further along, as on a real hillside.
      const shift = row % 2 && length > 1 ? (d - c) / 2 : 0, part = [[v, a, 1], [v, b, -1], [u, c + shift - (i ? 0 : shift), 1], [u, i === length - 1 ? d : d + shift, -1]].reduce((r, [way, at, sign]) => keep(r, (q) => sign * (along(way)(q) - at)), ring);
      if (part.length > 2 && Math.abs(areaOf(part)) > 16) cells.push(part);
    }));
    return cells.length > 1 ? cells.map((r) => ({ ...piece, m: undefined, ring: r.map(([x, y]) => [lon0 + x / KX, lat0 + y / KY]) })) : [piece];
  });
}

/** The villages on the rim of the caldera, each with the height in meters where its houses begin: Oia, and then Fira, Firostefani and Imerovigli in one row. */
const RIM = [{ box: [36.4594, 25.3685, 36.4642, 25.387], above: 50 }, { box: [36.413, 25.4155, 36.4372, 25.4325], above: 165 }];
/** Oia's two churches with blue domes are missing from the map. Their models stand here, on [latitude, longitude, meters around it] that stay free of estimated houses. */
const CHURCHES = [36.46119, 25.37569, 13];
const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** A number from 0 to 1 that is always the same for a spot. */
const roll = (x, y) => { const q = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return q - Math.floor(q); };

/** Small houses for the steep parts of those villages that neither map has. From space these slopes are solid white, which is lime-washed roofs and terraces, so somebody's house stands there. Where each one stands is our estimate. `taken` are the outlines that are known, and `paths` the streets and stairs, which stay free. */
export function caveHouses({ box, above }, heightAt, whiteAt, taken, paths) {
  const [s, w, n, e] = box, cell = 12, grid = new Map(), key = (x, y) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`, add = (x, y, r) => (grid.get(key(x, y)) ?? grid.set(key(x, y), []).get(key(x, y))).push([x, y, r]);
  const flat = ([lon, lat]) => [(lon - w) * KX, (lat - s) * KY], within = ([lon, lat]) => lat > s - 0.0005 && lat < n + 0.0005 && lon > w - 0.0005 && lon < e + 0.0005;
  const dots = (line, r, closed) => line.forEach((p, i) => { const q = line[i + 1] ?? (closed ? line[0] : null); if (!q) return; const steps = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2)); for (let k = 0; k < steps; k++) add(p[0] + ((q[0] - p[0]) * k) / steps, p[1] + ((q[1] - p[1]) * k) / steps, r); });
  const rings = taken.filter((r) => r.some(within)).map((r) => r.map(flat));
  for (const r of rings) dots(r, 4.2, true);
  for (const p of paths) if (p.some(within)) dots(p.map(flat), 4.6, false);
  const free = (x, y) => { for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const [a, b, r] of grid.get(key(x + i * cell, y + j * cell)) ?? []) if (Math.hypot(a - x, b - y) < r) return false; return !rings.some((r) => r.reduce((on, [ax, ay], i) => { const [bx, by] = r[(i + 1) % r.length]; return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !on : on; }, false)); };
  const up = (x, y) => heightAt(s + y / KY, w + x / KX), out = [];
  for (let y = 0; y < (n - s) * KY; y += 3) for (let x = (y / 3) % 2 ? 1.5 : 0; x < (e - w) * KX; x += 3) {
    const lat = s + y / KY, lon = w + x / KX;
    if (whiteAt(lat, lon) < 225 || up(x, y) < above || !free(x, y)) continue;
    const fall = [up(x + 15, y) - up(x - 15, y), up(x, y + 15) - up(x, y - 15)], long = Math.hypot(...fall);
    // Steeper than 1 in 5 and not a sheer wall.
    if (long < 6 || long > 36) continue;
    const v = fall.map((q) => q / long), u = [v[1], -v[0]], a = 2.5 + 2 * roll(x, y), b = 2.4 + 0.7 * roll(y, x);
    // One spot in eight is a terrace.
    if (roll(x + 3, y + 7) < 0.125) { add(x, y, 4.6); continue; }
    out.push([[-a, -b], [a, -b], [a, b], [-a, b]].map(([i, j]) => [w + (x + u[0] * i + v[0] * j) / KX, s + (y + u[1] * i + v[1] * j) / KY]));
    // Houses touch their neighbors along the cliff and leave room for a terrace in front.
    for (const i of [-a, 0, a]) add(x + u[0] * i, y + u[1] * i, 1.5 + b);
  }
  return out;
}

/** Every house that OpenStreetMap lacks. Outlines without a name that OpenStreetMap or Microsoft drew around a whole flight of houses are cut into steps. */
async function roofs(buildings, box, { ground, say }) {
  const up = await glo30(box, say), found = terraces(unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3)), up), steps = [];
  for (let i = buildings.length - 1; i >= 0; i--) {
    const b = buildings[i], line = lineOf(b), t = b.tags;
    if (b.type !== "way" || t.building !== "yes" || t.name || t.amenity || t.man_made || t.aerialway || t.tourism || t["building:levels"] || line.length < 5) continue;
    const parts = terraces([{ ring: line.slice(0, -1) }], up);
    if (parts.length > 5) { steps.push(...parts); buildings.splice(i, 1); }
  }
  const [lat, lon, half] = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2, ((box[2] - box[0]) / 2) * KY], size = Math.round(half / 5), photo = await (await sentinelPhoto(DAY, [lat, lon], half, size)).raw().toBuffer();
  const whiteAt = (a, o) => { const x = Math.round(((o - lon) * KX + half) / 10), y = Math.round((half - (a - lat) * KY) / 10), at = (Math.min(size - 1, Math.max(0, y)) * size + Math.min(size - 1, Math.max(0, x))) * 3; return Math.min(photo[at], photo[at + 1], photo[at + 2]); };
  const taken = [...buildings.map(lineOf).filter((l) => l.length > 3), ...found.map((q) => q.ring), ...steps.map((q) => q.ring)], paths = ground.filter((g) => g.type === "way" && (g.tags?.highway || g.tags?.leisure === "swimming_pool")).map(lineOf);
  const [cy, cx, far] = CHURCHES, clear = ({ ring }) => ring.every(([o, a]) => Math.hypot((o - cx) * KX, (a - cy) * KY) > far);
  const small = RIM.flatMap((b) => caveHouses(b, up, whiteAt, taken, paths));
  say(`Cut ${steps.length} steps out of large outlines, and added ${small.length} small houses on the white slopes of the rim.`);
  return { added: 0, houses: [...found, ...steps, ...small.map((ring) => ({ ring }))].filter(clear) };
}

// Santorini is the rim of a drowned volcano. Its towns stand on cliffs up to 300 m high, so the ground is read from the sharpest open heights, 15 m apart.
// The map lacks many of the houses on the cliffs, so Overture's outlines fill them in. Nobody recorded heights. Houses here have one or two floors, so the usual ones are lower than elsewhere.
export default {
  box: [36.3, 25.28, 36.56, 25.56], ground: (box, say) => glo30(box, say), groundSource: GLO30, mountains: true, step: 15, roofs, usual: [4.5, 6, 7.5],
  // Churches are lime-washed too.
  stones: { "#cfc3ac": "#f3f1ec" },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};

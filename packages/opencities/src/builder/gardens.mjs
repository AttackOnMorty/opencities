// Hedges, shrubs, flower beds and tall grass. `npm run new` runs this, and `npm run gardens` reads them again. It writes only gardens.json, so nothing else about a place changes.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { LIMITS, pack, unpack } from "../engine/garden-kinds.mjs";
import { area, project, simplify } from "./geo.mjs";
import { grassFrom } from "./landcover.mjs";
import { overpass, RECENT } from "./net.mjs";
import { clip, join as joined } from "./shapes.mjs";
import { within } from "./standing.mjs";
import { groundFrom } from "./bridges.mjs";

const FILTERS = ['way["barrier"="hedge"]', 'way["natural"="shrubbery"]', 'way["landuse"="flowerbed"]', 'node["natural"="shrub"]'];
/** Where tall grass can be on the map, for a downloaded one. */
const FIELDS = ["way", "relation"].flatMap((k) => [`${k}["landuse"="meadow"]`, `${k}["natural"="grassland"]`, `${k}["leisure"="garden"]`]);
/** Meters from a tag such as "1.5", "1,5 m" or "6 ft", or nothing when it says something else or makes no sense. */
export function metersIn(tag, [least, most]) {
  const [, n, unit] = String(tag ?? "").trim().replace(",", ".").match(/^(\d+(?:\.\d+)?)\s*(m|ft|')?$/) ?? [];
  if (!n) return undefined;
  const v = Number(n) * (unit && unit !== "m" ? 0.3048 : 1);
  return v >= least && v <= most ? Math.round(v * 100) / 100 : undefined;
}
/** A closed line is usually a hedge around something. A narrow one is the outline of the hedge itself, such as a strip 2 m wide. */
export function filled(ring, tags) {
  if (tags.area) return tags.area === "yes";
  const long = ring.reduce((s, p, i) => s + Math.hypot(p[0] - ring[(i + 1) % ring.length][0], p[1] - ring[(i + 1) % ring.length][1]), 0), size = Math.abs(ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * y; }, 0)) / 2;
  return size / long < (long > 16 ? 1.2 : 0.5);
}

/** What the map says is planted, in order of its map id: [id, kind, line, height, width]. The last two are left out when the map has neither. */
export function gardensFrom(elements, { center, reach }) {
  const { exact: to, from } = project(center), out = new Map(), on = ([x, y]) => Math.max(Math.abs(x), Math.abs(y)) <= reach * 2;
  for (const { type, id, lat, lon, geometry, tags: t = {} } of elements) {
    if (t.indoor === "yes" || /^(roof|indoor|underground)$/.test(t.location ?? "") || Number(t.layer) < 0 || t.tunnel) continue;
    const bed = t.landuse === "flowerbed", bush = t.natural === "shrubbery", key = `${type[0]}${id}`;
    if (type === "node") {
      if (t.natural === "shrub" && Number.isFinite(lat) && on(to({ lat, lon }))) { const high = metersIn(t.height, LIMITS.high); out.set(key, [key, "shrub", pack([[lat, lon]]), ...(high ? [high] : [])]); }
      continue;
    }
    if (type !== "way" || (!bed && !bush && t.barrier !== "hedge") || !(geometry?.length > 1) || !geometry.every(Boolean)) continue;
    const line = geometry.map((p) => to(p)).map(([x, y]) => [x / 2, y / 2]), first = line[0], last = line[line.length - 1], closed = line.length > 3 && first[0] === last[0] && first[1] === last[1];
    if (!line.some(([x, y]) => on([x * 2, y * 2]))) continue;
    const area = closed && (bed || bush || filled(line.slice(0, -1), t));
    if ((bed || bush) && !closed) continue;
    const kept = simplify(line, 0.12), corners = area ? kept.slice(0, -1) : kept;
    if (corners.length < (area ? 3 : 2)) continue;
    const high = bed ? undefined : metersIn(t.height, LIMITS.high), wide = area ? undefined : metersIn(t.width, LIMITS.wide);
    out.set(key, [key, bed ? "bed" : area ? "block" : "hedge", pack(corners.map(([x, y]) => { const p = from([x * 2, y * 2]); return [p.lat, p.lon]; })), ...(high || wide ? [high ?? 0] : []), ...(wide ? [wide] : [])]);
  }
  return [...out.values()].sort((a, b) => (a[0][0] === b[0][0] ? Number(a[0].slice(1)) - Number(b[0].slice(1)) : a[0][0] < b[0][0] ? -1 : 1));
}

/** The outlines of the tall grass that `place.json` lists: [id, kind, line, height]. Holes and separate parts are in the same line, which runs to each one and back, so whoever counts its crossings finds them. */
export function tallFrom(elements, list, { center }) {
  return list.map(({ id, kind, high }) => {
    const line = outlineOf(elements.find((e) => idOf(e) === id), project(center));
    if (!line) throw new Error(`the map has no outline ${id}, which "tallGrass" lists`);
    return [id, kind, line, high];
  });
}
const idOf = (e) => `${e.type[0]}${e.id}`;
/** One line around every part and hole of a way or a relation. `half` cuts it to the map's square, in half meters. */
function outlineOf(e, { exact: to, from }, half) {
  const lines = !e ? [] : e.type === "way" ? [e.geometry] : (e.members ?? []).filter((m) => m.type === "way" && m.geometry).map((m) => m.geometry);
  const rings = joined(lines.map((l) => l.filter(Boolean).map((p) => to(p)))).filter((r) => r.length > 3 && r[0].every((v, i) => v === r.at(-1)[i])).map((r) => simplify(r, 4)).filter((r) => r.length > 3);
  const kept = half ? rings.map((r) => clip(r.slice(0, -1), half)).filter((r) => r && Math.abs(area(r)) > 100).map((r) => [...r, r[0]]) : rings;
  if (!kept.length) return null;
  const [start] = kept[0], line = kept.length > 1 ? kept.flatMap((r) => [...r, start]) : kept[0].slice(0, -1);
  return pack(line.map((p) => { const q = from(p); return [q.lat, q.lon]; }));
}

/** Where grass is cut or looked after, so it never grows wild. A park can be either, so there it takes a steeper hill. */
const MOWN = { leisure: /^(golf_course|pitch|garden|playground|dog_park|recreation_ground|sports_centre|stadium|track|miniature_golf)$/, landuse: /^(grass|cemetery|recreation_ground|village_green|flowerbed|farmland|orchard|vineyard|religious|education)$/, amenity: /^(school|kindergarten|college|university|grave_yard)$/, golf: /./, landcover: /^grass$/ };
const isMown = (t) => Object.entries(MOWN).some(([k, v]) => v.test(t[k] ?? ""));
const WILD = [...["way", "relation"].flatMap((k) => [...Object.entries(MOWN).filter(([, v]) => v.source !== ".").map(([key, v]) => `${k}["${key}"~"${v.source}"]`), `${k}["leisure"="park"]`, `${k}["natural"="grassland"]`])];
/** How steep a hill must be for its grass to be wild, in meters up for each meter along, and how steep in a park. Flat grass that the map says nothing about is more often a lawn. */
const HILLY = 0.06, STEEP = 0.2;
/** How far wild grass stays from a building and from a lawn, in meters. */
const YARD = 18, HEM = 4;

/** The wild grass of a place with dry summers: the open grassland on the map, and what satellites see as grass on hills that nobody mows. `up` is the ground's height at a spot in half meters, `homes` are the outlines of buildings, and `cover` reads the satellites' map. */
export async function wildFrom(elements, { center, reach, tallGrass = [], wildGrass }, { up = () => 0, homes = [], cover } = {}) {
  if (!wildGrass) return [];
  const p = project(center), { exact: to } = p, listed = new Set(tallGrass.map((g) => g.id)), named = elements.filter((e) => e.tags && e.type !== "node");
  const known = named.filter((e) => e.tags.natural === "grassland" && !isMown(e.tags) && !listed.has(idOf(e))).map((e) => [idOf(e), "wild", outlineOf(e, p, reach * 2), wildGrass.high]).filter(([, , line]) => line).sort(([a], [b]) => (a < b ? -1 : 1));
  const rings = (some) => some.flatMap((e) => { const line = outlineOf(e, p); return line ? [unpack(line).map(([lat, lon]) => to({ lat, lon }))] : []; });
  const mown = within(rings(named.filter((e) => isMown(e.tags) || listed.has(idOf(e))))), park = within(rings(named.filter((e) => e.tags.leisure === "park"))), home = within(homes);
  const around = (test, [x, y], far) => test([x, y]) || [0, 1, 2, 3, 4, 5, 6, 7].some((i) => test([x + 2 * far * Math.cos((i * Math.PI) / 4), y + 2 * far * Math.sin((i * Math.PI) / 4)]));
  const keep = (at) => {
    const q = to(at), [x, y] = q, d = 40;
    if (Math.max(Math.abs(x), Math.abs(y)) > reach * 2) return false;
    const slope = Math.hypot(up([x + d, y]) - up([x - d, y]), up([x, y + d]) - up([x, y - d])) / d;
    return slope >= HILLY && !around(mown, q, HEM) && !around(home, q, YARD) && (slope >= STEEP || !park(q));
  };
  const dLat = reach / 111320, dLon = dLat / Math.cos((center[0] * Math.PI) / 180);
  const seen = await grassFrom([center[0] - dLat, center[1] - dLon, center[0] + dLat, center[1] + dLon], keep, cover);
  return [...known, ...seen.map((r) => { const ring = r.map((q) => to(q)), kept = clip(ring.map((q) => q.map(Math.round)), reach * 2); return kept && pack(kept.map((q) => { const s = p.from(q); return [s.lat, s.lon]; })); }).filter(Boolean).map((line, i) => [`s${i + 1}`, "wild", line, wildGrass.high])];
}

/** Writes `gardens.json`. `extract` is a downloaded map, which saves asking at all. */
export async function addGardens(folder, say, { extract, read, cover } = {}) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), file = join(folder, "gardens.json"), [lat, lon] = place.center;
  const dLat = place.reach / 111320, dLon = dLat / Math.cos((lat * Math.PI) / 180), edges = [lat - dLat, lon - dLon, lat + dLat, lon + dLon], box = edges.map((n) => n.toFixed(5)).join(",");
  const tall = place.tallGrass ?? [], wild = place.wildGrass ? WILD : [], filters = [...FILTERS, ...wild], named = tall.map(({ id }) => `${id[0] === "r" ? "relation" : "way"}(${id.slice(1)});`).join("");
  const found = read ? await read(edges) : extract ? (await import("./extract.mjs")).readExtract(extract, [[...filters, ...(tall.length ? FIELDS : [])]], edges)[0] : await overpass(`[out:json][timeout:180];(${filters.map((f) => `${f}(${box});`).join("")}${named});out ${named || wild.length ? "" : "tags "}geom;`, { maxAge: RECENT });
  const scene = wild.length && existsSync(join(folder, "scene.json")) ? JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")) : null, height = groundFrom(scene?.hills);
  const homes = (scene?.buildings ?? []).map(([, , ...f]) => f.flatMap((x, i) => (i % 2 ? [] : [[x, f[i + 1]]])));
  const plants = [...gardensFrom(found, place), ...tallFrom(found, tall, place), ...(await wildFrom(found, place, { up: height, homes, cover }))];
  if (!plants.length) { if (existsSync(file)) rmSync(file); return say(`Gardens: the map has no hedges, shrubs, flower beds or tall grass in ${place.name}.`); }
  writeFileSync(file, `{"source":"OpenStreetMap contributors${plants.some(([id]) => id[0] === "s") ? "; ESA WorldCover 2021" : ""}","license":"ODbL","read":"${new Date().toISOString().slice(0, 10)}",${place.wildGrass ? `"rain":${place.wildGrass.rain.reduce((s, n) => s + n, 0)},` : ""}"plants":[\n${plants.map((p) => JSON.stringify(p)).join(",\n")}\n]}\n`);
  const n = (k) => plants.filter((p) => p[1] === k).length;
  say(`Gardens: ${n("hedge") + n("block")} hedges, ${n("bed")} flower beds and ${n("shrub")} shrubs in ${place.name}${tall.length ? `, and tall grass in ${tall.length}` : ""}${wild.length ? `, and ${n("wild")} patches of wild grass` : ""}.`);
}

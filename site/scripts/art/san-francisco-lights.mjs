// The moving lights of San Francisco after dark: places/us/san-francisco/lights.json.
//   BY=your-github-username node site/scripts/art/san-francisco-lights.mjs
// The Bay Lights hang on the vertical cables of the Bay Bridge's north side, and the crown of Salesforce Tower is one round screen.
// Where they stand comes from the map's own bridge and tower in scene.json. The pictures that they play are our own, drawn in code (engine/shows.ts), and not the artists' works.
import { readFileSync, writeFileSync } from "node:fs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";

const by = process.env.BY, folder = new URL("../../../places/us/san-francisco/", import.meta.url), read = (f) => JSON.parse(readFileSync(new URL(f, folder), "utf8"));
if (!by) throw new Error("Say whose work this is: BY=your-github-username node site/scripts/art/san-francisco-lights.mjs");
const { center } = read("place.json"), { decks, tapers, beams = [] } = read("scene.json"), { from } = project(center), n = (v, k) => Math.round(v * k) / k;
/** Half meters to a spot. */
const spot = ([x, y]) => { const { lat, lon } = from([x, y]); return [n(lat, 1e7), n(lon, 1e7)]; };
const pointsOf = ([, ...l]) => Array.from({ length: l.length / 3 }, (_, i) => l.slice(i * 3, i * 3 + 3));

// ---- The Bay Lights ----

/** Meters between two vertical cables: 30 feet, from https://npgallery.nps.gov/NRHP/GetAsset/NRHP/00000525_text */
const APART = 9.14;
const over = ([x, y]) => x > 6400 && x < 10200 && y > -2900 && y < 1700, long = (l) => { const p = pointsOf(l); return Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]); };
const cables = decks.filter((d) => d[0] < 2 && over(d.slice(1)) && long(d) > 5000).map(pointsOf), road = pointsOf(decks.filter((d) => d[0] > 15 && over([d.at(-3), d.at(-2)]) && long(d) > 5000)[0]);
// The cable to the northwest, on San Francisco's side.
const cable = cables.sort((a, b) => a[0][0] - a[0][1] - (b[0][0] - b[0][1]))[0];
const heightAt = (line, [x, y]) => {
  let best = [Infinity, 0];
  for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))), off = Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t); if (off < best[0]) best = [off, a[2] + (b[2] - a[2]) * t]; }
  return best[1];
};
// Where the map draws the vertical cables, the lights hang on them. They are its thin upright beams, in two rows, and the row to the northwest is lit.
const ropes = beams.filter(([, thick, x, y, , x2, y2]) => thick === 0.18 && x === x2 && y === y2 && over([x, y])).map(([, , x, y, low, , , high]) => [x, y, low / 2, high / 2]), mean = (k) => ropes.reduce((t, r) => t + r[k], 0) / ropes.length;
const [mx, my] = [mean(0), mean(1)], slope = ropes.reduce((t, r) => t + (r[0] - mx) * (r[1] - my), 0) / ropes.reduce((t, r) => t + (r[0] - mx) ** 2, 0);
const lines = ropes.filter(([x, y, low, high]) => y - my > slope * (x - mx) && high - low > 2).sort((a, b) => a[0] - b[0]).map(([x, y, low, high]) => [[...spot([x, y]), n(low, 10)], [...spot([x, y]), n(high, 10)]]);
let left = APART;
for (let i = 0; !ropes.length && i + 1 < cable.length; i++) {
  const [a, b] = [cable[i], cable[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
  for (; left < d; left += APART) {
    const t = left / d, at = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], top = (a[2] + (b[2] - a[2]) * t) / 2 - 1, low = heightAt(road, at) / 2 + 1;
    if (top - low > 2) lines.push([[...spot(at), n(low, 10)], [...spot(at), n(top, 10)]]);
  }
  left -= d;
}
const ups = lines.flat().map((p) => p[2]), film = { from: lines[0][0].slice(0, 2), to: lines.at(-1)[0].slice(0, 2), low: Math.floor(Math.min(...ups)), high: Math.ceil(Math.max(...ups)), shows: ["tides"], power: 1.8 };

// ---- Salesforce Tower ----

// The screen is the tower's own top, from the last floor that people use, 30 cm outside its glass.
const levels = tapers.find((t) => t.levels.at(-1)[0] > 640).levels.filter(([up]) => up >= 556), rings = levels.map(([, ...ring]) => pointsOf([0, ...ring.flatMap((v, i) => (i % 2 ? [v, 0] : [v]))]));
const middle = rings[0].reduce((m, p) => [m[0] + p[0] / rings[0].length, m[1] + p[1] / rings[0].length], [0, 0]);
const around = (ring) => [...ring, ring[0]].map(([x, y]) => { const d = Math.hypot(x - middle[0], y - middle[1]); return [x + ((x - middle[0]) / d) * 0.6, y + ((y - middle[1]) / d) * 0.6]; });
const whole = around(rings[0]).reduce((sum, p, i, all) => (i ? sum + Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) / 2 : 0), 0);
const crown = { points: levels.flatMap(([up], i) => around(rings[i]).map((p) => [...spot(p), n(up / 2, 10)])), cols: rings[0].length + 1, wide: n(whole, 1), high: (levels.at(-1)[0] - levels[0][0]) / 2, shows: ["surf", "flock"], hold: 40, power: 0.85, add: true, night: true, foot: spot(middle) };

writeFileSync(new URL("lights.json", folder), JSON.stringify({
  by,
  sources: ["https://illuminate.org/projects/thebaylights/", "https://www.ktvu.com/news/bay-bridge-light-show-return-dazzling-upgraded-display", "https://en.wikipedia.org/wiki/The_Bay_Lights", "https://npgallery.nps.gov/NRHP/GetAsset/NRHP/00000525_text", "https://salesforcetower.com/artwork/", "https://www.jimcampbell.tv/portfolio/day-for-night"],
  notes: "The Bay Lights came back on March 20, 2026: white lights 30 cm apart on the vertical cables of the north side. Where the cables hang is worked out from their spacing, 30 feet. Salesforce Tower shows low, soft moving pictures in color on its top six floors, made from the day's films of the city. What the lights play here is drawn for this map in the same spirit, and is not a copy of Leo Villareal's or Jim Campbell's work.",
  films: [film], strings: lines.map((line) => ({ line, step: 0.3, size: 0.44, colors: ["#ffffff"], film: 0 })), panels: [crown],
}));
console.log(`${lines.length} cables with lights from ${film.low} to ${film.high} m, and a crown ${crown.wide} m around and ${crown.high} m high`);

import { GEDTM, bareGround, townGround } from "../gedtm.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

const K = 111320;

/** Shapes that a satellite saw in two swimming pools and in a pond on a plaza, where the map has no building. */
const IN_WATER = [[-32.872032, -68.787212], [-32.799911, -68.759152], [-32.876183, -68.841578]];
export const afloat = (p) => p.ring?.some(([lon, lat]) => IN_WATER.some(([a, b]) => Math.hypot((lat - a) * K, (lon - b) * K * Math.cos((a * Math.PI) / 180)) < 8));

/** Houses that the map lacks, and Google's satellite heights of 2023 for every building without a height or floors on the map. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "97_EPSG_32719_2023_06_30.json", zone: 19, south: true }, box);
  return { added: addTops(buildings, at), houses: withTops(pieces.filter((p) => !afloat(p)), at) };
}

/** Wide roofs that the world's heights took for ground, which put false hills under them, by their way on OpenStreetMap. Each is a box: its middle, the angle of its long side in degrees from the east, and its length and width in meters. */
const WIDE_ROOFS = [
  [-32.827798, -68.79846, 89, 157, 61], // 95171148, the airport's terminal
  [-32.929118, -68.855937, 3, 181, 319], // 162861947, a hypermarket
  [-32.934482, -68.741798, 60, 272, 176], // 163964688, an industrial hall
  [-32.906882, -68.838677, 8, 74, 100], // 189353687, a hall
  [-32.907954, -68.83866, 4, 54, 124], // 200167164, the hall south of it
  [-32.939226, -68.777661, 75, 87, 94], // 188593758, a hall
  [-32.945711, -68.764195, 64, 90, 70], // a row of halls that only the satellite outlines have
];
/** How far around a roof its hill is taken off whole, and where the land's own height begins again, in meters. */
const FLAT = 25, EDGE = 90;
/** An open sports ground on a hillside, 1587635895, as the same kind of box. Its higher side buried the stands, so it is cut down to the middle height of the box's own edge, and the hillside begins again within 50 m. */
const ON_A_HILLSIDE = [-32.884208, -68.863724, 78, 148, 139], CUT = 50;

/** Lowers the ground under those roofs to the slope of the land around them, and the higher side of that sports ground to its middle height. */
export const leveled = (ground) => lowered(WIDE_ROOFS.reduce((under, box) => lowered(under, box, { flat: FLAT, edge: EDGE, past: EDGE }), ground), ON_A_HILLSIDE, { flat: 0, edge: CUT, past: 0, level: true });

/** Lowers the ground in one box to the plane closest to 32 spots `past` meters outside it, or to their middle height if it should be `level`. It is lowered whole up to `flat` meters around the box, and not at all from `edge`. */
function lowered(under, [lat0, lon0, angle, long, wide], { flat, edge, past, level: even }) {
  const kx = K * Math.cos((lat0 * Math.PI) / 180), c = Math.cos((angle * Math.PI) / 180), s = Math.sin((angle * Math.PI) / 180);
  const around = Array.from({ length: 32 }, (_, i) => (i * Math.PI) / 16 + 0.05).map((a) => {
    const u = Math.sign(Math.cos(a)) * (long / 2) + past * Math.cos(a), v = Math.sign(Math.sin(a)) * (wide / 2) + past * Math.sin(a);
    return [u, v, under(lat0 + (u * s + v * c) / K, lon0 + (u * c - v * s) / kx)];
  }).filter(([, , z]) => z !== null);
  if (around.length < 32) return under;
  // The spots lie evenly on both sides, so each slope can be found alone.
  const sum = (f) => around.reduce((n, q) => n + f(q), 0), level = sum(([, , z]) => z) / 32, along = even ? 0 : sum(([u, , z]) => u * z) / sum(([u]) => u * u), aside = even ? 0 : sum(([, v, z]) => v * z) / sum(([, v]) => v * v);
  return (lat, lon) => {
    const z = under(lat, lon), x = (lon - lon0) * kx, y = (lat - lat0) * K, u = x * c + y * s, v = y * c - x * s;
    const far = Math.hypot(Math.max(0, Math.abs(u) - long / 2), Math.max(0, Math.abs(v) - wide / 2));
    if (z === null || far >= edge) return z;
    const t = Math.min(1, (edge - far) / (edge - flat));
    return z + Math.min(0, level + along * u + aside * v - z) * t * t * (3 - 2 * t);
  };
}

/** The same ground around one spot, for `finer`: from meters east and north of it. */
const close = async ([lat, lon], half) => {
  const dy = half / K, kx = K * Math.cos((lat * Math.PI) / 180), at = leveled(await bareGround([lat - dy, lon - half / kx, lat + dy, lon + half / kx]));
  return (x, y) => at(lat + y / K, lon + x / kx) ?? undefined;
};

// Mendoza lies at about 750 m, on a dry plain that rises to the first hills of the Andes in the west. No open laser scan covers it.
export default {
  box: [-33.03, -68.99, -32.75, -68.7], roofs, lighter: { stray: 6, least: 40 }, step: 50, mountains: true,
  ground: async (box, say, ways, options) => leveled(await townGround(box, say, ways, options)), groundSource: { ...GEDTM, used: "Ground heights, with the land under wide roofs laid on the slope around them, and one sports ground cut into its hillside" },
  // Squares of 50 m, drawn as two triangles, stood up to 1.5 m above the ends of these bridges on uneven slopes: two of the Panamericana's, a ramp to it, one by the Acceso Este, and one in Godoy Cruz.
  finer: { spots: [[-32.98035, -68.88665, 110], [-32.99465, -68.90135, 80], [-32.8951, -68.83292, 50], [-32.9446, -68.86585, 160]], read: close },
  // Street trees, gardens and vineyards that nobody has mapped. November 27, 2026 had no clouds, late in spring.
  // The size of the plots is typical, not measured.
  greenery: { plot: [150, 90], tile: 15, day: "S2A_MSIL2A_20261127T142801_R053_T19HED_20261127T222514", cover: ["ESA_WorldCover_10m_2021_v200_S33W069", "ESA_WorldCover_10m_2021_v200_S36W069"],
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};

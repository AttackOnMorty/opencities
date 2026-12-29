import { METERS, inside } from "../geo.mjs";
import { SPAIN, SPAIN_TOPS, spainGround, spainRoofs } from "../spain.mjs";

/** Drawn roughly by hand around the walls of the Alcazaba, and around Gibralfaro with the long walls that climb to it, as [longitude, latitude]. */
const CASTLES = [
  [[-4.41615, 36.72188], [-4.41476, 36.72188], [-4.41476, 36.72122], [-4.41606, 36.72063], [-4.41648, 36.72024], [-4.41716, 36.72063], [-4.41688, 36.72103], [-4.41648, 36.72103]],
  [[-4.41297, 36.72402], [-4.41038, 36.72402], [-4.41038, 36.72331], [-4.41149, 36.72274], [-4.41297, 36.72265], [-4.4149, 36.72164], [-4.4152, 36.72188], [-4.41297, 36.72295]],
];
/** Leaves out walls and towers that the laser scan took for houses. `site/scripts/art/malaga.mjs` draws them. */
export const outsideWalls = (houses) => houses.filter(({ ring }) => { const q = [0, 1].map((k) => ring.reduce((t, p) => t + p[k], 0) / ring.length); return !CASTLES.some((c) => inside(q, c)); });

const measured = spainRoofs(30);
const roofs = async (...all) => { const got = await measured(...all); return { ...got, houses: outsideWalls(got.houses) }; };

/** The bare ground around one spot, for `finer`: from meters east and north of it. */
const close = async ([lat, lon], half) => {
  const dy = half / METERS, kx = METERS * Math.cos((lat * Math.PI) / 180), at = await spainGround([lat - dy, lon - half / kx, lat + dy, lon + half / kx]);
  return (x, y) => at(lat + y / METERS, lon + x / kx) ?? undefined;
};

// Málaga lies on a small plain between the sea and steep hills. OpenStreetMap has most of its buildings, but few of their heights.
export default {
  box: [36.63, -4.54, 36.815, -4.31], roofs, source: SPAIN_TOPS, ground: spainGround, groundSource: SPAIN,
  // Streets climb the hills of the east and north, and the Castle of Gibralfaro stands 130 m over the harbor. The survey left bridges over the bed of the Guadalmedina.
  whole: true, calm: true, step: 16, hilly: true,
  // The seats of the Roman theatre are cut into the slope under the Alcazaba, and both castles stand on terraces.
  finer: { spots: [[36.72115, -4.4160, 130], [36.7233, -4.4118, 130]], read: close },
  // April 4, 2026 had no clouds, at the end of the rains. By June the grass is dry and brown. The glitter on the sea looks like leaves, so nothing grows on water.
  greenery: { day: "S2A_MSIL2A_20260404T105711_R094_T30SUF_20260404T175010", cover: ["ESA_WorldCover_10m_2021_v200_N36W006"], dry: true,
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
};

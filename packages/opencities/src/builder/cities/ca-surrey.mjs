import { readFileSync } from "node:fs";
import { LIDARBC } from "../lidarbc.mjs";
import { OVERTURE } from "../valley.mjs";
import { leafy } from "../leafy.mjs";
import { CONE, ROUND } from "../../engine/tree-shapes.mjs";

// Surrey, British Columbia, around City Centre, with the Fraser River and the old middle of New Westminster on its far bank. LidarBC flew it in 2024 and 2025.
// `moved` was measured on the walls of 44,084 buildings: the map lies this far east and north of the same roofs in the scan. By neighborhood it runs from 0.25 m east to 1 m west.
// Half the light goes through the edges of the glass tower of Central City. Its roof is at 101 m. Building B of the Metro apartments has its roof at 19.6 m, but the fit drew it at 7.5 m.
// Buildings that neither OpenStreetMap nor Microsoft's outlines have. Their corners are read off the province's scan.
const seen = JSON.parse(readFileSync(new URL("./ca-surrey-scanned.json", import.meta.url), "utf8")).buildings;
const scan = leafy({ seen, zone: 10, moved: [0, -0.25], since: 2024, known: new Map([[450312789, 101], [1254536501, 19.6]]) });
const roll = (n) => { const x = Math.sin((n % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };

// The Riverview Bridge was unfinished when the scan was flown. Its four lines, for the two roads and the two paths, join what was built of its ends, and their heights in between are estimated, in meters above the sea.
const RIVERVIEW = {
  west: [[49.20964, -122.896917, 43.2], [49.209484, -122.896464, 43.6], [49.208088, -122.8924, 49.0], [49.207195, -122.8898, 42.0], [49.207194, -122.889797, 42.0], [49.206941, -122.889077, 39.9], [49.206382, -122.887484, 35.3]],
  east: [[49.209506, -122.8962, 43.8], [49.208191, -122.8924, 49.0], [49.207291, -122.8898, 42.0], [49.207271, -122.889743, 41.8], [49.206426, -122.887282, 35]],
  path: [[49.209643, -122.896339, 43.7], [49.208264, -122.8924, 49.0], [49.207353, -122.8898, 42.0], [49.207321, -122.889708, 41.7], [49.206571, -122.887598, 35.7]],
  path2: [[49.209599, -122.89695, 43.2], [49.20802, -122.8924, 49.0], [49.207118, -122.8898, 42.0], [49.206275, -122.887372, 35.0]],
};

export default {
  box: [49.13, -122.94, 49.25, -122.755], mostTrees: 60000, ground: scan.ground, whole: true, step: 16, hilly: true, joins: true, rails: true, roofs: scan.roofs, bridges: scan.bridges, footbridges: RIVERVIEW,
  groundSource: { ...LIDARBC, used: "Bare ground, bridges, and heights and shapes of roofs, from the surveys of 2024 and 2025" },
  source: OVERTURE,
  // The taller a tree, the more often it is a Douglas fir or a cedar. Which ones is a guess.
  trees: { source: { ...LIDARBC, used: "Positions and heights of trees" }, read: async (box) => (await scan.trees({ most: 60000 })(box)).map((t, k) => ({ ...t, shape: roll(k * 7 + 3) < (t.tall < 12 ? 0.15 : t.tall < 22 ? 0.35 : 0.7) ? CONE : ROUND })), every: true },
};

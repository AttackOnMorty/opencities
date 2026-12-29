import { GROUND, SURFACE, swissBridges, swissGround, swissRoofs, swissTrees } from "../switzerland.mjs";

/** The survey flew here in May 2022 and in early spring 2025, so one photo has leaves and the other shows which trees stay green. */
const SUMMER = 2022, WINTER = 2025;

// Zurich. The national laser scan of 2024 has the roofs, the bridges and the treetops, and the bare ground is from 2026.
// The town lies between long wooded hills, so they are all kept, and the lake runs on past the map's edge.
export default {
  box: [47.3, 8.43, 47.45, 8.65], ground: swissGround, whole: true, step: 20, mountains: true, calm: true, blueLakes: true, groundSource: { ...GROUND, used: "Bare ground" },
  roofs: (buildings, box, more) => swissRoofs(buildings, box, { ...more, photo: { before: SUMMER } }), source: { ...SURFACE, used: "Heights and shapes of roofs, towers that the map has no sections for, and how high bridges stand" },
  bridges: swissBridges,
  trees: { whole: true, every: true, read: (box) => swissTrees(box, { summer: SUMMER, winter: WINTER, say: console.log }), source: { ...SURFACE, used: "Positions and heights of trees" } }, mostTrees: 110000,
};

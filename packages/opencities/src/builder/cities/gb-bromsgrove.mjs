import { EA, englandDecks, englandGround, englandRoofs, englandTrees } from "../england.mjs";

// Bromsgrove, a market town in a shallow valley below the Lickey Hills. The laser scan measures its bare ground, roofs, raised roads and trees.
export default {
  box: [52.293, -2.122, 52.3699, -1.996], ground: englandGround, whole: true, hilly: true, step: 10, joins: true, roofs: englandRoofs, bridges: englandDecks,
  source: { ...EA, used: "Bare ground, and heights and shapes of roofs" },
  trees: { source: { ...EA, used: "Positions and heights of trees" }, read: (box) => englandTrees(box, { most: 60000 }) },
};

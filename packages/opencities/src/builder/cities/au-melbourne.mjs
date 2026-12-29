import { AUSTRALIA, australiaGround } from "../australia.mjs";
import { CANOPIES, FOOTPRINTS, MELBOURNE, melbourneRoofs, melbourneTrees, TREES } from "../melbourne.mjs";

// Melbourne. The city's own data ends at the council's border, so in Fitzroy, Richmond, South Melbourne and the other suburbs around it most heights are typical ones.
export default {
  box: MELBOURNE, ground: australiaGround, groundSource: AUSTRALIA, hilly: true, towers: true, mostTrees: 110_000,
  roofs: melbourneRoofs, source: FOOTPRINTS,
  trees: { read: melbourneTrees, source: TREES, also: () => [CANOPIES], measured: true },
};

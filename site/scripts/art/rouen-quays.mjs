// node site/scripts/art/rouen-quays.mjs
// Each landing has a local frame. x follows the quay upstream, z runs
// towards the left bank, and zero is the river surface. See SOURCES.md.
import { mkdirSync, writeFileSync } from "node:fs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, round, shape } from "./tools.mjs";
import { portable } from "./rouen.mjs";

const navy = "paint #243e56", black = "metal #333c41", silver = "metal #bac3c5", white = "paint #f4f1e4";
const grey = "metal #78858b", red = "paint #c75938", amber = "lamp #ffdf97", yellow = "paint #efbb42";
const planks = "paint #ab9171", green = "paint #52746b", glass = "glass #46738a", sides = [-1, 1];

function landing(right) {
  const g = shape();
  const post = (m, x, z, r, a, b) => g.skin(m, [round(r, a, 10, x, z), round(r, b, 10, x, z)]);
  function railing(x1, z1, x2, z2, y1, y2 = y1, color = silver) {
    const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 1.8);
    for (let i = 0; i <= n; i++) {
      const t = i / n, y = y1 + (y2 - y1) * t;
      g.box(color, x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, 0.065, 0.065, y, y + 1);
    }
    for (const h of [0.47, 1]) g.bar(color, [x1, y1 + h, z1], [x2, y2 + h, z2], 0.068);
  }
  function pontoon(x, z, length, width, end, high) {
    const r = length / 2, k = Math.sign(end - z), front = z - k * width / 2, back = z + k * width / 2;
    g.box(black, x, z, length, width, -0.5, 0.83);
    g.box(right ? green : silver, x, z, length + 0.2, width + 0.12, 0.83, 1.14);
    for (let t = -r + 1; t < r; t += 3) {
      g.box(black, x + t, front, 0.54, 0.3, 0.14, 1.02);
      g.box(yellow, x + t, front, 0.56, 0.31, 0.9, 1.04);
    }
    for (const side of sides) {
      const edge = x + side * (r - 0.3), step = x + side * r * 0.37;
      railing(edge, back, edge, front, 1.14);
      railing(edge, back, step + side * 1.36, back, 1.14);
      railing(x, back, step - side * 1.36, back, 1.14);
      g.bar(grey, [step, 1.01, back], [step, high - 0.13, end], 2.7, 0.27);
      for (const k of sides) railing(step + k * 1.27, back, step + k * 1.27, end, 1.14, high);
      for (const t of [0.56, 0.91]) {
        const u = x + side * r * t;
        post(black, u, front + k * 0.54, 0.16, 1.14, 1.56);
        post(black, u, front + k * 0.54, 0.25, 1.56, 1.66);
      }
      post(grey, edge, back, 0.14, 1.14, 5);
      post(amber, edge, back, 0.23, 5, 5.41);
      post(black, edge, back, 0.29, 5.41, 5.51);
    }
  }

  // Rounded shoulders, parallel sides and a finer bow. Each section
  // widens from below the waterline to the rubbing strake.
  function hull(x, z, length, width, top, color) {
    const plan = [[-1, 0.47], [-0.95, 0.87], [-0.8, 1], [0.67, 1], [0.83, 0.89], [0.94, 0.58], [1, 0.12]];
    const ring = (y, a, b) => sides.flatMap((k) =>
      (k < 0 ? plan : plan.toReversed()).map(([u, v]) => [x + u * length * a / 2, y, z - k * v * width * b / 2]));
    g.skin(color, [ring(-0.74, 0.87, 0.83), ring(top - 0.24, 1, 1)]);
    g.skin(black, [ring(top - 0.24, 1.006, 1.03), ring(top - 0.1, 1.006, 1.03)]);
    g.skin(white, [ring(top - 0.1, 1, 1), ring(top, 1, 1)]);
    g.skin(planks, [ring(top + 0.02, 0.98, 0.97)]);
    for (const k of sides) for (let t = -0.35; t < 0.38; t += 0.14)
      post(black, x + t * length, z + k * width / 2, 0.17, 0.19, top + 0.1);
  }
  function cabin(x, z, length, width, base, trim) {
    g.box(white, x, z, length, width, base, base + 0.66);
    g.box(glass, x, z, length, width, base + 0.66, base + 2.01);
    const n = Math.ceil(length / 1.64);
    for (const k of sides) {
      for (let i = 0; i <= n; i++) g.box(white, x + length * (i / n - 0.5), z + k * width / 2, 0.11, 0.08, base + 0.65, base + 2.02);
      for (const d of [-0.18, 0.18]) g.box(white, x + k * length / 2, z + d * width, 0.08, 0.1, base + 0.65, base + 2.03);
      g.box(amber, x, z + k * (width / 2 + 0.05), length, 0.075, base + 1.93, base + 2.01);
    }
    g.box(trim, x, z, length + 0.36, width + 0.35, base + 2.01, base + 2.18);
    g.box(white, x, z, length + 0.29, width + 0.3, base + 2.18, base + 2.28);
  }
  function mast(x, z, h) {
    post(white, x, z, 0.085, h, h + 1.83);
    g.box(silver, x, z, 0.13, 1.83, h + 1.02, h + 1.12);
    post(amber, x, z, 0.125, h + 1.83, h + 2.01);
    for (const k of sides) post(k < 0 ? red : green, x, z + k * 0.84, 0.1, h + 1.12, h + 1.29);
  }
  if (right) {
    pontoon(0, -4.4, 66, 8.6, -23.6, 2.1);
    // Two decks, an open seating area and a raised wheelhouse.
    hull(-1, 5.3, 35, 8.2, 1.45, navy);
    cabin(-2.4, 5.3, 24.9, 6.78, 1.45, navy);
    cabin(6.6, 5.3, 5.2, 4.6, 3.73, red);
    mast(5, 5.3, 6.01);
    for (const side of sides) {
      railing(-14.8, 5.3 + side * 3.49, 9.9, 5.3 + side * 3.49, 3.73);
      railing(-15, 5.3 + side * 3.94, 10, 5.3 + side * 3.94, 1.45, 1.45, white);
      for (let x = -13.9; x < 3.1; x += 1.42) {
        g.box(white, x, 5.3 + side * 1.88, 0.35, 2.15, 3.73, 4.17);
        g.box(red, x - 0.15, 5.3 + side * 1.88, 0.14, 2.16, 4.17, 4.5);
      }
      g.bar(black, [side * 14 - 1, 1.54, 3], [side * 19, 1.46, -0.65], 0.08);
    }
  } else {
    pontoon(4, 15, 24.6, 4, 29, 3.14);
    // The local shuttle at its landing.
    hull(6, 10.1, 12.8, 4.8, 1.08, green);
    cabin(5.8, 10.1, 8.8, 4.04, 1.08, green);
    for (let i = 0; i < 6; i++) g.box(navy, 2.37 + i * 1.31, 10.1, 1.22, 3.68, 3.36, 3.42);
    mast(9.7, 10.1, 3.36);
    // A long covered hold, stern accommodation, hatch covers and coamings.
    hull(86, 4.1, 66, 8.45, 1.67, black);
    cabin(61.5, 4.1, 9, 7.18, 1.67, red);
    cabin(63.3, 4.1, 3.5, 5.21, 3.95, navy);
    mast(62.1, 4.1, 6.23);
    g.box(red, 89.2, 4.1, 43.5, 7.41, 1.67, 2.29);
    for (let i = 0; i < 15; i++) {
      const x = 68.9 + i * 2.9;
      for (const k of sides) g.bar(silver, [x, 2.33, 4.1 + k * 3.58], [x, 2.76, 4.1], 2.84, 0.17);
    }
    for (const k of sides) {
      railing(57, 4.1 + k * 3.96, 66.8, 4.1 + k * 3.96, 1.67);
      g.bar(black, [86 + k * 26, 1.76, 7.95], [86 + k * 32, 2.39, 19.5], 0.095);
      post(black, 86 + k * 32, 19.5, 0.27, 0.3, 2.49);
      post(yellow, 86 + k * 32, 19.5, 0.38, 2.49, 2.6);
    }
  }
  return g.turn(right ? -23 : -20.4);
}

mkdirSync(".cache", { recursive: true });
const map = project([49.4402, 1.095]);
for (const [id, name, building, east, north, right] of [
  ["jean-ango", "Embarcadère Jean Ango", "w61459868", -1690, 347, true],
  ["ponton-107", "Ponton 107 RG", "w1373009901", -1600, 144, false],
]) {
  const file = ".cache/" + id + ".glb", { lat, lon } = map.from([east * 2, north * 2]);
  writeFileSync(file, portable(glb(landing(right)), name, "and BD ORTHO"));
  await addLandmark("places/fr/rouen", file, {
    id, name, building, by: "omartineau", at: [lat, lon], open: true,
    source: "https://geoservices.ign.fr/bdortho", credit: "IGN, BD ORTHO", license: "CC-BY-4.0",
    notes: "Drawn in site/scripts/art/rouen-quays.mjs from the OpenStreetMap pier and IGN orthophoto. The vessels are generic examples at their moorings. Colours, equipment, waterline and gangway heights are estimates. See SOURCES.md.",
  }, console.log);
}

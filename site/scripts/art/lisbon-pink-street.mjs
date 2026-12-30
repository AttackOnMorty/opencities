// The pink asphalt of Rua Nova do Carvalho, "Pink Street", in Lisbon.
//   BY=your-github-username node --experimental-strip-types site/scripts/art/lisbon-pink-street.mjs
// Drawn after openly licensed photos, listed in places/pt/lisbon/SOURCES.md.
import { along, paver } from "./paving.mjs";
import { picture, ribbon, roll, wrap } from "./ribbon.mjs";

const place = paver("places/pt/lisbon", "lisbon-pink-street.mjs");
// The part without cars, from Travessa dos Remolares through the arch under Rua do Alecrim to the last house before Travessa do Corpo Santo.
const street = along([[2169.5, -186.6], [2204, -203], [2213.7, -208], [2223, -209.6], [2258, -199.3]]), HALF = 3.3, PINK = 1.9, BAND = 0.3;
function pink(s, v) {
  const off = Math.abs(v - HALF);
  if (off < PINK) { const t = 0.95 + 0.1 * roll(Math.floor(s * 60), Math.floor(v * 60)); return [214, 92, 152].map((c) => c * t); }
  if (off < PINK + BAND) return [206, 203, 194];
  const x = s / 0.1, y = v / 0.1, joint = Math.min(wrap(x, 1), wrap(y, 1)) < 0.12;
  return [150, 146, 137].map((c) => c * (joint ? 0.74 : 0.84 + 0.3 * roll(Math.floor(x), Math.floor(y))));
}
const paint = await picture({ long: 4, wide: 2 * HALF, pixels: [480, 792], color: pink, surface: "paint" });
await place.model({
  at: street.at(street.long / 2, 0), id: "pink-street", name: "Pink Street", building: "w96358448",
  notes: "The pink asphalt of Rua Nova do Carvalho. It covers the part without cars on the map, through the arch under Rua do Alecrim. Openly licensed photos show pink on both sides of the arch and under it. The color is from them too. The width of the pink, 3.8 m between two white bands, is estimated from people in them and from the 8 m between the houses. Left out: the white lines across it, which only older photos show, and the umbrellas, terraces, signs and posts.",
}, (to) => ribbon(to, street, paint, { from: 0, to: street.long, u0: -HALF, u1: HALF, up: 0.08, across: 4, edge: "stone #8b8982", plain: "plain #cf6097" }));
for (const u of [-1.6, 1.6]) place.hold(street, 1.8, street.long - 1.8, u, 1.8, 0.065);
place.finish("Paving of Pink Street");

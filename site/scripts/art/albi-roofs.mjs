// Two landmarks of Albi whose roofs are read from IGN's laser scan: the Palais de la Berbie, home of the Musée Toulouse-Lautrec, and the Grand Théâtre des Cordeliers.
//   BY=your-github-username node site/scripts/art/albi-roofs.mjs
// Outlines from OpenStreetMap, heights and roofs from LiDAR HD and BD ORTHO (IGN, Licence Ouverte 2.0). Wall colors are estimated from openly licensed photos, which SOURCES.md lists.
import fs from "node:fs";
import { scanned } from "./scanned.mjs";

const BY = process.env.BY; if (!BY) { console.error("Set BY to your GitHub username"); process.exit(1); }
const LANDMARKS = [
  // The keep and the towers are nearly blind walls of brick.
  { id: "r3243408", name: "Palais de la Berbie", box: [43.9285, 2.1412, 43.9303, 2.1442], how: { most: 90, gain: 45, wall: "#a9674e", windows: "separate", tiled: true }, blind: 24, photo: "https://commons.wikimedia.org/w/index.php?curid=83679451", said: "The windows are the site's own." },
  { id: "w266854937", name: "Grand Théâtre des Cordeliers", box: [43.9231, 2.1432, 43.9246, 2.1453], how: { most: 14, gain: 200, wall: "#b07a52", windows: "none" }, blind: 0, photo: "https://api.panoramax.xyz/api/search?ids=246cf12f-ecde-4aac-b8cf-fcbe8a896dc4", said: "The metal mesh around it is drawn as plain walls." },
];
for (const { id, name, box, how, blind, photo, said } of LANDMARKS) {
  const scan = await scanned(box), { sections, foot, left } = scan.shape(id, how);
  for (const s of sections) if (s.top > blind) s.windows = "none";
  fs.writeFileSync(new URL(`../../../places/fr/albi/buildings/${id}.json`, import.meta.url), `${JSON.stringify({ id, name, by: BY, facts: {}, shapeSources: ["https://geoservices.ign.fr/lidarhd", `https://www.openstreetmap.org/${id[0] === "w" ? "way" : "relation"}/${id.slice(1)}`, photo],
    notes: `Made by site/scripts/art/albi-roofs.mjs. Each roof is read from IGN's laser scan, LiDAR HD, and the walls stand on the outline from OpenStreetMap. The color of the walls is estimated from an open photo. ${said}`, sections }, null, 1)}\n`);
  console.log(name, sections.length, "sections, street at", foot.toFixed(1), "m, usual error", left.toFixed(2), "m, tallest", Math.max(...sections.map((s) => s.top)));
}

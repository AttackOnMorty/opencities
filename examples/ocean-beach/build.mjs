// Builds the west end of San Francisco: Ocean Beach, Golden Gate Park's west half, the Outer Richmond, the Outer Sunset and Lands End.
//
//   node examples/ocean-beach/build.mjs SanFrancisco.osm.pbf
//
// The photos, treetops and street trees come from data/, which fetch.mjs downloads. README.md says more.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import sharp from "sharp";
import { addAbout } from "../../packages/opencities/src/builder/about.mjs";
import { addFurniture } from "../../packages/opencities/src/builder/furniture.mjs";
import { addGardens } from "../../packages/opencities/src/builder/gardens.mjs";
import { hillsFor } from "../../packages/opencities/src/builder/ground.mjs";
import { measure } from "../../packages/opencities/src/builder/measure.mjs";
import { addPostboxes } from "../../packages/opencities/src/builder/postboxes.mjs";
import { refreshRoads } from "../../packages/opencities/src/builder/refresh.mjs";
import { addRoadFacts } from "../../packages/opencities/src/builder/road-facts.mjs";
import { buildScene, halfOf, readMap } from "../../packages/opencities/src/builder/scene.mjs";
import { addSigns } from "../../packages/opencities/src/builder/signs.mjs";
import { addStreet } from "../../packages/opencities/src/builder/street.mjs";
import { roadsIn } from "../../packages/opencities/src/builder/streets.mjs";
import { addTrains } from "../../packages/opencities/src/builder/trains.mjs";

const extract = process.argv[2], folder = fileURLToPath(new URL(".", import.meta.url)).replace(/\/$/, ""), data = join(folder, "data"), say = console.log;
if (!extract) throw new Error("Say which map file to read: node examples/ocean-beach/build.mjs SanFrancisco.osm.pbf");
const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), { center, reach } = place, half = halfOf(reach);
const save = (name, content) => writeFileSync(join(folder, name), content);

/** Where the aerial photo shows a treetop, by half meters from the center. */
async function treetops() {
  const file = join(data, "treetops.png");
  if (!existsSync(file)) return null;
  const { data: dots, info } = await sharp(file).toColourspace("b-w").extractChannel(0).raw().toBuffer({ resolveWithObject: true });
  return ([x, y]) => dots[Math.floor((half - y / 2) / 2) * info.width + Math.floor((x / 2 + half) / 2)] > 127;
}
const planted = existsSync(join(data, "street-trees.json.gz")) ? JSON.parse(gunzipSync(readFileSync(join(data, "street-trees.json.gz")))) : [];

const models = existsSync(join(folder, "models")) ? readdirSync(join(folder, "models")).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(folder, "models", f), "utf8"))) : [];
const map = await readMap(center, reach, "city", { trees: true, extract });
const { hills, relief } = await hillsFor(center, half, 24, { keep: true, say });
// Every house fits, so each keeps its own outline.
const { scene, facts, trees, counts } = buildScene({ center, reach, kind: "city", map, hills, models, canopy: await treetops(), planted, most: 44_200 });
Object.assign(place, { counts, relief: Math.round(relief), built: new Date().toISOString().slice(0, 10) });
delete place.measured;
place.sources = place.sources.filter((s) => !/laser scan/.test(s.used ?? ""));
save("place.json", JSON.stringify(place, null, 2) + "\n");
save("scene.json", JSON.stringify(scene));
save("trees.bin", trees);
save("facts.json", `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
say(counts);

const measured = await measure(folder, say, { canopyFor: treetops });
measured.save();
say(measured.counts, "probably newer than the scan:", measured.newer.length, "open ground in the scan:", measured.empty.length);
await refreshRoads(folder, say, roadsIn(extract));

await addStreet(folder, say, { extract });
await addPostboxes(folder, say, { extract });
await addGardens(folder, say, { extract });
await addRoadFacts(folder, say, { extract });
await addTrains(folder, say, { extract });
await addFurniture(folder, say, true);
await addSigns(folder, say, true);
await addAbout(folder, say, { extract });

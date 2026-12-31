// Whether a place is part of a city, such as Flatbush in New York. One rule for every place, wherever it is: see "Is it part of a city?" in AGENTS.md.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { within } from "./engine/area-window.ts";

const DAY = /^\d{4}-\d{2}-\d{2}$/, ITEM = /^Q\d+$/;
const page = (v) => { try { return new URL(v).protocol === "https:"; } catch { return false; } };
const HOW = "Read the first sentence of its Wikipedia article. If it says the place is part of a city, add \"within\" to its place.json, else \"within\": null and \"alone\". \"Is it part of a city?\" in AGENTS.md shows both";

/** Whether somebody has said if a place is part of a city. */
export const answered = (place) => place.within !== undefined;

/** Whether a place's middle lies inside another's border. */
const holds = (city, place) => Boolean(city.border?.length) && within(city.border, place.center) > 0;

/** What is wrong with a place's answer, or whether it still needs one. `others` are the other places, each with its `border`. Only a place inside another's border has to answer, whichever of the two came first. */
export function checkWithin(place, others) {
  const said = [], { within: city, alone } = place;
  if (place.part) return said; // The nameless rest of a city, in examples/, already says whose it is.
  if (city !== undefined && (typeof city !== "object" || Array.isArray(city))) said.push("\"within\" must name a city, or be null");
  else if (city) {
    if (typeof city.city !== "string" || !city.city.trim() || city.city.length > 80 || !ITEM.test(city.wikidata ?? "")) said.push("\"within\" needs the \"city\" and its \"wikidata\" item, such as Q60");
    if (!page(city.source) || !DAY.test(city.checked ?? "")) said.push("\"within\" needs the page that says so as \"source\", and the day it was \"checked\"");
    if (city.wikidata && city.wikidata === place.wikidata) said.push("can't be within itself");
    if (alone) said.push("has both \"within\" and \"alone\". Keep the one that is true");
    const parent = others.find((o) => o.wikidata && o.wikidata === city.wikidata);
    if (parent?.within) said.push(`is within ${parent.name}, which is part of ${parent.within.city} itself. Name ${parent.within.city} instead, never a district in between`);
  } else if (city === null) {
    if (!page(alone?.source) || !DAY.test(alone?.checked ?? "")) said.push("\"within\": null needs \"alone\" with the page that says so as \"source\", and the day it was \"checked\"");
  } else {
    if (alone) said.push("\"alone\" needs \"within\": null beside it");
    const around = others.find((o) => holds(o, place));
    if (around) said.push(`lies inside the border of ${around.name} (${around.id}) and doesn't say whether it is part of that city. ${HOW}`);
  }
  // A new city can come after a district that is here already, and the check of a pull request looks only at what it changes.
  for (const o of others) if (!answered(o) && holds(place, o)) said.push(`${o.id} lies inside this place's border and doesn't say whether it is part of it. ${HOW}`);
  return said;
}

const kept = new Map();
/** Every place among these folders, with its border. Read once. */
export function placesIn(folders) {
  const key = folders.join("\n");
  if (!kept.has(key)) kept.set(key, folders.filter((f) => existsSync(join(f, "place.json"))).map((f) => {
    const { id, name, center, kind, wikidata, within } = JSON.parse(readFileSync(join(f, "place.json"), "utf8")), border = join(f, "border.json");
    return { id, name, center, kind, wikidata, within, border: existsSync(border) ? JSON.parse(readFileSync(border, "utf8")).rings : null };
  }));
  return kept.get(key);
}

/** The first sentence or two of a place's Wikipedia article, and its address. In English, or in the first language that has one. Null when there is none, or it can't be read. */
export async function introOf(wikidata, ask) {
  if (!ITEM.test(wikidata ?? "")) return null;
  try {
    const { entities } = await ask(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ action: "wbgetentities", ids: wikidata, props: "sitelinks", format: "json" })}`), links = entities?.[wikidata]?.sitelinks ?? {};
    const key = links.enwiki ? "enwiki" : Object.keys(links).find((k) => /^[a-z]{2,3}wiki$/.test(k));
    if (!key) return null;
    const host = `https://${key.slice(0, -4)}.wikipedia.org`, { title } = links[key];
    const { query } = await ask(`${host}/w/api.php?${new URLSearchParams({ action: "query", prop: "extracts", exintro: "1", explaintext: "1", exchars: "400", redirects: "1", titles: title, format: "json" })}`);
    const text = Object.values(query?.pages ?? {})[0]?.extract?.replace(/\s+/g, " ").trim();
    return text ? { text, source: `${host}/wiki/${encodeURIComponent(title.replaceAll(" ", "_")).replaceAll("%2C", ",")}` } : null;
  } catch { return null; }
}

/** What `--within` says, as place.json keeps it. "none" means that the place stands alone. `find` looks up the city. */
export async function answerOf(said, place, { find, intro, today }) {
  const source = intro?.source ?? `https://www.openstreetmap.org/${place.osm}`;
  if (/^none$/i.test(said.trim())) return { within: null, alone: { source, checked: today } };
  const city = await find(said);
  if (!city?.wikidata) throw new Error(`No city called "${said}" was found. Write it as in --within "New York", or --within none if the place isn't part of a city.`);
  if (city.wikidata === place.wikidata) throw new Error(`${place.name} can't be within itself. Name the city around it, or use --within none.`);
  return { within: { city: city.name, wikidata: city.wikidata, source, checked: today } };
}

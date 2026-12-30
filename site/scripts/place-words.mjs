// Why what a pull request writes in the files of one place needs a person: a private home, a phone number, a closed map, a country's name, or somebody else's credit. by-rule.mjs and the trial in place-lane.mjs ask it. It only reads text that it is given.
import { closed } from "./buildings-lane.mjs";
import { privateIn } from "./findings.mjs";

const HOME = /\bprivate(ly owned)? (home|house|residence)\b|\bresidence of\b|\bhome of the [\w' -]+ family\b|\blives (here|in this)\b/i;
const MADE = /^places\/[^/]+\/[^/]+\/(facts|about|street|sights|road-facts)\.json$/;
const regionName = (lang, country) => { try { return new Intl.DisplayNames([lang], { type: "region" }).of(country.toUpperCase()); } catch { return null; } };
/** Translations that are the country's name rather than the place's, such as "Singapore" given as the country of Singapore. A landmark may name its country, as a national congress does, so only the place's name counts, and only when the English one has no country in it. */
export function countryNames(place, country) {
  const english = regionName("en", country), names = place?.names;
  if (!names || typeof names !== "object" || (english && String(place.name ?? "").includes(english))) return [];
  return Object.entries(names).flatMap(([lang, said]) => {
    const c = regionName(lang, country);
    said = typeof said === "object" ? said?.name : said;
    if (!c || c === country.toUpperCase() || typeof said !== "string") return [];
    const bare = said.trim().replace(/^(?:the )?(?:country|republic|state) of /i, ""), tail = said.trim().split(/[,，、(（]/).slice(1).map((t) => t.replace(/[)）]/g, "").trim());
    return bare === c || tail.includes(c) ? [`the place's name in "${lang}" is or ends with the country: ${said}`] : [];
  });
}

const byIn = (text) => { try { return JSON.parse(text).by; } catch { return undefined; } };
/** Why the files' contents need a person. `files` have a path and text, the ones that weren't read have none. `old` has main's text of them, by path: somebody who improves another person's building leaves that name in it. */
export function dataReasons(files, { id, fresh, author, country, before, old = new Map() }) {
  const reasons = [], read = new Map(files.filter((f) => typeof f.text === "string").map((f) => [f.path, f.text])), json = (path) => { try { return JSON.parse(read.get(path)); } catch { return undefined; } };
  const placePath = `places/${id}/place.json`, place = read.has(placePath) ? json(placePath) : undefined;
  if (read.has(placePath) && !place) reasons.push("place.json can't be read");
  if (place) {
    if (fresh && !(Array.isArray(place.maintainers) && place.maintainers.length && place.maintainers.every((m) => m?.toLowerCase() === author?.toLowerCase()))) reasons.push(`"maintainers" isn't only the pull request's author`);
    if (!Array.isArray(place.landmarks) || place.landmarks.length !== 5) reasons.push("place.json doesn't list five landmarks");
    reasons.push(...countryNames(place, country));
    // Another place that shares a style is checked against the places that use it, and "places" only checks the changed ones.
    if (!fresh && before && before.style !== place.style) reasons.push("it changes the place's style, which other places' checks depend on");
  }
  for (const [path, text] of read) {
    if (!path.startsWith("places/")) continue;
    // facts, about and street come from OpenStreetMap through a command, where a shop's own website may be a closed map's page. That isn't a source anyone used.
    const link = !MADE.test(path) && closed(text)[0];
    if (link) reasons.push(`${path} links to a closed map or site: ${link}`);
    if (HOME.test(text)) reasons.push(`${path} may be about a private home`);
    if (!path.endsWith(".json")) continue;
    const data = json(path);
    if (data === undefined) { reasons.push(`${path} can't be read`); continue; }
    const found = privateIn(data);
    if (found.length) reasons.push(`${path} may have a phone number or an email address, at ${found[0][0]}`);
    if (/\/(buildings|bridges|businesses|models)\//.test(path) && data?.by !== undefined && String(data.by).toLowerCase() !== author?.toLowerCase() && data.by !== byIn(old.get(path))) reasons.push(`"by" in ${path} isn't the pull request's author`);
  }
  return reasons;
}

// Keeps what a build made for each place on Cloudflare R2, so the next one makes only the places that changed. `prepare.mjs` runs it.
// It uses the settings of `maps.mjs`, and does nothing without MAPS_URL. Without the key, as in a preview, it reads and never writes.
//   FRESH=1   makes every place again, and saves the results
// Each place has one saved result, which the next version replaces, so nothing piles up. It carries a fingerprint of everything it was made from.
// When the fingerprint differs, or anything goes wrong, the place is simply made again.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import { gunzip, gzip } from "node:zlib";
import { bucketOf } from "./maps.mjs";

const zip = promisify(gzip), unzip = promisify(gunzip), sha = (data) => createHash("sha256").update(data).digest();
/** How many unchanged places every build with the key makes again, to see that the saved results are still right. */
export const SAMPLE = 3;

/** One code for everything that a place is made from: each file in its folder, and whatever else is handed in. */
export function fingerprintOf(folder, ...rest) {
  const hash = createHash("sha256").update(JSON.stringify(rest));
  const names = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((f) => !f.isDirectory()).map((f) => join(f.parentPath, f.name).slice(folder.length + 1).replaceAll("\\", "/")).sort();
  for (const name of names) { const data = readFileSync(join(folder, name)); hash.update(`\0${name}\0${data.length}\0`).update(data); }
  return hash.digest("hex");
}

/** A place's files and facts as one piece of data. The same result always gives the same bytes. */
export function bundle(fingerprint, { files, facts }) {
  const parts = [...files].map(([name, data]) => [name, Buffer.from(data)]), head = Buffer.from(JSON.stringify({ fingerprint, facts, files: parts.map(([name, data]) => [name, data.length]) })), size = Buffer.alloc(4);
  size.writeUInt32LE(head.length);
  return Buffer.concat([size, head, ...parts.map(([, data]) => data)]);
}
export function unbundle(data) {
  let at = 4 + data.readUInt32LE(0);
  const { fingerprint, facts, files } = JSON.parse(data.subarray(4, at).toString("utf8")), found = new Map();
  for (const [name, length] of files) {
    if (name.startsWith("/") || name.split("/").includes("..")) throw new Error(`${name} is outside the place`);
    found.set(name, data.subarray(at, at += length));
  }
  if (at !== data.length) throw new Error("it isn't complete");
  return { fingerprint, facts, files: found };
}

/** Where the results are kept, or null when there is no such place. */
export function keeperOf(env = process.env) {
  if (!env.MAPS_URL) return null;
  const url = env.MAPS_URL.replace(/\/$/, ""), bucket = bucketOf(env), key = (id) => `kept/${id}`;
  return {
    writes: Boolean(bucket),
    /** The saved result, or null when it was made from something else. */
    async get(id, fingerprint) {
      if (env.FRESH === "1") return null;
      const r = bucket ? await bucket.ask(`/${key(id)}`) : await fetch(`${url}/${key(id)}`, { signal: AbortSignal.timeout(30_000) });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`R2 answered ${r.status}`);
      const all = Buffer.from(await r.arrayBuffer());
      // The first 32 bytes say what the rest has to be, so half a file is never used.
      if (!sha(all.subarray(32)).equals(all.subarray(0, 32))) throw new Error("it is damaged");
      const data = await unzip(all.subarray(32)), found = unbundle(data);
      return found.fingerprint === fingerprint ? { ...found, data } : null;
    },
    async put(id, data) {
      const body = await zip(data, { level: 4 });
      await bucket.put(key(id), Buffer.concat([sha(body), body]), "application/octet-stream", "no-store");
    },
  };
}

/** Gives every place's result: a saved one where nothing changed, and otherwise a new one from `make`. `use` gets each result once, and only after the saved ones have proved right.
 *  `places` are { id, fingerprint }. When one of the saved ones that are made again comes out differently, none of them is trusted, and every place is made again. */
export async function keptOrMade(places, make, use, { keeper = keeperOf(), sample = SAMPLE, pick = Math.random, say = console.log } = {}) {
  if (!keeper) { for (const { id } of places) await use(id, await make(id)); return { reused: 0, made: places.length }; }
  // After a few failures R2 is probably down, and nobody should wait for it once more for every place.
  const problems = [], down = () => problems.length >= 5;
  const fetched = async ({ id, fingerprint }) => { if (down()) return null; try { return await keeper.get(id, fingerprint); } catch (error) { problems.push(`${id}: ${error.message}`); return null; } };
  const save = async (id, data) => { if (keeper.writes && !down()) await keeper.put(id, data).catch((error) => problems.push(`${id} wasn't saved: ${error.message}`)); };
  let trusted = true, reused = 0, made = 0;
  const again = async ({ id, fingerprint }) => { const result = await make(id); made++; await use(id, result); await save(id, bundle(fingerprint, result)); };
  // Some that didn't change are made first, before anything saved is used.
  if (keeper.writes) {
    const order = places.map((p) => [pick(), p]).sort((a, b) => a[0] - b[0]).map(([, p]) => p);
    // When the code changed, none is found, so it gives up after a few.
    for (let checked = 0, tried = 0; checked < sample && tried < Math.min(order.length, sample * 4); tried++) {
      const p = order[tried], old = await fetched(p);
      if (!old) continue;
      checked++;
      if (!bundle(p.fingerprint, await make(p.id)).equals(old.data)) { trusted = false; say(`! ${p.id} came out differently than its saved result, so every place is made again.`); break; }
    }
  }
  const AT_ONCE = 6, rest = [...places], missing = [];
  if (trusted) await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    while (rest.length) { const p = rest.shift(), old = await fetched(p); if (old) { await use(p.id, old); reused++; } else missing.push(p); }
  })); else missing.push(...places);
  for (const p of missing) await again(p);
  for (const p of problems) say(`! Saved places: ${p}`);
  say(`${reused} places are unchanged and were reused, ${made} were made${trusted ? "" : " because the saved results were wrong"}`);
  return { reused, made, trusted };
}

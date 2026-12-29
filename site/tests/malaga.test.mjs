import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { groundFrom } from "../../packages/opencities/src/builder/bridges.mjs";

const scene = JSON.parse(readFileSync(new URL("../../places/es/malaga/scene.json", import.meta.url), "utf8"));

test("the Roman theatre's seats and stage lie above the map's ground", () => {
  const ground = groundFrom(scene.hills, true), model = scene.models.find((m) => m.name === "roman-theatre"), corners = [], last = [0, 0, 0];
  for (let i = 0; i < model.corners.length; i += 3) corners.push([0, 1, 2].map((j) => (last[j] += model.corners[i + j])));
  // Flat pieces only, in decimeters: the seats, the walk behind them and the boards of the stage.
  const buried = [], tops = { "#cdb58e": [], "#7a5f49": [] };
  let flat = 0;
  for (const [color, , ...f] of model.faces) if (["#cdb58e", "#7a5f49"].includes(color)) for (let i = 0; i < f.length; i += 3) {
    const t = f.slice(i, i + 3).map((k) => corners[k]), ups = t.map((c) => c[1]);
    if (Math.max(...ups) - Math.min(...ups) > 1) continue;
    const [x, up, y] = [0, 1, 2].map((j) => (t[0][j] + t[1][j] + t[2][j]) / 3), under = ground([x / 5, y / 5]) - up / 10;
    flat++;
    tops[color].push(up / 10);
    if (under > 0) buried.push(under);
  }
  assert.ok(flat > 300, `${flat} flat pieces`);
  assert.equal(buried.length, 0, `${buried.length} of ${flat} flat pieces are under the ground, by up to ${Math.max(...buried).toFixed(1)} m`);
  assert.ok(Math.max(...tops["#7a5f49"]) < Math.min(...tops["#cdb58e"]), "the stage is lower than the first row");
});

test("no roof of a large shed or of the airport is left in the ground", () => {
  const ground = groundFrom(scene.hills, true), { center: [lat, lon] } = JSON.parse(readFileSync(new URL("../../places/es/malaga/place.json", import.meta.url), "utf8"));
  // Each spot with the height of the open ground around it, from the mapping agency's own model.
  const spots = { "Terminal 2": [36.67502, -4.49223, 11], "Terminal 3": [36.67686, -4.49099, 10], "a shed by the airport": [36.66812, -4.47702, 6], "sheds in the north": [36.69508, -4.48227, 8], "a shed in the west": [36.69521, -4.48888, 8], "a shed in the south": [36.67579, -4.47458, 6] };
  for (const [name, [a, o, up]] of Object.entries(spots)) {
    const at = scene.hills.low + ground([(o - lon) * 222640 * Math.cos((lat * Math.PI) / 180), (a - lat) * 222640]);
    assert.ok(Math.abs(at - up) < 2.5, `under ${name}: ${at.toFixed(1)} m, not ${up} m`);
  }
});

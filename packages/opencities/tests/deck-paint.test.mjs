import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { deckPaint, stripsOf } from "../src/engine/explore/deck-paint.ts";
import { decksOf } from "../src/engine/hills.ts";
import { marksOf } from "../src/engine/road-marks.ts";

const main = [12, -400, 0, 40, 0, 0, 40, 400, 40, 44], ramp = [7, 0, 0, 40, 100, -300, 4], path = [3, -400, 90, 40, 400, 90, 40];

test("raised roads get lines, and paths and models don't", () => {
  assert.equal(stripsOf([main, ramp, path]).length, 2);
  assert.equal(stripsOf([main, ramp], undefined, { 0: "model" }).length, 1);
});

test("one-way roads come from the list, or from their width where there is none", () => {
  assert.deepEqual(stripsOf([main, ramp], new Set([1])).map((s) => s.oneWay), [0, 1]);
  assert.deepEqual(stripsOf([[16, 0, 0, 40, 200, 0, 40], main]).map((s) => s.oneWay), [1, 0]);
});

test("the paint lies 3 cm over the road, and its lines stop where a ramp joins", () => {
  const scene = new THREE.Scene(), paint = deckPaint(scene, [main, ramp], { defines: { PITS: 4, HILLS: 1 }, uniforms: {} }, marksOf("us/boston"));
  try {
    paint.follow(0, 0);
    const { position, aRoad } = paint.mesh.geometry.attributes, road = decksOf([main, ramp], "#333333")().getAttribute("position");
    assert.ok(paint.mesh.visible && !("PITS" in paint.mesh.material.defines) && paint.mesh.material.defines.HILLS === 1);
    assert.ok(position.array.every(Number.isFinite) && paint.mesh.geometry.index.array.every((i) => i < position.count));
    const free = Array.from({ length: aRoad.count }, (_, i) => aRoad.getZ(i) / 128);
    assert.ok(free.includes(6) && free.includes(99));
    // The first corner of the paint is a corner of the road below it.
    const [x, y, z] = [position.getX(0), position.getY(0), position.getZ(0)];
    const near = Array.from({ length: road.count }, (_, i) => Math.hypot(road.getX(i) - x, road.getY(i) - (y - 0.03), road.getZ(i) - z));
    assert.ok(Math.min(...near) < 0.02, String(Math.min(...near)));
    paint.follow(5000, 5000);
    assert.equal(paint.mesh.visible, false);
  } finally { paint.dispose(); }
  assert.equal(scene.children.length, 0);
});

test("ramps get asphalt but no lines, and roads that meet overlap a little", () => {
  const [a, b, ramp] = stripsOf([[12, 0, 0, 40, 200, 0, 40], [12, 200, 0, 40, 400, 60, 40], [7, 0, 300, 40, 200, 300, 40]]);
  assert.deepEqual([a.lined, b.lined, ramp.lined], [true, true, false]);
  assert.deepEqual([a.line[0].x, a.line[1].x, a.at[1]], [0, 100.5, 100.5]);
  assert.equal(b.at[0], -0.5);
  assert.equal(ramp.line[1].x, 100);
});

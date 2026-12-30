import * as THREE from "three";
import { BOATS, seedOf } from "./boat-kinds.mjs";
import type { Ground } from "./hills.ts";
import { waterAt } from "./piers.ts";
import { fog, sunlight } from "./shaders.ts";

/** `boats.json`: [east, north, which way the bow points in degrees from the east, length, kind, color] for each boat, with lengths in decimeters. */
export type BoatFile = { boats: [number, number, number, number, number, number][] };
type Skin = { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> };
type P = [across: number, up: number, along: number];

/** What a triangle belongs to, for the shader. */
const HULL = 0, DECK = 1, CABIN = 2, GLASS = 3, MAST = 4, COVER = 5, TEAK = 6, MOTOR = 7;
/** Boats are drawn in groups this many meters wide, so those out of view cost nothing. */
const SQUARE = 500;
/** Meters from which on boats are too small to see. */
const SEEN = 4500, RIGS = 1800;

/** A boat 1 m long with its bow at +z and the water at 0, as triangles with the part each belongs to. `rig` is only the mast and what hangs on it. */
export function boatShape(name: string, rig = false) {
  const position: number[] = [], part: number[] = [];
  const tri = (what: number, ...p: P[]) => { for (const q of p) position.push(...q); for (let i = 0; i < p.length; i++) part.push(what); };
  const quad = (what: number, a: P, b: P, c: P, d: P) => tri(what, a, b, c, a, c, d);
  /** A block that can be narrower at its top, and lean at its front and back. */
  const block = (what: number, z0: number, z1: number, y0: number, y1: number, low: number, high: number, front = 0, back = 0, top = what, frontLow = low, frontHigh = high) => {
    const a: P[] = [[-low, y0, z0], [low, y0, z0], [frontLow, y0, z1], [-frontLow, y0, z1]], b: P[] = [[-high, y1, z0 + back], [high, y1, z0 + back], [frontHigh, y1, z1 - front], [-frontHigh, y1, z1 - front]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(what, a[i], b[i], b[j], a[j]); }
    quad(top, b[0], b[3], b[2], b[1]);
  };
  const wide = BOATS.find((b) => b.name === name)!.wide / 2, sail = name === "sail", open = name === "open";
  if (sail && rig) {
    block(MAST, 0.075, 0.093, 0.13, 1.28, 0.009, 0.006);
    // The boom with the sail folded on it, under a cover.
    block(COVER, -0.33, 0.07, 0.255, 0.305, 0.017, 0.007);
    for (const y of [0.55, 0.88]) block(MAST, 0.08, 0.087, y, y + 0.007, 0.075, 0.075);
    // The sail in front is rolled around its stay.
    const foot: P = [0, 0.15, 0.48], head: P = [0, 1.2, 0.09], r = 0.008;
    for (const [i, j] of [[-1, 0], [1, 0], [0, 1]]) { const [k, l] = i < 0 ? [1, 0] : i > 0 ? [0, 1] : [-1, 0]; quad(COVER, [foot[0] + i * r, foot[1], foot[2] + j * r], [head[0] + i * r, head[1], head[2] + j * r], [head[0] + k * r, head[1], head[2] + l * r], [foot[0] + k * r, foot[1], foot[2] + l * r]); }
  } else if (!rig) {
    // Cuts through the hull from the stern to the bow: how far along, half the width at the deck and at the water, and how high the deck is.
    const stern = sail ? 0.1 : 0.115, bow = sail ? 0.135 : open ? 0.15 : 0.165;
    const cuts = ([[-0.5, sail ? 0.72 : 0.9], [-0.25, 0.97], [0, 1], [0.2, 0.86], [0.36, 0.52], [0.5, 0.04]] as const).map(([z, w], i) => ({ z, deck: wide * w, water: wide * w * (0.86 - i * 0.05), up: stern + (bow - stern) * ((z + 0.5) ** 2) }));
    for (let i = 0; i + 1 < cuts.length; i++) {
      const a = cuts[i], b = cuts[i + 1];
      for (const k of [-1, 1]) {
        const over = (c: typeof a): P => [k * c.deck, c.up, c.z], under = (c: typeof a): P => [k * c.water, -0.04, c.z - (c.z > 0.4 ? 0.05 : 0)];
        if (k < 0) quad(HULL, under(a), under(b), over(b), over(a)); else quad(HULL, under(b), under(a), over(a), over(b));
      }
      quad(open || (sail && i === 0) ? TEAK : DECK, [-a.deck, a.up, a.z], [-b.deck, b.up, b.z], [b.deck, b.up, b.z], [a.deck, a.up, a.z]);
    }
    const s = cuts[0];
    quad(HULL, [-s.water, -0.04, s.z], [-s.deck, s.up, s.z], [s.deck, s.up, s.z], [s.water, -0.04, s.z]);
    if (sail) {
      block(CABIN, -0.18, 0.26, 0.1, 0.172, wide * 0.62, wide * 0.54, 0.05, 0, CABIN, wide * 0.42, wide * 0.34);
      for (const k of [-1, 1]) block(GLASS, -0.1, 0.12, 0.13, 0.155, 0.0, 0.0, 0, 0, GLASS), quad(GLASS, [k * wide * 0.6, 0.128, -0.1], [k * wide * 0.52, 0.128, 0.13], [k * wide * 0.5, 0.155, 0.12], [k * wide * 0.572, 0.155, -0.1]);
      // The cloth hood in front of the helm.
      block(COVER, -0.24, -0.14, 0.16, 0.225, wide * 0.56, wide * 0.42, 0.045, 0);
    } else if (open) {
      block(CABIN, -0.1, 0.03, 0.12, 0.23, 0.05, 0.045, 0.02);
      block(GLASS, 0, 0.03, 0.23, 0.29, 0.05, 0.045, 0.03);
      block(MOTOR, -0.56, -0.5, 0.02, 0.21, 0.035, 0.03);
    } else {
      block(CABIN, -0.24, 0.27, 0.11, 0.185, wide * 0.8, wide * 0.76, 0.05, 0, CABIN, wide * 0.62, wide * 0.56);
      block(GLASS, -0.22, 0.2, 0.185, 0.25, wide * 0.75, wide * 0.66, 0.1, 0.02, GLASS, wide * 0.56, wide * 0.56);
      block(CABIN, -0.3, 0.11, 0.25, 0.268, wide * 0.74, wide * 0.72, 0.02);
      quad(TEAK, [-wide * 0.82, 0.121, -0.49], [-wide * 0.82, 0.121, -0.25], [wide * 0.82, 0.121, -0.25], [wide * 0.82, 0.121, -0.49]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("aPart", new THREE.Float32BufferAttribute(part, 1));
  g.computeVertexNormals();
  return g;
}

const vertex = /* glsl */ `
  attribute float aPart; attribute vec2 aOwn; uniform float uTime;
  varying vec3 vPos; varying vec3 vN; varying vec3 vAt; varying float vPart; varying float vOwn; varying float vDist;
  void main() {
    // A boat in a harbor only just moves, and a long one less.
    float t = uTime * 0.9 + aOwn.x * 40.0, roll = sin(t) * 0.12 / aOwn.y;
    vec3 p = position; p.x += p.y * roll; p.y += (sin(t * 0.7) * 0.03) / aOwn.y - position.x * roll;
    vec4 at = instanceMatrix * vec4(p, 1.0);
    vPos = at.xyz; vN = mat3(instanceMatrix) * normal; vAt = position; vPart = aPart; vOwn = aOwn.x;
    vec4 mv = modelViewMatrix * at; vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }
`;
const fragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform float uStorm;
  varying vec3 vPos; varying vec3 vN; varying vec3 vAt; varying float vPart; varying float vOwn; varying float vDist;
  void main() {
    vec3 n = normalize(vN), c;
    float own = fract(vOwn * 7.13), cloth = fract(vOwn * 3.71);
    // Most hulls are white, and some are navy, dark green or red.
    vec3 white = vec3(0.90, 0.90, 0.87), hull = own < 0.7 ? white : own < 0.86 ? vec3(0.10, 0.16, 0.29) : own < 0.93 ? vec3(0.13, 0.26, 0.22) : vec3(0.48, 0.13, 0.12);
    vec3 blue = cloth < 0.5 ? vec3(0.13, 0.22, 0.42) : cloth < 0.75 ? vec3(0.72, 0.68, 0.58) : cloth < 0.9 ? vec3(0.13, 0.33, 0.31) : vec3(0.45, 0.13, 0.15);
    if (vPart < 0.5) { c = hull; if (vAt.y < 0.022) c = own < 0.7 ? blue * 0.8 : vec3(0.62, 0.60, 0.56); else if (own < 0.7 && vAt.y > 0.075 && vAt.y < 0.088) c = mix(blue, hull, smoothstep(60.0, 200.0, vDist)); }
    else if (vPart < 1.5) c = vec3(0.86, 0.85, 0.80);
    else if (vPart < 2.5) c = vec3(0.93, 0.93, 0.91);
    else if (vPart < 3.5) c = vec3(0.10, 0.13, 0.16);
    else if (vPart < 4.5) c = vec3(0.78, 0.79, 0.80);
    else if (vPart < 5.5) c = blue;
    else if (vPart < 6.5) c = vec3(0.62, 0.47, 0.32);
    else c = vec3(0.14, 0.15, 0.17);
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * 0.75 * max(n.y, 0.0));
    float sun = 1.0;
    #ifdef PHOTO
    sun = reached(vPos + vec3(0.0, 0.6, 0.0), n);
    #endif
    c *= mix(1.0, clamp(dot(n, uSun) / uSun.y, 0.42, 1.3), 0.7 * (1.0 - uStorm * 0.6));
    c = mix(c, vec3(0.13, 0.16, 0.24), uDark * (1.0 - uStorm * 0.8) * (1.0 - sun)) * uGround;
    // Someone is aboard a few of them after dark.
    if (vPart > 2.5 && vPart < 3.5 && fract(vOwn * 11.3) < 0.16) c += uNight * vec3(0.62, 0.47, 0.26);
    gl_FragColor = vec4(haze(c, vDist, vPos), 1.0);
  }
`;

/** How high someone stands on a boat, or -Infinity beside every boat: on its deck, or on the roof of its cabin. */
export function aboard({ boats }: BoatFile, ground: Ground) {
  const CELL = 32, cells = new Map<string, BoatFile["boats"]>();
  for (const b of boats) { const r = b[3] / 20, x = b[0] / 10, z = -b[1] / 10; for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) { const k = `${i},${j}`, l = cells.get(k); if (l) l.push(b); else cells.set(k, [b]); } }
  return (x: number, z: number) => {
    let up = -Infinity;
    for (const [e, n, turn, l, kind] of cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []) {
      const long = l / 10, a = (turn * Math.PI) / 180, dx = x - e / 10, dz = z + n / 10, along = (dx * Math.cos(a) - dz * Math.sin(a)) / long, across = Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) / long, { name, wide } = BOATS[kind];
      if (Math.abs(along) > 0.5 || across > (wide / 2) * Math.min(1, (0.52 - along) * 2.6)) continue;
      const roof = name === "motor" ? (along > -0.3 && along < 0.1 ? 0.268 : along > 0 && along < 0.27 ? 0.185 : 0) : name === "sail" && along > -0.18 && along < 0.26 && across < wide * 0.31 ? 0.172 : 0;
      up = Math.max(up, ground(e / 10, -n / 10) + long * (roof || 0.12));
    }
    return up;
  };
}

/** Draws the boats of a place. All of one kind in a square are drawn together. */
export function buildBoats(all: BoatFile, ground: Ground, skin: Skin) {
  // Where the map's water climbs a steep hill, no boat could lie.
  const file = { boats: all.boats.filter(([x, y]) => { const e = x / 10, z = -y / 10; return ground(e, z) < waterAt(ground, e, z) + 2; }) };
  const group = new THREE.Group(), paint = new THREE.ShaderMaterial({ defines: skin.defines, uniforms: skin.uniforms, vertexShader: vertex, fragmentShader: fragment, side: THREE.DoubleSide }), disposable: { dispose(): void }[] = [paint], rigs: THREE.Object3D[] = [];
  const lots = new Map<string, BoatFile["boats"]>();
  for (const b of file.boats) { const k = `${Math.floor(b[0] / 10 / SQUARE)},${Math.floor(b[1] / 10 / SQUARE)},${b[4]}`, l = lots.get(k); if (l) l.push(b); else lots.set(k, [b]); }
  const shapes = BOATS.map(({ name }) => ({ hull: boatShape(name), rig: name === "sail" ? boatShape(name, true) : null }));
  for (const s of shapes) disposable.push(s.hull, ...(s.rig ? [s.rig] : []));
  const seat = new THREE.Object3D();
  for (const list of lots.values()) {
    const own = new Float32Array(list.flatMap(([x, y, , l, , c]) => [seedOf(x, y, c), l / 10])), { hull, rig } = shapes[list[0][4]];
    for (const shape of rig ? [hull, rig] : [hull]) {
      const g = shape.clone().setAttribute("aOwn", new THREE.InstancedBufferAttribute(own, 2)), mesh = new THREE.InstancedMesh(g, paint, list.length);
      list.forEach(([x, y, turn, l], i) => {
        seat.position.set(x / 10, ground(x / 10, -y / 10), -y / 10);
        seat.rotation.set(0, (turn * Math.PI) / 180 + Math.PI / 2, 0);
        seat.scale.setScalar(l / 10); seat.updateMatrix(); mesh.setMatrixAt(i, seat.matrix);
      });
      mesh.computeBoundingSphere(); mesh.renderOrder = 11;
      if (shape === rig) rigs.push(mesh);
      disposable.push(g, mesh); group.add(mesh);
    }
  }
  return {
    group, top: aboard(file, ground),
    /** Leaves out what is too small to see from far away. */
    follow(distance: number) { group.visible = distance < SEEN; for (const r of rigs) r.visible = distance < RIGS; },
    dispose() { group.removeFromParent(); for (const d of disposable) d.dispose(); },
  };
}

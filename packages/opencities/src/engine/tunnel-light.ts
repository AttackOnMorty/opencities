// The light inside tunnels, the same for every place: daylight reaches in from the open ends, lamps hang overhead, and cars light the way ahead of them.
import * as THREE from "three";
import type { VehicleSpot } from "./lanes.ts";
import { type Lamps, openings, type Tunnel } from "./tunnel.ts";

/** How many tubes and headlights the graphics chip looks at, the nearest ones first. */
const TUBES = 4, BEAMS = 5;
/** How high above the road the light belongs to the tube, in meters, and how far lamplight falls out of its ends. */
const INSIDE = 7.6, OUT = 8;
/** Lamps that hang closer together than this shine as one, in meters, because the chip adds up only the three nearest of each row. */
const APART = 8;
/** How far in daylight has dropped to half, in meters. */
const HALF = 7;
/** Plain warm white tubes along both lanes, where a place says nothing else. */
const LAMPS: Lamps = { every: 12, across: 0.25, up: 6.7, color: "#ffe9c0" };
export const lampsOf = (t: Pick<Tunnel, "width" | "lamps">) => { const l = { ...LAMPS, ...t.lamps }; return { ...l, across: l.across * t.width }; };

type Spot = readonly [x: number, z: number, y: number];
type Tube = { from: Spot; to: Spot; half: number; length: number; dx: number; dz: number; /** How far daylight has already come through other pieces of the same tunnel, at each end. */ before: number; after: number; lamps: ReturnType<typeof lampsOf>; tint: THREE.Color };

/** Every tube with its open ends. A tunnel that bends is made of pieces, and no daylight enters where two of them meet. */
export function tubesOf(tunnels: Tunnel[]): Tube[] {
  const tubes = tunnels.flatMap((t) => openings([t]).map(({ from, to, width }): Tube => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]), lamps = lampsOf(t);
    return { from, to, half: width / 2, length, dx: (to[0] - from[0]) / length, dz: (to[1] - from[1]) / length, before: 0, after: 0, lamps, tint: new THREE.Color(lamps.color) };
  })).filter((t) => t.length > 0);
  const meets = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 3;
  const beyond = (at: Spot, seen: Tube[]): number => {
    const next = tubes.find((t) => !seen.includes(t) && (meets(t.from, at) || meets(t.to, at)));
    return next ? next.length + beyond(meets(next.from, at) ? next.to : next.from, [...seen, next]) : 0;
  };
  for (const t of tubes) { t.before = beyond(t.from, [t]); t.after = beyond(t.to, [t]); }
  return tubes;
}

const from = (s: number) => (s <= 0 ? 1 : 1 / (1 + (s / HALF) ** 2));
/** The daylight that is left at a spot, from 0 to 1, and the tube around it. Outside every tube it is 1. */
export function daylightAt(tubes: Tube[], x: number, y: number, z: number): { day: number; tube: Tube | null; along: number; across: number; up: number } {
  for (const tube of tubes) {
    const along = (x - tube.from[0]) * tube.dx + (z - tube.from[1]) * tube.dz, across = (x - tube.from[0]) * tube.dz - (z - tube.from[1]) * tube.dx;
    if (along < 0 || along > tube.length || Math.abs(across) > tube.half) continue;
    const up = y - tube.from[2] - ((tube.to[2] - tube.from[2]) * along) / tube.length;
    if (up < -1 || up > INSIDE) continue;
    return { day: Math.min(1, from(along + tube.before) + from(tube.length - along + tube.after)), tube, along, across, up };
  }
  return { day: 1, tube: null, along: 0, across: 0, up: 0 };
}

/** The part of a city's shared light that belongs to its tunnels. `uTubes` stays 0 in a place without any. */
export function tunnelLight() {
  const four = () => Array.from({ length: TUBES }, () => new THREE.Vector4()), beams = Array.from({ length: BEAMS }, () => new THREE.Vector4()), ways = Array.from({ length: BEAMS }, () => new THREE.Vector3());
  const uniforms = { uTubes: { value: 0 }, uTubeFrom: { value: four() }, uTubeTo: { value: four() }, uTubeLamps: { value: four() }, uTubeTint: { value: four() }, uBeams: { value: beams }, uBeamWays: { value: ways }, uBeamCount: { value: 0 } };
  let all: Tube[] = [], shown: Tube[] = [];
  const away = (t: Tube, x: number, z: number) => { const s = Math.max(0, Math.min(t.length, (x - t.from[0]) * t.dx + (z - t.from[1]) * t.dz)); return Math.hypot(t.from[0] + t.dx * s - x, t.from[1] + t.dz * s - z); };
  const lay = (tubes: Tube[]) => {
    shown = tubes; uniforms.uTubes.value = tubes.length;
    tubes.forEach((t, i) => {
      uniforms.uTubeFrom.value[i].set(t.from[0], t.from[2], t.from[1], t.half); uniforms.uTubeTo.value[i].set(t.to[0], t.to[2], t.to[1], t.before);
      uniforms.uTubeLamps.value[i].set(t.lamps.every * Math.ceil(APART / t.lamps.every), t.lamps.across, t.lamps.up, t.after); uniforms.uTubeTint.value[i].set(t.tint.r, t.tint.g, t.tint.b, 0);
    });
  };
  return {
    uniforms,
    /** The car someone drives, whose headlights come first. */
    own: null as Beam | null,
    /** Set once, before the first material is made, so that a place without tunnels never compiles any of this. */
    dig(tunnels: Tunnel[]) { all = tubesOf(tunnels); lay(all.slice(0, TUBES)); },
    at: (x: number, y: number, z: number) => daylightAt(all, x, y, z),
    /** Before each picture: the tubes nearest to the camera, and the headlights nearest to it that are inside one. */
    follow(eye: THREE.Vector3, cars: readonly VehicleSpot[]) {
      if (!all.length) return;
      const own = this.own;
      if (all.length > TUBES) {
        const near = all.map((t) => ({ t, d: away(t, eye.x, eye.z) })).sort((a, b) => a.d - b.d).slice(0, TUBES).map(({ t }) => t);
        if (near.some((t) => !shown.includes(t))) lay(near);
      }
      const near: { beam: Beam; d: number }[] = [];
      if (own && inside(own)) near.push({ beam: own, d: 0 });
      // Cars far from every tube are most of them, and one comparison rules them out.
      if (shown.some((t) => away(t, eye.x, eye.z) < 300)) for (const c of cars) {
        const d = Math.hypot(c.x - eye.x, c.z - eye.z);
        if (d < 300 && c.y > -5000 && inside(c)) near.push({ beam: c, d: Math.max(d, 0.01) });
      }
      near.sort((a, b) => a.d - b.d);
      const end = near[BEAMS]?.d ?? 300;
      uniforms.uBeamCount.value = Math.min(BEAMS, near.length);
      for (let i = 0; i < uniforms.uBeamCount.value; i++) {
        const { beam: { x, y, z, sin, cos, pitch, long }, d } = near[i], flat = Math.cos(pitch), rise = Math.sin(pitch);
        // Fades out before another one takes its place, so none appears or goes all at once.
        beams[i].set(x + sin * flat * long, y + 0.7 + rise * long, z + cos * flat * long, Math.min(1, (end - d) / Math.max(1, end * 0.2)));
        ways[i].set(sin * flat, rise, cos * flat);
      }
    },
  };
  /** Lights just outside the mouth already shine in. */
  function inside({ x, y, z }: Beam) { return shown.some((t) => { const s = (x - t.from[0]) * t.dx + (z - t.from[1]) * t.dz; return s > -40 && s < t.length + 40 && Math.abs((x - t.from[0]) * t.dz - (z - t.from[1]) * t.dx) < t.half && Math.abs(y - t.from[2] - ((t.to[2] - t.from[2]) * s) / t.length) < INSIDE; }); }
}
export type Beam = Pick<VehicleSpot, "x" | "y" | "z" | "sin" | "cos" | "pitch" | "long">;

export type Under = ReturnType<typeof daylightAt>;

/** The define for a material that can be inside a tunnel. */
export const darkens = (light: { uTubes: { value: number } }) => (light.uTubes.value ? { TUNNELED: 1 } : {}) as Record<string, number>;

/** For the shaders: `daylight(at)` is 1 outside, and `lamplight(at, n)` is the light of the lamps and headlights on a surface that faces `n`. */
export const tunneled = /* glsl */ `
  #ifdef TUNNELED
  uniform int uTubes, uBeamCount;
  uniform vec4 uTubeFrom[${TUBES}], uTubeTo[${TUBES}], uTubeLamps[${TUBES}], uTubeTint[${TUBES}], uBeams[${BEAMS}];
  uniform vec3 uBeamWays[${BEAMS}];
  /** The tube around a spot, or -1. in: how far along, across and up it lies there, and the tube's length. */
  int tubeAt(vec3 at, float out_, out vec4 here) {
    for (int i = 0; i < ${TUBES}; i++) {
      if (i >= uTubes) break;
      vec3 way = uTubeTo[i].xyz - uTubeFrom[i].xyz, to = at - uTubeFrom[i].xyz;
      float size = length(way.xz); vec2 ahead = way.xz / size;
      here = vec4(dot(to.xz, ahead), to.x * ahead.y - to.z * ahead.x, 0.0, size);
      here.z = to.y - way.y * here.x / size;
      if (here.x > -out_ && here.x < size + out_ && abs(here.y) < uTubeFrom[i].w + 0.5 && here.z > -1.0 && here.z < ${INSIDE.toFixed(1)}) return i;
    }
    return -1;
  }
  float reaching(float s) { s = max(s, 0.0) / ${HALF.toFixed(1)}; return 1.0 / (1.0 + s * s); }
  float daylight(vec3 at) {
    vec4 here; int i = tubeAt(at, 0.0, here);
    return i < 0 ? 1.0 : min(1.0, reaching(here.x + uTubeTo[i].w) + reaching(here.w - here.x + uTubeLamps[i].w));
  }
  vec3 tubelight(vec3 at, vec3 n) {
    vec4 here; int i = tubeAt(at, ${OUT.toFixed(1)}, here);
    if (i < 0) return vec3(0.0);
    vec4 lamps = uTubeLamps[i];
    vec3 way = normalize(uTubeTo[i].xyz - uTubeFrom[i].xyz), side = vec3(way.z, 0.0, -way.x) / max(length(way.xz), 0.001);
    vec3 facing = vec3(dot(n, way), dot(n, side), n.y);
    // Each lamp is wide, so its light falls off gently close by. Rows of lamps add up, and the closer together they hang, the weaker each one is.
    float sum = 0.0, first = floor(here.x / lamps.x);
    for (int k = -1; k <= 1; k++) for (int row = -1; row <= 1; row += 2) {
      float s = (first + float(k) + 0.5) * lamps.x;
      if (s < 0.0 || s > here.w) continue;
      vec3 to = vec3(s - here.x, float(row) * lamps.y - here.y, lamps.z - here.z);
      float d2 = dot(to, to), down = clamp(to.z / sqrt(d2) + 0.35, 0.0, 1.0);
      sum += max(dot(facing, to) / sqrt(d2), 0.0) * down / (d2 + 6.0);
    }
    float ends = smoothstep(-${OUT.toFixed(1)}, 0.0, here.x) * smoothstep(-${OUT.toFixed(1)}, 0.0, here.w - here.x);
    // What the road and walls throw back keeps the ceiling from going black.
    vec3 light = uTubeTint[i].rgb * (sum * 2.8 * lamps.x + 0.075 * (1.2 - 0.6 * n.y)) * ends;
    for (int b = 0; b < ${BEAMS}; b++) {
      if (b >= uBeamCount) break;
      vec3 to = at - uBeams[b].xyz; float d = max(length(to), 0.3); to /= d;
      float cone = smoothstep(0.72, 0.99, dot(to, uBeamWays[b]));
      light += vec3(1.0, 0.94, 0.80) * uBeams[b].w * cone * (0.2 + 0.8 * max(-dot(to, n), 0.0)) * step(-0.05, -dot(to, n)) * 2.2 * exp(-d / 28.0) / (1.0 + d * d / 90.0);
    }
    return light;
  }
  #endif
`;

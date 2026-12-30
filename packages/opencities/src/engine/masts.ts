import * as THREE from "three";
import { LAMP } from "./spill.ts";

/** A street lamp: where its light hangs, the width of its street, and the way from the curb to the middle of that street. */
export type Lamp = [x: number, y: number, z: number, wide: number, dx: number, dz: number];
/** The post stands this far behind its light, as it does for someone who walks by. */
const ARM = 1.5, REACH = 800, AGAIN = 60;

/** Leaves out lamps that would stand in the middle of another street, as at a crossing. Roads are [width, x, y, x, y, ...] in half meters. */
export function besideRoads(lamps: Lamp[], roads: readonly number[][]): Lamp[] {
  const CELL = 40, cells = new Map<number, number[]>(), key = (i: number, j: number) => (i + 5000) * 10007 + j + 5000;
  const flat: number[] = [];
  for (const [wide, ...l] of roads) for (let i = 0; i + 3 < l.length; i += 2) {
    const ax = l[i] / 2, az = -l[i + 1] / 2, bx = l[i + 2] / 2, bz = -l[i + 3] / 2, r = wide / 2, n = flat.push(ax, az, bx, bz, r) / 5 - 1, long = Math.hypot(bx - ax, bz - az), steps = Math.ceil(long / CELL) || 1, seen = new Set<number>();
    // The cells beside the line, in steps no longer than a cell.
    for (let s = 0; s <= steps; s++) { const x = ax + ((bx - ax) * s) / steps, z = az + ((bz - az) * s) / steps, ci = Math.floor(x / CELL), cj = Math.floor(z / CELL); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) seen.add(key(ci + a, cj + b)); }
    for (const k of seen) { const c = cells.get(k); if (c) c.push(n); else cells.set(k, [n]); }
  }
  return lamps.filter(([x, , z]) => !cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)))?.some((n) => {
    const [ax, az, bx, bz, r] = flat.slice(n * 5, n * 5 + 5), dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t) < r - 0.6;
  }));
}

const vertex = /* glsl */ `
  // Sideways, up, and out over the street, before and after the thickness is added.
  attribute vec3 aOff; attribute float aHalf; attribute float aLens; attribute vec3 aAt; attribute vec2 aWay;
  uniform float uScale;
  varying float vLens; varying float vUp; varying float vFade;
  void main() {
    vec4 mv = modelViewMatrix * vec4(aAt, 1.0);
    // Never thinner than a pixel or so, or a post would break into dots.
    vec3 p = position + aOff * max(aHalf, 0.6 * -mv.z / uScale);
    vLens = aLens; vUp = position.y / ${LAMP}.0; vFade = 1.0 - smoothstep(${REACH * 0.5}.0, ${REACH * 0.95}.0, -mv.z);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(aAt + vec3(aWay.x * p.z - aWay.y * p.x, p.y, aWay.y * p.z + aWay.x * p.x), 1.0);
  }`;
const fragment = /* glsl */ `
  uniform float uNight;
  varying float vLens; varying float vUp; varying float vFade;
  void main() {
    // Lit by the pavement below and by its own lamp above.
    vec3 c = mix(vec3(0.17, 0.15, 0.14), vec3(0.34, 0.27, 0.20), abs(vUp - 0.45) * 1.8);
    gl_FragColor = vec4(mix(c, vec3(1.0, 0.86, 0.60), vLens), vFade * smoothstep(0.05, 0.3, uNight));
  }`;

/** The posts of street lamps near the middle of the view, for someone who looks from the air. Whoever roams gets better ones, in `explore/posts.ts`. */
export function buildMasts(lamps: readonly Lamp[], uNight: THREE.IUniform<number>, uScale: THREE.IUniform<number>, small: boolean) {
  const most = small ? 500 : 1500, position: number[] = [], off: number[] = [], half: number[] = [], lens: number[] = [];
  /** A thin box from one spot to another, drawn from its middle line so it can grow thicker. */
  const bar = (a: number[], b: number[], u: number[], v: number[], r: number, l: number) => {
    const corner = (end: number[], i: number) => { const s = [1, 1, -1, -1][i], t = [1, -1, -1, 1][i]; position.push(...end); off.push(...u.map((q, k) => q * s + v[k] * t)); half.push(r); lens.push(l); };
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; corner(a, i); corner(a, j); corner(b, j); corner(a, i); corner(b, j); corner(b, i); }
    for (const i of [0, 1, 2, 0, 2, 3]) corner(b, i);
  };
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  bar([0, -1, -ARM], [0, LAMP + 0.1, -ARM], X, Z, 0.09, 0);
  bar([0, LAMP + 0.1, -ARM], [0, LAMP + 0.1, 0.35], X, Y, 0.07, 0);
  bar([0, LAMP - 0.05, -0.4], [0, LAMP - 0.05, 0.4], X, Y, 0.16, 1);
  const g = new THREE.InstancedBufferGeometry(), at = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3), way = new THREE.InstancedBufferAttribute(new Float32Array(most * 2), 2);
  for (const [name, a, n] of [["position", position, 3], ["aOff", off, 3], ["aHalf", half, 1], ["aLens", lens, 1]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
  g.setAttribute("aAt", at); g.setAttribute("aWay", way); g.instanceCount = 0;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { uNight, uScale }, transparent: true, side: THREE.DoubleSide }));
  mesh.frustumCulled = false; mesh.renderOrder = 10; mesh.visible = false;
  let cx = Infinity, cz = Infinity;
  return {
    mesh,
    /** Puts posts around a spot on the ground. `on` is false by day, from high up and while someone roams. */
    follow(x: number, z: number, on: boolean) {
      mesh.visible = on;
      if (!on || Math.hypot(x - cx, z - cz) < AGAIN) return;
      cx = x; cz = z;
      const near: [number, Lamp][] = [];
      for (const l of lamps) { const d = Math.hypot(l[0] - x, l[2] - z); if (d < REACH) near.push([d, l]); }
      if (near.length > most) near.sort((a, b) => a[0] - b[0]).length = most;
      near.forEach(([, [lx, ly, lz, , dx, dz]], i) => { at.setXYZ(i, lx, ly - LAMP, lz); way.setXY(i, dx, dz); });
      at.needsUpdate = way.needsUpdate = true; g.instanceCount = near.length;
    },
  };
}

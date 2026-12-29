import * as THREE from "three";
import type { Ground } from "../hills.ts";
import type { Solid } from "../pick.ts";
import type { Lights } from "../neon.ts";
import type { VehicleSpot } from "../lanes.ts";

/** How far the picture of rooftops reaches from its middle, in meters, and how many cells it has across. */
const REACH = 256, ACROSS = 128, CELL = (2 * REACH) / ACROSS;
/** Lower than any ground around, where nothing stands. */
const NOTHING = -500;
/** How far apart the ground is compared, in meters. Wide enough that the creases between its triangles don't show. */
const SPAN = 6;

export type NightSource = { x: number; y: number; z: number; width: number; color: THREE.Color };

/** Approximate the light of a sign by its color and center, never by its writing. */
export function nightSources(lights: Lights, spot: (at: [number, number]) => readonly [number, number], ground: Ground): NightSource[] {
  const found: NightSource[] = [];
  for (const board of lights.boards ?? []) {
    const [x, z] = spot(board.at), a = board.out * Math.PI / 180, dx = Math.sin(a), dz = -Math.cos(a);
    const away = board.hang === "blade" ? 0.12 + board.size[0] / 2 : 0.14;
    found.push({ x: x + dx * away, z: z + dz * away, y: ground(x + dx, z + dz) + board.up + board.size[1] / 2, width: Math.max(0.5, Math.min(4, board.size[0] / 2)), color: new THREE.Color(board.colors[board.look === "edge" ? 1 : 0]).multiplyScalar(board.glow ?? 1) });
  }
  for (const front of lights.fronts ?? []) {
    const a = spot(front.from), b = spot(front.to), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
    found.push({ x, z, y: ground(x, z) + front.high / 2, width: Math.min(4, Math.max(0.5, Math.hypot(a[0] - b[0], a[1] - b[1]) / 2)), color: new THREE.Color(front.color).multiplyScalar(front.glow ?? 1) });
  }
  for (const screen of lights.screens ?? []) {
    const a = spot(screen.from), b = spot(screen.to), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
    if (screen.colors.length) found.push({ x, z, y: ground(x, z) + (screen.low + screen.high) / 2, width: Math.min(4, Math.max(0.5, Math.hypot(a[0] - b[0], a[1] - b[1]) / 2)), color: new THREE.Color(screen.colors[0]) });
  }
  for (const pylon of lights.pylons ?? []) {
    const [x, z] = spot(pylon.at), a = pylon.turn * Math.PI / 180, sx = -Math.cos(a), sz = -Math.sin(a), dx = Math.sin(a), dz = -Math.cos(a);
    for (const box of pylon.boxes) {
      if (!(box.glow && box.glow > 0)) continue;
      found.push({ x: x + sx * (box.x ?? 0) + dx * (box.y ?? 0), z: z + sz * (box.x ?? 0) + dz * (box.y ?? 0), y: ground(x, z) + (box.low + box.high) / 2, width: Math.min(4, Math.max(0.5, box.w / 2)), color: new THREE.Color(box.color).multiplyScalar(box.glow) });
    }
  }
  return found;
}

/** How far a light still reaches a puddle, in meters. */
const FAR = 80;

/** The nearest few, each weaker the closer it comes to the first one left out, so none appears or goes all at once. */
function nearest(sources: NightSource[], many: number, x: number, z: number): NightSource[] {
  const near = sources.map((s) => ({ s, away: Math.hypot(s.x - x, s.z - z) })).filter((a) => a.away < FAR).sort((a, b) => a.away - b.away);
  const end = near[many]?.away ?? FAR, soft = Math.max(1, end * 0.2);
  return near.slice(0, many).map(({ s, away }) => ({ ...s, color: s.color.clone().multiplyScalar(Math.min(1, (end - away) / soft)) }));
}

/** The lights that puddles around a spot mirror: six fixed ones, and the headlights of two cars that come toward it. */
export function nearbyLights(sources: NightSource[], cars: readonly VehicleSpot[], x: number, z: number): NightSource[] {
  const coming = cars.flatMap((c) => {
    const away = Math.hypot(c.x - x, c.z - z), toward = ((x - c.x) * c.sin + (z - c.z) * c.cos) / Math.max(away, 0.001);
    if (c.y <= NOTHING || away > FAR + c.long || toward <= 0) return [];
    // A headlight dims as it turns away, like the lamp itself.
    return { x: c.x + c.sin * c.long / 2, y: c.y + 0.65, z: c.z + c.cos * c.long / 2, width: 0.8, color: new THREE.Color(1, 0.94, 0.8).multiplyScalar(Math.min(1, toward / 0.45)) };
  });
  return [...nearest(sources, 6, x, z), ...nearest(coming, 2, x, z)];
}

/** How the ground lies at a spot: how fast it rises toward the east and the south, and how far it sinks below what is around it, in meters. Rain stands where it is level or sunken, and runs off everywhere else. */
export function lieOf(ground: Ground, x: number, z: number): [east: number, south: number, sunken: number] {
  const w = ground(x - SPAN, z), e = ground(x + SPAN, z), n = ground(x, z - SPAN), s = ground(x, z + SPAN);
  return [(e - w) / (2 * SPAN), (s - n) / (2 * SPAN), (w + e + n + s) / 4 - ground(x, z)];
}

/** Marks how high the buildings stand in each cell around a spot, row by row from the north. */
export function rooftops(solids: Solid[], x: number, z: number) {
  const high = new Float32Array(ACROSS * ACROSS).fill(NOTHING), x0 = x - REACH, z0 = z - REACH;
  for (const { ring, box, high: top, open } of solids) {
    if (open || box.max.x < x0 || box.min.x > x + REACH || box.max.z < z0 || box.min.z > z + REACH) continue;
    const from = Math.max(0, Math.ceil((box.min.z - z0) / CELL - 0.5)), to = Math.min(ACROSS - 1, Math.floor((box.max.z - z0) / CELL - 0.5));
    for (let j = from; j <= to; j++) {
      const north = -(z0 + (j + 0.5) * CELL), cuts: number[] = [];
      for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) { const a = ring[i], b = ring[k]; if (a.y > north !== b.y > north) cuts.push(((b.x - a.x) * (north - a.y)) / (b.y - a.y) + a.x); }
      cuts.sort((a, b) => a - b);
      for (let k = 0; k + 1 < cuts.length; k += 2) for (let i = Math.max(0, Math.ceil((cuts[k] - x0) / CELL - 0.5)); i <= Math.min(ACROSS - 1, Math.floor((cuts[k + 1] - x0) / CELL - 0.5)); i++) high[j * ACROSS + i] = Math.max(high[j * ACROSS + i], top);
    }
  }
  return high;
}

/** What puddles mirror: how high the buildings around a person stand. Only rain looks at it. */
export function mirrorOf() {
  const data = new Uint16Array(ACROSS * ACROSS).fill(THREE.DataUtils.toHalfFloat(NOTHING));
  const roofs = new THREE.DataTexture(data, ACROSS, ACROSS, THREE.RedFormat, THREE.HalfFloatType);
  roofs.minFilter = roofs.magFilter = THREE.LinearFilter;
  roofs.needsUpdate = true;
  /** The middle of the picture, and half its width. */
  const where = new THREE.Vector3(0, 0, REACH);
  const lights = Array.from({ length: 8 }, () => new THREE.Vector4()), colors = Array.from({ length: 8 }, () => new THREE.Vector3()), count = { value: 0 };
  return {
    uniforms: { uRoofs: { value: roofs }, uRoofsAt: { value: where }, uNightSources: { value: lights }, uNightColors: { value: colors }, uNightCount: count },
    lights(sources: NightSource[]) {
      count.value = Math.min(lights.length, sources.length);
      for (let i = 0; i < count.value; i++) {
        const s = sources[i];
        lights[i].set(s.x, s.y, s.z, s.width);
        colors[i].set(s.color.r, s.color.g, s.color.b);
      }
    },
    draw(solids: Solid[], x: number, z: number) {
      where.set(x, z, REACH);
      rooftops(solids, x, z).forEach((h, i) => { data[i] = THREE.DataUtils.toHalfFloat(h); });
      roofs.needsUpdate = true;
    },
    dispose() { roofs.dispose(); },
  };
}

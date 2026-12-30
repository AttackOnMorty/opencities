// The shapes that the front of every house style is made of.
import * as THREE from "three";
import { cornersOf } from "../corners.ts";
import { FACADE } from "../shaders.ts";

export type Color = readonly number[];
const colors = new Map<string, Color>();
export const rgb = (hex: string): Color => { let own = colors.get(hex); if (!own) colors.set(hex, (own = new THREE.Color(hex).toArray())); return own; };
export const shade = (c: Color, by: number): Color => c.map((v) => Math.min(1, v * by));

/** A wall to draw on. `u` runs along it from the left as someone in front of it sees it, `h` is the height above the house's footing and `v` how far something stands out. */
export type Wall = { a: THREE.Vector2; dx: number; dy: number; len: number; foot: number };
type Mesh = ReturnType<typeof cornersOf>;
export type Spot = readonly [u: number, h: number, v: number];

export type Kit = {
  quad(p: Spot, q: Spot, r: Spot, s: Spot, color: Color, way?: Spot): void;
  panel(u0: number, u1: number, h0: number, h1: number, v: number, color: Color): void;
  box(u0: number, u1: number, h0: number, h1: number, v0: number, v1: number, color: Color): void;
  strip(u0: number, h0: number, u1: number, h1: number, wide: number, v: number, color: Color): void;
  triangle(p: Spot, q: Spot, r: Spot, color: Color): void;
  glass(u0: number, u1: number, h0: number, h1: number, v: number): void;
  window(u: number, w: number, h0: number, h1: number, v: number, frame: Color, bar?: "across" | "upright" | "both"): void;
  arch(u: number, w: number, h: number, v: number, color: Color): void;
  face(u0: number, v0: number, u1: number, v1: number): { k: Kit; len: number };
};

/** A small set of shapes that every style is made of. Another style should need only these. */
export function kit(mesh: Mesh, { a, dx, dy, foot }: Wall, seed: number): Kit {
  const about = [seed, 0, FACADE.plain, 80];
  const put = ([u, h, v]: Spot, n: Color, color: Color, x = u, /* Upright pieces are wall, so lamps light them and snow stays off. Only what faces up counts as roof. */ y = n[1] > 0.5 ? -1 : Math.max(h, 0.01), kind: readonly number[] = about) => mesh.put(a.x + dx * u + dy * v, foot + h, -(a.y + dy * u - dx * v), n[0], n[1], n[2], x, y, kind, color);
  /** A flat piece with four corners, facing `along`, `up` and `out` as the wall sees it. */
  const quad = (p: Spot, q: Spot, r: Spot, s: Spot, color: Color, [along, up, out]: Spot = [0, 0, 1]) => {
    const n = [dx * along + dy * out, up, -dy * along + dx * out], first = put(p, n, color);
    put(q, n, color);
    const third = put(r, n, color);
    mesh.again(first); mesh.again(third);
    put(s, n, color);
  };
  const tool: Kit = {
    quad,
    panel: (u0: number, u1: number, h0: number, h1: number, v: number, color: Color) => quad([u0, h0, v], [u1, h0, v], [u1, h1, v], [u0, h1, v], color),
    /** A block that stands out of the wall. Its back isn't drawn. */
    box(u0: number, u1: number, h0: number, h1: number, v0: number, v1: number, color: Color) {
      tool.panel(u0, u1, h0, h1, v1, color);
      quad([u0, h1, v1], [u1, h1, v1], [u1, h1, v0], [u0, h1, v0], color, [0, 1, 0]);
      if (h0 > 0.3) quad([u0, h0, v0], [u1, h0, v0], [u1, h0, v1], [u0, h0, v1], shade(color, 0.8), [0, -1, 0]);
      quad([u0, h0, v0], [u0, h0, v1], [u0, h1, v1], [u0, h1, v0], color, [-1, 0, 0]);
      quad([u1, h0, v1], [u1, h0, v0], [u1, h1, v0], [u1, h1, v1], color, [1, 0, 0]);
    },
    /** A flat strip from one spot of the wall to another, such as a slanted timber. */
    strip(u0: number, h0: number, u1: number, h1: number, wide: number, v: number, color: Color) {
      const l = Math.hypot(u1 - u0, h1 - h0) || 1, x = (-(h1 - h0) / l) * wide / 2, y = ((u1 - u0) / l) * wide / 2;
      quad([u0 - x, h0 - y, v], [u1 - x, h1 - y, v], [u1 + x, h1 + y, v], [u0 + x, h0 + y, v], color);
    },
    triangle(p: Spot, q: Spot, r: Spot, color: Color) { const n = [dy, 0, dx]; put(p, n, color); put(q, n, color); put(r, n, color); },
    /** A window pane, which mirrors the sky and has its own light after dark. */
    glass(u0: number, u1: number, h0: number, h1: number, v: number) {
      const kind = [seed, 0, FACADE.glass, h1 + (h1 > 5.8 ? 1.2 : 0.3)], n = [dy, 0, dx], c = [0.2, 0.22, 0.24], first = put([u0, h0, v], n, c, 0, h0, kind);
      put([u1, h0, v], n, c, 1, h0, kind);
      const third = put([u1, h1, v], n, c, 1, h1, kind);
      mesh.again(first); mesh.again(third);
      put([u0, h1, v], n, c, 0, h1, kind);
    },
    /** A pane in a frame, with a bar across where the two sashes meet, or upright between two casements. */
    window(u: number, w: number, h0: number, h1: number, v: number, frame: Color, bar: "across" | "upright" | "both" = "across") {
      const t = 0.09;
      tool.glass(u - w / 2, u + w / 2, h0, h1, v + 0.02);
      for (const [x0, x1, y0, y1] of [[u - w / 2 - t, u + w / 2 + t, h1, h1 + t], [u - w / 2 - t, u - w / 2, h0, h1], [u + w / 2, u + w / 2 + t, h0, h1]]) tool.panel(x0, x1, y0, y1, v + 0.06, frame);
      if (bar !== "upright") tool.panel(u - w / 2, u + w / 2, (h0 + h1) / 2 - 0.035, (h0 + h1) / 2 + 0.035, v + 0.05, frame);
      if (bar !== "across") tool.panel(u - 0.035, u + 0.035, h0, h1, v + 0.05, frame);
    },
    /** A half circle of glass or color on top of an opening, such as an arched window. */
    arch(u: number, w: number, h: number, v: number, color: Color) {
      const at = (i: number): Spot => [u + Math.cos((i * Math.PI) / 6) * w / 2, h + Math.sin((i * Math.PI) / 6) * w / 2, v];
      for (let i = 0; i < 6; i++) tool.triangle([u, h, v], at(i), at(i + 1), color);
    },
    /** Another wall that stands on this one, such as the slanted side of a bay window. `u` starts at its left again. */
    face(u0: number, v0: number, u1: number, v1: number): { k: Kit; len: number } {
      const len = Math.hypot(u1 - u0, v1 - v0), c = (u1 - u0) / len, s = (v1 - v0) / len;
      return { k: kit(mesh, { a: new THREE.Vector2(a.x + dx * u0 + dy * v0, a.y + dy * u0 - dx * v0), dx: dx * c + dy * s, dy: dy * c - dx * s, len, foot }, seed), len };
    },
  };
  return tool;
}


export type House = { k: Kit; /** How long the wall is, and how high its gutter. */ len: number; eaves: number; /** The wall's color, and a number from 0 to 1 for each choice that this house makes. */ wall: Color; /** The color of its roof, for porches that match. */ roof: Color; roll: (salt: number) => number; /** Whether this is the side with the door, and the free space in front of it in meters. */ front: boolean; gap: number; shop: boolean; /** Whether it is near enough to see boards and shingles. */ fine: boolean; walk: number; /** Whether it stands in line with that side, as part of the same front. */ street: boolean; /** The line of the roof above this wall, from left to right, where it rises above the gutter. */ gable?: [u: number, top: number][]; /** Whether it is too far away to see frames, whether its roof is a vault, and a number of its own for each wall of a house with many. */ far?: boolean; round?: boolean; nth?: number };

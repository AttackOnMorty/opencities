import { type Hour, HOURS, type Spot, type Time } from "./light.ts";

/** Where the sun stands: degrees above the horizon, and degrees clockwise from north. */
export type Sun = { high: number; way: number };
const RAD = Math.PI / 180, wrap = (d: number) => ((d % 360) + 360) % 360, sin = (d: number) => Math.sin(d * RAD), cos = (d: number) => Math.cos(d * RAD);

/** The sun over a place at a moment, right to a small part of a degree. From the low-precision formulas of the Astronomical Almanac. */
export function sunAt(date: Date, lat: number, lon: number): Sun {
  const days = date.getTime() / 86400000 - 10957.5, mean = wrap(280.46 + 0.9856474 * days), round = wrap(357.528 + 0.9856003 * days);
  const along = mean + 1.915 * sin(round) + 0.02 * sin(2 * round), tilt = 23.439 - 0.0000004 * days;
  const east = Math.atan2(cos(tilt) * sin(along), cos(along)) / RAD, north = Math.asin(sin(tilt) * sin(along)) / RAD;
  const turn = wrap(280.46062 + 360.98564737 * days) + lon - east;
  return { high: Math.asin(sin(lat) * sin(north) + cos(lat) * cos(north) * cos(turn)) / RAD, way: wrap(Math.atan2(-cos(north) * sin(turn), sin(north) * cos(lat) - cos(north) * sin(lat) * cos(turn)) / RAD) };
}
const spot = (high: number, way: number): Spot => [sin(way) * cos(high), sin(high), -cos(way) * cos(high)];
/** How far the sun moved between two moments, in degrees. */
export const moved = (a: Sun, b: Sun) => { const p = spot(a.high, a.way), q = spot(b.high, b.way); return Math.acos(Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])) / RAD; };

/** How gray a sky is when clouds cover this much of it. Up to three quarters, the sun still finds its way through. */
export const overcast = (clouds: number | null) => { const t = Math.min(1, Math.max(0, ((clouds ?? 0) - 0.75) / 0.25)); return 0.8 * t * t * (3 - 2 * t); };

/** The blue minutes after the sun is gone, when the lamps are on and the sky still glows. */
const DUSK: Hour = { sky: "#17274d", mid: "#4a5478", horizon: "#94757f", storm: "#363a48", sun: [0, 1, 0], disc: [0, 0, 0], beam: [0.24, 0.24, 0.34], shade: [0.4, 0.42, 0.58], ground: [0.4, 0.4, 0.54], glare: [0.42, 0.26, 0.2], dark: 0.12, night: 0.7, lit: 0.6 };
const STEPS = (low: Hour): [high: number, hour: Hour][] => [[-12, HOURS.night], [-6, DUSK], [4, low], [21, HOURS.afternoon], [50, HOURS.noon]];
const blend = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => { const x = parseInt(a.slice(i, i + 2), 16); return Math.round(x + (parseInt(b.slice(i, i + 2), 16) - x) * k).toString(16).padStart(2, "0"); }).join("")}`;

/** The time of day that somebody could choose which comes closest. */
export const nameOf = ({ high, way }: Sun): Time => (high < -6 ? "night" : high < 10 ? (way < 180 ? "sunrise" : "sunset") : high < 42 ? "afternoon" : "noon");

/** The light for any height of the sun, between the times of day that somebody can choose. */
export function hourAt({ high, way }: Sun): Hour {
  if (high <= -12) return HOURS.night;
  const morning = way < 180, steps = STEPS(morning ? HOURS.sunrise : HOURS.sunset), i = Math.max(1, steps.findIndex(([h]) => high < h)), last = high >= 50;
  const [[from, a], [to, b]] = last ? [steps[3], steps[4]] : [steps[i - 1], steps[i]], k = last ? 1 : (high - from) / (to - from);
  const n = (x: number, y: number) => x + (y - x) * k, three = (x: Spot, y: Spot): Spot => [n(x[0], y[0]), n(x[1], y[1]), n(x[2], y[2])];
  // Once the last light is nearly gone, the moon of the night takes over. It isn't where the real moon stands.
  const moon = high < -6;
  return {
    sky: blend(a.sky, b.sky, k), mid: blend(a.mid, b.mid, k), horizon: blend(a.horizon, b.horizon, k), storm: blend(a.storm, b.storm, k),
    // The light never comes from very low, or shadows would cross the whole city, and never from straight above, where the shadow's picture has no up.
    sun: moon ? HOURS.night.sun : spot(Math.min(80, Math.max(24, high)), way), disc: moon ? HOURS.night.disc : spot(high, way),
    beam: three(a.beam, b.beam), shade: three(a.shade, b.shade), ground: three(a.ground, b.ground), glare: three(a.glare, b.glare),
    dark: n(a.dark, b.dark), night: n(a.night, b.night), lit: moon ? HOURS.night.lit : n(a.lit, b.lit), morning, ...(moon && { moon, rise: Math.max(-9, high) }),
  };
}

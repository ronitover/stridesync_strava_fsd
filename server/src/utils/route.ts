import type { SportType } from '../types/index.js';

export type RoutePoint = [number, number];

// Small deterministic PRNG (mulberry32): the same seed always gives the same route.
function prng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Scales points to fill the 0–1 box with a small margin.
function normalise(points: RoutePoint[]): RoutePoint[] {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const round = (n: number) => Math.round(n * 1000) / 1000;
  return points.map(([x, y]) => [round(0.06 + ((x - minX) / spanX) * 0.88), round(0.08 + ((y - minY) / spanY) * 0.84)]);
}

// Runs, walks and hikes are wobbly loops; rides are long meandering lines; swims are pool lengths.
export function generateRoute(seed: number, type: SportType): RoutePoint[] {
  const rand = prng(seed * 9973 + type.length);
  const points: RoutePoint[] = [];

  if (type === 'ride') {
    const waves = [0, 1, 2].map(() => ({ amp: 0.08 + rand() * 0.18, freq: 1 + rand() * 3, phase: rand() * Math.PI * 2 }));
    let drift = 0;
    for (let i = 0; i <= 60; i++) {
      const x = i / 60;
      drift += (rand() - 0.5) * 0.04;
      const y = 0.5 + drift + waves.reduce((sum, w) => sum + w.amp * Math.sin(x * w.freq * Math.PI * 2 + w.phase), 0);
      points.push([x, y]);
    }
    return normalise(points);
  }

  if (type === 'swim') {
    const lanes = 4 + Math.floor(rand() * 4);
    for (let lane = 0; lane < lanes; lane++) {
      const y = lane / (lanes - 1);
      const [from, to] = lane % 2 === 0 ? [0, 1] : [1, 0];
      points.push([from, y], [to, y]);
    }
    return normalise(points);
  }

  const wobble = type === 'hike' ? 0.22 : type === 'walk' ? 0.1 : 0.15;
  const harmonics = [2, 3, 5].map((k) => ({ k, amp: rand() * wobble, phase: rand() * Math.PI * 2 }));
  const steps = 56;
  // Stop just short of a full circle so start and finish dots don't overlap.
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2 * 0.94;
    const r = 1 + harmonics.reduce((sum, h) => sum + h.amp * Math.sin(h.k * a + h.phase), 0) + (rand() - 0.5) * 0.04;
    points.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return normalise(points);
}

// Stable numeric seed from a Mongo ObjectId string.
export function seedFromId(id: string): number {
  return parseInt(id.slice(-8), 16);
}

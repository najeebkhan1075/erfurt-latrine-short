// Erfurt Latrine Disaster (1184). Timed to words.json (230 words, 65.075 s, 1952 frames).
export const FPS = 30; export const TOTAL = 1952; export const D0 = 0.0;
export const PARK: V3 = [150, D0, -150]; export const POND_AT: V3 = [150, D0, -150];
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const EXPLODE = 24.578; export const HIT = 31.033; export const FLAK = 47.765; export const PATCH = 32.476; export const KETTLE = 64.646;
export type Light = "day" | "golden"; export type Crowd = "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number; towns?: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 136, light: "day", crowd: "none", tau: (t) => t },
  { id: 2, a: 136, b: 309, light: "day", crowd: "none", tau: (t) => t },
  { id: 3, a: 309, b: 452, light: "day", crowd: "none", tau: (t) => t },
  { id: 4, a: 452, b: 586, light: "day", crowd: "none", tau: (t) => t },
  { id: 5, a: 586, b: 709, light: "day", crowd: "none", tau: (t) => t },
  { id: 6, a: 709, b: 803, light: "day", crowd: "none", tau: (t) => t },
  { id: 7, a: 803, b: 974, light: "day", crowd: "none", tau: (t) => t },
  { id: 8, a: 974, b: 1082, light: "day", crowd: "none", tau: (t) => t },
  { id: 9, a: 1082, b: 1177, light: "day", crowd: "none", tau: (t) => t },
  { id: 10, a: 1177, b: 1248, light: "day", crowd: "none", tau: (t) => t },
  { id: 11, a: 1248, b: 1366, light: "day", crowd: "none", tau: (t) => t },
  { id: 12, a: 1366, b: 1561, light: "day", crowd: "none", tau: (t) => t },
  { id: 13, a: 1561, b: 1678, light: "day", crowd: "none", tau: (t) => t },
  { id: 14, a: 1678, b: 1952, light: "golden", crowd: "none", tau: (t) => t },
];
export const XFADE: Record<number, number> = { 3: 8, 5: 8, 7: 8, 9: 8, 11: 8, 13: 8, 14: 8 };
export const FLASH_AT = 136;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const S1a=(f:number)=>dolly([3.4, 4.6, 15.5],[0, 2.4, -1],pushK(f,0,0.0017),{fov:47,roll:0});
const S1b=(f:number)=>dolly([-3.0, 4.3, 14.6],[0, 2.3, -1],pushK(f,68,0.0017),{fov:45,roll:0.03});
const S2a=(f:number)=>dolly([-4.2, 5.2, 17.5],[0, 3.2, -3],pushK(f,136,0.0017),{fov:47,roll:0});
const S2b=(f:number)=>dolly([3.8, 4.9, 16.6],[0, 3.0, -3],pushK(f,222,0.0017),{fov:45,roll:-0.03});
const S3a=(f:number)=>dolly([3.2, 4.8, 15.5],[0, 2.4, -1],pushK(f,309,0.0017),{fov:47,roll:0});
const S3b=(f:number)=>dolly([-2.8, 4.5, 14.6],[0, 2.3, -1],pushK(f,380,0.0017),{fov:45,roll:0.03});
const S4a=(f:number)=>dolly([-3.4, 4.6, 16.5],[0, 2.6, -1],pushK(f,452,0.0017),{fov:47,roll:0});
const S4b=(f:number)=>dolly([3.0, 4.3, 15.6],[0, 2.5, -1],pushK(f,519,0.0017),{fov:45,roll:-0.03});
const S5a=(f:number)=>dolly([2.8, 4.8, 15.5],[0, 2.4, -1],pushK(f,586,0.0017),{fov:47,roll:0});
const S5b=(f:number)=>dolly([-3.2, 4.5, 14.6],[0, 2.3, -1],pushK(f,647,0.0017),{fov:45,roll:0.03});
const S6a=(f:number)=>dolly([-3.6, 5.0, 16.5],[0, 2.2, -1],pushK(f,709,0.0017),{fov:47,roll:0});
const S6b=(f:number)=>dolly([3.2, 4.7, 15.6],[0, 2.1, -1],pushK(f,756,0.0017),{fov:45,roll:-0.03});
const S7a=(f:number)=>dolly([3.4, 4.8, 15.5],[0, 2.2, -1],pushK(f,803,0.0017),{fov:47,roll:0});
const S7b=(f:number)=>dolly([-3.0, 4.5, 14.6],[0, 2.1, -1],pushK(f,888,0.0017),{fov:45,roll:0.03});
const S8a=(f:number)=>dolly([1.2, 4.2, 14.5],[1.6, 2.4, -2],pushK(f,974,0.0017),{fov:47,roll:0});
const S8b=(f:number)=>dolly([-1.4, 4.0, 13.8],[1.6, 2.3, -2],pushK(f,1028,0.0017),{fov:45,roll:-0.03});
const S9a=(f:number)=>dolly([-3.8, 5.0, 16.5],[0.6, 2.4, -2],pushK(f,1082,0.0017),{fov:47,roll:0});
const S9b=(f:number)=>dolly([3.4, 4.7, 15.6],[0.6, 2.3, -2],pushK(f,1129,0.0017),{fov:45,roll:0.03});
const S10a=(f:number)=>dolly([2.6, 4.4, 15.0],[1.8, 2.2, -2],pushK(f,1177,0.0017),{fov:47,roll:0});
const S10b=(f:number)=>dolly([-2.2, 4.2, 14.2],[1.8, 2.1, -2],pushK(f,1212,0.0017),{fov:45,roll:-0.03});
const S11a=(f:number)=>dolly([-4.0, 5.0, 17.0],[0, 3.0, -3],pushK(f,1248,0.0017),{fov:47,roll:0});
const S11b=(f:number)=>dolly([3.6, 4.7, 16.2],[0, 2.9, -3],pushK(f,1307,0.0017),{fov:45,roll:0.03});
const S12a=(f:number)=>dolly([-3.2, 5.4, 16.5],[0, 3.6, -1],pushK(f,1366,0.0017),{fov:47,roll:0});
const S12b=(f:number)=>dolly([2.9, 5.1, 15.6],[0, 3.5, -1],pushK(f,1463,0.0017),{fov:45,roll:-0.03});
const S13a=(f:number)=>dolly([3.4, 5.0, 16.0],[0, 3.0, -1],pushK(f,1561,0.0017),{fov:47,roll:0});
const S13b=(f:number)=>dolly([-3.0, 4.7, 15.2],[0, 2.9, -1],pushK(f,1619,0.0017),{fov:45,roll:0.03});
const S14a=(f:number)=>dolly([-3.8, 4.8, 16.8],[0, 3.0, -3],pushK(f,1678,0.0017),{fov:47,roll:0});
const S14b=(f:number)=>dolly([3.4, 4.5, 16.0],[0, 2.9, -3],pushK(f,1815,0.0017),{fov:45,roll:-0.03});
const CAMS: Record<number, Key[]> = {
 1:[{f:0,s:S1a},{f:68,dur:26,s:S1b}],
 2:[{f:136,s:S2a},{f:222,dur:26,s:S2b}],
 3:[{f:309,s:S3a},{f:380,dur:26,s:S3b}],
 4:[{f:452,s:S4a},{f:519,dur:26,s:S4b}],
 5:[{f:586,s:S5a},{f:647,dur:26,s:S5b}],
 6:[{f:709,s:S6a},{f:756,dur:26,s:S6b}],
 7:[{f:803,s:S7a},{f:888,dur:26,s:S7b}],
 8:[{f:974,s:S8a},{f:1028,dur:26,s:S8b}],
 9:[{f:1082,s:S9a},{f:1129,dur:26,s:S9b}],
 10:[{f:1177,s:S10a},{f:1212,dur:26,s:S10b}],
 11:[{f:1248,s:S11a},{f:1307,dur:26,s:S11b}],
 12:[{f:1366,s:S12a},{f:1463,dur:26,s:S12b}],
 13:[{f:1561,s:S13a},{f:1619,dur:26,s:S13b}],
 14:[{f:1678,s:S14a},{f:1815,dur:26,s:S14b}],
};
const KICKS: [number, number][] = [[EXPLODE, 0.55]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(SHOTS[id - 1].tau(T(f)));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
{f:0,cInf:7,focus:()=>[0,2.4,0]},
{f:136,cInf:0,focus:()=>[0,2.0,0]},
{f:309,cInf:6,focus:()=>[0,2.0,0]},
{f:452,cInf:10,focus:()=>[0,1.8,0]},
{f:586,cInf:5,focus:()=>[0,2.2,0]},
{f:709,cInf:0,focus:()=>[0,2.0,0]},
{f:803,cInf:6,focus:()=>[0,2.1,0]},
{f:974,cInf:0,focus:()=>[0,2.2,0]},
{f:1082,cInf:9,focus:()=>[0,1.9,0]},
{f:1177,cInf:8,focus:()=>[0,2.0,0]},
{f:1248,cInf:6,focus:()=>[0,2.1,0]},
{f:1366,cInf:5,focus:()=>[0,2.4,0]},
{f:1561,cInf:0,focus:()=>[0,2.2,0]},
{f:1678,cInf:6,focus:()=>[0,2.3,0]},
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];

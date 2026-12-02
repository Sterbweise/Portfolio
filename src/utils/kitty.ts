// src/utils/kitty.ts: a cat, seen from the side, printed in type.
//
// The cat is a small skeleton posed from a handful of numbers, then drawn as
// one smooth signed-distance shape and cut into a grid of terminal cells
// (1.85 times as tall as wide). Every lit cell is one character of TEXT, its
// colour from the light on a rounded body, tabby stripes and the edge cover.
// The same code prints the sleeping cat into the HTML at build time and
// animates it in the browser (utils/kitty-life.ts).
//
// The anatomy follows the real thing: a cat walks on its toes, so each hind
// leg is three bones (thigh, shin, then the long foot up to the hock: the
// knee forward, the hock back) and each foreleg folds its paw back as it
// swings. The walk is the cat's four-beat lateral sequence: left hind, left
// fore, right hind, right fore, a quarter cycle apart, each foot down for
// about 60% of the cycle.
//
// World units: the cat faces -x (left), y grows down, the ground is y = 1.

const TEXT = "killianchandeze/sterbweise/kchndz.dev/c#.net/";

/** Cells per world unit, across. */
export const S = 20;
/** Cell height over cell width. */
export const CELL = 1.85;
export const COLS = 80;
export const ROWS = 32;
export const GROUND = 1.0;
/** World x of the grid's left edge: the grid is centred on x = 0, so the cat can face either way. */
export const X0 = -COLS / S / 2;
/** World y of the grid's top edge: the ground falls in the last row. */
export const Y0 = GROUND + 0.06 - (ROWS * CELL) / S;

/** Share of the cycle each foot is on the ground. */
const DUTY = 0.62;
const AMP_WALK = 0.27; // half a step, standing tall
const AMP_STALK = 0.19; // half a step, crouched
/** Ground covered per walk cycle (2π of phase), for a given crouch. */
export const stride = (crouch = 0) => (2 * lerp(AMP_WALK, AMP_STALK, clamp01(crouch))) / DUTY;
/** World x of the front paws when leaping, so a pounce can land them on a point. */
export const PAW_REACH = 1.42;

export interface Pose {
  /** Seconds: breathing, tail, z's. */
  time: number;
  /** Walk cycle, radians. */
  phase?: number;
  /** How far the legs swing, 0 (still) to 1 (walking). */
  gait?: number;
  /** Pose weights; standing is what is left. */
  sit?: number;
  crouch?: number;
  lie?: number;
  leap?: number;
  /** 1 head to the left, -1 head to the right; between, the cat is mid-turn. */
  facing?: number;
  /** Off the ground, world units. */
  lift?: number;
  /** Whole-body pitch, radians, nose up positive (a leap's arc). */
  pitch?: number;
  /** Head pitch, radians, nose up positive. */
  look?: number;
  /** 0 the head in profile, 1 turned to look straight out at us. */
  gaze?: number;
  /** 1 pricked forward, 0 flat back. */
  ears?: number;
  /** Twitch of one ear, -1..1. */
  earFlick?: number;
  /** 0 shut, 1 open. */
  eye?: number;
  /** Pupils wide: hunting. */
  wide?: boolean;
  /** Eyes in a contented squint (^). */
  happy?: boolean;
  /** 0..1: the hips' shuffle before a pounce. */
  wiggle?: number;
  /** 0..1: the tail tip lashing. */
  flick?: number;
  /** Rising z's (asleep) or prr's (purring). */
  zzz?: boolean;
  purr?: boolean;
  /** One character over the head, such as "!". */
  mark?: string;
}

type V = [number, number];
function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
function clamp01(x: number) { return x < 0 ? 0 : x > 1 ? 1 : x; }
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const rot = (v: V, t: number): V => {
  const c = Math.cos(t), s = Math.sin(t);
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c];
};
const smooth = (u: number) => u * u * (3 - 2 * u);
const len = (x: number, y: number) => Math.sqrt(x * x + y * y);

// ---- poses -------------------------------------------------------------

/** A key pose: everything that blends. Feet: near fore, far fore, near hind, far hind. */
interface Key {
  S: V; H: V; // shoulder and hip joints
  chest: number; haunch: number; blade: number; // radii, and how high the shoulder blades ride
  head: V; tilt: number; ears: number;
  feet: [V, V, V, V];
  carpus: V; // wrist, from the fore paw
  meta: V; // hock, from the hind paw
  tail: [V, V, V, V]; // base and three more control points, a cubic
}

const STAND: Key = {
  S: [-0.48, 0.24], H: [0.48, 0.22], chest: 0.31, haunch: 0.3, blade: 0.2,
  head: [-0.98, -0.2], tilt: 0, ears: 1,
  feet: [[-0.56, 1], [-0.5, 1], [0.48, 1], [0.54, 1]],
  carpus: [0.02, -0.12], meta: [0.1, -0.24],
  tail: [[0.78, 0.06], [1.12, -0.05], [1.26, -0.82], [0.98, -1.04]],
};
const SIT: Key = {
  S: [-0.34, 0.2], H: [0.34, 0.68], chest: 0.31, haunch: 0.36, blade: 0.18,
  head: [-0.6, -0.42], tilt: 0, ears: 1,
  feet: [[-0.42, 1], [-0.36, 1], [-0.02, 1], [0.04, 1]],
  carpus: [0.02, -0.12], meta: [0.27, -0.04],
  tail: [[0.64, 0.84], [1.02, 1.0], [0.32, 1.05], [-0.46, 0.97]],
};
const CROUCH: Key = {
  S: [-0.52, 0.64], H: [0.48, 0.6], chest: 0.27, haunch: 0.29, blade: 0.33,
  head: [-1.04, 0.42], tilt: 0, ears: 1,
  feet: [[-0.7, 1], [-0.62, 1], [0.3, 1], [0.36, 1]],
  carpus: [0.04, -0.11], meta: [0.21, -0.13],
  tail: [[0.75, 0.5], [1.06, 0.56], [1.36, 0.62], [1.74, 0.56]],
};
const LIE: Key = {
  S: [-0.4, 0.73], H: [0.48, 0.7], chest: 0.28, haunch: 0.31, blade: 0.18,
  head: [-0.92, 0.58], tilt: -0.28, ears: 0.8,
  feet: [[-0.84, 0.98], [-0.74, 0.98], [0.12, 0.98], [0.18, 0.98]],
  carpus: [0.13, 0], meta: [0.26, 0],
  tail: [[0.78, 0.7], [1.32, 0.98], [0.62, 1.1], [-0.4, 1.0]],
};
const LEAP: Key = {
  S: [-0.6, 0.25], H: [0.6, 0.22], chest: 0.25, haunch: 0.25, blade: 0.2,
  head: [-1.0, -0.1], tilt: -0.1, ears: 0.9,
  feet: [[-PAW_REACH, 0.62], [-PAW_REACH + 0.1, 0.68], [1.25, 0.85], [1.15, 0.9]],
  carpus: [0.1, -0.06], meta: [-0.22, -0.12],
  tail: [[0.78, 0.15], [1.1, 0.2], [1.42, 0.14], [1.8, 0.04]],
};

/** Weighted sum of keys, field by field. */
function blend(keys: [Key, number][]): Key {
  const sum = (f: (k: Key) => number) => keys.reduce((s, [k, w]) => s + f(k) * w, 0);
  const v = (f: (k: Key) => V): V => [sum((k) => f(k)[0]), sum((k) => f(k)[1])];
  return {
    S: v((k) => k.S), H: v((k) => k.H),
    chest: sum((k) => k.chest), haunch: sum((k) => k.haunch), blade: sum((k) => k.blade),
    head: v((k) => k.head), tilt: sum((k) => k.tilt), ears: sum((k) => k.ears),
    feet: [0, 1, 2, 3].map((i) => v((k) => k.feet[i])) as Key["feet"],
    carpus: v((k) => k.carpus), meta: v((k) => k.meta),
    tail: [0, 1, 2, 3].map((i) => v((k) => k.tail[i])) as Key["tail"],
  };
}

/** Two-bone IK: the joint between a and b, on the `bend` side (+1 forward, -1 back). */
function ik(a: V, b: V, l1: number, l2: number, bend: 1 | -1): V {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const d = Math.hypot(dx, dy) || 1e-9;
  const ux = dx / d, uy = dy / d;
  if (d >= l1 + l2) return [a[0] + ux * d * (l1 / (l1 + l2)), a[1] + uy * d * (l1 / (l1 + l2))];
  const dd = Math.max(d, Math.abs(l1 - l2) + 1e-4);
  const x = (dd * dd + l1 * l1 - l2 * l2) / (2 * dd);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return [a[0] + ux * x + uy * h * bend, a[1] + uy * x - ux * h * bend];
}

// ---- shapes ------------------------------------------------------------

type Part = "body" | "head" | "ear" | "leg" | "paw" | "tail";
interface Prim {
  kind: 0 | 1 | 2; // 0 ellipse, 1 tapered capsule, 2 triangle
  part: Part;
  a: V; b: V; c: V;
  ra: number; rb: number; // ellipse radii, or capsule end radii; triangle rounding in ra
  k: number; // how softly it blends into what came before
  t0?: number; t1?: number; // along the tail, for its rings
  bx?: number; by?: number; br?: number; // a bounding circle, to skip it when far
}

const ell = (part: Part, c: V, rx: number, ry: number, k: number): Prim => ({ kind: 0, part, a: c, b: c, c, ra: rx, rb: ry, k });
const cap = (part: Part, a: V, b: V, ra: number, rb: number, k: number): Prim => ({ kind: 1, part, a, b, c: a, ra, rb, k });
const tri = (part: Part, a: V, b: V, c: V, k: number): Prim => ({ kind: 2, part, a, b, c, ra: 0.018, rb: 0, k });

function sd(p: Prim, x: number, y: number): number {
  if (p.kind === 0) {
    const dx = (x - p.a[0]) / p.ra, dy = (y - p.a[1]) / p.rb;
    return (Math.sqrt(dx * dx + dy * dy) - 1) * Math.min(p.ra, p.rb);
  }
  if (p.kind === 1) {
    const bx = p.b[0] - p.a[0], by = p.b[1] - p.a[1];
    const t = clamp01(((x - p.a[0]) * bx + (y - p.a[1]) * by) / (bx * bx + by * by || 1e-9));
    return len(x - p.a[0] - bx * t, y - p.a[1] - by * t) - lerp(p.ra, p.rb, t);
  }
  const { a, b, c } = p;
  const e = (p0: V, p1: V) => {
    const ex = p1[0] - p0[0], ey = p1[1] - p0[1];
    const t = clamp01(((x - p0[0]) * ex + (y - p0[1]) * ey) / (ex * ex + ey * ey));
    return len(x - p0[0] - ex * t, y - p0[1] - ey * t);
  };
  const s = (p0: V, p1: V) => (p1[0] - p0[0]) * (y - p0[1]) - (p1[1] - p0[1]) * (x - p0[0]);
  const d1 = s(a, b), d2 = s(b, c), d3 = s(c, a);
  const inside = !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  const m = Math.min(e(a, b), e(b, c), e(c, a));
  return (inside ? -m : m) - p.ra;
}

function smin(a: number, b: number, k: number) {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

interface Rig {
  near: Prim[]; far: Prim[];
  key: Key;
  eyes: V[]; nose: V | null; whiskers: [V, V][]; crown: V; headAngle: number;
}

/** The cat's shapes for one pose, in its own frame (head to the left, on the ground). */
function rig(p: Pose): Rig {
  const t = p.time;
  const sit = clamp01(p.sit ?? 0), crouch = clamp01(p.crouch ?? 0), lie = clamp01(p.lie ?? 0), leap = clamp01(p.leap ?? 0);
  const others = sit + crouch + lie + leap;
  const scale = others > 1 ? 1 / others : 1;
  const stand = Math.max(0, 1 - others * scale);
  const k = blend([[STAND, stand], [SIT, sit * scale], [CROUCH, crouch * scale], [LIE, lie * scale], [LEAP, leap * scale]]);
  const walkers = stand + crouch * scale; // the poses whose legs can walk
  const low = walkers > 0 ? (crouch * scale) / walkers : 0;
  const gait = clamp01(p.gait ?? 0) * walkers;
  const phase = p.phase ?? 0;

  // breathing, deeper asleep
  const breath = Math.sin(t * 2.1) * lerp(0.012, 0.04, lie * scale);
  k.chest *= 1 + breath;
  k.haunch *= 1 + breath * 0.7;

  // the body rides up and down a little on the stride, the shoulders and hips in turn
  const S0: V = [k.S[0], k.S[1] + 0.02 * gait * Math.cos(2 * phase)];
  const H0: V = [k.H[0], k.H[1] + 0.02 * gait * Math.cos(2 * phase + Math.PI / 2)];

  // the pre-pounce shuffle: hips up and swaying, hind feet treading
  const wig = clamp01(p.wiggle ?? 0);
  H0[0] += 0.035 * wig * Math.sin(t * 15);
  H0[1] -= 0.07 * wig;

  const amp = gait * lerp(AMP_WALK, AMP_STALK, low);
  const liftF = gait * lerp(0.16, 0.08, low);
  const liftH = liftF * 0.8;

  const limbs: { near: boolean; prims: Prim[] }[] = [];
  // the lateral sequence: each foot's touchdown, as a share of the cycle
  const offsets = [0.25, 0.75, 0, 0.5]; // near fore, far fore, near hind, far hind
  for (let i = 0; i < 4; i++) {
    const fore = i < 2, near = i % 2 === 0;
    const s = (((phase / (Math.PI * 2) - offsets[i]) % 1) + 1) % 1;
    let dx: number, up = 0, swing = 0;
    if (s < DUTY) dx = -amp + 2 * amp * (s / DUTY);
    else {
      const u = (s - DUTY) / (1 - DUTY);
      dx = amp - 2 * amp * smooth(u);
      swing = Math.sin(Math.PI * u) * gait;
      up = (fore ? liftF : liftH) * Math.sin(Math.PI * u);
    }
    if (!fore && wig > 0) up += 0.05 * wig * Math.max(0, Math.sin(t * 15 + (near ? 0 : Math.PI)));
    const foot: V = [k.feet[i][0] + dx, k.feet[i][1] - up];
    const w = near ? 1 : 0.92; // the far legs, a touch thinner
    const prims: Prim[] = [];
    if (fore) {
      const sh: V = add(S0, [near ? 0 : 0.05, 0]);
      const wrist = add(foot, rot(k.carpus, -1.5 * swing)); // the paw trails as it swings
      const elbow = ik(sh, wrist, 0.34, 0.36, -1);
      prims.push(
        cap("leg", sh, elbow, 0.14 * w, 0.085 * w, 0.06),
        cap("leg", elbow, wrist, 0.08 * w, 0.065 * w, 0.04),
        cap("paw", wrist, foot, 0.065 * w, 0.07 * w, 0.03),
        ell("paw", add(foot, [-0.035, -0.04]), 0.085 * w, 0.06 * w, 0.03),
      );
    } else {
      const hip: V = add(H0, [near ? 0 : 0.05, 0]);
      const hock = add(foot, rot(k.meta, 0.5 * swing));
      const kneeJ = ik(hip, hock, 0.36, 0.38, 1);
      prims.push(
        cap("leg", hip, kneeJ, 0.2 * w, 0.1 * w, 0.08),
        cap("leg", kneeJ, hock, 0.085 * w, 0.06 * w, 0.04),
        cap("paw", hock, foot, 0.06 * w, 0.068 * w, 0.03),
        ell("paw", add(foot, [-0.045, -0.04]), 0.085 * w, 0.06 * w, 0.03),
      );
    }
    limbs.push({ near, prims });
  }

  // head: rides a little with the shoulders, turned by tilt and look
  // turned to us, the head sits back over the chest and straightens up
  const gz = clamp01(p.gaze ?? 0);
  const head: V = [k.head[0] + 0.1 * gz, k.head[1] + (S0[1] - k.S[1]) * 0.4 - (p.look ?? 0) * 0.06 - 0.03 * gz];
  const angle = k.tilt * (1 - gz) + (p.look ?? 0);
  // a point of the face, in profile (a) or full face (b), as far turned as the gaze
  const F = (a: V, b: V): V => [lerp(a[0], b[0], gz), lerp(a[1], b[1], gz)];
  const H = (v: V): V => add(head, rot(v, angle));
  const perk = clamp01(p.ears ?? 1) * k.ears;
  const flick = p.earFlick ?? 0;
  const ear = (a: V, tip: V, b: V, extra: number, out: number): [V, V, V] => {
    const m: V = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    // flattening: backward in profile, outward, to its own side, full face
    const turn = ((1 - perk) * 1.05 + extra) * lerp(1, out, gz);
    const r = (q: V) => H(add(m, rot([q[0] - m[0], q[1] - m[1]], turn)));
    return [r(a), r(tip), r(b)];
  };
  const nearEar = ear(F([-0.2, -0.12], [-0.29, -0.08]), F([-0.13, -0.5], [-0.23, -0.47]), F([0.04, -0.21], [-0.04, -0.21]), flick * 0.5, -1);
  const farEar = ear(F([0.01, -0.22], [0.04, -0.21]), F([0.12, -0.5], [0.23, -0.47]), F([0.23, -0.1], [0.29, -0.08]), 0.1, 1);

  // tail: a cubic through the key's points, swaying, its tip lashing when keen
  const sway = 0.07 * Math.sin(t * 1.7) + 0.06 * gait * Math.sin(phase);
  const lash = clamp01(p.flick ?? 0) * Math.sin(t * 11);
  const [b0, c1, c2, e0] = k.tail;
  const base: V = add(b0, [0, H0[1] - k.H[1]]);
  const cc1: V = add(c1, [sway * 0.3, 0]);
  const cc2: V = add(c2, [sway, lash * 0.06]);
  const end: V = add(e0, [sway * 1.3 + lash * 0.05, lash * 0.16 + 0.03 * lie * Math.sin(t * 0.9)]);
  const tail: Prim[] = [];
  const N = 14;
  let prev = base;
  for (let i = 1; i <= N; i++) {
    const u = i / N, v = 1 - u;
    const q: V = [
      v * v * v * base[0] + 3 * v * v * u * cc1[0] + 3 * v * u * u * cc2[0] + u * u * u * end[0],
      v * v * v * base[1] + 3 * v * v * u * cc1[1] + 3 * v * u * u * cc2[1] + u * u * u * end[1],
    ];
    const r0 = lerp(0.1, 0.06, (i - 1) / N), r1 = lerp(0.1, 0.06, u);
    tail.push({ ...cap("tail", prev, q, r0, i === N ? 0.065 : r1, i === 1 ? 0.08 : 0), t0: (i - 1) / N, t1: u });
    prev = q;
  }

  const near: Prim[] = [
    ell("body", S0, k.chest, k.chest * 1.02, 0),
    cap("body", [S0[0], S0[1] - 0.04], [H0[0], H0[1] - 0.04], k.chest * 0.9, k.haunch * 0.9, 0.14),
    ell("body", H0, k.haunch, k.haunch * 1.02, 0.14),
    ell("body", add(S0, [0.04, -k.blade]), 0.13, 0.1, 0.12),
    cap("body", add(S0, [-0.08, -0.1]), add(head, [0.1, 0.07]), 0.18, 0.15, 0.12),
    ell("head", head, lerp(0.29, 0.3, gz), 0.245, 0.08),
    ell("head", H(F([-0.03, 0.08], [0, 0.08])), lerp(0.27, 0.32, gz), lerp(0.18, 0.18, gz), 0.06),
    ell("head", H(F([-0.25, 0.09], [0, 0.1])), 0.11, 0.095, 0.05),
    ell("head", H(F([-0.19, 0.16], [0, 0.17])), 0.075, 0.055, 0.03),
    tri("ear", ...nearEar, 0.04),
    // turned to us, both ears stand clear of the head
    ...(gz > 0.5 ? [tri("ear", ...farEar, 0.04)] : []),
    ...tail,
    ...limbs.filter((l) => l.near).flatMap((l) => l.prims),
  ];
  const far: Prim[] = [...(gz > 0.5 ? [] : [tri("ear", ...farEar, 0)]), ...limbs.filter((l) => !l.near).flatMap((l) => l.prims)];

  const whiskers: [V, V][] = [
    [H(F([-0.3, 0.07], [-0.16, 0.1])), H(F([-0.56, 0.02], [-0.5, 0.05]))],
    [H(F([-0.3, 0.11], [-0.16, 0.13])), H(F([-0.54, 0.18], [-0.48, 0.2]))],
  ];
  // the far side of the face: only once it has turned toward us
  if (gz > 0.5) whiskers.push(
    [H([0.16, 0.1]), H([0.5, 0.05])],
    [H([0.16, 0.13]), H([0.48, 0.2])],
  );
  const eyes = [H(F([-0.14, -0.03], [-0.12, -0.02]))];
  if (gz > 0.4) eyes.push(H([0.12, -0.02]));
  const nose = gz > 0.5 ? H([0, 0.08]) : null;
  return { near, far, key: k, eyes, nose, whiskers, crown: H([0.02, -0.58]), headAngle: angle };
}

/** Fit each primitive's bounding circle; and the group's box. */
function bound(prims: Prim[]) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of prims) {
    const pts = p.kind === 0 ? [p.a] : p.kind === 1 ? [p.a, p.b] : [p.a, p.b, p.c];
    const r = p.kind === 0 ? Math.max(p.ra, p.rb) : p.kind === 1 ? Math.max(p.ra, p.rb) : p.ra;
    let cx = 0, cy = 0;
    for (const q of pts) { cx += q[0] / pts.length; cy += q[1] / pts.length; }
    let far = 0;
    for (const q of pts) far = Math.max(far, Math.hypot(q[0] - cx, q[1] - cy));
    p.bx = cx; p.by = cy; p.br = far + r;
    x0 = Math.min(x0, cx - p.br); x1 = Math.max(x1, cx + p.br);
    y0 = Math.min(y0, cy - p.br); y1 = Math.max(y1, cy + p.br);
  }
  return [x0, y0, x1, y1];
}

/** The primitive nearest the last point `field` looked at. */
let nearest: Prim | null = null;

/** Distance to a group (and, in `nearest`, the primitive closest). */
function field(prims: Prim[], x: number, y: number): number {
  let d = 1e9, best: Prim | null = null, bd = 1e9;
  for (const p of prims) {
    // a lower bound on its distance: past the blend, it cannot change anything
    const reach = d + p.k + p.br!, ox = x - p.bx!, oy = y - p.by!;
    if (reach > 0 && ox * ox + oy * oy > reach * reach) continue;
    const di = sd(p, x, y);
    d = p.k > 0 ? smin(d, di, p.k) : Math.min(d, di);
    if (di < bd) { bd = di; best = p; }
  }
  nearest = best;
  return d;
}

/** A steady value per cell, so the cat's texture stays put as it moves. */
const noise = (c: number, r: number) => {
  const s = Math.sin(c * 127.1 + r * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// light from the upper front, a little toward the viewer
const LX = -0.36, LY = -0.82, LZ = 0.46;

/** A part of the grid to print: its first column and row, and its size. */
export interface View { col: number; row: number; cols: number; rows: number }
export const FULL: View = { col: 0, row: 0, cols: COLS, rows: ROWS };

/** One frame, as the HTML inside the cat's <pre>: the whole grid, or the `view` of it. */
export function frame(p: Pose, view: View = FULL): string {
  const g = rig(p);
  const f = p.facing ?? 1;
  const fs = (f < 0 ? -1 : 1) * Math.max(0.12, Math.abs(f)); // squashed across mid-turn
  const lift = p.lift ?? 0;
  const pitch = p.pitch ?? 0;
  const PIV: V = [0, 0.5];

  // a grid point -> the cat's own frame
  const toCat = (x: number, y: number): V => {
    const q: V = [x / fs, y + lift];
    return add(PIV, rot([q[0] - PIV[0], q[1] - PIV[1]], pitch));
  };
  // and back, for the eye, whiskers and marks
  const toGrid = (v: V): V => {
    const q = add(PIV, rot([v[0] - PIV[0], v[1] - PIV[1]], -pitch));
    return [q[0] * fs, q[1] - lift];
  };
  const cellOf = (v: V): [number, number] => {
    const q = toGrid(v);
    return [Math.floor((q[0] - X0) * S), Math.floor(((q[1] - Y0) * S) / CELL)];
  };
  const cw = 1 / S, ch = CELL / S;

  // only the cells the cat's box covers need sampling
  const bn = bound(g.near), bf = bound(g.far);
  const box = [Math.min(bn[0], bf[0]), Math.min(bn[1], bf[1]), Math.max(bn[2], bf[2]), Math.max(bn[3], bf[3])];
  let c0 = COLS, c1 = 0, r0 = ROWS, r1 = 0;
  for (const corner of [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]]] as V[]) {
    const [cc, rr] = cellOf(corner);
    c0 = Math.min(c0, cc); c1 = Math.max(c1, cc); r0 = Math.min(r0, rr); r1 = Math.max(r1, rr);
  }
  c0 = Math.max(0, c0 - 2); c1 = Math.min(COLS - 1, c1 + 2); r0 = Math.max(0, r0 - 2); r1 = Math.min(ROWS - 1, r1 + 2);

  type Cell = { lv: string; chr?: string };
  const BLANK: Cell = { lv: " " };
  const grid: Cell[][] = [];
  for (let r = 0; r < ROWS; r++) {
    const row: Cell[] = new Array(COLS).fill(BLANK);
    grid.push(row);
    if (r < r0 || r > r1) continue;
    for (let c = c0; c <= c1; c++) {
      const x = X0 + (c + 0.5) * cw, y = Y0 + (r + 0.5) * ch;
      const [cx, cy] = toCat(x, y);
      const d = field(g.near, cx, cy);
      const part = nearest;
      if (d > ch * 0.7) {
        if (field(g.far, cx, cy) < 0) row[c] = { lv: "0" }; // the far legs and ear, behind
        continue;
      }
      // cover: one sample deep inside; four where an edge passes
      let cover = 1;
      if (d > -ch * 0.7) {
        let n = 0;
        for (let i = 0; i < 4; i++) {
          const [sx, sy] = toCat(x + (i & 1 ? 0.25 : -0.25) * cw, y + (i & 2 ? 0.3 : -0.3) * ch);
          if (field(g.near, sx, sy) < 0) n++;
        }
        cover = n / 4;
      }
      if (cover >= 0.5 && part) row[c] = { lv: String(shade(g, part, cx, cy, d, c, r, cover)) };
      else if (field(g.far, cx, cy) < 0) row[c] = { lv: "0" };
    }
  }

  // whiskers: thin lines off the muzzle, where nothing else is drawn
  for (const [a0, b0] of g.whiskers) {
    const a = toGrid(a0), b = toGrid(b0);
    const slope = (b[1] - a[1]) / (b[0] - a[0] || 1e-9) / CELL;
    const chr = Math.abs(slope) < 0.18 ? "-" : slope > 0 ? "\\" : "/";
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      const c = Math.floor((lerp(a[0], b[0], u) - X0) * S), r = Math.floor(((lerp(a[1], b[1], u) - Y0) * S) / CELL);
      if (grid[r]?.[c]?.lv === " ") grid[r][c] = { lv: "w", chr };
    }
  }

  // the eyes, and turned to us, the nose
  const open = clamp01(p.eye ?? 1);
  for (const eye of g.eyes) {
    const [ec, er] = cellOf(eye);
    if (grid[er]?.[ec]) grid[er][ec] = { lv: "e", chr: p.happy ? "^" : open < 0.5 ? "-" : p.wide ? "O" : "o" };
  }
  if (g.nose) {
    const [nc, nr] = cellOf(g.nose);
    if (grid[nr]?.[nc]) grid[nr][nc] = { lv: "e", chr: "v" };
  }

  // z's or prr's rising from the head, one a second; a mark just over it
  const lie = clamp01(p.lie ?? 0);
  if ((p.zzz && lie > 0.98) || p.purr) {
    const side = fs > 0 ? 1 : -1;
    for (let i = 0; i < 3; i++) {
      const age = ((p.time + i) % 3) / 3;
      const at = toGrid(g.crown);
      const c = Math.floor((at[0] + side * (0.1 + age * 0.55) - X0) * S);
      const r = Math.floor(((at[1] - 0.1 - age * 0.9 - Y0) * S) / CELL);
      const text = p.purr ? "prr" : age < 0.45 ? "z" : "Z";
      for (let j = 0; j < text.length; j++) {
        const cc = c + j;
        if (grid[r]?.[cc]?.lv === " ") grid[r][cc] = { lv: age > 0.75 ? "w" : "z", chr: text[j] };
      }
    }
  }
  if (p.mark) {
    const [mc, mr] = cellOf(add(g.crown, [0, -0.25]));
    if (grid[mr]?.[mc]) grid[mr][mc] = { lv: "z", chr: p.mark };
  }

  // cells -> html, one span per run of a level; trailing blanks dropped
  let html = "";
  for (let r = view.row; r < view.row + view.rows; r++) {
    const row = grid[r];
    let end = view.col + view.cols;
    while (end > view.col && row[end - 1].lv === " ") end--;
    let run = "", level = " ";
    const flush = () => {
      if (run) html += level === " " ? run : `<span class="k${level}">${run}</span>`;
      run = "";
    };
    for (let c = view.col; c < end; c++) {
      const cell = row[c];
      if (cell.lv !== level) { flush(); level = cell.lv; }
      run += cell.chr ?? (cell.lv === " " ? " " : glyph(c, r, cell.lv));
    }
    flush();
    html += "\n";
  }
  return html;
}

/** The character for a lit cell: the text, in order; inside, where punctuation would read as a hole, the next letter. */
function glyph(c: number, r: number, lv: string): string {
  let i = (c * 7 + r * 13) % TEXT.length;
  if (lv === "2" || lv === "3") while (!/[a-z#]/.test(TEXT[i])) i = (i + 1) % TEXT.length;
  return TEXT[i];
}

/** Colour level 1..3 for a lit cell: light on a rounded body, tabby stripes, soft edges. */
function shade(g: Rig, part: Prim, x: number, y: number, d: number, c: number, r: number, cover: number): number {
  // the outline's normal, and a dome: flat toward us inside, turning away at the rim
  const e = 0.025;
  const nx = field(g.near, x + e, y) - d;
  const ny = field(g.near, x, y + e) - d;
  const nl = Math.hypot(nx, ny) || 1;
  const nz = clamp01(-d / 0.3) ** 0.7, side = Math.sqrt(1 - nz * nz);
  const lam = (nx / nl) * side * LX + (ny / nl) * side * LY + nz * LZ;
  let b = 0.32 + 0.72 * lam + (noise(c, r) - 0.5) * 0.14;

  // tabby: bands down the flank, rings round the tail, bars on the legs, lines on the brow
  const k = g.key;
  let stripe = false;
  if (part.part === "body") {
    const sx = k.H[0] - k.S[0], sy = k.H[1] - k.S[1];
    const len = Math.hypot(sx, sy) || 1;
    const u = ((x - k.S[0]) * sx + (y - k.S[1]) * sy) / (len * len);
    const v = ((x - k.S[0]) * -sy + (y - k.S[1]) * sx) / len; // negative above the spine
    stripe = u > 0.05 && u < 1.05 && v < 0.06 && Math.sin(u * 19 - v * 7 + Math.sin(v * 14) * 0.9) > 0.5;
  } else if (part.part === "tail") {
    const tt = lerp(part.t0 ?? 0, part.t1 ?? 0, 0.5);
    stripe = (tt > 0.3 && Math.sin(tt * 30) > 0.35) || tt > 0.9;
  } else if (part.part === "leg") {
    stripe = Math.sin((x + y) * 26) > 0.72;
  } else if (part.part === "head") {
    const local = rot([x - k.head[0], y - k.head[1]], -g.headAngle);
    stripe = local[1] < -0.1 && local[0] > -0.14 && Math.sin(local[0] * 52) > 0.55;
  } else if (part.part === "ear") {
    b += 0.2; // ear rims catch the light
  }
  let lv = Math.round(1 + b * 2);
  if (stripe) lv = Math.min(lv, 3) - 1.4;
  if (cover < 0.75) lv = Math.min(lv, 2) - 0.5;
  return Math.max(1, Math.min(3, Math.round(lv)));
}

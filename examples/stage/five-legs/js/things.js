// ---------------------------------------------------------------- numbers

const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p;
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); }, out = (x) => 1 - (1 - clamp(x)) ** 3;
const spring = (x, wild = 11, calm = 7) => x <= 0 ? 0 : 1 - Math.exp(-calm * x) * Math.cos(wild * x);
const chance = (n) => { let a = Math.imul(n + 11, 0x9e3779b1) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ a >>> 15, a | 1); x ^= x + Math.imul(x ^ x >>> 7, x | 61); return ((x ^ x >>> 14) >>> 0) / 4294967296; }; };
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), between = (a, b, p) => a.map((v, i) => mix(v, b[i], p));

// ---------------------------------------------------------------- the camera, the same for pen, ruler and paint

function view({ yaw = 0, pitch = .15, far = 9, look = [0, 1, 0], x = 1130, y = 560, lens = 2900 }) {
  const s = Math.sin(yaw), c = Math.cos(yaw), S = Math.sin(pitch), K = Math.cos(pitch), fwd = [-s * K, -S, -c * K], right = [c, 0, -s], up = [-s * S, K, -c * S], eye = add(look, fwd, -far);
  const see = (p) => { const v = add(p, eye, -1), z = Math.max(.02, v[0] * fwd[0] + v[1] * fwd[1] + v[2] * fwd[2]), k = lens / z; return [x + k * (v[0] * right[0] + v[2] * right[2]), y - k * (v[0] * up[0] + v[1] * up[1] + v[2] * up[2]), k, z]; };
  return { fwd, right, up, eye, x, y, lens, see };
}

// ---------------------------------------------------------------- the things, drawn badly and kept that way

// A part goes from a to b, r thick at one end and s at the other. KIND: how it is solid; pen: how a child would draw it.
const ROUND = 0, SLAB = 1, CONE = 2, HOOD = 3, GLOW = 4;
const part = (a, b, r, ink, more = {}) => ({ a, b, r, s: more.s ?? r, ink, kind: more.kind ?? ROUND, pen: more.pen ?? "line", ...more });

const THINGS = {
  // One leg is too short, the back leans, and nobody corrects it.
  chair: {
    ground: [1., .47, .13], blend: 0, r: 1.7, mid: [0, 1.05, 0],
    parts: ({ book = 0, tip = 0 } = {}) => {
      const B = [.13, .22, .82], t = (p) => [p[0] - tip * p[1] * .5, p[1] + tip * (p[0] + .62) * .9, p[2]], l = (a, b, r = .068, m) => part(t(a), t(b), r, B, m);
      return [
        l([-.70, .07, -.55], [-.80, 2.28, -.66]), l([.66, .07, -.52], [.52, 2.02, -.70]), l([-.66, .07, .62], [-.62, .98, .56]), l([.80, .27, .66], [.66, .98, .56]),
        part(t([0, 1.03, 0]), [.76, .075, .66], .06, [.98, .80, .62], { kind: SLAB, pen: "top" }),
        l([-.79, 2.02, -.65], [.54, 1.86, -.69]), l([-.745, 1.42, -.60], [.58, 1.50, -.62]),
        ...(book ? [part([.80 + (1 - book) * 3.4, .10, .66], [.30, .10, .22], .02, [.93, .20, .24], { kind: SLAB, pen: "none" })] : []),
      ];
    },
    gap: [[-.70, 1.93, -.64], [.47, 1.79, -.69], [.50, 1.57, -.63], [-.68, 1.49, -.60]],
    notes: [
      { p: [-.70, 0, .62], q: [-.66, 1, .56], off: [-84, 0], say: "45 cm" }, { p: [.8, .2, .66], q: [.66, .98, .56], off: [118, 0], say: "36 cm" },
      { p: [.80, .24, .66], to: [150, 74], say: "leg 4: short" }, { p: [.52, 2.02, -.70], to: [110, -66], say: "leans 5°" }, { p: [0, 1.1, 0], to: [-330, 60], say: "seat: flat, mostly" },
    ],
  },
  // Whoever drew it gave it five rays, so it gets five rays.
  lamp: {
    ground: [.045, .20, .155], blend: 0, r: 1.95, mid: [.1, 1.15, 0],
    parts: ({ on = 0 } = {}) => {
      const R = [.95, .24, .13], Y = [1., .80, .22], el = [-.72, 1.18, .02], top = [.28, 2.08, 0], ax = [.62, -.785, 0], at = (d, o = 0) => [top[0] + ax[0] * d - ax[1] * o, top[1] + ax[1] * d + ax[0] * o, 0];
      return [
        part([-.3, 0, 0], [-.3, .13, 0], .56, R, { s: .50, kind: CONE, pen: "loop" }), part([-.26, .1, 0], el, .06, R), part(el, top, .06, R), part(add(el, [0, 0, -.1]), add(el, [0, 0, .1]), .11, [.98, .92, .82], { pen: "none" }),
        part(at(-.10), at(.56), .16, R, { s: .54, kind: HOOD, pen: "loop" }), part(at(.34), at(.36), .19, [1, .93, .72], { kind: GLOW, pen: "none" }),
        ...[-2, -1, 0, 1, 2].map((i) => { const w = i * .24, d = [ax[0] * Math.cos(w) - ax[1] * Math.sin(w), ax[1] * Math.cos(w) + ax[0] * Math.sin(w), 0], o = at(.40, i * .20), long = [.40, .52, .62, .50, .44][i + 2]; return part(add(o, d, .30), add(o, d, .30 + long), .045, Y, { kind: GLOW }); }),
      ];
    },
    hood: { at: [.28 + .62 * .56, 2.08 - .785 * .56, 0], ax: [.62, -.785, 0], r: .54 },
    notes: [
      { p: [-.72, 1.18, 0], to: [-130, -70], say: "bends here" }, { p: [1.22, 1.0, 0], to: [120, 60], say: "rays: 5" }, { p: [-.86, 0, 0], q: [.26, 0, 0], off: [0, 62], say: "22 cm" }, { p: [.2, 2.2, 0], to: [120, -80], say: "looks down" },
    ],
  },
  // Five legs. They counted.
  dog: {
    ground: [.77, .68, .96], blend: .10, r: 2.05, mid: [.1, .95, 0],
    parts: ({ step = 0, go = 0, wag = 0, up = 0 } = {}) => {
      const O = [.95, .93, .87], K = [.10, .09, .13], P = [1., .42, .36], bob = .035 * go * Math.abs(Math.sin(step * TAU));
      const leg = (x, z, i) => { const w = step + i / 5, s = Math.sin(w * TAU), lift = go * .20 * Math.max(0, Math.cos(w * TAU)); return part([x, .84 + bob, z * .7], [x + go * .26 * s + (i - 2) * .02, .12 + lift, z], .125, O, { s: .115 }); };
      const y = bob, h = up * .16;
      return [
        part([-.92, 1.10 + y, 0], [.72, 1.04 + y, 0], .39, O, { s: .35, pen: "loop" }), leg(-1.02, .20, 0), leg(-.62, -.20, 1), leg(-.12, .22, 2), leg(.40, -.20, 3), leg(.78, .20, 4),
        part([.98, 1.72 + y + h, .02], [1.30, 1.62 + y + h, .02], .36, O, { s: .25, pen: "loop" }), part([.66, 1.2 + y, 0], [.92, 1.55 + y + h, 0], .22, O, { pen: "none" }),
        part([.80, 1.98 + y + h, .20], [.60, 1.62 + y + h, .36], .12, P, { s: .15 }), part([.86, 2.02 + y + h, -.18], [.74, 2.42 + y + h, -.26], .11, P, { s: .08 }),
        part([-1.24, 1.28 + y, 0], [-1.62, 1.86 + y, .30 * Math.sin(wag)], .085, O, { s: .06 }),
        part([1.53, 1.68 + y + h, .02], [1.57, 1.68 + y + h, .02], .085, K, { pen: "dot" }), part([1.12, 1.86 + y + h, .30], [1.12, 1.87 + y + h, .31], .055, K, { pen: "dot" }),
      ];
    },
    gap: [[.02, .72, .1], [.28, .72, -.1], [.28, -.4, -.15], [.02, -.4, .2]],
    notes: [
      { p: [-.62, .3, -.2], to: [-190, 60], say: "legs: 5 (we checked)" }, { p: [1.12, 1.86, .3], to: [150, -120], say: "dog?" }, { p: [-1.6, 1.84, 0], to: [-90, 96], say: "wags" }, { p: [.74, 2.4, -.26], to: [-150, -60], say: "ear 2: up" },
    ],
  },
  // Gerald has not been watered. At up = 1 somebody has.
  plant: {
    ground: [.80, .93, .78], blend: 0, r: 1.9, mid: [0, 1.25, 0],
    parts: ({ up = 0 } = {}) => {
      const P = [.90, .42, .25], G = [.12, .55, .27], F = [1., .74, .16], K = [.10, .09, .13], bend = mix(1.05, .06, up), stem = [[0, .9, 0]]; let w = 0; for (let i = 0; i < 4; i++) { w += bend * [.10, .5, .95, 1.0][i]; stem.push(add(stem[i], [Math.sin(w), Math.cos(w), 0], .32)); }
      const head = add(stem[4], [Math.sin(w), Math.cos(w), 0], .16), leaf = (at, side, big) => { const l = mix(-.85, .62, up) + side * .08, q = [at[0] + side * Math.cos(l) * big, at[1] + Math.sin(l) * big, at[2] + .12]; return part(at, q, .045, G, { s: .13 }); };
      const face = [Math.cos(w), -Math.sin(w), 0];
      return [part([0, 0, 0], [0, .80, 0], .40, P, { s: .56, kind: CONE, pen: "loop" }), part([0, .74, 0], [0, .90, 0], .63, P, { s: .63, kind: CONE, pen: "none" }),
        ...[0, 1, 2, 3].map((i) => part(stem[i], stem[i + 1], .055, G)), leaf(stem[1], -1, .55), leaf(stem[2], 1, .46), leaf(stem[2], -1, .40),
        ...[0, 1, 2, 3, 4, 5].map((i) => { const v = i / 6 * TAU + w, d = [Math.sin(v), Math.cos(v), 0]; return part(add(head, d, .18), add(head, d, .33), .12, [.98, .36, .50], { s: .14, pen: "none" }); }),
        part(add(head, [0, 0, -.03]), add(head, [0, 0, .05]), .23, F, { pen: "loop" }), ...[-1, 1].map((k) => { const e = add(add(head, face, k * .085), [0, .03, .27]); return part(e, add(e, [0, .02, 0]), .032, K, { pen: "dot" }); })];
    },
    notes: [],
  },
};

// ---------------------------------------------------------------- carved and painted wood: shapes that melt into one piece, and gears that really fit into each other
import * as T from "./three.js";
export const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const back = (x) => { if (x <= 0) return 0; x = clamp(x) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };
export const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const V = (x, y, z) => new T.Vector3(x, y, z);
// a smooth line through points
const smooth = (p, closed, n = 8) => { const m = p.length, at = (i) => (closed ? p[(i + m) % m] : p[clamp(i, 0, m - 1)]), out = []; for (let i = 0; i < (closed ? m : m - 1); i++) for (let j = 0; j < n; j++) { const t = j / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); } if (!closed) out.push(p[m - 1]); return out; };
export const NOISE = "float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }\n";
// one material for everything. `grain`: where this point sat in its own plank (the plank runs along y). `bare`: 1 is raw wood, 0 is paint you can still see the wood through
export const WOOD = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, clearcoat: .25, clearcoatRoughness: .35, envMapIntensity: .55 });
WOOD.onBeforeCompile = (s) => {
  s.vertexShader = "attribute vec3 grain; attribute float bare; varying vec3 vG; varying float vB;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vG = grain; vB = bare;");
  s.fragmentShader = "varying vec3 vG; varying float vB;\n" + NOISE + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
    float wob = vn(vG * vec3(1.1, .35, 1.1)) * 1.1 + vn(vG * vec3(3., .7, 3.)) * .25, ring = fract(length(vG.xz + vec2(1.7, .9)) * 4.2 + wob * 1.6); ring = smoothstep(0., .75, ring) * smoothstep(1., .86, ring);
    float fib = vn(vG * vec3(46., 2.2, 46.)) * .6 + vn(vG * vec3(110., 5., 110.)) * .4;
    vec3 raw = diffuseColor.rgb * mix(vec3(1.10, 1.08, 1.04), vec3(.66, .50, .36), ring * .55 + (fib - .5) * .42); vec3 paint = diffuseColor.rgb * (1. - .10 * smoothstep(.45, .8, fib) - .05 * ring);
    diffuseColor.rgb = mix(paint, raw, vB);`)
    .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(.40, .68, vB) + (fib - .5) * .18;"); };
export class Kit {
  constructor() { this.parts = []; this.m = new T.Matrix4(); this.stack = []; this.n = 0; }
  at(x, y, z, draw, { rx = 0, ry = 0, rz = 0, s = 1 } = {}) { this.stack.push(this.m.clone()); this.m.multiply(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")), V(s, s, s))); draw(this); this.m = this.stack.pop(); return this; }
  add(g, c, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, raw = 0 } = {}) {
    g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    g.computeBoundingBox(); const b = g.boundingBox.getSize(V(0, 0, 0)), p = g.attributes.position, n = p.count, G = new Float32Array(n * 3), q = ++this.n * 7.31, a = b.x * sx >= b.y * sy && b.x * sx >= b.z * sz ? 0 : b.y * sy >= b.z * sz ? 1 : 2;
    for (let i = 0; i < n; i++) { const v = [p.getX(i) * sx, p.getY(i) * sy, p.getZ(i) * sz], o = [(a + 1) % 3, a, (a + 2) % 3]; G[i * 3] = v[o[0]] + rnd(q) * 1.4; G[i * 3 + 1] = v[o[1]] + q; G[i * 3 + 2] = v[o[2]] + rnd(q + 1) * 1.4; }
    g.applyMatrix4(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")), V(sx, sy, sz))); g.applyMatrix4(this.m);
    const C = new T.Color(c), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set([C.r, C.g, C.b], i * 3);
    g.setAttribute("color", new T.BufferAttribute(col, 3)); g.setAttribute("grain", new T.BufferAttribute(G, 3)); g.setAttribute("bare", new T.BufferAttribute(new Float32Array(n).fill(raw), 1)); this.parts.push(g); return this;
  }
  box(w, h, d, c, x, y, z, o = {}) { const r = Math.min(o.r ?? .04, w / 2.01, h / 2.01, d / 2.01); return this.add(new T.RoundedBoxGeometry(w, h, d, 2, r), c, x, y, z, o); }        // x, y, z: its middle
  cyl(r, h, c, x, y, z, o = {}) { const e = Math.min(o.r ?? .03, r * .5, h * .5), t = o.top ?? r, p = [[0, 0], [r - e, 0], [r, e], [t, h - e], [Math.max(0, t - e), h], [0, h]].map(([a, b]) => new T.Vector2(a, b)); return this.add(new T.LatheGeometry(p, o.seg ?? 28), c, x, y, z, o); }
  turned(p, c, x, y, z, o = {}) { const q = smooth(p).map(([a, b]) => new T.Vector2(Math.max(0, a), b)); return this.add(new T.LatheGeometry(q, 40), c, x, y, z, o); }   // turned on a lathe
  ball(r, c, x, y, z, o = {}) { return this.add(new T.IcosahedronGeometry(r, o.n ?? 5), c, x, y, z, o); }
  pill(r, h, c, x, y, z, o = {}) { return this.add(new T.CapsuleGeometry(r, h, 8, 20), c, x, y, z, o); }
  ring(r, w, c, x, y, z, o = {}) { return this.add(new T.TorusGeometry(r, w, 12, 40, o.arc ?? TAU), c, x, y, z, o); }
  // a flat shape cut with a saw: points, or a function that draws into a T.Shape
  cut(shape, d, c, x, y, z, o = {}) { let s = shape; if (Array.isArray(shape)) { s = new T.Shape(); if (o.sharp) shape.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b))); else { smooth(shape, true).forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b))); } } const e = o.r ?? .03, g = new T.ExtrudeGeometry(s, { depth: Math.max(.001, d - 2 * e), bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelOffset: -e, bevelSegments: 3, curveSegments: 24 }); g.translate(0, 0, -d / 2 + e); return this.add(g, c, x, y, z, o); }
  mesh() { const m = new T.Mesh(T.mergeGeometries(this.parts), WOOD); m.castShadow = m.receiveShadow = true; this.parts = []; return m; }
}
export const wood = (draw) => { const k = new Kit(); draw(k); return k.mesh(); };
export const group = (...a) => { const g = new T.Group(); if (a.length) g.add(...a); return g; };
// ---- gears. One tooth is MOD wide per radius, so any two of them fit
export const MOD = 2.04 / 9, radius = (n) => n * MOD / 2;
const cache = {};
export function gear(n, c, d = .26, raw = 0) {
  const key = n + c + d; if (!cache[key]) { const R = radius(n), out = R + MOD * .86, inn = R - MOD * 1.05, s = new T.Shape(), a = TAU / n; for (let i = 0; i < n; i++) [[-.29, inn], [-.235, R], [-.125, out], [.125, out], [.235, R], [.29, inn]].forEach(([u, r], j) => { const w = (i + u) * a, x = Math.cos(w) * r, y = Math.sin(w) * r; if (i || j) s.lineTo(x, y); else s.moveTo(x, y); }); s.closePath();
    const holes = n > 8 ? 5 : 0; for (let i = 0; i < holes; i++) { const w = i / holes * TAU, h = new T.Shape(); h.absarc(Math.cos(w) * R * .5, Math.sin(w) * R * .5, R * .165, 0, TAU, true); s.holes.push(h); }
    cache[key] = wood((k) => { k.cut(s, d, c, 0, 0, 0, { raw, r: .028 }); k.cyl(R * .24 + .03, d + .1, "#e9c391", 0, 0, -d / 2 - .05, { rx: Math.PI / 2, raw: 1, seg: 24 }).parts.at(-1).translate(0, 0, d + 0); }).geometry; }
  const m = new T.Mesh(cache[key], WOOD); m.castShadow = m.receiveShadow = true; m.teeth = n; return m;
}
// the angle at which `b` fits into `a`, which stands at angle `t`; `dir` is the direction from a to b
export const mesh = (na, t, nb, dir) => dir + Math.PI - (TAU / nb) * (.5 - (dir - t) * na / TAU);

// ---------------------------------------------------------------- toys made from simple round shapes, and the small planet they stand on
import * as T from "./three.js";
export const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x, p = 3) => 1 - (1 - clamp(x)) ** p;
export const back = (x) => { x = clamp(x) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };
export const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const RADIUS = 40;
export const time = { night: { value: 0 }, t: { value: 0 } };
const V = (x, y, z) => new T.Vector3(x, y, z);
// one material for everything: soft vinyl. `glow` lights up at night (windows, lamps)
export const vinyl = (opts = {}) => { const m = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .52, clearcoat: .35, clearcoatRoughness: .4, envMapIntensity: .5, ...opts }); m.onBeforeCompile = (s) => { s.uniforms.uNight = time.night;
  s.vertexShader = "attribute float glow; varying float vGlow;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vGlow = glow;");
  s.fragmentShader = "uniform float uNight; varying float vGlow;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vColor.rgb * (max(0., vGlow) * uNight + max(0., -vGlow));"); }; return m; };
export const VINYL = vinyl();
// ---- a builder: put shapes in place, then `mesh()` melts them into one
export class Kit {
  constructor() { this.parts = []; this.m = new T.Matrix4(); this.stack = []; }
  at(x, y, z, ry, draw, s = 1, rx = 0, rz = 0) { this.stack.push(this.m.clone()); this.m.multiply(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")), V(s, s, s))); draw(this); this.m = this.stack.pop(); return this; }
  add(g, c, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, glow = 0, tint } = {}) {
    if (g.index) g = g.toNonIndexed(); else g = g.clone(); for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    g.applyMatrix4(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")), V(sx, sy, sz))); g.applyMatrix4(this.m);
    const n = g.attributes.position.count, a = new Float32Array(n * 3), q = new Float32Array(n).fill(glow), C = new T.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; }
    g.setAttribute("color", new T.BufferAttribute(a, 3)); g.setAttribute("glow", new T.BufferAttribute(q, 1)); this.parts.push(g); return this;
  }
  box(w, h, d, c, x, y, z, o = {}) { const r = Math.min(o.r ?? .06, w / 2.01, h / 2.01, d / 2.01); return this.add(new T.RoundedBoxGeometry(w, h, d, o.n ?? 2, r), c, x, y + h / 2, z, o); }
  cyl(r, h, c, x, y, z, o = {}) { const e = Math.min(o.r ?? .04, r * .5, h * .5), top = o.top ?? r, p = [[0, 0], [r - e, 0], [r, e], [top, h - e], [Math.max(0, top - e), h], [0, h]].map(([a, b]) => new T.Vector2(a, b)); const g = new T.LatheGeometry(p, o.seg ?? 24); return this.add(g, c, x, y, z, o); }
  cone(r, h, c, x, y, z, o = {}) { const p = [[0, 0], [r * .94, 0], [r, h * .05], [r * .95, h * .1], [r * .08, h * .96], [0, h]].map(([a, b]) => new T.Vector2(a, b)); return this.add(new T.LatheGeometry(p, o.seg ?? 24), c, x, y, z, o); }
  ball(r, c, x, y, z, o = {}) { return this.add(new T.IcosahedronGeometry(r, o.n ?? 4), c, x, y, z, o); }
  pill(r, h, c, x, y, z, o = {}) { return this.add(new T.CapsuleGeometry(r, h, 6, 16), c, x, y, z, o); }
  ring(r, w, c, x, y, z, o = {}) { return this.add(new T.TorusGeometry(r, w, 12, o.seg ?? 40, o.arc ?? TAU), c, x, y, z, o); }
  mesh(mat = VINYL) { const m = new T.Mesh(T.mergeGeometries(this.parts), mat); m.castShadow = m.receiveShadow = true; this.parts = []; return m; }
}
export const toy = (draw, mat) => { const k = new Kit(); draw(k); return k.mesh(mat); };
// ---------------------------------------------------------------- places on the planet
export const dirOf = (lat, lon) => { const a = lat * TAU / 360, o = lon * TAU / 360; return V(Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)); };
export class Isle {
  constructor({ lat, lon, size, seed = 1, wobble = 1, high = .55, bumps = [], turn = 0 }) { Object.assign(this, { size, seed, wobble, high, bumps }); this.up = dirOf(lat, lon); this.e = V(0, 1, 0).cross(this.up).normalize(); this.f = this.e.clone().cross(this.up).normalize();
    const c = Math.cos(turn), s = Math.sin(turn), e = this.e.clone(); this.e = e.clone().multiplyScalar(c).addScaledVector(this.f, s); this.f = this.f.clone().multiplyScalar(c).addScaledVector(e, -s); }
  // x to the right, z towards us, both along the ground
  dir(x, z) { return this.up.clone().multiplyScalar(RADIUS).addScaledVector(this.e, x).addScaledVector(this.f, z).normalize(); }
  edge(x, z) { const a = Math.atan2(z, x), w = this.wobble, s = this.seed; return this.size * (1 + w * (.06 * Math.sin(a * 3 + s * 1.7) + .045 * Math.sin(a * 5 + s * 3.1) + .02 * Math.sin(a * 9 + s * 5.3))) - Math.hypot(x, z); }
  h(x, z) { const d = this.edge(x, z); let h = d < 0 ? Math.max(-1.2, d * .45) : this.high * ease(d / 1.5); for (const [bx, bz, r, k, p = 1] of this.bumps) { const q = Math.hypot(x - bx, z - bz) / r; if (q < 1) h += k * Math.pow(ease(1 - q), p) * ease(d / 1.5); } return h; }
  matrix(x, z, y = null, ry = 0) { const u = this.dir(x, z), p = u.clone().multiplyScalar(RADIUS + (y ?? this.h(x, z))), f = this.f.clone().addScaledVector(u, -this.f.dot(u)).normalize(), e = u.clone().cross(f).normalize(); const m = new T.Matrix4().makeBasis(e, u, f).setPosition(p); return ry ? m.multiply(new T.Matrix4().makeRotationY(ry)) : m; }
  point(x, z, y = 0) { return this.dir(x, z).multiplyScalar(RADIUS + Math.max(0, this.h(x, z)) + y); }
  // shapes of a Kit that stand here
  put(kit, x, z, ry, draw, s = 1, y = null) { kit.stack.push(kit.m.clone()); kit.m = this.matrix(x, z, y, ry).multiply(new T.Matrix4().makeScale(s, s, s)); draw(kit); kit.m = kit.stack.pop(); }
  // the ground itself; `paint` draws it from above, one unit is `u` pixels, (0, 0) is the middle
  ground(paint, px = 1536) {
    const span = this.size * 1.3, rings = 90, seg = 180, pos = [], uv = [], idx = []; for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const r = span * Math.pow(i / rings, .8), a = j / seg * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r, p = this.dir(x, z).multiplyScalar(RADIUS + this.h(x, z)); pos.push(p.x, p.y, p.z); uv.push(.5 + x / span / 2, .5 - z / span / 2); if (i < rings && j < seg) { const q = i * (seg + 1) + j; idx.push(q, q + 1, q + seg + 1, q + 1, q + seg + 2, q + seg + 1); } }
    const c = new OffscreenCanvas(px, px), g = c.getContext("2d"), u = px / span / 2; g.scale(u, u); g.translate(span, span); g.lineCap = g.lineJoin = "round"; paint(g, span, this);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const G = new T.BufferGeometry(); G.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3)); G.setAttribute("uv", new T.BufferAttribute(new Float32Array(uv), 2)); G.setIndex(idx); G.computeVertexNormals();
    const m = new T.Mesh(G, new T.MeshPhysicalMaterial({ map: t, roughness: .8, envMapIntensity: .35 })); m.receiveShadow = m.castShadow = true; return m;
  }
}
// the outline of an isle, drawn `d` units inside its shore
export const shore = (g, isle, d) => { g.beginPath(); for (let i = 0; i <= 160; i++) { const a = i / 160 * TAU, r = isle.edge(Math.cos(a) * 1e-6, Math.sin(a) * 1e-6) - d; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); };
export const speckle = (g, span, n, colours, [a, b], seed = 0) => { for (let i = 0; i < n; i++) { g.fillStyle = colours[i % colours.length]; g.globalAlpha = .25 + .5 * rnd(i + seed); g.beginPath(); g.arc((rnd(i * 3.1 + seed) * 2 - 1) * span, (rnd(i * 7.7 + seed + 9) * 2 - 1) * span, mix(a, b, rnd(i + seed + 77)), 0, TAU); g.fill(); } g.globalAlpha = 1; };
export const path = (g, pts, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => { if (!i) return g.moveTo(x, y); if (i === pts.length - 1) return g.lineTo(x, y); const n = pts[i + 1]; g.quadraticCurveTo(x, y, (x + n[0]) / 2, (y + n[1]) / 2); }); g.stroke(); };

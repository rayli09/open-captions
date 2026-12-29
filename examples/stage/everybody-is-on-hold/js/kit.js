// ---------------------------------------------------------------- toys made from simple round shapes, one builder for all of them
import * as T from "./three.js";
export const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x, p = 3) => 1 - (1 - clamp(x)) ** p;
export const back = (x) => { x = clamp(x) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };
export const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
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

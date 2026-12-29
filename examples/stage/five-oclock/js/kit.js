// ---------------------------------------------------------------- a goldsmith's bench: shapes that melt into one piece, and one material that knows how a surface was finished
import * as T from "./three.js";
export const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const back = (x) => { if (x <= 0) return 0; x = clamp(x) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };
export const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const V = (x, y, z) => new T.Vector3(x, y, z);
const smooth = (p, closed, n = 8) => { const m = p.length, at = (i) => (closed ? p[(i + m) % m] : p[clamp(i, 0, m - 1)]), out = []; for (let i = 0; i < (closed ? m : m - 1); i++) for (let j = 0; j < n; j++) { const t = j / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); } if (!closed) out.push(p[m - 1]); return out; };
const NOISE = "float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }\n";
// how a surface was finished. POLISH: a mirror. BRUSH: fine lines along the part. ROUND: fine lines in circles. SUN: fine lines from the middle outwards, which make the light turn with you.
// FROST: sand-blasted. STRIPES: Geneva stripes. PEARL: perlage, rows of small polished discs. The rest isn't metal: STONE (ruby), ENAMEL (deep gloss), SKY (enamel with stars in it), MATTE
export const POLISH = 0, BRUSH = 1, ROUND = 2, SUN = 3, FROST = 4, STRIPES = 5, PEARL = 6, STONE = 7, ENAMEL = 8, SKY = 9, MATTE = 10;
export const METAL = new T.MeshPhysicalMaterial({ vertexColors: true, metalness: 1, roughness: .2, clearcoat: 0, side: T.DoubleSide });
METAL.onBeforeCompile = (s) => {
  s.vertexShader = "attribute vec3 arm; attribute vec3 axis; attribute float fin; varying vec3 vArm; varying vec3 vAxis; varying float vFin;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vArm = arm; vAxis = axis; vFin = fin;");
  s.fragmentShader = "varying vec3 vArm; varying vec3 vAxis; varying float vFin; uniform mat3 normalMatrix;\n" + NOISE + s.fragmentShader
    .replace("#include <color_fragment>", `#include <color_fragment>
      int F = int(vFin + .5); vec3 ax = normalize(vAxis); float up = dot(vArm, ax); vec3 flat_ = vArm - ax * up; float rr = length(flat_) + 1e-5; vec3 out_ = flat_ / rr, round_ = cross(ax, out_);
      vec3 e1 = normalize(abs(ax.x) < .9 ? cross(ax, vec3(1,0,0)) : cross(ax, vec3(0,1,0))), e2 = cross(ax, e1); vec2 uv_ = vec2(dot(vArm, e1), dot(vArm, e2)); float ang = atan(uv_.y, uv_.x);
      vec3 bump = vec3(0.); float rough_ = .13, metal_ = 1.; float px = length(fwidth(vArm));   // lines finer than a dot of the picture go away softly and leave a duller surface
      #define FINE(f) clamp(1.4 - px * f * 1.1, 0., 1.)
      if (F == 1) { bump = e1 * (vn(vec3(uv_.x * 150., uv_.y * 150., up * 5.)) - .5) * .26 * FINE(150.); rough_ = .27; }
      if (F == 2) { bump = out_ * (vn(vec3(rr * 170., up * 170., ang * 2.)) - .5) * .26 * FINE(170.); rough_ = .24; }
      if (F == 3) { bump = round_ * ((vn(vec3(ang * 190., 3., rr * .7)) - .5) * .20 * FINE(190. / max(rr, .2)) + (vn(vec3(ang * 34., 9., 1.)) - .5) * .10); rough_ = .30; }
      if (F == 4) { bump = (vec3(vn(vArm * 90.), vn(vArm * 90. + 31.), vn(vArm * 90. + 77.)) - .5) * .06 * FINE(90.); rough_ = .36; }
      if (F == 5) { float w = uv_.x * 3.4 + .13; float q = fract(w); bump = e1 * (q - .5) * .32 + e1 * (vn(vec3(uv_.x * 160., uv_.y * 5., 1.)) - .5) * .08 * FINE(160.); rough_ = .22; }
      if (F == 6) { vec2 g = uv_ * 5.2; g.x += .5 * mod(floor(g.y), 2.); vec2 q = fract(g) - .5; float l = length(q); bump = (e1 * -q.y + e2 * q.x) / (l + .02) * .11 * smoothstep(.5, .3, l) + normalize(e1 * q.x + e2 * q.y + 1e-4) * (vn(vec3(l * 60., 1., 1.)) - .5) * .18 * FINE(300.); rough_ = .28; }
      if (F == 7) { metal_ = 0.; rough_ = .05; }
      if (F == 8) { metal_ = 0.; rough_ = .12; }
      if (F == 9) { metal_ = 0.; rough_ = .16; vec2 c = floor(uv_ * 26.), q = fract(uv_ * 26.) - .5; float k = h3(vec3(c, 5.)); vec2 o = vec2(h3(vec3(c, 7.)), h3(vec3(c, 9.))) * .6 - .3; diffuseColor.rgb += vec3(1., .9, .7) * step(.86, k) * smoothstep(.17, .05, length(q - o)) * (.25 + k) * .9; }
      if (F == 10) { metal_ = 0.; rough_ = .75; }`)
    .replace("#include <roughnessmap_fragment>", "float roughnessFactor = rough_;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = metal_;")
    .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n normal = normalize(normal + normalMatrix * bump);")
    // gold in a corner reflects the corner, not the lamps: the second lamp wanders over the whole sky from moment to moment, and where it doesn't reach, reflections go dark
    .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
      if (F == 8 || F == 9) reflectedLight.directSpecular *= .12;
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
      if (receiveShadow) { DirectionalLightShadow q = directionalLightShadows[1]; float open_ = getShadow(directionalShadowMap[1], q.shadowMapSize, 1., q.shadowBias, q.shadowRadius, vDirectionalShadowCoord[1]); reflectedLight.indirectSpecular *= mix(.12, 1., open_); reflectedLight.indirectDiffuse *= mix(.2, 1., open_); }
      #endif`)
    .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n if (F == 7) totalEmissiveRadiance += diffuseColor.rgb * .35 * pow(1. - abs(dot(normal, normalize(vViewPosition))), 1.5);"); };
export class Kit {
  constructor() { this.parts = []; this.m = new T.Matrix4(); this.stack = []; }
  at(x, y, z, draw, { rx = 0, ry = 0, rz = 0, s = 1 } = {}) { this.stack.push(this.m.clone()); this.m.multiply(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")), V(s, s, s))); draw(this); this.m = this.stack.pop(); return this; }
  // f: the finish. ax: the direction in the part that lines run along or around ("x", "y" or "z")
  add(g, c, f = 0, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, ax = "y" } = {}) {
    g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k); g.clearGroups?.();
    const n = g.attributes.position.count, M = this.m.clone().multiply(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")), V(sx, sy, sz)));
    g.applyMatrix4(M); const o = V(0, 0, 0).applyMatrix4(M), a = V(ax === "x" ? 1 : 0, ax === "y" ? 1 : 0, ax === "z" ? 1 : 0).applyMatrix4(M).sub(o).normalize(), p = g.attributes.position, A = new Float32Array(n * 3), X = new Float32Array(n * 3), C = new T.Color(c), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { A.set([p.getX(i) - o.x, p.getY(i) - o.y, p.getZ(i) - o.z], i * 3); X.set([a.x, a.y, a.z], i * 3); col.set([C.r, C.g, C.b], i * 3); }
    g.setAttribute("color", new T.BufferAttribute(col, 3)); g.setAttribute("arm", new T.BufferAttribute(A, 3)); g.setAttribute("axis", new T.BufferAttribute(X, 3)); g.setAttribute("fin", new T.BufferAttribute(new Float32Array(n).fill(f), 1)); this.parts.push(g); return this;
  }
  box(w, h, d, c, f, x, y, z, o = {}) { return this.add(new T.RoundedBoxGeometry(w, h, d, 2, Math.min(o.r ?? .02, w / 2.01, h / 2.01, d / 2.01)), c, f, x, y, z, o); }
  // turned on a lathe. Everything on this watch faces +z, so the axis is z here: points are [distance from the axis, z]
  disc(p, c, f, x = 0, y = 0, z = 0, o = {}) { return this.at(x, y, z, (k) => k.add(new T.LatheGeometry(p.map(([a, b]) => new T.Vector2(Math.max(0, a), b)), o.seg ?? 128), c, f, 0, 0, 0, { rx: Math.PI / 2, ...o })); }
  coin(r, d, c, f, x = 0, y = 0, z = 0, o = {}) { const e = o.r ?? Math.min(.015, d * .3); return this.disc([[0, 0], [r - e, 0], [r, e], [r, d - e], [r - e, d], [0, d]].reverse(), c, f, x, y, z, o); }   // a flat round piece from z to z + d
  ball(r, c, f, x, y, z, o = {}) { return this.add(new T.SphereGeometry(r, o.n ?? 24, o.m ?? 16), c, f, x, y, z, o); }
  pill(r, h, c, f, x, y, z, o = {}) { return this.add(new T.CapsuleGeometry(r, h, 6, 16), c, f, x, y, z, o); }
  rod(r, h, c, f, x, y, z, o = {}) { return this.add(new T.CylinderGeometry(o.top ?? r, r, h, o.seg ?? 24), c, f, x, y, z, o); }
  ring(r, w, c, f, x, y, z, o = {}) { return this.add(new T.TorusGeometry(r, w, 12, 64, o.arc ?? TAU), c, f, x, y, z, { ax: "z", ...o }); }
  // sawn out of a sheet: points, or a T.Shape; from z to z + d
  cut(shape, d, c, f, x = 0, y = 0, z = 0, o = {}) { let s = shape; if (Array.isArray(shape)) { s = new T.Shape(); (o.soft ? smooth(shape, true) : shape).forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b))); } const e = Math.min(o.r ?? .015, d * .4), g = new T.ExtrudeGeometry(s, { depth: Math.max(.001, d - 2 * e), bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelOffset: -e, bevelSegments: 2, curveSegments: o.seg ?? 48 }); g.translate(0, 0, e); return this.add(g, c, f, x, y, z, { ax: "z", ...o }); }
  mesh(shadow = true) { const m = new T.Mesh(T.mergeGeometries(this.parts), METAL); m.castShadow = shadow; m.receiveShadow = true; this.parts = []; return m; }
}
export const made = (draw, shadow) => { const k = new Kit(); draw(k); return k.mesh(shadow); };
export const group = (...a) => { const g = new T.Group(); if (a.length) g.add(...a); return g; };
// a toothed wheel with spokes, as in a watch
export function wheel(n, r, c, d = .05, spokes = 5, f = ROUND) { const s = new T.Shape(), a = TAU / n, h = Math.min(.09, r * a * .55); for (let i = 0; i < n; i++) [[-.32, r - h], [-.2, r - h * .2], [-.06, r], [.06, r], [.2, r - h * .2], [.32, r - h]].forEach(([u, q], j) => { const w = (i + u) * a; i || j ? s.lineTo(Math.cos(w) * q, Math.sin(w) * q) : s.moveTo(Math.cos(w) * q, Math.sin(w) * q); }); s.closePath();
  for (let i = 0; i < spokes; i++) { const g = .055 / r, A = i / spokes * TAU, B = (i + 1) / spokes * TAU, o = r - h - .07, q = r * .26, p = new T.Shape(), arc = (R, u, v) => Array.from({ length: 13 }, (_, k) => [Math.cos(mix(u, v, k / 12)) * R, Math.sin(mix(u, v, k / 12)) * R]); if (o - q < .05) continue; [...arc(o, A + g, B - g), ...arc(q, B - g * 3, A + g * 3)].forEach(([x, y], j) => (j ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); s.holes.push(p); }
  return made((k) => { k.cut(s, d, c, f, 0, 0, 0, { r: .008 }); k.coin(r * .16, d + .06, "#d9dde2", POLISH, 0, 0, 0, { seg: 32 }); k.coin(r * .07, d + .1, "#b3142c", STONE, 0, 0, 0, { seg: 24 }); }); }

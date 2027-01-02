// ---------------------------------------------------------------- a dachshund of any length in a knitted jumper. Words are stitches: draw on `dog.g` (one pixel is one stitch) and they are knitted
import * as T from "./three.js"; import { TAU, V, clamp, mix, noise, rgb, mix3, Shape, SKIN } from "./kit.js";
export const STITCH = .0235;                                       // how wide a stitch is, the body is 1 high
const fur = (base, dark) => { const a = rgb(base), b = rgb(dark); return (u, v, x, y, z) => mix3(a, b, noise(x * 9, y * 30, z * 30) * .55 + noise(x * 40, y * 60, z * 60) * .25); };
export function knit(cols, rows) {
  const c = document.createElement("canvas"); c.width = cols; c.height = rows; const g = c.getContext("2d", { willReadFrequently: true }), t = new T.CanvasTexture(c); t.minFilter = t.magFilter = 1003; t.generateMipmaps = false; t.colorSpace = "srgb"; t.flipY = false;
  const u = { pat: { value: t }, big: { value: new T.Vector2(cols, rows) }, slide: { value: 0 } }, m = new T.MeshStandardMaterial({ roughness: .96, side: T.DoubleSide, envMapIntensity: .5 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = "attribute vec2 st; varying vec2 vS;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vS = st;");
    s.fragmentShader = `varying vec2 vS; uniform sampler2D pat; uniform vec2 big; uniform float slide;
      vec3 wool(vec2 p){ float x = fract(p.x), y = p.y - abs(x - .5) * 1.1, k = fract(y), l = fract(x * 2.) * 2. - 1.; float h = sqrt(max(0., 1. - l * l)) * (1. - pow(abs(k * 2. - 1.), 5.) * .55); h += sin((l * .9 + k * 2.2 * sign(x - .5)) * 9.) * .07; return vec3(floor(p.x), floor(y) + .5, h); }\n` + s.fragmentShader
      .replace("#include <map_fragment>", "vec2 pS = vec2(vS.x - slide, vS.y); vec3 kS = wool(pS); vec2 cS = vec2(kS.x + .5 + big.x * .5, kS.y + big.y * .5); cS.x = clamp(cS.x, .5, big.x - .5); cS.y = clamp(cS.y, .5, big.y - .5); diffuseColor.rgb = texture2D(pat, cS / big).rgb * (.36 + .74 * kS.z);")
      .replace("#include <normal_fragment_maps>", "{ vec3 a = dFdx(vViewPosition), b = dFdy(vViewPosition); float hx = dFdx(kS.z), hy = dFdy(kS.z); vec3 r1 = cross(b, normal), r2 = cross(normal, a); float d = dot(a, r1); normal = normalize(abs(d) * normal - sign(d) * (clamp(hx, -.4, .4) * r1 + clamp(hy, -.4, .4) * r2) * .010); }"); };
  return { g, c, t, m, u };
}
// the jumper as a tube along a path. path(v) gives [x, y, z], v from 0 (tail) to 1 (neck)
export function jumper(wool, along = 260, round = 40) {
  const n = (along + 1) * (round + 1), P = new Float32Array(n * 3), N = new Float32Array(n * 3), S = new Float32Array(n * 2), I = [], geo = new T.BufferGeometry(); for (let j = 0; j < along; j++) for (let i = 0; i < round; i++) { const a = j * (round + 1) + i, b = a + round + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const A = (x, k) => new T.BufferAttribute(x, k); geo.setAttribute("position", A(P, 3)); geo.setAttribute("normal", A(N, 3)); geo.setAttribute("st", A(S, 2)); geo.setIndex(A(new Uint32Array(I), 1)); const mesh = new T.Mesh(geo, wool.m); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  mesh.bend = (path, { r = .5, up = [0, 1, 0], x0 = 0, thick = () => 1 } = {}) => { const U = V(...up), a = V(), b = V(), d = V(), s = V(), w = V(); let L = 0; const last = V();
    for (let j = 0; j <= along; j++) { const v = j / along; a.set(...path(v)); d.set(...path(Math.min(1, v + .002))).sub(b.set(...path(Math.max(0, v - .002)))).normalize(); if (j) L += a.distanceTo(last); last.copy(a); s.crossVectors(d, U).normalize(); w.crossVectors(s, d).normalize(); const rr = r * thick(v);
      for (let i = 0; i <= round; i++) { const q = i / round * TAU, k = (j * (round + 1) + i), cs = Math.cos(q), sn = Math.sin(q), nx = s.x * cs + w.x * sn, ny = s.y * cs + w.y * sn, nz = s.z * cs + w.z * sn; P[k * 3] = a.x + nx * rr; P[k * 3 + 1] = a.y + ny * rr; P[k * 3 + 2] = a.z + nz * rr; N[k * 3] = nx; N[k * 3 + 1] = ny; N[k * 3 + 2] = nz; S[k * 2] = (L + x0) / STITCH; S[k * 2 + 1] = -(q > Math.PI ? q - TAU : q) * r / STITCH; } }
    for (const k of ["position", "normal", "st"]) geo.attributes[k].needsUpdate = true; mesh.long = L; };
  return mesh;
}
const mesh = (s, o) => { const m = new T.Mesh(s.geometry(), SKIN({ roughness: .8, clearcoat: .02, ...o })); m.castShadow = m.receiveShadow = true; return m; };
// the head looks along +x. `look` -1..1, `lid` 0..1, `ear` swings, `open` the mouth
export function head() {
  const H = new T.Group(), tan = fur("#b0622e", "#7d3d1a"), pale = fur("#d79a5c", "#b0622e"), dark = fur("#5f2c14", "#43200f"), sk = new Shape(1);
  sk.ball(.10, .16, 0, .41, .385, .37, tan, .12, 44, 30); sk.skin((u, v) => { const a = u * TAU, k = v, r = mix(.27, .125, k ** .8) * Math.sqrt(Math.max(0, 1 - Math.max(0, k - .86) ** 2 / .0196)); return [.24 + k * .78, .08 - k * .10 + Math.sin(a) * r * .92, Math.cos(a) * r]; }, tan, 40, 30, .12); sk.ball(.62, -.055, 0, .40, .095, .135, pale, .1, 30, 16);
  for (const z of [-1, 1]) { sk.ball(.34, .335, .17 * z, .07, .035, .055, pale, .1, 16, 10); } H.add(mesh(sk)); H.add(mesh(new Shape(1).ball(1.035, .035, 0, .085, .072, .09, rgb("#1a1214"), .95, 26, 18), { clearcoat: .6, roughness: .3 }));
  H.jaw = new T.Group(); H.jaw.position.set(.30, -.06, 0); H.jaw.add(mesh(new Shape(1).ball(.30, -.045, 0, .33, .065, .10, pale, .1, 26, 14))); H.tongue = mesh(new Shape(1).ball(.42, .005, 0, .24, .022, .062, rgb("#e0697a"), .8, 22, 10)); H.jaw.add(H.tongue); H.add(H.jaw);
  H.eyes = [-1, 1].map((z) => { const e = new T.Group(); e.scale.setScalar(1.32); e.position.set(.395, .245, .235 * z); e.add(mesh(new Shape(1).ball(0, 0, 0, .062, .068, .055, rgb("#1b100c"), 1, 22, 16), { clearcoat: 1, roughness: .1 })); const w = new T.Mesh(new T.SphereGeometry(.017, 12, 8), new T.MeshBasicMaterial({ color: "#ffffff" })); w.position.set(.022, .030, .046 * z); e.add(w); H.add(e); return e; });
  H.ears = [-1, 1].map((z) => { const e = new T.Group(); e.position.set(.02, .36, .27 * z); const s = new Shape(1); s.skin((u, v) => { const a = u * TAU, w = .06 + .17 * Math.sin(Math.PI * Math.min(1, v * .86 + .1)) ** .7 * (v > .985 ? .3 : 1); return [-.05 + Math.cos(a) * w - v * .05, -v * .62, z * (.03 + .09 * Math.sin(v * 2.4) + Math.sin(a) * .035)]; }, dark, 26, 24, .12); e.add(mesh(s)); H.add(e); return e; });
  H.pose = ({ lid = 0, ear = 0, open = 0, tongue = 0 } = {}) => { H.eyes.forEach((e) => { e.scale.y = 1.32 * Math.max(.16, 1 - lid); }); H.ears.forEach((e, i) => { e.rotation.z = ear; e.rotation.x = (i ? -1 : 1) * Math.abs(ear) * .5; }); H.jaw.rotation.z = -open * .5; H.tongue.visible = tongue > .02; H.tongue.scale.x = Math.max(.1, tongue); }; H.pose(); return H;
}
export function leg(front) { const G = new T.Group(), s = new Shape(1), f = fur("#b0622e", "#7d3d1a"), p = fur("#d79a5c", "#b0622e"); s.tube([[0, .16, 0], [front ? .01 : -.03, -.08, 0], [0, -.30, 0]], (v) => mix(front ? .135 : .16, .095, v), f, .1, 20, 16); s.ball(.06, -.335, 0, .15, .068, .105, p, .1, 24, 14); G.add(mesh(s)); return G; }
export function tail() { const G = new T.Group(), s = new Shape(1); s.tube([[0, 0, 0], [-.28, .10, 0], [-.55, .32, 0], [-.68, .60, 0]], (v) => mix(.105, .028, v), fur("#b0622e", "#6b3417"), .1, 16, 26); G.add(mesh(s)); return G; }

// what sticks out of the jumper: the neck in front, the rump behind
export function neck() { const s = new Shape(1), f = fur("#b0622e", "#7d3d1a"); s.tube([[-.34, -.02, 0], [-.05, .04, 0], [.16, .22, 0], [.22, .40, 0]], (v) => mix(.43, .30, v), f, .1, 36, 24); const m = mesh(s), G = new T.Group(); G.add(m); return G; }
export function rump() { const s = new Shape(1); s.ball(.10, 0, 0, .40, .455, .45, fur("#b0622e", "#7d3d1a"), .1, 40, 28); const G = new T.Group(); G.add(mesh(s)); return G; }

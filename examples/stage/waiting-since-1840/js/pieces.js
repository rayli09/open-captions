// ---------------------------------------------------------------- the pieces: true scans, set upright, in one measure, and a skeleton that can walk
import * as T from "./three.js"; import { V } from "./kit.js";
// file, height in this hall, turn so that the face looks at +z, and a colour if the scan has none
const LIST = { washington: ["gw", 2.35, 0], cupid: ["cup", 1.25, 0, "#cfc7ba", .55], lincoln: ["lin", .78, 0], monster: ["mon", 1.3, 0], skater: ["ska", 1.15, 0, "#8a6a4c", .42, .85], pigeon: ["che", .62, 0], dinosaur: ["tri", 2.7, 0] };
export const walk = { t: { value: 0 }, w: { value: 0 }, nod: { value: 0 }, turn: { value: 0 } };   // the skeleton: phase of the step, how much it walks, the head up and down, and to the side
const BEND = `uniform float wT, wW, wN, wY;
vec3 rx(vec3 p, vec3 c, float a){ p -= c; float s = sin(a), k = cos(a); return c + vec3(p.x, p.y * k - p.z * s, p.y * s + p.z * k); } vec3 ry(vec3 p, vec3 c, float a){ p -= c; float s = sin(a), k = cos(a); return c + vec3(p.x * k + p.z * s, p.y, -p.x * s + p.z * k); }
// p in metres: y up from the floor, z along the animal, the head at +z
vec3 bend(vec3 p, bool dir){ return p; }
vec3 pose(vec3 p){ float side = p.x > 0. ? 1. : -1., fore = step(.35, p.z), ph = wT + (side > 0. ? 0. : 3.14159) + fore * 1.5708; float leg = smoothstep(1.45, .75, p.y) * smoothstep(.12, .3, abs(p.x)) * smoothstep(1.75, 1.45, p.z) * smoothstep(-1.75, -1.35, p.z);
  vec3 hip = vec3(0., 1.45, mix(-.75, .95, fore)); p = rx(p, hip, sin(ph) * .34 * leg * wW); p.y += max(0., cos(ph)) * .16 * leg * wW; p.y += sin(wT * 2.) * .035 * wW * (1. - leg);
  float head = smoothstep(1.15, 1.7, p.z); p = rx(p, vec3(0., 1.6, 1.3), head * (wN + sin(wT * 2. + .7) * .07 * wW)); p = ry(p, vec3(0., 1.6, 1.3), head * wY); float tail = smoothstep(-1.2, -2.9, p.z); p.x += sin(wT + p.z * 1.4) * .28 * tail * wW; return p; }`;
export async function pieces(add) {
  const L = new T.GLTFLoader(), out = {};
  await Promise.all(Object.entries(LIST).map(async ([name, [file, tall, turn, colour, rough, metal]]) => {
    const s = (await L.loadAsync(`assets/models/${file}.glb`)).scene, hold = new T.Group(); hold.add(s); if (file === "tri") { const y = V(.912, .314, .262).normalize(), x = V(0, 0, 0).crossVectors(y, V(0, 0, 1)).normalize(), z = V(0, 0, 0).crossVectors(x, y); s.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z).transpose()); }   /* the scan lies on its side */ hold.updateMatrixWorld(true);
    const meshes = []; s.traverse((o) => { if (o.isMesh) meshes.push(o); }); const all = new T.Group();
    // everything into plain metres, so that a skeleton can be bent by its measures
    const gs = meshes.map((m) => { const g = new T.BufferGeometry(), a = m.geometry.attributes, n = a.position.count, p = new Float32Array(n * 3), q = new Float32Array(n * 3), v = V(0, 0, 0), N = new T.Matrix3().getNormalMatrix(m.matrixWorld); for (let i = 0; i < n; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m.matrixWorld).toArray(p, i * 3); v.fromBufferAttribute(a.normal, i).applyMatrix3(N).normalize().toArray(q, i * 3); } g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("normal", new T.BufferAttribute(q, 3)); g.setAttribute("uv", a.uv); g.setIndex(m.geometry.index); g.computeBoundingBox(); return g; });
    const b = gs.reduce((b, g) => b.union(g.boundingBox), new T.Box3()), k = tall / (b.max.y - b.min.y), c = b.getCenter(V(0, 0, 0));
    gs.forEach((g, i) => { g.translate(-c.x, -b.min.y, -c.z); g.scale(k, k, k); g.rotateY(turn); const m = meshes[i].material.clone(); m.side = T.FrontSide; if (colour) { m.color.set(colour); m.roughness = rough; m.metalness = metal ?? 0; m.roughnessMap = m.metalnessMap = null; m.map = null; } if (m.normalScale) m.normalScale.set(1.1, 1.1); m.aoMapIntensity = 1; const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true;
      if (file === "tri") { const fit = (s, main) => { Object.assign(s.uniforms, { wT: walk.t, wW: walk.w, wN: walk.nod, wY: walk.turn }); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + BEND).replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed = pose(transformed);"); }; m.onBeforeCompile = (s) => fit(s); const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); d.onBeforeCompile = (s) => fit(s); o.customDepthMaterial = d; o.frustumCulled = false; }
      all.add(o); }); all.size = b.getSize(V(0, 0, 0)).multiplyScalar(k); out[name] = all; add(all); }));
  return out;
}

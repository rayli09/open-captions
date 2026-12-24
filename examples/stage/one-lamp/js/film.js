// ---- The series: change this first ----
const STAMP = ["DO NOT", "COPY"];                    // cut into the key; it is the title
const CUTS = [3, 1, 4, 2, 5];                        // how deep the five teeth are cut, and the tune
// Who is in it: name, what they did, from, to, and where the line begins.
const CAST = [
  ["THE WOMAN", "WHO LOST IT", 3.6, 8.2, 1240, 110],
  ["THE LOCKSMITH", "WHO MADE TWO", 10.0, 14.4, 150, 610],
  ["THE BOY", "WHO FOUND THE OTHER", 16.2, 20.7, 1100, 560],
  ["THE NEIGHBOUR", "WHO ONLY WATERED THE PLANTS", 22.5, 27.2, 1190, 560],
  ["AND THE HUSBAND", "WHO CHANGED THE LOCK", 29.0, 33.8, 760, 400],
  ["EPISODE ONE", "SOMEBODY HAS BEEN IN", 51.8, 56.4, 412, 360],
];
// The shots: from, to; the eye, what it looks at and what is sharp, all in millimetres on the key
// (the bow is round about 0, 0; the blade runs to the right; the top of the key is 2.2 up);
// how long the lens is, how wide it is open; the way of the lamp, how bright it is, and the pool it lights (x, y, how wide).
const SHOTS = [
  { from: .8, to: 8.6, eye: [[26, -2.5, 24], [29.5, -2.5, 23]], at: [[26, 4.9, 0], [29.5, 5.1, 0]], sharp: [27.5, 2.6, 2.2], long: 2.1, open: .55, lamp: [[-40, 46, 7], [92, 40, 9]], power: 3.0, pool: [[17, 3, 8], [37, 3, 9]] },
  { from: 8.6, to: 14.8, eye: [[2.2, -7.2, 9.6], [3.6, -6.2, 9.4]], at: [[2.9, 1.5, 2.1], [3.3, 1.9, 2.1]], sharp: [3.1, 1.6, 2.1], long: 2.5, open: .34, lamp: [[-70, 26, 13], [46, 62, 13]], power: 1.15, pool: [[-2, 3, 5], [7, 3.5, 6]], eased: 1 },
  { from: 14.8, to: 21.1, eye: [[-13, -9, 12], [-11, -9.6, 11]], at: [[-7.7, .2, 1], [-7.9, .2, 1]], sharp: [-9.3, .4, 2.0], long: 2.1, open: .5, lamp: [[-80, -8, 20], [-6, 74, 15]], power: 2.0, pool: [[-13, -1, 8], [-9, 3, 8]] },
  { from: 21.1, to: 27.6, eye: [[12.5, -2.2, 6.6], [17.5, -1.6, 5.6]], at: [[24.5, .5, 1.4], [29.5, .5, 1.5]], sharp: [22.5, 0, 2.2], long: 1.6, open: .24, lamp: [[80, 62, 16], [104, 14, 22]], power: .62, pool: [[33, 0, 12], [38, 0, 13]], up: [0, 0, 1] },
  { from: 27.6, to: 34.2, eye: [[25, 1, 29], [27.5, 3, 31]], at: [[25.5, 8, 0], [27.5, 9, 0]], sharp: [26, 6, .6], long: 1.75, open: .5, lamp: [[42, -70, 40], [22, -80, 17]], power: 3.4, pool: [[22, 9, 13], [29, 14, 15]], tall: 2.5, eased: 1 },
  { from: 34.2, to: 45.2, eye: [[1, -7.5, 14], [14.4, -24, 76]], at: [[2.6, .2, 2], [14.4, .2, 0]], sharp: [3, 0, 2.2], long: 2.35, open: .42, lamp: [[-60, 60, 18], [16, 56, 64]], power: 2.1, pool: [[2, 2, 9], [13, 3, 27]], eased: 1, closes: 43.2 },
  { from: 49.0, to: 57.6, eye: [[14.4, -24, 76], [12.6, -24, 70]], at: [[14.4, .2, 0], [12.6, .2, 0]], sharp: [8, 0, 0], long: 2.35, open: .42, lamp: [[20, 66, 15], [27, 66, 14]], power: 3.2, pool: [[8, 3, 24], [10, 3, 25]], opens: 50.3, closes: 55.9, gone: 1 },
];
const END = 58.5;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };
const between = (pair, p) => pair[0].map((v, i) => mix(v, pair[1][i], p));

// ---- The engraver's alphabet: one line, drawn with a round cutter ----
// Each letter is 10 high: [how wide, straight lines x0 y0 x1 y1, bows centre-x centre-y radius from to (degrees, clockwise from the right)].
const ABC = {
  A: [7, [[0, 10, 3.5, 0], [3.5, 0, 7, 10], [1.2, 6.7, 5.8, 6.7]]], B: [6.2, [[0, 0, 0, 10], [0, 0, 3.7, 0], [0, 4.8, 3.7, 4.8], [0, 10, 3.6, 10]], [[3.7, 2.4, 2.4, -90, 90], [3.6, 7.4, 2.6, -90, 90]]],
  C: [6.4, [[0, 3.2, 0, 6.8]], [[3.2, 3.2, 3.2, 180, 335], [3.2, 6.8, 3.2, 25, 180]]], D: [6.6, [[0, 0, 0, 10], [0, 0, 3.2, 0], [0, 10, 3.2, 10], [6.6, 3.4, 6.6, 6.6]], [[3.2, 3.4, 3.4, -90, 0], [3.2, 6.6, 3.4, 0, 90]]],
  E: [5.6, [[0, 0, 0, 10], [0, 0, 5.6, 0], [0, 4.8, 4.8, 4.8], [0, 10, 5.6, 10]]], F: [5.4, [[0, 0, 0, 10], [0, 0, 5.4, 0], [0, 4.8, 4.6, 4.8]]],
  G: [6.6, [[0, 3.3, 0, 6.7], [6.6, 5.4, 6.6, 6.7], [3.9, 5.4, 6.6, 5.4]], [[3.3, 3.3, 3.3, 180, 335], [3.3, 6.7, 3.3, 0, 180]]], H: [6.4, [[0, 0, 0, 10], [6.4, 0, 6.4, 10], [0, 4.8, 6.4, 4.8]]], I: [0, [[0, 0, 0, 10]]],
  J: [4.8, [[4.8, 0, 4.8, 7.6]], [[2.4, 7.6, 2.4, 0, 180]]], K: [6.4, [[0, 0, 0, 10], [6, 0, 0, 6.2], [2.3, 4, 6.4, 10]]], L: [5.2, [[0, 0, 0, 10], [0, 10, 5.2, 10]]], M: [8, [[0, 10, 0, 0], [0, 0, 4, 6.8], [4, 6.8, 8, 0], [8, 0, 8, 10]]],
  N: [6.6, [[0, 10, 0, 0], [0, 0, 6.6, 10], [6.6, 10, 6.6, 0]]], O: [6.8, [[0, 3.4, 0, 6.6], [6.8, 3.4, 6.8, 6.6]], [[3.4, 3.4, 3.4, 180, 360], [3.4, 6.6, 3.4, 0, 180]]], P: [6, [[0, 10, 0, 0], [0, 0, 3.2, 0], [0, 5.6, 3.2, 5.6]], [[3.2, 2.8, 2.8, -90, 90]]],
  R: [6.4, [[0, 10, 0, 0], [0, 0, 3.3, 0], [0, 5.4, 3.3, 5.4], [3.3, 5.4, 6.4, 10]], [[3.3, 2.7, 2.7, -90, 90]]], S: [5.8, [], [[2.9, 2.55, 2.55, 90, 345], [2.9, 7.45, 2.35, -90, 90], [2.9, 7.2, 2.6, 90, 160]]], T: [6.4, [[0, 0, 6.4, 0], [3.2, 0, 3.2, 10]]],
  U: [6.4, [[0, 0, 0, 6.8], [6.4, 0, 6.4, 6.8]], [[3.2, 6.8, 3.2, 0, 180]]], V: [6.8, [[0, 0, 3.4, 10], [3.4, 10, 6.8, 0]]], W: [9.6, [[0, 0, 2.4, 10], [2.4, 10, 4.8, 1.6], [4.8, 1.6, 7.2, 10], [7.2, 10, 9.6, 0]]], X: [6.4, [[0, 0, 6.4, 10], [6.4, 0, 0, 10]]], Y: [6.6, [[0, 0, 3.3, 5], [6.6, 0, 3.3, 5], [3.3, 5, 3.3, 10]]], Z: [6, [[0, 0, 6, 0], [6, 0, 0, 10], [0, 10, 6, 10]]],
};
const wide = (text, gap) => [...text].reduce((w, c) => w + (c === " " ? 4.6 : ABC[c][0]) + gap, -gap);
const type = document.getElementById("type").getContext("2d"); type.lineCap = type.lineJoin = "round";
function write(text, x, y, high, gap, width, ink) {
  const k = high / 10; type.lineWidth = width; type.strokeStyle = ink;
  for (const c of text) { if (c === " ") { x += (4.6 + gap) * k; continue; } const [w, lines, bows = []] = ABC[c]; type.beginPath(); for (const [a, b, d, e] of lines) { type.moveTo(x + a * k, y + b * k); type.lineTo(x + d * k, y + e * k); } for (const [a, b, r, f, g] of bows) { const s = f * Math.PI / 180; type.moveTo(x + (a + Math.cos(s) * r) * k, y + (b + Math.sin(s) * r) * k); type.arc(x + a * k, y + b * k, r * k, s, g * Math.PI / 180); } type.stroke(); x += (w + gap) * k; }
}
// The same letters as cuts in the metal: lines and bows in millimetres, y up, and a box round each letter.
const cuts = [], bends = [], boxes = [], runs = [];
STAMP.forEach((row, r) => { const k = .30, gap = 3.0, W = wide(row, gap) * k; let x = 3.0 - W / 2; const top = r ? -.75 : 3.85;
  for (const c of row) { if (c === " ") { x += (4.6 + gap) * k; continue; } const [w, lines, bows = []] = ABC[c], first = cuts.length / 4; for (const [a, b, d, e] of lines) { cuts.push(x + a * k, top - b * k, x + d * k, top - e * k); bends.push(0, 0, 0, 0); } for (const [a, b, rr, f, g] of bows) { const mid = -(f + g) / 2 * Math.PI / 180, half = Math.abs(g - f) / 2 * Math.PI / 180; cuts.push(x + a * k, top - b * k, rr * k, half); bends.push(1, Math.cos(mid), Math.sin(mid), 0); } boxes.push(x + w * k / 2, top - 5 * k, w * k / 2, 5 * k); runs.push(first, cuts.length / 4, 0, 0); x += (w + gap) * k; } });
const PRIMS = 40, GLYPHS = 12, full = (list, n) => { const a = new Array(n * 4).fill(0); list.forEach((v, i) => a[i] = v); return a; }, glyphs = boxes.length / 4;
const INK = full(cuts, PRIMS), BEND = full(bends, PRIMS), BOX = full(boxes, GLYPHS), RUN = full(runs, GLYPHS), NOTCH = full(CUTS.flatMap((c, i) => [19.6 + i * 4.0, .55 + c * .60, 0, 0]), 5);

const picture = stage.shader(document.getElementById("view"), `
    uniform vec4 ink[${PRIMS}], bend[${PRIMS}], box[${GLYPHS}], run[${GLYPHS}], notch[5];
    uniform vec3 pool, eye, side, up, ahead, lamp, lampU, lampV; uniform float focus, open, long_, power, gone, seed, fade; uniform int glyphs;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
    float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
    const float T = 2.2;
    // The key from above.
    float outline(vec2 p) {
      vec2 q = abs(p - vec2(.6, 0)); float bow = pow(pow(q.x / 13.2, 2.5) + pow(q.y / 11.6, 2.5), 1. / 2.5); bow = (bow - 1.) * 11.6 * .93;
      float neck = max(abs(p.y) - 5.2, abs(p.x - 13.6) - 2.1); float edge = 4.1; for (int i = 0; i < 5; i++) edge = min(edge, 4.1 - notch[i].y + max(abs(p.x - notch[i].x) - .55, 0.) * 1.05);
      float blade = max(max(-4.1 - p.y, (p.y - edge) * .70), max(12. - p.x, p.x - 41.5)); blade = max(blade, (p.x - 41.5 + (abs(p.y + 1.4) - .9) * 1.0) * .72);
      return max(smin(smin(bow, neck, 1.6), blade, .7), 2.3 - length(p - vec2(-9.3, 0)));
    }
    // How far from the nearest cut line of the stamp.
    float stamp(vec2 p) { float d = 9.; if (abs(p.x - 3.) > 10. || abs(p.y) > 6.) return d;
      for (int g = 0; g < glyphs; g++) { vec2 b = abs(p - box[g].xy) - box[g].zw; if (length(max(b, 0.)) > min(d, 1.2)) continue; for (int i = int(run[g].x); i < int(run[g].y); i++) { vec4 k = ink[i]; float e; if (bend[i].x < .5) { vec2 a = p - k.xy, c = k.zw - k.xy; e = length(a - c * clamp(dot(a, c) / dot(c, c), 0., 1.)); } else { vec2 a = p - k.xy, m = bend[i].yz; a = vec2(dot(a, m), abs(dot(a, vec2(-m.y, m.x)))); vec2 tip = vec2(cos(k.w), sin(k.w)); e = a.y * tip.x < a.x * tip.y || k.w > 3.1 ? abs(length(a) - k.z) : length(a - tip * k.z); } d = min(d, e); } } return d; }
    float metal(vec3 p) {
      float d = outline(p.xy), r = .16; vec2 w = vec2(d + r, abs(p.z - T * .5) - T * .5 + r); float k = min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r;
      if (k > 1.2) return k;
      if (p.z > T - .9) { k = max(k, .235 - length(vec2(stamp(p.xy), p.z - T - .015)));
        if (p.x > 13.) { vec2 a = vec2(abs(p.y + 1.55) - .80, T - .85 - p.z); float s = min(max(a.x, a.y), 0.) + length(max(a, 0.)) - .12; k = max(k, -s); a = vec2(abs(p.y - .55) - .34, T - .55 - p.z); s = min(max(a.x, a.y), 0.) + length(max(a, 0.)) - .10; k = max(k, -s); } }
      return k;
    }
    float world(vec3 p) { float d = p.z; if (gone < .5) d = min(d, metal(p)); return d; }
    vec3 slope(vec3 p, float e) { vec2 k = vec2(1, -1); return normalize(k.xyy * world(p + k.xyy * e) + k.yyx * world(p + k.yyx * e) + k.yxy * world(p + k.yxy * e) + k.xxx * world(p + k.xxx * e)); }
    // Scratches: straight, in every direction, most of them fine.
    vec2 scratches(vec2 p, float see) { vec2 s = vec2(0.); for (int i = 0; i < 7; i++) { float a = float(i) * 1.13 + .3, f = (i < 3 ? 2.2 : 7.) * (1. + .3 * float(i)); vec2 d = vec2(cos(a), sin(a)), q = vec2(dot(p, d), dot(p, vec2(-d.y, d.x))) * vec2(.10, 1.) * f; q.y += .5 * noise(q.xx * vec2(1.3, .7) + float(i) * 9.); vec2 c = floor(q); float h = hash(c + float(i) * 31.), y = fract(q.y) - .5, w = mix(.05, .20, hash(c + 5.)); float on = step(.55, h) * smoothstep(0., .1, fract(q.x)) * smoothstep(1., .9, fract(q.x)); float u = y / max(w, see * f); s += vec2(-d.y, d.x) * on * u * exp(-u * u * 1.6) * (h - .4) * min(1., w / (see * f)); } return s; }
    vec3 shade(vec3 ro, vec3 rd, vec2 rnd) {
      float t = 0., d; vec3 p; bool hit = false; for (int i = 0; i < 110; i++) { p = ro + rd * t; d = world(p); if (d < .0012 * (1. + t * .05)) { hit = true; break; } t += d * .92; if (t > 220.) break; } if (!hit && t > 220.) return vec3(0);
      float see = t / (long_ * 960.); bool key = gone < .5 && metal(p) < p.z; vec3 n = key ? slope(p, .004 + see * .5) : vec3(0, 0, 1);
      vec3 base = vec3(0.), f0; float rough; float o = outline(p.xy);
      if (key) {
        float st = stamp(p.xy), wear = smoothstep(.50, .02, -o) + smoothstep(.42, .22, st) * .9; float blot = fbm(p.xy * .9 + 3.); wear = clamp(wear * (.55 + blot) + smoothstep(.56, .74, fbm(p.xy * .33 + 11.)) * .8, 0., 1.); if (n.z < .6) wear = 1.;
        f0 = mix(vec3(.66, .61, .54), vec3(.92, .62, .27), wear); rough = mix(.25, .34, blot); if (n.z > .8) { n.xy += scratches(p.xy, see) * .34; n.xy += (vec2(fbm(p.xy * 5.), fbm(p.xy * 5. + 40.)) - .47) * .05; } else { float m = noise(vec2(dot(p.xy, vec2(1.7, 1.)) * 9., p.z * .8)); n.xy += (m - .5) * .16; rough = .30; } n = normalize(n);
        float dirt = smoothstep(.10, -.16, p.z - T) * smoothstep(.27, .12, st); if (p.x > 13. && o < -.3) dirt = max(dirt, smoothstep(T - .1, T - .6, p.z) * .7); dirt *= .55 + .7 * fbm(p.xy * 7.); dirt = clamp(dirt, 0., 1.); f0 *= 1. - .86 * dirt; base = vec3(.035, .024, .015) * dirt; rough = mix(rough, .6, dirt);
        vec2 c = floor(p.xy * 9.); vec2 h = hash2(c + 3.); if (n.z > .7 && h.x > .965) { float s = smoothstep(.16, .05, length(fract(p.xy * 9.) - .3 - .4 * vec2(h.y, fract(h.y * 7.)))); base = mix(base, vec3(.40), s); f0 *= 1. - s; }
      } else {
        // Painted wood under a year of dust.
        float grain = fbm(p.xy * vec2(.25, 3.)); float a = fbm(p.xy * .22 + 5.), lay = .30 + .55 * a; float off = max(o, 0.);
        if (gone > .5) { float ragged = o + (fbm(p.xy * 6.) - .47) * .22; lay *= smoothstep(-.04, .10, ragged); lay += .55 * exp(-pow((ragged - .16) / .16, 2.)); 
          for (int i = 0; i < 3; i++) { vec2 c = i == 0 ? vec2(-15.2, -3.4) : i == 1 ? vec2(-13.4, 8.2) : vec2(-6.4, 13.2); float r = i == 0 ? .35 : i == 1 ? -.5 : -1.1; vec2 q = p.xy - c; q = vec2(q.x * cos(r) + q.y * sin(r), -q.x * sin(r) + q.y * cos(r)); float e = length(q / vec2(4.2, 3.0)) - 1. + (fbm(p.xy * 2.5) - .47) * .35; vec2 u = q + 1.1 * (vec2(fbm(q * .45 + c), fbm(q * .45 + c + 20.)) - .47); float ridge = .5 + .5 * sin((mix(length((u - vec2(1.4, -.2)) * vec2(.75, 1.15)), abs(u.y + .22 * u.x * u.x * .35), smoothstep(.4, -2.6, u.x))) * 13.); ridge = smoothstep(.25, .75, ridge) * (.6 + .8 * fbm(p.xy * 2.2 + 8.)); lay *= mix(mix(.10, .55, ridge), 1., smoothstep(-.12, .10, e)); }
          float drag = smoothstep(1.3, .2, abs(p.y - 5.2 - .10 * (p.x + 15.)) ) * smoothstep(-15., -17., p.x) ; lay *= 1. - .7 * drag; }
        else lay += .25 * exp(-off * 1.4);
        // Grains, two sizes; each is a small bright bump.
        float g = 0.; vec2 tilt = vec2(0.); for (int i = 0; i < 4; i++) { float f = i == 0 ? 1.7 : i == 1 ? 4.1 : i == 2 ? 9.7 : 21., a = float(i) * .83 + .4; vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xy * f + float(i) * 17., c = floor(q), h = hash2(c), v = fract(q) - .22 - .56 * h; float size = .05 + .17 * pow(fract(h.x * 13.), 3.), l = length(v * vec2(1., .5 + 1.1 * h.y)), e = max(see * f, .03); float on = step(i == 0 ? .90 : i == 1 ? .78 : .55, fract(h.y * 17.) * (.45 + 1.1 * lay)); float s = smoothstep(size + e, size - e, l) * on * min(1., size * size / (e * e)); g = max(g, s * (.5 + .5 * fract(h.x * 7.))); tilt += v / size * s; }
        // A few fibres.
        for (int i = 0; i < 3; i++) { float a = float(i) * 1.1; vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xy / 5.5 + float(i) * 3.7, c = floor(q), h = hash2(c + 60.), v = fract(q) - .5; if (h.x < .74) continue; float bow = v.y - (h.y - .5) * .5 - .22 * sin(v.x * (3. + 5. * h.x) + h.y * 6.) - .05 * sin(v.x * 17.); float w = .0034, e = max(see / 5.5, .002); float s = smoothstep(w + e, w - e, abs(bow) * .85) * smoothstep(.36, .30, abs(v.x)) * min(1., w / e) * lay * 1.2; g = max(g, s); }
        float fine = lay * (.50 + .9 * noise(p.xy * 30.) * min(1., .05 / see)); base = mix(vec3(.010, .011, .012) * (.6 + grain), vec3(.30, .28, .255), clamp(fine * .55, 0., 1.)); base = mix(base, vec3(.62, .58, .52), g * clamp(lay * 1.3, 0., .85));
        n = normalize(vec3((vec2(fbm(p.xy * 3.), fbm(p.xy * 3. + 30.)) - .47) * .16 + tilt * .8 + vec2(0., (grain - .47) * .10), 1.)); f0 = vec3(.045) * (1. - clamp(lay * 1.1, 0., .95)); rough = .24 + .3 * lay;
      }
      // One lamp: a slit of light, somewhere on it.
      vec3 s = lamp + lampU * (rnd.x * 2. - 1.) + lampV * (rnd.y * 2. - 1.), l = s - p; float far = length(l); l /= far; float nl = dot(n, l), lit = 0.; vec3 q = p + (key ? slope(p, .01) : vec3(0, 0, 1)) * .012; float go = .02; for (int i = 0; i < 64; i++) { float e = world(q + l * go); if (e < .0015) break; go += max(e, .006); if (go > 60. || q.z + l.z * go > T + .3) { lit = 1.; break; } }
      float fall = dot(lamp, lamp) / (far * far) * exp(-pow(length(p.xy - pool.xy) / pool.z, 2.) * .8); vec3 light = vec3(1., .74, .45) * power * fall * lit; vec3 col = base * max(nl, 0.) * light;
      // What the metal shows of it: the nearest point of the slit to the mirror's ray.
      vec3 r = reflect(rd, n), c = lamp - p; vec3 nn = normalize(cross(lampU, lampV)); float hitT = dot(c, nn) / dot(r, nn); vec3 onto = hitT > 0. ? r * hitT - c : r * length(c) - c; vec3 best = c + lampU * clamp(dot(onto, lampU) / dot(lampU, lampU), -1., 1.) + lampV * clamp(dot(onto, lampV) / dot(lampV, lampV), -1., 1.); vec3 b = normalize(best), h = normalize(b - rd); float nh = max(dot(n, h), 0.), al = rough * rough, dd = nh * nh * (al * al - 1.) + 1., nb = max(dot(n, b), 0.), nv = max(dot(n, -rd), .02);
      float D = al * al / (3.1416 * dd * dd), k = al * .5, V = .25 / ((nb * (1. - k) + k) * (nv * (1. - k) + k)); vec3 F = f0 + (1. - f0) * pow(1. - max(dot(b, h), 0.), 5.) * (key ? .5 : .35 * (1. - rough)); col += F * D * V * nb * light * .62;
      // The dark is not quite empty.
      float sky = .5 + .5 * n.z; col += (key ? f0 * (.010 + .022 * pow(max(r.y, 0.), 3.)) : base * .035) * vec3(.62, .80, 1.) * sky * min(power, 2.) * .55; return col;
    }
    void main() {
      vec2 px = at * vec2(1920, 804), c = (px - vec2(960, 402)) / 960.; c.y = -c.y; vec3 sum = vec3(0.); const int N = 20; float spin = hash(px + seed * 3.7) * 6.283; vec2 jitter = hash2(px * 1.3 + seed * 5.1);
      for (int i = 0; i < N; i++) { float k = (float(i) + .5) / float(N), a = float(i) * 2.39996 + spin; vec2 lens = vec2(cos(a), sin(a)) * sqrt(k) * open; vec2 aa = (hash2(px + float(i) * 7.3 + seed) - .5) / 960.; vec3 d = ahead * long_ + side * (c.x + aa.x) + up * (c.y + aa.y); vec3 to = eye + d * (focus / long_), from = eye + side * lens.x + up * lens.y; vec2 rnd = fract(jitter + vec2(float(i) * .754878, float(i) * .56984)); vec3 got = shade(from, normalize(to - from), rnd); sum += min(got, vec3(3.)); }
      vec3 col = sum / float(N); float r = length(c * vec2(.8, 1.)); col *= 1. - .35 * smoothstep(.4, 1.05, r); col *= fade * 1.25; col = col * (1. + col * .10) / (1. + col * .62); col = pow(max(col, 0.), vec3(1. / 2.2)); col = mix(col, col * col * (3. - 2. * col), .30);
      float g = hash(px + seed * 1.9) + hash(px * .7 + seed * 2.3) - 1.; col += g * (.010 + .035 * col * (1. - col)); colour = vec4(col, 1);
    }`);

const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], minus = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
stage.draw((time) => {
  const f = Math.round(time * 24), t = f / 24 + 1e-4, shot = SHOTS.find((s) => t >= s.from && t < s.to), view = document.getElementById("view"); type.clearRect(0, 0, 1920, 804);
  view.style.visibility = shot ? "visible" : "hidden"; if (!shot) return;
  const p = (t - shot.from) / (shot.to - shot.from), e = shot.eased ? soft(p) : p, eye = between(shot.eye, e), at = between(shot.at, e), ahead = norm(minus(at, eye)), side = norm(cross(ahead, shot.up ?? [0, 1, 0])), up = cross(side, ahead), lamp = between(shot.lamp, shot.eased ? mix(p, soft(p), .5) : p);
  // The slit is a door that stands ajar: tall, narrow, always square to what it lights.
  const ajar = (shot.closes ? 1 - soft((t - shot.closes) / 1.6) : 1) * (shot.opens ? soft((t - shot.opens) / 2.2) : 1), square = norm(cross(lamp, [0, 0, 1]));
  picture({ pool: between(shot.pool, e), ink: INK, bend: BEND, box: BOX, run: RUN, notch: NOTCH, glyphs, eye, side, up, ahead, lamp, lampU: [0, 0, shot.tall ?? 8], lampV: square.map((x) => x * mix(.3, 5, ajar)), focus: dot(minus(shot.sharp, eye), ahead), open: shot.open, long_: shot.long, power: shot.power * ajar, gone: shot.gone ?? 0, seed: f % 977, fade: soft((t - shot.from) / (shot === SHOTS[0] ? 2.4 : .25)) });
  for (const [who, did, from, to, x, y] of CAST) { if (t < from || t > to) continue; const a = soft((t - from) / 1.1) * soft((to - t) / .7), track = 5.6 + .10 * (t - from); stage.says(`${who} ${did}`, () => { write(who, x, y, 29, track, 3.1, `rgba(255,226,186,${.95 * a})`); write(did, x, y + 56, 19, track + .6, 2.1, `rgba(255,226,186,${.72 * a})`); }); }
});

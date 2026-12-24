const FPS = stage.fps, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => (x = clamp(x), x * x * x * (x * (6 * x - 15) + 10)), run = (t, a, b) => ease((t - a) / (b - a));

// WHEN: the cuts and the lamps, in seconds.
const NEAR = 2.4, BACK = 4.4, HUSH = 6.35, LAMPS = 7.8, GREEN = 9.4, BLUE = 10.6, SAYS = 13.5, RED = 16, CAN = 17.8, DARK = 19.2, DOWN = 22.1, HEARD = 23, READS = 25;

// SAID: each line is a place, a type, and its words, each with the moment it is said.
const DAD = "900 100px 'Gill Sans'", GRAN = "700 100px Baskerville", MUM = "italic 900 100px 'Avenir Next Condensed'", PRINT = "700 100px 'Helvetica Neue'", PLAIN = "500 100px 'Helvetica Neue'";
const SAID = [
  { ink: 1, face: DAD, x: 92, y: 268, wide: 1736, words: [["Who", -1.875], ["wants", -1.625], ["more", -1.25]] },
  { ink: 1, face: DAD, x: 84, y: 478, wide: 1748, words: [["potatoes?", -1, .75]] },
  { ink: 1, face: DAD, x: 84, y: 692, wide: 1748, words: [["Potatoes?", 1.5, .75]] },
  { ink: 1, face: DAD, x: 84, y: 906, wide: 1748, words: [["Potatoes?", 4, .75]] },
  { ink: 2, face: GRAN, x: 104, y: 232, size: 121, words: [["At", -3], ["your", -2.75], ["age", -2.5], ["I", -2.125], ["couldn’t", -1.875], ["read.", -1.5]] },
  { ink: 2, face: GRAN, x: 104, y: 362, size: 121, words: [["Nobody", -.875], ["knew.", -.5], ["I", 0], ["held", .125], ["up", .375], ["the", .625]] },
  { ink: 2, face: GRAN, x: 104, y: 492, size: 121, words: [["paper", .75], ["every", 1.125], ["day", 1.5], ["and", 1.75], ["nodded.", 1.875]] },
  { ink: 2, face: GRAN, x: 104, y: 622, size: 121, words: [["Then", 2.875], ["my", 3.125], ["sister", 3.25], ["says,", 3.625]] },
  { ink: 2, face: GRAN, x: 104, y: 752, size: 121, words: [["Walter,", 4.125], ["it’s", 4.625], ["upside", 4.875], ["down.", 5.25]] },
  { ink: 2, face: GRAN, x: 104, y: 882, size: 121, words: [["Ha", 5.75, .12], ["ha", 5.9, .12], ["ha", 6.05, .12]] },
  { ink: 0, face: MUM, x: 112, y: 312, size: 162, words: [["The", -0.5], ["school", -0.375], ["wrote,", 0], ["it", 0.375], ["says", 0.5]] },
  { ink: 0, face: MUM, x: 330, y: 500, size: 162, words: [["she", 0.75], ["can——", 0.875], [" Elbows.", 1.75]] },
  { ink: 0, face: MUM, x: 112, y: 688, size: 162, words: [["It", 2.625], ["says", 2.75], ["that", 3], ["Mina", 3.125], ["can——", 3.5]] },
  { ink: 0, face: MUM, x: 250, y: 876, size: 162, words: [["Is", 4.5], ["something", 4.625], ["burning?", 5]] },
  // The heading, and who is who, each in his own ink.
  { ink: 4, face: PRINT, x: 98, y: 92, size: 38, words: [["Earful", -9]] },
  { ink: 4, face: PLAIN, x: 234, y: 92, size: 38, words: [["Transcript", -9], ["of", -9], ["Sunday", -9], ["dinner,", -9], ["18:42", -9]] },
  { ink: 2, face: PRINT, x: 1216, y: 92, size: 38, words: [["Grandad", -9]] },
  { ink: 0, face: PRINT, x: 1420, y: 92, size: 38, words: [["Mum", -9]] },
  { ink: 1, face: PRINT, x: 1556, y: 92, size: 38, words: [["Dad", -9]] },
  { ink: 3, face: PRINT, x: 1676, y: 92, size: 38, words: [["Mina,", -9], ["6", -9]] },
  { ink: 4, face: PRINT, x: 98, y: 1022, size: 58, words: [["Nobody", HUSH], ["heard", HUSH + .25], ["a", HUSH + .45], ["word.", HUSH + .55]] },
  // Below 1120 the same plate is printed in an ink that cannot be seen by day.
  { ink: 4, face: PRINT, x: 226, y: 1236, size: 150, words: [["Earful", HEARD], ["heard", HEARD + .3], ["her.", HEARD + .6]] },
  { ink: 4, face: PLAIN, x: 232, y: 1322, size: 54, words: [["It", HEARD + 1], ["writes", HEARD + 1.08], ["down", HEARD + 1.16], ["who", HEARD + 1.24], ["said", HEARD + 1.32], ["what", HEARD + 1.4]] },
  { ink: 4, face: PLAIN, x: 232, y: 1390, size: 54, words: [["when", HEARD + 1.48], ["everybody", HEARD + 1.56], ["talks", HEARD + 1.64], ["at", HEARD + 1.72], ["once.", HEARD + 1.8]] },
];
const ruler = new OffscreenCanvas(8, 8).getContext("2d");
for (const line of SAID) {
  ruler.font = line.face;
  const all = line.words.map(([w]) => w).join(" ");
  line.size ??= line.wide / ruler.measureText(all).width * 100;
  let before = "";
  line.words = line.words.map(([text, at, takes = .3]) => {
    const x = ruler.measureText(before).width * line.size / 100, wide = ruler.measureText(text).width * line.size / 100;
    before += text + " ";
    return { text, at, takes, x, wide };
  });
}

// HAND: a child's letters as ways of the pen; 1 is the height of a small letter, y goes up.
const arc = (x, y, rx, ry, from, to, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * Math.PI / 180; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
const HAND = {
  I: [.3, [[.1, 1.75], [.12, 0]]], c: [.95, arc(.5, .5, .42, .5, 45, 320)],
  a: [1.1, [...arc(.48, .5, .42, .5, 40, 400), [.9, 1.02], [.9, .3], [1.02, 0]]],
  n: [1.02, [[.1, 1], [.1, 0], [.1, .6], ...arc(.46, .6, .36, .4, 170, 0), [.84, 0]]],
  r: [.78, [[.1, 1], [.1, 0], [.1, .55], ...arc(.45, .55, .35, .45, 170, 50)]],
  e: [1, [[.1, .5], [.88, .54], ...arc(.49, .5, .4, .5, 10, 315)]],
  d: [1.1, [...arc(.48, .5, .42, .5, 40, 400), [.9, 1.85], [.9, .3], [1, 0]]],
  o: [1.05, arc(.5, .5, .42, .5, 80, 450, 18)],
  w: [1.25, [[.05, 1], [.32, 0], [.6, .85], [.9, 0], [1.15, 1.03]]],
  h: [1.02, [[.1, 1.8], [.1, 0], [.1, .6], ...arc(.46, .6, .36, .4, 170, 0), [.84, 0]]],
  t: [.72, [[.35, 1.55], [.35, .2], ...arc(.55, .2, .2, .2, 190, 300)], [[.05, 1.02], [.68, 1.06]]],
  s: [.85, [...arc(.42, .74, .32, .27, 40, 250), ...arc(.4, .24, .34, .26, 80, -160)]],
  m: [1.5, [[.1, 1], [.1, 0], [.1, .6], ...arc(.4, .62, .3, .38, 170, 0), [.7, 0], [.7, .6], ...arc(1, .62, .3, .38, 170, 0), [1.3, 0]]],
  p: [1.05, [[.1, 1], [.1, -.8], [.1, .6], ...arc(.5, .5, .4, .5, 165, -170)]],
  W: [1.7, [[.05, 1.75], [.42, 0], [.8, 1.3], [1.18, 0], [1.6, 1.78]]],
  ".": [.4, [[.12, .06], [.18, .02]]], "-": [.52, [[.02, .5], [.42, .52]]], " ": [.62],
};
const rough = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s) - .5; };
// Each word is written in the time it is said; `by` hangs it on its middle letter.
const WRITES = [
  { x: 236, y: 850, high: 100, lean: -.02, words: [["I", 3.75, .2], ["can", 4, .34], ["read", 4.375, .45], ["now.", 4.875, .45]] },
  { x: 236, y: 1586, high: 59, lean: .012, words: [["Who", READS, .3], ["wants", READS + .45, .36], ["more", READS + .95, .32], ["po-", READS + 1.4, .2], ["ta-", READS + 1.7, .2], ["toes.", READS + 2, .34]] },
];
const ways = [];
WRITES.forEach((line, l) => {
  let x = 0, seed = 7 + l * 50;
  for (const [word, at, takes] of line.words) {
    const parts = [];
    for (const letter of word) {
      const [wide, ...strokes] = HAND[letter], big = 1 + rough(seed++) * .16, up = rough(seed++) * .13, turn = rough(seed++) * .16;
      for (const s of strokes) parts.push(s.map(([a, b], i) => { const u = a * big + rough(seed + i * 3) * .025, v = b * big + up + rough(seed + i * 5) * .025; return [line.x + (x + u - v * turn) * line.high, line.y - (v + (x + u) * line.lean) * line.high]; }));
      x += (wide + .12) * big; seed += 9;
    }
    if (!word.endsWith("-")) x += HAND[" "][0];
    parts.forEach((q, i) => { for (let n = 0; n < 2; n++) q = parts[i] = q.length < 3 ? q : [q[0], ...q.slice(1).flatMap(([x, y], k) => [[q[k][0] * .75 + x * .25, q[k][1] * .75 + y * .25], [q[k][0] * .25 + x * .75, q[k][1] * .25 + y * .75]]), q.at(-1)]; });
    const far = parts.map((s) => s.slice(1).reduce((q, p, i) => q + Math.hypot(p[0] - s[i][0], p[1] - s[i][1]), 0));
    ways.push({ parts, far, all: far.reduce((a, b) => a + b), at, takes, nib: line.high * .19 });
  }
});

// The two plates, drawn for each frame as large as the camera needs them.
const W = 2560, H = 1440, pens = [0, 1].map(() => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c.getContext("2d", { alpha: false }); });
const SLIP = [[-2.2, 1.4, .0004], [1.6, -1, -.0004], [2.4, 1.6, .0003], [0, 0, 0], [0, 0, 0]];
function plates(t, box) {
  for (const g of pens) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "lighter"; g.lineCap = "round"; g.lineJoin = "round"; }
  const place = (g, ink) => { const s = W / box.w, [dx, dy, r] = SLIP[ink]; g.setTransform(s, s * r, -s * r, s, (dx - box.x) * s, (dy - box.y) * s); };
  // What can be read alone is told to `check`, which cannot see into a shader; the thicket is not meant to be read.
  const alone = ({ ink, y }) => y < 130 ? false : ink === 4 ? y > 1120 || t < LAMPS : ink === 1 ? t > GREEN + .5 && t < BLUE : ink === 2 ? t >= BLUE && t < RED : t >= RED && t < DARK;
  for (const line of SAID) if (alone(line) && t >= line.words[0].at) stage.says(line.words.filter((w) => t >= w.at).map((w) => w.text).join(" "), () => print(line)); else print(line);
  function print({ ink, face, x, y, size, words }) { for (const w of words) {
    const p = (t - w.at) / w.takes;
    if (p <= 0) continue;
    const tint = (rgb, how) => {
      const g = pens[how], full = `rgb(${rgb})`; place(g, ink); g.font = face.replace("100px", `${size}px`);
      if (p >= 1.3) g.fillStyle = full;
      else { const f = clamp(p, 0, 1.3), k = g.createLinearGradient(x + w.x, 0, x + w.x + w.wide, 0); k.addColorStop(clamp(f - .3), full); k.addColorStop(clamp(f), "#000"); g.fillStyle = k; }
      // A sentence broken off: two dashes that overlap, so they make a long one.
      const cut = w.text.endsWith("——"); g.fillText(cut ? w.text.slice(0, -1) : w.text, x + w.x, y);
      if (cut) { const one = g.measureText("—").width; g.fillText("—", x + w.x + w.wide - one * 1.35, y); }
    };
    if (ink < 3) tint([0, 1, 2].map((i) => i === ink ? 255 : 0), 0); else tint(ink === 3 ? [255, 0, 0] : [0, 255, 0], 1);
    const wet = Math.exp(-Math.max(0, t - w.at - w.takes) / .7);
    if (wet > .02 && ink < 3) tint([0, 0, Math.round(255 * wet)], 1);
  } }
  const g = pens[1]; place(g, 3);
  const hand = () => { for (const { parts, far, all, at, takes, nib } of ways) {
    let left = clamp((t - at) / takes) * all; const wet = Math.exp(-Math.max(0, t - at - takes) / .7);
    if (t > at) parts.forEach((s, k) => {
      if (left <= 0 && k) return;
      const way = new Path2D(); let go = left; left -= far[k];
      // A chisel tip: the same thin line several times, side by side along the slanted edge of the felt.
      for (let i = -3; i <= 3; i++) {
        const ox = i / 3 * nib * .36, oy = -i / 3 * nib * .30; let rest = go; way.moveTo(s[0][0] + ox, s[0][1] + oy);
        for (let n = 1; n < s.length && rest > 0; n++) { const d = Math.hypot(s[n][0] - s[n - 1][0], s[n][1] - s[n - 1][1]), q = Math.min(1, rest / d); way.lineTo(s[n - 1][0] + (s[n][0] - s[n - 1][0]) * q + ox, s[n - 1][1] + (s[n][1] - s[n - 1][1]) * q + oy); rest -= d; }
      }
      g.lineWidth = nib * .5; g.strokeStyle = `rgb(255 0 ${wet > .02 && t < 9 ? Math.round(255 * wet) : 0})`; g.stroke(way);
    });
  } };
  if (t > DARK + 1) stage.says("I can read now.", hand); else hand();
}

// SPECTRA, 31 bands of 10 nm from 390 to 690. What the eye makes of a band: Wyman, Sloan and
// Shirley's fit of the CIE 1931 curves (2013), turned to sRGB and balanced so that daylight on paper is white.
const bell = (x, m, a, b = a) => Math.exp(-.5 * ((x - m) / (x < m ? a : b)) ** 2), NM = Array.from({ length: 31 }, (_, i) => 390 + i * 10);
const eye = NM.map((l) => {
  const X = 1.056 * bell(l, 599.8, 37.9, 31) + .362 * bell(l, 442, 16, 26.7) - .065 * bell(l, 501.1, 20.4, 26.2), Y = .821 * bell(l, 568.8, 46.9, 40.5) + .286 * bell(l, 530.9, 16.3, 31.1), Z = 1.217 * bell(l, 437, 11.8, 36) + .681 * bell(l, 459, 26, 13.8);
  return [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z];
});
const DAYLIGHT = NM.map((l) => 1 / (1 + Math.exp((418 - l) / 9)));
const white = [0, 1, 2].map((c) => eye.reduce((s, v, i) => s + v[c] * DAYLIGHT[i], 0)), BAND = eye.map((v) => v.map((x, c) => x / white[c]));
// How much each ink swallows, band by band (density of a full layer): cyan, magenta, yellow, and the felt pen.
const dye = (l, m, a, b, d, p = 3) => d * .5 ** (Math.abs((l - m) / (l < m ? a : b)) ** p);
const INK = NM.map((l) => [dye(l, 640, 59, 90, 1.9), dye(l, 545, 56, 34, 2), dye(l, 440, 60, 65, 1.9), dye(l, 385, 60, 21, .55, 2.5) + dye(l, 440, 30, 26, .045)]);
// Three lamps, narrow as light diodes are, as strong as it takes for all three together to be white.
const seen = (s) => [0, 1, 2].map((c) => s.reduce((q, x, i) => q + x * BAND[i][c], 0));
const lamps = [[632, 9], [545, 10], [449, 9]].map(([m, w]) => NM.map((l) => bell(l, m, w))), [r, g, b] = lamps.map(seen);
const det = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - b[0] * (a[1] * c[2] - a[2] * c[1]) + c[0] * (a[1] * b[2] - a[2] * b[1]), one = [1, 1, 1], D = det(r, g, b);
const force = [det(one, g, b) / D, det(r, one, b) / D, det(r, g, one) / D], LAMP = NM.map((l, i) => [...lamps.map((s, k) => s[i] * force[k]), 9 * bell(l, 383, 14)]);
const glsl = (list, n) => list.map((v) => `vec${n}(${v.map((x) => x.toFixed(5))})`).join(",");

const film = document.getElementById("film"), gl = film.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
const paint = stage.shader(film, `
    uniform sampler2D ink, more;
    uniform vec4 box, eye, lamps[4]; uniform vec3 lens; uniform float day, open, frame;
    const vec3 BAND[31] = vec3[31](${glsl(BAND, 3)});
    const float DAY[31] = float[31](${DAYLIGHT.map((x) => x.toFixed(4)).join(",")});
    const vec4 INK[31] = vec4[31](${glsl(INK, 4)});
    const vec4 LAMP[31] = vec4[31](${glsl(LAMP, 4)});
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    mat2 turn(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
    float fibre(vec2 p) { float v = 0.; for (int i = 0; i < 5; i++) { p = turn(1.13) * p + 17.3; v += abs(noise(p * vec2(.035, .42)) - .5); } return v / 5.; }
    // The tooth of the paper: felt marks, fibres, fine grain. Heights in pixels of the sheet.
    float tooth(vec2 p) { return noise(p * .11) * .9 + noise(p * .31 + 7.) * .55 + fibre(p) * 1.6 + (lens.z > 1.6 ? noise(p * 1.3) * .28 + fibre(p * 3.1) * .5 : 0.); }
    vec2 sheet(vec2 at) { vec2 q = (at - .5) * vec2(1920, 1080); q = turn(eye.w) * q; float d = 1. + q.y * lens.x; return eye.xy + q / d / eye.z; }
    vec4 lay, also;
    void look(vec2 s, float far) {
      vec2 uv = (s - box.xy) / box.zw, px = 1. / box.zw; 
      if (far < .6) { lay = textureLod(ink, uv, 0.); also = textureLod(more, uv, 0.); return; }
      lay = also = vec4(0); float lod = log2(max(1., far * 2560. / box.z * .22));
      for (int i = 0; i < 40; i++) { float a = float(i) * 2.39996 + frame * .0, q = sqrt((float(i) + .5) / 40.) * far; vec2 o = vec2(cos(a), sin(a)) * q * px; lay += textureLod(ink, uv + o, lod); also += textureLod(more, uv + o, lod); }
      lay /= 40.; also /= 40.;
    }
    float pool(vec4 l, vec2 s, float soft) { float d = distance(s, l.xy); return l.w * smoothstep(l.z + soft, l.z - soft, d) * (1.08 - .3 * smoothstep(0., 1., d / l.z)); }
    float lint(vec2 s) {
      float v = 0.; for (int k = 0; k < 2; k++) { vec2 g = s / (k == 0 ? 170. : 290.) + float(k) * 9.7, i = floor(g), f = g - i - .5; float a = hash(i + 3.1), b = hash(i + 5.7), c = hash(i + 9.2);
        if (a > .2) continue; f = turn(b * 6.3) * (f - vec2(b, c) * .3 + .15); f.y += sin(f.x * (7. + 12. * c) + b * 6.) * (.012 + .07 * c);
        float w = 1.1 / (k == 0 ? 170. : 290.), l = .03 + .15 * b; v = max(v, smoothstep(w, w * .2, abs(f.y)) * smoothstep(l, l * .7, abs(f.x)) * (.25 + c)); }
      return v; }
    void main() {
      vec2 s = sheet(at); float far = lens.y * abs((at.y - .5) * 1080. - (lens.x == 0. ? 0. : 40.)) / eye.z, sharp = smoothstep(4., .0, far);
      look(s, far);
      // Paper, and where the ink has come: first the tips of its tooth, then the hollows.
      float e = max(.8, .9 / eye.z), h = tooth(s), hx = tooth(s + vec2(e, 0)), hy = tooth(s + vec2(0, e));
      vec2 slope = vec2(hx - h, hy - h) / e * sharp;
      float dry = clamp((h - .75) / 1.5, 0., 1.);
      vec4 c = vec4(lay.rgb, also.r), full = c;
      c = smoothstep(vec4(.02), vec4(.98), c * (1. + .9 * (1. - c) * (dry * 2. - 1.) * sharp));
      // An edge holds more ink, the middle is a little uneven, and a pit now and then stays white.
      vec2 uv = (s - box.xy) / box.zw; float r = 5.; vec4 near = vec4(0);
      for (int i = 0; i < 8; i++) { vec2 o = vec2(cos(float(i) * .7854), sin(float(i) * .7854)) * r / box.zw; near += vec4(textureLod(ink, uv + o, 1.).rgb, textureLod(more, uv + o, 1.).r); }
      near /= 8.; vec4 edge = clamp((full - near) * 2.2, 0., 1.) * sharp;
      vec4 cloud = vec4(noise(s * .021), noise(s * .017 + 40.), noise(s * .024 + 80.), noise(s * .03 + 9.)) - .5, fine = vec4(noise(s * .55 + 3.), noise(s * .55 + 31.), noise(s * .55 + 57.), noise(s * .3 + 77.)) - .5;
      vec4 deep = .92 + edge * .7 + cloud * .34 + fine * .34 * sharp - dry * .16;
      vec4 pit = vec4(noise(s * .47 + 100.), noise(s * .47 + 200.), noise(s * .47 + 300.), 0.); c.rgb *= 1. - smoothstep(.93, .98, pit.rgb) * .75 * sharp;
      float below = step(1120., s.y), black = also.g * (1. - below), unseen = also.g * below;
      float l0 = pool(lamps[0], s, 14.), l1 = pool(lamps[1], s, 14.), l2 = pool(lamps[2], s, 14.), l3 = pool(lamps[3], s, lamps[3].z * .75);
      vec3 sum = vec3(0); float eaten = 0., up = 0., ultra = 0., back = 0., of = 0.;
      for (int i = 0; i < 31; i++) {
        float light = day * DAY[i] + dot(LAMP[i], vec4(l0, l1, l2, l3)); 
        vec4 k = INK[i]; vec3 t = 1. - c.rgb * (1. - exp(-2.303 * k.rgb * deep.rgb));
        float felt = 1. - c.a * (1. - exp(-2.303 * k.a * deep.a)), all = t.r * t.g * t.b * (1. - black * .97) * felt;
        // Paper gives back nine tenths; a hundredth shines off the ink before it goes in.
        sum += BAND[i] * light * (all * .985 + .006);
        if (i < 3) eaten += light * (1. - felt); if (i < 3) ultra += light; if (i > 10 && i < 15) { back += t.r * t.g * t.b; of += 1.; }
      }
      // What the felt pen has eaten it gives back in green, up and down; the lower half comes back through the print.
      sum += vec3(.46, 1., .09) * eaten * .19 * (.68 + .32 * back / of) * (.9 + .5 * noise(s * vec2(.05, .4)) * sharp);
      float halo = 0.; for (int k = 4; k < 8; k++) halo += textureLod(more, uv, float(k)).r; sum += vec3(.30, 1., .14) * halo * (l3 * .03);
      sum += vec3(.50, .62, 1.) * ultra * unseen * .15 * (.8 + .4 * cloud.x + .3 * fine.y);
      sum += vec3(.35, .5, 1.) * lint(s) * ultra * .04;
      // One window, low on the left: the tooth of the paper, and a shine on what is still wet.
      float lit = 1. + dot(slope, vec2(.28, .21)) * (.5 + .5 * day); sum *= clamp(lit, .6, 1.3);
      float wet = also.b * sharp; vec2 n = slope * .8 + (vec2(noise(s * .06), noise(s * .06 + 50.)) - .5) * .9; sum += wet * day * (lens.z > 1.6 ? .30 : .05) * smoothstep(.12, .5, n.x + n.y * .6 + .12);
      vec2 v = at - .5; sum *= open * (1. - dot(v, v) * .28);
      // Colours no screen has are moved towards grey, and what is too bright washes out, as on film.
      float y = dot(sum, vec3(.2126, .7152, .0722)), low = min(sum.r, min(sum.g, sum.b)), want = y * .09;
      if (low < want) sum = y + (sum - y) * (y - want) / max(1e-5, y - low);
      // This film leans its purples to the stronger side: pinks run warm, violets blue.
      float plum = max(0., min(sum.r, sum.b) - sum.g), side = smoothstep(-.35, .35, (sum.r - sum.b) / (sum.r + sum.b + 1e-4)); sum -= (1. - .75 * l3) * plum * vec3(.8 - 1.2 * side, -.25 * (1. - side), .74 * side);
      vec3 over = max(sum - .92, 0.); sum = min(sum, .92) + vec3(over.g * .30 + over.b * .10, over.r * .16 + over.b * .40, over.r * .10 + over.g * .10) * (1. - min(sum, .92)); 
      sum = sum * .982 + .0035;
      vec3 o = mix(12.92 * sum, 1.055 * pow(max(sum, 0.), vec3(1. / 2.4)) - .055, step(.0031308, sum));
      float grain = hash(floor(at * vec2(1920, 1080) / 1.4) + fract(frame * .618) * 971.) + hash(floor(at * vec2(1920, 1080)) + fract(frame * .381) * 577.) - 1.;
      o += grain * .02 * (.5 + o.g * (1. - o.g) * 3.);
      colour = vec4(clamp(o, 0., 1.), 1);
    }`);

// The camera: where it looks on the sheet, how near, turned how much; how far it leans, how thin its focus.
function camera(t) {
  const drift = (a, b) => (t - a) / (b - a);
  if (t < NEAR) return { x: 960, y: 540, zoom: 1 + .012 * t };
  if (t < BACK) return { x: 700 + 90 * drift(NEAR, BACK), y: 552, zoom: 2.4, turn: -.1, lean: .00062, thin: .05 };
  if (t < BLUE) return { x: 960, y: 540, zoom: 1 };
  if (t < SAYS) return { x: 960, y: 540, zoom: 1 + .01 * drift(BLUE, SAYS) };
  if (t < RED) return { x: 806 + 14 * drift(SAYS, RED), y: 824, zoom: 1.26 };
  if (t < CAN) return { x: 960, y: 540, zoom: 1 };
  const p = run(t, DOWN, DOWN + 1.3), q = clamp(drift(CAN, DOWN));
  return { x: 880 + 80 * p, y: 742 + 372 * p, zoom: (1.2 + .05 * q) * (1 - p) + p };
}
function lights(t) {
  const all = 2400, off = [0, 0, 1, 0];
  const day = t < LAMPS ? 1 : 0;
  if (t < GREEN + .5) {
    const p = run(t, LAMPS + .15, LAMPS + 1.35), g = run(t, GREEN, GREEN + .5), out = 1 - run(t, GREEN, GREEN + .3), R = 2400 + (540 - 2400) * run(t, LAMPS, LAMPS + .75);
    const on = t < LAMPS ? 0 : 1;
    return { day, lamps: [[960 - 590 * p, 540 - 30 * p, R, on * out], [960, 540 + 30 * p, R + (all - R) * g, on], [960 + 590 * p, 540 - 30 * p, R, on * out * (1 + 1.6 * p ** 4)], off], open: 1 - .38 * g };
  }
  if (t < BLUE) return { day: 0, lamps: [off, [960, 540, all, 1], off, off], open: .62 };
  if (t < RED) return { day: 0, lamps: [off, off, [960, 540, all, 1], off], open: 5.2 };
  const dark = run(t, DARK, DARK + 1), cx = camera(t);
  return { day: 0, lamps: [[960, 540, all, 1 - dark], off, off, [cx.x, cx.y, 1300, dark]], open: 1.3 - .3 * dark };
}

stage.draw((t) => {
  const cam = { turn: 0, lean: 0, thin: 0, ...camera(t) }, light = lights(t);
  const span = cam.lean ? 1.75 : 1.02, box = { w: 1920 / cam.zoom * span }; box.h = box.w * 9 / 16; box.x = cam.x - box.w / 2; box.y = cam.y - box.h / 2 - (cam.lean ? .1 * box.h : 0);
  plates(t, box);
  paint({ ink: pens[0].canvas, more: pens[1].canvas, box: [box.x, box.y, box.w, box.h], eye: [cam.x, cam.y, cam.zoom, cam.turn], lens: [cam.lean, cam.thin, cam.zoom], day: light.day, lamps: light.lamps, open: light.open, frame: Math.floor(t * FPS + .01) });
  gl.finish();
  const px = new Uint8Array(4); gl.readPixels(960, 540, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  if (gl.isContextLost() || px[0] + px[1] + px[2] === 0) throw new Error("the graphics card gave a black frame");
});

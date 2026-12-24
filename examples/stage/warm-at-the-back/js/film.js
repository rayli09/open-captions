// ---------------------------------------------------------------- what is said, and when

const SAYS = [
  { from: 0, to: 3.0, big: "Moneymaker", small: "A server for AI." },
  { from: 3.6, to: 6.2, big: "One trillion", then: "parameters." },
  { from: 6.6, to: 8.8, big: "Twelve kilowatts", then: "in." },
  { from: 12.5, to: 14.8, big: "Twelve kilowatts", then: "out." },
  { from: 15.2, to: 17.6, big: "Twenty-three", then: "tomatoes." },
  { from: 19.6, to: 21.4, big: "Four in beta." },
  { from: 22.8, to: 99, big: "Moneymaker", small: "Named after the tomato." },
];
const DAWN = [8.6, 14.2], WAKE = 3.5, HIDDEN = 7;   // until then nothing is said to stand behind it; at that moment it hides all three plants

// The walk: where the eye stands (angle round the machine in degrees, distance, height), what it looks at,
// how much it sees (degrees from top to bottom), how far it is sharp, how wide the lens is open.
const WALK = [
  [0, -17, 2.35, .30, [-.40, 1.10, .3], 42, 1.75, .004],
  [3.4, -11, 2.75, .42, [-.46, 1.08, .2], 40, 2.2, .004],
  [8, 4, 3.5, .84, [-.50, 1.02, 0], 35.5, 3.0, .004],
  [10.4, 46, 3.1, 1.04, [-.10, 1.05, -.2], 38, 2.7, .005],
  [12.8, 98, 2.75, 1.10, [0, 1.08, -.55], 40.5, 2.6, .005],
  [15, 109, 2.66, 1.10, [0, 1.06, -.64], 40.5, 2.4, .005],
  [17.2, 116, 2.58, 1.12, [0, 1.08, -.74], 40, 2.2, .005],
  [19.3, 150, 1.98, 1.27, [-.02, 1.25, -.82], 24.5, 1.0, .0055],
  [21, 152, 1.92, 1.22, [-.02, 1.21, -.83], 24.2, .95, .0055],
  [23, 154, 1.86, .94, [-.02, .885, -.84], 24, .88, .0055],
  [26, 155, 1.83, .915, [-.02, .868, -.84], 24, .86, .0055],
];

// ---------------------------------------------------------------- small tools

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * p) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => p * p * (3 - 2 * p);
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const dice = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x ^= x + Math.imul(x ^ x >>> 7, 61 | x); return ((x ^ x >>> 14) >>> 0) / 4294967296; };
// A line through points in time that never stops and has no corner.
const glide = (t, list) => {
  let i = list.findLastIndex((k) => t >= k[0]); i = clamp(i, 0, list.length - 2); const at = (n) => list[clamp(n, 0, list.length - 1)];
  const [a, b] = [at(i), at(i + 1)], h = b[0] - a[0], p = clamp((t - a[0]) / h), p2 = p * p, p3 = p2 * p;
  const flat = (k) => k.slice(1).flat(), A = flat(a), B = flat(b), Z = flat(at(i - 1)), C = flat(at(i + 2)), z = at(i - 1)[0], c = at(i + 2)[0];
  return A.map((v, n) => { const m0 = (B[n] - Z[n]) / (b[0] - z) * h, m1 = (C[n] - v) / (c - a[0]) * h; return v * (2 * p3 - 3 * p2 + 1) + m0 * (p3 - 2 * p2 + p) + B[n] * (3 * p2 - 2 * p3) + m1 * (p3 - p2); });
};

// ---------------------------------------------------------------- pictures: a leaflet, the snow outside, two names

const board = (w, h, fill = "#000") => { const c = new OffscreenCanvas(w, h), g = c.getContext("2d"); g.fillStyle = fill; g.fillRect(0, 0, w, h); return [c, g]; };

// Four leaflets and a sepal in a row. Red: how pale. Green: how high (veins lie low, the leaf bulges between them). Blue: the outline.
const TILE = 512, [leaves, lf] = board(TILE * 5, TILE);
for (let n = 0; n < 5; n++) {
  const any = dice(n * 77 + 5), sepal = n === 4, half = (x) => sepal ? .16 * Math.sin(Math.PI * Math.min(1, x * .82 + .18) ** 1.0) * (1 - x * .35) : .40 * Math.pow(Math.sin(Math.PI * Math.pow(x, .72)), .85) * (1 - .25 * x);
  const side = (s) => { // lobes that point forward, each with teeth of its own
    const list = [], lobes = 4 + Math.floor(any() * 2), off = any() * .5;
    for (let i = 0; i <= 160; i++) { const x = i / 160; let y = half(x); if (!sepal) { const u = x * lobes + off, f = u % 1, v = x * lobes * 3.1 + off * 2, e = v % 1; y *= .62 + .42 * Math.pow(f, .55) * (1 - Math.pow(f, 7)) + .1 * Math.pow(e, .7) * (1 - Math.pow(e, 8)); } list.push([x, y * s]); }
    return list;
  };
  const up = side(-1), down = side(1), X = (x) => (n + .03 + x * .94) * TILE, Y = (y) => (y + .5) * TILE;
  lf.save(); lf.beginPath(); lf.rect(n * TILE, 0, TILE, TILE); lf.clip();
  const outline = () => { lf.beginPath(); lf.moveTo(X(0), Y(0)); for (const [x, y] of up) lf.lineTo(X(x), Y(y)); for (const [x, y] of down.toReversed()) lf.lineTo(X(x), Y(y)); lf.closePath(); };
  outline(); lf.fillStyle = "rgb(120,150,255)"; lf.fill(); lf.save(); outline(); lf.clip(); lf.globalCompositeOperation = "lighter";
  for (let i = 0; i < 900; i++) { const v = any() * 16; lf.fillStyle = `rgb(${v},${v * .5},0)`; lf.beginPath(); lf.arc(X(any()), Y(any() - .5), 2 + any() * 16, 0, 7); lf.fill(); }
  // Between the veins the leaf puffs up; the veins themselves are pale and sunk.
  lf.globalCompositeOperation = "source-over"; const veins = [];
  if (!sepal) for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const x = .04 + i * .1 + (s > 0 ? .035 : 0); veins.push([x, 0, x + .1, s * half(x + .1) * .55, x + .17, s * half(Math.min(1, x + .12)) * 1.05, 5 - i * .35]); }
  const run = (wide, colour) => { lf.strokeStyle = colour; lf.lineCap = "round"; lf.lineWidth = wide * 2.2; lf.beginPath(); lf.moveTo(X(0), Y(0)); lf.lineTo(X(.96), Y(0)); lf.stroke(); for (const [a, b, c, d, e, f, w] of veins) { lf.lineWidth = w * wide / 5; lf.beginPath(); lf.moveTo(X(a), Y(b)); lf.quadraticCurveTo(X(c), Y(d), X(e), Y(f)); lf.stroke(); } };
  lf.filter = "blur(9px)"; run(15, "rgb(96,60,255)"); lf.filter = "blur(2px)"; run(6, "rgb(130,30,255)"); lf.filter = "blur(.7px)"; run(2.6, "rgb(205,60,255)");
  if (!sepal) { lf.lineWidth = 1.1; lf.strokeStyle = "rgba(165,60,255,.6)"; for (const [a, b, c, d, e, f] of veins) for (let k = 1; k < 6; k++) { const p = k / 6, x = (1 - p) ** 2 * a + 2 * p * (1 - p) * c + p * p * e, y = 2 * p * (1 - p) * d + p * p * f; for (const s of [-1, 1]) { lf.beginPath(); lf.moveTo(X(x), Y(y)); lf.lineTo(X(x + .03 + any() * .03), Y(y + s * (.02 + any() * .03))); lf.stroke(); } } }
  lf.filter = "none"; lf.restore(); lf.restore();
}

// The garden, all the way round, a quarter of an hour before sunrise. The middle of the picture is what stands behind the plants.
const [garden, gd] = board(3072, 768); {
  const any = dice(41), W = 3072, H = 768, flat = 470; // the horizon
  let g = gd.createLinearGradient(0, 0, 0, flat); g.addColorStop(0, "#7f9cc4"); g.addColorStop(.55, "#a9bdd8"); g.addColorStop(.86, "#cfd6e2"); g.addColorStop(1, "#dcdbe0"); gd.fillStyle = g; gd.fillRect(0, 0, W, flat);
  gd.filter = "blur(2px)"; for (const [y, tall, c] of [[flat - 6, 74, "#8fa3c0"], [flat + 6, 46, "#6f86a8"]]) { gd.fillStyle = c; gd.beginPath(); gd.moveTo(0, H); for (let x = 0; x <= W; x += 6) gd.lineTo(x, y - tall * (.5 + .3 * Math.sin(x / W * Math.PI * 4 + tall) + .2 * Math.sin(x / W * Math.PI * 10 + 1)) - any() * 7); gd.lineTo(W, H); gd.fill(); } gd.filter = "none";
  g = gd.createLinearGradient(0, flat, 0, H); g.addColorStop(0, "#c3cfe2"); g.addColorStop(.3, "#b4c5de"); g.addColorStop(1, "#8ea9cf"); gd.fillStyle = g; gd.beginPath(); gd.moveTo(0, H); for (let x = 0; x <= W; x += 8) gd.lineTo(x, flat + 6 + 7 * Math.sin(x / W * Math.PI * 6) + 4 * Math.sin(x / W * Math.PI * 14 + 2)); gd.lineTo(W, H); gd.fill();
  for (let i = 0; i < 160; i++) { const y = flat + 25 + any() ** 1.5 * 260, w = 40 + any() * 260; gd.fillStyle = `rgba(${any() > .5 ? "214,226,243" : "120,150,196"},.18)`; gd.beginPath(); gd.ellipse(any() * W, y, w, 4 + w * .05, 0, 0, 7); gd.fill(); }
  const fir = (x, foot, tall) => {
    const wide = tall * (.19 + any() * .07), rows = 13 + Math.floor(any() * 5); gd.fillStyle = "#1c2836"; gd.fillRect(x - tall * .012, foot - tall * .1, tall * .024, tall * .1);
    for (let r = rows; r >= 0; r--) { const p = (r + .6) / (rows + 1), y = foot - tall * (1 - p) + tall * .02, w = wide * p ** .9 * (.82 + any() * .3), d = tall * .1;
      for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const a = (k + any() * .6) / 7, ex = x + s * w * (.25 + .75 * a), ey = y - d * .1 + d * .75 * (1 - a * .3) * (.75 + any() * .4); gd.fillStyle = ["#1b2835", "#223243", "#2a3c50"][Math.floor(any() * 3)]; gd.beginPath(); gd.moveTo(x, y - d * .75); gd.lineTo(ex, ey); gd.lineTo(ex - s * w * .24, ey + d * .16); gd.lineTo(x, y + d * .35); gd.fill();
        if (any() > .3) { gd.fillStyle = any() > .35 ? "#c9d8ec" : "#93abcd"; gd.beginPath(); gd.moveTo(x + s * w * .12, y - d * .5); gd.lineTo(ex, ey - 1); gd.lineTo(ex - s * w * .13, ey - d * .03); gd.lineTo(x + s * w * .1, y - d * .22); gd.fill(); } } }
  };
  for (let i = 0; i < 70; i++) fir(any() * W, flat + 8 + any() * 8, 40 + any() * 46);
  for (const [x, f, h] of [[1180, 520, 330], [1330, 500, 210], [1420, 506, 250], [1560, 530, 400], [1650, 520, 300], [1715, 540, 440], [1800, 530, 400], [1900, 540, 430], [2050, 505, 220], [2200, 520, 320], [900, 520, 340], [700, 505, 230], [480, 530, 380], [250, 510, 260], [2420, 515, 300], [2650, 530, 370], [2880, 508, 240]]) fir(x, f, h);
  gd.strokeStyle = "#2b3745"; for (let x = 20; x < W; x += 96) { gd.lineWidth = 7; gd.beginPath(); gd.moveTo(x, 590); gd.lineTo(x + 2, 532); gd.stroke(); gd.fillStyle = "#dbe6f4"; gd.fillRect(x - 4, 526, 12, 8); } gd.lineWidth = 2; for (const y of [545, 562]) { gd.beginPath(); for (let x = 20; x < W; x += 96) { gd.moveTo(x, y); gd.quadraticCurveTo(x + 48, y + 5, x + 96, y); } gd.stroke(); }
}

const [plate, pl] = board(1024, 128); pl.fillStyle = "#fff"; pl.font = "500 96px Futura"; pl.textBaseline = "alphabetic"; pl.letterSpacing = "6px"; pl.fillText("Moneymaker", 8, 92);
const [tag, tg] = board(1024, 256, "#ecebe4"); {
  const any = dice(9); tg.filter = "blur(18px)"; for (let i = 0; i < 26; i++) { tg.fillStyle = `rgba(120,110,86,${.03 + any() * .07})`; tg.beginPath(); tg.ellipse(any() * 1024, any() * 256, 20 + any() * 120, 10 + any() * 40, 0, 0, 7); tg.fill(); } tg.filter = "blur(.8px)";
  tg.fillStyle = "#3d3f47"; tg.font = '700 148px "Bradley Hand"'; tg.save(); tg.rotate(-.03); tg.fillText("Moneymaker", 118, 182); tg.restore(); tg.filter = "none";
  tg.fillStyle = "#15161a"; tg.beginPath(); tg.arc(62, 128, 24, 0, 7); tg.fill();
  // Graphite does not cover: the tooth of the plastic shows through.
  for (let i = 0; i < 9000; i++) { tg.fillStyle = `rgba(236,235,228,${any() * .55})`; tg.fillRect(140 + any() * 860, 30 + any() * 210, 1.5, 1.5); }
}
const canvas = document.querySelector("#film");
// One picture is a lot of work, and a card that is busy for too long without a pause is taken away. So it is drawn in strips.
const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false }), whole = gl.drawArrays.bind(gl), STRIPS = 40;
gl.drawArrays = (...what) => { gl.enable(gl.SCISSOR_TEST); for (let i = 0; i < STRIPS; i++) { gl.scissor(0, i * 1080 / STRIPS, 1920, 1080 / STRIPS); whole(...what); gl.finish(); } gl.disable(gl.SCISSOR_TEST); };
const film = stage.rays(canvas, `
    uniform sampler2D plants, leaves, garden, plate, tag, words;
    uniform int nodes; uniform float time, dawn, wake, warm, edge, seed, tan2, focus, lens, iris, tall;
    uniform vec3 eye, eye2, right, up, ahead, glint; uniform vec4 lamps, bloom[3]; uniform vec3 shade[3];
    const float PI = 3.14159265;
    ${STUFF}
    float rnd() { return chance(); }

    // The machine: 66 cm wide, 1.92 m tall, 1 m deep, on four feet. Its front looks at +z, its warm back at -z.
    const vec3 M = vec3(0, 1.0, 0), H = vec3(.33, .92, .5);
    const float LX = .285, LY0 = .17, LY1 = 1.83, LW = .005;     // two thin lamps down the edges of the back
    const vec3 AMBER = vec3(1., .50, .17), COLD = vec3(.62, .80, 1.);
    // The house: walls of glass, a ridge along z.
    const float XL = -2.0, XR = 3.6, ZB = -3.3, ZF = 4.3, EAVE = 2.3, SLOPE = .5;

    struct Hit { float far; vec3 n; int is; vec4 q; };
    // 1 floor, 2 bar, 3 glass, 4 machine, 5 pot, 6 label, 7 leaf, 8 tomato, 9 stem, 10 roof glass, 11 sepal, 12 string, 13 earth

    float px;           // how large a pixel is at a distance of one metre
    vec4 row(int i) { return texelFetch(plants, ivec2(i & 1023, i >> 10), 0); }

    void leaf(vec3 o, vec3 d, int at, inout Hit hit) {
      vec4 a = row(at), b = row(at + 1), c = row(at + 2), e = row(at + 3), f = row(at + 4); vec3 w = o - a.xyz;
      vec3 p = vec3(dot(w, b.xyz), dot(w, c.xyz), dot(w, e.xyz)), v = vec3(dot(d, b.xyz), dot(d, c.xyz), dot(d, e.xyz));
      // A sheet bent like a bowl or a saddle, y = k x2 + m z2: two roots, no steps.
      float k = c.w, m = f.x, A = k * v.x * v.x + m * v.z * v.z, B = 2. * (k * p.x * v.x + m * p.z * v.z) - v.y, C = k * p.x * p.x + m * p.z * p.z - p.y; float t0, t1;
      if (abs(A) < 1e-5) t0 = t1 = -C / B; else { float D = B * B - 4. * A * C; if (D < 0.) return; D = sqrt(D); float q = -.5 * (B + (B < 0. ? -D : D)); t0 = q / A; t1 = C / q; if (t0 > t1) { float s = t0; t0 = t1; t1 = s; } }
      for (int i = 0; i < 2; i++) { float t = i == 0 ? t0 : t1; if (t < 1e-4 || t > hit.far) continue; vec3 s = p + v * t; vec2 uv = vec2(s.x / b.w, s.z / e.w + .5); if (uv != clamp(uv, 0., 1.)) continue;
        int kind = int(a.w); vec3 pic = vec3(1);
        if (kind != 6) { uv.x = (f.y + clamp(uv.x, .004, .996)) / 5.; pic = textureLod(leaves, uv, clamp(log2(t * px / b.w * 512.), 0., 4.)).rgb; if (pic.b < .5) continue; }
        vec3 n = normalize(vec3(-2. * k * s.x, 1, -2. * m * s.z)); float face = dot(n, v) > 0. ? -1. : 1.;
        if (kind != 6) { float E = 1. / 512.; vec2 g = vec2(textureLod(leaves, uv + vec2(E / 5., 0), 1.).g - textureLod(leaves, uv - vec2(E / 5., 0), 1.).g, textureLod(leaves, uv + vec2(0, E), 1.).g - textureLod(leaves, uv - vec2(0, E), 1.).g); n = normalize(n - vec3(g.x, 0, g.y) * 5.); if (kind == 7) { float side = uv.y - .5; n = normalize(n + vec3(.10 * sin(s.x * 90. + f.z * 30.), 0, clamp(side * 40., -1., 1.) * .30 + .16 * sin(s.x * 70. + f.z * 50. + (side > 0. ? 2. : 0.)) * smoothstep(.05, .3, abs(side)))); } else n = normalize(n - vec3(0, 0, clamp((uv.y - .5) * 60., -1., 1.) * .35)); }
        n *= face; hit = Hit(t, n.x * b.xyz + n.y * c.xyz + n.z * e.xyz, kind, vec4(uv, f.z, face)); return; }
    }
    // A tomato in its own frame, stalk up, one unit wide: broad shoulders, shallow ribs that fade towards the tip, a hollow
    // where the stalk goes in, a little flat at the tip. f: ribs' depth, hollow's depth, how many ribs, how flat.
    float tomato(vec3 p, vec4 f, float s) {
      float r = length(p.xz), az = atan(p.z, p.x), w = 1. + .024 * cos(az * 2. + s * 31.) + f.x * (.62 * cos(az * f.z + s * 20.) + .38 * cos(az * (f.z - 2.) + s * 9.)) * mix(.22, 1., smoothstep(-.5, .8, p.y)) * smoothstep(.05, .45, r);
      float y = p.y / f.w + (p.y > 0. ? f.y * exp(-r * r * 13.) : -.05 * exp(-r * r * 9.)); return pow(pow(r / w, 2.25) + pow(abs(y), 2.25), 1. / 2.25) - 1.;
    }
    void fruit(vec3 o, vec3 d, int at, inout Hit hit) {
      vec4 a = row(at), b = row(at + 1); vec3 w = (o - a.xyz) / b.w; float B = dot(w, d), D = B * B - dot(w, w) + 1.17; if (D < 0.) return; D = sqrt(D); float t = max(-B - D, 0.), end = -B + D; if (end < 0. || t * b.w > hit.far) return;
      vec4 c = row(at + 2), f = row(at + 3); vec3 e1 = normalize(cross(b.xyz, vec3(.31, .2, .93))), e2 = cross(b.xyz, e1), p = vec3(dot(w, e1), dot(w, b.xyz), dot(w, e2)), v = vec3(dot(d, e1), dot(d, b.xyz), dot(d, e2)); float far_ = 1.;
      if (t == 0. && tomato(p, f, c.z) < 0.) return;   // light that is under the skin already
      for (int i = 0; i < 18; i++) { far_ = tomato(p + v * t, f, c.z); if (far_ < .0016 || t > end) break; t += far_ * .80; }
      if (far_ > .010 || t > end || t * b.w < 1e-4 || t * b.w > hit.far) return; vec3 q = p + v * t; const vec2 E = vec2(.006, 0);
      vec3 n = normalize(vec3(tomato(q + E.xyy, f, c.z) - tomato(q - E.xyy, f, c.z), tomato(q + E.yxy, f, c.z) - tomato(q - E.yxy, f, c.z), tomato(q + E.yyx, f, c.z) - tomato(q - E.yyx, f, c.z)));
      hit = Hit(t * b.w, n.x * e1 + n.y * b.xyz + n.z * e2, 8, vec4(q, float(at)));
    }
    void stalk(vec3 o, vec3 d, int at, inout Hit hit) {
      vec4 a = row(at), b = row(at + 1), c = row(at + 2); float fuzz = c.z, r = b.w;
      vec3 ba = b.xyz - a.xyz, oa = o - a.xyz; float bb = dot(ba, ba), bd = dot(ba, d), bo = dot(ba, oa), od = dot(oa, d), oo = dot(oa, oa);
      for (int i = fuzz > 0. ? 0 : 1; i < 2; i++) { float R = i == 0 ? r + fuzz : r; float A = bb - bd * bd, B = bb * od - bo * bd, C = bb * oo - bo * bo - R * R * bb, h = B * B - A * C; if (h < 0.) return;
        h = sqrt(h); float t = (-B - h) / A, y = bo + t * bd; if (y < 0. || y > bb) { if (i == 0) continue; vec3 q = y < 0. ? oa : o - b.xyz; float B2 = dot(d, q), C2 = dot(q, q) - R * R; h = B2 * B2 - C2; if (h < 0.) return; h = sqrt(h); t = -B2 - h; y = clamp(bo + t * bd, 0., bb); }
        if (i == 0) { // hairs: a coat of air with fine lines in it, seen where one looks along the skin
          float tm = t + h / A * .30; if (tm < 1e-4 || tm > hit.far) continue; vec3 q = oa + d * tm, ax = q - ba * clamp(dot(q, ba) / bb, 0., 1.); float off = length(ax); vec2 cell = vec2((dot(q, ba) / sqrt(bb) + (off - r) * .5) * 2400., atan(dot(ax, up), dot(ax, right)) * 5.); float flat_ = dot(ax, d) / off, tip = (off - r) / fuzz / (.45 + .55 * hash(floor(cell) + 7.)); if (off > r && tip < 1. && hash(floor(cell)) > .40 + .36 * tip + .60 * flat_ * flat_) { hit = Hit(tm, normalize(ax), 9, vec4(1.7, c.y, 0, 0)); return; } continue; }
        if (t < 1e-4 || t > hit.far) return; vec3 q = oa + d * t; hit = Hit(t, normalize(q - ba * y / bb), int(c.x), vec4(1, c.y, y / bb, 0)); }
    }
    bool within(vec3 o, vec3 m, vec3 a, vec3 b, float far) { vec3 p = (a - o) * m, q = (b - o) * m, lo = min(p, q), hi = max(p, q); float n = max(max(lo.x, lo.y), max(lo.z, 0.)), f = min(min(hi.x, hi.y), hi.z); return n <= f && n < far; }

    void cone(vec3 o, vec3 d, float y0, float r0, float y1, float r1, int is, inout Hit hit) {
      float g = (r1 - r0) / (y1 - y0), q = r0 + g * (o.y - y0), a = dot(d.xz, d.xz) - g * g * d.y * d.y, b = dot(o.xz, d.xz) - g * q * d.y, c = dot(o.xz, o.xz) - q * q, e = b * b - a * c; if (e < 0.) return; e = sqrt(e);
      for (int i = 0; i < 2; i++) { float f = (-b + (i == 0 ? -e : e)) / a; vec3 p = o + d * f; if (f < 1e-4 || f > hit.far || p.y < y0 || p.y > y1) continue; vec3 n = normalize(vec3(p.x, -g * length(p.xz), p.z)); hit = Hit(f, dot(n, d) > 0. ? -n : n, is, vec4(atan(p.z, p.x), p.y, 0, 0)); return; }
    }
    // How far a point of a wall lies from the nearest bar, below nought inside one. u runs along the wall, v up.
    float bars(vec2 w, int i) { bool roof = i > 3;
      float a = abs(fract(w.x / .62 + .5) - .5) * .62 - .013; if (roof) return min(a, abs(w.y - 1.1) - .012);
      return min(a, min(abs(w.y - 1.42) - .011, min(w.y - .34, i < 2 ? EAVE - .05 - w.y : abs(w.y - EAVE) - .03)));
    }
    Hit meet(vec3 o, vec3 d) {
      Hit hit = Hit(1e4, vec3(0), 0, vec4(0)); vec3 m = 1. / d;
      // The machine.
      { vec3 a = m * (o - M), k = abs(m) * H, lo = -a - k, hi = -a + k; float near = max(max(lo.x, lo.y), lo.z), back = min(min(hi.x, hi.y), hi.z);
        if (near < back && near > 1e-4) { vec3 n = -sign(d) * step(lo.yzx, lo.xyz) * step(lo.zxy, lo.xyz), p = o + d * near - M, e = H - abs(p) + abs(n) * 9., s = sign(p); float R = .007;
          // Folded sheet: every edge is round, so every edge finds a light.
          vec3 r = max(1. - e / R, 0.); n = normalize(n * (1. - .0) + s * r * r * 1.0); hit = Hit(near, n, 4, vec4(p, min(e.x, min(e.y, e.z)))); }
        for (int i = 0; i < 4; i++) { vec3 c = vec3(i < 2 ? -.26 : .26, 0, i % 2 == 0 ? -.42 : .42); cone(o - c, d, 0., .032, .085, .028, 12, hit); } }
      // The pots.
      if (nodes > 0 && within(o, m, vec3(-.45, 0, -2.3), vec3(.45, .34, -.82), hit.far)) for (int i = 0; i < 3; i++) { vec3 c = vec3(i == 1 ? -.10 : i == 0 ? .02 : .06, 0, -1.08 - .42 * float(i)); vec3 q = o - c; cone(q, d, 0., .125, .25, .155, 5, hit); cone(q, d, .25, .163, .275, .163, 5, hit); float f = (.255 - q.y) / d.y; vec3 p = q + d * f; if (f > 1e-4 && f < hit.far && dot(p.xz, p.xz) < .0256) hit = Hit(f, vec3(0, 1, 0), 13, vec4(0)); }
      // The plants: a tree of boxes that is read from top to bottom, each box knowing where to go on if it is missed.
      for (int i = 0; i < nodes;) { vec4 a = row(i * 2), b = row(i * 2 + 1); if (!within(o, m, a.xyz, b.xyz, hit.far)) { i = int(a.w); continue; } int at = int(b.w); if (at > 0) { int kind = int(row(at).w); if (kind == 8) fruit(o, d, at, hit); else if (kind == 9) stalk(o, d, at, hit); else leaf(o, d, at, hit); } i++; }
      if (hit.is > 0 && hit.far < 1.2) return hit;
      // The house. One is inside it, so the nearest plane is the one that is met.
      float f = -o.y / d.y; if (d.y < 0. && f < hit.far) hit = Hit(f, vec3(0, 1, 0), 1, vec4(0));
      for (int i = 0; i < 6; i++) {
        vec3 n = i == 0 ? vec3(1, 0, 0) : i == 1 ? vec3(-1, 0, 0) : i == 2 ? vec3(0, 0, 1) : i == 3 ? vec3(0, 0, -1) : normalize(vec3(i == 4 ? SLOPE : -SLOPE, -1, 0)); vec3 at0 = i == 0 ? vec3(XL, 0, 0) : i == 1 ? vec3(XR, 0, 0) : i == 2 ? vec3(0, 0, ZB) : i == 3 ? vec3(0, 0, ZF) : i == 4 ? vec3(XL, EAVE, 0) : vec3(XR, EAVE, 0);
        float c = dot(n, d); if (c > -1e-4) continue; float t = dot(n, at0 - o) / c; if (t < 0. || t > hit.far) continue; bool roof = i > 3; vec3 p = o + d * t, q = o + d * (t + .035 / c); 
        #define ON(P) (roof ? vec2(P.z, length(P.xy - at0.xy)) : vec2(i < 2 ? P.z : P.x, P.y))
        float b = bars(ON(q), i); if (b < 0.) hit = Hit(t + .035 / c, n, 2, vec4(ON(q), b, float(i))); else hit = Hit(t, n, roof ? 10 : 3, vec4(ON(p), bars(ON(p), i), float(i)));
      }
      return hit;
    }
    bool dark(vec3 o, vec3 d, float far) { Hit h = meet(o, d); return h.far < far - 2e-3; }

    // ---------------------------------------------------------------- outside, and what the glass makes of it
    vec3 outside(vec3 p, vec3 d, float lod) {
      float a = dot(d.xz, d.xz), b = dot(p.xz, d.xz), c = dot(p.xz, p.xz) - 700., t = (-b + sqrt(max(b * b - a * c, 0.))) / max(a, 1e-5); vec3 q = p + d * min(t, 900.) - vec3(0, 1.2, 0); float el = atan(q.y, length(q.xz)); vec2 uv = vec2(atan(q.z, -q.x) / (2. * PI) + .5, (.72 - el) / 1.18);
      vec3 s = textureLod(garden, vec2(uv.x, clamp(uv.y, .01, .99)), lod).rgb; return s * s * mix(s, vec3(1), .1) * vec3(.90, .99, 1.04) * dawn;
    }
    // Drops that have run: how clear the glass is there, and how the drop bends what is behind it.
    vec3 runs(vec2 w) {
      vec3 sum = vec3(0);
      for (int s = 0; s < 2; s++) { float cell = s == 0 ? .085 : .034; for (int j = -1; j <= 1; j++) { float c = floor(w.x / cell) + float(j), k = hash(vec2(c, 3. + float(s) * 9.)), k2 = hash(vec2(c, 8.)), k3 = hash(vec2(c, 17. + float(s)));
        if (k < (s == 0 ? .52 : .35)) continue; float top = mix(.9, 2.25, pow(k2, .5)), x = (c + .5) * cell + (noise(vec2(w.y * 2.2, c * 7.)) - .5) * cell * .7 + (noise(vec2(w.y * 17., c)) - .5) * cell * .10;
        float pace = mix(.015, .10, k3 * k3), age = time + mix(-9., 26., hash(vec2(c, 29.))) , head = top - pace * (age + .8 * sin(age * 1.7 + k * 9.)); if (age < 0.) continue; float r = (s == 0 ? .0072 : .0034) * (.7 + .8 * k3), low = max(head, .33), u = w.x - x;
        float old = (w.y - head) / pace, wide = r * mix(1.25, .55, clamp(old / 60., 0., 1.)) * (.8 + .5 * noise(vec2(w.y * 60., c))); if (w.y > low && w.y < top) sum.x = max(sum.x, smoothstep(wide, wide * .55, abs(u)) * mix(1., .45, clamp(old / 70., 0., 1.)) * smoothstep(top, top - .05, w.y));
        vec2 e = vec2(u, (w.y - head) * (w.y > head ? .55 : 1.)) / (r * 1.25); if (head > .33 && dot(e, e) < 1.) { sum = vec3(1, e); } } }
      return sum;
    }
    // A pane from inside. fine: 1 for the eye, 0 for light that has bounced already.
    vec3 pane(vec3 p, vec3 d, vec3 n, vec2 w, float edgeAt, int wall, float fine, float size) {
      vec2 seed2 = w + float(wall) * 13.; float cold = smoothstep(.10, .0, edgeAt), cloud = fbm(seed2 * vec2(1.6, 1.1)), base = clamp(.80 + .9 * (cloud - .42) + .2 * cold, .25, .975);
      // Steam lets the light through and forgets where it came from.
      vec3 far = outside(p, normalize(d - n * .15), 5.) * .55 + outside(p, normalize(d + vec3(0, .35, 0)), 7.5) * .45, lit = AMBER * warm * .55 * exp(-1.1 * length(p - vec3(0, 1., -1.1)) ) + COLD * edge * .0;
      vec3 fog = far * (.74 + .28 * cloud - .12 * cold) + lit * .10; if (fine < .5) return fog;
      vec3 r = runs(seed2); float beads = 0.; vec2 bend = r.yz * step(.0001, dot(r.yz, r.yz));
      // Still drops: many sizes, each a lens that shows the garden upside down.
      for (int s = 0; s < 3; s++) { float cell = s == 0 ? .021 : s == 1 ? .012 : .0065; if (cell < size * 2.) continue; vec2 g = floor(seed2 / cell), e = fract(seed2 / cell) - .5 - (vec2(hash(g + 3.), hash(g + 9.)) - .5) * .5; float R = (.10 + .26 * hash(g + 21.)) * (.35 + cloud); if (hash(g + 40. + float(s)) < .62 && length(e) < R && r.x < .5) { beads = 1.; bend = e / R; } }
      float clear = max(r.x, beads * .9) * smoothstep(-.02, .06, edgeAt); clear = max(clear, 1. - base);
      vec3 u = d; float dim = 1.; if (dot(bend, bend) > 0.) { vec3 side = abs(n.x) > .5 ? vec3(0, 0, 1) : vec3(1, 0, 0); u = normalize(d - (side * bend.x + vec3(0, 1, 0) * bend.y) * 1.1); dim = 1. - .55 * pow(length(bend), 6.) ; }
      return mix(fog, outside(p, u, clamp(log2(size * 26. / .06), 0., 3.)) * 1.02 * dim, clear);
    }
    // The roof: snow lies on it, but not where the warm air goes up.
    vec3 roof(vec3 p, vec3 d, vec2 w, float fine) {
      vec2 c = (p.xz - vec2(-.95, -1.35)) / vec2(1.05, 1.25); float f = length(c) + (hash(vec2(floor(w.x / .62 + .5), 5.)) - .5) * .42 + (fbm(p.xz * 2.6) - .5) * .40 + (fbm(p.xz * 11.) - .5) * .10, snow = smoothstep(.97, 1.0, f), rim = smoothstep(1.35, 1., f) * snow;
      vec3 sky = vec3(.86, .96, 1.05) * dawn, under = vec3(.30, .40, .54) * dawn * (.30 + .14 * fbm(p.xz * 5.) + .10 * rim - .12 * smoothstep(1.12, 1., f)); return mix(sky * (1.05 - .1 * noise(p.xz * 40.) * fine), under, snow) + AMBER * warm * .012;
    }

    // ---------------------------------------------------------------- the machine, close to
    // Holes in a honeycomb: how much of a pixel is hole, and where in the hole one is.
    float holes(vec2 q, float pitch, float r, float size, out vec2 off, out vec2 id) {
      vec2 s = vec2(1., 1.7320508) * pitch, a = (fract(q / s) - .5) * s, b = (fract(q / s + .5) - .5) * s; bool first = dot(a, a) < dot(b, b); off = first ? a : b; id = first ? floor(q / s) : floor(q / s + .5) + .5;
      float all = 2. * PI * r * r / (s.x * s.y); return mix(smoothstep(r + size * .5, r - size * .5, length(off)), all, smoothstep(.45 * pitch, 1.1 * pitch, size));
    }
    struct Look { vec3 paint, glow, through; vec3 n; float shine, rough, thick; };
    void machine(inout Look k, Hit hit, vec3 p, vec3 d, float size) {
      vec3 q = hit.q.xyz; vec3 a = abs(hit.n); bool front = q.z > H.z - .0005, back = q.z < -H.z + .0005, top = q.y > H.y - .0005, side = !front && !back && !top; vec2 f = side ? vec2(q.z, q.y) : top ? q.xz : q.xy;
      // Powder coat: an orange skin, dust where it can lie, and sheet that is not quite flat.
      float peel = noise(f * 620.) - .5, peel2 = noise(f * 620. + 31.) - .5, fade = smoothstep(.0035, .0008, size), dust = fbm(f * vec2(9., 5.)) ; vec2 buckle = vec2(cos(f.x * 7. + 1.7 * sin(f.y * 3.1)), sin(f.y * 5.3 + 1.2 * cos(f.x * 4.))) * .010;
      k.paint = vec3(.021, .022, .024) * (1. + .5 * (dust - .4)); k.shine = side ? 2. : 1.; k.rough = .012 + .03 * dust; vec3 tilt = vec3(peel * .035 * fade + buckle.x, peel2 * .035 * fade + buckle.y, 0); k.n = normalize(k.n + (side ? vec3(0, tilt.y, tilt.x) : top ? vec3(tilt.x, 0, tilt.y) : vec3(tilt.xy, 0)));
      float grime = smoothstep(-.70, -.92, q.y) * smoothstep(.35, .7, fbm(f * 14.)); k.paint = mix(k.paint, vec3(.12, .115, .105), .35 * grime + (top ? .35 + .3 * dust : 0.)); k.shine *= 1. - .6 * grime;
      float seam = 9., rim = hit.q.w; vec2 off, id;
      if (side) { seam = min(abs(q.z), min(abs(q.y - .10), rim - .0)); seam = min(abs(q.z - .0), abs(q.y + .06)); if (rim < .02) seam = 9.; seam = min(seam, abs(rim - .022));
        for (int i = 0; i < 12; i++) { vec2 c = vec2((i % 4 < 2 ? -1. : 1.) * (i % 2 == 0 ? .035 : .455), i < 4 ? .865 : i < 8 ? (i % 2 == 0 ? -.02 : -.02) : -.865); c.y = i < 4 ? .87 : i < 8 ? -.025 : -.87; vec2 e = f - c; float r = length(e); if (r < .0085) { float s = smoothstep(.0085, .0072, r); k.n = normalize(k.n + vec3(0, e.y, e.x) * 90. * smoothstep(.004, .008, r)); k.paint = vec3(.16, .155, .15) * s; k.rough = .16; k.shine = 2.5; float slot = min(abs(e.x + e.y), abs(e.x - e.y)); if (slot < .0011 && r < .0048) { k.paint = vec3(.004); k.shine = 0.; } } }
        // Louvres low down, where the cold air goes in.
        if (abs(q.z) < .40 && abs(q.z) > .07 && q.y > -.80 && q.y < -.46) { float y = fract((q.y + .8) / .034); k.n = normalize(k.n + vec3(0, y < .5 ? -.9 : .5, 0) * smoothstep(0., .1, y)); if (y > .5 && y < .72) { k.paint *= .1; k.shine = 0.; } } }
      else if (front || back) {
        float inside = min(.285 - abs(q.x), min(.84 - q.y, q.y + .84)); seam = min(abs(rim - .012), 9.);
        bool band = front && q.y > .43 && q.y < .62; if (back) inside = min(.255 - abs(q.x), min(.84 - abs(q.y), 9.)); if (band) inside = -1.; seam = min(seam, abs(inside + .001) + (band ? 9. : 0.));
        if (inside > 0.) {
          float hole = holes(q.xy, .0135, .0050, size * mix(1., .4 / max(abs(d.z), .1), step(abs(d.z), .4)), off, id); vec2 b = q.xy + d.xy / max(abs(d.z), .15) * (front ? .035 : .06); vec3 in_ = vec3(.0006);
          if (front) { // eight drawers of processors, a few lamps on each, that blink as they think
            float y = (b.y + .84) / .21, n = floor(y), v = fract(y); in_ = vec3(.0016, .0017, .002) * smoothstep(.04, .08, v) * (.6 + .4 * step(.5, fract(b.x * 9.))) * (.3 + edge);
            for (int j = 0; j < 2; j++) { float pitch = j == 0 ? .031 : .019, line = j == 0 ? .72 : .30; vec2 c = vec2(floor(b.x / pitch), n), e = vec2((fract(b.x / pitch) - .5) * pitch, (v - line) * .21); float h = hash(c + float(j) * 7.), beat = floor(time * (3. + 5. * h) + h * 9.), on = step(j == 0 ? .30 : .55, hash(c + beat * .37 + 3.)) * step(h, j == 0 ? .8 : .5); on = mix(on, 1., step(.93, h)); float lamp = smoothstep(.0052, .0022, length(e * vec2(.75, 1.3))) + .20 * exp(-dot(e, e) / .00012); in_ += AMBER * mix(vec3(1), vec3(1.2, 1.4, 2.), step(.8, h)) * lamp * on * wake * smoothstep(n * .09, n * .09 + .15, wake) * 1.5; } }
          else { vec2 g = vec2(b.x / .255, (b.y + .84) / .28), c = fract(g) - .5; c.x *= .255; c.y *= .28; float r = length(c), a2 = atan(c.y, c.x) + hash(floor(g)) * 6. ; float blade = .5 + .5 * sin(a2 * 7. + r * 60. + time * 47.); float cage = smoothstep(.118, .114, r) * smoothstep(.036, .040, r); in_ = AMBER * warm * (.016 + .11 * cage * (.45 + .55 * blade) * exp(-r * 6.)) * vec3(1., .85, .7); }
          k.glow += in_ * hole; k.paint *= 1. - .92 * hole; k.shine *= 1. - hole; float lip = smoothstep(.0068, .0050, length(off)) * (1. - smoothstep(.002, .005, size)); k.n = normalize(k.n - vec3(off / .005, 0) * .5 * lip); }
        if (back) { float s = abs(abs(q.x) - LX); if (s < LW + size * .5 && p.y > LY0 && p.y < LY1) { k.glow += (AMBER * vec3(1.05, 1.12, 1.35)) * warm * 2.6 * smoothstep(LW + size * .5, LW - size * .5, s); k.paint = vec3(0); k.shine = 0.; } }
        if (band) { vec2 u = vec2((q.x + .262) / .30, (.535 - q.y) / .0375 + .5); if (u == clamp(u, 0., 1.)) { float s = textureLod(plate, u, clamp(log2(size / .30 * 1024.), 0., 5.)).r; k.paint = mix(k.paint, vec3(.62, .60, .56), s); k.glow += s * vec3(.022, .024, .028) * edge; k.rough = mix(k.rough, .22, s); k.shine = mix(k.shine, 5., s); } } }
      // The first light there is: it finds the rounded edge at the front left and runs down it, and a little way along the top.
      if (edge > .001) { float run = smoothstep(lamps.y - .30, lamps.y + .12, p.y) * (.75 + .25 * noise(vec2(p.y * 9., 1.))), e1 = length(vec2(q.x + H.x, q.z - H.z)), e2 = length(q.yz - H.yz); k.glow += COLD * edge * (run * (2.6 * smoothstep(.009, .003, e1) + .05 * exp(-e1 / .05)) + .9 * smoothstep(.007, .002, e2) * exp(-(q.x + H.x) / .16)); }
      k.paint *= mix(.12, 1., smoothstep(.0008, .0022 + size * .4, seam)); k.shine *= mix(.2, 1., smoothstep(.0008, .0022, seam));
    }
    Look look(inout Hit hit, vec3 p, vec3 d, float fine) {
      Look k = Look(vec3(.3), vec3(0), vec3(0), hit.n, 0., .1, 0.); float size = hit.far * px;
      if (hit.is == 1) { // concrete slabs, wet in places
        vec2 g = p.xz / .5, c = fract(g) - .5; float id = hash(floor(g)), joint = (.5 - max(abs(c.x), abs(c.y))) * .5, damp = smoothstep(.50, .66, fbm(p.xz * 1.7 + 3.)), v = fbm(p.xz * 7. + id * 9.), grit = noise(p.xz * 160.) * .5 + noise(p.xz * 420.) * .5; k.paint = vec3(.20, .195, .185) * (.65 + .5 * v + .25 * (grit - .5) + .2 * (id - .5)); k.paint *= mix(1., .42, damp); k.paint *= mix(.25, 1., smoothstep(.003, .009, joint + .003 * (v - .5)));
        k.shine = .25 + 1.1 * damp; k.rough = mix(.35, .05, damp); k.n = normalize(vec3((noise(p.xz * 90.) - .5) * mix(.35, .05, damp), 1, (noise(p.xz * 90. + 7.) - .5) * mix(.35, .05, damp))); float moss = smoothstep(.014, .002, joint) * smoothstep(.45, .65, fbm(p.xz * 5.)); k.paint = mix(k.paint, vec3(.05, .075, .02), moss * .8); }
      else if (hit.is == 2) { float e = -hit.q.z, chip = smoothstep(.70, .74, fbm(hit.q.xy * vec2(30., 9.))); k.paint = mix(vec3(.50, .52, .52), vec3(.16, .13, .10), .7 * chip) * (hit.q.y < .34 && hit.q.w < 4. ? .22 : 1.) * smoothstep(0., .004, e); k.shine = .5; k.rough = .2; }
      else if (hit.is == 3) { k.glow = pane(p, d, hit.n, hit.q.xy, hit.q.z, int(hit.q.w), fine, size); k.paint = vec3(0); }
      else if (hit.is == 10) { k.glow = roof(p, d, hit.q.xy, fine); k.paint = vec3(0); }
      else if (hit.is == 4) machine(k, hit, p, d, size);
      else if (hit.is == 5) { float v = fbm(vec2(hit.q.x * 3., hit.q.y * 16.)); k.paint = vec3(.030, .036, .034) * (.7 + .8 * v); k.paint = mix(k.paint, vec3(.10, .085, .06), smoothstep(.55, .8, v) * .6); k.shine = .8; k.rough = .22; }
      else if (hit.is == 13) { float v = noise(p.xz * 210.); k.paint = vec3(.035, .024, .016) * (.4 + 1.3 * v); k.paint = mix(k.paint, vec3(.5), step(.86, noise(p.xz * 330. + 5.)) * .6); k.n = normalize(vec3(noise(p.xz * 190. + 3.) - .5, .6, v - .5)); }
      else if (hit.is == 6) { k.paint = pow(textureLod(tag, hit.q.xy, clamp(log2(size / .085 * 1024.), 0., 5.)).rgb, vec3(2.2)) * .86; k.shine = .7; k.rough = .16; k.through = vec3(.42, .52, .66); k.thick = .001; }
      else if (hit.is == 7 || hit.is == 11) { float lod = clamp(log2(size / .08 * 512.), 0., 4.); vec3 t = textureLod(leaves, hit.q.xy, lod).rgb; float v = hit.q.z, vein = smoothstep(.50, .76, t.r), rim = smoothstep(1., .55, textureLod(leaves, hit.q.xy, 6.).b), puff = mix(.62, 1., smoothstep(.28, .62, t.g)), blot = fbm(hit.q.xy * vec2(40., 8.) + v * 50.); bool under_ = hit.q.w < 0.;
        vec3 green = mix(vec3(.020, .056, .014), vec3(.062, .105, .022), v) * (.45 + .75 * puff) * (.62 + .8 * blot); green = mix(green, vec3(.13, .18, .065), vein * .75); if (under_) green = mix(green, vec3(.115, .15, .085), .55);
        // An older leaf goes yellow from the edge inwards, between the veins first.
        float old = smoothstep(.85, .92, fract(v * 7.3)) * smoothstep(.45, 1.2, rim + 2.2 * (blot - .5)) * (1. - .7 * vein); green = mix(green, vec3(.30, .23, .035), old * .5);
        k.paint = green; k.through = mix(vec3(1.10, 1.62, .46), vec3(1.6, 1.5, .4), old * .7) * (1. - .55 * vein) * (1. - .50 * smoothstep(.44, .16, t.g)) * (hit.q.y > .5 ? 1.18 : .74) * mix(.62, 1.15, smoothstep(0., .5, fract(hit.q.x * 5.))) * (.10 + 1.0 * puff) * (.45 + 1.0 * blot); k.thick = .0012; k.shine = under_ ? .15 : .42; k.rough = .34; if (hit.is == 11) { k.paint = mix(vec3(.050, .11, .022), vec3(.12, .19, .05), t.r) * (.75 + .6 * v); k.through *= .55; k.shine = .4; } }
      else if (hit.is == 8) {
        int at_ = int(hit.q.w); vec4 b = row(at_ + 1), c = row(at_ + 2); vec3 l = hit.q.xyz, e1 = normalize(cross(b.xyz, vec3(.31, .2, .93))), e2 = cross(b.xyz, e1); float h = l.y / c.x, ripe = c.y, s = c.z, az = atan(l.z, l.x), streak = noise(vec2(cos(az), sin(az)) * 5. + s * 40.) * .6 + noise(vec2(cos(az), sin(az)) * 13. + s * 9.) * .4, cloud = fbm(l.xz * 1.6 + l.y * 1.1 + s * 30.);
        // It ripens from the tip up, so the shoulders are last, and it does so in streaks that run down from the stalk.
        float late = smoothstep(.10, 1.0, h + .5 * (streak - .5)), r = ripe + .22 * (cloud - .5) - late * mix(.52, .10, smoothstep(.6, 1., ripe));
        vec3 col = mix(vec3(.31, .44, .13), vec3(.42, .45, .10), smoothstep(-.1, .32, r)); col = mix(col, vec3(.62, .235, .018), smoothstep(.30, .52, r)); col = mix(col, vec3(.60, .085, .012), smoothstep(.52, .74, r)); col = mix(col, vec3(.44, .022, .009), smoothstep(.74, 1.02, r));
        col *= .82 + .36 * noise(vec2(cos(az), sin(az)) * 9. + h * 1.5 + s * 7.);
        if (fine > .5 && size < .0016) { // pale specks in the skin, smaller and closer towards the stalk; then a few drops of water
          vec3 g = l * 18., i3 = floor(g); vec2 k3 = i3.xz + i3.y * 17.3; vec3 at3 = i3 + .25 + .5 * vec3(hash(k3), hash(k3 + 5.), hash(k3 + 11.)); float wide = .10 + .16 * hash(k3 + 23.), speck = smoothstep(wide + .10, wide, length(g - at3)); col = mix(col, col * 1.3 + vec3(.13, .085, .030), speck * .55 * smoothstep(-.9, .5, h));
          k.rough = .050; k.shine = 1.25;
          for (int i = 0; i < 8; i++) { vec3 cell = floor(l * 3.4 - .5) + vec3(i & 1, (i >> 1) & 1, i >> 2); vec2 k4 = cell.xz * 3.1 + cell.y * 41.7 + s * 90.; if (hash(k4) < .80) continue; vec3 c4 = (cell + vec3(hash(k4 + 1.), hash(k4 + 2.), hash(k4 + 3.))) / 3.4; c4 *= length(l) / max(length(c4), .1); float R = mix(.030, .105, pow(hash(k4 + 4.), 1.6)); vec3 e = (l - c4) / R; e = e.x * e1 + e.y * b.xyz + e.z * e2; e.y *= e.y > 0. ? 1.15 : .88; float q = dot(e, e);
            if (q < 1.) { vec3 high = normalize(vec3(0, 1, 0) - k.n * k.n.y), at1 = e - high * .50 - right * .16, at2 = e + high * .35 + right * .55; k.glow += dawn * vec3(.55, .62, .70) * smoothstep(.055, .012, dot(at1, at1)) + AMBER * warm * .30 * smoothstep(.09, .01, dot(at2, at2)); k.n = normalize(k.n * sqrt(1. - q * .86) + e * .95); col *= .62 + .95 * smoothstep(.5, -.9, e.y) + .5 * smoothstep(.80, 1., q); k.rough = .004; k.shine = 1.5; } else if (q < 2.4) col *= 1. - .30 * smoothstep(2.4, 1., q) * smoothstep(.6, -.6, e.y); } }
        else { k.rough = .06; k.shine = 1.25; }
        col = mix(col, vec3(.10, .15, .03), smoothstep(.30, .10, length(l.xz)) * step(0., l.y) * .8);
        k.paint = col; k.through = mix(vec3(.45, .80, .22), vec3(1.), smoothstep(.2, .7, ripe)); k.thick = -b.w; }
      else if (hit.is == 9 && hit.q.x > 1.5) { k.paint = vec3(.47, .49, .34); k.n = normalize(vec3(p.x > 0. ? .2 : -.2, p.y, -.5) - p); k.through = vec3(1); k.thick = .001; }
      else if (hit.is == 9) { k.paint = mix(vec3(.10, .15, .045), vec3(.16, .20, .075), hit.q.y) * hit.q.x; k.paint *= .72 + .56 * noise(vec2(hit.q.z * 3., dot(hit.n, right) * 5.) + hit.q.y * 40.); k.through = vec3(.35, .4, .15); k.thick = .004; k.shine = .35; k.rough = .3; }
      else if (hit.is == 12) { k.paint = vec3(.42, .40, .35) * (hit.q.y > .5 ? 1. : .05); }
      return k;
    }

    // ---------------------------------------------------------------- light
    vec3 around(vec3 n) { float a = rnd() * 2. * PI, z = rnd() * 2. - 1.; return normalize(n + vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z) * .999); }
    // The two lamps on the back, and in the first shots a tall cold one far to the left: one pane that is a little less dark.
    vec3 lamp(vec3 p, vec3 n, bool shade) {
      vec3 sum = vec3(0);
      if (warm > .001 && p.z < -H.z + .002) { vec3 q = vec3(rnd() < .5 ? -LX : LX, mix(LY0, LY1, rnd()), -H.z - .003), l = q - p; float r2 = dot(l, l); l /= sqrt(r2); float c = dot(n, l) * l.z; if (c > 0.) { float e = lamps.x * warm * 5.6 * LW * (LY1 - LY0) / PI * c / max(r2, .004); if (e > .003 && (!shade || !dark(p + n * 6e-4, l, sqrt(r2)))) sum += AMBER * min(e, 6.); } }
      if (edge > .001) { vec3 q = glint + vec3(0, (rnd() - .5) * 1.8, (rnd() - .5) * .5), l = q - p; float r2 = dot(l, l); l /= sqrt(r2); float c = dot(n, l); if (c > 0.) { float e = edge * .5 * c / max(r2, .1) * smoothstep(-1.7, -.7, p.x) * smoothstep(-3., -1.5, p.z) * (p.y < .01 ? .12 : 1.); if (e > .0005 && (!shade || !dark(p + n * 6e-4, l, sqrt(r2) - .06))) sum += COLD * e; } }
      return sum;
    }
    vec3 near(vec3 p, vec3 n) { return lamp(p, n, false) * .6 + vec3(.30, .40, .52) * dawn * (.55 + .25 * n.y) * .55 + vec3(.0012, .0015, .002); }
    vec3 sent(vec3 o, vec3 l, bool mirror) {
      Hit h = meet(o, l); vec3 q = o + l * h.far; vec3 add_ = vec3(0);
      if (mirror && edge > .001) { vec3 w = glint - o; float t = dot(vec2(w.x, w.z), l.xz) / max(dot(l.xz, l.xz), 1e-4); vec3 e = o + l * t - glint; if (t > 0. && t < h.far + .3) add_ = COLD * edge * 5. * smoothstep(.34, .22, length(e.xz)) * smoothstep(1.0, .8, abs(e.y)); }
      if (h.is == 0) return add_; Look k = look(h, q, l, 0.); return min(k.glow, vec3(9)) + k.paint * near(q, k.n) + add_;
    }
    void seen(vec3 o, vec3 d) {
      Hit hit = meet(o, d); vec3 rest = vec3(0); if (hit.is == 0) { far = 50.; return; } vec3 p = o + d * hit.far;
      far = hit.far; Look k = look(hit, p, d, 1.); facing = k.n;
      // Some light goes in on one side of a leaf or a fruit and comes out on the other.
      vec3 n = k.n, from = p, tint = vec3(1); if (k.through.x > 0. && k.thick > 0.) { if (rnd() < .5) { n = -n; from = p - k.n * k.thick; tint = k.through * 2.; } else tint = vec3(1.24); }
      // In a fruit it goes a little way under the skin, red farther than the rest, so shade begins with a red edge; and a little
      // comes all the way through.
      if (k.thick < 0.) { float a = rnd(); if (a < .55) tint = vec3(.62, .90, .95) / .55; else { bool deep = a > .85; n = normalize(deep ? around(n) * 1.1 - n : n + .85 * around(n)); from = p + (n - k.n) * -k.thick * 1.05; tint = k.through * (deep ? vec3(.26, .05, .02) / .15 : vec3(.46, .16, .08) / .30); } }
      // Glass gives its own light and black sheet hardly any back: no need to ask what falls on them.
      vec3 got = vec3(0); if (hit.is != 3 && hit.is != 10) got = (lamp(from, n, true) + (hit.is == 4 ? near(p, n) : min(sent(from + n * 6e-4, around(n), false), vec3(4)))) * tint;
      if (k.shine > 0.) { vec3 r = normalize(reflect(d, k.n) + k.rough * (vec3(rnd(), rnd(), rnd()) + vec3(rnd(), rnd(), rnd()) - 1.)); if (dot(r, hit.n) < 0.) r = reflect(r, hit.n); float f = (.04 + .96 * pow(1. - max(0., dot(-d, k.n)), 5.)) * k.shine; vec3 back = sent(p + hit.n * 6e-4, r, hit.is == 4);
        if (hit.is == 8) { // of the house the skin shows the hole in the snow, and the rest only dimly; of the machine, its two lamps
          back *= mix(.22, 1.5, smoothstep(.45, .85, dot(back, vec3(.3, .6, .1)))); vec3 m = reflect(d, k.n); if (warm > .001 && m.z > .02) { float t = (-H.z - p.z) / m.z; vec3 q = p + m * t; float W = .016 + t * k.rough * 1.5, x = min(abs(q.x - LX), abs(q.x + LX)); if (q.y > LY0 && q.y < LY1 && x < W * 3. && !dark(p + hit.n * 6e-4, m, t - .01)) back += AMBER * vec3(1., 1.15, 1.5) * warm * 60. * LW / W * exp(-x * x / W / W); } }
        rest += min(f, 1.) * back; }
      // Damp air behind the machine: it takes a little of whatever light there is.
      { float T = min(hit.far, 9.); for (int i = 0; i < 2; i++) { float s = T * (float(i) + rnd()) / 2.; vec3 q = o + d * s; vec3 w = q - vec3(.1, 0, -2.3); vec3 l = COLD * edge * .024 / (.30 + dot(w.xz, w.xz)) * smoothstep(-.4, 1.4, q.y); float x = max(0., -q.z - .5); if (q.z < -.5) { float wisp = noise(vec2(q.x * 2.4 + q.z * 1.7, q.y * 1.5 - time * .33) + noise(q.xz * 1.5 + time * .1)) * .65 + .35 * noise(vec2(q.x * 7. - q.z * 5., q.y * 4. - time)); l += AMBER * warm * .15 * exp(-x * 1.9) * exp(-q.x * q.x * 5.) * smoothstep(.40, .78, wisp) * smoothstep(2.6, 1., q.y); } l += vec3(.30, .40, .52) * dawn * .006; rest += l * T / 2.; } }
      hint = 0.;
      vec3 all = got * k.paint + rest; float cut = min(1., 5. / max(max(all.x, max(all.y, all.z)), 1e-6)); light = got * cut; paint = k.paint; glow = rest * cut + k.glow;
    }
    void ray() {
      px = tan2 * 2. / 1080.;
      vec2 s = (at + (vec2(rnd(), rnd()) + vec2(rnd(), rnd()) - 1.) * .72 / vec2(1920, 1080)) * 2. - 1.; s.y = -s.y; vec3 d = normalize(ahead + right * s.x * tan2 * 16. / 9. + up * s.y * tan2);
      // The shutter: while it is open the eye walks from one place to the next, and keeps looking at what is sharp.
      vec3 to = eye + d * focus / dot(d, ahead); float a = rnd() * 2. * PI, r = sqrt(rnd()) * lens; vec3 from = mix(eye, eye2, rnd()) + right * cos(a) * r + up * sin(a) * r; seen(from, normalize(to - from));
    }
    vec3 finish(vec3 c) {
      vec2 q = at - .5, f = at * vec2(1920, 1080);
      // The lens: thin bright lines bleed a little.
      for (int i = 0; i < 3; i++) { vec2 a = bloom[i].xy, b = bloom[i].zw - a, w = f - a; float l = length(w - b * clamp(dot(w, b) / dot(b, b), 0., 1.)); c += shade[i] * (.30 * exp(-l / 8.) + .035 * exp(-l / 60.) + .012 * exp(-l / 260.)); }
      vec3 v = c * iris * (1. - .75 * dot(q, q)); v = (v * (2.51 * v + .03)) / (v * (2.43 * v + .59) + .14); v = clamp(v, 0., 1.);
      float w = textureLod(words, at, 0.).r; v = mix(v, vec3(.88, .87, .84), w); v = pow(v, vec3(1. / 2.2));
      v = mix(vec3(dot(v, vec3(.3, .59, .11))), v, .88);
      float g = hash(f * .73 + seed * 91.7) + hash(floor(f / 2.) + seed * 37.1) - 1.; v += g * .054 * (.3 + v * (1. - v) * 2.4); return .016 + .962 * v;
    }`, { few: 5, many: 18 });

// ---------------------------------------------------------------- pictures onto the card, once

const picture = (c) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 30); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x; };
const PICTURES = { leaves: picture(leaves), garden: picture(garden), plate: picture(plate), tag: picture(tag) };
const ROWS = 24, plants = gl.createTexture(), list = new Float32Array(1024 * ROWS * 4);
gl.activeTexture(gl.TEXTURE0 + 30); gl.bindTexture(gl.TEXTURE_2D, plants); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 1024, ROWS); for (const s of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, s, gl.NEAREST);

// ---------------------------------------------------------------- three plants, twenty-three tomatoes

// Where each truss hangs: height, side (degrees from the wall of glass), how many, how ripe.
const PLANTS = [
  { at: [.02, -1.08], trusses: [[.98, 212, 6, 1], [1.36, 218, 4, 0]], seed: 3 },
  { at: [-.10, -1.50], trusses: [[1.03, 205, 5, 1], [1.38, 215, 3, .95]], seed: 11 },
  { at: [.06, -1.92], trusses: [[1.08, 195, 5, .97]], seed: 23 },
];
const stemAt = (P, y) => [P.at[0] + .018 * Math.sin(y * 5 + P.seed), y, P.at[1] + .018 * Math.cos(y * 4.3 + P.seed * 2)];
const turnTo = (a, up, k) => unit(add(a, up, k));
const FRUIT = []; // resting places, worked out once: they lean on each other and do not overlap
for (const P of PLANTS) for (const T of P.trusses) {
  const any = dice(P.seed * 100 + T[0] * 10 | 0), a = T[1] * Math.PI / 180, out = [-Math.cos(a), 0, Math.sin(a)], side = [-out[2], 0, out[0]], root = stemAt(P, T[0]), n = T[2];
  const spine = Array.from({ length: 9 }, (_, i) => { const p = i / 8, s = .05 + .028 * n; return add(add(add(root, out, .030 + s * .62 * Math.sin(p * 1.7)), [0, 1, 0], s * (.22 * Math.sin(p * 2.2) - 1.05 * p ** 1.8)), side, .012 * Math.sin(p * 5 + n)); });
  const RIPE = P.seed === 3 && T[3] > .5 ? [1.02, .90, 1.0, .80, .93, .56] : null;
  const balls = Array.from({ length: n }, (_, i) => { const p = .26 + .74 * i / (n - 1), k = Math.min(7, Math.floor(p * 8)), root2 = mix(spine[k], spine[k + 1], p * 8 - k), s = i % 2 ? 1 : -1, last = i === n - 1; const R = (.0335 - .0045 * p + (any() - .5) * .0062) * (T[3] < .5 ? .84 : 1);
    return { root: root2, R, flat: .80 + any() * .09, ribs: .022 + any() * .030, hollow: .13 + any() * .06, many: 5 + Math.floor(any() * 3), ripe: RIPE ? RIPE[i] : T[3] < .5 ? .02 + any() * .20 - .1 * p : clamp(T[3] + .06 - .38 * p ** 2 + (any() - .5) * .22, .5, 1.02), seed: any(),
      // The stalk end looks up, in towards the truss and a little out to whoever picks it.
      pole: unit(add(add([(any() - .5) * .3, 1, (any() - .5) * .3], out, .50 + any() * .35), side, -s * (last ? -.1 : .16 + any() * .34))), c: add(add(root2, side, s * (last ? .010 : R * 1.02)), add(out.map((x) => x * .12), [0, -1, 0], .95), last ? R : R * .86) }; });
  for (let turn = 0; turn < 200; turn++) { balls.forEach((A, i) => { for (const B of balls.slice(i + 1)) { const d = sub(B.c, A.c), l = Math.hypot(...d), want = (A.R + B.R) * .955; if (l < want) { const k = (want - l) / l / 2; A.c = add(A.c, d, -k); B.c = add(B.c, d, k); } }
    for (const S of spine) { const d = sub(A.c, S), l = Math.hypot(...d); if (l < A.R * .97) A.c = add(A.c, d, (A.R * .97 - l) / l); } const back = sub(A.c, root); const o = dot(back, out); if (o < A.R + .010) A.c = add(A.c, out, A.R + .010 - o); }); }
  FRUIT.push({ P, T, spine, balls, out, side });
}
if (FRUIT.reduce((n, f) => n + f.balls.length, 0) !== 23) throw new Error("the film says twenty-three");

function grow(t) {
  const all = [], put = (box, ...texels) => all.push({ box, texels });
  const stalk = (a, b, r, tone = .4, fuzz = 0, is = 9) => { const R = r + fuzz; put([a.map((x, i) => Math.min(x, b[i]) - R), a.map((x, i) => Math.max(x, b[i]) + R)], [...a, 9], [...b, r], [is, tone, fuzz, 0]); };
  // along: which way it grows; up: which way its face looks; bend: how it hangs; fold: how it is cupped.
  const sheet = (o, along, up, long, wide, bend, fold, tile, tone, is = 7) => {
    along = unit(along); const across = unit(cross(along, up)), n = cross(across, along), lo = [9, 9, 9], hi = [-9, -9, -9];
    for (const x of [0, .5, 1]) for (const z of [-.5, 0, .5]) { const X = x * long, Z = z * wide, q = add(add(add(o, along, X), n, bend * X * X + fold * Z * Z), across, Z); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q[i] - .002); hi[i] = Math.max(hi[i], q[i] + .002); } }
    put([lo, hi], [...o, is], [...along, long], [...n, bend], [...across, wide], [fold, tile, tone, 0]);
  };
  for (const P of PLANTS) {
    const any = dice(P.seed), [px, pz] = P.at; let y = .26; const blow = Math.exp(-(-.5 - pz) * .9);
    while (y < 2.2) { const y2 = y + .06; stalk(stemAt(P, y), stemAt(P, y2), mix(.0085, .0030, ramp(y, .3, 2.2)), .35, y > .7 ? .0021 : 0); y = y2; }
    stalk([px + .012, .26, pz + .01], [px + .004, 2.6, pz], .0011, 1, 0, 12);
    let turn = P.seed * 1.3;
    for (let k = 0, h = .74; h < 2.17; k++, h += .056 + any() * .014) {
      turn += 2.4; const u = [any(), any(), any(), any(), any(), any()]; if (h < .86 && k % 2) continue;
      // Leaves that would hang in front of a truss have been taken off, as gardeners do.
      const toEye = Math.cos(turn) * .8 - Math.sin(turn) * .6; if (P.trusses.some(([ty]) => h > ty - .10 && h < ty + .20) && toEye > .25) continue;
      const sway = Math.sin(t * (2.1 + u[0]) + u[1] * 6) * .5 + Math.sin(t * (3.7 + u[2] * 2) + u[3] * 6) * .3, a = turn + sway * .07 * blow, out = [Math.cos(a), 0, Math.sin(a)], age = ramp(h, .7, 1.95), long = mix(.33, .17, age ** 2) * (.85 + u[4] * .3), lift = mix(.35, .95, age);
      const root = stemAt(P, h), at = (p) => add(add(root, out, long * p * (1 - .12 * p * p)), [0, 1, 0], long * (lift * p - (1.05 - .4 * age) * p * p + .05 * sway * p * blow) + 0); let was = root; for (let i = 1; i <= 12; i++) { const q = at(i / 12); stalk(was, q, mix(.0032, .0012, i / 12), .5, h < 1.7 ? .0009 : 0); was = q; }
      const tip = unit(sub(at(1), at(.9))), tone = .15 + .75 * u[5] * (.5 + .5 * age);
      const leaflet = (p, s, size) => { const o = at(p), fwd = unit(sub(at(Math.min(1, p + .05)), at(p - .05))), side = unit(cross(fwd, [0, 1, 0])), flap = (Math.sin(t * (4 + any() * 3) + any() * 6) * .10 + sway * .06) * blow, tile = Math.floor(any() * 4), droop = -.25 - any() * .5 + flap;
        const along = s ? unit(add(add(fwd, side, s * (1.3 + any() * .7)), [0, 1, 0], droop)) : unit(add(fwd, [0, 1, 0], -.3 + flap)), up_ = unit(add(add([0, 1, 0], side, (any() - .5) * .7), fwd, .25 + any() * .3)); sheet(o, along, up_, size, size * .74, -(1.6 + any() * 3.2) / (size * 12), (any() * 5 - .6), tile, clamp(tone + (any() - .5) * .3)); };
      for (const [p, z] of [[.34, .100], [.60, .134], [.85, .118]]) for (const s of [-1, 1]) leaflet(p + s * .015, s, z * mix(1, .55, age) * (.8 + any() * .4)); leaflet(1, 0, .150 * mix(1, .6, age)); if (age < .7) for (const s of [-1, 1]) leaflet(.48, s, .050);
    }
  }
  FRUIT.forEach(({ T, spine, balls, out, side, P }, n) => {
    const pend = Math.sin(t * 1.9 + n * 2) * .0016 * Math.exp((P.at[1] + 1.08) * 1.2), hang = (q) => add(q, side, pend * clamp((T[0] + .05 - q[1]) * 8, 0, 2)), any = dice(n + 60);
    for (let i = 0; i < 8; i++) stalk(hang(spine[i]), hang(spine[i + 1]), mix(.0032, .0020, i / 8), .7, .0014);
    for (const b of balls) {
      const c = hang(b.c), root = hang(b.root), pole = b.pole, top = add(c, pole, b.R * b.flat * (1 - b.hollow) - .0006), over = add(mix(top, root, .22), pole, .026), bow = (p) => add(add(root.map((x) => x * (1 - p) ** 2), over, 2 * p * (1 - p)), top, p * p);
      for (let i = 0; i < 6; i++) stalk(bow(i / 6), bow((i + 1) / 6), i === 5 ? .0019 : .0015, .7, .0012); stalk(bow(.46), bow(.54), .0026, .8, .0008);
      const box = b.R * 1.09; put([c.map((x) => x - box), c.map((x) => x + box)], [...c, 8], [...pole, b.R], [b.flat, b.ripe, b.seed, 0], [b.ribs, b.hollow, b.many, b.flat]);
      const e1 = unit(cross(pole, [.3, .2, .9])), e2 = cross(pole, e1), m = 5 + (any() > .5 ? 1 : 0), first = any() * 6;
      // Sepals: narrow, each with a curl and a twist of its own.
      for (let i = 0; i < m; i++) { const a = first + i / m * 6.283 + (any() - .5) * .35, o = add(e1.map((x) => x * Math.cos(a)), e2, Math.sin(a)), tw = add(pole, cross(pole, o), (any() - .5) * .9); sheet(add(top, pole, .0014), turnTo(o, pole, .16 + any() * .22), tw, .027 + any() * .012, .030 + any() * .008, any() < .3 ? -7 - any() * 6 : 3 + any() * 17, 60, 4, any(), 11); }
    }
  });
  { // The label hangs on the lowest truss of the first plant by a loop of string.
    const f = FRUIT[0], s = stemAt(f.P, 1.0), sway = Math.sin(t * 1.3) * .03, o = [s[0] + .82 * .080 - .57 * .070, .955, s[2] - .57 * .080 - .82 * .070]; const along = unit([-.55, -.10 + sway * .2, -.83]), up_ = unit([.83, .14, -.55 + sway]);
    stalk(s, add(o, along, .006), .0006, 1, 0, 12); sheet(o, along, up_, .100, .025, 1.2, 0, 0, 0, 6);
  }

  // Boxes in boxes, written down in the order in which a ray asks for them.
  let node = 0, count = 0; const order = [];
  const build = (set) => { const me = { box: [[9, 9, 9], [-9, -9, -9]] }; order.push(me); for (const s of set) for (let i = 0; i < 3; i++) { me.box[0][i] = Math.min(me.box[0][i], s.box[0][i]); me.box[1][i] = Math.max(me.box[1][i], s.box[1][i]); }
    if (set.length === 1) me.it = set[0]; else { const size = sub(me.box[1], me.box[0]), k = size.indexOf(Math.max(...size)); set.sort((a, b) => a.box[0][k] + a.box[1][k] - b.box[0][k] - b.box[1][k]); const h = set.length >> 1; build(set.slice(0, h)); build(set.slice(h)); } me.skip = order.length; };
  build(all); let at = order.length * 2; if (at + all.length * 5 > 1024 * ROWS) throw new Error("the plants have outgrown their table");
  order.forEach((n, i) => { let where = 0; if (n.it) { where = at; for (const q of n.it.texels) list.set(q, 4 * at++); } list.set([...n.box[0], n.skip, ...n.box[1], where], i * 8); });
  gl.activeTexture(gl.TEXTURE0 + 30); gl.bindTexture(gl.TEXTURE_2D, plants); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, ROWS, gl.RGBA, gl.FLOAT, list); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  return order.length;
}

// ---------------------------------------------------------------- the words

const words = new OffscreenCanvas(1920, 1080), wd = words.getContext("2d");
function say(t) {
  wd.globalAlpha = 1; wd.fillStyle = "#000"; wd.fillRect(0, 0, 1920, 1080); wd.fillStyle = "#fff"; const s = SAYS.find((s) => t >= s.from && t < s.to); if (!s) return;
  const X = 132, Y = 560, inn = s.from ? soft(ramp(t, s.from, s.from + .45)) : 1, off = 1 - soft(ramp(t, s.to - .3, s.to)); wd.filter = "blur(.5px)";
  const put = (text, y, size, a) => { wd.globalAlpha = a; wd.font = `500 ${size}px Futura`; wd.letterSpacing = `${-size * .012}px`; stage.says(text, () => wd.fillText(text, X, y)); };
  put(s.big, Y, 102, inn * off); if (s.then) put(s.then, Y + 112, 102, soft(ramp(t, s.from + .35, s.from + .8)) * off); if (s.small) put(s.small, Y + 72, 50, (s.from ? soft(ramp(t, s.from + .9, s.from + 1.35)) : 1) * off); wd.filter = "none"; wd.globalAlpha = 1;
}

// ---------------------------------------------------------------- frame by frame

const stand = (t) => { const [a, r, y, ...rest] = glide(t, WALK), q = a * Math.PI / 180; return { eye: [Math.sin(q) * r, y, Math.cos(q) * r], to: rest.slice(0, 3), wide: rest[3], focus: rest[4], lens: rest[5] }; };
// Where the bright lines lie on the screen, and how bright they are.
function bloom(t, c, ahead, right, up, edge, warm) {
  const k = 540 / Math.tan(c.wide * Math.PI / 360), on = (p) => { const d = sub(p, c.eye), z = Math.max(.05, dot(d, ahead)); return [960 + k * dot(d, right) / z, 540 - k * dot(d, up) / z]; }, back = clamp((-.5 - c.eye[2]) * 3), low = mix(1.8, .1, soft(ramp(t, -2, 3.0)));
  return { bloom: [...on([-.33, low, .5]), ...on([-.33, 1.92, .5]), ...on([.285, .17, -.5]), ...on([.285, 1.83, -.5]), ...on([-.285, .17, -.5]), ...on([-.285, 1.83, -.5])], shade: [...[.62, .8, 1].map((x) => x * edge * .45), ...[1, .5, .17].map((x) => x * warm * back), ...[1, .5, .17].map((x) => x * warm * back)] };
}
const sample = new Uint8Array(64);
stage.draw((t) => {
  const c = stand(t), c2 = stand(t + .5 / stage.fps), ahead = unit(sub(c.to, c.eye)), right = unit(cross(ahead, [0, 1, 0])), up = cross(right, ahead), nodes = t < HIDDEN ? 0 : grow(t); say(t);
  const dawn = soft(ramp(t, ...DAWN)), warm = soft(ramp(t, 8.4, 12.4)), edge = (1 - soft(ramp(t, 9, 13))) * soft(ramp(t, -3, 2.0));
  const scene = { ...PICTURES, plants, words, nodes, time: t, dawn: dawn * .85 + .0015, warm, wake: ramp(t, WAKE, WAKE + 1.6), edge, glint: [-1.9, mix(2.5, 1.0, soft(ramp(t, -1.5, 3.4))), .25], lamps: [110, mix(1.75, -.4, soft(ramp(t, -2, 3.0))), 0, 0], ...bloom(t, c, ahead, right, up, edge, warm),
    eye: c.eye, eye2: c2.eye, right, up, ahead, tan2: Math.tan(c.wide * Math.PI / 360), focus: c.focus, lens: c.lens, iris: mix(1.25, 1.05, dawn), seed: Math.floor(t * stage.fps + .01) % 97 + 1 };
  // A crowded card sometimes hands back an empty picture and says nothing: then it is asked again.
  for (let turn = 0; ; turn++) {
    film(scene); gl.finish(); if (gl.isContextLost()) throw new Error("the graphics card gave up");
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(960, 540, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, sample); if (sample.some((v, i) => i % 4 < 3 && v)) break;
    if (turn === 5) throw new Error("a black frame");
  }
});

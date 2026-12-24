const S = 1080, TAU = Math.PI * 2, { keys } = stage, { sin, cos, min, max, floor, abs, hypot, exp, sqrt } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], p)) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((x) => x / l); };
const dice = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;

// ---------------------------------------------------------------- the times

const DROP = 1.75, WAIT = 5 / 12, COUGH = 4.0, PEEK = 4.75, OUT = 6.5, TAKEN = 8.5, SECOND = 9.75;
const left = (t) => clamp(10 - floor(t - DROP + 1e-6), 0, 10);

// ---------------------------------------------------------------- what is printed and written: one sheet, once with the words and once without

const FRONT = [17.5, 12.5], BLUE = [16.2, 11.4], PLATE = [18.4, 9.0], DIGIT = [4.2, 3.7];      // cm
const ATLAS = 2048, CELL = { a: [0, 0, 1024, 731], b: [1024, 0, 1024, 731], c: [0, 740, 1024, 720], plate: [1024, 740, 1024, 501], drum: [0, 1500, 180, 158] };
const NEAT = {
  T: [1.25, [[-.05, 1.82], [.5, 1.95], [1.1, 1.93], [1.55, 2.05]], [[.82, 1.95], [.72, 1.2], [.62, .4], [.66, .02], [.9, .06]]],
  o: [.82, [[.62, .93], [.28, .86], [.06, .45], [.24, .04], [.62, .08], [.82, .5], [.62, .93], [.72, .78], [1.0, .84]]],
  e: [.74, [[-.06, .34], [.3, .46], [.56, .74], [.38, 1.0], [.1, .72], [.12, .22], [.4, .0], [.72, .14], [.92, .36]]],
  v: [.78, [[-.04, .74], [.12, .96], [.24, .5], [.38, .02], [.56, .45], [.72, .96], [.98, .86]]],
  r: [.62, [[-.04, .7], [.14, 1.04], [.18, .6], [.16, .02], [.2, .55], [.42, .92], [.66, .9], [.72, .74]]],
  y: [.86, [[-.02, .8], [.1, .94], [.1, .4], [.3, .06], [.58, .3], [.76, .95], [.68, .1], [.5, -.8], [.16, -1.0], [.06, -.68], [.46, -.2], [.98, .22]]],
  n: [.86, [[-.04, .74], [.1, .98], [.13, .5], [.1, .02], [.18, .56], [.46, .96], [.68, .82], [.66, .3], [.76, .02], [.98, .2]]],
  B: [1.18, [[.22, 1.9], [.16, 1.0], [.1, .02]], [[-.1, 1.72], [.3, 2.06], [.86, 1.92], [.9, 1.36], [.34, 1.04], [.96, .92], [1.1, .4], [.66, -.02], [.0, .06]]],
}, LATE = {      // the same night, a marker, capitals
  T: [1.1, [[-.05, 1.62], [.6, 1.6], [1.2, 1.72]], [[.55, 1.62], [.5, .8], [.52, -.04]]], O: [1.25, [[.7, 1.62], [.2, 1.45], [.02, .75], [.32, .06], [.85, .1], [1.14, .8], [.92, 1.48], [.5, 1.66]]],
  M: [1.5, [[.02, 0], [.14, .8], [.22, 1.62], [.46, 1.0], [.72, .5], [1.02, 1.1], [1.26, 1.7], [1.32, .8], [1.42, .02]]], Y: [1.1, [[0, 1.6], [.24, 1.1], [.56, .82]], [[1.12, 1.72], [.7, 1.0], [.42, .3], [.3, -.12]]],
  E: [.95, [[.12, 1.6], [.08, .8], [.1, .02], [.5, .0], [.95, .1]], [[.1, .84], [.5, .84], [.78, .92]], [[.1, 1.58], [.55, 1.6], [.98, 1.7]]], X: [1.05, [[.02, 1.6], [.5, .85], [1.08, -.05]], [[1.05, 1.7], [.5, .8], [-.06, .02]]],
};
function sheet(said) {
  const c = new OffscreenCanvas(ATLAS, ATLAS), g = c.getContext("2d"), any = dice(77);
  const into = ([x, y, w, h], cm, draw) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.scale(w / cm[0], h / cm[1]); draw(); g.restore(); };
  const envelope = (paper, size) => { g.fillStyle = paper; g.fillRect(-1, -1, 30, 30); };
  const stamp = (x, y, ink, paper, tilt) => {
    g.save(); g.translate(x, y); g.rotate(tilt); g.shadowColor = "rgba(40,20,10,.45)"; g.shadowBlur = 5; g.shadowOffsetY = 3; g.fillStyle = "#f4efe2"; g.beginPath(); g.rect(-1.25, -1.5, 2.5, 3); g.fill(); g.shadowColor = "transparent"; 
    g.fillStyle = paper; for (let i = 0; i <= 10; i++) for (const s of [-1, 1]) { g.beginPath(); g.arc(-1.25 + i * .25, s * 1.5, .075, 0, 7); g.fill(); } for (let i = 0; i <= 12; i++) for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 1.25, -1.5 + i * .25, .075, 0, 7); g.fill(); }
    g.fillStyle = ink; g.fillRect(-1.02, -1.27, 2.04, 2.54); g.strokeStyle = g.fillStyle = "#f4efe2"; g.lineWidth = .05;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(0, .15, .86 - i * .15, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(-.5, .75); g.quadraticCurveTo(.1, .5, .1, -.1); g.lineTo(-.12, -.1); g.lineTo(.22, -.55); g.lineTo(.56, -.1); g.lineTo(.36, -.1); g.quadraticCurveTo(.4, .6, -.5, .75); g.fill();
    if (said) { g.font = "700 .5px 'DIN Alternate'"; g.fillText("2", -.92, -.82); } g.restore();
  };
  // Two people. Every letter is a line or two that a pen has followed: x-height 1, up is more.
  const pen = (text, x, y, size, ink, { wide, tilt = 0, slant = 0, gap = .16, wobble = .03, hand = NEAT }) => {
    if (!said) return; g.save(); g.translate(x, y); g.rotate(tilt); g.scale(size, -size); g.fillStyle = ink; let at = 0;
    for (const l of text) {
      if (l === " ") { at += .62; continue; } const [w, ...lines] = hand[l], dy = (any() - .5) * wobble * 3, grow = 1 + (any() - .5) * wobble * 3;
      for (const line of lines) { const p = line.map(([a, b]) => [a * grow + (any() - .5) * wobble, b * grow + dy + (any() - .5) * wobble]), n = p.length; let last = null, fat = wide;
        for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [p[max(0, i - 1)], p[i], p[i + 1], p[min(n - 1, i + 2)]], many = Math.ceil(hypot(c[0] - b[0], c[1] - b[1]) * 46) + 1;
          for (let k = 0; k <= many; k++) { const u = k / many, q = [0, 1].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3)); q[0] += q[1] * slant;
            if (last) { const dx = q[0] - last[0], dy = q[1] - last[1], l = hypot(dx, dy) || 1, press = hand === NEAT ? .62 + .55 * max(0, -dy / l) + .12 * abs(dx / l) : 1; fat += (wide * press - fat) * .12; } last = q; g.beginPath(); g.arc(at + q[0], q[1], fat * (.94 + .12 * any()), 0, 7); g.fill(); } } }
      at += w * grow + gap;
    } g.restore();
  };
  const write = (text, x, y, size, ink, font, tilt = 0) => { if (!said) return; g.save(); g.translate(x, y); g.rotate(tilt); g.fillStyle = ink; g.font = `${size}px '${font}'`; g.fillText(text, 0, 0); g.restore(); };
  const ink = "#1b2a63";
  for (const after of [0, 1]) into(CELL[after ? "b" : "a"], FRONT, () => {
    envelope("#efe6d2"); stamp(15.55, 2.35, "#2f7d6b", "#efe6d2", .05); any(); pen("To everyone", 1.8, 6.1, 1.40, ink, { wide: .078, tilt: -.03, slant: .16 });
    if (after && said) { g.strokeStyle = ink; g.lineCap = "round"; for (const [y0, y1, w] of [[5.8, 4.9, .2], [5.2, 5.5, .16]]) { g.lineWidth = w; g.beginPath(); g.moveTo(5.0, y0); g.bezierCurveTo(8, y0 - .5, 12, y1 + .35, 15.7, y1); g.stroke(); } pen("Ben", 7.6, 10.5, 1.9, ink, { wide: .074, tilt: -.05, slant: .16 }); }
  });
  into(CELL.c, BLUE, () => {
    envelope("#b4c7d6"); stamp(14.2, 2.2, "#b8452f", "#b4c7d6", -.13);
    // Red wine: a ring where the glass stood, darker at its edge, and what went over.
    if (said) { for (let i = 0; i < 900; i++) { const a = any() * TAU, k = .5 + .5 * sin(a * 1.0 + 1.2), r = 2.75 + .10 * sin(a * 3 + 1) + (any() - .5) * .22 * k; g.fillStyle = `rgba(120,14,44,${.10 + .13 * k})`; g.beginPath(); g.arc(4.0 + r * cos(a), 6.2 + r * sin(a), .05 + .09 * any() * k, 0, 7); g.fill(); } g.strokeStyle = "rgba(112,10,40,.5)"; g.lineWidth = .07; g.beginPath(); g.arc(4, 6.2, 2.86, .2, 5.9); g.stroke(); for (const [x, y, r] of [[8.0, 2.0, .2], [8.5, 1.5, .1], [7.4, 1.3, .13]]) { g.fillStyle = "rgba(118,14,44,.5)"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
    pen("TO MY EX", 1.5, 7.7, 1.5, "#15161b", { wide: .15, tilt: -.09, gap: .24, wobble: .07, hand: LATE });
  });
  into(CELL.plate, PLATE, () => {
    g.fillStyle = "#f3efe4"; g.fillRect(-1, -1, 30, 30); g.strokeStyle = g.fillStyle = "#1d2c55"; g.lineWidth = .13; g.beginPath(); g.roundRect(.5, .5, PLATE[0] - 1, PLATE[1] - 1, .55); g.stroke();
    if (said) { g.font = "700 1.2px 'DIN Alternate'"; g.letterSpacing = ".12px"; g.fillText("TUPPENCE MAIL", 1.75, 2.1); g.letterSpacing = "0px"; g.font = "700 1.9px 'DIN Alternate'"; g.fillText("Next collection", 1.7, 4.35); g.fillText("in", 1.7, 7.3); g.fillText("seconds", 8.6, 7.3); }
  });
  for (let n = 0; n <= 10; n++) into([CELL.drum[0] + n * CELL.drum[2], CELL.drum[1], CELL.drum[2], CELL.drum[3]], DIGIT, () => { g.fillStyle = "#20305c"; g.fillRect(-1, -1, 9, 9); if (said) { g.fillStyle = "#f6f1e4"; g.textAlign = "center"; g.font = "700 3.5px 'DIN Alternate'"; g.fillText(n, DIGIT[0] / 2, 3.1); } });
  return c;
}
// The raised letters: how far each point is from their edge, in cm (Felzenszwalb and Huttenlocher, Distance Transforms of Sampled Functions, 2012).
const CAST = [24, 5.6], ENGRAVED = [24, 2.4], DOT = 48, FW = CAST[0] * DOT, FH = Math.round((CAST[1] + ENGRAVED[1]) * DOT);
function relief() {
  const c = new OffscreenCanvas(FW, FH), g = c.getContext("2d", { willReadFrequently: true }); g.fillStyle = "#000"; g.fillRect(0, 0, FW, FH); g.fillStyle = "#fff"; g.textAlign = "center"; g.scale(DOT, DOT);
  g.font = "700 4.6px Copperplate"; g.letterSpacing = ".12px"; g.fillText("UNDO SEND", 12.06, 4.35, 21.6); g.font = "700 1.9px Copperplate"; g.letterSpacing = ".9px"; g.fillText("LETTERS", 12.4, CAST[1] + 1.85);
  const px = g.getImageData(0, 0, FW, FH).data, INF = 1e9;
  const far = (inside) => {
    const f = new Float32Array(FW * FH); for (let i = 0; i < f.length; i++) f[i] = px[i * 4] > 127 === inside ? 0 : INF;
    const pass = (n, m, at) => { const v = new Int32Array(n), z = new Float32Array(n + 1), row = new Float32Array(n); for (let j = 0; j < m; j++) { for (let i = 0; i < n; i++) row[i] = f[at(i, j)]; let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
      for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (row[q] + q * q - row[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
      k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; f[at(q, j)] = (q - v[k]) ** 2 + row[v[k]]; } } };
    pass(FH, FW, (i, j) => i * FW + j); pass(FW, FH, (i, j) => j * FW + i); return f;
  };
  const a = far(true), b = far(false), out = new Float32Array(FW * FH); for (let i = 0; i < out.length; i++) out[i] = (sqrt(b[i]) - sqrt(a[i])) / DOT; return out;      // more than 0 inside
}
// The street after the rain, then as a lens sees it that looks at something else: every point becomes a disc, every light a bright one.
function street() {
  const N = 384, c = new OffscreenCanvas(N, N), g = c.getContext("2d", { willReadFrequently: true }), any = dice(5), box = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  box(0, 0, N, N, "#6f726c"); box(0, 0, N, 165, "#9c8f7c");
  for (const [x, w, wall, pane] of [[-20, 90, "#b9826a", "#4b5a60"], [70, 80, "#d8c7a0", "#5b6b6c"], [150, 90, "#8fa3a0", "#40525a"], [240, 66, "#d9b98c", "#5a5a50"], [306, 90, "#7fa79a", "#33494c"]]) { box(x, 0, w, 162, wall); for (let y = 6; y < 110; y += 42) for (let i = x + 9; i < x + w - 12; i += 27) { box(i, y, 14, 27, pane); if (any() < .4) box(i + 1, y + 2, 5 + 7 * any(), 10, "#ffe9b8"); } box(x, 118, w, 8, "#efe2c0"); box(x + 5, 128, w - 12, 34, pane); }
  for (let i = 306; i < N; i += 13) { box(i, 116, 7, 15, "#d8584a"); box(i + 7, 116, 6, 15, "#f3ead6"); }
  box(0, 160, N, 7, "#cfc4a8"); box(0, 167, N, 60, "#6b706c"); for (let i = 0; i < 70; i++) box(any() * N, 226 + any() * 150, 14 + 50 * any(), 2 + 5 * any(), any() < .5 ? "#7f847c" : "#5f645f"); box(0, 224, N, 4, "#c9bfa6");
  for (const [x, y, w, h] of [[340, 196, 60, 6], [322, 300, 90, 14], [4, 250, 30, 9]]) { g.fillStyle = "#b9c8cf"; g.beginPath(); g.ellipse(x, y, w / 2, h / 2, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 420; i++) { const x = 318 + 90 * any(), y = 78 * any() ** 1.3; box(x, y, 5, 4, ["#4f7a45", "#7da35a", "#365c3a", "#a9c06a"][floor(4 * any())]); } box(362, 60, 6, 108, "#4b4238");
  const px = g.getImageData(0, 0, N, N).data, lin = new Float32Array(N * N * 3), out = new ImageData(N, N), D = 11, disc = []; for (let i = 0; i < px.length / 4; i++) for (let k = 0; k < 3; k++) lin[i * 3 + k] = (px[i * 4 + k] / 255) ** 2.2;
  for (const [n, x0, y0, w, h, v] of [[13, 312, 4, 72, 90, 60], [5, 306, 128, 78, 34, 60], [3, 316, 200, 60, 170, 70], [5, 0, 10, 40, 130, 40]]) for (let i = 0; i < n; i++) { const x = floor(x0 + w * any()), y = floor(y0 + h * any()), b = v * (.3 + any()); for (let k = 0; k < 3; k++) for (const e of [0, 1, N, N + 1]) lin[min(N * N - 1, y * N + x + e) * 3 + k] = b * [1, .88, .66][k]; }
  for (let y = -D; y <= D; y++) for (let x = -D; x <= D; x++) if (hypot(x, y) <= D + .3) disc.push([x, y, .8 + .5 * soft(hypot(x, y) / D)]); const all = disc.reduce((a, d) => a + d[2], 0);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let r = 0, gg = 0, b = 0; for (const [i, j, k] of disc) { const q = (clamp(y + j, 0, N - 1) * N + clamp(x + i, 0, N - 1)) * 3; r += lin[q] * k; gg += lin[q + 1] * k; b += lin[q + 2] * k; } const o = (y * N + x) * 4; [r, gg, b].forEach((v, k) => { out.data[o + k] = 255 * sqrt(v / all / 2); }); out.data[o + 3] = 255; }
  g.putImageData(out, 0, 0); return c;
}

// ---------------------------------------------------------------- the world, in cm: y 0 is the edge of the lip, z comes towards us

const WORLD = `
    uniform sampler2D words, blank, type_, view;
    uniform vec3 eye, right, up, ahead, lp, bp[3], hp, fp; uniform mat3 lm, hm, fm; uniform vec4 lk, show, puff[12]; uniform float wind, tan2, focus, flap, drum, bird, seed, shake, bus, blink;
    const float PI = 3.14159265, R = 16., ZF = 20.5, SL = .25, LIP = .38; const vec3 SUN = normalize(vec3(-.66, .40, .72)), SUNNY = vec3(4.6, 3.75, 2.75);
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float hash3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float lump(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(1, 0); return mix(mix(mix(hash3(i), hash3(i + e.xyy), f.x), mix(hash3(i + e.yxy), hash3(i + e.xxy), f.x), f.y), mix(mix(hash3(i + e.yyx), hash3(i + e.xyx), f.x), mix(hash3(i + e.yxx), hash3(i + e.xxx), f.x), f.y), f.z); }
    float lumps(vec3 p) { return lump(p) * .5 + lump(p * 2.1 + 7.) * .25 + lump(p * 4.3 + 3.) * .15 + lump(p * 8.9) * .1; }
    float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
    float rbox(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
    float rect(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }

    // ---- The box: a pipe with a rim, a lip, a hood, two cheeks, all cast in one, and hollow.
    float raised(vec2 q) { return textureLod(type_, vec2((q.x + 12.) / 24., (2.8 - clamp(q.y, -2.75, 2.75)) / 8.), 0.).r; }       // q from the middle of the word
    float iron(vec3 p) {
      float c = length(p.xz), d = c - R;
      if (p.y > 12.) { d = smin(d, length(vec2(c - R - .35, p.y - 16.4)) - .72, .6); d = smin(d, rect(vec2(c - R + 6., p.y - 28.2), vec2(9.2, 10.6), 1.1), .35); }
      float out_ = max(max(abs(p.x) - 14., abs(p.y) - 10.), p.z - 22.); if (out_ > 1.) return min(d, out_) * .95;
      vec3 s = vec3(p.x, p.y, p.z + p.x * p.x / 170.);
      float jaw = rbox(s - vec3(0, -4.3, ZF * .5), vec3(12.7, 4.3, ZF * .5), 1.25);
      if (jaw < 3. && s.z > ZF - .8) jaw = jaw > .5 ? jaw - .3 : (jaw - .30 * smoothstep(-.11, .13, raised(vec2(s.x, s.y + 4.35))) * show.x) * .75;
      float hood = rbox(vec3(s.x, s.y - 5.95 - (ZF - 1.8 - s.z) * .16, s.z - (ZF - 1.8) * .5), vec3(13.0, 1.45, (ZF - 1.8) * .5), 1.0);
      float cheek = rbox(vec3(abs(s.x) - 11.75, s.y - 2., s.z - (ZF - 1.5) * .5), vec3(.95, 4.6, (ZF - 1.5) * .5), .6);
      d = smin(d, smin(jaw, smin(hood, cheek, .7), .7), 1.6);
      float cave = max(abs(p.x) - 10.75, 6. - p.z); cave = max(cave, min(abs(p.y - 2.25) - 2.2, max(abs(p.y + 3.7) - 3.8, p.z - (ZF - 1.5 + SL * p.y))));
      float k = .4, h = max(k - abs(d + cave), 0.) / k; d = max(d, -cave) + h * h * k * .25;
      return d;
    }
    vec3 lid(vec3 p) { vec3 q = p - vec3(0, 4.3, ZF - 3.); float c = cos(flap), s = sin(flap); return vec3(q.x, -q.y * c - q.z * s, q.z * c - q.y * s); }
    float brass(vec3 p) { vec3 q = lid(p); return min(rbox(q - vec3(0, 1.98, 0), vec3(10.45, 1.98, .10), .09), length(q.yz) - .24 + max(abs(q.x) - 10.6, 0.)); }
    vec3 roll(vec3 p) { float a = atan(p.x, p.z); return vec3(a * R, p.y + 16.1, length(p.xz) - R); }
    const vec2 HOLE = vec2(-3.45, -2.0);       // the window for the figure, from the middle of the plate
    float enamel(vec3 q) { float a = rect(q.xy, vec2(${PLATE[0] / 2}, ${PLATE[1] / 2}), .8), w = rect(q.xy - HOLE, vec2(${DIGIT[0] / 2}, 1.72), .25); a = max(a, -w); vec2 e = vec2(a, abs(q.z - .1) - .16) + .1; return length(max(e, 0.)) + min(max(e.x, e.y), 0.) - .1; }
    float screw(vec3 q) { q.xy = abs(q.xy) - vec2(${PLATE[0] / 2 - .82}, ${PLATE[1] / 2 - .82}); return length(q * vec3(1, 1, 1.6) - vec3(0, 0, .30)) - .30; }
    // ---- The letter: a sheet with something in it, a little bent.
    vec3 post(vec3 p) { vec3 q = (p - lp) * lm; q.z += lk.w * (q.y * q.y - 12.) + .0016 * q.x * q.x; return q; }
    float paper(vec3 q) { vec2 e = q.xy / lk.xy; float fat = .05 + .17 * max(0., 1. - e.x * e.x) * max(0., 1. - e.y * e.y), a = rect(q.xy, lk.xy, .22); return length(max(vec2(a, abs(q.z) - fat + .03), 0.)) + min(max(a, abs(q.z) - fat + .03), 0.) - .03; }
    // ---- The pigeon: a neck along a curve, and a head.
    vec2 curve(vec3 p) {       // iq's distance to a bent line, and how far along
      vec3 A = bp[0], a = bp[1] - A, b = A - 2. * bp[1] + bp[2], c = a * 2., d = A - p; float kk = 1. / dot(b, b), kx = kk * dot(a, b), ky = kk * (2. * dot(a, a) + dot(d, b)) / 3., kz = kk * dot(d, a), P = ky - kx * kx, P3 = P * P * P, q = kx * (2. * kx * kx - 3. * ky) + kz, h = q * q + 4. * P3;
      float t; if (h >= 0.) { h = sqrt(h); vec2 x = (vec2(h, -h) - q) / 2., uv = sign(x) * pow(abs(x), vec2(1. / 3.)); t = clamp(uv.x + uv.y - kx, 0., 1.); vec3 e = d + (c + b * t) * t; return vec2(length(e), t); }
      float z = sqrt(-P), v = acos(q / (P * z * 2.)) / 3., m = cos(v), n = sin(v) * 1.732050808; vec2 u = clamp(vec2(m + m, -n - m) * z - kx, 0., 1.); vec3 e = d + (c + b * u.x) * u.x, f = d + (c + b * u.y) * u.y; float x = dot(e, e), y = dot(f, f); return x < y ? vec2(sqrt(x), u.x) : vec2(sqrt(y), u.y);
    }
    const float HEAD = 1.5;
    float beak(vec3 q) { float k = clamp((q.x - 1.7) / 3.0, 0., 1.); vec3 c = vec3(1.7 + 3.0 * k, -.25 - .62 * k * k, 0); vec3 e = q - c; return length(e * vec3(1, 1, 1.15)) - mix(.82, .17, pow(k, .75)); }
    float cere(vec3 q) { return length((q - vec3(2.28, .42, sign(q.z) * .30)) * vec3(.8, 1.15, 1.)) - .44; }
    float ball(vec3 q) { return length(q - vec3(.75, .42, sign(q.z) * 1.42)) - .62; }
    float fowl(vec3 p) {
      if (bird < .5) return 1e3; vec2 n = curve(p); float d = n.x - mix(5.6, 2.4, smoothstep(0., .95, n.y)); if (d > 9.) return d * .85;
      vec3 q = (p - hp) * hm / HEAD; vec3 e = q / vec3(2.35, 2.0, 1.86); float k0 = length(e), k1 = length(e / vec3(2.35, 2.0, 1.86)), h = k0 < .01 ? -1.8 : k0 * (k0 - 1.) / k1;
      d = smin(d, h * HEAD, 2.2); float o = min(beak(q), min(cere(q), ball(q))) * HEAD; return min(d, o) * .85;
    }

    // ---- What it leaves behind: one feather, a thin bent leaf on a quill.
    float plume(vec3 p) {
      if (fp.y > 30.) return 1e3; vec3 q = (p - fp) * fm; float far_ = length(q) - 3.; if (far_ > .6) return far_; float x = q.x / 2.2; q.z -= .22 * x * x; q.y -= .10 * x * x; float w = .60 * sqrt(max(0., 1. - x * x)) * (1. - .30 * x);
      return min(max(max(abs(q.y) - w, abs(q.z) - .02), abs(q.x) - 2.2) * .6, length(vec3(q.x - clamp(q.x, -2.9, 1.9), q.yz)) - .04);
    }

    float world(vec3 p) {
      float d = min(iron(p), brass(p)); if (p.y < -10.) { vec3 q = roll(p); if (rect(q.xy - HOLE, vec2(${DIGIT[0] / 2 + .3}, 2.), .1) < 0.) d = max(d, -rbox(q - vec3(HOLE, 0), vec3(${DIGIT[0] / 2}, 1.72, .30), .05)); d = min(d, min(enamel(q), screw(q))); }
      if (lk.z >= 0.) { vec3 q = post(p); float off = length(max(abs(q) - vec3(lk.xy, .3), 0.)); d = min(d, max(off > .5 ? off : paper(q) * .9, -7.3 - p.y)); }
      return min(d, min(fowl(p), plume(p)));
    }
    int what(vec3 p) {        // what lies here
      if (plume(p) < .02) return 12;
      if (lk.z >= 0. && p.y > -7.3 && paper(post(p)) < .02) return 6; if (bird > .5 && fowl(p) < .02) { vec3 q = (p - hp) * hm / HEAD; if (ball(q) < .03) return 10; if (cere(q) < .03) return 9; if (beak(q) < .03 && q.x > 1.75) return 8; return 7; }
      if (brass(p) < .02) return 2; if (p.y < -10.) { vec3 q = roll(p); if (screw(q) < .02) return 5; if (enamel(q) < .02) return 3; if (rect(q.xy - HOLE, vec2(${DIGIT[0] / 2}, 1.72), .05) < .02 && q.z < -.2) return 4; }
      return p.y < 4.6 && p.y > -15. && abs(p.x) < 10.8 && p.z < ZF - 1.9 && p.z > 3. && length(p.xz) > 4. && (p.y > 0. || p.z < ZF - 1.4 + SL * p.y) && (p.z > R || p.y < 4.5) && length(p.xz) < R + 3. && p.y > -9. && p.z < ZF - 3.3 ? 11 : 1;
    }
    // Along a ray to the next thing, or 1e3.
    float march(vec3 o, vec3 d, float from, float to, int steps) {
      float f = from; for (int i = 0; i < steps; i++) { vec3 p = o + d * f; float w = world(p); if (w < .004 + f * 1e-5) return f; f += max(w * .92, .006); if (f > to || p.z > 40. || p.z < -2. || p.y > 40. || p.y < -34. || abs(p.x) > 34.) return 1e3; } return f;
    }
    vec3 normal(vec3 p, float e) { vec2 h = vec2(1, -1) * e; return normalize(h.xyy * world(p + h.xyy) + h.yyx * world(p + h.yyx) + h.yxy * world(p + h.yxy) + h.xxx * world(p + h.xxx)); }

    // ---- The street round it, as light and as what the gloss mirrors.
    vec3 around(vec3 d) {
      float a = atan(d.x, d.z), roof = .34 + .10 * floor(3. * noise(vec2(a * 1.7 + 3., 1.))) - .30 * smoothstep(.55, .25, abs(a + .75)) ; vec3 sky = mix(vec3(1.35, 1.22, 1.0), vec3(.42, .62, .95), smoothstep(0., .8, d.y));
      vec3 wall = mix(vec3(.20, .17, .15), vec3(.62, .47, .33), smoothstep(-.2, .9, a)) * (.8 + .4 * noise(vec2(a * 6., d.y * 3.))); vec2 w = abs(fract(vec2(a * 5., d.y * 7.)) - .5); wall = mix(wall, vec3(.34, .42, .48), smoothstep(.30, .22, max(w.x * 1.2, w.y)));
      wall += vec3(5.2, 4.5, 3.5) * (smoothstep(.12, .04, abs(a + 1.05)) * smoothstep(.06, .20, abs(fract(d.y * 4. + .3) - .5)) + .32 * smoothstep(.34, .0, abs(a - .95))); wall *= mix(.25, 1., smoothstep(.12, .30, abs(a + .62)));
      vec3 c = mix(wall, sky, smoothstep(roof - .03, roof + .03, d.y)); return mix(c, vec3(.30, .28, .25), smoothstep(.03, -.05, d.y));
    }
    vec3 sky(vec3 d) { return mix(mix(vec3(.34, .31, .28), vec3(.62, .60, .56), smoothstep(-.3, .25, d.y)), vec3(.62, .82, 1.12), smoothstep(.1, .8, d.y)) * (1. + .5 * smoothstep(.5, 1., dot(d, SUN))); }
    float leaves(vec3 p) { vec2 q = vec2(p.x + p.z * .85, p.y - p.z * .5) * .115 + vec2(.06, .10) * wind; float a = noise(q * 1.5 + 11.) * .5 + noise(q * 3.7 + 4.) * .3 + noise(q * 8. + 2.) * .2; return mix(.14, 1., smoothstep(.34, .50, a + .16 * smoothstep(9., -3., length((p.xy - vec2(-2., 1.)) * vec2(.7, .8))) + .02)); }
    vec3 warm(int is) { return is == 12 ? vec3(.3) : is == 6 ? vec3(.80, .74, .62) : is == 3 ? vec3(.8, .78, .7) : is == 7 ? vec3(.2, .22, .25) : is == 2 || is == 5 ? vec3(.5, .34, .13) : is == 11 ? vec3(.02) : is == 4 ? vec3(.02, .04, .12) : vec3(.50, .045, .10); }
  `;
const LOOK = `
    // ---- Stuff, close by: a colour, a height in cm, how much of a mirror.
    const vec3 PINK = vec3(.52, .040, .100), CREAM = vec3(.90, .86, .74);
    float runs(vec2 q, float gap) { float c = floor(q.x / gap), k = hash(vec2(c, 3.)), x = (fract(q.x / gap) - .5 - .5 * (hash(vec2(c, 9.)) - .5)) * gap, end = mix(.4, 5., k * k), y = q.y; float w = .07 + .05 * hash(vec2(c, 5.)); return exp(-x * x / (w * w)) * smoothstep(0., .5, y) * smoothstep(end + .1, end - .05, y) * (.45 + .9 * smoothstep(end - .7, end - .1, y)) * step(.45, hash(vec2(c, 21.))); }
    float chip(vec3 p, vec3 n) { float a = lumps(p * vec3(.42, .5, .42) + 5.) * .62 + lumps(p * 2.3 + 1.) * .38, lip = exp(-pow(length(vec2(p.y - .02, p.z - ZF + .9)) / .75, 2.)) * smoothstep(11.5, 8., abs(p.x)), low = smoothstep(-6.8, -8.6, p.y) * smoothstep(-9.2, -8.4, p.y); return a + .24 * lip + .055 * low; }
    float coat(vec3 p, vec3 n, out vec3 tone, out float shine) {
      float c = chip(p, n), broad = lumps(p * .16 + 20.), fine = lumps(p * 7.), h = 0.; shine = 1.; tone = PINK * (1. + .30 * (broad - .5)); tone = mix(tone, vec3(.76, .25, .29), .20 * smoothstep(.45, .75, lumps(p * vec3(.35, .12, .35) + 40.)));
      h += .030 * lump(p * vec3(1.5, .55, 1.5)) + .0032 * lump(p * vec3(6., 4.5, 6.)) + .0004 * lump(p * 17.);
      if (abs(n.z) < .55) h += 0.; else if (p.y < 4.5) h += .035 * runs(vec2(p.x + 40., (p.y > -9. ? -.4 : -8.5) - p.y), 1.9); else h += .035 * runs(vec2(p.x + 90., 15.4 - p.y), 2.3);
      // Raised letters are picked out in cream, by hand.
      if (show.x > .5 && p.y < -1.2 && p.y > -7.6 && n.z > .2) { float w = raised(vec2(p.x, p.y + 4.35)) + .05 * (lump(p * 5.) - .5); w = smoothstep(.0, .035, w); tone = mix(tone, CREAM * (.93 + .14 * broad), w); }
      // Three older coats, then iron. Each step of the chip lies a little deeper.
      const float L = .655; float e = .5 * (lump(p * 9.) - .5) * .03; c += e; float a = smoothstep(L, L + .004, c), b = smoothstep(L + .022, L + .026, c), g = smoothstep(L + .040, L + .044, c), r = smoothstep(L + .058, L + .066, c);
      tone = mix(tone, vec3(.36, .60, .50), a); tone = mix(tone, vec3(.70, .62, .42), b); tone = mix(tone, vec3(.05, .09, .20), g); tone = mix(tone, mix(vec3(.10, .055, .04), vec3(.26, .10, .04), fine), r);
      h -= .022 * a + .020 * b + .02 * g + .03 * r * (.6 + fine); shine = mix(shine, .35, a); shine = mix(shine, .10, r);
      // Street dirt in the hollows and a bloom of old polish.
      float grime = smoothstep(.45, .8, lumps(p * vec3(1.2, .35, 1.2) + 60.)); tone *= 1. - .16 * grime; shine *= 1. - .25 * grime; return h;
    }
    // Drops left by the rain: how the surface tilts, and how much there is of one.
    vec3 drops(vec3 p, vec3 n) {
      vec2 q = abs(n.y) > .75 ? p.xz : length(p.xz) < R + .5 || p.y > 13. ? vec2(atan(p.x, p.z) * R, p.y) : abs(n.x) > .75 ? p.zy : p.xy; vec3 best = vec3(0); float wet = smoothstep(.42, .60, lumps(p * .23 + 80.)) * smoothstep(.45, .75, max(n.z, n.y));
      for (int k = 0; k < 2; k++) { float C = k == 0 ? .62 : .27; vec2 g = floor(q / C); for (int i = 0; i < 9; i++) { vec2 c = g + vec2(i % 3 - 1, i / 3 - 1); float m = hash(c + 17. * float(k)), z = hash(c + 31.); if (m > .50 * wet) continue; vec2 e = q - (c + .5 + .6 * (vec2(hash(c + 3.), hash(c + 8.)) - .5)) * C; e.y *= e.y > 0. ? .8 : 1.05; float r = C * (.14 + .26 * z * z), l = length(e) / r; if (l < 1.) best = vec3(e / r * (.35 + .65 * l * l), smoothstep(1., .85, l)); } }
      return best;
    }
    vec3 at_sheet(vec2 origin, vec2 size, vec2 q, bool said, float lod) { vec2 u = (origin + clamp(q, .003, .997) * size) / ${ATLAS}.; vec3 c = said ? textureLod(words, u, lod).rgb : textureLod(blank, u, lod).rgb; return c * c * (.2 + .8 * c); }
    vec3 cosine(vec3 n) { float a = chance() * 2. * PI, z = chance() * 2. - 1.; return normalize(n + vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z) * .999); }
    vec3 day(vec3 p, vec3 n, bool shade) { vec3 l = normalize(SUN + .020 * (vec3(chance(), chance(), chance()) + vec3(chance(), chance(), chance()) - 1.)); float c = dot(n, l); if (c <= 0.) return vec3(0); if (shade && march(p + n * .02, l, .02, 60., 60) < 900.) return vec3(0); return SUNNY * c * leaves(p); }
    vec3 seen(vec3 o, vec3 d, int steps, bool mirror) {      // what a second ray meets
      float f = march(o, d, .02, 70., steps); if (f > 900.) return mirror ? around(d) + SUNNY * (22. * smoothstep(.9968, .9986, dot(d, SUN)) + 1.6 * smoothstep(.95, .998, dot(d, SUN))) : sky(d);
      vec3 p = o + d * f, n = normal(p, .02); int is = what(p); vec3 c = warm(is); if (mirror && is == 6) { vec3 q = post(p); vec2 u = vec2(q.x, -q.y) / lk.xy * .5 + .5; c = at_sheet(lk.z < 1.5 ? vec2(lk.z * 1024., 0.) : vec2(0, 740), lk.z < 1.5 ? vec2(1024, 731) : vec2(1024, 720), u, show.z > .5, 2.); }
      return c * (day(p, n, true) + sky(n) * .42);
    }
    void ray() {
      vec2 s = (at + (vec2(chance(), chance()) + vec2(chance(), chance()) - 1.) * 1.05 / 1080.) * 2. - 1.; s.y = -s.y; vec3 d = normalize(ahead + (right * s.x + up * s.y) * tan2);
      float a = chance() * 2. * PI, r = sqrt(chance()) * 1.5; vec3 o = eye + (right * cos(a) + up * sin(a)) * r; d = normalize(eye + d * focus / dot(d, ahead) - o);
      vec3 mist = vec3(0); float clear_ = 1.;
      float f = march(o, d, max((o.z - 36.) / -d.z, 0.), 260., 150);
      for (int i = 0; i < 12; i++) if (puff[i].w > .01) { vec3 e = puff[i].xyz - o; float m = dot(e, d), rr = puff[i].w; vec3 c = o + d * m - puff[i].xyz; if (m > f) continue; float k = exp(-dot(c, c) / (rr * rr) * 2.2) * smoothstep(.22, .80, lumps((c + float(i) * 7.) / rr * 1.1 + .4)) * 1.3 * shake; clear_ *= 1. - clamp(k, 0., .9); mist = mix(mist, vec3(1.0, .80, .60) * (.75 + .5 * dot(normalize(c + .1), SUN)), clamp(k, 0., .9)); }
      if (f > 900.) { vec2 q = d.xy / -d.z; vec3 c = textureLod(view, vec2(.5 + (q.x + .159) * 3.6, .5 - (q.y + .04) * 3.6), 0.).rgb; c *= c * 2.; float b = smoothstep(-.02, .02, q.x - bus) * smoothstep(.30, .26, q.x - bus) * smoothstep(-.052, -.032, q.y) * smoothstep(.066, .046, q.y); float pane = smoothstep(-.002, .014, q.y) * smoothstep(.046, .032, q.y); c = mix(c, mix(vec3(.62, .50, .22), vec3(.25, .33, .36), pane * .75), b); glow = c * 1.25 * clear_ + mist; far = 400.; return; }
      vec3 p = o + d * f, n = normal(p, .012); int is = what(p); far = f; facing = n; float lod = .6, shine = 1., rough = .0, F0 = is == 1 ? .075 : .04; vec3 tint = vec3(1);
      vec3 t1, a1 = normalize(abs(n.y) > .8 ? cross(n, vec3(0, 0, 1)) : cross(vec3(0, 1, 0), n)), a2 = cross(n, a1); vec3 inner = vec3(0);
      if (is == 1) {
        const float E = .03; float h = coat(p, n, paint, shine), x, hx = coat(p + a1 * E, n, t1, x), hy = coat(p + a2 * E, n, t1, x); vec3 m = normalize(n - (a1 * (hx - h) + a2 * (hy - h)) / E); vec3 w = drops(p, n); 
        if (w.z > 0.) { vec3 e1 = abs(n.y) > .75 ? vec3(1, 0, 0) : normalize(vec3(1, 0, 0) - n * n.x), e2 = abs(n.y) > .75 ? vec3(0, 0, 1) : normalize(vec3(0, 1, 0) - n * n.y); m = normalize(mix(m, normalize(n + (e1 * w.x + e2 * w.y) * 1.1), w.z)); inner = SUNNY * w.z * (mix(paint, vec3(.9, .8, .75), .25) * .75 * smoothstep(.25, .95, dot(w.xy, normalize(vec2(.66, -.55)))) + 2.2 * smoothstep(.20, .08, length(w.xy - vec2(-.24, .22)))); shine = 1.; paint *= 1. - .5 * w.z; }
        n = m;
      } else if (is == 11) { paint = vec3(.016, .013, .012); shine = .1; }
      else if (is == 2 || is == 5) {
        vec3 q = is == 2 ? lid(p) : roll(p).xyz; float wear = lumps(q * vec3(.5, .9, 1.) + 3.), b = noise(q.xy * vec2(3., 160.)) - .5; tint = mix(vec3(.42, .25, .09), vec3(.98, .68, .30), smoothstep(.25, .62, wear + .22 * smoothstep(2.4, 3.8, q.y))); float cut = is == 2 ? smoothstep(-.02, .03, textureLod(type_, vec2((q.x + 12.) / 24., (5.6 + clamp(q.y - .75, 0., 2.4)) / 8.), 0.).r) * step(.75, q.y) * step(q.y, 3.1) * show.y : 0.;
        n = normalize(n + a2 * b * .10 + (vec3(chance(), chance(), chance()) - .5) * .10); shine = 1. - .88 * cut; tint *= 1. - .7 * cut; paint = vec3(.0);
      } else if (is == 3 || is == 4) {
        vec3 q = roll(p); vec2 u = vec2(q.x, -q.y) / vec2(${PLATE[0]}, ${PLATE[1]}) + .5; 
        if (is == 3) { paint = at_sheet(vec2(1024, 740), vec2(1024, 501), u, show.y > .5, lod); vec2 e = vec2(${PLATE[0] / 2 - .82}, ${PLATE[1] / 2 - .82}), w = q.xy - sign(q.xy) * e; float k = length(w) + .55 * (noise(q.xy * 2.2 + 9.) - .5) + .25 * (noise(q.xy * 7.) - .5), id = hash(sign(q.xy) + 5.), rad = .42 + .5 * id; float edge = -rect(q.xy, vec2(${PLATE[0] / 2}, ${PLATE[1] / 2}), .8); k = min(k, edge + .9 * noise(q.xy * vec2(.9, 1.) + 30.) + .35 * noise(q.xy * 3.) + .05); float c = smoothstep(rad + .02, rad - .02, k), rust = smoothstep(rad - .10, rad - .3, k); paint = mix(paint, vec3(.05, .055, .08), c); paint = mix(paint, vec3(.26, .10, .035), rust); shine = 1. - .8 * c; paint *= mix(vec3(1), vec3(.80, .56, .36), .55 * smoothstep(rad + .9, rad, k) * (1. - c) * noise(q.xy * 4.)); paint *= .94 + .10 * lumps(vec3(q.xy, 4.)); n = normalize(n + a1 * (noise(q.xy * 1.6) - .5) * .05 + a2 * (noise(q.xy * 1.6 + 40.) - .5) * .05); F0 = .05; }
        else { float v = (q.y - HOLE.y) / 1.72, g = drum + (.5 - v * .465); float cell = floor(g); vec2 k = vec2((q.x - HOLE.x) / ${DIGIT[0]} + .5, fract(g)); cell = 10. - cell; if (cell < 0.) cell += 11.; paint = at_sheet(vec2(cell * 180., 1500.), vec2(180, 158), k, show.y > .5, lod); paint *= .35 + .65 * sqrt(max(0., 1. - v * v * .8)); n = normalize(n + vec3(0, v * .75, 0)); shine = .5; }
      } else if (is == 6) {
        vec3 q = post(p); vec2 u = vec2(q.x, -q.y) / lk.xy * .5 + .5; bool front = q.z > 0.; paint = at_sheet(lk.z < 1.5 ? vec2(lk.z * 1024., 0.) : vec2(0, 740), lk.z < 1.5 ? vec2(1024, 731) : vec2(1024, 720), front ? u : vec2(.01), show.z > .5, lod); 
        // Laid paper: fine ribs, a line every 2.4 cm, fibres; the flap at the back presses through, and corners get soft.
        const float E = .02; float h[3]; for (int i = 0; i < 3; i++) { vec2 w = q.xy + (i == 1 ? vec2(E, 0) : i == 2 ? vec2(0, E) : vec2(0)); float rib = sin(w.y * 2. * PI / .11), fold = abs(w.x) * lk.y / lk.x * .92 - w.y - .6, fold2 = abs(w.x) * lk.y / lk.x * .8 + w.y - .9; h[i] = .0007 * rib + .0035 * smoothstep(.05, .0, abs(fract(w.x / 2.4) - .5) * 2.4) * .3 + .006 * noise(w * 9.) + .035 * noise(w * .8 + lk.z * 9.) + .012 * smoothstep(-.05, .05, fold) + .009 * smoothstep(-.05, .05, fold2); }
        n = normalize(n - lm * vec3((h[1] - h[0]) / E, (h[2] - h[0]) / E, 0.) * (front ? 1. : -1.)); paint *= .95 + .08 * noise(q.xy * 31.) + .05 * (noise(q.xy * vec2(2., 9.)) - .5); paint *= .97 + .03 * sin(q.y * 2. * PI / .11); shine = .12;
      } else if (is == 7) {
        vec2 c = curve(p); vec3 q = (p - hp) * hm / HEAD; bool skull = length(q) < 2.9 && c.y > .8; vec3 ax = normalize(mix(bp[1] - bp[0], bp[2] - bp[1], c.y)); vec3 rad = normalize(p - mix(mix(bp[0], bp[1], c.y), mix(bp[1], bp[2], c.y), c.y)); vec3 e1 = normalize(cross(ax, vec3(.2, .3, 1.))), e2 = cross(ax, e1); float an = atan(dot(rad, e2), dot(rad, e1)), al = c.y * 13.; vec2 w = skull ? vec2(atan(q.y, q.z) * 1.7, -q.x * 1.1) * 3.4 : vec2(an * 6.2, al * 3.6);
        // Feathers lie like slates: each row covers the next one's roots. On the head they are as fine as velvet.
        w.y = -w.y; float row = floor(w.y), best = 0., id = .5; for (int i = -1; i <= 1; i++) { float rr = row + float(i), x = w.x + .5 * mod(rr, 2.) + .35 * hash(vec2(rr, 2.)), cc = floor(x); vec2 e = vec2(fract(x) - .5, w.y - rr); float tip = 1.5 - 3.4 * e.x * e.x + .12 * (noise(vec2(x * 11., rr)) - .5); if (e.y < tip) { best = clamp(e.y / tip, 0., 1.); id = hash(vec2(cc, rr)); break; } }
        float down = noise(vec2(w.x * 9., w.y * 1.6)) - .5, soft_ = skull ? .22 : .62; best = mix(.5, best, soft_); id = mix(.5, id, soft_);
        float us = max(dot(n, -d), 0.), f1 = us * 1.2 + c.y * .75 + .10 * id + .12 * best + .25 * lumps(p * .5); vec3 green = vec3(.022, .110, .080), mauve = vec3(.125, .035, .105), slate = vec3(.105, .125, .155); vec3 gleam = mix(green, mauve, smoothstep(.75, 1.15, f1)); gleam = mix(gleam, green, smoothstep(1.55, 1.85, f1)); float ring = skull ? smoothstep(-.6, -2.3, q.x + .5 * down) : smoothstep(1.0, .72, c.y + .10 * down);
        paint = mix(slate * (.95 + .2 * id), mix(slate * .5, gleam, .85) * (.85 + .3 * id), ring) * (.38 + .85 * smoothstep(.15, .95, best)) * (1. + .35 * down); if (skull) paint *= 1. - .25 * smoothstep(1.2, 2.2, q.x); vec3 sheen = gleam; n = normalize(n - ax * (skull ? 0. : 1.) * (best - .5) * .38 + e1 * (id - .5) * .14 + e1 * down * .30); shine = .5; tint = mix(vec3(1), sheen * 11., ring); F0 = mix(.03, .09, ring);
      } else if (is == 12) { vec3 q = (p - fp) * fm; float x = q.x / 2.2, y = q.y - .10 * x * x, barb = noise(vec2((q.x - 1.1 * abs(y)) * 16., y * 1.5)); paint = mix(vec3(.60, .60, .61), vec3(.075, .09, .115), smoothstep(-.8, -.2, x + .5 * (barb - .5))) * (.72 + .5 * barb); paint = mix(paint, vec3(.62, .57, .48), smoothstep(.06, .03, abs(y))); shine = .2; }
      else if (is == 8) { vec3 q = (p - hp) * hm / HEAD; paint = mix(vec3(.10, .085, .085), vec3(.045), smoothstep(2.6, 4.2, q.x)); float k = clamp((q.x - 1.7) / 3., 0., 1.); paint *= 1. - .8 * smoothstep(.05, .01, abs(q.y + .33 + .60 * k * k)) * smoothstep(1.7, 1.9, q.x); shine = .8; }
      else if (is == 9) { paint = vec3(.36, .33, .32) * (.8 + .3 * lumps(p * 6.)); n = normalize(n + (vec3(lump(p * 9.), lump(p * 9. + 5.), lump(p * 9. + 9.)) - .5) * .3); shine = .1; }
      else { vec3 q = (p - hp) * hm / HEAD, c = q - vec3(.75, .42, sign(q.z) * 1.42), look_ = normalize(vec3(.42, .02, sign(q.z))); c -= look_ * dot(c, look_); float l = length(c) / .62; float iris = smoothstep(.40, .44, l); paint = mix(vec3(.008), mix(vec3(.95, .42, .03), vec3(.72, .10, .02), smoothstep(.42, .72, l) * .8 + .3 * noise(vec2(atan(c.y, c.x) * 9., l * 3.))), iris); paint = mix(paint, vec3(.30, .20, .19) * (.7 + .5 * noise(c.xy * 30.)), smoothstep(.74, .78, l)); if (abs(c.y - .06) > mix(.8, .02, blink)) paint = vec3(.22, .19, .20); shine = l < .74 && blink < .5 ? 1.6 : .1; }
      hint = max(dot(n, SUN), 0.) * leaves(p) + .1;
      vec3 straight = day(p, n, true); inner *= min(1., straight.r); light = straight + seen(p + n * .02, cosine(n), 34, false);
      // The gloss: one ray that is thrown back.
      if (shine > .02) { vec3 e = reflect(d, n); if (dot(e, facing) < .02) e = normalize(e + facing * (.04 - dot(e, facing))); float F = F0 + (1. - F0) * pow(1. - max(dot(n, -d), 0.), 5.); if (is == 2 || is == 5) { glow = min(seen(p + facing * .03, e, 40, true), vec3(is == 2 && flap < -.3 ? .8 : 9.)) * tint * shine * (.75 + .25 * F); } else { if (is == 6 || is == 7 || is == 9 || is == 12) e = normalize(e + cosine(n) * .6); glow = min(seen(p + facing * .03, e, 40, true), vec3(9.)) * F * shine * tint; } }
      glow += inner; light *= clear_; glow = glow * clear_ + mist;
    }
    vec3 finish(vec3 v) {
      vec2 px = at * 1080., c = at - .5; v *= (1. - .55 * dot(c, c)) * .66; v = v * (2.51 * v + .03) / (v * (2.43 * v + .59) + .14); v = pow(clamp(v, 0., 1.), vec3(1. / 2.2));
      v = mix(v, v * v * (3. - 2. * v), .22); float g = dot(v, vec3(.3, .6, .1)); v = mix(vec3(g), v, .90); g = hash(px * .73 + seed * 91.7) + hash(floor(px / 2.) + seed * 37.1) - 1.; float m = dot(v, vec3(.33)); return .020 + .955 * (v + g * .036 * (.25 + 2. * m * (1. - m)));
    }`;

// ---------------------------------------------------------------- the graphics card

const canvas = document.querySelector("#film"), gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false }), whole = gl.drawArrays.bind(gl), TILE = 8;
// One picture is a lot of work, and a card that is busy for too long is taken away. So it is drawn in strips.
gl.drawArrays = (...what) => { gl.enable(gl.SCISSOR_TEST); for (let i = 0; i < TILE * 4; i++) { gl.scissor(0, i * S / TILE / 4, S, S / TILE / 4 + 1); whole(...what); gl.finish(); } gl.disable(gl.SCISSOR_TEST); };
const film = stage.rays(canvas, WORLD + LOOK, { few: 8, many: 16 });
function picture(source, mips = true) {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE31); gl.bindTexture(gl.TEXTURE_2D, t); if (source instanceof Float32Array) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, FW, FH, 0, gl.RED, gl.FLOAT, source); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  if (mips) gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t;
}
const PICTURES = { words: picture(sheet(true)), blank: picture(sheet(false)), type_: picture(relief(), false), view: picture(street()) };

// ---------------------------------------------------------------- who does what, when: on twos, twelve drawings a second

const rad = Math.PI / 180, SLOPE = Math.atan(.25), HIGH = 5.4;
// The letter: x, how far its middle stands over the lip, turned by, leaning.
const FIRST = [[0, [-.4, 5.2, -3, 0]], [.5, [-.4, 5.2, -3, 0]], [.67, [-.3, 2.6, 1.5, 0]], [.92, [-.3, 2.6, 1.5, 0]], [1.08, [-.2, -.6, -1, 0]], [1.33, [-.2, -.2, -2, 0]], [1.5, [0, -3.5, 0, 0]], [1.6, [0, -8.5, 0, 0]]];
const AGAIN = [[4.7, [2.0, -9, 24, 0]], [PEEK, [2.0, -5.4, 24, 0]], [5.0, [2.0, -4.6, 24, 0]], [5.08, [2.4, -4.5, 29, 0]], [5.25, [2.4, -4.5, 29, 0]], [5.33, [1.8, -4.6, 19, 0]], [5.5, [1.8, -4.6, 19, 0]], [5.6, [1.4, -2.0, 14, 0]], [5.8, [1.4, -2.0, 15, 0]], [5.95, [.4, 1.6, -6, 0]], [6.2, [.4, 1.5, -5, 0]], [6.4, [-.6, 5.6, 4, 0]], [6.6, [-.6, 5.2, 2.5, 0]], [8.33, [-.6, 5.2, 2.5, 0]], [8.5, [-.4, 5.8, 6, 0]], [8.7, [.6, 14, 14, 6]], [8.95, [2, 32, 22, 12]]];
const OTHER = [[9.7, [-1, -8, -9, 0]], [9.9, [-1.2, 4.6, -9, 0]], [10.05, [-1.2, 3.9, -6.5, 0]], [10.2, [-1.2, 4.1, -7, 0]]];
function letter(t) {
  const which = t < 3 ? 0 : t < 9.3 ? 1 : 2, [x, y, turn, lean] = keys(t, [FIRST, AGAIN, OTHER][which]), size = which === 2 ? BLUE : FRONT, a = SLOPE + lean * rad, r = turn * rad;
  const U = [1, 0, 0], V = [0, cos(a), sin(a)], N = [0, -sin(a), cos(a)], c = cos(r), s = sin(r), u = add(U.map((k) => k * c), V, s), v = add(U.map((k) => k * -s), V, c);
  return { lp: [x, y * cos(SLOPE), 18.5 + y * sin(SLOPE)], lm: [...u, ...v, ...N], lk: [size[0] / 2, size[1] / 2, y < -7.9 || y > 30 ? -1 : which, .0022], y };
}
const FLAP = [[0, .02], [.5, .02], [.58, .5], [.75, .06], [.92, .06], [1.0, .55], [1.17, .1], [1.42, .1], [1.5, .65], [1.6, .6], [1.72, -.42], [1.8, .1], [1.88, -.26], [1.98, -.2],
  [2.9, -.2], [3.0, -.08], [3.25, -.1], [3.33, -.2], [COUGH - .25, -.2], [COUGH - .08, .28], [COUGH, -.95], [COUGH + .17, .1], [COUGH + .25, -.3], [COUGH + .33, -.2], [4.65, -.2], [PEEK, .3], [5.0, .08], [5.5, .06], [5.58, .4], [5.8, .06], [5.95, .4], [6.2, .05], [6.4, .3], [6.6, .04], [8.5, .04], [8.62, -.4], [8.72, .1], [8.8, -.28], [8.9, -.2], [9.68, -.2], [9.8, .6], [9.95, .03]];
// The pigeon: where its head is, which way its beak points (0 right, 90 up), how far it is turned to us.
const GONE = [9, 28, 24, -120, 0], BIRD = [[2.4, GONE], [2.6, [8.6, 13.2, 26, -128, 6]], [2.9, [8.6, 13.2, 26, -128, 6]], [3.0, [7.6, 12.4, 26, -150, 10]], [3.35, [7.6, 12.4, 26, -150, 10]], [3.45, [6.6, 10.8, 26.5, -122, 4]], [COUGH, [6.6, 10.6, 26.5, -122, 4]], [COUGH + .16, [9, 18, 24, -80, 30]], [COUGH + .3, GONE],
  [7.3, GONE], [7.5, [10.6, 14.4, 27, -158, 8]], [7.85, [10.6, 14.4, 27, -158, 8]], [7.95, [10.4, 14.0, 27, -140, 20]], [8.17, [10.6, 14.4, 27, -140, 20]], [8.25, [10.2, 13.4, 24, -128, 0]], [8.5, [10.3, 14.0, 24, -128, 0]], [8.7, [11.6, 22, 26, -118, 0]], [8.95, [13, 40, 28, -110, 0]], [9.2, GONE],
  [10.6, GONE], [10.8, [8.8, 13.6, 26, -140, 8]], [11.3, [8.8, 13.6, 26, -140, 8]], [11.42, [8.6, 12.7, 26, -176, 4]]];
const TIP = [4.6, -.86, .1].map((v) => v * 1.5), GRIP = [6.6, 5.95, .1], HOLD = [8.25, 9.2];
function fowl(t) {
  const [x, y, z, a, b, c = 0] = keys(t, BIRD), f = [cos(a * rad) * cos(b * rad), sin(a * rad) * cos(b * rad), sin(b * rad)], s0 = unit(cross(f, [sin(a * rad), -cos(a * rad), 0])), u0 = cross(s0, f), u = add(u0.map((v) => v * cos(c * rad)), s0, sin(c * rad)), side = cross(f, u);
  const on = (p, q) => p.map((v, i) => v + 1.5 * (f[i] * q[0] + u[i] * q[1] + side[i] * q[2])); let h = [x, y, z];
  if (t >= HOLD[0] && t < HOLD[1]) { const l = letter(t), g = l.lp.map((v, i) => v + l.lm[i] * GRIP[0] + l.lm[3 + i] * GRIP[1] + l.lm[6 + i] * GRIP[2]); h = g.map((v, i) => v - f[i] * TIP[0] - u[i] * TIP[1]); }
  const lift = max(0, h[1] - 18); return { hp: h, hm: [...f, ...u, ...side], bp: [11, 27 + lift, 17, h[0] + 2.5, 21.5 + max(0, h[1] - 16), h[2] + 1.5, ...on(h, [-1.0, -.6, 0])], bird: h[1] < 40 && t > 2.3 && (t < 4.5 || t > 7.2) ? 1 : 0 };
}
// The cough: twelve puffs of forty years of dust.
function cough(t) {
  const p = t - COUGH, any = dice(31), out = []; for (let i = 0; i < 12; i++) { const a = (i + any()) / 12, b = any(), k = 1 - exp(-p * (4 + 3 * b)); out.push(-8.5 + 17 * a + (a - .5) * 9 * k, .6 + 3.4 * k * b - p * p * .7, 20.5 + 8 * k * (.4 + b), p > -.01 && p < 1.8 ? 1.5 + (2 + 2.6 * b) * k : 0); } return { puff: out, shake: exp(-max(0, p) * 2.8) * min(1, .55 + p * 5) };
}
// It rocks as it falls: slow at the end of each swing, quick through the middle.
function plume(t) {
  const p = t - 8.92, a = p * 3.5; if (p < 0 || p > 3) return { fp: [0, 99, 0], fm: [1, 0, 0, 0, 1, 0, 0, 0, 1] };
  const tilt = -.75 * cos(a) - .1, spin = .5 + .4 * sin(a * .5), f = [cos(tilt), sin(tilt), 0], n = unit([-sin(tilt) * cos(spin), cos(tilt) * cos(spin), sin(spin) * 1.6]), up = cross(n, f);
  return { fp: [12.6 + 2.4 * sin(a), 22.5 - 15.5 * p + .9 * cos(2 * a), 27], fm: [...f, ...up, ...n] };
}
// The figure goes over with a jerk, and a little too far.
const wheel = (t) => { const n = 10 - left(t), p = t - DROP - n; return n === 0 ? 0 : n - 1 + (t >= DROP + 11 ? 1 : keys(p, [[0, 0], [.04, .55], [.13, 1.09], [.21, 1]])); };

// The whole box jumps a little when the flap falls, when the letter lands and when it coughs.
const JOLT = [[1.75, .09], [2.0, .06], [COUGH, .22], [COUGH + .25, .06], [6.42, .06], [8.67, .05], [9.83, .16]], jolt = (t) => JOLT.reduce((a, [at, k]) => { const p = t - at; return p < -.01 || p > .4 ? a : a + k * exp(-p * 9) * cos(p * 38); }, 0);
const EYE = [27, 7, 170];
stage.draw((t) => {
  const T = floor(t * 12 + 1e-4) / 12, d = T < 5 / 12 ? T : max(5 / 12, T - WAIT), push = soft(t / stage.duration), jump = jolt(d), to = [4.2 + jump * .4, mix(-.9, -.4, push) - jump, 18], eye = add(to, EYE), ahead = unit(EYE.map((x) => -x)), right = unit(cross(ahead, [0, 1, 0])), up = cross(right, ahead);
  const l = letter(d), show = [0, 0, 0, 0];
  stage.says("UNDO SEND", () => { show[0] = 1; }); stage.says(`Next collection in ${left(d)} seconds`, () => { show[1] = 1; }); if (l.lk[2] >= 0 && l.y > 0) stage.says(["To everyone", "To Ben", "To my ex"][l.lk[2]], () => { show[2] = 1; }); else show[2] = 1;
  film({ ...PICTURES, eye, right, up, ahead, tan2: mix(22, 20.6, push) / hypot(...EYE), focus: hypot(...EYE) - 1.5, lp: l.lp, lm: l.lm, lk: l.lk, flap: keys(d, FLAP), drum: wheel(d), wind: sin(T * .9) + .4 * sin(T * 2.3 + 1), ...fowl(d), ...cough(d), ...plume(d), blink: d > 11.95 && d < 12.1 ? 1 : 0, bus: mix(-.02, -.85, ramp(d, 1.7, 4.4)), show, seed: floor(t * stage.fps + .01) % 97 + 1 });
  gl.finish(); if (gl.isContextLost()) throw new Error("the graphics card went away");
  const dot = new Uint8Array(4); gl.readPixels(1060, 1000, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (dot[0] + dot[1] + dot[2] < 12) throw new Error("a frame came out black");
});

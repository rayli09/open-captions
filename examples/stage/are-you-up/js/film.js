// ---------------------------------------------------------------- the night, take by take
// A take: thumb down, the words with the second each is heard, thumb up. `lies` is where on the bed
// it ends up: x, y from the middle of the phone, and how it is turned, in degrees.
const TAKES = [
  { from: 1.2, till: 5.6, lies: [-330, -1010, -13], lines: [["Hey.", 1.47], ["It's", 2.52, "me.", 2.72], ["I", 3.84, "know", 3.98, "it's", 4.26, "late.", 4.45]] },
  { from: 6.4, till: 12.1, lies: [345, -985, 8], lines: [["About", 6.7, "Sunday.", 7.08], ["I", 8.17, "was", 8.3, "wrong.", 8.46], ["And", 9.45, "I", 9.65, "knew", 9.78, "it", 9.98], ["while", 10.32, "I", 10.55, "was", 10.7], ["saying", 10.89, "it.", 11.28]] },
  { from: 12.85, till: 16.9, lies: [-345, 985, 7], lines: [["Okay.", 13.11], ["You", 13.89, "were", 14.05, "right.", 14.2], ["Don't", 15.24, "get", 15.53], ["used", 15.72, "to", 15.88, "it.", 15.98]] },
  { from: 17.6, till: 20.5, lies: [560, 120, 82], lines: [["0:02", 20.5]] },
  { from: 21.3, till: 26.8, slow: 2.3, lies: [395, 1020, -9], lines: [["I", 21.78, "miss", 21.92, "you,", 22.2], ["you", 22.8, "idiot.", 22.98]] },
  { from: 29.5, till: 31.0, sent: true, lines: [["You", 29.9, "up?", 30.06]] },
  { from: 41.0, till: 41.8, his: true, lines: [["No.", 41.0]] },
];
const HIM = "Jonas", BEGUN = [[34.6, 36.1], [36.9, 38.7], [39.4, 40.6]];   // he records, and stops, and records
const SLEEP = [32.1, 34.4];                                                // the phone goes dark by itself, and wakes
const CLOCK = [[0, "02:14"], [6, "02:15"], [12.5, "02:16"], [17.3, "02:17"], [21, "02:18"], [29, "02:21"], [34.4, "02:22"]];
const MINE = [1, .21, .085], HIS = [.16, 1, .50], IDLE = [.42, .5, .72];    // the colour of each light
const CAMERA = [[0, 1.5, 0, -20], [5.6, 1.5, 0, -20], [7.0, 1.32, 0, -20], [12.1, 1.32, 0, -20], [13.4, 1.18, 0, -10], [16.9, 1.18, 0, -10], [18.0, 1.1, 0, 0], [20.5, 1.1, 0, 0], [21.6, 1.2, 0, 0], [26.6, 1.3, 0, -20], [29.2, 1.0, 0, 0], [31.4, .98, 0, 0], [33.6, .715, 0, 0], [34.5, .715, 0, 0], [36.4, 1.0, 0, -70], [39.8, 1.04, 0, -80], [41.0, 1.2, -10, -130], [44.5, 1.25, -14, -140]];

// ---------------------------------------------------------------- small tools
const W = 1080, H = 1920, HALF = [900, 1600];            // the bed that is worked out, in the phone's points
const TILT = -5 * Math.PI / 180, PHONE = [310, 650];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const mix = (a, b, p) => a + (b - a) * p, part = (t, a, b) => clamp((t - a) / (b - a));
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const FONT = (size, weight = 600) => `${weight} ${size}px ui-rounded, "SF Pro Rounded", "Avenir Next", sans-serif`;
const recording = (t) => TAKES.find((k) => !k.his && t >= k.from && t < k.till);

// ---------------------------------------------------------------- the bed: a sheet with too much cloth in it
// Points held together by threads a little longer than the space they have, so that the cloth must rise in
// folds. It falls, lies on the bed, and is pressed flat where the phone lies.
function sheet() {
  // What it lies on is a duvet: hills as broad as a hand, sunk where the phone is, so that its light has slopes to climb.
  const FX = 181, FY = 321, floor = new Float32Array(FX * FY), hills = Array.from({ length: 34 }, () => [(rnd() * 2 - 1) * 950, (rnd() * 2 - 1) * 1650, 130 + rnd() * 190, 30 + rnd() * 95, rnd() * 3.14, 1 + rnd() * 1.6]);
  for (let i = 0; i < floor.length; i++) { const x = ((i % FX) / (FX - 1) * 2 - 1) * HALF[0], y = ((i / FX | 0) / (FY - 1) * 2 - 1) * HALF[1], c = Math.cos(TILT), s = Math.sin(TILT), a = Math.max(0, Math.abs(x * c + y * s) - PHONE[0]), b = Math.max(0, Math.abs(y * c - x * s) - PHONE[1]), far = Math.hypot(a, b); let z = 0;
    for (const [hx, hy, r, h, turn, long] of hills) { const dx = x - hx, dy = y - hy, u = (dx * Math.cos(turn) + dy * Math.sin(turn)) / long, v = dy * Math.cos(turn) - dx * Math.sin(turn); z += h * Math.exp(-(u * u + v * v) / r / r); }
    floor[i] = (z * .8 + 30) * smooth(far / (230 + 110 * Math.sin(x / 210 + 1) * Math.sin(y / 260 + .6)) + .24 + .16 * Math.sin(y / 150 + x / 330 + 2) * Math.sin(y / 67 - x / 120)); }
  const ground = (x, y) => floor[clamp(Math.round((y / HALF[1] * .5 + .5) * (FY - 1)), 0, FY - 1) * FX + clamp(Math.round((x / HALF[0] * .5 + .5) * (FX - 1)), 0, FX - 1)];
  const under = (x, y) => { const c = Math.cos(TILT), s = Math.sin(TILT), a = Math.abs(x * c + y * s) - PHONE[0] - 6, b = Math.abs(y * c - x * s) - PHONE[1] - 6; return a < 0 && b < 0; };
  let nx = 61, ny = 108, X, Y, Z;
  const grid = (n, m) => [new Float32Array(n * m), new Float32Array(n * m), new Float32Array(n * m)];
  const relax = (steps, rounds, more, stiff) => {
    const n = nx * ny, sx = 2 * HALF[0] * 1.06 / (nx - 1), sy = 2 * HALF[1] * 1.06 / (ny - 1), P = [X.slice(), Y.slice(), Z.slice()];
    const pull = (a, b, rest, k, push) => { const dx = X[b] - X[a], dy = Y[b] - Y[a], dz = Z[b] - Z[a], d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6; if (push && d > rest) return; const f = (d - rest) / d * k * .5; X[a] += dx * f; Y[a] += dy * f; Z[a] += dz * f; X[b] -= dx * f; Y[b] -= dy * f; Z[b] -= dz * f; };
    for (let s = 0; s < steps; s++) {
      const grow = 1 + (more - 1) * Math.min(1, (s + 1) / steps * 1.6), rx = sx * grow, ry = sy * grow, diag = Math.hypot(rx, ry);
      for (let i = 0; i < n; i++) { const vx = (X[i] - P[0][i]) * .9, vy = (Y[i] - P[1][i]) * .9, vz = (Z[i] - P[2][i]) * .9 - .35; P[0][i] = X[i]; P[1][i] = Y[i]; P[2][i] = Z[i]; X[i] += vx; Y[i] += vy; Z[i] += vz; }
      for (let r = 0; r < rounds; r++) {
        for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const i = y * nx + x;
          if (x < nx - 1) pull(i, i + 1, rx, 1); if (y < ny - 1) pull(i, i + nx, ry, 1);
          if (x < nx - 1 && y < ny - 1) { pull(i, i + nx + 1, diag, .35); pull(i + 1, i + nx, diag, .35); }
          if (x < nx - 2) pull(i, i + 2, rx * 2, stiff, true); if (y < ny - 2) pull(i, i + 2 * nx, ry * 2, stiff, true); }
        for (let i = 0; i < n; i++) { const x = i % nx, y = i / nx | 0; if (x === 0 || x === nx - 1) X[i] = (x / (nx - 1) * 2 - 1) * HALF[0] * 1.06; if (y === 0 || y === ny - 1) Y[i] = (y / (ny - 1) * 2 - 1) * HALF[1] * 1.06;
          const low = ground(X[i], Y[i]); if (Z[i] < low) { Z[i] = low; X[i] = mix(X[i], P[0][i], .3); Y[i] = mix(Y[i], P[1][i], .3); } if (under(X[i], Y[i]) && Z[i] > 2) Z[i] = mix(Z[i], 2, .5); }
      }
    }
  };
  [X, Y, Z] = grid(nx, ny);
  const bumps = Array.from({ length: 60 }, () => [(rnd() * 2 - 1) * 1000, (rnd() * 2 - 1) * 1700, 60 + rnd() * 160, rnd() * 46, rnd() * 3.14, 1 + rnd() * 3]);
  for (let i = 0; i < nx * ny; i++) { X[i] = ((i % nx) / (nx - 1) * 2 - 1) * HALF[0] * 1.06; Y[i] = ((i / nx | 0) / (ny - 1) * 2 - 1) * HALF[1] * 1.06;
    for (const [bx, by, r, h, a, long] of bumps) { const dx = X[i] - bx, dy = Y[i] - by, u = (dx * Math.cos(a) + dy * Math.sin(a)) / long, v = dy * Math.cos(a) - dx * Math.sin(a); Z[i] += h * Math.exp(-(u * u + v * v) / r / r); } Z[i] += ground(X[i], Y[i]); }
  relax(170, 6, 1.125, 1);
  // Twice as fine, and again.
  for (const [steps, rounds, more, stiff] of [[34, 6, 1.10, 1], [8, 5, 1.085, 1]]) { const mx = nx * 2 - 1, my = ny * 2 - 1, G = grid(mx, my), at = (A, x, y) => { const x0 = x >> 1, y0 = y >> 1, x1 = x0 + (x & 1), y1 = y0 + (y & 1); return (A[y0 * nx + x0] + A[y0 * nx + x1] + A[y1 * nx + x0] + A[y1 * nx + x1]) / 4; };
    for (let y = 0; y < my; y++) for (let x = 0; x < mx; x++) { const i = y * mx + x; G[0][i] = at(X, x, y); G[1][i] = at(Y, x, y); G[2][i] = at(Z, x, y) + (rnd() - .5) * .3; }
    [X, Y, Z] = G; nx = mx; ny = my; relax(steps, rounds, more, stiff); }
  return { X, Y, Z, nx, ny };
}

// ---------------------------------------------------------------- the words of each take, once and for all
// One layer for each: red is ink, green says which word it belongs to, so that the shader can show each when it is said.
const SW = 1240, SH = 1240, UNIT = 2;                     // a layer is 620 points square
const starts = new Float32Array(7 * 16).fill(1e3);
const layers = TAKES.map((take, k) => {
  const c = new OffscreenCanvas(SW, SH), g = c.getContext("2d", { willReadFrequently: true }); g.fillStyle = "#000"; g.fillRect(0, 0, SW, SH); g.scale(UNIT, UNIT); g.globalCompositeOperation = "lighter"; g.textBaseline = "alphabetic";
  const quiet = k === 3, size = quiet ? 64 : take.sent ? 74 : take.his ? 150 : 82, step = size * 1.1, left = 34, n = take.lines.length, bars = 60, top = 310 - ((n - 1) * step + (n ? bars : 0)) / 2 + size * .33; let index = 0; g.font = FONT(size, 700);
  take.words = []; take.wide = Math.max(...take.lines.map((l) => g.measureText(l.filter((_, i) => i % 2 === 0).join(" ")).width));
  take.lines.forEach((line, row) => { let x = left; for (let i = 0; i < line.length; i += 2) { const word = line[i], wide = g.measureText(word).width, y = top + row * step; starts[k * 16 + index] = Math.round(line[i + 1] * stage.fps) / stage.fps;
    g.fillStyle = "#f00"; g.fillText(word, x, y); g.fillStyle = `rgb(0,${index * 16 + 8},0)`; const edge = i ? x - 6 : 0; g.fillRect(edge, y - size * .84, x + wide + size * .25 - 6 - edge, row < n - 1 ? step : size * .84 + bars - 12); take.words.push([word, starts[k * 16 + index]]); x += wide + size * .25; index++; } });
  // The bars under them: how loud it was. They come from left to right, as it is recorded.
  const y = n ? top + (n - 1) * step + bars + 12 : 310, long = take.sent ? 230 : 540, count = Math.round(long / 9), over = take.till - take.from; g.fillStyle = `rgb(0,${15 * 16 + 8},0)`; g.fillRect(0, y - 24, 620, 60); g.fillStyle = "#c00";
  if (!take.his) for (let i = 0; i < count; i++) { const t = take.from + (i + .5) / count * over, h = (quiet ? 5 : 3) + 40 * Math.max(0, stage.loud(t) - .35) * (.55 + .45 * Math.abs(Math.sin(i * 2.7 + k))); g.beginPath(); g.roundRect(left + i / count * long, y - h / 2, 4.6, h, 2.3); g.fill(); }
  return c;
});

// ---------------------------------------------------------------- what else is on the phone
const ui = new OffscreenCanvas(1240, 2600), pen = ui.getContext("2d"); let shown = "";
function interfaceAt(t) {
  const take = recording(t), secs = take ? Math.floor(t - take.from) : -1, busy = BEGUN.some(([a, b]) => t >= a && t < b), clock = CLOCK.findLast(([at]) => t >= at)[1], sent = t > 31.3, got = t >= 40.8, key = [secs, busy, clock, sent, got].join();
  if (key === shown) return false; shown = key; const g = pen; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1240, 2600); g.setTransform(2, 0, 0, 2, 620, 1300);
  const say = (text, x, y, size, colour, align = "center", weight = 600) => { g.font = FONT(size, weight); g.textAlign = align; g.fillStyle = colour; g.fillText(text, x, y); };
  say(clock, 0, -572, 27, "#8d93a8"); say(HIM, 0, -508, 48, "#dfe3ee"); say(got ? "here" : busy ? "awake" : "last seen 02:11", 0, -468, 25, busy || got ? "#5fd9a0" : "#6d7387");
  // His last one, from Sunday.
  g.fillStyle = "#3f7d62"; for (let i = 0; i < 34; i++) { const h = 5 + 30 * Math.abs(Math.sin(i * 1.7) * Math.sin(i * .37 + .6)); g.beginPath(); g.roundRect(-262 + i * 8.4, -392 - h / 2, 4.6, h, 2.3); g.fill(); } say("Sunday  0:41", 40, -384, 25, "#5b6f68", "left");
  if (busy) say(`${HIM} is recording …`, -262, 40, 47, "#7df0b9", "left", 700); if (sent) say("sent", 262, -168, 24, "#75665f", "right");
  if (take) { say(`0:0${secs}`, 0, 372, 40, "#ffd9cb"); say("slide to delete", 0, 598, 27, "#a5796a"); } else if (!sent) say("hold to talk", 0, 598, 27, "#6d7387");
  return true;
}

// ---------------------------------------------------------------- light
const gl = document.getElementById("film").getContext("webgl2", { antialias: false, preserveDrawingBuffer: true }); gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear");
const program = (vs, fs) => { const p = gl.createProgram(); for (const [kind, code] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(kind); gl.shaderSource(s, "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2DArray;\n" + code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.log(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.log(gl.getProgramInfoLog(p)); const u = {}; return { p, at: (n) => u[n] ??= gl.getUniformLocation(p, n) }; };
const texture = (w, h, inside = gl.RGBA16F, type = gl.HALF_FLOAT) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, gl.RGBA, type, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
const into = (...list) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); list.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0)); gl.drawBuffers(list.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f; };
const bind = (unit, x, kind = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind, x); };
const FULL = "in vec2 p; out vec2 at; void main() { at = p; gl_Position = vec4(p * 2. - 1., 0, 1); }";
const square = gl.createVertexArray(); gl.bindVertexArray(square); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const BW = 900, BH = 1600, COLS = 3, ROWS = 8;
const PLACE = `const vec2 HALF = vec2(${HALF}.), PH = vec2(${PHONE}.); mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }\n`.replace(/(\d+),(\d+)\./g, "$1.,$2.");

// The cloth seen from above: how high it is, then smoothed a little.
const high = texture(BW, BH, gl.RGBA32F, gl.FLOAT), even = texture(BW, BH, gl.RGBA32F, gl.FLOAT);
{ const { X, Y, Z, nx, ny } = sheet(), points = new Float32Array(nx * ny * 3), list = new Uint32Array((nx - 1) * (ny - 1) * 6); let k = 0;
  for (let i = 0; i < nx * ny; i++) { points[i * 3] = X[i]; points[i * 3 + 1] = Y[i]; points[i * 3 + 2] = Z[i]; }
  for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) { const i = y * nx + x; list.set([i, i + 1, i + nx, i + 1, i + nx + 1, i + nx], k); k += 6; }
  const raise = program(PLACE + "in vec3 p; out float z; void main() { z = p.z; gl_Position = vec4(p.xy / HALF, -p.z / 1000., 1); }", "in float z; out vec4 o; void main() { o = vec4(z, 0, 0, 1); }"), mesh = gl.createVertexArray();
  const f = into(high); gl.bindVertexArray(mesh); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, list, gl.STATIC_DRAW);
  const deep = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, deep); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, BW, BH); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, deep);
  gl.viewport(0, 0, BW, BH); gl.useProgram(raise.p); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, list.length, gl.UNSIGNED_INT, 0); gl.disable(gl.DEPTH_TEST);
  const blur = program(FULL, HASH + CREASE + "in vec2 at; out vec4 o; uniform sampler2D high; void main() { vec2 e = 1. / vec2(textureSize(high, 0)); float s = 0., w = 0.; for (int y = -14; y <= 14; y++) for (int x = -14; x <= 14; x++) { float k = exp(-float(x * x + y * y) / 34.); s += k * texture(high, at + vec2(x, y) * e).r; w += k; } vec2 q = at * vec2(1800, 3200); float small = soft(q / 40.) * 1.2, much = smoothstep(.25, .75, soft(q / 330. + 7.)); o = vec4(s / w + small + (crease(q, 250., 3.) * 15. + crease(q + 91., 140., 7.) * 9.) * (.4 + .9 * much) + crease(q + 37., 74., 11.) * 4.5 * much, 0, 0, 1); }");
  into(even); gl.bindVertexArray(square); gl.useProgram(blur.p); bind(0, high); gl.uniform1i(blur.at("high"), 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
// How much of each of 24 pieces of the screen every spot of the bed can see, and of the window. This never
// changes, so it is worked out once, with shadows; a frame only adds the pieces up in their colours.
const seen = Array.from({ length: 7 }, () => texture(BW, BH));
{ const look = program(FULL, HASH + PLACE + `in vec2 at; layout(location = 0) out vec4 o[7]; uniform sampler2D high; uniform float pass;
    float up(vec2 q) { return texture(high, q / HALF * .5 + .5).r; }
    void main() { vec2 q = (at * 2. - 1.) * HALF; float z = up(q), e = 2.2; vec3 n = normalize(vec3(up(q - vec2(e, 0)) - up(q + vec2(e, 0)), up(q - vec2(0, e)) - up(q + vec2(0, e)), 2. * e));
      vec4 a[6];
      for (int k = 0; k < 24; k++) { vec2 j = vec2(hash(gl_FragCoord.xy + pass * 17. + float(k)), hash(gl_FragCoord.yx + pass * 31. + float(k) * 3.)), s = ((vec2(k % 3, k / 3) + j) / vec2(3, 8) * 2. - 1.) * PH * .95; s = turn(${TILT}) * s;
        vec3 d = vec3(s, 13.) - vec3(q, z + 1.); float r = length(d); d /= r; float f = max(dot(n, d), 0.) * max(-d.z, 0.) * 40000. / (r * r + 900.); 
        if (f > 1e-5) { float open = 1.; for (int i = 1; i < 26; i++) { float g = (float(i) - hash(gl_FragCoord.xy + float(i + k) + pass)) / 25.; g *= g; vec3 at3 = vec3(q, z + 1.) + d * r * g * .98; open = min(open, 1. - smoothstep(0., 5., up(at3.xy) - at3.z)); } f *= open; }
        a[k / 4][k % 4] = f; }
      // the window: a little moon from the upper left, and the sky above, less of it in the folds
      vec3 m = normalize(vec3(-.72, -.5, .42)); float lit = max(dot(n, m), 0.), sky = 0.; for (int i = 1; i < 40; i++) { float g = float(i) * 6.; lit *= 1. - smoothstep(0., 30., up(q + m.xy * g) - z - 1. - m.z * g) * .22; }
      for (int i = 0; i < 10; i++) { float a = (float(i) + hash(gl_FragCoord.xy + pass * 7.)) * .628; vec2 v = vec2(cos(a), sin(a)); float most = 0.; for (int s = 1; s < 9; s++) most = max(most, (up(q + v * float(s * s) * 2.2) - z) / (float(s * s) * 2.2)); sky += 1. / (1. + most * most * 3.); }
      o[6] = vec4(lit, sky / 10., n.xy); o[0] = a[0] / 32.; o[1] = a[1] / 32.; o[2] = a[2] / 32.; o[3] = a[3] / 32.; o[4] = a[4] / 32.; o[5] = a[5] / 32.; o[6] /= 32.; }`.replace("turn(" + TILT + ")", `turn(${TILT.toFixed(6)})`));
  into(...seen); gl.useProgram(look.p); bind(0, even); gl.uniform1i(look.at("high"), 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = 0; i < 32; i++) { gl.uniform1f(look.at("pass"), i); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)); } gl.disable(gl.BLEND);
}
const words = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, words); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 8, gl.RGBA8, SW, SH, 7); layers.forEach((c, k) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, SW, SH, 1, gl.RGBA, gl.UNSIGNED_BYTE, c)); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.CLAMP_TO_EDGE);
const halo = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, halo); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, 310, 310, 7);
layers.forEach((c, k) => { const [near, wide] = [4.6, 10.5].map((r) => { const g = new OffscreenCanvas(310, 310).getContext("2d", { willReadFrequently: true }); g.filter = `blur(${r}px)`; g.drawImage(c, 0, 0, 310, 310); return g.getImageData(0, 0, 310, 310).data; }); for (let i = 1; i < near.length; i += 4) near[i] = wide[i - 1];
  gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, 310, 310, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(near.buffer)); });
for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, a, b);
const face = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, face); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);

// Linen: threads of uneven thickness, over and under, with slubs. Slope in red and green, height in blue, tone in alpha.
const linen = texture(2048, 2048, gl.RGBA8, gl.UNSIGNED_BYTE);
{ const loom = program(FULL, HASH + `in vec2 at; out vec4 o; const float N = 224.;
      float wrap(float x) { return mod(x, N); }
      vec2 cloth(vec2 v) { v += .16 * vec2(sin(v.y * 6.2832 * 9. / N + sin(v.x * 6.2832 * 5. / N) * 2.), sin(v.x * 6.2832 * 7. / N + sin(v.y * 6.2832 * 6. / N) * 2.)); vec2 c = floor(v), f = fract(v) - .5; float warp = wrap(c.x), weft = wrap(c.y);
        float wide = mix(.44, .68, hash(vec2(warp, 3.))) + .10 * hash(vec2(warp, floor(weft / 7.))), tall = mix(.42, .66, hash(vec2(5., weft))) + .12 * hash(vec2(floor(warp / 9.), weft)); float over = mod(c.x + c.y, 2.) < .5 ? 1. : -1.; f += .22 * (vec2(hash(vec2(warp, floor(weft / 3.))), hash(vec2(floor(warp / 3.), weft + 50.))) - .5);
        float a = sqrt(max(0., 1. - f.x * f.x / wide / wide)) * (.62 + .38 * over * cos(f.y * 3.1416)), b = sqrt(max(0., 1. - f.y * f.y / tall / tall)) * (.62 - .38 * over * cos(f.x * 3.1416)); bool up = a > b;
        float fibre = hash(floor(vec2(up ? v.x * 7. + v.y * 1.2 : v.y * 7. + v.x * 1.2, up ? weft : warp))); return vec2(max(a, b), (up ? hash(vec2(warp, 11.)) : hash(vec2(13., weft))) * .55 + fibre * .3 + .15 * hash(c)); }
      void main() { vec2 v = at * N; float e = .06; vec2 m = cloth(v); o = vec4((cloth(v - vec2(e, 0)).x - cloth(v + vec2(e, 0)).x) * .9 + .5, (cloth(v - vec2(0, e)).x - cloth(v + vec2(0, e)).x) * .9 + .5, m); }`);
  into(linen); gl.bindVertexArray(square); gl.viewport(0, 0, 2048, 2048); gl.useProgram(loom.p); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindTexture(gl.TEXTURE_2D, linen); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.REPEAT); }
// What a day of thumbs leaves on the glass: prints with their ridges, long wipes from the button to both sides, dust.
const touched = texture(1240, 2600, gl.RGBA8, gl.UNSIGNED_BYTE);
{ const smear = program(FULL, HASH + PLACE + `in vec2 at; out vec4 o;
      float print(vec2 q, vec3 where, float seed) { q = turn(-where.z) * (q - where.xy); vec2 b = q / vec2(50., 70.); float in1 = smoothstep(1., .55, length(b) + (soft(q / 16. + seed) - .5) * .5); vec2 w = q + (vec2(soft(q / 24. + seed), soft(q / 24. + seed + 9.)) - .5) * 9.; float ridge = .5 + .5 * sin(length(w * vec2(1., .62) + vec2(0, 22.)) * 1.75); return in1 * mix(.45, smoothstep(.2, .8, ridge), .55) * smoothstep(.2, .75, soft(q / 23. + seed * 3.)) * (.5 + .5 * soft(q / vec2(4., 30.) + seed)); }
      float wipe(vec2 q, vec2 a, vec2 b, float bend, float wide, float seed) { vec2 d = b - a; float u = dot(q - a, d) / dot(d, d), v = dot(q - a, vec2(-d.y, d.x)) / length(d) - bend * u * (1. - u) * 4.; float in1 = smoothstep(wide, wide * .5, abs(v) + soft(vec2(u * 9., seed)) * wide * .35) * smoothstep(-.02, .1, u) * smoothstep(1.05, .5, u); return in1 * (.25 + .75 * soft(vec2(v * .32 + seed * 7., u * 3.))) * (.5 + .5 * soft(vec2(v * .09, u * 5. + seed))); }
      void main() { vec2 q = (at * 2. - 1.) * PH; float s = 0.; s += wipe(q, vec2(10, 470), vec2(-330, 380), 46., 58., 1.) * .8 + wipe(q, vec2(-12, 486), vec2(340, 330), -60., 52., 2.) * .8 + wipe(q, vec2(120, 330), vec2(60, -260), 40., 48., 3.) * .5 + wipe(q, vec2(-160, 120), vec2(-120, -420), -50., 44., 4.) * .4;
        s += print(q, vec3(16, 492, .3), 1.) * .8 + print(q, vec3(-34, 452, -.4), 2.) * .55 + print(q, vec3(176, 236, .7), 3.) * .8 + print(q, vec3(-206, 268, -.5), 4.) * .7 + print(q, vec3(226, 540, .9), 5.) * .8 + print(q, vec3(-232, 566, -.7), 6.) * .6 + print(q, vec3(120, -96, .5), 7.) * .6 + print(q, vec3(-90, -330, .1), 8.) * .5;
        s += .10 * soft(q / 90.) * soft(q / 13. + 3.); float dust = 0.; for (int k = 0; k < 2; k++) { vec2 g = q / (k == 0 ? 23. : 41.) + float(k) * 7.3, c = floor(g), f = fract(g) - .2 - .6 * vec2(hash(c), hash(c + 3.)); float a = hash(c + 5.) * 6.3; f = mat2(cos(a), sin(a), -sin(a), cos(a)) * f * vec2(1., 1. + 2. * hash(c + 8.)); dust += step(.72, hash(c + 1.)) * smoothstep(.055, .02, length(f)) * hash(c + 2.); } o = vec4(clamp(s, 0., 1.), clamp(dust, 0., 1.), 0, 1); }`);
  into(touched); gl.viewport(0, 0, 1240, 2600); gl.useProgram(smear.p); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindTexture(gl.TEXTURE_2D, touched); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }

const film = program(FULL, HASH + PLACE + `in vec2 at; out vec4 o; uniform sampler2D s0, s1, s2, s3, s4, s5, s6, face, linen, touched; uniform sampler2DArray words, halo;
    uniform float time, zoom, tilt, level, on, his, press; uniform vec2 eye; uniform vec3 patches[24], total, mine, his3, idle; uniform float starts[112]; uniform vec4 put[7], how[7];
    float box(vec2 q, vec2 b, float r) { q = abs(q) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    // The ink of one take at a spot: only the words that have been said.
    float ink(int k, vec2 q, float blur) { vec4 p = put[k]; vec2 v = turn(-p.z) * (q - p.xy) / p.w / 620. + .5; if (how[k].x <= 0. || any(lessThan(v, vec2(0))) || any(greaterThan(v, vec2(1)))) return 0.;
      vec4 c = textureLod(words, vec3(v, k), max(blur, log2(2. / zoom / p.w))); if (how[k].z > .5) return c.r; int w = int(textureLod(words, vec3(v, k), 0.).g * 255. / 16.);
      return c.r * (w == 15 ? step((v.x * 620. - 34.) / (k == 5 ? 230. : 540.), how[k].y) : smoothstep(-.001, .09, time - starts[k * 16 + w])); }
    // The light round words that lie on the bed: all of them are said by then, so it is blurred beforehand, near and wide.
    vec2 around(int k, vec2 q) { vec4 p = put[k]; vec2 v = turn(-p.z) * (q - p.xy) / p.w / 620. + .5; return any(lessThan(v, vec2(0))) || any(greaterThan(v, vec2(1))) ? vec2(0) : textureLod(halo, vec3(v, k), 0.).rg; }
    float haze(int k, vec2 q, float blur, float wide) { float sum = 0.; for (int i = 0; i < 9; i++) { float a = float(i) * 2.4 + .5, r = sqrt((float(i) + .5) / 9.) * wide; sum += ink(k, q + r * vec2(cos(a), sin(a)), blur); } return sum / 9.; }
    void main() { vec2 q = (vec2(at.x, 1. - at.y) - .5) * vec2(1080, 1920) / zoom + eye; vec2 b = q / HALF * .5 + .5, l = turn(-tilt) * q; float edge = 1. / zoom, phone = box(l, PH, 74.); vec3 c = vec3(0);
      // the bed, and the phone on it: each is worked out only where it can be seen
      if (phone > -edge) {
      vec4 w = texture(s6, b), a[6]; a[0] = texture(s0, b); a[1] = texture(s1, b); a[2] = texture(s2, b); a[3] = texture(s3, b); a[4] = texture(s4, b); a[5] = texture(s5, b);
      vec3 light = vec3(0); for (int k = 0; k < 24; k++) light += a[k / 4][k % 4] * patches[k];
      // The weave stands up where light rakes over it. It comes from the nearest of the screen, and from the button when that is lit.
      vec2 from = turn(tilt) * vec2(clamp(l.x, -200., 200.), mix(clamp(l.y, -560., 560.), 440., press * .5)) - q; from /= length(from) + 60.; vec2 slope = w.zw; float steep = length(slope);
      vec4 t = texture(linen, (q + slope * 7.) / 960., clamp(steep * .8 - .3, -.3, 1.2)); vec2 tooth = (t.xy - .5) * 2.; float tone = .80 + .56 * (t.a - .42), pit = .70 + .38 * t.b, big = .9 + .2 * soft(q / 150.) ;
      float rake = clamp(1. + dot(tooth, from) * 1.25, .1, 2.4), raked = clamp(1. + dot(tooth, vec2(-.8, -.56)) * .8, .2, 2.); float hollow = pow(clamp(w.y, 0., 1.), 2.2);
      vec3 cloth = vec3(.82, .77, .71) * tone * pit * big;
      c = cloth * (light * vec3(5.9, 5.3, 5.1) * rake + total * .05 * hollow + vec3(.030, .046, .098) * w.x * .46 * raked + vec3(.010, .014, .030) * hollow * .13);
      // words that lie on it bend with the folds, shine, and light the cloth round them
      vec2 bent = q - w.zw * 4.;
      for (int k = 0; k < 7; k++) { if (how[k].x <= 0.) continue; float lies = how[k].z; vec3 own = k == 6 ? his3 : mine, hot = mix(own, vec3(1., .86, .74), .75 * (1. - how[k].w)); if (k == 6) hot = mix(his3, vec3(.9, 1., .95), .6);
        if (phone > 0.) { float shine = around(k, q + w.zw * 26.).r + around(k, q + w.zw * 50.).g * 1.4; c += cloth * own * shine * how[k].x * .36 * lies * clamp(1. + dot(tooth, vec2(.5, .6)) * .5, .4, 1.6); c += hot * ink(k, bent, 0.) * how[k].x * (.75 + .25 * w.y) * mix(1.5, 2., lies) * mix(1., tone * pit * 1.3, .6 * lies); } }
      // the phone has a weight: the cloth goes dark under its edge, more where a gap is left
      c *= 1. - (.55 + .4 * soft(q / 70.)) * smoothstep(14. + 34. * soft(q / 90. + 4.), 0., phone); }
      if (phone < edge) {
      float rim = smoothstep(edge, -edge, phone), glass = smoothstep(edge, -edge, phone + 7.), lit = smoothstep(edge, -edge, phone + 17.);
      // The frame is polished metal: bright only where its round side looks at the window, at a lit fold or at the glow.
      vec2 side = normalize(vec2(box(l + vec2(1, 0), PH, 74.) - phone, box(l + vec2(0, 1), PH, 74.) - phone) + 1e-5); float turned = clamp((phone + 7.) / 7., 0., 1.); vec2 world = turn(tilt) * side;
      float moon = pow(max(dot(world, normalize(vec2(-.72, -.5))), 0.), 5.) * (.5 + .7 * soft(l / 160.)), glint = exp(-pow((turned - .42) / .16, 2.)), cut = 1. - .75 * smoothstep(2.6, 1.6, abs(abs(l.y) - 520.)) * step(PH.x - 12., abs(l.x));
      vec3 warm = mix(total, mine * press * (.3 + level) * 2.2 * exp(-length(l - vec2(0, 640.)) / 330.), .5);
      vec3 body = (vec3(.006, .007, .011) + warm * (.10 + .5 * soft(l / 45. + 3.) * soft(l / 210.)) * (.25 + glint * 1.6) + vec3(.10, .14, .25) * moon * (.12 + glint)) * cut * (.9 + .2 * hash(floor(vec2(dot(l, side), dot(l, side.yx * vec2(-1, 1)) * .06) * 2.)));
      c = mix(c, body, rim);
      vec4 grease = texture(touched, l / PH * .5 + .5); 
      // The glass: a cut edge that takes the light, the window in it, and what thumbs have left.
      vec2 pane = turn(-.24) * (l + vec2(120., 330.) - eye * 1.6 + vec2(0, l.x * .18)); vec2 bars = smoothstep(vec2(16.), vec2(0.), abs(pane - vec2(0, -40.)) - vec2(4.)); float view = smoothstep(60., -50., max(abs(pane.x) - 150., abs(pane.y) - 270.)) * (1. - max(bars.x, bars.y) * .85) * (.55 + .45 * soft(pane / 120.));
      vec3 mirror = vec3(.030, .046, .098) * (view * .07 + .001 + (view * .22 + .035) * grease.r + grease.g * .28);
      float lip = exp(-pow((phone + 8.6) / 1.3, 2.)); vec3 shell = vec3(.0003, .0004, .0006) + mirror * (1. - .9 * on * press) + lip * (vec3(.10, .14, .25) * moon * .7 + warm * (.12 + .5 * soft(l / 120. + 9.))); c = mix(c, shell, glass);
      vec3 s = vec3(0); vec2 ring = l - vec2(0, 478.); float d = length(ring), r = 58. + 16. * press + 26. * level * press;
      s += mine * press * (.076 + .225 * level) * (exp(-d * d / 90000.) + .28 * exp(-abs(l.y - 478.) / 420.)); s += mine * press * (smoothstep(edge, -edge, d - r) * 1.15 + .5 * exp(-max(d - r, 0.) / 26.)); s += idle * (1. - press) * (1. - smoothstep(0., 1., his * 2.)) * .5 * smoothstep(edge * 1.2, 0., abs(d - 58.) - 2.5);
      s += idle * .002; s += his3 * his * (.018 + .088 * exp(-dot(l + vec2(60, 60), l + vec2(60, 60)) / 160000.));
      vec4 u = texture(face, l / PH * .5 + .5); s += pow(u.rgb, vec3(2.2)) * 1.1 * step(abs(l.x), PH.x);
      for (int k = 0; k < 7; k++) { if (how[k].x <= 0.) continue; vec3 own = k == 6 ? his3 : mine, hot = k == 6 ? mix(his3, vec3(.9, 1., .95), .55) : mix(own, vec3(1., .90, .82), .82 * (1. - how[k].w)); s += (hot * ink(k, q, 0.) * 1.5 + own * haze(k, q, 4., 18.) * .055) * how[k].x; }
      // light on its way out catches in the grease and the dust; the panel's own light runs a little into the black border
      vec3 veil = (mine * press * (.08 + .28 * level) * exp(-d * d / 150000.) + his3 * his * .07 + idle * .003); s *= 1. - .10 * grease.r; s += veil * (grease.r * .55 + grease.g * .9);
      c = c + s * on * lit; c += (1. - lit) * glass * veil * on * .22 * smoothstep(17., 9., -phone); } 
      vec2 v = at - .5; c *= 1. - dot(v, v) * .5; c = 1. - exp(-c * 1.9); c = pow(max(c, 0.), vec3(1. / 2.2)); float roll = floor(time * 30. + .01) * 7.13; vec2 g = gl_FragCoord.xy / 1.7 + roll * vec2(13., 29.); float lum = dot(c, vec3(.3, .6, .1)); vec3 grain = (vec3(soft(g), soft(g + 40.), soft(g + 80.)) - .5) * .35 + (soft(g + 120.) - .5) * .75 + (hash(gl_FragCoord.xy + roll) - .5) * .25; c += grain * (.024 + .075 * lum * (1. - lum)); o = vec4(c, 1); }`);

// ---------------------------------------------------------------- where everything is, at a moment
const inPhone = (x, y) => [x * Math.cos(TILT) - y * Math.sin(TILT), x * Math.sin(TILT) + y * Math.cos(TILT)];
function lay(take, t) {                                  // x, y, turn, size; shine, how much is recorded, lies on the bed, ember
  const home = inPhone(0, take.his ? 0 : -40), done = clamp((t - take.from) / (take.till - take.from));
  if (take.his) return [[...inPhone(28, 10), TILT, 1], [smooth(part(t, 40.8, 40.95)), 1, 0, 0]];
  if (t < take.from) return [[...home, TILT, 1], [0, 0, 0, 0]];
  if (take.sent) { const p = smooth(part(t, take.till, take.till + .45)), to = inPhone(262 - (take.wide - 276) * .62, -250); return [[mix(home[0], to[0], p), mix(home[1], to[1], p), TILT, mix(1, .62, p)], [mix(1, .55, p), done, 0, p * .55]]; }
  const long = take.slow ?? 1.25, p = part(t, take.till, take.till + long);
  if (!p) return [[...home, TILT, 1], [1, done, 0, 0]];
  // Pushed by a thumb and let go: to the left over the edge, then sliding until the cloth has stopped it.
  const e = take.slow ? smooth(p / .42) * .16 + (p > .5 ? (1 - (1 - (p - .5) / .5) ** 3) * .84 : 0) : 1 - (1 - p ** 1.6) ** 3, [x, y, turn] = take.lies, side = x < 0 ? -1 : 1, by = [home[0] + side * 1150, home[1]], a = (1 - e) ** 2, b = 2 * e * (1 - e), c = e * e;
  const cool = smooth((t - take.till - long * .5) / 5), dark = part(t, SLEEP[0], SLEEP[0] + 1.2);
  const last = 1 - .8 * smooth(part(t, 41.8, 43.8));      // answered: they may go out now
  return [[a * home[0] + b * by[0] + c * x, a * home[1] + b * by[1] + c * y, mix(TILT, turn * Math.PI / 180, e), 1], [mix(1, .62, smooth(p * 1.8)) * mix(1, .65, cool) * mix(1, 1.15, dark) * last, 1, smooth(e * 3), smooth(p * 1.4)]];
}

stage.draw((t) => {
  const take = recording(t), talk = take ? clamp(stage.loud(t) * .55 + stage.loud(t - .05) * .3 + stage.loud(t - .1) * .15) : 0, near = (a, b) => smooth(part(t, a, a + .16)) * (1 - smooth(part(t, b, b + .3)));
  const press = Math.max(...TAKES.filter((k) => !k.his).map((k) => near(k.from - .05, k.till))), level = talk * .9;
  const awake = smooth(part(t, .25, .7)) * (1 - .55 * smooth(part(t, SLEEP[0] - .9, SLEEP[0] - .3))) * (1 - smooth(part(t, SLEEP[0], SLEEP[0] + .25))) + smooth(part(t, SLEEP[1], SLEEP[1] + .22));
  const busy = Math.max(...BEGUN.map(([a, b]) => near(a, b))), voice = t >= 40.8 ? .5 + .9 * stage.loud(t) * (t < 42.2) : 0, his = Math.max(busy * (.38 + .06 * Math.sin(t * 5)), smooth(part(t, 40.8, 41.0)) * voice * .8);
  // The colour of each piece of the screen, by the same rule as the picture of it.
  const patches = new Float32Array(72), total = [0, 0, 0];
  for (let k = 0; k < 24; k++) { const x = ((k % 3 + .5) / 3 * 2 - 1) * PHONE[0], y = ((Math.floor(k / 3) + .5) / 8 * 2 - 1) * PHONE[1], d2 = x * x + (y - 478) ** 2, me = press * (.09 + .26 * level) * (Math.exp(-d2 / 90000) + .28 * Math.exp(-Math.abs(y - 478) / 420)) + press * .30 * Math.exp(-d2 / 14000) + press * .035, him = his * (.10 + .2 * Math.exp(-((x + 60) ** 2 + (y + 60) ** 2) / 160000));
    for (let c = 0; c < 3; c++) { const v = (MINE[c] * me + HIS[c] * him + IDLE[c] * .05 * (1 - .7 * Math.max(press, his))) * clamp(awake); patches[k * 3 + c] = v; total[c] += v / 24; } }
  if (interfaceAt(t)) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, face); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ui); gl.generateMipmap(gl.TEXTURE_2D); }
  const next = Math.max(1, CAMERA.findIndex(([at]) => at > t)), i = t >= CAMERA.at(-1)[0] ? CAMERA.length - 1 : next, A = CAMERA[i - 1], B = CAMERA[i], p = smooth(part(t, A[0], B[0])), zoom = Math.exp(mix(Math.log(A[1]), Math.log(B[1]), p));
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(film.p); gl.bindVertexArray(square);
  seen.forEach((x, k) => { bind(k, x); gl.uniform1i(film.at("s" + k), k); }); bind(7, face); gl.uniform1i(film.at("face"), 7); bind(9, linen); gl.uniform1i(film.at("linen"), 9); bind(10, touched); gl.uniform1i(film.at("touched"), 10); bind(8, words, gl.TEXTURE_2D_ARRAY); gl.uniform1i(film.at("words"), 8); bind(11, halo, gl.TEXTURE_2D_ARRAY); gl.uniform1i(film.at("halo"), 11);
  const one = { time: t, zoom, tilt: TILT, level, on: clamp(awake), his, press }; for (const k in one) gl.uniform1f(film.at(k), one[k]);
  gl.uniform2f(film.at("eye"), mix(A[2], B[2], p) + Math.sin(t * .5) * 5, mix(A[3], B[3], p) + Math.sin(t * .37 + 1) * 6); gl.uniform3fv(film.at("patches"), patches); gl.uniform3fv(film.at("total"), total); gl.uniform3fv(film.at("mine"), MINE); gl.uniform3fv(film.at("his3"), HIS); gl.uniform3fv(film.at("idle"), IDLE); gl.uniform1fv(film.at("starts"), starts);
  const put = [], how = []; for (const k of TAKES) { const [a, b] = lay(k, t); put.push(...a); how.push(...b); } gl.uniform4fv(film.at("put"), put);
  const paint = () => { gl.uniform4fv(film.at("how"), how); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const said = TAKES.flatMap((k, i) => i === 3 ? [] : k.words.map(([word, at]) => [word, at, k.till + .6])).filter(([, at, gone]) => t >= at - .001 && t < gone).map(([word]) => word).join(" ");
  const all = how.slice(); for (let k = 0; k < 28; k += 4) how[k] = 0; paint(); all.forEach((v, k) => how[k] = v); stage.says(said, paint);
});

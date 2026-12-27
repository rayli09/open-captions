// ---------------------------------------------------------------- pen and paper
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, p) => a + (b - a) * p, ease = (p) => { p = clamp(p); return p * p * p * (p * (p * 6 - 15) + 10); }, out = (p) => 1 - (1 - clamp(p)) ** 3;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);

// A pen line: it trembles, starts thin, swells and ends thin.
function pen(g, points, wide, seed = 1, shake = 1) {
  const p = []; for (let i = 0; i < points.length - 1; i++) { const [a, b] = [points[i], points[i + 1]], n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7)); for (let k = i ? 1 : 0; k <= n; k++) p.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]); }
  const l = [], r = []; p.forEach((q, i) => { const u = p[Math.max(0, i - 1)], v = p[Math.min(p.length - 1, i + 1)], d = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, nx = -(v[1] - u[1]) / d, ny = (v[0] - u[0]) / d, k = i / (p.length - 1), w = wide * (.35 + .65 * Math.sin(Math.PI * clamp(k * .9 + .08))) * (.75 + .5 * hash(seed + i * 3.7)) / 2, j = (hash(seed * 7 + i * 1.3) - .5) * 1.5 * shake; l.push([q[0] + nx * (j + w), q[1] + ny * (j + w)]); r.push([q[0] + nx * (j - w), q[1] + ny * (j - w)]); });
  g.beginPath(); l.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); r.reverse().forEach((q) => g.lineTo(...q)); g.closePath(); g.fill();
}
const shape = (g, points, on) => { g.fillStyle = on; g.beginPath(); points.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.fill(); };
// Small drawings that stand on the map. Each is drawn once, w x h, with its foot in the middle of the lower edge.
function sketch(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.fillStyle = LOOK.ink; draw(g, w, h); return c; }
const ink = (g) => { g.fillStyle = LOOK.ink; };
const ART = {
  peak: (n) => sketch(420, 330, (g, w, h) => {
    const top = [w * (.44 + .14 * hash(n)), 16 + 50 * hash(n + 1)], L = [[10, h - 8]], R = [[top[0], top[1]]];
    for (let i = 1; i < 5; i++) L.push([mix(10, top[0], i / 5) + (hash(n + i) - .5) * 26, mix(h - 8, top[1], (i / 5) ** .85) + (hash(n + i * 5) - .5) * 20]); L.push(top);
    for (let i = 1; i < 6; i++) R.push([mix(top[0], w - 12, i / 6) + (hash(n + i * 9) - .5) * 24, mix(top[1], h - 8, (i / 6) ** 1.1) + (hash(n + i * 4) - .5) * 22]); R.push([w - 12, h - 8]);
    shape(g, [...L, ...R], "#dcc79c"); const ridge = [top]; for (let i = 1; i < 6; i++) ridge.push([top[0] + (hash(n + i * 13) - .35) * 52, mix(top[1], h - 30, i / 6)]);
    g.globalAlpha = .38; shape(g, [...R, ...ridge.slice().reverse()], LOOK.rock); g.globalAlpha = .16; shape(g, [...L, ...ridge.slice(1)], LOOK.rock); g.globalAlpha = 1; ink(g);
    g.fillStyle = "#4a3b2b"; pen(g, L, 6, n); pen(g, R, 7.5, n + 2); pen(g, ridge.slice(0, 5), 5, n + 3); g.fillStyle = "#806a4e";
    for (let i = 0; i < 15; i++) { const k = (i + 1) / 16, a = ridge[Math.min(5, Math.floor(k * 5.5))], y = mix(top[1] + 12, h - 34, k), x0 = mix(top[0], a[0], .8) + 6, x1 = mix(top[0], w - 16, k ** .95) - 4; if (x1 - x0 > 9) pen(g, [[x1, y + 4], [mix(x1, x0, .35 + .45 * hash(n + i * 3)), y + 30 * k + 14]], 3.4, n + i); }
  }),
  tree: (n) => sketch(170, 220, (g, w, h) => {
    const r = 58 + 12 * hash(n), cy = 80, p = []; for (let i = 0; i <= 22; i++) { const a = i / 22 * Math.PI * 2, k = r * (1 + .1 * Math.sin(a * 5 + n * 3) + .07 * (hash(n + i % 22) - .5)); p.push([w / 2 + Math.cos(a) * k, cy + Math.sin(a) * k * .98]); }
    shape(g, [[w / 2 - 8, cy + r * .8], [w / 2 + 8, cy + r * .8], [w / 2 + 11, h - 6], [w / 2 - 11, h - 6]], "#a89a68"); ink(g); pen(g, [[w / 2 - 8, cy + r * .85], [w / 2 - 11, h - 6]], 4.5, n); pen(g, [[w / 2 + 8, cy + r * .85], [w / 2 + 11, h - 6]], 5.5, n + 1);
    shape(g, p, LOOK.paper); g.globalAlpha = .7 + .1 * hash(n + 5); shape(g, p, LOOK.wood); g.globalAlpha = 1; g.fillStyle = "#55522f"; pen(g, p, 5, n + 2, .6); g.fillStyle = "#7d8248";
    for (let i = 0; i < 9; i++) { const a = -.6 + i * .24, k = r * (.45 + .3 * hash(n + i)); pen(g, [[w / 2 + Math.cos(a) * k, cy + Math.sin(a) * k], [w / 2 + Math.cos(a + .35) * (k + 4), cy + Math.sin(a + .35) * (k + 6)], [w / 2 + Math.cos(a + .6) * (k - 4), cy + Math.sin(a + .6) * k]], 3.6, n + i); }
  }),
  house: (n) => sketch(190, 190, (g, w, h) => { const a = 26, b = 122, y = 92; shape(g, [[a, y], [74, 30], [b, y], [b, h - 8], [a, h - 8]], LOOK.paper); shape(g, [[74, 30], [150, 34], [178, 88], [b, y]], "#c98a63"); shape(g, [[b, y], [172, 88], [172, h - 14], [b, h - 8]], "#d8c08e"); ink(g); pen(g, [[a, y + 6], [74, 30], [b + 4, y + 6]], 5.5, n); pen(g, [[74, 30], [150, 34], [178, 88], [b, y]], 5, n + 1); pen(g, [[a + 4, y], [a + 4, h - 8], [b, h - 8], [172, h - 14], [172, 90]], 5, n + 2); pen(g, [[b, y], [b, h - 8]], 4, n + 3); pen(g, [[62, h - 8], [62, 128], [88, 128], [88, h - 8]], 4, n + 4); for (let i = 0; i < 4; i++) pen(g, [[92 + i * 18, 44 + i * 2], [112 + i * 17, 80]], 2.6, n + i + 6); }),
  castle: () => sketch(620, 620, (g, w, h) => {
    const tower = (x, y, t, n) => { shape(g, [[x - t, y], [x + t, y], [x + t, h - 12], [x - t, h - 12]], LOOK.paper); g.globalAlpha = .4; shape(g, [[x + t * .2, y], [x + t, y], [x + t, h - 12], [x + t * .2, h - 12]], LOOK.rock); g.globalAlpha = 1; shape(g, [[x - t - 12, y], [x, y - t * 2.5], [x + t + 12, y]], "#b9573f"); ink(g); pen(g, [[x - t - 12, y], [x, y - t * 2.5], [x + t + 12, y], [x - t - 12, y]], 7, n); pen(g, [[x - t, y], [x - t, h - 12]], 6, n + 1); pen(g, [[x + t, y], [x + t, h - 12]], 8, n + 2); shape(g, [[x - 7, y + 50], [x, y + 34], [x + 7, y + 50], [x + 7, y + 84], [x - 7, y + 84]], LOOK.ink); pen(g, [[x, y - t * 2.5], [x, y - t * 2.5 - 48]], 4, n + 3); shape(g, [[x, y - t * 2.5 - 50], [x + 54, y - t * 2.5 - 36], [x, y - t * 2.5 - 20]], LOOK.red); ink(g); };
    tower(310, 210, 62, 11); shape(g, [[110, 380], [510, 380], [510, h - 12], [110, h - 12]], LOOK.paper); ink(g); pen(g, [[110, h - 12], [110, 380], [510, 380], [510, h - 12]], 8, 31); for (let i = 0; i < 9; i++) { shape(g, [[118 + i * 44, 352], [142 + i * 44, 352], [142 + i * 44, 382], [118 + i * 44, 382]], LOOK.paper); ink(g); pen(g, [[118 + i * 44, 382], [118 + i * 44, 352], [142 + i * 44, 352], [142 + i * 44, 382]], 4.5, i + 40); }
    for (let i = 0; i < 26; i++) { const x = 130 + hash(i) * 350, y = 404 + hash(i + 50) * 170; pen(g, [[x, y], [x + 26, y + 1]], 3, i); } tower(96, 300, 48, 21); tower(524, 300, 48, 25); const gate = Array.from({ length: 13 }, (_, i) => [310 - 52 * Math.cos(i / 12 * Math.PI), 480 - 62 * Math.sin(i / 12 * Math.PI)]); shape(g, [[258, h - 12], ...gate, [362, h - 12]], LOOK.ink); g.fillStyle = "#e8b64a"; g.globalAlpha = .85; g.beginPath(); g.arc(310, 545, 32, 0, 7); g.fill(); g.globalAlpha = 1;
  }),
  cave: () => sketch(560, 400, (g, w, h) => { // a cave with something asleep in it
    const hill = Array.from({ length: 25 }, (_, i) => { const k = i / 24; return [20 + k * (w - 40), h - 10 - Math.sin(k * Math.PI) ** .7 * (300 + 40 * Math.sin(k * 17))]; }); shape(g, hill, LOOK.paper); g.globalAlpha = .45; shape(g, hill.slice(12).concat([[w * .62, h - 10]]), LOOK.rock); g.globalAlpha = 1; ink(g); pen(g, hill, 8, 3);
    const arch = Array.from({ length: 17 }, (_, i) => [270 - 130 * Math.cos(i / 16 * Math.PI), h - 12 - 175 * Math.sin(i / 16 * Math.PI)]); shape(g, arch, LOOK.ink); for (let i = 0; i < 14; i++) pen(g, [[430 + hash(i) * 70, 150 + i * 15], [405 + hash(i) * 50, 178 + i * 15]], 4, i);
    g.fillStyle = "#7d8f4a"; for (const [x, r] of [[190, 34], [240, 46], [298, 40]]) { g.beginPath(); g.arc(x, h - 14, r, Math.PI, 0); g.fill(); } g.beginPath(); g.ellipse(352, h - 40, 36, 24, -.2, 0, 7); g.fill(); shape(g, [[372, h - 56], [398, h - 34], [370, h - 26]], "#7d8f4a"); shape(g, [[340, h - 60], [346, h - 84], [356, h - 60]], "#7d8f4a"); g.fillStyle = "#f3c74f"; g.beginPath(); g.arc(358, h - 46, 6.5, 0, 7); g.fill(); g.fillStyle = LOOK.ink; g.fillRect(357, h - 52, 2.6, 12); }),
  reed: (n) => sketch(120, 150, (g, w, h) => { ink(g); for (let i = 0; i < 6; i++) { const x = 24 + i * 14, k = 40 + 80 * hash(n + i), s = (hash(n + i * 3) - .5) * 34; pen(g, [[x, h - 6], [x + s * .4, h - k * .6], [x + s, h - k]], 4, n + i); if (i % 2) { g.save(); g.translate(x + s, h - k); g.rotate(s / 90); g.fillStyle = "#7a4a2a"; g.beginPath(); g.ellipse(0, 4, 5, 17, 0, 0, 7); g.fill(); g.restore(); ink(g); } } pen(g, [[6, h - 6], [w - 8, h - 8]], 3, n); }),
};

// ---------------------------------------------------------------- the ground: paper, water, washes of colour, a frame, a table under it
function ground(canvas, shores, washes, sheet) {
  const gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true }), pr = gl.createProgram(), v3 = (c) => `vec3(${hex(c).map((x) => x.toFixed(4))})`, f = (x) => Number(x).toFixed(3);
  const seg = shores.map((s) => `w = min(w, ${s.length === 5 ? `line(p, vec2(${f(s[0])}, ${f(s[1])}), vec2(${f(s[2])}, ${f(s[3])})) - ${f(s[4])}` : `(length((p - vec2(${f(s[0])}, ${f(s[1])})) / vec2(1., ${f(s[3] ?? 1)})) - ${f(s[2])}) * .8`});`).join("\n");
  const wash = washes.map(([x, z, a, b, c, k, m = 1.45]) => `c = mix(c, c * ${v3(c)} * ${f(m)}, ${f(k)} * smoothstep(1.15, .55, length((p - vec2(${f(x)}, ${f(z)})) / vec2(${f(a)}, ${f(b)})) + (fbm(p * .16) - .5) * .8));`).join("\n");
  for (const [k, s] of [[gl.VERTEX_SHADER, "in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }"], [gl.FRAGMENT_SHADER, `uniform vec3 eye, R, U, F; uniform vec2 size; uniform float zoom, bridge; out vec4 o;
    float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { return n(p) * .5 + n(p * 2.1 + 7.) * .27 + n(p * 4.3 + 3.) * .15 + n(p * 8.7) * .08; } float line(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
    float ln(float d, float w, float px) { return 1. - smoothstep(w - px * .5, w + px * .5 + .02, abs(d)); }
    void main() { vec2 q = (gl_FragCoord.xy * 2. - size) / size.y * zoom; vec3 d = normalize(F + R * q.x + U * q.y); if (d.y > -.01) { o = vec4(${v3(LOOK.table)}, 1.); return; } float t = -eye.y / d.y; vec2 p = eye.xz + d.xz * t; float px = t * zoom * 2. / size.y;
      vec2 e = p + (vec2(n(p * .5), n(p * .5 + 40.)) - .5) * 1.4; vec3 c = ${v3(LOOK.paper)}; c *= .93 + .12 * fbm(p * .11) + .02 * (n(p * vec2(3., 9.)) - .5) * smoothstep(.4, .05, px); c = mix(c, c * vec3(.86, .74, .56), smoothstep(.62, .8, fbm(p * .05 + 9.)) * .3);
      ${wash}
      float w = 1e3; { vec2 P = p; p = e; ${seg} p = P; }
      float wash = smoothstep(.12, -.12, w); c = mix(c, c * mix(${v3(LOOK.sea)} * 1.25, vec3(1.), smoothstep(-.5, -7., w) * .35), wash * .85);
      vec3 ink = ${v3(LOOK.ink)}; float k = ln(w, .16, px); for (int i = 1; i < 5; i++) k = max(k, ln(w + float(i) * .95, .05, px) * (.75 - float(i) * .15)); c = mix(c, ink, k * .9);
      vec2 s = abs(p - vec2(${f(sheet[0])}, ${f(sheet[1])})) - vec2(${f(sheet[2])}, ${f(sheet[3])}); float b = max(s.x, s.y); float rag = b - 7. + (fbm(p * .5) - .5) * 2.2;
      c = mix(c, ink, max(ln(b, .28, px), ln(b + 1.5, .1, px)) * .9); float tick = step(.5, fract((s.x > s.y ? p.y : p.x) / 10.)); c = mix(c, ink, tick * step(-1.4, b) * step(b, -.2) * .85); c = mix(c, c * vec3(.72, .56, .38), smoothstep(-5., 0., rag) * .7);
      if (rag > 0.) { c = ${v3(LOOK.table)} * (.8 + .5 * n(vec2(p.x * .12, p.y * 1.6))); c *= .35 + .65 * smoothstep(0., 9., rag); }
      vec2 u = gl_FragCoord.xy / size - .5; c *= 1. - dot(u, u) * .5; o = vec4(c, 1.); }`]]) { const x = gl.createShader(k); gl.shaderSource(x, "#version 300 es\nprecision highp float;\n" + s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(pr, x); }
  gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); const at = (k) => gl.getUniformLocation(pr, k);
  // cam: at [x, z], far, tilt from straight down, turn, lens in degrees. Returns see(x, y, z) => [x, y, pixels per step, depth]
  return (cam) => { const W = canvas.width, H = canvas.height, st = Math.sin(cam.tilt), ct = Math.cos(cam.tilt), sa = Math.sin(cam.turn), ca = Math.cos(cam.turn), zoom = Math.tan(cam.lens * Math.PI / 360), F = [-sa * st, -ct, -ca * st], R = [ca, 0, -sa], U = [-sa * ct, st, -ca * ct], eye = [cam.at[0] - F[0] * cam.far, -F[1] * cam.far, cam.at[1] - F[2] * cam.far];
    gl.viewport(0, 0, W, H); gl.uniform3fv(at("eye"), eye); gl.uniform3fv(at("R"), R); gl.uniform3fv(at("U"), U); gl.uniform3fv(at("F"), F); gl.uniform2f(at("size"), W, H); gl.uniform1f(at("zoom"), zoom); gl.drawArrays(gl.TRIANGLES, 0, 3);
    return (x, y, z) => { const d = [x - eye[0], y - eye[1], z - eye[2]], k = d[0] * F[0] + d[1] * F[1] + d[2] * F[2]; if (k < 1) return null; const s = H / 2 / zoom / k; return [W / 2 + (d[0] * R[0] + d[1] * R[1] + d[2] * R[2]) * s, H / 2 - (d[0] * U[0] + d[1] * U[1] + d[2] * U[2]) * s, s, k]; }; };
}

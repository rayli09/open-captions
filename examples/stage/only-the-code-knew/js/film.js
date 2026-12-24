const W = 1920, H = 1080, TAU = Math.PI * 2, MONO = '"IBM Plex Mono"';
const film = document.getElementById("film").getContext("2d");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((v, i) => mix(v, b[i], p)) : a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };

// ---------------------------------------------------------------- the number, and the code that turns it

const X = 4;
const view = new DataView(new ArrayBuffer(4)), bitsOf = (f) => (view.setFloat32(0, f), view.getUint32(0)), floatOf = (u) => (view.setUint32(0, u), view.getFloat32(0)), f32 = Math.fround;
const x = bitsOf(X), half = x >>> 1, i = (0x5f3759df - half) >>> 0, y = floatOf(i), result = f32(y * f32(1.5 - f32(f32(f32(.5 * X) * y) * y)));
// Every line in pieces, and when each piece is said. The spaces belong to the code.
const CODE = [
  [["fn ", .8], ["inv_sqrt", 1.95], ["(x: f32)", 5.95], [" -> f32 {", 2.7]],
  [["    let i = ", 11.6], ["0x5f3759df", 17.25], [" - (", 16.1], ["x.to_bits()", 12.8], [" >> 1", 14.55], [");", 16.1]],
  [["    let y = ", 24.65], ["f32::from_bits", 25.7], ["(i);", 26.6]],
  [["    y * ", 33.4], ["(1.5 - 0.5 * x * y * y)", 34.5]],
  [["}", 35.6]],
];
// What each row of lamps holds: from when, which bits, how long the change takes from lamp to lamp,
// and whether it runs from the first lamp or from the last.
const OUT = 41.8;
const STEPS = [
  [[8.75, 0xffffffff, .05], [10.95, x, 0]],
  [[13.0, x, .012], [14.75, half, 0], [17.55, i, -.05]],
  [[26.95, i, .02]],
  [[34.7, i, .006], [35.75, bitsOf(result), -.022]],
];
const READ = [[[6.1, () => String(X)]], [[13.0, (bits) => String(bits)]], [[29.0, () => y.toFixed(7)]], [[36.55, () => result.toFixed(7)]]];

// ---------------------------------------------------------------- the board, in its own units

const BW = 2260, BH = 1450, X0 = 170, SIZE = 62, LINE = [178, 458, 738, 1018, 1298], ROW = [292, 572, 852, 1132], PITCH = 44, SHOW = { x: 1716, w: 400, h: 74 };
const lampX = (n) => X0 + 18 + n * PITCH + (n > 0) * 20 + (n > 8) * 20;
const bitAt = (u, n) => (u >>> (31 - n)) & 1;
// How brightly lamp n of a row burns. A filament takes a moment to warm and longer to cool.
function lamp(row, n, t) {
  let v = 0, since = 0, goal = 0;
  const turn = (at, to) => { if (t < at) return; v = goal + (v - goal) * Math.exp(-(at - since) / (goal ? .05 : .16)); since = at; goal = to; };
  for (const [at, u, apart] of STEPS[row]) turn(at + (apart < 0 ? (31 - n) * -apart : n * apart), bitAt(u, n));
  turn(OUT + ((n * 7 + row * 13) % 32) * .012, 0);
  return goal + (v - goal) * Math.exp(-(t - since) / (goal ? .05 : .16));
}
// The bits as they stand at this moment, halfway through a change too.
const held = (row, t) => { let u = 0; for (let n = 0; n < 32; n++) { let b = 0; for (const [at, to, apart] of STEPS[row]) if (t >= at + (apart < 0 ? (31 - n) * -apart : n * apart)) b = bitAt(to, n); u = u * 2 + b; } return u; };

let g;
const say = (text, x, y) => stage.says(text.trim(), () => g.fillText(text, x, y));
// Red holds the light behind the code, green everything that is cut into the panel, blue the light of the counters.
function board(t) {
  g.fillStyle = "#000"; g.fillRect(-50, -50, BW + 100, BH + 100); g.globalCompositeOperation = "lighter"; g.textBaseline = "alphabetic"; g.font = `500 ${SIZE}px ${MONO}`;
  const end = soft(ramp(t, OUT - .1, OUT + .5));
  CODE.forEach((line, k) => { let col = 0; for (const [text, at] of line) { const s = t - at, on = s < 0 ? 0 : Math.max(1 - Math.exp(-s / .05), 0) * (.42 + .58 * Math.exp(-Math.max(0, s - .9) / .7)); g.fillStyle = `rgb(${Math.round(255 * Math.max(on, end))} 255 0)`; say(text, X0 + col * SIZE * .6, LINE[k]); col += text.length; } });
  // Small print: what the lamps stand for, and which bit is which.
  g.font = `500 17px ${MONO}`; g.letterSpacing = "1px";
  ROW.forEach((y, row) => { const u = row === 2 || row === 0 || row === 3; const lit = Math.round(255 * .4 * (row === 2 ? ramp(t, 27.6, 27.9) : row === 0 ? ramp(t, 10.9, 11.2) : row === 1 ? ramp(t, 22.8, 23.1) : ramp(t, 35.6, 35.9))); g.fillStyle = `rgb(${lit} 150 0)`; const label = (text, a, b) => { g.fillRect(lampX(a) - 14, y + 34, lampX(b) - lampX(a) + 28, 1.5); say(text, lampX(a) - 14, y + 58); }; if (row !== 1) { label("+", 0, 0); label("size", 1, 8); label("figures", 9, 31); } else label("32 bits, nothing else", 0, 31); });
  g.letterSpacing = "0px";
  ROW.forEach((y, row) => { let text = ""; for (const [at, of] of READ[row]) if (t >= at) text = of(held(row, t)); counter(text, SHOW.x + SHOW.w - 22, y, Math.max(0, 1 - end * 1.0)); });
  g.globalCompositeOperation = "source-over";
}
// Seven bars to a figure, slanted a little, set from the right.
const SEG = { 0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg", 6: "acdefg", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
function counter(text, right, mid, on) {
  const w = 23, h = 42, gap = 37, s = 5, bars = { a: [0, 0, w, 0], b: [w, 0, w, h / 2], c: [w, h / 2, w, h], d: [0, h, w, h], e: [0, h / 2, 0, h], f: [0, 0, 0, h / 2], g: [0, h / 2, w, h / 2] };
  const figures = []; for (const c of text) c === "." ? figures.at(-1).dot = true : figures.push({ c });
  g.save(); g.lineCap = "round"; g.lineWidth = s;
  const draw = () => { for (let k = 0; k < 10; k++) { const f = figures[figures.length - 1 - k], x = right - w - k * gap; g.save(); g.transform(1, 0, -.1, 1, x + 4, mid - h / 2);
    for (const name in bars) { const lit = f && SEG[f.c]?.includes(name), [a, b, c, d] = bars[name], ux = Math.sign(c - a) * 4.2, uy = Math.sign(d - b) * 4.2; g.strokeStyle = lit ? `rgb(0 0 ${Math.round(Math.max(9, 255 * on))})` : "rgb(0 0 9)"; g.beginPath(); g.moveTo(a + ux, b + uy); g.lineTo(c - ux, d - uy); g.stroke(); }
    if (f?.dot) { g.fillStyle = `rgb(0 0 ${Math.round(255 * on)})`; g.beginPath(); g.arc(w + 7, h, 3.4, 0, TAU); g.fill(); } g.restore(); } };
  text ? stage.says(text, draw) : draw(); g.restore();
}

// ---------------------------------------------------------------- the panel and its light

const PW = 3072, PH = 1728, ink = new OffscreenCanvas(PW, PH), inkG = ink.getContext("2d"), lit = new OffscreenCanvas(PW, PH), glass = new OffscreenCanvas(W, H);
const panel = stage.shader(lit, COMMON + `
    uniform sampler2D ink; uniform vec3 view; uniform float on[128], columns[32], rows[4]; uniform vec2 size, key, show; uniform float power;
    const vec3 AMBER = vec3(1., .47, .13), CODE = vec3(1., .74, .42), COOL = vec3(.25, 1., .82);
    // Crackle paint: the height of the finish.
    float skin(vec2 p) { return fbm(p * .42) * .9 + fbm(p * .13 + 9.) * .7; }
    float seat(vec2 p, vec2 c, float r) { return length(p - c) - r; }
    void main() {
      vec2 p = view.xy + at * vec2(3072., 1728.) / view.z; vec4 k = textureLod(ink, at, 0.);
      vec3 c = vec3(0.); vec2 q = abs(p - size * .5) - size * .5 + 26.; float edge = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - 26.;
      float e = .35; vec2 slope = vec2(skin(p + vec2(e, 0.)) - skin(p - vec2(e, 0.)), skin(p + vec2(0., e)) - skin(p - vec2(0., e))) / (2. * e);
      // The letters are milled: their upper edges are in shade and the lower ones catch the light.
      float cut = k.g; vec2 d = vec2(1.1, 0.) * view.z / vec2(3072., 1728.).x, dy = vec2(0., 1.1) * view.z / 1728.;
      vec2 wall = vec2(textureLod(ink, at + d, 0.).g - textureLod(ink, at - d, 0.).g, textureLod(ink, at + dy, 0.).g - textureLod(ink, at - dy, 0.).g);
      vec3 n = normalize(vec3(-slope * .5 - wall * 1.1, 1.)); float worn = fbm(p * .021 + 3.);
      vec3 base = mix(vec3(.030, .034, .035), vec3(.046, .050, .050), worn) * (1. + .5 * (skin(p) - .8)); float gloss = .5 + .5 * worn;
      base = mix(base, vec3(.42, .40, .35), cut * .8);
      // A window somewhere to the left: just enough to see the panel by.
      vec3 to = normalize(vec3(-key.x, -key.y, .42)); float broad = pow(max(0., dot(n, normalize(to + vec3(0., 0., 1.)))), 26.);
      c += base * vec3(.55, .72, .82) * max(0., dot(n, to)) * power * 1.5 + vec3(.55, .72, .82) * broad * gloss * power * .05;
      // Each lamp, as a small source standing over the panel.
      for (int r = 0; r < 4; r++) { float dy = p.y - rows[r]; if (abs(dy) > 420.) continue;
        for (int i = 0; i < 32; i++) { float v = on[r * 32 + i]; if (v < .004) continue; vec3 l = vec3(columns[i] - p.x, -dy, 17.); float d2 = dot(l, l); vec3 u = l / sqrt(d2); vec3 h = normalize(u + vec3(0., 0., 1.)); vec3 tint = mix(vec3(1., .25, .04), AMBER, v) * v;
          c += tint * (base * max(0., dot(n, u)) * 1700. / (d2 + 260.) + gloss * .30 * pow(max(0., dot(n, h)), 30.) * 900. / (d2 + 700.)); } }
      // The light behind the code, and what of it spills over the edge.
      vec3 halo = vec3(textureLod(ink, at, 2.5 + log2(view.z)).r * .10 + textureLod(ink, at, 4.6 + log2(view.z)).r * .10) * CODE; vec3 cool = (textureLod(ink, at, 2.5 + log2(view.z)).b * .12 + textureLod(ink, at, 4.6 + log2(view.z)).b * .12) * COOL;
      c += halo * .55 + CODE * k.r * mix(.75, 1.05, noise(p * .09)) * 1.5;
      // The counters: smoked glass in a frame.
      for (int r = 0; r < 4; r++) { vec2 s = abs(p - vec2(show.x + 200., rows[r])) - vec2(200., 37.) + 8.; float box = length(max(s, 0.)) + min(max(s.x, s.y), 0.) - 8.; if (box < 5.) { float rim = smoothstep(5., 4., box) * smoothstep(-1., 0., box); c = mix(c * smoothstep(5., 0., box) + 0., vec3(.004, .007, .008) + vec3(.5, .7, .8) * power * .035 * smoothstep(-20., 60., s.y - (p.x - show.x) * .3 + 30.), smoothstep(0., -1., box)); c += rim * vec3(.05, .055, .055) * power * 3.; if (box < 0.) c += cool * 1.4 + COOL * k.b * 1.7; } else if (box < 60.) c += cool * .3; }
      // The lamps: a steel ring, a dome of amber glass, and behind it the thread that glows.
      for (int r = 0; r < 4; r++) { if (abs(p.y - rows[r]) > 24.) continue; for (int i = 0; i < 32; i++) { vec2 o = p - vec2(columns[i], rows[r]); float a = length(o); if (a > 21.) continue; float v = on[r * 32 + i];
          if (a > 13.) { float t = (a - 13.) / 5.; vec3 m = normalize(vec3(o / a * (t - .5) * 2.2, .7)); float lit = max(0., dot(m, to)); vec3 ring = vec3(.30, .31, .32) * (.05 + .9 * power * pow(lit, 3.) * 2.2) + AMBER * v * smoothstep(1., 0., t) * .9; c = mix(ring, c, smoothstep(17.4, 18.2, a)); c *= mix(1., .35, smoothstep(18., 18.6, a) * smoothstep(21., 18.6, a)); }
          else { float z = sqrt(max(0., 1. - a * a / 169.)); vec3 m = vec3(o / 13., z); vec3 dome = vec3(.10, .028, .008) * (.25 + .5 * z) * (.4 + 2. * power); dome += vec3(.8, .9, 1.) * pow(max(0., dot(m, normalize(to + vec3(0., 0., 1.)))), 90.) * power * 2.2; vec3 fire = mix(vec3(1., .16, .02), vec3(1., .50, .15), v); float thread = exp(-pow(length(o - vec2(0., 1.)) / 5.4, 2.)); dome += v * (fire * (.75 + .8 * z) + vec3(1., .82, .52) * thread * 2.6); c = mix(dome, c, smoothstep(12.4, 13.2, a)); } } }
      // Four screws, and the edge of the plate.
      for (int s = 0; s < 4; s++) { vec2 o = p - vec2(s % 2 == 0 ? 58. : size.x - 58., s < 2 ? 58. : size.y - 58.); float a = length(o); if (a < 24.) { float w = float(s) * 1.1 + .4; vec2 u = mat2(cos(w), -sin(w), sin(w), cos(w)) * o; vec3 m = vec3(.16, .17, .17) * power * (1.2 + .8 * sin(a * 3.)) ; if (abs(u.x) < 2.6 && a < 17.) m *= .12; c = mix(m, c, smoothstep(19., 20., a)); c *= mix(1., .3, smoothstep(19.6, 20.4, a) * smoothstep(24., 20., a)); } }
      c *= smoothstep(1., -1., edge); c += vec3(.6, .8, .9) * power * .10 * smoothstep(2.4, 0., abs(edge + 2.5));
      colour = vec4(pow(clamp(c / 4., 0., 1.), vec3(1. / 2.4)) + (hash(p) - .5) / 255., 1.);
    }`);
// The lens: rays from all over the glass through the point in focus, to where they meet the panel.
const lens = stage.shader(glass, COMMON + `
    uniform sampler2D lit; uniform vec3 eye, right, up, ahead, view; uniform vec2 size; uniform float focus, open, k, turn, t, seed;
    vec3 lin(vec3 c) { return pow(c, vec3(2.4)) * 4.; }
    vec2 meet(vec3 o, vec3 d) { vec3 p = o + d * (-o.z / d.z); return vec2(p.x, -p.y); }
    void main() {
      vec2 px = vec2(2. * k / 1920.), s = (at - .5) * vec2(1920., -1080.) * px; vec3 mid = ahead + right * s.x + up * s.y, sum = vec3(0.); float all = 0.;
      vec2 a = meet(eye, mid), bx = meet(eye, mid + right * px.x) - a, by = meet(eye, mid + up * px.y) - a; vec3 sharp = eye + mid * focus;
      float fine = min(length(bx), length(by)), wide = max(length(bx), length(by)), blur = length(meet(eye + right * open, sharp - eye - right * open) - a), lod = log2(max(max(fine, wide * .3), blur * .24) * view.z);
      for (int i = 0; i < 40; i++) {
        float f = (float(i) + .5) / 40., r = sqrt(f) * open, w = float(i) * 2.39996 + turn; vec2 j = (vec2(fract(float(i) * .7549 + turn * .37), fract(float(i) * .5698 + turn * .21)) - .5) * px;
        vec3 o = eye + (right * cos(w) + up * sin(w)) * r, d = eye + (mid + right * j.x + up * j.y) * focus - o, c = vec3(0.);
        if (d.z < -.0001) { vec2 p = meet(o, d); if (p.x > 0. && p.y > 0. && p.x < size.x && p.y < size.y) c = lin(textureLod(lit, (p - view.xy) * view.z / vec2(3072., 1728.), max(0., lod)).rgb); }
        sum += c;
      }
      vec3 c = sum / 40.; vec2 there = (a - view.xy) * view.z / vec2(3072., 1728.);
      // What a bright lamp does inside a lens.
      if (mid.z < -.0001) { c += .10 * lin(textureLod(lit, there, 5.5).rgb) + .10 * lin(textureLod(lit, there, 7.).rgb) * vec3(1., .8, .6); }
      for (int i = 0; i < 14; i++) { float n = float(i); vec3 q = vec3(hash(vec2(n, 1.)) - .5, hash(vec2(n, 2.)) - .5, .3 + .6 * hash(vec2(n, 3.))); q.xy += .02 * vec2(sin(t * .3 + n), cos(t * .23 + n * 2.)); float z = q.z * focus, rad = open * abs(z - focus) / focus / z / px.x + 1.2, dist = length((s - vec2(q.x * 2. * k, q.y * 1.2 * k)) / px); c += vec3(1., .8, .6) * .22 * smoothstep(rad * 1.25 + .8, rad * .55, dist) / (rad * rad); }
      c *= 1. - .75 * dot(at - .5, at - .5); c = c * (1. + c * .10) / (1. + c); c = pow(max(c * 1.12, 0.), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .25);
      c += (hash(floor(at * vec2(1920., 1080.)) + seed) + hash(floor(at * vec2(1920., 1080.)) + seed + 7.7) - 1.) * .028 * (.5 + c.g); colour = vec4(c + .008, 1.);
    }`);

function shoot(t, { at: [x, y], away, yaw = 0, pitch = 0, roll = 0, focus, open = 0, k = .3, power = .3 }) {
  const rad = Math.PI / 180, cy = Math.cos(yaw * rad), sy = Math.sin(yaw * rad), cp = Math.cos(pitch * rad), sp = Math.sin(pitch * rad), n = [sy * cp, sp, cy * cp], eye = [x + n[0] * away, -y + n[1] * away, n[2] * away], ahead = n.map((v) => -v);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }, r0 = unit(cross(ahead, [0, 1, 0])), u0 = cross(r0, ahead), c = Math.cos(roll * rad), s = Math.sin(roll * rad), right = r0.map((v, i) => v * c + u0[i] * s), up = u0.map((v, i) => v * c - r0[i] * s);
  const far = (focus[0] - eye[0]) * ahead[0] + (-focus[1] - eye[1]) * ahead[1] - eye[2] * ahead[2];
  let left = BW, top = BH, end = 0, foot = 0; for (const [sx, sy2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const dir = ahead.map((v, i) => v + right[i] * sx * k * 1.03 + up[i] * sy2 * k * 1.03 * H / W); if (dir[2] > -.02) { left = 0; top = 0; end = BW; foot = BH; break; } const l = -eye[2] / dir[2], px = eye[0] + dir[0] * l, py = -(eye[1] + dir[1] * l); left = Math.min(left, px); end = Math.max(end, px); top = Math.min(top, py); foot = Math.max(foot, py); }
  const room = 30 + open * 1.2; left = Math.max(-4, left - room); top = Math.max(-4, top - room); end = Math.min(BW + 4, end + room); foot = Math.min(BH + 4, foot + room); const scale = Math.min(PW / (end - left), PH / (foot - top), 6), sight = [left, top, scale];
  g = inkG; g.setTransform(scale, 0, 0, scale, -left * scale, -top * scale); board(t);
  const on = []; for (let r = 0; r < 4; r++) for (let q = 0; q < 32; q++) on.push(lamp(r, q, t));
  panel({ ink, view: sight, on, columns: Array.from({ length: 32 }, (_, q) => lampX(q)), rows: ROW, size: [BW, BH], key: [.92, .55], show: [SHOW.x, SHOW.w], power });
  lens({ lit, eye, right, up, ahead, view: sight, size: [BW, BH], focus: far, open, k, turn: (t * stage.fps % 1) * 5.1, t, seed: Math.floor(t * stage.fps + .01) % 251 * .173 });
  film.drawImage(glass, 0, 0);
}

// ---------------------------------------------------------------- the shots

// Slides along the lamps stay slow: at twice this speed every lamp that passes counts as a flash.
const glide = (p) => p * .65 + p * p * (3 - 2 * p) * .35;
const SHOTS = [
  { from: 0, to: 5.2, look: (p) => ({ at: [mix(430, 700, soft(p)), mix(196, 206, p)], away: mix(1500, 1640, p), yaw: mix(-32, -20, p), pitch: -20, roll: mix(-4, -2, p), k: .3, focus: [mix(330, 640, soft(p)), 160], open: 30, power: mix(.5, .34, p) }) },
  { from: 5.2, to: 7.2, look: (p) => ({ at: [mix(1840, 1870, p), mix(268, 274, p)], away: mix(1380, 1260, p), yaw: mix(20, 14, p), pitch: -24, roll: 3, k: .26, focus: [1960, 292], open: 26 }) },
  { from: 7.2, to: 11.3, look: (p) => ({ at: [mix(560, 1120, glide(p)), mix(262, 270, p)], away: mix(1180, 1560, soft(p)), yaw: mix(-36, -16, p), pitch: -26, roll: mix(-6, -2, p), k: .3, focus: [mix(470, 1060, glide(p)), 292], open: 30 }) },
  { from: 11.3, to: 15.75, look: (p, t) => ({ at: [mix(1050, 1035, p), mix(430, 480, soft(ramp(t, 12.6, 13.4)))], away: mix(2150, 1980, p), yaw: mix(13, 6, p), pitch: mix(-22, -17, p), roll: mix(2, 1, p), k: .38, focus: [1030, 490], open: 16 }) },
  { from: 15.75, to: 17.3, look: (p) => ({ at: [mix(720, 760, p), 452], away: mix(1120, 1040, p), yaw: mix(-24, -18, p), pitch: -26, roll: -4, k: .28, focus: [mix(760, 790, p), 445], open: 26 }) },
  { from: 17.3, to: 19.6, look: (p) => ({ at: [mix(1080, 740, glide(p)), mix(530, 520, p)], away: mix(1500, 1620, p), yaw: mix(24, 10, p), pitch: -26, roll: mix(4, 1, p), k: .3, focus: [mix(1140, 800, glide(p)), 562], open: 24 }) },
  { from: 19.6, to: 24.4, look: (p) => ({ at: [mix(1880, 1905, p), mix(556, 562, p)], away: mix(1330, 1130, p), yaw: mix(-22, -12, p), pitch: -20, roll: mix(-3, -1, p), k: .26, focus: [mix(1890, 1915, p), 572], open: 24 }) },
  { from: 24.4, to: 28.9, look: (p, t) => ({ at: [mix(760, 860, soft(p)), mix(712, 742, soft(ramp(t, 26.4, 27.3)))], away: mix(1950, 1840, p), yaw: mix(-16, -5, p), pitch: mix(-24, -18, p), roll: mix(-2, 0, p), k: .33, focus: [mix(700, 860, p), 770], open: 18 }) },
  { from: 28.9, to: 33.1, look: (p) => ({ at: [mix(1885, 1870, p), mix(838, 846, p)], away: mix(1230, 1110, p), yaw: mix(18, 8, p), pitch: -22, roll: mix(3, 1, p), k: .26, focus: [1930, 852], open: 24 }) },
  { from: 33.1, to: 36.4, look: (p) => ({ at: [mix(780, 860, p), mix(1010, 1050, soft(p))], away: mix(1900, 1820, p), yaw: mix(16, 6, p), pitch: -22, roll: mix(2, 1, p), k: .33, focus: [mix(760, 860, p), 1050], open: 18 }) },
  { from: 36.4, to: 39.1, look: (p) => ({ at: [mix(1880, 1890, p), 1124], away: mix(1180, 1090, p), yaw: mix(-18, -10, p), pitch: -22, roll: -2, k: .26, focus: [1920, 1132], open: 24 }) },
  { from: 39.1, to: 99, look: (p, t) => { const q = soft(ramp(t, 39.1, 42.6)), r = ramp(t, 39.1, 45.6); return { at: [mix(1060, 1130, q), mix(800, 742, q)], away: mix(2500, 2950, q) + 50 * r, yaw: mix(12, 0, q), pitch: mix(-22, 0, q), roll: mix(2, 0, q), k: .45, focus: [1130, 725], open: mix(16, 6, q), power: mix(.3, .36, q) }; } },
];

// ---------------------------------------------------------------- what is said

// One phrase at a time, cut in whole, where the panel is darkest.
const PHRASES = []; for (const word of stage.words) { const last = PHRASES.at(-1); if (!last || /[.,]$/.test(last.text) || word.start - last.end > .1) PHRASES.push({ text: word.text, from: word.start, end: word.end }); else { last.text += " " + word.text; last.end = word.end; } }
PHRASES.forEach((p, n) => (p.to = Math.min(PHRASES[n + 1]?.from ?? 99, p.end + 1.2)));
function caption(t) {
  const now = PHRASES.find((p) => t >= Math.round(p.from * stage.fps) / stage.fps - .001 && t < Math.round(p.to * stage.fps) / stage.fps - .001); if (!now) return;
  { const veil = film.createLinearGradient(0, 860, 0, 1010); veil.addColorStop(0, "rgb(5 7 8 / 0)"); veil.addColorStop(1, "rgb(5 7 8 / .82)"); film.fillStyle = veil; film.fillRect(0, 860, W, H - 860); } film.font = "500 46px Inter"; film.letterSpacing = "-.6px"; film.textAlign = "center"; film.textBaseline = "alphabetic"; film.shadowColor = "rgb(0 0 0 / .9)"; film.shadowBlur = 24; film.fillStyle = "#f4ead9";
  stage.says(now.text, () => film.fillText(now.text, W / 2, 1010)); film.shadowBlur = 0; film.shadowColor = "transparent";
}

const ready = Promise.all([document.fonts.load(`500 40px ${MONO}`), document.fonts.load("500 40px Inter")]);
stage.draw(async (t) => { await ready; const now = Math.floor(t * stage.fps + .01) / stage.fps, shot = SHOTS.find((s) => now >= s.from - .001 && now < s.to - .001); shoot(t, shot.look(ramp(t, shot.from, Math.min(shot.to, 45.6)), t)); caption(now); });

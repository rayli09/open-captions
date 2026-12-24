// ---- The film: change this first ----
// From, to, what the narrator says. A line may break with /.
const SAYS = [
  [0.8, 3.8, "This is the sea."],
  [4.6, 8.0, "It is four millimetres across."],
  [9.0, 12.6, "And here she comes./Half a millimetre, eight legs."],
  [13.4, 16.4, "She is late for lunch."],
  [17.4, 20.0, "This is lunch."],
  [21.0, 24.2, "At this size, that was a chase."],
  [25.4, 29.0, "Then the sea begins to leave."],
  [29.4, 32.4, "It was a drop of rain."],
  [33.2, 36.8, "She pulls in her head, then her legs,/and dries."],
  [37.4, 39.6, "So does lunch."],
  [41.0, 42.1, "One year."], [42.1, 43.1, "Two."], [43.1, 44.0, "Three."], [44.0, 46.4, "Nothing happens in the fourth."],
  [46.4, 47.2, "Five."], [47.2, 47.9, "Six."], [47.9, 48.6, "Seven."], [48.6, 49.3, "Eight."], [49.3, 50.8, "Nine."],
  [51.4, 54.8, "Then, one Thursday, it rains."],
  [56.2, 59.0, "She wakes up hungry."],
  [59.8, 62.0, "Lunch wakes up first."],
  [64.6, 70.4, "It is a small sea./But it comes back."],
];
const END = 72;
// When the water goes and comes back; when each of the two dries and wakes.
const DRIES = [24.6, 38.4], RAIN = 53.4, SHE = [32.8, 37.0, 54.6, 58.4], LUNCH = [36.6, 38.8, 54.0, 55.6];
// Where she is on the ground, in tenths of a millimetre: seconds, place. She walks between them.
const WAY = [[0, -19.5], [4.6, -19.5], [16.6, -2.6], [20.4, -2.6], [25.6, 1.2], [60.4, 1.2], [61.2, 1.9], [64.2, 1.9], [73, 12]];
const PREY = [[0, 6.4], [20.8, 6.4], [24.4, 7.6], [60.6, 7.6], [99, 7.6]], FLEES = 60.9;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };
const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const ease = (p) => { p = clamp(p); const e = .12; return p < e ? p * p / (2 * e * (1 - e)) : p > 1 - e ? 1 - (1 - p) ** 2 / (2 * e * (1 - e)) : (p - e / 2) / (1 - e); };
const along = (list, t) => { const n = Math.max(1, list.findIndex(([a]) => a > t)), [a, x] = list[n - 1], [b, y] = list[n]; return mix(x, y, ease((t - a) / (b - a))); };

// ---- Her: a sack with eight legs, as points and how thick she is there ----
// Every foot stands still on the ground while it carries; that sets the pace.
const STRIDE = 1.9, STANDS = .66, SPINE = [[-2.65, 1.22, .56], [-1.80, 1.62, .94], [-.72, 1.80, 1.10], [.48, 1.78, 1.08], [1.55, 1.62, .93], [2.42, 1.38, .66]];
const LEGS = [[-2.75, 1.0, 0], [-1.42, 1.12, .5], [-.02, 1.16, .2], [1.35, 1.08, .75]];
function her(t) {
  const x = along(WAY, t), dry = (a, b) => soft((t - mix(SHE[0], SHE[1], a)) / 1.5) * (1 - soft((t - mix(SHE[2], SHE[3], b)) / 1.1)), ball = dry(.55, 0), head = dry(0, .85), walk = x / (STRIDE * STANDS);
  const moving = clamp(Math.abs(along(WAY, t + .1) - along(WAY, t - .1)) / .12), breathe = Math.sin(t * 1.7) * .02, look = Math.sin(t * .83) * .5 + Math.sin(t * 1.9 + 1) * .3, lunge = soft((t - 60.3) / .35) * (1 - soft((t - 61.4) / 1));
  const spine = SPINE.map(([u, y, r], i) => { const k = i / 5, h = i === 5 ? head : i === 0 ? dry(.8, .1) : ball; return [x + u * mix(1, i === 5 ? .40 : .46, h) + (i > 3 ? lunge * .35 * (i - 3) : 0), mix(y + .07 * moving * Math.sin(walk * 6.2832 * 2 + k * 5) + breathe + (i === 5 ? .10 * look * (1 - ball) + .1 * lunge : 0), .72 + .10 * Math.sin(k * 3.14), h), (.06 * Math.sin(walk * 6.2832 + k * 4) * moving + (i === 5 ? .1 * look : 0)) * (1 - ball), mix(r, [.42, .74, .82, .82, .74, .46][i], h) * (1 + breathe)]; });
  const feet = [], hips = [];
  LEGS.forEach(([u, h, o], i) => [-1, 1].forEach((side, j) => {
    const p = dry([.42, .55, .45, .3][i] + j * .06, [.75, .55, .35, .2][i] + j * .08), phase = ((walk + o + (j ? .5 : 0)) % 1 + 1) % 1, swing = phase > STANDS, f = swing ? (phase - STANDS) / (1 - STANDS) : phase / STANDS, reach = STRIDE * STANDS * (swing ? mix(-.5, .5, soft(f)) : mix(.5, -.5, f)), lift = swing ? Math.sin(f * Math.PI) * .34 : 0, back = i === 0 ? -.55 : 0;
    const hip = [x + u * mix(1, .42, ball), mix(h, .62, ball), side * mix(.46, .3, p)], foot = [x + u * mix(1, .6, ball) + back + reach * .8, .17 + lift, side * .86];
    const kick = t > SHE[2] && t < SHE[3] + 1.4 ? Math.sin(t * 9 + i * 2 + j) * .16 * (1 - Math.abs(p * 2 - 1)) : 0;
    hips.push([...hip, i ? .46 : .42]); feet.push([mix(foot[0], hip[0], p), mix(foot[1], hip[1], p) + kick, mix(foot[2], hip[2] * .6, p), mix(.24, .12, p)]);
  }));
  return { x, spine, feet, hips, dry: ball, head };
}
// ---- Lunch: a rotifer, which stands on its foot and turns two wheels ----
function lunch(t) {
  const x = along(PREY, t), ball = soft((t - LUNCH[0]) / (LUNCH[1] - LUNCH[0])) * (1 - soft((t - LUNCH[2]) / (LUNCH[3] - LUNCH[2]))), go = Math.max(0, t - FLEES), away = go * go * 3.4, creep = t > 20.8 && t < 24.4 ? Math.sin((t - 20.8) * 3.49) : 0, shy = Math.max(soft((t - 20.7) / .25) * (1 - soft((t - 24.4) / .8)), soft((t - 60.35) / .15) * (1 - soft((t - 61.2) / .5)));
  const long = mix(1 + .1 * Math.sin(t * 1.3) - .30 * shy + .16 * creep, .34, ball), lean = mix(-.34 + .16 * Math.sin(t * .9) + .5 * shy, 0, ball) + (go ? soft(go / .5) * 1.2 : 0), sway = .12 * Math.sin(t * 2.1);
  const R = [.10, .30, .44, .34, .38];
  const spine = R.map((r, i) => { const u = i / 4 * 2.9 * long, a = lean * (i / 4) ** 1.3 + sway * i / 4 * (1 - ball); return [x + Math.sin(a) * u + away * .75, .12 + Math.cos(a) * u * mix(1, .9, ball) + ball * .18 + away * .55, 0, mix(r, [.3, .46, .5, .42, .26][i], ball)]; });
  return { x, spine, open: (1 - ball) * (1 - .92 * shy * (go ? 0 : 1)) * soft((t - 1) / 1), dry: ball };
}

// ---- The water: a dome over the ground, that shrinks; and the picture's window on it ----
const SEA = [[0, 60, 40], [DRIES[0], 26, 15], [27.8, 13.5, 6.6], [31.6, 9.6, 3.9], [35.2, 7.4, 2.3], [DRIES[1], 5.2, -.6], [99, 5, -.6]];
function sea(t) { const n = Math.max(1, SEA.findIndex(([a]) => a > t)), [a, ...p] = SEA[n - 1], [b, ...q] = SEA[n], f = (t - a) / (b - a); return p.map((v, i) => mix(v, q[i], n === 1 ? f ** 2 : f)); }
const CAMERA = [[0, -5.2, 3.7, 92], [8.4, -5.2, 3.7, 92], [12.6, -4.6, 3.0, 128], [16.4, -1.6, 3.0, 128], [18.0, 5.4, 2.75, 156], [20.2, 5.4, 2.75, 156], [23.2, 3.9, 3.0, 128], [25.4, 3.9, 3.0, 126], [30.4, 4.1, 3.7, 80], [33.4, 4.0, 3.6, 84], [37.4, 2.4, 2.5, 142], [39.8, 4.2, 2.9, 122], [53.0, 4.2, 2.9, 116], [55.2, 2.2, 2.7, 136], [59.2, 3.2, 2.8, 132], [61.0, 3.8, 3.0, 128], [66.0, 4.4, 3.4, 108], [72, 5.6, 4.0, 88], [99, 5.6, 4, 88]];
const camera = (t) => { const n = CAMERA.findIndex(([a]) => a > t), [a, ...p] = CAMERA[n - 1], [b, ...q] = CAMERA[n], f = soft((t - a) / (b - a)); return p.map((v, i) => mix(v, q[i], f)); };

// ---- What floats: specks out of focus, and a green ball of two thousand cells ----
const floats = document.createElement("canvas").getContext("2d"); floats.canvas.width = 1920; floats.canvas.height = 1080;
const blot = (r, g, b, hard) => { const c = document.createElement("canvas"); c.width = c.height = 128; const k = c.getContext("2d"), f = k.createRadialGradient(64, 64, 0, 64, 64, 62); hard ? [[0, .34], [.72, .40], [.88, .95], [.95, .7], [1, 0]].forEach(([p, a]) => f.addColorStop(p, `rgba(${r},${g},${b},${a})`)) : [[0, 1], [.16, .8], [.32, .2], [1, 0]].forEach(([p, a]) => f.addColorStop(p, `rgba(${r},${g},${b},${a})`)); k.fillStyle = f; k.fillRect(0, 0, 128, 128); return c; };
const DISC = [blot(255, 206, 130, 1), blot(150, 190, 255, 1), blot(150, 235, 150, 1)], DOT = [blot(255, 226, 170), blot(200, 222, 255), blot(150, 245, 120)];
const CELLS = Array.from({ length: 1500 }, (_, i) => { const y = 1 - (i + .5) / 750, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)); return i < 1500 && Math.abs(y) <= 1 ? [Math.cos(a) * r, y, Math.sin(a) * r] : null; }).filter(Boolean);
const YOUNG = [[.42, .30, .2, .24], [-.40, .22, .35, .22], [.05, -.46, .2, .26], [-.2, -.1, -.5, .22], [.38, -.25, -.4, .2], [-.05, .55, -.25, .18]];
function ball(g, cx, cy, R, t) {
  const a = t * .42, ca = Math.cos(a), sa = Math.sin(a), b = .5, cb = Math.cos(b), sb = Math.sin(b), turn = ([x, y, z]) => { const u = x * ca + z * sa, w = -x * sa + z * ca; return [u * cb - y * sb, u * sb + y * cb, w]; };
  const rim = g.createRadialGradient(cx, cy, R * .7, cx, cy, R * 1.03); rim.addColorStop(0, "rgba(90,170,90,.03)"); rim.addColorStop(.86, "rgba(130,220,120,.16)"); rim.addColorStop(.97, "rgba(200,255,170,.42)"); rim.addColorStop(1, "rgba(120,200,120,0)"); g.fillStyle = rim; g.beginPath(); g.arc(cx, cy, R * 1.03, 0, 7); g.fill();
  for (const [x, y, z, r] of YOUNG) { const [u, v, w] = turn([x, y, z]), s = R * r; const f = g.createRadialGradient(cx + u * R, cy + v * R, s * .3, cx + u * R, cy + v * R, s); f.addColorStop(0, "rgba(60,150,40,.30)"); f.addColorStop(.85, "rgba(120,220,70,.55)"); f.addColorStop(1, "rgba(120,220,70,0)"); g.fillStyle = f; g.beginPath(); g.arc(cx + u * R, cy + v * R, s, 0, 7); g.fill(); for (let i = 0; i < 90; i++) { const c = CELLS[i * 16], q = turn(c); if (q[2] < -.2) continue; g.drawImage(DOT[2], cx + u * R + q[0] * s - 5, cy + v * R + q[1] * s - 5, 10, 10); } }
  for (const c of CELLS) { const [u, v, w] = turn(c), front = w > 0, s = front ? 8.5 : 6; const one = hash(Math.round(c[1] * 750), 3); g.globalAlpha = (front ? .95 : .30) * (.35 + .65 * one); g.drawImage(DOT[2], cx + u * R - s / 2 * 1.4, cy + v * R - s / 2 * 1.4, s * 1.4, s * 1.4); } g.globalAlpha = 1;
}
function drift(t, [cx, cy, s]) {
  const g = floats; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, 1920, 1080); g.globalCompositeOperation = "lighter"; const stir = t > RAIN ? 14 * Math.exp(-(t - RAIN) / 1.6) : 0;
  for (let i = 0; i < 210; i++) { const far = hash(i, 1), k = mix(.55, 1.5, far), soak = Math.abs(far - .42) * 2.2, wide = 40 * k, X = ((hash(i, 2) * 44 + t * (hash(i, 3) - .4) * .24 + Math.sin(t * (.2 + hash(i, 5) * .4) + i) * .3 - stir * (hash(i, 6) - .2) - cx * k) % 44 + 44) % 44 - 22, Y = ((hash(i, 4) * 20 + t * (hash(i, 7) - .5) * .16 + Math.cos(t * .33 + i) * .16 + stir * (hash(i, 8) - .5) * .5) % 20 + 20) % 20 - 6 - (cy - 3) * k, x = 960 + X * s * k * .92, y = 640 - Y * s * k * .92, r = (1.7 + 3 * hash(i, 9)) * s / 100 + soak * 40 * s / 110 * (.3 + 1.2 * hash(i, 10) ** 2); if (x < -60 || x > 1980 || y < -60 || y > 1140) continue; const c = hash(i, 11) < .6 ? 0 : hash(i, 11) < .85 ? 1 : 2, blur = r > 7; g.globalAlpha = blur ? clamp(4.6 / r ** 1.1, .04, .42) : .9; g.drawImage((blur ? DISC : DOT)[c], x - r * (blur ? 1 : 2.2), y - r * (blur ? 1 : 2.2), 2 * r * (blur ? 1 : 2.2), 2 * r * (blur ? 1 : 2.2)); }
  // Bacteria, a few threads, and flakes of what once was something.
  g.lineCap = "round"; for (let i = 0; i < 64; i++) { const own = (n) => hash(i + 900, n), far = own(1), k = mix(.6, 1.4, far), soak = Math.abs(far - .42), wide = 44, X = ((own(2) * wide + t * (own(3) - .4) * .3 + Math.sin(t * (.3 + own(5)) + i) * .2 - stir * (own(6) - .2) - cx * k) % wide + wide) % wide - 22, Y = ((own(4) * 20 + t * (own(7) - .6) * .14 + stir * (own(8) - .5) * .5) % 20 + 20) % 20 - 6 - (cy - 3) * k, x = 960 + X * s * k * .92, y = 640 - Y * s * k * .92; if (x < -120 || x > 2040 || y < -120 || y > 1200) continue;
    g.save(); g.translate(x, y); g.rotate(own(9) * 6.28 + t * (own(10) - .5) * .5); g.scale(s / 110, s / 110); g.filter = soak > .22 ? `blur(${(soak * 9).toFixed(1)}px)` : "none"; const ink = own(11) < .5 ? "196,214,235" : "236,206,150"; g.strokeStyle = g.fillStyle = `rgba(${ink},${.34 - .3 * soak})`;
    if (i % 8 < 5) { g.lineWidth = 2.4; g.beginPath(); g.moveTo(-5 - 6 * own(12), 0); g.quadraticCurveTo(0, 3 * own(13), 5 + 6 * own(14), 0); g.stroke(); } else if (i % 8 === 5) { g.lineWidth = 1.5; g.beginPath(); for (let n = 0; n < 26; n++) g.lineTo(n * 5 - 65, 16 * Math.sin(n * .33 + own(15) * 6 + t * .4) * own(16) + 9 * Math.sin(n * .13 + i)); g.stroke(); } else for (let n = 0; n < 22; n++) { const a = own(n + 20) * 6.28, r = 22 * own(n + 50) ** .8 * (.5 + own(17)); g.globalAlpha = .3 + .7 * own(n + 80); g.beginPath(); g.ellipse(Math.cos(a) * r * 1.5, Math.sin(a) * r, 1.2 + 4.5 * own(n + 110) ** 2, 1 + 2.4 * own(n + 140), a, 0, 7); g.fill(); }
    g.restore(); }
  g.globalAlpha = 1; const v = (t - 1.6) / 12.5; if (v > 0 && v < 1) ball(g, 960 + (mix(13.5, -21, v) - cx * .86 - 2) * s * .92, 560 - (mix(2.3, .7, v) - (cy - 3.6) + .3 * Math.sin(t * .5)) * s * .92, 1.95 * s, t);
  if (t > 64) ball(g, 960 + (mix(17, 5, (t - 64) / 10) - cx * .86 + 1) * s * .9, 540 - (mix(3.0, 4.1, (t - 64) / 10) - (cy - 3.6)) * s * .9, 1.75 * s, t);
  g.globalCompositeOperation = "source-over";
}

// ---- The narrator's words, as a mask and its soft edges ----
const type = document.createElement("canvas").getContext("2d", { willReadFrequently: false }); type.canvas.width = 1920; type.canvas.height = 540;
function speak(t) {
  const g = type; g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, 1920, 540); g.globalCompositeOperation = "lighter"; const line = SAYS.find(([a, b]) => t >= a && t < b); if (!line) return 0;
  g.font = "600 84px Baskerville"; g.textBaseline = "alphabetic"; g.letterSpacing = "0.4px";
  stage.says(line[2].replaceAll("/", " "), () => line[2].split("/").forEach((words, i) => { g.filter = "none"; g.fillStyle = "#f00"; g.fillText(words, 128, 190 + i * 104); g.filter = "blur(5px)"; g.fillStyle = "#0f0"; g.fillText(words, 128, 190 + i * 104); g.filter = "blur(18px)"; g.fillStyle = "#00f"; g.fillText(words, 128, 190 + i * 104); g.filter = "none"; }));
  const years = t > 41 && t < 49.4; return years ? 1 : soft((t - line[0]) / .5) * soft((line[1] - t) / .45);
}

const scene = Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 }), picture = stage.shader(scene, `
    uniform sampler2D floats, type;
    uniform vec4 body[6], feet[8], hips[8], prey[5]; uniform vec3 cam; uniform vec2 dome, front;
    uniform float t, seed, dry, open, eaten, said, year, dust, fade, leaf, pulled;
    const float A = .30; const vec3 UP = vec3(0, .9553365, -.2955202), DIR = vec3(0, -.2955202, -.9553365);
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float hash3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.; a *= .5; } return s; }
    float noise3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0, 1); return mix(mix(mix(hash3(i), hash3(i + e.yxx), f.x), mix(hash3(i + e.xyx), hash3(i + e.yyx), f.x), f.y), mix(mix(hash3(i + e.xxy), hash3(i + e.yxy), f.x), mix(hash3(i + e.xyy), hash3(i + e.yyy), f.x), f.y), f.z); }
    float join(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
    // A cone with round ends; .y is how far along.
    vec2 cone(vec3 p, vec4 a, vec4 b) { vec3 d = b.xyz - a.xyz, q = p - a.xyz; float h = clamp(dot(q, d) / max(dot(d, d), 1e-4), 0., 1.); return vec2(length(q - d * h) - mix(a.w, b.w, h), h); }
    float place;  // how far along her body, tail 0 to head 5
    float skin(vec3 p) {
      float d = 1e3, x = p.x + .10 * (p.y - body[2].y); place = 0.; for (int i = 0; i < 5; i++) { d = join(d, cone(p, body[i], body[i + 1]).x, .34); place += clamp((x - body[i].x) / max(body[i + 1].x - body[i].x, .35), 0., 1.); }
      float bent = dry > .01 || p.z > -2. ? noise3(p * 1.7 - vec3(body[2].x * 1.7, 0, 0)) : .5, fold = sin(place * 3.1416 + .2 + .5 * (bent - .5)), folds = mix(-.8 + 1.25 * exp(-fold * fold * 5.5) + .16 * sin(place * 25. + 7. * bent) * exp(-fold * fold * 3.), cos(place * 13.8 + .4 + 3.4 * (bent - .5)) * (.65 + .7 * bent), dry); d += mix(.062, .055, dry) * folds * smoothstep(5.2, 4.2, place) * smoothstep(-.1, .5, place);
      if (dry > .01) d += dry * (.05 * (noise3(p * 7.) - .5) + .022 * (noise3(p * 19.) - .5));
      return d;
    }
    float legs(vec3 p) { float d = 1e3; for (int i = 0; i < 8; i++) { vec2 c = cone(p, hips[i], feet[i]); d = min(d, c.x + .02 * cos(c.y * 13.)); } return d; }
    float her(vec3 p) { return join(skin(p), legs(p), .30); }
    float lunch(vec3 p) { float d = 1e3; for (int i = 0; i < 4; i++) { vec2 c = cone(p, prey[i], prey[i + 1]); d = join(d, c.x + .012 * cos((float(i) + c.y) * 15.), .16); } return d; }

    // The ground is a moss leaf, one layer of cells. x: distance to a wall, y: which cell, z: its grains.
    vec3 cells(vec2 p) { p *= vec2(.62, .40); vec2 i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = vec2(hash(i + g), hash(i + g + 37.)) * .62 + .19, r = g + o - f; float d = length(r); if (d < a) { b = a; a = d; id = hash(i + g + 9.); } else if (d < b) b = d; } return vec3(b - a, id, 0.); }
    // Grains of dust: round, of many sizes, each with a light side and its shadow. x: how much there is of one, y: how light.
    vec2 grit(vec2 p, float much) { vec2 s = vec2(0., .5); for (float k = 0.; k < 4.; k++) { vec2 q = p * (3.2 * pow(1.9, k)) + k * 17.3, i = floor(q), f = fract(q); float h = hash(i + 3.), r = .12 + .26 * hash(i + 8.); vec2 o = r + (1. - 2. * r) * vec2(hash(i), hash(i + 5.)), e = (f - o) * vec2(1., .8 + .5 * hash(i + 2.)); if (h > much * .85) continue; float d = length(e) + .26 * r * 2. * (noise(q * 7.) - .5), in1 = smoothstep(r, r * .8, d), dark = smoothstep(r * 1.5, r * .5, length(e + vec2(-.4, .32) * r)); if (in1 > .01 || dark > s.x) s = mix(vec2(max(s.x, dark * .45), mix(s.y, .12, dark * (1. - s.x))), vec2(1., .50 + .24 * dot(normalize(e + .001), vec2(-.6, -.75)) * d / r + .45 * (hash(i + 13.) - .5)), in1); } return s; }
    vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }

    // Other moss, too near or too far to be sharp.
    vec4 strands(vec2 p) { vec4 s = vec4(0); for (int i = 0; i < 11; i++) { float k = float(i), side = hash(vec2(k, 3.)), x = -15. + k * 3.4 + 3. * side, lean = (side - .5) * 2.1, w = .13 + .42 * pow(hash(vec2(k, 5.)), 2.); vec2 r = vec2(p.x * .72 - x - lean * p.y * .45 - .5 * sin(p.y * .32 + k + t * .10), p.y); float leafy = w * (1. + .16 * sin(p.y * 2.4 / w * .3 + k * 2.)), d = abs(r.x) / leafy, body = smoothstep(1.6, .3, d), rim = exp(-pow((d - .85) / .42, 2.)); float cell = .55 + .45 * smoothstep(-.6, .6, sin(p.y * 1.1 / w + k)); s.rgb += (vec3(.010, .034, .010) * body * cell + mix(vec3(.05, .10, .02), vec3(.13, .075, .015), hash(vec2(k, 8.))) * rim * .30) * cell * (.4 + .8 * hash(vec2(k, 9.))); s.a = max(s.a, body * .5 + rim * .12); } return s; }
    // The two lights: a black field lit from the side, in water; a dull day, in air.
    vec3 behind(vec2 p, vec2 px, float wet) {
      vec2 c = (px - vec2(960, 560)) / 1080.; vec3 sea = vec3(.0016, .0062, .0215) * (1.6 - 1.2 * dot(c, c)) + vec3(.006, .022, .036) * pow(fbm(p * .16 + vec2(t * .012, 3.)), 2.) * 1.5 + vec3(.030, .020, .006) * pow(fbm(p * .11 + 20.), 3.) * 1.6;
      float warm = .5 + .5 * cos(year * 6.2832); vec3 air = mix(vec3(.50, .475, .42), vec3(.41, .445, .49), warm) * (.80 + .34 * fbm(p * .10 + vec2(9., 2.))) * (1.05 - .30 * length(c + vec2(.4, .3))) + vec3(.06, .04, .02) * smoothstep(.55, .8, noise(p * .28 + 4.));
      vec4 m = strands(p + vec2(0, 1.)); sea += m.rgb * 1.1; air = mix(air, air * vec3(.74, .70, .60), m.a * .8);
      return mix(air, sea, wet);
    }
    void main() {
      vec2 px = at * vec2(1920, 1080), p = cam.xy + vec2(px.x - 960., 640. - px.y) / cam.z;
      // How much of this point is under water.
      vec2 e = vec2(dome.x, max(dome.y, .001)); float lens = dome.y > .02 ? length((p - vec2(front.x, -.35)) / (e + vec2(0, .35))) : 9.; vec2 grad = (p - vec2(front.x, -.35)) / ((e + vec2(0, .35)) * (e + vec2(0, .35))); float shore = (lens - 1.) * lens / max(length(grad) , 1e-3) ;
      shore = (lens - 1.) / max(length(grad) / max(lens, .001), 1e-3); if (p.y < 0.) shore = max(shore, 0.) + 0.;
      vec2 on = p; float z0 = 0.;
      if (p.y < .0) { float l2 = length(vec2(p.x - front.x, -p.y * 2.6 - .35 * 0.) / vec2(e.x, max(e.y, .001) * 1.25)); shore = dome.y > .02 ? (l2 - 1.) * min(e.x, 6.) : 9.; }
      // The rain comes in from the right.
      float wave = p.x - front.y - 1.1 * sin(p.y * .9 + t * 6.) * exp(-p.y * .1) - .5 * fbm(p * 1.3 + t * 5.) * 2. + p.y * .35; shore = min(shore, -wave);
      vec2 bend = vec2(0); float rim = exp(-abs(shore) * 5.);

      // Rays all run the same way, as in a microscope: nothing gets smaller with distance.
      vec3 ro = vec3(p.x, 0, 0) + UP * (p.y / .9553) * 1. - DIR * 14.; float s = 6.5, near = 1e3, hit = 0., who = 0.; vec3 q;
      float box = min(length(max(abs(p - vec2(mix(body[0].x, body[5].x, .5), 1.2)) - vec2(3.0, 1.0), 0.)) - 1.1, length(max(abs(p - .5 * (prey[0].xy + prey[4].xy)) - .5 * abs(prey[0].xy - prey[4].xy), 0.)) - 1.2);
      if (box < 0.) for (int i = 0; i < 74; i++) { q = ro + DIR * s; float a = her(q), b = lunch(q), d = min(a, b); if (d < near) near = d; if (d < .006) { hit = 1.; who = a < b ? 0. : 1.; break; } s += d * .82; if (s > 20.) break; }
      // A film of water stays round whoever is still wet.
      float film = near - .16; shore = min(shore, mix(9., film, step(.02, dome.y + .6) * smoothstep(-.6, .3, dome.y)));
      float wet = smoothstep(.02, -.02, shore);

      float out1 = 0.;  // how far out of focus
      vec3 c = behind(p, px, wet);
      // Ground.
      float gs = (0. - ro.y) / DIR.y; vec3 g = ro + DIR * gs; float edge = 2.5 + .35 * sin(g.x * .7) + .5 * pow(abs(fract(g.x * .21) - .5) * 2., 6.) * 1.2, land = smoothstep(.05, -.05, -g.z - edge);
      vec3 floorc = vec3(0);
      { vec3 k = cells(g.xz + vec2(3., 0)); float wall = smoothstep(.10, .02, k.x), inner = smoothstep(.05, .35, k.x), grains = 0.; vec2 gp = g.xz * vec2(5.6, 1.75) + .3 * noise(g.xz * 3.); vec2 gi = floor(gp); vec2 go = vec2(hash(gi), hash(gi + 5.)) * .5 + .25; float gd = length(fract(gp) - go); grains = smoothstep(.30, .16, gd) * step(hash(gi + 11.), .80) * inner; float ringg = smoothstep(.10, .0, abs(gd - .24)) * step(hash(gi + 11.), .80) * inner;
        float close = smoothstep(9., 0., abs(g.z + .4)), shade = 1.; 
        // Where the two stand it is darker.
        for (int i = 0; i < 8; i++) shade -= .10 * exp(-dot(g.xz - feet[i].xz, g.xz - feet[i].xz) * 9.) ; float under = 0.; for (int i = 0; i < 6; i++) { vec2 r = (g.xz - body[i].xz) / vec2(1., .8); under += exp(-dot(r, r) * 1.1) * .30; } under += exp(-dot(g.xz - prey[0].xz, g.xz - prey[0].xz) * 5.) * .5;
        float some = pow(hash(gi + 21.), 1.6), lip = smoothstep(.055, .085, k.x) * smoothstep(.15, .095, k.x), crowd = smoothstep(.75, .12, k.x); vec3 sea = (vec3(.020, .070, .018) * wall + vec3(.10, .21, .06) * lip * (.4 + .9 * noise(g.xz * 4.)) + vec3(.024, .120, .012) * grains * (.35 + 1.3 * some) * (.35 + .9 * crowd) + vec3(.10, .24, .04) * ringg * .75 * some * crowd + vec3(.004, .017, .006) * (.6 + .9 * k.y)) * (.45 + .75 * fbm(g.xz * .5)) * shade * (1. - .45 * min(under, 1.));
        sea += vec3(.40, .55, .20) * exp(-abs(-g.z - edge) * 13.) * .42;
        vec3 brown = mix(vec3(.20, .195, .085), vec3(.27, .205, .115), leaf) * (.62 + .55 * k.y) * (1. - .62 * wall) * (.65 + .6 * fbm(g.xz * 2.1)); brown = mix(brown, brown * .72, grains * .6); brown *= shade * (1. - .62 * min(under * 1.25, 1.)); brown += vec3(.12, .10, .07) * exp(-abs(-g.z - edge) * 11.);
        vec2 gt = grit(g.xz * vec2(1., .55), dust * 1.1); float film1 = dust * smoothstep(.35, .75, fbm(g.xz * vec2(1.3, .8) + 4.)) * .62; brown = mix(brown, vec3(.33, .305, .265) * (.75 + .5 * noise(g.xz * 17.)), film1); brown = mix(brown, mix(vec3(.46, .38, .27), vec3(.40, .385, .35), noise(g.xz * 9.)) * gt.y, gt.x * .85);
        floorc = mix(brown * mix(vec3(1.05, 1., .9), vec3(.86, .95, 1.08), .5 + .5 * cos(year * 6.2832)), sea, wet); }
      c = mix(c, floorc, land); out1 = land * clamp(abs(g.z - .35) * .34 - .16, 0., 1.);
      // What floats is only in the water.
      vec2 wob = vec2(0); vec3 fl = lin(texture(floats, at).rgb); c += fl * wet * (hit > .5 ? .35 : 1.) * 1.15;

      if (hit > .5) {
        vec2 h = vec2(.012, 0); vec3 n; if (who < .5) n = normalize(vec3(her(q + h.xyy) - her(q - h.xyy), her(q + h.yxy) - her(q - h.yxy), her(q + h.yyx) - her(q - h.yyx))); else n = normalize(vec3(lunch(q + h.xyy) - lunch(q - h.xyy), lunch(q + h.yxy) - lunch(q - h.yxy), lunch(q + h.yyx) - lunch(q - h.yyx)));
        float face = max(dot(n, -DIR), 0.), brim = pow(1. - face, 2.2), arid = who < .5 ? dry : eaten; vec3 sun = normalize(vec3(-.45, .8, .5));
        skin(q); float where = place;
        // Lit from the side in the dark: skin shines at its edge, and one looks into it.
        vec3 qb = q - vec3(who < .5 ? body[2].x : prey[0].x, 0, 0); float fine = noise3(qb * 15.), tiny = noise3(qb * 41.), part = noise3(qb * 1.1 + 5.);
        n = normalize(n + (vec3(noise3(qb * 15. + 7.), fine, noise3(qb * 15. + 19.)) - .5) * .22 * (1. - .6 * dry) + (vec3(tiny, noise3(qb * 41. + 9.), .5) - .5) * .20); face = max(dot(n, -DIR), 0.); brim = pow(1. - face, 3.4);
        vec3 glow = mix(vec3(.46, .50, .50), vec3(.27, .41, .60), smoothstep(.3, .7, part)) * (brim * 1.9 + .045 * smoothstep(.55, 1., 1. - face) + .006 + .020 * part) + vec3(1., .74, .42) * pow(max(dot(n, normalize(vec3(.75, -.35, .1))), 0.), 4.) * .30 + vec3(.72, .86, 1.) * pow(max(dot(n, normalize(vec3(-.6, .75, .1))), 0.), 6.) * .50;
        if (who < .5) { // Folds catch a little light; muscles run under the skin like threads.
          vec3 mid = body[int(min(where, 4.))].xyz; float round1 = atan(q.y - mix(mid.y, body[int(min(where, 4.)) + 1].y, fract(where)), q.z), th = abs(fract(round1 * 2.3 + .35 * sin(where * 2.2) + .12 * where) - .5), th2 = abs(fract(round1 * 1.4 - .55 * where) - .5); glow += vec3(.62, .70, .72) * (smoothstep(.035, .0, th) * .055 + smoothstep(.022, .0, th2) * .045) * smoothstep(.4, 1., where) * smoothstep(4.6, 3.9, where) * (.4 + 1.1 * fine) * (1. - dry); }
        vec3 inside = vec3(0); float thick = 0., veil = 1.;
        for (int i = 0; i < 20; i++) { vec3 r = q + DIR * (.05 + float(i) * .115 + .05 * hash(px + seed)); float d = who < .5 ? her(r) : lunch(r); if (d > .0) { if (i > 3) break; continue; } thick += .115;
          if (who < .5) { float u = place; vec3 mid = u < 5. ? mix(body[int(u)].xyz, body[min(int(u) + 1, 5)].xyz, fract(u)) : body[5].xyz; vec3 l = r - mid;
            // Cells that float about in her, and her last meal.
            vec3 rb = r - vec3(body[2].x, 0, 0); float skinny = smoothstep(0., -.14, d), herd = smoothstep(.36, .66, noise3(rb * 1.25 + vec3(t * .05, 0., 3.))) * smoothstep(.2, 1.2, u) * smoothstep(4.7, 3.6, u); vec3 seen = vec3(0);
            for (float k = 0.; k < 2.; k++) { vec3 gq = rb * (k < 1. ? 3.1 : 6.3) + 1.1 * vec3(noise3(rb * 1.7 + t * .15 + k * 5.), noise3(rb * 1.9 + 9. - t * .12), noise3(rb * 1.6 + 21.)); gq.xy = mat2(.8, .6, -.6, .8) * gq.xy; gq.yz = mat2(.8, .6, -.6, .8) * gq.yz; vec3 gi = floor(gq); float gz = .13 + .26 * pow(hash3(gi + 31.), 1.5), gr = length(fract(gq) - .5 - (1. - 2. * gz) * (vec3(hash3(gi), hash3(gi + 7.), hash3(gi + 19.)) - .5)); seen += mix(vec3(.60, .70, .78), vec3(.80, .74, .56), hash3(gi + 41.)) * smoothstep(gz, gz * .86, gr) * (.20 + .95 * smoothstep(gz * .35, gz * .9, gr)) * step(mix(.96, k < 1. ? .42 : .30, herd), hash3(gi + 3.)) * (k < 1. ? .062 : .050); }
            inside += veil * (vec3(.30, .40, .50) * .007 + seen * skinny);
            float gut = smoothstep(.50, .36, length(l * vec3(.6, 1.05, 1.) - vec3(0, .10 * sin(u * 5.) + .05 * sin(u * 13.), 0)) + .22 * (noise3(rb * 3.4) - .3)) * smoothstep(.6, 1.2, u) * smoothstep(3.7, 3.0, u), lump = smoothstep(.38, .66, noise3(rb * 8.5)) * (.55 + .7 * noise3(rb * 21.)); inside += veil * gut * mix(vec3(.60, .25, .055), vec3(.25, .27, .055), smoothstep(.35, .65, noise3(rb * 2.2 + 3.))) * (.10 + 1.25 * lump) * .30; veil *= 1. - gut * .20;
            // Mouth, two needles and the pump behind them.
            vec3 mo = body[5].xyz, ba = mix(body[4].xyz, body[3].xyz, .15); float tube = cone(r, vec4(mo + vec3(body[5].w * .85, -.12, 0), .045), vec4(ba + vec3(.42, 0, 0), .05)).x, stick = min(cone(r, vec4(mo + vec3(body[5].w * .6, -.10, 0), .02), vec4(mo + vec3(-.42, .14, .26), .035)).x, cone(r, vec4(mo + vec3(body[5].w * .6, -.10, 0), .02), vec4(mo + vec3(-.42, .02, -.26), .035)).x), pump = length((r - ba) * vec3(.85, 1.1, 1.1)) - .36;
            inside += veil * (vec3(1., .72, .28) * smoothstep(.040, .0, min(tube, stick)) * .42 * (1. - pulled) + vec3(.75, .62, .42) * smoothstep(.05, -.05, abs(pump) - .02) * .10 * (1. - pulled));
            float eye = min(length(r - (mo + vec3(.10, .26, .40))), length(r - (mo + vec3(.10, .26, -.40)))); if (eye < .10) { veil *= mix(.25, 1., pulled); }
          } else { float u = clamp((r.y - prey[0].y) / max(prey[4].y - prey[0].y, .2), 0., 1.); inside += veil * (vec3(.36, .50, .40) * .02 + vec3(.95, .46, .10) * smoothstep(.22, .05, length((r - prey[2].xyz) * vec3(1., .5, 1.))) * (.4 + .9 * noise3(r * 9.)) * .30 + vec3(1., .9, .7) * smoothstep(.13, .08, length(r - mix(prey[2].xyz, prey[3].xyz, .75))) * (.6 + .4 * sin(t * 11.)) * .22); } }
        float eyed = 0.; if (who < .5) { vec2 ey = q.xy - (body[5].xy + vec2(.14, .20)); eyed = (1. - pulled) * smoothstep(.135, .055, length(ey) + .035 * (noise(ey * 40.) - .5)) * step(0., q.z) * (1. - dry); }
        vec3 wetc = glow * (who < .5 ? 1. : .85) + inside * (1. + .3 * face) + c * mix(.42, .14, brim) * veil; wetc = mix(wetc, vec3(.006, .004, .006), eyed * .94) ;
        // Dried up she is a small brown barrel, in ordinary light.
        float occ = clamp(.35 + .65 * her(q + n * .28) / .28, .2, 1.), l = max(dot(n, sun), 0.); vec3 coat = who < .5 ? mix(vec3(.40, .30, .20), vec3(.52, .30, .13), arid) : mix(vec3(.36, .33, .25), vec3(.50, .36, .20), arid); coat *= .62 + .7 * fbm(qb.xy * 6. + qb.z * 3.); coat *= .86 + .3 * tiny; coat = mix(coat, coat * vec3(.62, .48, .38), .7 * smoothstep(.52, .70, noise3(qb * 5.2 + 3.))); coat = mix(coat, vec3(.45, .42, .37), dust * .75 * smoothstep(.45, .95, n.y + .3 * noise(q.xz * 9.)));
        vec3 dryc = coat * (vec3(.42, .45, .50) * (.55 + .45 * n.y) + vec3(1.0, .90, .74) * l * .85) * mix(vec3(1.), vec3(occ * occ, occ * occ * occ, occ * occ * occ), who < .5 ? .85 : 0.) + vec3(.40, .17, .035) * brim * (.5 + .6 * max(n.y, 0.)) * arid + vec3(.55, .52, .46) * pow(max(dot(reflect(DIR, n), sun), 0.), 18.) * .16 * arid * (1. - dust * .7) + brim * vec3(.10, .09, .07) + vec3(.35) * pow(max(dot(reflect(DIR, n), sun), 0.), 24.) * (1. - arid) * .7; dryc = mix(dryc, vec3(.02), eyed * .8);
        c = mix(dryc, wetc, wet); out1 = clamp((abs(q.z - .45) - .45) * .55, 0., 1.) * (1. - .75 * eyed);
      }
      // Claws: four to a foot, and the wheels of the other one.
      for (int i = 0; i < 8; i++) { vec2 f = feet[i].xy + vec2(0, feet[i].z * -.309 * -1. * 0.); f = vec2(feet[i].x, feet[i].y * 1. + (-feet[i].z) * .309); vec2 r = p - f; float w = feet[i].w; if (length(r) > .7 || w < .13) continue; float d = 9.; for (int k = 0; k < 4; k++) { float a = -2.25 + float(k) * .46 + (i < 2 ? -.7 : .35), l = clamp(dot(r, vec2(cos(a), sin(a))), w * .6, w + .24); vec2 bow = vec2(cos(a), sin(a)) * l + vec2(-sin(a), cos(a)) * .055 * sin((l - w * .6) * 9.); d = min(d, length(r - bow) - .022 * (1. - .75 * (l - w * .6) / .35)); } float ink = smoothstep(.02, -.01, d) * smoothstep(.13, .19, w) * (feet[i].z < 0. && hit > .5 && who < .5 ? 0. : 1.); c = mix(c, mix(vec3(.20, .13, .07), vec3(.95, .82, .60), wet), ink * .85); }
      if (open > .02) for (int k = 0; k < 2; k++) { vec2 up = normalize(prey[4].xy - prey[3].xy), si = vec2(up.y, -up.x), m = prey[4].xy + up * .20 + si * (k == 0 ? -.36 : .36) * open, r = p - m; r = vec2(dot(r, si), dot(r, up)); r.y *= 2.1; float l = length(r), a = atan(r.y, r.x), turn = (k == 0 ? 1. : -1.) * t * 9.; float ring = smoothstep(.07, .0, abs(l - .33 * open)), hair = smoothstep(.0, .10, l - .33 * open) * smoothstep(.30, .10, l - .33 * open) * pow(.5 + .5 * sin(a * 13. + turn), 3.), bead = pow(.5 + .5 * sin(a * 13. + turn), 2.); c += (vec3(.55, .72, .85) * ring * (.35 + bead) + vec3(.6, .72, .9) * hair * .75 + vec3(.10, .16, .20) * smoothstep(.36, .30, l)) * open * wet; }

      // The surface: a bright line with a dark one beside it, wider the lower the water stands.
      float skinl = exp(-pow(shore / .035, 2.)), darkl = exp(-pow((shore + .10) / .07, 2.)), glowl = exp(-max(-shore, 0.) * 3.2) * step(shore, 0.); if (abs(shore) < 3.) { c *= 1. - .55 * darkl; c += vec3(.95, .97, 1.) * skinl * .85 + vec3(.10, .17, .22) * glowl * (.5 + .7 * smoothstep(-1., 6., p.y)); c *= 1. - .35 * exp(-max(shore, 0.) * 5.) * step(0., shore) * (p.y < .3 ? 1. : .25); }

      // The words lie in the same water: letters of glass there, letters of ink in the air.
      if (px.y < 540.) { vec2 w = vec2(px.x, px.y); w += wet * vec2(sin(px.y * .021 + t * 1.3) * 2.0, cos(px.x * .013 + t * 1.1) * 2.4) + (1. - smoothstep(.0, .5, abs(shore))) * vec2(9., 5.) * sin(shore * 14.); vec4 m = texture(type, w / vec2(1920, 540)); float soft1 = m.g; float in1 = m.r;
        float edgeT = in1 * pow(1. - smoothstep(.30, 1.0, soft1), 1.); vec2 o = vec2(1.5) / vec2(1920, 540); float gx = texture(type, w / vec2(1920, 540) + vec2(o.x * 2., 0)).g - texture(type, w / vec2(1920, 540) - vec2(o.x * 2., 0)).g, gy = texture(type, w / vec2(1920, 540) + vec2(0, o.y * 2.)).g - texture(type, w / vec2(1920, 540) - vec2(0, o.y * 2.)).g;
        vec3 glass = in1 * (vec3(.66, .78, .92) * .60 + vec3(1., .82, .52) * clamp((gx + gy) * 2.4, 0., 1.) * .8 + vec3(.8, .95, 1.) * clamp(-(gx + gy) * 2.4, 0., 1.) * 1.0) + vec3(.16, .26, .42) * m.b * .30;
        c = mix(mix(c, vec3(.018, .012, .008), in1 * .985 * said), c * (1. - in1 * .55 * said) + glass * 1.12 * said, wet); }
      c *= 1. - .55 * pow(length((at - .5) * vec2(1.12, 1.)), 2.4) * 1.6; c *= fade;
      c = c / (1. + .18 * c); c = pow(max(c, 0.), vec3(1. / 2.2)); out1 *= smoothstep(0., .4, abs(shore)); float a = 1. - .5 * out1; colour = vec4(clamp(c, 0., 1.) * a, a);
    }`);
// The microscope: sharp in one plane and nowhere else (the picture's alpha says how far off that is), a little colour at edges far
// from the middle, light that bleeds, and the grain of the film.
const film = stage.shader(document.getElementById("view"), `
    uniform sampler2D scene; uniform float seed;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    void main() {
      vec2 px = at * vec2(1920, 1080), e = 1. / vec2(1920, 1080), mid = (at - .5) * vec2(1.7778, 1.); vec4 here = texture(scene, at); float out1 = (1. - here.a) * 2.; vec3 sum = here.rgb / here.a; float n = 1.; float turn = hash(px) * .12;
      for (float i = 1.; i < 29.; i++) { float r = sqrt(i / 28.) * 9., a = i * 2.39996 + turn; vec4 s = texture(scene, at + vec2(cos(a), sin(a)) * r * e); float k = max((1. - s.a) * 2., 0.) * 9., w = smoothstep(r - 1., r + .5, max(k, .95)) * (s.a > here.a + .1 ? .6 : 1.); if (r < 2.4) w = max(w, smoothstep(r - .8, r + .8, out1 * 9.)); sum += s.rgb / s.a * w; n += w; }
      vec3 c = sum / n; float edge = dot(mid, mid); vec2 fr = mid * edge * 1.5 * e; vec4 a1 = texture(scene, at + fr), a2 = texture(scene, at - fr); c.r += (a1.r / a1.a - here.r / here.a) * .8 * (1. - out1); c.b += (a2.b / a2.a - here.b / here.a) * .8 * (1. - out1);
      vec3 glow = max(textureLod(scene, at, 4.6).rgb - .22, 0.) * .6 + max(textureLod(scene, at, 6.2).rgb - .22, 0.) * .4; float lum = dot(c, vec3(.3, .59, .11)); c += glow * vec3(.10, .09, .10) * (1. - c) * smoothstep(.62, .25, dot(glow, vec3(.8))); c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, .92);
      vec3 g = vec3(noise(px * .6 + seed * 17.3), noise(px * .6 + seed * 17.3 + 91.), noise(px * .6 + seed * 17.3 + 47.)) - .5; g = mix(vec3(g.g), g, .35) + .5 * (hash(px + seed * 1.9) - .5); c += g * (.020 + .12 * lum * (1. - lum)); colour = vec4(c, 1);
    }`);

stage.draw((time) => {
  const f = Math.round(time * 24), t = f / 24 + 1e-4, cam = camera(t), a = her(t), b = lunch(t), d = sea(t), wave = t < RAIN ? 40 : mix(17, -34, ((t - RAIN) / 1.15)), said = speak(t);
  drift(t, cam); if (t > RAIN) { cam[0] += .10 * Math.sin(t * 31) * Math.exp(-(t - RAIN) / .35); cam[1] += .08 * Math.sin(t * 27) * Math.exp(-(t - RAIN) / .35); }
  const years = clamp((t - 41) / 9.4, 0, 1) * 9;
  picture({ floats: floats.canvas, type: type.canvas, body: a.spine.flat(), feet: a.feet.flat(), hips: a.hips.flat(), prey: b.spine.flat(), cam, dome: d, front: [mix(4, 3.9, 1), wave], t, seed: f % 991, dry: a.dry, pulled: a.head, open: b.open, eaten: b.dry, said, year: years + .1, dust: t > RAIN + 1.2 ? 0 : soft(years / 9), leaf: t > RAIN + 1.2 ? 0 : soft((t - 34) / 6), fade: soft(t / 1.4) * soft((END - t) / 1.4) });
  film({ scene, seed: f % 991 });
});

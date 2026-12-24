// ---- When, in seconds. The band plays two beats a second, and what lands, lands on a beat. ----
const AT = { sunday: 1, sun: 3, warm: 4, vera: 8, advice: 12, money: 16.5, thunder: 21, frost: 25, fog: 30, six: 35.5, pudding: 44, next: 49.5, dark: 54.5, end: 57 };

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, part = (t, a, b, ease = soft) => ease((t - a) / (b - a));
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const INK = { land: "#87824a", sea: "#68767c", dark: "#141514", white: "#efece0", yellow: "#ffe352", blue: "#26356f" };

// ---- The country: a house from above. Rooms are islands, walls are water, doors are the places where one can cross. Board: 2000 by 1500. ----
const ROOMS = [[360, 330, 540, 500], [926, 330, 814, 500], [360, 856, 820, 154], [1206, 856, 534, 434], [360, 1036, 820, 254]];
const DOORS = [[892, 520, 42, 96], [600, 822, 96, 42], [1010, 822, 96, 42], [1172, 888, 42, 92], [560, 1002, 96, 42], [236, 902, 132, 66]];
const NAMES = [["KITCHEN", 384, 806], ["DINING ROOM", 950, 806], ["HALL", 790, 986], ["BACK ROOM", 1230, 1266], ["FRONT ROOM", 960, 1266], ["STREET", 66, 948]];
// ---- Everything that sticks to it. `on` is when it lands, `off` when it is taken away; `go` moves it: [time, x, y, turn, easing]. ----
const strip = (words, x, y, on, off) => ({ kind: "strip", words, x, y, on, off });
const THINGS = [
  { kind: "title", x: 0, y: 70, on: AT.sunday }, { kind: "strip", words: "NEXT", x: 118, y: 70, on: AT.next + 1.5, tall: 104 },
  { kind: "sun", x: 470, y: 440, on: AT.sun, size: 1.1 }, { kind: "disc", n: 24, x: 690, y: 470, on: AT.sun + 1 }, { kind: "disc", n: 27, x: 694, y: 466, on: AT.sun + 2.5, r: .06 }, { kind: "disc", n: 31, x: 688, y: 471, on: AT.sun + 3.5, r: -.05, off: AT.next - .5 },
  strip("WARM IN THE KITCHEN", 372, 222, AT.warm, AT.advice + .5),
  { kind: "wind", n: 40, x: -330, y: 935, on: -9, go: [[AT.vera + .3, -330, 935, 0], [AT.vera + 1, 300, 935, 0, "ease-out"], [AT.vera + 2.4, 330, 935, 0, "linear"], [AT.vera + 3, 640, 935, 0, "ease-in"], [AT.vera + 3.45, 648, 800, -1.45, "linear"], [AT.vera + 4, 545, 640, -1.2, "ease-out"]], off: AT.pudding - .5 },
  strip("AUNT VERA, GUSTING 40", 60, 1052, AT.vera + 1.5, AT.money),
  { kind: "cloud", dark: false, x: 760, y: 610, on: AT.advice + 1, size: 1.15, off: AT.pudding - .4 }, ...[0, 1, 2, 3, 4].map((i) => ({ kind: "drop", x: 668 + i * 46, y: 722 + (i % 2) * 26, on: AT.advice + 2 + [0, .5, .75, 1, 1.25][i], off: AT.pudding - .4 + i * .04 })), { kind: "disc", n: 19, x: 692, y: 468, on: AT.advice + 3.5, r: .08, off: AT.next - .45 },
  strip("SHOWERS OF ADVICE", 372, 222, AT.advice + 1.5, AT.money + .1),
  { kind: "sun", x: 1050, y: 440, on: -9, size: 1, off: AT.thunder - .06, shove: true }, { kind: "disc", n: 21, x: 1630, y: 430, on: -9 },
  strip("SOMEBODY MENTIONS MONEY", 874, 222, AT.money + .5, AT.thunder + .7),
  { kind: "cloud", dark: true, x: 1335, y: 500, on: AT.thunder, size: 2.25, fall: AT.pudding + .5 }, { kind: "bolt", x: 1290, y: 690, on: AT.thunder + .5, size: 1.5, off: AT.pudding + 3.0 }, { kind: "bolt", x: 1420, y: 706, on: AT.thunder + .75, size: 1.2, r: -.15, off: AT.pudding + 3.1 },
  strip("THUNDER BY THE SOUP", 874, 222, AT.thunder + 1, AT.frost + .7),
  ...[[1180, 720], [1240, 764], [1130, 776], [1510, 730], [1570, 770]].map(([x, y], i) => ({ kind: "flake", x, y, on: AT.frost + i * .5, r: i * .4, off: AT.pudding + 3.2 + i * .05 })), { kind: "disc", n: 0, x: 1634, y: 434, on: AT.frost + 2.5, r: .07, off: AT.pudding + 4 },
  strip("A LONG FROST", 874, 222, AT.frost + 1, AT.pudding - .3),
  ...[0, 1, 2, 3].map((i) => ({ kind: "fog", x: 1500 + [0, 26, -18, 14][i], y: 1010 + i * 52, on: -9, r: [.01, -.015, .02, -.01][i], slip: [AT.six + 5, AT.six + 5.5, AT.six + 4.75, AT.six + 6][i], back: AT.next + 2 })),
  strip("FOG IN GRANDFATHER’S CHAIR", 896, 1306, AT.fog + 1, AT.six + 4.5), strip("VISIBILITY: 1964", 896, 1396, AT.fog + 3, AT.six + 4.6),
  { kind: "sun", small: true, x: 1345, y: 800, on: -9, size: .62, go: [[AT.six + .4, 1345, 770, 0], [AT.six + 1.2, 1062, 780, -1, "ease-in"], [AT.six + 1.8, 1062, 930, -2, "linear"], [AT.six + 2.5, 1240, 934, -3.2, "linear"], [AT.six + 3.6, 1336, 1100, -4.4, "ease-out"]] },
  strip("BRIGHT SPELL, AGED SIX", 896, 1306, AT.six + 5, AT.next - .6),
  { kind: "sun", x: 1345, y: 560, on: AT.pudding + 3.5, size: 1.5 }, strip("CLEARING BY PUDDING", 874, 222, AT.pudding + 3, AT.next - .4),
  { kind: "wind", n: 40, x: 160, y: 935, on: AT.next + 3 },
];
THINGS.forEach((o, i) => { o.size ??= 1; o.r ??= 0; o.id = i; });

// ---- Where a thing is at a time: x, y, turned, off the board by z, or null. It is thrown on from below right, where a presenter would stand. ----
const FLIGHT = .22, SLAM = AT.thunder;
const pose = (o, t) => {
  if (t < o.on - FLIGHT || (o.off && t > o.off + .3)) return null; let { x, y, r } = o, z = 0; if (o.go) { [x, y, r] = stage.keys(t, o.go.map(([a, X, Y, R, e]) => [a, [X, Y, R], e ?? "linear"])); if (o.kind === "sun") r *= 1; }
  if (t < o.on) { const k = (o.on - t) / FLIGHT; z = 900 * k ** 1.3; x += 380 * k * k; y += 460 * k * k; r += .5 * k; } else { const k = t - o.on; r += .035 * Math.exp(-k * 16) * Math.cos(k * 70) * (o.on > 0 ? 1 : 0); }
  if (o.off && t > o.off) { const k = (t - o.off) / .3; z = 900 * k ** 1.7; x += 420 * k * k; y += 520 * k * k; r += .5 * k; }
  if (o.on < SLAM && t > SLAM && t < SLAM + .8) { const k = t - SLAM; r += .05 * Math.exp(-k * 7) * Math.sin(k * 60 + o.id * 2.1); }
  if (o.slip) { const k = t - o.slip; if (t > o.back) { const j = clamp((o.back + o.id % 4 * .12 + .2 - t) / .2); if (j >= 1) return null; z = 900 * j ** 1.3; x += 380 * j * j; y += 460 * j * j; } else if (k > 0) { r += .10 * soft(k * 3) * (o.id % 2 ? 1 : -1); y += 26 * soft(k * 2.4) + 1500 * Math.max(0, k - .45) ** 2; if (y > 1900) return null; } }
  if (o.fall) { const k = t - o.fall; if (k > 0) { const s = soft(k / .5); r += .20 * s - .05 * Math.exp(-Math.max(0, k - .4) * 5) * Math.sin(Math.max(0, k - .4) * 22) + .9 * Math.max(0, k - 1.5) ** 2; x += 24 * s; y += 34 * s + 46 * part(k, .9, 1.45, (v) => clamp(v) ** 2) + 2600 * Math.max(0, k - 1.45) ** 2; if (y > 2300) return null; } }
  return { x, y, r, z };
};

// ---- Drawing. Everything is drawn twice: in its colours, and as heights, from which the light and the shadows come. ----
const W = 1728, H = 1296, tints = canvas(W, H), highs = canvas(W, H), tg = tints.getContext("2d"), hg = highs.getContext("2d");
const lift = (mm) => Math.round(Math.sqrt(clamp(mm / 80)) * 255);
const BOLD = '"HelveticaNeue-CondensedBold", "Helvetica Neue"', wiggle = (() => { const rnd = dice(5), n = Array.from({ length: 512 }, () => rnd() * 2 - 1); return (s) => { const i = Math.floor(s), f = s - i; return mix(n[i & 511], n[(i + 1) & 511], f * f * (3 - 2 * f)); }; })();
// A coast: the outline of rooms and doors together, a little uneven, as if cut with a knife along a drawing.
const coast = (() => { const p = new Path2D(); const edge = ([x, y, w, h], seed, bump) => { const pts = []; const side = (x0, y0, x1, y1, nx, ny) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 7)); for (let i = 0; i < n; i++) { const k = i / n, s = seed + (x0 + (x1 - x0) * k) * .021 + (y0 + (y1 - y0) * k) * .023, b = bump * (wiggle(s * 3) * 2.2 + wiggle(s * 9 + 40) * 1.6) * Math.min(1, k * 8, (1 - k) * 8); pts.push([x0 + (x1 - x0) * k + nx * b, y0 + (y1 - y0) * k + ny * b]); } }; side(x, y, x + w, y, 0, 1); side(x + w, y, x + w, y + h, 1, 0); side(x + w, y + h, x, y + h, 0, 1); side(x, y + h, x, y, 1, 0); p.moveTo(...pts[0]); pts.slice(1).forEach((q) => p.lineTo(...q)); p.closePath(); }; ROOMS.forEach((r, i) => edge(r, i * 37, 1)); DOORS.forEach((r, i) => edge(r, i * 53 + 9, .5)); return p; })();
const chairs = [[1180, 470], [1290, 455], [1400, 455], [1510, 470], [1180, 690], [1290, 705], [1400, 705], [1510, 690]];
const map = (g, high) => {
  g.fillStyle = high ? "#000" : INK.sea; g.fillRect(-60, -60, 2120, 1620);
  if (high) { g.fillStyle = `rgb(${lift(2.2)},0,0)`; g.fill(coast); return; }
  g.save(); g.translate(-5, 6); g.fillStyle = INK.dark; g.fill(coast); g.restore(); g.fillStyle = INK.land; g.fill(coast);
  // Furniture, as contours on a map.
  g.strokeStyle = "rgba(38,36,14,.62)"; g.lineWidth = 3; g.lineJoin = "round"; const box = (x, y, w, h, r = 8) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); }, ring = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
  box(1130, 500, 430, 160, 70); chairs.forEach(([x, y]) => box(x - 24, y - 20 + (y < 600 ? 8 : -8), 48, 40, 10)); for (const [x, y] of [[1190, 545], [1300, 540], [1400, 540], [1505, 550], [1190, 618], [1300, 622], [1400, 622], [1505, 615]]) ring(x, y, 15); ring(1345, 580, 26);
  box(372, 560, 92, 150, 4); for (const [x, y] of [[398, 596], [438, 596], [398, 640], [438, 640]]) ring(x, y, 13); box(560, 342, 220, 60, 4); box(590, 350, 70, 44, 8);
  box(1442, 1010, 150, 170, 26); box(1466, 1036, 102, 118, 16); box(1220, 1130, 50, 120, 4); box(420, 1204, 260, 74, 18); box(440, 1204, 110, 52, 10); box(550, 1204, 110, 52, 10); g.beginPath(); for (let i = 0; i < 11; i++) { g.moveTo(800 + i * 26, 1040); g.lineTo(800 + i * 26, 1130); } g.moveTo(800, 1130); g.lineTo(1060, 1130); g.stroke();
  g.fillStyle = "rgba(28,27,12,.86)"; g.textAlign = "left"; g.letterSpacing = "3px"; NAMES.forEach(([s, x, y]) => { g.font = `27px ${BOLD}`; g.fillText(s, x, y); }); g.letterSpacing = "0px";
};
const cloudPath = (() => { const p = new Path2D(); p.moveTo(-74, 44); p.arc(-70, 8, 36, Math.PI * .56, Math.PI * 1.56); p.arc(-14, -28, 50, Math.PI * 1.06, Math.PI * 1.86); p.arc(64, 2, 42, Math.PI * 1.42, Math.PI * .46); p.closePath(); return p; })();
const rays = (g, r0, r1, n, w, from = 0, to = TAU) => { g.lineWidth = w; g.lineCap = "round"; g.beginPath(); for (let i = 0; i < n; i++) { const a = from + (to - from) * i / n; g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); } g.stroke(); };
let mute = 0;
const DRAW = {
  strip(g, o, ink, print) { const tall = o.tall ?? 82, size = tall * .80; g.font = `${size}px ${BOLD}`; g.letterSpacing = "1.5px"; o.wide ??= g.measureText(o.words).width; const w = o.wide + 44; g.fillStyle = ink(INK.blue); g.fillRect(0, 0, w, tall); if (print && !mute) { g.fillStyle = INK.white; g.textAlign = "left"; g.fillText(o.words, 22, tall * .79); } g.letterSpacing = "0px"; },
  title(g, o, ink, print) { g.fillStyle = ink(INK.blue); g.fillRect(0, 0, 720, 104); if (print && !mute) { g.font = `84px ${BOLD}`; g.letterSpacing = "3px"; g.textAlign = "left"; g.fillStyle = INK.white; g.fillText("SUNDAY", 372, 82); g.letterSpacing = "0px"; } },
  disc(g, o, ink, print) { g.fillStyle = ink(INK.yellow); g.beginPath(); g.arc(0, 0, 58, 0, TAU); g.fill(); if (print) { g.strokeStyle = "rgba(60,50,0,.5)"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 52, 0, TAU); g.stroke(); g.fillStyle = INK.dark; g.textAlign = "center"; g.font = '500 74px "Helvetica Neue"'; g.letterSpacing = "-3px"; g.fillText(o.n, -1.5, 27); g.letterSpacing = "0px"; } },
  sun(g, o, ink) { g.strokeStyle = g.fillStyle = ink(INK.yellow); g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill(); rays(g, 54, 78, 14, 9); },
  cloud(g, o, ink) { g.lineJoin = "round"; g.strokeStyle = ink(o.dark ? INK.dark : INK.white); g.lineWidth = o.dark ? 17 : 14; if (o.dark) { g.fillStyle = ink("#262827"); g.fill(cloudPath); } g.stroke(cloudPath); },
  drop(g, o, ink) { g.fillStyle = ink(INK.dark); g.beginPath(); g.moveTo(5, -26); g.quadraticCurveTo(17, 2, 11, 13); g.arc(0, 11, 12.5, .2, Math.PI * .98); g.quadraticCurveTo(-11, -4, 5, -26); g.fill(); },
  bolt(g, o, ink) { g.fillStyle = ink(INK.yellow); g.beginPath(); [[8, -66], [-30, 8], [-6, 6], [-22, 70], [32, -14], [6, -12], [34, -66]].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); },
  flake(g, o, ink) { g.strokeStyle = ink(INK.white); rays(g, 0, 27, 6, 8.5); },
  fog(g, o, ink) { g.fillStyle = ink(INK.white); g.beginPath(); g.roundRect(-170, -13, 340, 26, 13); g.fill(); },
  wind(g, o, ink, print) { g.fillStyle = g.strokeStyle = ink(INK.dark); g.lineWidth = 26; g.lineCap = "butt"; g.beginPath(); g.moveTo(-60, 0); g.lineTo(70, 0); g.stroke(); g.beginPath(); g.moveTo(140, 0); g.lineTo(58, -48); g.lineTo(58, 48); g.closePath(); g.fill(); g.beginPath(); g.arc(-92, 0, 58, 0, TAU); g.fill(); if (print) { g.save(); g.translate(-92, 0); g.rotate(-(o.now ?? 0)); g.fillStyle = INK.white; g.textAlign = "center"; g.font = '500 66px "Helvetica Neue"'; g.letterSpacing = "-2px"; g.fillText(o.n, -1, 24); g.restore(); g.letterSpacing = "0px"; } },
};
// Lines of equal pressure, laid round the table one after another, and closer the more is said.
const isobars = (g, t, high) => { const gone = part(t, AT.pudding + 2, AT.pudding + 3.2), squeeze = part(t, AT.money + 2, AT.thunder); g.lineWidth = 5; g.strokeStyle = high ? `rgb(${lift(1.2)},0,0)` : INK.dark; g.lineCap = "round"; for (let i = 0; i < 7; i++) { const k = part(t, AT.money + 1 + i * .5, AT.money + 1.9 + i * .5) - gone; if (k <= 0) continue; const R = 1 + i * mix(.20, .105, squeeze); g.beginPath(); const n = 140; for (let j = 0; j <= n * k; j++) { const a = j / n * TAU + i * 1.1, b = 1 + .035 * Math.sin(a * 2 + 1 + i * .3) + .025 * Math.sin(a * 3 + i * .5); const x = 1345 + Math.cos(a) * 262 * R * b, y = 580 + Math.sin(a) * 165 * R * b; j ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } };
const scene = (t, frame) => { for (const [g, high] of [[tg, false], [hg, true]]) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.setTransform(W / frame[2], 0, 0, H / frame[3], -frame[0] * W / frame[2], -frame[1] * H / frame[3]); map(g, high); if (high) g.globalCompositeOperation = "lighten"; isobars(g, t, high);
  // What is in the air is in front of what is on the board.
  for (const air of [false, true]) THINGS.forEach((o) => { const p = pose(o, t); if (!p || p.z > 0 !== air) return; const s = o.size * (1 + p.z / 1400); o.now = p.r; const bed = o.kind === "strip" ? 3.6 : o.kind === "title" ? 3 : o.kind === "drop" || o.kind === "flake" ? 5 : 4.6 + (o.id % 5) * .35, v = lift(Math.min(80, bed + p.z * .4)); g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(s, s); DRAW[o.kind](g, o, high ? () => `rgb(${v},255,0)` : (c) => c, !high); g.restore(); });
} };

// ---- The board and the studio round it. Millimetres: x right, y down, z towards the camera; the board's face is z = 0. ----
const raw = document.createElement("canvas"); raw.width = 1440; raw.height = 1080;
const look = stage.shader(raw, `
    uniform sampler2D tints, highs; uniform vec4 frame; uniform vec3 eye, right, up, ahead; uniform vec2 jig; uniform float wide, focus, lens, level, grain;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float cloud(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .25 + noise(p * 4.3 + 3.) * .125 + noise(p * 8.7) * .0625; }
    vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
    vec2 place(vec2 p) { return (p - frame.xy) / frame.zw; }
    float high(vec2 p) { float v = textureLod(highs, place(p), 0.).r; return v * v * 80.; }
    const vec3 SUN = normalize(vec3(-.46, -.72, 1.05));
    vec3 face(vec2 p, vec3 v) {
      vec2 px = frame.zw / vec2(${W}., ${H}.); vec4 g = textureLod(highs, place(p), 0.); vec3 c = lin(textureLod(tints, place(p), 0.).rgb); float h = g.r * g.r * 80., rubber = step(.5, g.g), e = max(1.1, px.x * 1.1);
      vec2 s = vec2(high(p + vec2(e, 0.)) - high(p - vec2(e, 0.)), high(p + vec2(0., e)) - high(p - vec2(0., e))) / (2. * e); s = clamp(s, -1.3, 1.3); vec3 n = normalize(vec3(-s * .8, 1.));
      // Years of use: scuffs where magnets have been pushed about, thumbs, a brush's lines in the paint.
      float brush = noise(p * vec2(.006, .34)) - .5, tooth = noise(p * .55) - .5, scuff = smoothstep(.60, .82, noise(vec2(dot(p, vec2(.9, .43)) * .010, dot(p, vec2(-.43, .9)) * .16))) * smoothstep(.40, .62, cloud(p * .006)), thumb = cloud(p * .012 + 9.);
      if (rubber < .5) { c *= 1. + .10 * brush + .10 * tooth + .22 * (thumb - .45); c = mix(c, c * .6 + .12, scuff * .40); n.xy += (vec2(noise(p * .5), noise(p * .5 + 40.)) - .5) * .05; }
      else { c *= .94 + .14 * (cloud(p * .05 + 3.) - .4); c += .010 * smoothstep(.75, .95, noise(p * .9)); n.xy += (vec2(noise(p * .05), noise(p * .05 + 40.)) - .5) * .06; }
      n = normalize(n);
      // Shadow: walk towards the lamp through the heights. The lamp has a size, so every sample goes its own way.
      vec3 l = normalize(SUN + vec3((vec2(hash(p + grain), hash(p.yx + grain + 5.)) - .5) * .30, 0.)); float dark = 0., o = hash(p * 1.3 + grain); for (int i = 0; i < 26; i++) { float k = (float(i) + o) / 26.; k = k * k * 84.; float need = h + .5 + k; vec2 q = p + l.xy / l.z * k; if (high(q) > need) { dark = 1.; break; } }
      // Close to an edge even the light from the room is less.
      float hush = 0.; for (int i = 0; i < 8; i++) { float a = float(i) * .785 + o * .7; hush += clamp((high(p + vec2(cos(a), sin(a)) * 9.) - h) / 7., 0., 1.); } hush /= 8.;
      float pool = 1.12 - .55 * smoothstep(300., 1500., length((p - vec2(980., 640.)) * vec2(.9, 1.1))), d = max(dot(n, l), 0.);
      vec3 r = reflect(-v, n); float spot = pow(max(dot(r, normalize(vec3(-.30, -.50, 1.))), 0.), mix(9., 26., rubber)) * mix(.030, .085, rubber);
      return (c * (d * 1.35 * (1. - dark) * vec3(1., .955, .87) + (1. - .75 * hush) * .34 * vec3(.80, .92, 1.10)) + spot * (1. - .8 * dark)) * pool; }
    // The set: a blue flat with a hood, a chair, a concrete floor.
    float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
    float bar(vec3 p, vec3 a, vec3 b, float r) { vec3 m = p - a, n = b - a; return length(m - n * clamp(dot(m, n) / dot(n, n), 0., 1.)) - r; }
    vec2 near(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
    vec2 flat_(vec3 p, float w) { vec2 d = vec2(box(p - vec3(0., 330., -80.), vec3(w + 130., 1230., 70.), 4.), 1.); vec3 q = p - vec3(0., -1117., -75.); d.x = min(d.x, box(q, vec3(w + 130., 18., 250.), 4.)); d.x = min(d.x, box(p - vec3(0., -1010., 170.), vec3(w + 130., 125., 10.), 4.)); d.x = min(d.x, max(box(p - vec3(sign(p.x) * (w + 112.), -300., 0.), vec3(18., 830., 330.), 3.), p.z * .9 + p.y * .36 - 60. + 150.)); return d; }
    vec2 set_(vec3 p) {
      vec2 d = vec2(1560. + 750. - p.y - 0., 2.); d = near(d, flat_(p - vec3(1000., 750., 0.), 1000.)); vec3 q = p - vec3(-1750., 750., 260.); q.xz = mat2(.93, .37, -.37, .93) * q.xz; d = near(d, flat_(q, 900.)); d = near(d, vec2(p.z + 1900., 3.));
      vec3 c = p - vec3(2430., 2310., 1050.); c.xz = mat2(.72, -.69, .69, .72) * c.xz; if (length(c - vec3(0., -400., 0.)) < 900.) { float s = box(c - vec3(0., -450., 0.), vec3(230., 22., 220.), 20.); s = min(s, box(c - vec3(0., -760., -215. - (c.y + 760.) * -.12), vec3(225., 130., 16.), 14.)); d = near(d, vec2(s, 4.)); float m = 1e9; for (int i = 0; i < 2; i++) { float k = i == 0 ? -1. : 1.; m = min(m, bar(c, vec3(k * 215., 0., 230.), vec3(k * 205., -440., 190.), 11.)); m = min(m, bar(c, vec3(k * 215., 0., -240.), vec3(k * 205., -900., -240.), 11.)); } d = near(d, vec2(m, 5.)); } else d.x = min(d.x, length(c - vec3(0., -400., 0.)) - 700.);
      return d; }
    vec3 studio(vec3 o, vec3 d) { float a = 0.; vec2 h; bool hit = false; for (int i = 0; i < 110; i++) { h = set_(o + d * a); if (h.x < .7 + a * .0002) { hit = true; break; } a += h.x * .9; if (a > 14000.) break; } if (!hit) return vec3(.002);
      vec3 p = o + d * a; vec2 e = vec2(1.6, 0.); vec3 n = normalize(vec3(set_(p + e.xyy).x - set_(p - e.xyy).x, set_(p + e.yxy).x - set_(p - e.yxy).x, set_(p + e.yyx).x - set_(p - e.yyx).x));
      vec3 c = h.y < 1.5 ? vec3(.012, .022, .150) * (.85 + .3 * cloud(p.xy * .004)) : h.y < 2.5 ? vec3(.115, .115, .105) * (.55 + .9 * cloud(p.xz * .0021)) * (.86 + .28 * noise(p.xz * .06)) : h.y < 3.5 ? vec3(.010) : h.y < 4.5 ? vec3(.42, .035, .020) : vec3(.30);
      vec3 lamp = vec3(-500., -2100., 3600.), l = lamp - p; float far = length(l); l /= far; float s = 1., k = 20.; for (int i = 0; i < 40; i++) { float q = set_(p + n * 3. + l * k).x; s = min(s, 9. * q / k); k += clamp(q, 14., 260.); if (s < .01 || k > far) break; } s = clamp(s, 0., 1.);
      float cone = smoothstep(4200., 900., length(p.xz - vec2(900., 500.))); vec3 r = reflect(d, n); return c * (max(dot(n, l), 0.) * s * 2.0 * vec3(1., .95, .86) * cone + .10 * vec3(.7, .85, 1.1) * cone + .012) + pow(max(dot(r, l), 0.), 18.) * s * cone * (h.y < 1.5 ? .012 : h.y > 3.5 ? .10 : .012); }
    void main() {
      vec2 s = (at - .5) * vec2(1440., 1080.) / 720. * wide; vec3 d = normalize(ahead + right * s.x - up * s.y), o = eye; vec3 aim = o + d * (focus / dot(d, ahead)); o += (right * jig.x + up * jig.y) * lens; d = normalize(aim - o);
      float a = -o.z / d.z; vec2 p = (o + d * a).xy; vec3 c; if (p.x > 0. && p.y > 0. && p.x < 2000. && p.y < 1500. && a > 0.) { c = face(p, -d); float rim = min(min(p.x, p.y), min(2000. - p.x, 1500. - p.y)); c *= mix(.25, 1., smoothstep(0., 9., rim)); } else c = studio(o, d);
      c *= level; c = c / (1. + c); colour = vec4(pow(max(c, 0.), vec3(1. / 2.2)), 1.); }`);
// A colour television camera of the time: fine light and dark, coarse colour, edges drawn a little too hard, a glow round what is bright.
const film = stage.shader(document.getElementById("film"), `
    uniform sampler2D raw; uniform float t; float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 lin(vec3 c) { c = pow(c, vec3(2.2)); return c / max(1. - c, .02); }
    vec3 tone(vec3 c) { c *= .92; c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
    vec3 shot(vec2 p) { return lin(texture(raw, p).rgb); }
    void main() { vec2 px = 1. / vec2(1440., 1080.); vec3 glow = vec3(0.); for (int i = 3; i < 8; i++) glow += lin(textureLod(raw, at, float(i)).rgb) * .2;
      vec3 c = tone(shot(at) + glow * .10), soft_ = vec3(0.), wash = vec3(0.); for (int i = -3; i <= 3; i++) { float w = exp(-float(i * i) * .16); wash += w * tone(shot(at + vec2(float(i) * 2.2 + 2., 0.) * px) + glow * .10); soft_ += vec3(w, 0., 0.); } wash /= soft_.x;
      const vec3 Y = vec3(.299, .587, .114); float y = dot(c, Y), side = .5 * (dot(tone(shot(at - vec2(2.6, 0.) * px)), Y) + dot(tone(shot(at + vec2(2.6, 0.) * px)), Y)); y += clamp(y - side, -.10, .10) * .55; c = y + (wash - dot(wash, Y)) * 1.08;
      c *= 1. - .22 * smoothstep(.35, .80, length((at - .5) * vec2(1.1, .95))); c = c * .955 + vec3(.030, .030, .036); c *= 1. - .022 * (.5 + .5 * cos(at.y * 1080. * 3.14159));
      vec2 p = floor(at * vec2(720., 1080.)) + floor(t * 25. + .01) * vec2(37., 91.); c += (hash(p) + hash(p + 7.5) - 1.) * (.024 + .018 * (1. - y)); colour = vec4(clamp(c, 0., 1.), 1.); }`);

// ---- The camera: what it looks at on the board, how wide it sees, in millimetres, and from which side. ----
const v = (x, y, w, turn = 0, rise = 0) => ({ x, y, w, turn, rise }), CUT = "steps(1)", VIEW = [
  [0, v(1010, 740, 1930, 3, -2)], [2.6, v(960, 720, 1830, 2.4, -2), "linear"], [4.3, v(690, 505, 900, -5, 2), "ease-in-out"], [AT.vera, v(670, 500, 850, -7, 2.4), "linear"],
  [AT.vera, v(480, 930, 960, 8, -3), CUT], [AT.vera + 3, v(520, 915, 940, 7, -3), "linear"], [AT.vera + 3, v(670, 570, 930, 5, -1), CUT], [AT.money, v(690, 540, 850, -3, -1), "linear"],
  [AT.money, v(1330, 560, 1180, 6, 2), CUT], [AT.thunder - .1, v(1335, 555, 1060, 0, 0), "linear"], [AT.thunder + .5, v(1330, 530, 1110, -4, -5), "ease-out"], [AT.frost + .2, v(1330, 530, 1150, -5, -5), "linear"], [AT.frost + 1.6, v(1340, 510, 1060, 0, 0), "ease-in-out"], [AT.fog, v(1340, 510, 1020, 0, 0), "linear"],
  [AT.fog, v(1350, 1160, 1160, 8, 4), CUT], [AT.six, v(1370, 1160, 1080, 4, 3), "linear"], [AT.six, v(1290, 850, 920, 0, 0), CUT], [AT.six + .5, v(1280, 850, 920, 0, 0), "linear"], [AT.six + 2.2, v(1265, 890, 920, -2, 0), "ease-in-out"], [AT.six + 2.2, v(1330, 1150, 1100, -8, 2), CUT], [AT.pudding, v(1365, 1160, 1020, -3, 2), "linear"],
  [AT.pudding, v(1330, 610, 1240, 5, 3), CUT], [AT.pudding + 1.8, v(1330, 620, 1220, 4, 3), "linear"], [AT.pudding + 4.2, v(1330, 530, 1100, 1, 1), "ease-in-out"], [AT.next, v(1340, 510, 1000, 0, 0), "linear"], [AT.next + 3.2, v(1240, 900, 3900, -10, -3), "ease-in-out"], [AT.end + 1, v(1250, 900, 4100, -11, -3), "linear"],
].map(([t, p, e], i, all) => [e === CUT ? t - .001 : all[i + 1]?.[2] === CUT ? t - .002 : t, p, e === CUT ? (x) => +(x >= 1) : e ?? "linear"]);
const READ = [[AT.sunday, 3.4, "SUNDAY"], [AT.warm + .1, AT.vera, "WARM IN THE KITCHEN"], [AT.vera + 1.6, AT.vera + 2.6, "AUNT VERA, GUSTING 40"], [AT.advice + 1.6, AT.money, "SHOWERS OF ADVICE"], [AT.money + .6, AT.thunder, "SOMEBODY MENTIONS MONEY"], [AT.thunder + 1.1, AT.frost + .5, "THUNDER BY THE SOUP"], [AT.frost + 1.1, AT.fog, "A LONG FROST"], [AT.fog + 1.1, AT.fog + 3, "FOG IN GRANDFATHER’S CHAIR"], [AT.fog + 3.1, AT.six, "FOG IN GRANDFATHER’S CHAIR VISIBILITY: 1964"], [AT.six + 5.1, AT.pudding, "BRIGHT SPELL, AGED SIX"], [AT.pudding + 3.1, AT.next - .5, "CLEARING BY PUDDING"], [AT.next + 3.2, AT.dark, "NEXT SUNDAY"]];

stage.draw((t) => {
  mute = 0; const read = READ.find(([a, b]) => t >= a && t < b); if (read) { mute = 1; stage.says(read[2], () => { mute = 0; }); }
  const c = stage.keys(t, VIEW), hit = t - SLAM, shake = hit > 0 && hit < 1 ? Math.exp(-hit * 8) * Math.sin(hit * 75) * 4 : 0, wide = .30, far = c.w / 2 / wide, a = c.turn * TAU / 360, e = c.rise * TAU / 360, off = [Math.sin(a) * Math.cos(e), -Math.sin(e), Math.cos(a) * Math.cos(e)];
  const cam = { eye: [c.x + off[0] * far, c.y + shake + off[1] * far, off[2] * far], ahead: off.map((q) => -q), right: [Math.cos(a), 0, -Math.sin(a)], up: [-Math.sin(a) * Math.sin(e), -Math.cos(e), -Math.cos(a) * Math.sin(e)] };
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const d = [0, 1, 2].map((i) => cam.ahead[i] + cam.right[i] * sx * wide - cam.up[i] * sy * wide * .75), k = -cam.eye[2] / d[2], x = cam.eye[0] + d[0] * k, y = cam.eye[1] + d[1] * k; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  x0 = Math.max(x0 - 30, -20); y0 = Math.max(y0 - 30, -20); x1 = Math.min(x1 + 30, 2020); y1 = Math.min(y1 + 30, 1520); const frame = [x0, y0, x1 - x0, y1 - y0]; scene(t, frame);
  const tick = Math.round((t * stage.fps - Math.floor(t * stage.fps + .001)) * 24), ang = tick * 2.39996, wideOf = Math.sqrt((tick * 7 % 12 + .5) / 12);
  look({ tints, highs, frame, ...cam, wide, focus: far, lens: 5, jig: [Math.cos(ang) * wideOf, Math.sin(ang) * wideOf], level: 1 - .985 * part(t, AT.dark, AT.dark + 1.3, (x) => clamp(x) ** .5), grain: tick * 3.7 + 1 });
  film({ raw, t });
});

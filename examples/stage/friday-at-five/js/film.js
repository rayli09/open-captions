// ---------------------------------------------------------------- numbers

const W = 1920, H = 1080, TAU = Math.PI * 2, FPS = 24;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, out = (p) => 1 - (1 - clamp(p)) ** 3;
const NIGHT = "#07080e", PAPER = "#f1f3ea", GREEN = "#2fe08a", AMBER = "#ffb02e", PINK = "#ff3d8b";
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), blend = (a, b, p) => { const x = hex(a), y = hex(b); return "#" + x.map((v, i) => Math.round(mix(v, y[i], p)).toString(16).padStart(2, "0")).join(""); };
// how wrong it has gone, 0 to 1, and the colour of that
const STEPS = 12, hue = (p) => p < .27 ? GREEN : p < .54 ? AMBER : PINK;

const canvas = document.getElementById("film"), film = canvas.getContext("2d", { willReadFrequently: true });
const sheet = (w = W, h = H) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
let g = film;
const spare = sheet(), S = spare.getContext("2d");
function dice(seed) { let s = seed * 7919 % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }

// ---------------------------------------------------------------- the people

const NAMES = "arch arms armsup back cliff cross dive feet fists flat glass head knees man1 man2 reach shaved shirtless side stand star tuck run03 run04 run05 run06 run07 run08 run09 run14 run15 run17 run18 leap00 leap01 leap02 leap03 leap04 leap05 leap06 leap07 leap08 leap09 eyes-shut-green eyes-half-green eyes-wide-green eyes-shut-pink eyes-half-pink eyes-wide-pink iris-green iris-pink".split(" ");
const pictures = {}, inks = new Map();
const ready = Promise.all([...NAMES.map(async (n) => { const im = new Image(); im.src = `assets/pictures/${n}.webp`; await im.decode(); pictures[n] = im; }),
  ...["900 40px Grotesk", "500 40px Grotesk", "500 40px Mono"].map((f) => document.fonts.load(f))]);

// One person in one ink: "flat" is the shape alone, "two" is the picture printed in one colour, "own" is the picture.
function inked(name, kind, colour) {
  const im = pictures[name]; if (kind === "own") return im;
  const key = name + kind + colour; if (inks.has(key)) return inks.get(key);
  const c = sheet(im.width, im.height), x = c.getContext("2d"); x.drawImage(im, 0, 0);
  x.globalCompositeOperation = kind === "flat" ? "source-in" : "multiply"; x.fillStyle = colour; x.fillRect(0, 0, c.width, c.height);
  if (kind === "two") { x.globalCompositeOperation = "destination-in"; x.drawImage(im, 0, 0); }
  inks.set(key, c); if (inks.size > 60) inks.delete(inks.keys().next().value); return c;
}
// `h` is the height of the picture on screen; `ghosts` are earlier places, each a change to the present one.
function person(name, x, y, h, { rot = 0, flip = 1, ink = "own", colour = GREEN, dim = 1, ghosts = [], tones } = {}) {
  const im = pictures[name], put = (what, p, alpha) => { const k = p.h / im.height; g.save(); g.globalAlpha *= alpha; g.translate(p.x, p.y); g.rotate(p.rot * Math.PI / 180); g.scale(k * flip, k); g.drawImage(what, -im.width / 2, -im.height / 2); g.restore(); };
  const now = { x, y, h, rot };
  for (let i = ghosts.length - 1; i >= 0; i--) { const d = ghosts[i]; put(inked(name, "flat", tones ? tones[i % tones.length] : blend(colour, NIGHT, .3 + i * .1)), { x: x + (d.x || 0), y: y + (d.y || 0), h: h * (d.h || 1), rot: rot + (d.rot || 0) }, .62 - i * .13); }
  if (dim < 1 && ink === "own") put(inked(name, "flat", NIGHT), now, 1);
  put(inked(name, ink, colour), now, dim);
}
// Large shapes in full colour, four a second, flash too much for some people: they are printed darker.
const FLAT = .3;
// A shot opens on a shape in one colour, then a print in that colour, then the picture: `i` counts its frames.
const opens = (i, hot, colour) => i < 1 ? { ink: "flat", colour: blend(colour, NIGHT, FLAT) } : i < 1 + hot ? { ink: "two", colour } : { ink: "own", colour };

// ---------------------------------------------------------------- the places

const night = (light = 0) => { g.fillStyle = light ? blend(NIGHT, "#1c2233", light) : NIGHT; g.fillRect(0, 0, W, H); };

// The cliff is a server's log. The worse it goes, the more of its lines are errors.
const GOOD = ["GET /checkout 200 31ms", "POST /cart 201 18ms", "GET /search?q=lamp 200 44ms", "GET /login 200 12ms", "job:email sent 1 of 1", "GET /orders/8812 200 27ms", "PUT /profile 200 21ms", "cache hit products:44", "GET /health 200 1ms", "POST /pay 200 212ms"];
const BAD = ["POST /pay 500 cart is undefined", "TypeError: cart is undefined", "GET /checkout 500 2ms", "retry 3 of 3 failed", "    at total (checkout.js:41)", "GET /login 503 upstream gone", "job:email failed: no order", "GET /search 502 bad gateway"];
const walls = new Map();
function wall(worse) {
  const q = Math.round(clamp(worse) * STEPS) / STEPS; if (walls.has(q)) return walls.get(q);
  const c = sheet(1500, 2160), x = c.getContext("2d"), r = dice(41), bad = q < .54 ? AMBER : PINK; x.font = "500 27px Mono"; x.textBaseline = "top";
  for (let row = 0; row < 48; row++) {
    const wrong = r() < q * .85, line = wrong ? BAD[Math.floor(r() * BAD.length)] : GOOD[Math.floor(r() * GOOD.length)], y = row * 45 + 6, clock = `16:59:${String(row + 10).padStart(2, "0")}`;
    if (wrong) { const far = x.createLinearGradient(0, 0, 1500, 0); far.addColorStop(0, bad); far.addColorStop(.6, bad); far.addColorStop(1, bad + "00"); x.fillStyle = far; x.globalAlpha = .2; x.fillRect(0, y - 6, 1500, 40); }
    x.globalAlpha = .45; x.fillStyle = "#8d9ab0"; x.fillText(clock, 24, y); x.globalAlpha = wrong ? 1 : .75; x.fillStyle = wrong ? bad : "#7f8ba0"; x.fillText(line, 230, y);
  }
  walls.set(q, c); return c;
}
// `fall` is how far down the log we are, `blur` how much of it passes in one frame. `lean` and `turn` set the wall askew.
function log(worse, fall, { x = 0, zoom = 1, lean = 0, turn = 0, blur = 0, alpha = 1, w = 1500 } = {}) {
  const c = wall(worse), n = blur > 20 ? Math.min(7, Math.ceil(blur / 26)) : 1;
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.translate(W / 2, H / 2); g.rotate(turn * Math.PI / 180); g.transform(1, lean, 0, 1, 0, 0); g.scale(zoom, zoom); g.globalAlpha = alpha / n ** .62;
  for (let k = 0; k < n; k++) { const at = ((fall + blur * k / n) % 2160 + 2160) % 2160; for (let y = -1080 - at; y < 1300; y += 2160) if (y > -3300) g.drawImage(c, 0, 0, w, 2160, x - 750, y, w, 2160); }
  g.restore();
}
// The sea is a table seen from above, its rows bent by whatever falls into it.
function sea(t, { colour = "#5b6b86", top = 0, dent = 0, alpha = .8, step = 34 } = {}) {
  g.save(); g.strokeStyle = colour; g.lineWidth = 3; g.lineCap = "round";
  for (let y = top + 14, row = 0; y < H + 40; y += step * mix(.55, 1.5, (y - top) / (H - top)), row++) {
    const r = dice(row + 5); g.globalAlpha = alpha * mix(.35, 1, (y - top) / (H - top)); let x = -80 - r() * 300 + ((t * (row % 2 ? 9 : -7)) % 300);
    while (x < W + 60) { const long = 40 + r() * 230, gap = 18 + r() * 60; g.beginPath(); for (let k = 0; k <= 6; k++) { const px = x + long * k / 6, d = Math.hypot(px - W / 2, (y - H / 2) * 1.6), py = y + Math.sin(px / 90 + t * .5 + row) * 5 + dent * 60 * Math.sin(d / 42 - t) * Math.exp(-d / 420); k ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); x += long + gap; }
  }
  g.restore();
}
// Errors against time. It is flat, and then it is a cliff.
function chart(edge, worse, { floor = 860, height = 640, at = W * .62, grid = true, fill = true } = {}) {
  const c = hue(worse); g.save();
  if (grid) { g.strokeStyle = "#1c2434"; g.lineWidth = 2; for (let y = floor; y > 60; y -= 130) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } }
  const line = () => { g.beginPath(); g.moveTo(-20, floor); for (let x = 0; x <= W; x += 24) { const r = Math.sin(x * .031) * 5 + Math.sin(x * .083) * 4, up = height * soft((x - at) / 230) * edge; g.lineTo(x, floor - r - up); } };
  if (fill) { line(); g.lineTo(W + 20, H + 20); g.lineTo(-20, H + 20); g.closePath(); g.fillStyle = "#10141f"; g.fill(); }
  line(); g.strokeStyle = c; g.lineWidth = 9; g.lineJoin = "round"; g.stroke(); g.restore();
}
// Dashes that rush out of one point.
function rush(i, colour, { seed = 3, x = W / 2, y = H / 2, turn = 0, count = 150, alpha = .7, swirl = .5 } = {}) {
  const r = dice(seed); g.save(); g.translate(x, y); g.rotate(turn); g.lineCap = "round"; g.strokeStyle = colour;
  for (let k = 0; k < count; k++) { const a = r() * TAU, d = 160 + ((r() * 1100 + i * 90) % 1100), long = 30 + d * .16; g.globalAlpha = alpha * clamp((d - 150) / 260) * (.4 + .6 * r()); g.lineWidth = 2 + d / 190; g.beginPath(); g.arc(0, 0, d, a, a + long / d * swirl * 3); g.stroke(); }
  g.restore();
}
// What a body leaves in the water: a loading ring with teeth.
function splash(size, i, colour, { alpha = 1, teeth = 84 } = {}) {
  const r = dice(19); g.save(); g.translate(W / 2, H / 2); g.strokeStyle = colour; g.lineCap = "round"; g.globalAlpha = alpha;
  for (let k = 0; k < teeth; k++) { const a = k / teeth * TAU + i * .02, near = size * (.62 + .06 * r()), far = size * (.86 + .34 * r() + .05 * Math.sin(i + k)); g.lineWidth = size * (.012 + .012 * r()); g.beginPath(); g.moveTo(Math.cos(a) * near, Math.sin(a) * near); g.lineTo(Math.cos(a) * far, Math.sin(a) * far); g.stroke(); if (r() < .6) { const d = size * (1.2 + .35 * r()); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, size * .012, 0, TAU); g.fillStyle = colour; g.fill(); } }
  g.restore();
}
const box = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
// The button. `down` is how far it is pressed.
function button(x, y, w, down, { colour = GREEN, label = "Deploy", dim = 1 } = {}) {
  const h = w * .27, deep = w * .05; g.save(); g.globalAlpha *= dim; g.fillStyle = blend(colour, NIGHT, .55); box(x - w / 2, y - h / 2 + deep, w, h, h * .3); g.fill();
  g.fillStyle = blend(colour, NIGHT, .12); box(x - w / 2, y - h / 2 + deep * down * .85, w, h, h * .3); g.fill(); g.fillStyle = "#06140d"; g.font = `900 ${h * .5}px Grotesk`; g.letterSpacing = `${-h * .012}px`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(label, x, y + deep * down * .85 + h * .02); g.restore();
}
function cursor(x, y, s, colour = PAPER) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); for (const [a, b] of [[0, 0], [0, 17], [4, 13.2], [6.6, 19], [9.4, 17.8], [6.9, 12.2], [12.2, 12]]) g.lineTo(a, b); g.closePath(); g.fillStyle = colour; g.strokeStyle = "#07080e"; g.lineWidth = 1.4; g.lineJoin = "round"; g.stroke(); g.fill(); g.restore(); }
// The name of a service, tied to whoever is falling.
function tag(text, x, y, size, colour) {
  g.save(); g.font = `500 ${size}px Mono`; const w = g.measureText(text).width + size * 2.1; g.fillStyle = "#121724"; g.strokeStyle = colour; g.lineWidth = size * .09; box(x, y - size * .95, w, size * 1.9, size * .5); g.fill(); g.stroke();
  g.fillStyle = colour; g.beginPath(); g.arc(x + size * .85, y, size * .24, 0, TAU); g.fill(); g.fillStyle = PAPER; g.textBaseline = "middle"; g.fillText(text, x + size * 1.45, y + size * .04); g.restore();
}
// Turn what is drawn so far, most in the middle.
function twist(turn, reach = 900) {
  if (Math.abs(turn) < 1) return; S.globalAlpha = 1; S.drawImage(canvas, 0, 0); const n = 34;
  for (let k = n; k > 0; k--) { const r = reach * k / n, a = turn * Math.PI / 180 * (1 - (k - .5) / n) ** 2; g.save(); g.beginPath(); g.arc(W / 2, H / 2, r, 0, TAU); g.clip(); g.translate(W / 2, H / 2); g.rotate(a); g.drawImage(spare, -W / 2, -H / 2); g.restore(); }
}

// ---------------------------------------------------------------- the words

const WORDS = [ // text, first frame, last frame
  ["Friday, 4:59 PM.", 0, 25], ["You", 26, 40], ["You pressed", 41, 61], ["You pressed Deploy.", 62, 80], ["Tested?", 81, 94], ["Mostly.", 95, 107], ["Reviewed?", 108, 120], ["By me.", 121, 134],
  ["1 error.", 155, 167], ["Rollback plan?", 168, 196], ["No.", 197, 203], ["It’s 5:00 PM.", 263, 289], ["Have a nice weekend.", 290, 312]];
function big(text, { x = 96, y = 966, size = 150, colour = PAPER, align = "left", alpha = 1, weight = 900 } = {}) {
  g.save(); g.globalAlpha *= clamp(alpha); g.font = `${weight} ${size}px Grotesk`; g.letterSpacing = `${-size * .035}px`; g.textAlign = align; g.textBaseline = "alphabetic"; g.shadowColor = "rgba(4,5,10,.85)"; g.shadowBlur = size * .28; g.fillStyle = colour; g.fillText(text, x, y); g.shadowBlur = 0; g.fillText(text, x, y); g.restore();
}
const COUNT = [[204, 48], [207, 312], [210, 907], [214, 1288], [219, 2041], [226, 2904], [230, 3310], [236, 4872], [242, 6120], [249, 7755], [256, 9034], [262, 9999]];
function errors(n) { let v = 0; for (let k = 0; k < COUNT.length; k++) { const [a, x] = COUNT[k]; if (n >= a) { const b = COUNT[k + 1] || [a + 1, x]; v = Math.round(mix(x, b[1], clamp((n - a) / (b[0] - a)) * .85)); } } return v; }

// ---------------------------------------------------------------- the shots

const SHOTS = []; const shot = (a, b, draw) => SHOTS.push([a, b, draw]);
const eyes = (n, colour, x = 960, y = 470, w = 1500) => { const lid = n === "shut" ? "shut" : n === "half" ? "half" : "wide", im = pictures[`eyes-${lid}-${colour}`]; g.save(); g.globalCompositeOperation = "lighten"; const h = w * im.height / im.width; g.drawImage(im, x - w * .45, y - h / 2, w, h); g.restore(); };

shot(0, 16, (i, n) => { night(); const z = n >= 14 ? 1.75 : 1 + i * .004; eyes(n < 9 ? "shut" : n < 11 ? "half" : "wide", "green", n >= 14 ? 1040 : 960, n >= 14 ? 440 : 430, 1500 * z); });
shot(17, 25, (i, n) => {   // the button is in the eye, and then we are in the button
  night(); const im = pictures["iris-green"], z = [1.35, 1.37, 1.39, 1.41, 1.5, 2.1, 3.2, 5.2, 9][i], h = H * z, w = h * im.width / im.height, r = .112 * h;
  g.globalAlpha = .8; g.drawImage(im, W / 2 - w / 2, H / 2 - h / 2, w, h); g.globalAlpha = 1;
  g.save(); g.beginPath(); g.arc(W / 2, H / 2, r * 1.03, 0, TAU); g.fillStyle = NIGHT; g.fill(); g.clip(); if (i > 5) { log(.0, i * 200, { zoom: z / 6, blur: 90 }); person("dive", W / 2, H / 2, r * 1.5, { ink: "two", colour: GREEN, rot: i * 12 }); }
  if (i < 7) { const press = n >= 20 ? 1 : 0; button(W / 2, H / 2, r * 1.55, press, { dim: 1 - clamp((i - 4) / 2.5) }); cursor(W / 2 + r * mix(.62, .28, soft(i / 3)), H / 2 + r * mix(.7, .08, soft(i / 3)), r / 46 * (press && i < 5 ? .9 : 1)); } g.restore(); if (i > 5) twist(40 * (i - 5), 760);
});
const plunge = (name, h, { x = 1180, y = 540, rot = 0, drift = 0, hot = 2, fall = 330, side = -120, lean = -.12, turn = 0, zoom = 1.15, twirl, dim = .92, flip = 1, trail = 46 } = {}) => (i, n) => {
  const p = worse(n), c = hue(p); night(); log(p, n * fall, { x: side, lean, turn, zoom, blur: fall * .5, alpha: .8 }); if (twirl) twist(twirl * (1 - i / 5), 1000);
  person(name, x, y + i * drift, h, { rot, flip, dim, ...opens(i, hot, c), ghosts: [1, 2, 3, 4].map((k) => ({ y: -trail * k })), tones: [.2, .4, .58, .72].map((k) => blend(c, NIGHT, k)) });
};
const worse = (n) => n < 80 ? .02 + n * .001 : n < 155 ? .12 + (n - 80) * .003 : n < 204 ? .42 : n < 263 ? mix(.55, 1, (n - 204) / 59) : 1;
shot(26, 29, plunge("cliff", 760, { x: 1120, y: 470, drift: 30, rot: 6, twirl: 60 }));
shot(30, 33, plunge("back", 1000, { x: 1180, y: 500, drift: 24, rot: -8, turn: 7, side: 60 }));
shot(34, 40, plunge("dive", 900, { x: 1210, y: 430, drift: 26, rot: 12, hot: 3, fall: 420, turn: -16, lean: 0, zoom: 1.3 }));
shot(41, 47, (i, n) => { const c = hue(worse(n)); night(); log(.05, n * 260, { zoom: .8 + i * .04, blur: 170, x: 300, alpha: .75 }); twist([70, 26, 8, 0, 0, 0, 0][i], 1000); person("feet", 1130, 690 - i * 6, 860, { rot: -5 + i * 2.6, dim: .62, ...opens(i, 1, c), ghosts: i < 3 ? [1, 2, 3].map((k) => ({ rot: -7 * k, x: -14 * k })) : [] }); });
shot(48, 50, plunge("dive", 1450, { x: 1180, y: 560, drift: 40, rot: -14, turn: 14, hot: 1, fall: 520 }));
shot(51, 54, plunge("tuck", 560, { x: 1210, y: 420, drift: 22, rot: 20, turn: -9, hot: 2, dim: .78, trail: 30 }));
shot(55, 57, plunge("flat", 620, { x: 1160, y: 470, drift: 26, rot: 38, turn: 20, hot: 1, twirl: 40 }));
shot(58, 61, plunge("back", 1250, { x: 1210, y: 560, drift: 20, rot: 14, turn: -5, flip: -1 }));
shot(62, 66, (i, n) => { const c = hue(worse(n)); night(); sea(n, { dent: .4 }); twist([90, 30, 9, 0, 0][i], 1000); person("knees", 1080, 720 + i * 5, 760, { rot: -4 + i * 2, dim: .56, ...opens(i, 1, c), ghosts: i < 3 ? [1, 2, 3].map((k) => ({ rot: 6 * k, y: 16 * k })) : [] }); });
shot(67, 73, (i, n) => { const c = hue(worse(n)); night(); log(.1, -n * 420, { blur: 330, zoom: 1.2, x: 200, alpha: .7, turn: 4 }); twist([70, 22, 6, 0, 0, 0, 0][i], 1000); person("arms", 1080, 660 - i * 16, 980, { rot: -5 + i * 1.3, dim: .6, ...opens(i, 1, c), ghosts: i < 3 ? [1, 2, 3].map((k) => ({ rot: 5 * k, y: 20 * k })) : [] }); });
shot(74, 80, (i, n) => { const c = hue(worse(n)); night(); sea(n * 1.4, { top: 420, dent: .2 }); twist([90, 26, 8, 0, 0, 0, 0][i], 1000); person("arms", 1060, 800 - i * 14, 760, { flip: -1, rot: 6 - i, dim: .7, ...opens(i, 1, c), ghosts: i < 3 ? [1, 2, 3].map((k) => ({ rot: -5 * k, y: 16 * k })) : [] }); });

const face = (name, h, x, y, { hot = 1, dim = .62, grow = .012, rot = 0, flip = 1, place = 0 } = {}) => (i, n) => {
  const c = hue(worse(n)); night(.5); if (place) log(worse(n), 700 + n * 14, { x: -300, zoom: 1.5, alpha: .38 }); person(name, x, y, h * (1 + grow * i), { rot, flip, dim: i < 1 ? .62 : dim, ...opens(i, hot, c) });
};
shot(81, 83, face("armsup", 900, 1130, 640)); shot(84, 87, face("shaved", 1330, 1240, 690, { hot: 0 }));
shot(88, 94, (i, n) => { const c = hue(worse(n)); night(); sea(n, { top: 760, dent: 0 }); person("arch", 1120 + i * 5, 420 + i * 6, 640, { rot: -8 + i * 3, dim: .9, ...opens(i, 1, c), ghosts: [1, 2, 3, 4].map((k) => ({ rot: -7 * k, x: -16 * k, y: -8 * k })), tones: [c, blend(c, PINK, .3), blend(c, PINK, .6), PINK] }); });
shot(95, 97, face("man1", 900, 1190, 640, { place: 1 })); shot(98, 101, face("shirtless", 1250, 1250, 640, { hot: 0, place: 1 }));
shot(102, 107, (i, n) => { const c = hue(worse(n)); night(); log(.15, n * 300, { blur: 160, x: 100, zoom: .9, alpha: .65 }); person("star", 1130, 500, 900 - i * 22, { rot: 10 + i * 4, dim: .9, ...opens(i, 1, c), ghosts: i < 4 ? [1, 2, 3].map((k) => ({ rot: -9 * k })) : [] }); });
shot(108, 110, (i, n) => { night(.35); person("dive", 1190, 600, 1100, { rot: 180, dim: .85, ...opens(i, 1, hue(worse(n))) }); });
shot(111, 114, (i, n) => { night(.35); person("dive", 1230, 1010, 2100 + i * 20, { rot: 180, dim: .75, ...opens(i, 1, hue(worse(n))) }); });
shot(115, 116, face("shirtless", 1900, 1290, 700, { hot: 1, dim: .55, place: 1 })); shot(117, 118, face("shaved", 1500, 1250, 720, { hot: 1 }));
shot(119, 120, (i, n) => { night(); person("star", 1140, 560, 1150, { rot: 2 + i * 3, dim: .85, ...opens(i, 0, hue(worse(n))) }); });
const glide = (h, rot, step, extra = {}) => (i, n) => { const c = hue(worse(n)); night(); if (extra.chart) chart(1, .3, { floor: 940, at: 1500 }); else log(worse(n), n * 90, { x: -200, zoom: 1.7, alpha: .32 }); person("flat", 1140 + i * 8, 420 + i * 14, h, { rot: rot + step * i * i * .3, dim: .92, ...opens(i, 1, c), ghosts: [1, 2, 3].map((k) => ({ x: -34 * k, y: -24 * k })) }); if (extra.tag) tag(extra.tag, 1400, 250, 60, c); };
shot(121, 127, glide(540, 2, 2.4));
const whirl = (name, h, x, y, { rot = 14, step = -2.2, name: label, size = 48, at = [1390, 560] } = {}) => (i, n) => { const c = hue(worse(n)); night(); rush(n, c, { seed: 6, turn: n * .09, alpha: .55 }); person(name, x, y, h, { rot: rot + step * i, dim: .92, ...opens(i, 2, c) }); if (label) tag(label, ...at, size, c); };
shot(128, 130, whirl("dive", 620, 1060, 520));
shot(131, 134, (i, n) => { const c = hue(worse(n)); night(); person("dive", 1100, [40, 330, 640, 980][i], 760, { rot: 3, dim: .92, ...opens(i, 0, c), ghosts: [1, 2, 3, 4].map((k) => ({ y: -190 * k })), tones: [c, blend(c, NIGHT, .2), blend(c, NIGHT, .45), blend(c, NIGHT, .65)] }); });
shot(135, 141, whirl("back", 920, 1000, 540, { name: "checkout", size: 64, at: [1200, 480] }));
shot(142, 144, glide(640, 26, 4, { tag: "search" }));
shot(145, 148, whirl("dive", 1350, 940, 560, { rot: 24, name: "login", size: 64, at: [1200, 560] }));
shot(149, 151, (i, n) => { const c = hue(worse(n)); night(); log(.4, n * 200, { blur: 90, alpha: .3, zoom: 1.4 }); [["tuck", 330, 250, 300, -40, "emails"], ["flat", 960, 520, 300, 12, "search"], ["arch", 1540, 260, 260, 0, "login"], ["tuck", 420, 780, 280, 50, "payments"], ["dive", 1560, 780, 420, 150, "checkout"]].forEach(([f, x, y, h, rot, name], k) => { person(f, x, y + i * 26, h, { rot: rot + i * 5, dim: .9, ...opens(i, 1, c), ghosts: [1, 2].map((q) => ({ y: -40 * q })) }); tag(name, x + 70, y + 130 + i * 26, 32, c); }); });
shot(152, 154, (i, n) => { const c = hue(worse(n)); night(); rush(n, c, { alpha: .4 }); person("tuck", 960, 500 + i * 20, 700, { rot: -40 + i * 26, dim: .9, ...opens(i, 0, c), ghosts: [1, 2, 3].map((k) => ({ rot: -24 * k })) }); tag("payments", 1210, 800, 60, c); });
shot(155, 161, (i, n) => { const c = hue(worse(n)); night(); sea(n * .8, { dent: .7, colour: "#66748d" }); person("knees", 1080, 740, 820 * (1 + .012 * i), { dim: .72, ...opens(i, 0, c), ghosts: [1, 2, 3].map((k) => ({ h: 1 + .03 * k })) }); });
shot(162, 167, (i, n) => { night(); const far = n < 164 || n > 165; if (far) { chart(1, .45, { floor: 800, at: 1080, height: 560 }); person("stand", 760, 700, 200, { dim: 1 }); } else { chart(1, .45, { floor: 980, at: 1450, height: 900 }); person("stand", 960, 560, 800, { dim: .9 }); } });
shot(168, 178, (i, n) => { const c = hue(worse(n)); night(.4); const x = 1200 + [-70, -40, 0, 0, 0, 0, 40, 14, 0, 0, 0][i], blur = i < 4 ? [70, 46, 24, 10][i] : i === 6 ? 40 : 0; for (let k = blur ? 4 : 0; k > 0; k--) { person("man2", x - blur * k * .5, 640, 1050, { ink: "flat", colour: blend(c, NIGHT, .3 + .15 * k), dim: .5 }); } person("man2", x, 640, 1050, { dim: .6, ...opens(i, 1, c) }); });
shot(179, 182, face("man2", 1640, 1240, 800, { hot: 1, dim: .52, grow: .01 }));
shot(183, 196, (i, n) => { const c = hue(worse(n)); night(); log(.42, n * 240, { turn: 90, blur: 150, alpha: .6, x: 0, zoom: 1.1 }); const z = n < 189 ? 1 : 1.25; person("side", 1150 + i * 5, 430 + i * 3, 330 * z, { rot: -9 + i * 1.6, dim: .9, ...opens(n < 189 ? i : n - 189, 2, c), ghosts: [1, 2, 3].map((k) => ({ x: -52 * k })) }); });
shot(197, 203, (i, n) => { const c = hue(worse(n)); night(); const r = dice(8); g.fillStyle = "#8a97ad"; for (let k = 0; k < 260; k++) { const a = r() * TAU, d = r() ** .6 * 1200 * (1 - i * .05); g.globalAlpha = .3 + .5 * r(); g.fillRect(W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d, 5, 5); } g.globalAlpha = 1; person("cross", 1000, 500, [1150, 880, 640, 400, 240, 130, 90][i], { rot: i * 5, dim: .9, ...opens(i, 0, c) }); });
const tally = (n, x, y, size, align = "left") => { const v = errors(n).toLocaleString("en-US"); big(v, { x, y, size, colour: PAPER, align }); big("errors", { x: align === "center" ? x : x + 4, y: y + size * .46, size: size * .42, colour: hue(worse(n)), align }); };
shot(204, 213, (i, n) => { const c = hue(worse(n)); night(); sea(n, { dent: 1, alpha: .5 }); splash([250, 300, 350, 390, 420, 440, 455, 466, 474, 480][i], i, i % 5 === 0 ? PAPER : c, { alpha: .85 }); tally(n, 960, 560, 190, "center"); });
shot(214, 221, (i, n) => { const c = hue(worse(n)); night(i < 5 ? 0 : .35); if (i < 5) { g.save(); g.beginPath(); g.arc(1180, 480, 330 + i * 8, 0, TAU); g.fillStyle = "#1a2030"; g.fill(); g.lineWidth = 10; g.strokeStyle = c; g.stroke(); g.clip(); person("head", 1180, 560, 560, { dim: .8, ...opens(i, 1, c) }); g.restore(); } else person("head", 1180, 620, 980 + i * 14, { dim: .6, ...opens(i - 5, 0, c) }); });
shot(222, 225, face("fists", 1080, 1180, 630, { hot: 1, dim: .6 })); shot(226, 229, face("fists", 2000, 1200, 1020, { hot: 2, dim: .52 }));
shot(230, 235, (i, n) => { const c = hue(worse(n)); night(); sea(n * 2, { alpha: .4, dent: .3 }); for (let k = 0; k < 40; k++) { const r = dice(k + 3), x = 1100 + (r() - .5) * 700, y = 700 - ((r() * 900 + i * 60) % 900); g.strokeStyle = c; g.globalAlpha = .6; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 6 + r() * 16, 0, TAU); g.stroke(); } g.globalAlpha = 1; person("reach", 1080 + i * 14, 560 - i * 24, 760 + i * 50, { rot: -14 - i * 2, dim: .9, ink: "two", colour: c, ghosts: [1, 2, 3].map((k) => ({ x: -40 * k, y: 34 * k })) }); });
shot(236, 241, (i, n) => { const c = hue(worse(n)); night(); person("shirtless", 1180, 960 - i * 60, 1000, { dim: .56, ...opens(i, 0, c) }); const top = 1010 - i * 40; g.fillStyle = NIGHT; g.fillRect(0, top, W, H); sea(n * 2, { top: top, alpha: .9, colour: c, dent: 0 }); });
const bar = (p, y, h) => { g.fillStyle = "#1a2030"; box(-60, y, W + 120, h, 30); g.fill(); g.fillStyle = blend(hue(1), NIGHT, .35); g.save(); box(-60, y, W + 120, h, 30); g.clip(); g.fillRect(-60, y, 60 + W * p, h); g.restore(); };
shot(242, 248, (i, n) => { night(); const c = blend(PINK, NIGHT, .45);   // the rollout goes on, and it runs along it
  g.save(); g.fillStyle = "#151b29"; g.beginPath(); g.moveTo(1120, 500); g.lineTo(1240, 500); g.lineTo(2060, H); g.lineTo(300, H); g.fill(); g.fillStyle = c; g.globalAlpha = .75; const far = [.5, .56, .62, .68, .74, .8, .86][i]; g.beginPath(); g.moveTo(300, H); g.lineTo(2060, H); g.lineTo(mix(2060, 1240, far), mix(H, 500, far)); g.lineTo(mix(300, 1120, far), mix(H, 500, far)); g.fill(); g.restore();
  person(`run0${3 + i}`, 1180, 560 - i * 3, 700 - i * 14, { dim: .9, ...opens(i, 0, hue(1)) }); });
shot(249, 252, (i, n) => { night(); bar(.72 + i * .05, 860, 170); person(["run14", "run15", "run17", "run18"][i], 1180 + i * 20, [420, 430, 440, 440][i], 1000, { dim: .72, ...opens(i, 0, hue(.95)) }); });
shot(253, 255, (i, n) => { night(); bar(.93, 850, 120); person(`leap0${i}`, 1060 + i * 130, 490, 760, { dim: .85, ...opens(i, 0, hue(.95)), ghosts: [1, 2, 3].map((k) => ({ x: -70 * k })) }); });
shot(256, 262, (i, n) => { night(); chart(-1, .95, { floor: 640, at: 900, height: 900 }); const x = 420 + i * 118, y = 505 - Math.sin(clamp((i - 2) / 6) * Math.PI) * 190; person(`leap0${5 + Math.min(4, Math.floor(i * .8))}`, x, i < 3 ? 540 : y, 210, { ink: "flat", colour: i < 1 ? hue(1) : PAPER, dim: .95, ghosts: [1, 2, 3].map((k) => ({ x: -60 * k, y: i > 3 ? 14 * k : 0 })), tones: [PINK] }); });
const badge = (x, y, r, text) => { g.fillStyle = blend(PINK, NIGHT, .22); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.save(); g.font = `900 ${r * .5}px Grotesk`; g.letterSpacing = `${-r * .02}px`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = PAPER; g.fillText(text, x, y + r * .04); g.restore(); };
shot(263, 269, (i, n) => { night(); badge(1180, 330 + i * 3, 290 + i * 3, "9,999+"); person("cross", 1180, 860 - i * 5, 330, { dim: 1, ink: "own" }); });
const pupil = (z, dim = .7) => { const im = pictures["iris-pink"], h = H * z, w = h * im.width / im.height; night(); g.globalAlpha = dim; g.drawImage(im, W / 2 - w / 2, H / 2 - h / 2, w, h); g.globalAlpha = 1; badge(W / 2, H / 2, .1 * h, "9,999+"); };
shot(270, 272, (i) => pupil(1.35 + i * .02)); shot(273, 276, (i, n) => { night(); sea(n, { alpha: .5, colour: PINK, dent: .4 }); person("reach", 1120, 470, 800, { rot: 4 + i, dim: .9, ink: "two", colour: hue(.9), ghosts: [1, 2, 3].map((k) => ({ rot: 5 * k })) }); });
shot(277, 282, (i, n) => { night(); log(1, 300, { zoom: 1.3, alpha: .55 }); const z = n > 280 ? 1.7 : 1; person("glass", 960, 610, 1000 * z, { ink: "flat", colour: NIGHT }); person("glass", 960, 610, 1000 * z, { dim: .8, ink: i < 1 ? "flat" : "two", colour: i < 1 ? PINK : PAPER }); });
shot(283, 283, () => pupil(1.9)); shot(284, 284, (i, n) => { night(); sea(n); person("knees", 1080, 720, 900, { ink: "two", colour: PINK, dim: .8 }); }); shot(285, 285, (i, n) => plunge("dive", 1100, { rot: 12 })(2, n)); shot(286, 286, (i, n) => face("shaved", 1400, 1200, 700)(1, n));
shot(287, 287, (i, n) => { night(); person("arch", 1100, 480, 700, { ink: "two", colour: PINK, ghosts: [1, 2, 3].map((k) => ({ rot: -8 * k })) }); }); shot(288, 288, (i, n) => face("shirtless", 1500, 1200, 680)(1, n)); shot(289, 289, (i, n) => { night(); chart(-1, 1, { floor: 640, at: 900, height: 900 }); person("leap08", 1130, 330, 230, { ink: "flat", colour: PAPER }); });
shot(290, 312, (i, n) => { night(); eyes(n < 301 ? "wide" : n < 303 ? "half" : "shut", "pink", 960, 430, 1500 * (1 + i * .002)); g.fillStyle = NIGHT; g.globalAlpha = soft((n - 306) / 6); g.fillRect(0, 0, W, H); g.globalAlpha = 1; });

// ---------------------------------------------------------------- and back again

const BACK = 322, LAND = 350, NAME = 398, END = 446;
function undo(n) {
  const i = n - BACK, p = clamp(i / (LAND - BACK)), e = soft(p), left = 1 - e, c = hue(left); night();
  log(left, -14000 * e, { x: -120, lean: -.12 * left, zoom: 1.15, blur: 900 * Math.sin(p * Math.PI) ** 2 * .25, alpha: .8 * (1 - soft((p - .72) / .28)) });
  if (i < 9) splash(480 * (1 - i / 9) + 20, -i, c, { alpha: .8 * (1 - i / 9) });
  const rise = soft((p - .5) / .5), y = mix(620, 440, Math.sin(p * Math.PI * .5));
  const down = clamp(1 - (n - LAND + 3) / 5);
  if (p > .62) button(1180, mix(1500, 792, out((p - .62) / .38)), 760, down);
  if (p < .8) person("dive", 1180, y, 900, { rot: 6 * left, ink: p < .5 ? "two" : "own", colour: c, dim: .95, ghosts: [1, 2, 3, 4].map((k) => ({ y: 70 * k * Math.sin(p * Math.PI) })), tones: [c, blend(c, NIGHT, .25), blend(c, NIGHT, .5), blend(c, NIGHT, .7)] });
  else person("stand", 1180, 792 - 103 - 290 + 2 - 60 * (1 - out((p - .8) / .2)), 580, { ink: n < LAND ? "two" : "own", colour: c, dim: .95 });
  const v = Math.round(9999 * left ** 1.6); if (n >= BACK + 1) { big(v.toLocaleString("en-US"), { y: 850, size: 190 }); big("errors", { x: 100, y: 940, size: 80, colour: c }); }
}
function rest(n) {
  const i = n - LAND, s = n - NAME; night();
  if (s < 0) { const a = 1 - soft((s + 5) / 5); g.globalAlpha = a; button(1180, 792, 760, clamp(1 - (i + 3) / 5)); person("stand", 1180, 792 - 103 - 290 + 2 + 10 * clamp(1 - (i + 3) / 5), 580, { dim: .95 }); g.globalAlpha = 1;
    const line = (text, at, y, o) => i >= at && big(text, { y: y + 18 * (1 - out((i - at + 1) / 4)), alpha: a * out((i - at + 1) / 4), ...o }); line("0 errors.", 0, 500, { size: 130, colour: GREEN }); line("Taken back in 4 seconds.", 10, 610, { size: 78 }); line("Go home.", 22, 700, { size: 78 }); return; }
  const a = out((s + 1) / 5) * (1 - soft((n - END + 8) / 8)); big("Softly", { x: 960, y: 560 + 16 * (1 - out((s + 1) / 5)), size: 260, align: "center", alpha: a }); big("Releases that undo themselves.", { x: 960, y: 690, size: 74, weight: 500, align: "center", alpha: a * out((s - 7) / 5), colour: "#aab4c4" });
}

// ---------------------------------------------------------------- the film

const grains = [];
function grain(n) {
  if (!grains.length) for (let k = 0; k < 4; k++) { const c = sheet(480, 270), x = c.getContext("2d"), d = x.createImageData(480, 270), r = dice(k + 77); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 20; } x.putImageData(d, 0, 0); grains.push(c); }
  g.save(); g.globalCompositeOperation = "overlay"; g.imageSmoothingEnabled = true; const r = dice(n + 9); g.drawImage(grains[n % 4], -r() * 200, -r() * 200, W + 400, H + 400); g.restore();
}
function picture(n) {
  g.globalAlpha = 1; g.imageSmoothingQuality = "high";
  if (n >= LAND) rest(n); else if (n >= BACK) undo(n); else if (n > 312) night();
  else {
    const [a, , draw] = SHOTS.find((s) => n >= s[0] && n <= s[1]); draw(n - a, n); g.globalAlpha = 1;
    const q = g.createLinearGradient(0, 700, 0, H); q.addColorStop(0, "rgba(7,8,14,0)"); q.addColorStop(1, "rgba(7,8,14,.75)"); g.fillStyle = q; g.fillRect(0, 700, W, 380);
    const w = WORDS.find((x) => n >= x[1] && n <= x[2]); if (w) big(w[0], { alpha: n > 306 ? 1 - (n - 306) / 6 : 1 });
    if (n >= 214 && n < 263) tally(n, 96, 880, 170);
    if (n >= 242 && n < 263) { g.save(); g.font = "500 34px Mono"; g.fillStyle = "#aab4c4"; g.fillText(`Rolling out ${Math.min(100, 80 + n - 242)}%`, 100, 110); g.restore(); }
  }
  grain(n);
}
stage.draw(async (t) => { await ready; picture(Math.round(t * FPS)); });

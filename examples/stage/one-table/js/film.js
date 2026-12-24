const W = 1920, H = 1080, TAU = Math.PI * 2;
const g = document.getElementById("table").getContext("2d");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, x) => a + (b - a) * x;
const ramp = (x, a, b) => clamp((x - a) / (b - a));
const out = (x, n = 3) => 1 - (1 - clamp(x)) ** n;
const both = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
// A spring that goes a little too far and comes back.
const spring = (t, stiff = 15, loss = 9) => t <= 0 ? 0 : 1 - Math.exp(-loss * t) * (Math.cos(stiff * t) + loss / stiff * Math.sin(stiff * t));
const dice = (n, k = 0) => { let x = Math.imul((n + 1) * 7919 + k * 104729, 0x9e3779b1); x = Math.imul(x ^ (x >>> 15), 0x85ebca6b); x ^= x >>> 13; return (x >>> 0) / 4294967296; };

// ---------------------------------------------------------------- the table

// Cells of 142 x 160 with 16 between them and 20 round the edge: all whole pixels.
const INK = "#101012", PAPER = "#fbfaf7", TABLE = "#dddcd7", ORANGE = "#ff5a1f";
const TILES = {      // column, row, columns wide, rows high, colour
  live: [0, 0, 6, 3, "#123"], looks: [6, 0, 3, 2, "#0d4a3a"], check: [9, 0, 3, 2, PAPER],
  files: [6, 2, 2, 1, PAPER], behind: [8, 2, 4, 3, "#c4443f"],
  words: [0, 3, 4, 2, PAPER], frames: [4, 3, 2, 2, INK], film: [6, 3, 2, 2, "#c9c7c0"],
  yours: [0, 5, 4, 1, INK], speed: [4, 5, 4, 1, ORANGE], free: [8, 5, 2, 1, "#0f3b4a"], page: [10, 5, 2, 1, INK],
};
const box = (name) => { const [c, r, w, h] = TILES[name]; return { x: 20 + c * 158, y: 20 + r * 176, w: w * 158 - 16, h: h * 176 - 16 }; };

// When the camera has arrived, when it leaves, and what it sees: tiles, and room round them.
const STOPS = [
  { from: 0, to: 3, see: ["live"], room: -.035 },
  { from: 4, to: 6, see: ["looks"], room: .1 },
  { from: 7, to: 9, see: ["check"], room: .1 },
  { from: 10, to: 12.5, see: ["behind"], room: .06 },
  { from: 13.5, to: 15, see: ["free", "page"], room: .07 },
  { from: 16, to: 18, see: ["speed"], room: .07 },
  { from: 19, to: 21.5, see: ["frames", "film"], room: .08 },
  { from: 22.5, to: 25, see: ["words"], room: .08 },
  { from: 26, to: 27.5, see: ["yours"], room: .07 },
  { from: 29.5, to: 32, all: true },
].map((stop) => {
  if (stop.all) return { ...stop, view: [W / 2, H / 2, W] };
  const all = stop.see.map(box), x = Math.min(...all.map((b) => b.x)), y = Math.min(...all.map((b) => b.y)), r = Math.max(...all.map((b) => b.x + b.w)), b = Math.max(...all.map((b) => b.y + b.h));
  return { ...stop, view: [(x + r) / 2, (y + b) / 2, stop.room < 0 ? Math.min(r - x, (b - y) * W / H) * (1 + 2 * stop.room) : Math.max(r - x, (b - y) * W / H) * (1 + 2 * stop.room)] };
});

// From view to view ([x, y, width]) so that it looks like one even glide.
function fly([x0, y0, w0], [x1, y1, w1], p) {
  const R = 1.25, d = Math.hypot(x1 - x0, y1 - y0) || 1e-6;
  const b = (w, o, s) => (w1 * w1 - w0 * w0 + s * R ** 4 * d * d) / (2 * w * R * R * d);
  const r = (b) => Math.log(-b + Math.sqrt(b * b + 1)), r0 = r(b(w0, w1, 1)), r1 = r(b(w1, w0, -1)), S = (r1 - r0) / R, s = p * S;
  const u = w0 / (R * R * d) * (Math.cosh(r0) * Math.tanh(R * s + r0) - Math.sinh(r0));
  return [mix(x0, x1, u), mix(y0, y1, u), w0 * Math.cosh(r0) / Math.cosh(R * s + r0)];
}
// At a stop the camera still sinks, very slowly, so that no frame is dead. The last one is still.
const rest = (stop, t) => stop.all ? stop.view : [stop.view[0], stop.view[1], stop.view[2] * (1.022 - .016 * (t - stop.from))];
function camera(t) {
  const i = STOPS.findLastIndex((s) => t >= s.from), here = STOPS[i], next = STOPS[i + 1];
  if (!next || t <= here.to) return rest(here, t);
  return fly(rest(here, here.to), rest(next, next.from), both(ramp(t, here.to, next.from)));
}
// The camera's own clock for a tile: seconds since it arrived, minus while it is on its way.
const came = (name) => STOPS.find((s) => s.see?.includes(name))?.from;
const HOST = { files: came("frames") };

// ---------------------------------------------------------------- drawing

// A corner whose bend begins and ends gently.
function tile(x, y, w, h, r) {
  const k = [1.52866, 1.08849, .86841, .63149, .37282, .16906, .07491], p = (dx, dy, cx, cy, sx, sy) => [cx + sx * dx * r, cy + sy * dy * r];
  g.beginPath();
  const corner = (cx, cy, sx, sy, flip) => {
    const at = (a, b) => flip ? p(b, a, cx, cy, sx, sy) : p(a, b, cx, cy, sx, sy);
    g.lineTo(...at(k[0], 0)); g.bezierCurveTo(...at(k[1], 0), ...at(k[2], 0), ...at(k[3], k[6]));
    g.bezierCurveTo(...at(k[4], k[5]), ...at(k[5], k[4]), ...at(k[6], k[3])); g.bezierCurveTo(...at(0, k[2]), ...at(0, k[1]), ...at(0, k[0]));
  };
  corner(x + w, y, -1, 1); corner(x + w, y + h, -1, -1, true); corner(x, y + h, 1, -1); corner(x, y, 1, 1, true); g.closePath();
}
const SANS = '"Inter Display"', MONO = "Menlo";
function say(text, x, y, size, colour, { weight = 600, family = SANS, align = "left", space = -.012, alpha = 1, quiet } = {}) {
  if (alpha <= 0) return; g.save(); g.globalAlpha *= alpha; g.font = `${weight} ${size}px ${family}`; g.letterSpacing = `${size * space}px`; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillStyle = colour;
  const draw = () => g.fillText(text, x + (align === "right" ? size * space : align === "center" ? size * space / 2 : 0), y); quiet ? draw() : stage.says(text, draw); g.restore();
}
const wide = (text, size, weight = 600, family = SANS, space = -.012) => { g.font = `${weight} ${size}px ${family}`; g.letterSpacing = `${size * space}px`; const w = g.measureText(text).width - size * space; return w; };
const round = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const light = (c) => { const v = c.map((x) => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const contrast = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

// ---------------------------------------------------------------- the first tile: a word in the weather

const photo = new Image(); photo.src = "assets/pictures/sea.jpg"; const ready = photo.decode();
const sky = new OffscreenCanvas(1864, 1024), word = new OffscreenCanvas(1864, 1024), wg = word.getContext("2d");
const weather = stage.shader(sky, `
    uniform sampler2D photo, word; uniform float t, rise;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 6; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= .5; } return v; }
    vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
    void main() {
      vec2 size = vec2(1864, 1024), p = at * size;
      // The clouds of the photo drift and turn over, each part a little on its own.
      vec2 q = vec2(150., 590.) + p * (1440. / 1864.); q += vec2(-4.2 * t, 0.) + 16. * (vec2(fbm(q * .004 + t * .05), fbm(q * .004 + 9. - t * .04)) - .5);
      vec3 c = lin(texture(photo, q / vec2(1620, 2520)).rgb); float b = dot(c, vec3(.25, .6, .15));
      // A second, thin layer rolls by in front of the word, its light taken from the sky behind it.
      float mist = fbm(vec2(p.x * .0021 - t * .11, p.y * .0046 + t * .02) + 1.3 * fbm(p * .003 + 5.)); mist = smoothstep(.5, .7, mist + .2 * smoothstep(480., 800., p.y) - .05);
      vec3 far = lin(textureLod(photo, (q + vec2(0., -60.)) / vec2(1620, 2520), 6.).rgb);
      vec2 w = p + 3. * (vec2(noise(p * .02 + t), noise(p * .02 + 7. - t)) - .5); float a = texture(word, w / size).a, glow = textureLod(word, at, 5.5).a;
      float hide = max(mist * .93, smoothstep(.2, .5, b) * .85); float here = a * (1. - hide) * smoothstep(0., .22, rise * 1.25 - fbm(p * .0042 + 31.) * .95 - .06);
      vec3 lamp = mix(vec3(.62, .78, .9), vec3(1.), smoothstep(700., 330., p.y)) * (.93 + .1 * fbm(p * .006));
      c = mix(c, c * .62, glow * .5 * rise * (1. - a)); c += lamp * glow * glow * .1 * rise; c = mix(c, lamp, here);
      c = mix(c, far * 1.7 + .03, mist * .55 * smoothstep(380., 760., p.y));
      c *= 1. - .55 * smoothstep(780., 1024., p.y) ; c += .006 * (hash(p + fract(t) * 91.) - .5);
      colour = vec4(pow(max(c, 0.), vec3(1. / 2.2)), 1);
    }`);

// ---------------------------------------------------------------- the scenes. s: seconds since the camera came

const LOOKS = [      // from `oc styles`: name, weight and family, size on this tile, colour, box, capitals
  ["default", "400", "Georgia", 104], ["dialogue", "400", "Georgia", 93], ["upper", "400", "Georgia", 79, , , true, .08], ["blender", "400", "Georgia", 111], ["retrieval", "400", "Georgia", 82, , "rgb(12 10 8 / .88)"],
  ["glass", "500", "Inter", 78, "#a8a29a"], ["netflix", "400", "Arial", 88, "#f5f5f5", "rgb(12 10 8 / .75)"], ["broadcast_sdh", "400", "Arial", 94, "#f5f5f5", "rgb(12 10 8)"], ["youtube_player", "500", "Inter", 88, "#f5f5f5", "rgb(12 10 8 / .75)"],
  ["plain", "700", '"Courier New"', 90], ["paper", "400", "OpenMono", 80, "#1c1917", "rgb(246 241 231 / .95)"], ["zackd", "400", "Verdana", 90], ["dynamic_pop", "400", "Anton", 128], ["dynamic_calm", "600", "Inter", 104],
  ["stream_lower_third", "500", "Inter", 88, , "rgb(12 10 8 / .85)"], ["hormozi", "800", "Inter", 106, "#cfe3b4", , true], ["tiktok_pop", "800", "Inter", 122, "#e9d9a6"],
];

const SCENES = {
  live(b, s, t) {
    wg.reset(); wg.font = `700 560px ${SANS}`; wg.letterSpacing = "-22px"; wg.textAlign = "center"; wg.fillStyle = "#fff"; wg.fillText("live", 932 - 11, 640 - 26 * out(s / 5, 2));
    weather({ photo, word, t: t * .9, rise: clamp((s + .25) / 1.5) }); stage.says("live", () => g.drawImage(sky, 0, 0, b.w, b.h));
    say("Words that live in the shot.", b.w / 2, b.h - 44, 33, "#fff", { align: "center", alpha: ramp(s, .7, 1.1) });
  },
  looks(b, s) {
    const n = s < -.4 ? 0 : Math.min(16, Math.floor((s + .4) * 7.5)), [name, weight, family, size, colour = "#f6f1e7", back, upper, space = -.01] = LOOKS[n], text = upper ? "HELLO" : "hello", w = wide(text, size, weight, family, space), y = 178;
    if (back) { g.fillStyle = back; round(b.w / 2 - w / 2 - size * .24, y - size * .86, w + size * .48, size * 1.18, 8); g.fill(); }
    g.save(); if (!back) { g.shadowColor = "rgb(12 10 8 / .5)"; g.shadowBlur = 18 * g.getTransform().a; }
    say(text, b.w / 2 - w / 2, y, size, colour, { weight, family, space }); g.restore();
    for (let i = 0; i < 17; i++) { g.fillStyle = i === n ? "#fff" : i < n ? "rgb(255 255 255 / .5)" : "rgb(255 255 255 / .18)"; round(b.w / 2 - 17 * 11 / 2 + i * 11 + 2.5, 236, 6, i === n ? 14 : 6, 3); g.fill(); }
    say("17 looks built in", 32, b.h - 32, 28, "#fff"); say(name, b.w - 32, b.h - 33, 17, "#a9d8c6", { weight: 400, family: MONO, align: "right", space: 0 });
  },
  check(b, s) {
    // The ground goes from the word's own white to ink, and the number says what that does.
    const k = both(ramp(s, -.1, 1.35)), top = [251, 250, 247], ground = top.map((v, i) => mix(v, [22, 22, 26][i], k)), c = contrast(top, ground), ink = c > 4.5 ? "#fff" : INK;
    g.fillStyle = `rgb(${ground})`; g.fillRect(0, 0, b.w, b.h); say("readable", 28, 124, 92, `rgb(${top})`, { weight: 700, space: -.035 });
    const x = 32, y = 196, span = b.w - 64, at = (c) => x + span * Math.log(c) / Math.log(21); g.fillStyle = c > 4.5 ? "rgb(255 255 255 / .22)" : "rgb(0 0 0 / .16)"; round(x, y, span, 6, 3); g.fill();
    const good = c > 4.5; g.fillStyle = good ? "#3ddc84" : ORANGE; round(x, y, Math.max(6, at(c) - x), 6, 3); g.fill(); g.fillStyle = ink; g.fillRect(at(4.5) - 1, y - 8, 2, 22); say("4.5", at(4.5), y + 36, 17, ink, { family: MONO, weight: 400, align: "center", space: 0, alpha: .7 });
    say(`${c.toFixed(1)} : 1`, b.w - 32, y + 40, 30, ink, { align: "right", space: 0 }); say("Contrast, measured", 32, b.h - 32, 28, ink);
    if (good) { const p = out(ramp(s, 1.0, 1.3)); g.save(); g.translate(b.w - 46, b.h - 42); g.scale(spring(s - .95), spring(s - .95)); g.fillStyle = "#3ddc84"; g.beginPath(); g.arc(0, 0, 15, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.lineCap = g.lineJoin = "round"; g.setLineDash([22 * p, 40]); g.beginPath(); g.moveTo(-6, .5); g.lineTo(-1.5, 5); g.lineTo(6.5, -5); g.stroke(); g.restore(); }
  },
  files(b, s) {
    // The two formats differ by one mark: SRT has a comma before the thousandths, VTT a full stop.
    const time = Math.max(0, Math.min(2400, Math.floor((s + 1.2) * 1100))), stamp = `00:00:0${Math.floor(time / 1000)}`, rest = String(time % 1000).padStart(3, "0");
    [[".srt", ","], [".vtt", "."]].forEach(([kind, mark], i) => { const y = 62 + i * 66; say(kind, 28, y, 42, INK, { weight: 700, space: -.03 }); const w = wide("0", 22, 400, MONO, 0); let x = b.w - 28 - w * 12; say(stamp, x, y - 4, 22, "#5f5e58", { weight: 400, family: MONO, space: 0 }); g.fillStyle = ORANGE; round(x + w * 8 + 1, y - 26, w - 2, 32, 4); g.fill(); say(mark, x + w * 8, y - 4, 22, "#fff", { weight: 700, family: MONO, space: 0, quiet: true }); say(rest, x + w * 9, y - 4, 22, "#5f5e58", { weight: 400, family: MONO, space: 0 }); if (!i) { g.fillStyle = "#e4e2dc"; g.fillRect(28, 80, b.w - 56, 1); } });
  },
  behind(b, s, t) {
    const back = g.createRadialGradient(430, 170, 30, 330, 260, 560); back.addColorStop(0, "#e8694a"); back.addColorStop(.45, "#cf4a45"); back.addColorStop(1, "#7c2247"); g.fillStyle = back; g.fillRect(0, 0, b.w, b.h);
    const up = spring(s - .55, 9, 7), size = 190; g.save(); g.globalAlpha *= ramp(s, .5, .62); say("behind", b.w / 2 - 4, mix(480, 272, up), size, "#fffaf0", { weight: 800, align: "center", space: -.05 }); g.restore();
    const sway = 2.2 * Math.sin(s * 1.1) * (1 - ramp(t, 27.5, 29.4)); g.save(); g.translate(204 + sway, 206); g.scale(.98, .98); person(b, s); g.restore();
    say("Words go behind people.", 34, b.h - 34, 31, "#fff", { alpha: ramp(s, .9, 1.2) });
  },
  words(b, s) {
    const p = clamp(s / 2.1, 0, 1) * 2.4, x0 = 34, span = b.w - 68, X = (sec) => x0 + span * sec / 2.4;
    // The sound: how loud it is, made up so that each word is a swell of its own.
    const loud = (sec) => { let v = .05; for (const [, a, e] of SAID) if (sec > a && sec < e) v = Math.max(v, Math.sin(Math.PI * ((sec - a) / (e - a)) ** .7) * (.62 + .38 * Math.sin(sec * 31) ** 2)); return v; };
    for (let i = 0; i < 137; i++) { const sec = i / 137 * 2.4, h = 4 + 76 * loud(sec) * (.55 + .45 * dice(i, 3)); g.fillStyle = sec <= p ? INK : "#cfccc4"; round(x0 + i * 4, 172 - h / 2, 2.4, h, 1.2); g.fill(); }
    SAID.forEach(([text, a, e]) => { const on = p >= a && p < e, past = p >= e || p >= 2.39, x = X(a), w = X(e) - x; g.fillStyle = on ? ORANGE : past ? INK : "#e9e7e1"; round(x, 54, w - 4, 50, 10); g.fill(); say(text, x + (w - 4) / 2, 88, 27, on || past ? "#fff" : "#8b897f", { align: "center" }); say(a.toFixed(2), x + 1, 40, 17, "#5f5e58", { weight: 400, family: MONO, space: 0, quiet: true }); });
    if (p < 2.4) { g.fillStyle = ORANGE; g.fillRect(X(p) - 1.25, 50, 2.5, 178); g.beginPath(); g.arc(X(p), 228, 6, 0, TAU); g.fill(); }
    say("Every word, timed", 34, b.h - 34, 31, INK); say(`${p.toFixed(2)} s`, b.w - 34, b.h - 35, 22, "#5f5e58", { weight: 400, family: MONO, align: "right", space: 0 });
  },
  frames(b, s) {
    // 48 frames of a dot that bounces, drawn by four workers. Each takes the next that is free, and some take longer.
    const COLS = 8, size = 27, gap = 4, x0 = (b.w - COLS * size - (COLS - 1) * gap) / 2, y0 = 30;
    ORDER.forEach(({ who, from, to }, i) => {
      const x = x0 + (i % COLS) * (size + gap), y = y0 + Math.floor(i / COLS) * (size + gap), k = s * 1; if (k < from) { g.fillStyle = "#222226"; round(x, y, size, size, 5); g.fill(); return; }
      const done = k >= to, fresh = 1 - ramp(k, to, to + .35), hue = ["#ff5a1f", "#ffd166", "#3ddc84", "#58a6ff"][who]; g.fillStyle = done ? "#f2efe8" : "#222226"; round(x, y, size, size, 5); g.fill();
      if (!done) { g.fillStyle = hue; g.save(); g.clip(); g.fillRect(x, y, size, size * ramp(k, from, to)); g.restore(); return; }
      const u = i / 47 * 3, v = u % 1, foot = 4 * v * (1 - v) * (1 - .22 * Math.floor(u)), squash = clamp(1 - foot * 9) * .3; g.fillStyle = INK; g.beginPath(); g.ellipse(x + 5 + 17 * (i % COLS) / 7, y + size - 6.5 - 14 * foot + 4 * squash * .6, 4 * (1 + squash), 4 * (1 - squash), 0, 0, TAU); g.fill();
      if (fresh > 0) { g.save(); g.globalAlpha *= fresh; g.strokeStyle = hue; g.lineWidth = 2.5; round(x + 1.2, y + 1.2, size - 2.4, size - 2.4, 4); g.stroke(); g.restore(); }
    });
    say("Drawn out of", 28, b.h - 60, 28, "#fff"); say("order, at once", 28, b.h - 28, 28, "#fff");
  },
  film(b, s) {
    // A rotary shutter: half a disc of steel. While it is open the film sees the shot.
    const cx = b.w / 2, cy = 132, R = 101, turn = SPIN(s), open = (a) => { a = ((a % TAU) + TAU) % TAU; return a; };
    const plate = g.createLinearGradient(0, 0, 0, b.h); plate.addColorStop(0, "#d6d4cd"); plate.addColorStop(1, "#b5b2a9"); g.fillStyle = plate; g.fillRect(0, 0, b.w, b.h);
    g.fillStyle = "#17171a"; round(cx - 41, cy - 97, 82, 62, 6); g.fill(); g.drawImage(sky, 300, 60, 1200, 860, cx - 36, cy - 92, 72, 52);
    g.save(); g.translate(cx, cy); g.rotate(turn); g.shadowColor = "rgb(30 28 20 / .5)"; g.shadowBlur = 16 * g.getTransform().m11 || 16; g.shadowOffsetY = 6;
    const steel = g.createConicGradient(-turn - .6, 0, 0); [[0, "#54555a"], [.09, "#e9eaec"], [.17, "#7d7e84"], [.32, "#3f4045"], [.5, "#6d6e74"], [.6, "#f4f4f5"], [.68, "#85868c"], [.85, "#404146"], [1, "#54555a"]].forEach(([o, c]) => steel.addColorStop(o, c));
    g.fillStyle = steel; g.beginPath(); g.arc(0, 0, R, 0, Math.PI); g.arc(0, 0, 21, Math.PI, TAU); g.closePath(); g.fill(); g.shadowColor = "transparent";
    g.save(); g.clip(); g.lineWidth = .5; for (let r = 24; r < R; r += 1.6) { g.strokeStyle = `rgb(${dice(r * 10) > .5 ? "255 255 255" : "0 0 0"} / ${.05 + .09 * dice(r * 10, 2)})`; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } g.restore();
    g.strokeStyle = "rgb(255 255 255 / .55)"; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, R - .5, 0, Math.PI); g.stroke();
    const hub = g.createRadialGradient(-6, -7, 1, 0, 0, 20); hub.addColorStop(0, "#fafafa"); hub.addColorStop(1, "#6b6c72"); g.rotate(-turn); g.fillStyle = hub; g.beginPath(); g.arc(0, 0, 19, 0, TAU); g.fill(); g.rotate(turn); g.fillStyle = "#2a2a2e"; round(-10, -1.6, 20, 3.2, 1.6); g.fill(); g.restore();
    say("180° shutter,", 28, b.h - 60, 28, INK); say("like film", 28, b.h - 28, 28, INK);
  },
  yours(b, s) {
    ["No account", "No upload", "No watermark"].forEach((text, i) => {
      const x = [34, 231, 412][i], k = s - .12 - i * .28, turn = out(ramp(k, 0, .4)); g.save(); g.translate(x + 15, 50); g.strokeStyle = ORANGE; g.lineWidth = 3.6; g.lineCap = "round";
      if (k > 0) { g.beginPath(); g.arc(0, 0, 13, -2.36, -2.36 + TAU * turn); g.stroke(); const l = out(ramp(k, .22, .42)); if (l > 0) { g.beginPath(); g.moveTo(-9.2, -9.2); g.lineTo(-9.2 + 18.4 * l, -9.2 + 18.4 * l); g.stroke(); } } g.restore();
      say(text, x + 0, 118, 27, "#fff", { alpha: .28 + .72 * ramp(k, .1, .3) });
    });
  },
  speed(b, s) {
    // Both bars run on one scale: a minute is the whole width.
    const k = out(ramp(s, .1, 1.15), 2), took = 8.5 * k, x = 268, span = b.w - x - 34; say(took.toFixed(1), 28, 104, 112, "#fff", { weight: 700, space: -.03 }); say("s", 28 + wide("8.5", 112, 700, SANS, -.03) + 8, 104, 48, "#fff", { weight: 700 });
g.fillStyle = "rgb(70 14 0 / .3)"; round(x, 34, span, 28, 7); g.fill(); g.fillStyle = "#fff"; round(x, 70, span * took / 60, 28, 7); g.fill(); g.fillStyle = "rgb(70 14 0 / .4)"; for (let i = 1; i < 6; i++) g.fillRect(x + span * i / 6 - .5, 34, 1, 28);
    say("1 min", x + span - 10, 54, 17, "#fff", { align: "right", space: 0 }); say("to caption a minute of video", x, 132, 24, "#fff");
  },
  free(b, s) {
    const k = spring(s + .1, 12, 8); g.save(); g.translate(28, 26); g.scale(1, 1); const o = ramp(s, -.2, .2), at = mix(-14, 0, k);
    g.fillStyle = "#6fa3b0"; g.beginPath(); g.arc(30, 30, 29, 0, TAU); g.arc(30, 30, 15, 0, TAU, true); g.fill("evenodd"); g.translate(at, 0); g.fillStyle = "#0f3b4a"; g.beginPath(); g.arc(82, 30, 32, 0, TAU); g.fill(); g.fillStyle = "#ffeccb"; g.fill(new Path2D("M104.22 11.36A29 29 0 1 0 104.22 48.64L93.49 39.64A15 15 0 1 1 93.49 20.36Z")); g.restore();
    say("Free. MIT license.", 28, b.h - 28, 27, "#ffeccb");
  },
  page(b, s, t) {
    glow({ t: Math.min(t, 29.5) }); g.drawImage(light_, 0, 0, b.w, b.h);
    const kinds = ["HTML", "CSS", "SVG", "Canvas", "WebGL"], n = clamp(Math.floor((s + .25) * 4), 0, 4); say(`<${kinds[n]}>`, 26, 62, 38, "#fff", { weight: 500, family: MONO, space: -.04 }); say("Any web page", 28, b.h - 28, 27, "#fff");
  },
};
const SAID = [["every", .06, .42], ["word", .46, .84], ["knows", .92, 1.34], ["its", 1.38, 1.6], ["moment", 1.68, 2.3]];
const SPIN = (s) => { const slow = 1.75, v = 13.4; return s < 0 ? .5 + v * s : s < slow ? .5 + v * (s - s * s / (2 * slow)) : .5 + v * slow / 2; };
const ORDER = (() => { const free = [0, .07, .03, .11], jobs = []; for (let i = 0; i < 48; i++) jobs.push(i); const all = []; const queue = jobs.map((i) => [i, Math.floor(i / 12) * 12 + (i * 5) % 12]).map(([, j]) => j); queue.forEach((j, n) => { const who = free.indexOf(Math.min(...free)), long = .1 + .16 * dice(j, 8); all[j] = { who, from: free[who], to: free[who] + long }; free[who] += long + .01; }); return all; })();

const light_ = new OffscreenCanvas(600, 320), glow = stage.shader(light_, `
    uniform float t;
    void main() { vec2 p = (at - .5) * vec2(1.9, 1.); float a = t * .7; vec2 q = p; for (int i = 1; i < 5; i++) { float n = float(i); q += .34 / n * vec2(sin(n * 2.1 * q.y + a + n), cos(n * 1.9 * q.x - a * .8 + n * 2.)); }
      vec3 c = mix(vec3(.16, .05, .62), vec3(1., .22, .42), smoothstep(-.6, .7, q.x)); c = mix(c, vec3(1., .55, .12), smoothstep(.1, .9, q.y)); c = mix(c, vec3(.08, .35, .95), smoothstep(.1, -.8, q.y)); c *= .75 + .25 * smoothstep(-1., .6, q.x + q.y); c *= mix(1., .62, smoothstep(.4, 1., at.y)); colour = vec4(c, 1); }`);

// Someone seen from behind, lit from the right, and the line along which they are cut out.
const BODY = new Path2D("M-6 -80C28 -84 56 -60 57 -20C58 -10 58 -4 57 2C64 -2 69 4 67 14C65 25 60 31 53 30C49 48 42 60 33 68L34 92C37 108 58 118 88 127C136 141 166 162 176 208C186 254 192 300 196 380L-196 380C-192 300 -186 254 -176 208C-166 162 -136 141 -88 127C-58 118 -37 108 -34 92L-33 68C-42 60 -49 48 -53 30C-60 31 -65 25 -67 14C-69 4 -64 -2 -57 2C-58 -8 -58 -16 -56 -26C-52 -60 -34 -78 -6 -80Z");
const HAIR = new Path2D("M-57 4C-60 -50 -36 -82 -4 -82C34 -86 60 -56 57 4C55 22 50 34 42 42C38 58 20 66 0 65C-20 66 -38 58 -42 42C-50 34 -55 22 -57 4Z");
function person(b, s) {
  const z = g.getTransform().a, coat = g.createLinearGradient(-190, 0, 196, 60); coat.addColorStop(0, "#1b1310"); coat.addColorStop(.6, "#38241c"); coat.addColorStop(1, "#8a4c2a"); g.fillStyle = coat; g.fill(BODY);
  g.save(); g.clip(BODY); g.fillStyle = "#6e4129"; g.fillRect(-36, 40, 72, 66); g.fillStyle = "rgb(20 10 6 / .45)"; g.fillRect(-36, 40, 50, 80);
  g.fillStyle = coat; g.fill(new Path2D("M-60 120C-34 96 -18 92 0 92C18 92 34 96 60 120L60 170L-60 170Z")); g.strokeStyle = "rgb(8 4 3 / .6)"; g.lineWidth = 3; g.stroke(new Path2D("M-48 113C-30 97 -16 93 0 93C16 93 30 97 48 113M0 93L0 104"));
  g.fillStyle = "#1a110e"; g.fill(HAIR); g.save(); g.clip(HAIR); g.lineWidth = 1; for (let i = 0; i < 90; i++) { const a = -2.9 + 2.7 * dice(i, 1), l = 20 + 50 * dice(i, 2); g.strokeStyle = `rgb(255 190 130 / ${.03 + .12 * dice(i, 3) * clamp(a + 2.4)})`; g.beginPath(); g.arc(0, 0, l + 26, a, a + .9); g.stroke(); } g.restore();
  for (const [thick, soft, colour] of [[40, 17, "rgb(255 150 60 / .36)"], [12, 5, "rgb(255 200 125 / .7)"], [2.6, .7, "#ffefd0"]]) { g.save(); g.filter = `blur(${soft * z}px)`; g.strokeStyle = colour; g.lineWidth = thick; g.stroke(new Path2D("M10 -84C40 -80 58 -56 58 -20L58 0C66 -4 70 4 68 14C66 26 60 32 54 31C50 48 43 60 34 68L35 92C38 108 58 118 88 127C136 141 166 162 176 208C186 254 192 300 196 390")); g.restore(); }
  g.restore();
  const seen = ramp(s, -.1, .1) * (1 - ramp(s, 1.0, 1.35)); if (seen > 0) { g.save(); g.globalAlpha *= seen; g.strokeStyle = "#fff"; g.lineWidth = 2.4; g.setLineDash([9, 7]); g.lineDashOffset = -s * 46; g.stroke(BODY); g.restore(); }
}

// ---------------------------------------------------------------- the frame

stage.draw(async (t) => {
  await ready; await document.fonts.load(`700 40px ${SANS}`);
  t = Math.min(t, 31.9); const now = Math.floor(t * stage.fps + .01) / stage.fps, [x, y, w] = camera(t), z = W / w;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = TABLE; g.fillRect(0, 0, W, H); g.setTransform(z, 0, 0, z, W / 2 - x * z, H / 2 - y * z); g.imageSmoothingQuality = "high";
  const order = Object.keys(TILES);
  for (const name of order) {
    const b = box(name); if (b.x > x + w / 2 || b.x + b.w < x - w / 2 || b.y > y + w * H / W / 2 || b.y + b.h < y - w * H / W / 2) continue;
    const clock = came(name) ?? HOST[name], s = (["looks", "files"].includes(name) ? now : t) - clock;
    // A tile is laid down as the camera sets off towards it.
    const near = name === "live" ? 1 : out(ramp(s, -1.05 + .1 * (name === "files"), -.35)), size = mix(.86, 1, near); if (near < 1) { tile(b.x, b.y, b.w, b.h, 30); g.fillStyle = "rgb(40 36 20 / .05)"; g.fill(); } if (near <= 0) continue;
    g.save(); g.globalAlpha = near; g.translate(b.x + b.w / 2, b.y + b.h / 2); g.scale(size, size); g.translate(-b.w / 2, -b.h / 2);
    tile(0, 0, b.w, b.h, 30); g.fillStyle = TILES[name][4]; g.fill(); g.clip(); SCENES[name](b, s, t); g.restore();
  }
});

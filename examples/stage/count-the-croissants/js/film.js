// ---------------------------------------------------------------- when

const T = { rooms: [0, 2.8, 4.4, 6.0, 7.6, 9.2], roof: 10.8, stop: 13.2, ask: 15.2, look: 17.2, snap: .6, all: 21.7, app: 22.8, press: 25.6, name: 28.8, ten: 31.6, end: 34 };
const NIGHT = "#141a38";

// ---------------------------------------------------------------- the camera: middle of the picture in the house, and how near

const view = (x, y, z) => ({ x, y, z }), room = (k) => { const [a, b] = ROOMS[k]; return view((a + .5) * W, (b + 1.5) * H, 1); };
const between = (a, b, q) => { const z = Math.exp(mix(Math.log(a.z), Math.log(b.z), q)); return view(mix(a.x, b.x, q), mix(a.y, b.y, q), z); };
const spotAt = (k) => { const s = SPOTS[k]; return view(s.room[0] * W + s.x, (s.room[1] + 1) * H + s.y, 1); };
const close = (k) => ({ ...spotAt(k), z: k === 6 ? 1.12 : [2.5, 3.4, 2.6, 2.4, 3.4, 2.1][k] });
const WHOLE = view(1.5 * W, 1.5 * H, 1 / 3);
const PLANE = (t) => t < T.stop ? mix(-900, 4100, clamp((t - T.roof + .5) / (T.stop - T.roof + .5))) : W + 1010;

function camera(t) {
  const go = .46;
  if (t < T.roof - go / 2) { const k = T.rooms.findLastIndex((s) => t >= s - go / 2), q = k ? soft((t - T.rooms[k] + go / 2) / go) : 1, c = k ? between(room(k - 1), room(k), q) : room(0); c.z *= 1 + .035 * (t - T.rooms[k]) - .16 * Math.sin(q * Math.PI) * (k ? 1 : 0); return c; }
  if (t < T.look) { const q = soft((t - T.roof + go / 2) / go), u = clamp((t - T.roof) / (T.stop - T.roof)), a = room(5), b = view(W * mix(.62, 2.0, u * (2 - u) * .5 + u * .5), H * .5, 1); return between(a, b, q); }
  // Thrown from one to the next, but never through the rooms between: they would flicker.
  if (t < T.all) { const s = t - T.look, k = Math.min(6, Math.floor(s / T.snap)), u = s - k * T.snap, a = k ? close(k - 1) : view(W * 2, H * .5, 1), b = close(k), q = clamp(u / .24), long = Math.hypot(b.x - a.x, b.y - a.y), step = Math.min(300, long / 2) / long; const c = q < .4 ? view(mix(a.x, b.x, step * (q / .4) ** 2), mix(a.y, b.y, step * (q / .4) ** 2), a.z) : view(mix(b.x, a.x, step * (1 - out((q - .4) / .6))), mix(b.y, a.y, step * (1 - out((q - .4) / .6))), b.z); c.z *= 1 + .05 * u; return c; }
  return between(close(6), WHOLE, soft((t - T.all) / .95));
}

// ---------------------------------------------------------------- marker

function ring(x, y, a, b, q, wide, seed) {
  if (q <= 0) return; const r = chance(900 + seed), far = [r(), r(), r()], n = Math.ceil(110 * clamp(q)); g.lineWidth = wide; g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#ffd23f"; g.beginPath();
  for (let i = 0; i <= n; i++) { const p = i / 110, d = -2.3 + p * TAU * 1.72, k = 1.05 + p * .13 + Math.sin(d * 2 + far[0] * 6) * .035 + far[1] * .04; const X = x + Math.cos(d) * a * k * 1.18, Y = y + Math.sin(d) * b * k * 1.35; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke();
}

// Big words on a cut card, a word at a time.
function card(words, x, y, size, t, from, till = 1e9, { fill = C.cream, ink = C.ink } = {}) {
  const s = t - from; if (s < 0 || t > till + .25) return; const q = spring(s * 1.5, 9, 7) * (1 - soft((t - till) / .22));
  g.font = `800 ${size}px Say`; g.letterSpacing = `${-size * .025}px`; const w = g.measureText(words).width; g.letterSpacing = "0px";
  at(x, y, () => { cut([[-size * .42, -size * 1.06], [w + size * .40, -size * 1.0], [w + size * .46, size * .42], [-size * .36, size * .36]], fill, { dark: C.rose, from: .9, by: .35 }); say(words, 0, 0, size, { weight: 800, ink }); }, -.018 + (1 - q) * .05, Math.max(.001, q));
}

// ---------------------------------------------------------------- the house

function world(t, c, shake = 0) {
  g.save(); g.translate(W / 2 + shake, H / 2); g.scale(c.z, c.z); g.translate(-c.x, -c.y);
  const half = g === print ? 2 : .5, l = c.x - W * half / c.z, r = c.x + W * half / c.z, a = c.y - H * half / c.z, b = c.y + H * half / c.z, seen = (x, y, w, h) => x < r && x + w > l && y < b && y + h > a;
  if (seen(0, 0, 3 * W, H)) { g.save(); g.beginPath(); g.rect(0, 0, 3 * W, H); g.clip(); roof(t, PLANE(t)); g.restore(); }
  for (const [x, y, draw] of ROOMS) if (seen(x * W, (y + 1) * H, W, H)) { g.save(); g.translate(x * W, (y + 1) * H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); draw(t); g.restore(); box(x * W - 26, (y + 1) * H, 52, H, 0, C.ink); }
  box(-26, H, 40, 2 * H, 0, C.ink); box(3 * W - 14, H, 40, 2 * H, 0, C.ink);
  if (t > T.look) SPOTS.forEach((s, k) => { const born = T.look + k * T.snap + .14; ring(s.room[0] * W + s.x, (s.room[1] + 1) * H + s.y, s.w, s.h, (t - born) / .26 * (gone[k] >= 1 ? 1 : 1), mix(9, 26, soft((t - T.all) / .9)) * (1 - soft((t - T.press - .75 - k * .12) / .3)), k); });
  g.restore();
}

// When the camera is thrown from room to room, what is seen is its path: one print of the whole house, laid down twenty
// times between where the camera was and where it is.
const MOVES = [...T.rooms.slice(1), T.roof].map((s) => [s - .23, s + .23]).concat(SPOTS.map((_, k) => [T.look + k * T.snap, T.look + k * T.snap + .24]), [[T.all, T.all + .95]]);
const print = Object.assign(document.createElement("canvas"), { width: 3 * W, height: 3 * H }).getContext("2d"); let printed = -1;
function filmed(t) {
  const k = MOVES.findIndex(([a, b]) => t >= a && t < b), a = camera(t - .010), b = camera(t + .004), far = Math.hypot((a.x - b.x) * b.z, (a.y - b.y) * b.z) + Math.abs(Math.log(a.z / b.z)) * 900;
  if (k < 0 || far < 14 || far > 1200) return world(t, camera(t));
  if (printed !== k) { const keep = g; g = print; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.translate(W, H); world((MOVES[k][0] + MOVES[k][1]) / 2, view(1.5 * W, 1.5 * H, 1)); g = keep; printed = k; }
  box(0, 0, W, H, 0, C.ink); const n = Math.min(36, Math.ceil(far / 9)); for (let i = 0; i < n; i++) { const c = between(a, b, i / (n - 1 || 1)); g.save(); g.globalAlpha = 1 / (i + 1); g.translate(W / 2, H / 2); g.scale(c.z, c.z); g.translate(-c.x, -c.y); g.drawImage(print.canvas, 0, 0); g.restore(); }
}

// ---------------------------------------------------------------- the app

const PANE = { x: 70, y: 150, w: 1130, h: 1130 * 9 / 16 };
function cursor(x, y, down) { at(x, y, () => { const p = new Path2D("M0 0 L0 62 L16 48 L27 74 L40 68 L29 43 L50 42 Z"); g.save(); g.shadowColor = "#0008"; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = C.deep; g.fill(p); g.restore(); g.lineWidth = 5; g.lineJoin = "round"; g.strokeStyle = "#fff"; g.stroke(p); g.fill(p); }, 0, down ? .9 : 1.05); }
function app(t) {
  const s = t - T.app, q = soft(s / .7), p = t - T.press, saved = p > .3;
  box(0, 0, W, H, 0, C.cream); 
  g.save(); g.globalAlpha = soft((s - .3) / .35); at(96, 116, () => { g.lineWidth = 9; g.strokeStyle = C.tomato; g.beginPath(); g.arc(0, -8, 24, 0, TAU); g.stroke(); line([[-17, 9], [17, -25]], 9, C.tomato); }); say("Nowhere", 138, 126, 54, { weight: 800 }); g.restore();
  const X = 1262, count = 7; say(`It's in ${count} places.`, X, 126 + (1 - out((s - .35) / .4)) * 30, 78, { weight: 800, alpha: clamp((s - .35) * 5) * 1 });
  SPOTS.forEach((k, i) => { const a = s - .5 - i * .085, e = out(a / .35); if (a <= 0) return; const yy = 236 + i * 82, d = clamp((p - .30 - i * .09) / .28); g.save(); g.globalAlpha = clamp(a * 7); g.translate((1 - e) * 60, 0); line([[X, yy + 30], [1850, yy + 30]], 2, "#1c244722"); oval(X + 17, yy - 8, 17, 17, d > .5 ? C.pine : C.tomato); if (d > .5) line([[X + 9, yy - 8], [X + 15, yy - 1], [X + 26, yy - 15]], 5, C.white); else say(String(i + 1), X + 17, yy + 1, 24, { align: "center", weight: 800, ink: C.white, tight: 0 }); say(k.row, X + 54, yy + 4, 38, { weight: 700 }); say(k.where, 1850, yy + 3, 32, { weight: 400, align: "right", ink: "#5a628a", tight: -.01 }); g.restore(); });
  const b = clamp((s - 1.35) * 5), push = p > -.06 && p < .14; if (b) { at(1556, 862, () => { box(-294, -52, 588, 104, 52, saved ? C.pine : C.tomato, { dark: saved ? C.deep : C.brick, from: 1.4, by: .4 }); say(saved ? "On it." : "Change it everywhere", 0, 15, 46, { align: "center", weight: 700, ink: C.white }); }, 0, (push ? .95 : 1) * b); }
  // its picture is the house we came from, and when it is told to, it fills the frame again
  const big = 1 - q + q * soft((p - .16) / .5), x = mix(PANE.x, 0, big), y = mix(PANE.y + 70, 0, big), w = mix(PANE.w, W, big), h = w * 9 / 16, f = new Path2D();
  g.save(); f.roundRect(x, y, w, h, 26 * (1 - big)); g.clip(f); g.translate(x, y); g.scale(w / W, w / W); world(t, WHOLE); g.restore();
  const m = soft((s - 1.5) / .9); if (s > 1.4 && p < .6) cursor(mix(1980, 1690, m), mix(1120, 880, m) + soft((p - .16) / .44) * 300, push);
  card("It's nowhere.", 560, 640, 170, t, T.press + 1.85, T.name - .1, { fill: "#ffd23f" });
}

// ---------------------------------------------------------------- night

function night(t) {
  const s = t - T.name, q = soft(s / .7); box(0, 0, W, H, 0, NIGHT, { dark: "#33407c", from: Math.PI / 2, by: .55 });
  const r = chance(5); for (let i = 0; i < 90; i++) { const a = r() * W, b = r() * 780, k = 1.5 + r() * 2.6; g.globalAlpha = .35 + .5 * Math.abs(Math.sin(t * (1 + r() * 2) + i)); oval(a, b, k, k, C.cream); } g.globalAlpha = 1;
  // the same roof, late
  g.save(); g.translate(0, (1 - q) * 90); box(0, 1000, W, 80, 0, "#0b0f22"); for (let i = 0; i < 20; i++) box(i * 100 + 8, 972, 62, 34, [8, 8, 0, 0], "#0b0f22"); at(1500, 978, () => { box(0, -150, 100, 150, 4, "#0b0f22"); box(-10, -170, 120, 26, 6, "#0b0f22"); }); at(260, 976, () => { line([[0, 0], [0, -210]], 9, "#0b0f22"); for (let i = 0; i < 4; i++) line([[-60 + i * 10, -196 + i * 32], [60 - i * 10, -196 + i * 32]], 7, "#0b0f22"); }); g.restore();
  const a = spring((s - .5) * 1.5, 8, 6.5); at(150, 560, () => say("Nowhere", 0, 0, 310, { weight: 800, alpha: clamp((s - .5) * 7), ink: C.cream, tight: -.04 }), 0, mix(1.06, 1, a)); 
  "Where your passwords should be.".split(" ").reduce((x, w, i) => { const e = out((s - 1.1 - i * .1) / .3); g.font = "500 74px Say"; g.letterSpacing = "-1.5px"; const wide = g.measureText(w + " ").width; g.letterSpacing = "0px"; if (e > 0) say(w, x, 700 + (1 - e) * 26, 74, { weight: 500, ink: C.cream, alpha: e, tight: -.02 }); return x + wide; }, 162);
  // it was up there all day
  const u = t - T.ten, big = 1.7 + spring(u * 1.4, 8, 5) * .35 * (u > 0 ? 1 : 0); g.save(); g.globalAlpha = .16 + .24 * clamp(u * 3); oval(1580, 250, 205, 205, "#ffd98a"); g.restore(); croissant(1580, 232, big * .92, -.5 + (u > 0 ? Math.sin(u * 9) * Math.exp(-u * 3) * .2 : 0), { pale: u < 0 });
  card("Ten, by the way.", 1130, 860, 84, t, T.ten + .2);
}

// ---------------------------------------------------------------- the film

let ready = false;
const late = Object.assign(document.createElement("canvas"), { width: W, height: H }).getContext("2d");
stage.draw(async (t) => {
  if (!ready) { await Promise.all([...[400, 500, 600, 700, 800].map((w) => document.fonts.load(`${w} 60px Say`)), document.fonts.load("400 60px Hand")]); ready = true; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.letterSpacing = "0px"; g.fillStyle = "#1c2447"; g.fillRect(0, 0, W, H);   // Nothing of the frame drawn before shows where a picture ends.
  gone = SPOTS.map((_, k) => clamp((t - T.press - .65 - k * .12) / .28));
  if (t >= T.name) { const q = soft((t - T.name) / .6); if (q < 1) app(t); g = late; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; night(t); g = house; g.globalAlpha = q; g.drawImage(late.canvas, 0, 0); g.globalAlpha = 1; return; }
  if (t >= T.app) return app(t);
  if (t >= T.stop && t < T.look) world(T.stop, camera(t)); else filmed(t);
  card("Count the", 1060, 806, 128, t, .12, 2.2); card("croissants.", 1130, 966, 128, t, .2, 2.24);
  // everybody stops
  const s = t - T.stop; if (s > 0 && t < T.look + .5) {
    const off = soft((t - T.look - .08) / .4); g.save(); g.globalAlpha = soft(s / .3) * .86 * (1 - off); box(0, 0, W, H, 0, C.deep); g.restore();
    card("Nine. Well done.", 150, 330, 150, t, T.stop + .15, T.look - .1);
    const a = t - T.ask; if (a > 0) { card("And the password?", 150, 640, 190, t, T.ask, T.look - .1, { fill: "#ffd23f" }); const b = spring((a - .35) * 1.6, 9, 7) * (1 - soft((t - T.look + .1) / .2)); if (a > .35) at(150, 790, () => { box(-60, -40, 900, 130, 24, C.white); if (a % .8 < .45) line([[0, -8], [0, 58]], 7, C.ink); }, 0, Math.max(.001, b)); }
  }
  if (t > T.look && t < T.all) { const k = Math.min(6, Math.floor((t - T.look) / T.snap)); if (SPOTS[k].say) card(SPOTS[k].say, k ? 780 : 560, 960, 116, t, T.look + k * T.snap + .16); else card("Oh, come on.", 880, 930, 150, t, T.look + 6 * T.snap + .3, T.all - .1); }
});

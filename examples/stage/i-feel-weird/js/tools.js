// Everything stands round (960, 540). A tall picture sees x 420 to 1500 and y -420 to 1500 of that, and `pick(wide, tall)` says what differs.
const film = document.getElementById("film"), UP = innerHeight > innerWidth, pick = (wide, tall) => (UP ? tall : wide), C = film.getContext("2d"), TAU = Math.PI * 2; film.width = pick(1920, 1080); film.height = pick(1080, 1920);
const INK = "#2b1233", SOFT = "#2b123399", WHITE = "#fffdf9", BLUE = "#4650ff", RED = "#ff3f55", ROSE = "#ff9db0";
const logo = new Image(); if (LOGO) logo.src = LOGO;
const ready = Promise.all([document.fonts.load("700 40px Baloo"), LOGO && logo.decode()]);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const out = (x) => 1 - (1 - clamp(x)) ** 4, both = (x) => { x = clamp(x); return x < .5 ? 8 * x ** 4 : 1 - (2 - 2 * x) ** 4 / 2; }, soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const back = (x) => { x = clamp(x) - 1; return Math.max(0, 1 + 2.9 * x * x * x + 1.9 * x * x); };
const path = (b, stops, ease = both) => { let i = 0; while (i < stops.length - 2 && b >= stops[i + 1][0]) i++; const [p, q] = [stops[i], stops[i + 1]], k = ease((b - p[0]) / (q[0] - p[0])); return p.slice(1).map((v, j) => mix(v, q[j + 1], k)); };
// seconds to beats and back, along the beats as they were played
const beatAt = (t) => { let i = 0; while (i < BEATS.length - 2 && t >= BEATS[i + 1]) i++; return i + (t - BEATS[i]) / (BEATS[i + 1] - BEATS[i]); };
const timeAt = (b) => { const i = clamp(Math.floor(b), 0, BEATS.length - 2); return mix(BEATS[i], BEATS[i + 1], b - i); };
const box = (x, y, w, h, r = 0) => { C.beginPath(); C.roundRect(x, y, w, h, r); };
const fill = (c) => { C.fillStyle = c; C.fill(); }, line = (c, w) => { C.strokeStyle = c; C.lineWidth = w; C.stroke(); };
const inside = (f) => { C.save(); f(); C.restore(); };
const camera = (x, y, z, tall = .68) => { z *= pick(1, tall); C.translate(960, 540); C.scale(z, z); C.translate(-x, -y); };
const font = (size, weight = 700) => `${weight} ${size}px Baloo`, mono = (size) => `700 ${size}px Baloo`;
function words(s, x, y, size, colour, weight = 700, align = "left") { C.font = font(size, weight); C.textAlign = align; C.textBaseline = "alphabetic"; C.fillStyle = colour; C.fillText(s, x, y); }
const wide = (s, size, weight = 700) => { C.font = font(size, weight); return C.measureText(s).width; };
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), blend = (a, b, k) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(mix(v, q[i], k))).join(",")})`; };
const ramp = (list, k) => { k = clamp(k) * (list.length - 1); const i = Math.min(list.length - 2, Math.floor(k)); return blend(list[i], list[i + 1], k - i); };
// the colour of the room is the website's temperature: 0 is well, 1 is a high fever
const room = (k) => ramp(["#a9ecd0", "#ffe3a3", "#ffb27a", "#ff7f5c"], k), skin = (k) => ramp(["#3f8cff", "#8f86ff", "#ff7d9a", "#ff4a55"], k);
function wall(k) { C.fillStyle = room(k); C.fillRect(0, -420, 1920, 1920); }
function lift(blur = 40, y = 16, a = "2e") { C.shadowColor = "#4a1030" + a; C.shadowBlur = blur; C.shadowOffsetY = y; }
// ---------------------------------------------------------------- the website: a small browser window with a face
// { hot: temperature 0..1, square: 0 circle, 1 window, look: [x, y], blink, mouth: -1 sad .. 1 happy, open: 0..1, stick: thermometer 0..1, drop: sweat 0..1, tint: own colour }
function site(x, y, s, o = {}) {
  const { hot = 0, square = 1, look = [0, 0], blink = 0, mouth = 1 - 1.7 * hot, open = 0, stick = 0, drop = 0, tint = null, wink = 0 } = o;
  inside(() => { C.translate(x, y); C.scale(s, s); const w = mix(200, 228, square), h = mix(200, 196, square), r = mix(100, 50, square), c = tint ? blend(tint, "#ff4a55", hot * .55) : skin(hot);
    box(-w / 2, -h / 2, w, h, r); fill(c); C.save(); C.clip(); C.globalAlpha *= square; C.fillStyle = "#ffffff38"; C.fillRect(-120, -h / 2, 240, 40); for (const i of [0, 1, 2]) { C.beginPath(); C.arc(-82 + i * 24, -h / 2 + 21, 7, 0, TAU); fill("#fff"); } C.restore();
    for (const q of [-1, 1]) { C.save(); C.globalAlpha *= .2 + .5 * hot; C.beginPath(); C.ellipse(q * 72, 32, 20, 13, 0, 0, TAU); fill("#ff2c55"); C.restore(); const shut = q > 0 ? Math.max(blink, wink) : blink, e = Math.max(.08, 1 - shut);
      if (e < .2) { C.beginPath(); C.arc(q * 42, 2, 17, Math.PI * 1.1, Math.PI * 1.9); C.lineCap = "round"; line(INK, 8); } else { C.beginPath(); C.ellipse(q * 42, 0, 25, 29 * e, 0, 0, TAU); fill("#fff"); C.save(); C.clip(); C.beginPath(); C.arc(q * 42 + look[0] * 10, look[1] * 12, 15, 0, TAU); fill(INK); C.beginPath(); C.arc(q * 42 + look[0] * 10 + 5, look[1] * 12 - 6, 5, 0, TAU); fill("#fff"); if (hot > .5) { C.beginPath(); C.rect(q * 42 - 30, -34, 60, 22 * (hot - .3)); fill(c); } C.restore(); } }
    C.lineCap = "round"; if (open > .05) { C.beginPath(); C.ellipse(0, 52, 17, 5 + 17 * open, 0, 0, TAU); fill(INK); } else { C.beginPath(); C.moveTo(-24, 52 - mouth * 7); C.quadraticCurveTo(0, 52 + mouth * 17, 24, 52 - mouth * 7); line(INK, 8); }
    if (stick > 0) { C.save(); C.translate(8, 54); C.rotate(-.42); C.scale(stick, stick); C.beginPath(); C.roundRect(-6, -13, 132, 26, 13); fill("#fff"); line(INK, 6); C.beginPath(); C.roundRect(8, -4, 70 + 26 * Math.min(1, hot), 8, 4); fill(RED); C.restore(); }
    if (drop > 0) { const d = drop % 1; C.save(); C.globalAlpha *= Math.min(1, (1 - d) * 3); C.translate(94, -58 + 70 * d * d); C.beginPath(); C.moveTo(0, -20); C.quadraticCurveTo(17, 6, 0, 12); C.quadraticCurveTo(-17, 6, 0, -20); fill("#8fdcff"); C.restore(); } });
}
// people: "Mum", "Kevin", and anybody else in one colour
function person(x, y, s, who, o = {}) { inside(() => { C.translate(x, y); C.scale(s, s); C.beginPath(); C.arc(0, 0, 100, 0, TAU); fill({ Mum: "#ffd34d", Kevin: "#7de0c0", Dana: "#c9b2ff", "The bank": "#9fb3c8" }[who] || "#ffc2a1"); C.clip(); const sk = { Mum: "#f0b48c", Kevin: "#f7d0b0", Dana: "#a8694a" }[who] || "#e8e4dc", hair = { Mum: "#b9b4c4", Kevin: "#e2662f", Dana: "#241425" }[who] || INK;
    if (who === "The bank") { C.fillStyle = WHITE; C.beginPath(); C.moveTo(-58, -18); C.lineTo(0, -56); C.lineTo(58, -18); C.fill(); for (const q of [-40, -13, 14, 41]) C.fillRect(q - 9, -8, 17, 46); C.fillRect(-58, 44, 116, 14); return; }
    if (who === "Mum") { C.beginPath(); C.arc(0, -66, 27, 0, TAU); fill(hair); C.beginPath(); C.arc(0, -8, 63, 0, TAU); fill(hair); } if (who === "Dana") { box(-62, -62, 124, 150, 60); fill(hair); }
    box(-70, 66, 140, 90, 50); fill({ Mum: "#ff6f7d", Kevin: INK, Dana: "#ff8a5c" }[who] || BLUE); C.beginPath(); C.ellipse(0, 8, 49, 55, 0, 0, TAU); fill(sk); if (who === "Kevin") { C.beginPath(); C.moveTo(-54, -4); C.quadraticCurveTo(-52, -66, 8, -62); C.quadraticCurveTo(58, -60, 54, -2); C.quadraticCurveTo(30, -30, -6, -26); C.quadraticCurveTo(-40, -24, -54, -4); fill(hair); } if (who === "Mum" || who === "Dana") { C.beginPath(); C.moveTo(-50, 0); C.quadraticCurveTo(-40, -56, 2, -52); C.quadraticCurveTo(46, -52, 50, 0); C.quadraticCurveTo(24, -26, 0, -30); C.quadraticCurveTo(-26, -26, -50, 0); fill(hair); }
    C.lineCap = "round"; for (const q of [-1, 1]) if (o.asleep) { C.beginPath(); C.arc(q * 19, 6, 9, .2, Math.PI - .2); line(INK, 5); } else { C.beginPath(); C.arc(q * 19, 8, 6, 0, TAU); fill(INK); if (who === "Mum") { C.beginPath(); C.arc(q * 19, 8, 15, 0, TAU); line(INK, 4); } } C.beginPath(); if (o.talk) { C.ellipse(0, 36, 10, 3 + 9 * o.talk, 0, 0, TAU); fill(INK); } else { C.arc(0, 26, 13, .35, Math.PI - .35); line(INK, 5); } }); }
// ---------------------------------------------------------------- the chat: 900 wide, bubbles grow out of their lower corner
const SIZE = 58, TALL = 112;
function bubble(x, y, w, h, k, me, colour, draw, r = 50) { if (k <= 0) return; inside(() => { const px = me ? x + w - 10 : x + 10, py = y + h; C.translate(px, py); C.scale(k, k); C.translate(-px, -py); C.globalAlpha *= clamp(k * 3); C.beginPath(); C.roundRect(x, y, w, h, me ? [r, r, 12, r] : [r, r, r, 12]); fill(colour); draw(); }); }
function says(s, y, k, me = false, size = SIZE) { size = Math.min(size, size * 716 / wide(s, size, 600)); const w = wide(s, size, 600) + 84, x = me ? 850 - w : 50; bubble(x, y, w, TALL * size / SIZE, k, me, me ? INK : WHITE, () => words(s, x + 42, y + 75 * size / SIZE, size, me ? WHITE : INK, 600)); return [x, w]; }
function dots(y, b, k) { bubble(50, y, 190, TALL, k, false, WHITE, () => { for (const i of [0, 1, 2]) { C.beginPath(); C.arc(100 + i * 45, y + 58 - 10 * Math.max(0, Math.sin(b * 7 - i * .9)), 13, 0, TAU); fill(INK + "66"); } }); }
// the phone: `draw` paints 900 x 1800 of screen
const HIGH = 1800;
function phone(tone, draw) { inside(() => { lift(90, 40, "40"); box(-34, -34, 968, HIGH + 68, 150); fill(INK); }); inside(() => { box(0, 0, 900, HIGH, 118); C.clip(); C.fillStyle = tone; C.fillRect(0, 0, 900, HIGH); draw(); }); }
function finger(x, y, k) { if (k <= 0 || k >= 1) return; inside(() => { C.globalAlpha *= Math.sin(Math.PI * k) * .5; C.beginPath(); C.arc(x, y, 30 + 50 * out(k), 0, TAU); fill(INK); }); }
function check(x, y, r, k, colour = BLUE) { C.beginPath(); C.arc(x, y, r, 0, TAU); line(k > 0 ? colour : INK + "33", 5); if (k > 0) inside(() => { C.translate(x, y); C.scale(k, k); C.beginPath(); C.arc(0, 0, r, 0, TAU); fill(colour); C.beginPath(); C.moveTo(-r * .42, 0); C.lineTo(-r * .1, r * .34); C.lineTo(r * .46, -r * .34); C.lineCap = C.lineJoin = "round"; line("#fff", r * .24); }); }

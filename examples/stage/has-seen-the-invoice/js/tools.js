const C = document.getElementById("film").getContext("2d"), TAU = Math.PI * 2;
const DARK = "#0d2b22", NIGHT = "#050f0b", PAPER = "#f7f4ec", INK = "#12241d", HOT = "#ff6a3d", LILAC = "#cbbcff", MINT = "#8fdcb4", GREY = "#8b9690";
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const out = (x) => 1 - (1 - clamp(x)) ** 4, both = (x) => { x = clamp(x); return x < .5 ? 8 * x ** 4 : 1 - (2 - 2 * x) ** 4 / 2; };
const back = (x) => { x = clamp(x) - 1; return Math.max(0, 1 + 2.7 * x * x * x + 1.7 * x * x); };
// a value that passes through [beat, value, value...] one after another, slowing down at each
const path = (b, stops, ease = both) => { let i = 0; while (i < stops.length - 2 && b >= stops[i + 1][0]) i++; const [p, q] = [stops[i], stops[i + 1]], k = ease((b - p[0]) / (q[0] - p[0])); return p.slice(1).map((v, j) => mix(v, q[j + 1], k)); };
const box = (x, y, w, h, r = 0) => { C.beginPath(); C.roundRect(x, y, w, h, r); };
const fill = (c) => { C.fillStyle = c; C.fill(); }, line = (c, w) => { C.strokeStyle = c; C.lineWidth = w; C.stroke(); };
const inside = (f) => { C.save(); f(); C.restore(); };
const camera = (x, y, z) => { C.translate(960, 540); C.scale(z, z); C.translate(-x, -y); };
const ui = (size, weight = 600) => `${weight} ${size}px Schib`, tall = (size) => `${size}px League`;
function words(s, x, y, font, colour, align = "left") { C.font = font; C.textAlign = align; C.textBaseline = "alphabetic"; C.fillStyle = colour; C.fillText(s, x, y); }
const wide = (s, font) => { C.font = font; return C.measureText(s).width; };
// letters rise into place one after another; k counts letters
function rise(s, x, y, font, colour, k, lift = 30, align = "left") { C.font = font; if (align === "center") x -= C.measureText(s).width / 2; C.textAlign = "left"; C.fillStyle = colour; const a = C.globalAlpha; for (let i = 0; i < s.length; i++) { const q = out((k - i) / 4); if (q <= 0) break; C.globalAlpha = a * q; C.fillText(s[i], x + C.measureText(s.slice(0, i)).width, y + (1 - q) * lift); } C.globalAlpha = a; }
function cursor(x, y, size = 1, turn = 0, press = 0) { inside(() => { C.translate(x, y); C.rotate(turn); C.scale(size * (1 - .16 * press), size * (1 - .16 * press)); C.shadowColor = "#0004"; C.shadowBlur = 14 * size; C.shadowOffsetY = 5 * size; C.beginPath(); C.moveTo(0, 0); C.lineTo(92, 36); C.lineTo(50, 52); C.lineTo(33, 94); C.closePath(); C.lineJoin = "round"; line("#fff", 26); C.shadowColor = "transparent"; line(HOT, 12); fill(HOT); }); }
function beam(x, y, h, colour = "#fff") { inside(() => { C.lineCap = "round"; for (const [c, w] of [[NIGHT, 20], [colour, 9]]) { C.beginPath(); C.moveTo(x, y - h / 2 + 14); C.lineTo(x, y + h / 2 - 14); for (const s of [-1, 1]) { C.moveTo(x - 26, y + s * h / 2); C.quadraticCurveTo(x, y + s * h / 2, x, y + s * (h / 2 - 22)); C.quadraticCurveTo(x, y + s * h / 2, x + 26, y + s * h / 2); } line(c, w); } }); }
function handles(x, y, w, h, s = 1, dash = null, glow = 0) { inside(() => { if (glow) { C.shadowColor = HOT; C.shadowBlur = glow; } if (dash) C.setLineDash(dash); C.beginPath(); C.rect(x, y, w, h); line(HOT, 5 * s); C.setLineDash([]); C.shadowBlur = 0; for (const [a, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { C.beginPath(); C.rect(x + a * w - 11 * s, y + c * h - 11 * s, 22 * s, 22 * s); fill("#fff"); line(HOT, 5 * s); } }); }
function pill(x, y, s, size, k = 1) { const w = wide(s, ui(size, 700)) + size * 1.5; inside(() => { box(x, y, w * k, size * 1.8, size * .7); fill(HOT); C.clip(); words(s, x + size * .75, y + size * 1.25, ui(size, 700), "#fff"); }); return w; }
// a soft field that keeps moving: what the helper looks like while it thinks
function dream(x, y, w, h, b, a = 1) { inside(() => { C.beginPath(); C.rect(x, y, w, h); C.clip(); C.globalAlpha *= a; C.fillStyle = "#fbf7ff"; C.fillRect(x, y, w, h); for (const [i, c] of ["#cbbcff", "#ffc9b3", "#c6f0db"].entries()) { const cx = x + w * (.5 + .45 * Math.sin(b * .9 + i * 2.1 + x)), cy = y + h * (.5 + .45 * Math.cos(b * .7 + i * 1.7 + x)), r = Math.max(w, h) * .62, g = C.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, c); g.addColorStop(1, c + "00"); C.fillStyle = g; C.fillRect(x, y, w, h); } }); }
// ---------------------------------------------------------------- small drawings, each in a square of 100 round 0,0
const ICONS = {
  mail: (c, w = 7) => { box(-38, -27, 76, 54, 9); line(c, w); C.beginPath(); C.moveTo(-34, -20); C.lineTo(0, 7); C.lineTo(34, -20); line(c, w); },
  clock: (c, w = 7) => { C.beginPath(); C.arc(0, 0, 35, 0, TAU); line(c, w); C.beginPath(); C.moveTo(0, -20); C.lineTo(0, 2); C.lineTo(15, 11); line(c, w); },
  split: (c, w = 7) => { C.beginPath(); C.moveTo(-36, 0); C.lineTo(-8, 0); C.moveTo(-8, 0); C.quadraticCurveTo(6, 0, 10, -14); C.quadraticCurveTo(14, -26, 34, -26); C.moveTo(-8, 0); C.quadraticCurveTo(6, 0, 10, 14); C.quadraticCurveTo(14, 26, 34, 26); line(c, w); },
  check: (c, w = 9) => { C.beginPath(); C.moveTo(-28, 2); C.lineTo(-8, 22); C.lineTo(30, -20); line(c, w); },
  home: (c, w = 7) => { C.beginPath(); C.moveTo(-32, -2); C.lineTo(0, -31); C.lineTo(32, -2); C.moveTo(-23, -8); C.lineTo(-23, 30); C.lineTo(23, 30); C.lineTo(23, -8); line(c, w); },
  heart: (c, w = 7) => { C.beginPath(); C.moveTo(0, 30); C.bezierCurveTo(-60, -8, -30, -48, 0, -18); C.bezierCurveTo(30, -48, 60, -8, 0, 30); line(c, w); },
  spark: (c) => { C.beginPath(); for (let i = 0; i < 8; i++) { const r = i & 1 ? 12 : 42, a = i / 8 * TAU - TAU / 4; C.lineTo(r * Math.cos(a), r * Math.sin(a)); } C.closePath(); fill(c); },
};
const icon = (n, x, y, s, c, w) => inside(() => { C.translate(x, y); C.scale(s, s); C.lineCap = C.lineJoin = "round"; ICONS[n](c, w); });
const ART = { // in a box of 380 x 380 round 0,0; k grows from 0 to 1, b keeps it alive
  sun: (k, b) => { C.beginPath(); C.rect(-190, -190, 380, 290); C.clip(); C.beginPath(); C.arc(0, 130 - 60 * k - 6 * Math.sin(b * 1.6), 105, 0, TAU); fill("#ff6a3d"); for (let i = 0; i < 9; i++) { const a = Math.PI + (i + .5) / 9 * Math.PI, r = 128 + 6 * Math.sin(b * 3 + i); C.beginPath(); C.moveTo(r * Math.cos(a), 70 + r * Math.sin(a)); C.lineTo((r + 38 * k) * Math.cos(a), 70 + (r + 38 * k) * Math.sin(a)); C.lineCap = "round"; line("#ff6a3d", 14); } C.beginPath(); C.rect(-190, 92, 380, 8); fill("#0d2b22"); },
  eyes: (k, b) => { C.beginPath(); C.rect(-190, -190, 380, 290); C.clip(); const up = 100 - 150 * k, look = Math.sin(b * 1.57) * 17, shut = Math.abs((b % 4) - 3.6) < .12 ? .12 : 1; for (const s of [-1, 1]) { C.beginPath(); C.ellipse(s * 72, up, 62, 84 * shut, 0, 0, TAU); fill("#fff"); if (shut > .5) { C.beginPath(); C.arc(s * 72 + look, up + 12, 31, 0, TAU); fill("#1c1147"); C.beginPath(); C.arc(s * 72 + look + 10, up, 10, 0, TAU); fill("#fff"); } } C.beginPath(); C.rect(-190, 92, 380, 8); fill("#1c1147"); },
  rings: (k, b) => { C.beginPath(); C.rect(-190, -190, 380, 290); C.clip(); for (let i = 4; i >= 0; i--) { const r = (i + (b * .5) % 1) * 62 * k; C.beginPath(); C.arc(0, -40, r + 34, 0, TAU); C.globalAlpha = clamp(1 - r / 290); line("#3a2600", 12); } C.globalAlpha = 1; C.beginPath(); C.arc(0, -40, 40 + 7 * Math.abs(Math.sin(b * Math.PI)), 0, TAU); fill("#ff3d3d"); },
  dog: (k, b) => { C.beginPath(); C.rect(-190, -190, 380, 290); C.clip(); C.translate(0, 210 * (1 - k)); C.rotate(.13 * Math.sin(b * .8)); // Biscuit
    C.beginPath(); C.ellipse(0, 150, 128, 100, 0, 0, TAU); fill("#f3dfc4"); for (const s of [-1, 1]) { C.save(); C.scale(s, 1); C.rotate(-.05 * Math.sin(b * Math.PI)); C.beginPath(); C.moveTo(52, -118); C.bezierCurveTo(130, -150, 172, -40, 138, 32); C.bezierCurveTo(112, 62, 84, 10, 78, -50); C.closePath(); fill("#6b3a1e"); C.restore(); }
    C.beginPath(); C.ellipse(0, -30, 98, 104, 0, 0, TAU); fill("#f3dfc4"); C.beginPath(); C.ellipse(44, -56, 42, 50, .3, 0, TAU); fill("#c98a54"); C.beginPath(); C.ellipse(0, 20, 60, 46, 0, 0, TAU); fill("#fffaf1"); for (const s of [-1, 1]) { C.beginPath(); C.arc(s * 40, -52, 14, 0, TAU); fill("#1d0f08"); C.beginPath(); C.arc(s * 40 + 5, -57, 5, 0, TAU); fill("#fff"); C.beginPath(); C.moveTo(s * 24, -84 + 5); C.lineTo(s * 58, -80 - 10); C.lineCap = "round"; line("#6b3a1e", 8); }
    C.beginPath(); C.ellipse(0, -2, 22, 15, 0, 0, TAU); fill("#1d0f08"); C.beginPath(); C.moveTo(-24, 34); C.quadraticCurveTo(0, 20, 24, 34); line("#1d0f08", 6); C.beginPath(); C.roundRect(-70, 72, 140, 20, 10); fill("#0d2b22"); C.beginPath(); C.arc(0, 98, 14, 0, TAU); fill("#ffd34d"); },
};
const art = (n, x, y, s, k, b) => inside(() => { C.translate(x, y); C.scale(s, s); ART[n](k, b); });
// the sign: a disc with a cursor cut out of it
function sign(x, y, r, colour, hole = 1) { inside(() => { C.translate(x, y); C.scale(r / 100, r / 100); C.beginPath(); C.arc(0, 0, 100, 0, TAU); C.moveTo(-40 * hole, -40 * hole); C.lineTo(-12 * hole, 56 * hole); C.lineTo(10 * hole, 13 * hole); C.lineTo(54 * hole, -8 * hole); C.closePath(); C.fillStyle = colour; C.fill("evenodd"); }); }

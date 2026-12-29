const { width: W, height: H } = stage;
const clamp = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k;
const land = (x, p = 3) => 1 - (1 - clamp(x)) ** p, ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const spring = (x, stiff = 15, damp = 7.5) => x <= 0 ? 0 : 1 - Math.exp(-damp * x) * Math.cos(stiff * x);
const top2d = document.querySelector("#top"); top2d.width = W; top2d.height = H;
const ink = top2d.getContext("2d");
const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
// ---- A conveyor in front of the picture. Each word rides in on a parcel as it is said; at "stop" the belt stops and the rest runs into the back of it.
const BELT = 996, STOP = 8.24;
// How far the belt has run by t. It keeps up with the voice: a parcel is all the way in when its first word is heard. Then a jerk, and nothing.
let way = [];
const follow = (t) => { const f = clamp(t / 12) * (way.length - 1), i = Math.floor(f); return lerp(way[i], way[Math.min(i + 1, way.length - 1)], f - i); };
const run = (t) => t < STOP ? follow(t) : follow(STOP) + 20 * (1 - Math.exp(-(t - STOP) * 9) * Math.cos((t - STOP) * 22));
const kinds = [["#c99a62", "#b08350", "#e0b57c"], ["#d8b27e", "#bf9864", "#ecca98"], ["#b98650", "#9d6f3e", "#d3a269"], ["#e9e2d2", "#cfc6b2", "#f7f2e6"]];
const lines = [
  ["Look,|0", "I|.70 got|.76 a|.92", "lot|1.04", "of|1.16", "MAIL,|1.34"],
  ["and|2.04 this|2.22", "CONVEYOR|2.38", "is|2.82 going|2.90", "to|2.96 be|3.08", "RUNNING|3.12", "steady|3.30", "for|3.60 the|3.82", "rest|3.92 of|4.08", "the|4.22", "TOUR.|4.36"],
  ["Well,|5.70", "I|5.88 hope|5.98", "it|6.08", "keeps|6.22 on|6.38", "RUNNING,|6.64", "because|7.22", "it|7.68 just|7.82", "may|7.98", "STOP|8.24"],
];
const parcels = [], thrown = [
  { words: [{ text: "on", at: 8.62 }], wide: 118, high: 112, size: 62, first: 8.62, kind: 1, dx: -96, y0: BELT - 112, rest: -.06, k: 1 },
  { words: [{ text: "YOU.", at: 8.88 }], big: true, wide: 268, high: 158, size: 88, first: 8.88, kind: 3, dx: 24, y0: BELT - 178, rest: .05, k: 2 },
];
function build() {
  const m = new OffscreenCanvas(8, 8).getContext("2d");
  let tail = -1e9, k = 0;
  for (const line of lines) for (const raw of line) {
    const words = raw.split(" ").map((w) => { const [text, at] = w.split("|"); return { text, at: +at }; }), big = /[A-Z]{3}/.test(raw), size = big ? 88 : 62;
    m.font = `${size}px Stencil`; const wide = m.measureText(words.map((w) => w.text).join(" ")).width + (big ? 72 : 48), high = big ? 158 : 108 + (k * 37) % 26;
    parcels.push({ words, big, size, wide, high, place: 0, first: words[0].at, kind: big ? 3 : (k * 5) % 3, tape: k % 2, lean: ((k * 29) % 7 - 3) * .0025, k }); k++;
  }
}
// Laid out on the belt in the order they are said, then the belt is timed to them, and its speed evened out.
function places() {
  let edge = 0; for (const p of parcels) { p.place = edge; edge += p.wide + 10; }
  const knots = [[-1, parcels[0].place + parcels[0].wide - 2000], ...parcels.filter((p) => !p.thrown).map((p) => [p.first + .04, p.place + p.wide - 1650])], raw = [];
  for (let i = 0; i <= 1200; i++) { const t = i / 100, k = Math.max(0, knots.findIndex((q) => q[0] > t) - 1), b = knots.findIndex((q) => q[0] > t) < 0 ? null : knots[k + 1], a = knots[k]; raw.push(b ? lerp(a[1], b[1], clamp((t - a[0]) / (b[0] - a[0]))) : knots.at(-1)[1] + 500 * (t - knots.at(-1)[0])); }
  way = raw.map((_, i) => { let s = 0, n = 0; for (let j = -34; j <= 34; j++) { const q = raw[Math.min(1200, Math.max(0, i + j))], w = 35 - Math.abs(j); s += (i + j < 0 ? raw[0] + 500 * (i + j) / 100 : q) * w; n += w; } return s / n; });
}
function parcel(p, x, y, t) {
  const [face, side, lid] = kinds[p.kind], w = p.wide, h = p.high;
  ink.save(); ink.translate(x + w / 2, y); ink.rotate(p.turn ?? p.lean); ink.translate(-w / 2, 0);
  ink.fillStyle = "rgb(0 0 0 / .45)"; ink.beginPath(); ink.ellipse(w / 2 + 10, 4, w / 2 + 14, 13, 0, 0, 7); ink.fill();
  ink.fillStyle = lid; ink.beginPath(); ink.moveTo(0, -h); ink.lineTo(26, -h - 24); ink.lineTo(w + 26, -h - 24); ink.lineTo(w, -h); ink.fill();
  ink.fillStyle = side; ink.beginPath(); ink.moveTo(w, -h); ink.lineTo(w + 26, -h - 24); ink.lineTo(w + 26, -20); ink.lineTo(w, 0); ink.fill();
  const g = ink.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, face); g.addColorStop(1, side); ink.fillStyle = g; ink.fillRect(0, -h, w, h);
  if (p.kind !== 3) { ink.fillStyle = "rgb(90 55 20 / .13)"; for (let i = 7; i < w; i += 13) ink.fillRect(i, -h, 2, h); }
  if (p.tape && !p.big) { ink.fillStyle = "rgb(245 225 180 / .55)"; ink.fillRect(w / 2 - 22, -h, 44, 26); ink.beginPath(); ink.moveTo(w / 2 - 22, -h); ink.lineTo(w / 2 + 4, -h - 24); ink.lineTo(w / 2 + 48, -h - 24); ink.lineTo(w / 2 + 22, -h); ink.fill(); }
  if (p.big) { ink.save(); ink.beginPath(); ink.rect(0, -h, w, h); ink.clip(); for (const yy of [-h, -20]) for (let i = -30; i < w + 30; i += 56) { ink.fillStyle = (i / 56 + 30) % 1 > 2 ? "" : Math.round((i + 30) / 56) % 2 ? "#d8402a" : "#2f6fb0"; ink.beginPath(); ink.moveTo(i, yy + 20); ink.lineTo(i + 14, yy); ink.lineTo(i + 42, yy); ink.lineTo(i + 28, yy + 20); ink.fill(); } ink.restore(); }
  ink.strokeStyle = "rgb(255 255 255 / .25)"; ink.lineWidth = 2; ink.strokeRect(1, -h + 1, w - 2, h - 2);
  ink.font = `${p.size}px Stencil`; ink.textBaseline = "alphabetic"; ink.fillStyle = p.big ? (p.words[0].text === "STOP" ? "#c8261a" : "#1c2a38") : "#3a2411";
  let tx = p.big ? 36 : 24; const ty = -h / 2 + p.size * .34;
  for (const word of p.words) { ink.fillText(word.text, tx, ty); tx += ink.measureText(word.text + " ").width; }
  ink.restore();
}
function belt(t) {
  const moved = run(t); let g = ink.createLinearGradient(0, BELT - 40, 0, H);
  g.addColorStop(0, "#39474b"); g.addColorStop(.32, "#1d272a"); g.addColorStop(.36, "#7f9296"); g.addColorStop(.42, "#cfdadb"); g.addColorStop(.5, "#6d8085"); g.addColorStop(1, "#33454a"); ink.fillStyle = g; ink.fillRect(0, BELT - 26, W, H - BELT + 26);
  // The slats of the belt, seen from a little above.
  for (let i = -((moved) % 74); i < W + 74; i += 74) { ink.fillStyle = "rgb(0 0 0 / .4)"; ink.beginPath(); ink.moveTo(i, BELT + 20); ink.lineTo(i + 26, BELT - 26); ink.lineTo(i + 31, BELT - 26); ink.lineTo(i + 6, BELT + 20); ink.fill(); }
  ink.fillStyle = "rgb(255 255 255 / .12)"; ink.fillRect(0, BELT - 26, W, 3);
  for (let i = 60; i < W; i += 190) { const a = -moved / 25; ink.save(); ink.translate(i, 1058); ink.fillStyle = "#1a2528"; ink.beginPath(); ink.arc(0, 0, 21, 0, 7); ink.fill(); ink.fillStyle = "#9db0b4"; ink.beginPath(); ink.arc(0, 0, 14, 0, 7); ink.fill(); ink.rotate(a); ink.fillStyle = "#33454a"; ink.fillRect(-12, -3, 24, 6); ink.fillRect(-3, -12, 6, 24); ink.restore(); }
}
// The two steel housings: they cover where the 4:3 picture ends, and the parcels come and go through rubber strips.
function housing(t, right) {
  ink.save(); if (right) { ink.translate(W, 0); ink.scale(-1, 1); }
  const w = 252; ink.shadowColor = "rgb(0 0 0 / .6)"; ink.shadowBlur = 40; ink.shadowOffsetX = right ? -12 : 12;
  let g = ink.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "#1c454c"); g.addColorStop(.75, "#2f6b73"); g.addColorStop(.93, "#4b8d95"); g.addColorStop(1, "#224f56"); ink.fillStyle = g; ink.fillRect(-60, -60, w + 60, 820); ink.shadowColor = "transparent";
  ink.fillStyle = "#07100f"; ink.fillRect(0, 760, w - 14, 214);
  ink.fillStyle = "rgb(0 0 0 / .25)"; ink.fillRect(w - 14, 0, 3, 760); ink.fillRect(0, 120, w - 14, 4); ink.fillRect(0, 670, w - 14, 4);
  for (const y of [26, 96, 150, 645, 700]) for (const x of [26, w - 44]) { ink.fillStyle = "#17383d"; ink.beginPath(); ink.arc(x + 2, y + 2, 9, 0, 7); ink.fill(); ink.fillStyle = "#7fb3b8"; ink.beginPath(); ink.arc(x, y, 8, 0, 7); ink.fill(); }
  ink.save(); ink.beginPath(); ink.rect(-10, 724, w + 10, 36); ink.clip(); ink.fillStyle = "#efb61f"; ink.fillRect(-10, 724, w + 10, 36); ink.fillStyle = "#17191a"; for (let i = -40; i < w + 40; i += 62) { ink.beginPath(); ink.moveTo(i, 760); ink.lineTo(i + 34, 724); ink.lineTo(i + 65, 724); ink.lineTo(i + 31, 760); ink.fill(); } ink.restore();
  ink.restore();
}
function strips(t, right) {
  ink.save(); if (right) { ink.translate(W, 0); ink.scale(-1, 1); }
  for (let i = 0; i < 6; i++) {
    const x = 6 + i * 40, near = parcels.some((p) => { const px = p.x, a = right ? W - px - p.wide : px; return px !== undefined && a < x + 30 && a + p.wide > x - 6; });
    const push = near ? -34 - 8 * Math.sin(t * 17 + i) : 3 * Math.sin(t * 3 + i * 2); ink.fillStyle = i % 2 ? "#141c1e" : "#1d282b"; ink.beginPath(); ink.moveTo(x, 758); ink.lineTo(x + 42, 758); ink.quadraticCurveTo(x + 42, 868, x + 42 + push, near ? 905 : 975); ink.lineTo(x + push, near ? 905 : 975); ink.quadraticCurveTo(x, 868, x, 758); ink.fill();
    ink.fillStyle = "rgb(160 200 205 / .1)"; ink.fillRect(x + 4, 760, 3, 110);
  }
  ink.restore();
}
function sign(t) {
  // On the left a plate with the state of the line, on the right two lamps.
  const stopped = t >= STOP, blink = !stopped || Math.sin((t - STOP) * 9) > -.35;
  ink.save(); ink.textAlign = "center"; ink.font = "700 40px Barlow"; ink.fillStyle = "#e8e1c8"; ink.beginPath(); ink.roundRect(34, 236, 172, 268, 8); ink.fill(); ink.strokeStyle = "#17383d"; ink.lineWidth = 4; ink.stroke();
  ink.fillStyle = "#17383d"; ink.fillText("LINE", 120, 290); ink.font = "150px Stencil"; ink.fillText("4", 120, 430); ink.restore();
  for (const [y, on, c, d] of [[300, !stopped, "#5cf08a", "#16502d"], [430, stopped && blink, "#ff4a33", "#5c1a12"]]) {
    ink.save(); ink.fillStyle = "#12292d"; ink.beginPath(); ink.arc(1800, y, 54, 0, 7); ink.fill(); const g = ink.createRadialGradient(1788, y - 14, 3, 1800, y, 42); g.addColorStop(0, on ? "#fff" : "#7d8f8b"); g.addColorStop(.35, on ? c : d); g.addColorStop(1, on ? c : "#0d1d1c"); if (on) { ink.shadowColor = c; ink.shadowBlur = 60; } ink.fillStyle = g; ink.beginPath(); ink.arc(1800, y, 42, 0, 7); ink.fill(); ink.restore();
  }
}
let ready;
stage.draw(async (t) => {
  if (!ready) { await Promise.all([document.fonts.load("80px Stencil"), document.fonts.load("700 40px Barlow")]); build(); places(); ready = 1; }
  ink.clearRect(0, 0, W, H); const moved = run(t);
  let g = ink.createLinearGradient(0, 640, 0, 990); g.addColorStop(0, "rgb(4 16 18 / 0)"); g.addColorStop(1, "rgb(4 16 18 / .72)"); ink.fillStyle = g; ink.fillRect(240, 640, 1440, 360);
  housing(t, false); housing(t, true); sign(t); belt(t);
  parcels.forEach((p) => { p.x = p.place - moved; p.turn = p.lean; const jolt = t - STOP; let dy = Math.abs(Math.sin(t * 19 + p.k * 2)) * 2.5 * (t < STOP);
    if (jolt > 0) { const u = clamp(jolt / .3); p.x -= 46 * land(u) * (1 + p.k % 3 * .22); p.turn += -.09 * Math.sin(Math.min(jolt * 9, Math.PI)) * Math.exp(-jolt * 2) * (1 + p.k % 2); dy = 26 * Math.max(0, Math.sin(Math.min(jolt * 8, Math.PI))) * (p.k % 3 ? 1 : .4); }
    p.y = BELT + 6 - dy; });
  stage.says("Look, I got a lot of mail", () => { for (const p of parcels) if (p.x < W + 20 && p.x + p.wide > -40) parcel(p, p.x, p.y, t); });
  strips(t, false); strips(t, true);
  // What had no room on the belt any more is thrown on top.
  thrown.forEach((p) => { const u = (t - p.first + .12) / .3; if (u <= 0) return; const k = Math.min(1, u), stop = parcels.find((q) => q.words.at(-1).text === "STOP");
    p.turn = p.rest + (1 - k) * .8 + (u > 1 ? Math.exp(-(u - 1) * 2) * Math.sin((u - 1) * 7) * .05 : 0);
    stage.says(p.words.map((w) => w.text).join(" "), () => parcel(p, lerp(1900, stop.x + p.dx, k), lerp(900, p.y0, k) - 260 * 4 * k * (1 - k) * .6, t)); });
});

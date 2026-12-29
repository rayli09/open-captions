// ---------------------------------------------------------------- tools
const BEAT = 60 / 132, at = (n) => n * BEAT; // every cut is on a beat of the music
const CUT = { wall: at(9), near: [10, 11, 12, 13, 14, 15].map(at), front: at(16.5), through: at(17.6), dark: at(19), whip: at(27.4), road: at(28), name: at(33), end: at(40) };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ease = (p) => (p = clamp(p), p * p * (3 - 2 * p)), out = (p) => 1 - (1 - clamp(p)) ** 3;
const hash = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");
const film = Object.assign(document.getElementById("film"), { width: SW, height: SH }), c = film.getContext("2d"), light = sheet(SW / 2, SH / 2), small = sheet(SW / 8, SH / 8), CX = SW / 2, CY = SH / 2, logo = new Image(), mask = sheet(1600, 200);
if (LOGO) logo.src = `assets/${LOGO}`;
const ready = Promise.all([LOGO && logo.decode(), ...["500 40px Sign", "700 40px Sign", "900 40px Sign"].map((f) => document.fonts.load(f))]), rgb = (k, a = 1) => `rgba(${k.map(Math.round).join()},${a})`;
const blendk = (a, b, p) => a.map((v, i) => mix(v, b[i], clamp(p)));

// Everything that shines is drawn once on a small dark sheet, `light`, and laid over the picture three times:
// sharp, blurred, and very blurred. That is the whole glow.
function shine(draw, { near = .9, far = 1, a = 1 } = {}) {
  light.globalCompositeOperation = "source-over"; light.setTransform(1, 0, 0, 1, 0, 0); light.fillStyle = "#000"; light.fillRect(0, 0, SW / 2, SH / 2); light.setTransform(.5, 0, 0, .5, 0, 0); light.globalCompositeOperation = "lighter"; draw(light); draw(c, true);
  small.globalCompositeOperation = "copy"; small.filter = "blur(1.6px)"; small.drawImage(light.canvas, 0, 0, SW / 8, SH / 8); small.filter = "none";
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "lighter"; c.imageSmoothingQuality = "high"; c.globalAlpha = near * a; c.drawImage(small.canvas, 0, 0, SW, SH);
  small.filter = "blur(9px)"; small.drawImage(small.canvas, 0, 0); small.filter = "none"; c.globalAlpha = far * a; c.drawImage(small.canvas, 0, 0, SW, SH); c.restore();
}
function say(words, y, size, color, { a = 1, weight = 700, wide = .02, x = CX, on = c, shade = 0 } = {}) { if (a <= 0) return; on.save(); if (shade) { on.shadowColor = "rgba(40,10,70,.75)"; on.shadowBlur = shade; } on.font = `${weight} ${size}px Sign`; on.letterSpacing = `${size * wide}px`; on.textAlign = "center"; on.textBaseline = "alphabetic"; on.globalAlpha *= clamp(a); on.fillStyle = color; on.fillText(words, x + size * wide / 2, y); on.restore(); }

const fit = (words, size, weight, wide, most) => { c.font = `${weight} ${size}px Sign`; c.letterSpacing = `${size * wide}px`; return Math.min(size, size * most / c.measureText(words).width); };
// Words that are too long for a line go on a second one, cut where both are about as long as each other.
const halves = (words) => { const w = words.split(" "), k = w.map((_, i) => i).slice(1).sort((a, b) => Math.abs(w.slice(0, a).join(" ").length * 2 - words.length) - Math.abs(w.slice(0, b).join(" ").length * 2 - words.length))[0]; return k ? [w.slice(0, k).join(" "), w.slice(k).join(" ")] : [words]; };

// ---------------------------------------------------------------- the road
const LANES = 11;
function lane(i, y, open = 1) { const u = (i / (LANES - 1) - .5) * 2, q = clamp((y - pick(380, 760)) / pick(700, 1160)), flare = q ** 2.1; return CX + u * (mix(235, 260, y / SH) + pick(900, 560) * flare * open); }
function road(t, { a = 1, dawn = 0, speed = 1, open = 1, sparks = 1, glow = 1 } = {}) {
  if (dawn > 0) { const g = c.createLinearGradient(0, 0, 0, SH); LOOK.sky.forEach((k, i) => g.addColorStop([0, .55, .88, 1][i], k)); c.save(); c.globalAlpha = dawn * a; c.fillStyle = g; c.fillRect(0, 0, SW, SH); c.restore(); }
  c.save(); c.globalCompositeOperation = "lighter";
  for (let i = 0; i < 7 && !dawn; i++) { const x = CX + (hash(i + 3) - .4) * pick(1500, 900) + 60 * Math.sin(t * .5 + i), y = pick(560, 760) + hash(i + 30) * pick(420, 1000) + 30 * Math.sin(t * .7 + i * 2), r = 260 + 260 * hash(i + 50), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, LOOK.fog); g.addColorStop(1, "#000"); c.globalAlpha = .55 * a; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } c.restore();
  shine((g) => { g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round"; const seen = a * glow;
    for (let i = 0; i < LANES; i++) { const k = LOOK.road(i), w = 5 + 5 * hash(i + 9); g.strokeStyle = k; g.lineWidth = w; g.globalAlpha = (.42 + .3 * hash(i + 70)) * seen; g.beginPath(); for (let y = -20; y <= SH + 20; y += 20) g[y < 0 ? "moveTo" : "lineTo"](lane(i, y, open), y); g.stroke();
      for (let j = 0; j < 3; j++) { const run = ((t * speed * (.35 + .25 * hash(i * 5 + j)) + hash(i * 9 + j)) % 1) * (SH + 420) - 100, head = i > 5 ? SH + 320 - run : run, long = 170 + 200 * hash(i + j * 40); g.lineWidth = w * 1.9; g.globalAlpha = .95 * seen; g.beginPath(); for (let n = 0; n <= 10; n++) { const y = head - long * (1 - n / 10); g[n ? "lineTo" : "moveTo"](lane(i, y, open), y); } g.stroke(); } }
    if (sparks) for (let i = 0; i < 260; i++) { const p = (hash(i + 400) + t * (.12 + .2 * hash(i + 800)) * speed) % 1, side = hash(i + 1200), u = side < .5 ? -1.12 - .12 * hash(i) : side < .7 ? 1.1 + .12 * hash(i) : (hash(i + 5) - .5) * 2.2, y = p * (SH + 40), x = CX + (lane(LANES - 1, y, open) - CX) * u; g.globalAlpha = .8 * seen * Math.sin(p * Math.PI) * hash(i + 77); g.fillStyle = LOOK.road(i); g.beginPath(); g.arc(x, y, 1.5 + 3 * hash(i + 33), 0, 7); g.fill(); }
    g.restore(); }, { near: .85, far: .8 });
}
// The number: what stays is still, and what changes rolls through like a counter.
function counter(t, a) {
  const p = clamp((t - at(1)) / at(7)), n = (CLOCK.length - 1) * (1 - (1 - p) ** 2.3), i = Math.floor(n), f = n - i, now = CLOCK[i], next = CLOCK[Math.min(i + 1, CLOCK.length - 1)], size = 236, v = Math.max(0, ((1 - p) ** 1.3) * 8);
  c.save(); c.font = `800 ${size}px Sign`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"; c.globalAlpha = a; const w = 142, x0 = CX - w * (now.length - 1) / 2, MID = pick(500, 940); let x = x0; const roll = ease(clamp((f - .15) / .7));
  [...now].forEach((ch, j) => { const wide = ch === ":" ? 78 : w; if (j) x += (wide + (now[j - 1] === ":" ? 78 : w)) / 2 - (j ? 0 : 0); const cx = x - (now.includes(":") ? -32 : 0); if (ch === next[j] || p >= 1) return void c.fillText(ch, cx, MID);
    c.save(); c.beginPath(); c.rect(cx - 80, MID - 130, 160, 260); c.clip(); const blur = Math.ceil(v); for (let k = 0; k <= blur; k++) { c.globalAlpha = a / (blur + 1); const d = (k / (blur + 1) - .5) * 26 * (blur > 0); c.fillText(ch, cx, MID + 230 * roll + d); c.fillText(next[j], cx, MID - 230 * (1 - roll) + d); } c.restore(); }); c.restore();
}

const CARD = 1.5;
function card(x, y, w, h, a, title, note, done) {
  if (a <= 0) return; c.save(); c.globalAlpha = clamp(a); if (TALL) { c.translate(x, y); c.scale(CARD, CARD); x = y = 0; } c.fillStyle = LOOK.card; c.strokeStyle = "rgba(255,255,255,.16)"; c.lineWidth = 2; c.beginPath(); c.roundRect(x, y, w, h, 24); c.fill(); c.stroke(); c.textAlign = "left"; c.fillStyle = "#fff"; c.font = `600 ${fit(title, 38, 600, 0, w - 50)}px Sign`; c.letterSpacing = "0px"; c.fillText(title, x + 30, y + (note ? 55 : h / 2 + 13));
  if (note && done > 0) { c.globalAlpha *= clamp(done); c.strokeStyle = LOOK.strong; c.lineWidth = 6; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(x + 32, y + 92); c.lineTo(x + 41, y + 101); c.lineTo(x + 58, y + 81); c.stroke(); c.fillStyle = LOOK.strong; c.font = `600 ${fit(note, 30, 600, 0, w - 94)}px Sign`; c.fillText(note, x + 74, y + 102); } c.restore();
}
// The post of one night: a question comes in, and a moment later it is dealt with.
function mail(t, a) { MAIL.forEach(([beat, side, ask, did], i) => { const s = t - at(beat); if (s < 0) return; const row = Math.floor(i / 2), p = out(s / .25), w = 500; if (TALL) return card(165 + 60 * side * (1 - p), (side < 0 ? 110 : 1180) + row * 214, w, 126, a * p, ask, did, (s - BEAT) / .12); card(side < 0 ? 100 - 60 * (1 - p) : 1320 + 60 * (1 - p), 70 + row * 150, w, 126, a * p, ask, did, (s - BEAT) / .12); }); }

// ---------------------------------------------------------------- the wall of light
// The word is written on a flat sheet, and each row of light goes on where a letter is.
let rows; const ROWS = pick(8, 13);
function read() { if (rows) return; mask.fillStyle = "#000"; mask.fillRect(0, 0, 1600, 200); mask.font = "900 236px Sign"; const w = mask.measureText(WORD).width; mask.save(); mask.translate(800, 187); mask.scale(1540 / w, 1.02); mask.textAlign = "center"; mask.fillStyle = "#fff"; mask.fillText(WORD, 0, 0); mask.restore();
  const d = mask.getImageData(0, 0, 1600, 200).data; rows = Array.from({ length: ROWS }, (_, r) => { const y = Math.round(20 + 165 * r / (ROWS - 1)), runs = []; let from = -1; for (let x = 0; x <= 1600; x++) { const on = x < 1600 && d[(y * 1600 + x) * 4] > 128; if (on && from < 0) from = x; if (!on && from >= 0) { if (x - from > 6) runs.push([from / 800 - 1, x / 800 - 1]); from = -1; } } return runs; }); }
// zoom, a point of the word to look at, and how strongly the wall bends towards us at both sides.
function wall(t, { zoom = 1, at = 0, bend = 1, lit = 1, slide = 0, a = 1, burst = 0 }) {
  read(); const place = (u, v) => { const x = (u - at) * LONG * zoom, k = 1 + pick(1, .35) * bend * (Math.abs(x) / CX) ** 1.7; return [CX + x, CY + v * pick(150, 250) * zoom * k]; };
  const tint = (x) => blendk(LOOK.left, LOOK.right, x / SW), LONG = pick(700, 460), OFF = SW + 60;
  const line = (g, u1, u2, v, w, bright) => { const [xa] = place(u1, v), [xb] = place(u2, v); if (xb < -60 || xa > OFF) return; const n = Math.max(2, Math.ceil((Math.min(xb, OFF) - Math.max(xa, -60)) / 60)); g.lineWidth = w; const k = tint((clamp(xa, 0, SW) + clamp(xb, 0, SW)) / 2); g.strokeStyle = rgb(blendk(k, [255, 255, 255], bright)); g.beginPath(); for (let i = 0; i <= n; i++) { const x = mix(Math.max(xa, -60), Math.min(xb, OFF), i / n), u = (x - CX) / (LONG * zoom) + at; g[i ? "lineTo" : "moveTo"](...place(u, v)); } g.stroke(); };
  shine((g, sharp) => { g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "butt"; const span = 1.5 / Math.min(1, zoom) + .6, base = (sharp ? .95 : .9) * a * pick(1, 1 - .9 * burst), w = clamp(pick(9, 11) * zoom ** .85, 6, 30);
    rows.forEach((runs, r) => { const v = (r / (ROWS - 1) - .5) * 1.5; runs.forEach(([p, q], i) => { const on = lit >= 1 ? 1 : clamp((lit * 1.6 - hash(r * 31 + i * 7) * .6) * 2); if (on <= 0) return; g.globalAlpha = base * on; line(g, p + slide * (hash(r + 3) - .5), q + slide * (hash(r + 3) - .5), v, w, .06); }); });
    for (let i = 0; i < pick(10, 16); i++) { const top = i % 2 ? 1 : -1, v = top * (.98 + .17 * Math.floor(i / 2)), j = i * 13; for (let n = 0; n < 5; n++) { const speed = .5 + 1.1 * hash(j + n), u = ((hash(j + n * 3) + t * speed * .5) % 1) * (2 * span + 1) - span - .5 + at, long = .3 + .9 * hash(j + n * 7), hot = hash(j + n * 11) > .55; g.globalAlpha = base * (hot ? 1 : .5) * Math.min(1, lit * 1.5); line(g, u, u + long, v, w * (hot ? 1.6 : .7), hot ? .22 : 0); } }
    for (let r = 0; r < ROWS; r++) { const v = (r / (ROWS - 1) - .5) * 1.5; for (const s of [-1, 1]) for (let n = 0; n < 2; n++) { const u = s * (1.12 + ((hash(r * 5 + n + s) + t * .9) % 1) * 1.1), long = .2 + .4 * hash(r + n * 9); g.globalAlpha = base * .9; line(g, Math.min(u, u + s * long), Math.max(u, u + s * long), v, w, .08); } }
    if (burst > 0) for (let i = 0; i < 26; i++) { const q = hash(i + 91) * 6.283, r1 = 60 + 200 * hash(i + 7), r2 = r1 + 1700 * burst; g.globalAlpha = a * burst; g.strokeStyle = rgb(blendk(tint(CX + pick(900, 510) * Math.cos(q)), [255, 255, 255], .12)); g.lineWidth = 6 + 44 * burst * hash(i + 17); g.beginPath(); g.moveTo(CX + r1 * pick(1, .7) * Math.cos(q), CY + r1 * pick(.6, 1) * Math.sin(q)); g.lineTo(CX + r2 * pick(1, .7) * Math.cos(q), CY + r2 * pick(.6, 1) * Math.sin(q)); g.stroke(); }
    g.restore(); }, { near: 1, far: 1.7 });
}
const NEAR = [{ zoom: 3.4, at: -.78, bend: .5 }, { zoom: 3.6, at: -.3, bend: .55 }, { zoom: 1.25, at: -.12, bend: .75 }, { zoom: 2.6, at: .45, bend: 1.2 }, { zoom: 1.3, at: .15, bend: .75 }, { zoom: 3.3, at: .72, bend: .6 }];

function draw(t) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.fillStyle = "#000"; c.fillRect(0, 0, SW, SH);
  if (t < CUT.near[0]) { const go = ease((t - CUT.wall) / BEAT); if (go < 1) road(t, { a: 1 - go, speed: 1.6 }); if (go > 0) wall(t, { ...NEAR[0], a: go * .7, lit: go * .6 }); mail(t, 1 - go); counter(t, out(t / .4) * (1 - go)); return; }
  if (t < CUT.front) { let i = CUT.near.findLastIndex((at) => t >= at); const s = t - CUT.near[i], n = NEAR[i]; return wall(t, { ...n, at: n.at + s * .16 * (i % 2 ? -1 : 1), zoom: n.zoom * (1 + .06 * s), lit: .55 + s * 1.6 }); }
  if (t < CUT.dark) { const p = clamp((t - CUT.through) / .55), z = Math.exp(3.1 * p ** 1.6); wall(t, { zoom: 1.02 * z, bend: .62, at: 0, a: 1 - ease((t - CUT.dark + .12) / .12), burst: ease((t - CUT.through + .1) / .4) }); const veil = .16 * Math.sin(Math.PI * clamp((t - CUT.through - .1) / .6)); c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = veil; c.fillStyle = rgb(blendk(LOOK.left, LOOK.right, .5)); c.fillRect(0, 0, SW, SH); c.restore(); return; }
  const s = t - CUT.dark;
  if (t < CUT.road) { const LOW = Math.min(...LINES.slice(0, 2).map((w) => fit(w, 72, 600, .02, pick(1700, 960)))), ROW = pick(20, 14); const go = ease((t - CUT.whip) / .25), y = -pick(900, 1600) * go; const g = c.createRadialGradient(SW - 220, SH - 280, 0, SW - 220, SH - 280, 900); g.addColorStop(0, LOOK.fog); g.addColorStop(1, "#000"); c.globalAlpha = .22 * ease(s); c.fillStyle = g; c.fillRect(0, 0, SW, SH); c.globalAlpha = 1;
    for (let k = 0; k < (go > 0 ? 6 : 1); k++) { c.save(); c.translate(0, y - k * 22); c.globalAlpha = go > 0 ? .3 : 1; say(LINES[0], pick(400, 620), LOW, "#fff", { a: (t - at(20)) / .1, weight: 600 }); say(LINES[1], pick(494, 720), LOW, "#fff", { a: (t - at(21)) / .1, weight: 600 });
      const up = out((t - at(22)) / .25); c.beginPath(); c.rect(0, pick(530, 760), SW, pick(210, 460)); c.clip(); const most = pick(1760, 960), parts = TALL ? halves(LINES[2]) : [LINES[2]]; parts.forEach((w, i) => { const z = fit(w, pick(168, 260), 900, -.02, most); say(w, pick(680, 960 + i * 200) - pick(190, 460) * (1 - up), z, LOOK.strong, { a: t > at(22) ? 1 : 0, weight: 900, wide: -.02 }); }); c.restore(); }
    if (t > at(23) && go < 1) { const n = Math.min(60, Math.floor((t - at(23)) * 40)); c.save(); c.translate(0, y); for (let i = 0; i < n; i++) { const x = pick(360, 117) + (i % ROW) * 63, yy = pick(790, 1290) + Math.floor(i / ROW) * pick(44, 60); c.strokeStyle = LOOK.strong; c.globalAlpha = .9; c.lineWidth = 6; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + 9, yy + 9); c.lineTo(x + 27, yy - 12); c.stroke(); } c.restore(); }
    if (go > 0) { c.save(); c.translate(0, SH * (1 - go)); road(t, { a: go, sparks: 0, open: .8, dawn: 1, glow: .34 }); c.restore(); } return; }
  const a = 1 - ease((t - CUT.end + .5) / .5), turn = ease((t - CUT.name) / .2); road(t, { a, sparks: 0, open: .8, speed: .7, dawn: 1, glow: .34 });
  if (turn < 1) { c.save(); c.translate(0, -60 * turn); say(LEFT[0], pick(330, 560), fit(LEFT[0], 150, 900, -.02, pick(1700, 940)), "#fff", { a: (1 - turn) * a * out((t - CUT.road) / .15), weight: 900, wide: -.02, shade: 30 }); say(LEFT[1], pick(430, 680), fit(LEFT[1], 72, 600, 0, pick(1700, 940)), "#fff", { a: (1 - turn) * a * out((t - at(29)) / .1), weight: 600, wide: 0, shade: 30 }); OPEN.forEach((what, i) => { const p = out((t - at(30 + i)) / .2); card(pick(690, 135), pick(510 + i * 122, 800 + i * 180) + 50 * (1 - p), 540, 104, p * (1 - turn), what); }); c.restore(); }
  if (turn > 0) { const g = 1 + .012 * (t - CUT.name); c.save(); c.translate(CX, CY); c.scale(g, g); c.translate(-CX, -CY); const base = pick(545, 940) + 40 * (1 - turn);
    if (LOGO) { const z = Math.min(pick(1100, 860) / logo.width, pick(230, 280) / logo.height); c.globalAlpha = clamp(a * turn); c.drawImage(logo, CX - logo.width * z / 2, base + 20 - logo.height * z, logo.width * z, logo.height * z); c.globalAlpha = 1; } else say(NAME, base, fit(NAME, 270, 900, -.03, pick(1700, 960)), "#fff", { a: a * turn, weight: 900, wide: -.03, shade: 30 });
    const under = TALL ? halves(TAGLINE) : [TAGLINE], z = Math.min(...under.map((w) => fit(w, pick(64, 72), 600, 0, pick(1700, 940)))); under.forEach((w, i) => say(w, pick(660, 1070) + i * 90, z, "#fff", { a: a * out((t - at(35)) / .12), weight: 600, wide: 0, shade: 30 })); c.restore(); }
}
stage.draw(async (t) => { await ready; draw(t + 1e-4); });

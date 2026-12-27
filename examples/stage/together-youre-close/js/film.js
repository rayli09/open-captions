// ---------------------------------------------------------------- when everything happens, in seconds

const T = { pile: 2.7, avg: 5.2, ever: 5.75, bike: 7.6, bpile: 10.1, bavg: 11.9, bever: 12.35, ride: 13.1, jar: 14.1, rain: 15.9, javg: 17.4, count: 18.3, app: 19.7, gather: 21.9, live: 23.5, name: 24.9, coda: 27.7, answer: 29.3, end: 31 };
const PAPER = { circle: "#f6f1e7", bike: "#dbe8ee", jar: "#fadfd8", app: "#d6e6d6", name: "#f6f1e7", coda: "#f8e6ae" };
const SLIDE = .55;

const desk = document.getElementById("desk").getContext("2d");
const sheet = () => Object.assign(document.createElement("canvas"), { width: W, height: H }).getContext("2d");
const ink = sheet(), pages = [sheet(), sheet()];

// Paper has teeth: a few grains everywhere that take no ink, and fibres one can almost feel.
const teeth = (() => { const c = Object.assign(document.createElement("canvas"), { width: 512, height: 512 }), g = c.getContext("2d"), d = g.createImageData(512, 512), r = chance(3); const rough = new Float32Array(512 * 512).map(() => r()); for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const at = (a, b) => rough[(y + b & 511) * 512 + (x + a & 511)], v = (at(0, 0) * 2 + at(1, 0) + at(0, 1) + at(1, 1)) / 5; d.data[(y * 512 + x) * 4 + 3] = clamp((v - .56) * 3.2) * 130; } g.putImageData(d, 0, 0); return c; })();
const fibre = (() => { const c = Object.assign(document.createElement("canvas"), { width: W, height: H }), g = c.getContext("2d"), r = chance(4); g.fillStyle = g.createPattern(teeth, "repeat"); g.globalAlpha = .07; g.fillRect(0, 0, W, H); g.globalAlpha = .05; g.lineWidth = 1; for (let i = 0; i < 900; i++) { const x = r() * W, y = r() * H, a = r() * TAU, l = 8 + r() * 26; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .7) * l * 1.6, y + Math.sin(a + .7) * l * 1.6); g.stroke(); } return c; })();

// ---------------------------------------------------------------- marks

const say = (g, words, x, y, size, { weight = 700, ink = INK, align = "left", font = "Say", tight = -.035, alpha = 1 } = {}) => { g.save(); g.globalAlpha *= alpha; g.font = `${weight} ${size}px ${font}`; g.letterSpacing = `${size * tight}px`; g.textAlign = align; g.fillStyle = ink; g.fillText(words, x, y); g.restore(); };
const wide = (g, words, size, weight = 700, font = "Say", tight = -.035) => { g.save(); g.font = `${weight} ${size}px ${font}`; g.letterSpacing = `${size * tight}px`; const w = g.measureText(words).width; g.restore(); return w; };
const card = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

// Lines of a sentence that come up word by word and go together.
function speak(g, t, from, till, lines, x, y, size = 132) {
  if (t < from || t > till + .3) return; const away = soft((t - till) / .28); let n = 0; g.save(); g.globalAlpha = 1 - away; g.translate(0, -26 * away);
  lines.forEach((words, row) => { let at = x; for (const word of words.split(" ")) { const s = t - from - n++ * .075, q = spring(s * 1.5, 7, 7); if (s > 0) say(g, word, at, y + row * size * .98 + (1 - q) * 46, size, { alpha: clamp(s * 9) }); at += wide(g, word + " ", size); } }); g.restore();
}

// One drawing, as far as the hand has got. `size` in pixels for one unit.
function trace(g, drawing, x, y, size, pen, { upto = 1, thick = pen.thick, fat = 1, jump = 0, first = false } = {}) {
  let left = upto * drawing.reduce((n, s) => n + s.length - 1, 0); g.strokeStyle = pen.ink; g.globalAlpha = thick; g.lineCap = g.lineJoin = "round"; g.lineWidth = pen.wide * fat; const r = jump ? chance(jump) : null, sx = r ? (r() - .5) * 3 : 0, sy = r ? (r() - .5) * 3 : 0;
  for (const s of drawing) {
    if (left <= 0) break; const n = Math.min(s.length - 1, Math.floor(left)), px = (k) => x + sx + s[k][0] * size, py = (k) => y + sy + s[k][1] * size;
    if (first) {
      // Slowly drawn, so one sees the hand lean on the pen: the line is a ribbon, now wider, now thinner.
      const pts = []; for (let k = 0; k < n; k++) for (let j = 0; j < 4; j++) { const q = j / 4, a = Math.max(0, k - 1), d = Math.min(s.length - 1, k + 2), curve = (f) => .5 * (2 * f(k) + (f(k + 1) - f(a)) * q + (2 * f(a) - 5 * f(k) + 4 * f(k + 1) - f(d)) * q * q + (3 * f(k) - f(a) - 3 * f(k + 1) + f(d)) * q ** 3); pts.push([curve(px), curve(py), pen.wide * fat * .5 * (1 + .30 * Math.sin((k + q) * .21 + x) * Math.cos((k + q) * .083))]); }
      const e = n < s.length - 1 ? left - n : 0; pts.push([mix(px(n), px(Math.min(n + 1, s.length - 1)), e), mix(py(n), py(Math.min(n + 1, s.length - 1)), e), pen.wide * fat * .5]);
      const side = (way) => pts.map((p, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [p[0] - dy / l * p[2] * way, p[1] + dx / l * p[2] * way]; });
      g.fillStyle = pen.ink; g.beginPath(); for (const [k, p] of [...side(1), ...side(-1).reverse()].entries()) k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); g.closePath(); g.fill(); for (const p of [pts[0], pts.at(-1)]) { g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.fill(); }
    }
    else { g.beginPath(); g.moveTo(px(0), py(0)); for (let k = 1; k < n; k++) g.quadraticCurveTo(px(k), py(k), (px(k) + px(k + 1)) / 2, (py(k) + py(k + 1)) / 2); g.lineTo(px(n), py(n)); if (n < s.length - 1) g.lineTo(mix(px(n), px(n + 1), left - n), mix(py(n), py(n + 1), left - n)); g.stroke(); }
    left -= s.length - 1;
  }
  g.globalAlpha = 1;
}
const press = (page) => { ink.globalCompositeOperation = "destination-out"; ink.fillStyle = ink.createPattern(teeth, "repeat"); ink.fillRect(0, 0, W, H); ink.globalCompositeOperation = "source-over"; page.globalCompositeOperation = "multiply"; page.drawImage(ink.canvas, 0, 0); page.globalCompositeOperation = "source-over"; };
const fresh = () => { ink.setTransform(1, 0, 0, 1, 0, 0); ink.globalAlpha = 1; ink.globalCompositeOperation = "source-over"; ink.clearRect(0, 0, W, H); };

// ---------------------------------------------------------------- a crowd that draws the same thing

// Three take their time, then everybody comes at once, then all of them move to where they agree.
function crowd(page, t, all, mid, { x, y, size, starts, long, pile, avg }) {
  fresh(); const gone = soft((t - avg - .5) / .22); let count = 0;
  if (gone < 1) {
    const many = all.length;
    for (let i = 0; i < many; i++) {
      const at = i < starts.length ? starts[i] : pile + (avg - pile - .55) * ((i - starts.length) / (many - starts.length)) ** .52, hand = i < starts.length ? long[i] : .34, p = clamp((t - at) / hand); if (p <= 0) continue; count++;
      const q = soft((t - avg - (i % 17) * .006) / .5), crowded = clamp((t - pile) / 1.4), pen = PENS[i % PENS.length];
      trace(ink, between(all[i], mid, q), x, y, size, pen, { upto: i < starts.length ? soft(p) * .5 + p * .5 : out(p), first: i < 3 && q === 0, thick: mix(i < 3 ? 1 : pen.thick, i < 3 ? .8 : .62, crowded) * (1 - gone), fat: mix(1, i < 3 ? .8 : .5, crowded), jump: q > 0 ? 0 : 1 + i * 31 + Math.floor(t * 8) });
    }
    ink.globalCompositeOperation = "source-over"; press(page);
  }
  return count;
}
const people = (page, t, n, x, y, avg, from) => { if (n < 1) return; const both = soft((t - avg - .35) / .3), a = clamp((t - from) * 5); say(page, n === 1 ? "1 person" : `${n} people`, x, y, 44, { weight: 500, alpha: a * (1 - both), tight: -.01 }); };

const MIDCIRCLE = average(CIRCLES), MIDBIKE = average(BICYCLES);

function circleScene(page, t) {
  const x = 1395, y = 540, size = 325, n = crowd(page, t, CIRCLES, MIDCIRCLE, { x, y, size, starts: [.12, 1.3, 1.95], long: [1.25, .7, .6], pile: T.pile, avg: T.avg });
  people(page, t, n, 134, 700, T.avg, 1.3);
  const s = t - T.avg - .42; if (s > 0) { const q = spring(s * 1.6, 8, 6.5); trace(page, MIDCIRCLE, x, y, size * mix(1.06, 1, q), { ink: INK, wide: 17, thick: clamp(s * 12) }); say(page, "412 people, averaged", 134, 700, 44, { weight: 500, alpha: soft((s - .1) / .3), tight: -.01 }); }
  speak(page, t, .55, T.avg - .05, ["Nobody can", "draw a circle."], 130, 480); speak(page, t, T.ever, 99, ["Everybody", "can."], 130, 480);
}

function bikeScene(page, t) {
  const x = 1415, y = 545, size = 292, n = crowd(page, t, BICYCLES, MIDBIKE, { x, y, size, starts: [T.bike + .35, T.bike + 1.2, T.bike + 1.75], long: [1.15, .85, .75], pile: T.bpile, avg: T.bavg });
  people(page, t, n, 134, 700, T.bavg, T.bike + 1.1);
  const s = t - T.bavg - .42; if (s > 0) {
    const q = spring(s * 1.6, 8, 6.5), go = Math.max(0, t - T.ride), dx = go * go * 1350 - 60 * soft((t - T.ride + .4) / .4) * (1 - clamp(go * 5)), pen = { ink: INK, wide: 13, thick: clamp(s * 12) }, scale = size * mix(1.06, 1, q);
    page.save(); page.translate(x + dx, y); page.rotate(-.05 * clamp(go * 3)); trace(page, MIDBIKE, 0, 0, scale, pen);
    // Spokes, so that one sees it roll.
    for (const w of [0, 1]) { const ring = MIDBIKE[w], cx = mean(ring.slice(0, -1).map((p) => p[0])) * scale, cy = mean(ring.slice(0, -1).map((p) => p[1])) * scale, far = Math.abs(ring[0][1] * scale - cy); page.strokeStyle = INK; page.lineWidth = 3.5; page.globalAlpha = clamp(s * 5); for (let k = 0; k < 5; k++) { const a = dx / far + k * TAU / 10; page.beginPath(); page.moveTo(cx + Math.cos(a) * far, cy + Math.sin(a) * far); page.lineTo(cx - Math.cos(a) * far, cy - Math.sin(a) * far); page.stroke(); } page.globalAlpha = 1; }
    page.restore(); say(page, "306 people, averaged", 134, 700, 44, { weight: 500, alpha: soft((s - .1) / .3), tight: -.01 });
  }
  speak(page, t, T.bike + .3, T.bavg - .05, ["Nobody can", "draw a bicycle."], 130, 480, 118); speak(page, t, T.bever, 99, ["Everybody", "can."], 130, 480);
}

// ---------------------------------------------------------------- the jar

const JAR = { x: 1430, y: 90, w: 520, h: 640 };
const SWEETS = (() => { const r = chance(21), all = []; for (let n = 0; n < 60000 && all.length < 420; n++) { const x = (r() - .5) * (JAR.w - 74), y = 150 + r() * (JAR.h - 190); const k = 22; if (y > JAR.h - 40 - k * .4 || (y > JAR.h - 90 && Math.abs(x) > JAR.w / 2 - 70)) continue; if (all.every((s) => (s.x - x) ** 2 + (s.y - y) ** 2 > (k * 1.36) ** 2)) all.push({ x, y, k, pen: PENS[Math.floor(r() * PENS.length)], a: r() * TAU, kind: Math.floor(r() * 3) }); } return all.sort((a, b) => a.y - b.y); })();
const scale = (n) => 150 + n * .8, FLOOR = 965;
const HEAP = (() => { const high = {}, all = []; GUESSES.forEach((n, i) => { const slot = Math.round(scale(n) / 24); high[slot] = (high[slot] ?? 0) + 1; all.push({ n, x: slot * 24, y: FLOOR - 14 - (high[slot] - 1) * 22 }); }); return all; })();
const SPOTS = [[260, 500], [830, 520], [540, 470], [1040, 640], [330, 660], [1790, 300], [690, 640], [1060, 420], [190, 800], [900, 760], [560, 810], [1800, 620], [1090, 850], [760, 860]];
const MEAN = Math.round(mean(GUESSES));

function jarScene(page, t) {
  const s = t - T.jar, r = chance(9), shake = Math.sin(t * 31) * 4 * Math.exp(-Math.max(0, t - T.jar - .35) * 5) * clamp((t - T.jar - .35) * 40);
  fresh(); ink.save(); ink.translate(JAR.x + shake, JAR.y); ink.globalCompositeOperation = "multiply";
  for (const c of SWEETS) { ink.save(); ink.translate(c.x, c.y); ink.rotate(c.a); ink.globalAlpha = .92; ink.fillStyle = c.pen.ink; ink.beginPath(); if (c.kind === 0) ink.ellipse(0, 0, c.k, c.k * .72, 0, 0, TAU); else if (c.kind === 1) ink.arc(0, 0, c.k * .84, 0, TAU); else ink.roundRect(-c.k * .8, -c.k * .62, c.k * 1.6, c.k * 1.24, 9); ink.fill(); ink.globalCompositeOperation = "source-over"; ink.globalAlpha = .55; ink.strokeStyle = "#fff"; ink.lineWidth = 3; ink.lineCap = "round"; ink.beginPath(); ink.arc(0, 0, c.k * .45, 3.4, 4.5); ink.stroke(); ink.restore(); ink.globalCompositeOperation = "multiply"; }
  ink.globalCompositeOperation = "source-over"; ink.globalAlpha = 1; ink.strokeStyle = INK; ink.lineWidth = 9; ink.lineJoin = "round"; const w = JAR.w / 2, h = JAR.h;
  ink.beginPath(); ink.moveTo(-w * .74, 62); ink.bezierCurveTo(-w * .76, 104, -w, 104, -w, 170); ink.lineTo(-w, h - 60); ink.quadraticCurveTo(-w, h, -w + 60, h); ink.lineTo(w - 60, h); ink.quadraticCurveTo(w, h, w, h - 60); ink.lineTo(w, 170); ink.bezierCurveTo(w, 104, w * .76, 104, w * .74, 62); ink.stroke();
  ink.fillStyle = "#e5402f"; card(ink, -w * .82, 0, w * 1.64, 62, 14); ink.fill(); ink.stroke(); ink.lineWidth = 4; for (let k = -7; k <= 7; k++) { ink.beginPath(); ink.moveTo(k * 27, 16); ink.lineTo(k * 27, 46); ink.stroke(); }
  ink.strokeStyle = "#ffffffcc"; ink.lineWidth = 13; ink.lineCap = "round"; ink.beginPath(); ink.moveTo(-w + 32, 200); ink.lineTo(-w + 32, 400); ink.moveTo(-w + 32, 440); ink.lineTo(-w + 32, 465); ink.stroke(); ink.restore(); press(page);
  // The line they fall on.
  const line = out((s - .7) / .6); page.strokeStyle = INK; page.lineWidth = 5; page.lineCap = "round"; page.beginPath(); page.moveTo(150, FLOOR); page.lineTo(mix(150, 1790, line), FLOOR); page.stroke();
  for (const n of [0, 500, 1000, 1500, 2000]) { const q = clamp((line * 1640 - n * .8) / 60); if (q > 0) { page.beginPath(); page.moveTo(scale(n), FLOOR); page.lineTo(scale(n), FLOOR + 14); page.stroke(); say(page, n.toLocaleString("en"), scale(n), FLOOR + 56, 34, { weight: 500, align: "center", alpha: q, tight: -.01 }); } }
  // Guesses: said, then dropped where they belong, then all of them move to the middle.
  const agree = (i) => soft((t - T.javg - (i % 13) * .012) / .5);
  HEAP.forEach((g, i) => {
    const early = i < 14, at = early ? T.jar + .75 + i * .085 : T.rain + (i - 14) / 104 * 1.0, fall = early ? T.rain - .15 + i * .02 : at, pen = PENS[i % PENS.length], a = r() * TAU, px = early ? SPOTS[i][0] : g.x, py = early ? SPOTS[i][1] : -40; if (t < at) return;
    const q = agree(i), p = clamp((t - fall) / .42), drop = p * p, x = mix(mix(px, g.x, soft(p)), scale(MEAN), q), hop = p >= 1 ? Math.abs(Math.sin((t - fall - .42) * 11)) * 16 * Math.exp(-(t - fall - .42) * 9) : 0, y = mix(mix(py, g.y, drop) - hop, FLOOR - 14, q);
    if (early && p < .5) { const e = spring((t - at) * 2.2, 8, 7), words = i === 4 ? "2,000!!" : i === 9 ? "a thousand" : i === 0 ? "90?" : g.n.toLocaleString("en"); page.save(); page.translate(x, y); page.rotate(Math.sin(a) * .16); page.scale(e, e); say(page, words, 0, 24, [92, 80, 100, 78, 74, 78][i % 6], { font: `Hand${i % 6}`, weight: 400, ink: pen.ink === "#f2bd1f" ? "#c98a00" : pen.ink, align: "center", tight: 0, alpha: 1 - p * 2 }); page.restore(); }
    const dot = early ? clamp(p * 2.4 - .5) : 1; if (dot > 0) { page.fillStyle = pen.ink; page.globalAlpha = .9 * (1 - soft((t - T.javg - .55) / .15)); page.beginPath(); page.arc(x, y, 10.5 * dot, 0, TAU); page.fill(); page.globalAlpha = 1; }
  });
  const m = t - T.javg - .45; if (m > 0) { const q = spring(m * 1.6, 8, 6.5), x = scale(MEAN); page.fillStyle = INK; card(page, x - 7, FLOOR - 150 * q, 14, 150 * q + 14, 7); page.fill(); say(page, String(MEAN), x, FLOOR - 172 * q, 150, { align: "center", alpha: clamp(m * 9) }); }
  const c = t - T.count; if (c > 0) { const q = spring(c * 1.3, 9, 4.5); page.save(); page.translate(JAR.x + 20, JAR.y + 235); page.rotate(-.05 + (1 - q) * .5); page.scale(clamp(c * 9), clamp(c * 9)); page.shadowColor = "#1d1b2c55"; page.shadowBlur = 24; page.shadowOffsetY = 10; page.fillStyle = "#fffdf6"; card(page, -165, 0, 330, 190, 14); page.fill(); page.shadowColor = "transparent"; page.strokeStyle = INK; page.lineWidth = 5; page.stroke(); say(page, "Counted", 0, 56, 40, { weight: 500, align: "center", tight: -.01 }); say(page, String(THERE_ARE), 0, 160, 118, { align: "center" }); page.restore(); }
  speak(page, t, T.jar + .3, T.javg - .05, ["Nobody knows", "how many sweets."], 130, 240, 112); speak(page, t, T.javg + .5, 99, ["Everybody", "does."], 130, 260, 132);
}

// ---------------------------------------------------------------- the app

const DAY = (d) => 800 + (d - 15) * 7.05, ROW = (i) => 372 + i * 51;
function appScene(page, t) {
  const s = t - T.app, up = spring((s - .12) * 1.1, 6, 6.5), top = mix(520, 0, up); page.save(); page.translate(0, top);
  page.shadowColor = "#1b3a2a3d"; page.shadowBlur = 70; page.shadowOffsetY = 26; page.fillStyle = "#fffefb"; card(page, 170, 90, 1580, 900, 34); page.fill(); page.shadowColor = "transparent";
  mark(page, 246, 154, 21); say(page, "Thereabouts", 282, 167, 36); say(page, "New website", 1674, 167, 32, { weight: 500, ink: "#77747f", align: "right", tight: -.01 });
  page.fillStyle = "#1d1b2c14"; page.fillRect(170, 214, 1580, 2);
  say(page, "When will it be ready?", 230, 302, 68);
  // Months.
  const gone = soft((t - T.gather) / .45); for (const [d, m] of [[32, "Feb"], [60, "Mar"], [91, "Apr"], [121, "May"]]) { page.fillStyle = "#1d1b2c12"; page.fillRect(DAY(d), 330, 2, 590); say(page, m, DAY(d) + 12, 318, 28, { weight: 500, ink: "#77747f", tight: -.01 }); }
  TEAM.forEach((p, i) => {
    const a = s - .45 - i * .15, q = spring(a * 1.7, 7, 7), pen = PENS[[0, 1, 2, 3, 4, 5, 6, 9][i]], y = ROW(i), fade = 1 - .62 * gone; if (a <= 0) return;
    page.globalAlpha = clamp(a * 8) * fade; page.fillStyle = pen.ink; page.beginPath(); page.arc(250, y, 19 * q, 0, TAU); page.fill(); say(page, p.name[0], 250, y + 9, 25, { ink: "#fff", align: "center", tight: 0 }); say(page, p.name, 286, y + 11, 34, { weight: 500, tight: -.01 });
    say(page, p.said.slice(0, Math.ceil(clamp((a - .1) / .35) * p.said.length)), 410, y + 14, [50, 42, 54, 41, 38, 42, 50, 42][i], { font: `Hand${i % 6}`, weight: i % 6 ? 400 : 600, ink: pen.ink, tight: 0 });
    page.globalAlpha = 1; const b = a - .35, g = soft((t - T.gather - i * .03) / .5); if (b > 0) { const e = spring(b * 1.8, 8, 7), far = 105 * (1 - g); page.fillStyle = pen.ink; page.globalAlpha = .2 * (1 - g); card(page, DAY(p.day) - far * e, y - 14, far * 2 * e, 28, 14); page.fill(); page.globalAlpha = 1 - soft((t - T.gather - .62) / .12); page.beginPath(); page.arc(mix(DAY(p.day), DAY(READY), g), mix(y, 856, g * g), 14 * e, 0, TAU); page.fill(); page.globalAlpha = 1; }
  });
  // What they agree on, and how sure that is.
  const m = t - T.gather - .55; if (m > 0) { const q = spring(m * 1.6, 8, 6.5), x = DAY(READY), half = GIVE * 7.05 * q; page.fillStyle = "#1d1b2c1f"; card(page, x - half, 838, half * 2, 36, 18); page.fill(); page.fillStyle = INK; card(page, x - 6, mix(856, 344, out(m / .4)), 12, mix(0, 530, out(m / .4)), 6); page.fill(); page.beginPath(); page.arc(x, 856, 18 * q, 0, TAU); page.fill();
    say(page, dated(READY), 230, 878 + (1 - q) * 30, 104, { alpha: clamp(m * 9) }); say(page, `give or take ${Math.round(GIVE)} days`, 232, 936, 38, { weight: 500, ink: "#5e5b69", alpha: soft((m - .15) / .25), tight: -.01 }); }
  const l = t - T.live; if (l > 0) { const q = spring(l * 1.5, 8, 6.5); page.save(); page.translate(1500, 934); page.scale(q, q); page.fillStyle = "#17905f"; card(page, -196, -40, 392, 80, 40); page.fill(); page.strokeStyle = "#fff"; page.lineWidth = 7; page.lineCap = page.lineJoin = "round"; page.beginPath(); page.moveTo(-158, 0); page.lineTo(-145, 13); page.lineTo(-121, -14); page.stroke(); say(page, "Live on 29 March", -98, 12, 35, { ink: "#fff", tight: -.02 }); page.restore(); }
  page.restore();
}
// The mark: a few loose rings and the true one.
function mark(g, x, y, size) { g.save(); g.globalCompositeOperation = "multiply"; for (const i of [1, 5, 8, 12]) trace(g, between(CIRCLES[i], MIDCIRCLE, .1), x, y, size, { ink: PENS[[0, 1, 2, 3][[1, 5, 8, 12].indexOf(i)]].ink, wide: 3, thick: .75 }); g.restore(); trace(g, MIDCIRCLE, x, y, size, { ink: INK, wide: 4.5, thick: 1 }); }

// ---------------------------------------------------------------- the name, in every hand at once

const LETTERS = [..."Thereabouts"], NAME = 288;
function nameScene(page, t) {
  const s = t - T.name, q0 = (s - .75) / .5, whole = wide(page, "Thereabouts", NAME), left = W / 2 - whole / 2, gone = soft((s - 1.18) / .16);
  if (gone < 1) {
    fresh(); ink.textAlign = "center";
    LETTERS.forEach((c, k) => { const x = left + wide(page, "Thereabouts".slice(0, k), NAME) + wide(page, c, NAME) / 2; for (let i = 0; i < 34; i++) { const r = chance(900 + k * 71 + i), at = .06 + k * .018 + (i / 34) ** .7 * .6, a = clamp((s - at) * 9); if (a <= 0) { continue; } const q = soft(q0 - (i % 9) * .012), pen = PENS[i % PENS.length], f = i % 6; ink.save(); ink.translate(x + bell(r) * 30 * (1 - q), 560 + bell(r) * 34 * (1 - q)); ink.rotate(bell(r) * .22 * (1 - q)); const z = NAME * [1.25, 1.12, 1.4, 1.08, 1.05, 1.12][f] * (1 + bell(r) * .13 * (1 - q)); ink.font = `${f ? 400 : 700} ${z}px Hand${f}`; ink.globalAlpha = a * mix(.9, .66, clamp(s / .7)) * (1 - gone); ink.fillStyle = pen.ink; ink.fillText(c, 0, 0); ink.restore(); } });
    ink.textAlign = "left"; ink.globalCompositeOperation = "source-over"; press(page);
  }
  const m = s - 1.12; if (m > 0) { const q = spring(m * 1.6, 8, 6.5); page.save(); page.translate(W / 2, 520); page.scale(mix(1.05, 1, q), mix(1.05, 1, q)); say(page, "Thereabouts", -whole / 2, 40, NAME, { alpha: clamp(m * 12) }); page.restore(); }
  const line = ["Everyone's a bit wrong.", "Together you're close."]; const w = wide(page, line.join(" "), 62, 500, "Say", -.02); line.forEach((words, i) => { const q = soft((s - 1.35 - i * .4) / .35); say(page, words, W / 2 - w / 2 + (i ? wide(page, line[0] + " ", 62, 500, "Say", -.02) : 0), 710 + (1 - q) * 24, 62, { weight: 500, alpha: q, tight: -.02 }); });
}

// ---------------------------------------------------------------- one more question

const SAID = [["ten seconds?", 420, 610], ["a minute", 1010, 560], ["too long", 1530, 640], ["45 s", 700, 760], ["an hour", 1290, 800], ["I blinked", 370, 890], ["31. I counted.", 930, 930], ["2 min", 1650, 900]];
function codaScene(page, t) {
  const s = t - T.coda; speak(page, t, T.coda + .2, 99, ["How long is this film?"], 150, 330, 150);
  SAID.forEach(([words, x, y], i) => { const a = s - .55 - i * .085, q = soft((t - T.answer + .35 - i * .012) / .38); if (a <= 0 || q >= 1) return; const e = spring(a * 2.2, 8, 7), r = chance(400 + i); page.save(); page.translate(mix(x, 520, q), mix(y, 700, q)); page.rotate((r() - .5) * .3 * (1 - q)); page.scale(e * mix(1, .5, q), e * mix(1, .5, q)); say(page, words, 0, 0, [104, 92, 122, 90, 88, 92][i % 6], { font: `Hand${i % 6}`, weight: i % 6 ? 400 : 600, ink: PENS[[0, 1, 2, 4, 6, 9, 5, 0][i]].ink, align: "center", tight: 0, alpha: 1 - q ** 3 }); page.restore(); });
  const a = t - T.answer; if (a > 0) { const q = spring(a * 1.6, 8, 6.5); say(page, "32 seconds,", 150, 720 + (1 - q) * 30, 190, { alpha: clamp(a * 10) }); "give or take one.".split(" ").forEach((word, i, all) => { const b = a - .42 - i * .2; if (b > 0) say(page, word, 150 + wide(page, all.slice(0, i).join(" ") + (i ? " " : ""), 190), 905 + (1 - spring(b * 1.8, 8, 7)) * 40, 190, { alpha: clamp(b * 12) }); }); }
}

// ---------------------------------------------------------------- sheet after sheet

const SHEETS = [[0, circleScene, PAPER.circle], [T.bike, bikeScene, PAPER.bike], [T.jar, jarScene, PAPER.jar], [T.app, appScene, PAPER.app], [T.name, nameScene, PAPER.name], [T.coda, codaScene, PAPER.coda]];
let ready = false;
stage.draw(async (t) => {
  if (!ready) { await Promise.all([...[500, 700].map((w) => document.fonts.load(`${w} 60px Say`)), ...[0, 1, 2, 3, 4, 5].map((n) => document.fonts.load(`${n ? 400 : 600} 60px Hand${n}`))]); ready = true; }
  const now = SHEETS.findLastIndex(([at]) => t >= at), leave = now > 0 ? (t - SHEETS[now][0]) / SLIDE : 1, show = (n, page) => { const [, scene, paper] = SHEETS[n]; page.setTransform(1, 0, 0, 1, 0, 0); page.globalAlpha = 1; page.globalCompositeOperation = "source-over"; page.fillStyle = paper; page.fillRect(0, 0, W, H); page.drawImage(fibre, 0, 0); scene(page, t); };
  show(now, pages[0]); desk.setTransform(1, 0, 0, 1, 0, 0); desk.drawImage(pages[0].canvas, 0, 0);
  if (leave < 1) { const q = leave * leave * (3 - 2 * leave), e = q * q * .35 + q * .65; show(now - 1, pages[1]); desk.save(); desk.fillStyle = `rgba(29,27,44,${.22 * (1 - e)})`; desk.fillRect(0, 0, W, H); desk.translate(W * .1, H); desk.rotate(-.10 * e); desk.translate(-W * .1 - 160 * e, -H - 1330 * e); desk.shadowColor = "rgba(29,27,44,.45)"; desk.shadowBlur = 60; desk.shadowOffsetY = 22; desk.drawImage(pages[1].canvas, 0, 0); desk.restore(); }
});

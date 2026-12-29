// Shapes that everything is made of, the cat, the phone and the laptop. g is the picture they are drawn into.
const film = document.getElementById("film"), TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide), W = pick(1920, 1080), H = pick(1080, 1920), ALL = innerWidth / W; film.width = innerWidth; film.height = innerHeight; const g = film.getContext("2d");
const clamp = (x, a = 0, z = 1) => Math.min(z, Math.max(a, x)), mix = (a, z, k) => a + (z - a) * k, out = (x) => 1 - (1 - clamp(x)) ** 4, swing = (x) => (x = clamp(x), x < .5 ? 4 * x ** 3 : 1 - 4 * (1 - x) ** 3), back = (x) => (x = clamp(x) - 1, 1 + 2.7 * x ** 3 + 1.7 * x * x), TAU = Math.PI * 2;
const between = (keys, b) => { let v = keys[0][1]; for (const [t, to, way = 1] of keys) if (b >= t) v = way ? mix(v, to, swing((b - t) / way)) : to; return v; };
const put = (x, y, s, fn, turn = 0, a = 1) => { if (s <= 0 || a <= 0) return; g.save(); g.globalAlpha *= clamp(a); g.translate(x, y); if (turn) g.rotate(turn); g.scale(s, s); fn(); g.restore(); };
const box = (x, y, w, h, r, color) => { g.beginPath(); g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); g.fillStyle = color; g.fill(); };
const egg = (x, y, rx, ry, color, turn = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, TAU); g.fillStyle = color; g.fill(); };
const stroke = (color, w, ...pts) => { g.strokeStyle = color; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 2 ? g.lineTo(...p) : p.length === 4 ? g.quadraticCurveTo(...p) : g.bezierCurveTo(...p); g.stroke(); };
const shape = (color, ...pts) => { g.fillStyle = color; g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 2 ? g.lineTo(...p) : p.length === 4 ? g.quadraticCurveTo(...p) : g.bezierCurveTo(...p); g.closePath(); g.fill(); };
function type(size, weight = 700) { g.font = `${weight} ${size}px Think`; g.letterSpacing = `${-size * .035}px`; }
function say(words, x, y, size, color, weight = 700, align = "left") { type(size, weight); if (/jj/.test(words)) g.letterSpacing = `${size * .1}px`; g.textAlign = align; g.fillStyle = color; g.fillText(words, x, y); }
const wide = (words, size, weight) => { type(size, weight); if (/jj/.test(words)) g.letterSpacing = `${size * .1}px`; return g.measureText(words).width; };
const slam = (words, x, y, size, k, color, weight = 800, align = "left") => { if (k <= 0) return; put(x, y, mix(1.3, 1, out(k * 1.6)), () => say(words, 0, 0, size, color, weight, align), 0, k * 6); };

/** The head: middle at 0, 0. lid: 1 open, 0 shut. look: where the eyes go. ears: 1 up, 0 flat. */
function head({ lid = 1, look = [0, 0], ears = 1, wide: big = .8, mouth = 0 } = {}) {
  for (const s of [-1, 1]) { put(s * 82, -62, 1, () => { shape(ORANGE, [-52 * s, 14], [-40 * s, -76, 14 * s, -92], [34 * s, -96, 40 * s, -78], [56 * s, -20, 44 * s, 44]); shape(PINK, [-22 * s, 0], [-14 * s, -46, 14 * s, -66], [32 * s, -30, 28 * s, 20]); }, s * (1 - ears) * .7); }
  egg(0, 0, 142, 112, ORANGE); for (const s of [-1, 1]) { shape(RUST, [s * 138, -14], [s * 104, -20, s * 92, -8], [s * 104, 4, s * 141, 4]); shape(RUST, [s * 134, 26], [s * 104, 20, s * 96, 30], [s * 104, 40, s * 126, 46]); }
  for (const x of [-34, 0, 34]) shape(RUST, [x - 11, -108 + Math.abs(x) * .14], [x - 8, -66, x, -60], [x + 8, -66, x + 11, -108 + Math.abs(x) * .14]);
  egg(-32, 42, 48, 38, CREAM); egg(32, 42, 48, 38, CREAM); egg(0, 58, 36, 34, CREAM); if (mouth > 0) egg(0, 66, 17, 24 * mouth, "#8c2340");
  for (const s of [-1, 1]) { put(s * 58, -10, 1, () => { if (lid < .14) { stroke(INK, 8, [-30, 4], [0, 20, 30, 4]); return; } g.beginPath(); g.ellipse(0, 0, 35, 38, 0, 0, TAU); g.fillStyle = "#fbffd9"; g.fill(); g.save(); g.clip(); egg(look[0] * 13, look[1] * 12, 28 * big, 33 * big, INK); egg(look[0] * 13 + 9, look[1] * 12 - 12, 8, 9, WHITE); if (lid < 1) { g.fillStyle = RUST; g.fillRect(-40, -44, 80, 84 * (1 - lid)); } g.restore(); }); stroke(INK, 5, [0, 34], [0, 46], [s * 5, 58, s * 24, 52]); for (const k of [0, 1]) stroke("#fff0d4", 5, [s * 84, 36 + k * 16], [s * 130, 26 + k * 26, s * 178, 30 + k * 34]); }
  shape("#ff6f91", [-16, 20], [0, 14, 16, 20], [12, 34, 0, 38], [-12, 34, -16, 20]);
}
/** The whole cat, sitting. 0, 0 is where it sits. paws: how high the left and the right one are. tall: more than 1 stretches it. */
function cat(b, { paws = [0, 0], tall = 1, tie = 0, sleep = 0, air = 0, ...face } = {}) {
  const wag = Math.sin(b * .8), low = sleep * 84; g.save(); g.scale(1 / Math.sqrt(tall), tall);
  stroke(ORANGE, 46, [120, -40], [250, -20, 264 + 10 * wag, -120, 240 + 34 * wag, -214]); stroke(RUST, 46, [243 + 32 * wag, -200], [240 + 34 * wag, -214]);
  shape(ORANGE, [-172, -10], [-196, -190, -96, -286 + low, 0, -290 + low], [96, -286 + low, 196, -190, 172, -10], [120, 10, 0, 10], [-120, 10, -172, -10]);
  for (const s of [-1, 1]) for (const k of [0, 1, 2]) shape(RUST, [s * (166 + 6 * k), -150 + 42 * k], [s * 126, -156 + 42 * k, s * 112, -144 + 42 * k], [s * 128, -130 + 42 * k, s * (170 + 5 * k), -130 + 42 * k]);
  egg(0, -128, 82, 108, CREAM); if (air) for (const s of [-1, 1]) stroke(ORANGE, 62, [s * 110, -30], [s * 150, 46]);
  if (tie) { shape(BLUE, [-24, -216], [24, -216], [15, -184], [-15, -184]); shape(BLUE, [-15, -184], [15, -184], [32, -84], [0, -52], [-32, -84]); for (const k of [0, 1, 2]) stroke(YELLOW, 8, [-16 - 3 * k, -142 + 26 * k], [16 + 3 * k, -160 + 26 * k]); }
  [-1, 1].forEach((s, i) => { const up = paws[i], x = s * mix(74, 84, up), y = -14 - 92 * up; if (up > .03) stroke(ORANGE, 62, [s * 104, -130], [s * 112, -90 - 30 * up, x, y]); egg(x, y, 54, 36, CREAM); for (const k of [-1, 1]) stroke("#e9cfa6", 5, [x + k * 17, y + 10], [x + k * 17, y + 27]); });
  g.restore(); put(0, (-336 + low * 1.3) * tall, 1, () => head(face), sleep * .1);
}

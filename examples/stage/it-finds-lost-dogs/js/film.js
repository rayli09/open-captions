// The page: light, words, the meter and the camera. Times and words are in js/words.js.
const film = document.getElementById("film"), g = film.getContext("2d"), TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide), W = pick(1920, 1080), H = pick(1080, 1920), CX = W / 2, LOW = pick(720, 1370), SCALE = innerWidth / W; /* LOW: how far down the middle of the audience is */ film.width = innerWidth; film.height = innerHeight;
const wide = (words, size, weight = 600) => { g.font = `${weight} ${size}px Sora`; g.letterSpacing = `${-.035 * size}px`; return g.measureText(words).width; };
const box = (x, y, w, h, r, color) => { g.beginPath(); g.roundRect(x, y, Math.max(0, w), h, Math.min(r, w / 2, h / 2)); g.fillStyle = color; g.fill(); };
const CACHE = {}; const level = (b) => CACHE[Math.round(b * 4)] ??= attention(Math.round(b * 4) / 4), power = (b) => { if (b < PRESS) return .12; const a = b < ARRIVE[1] ? mix(.12, 1, swing((b - PRESS) / 3)) : Math.max(0, mix(level(b - 1), level(b), .5) / 100); return b > ASK - 1 && b < WAKE ? .1 + .12 * soft((b - ASK) / 1) : a; };
const calm = (b) => { let s = 0; for (let i = 0; i < 8; i++) s += power(b - i * .25); return b > WAKE - .1 && b < WAKE + 2 ? mix(.22, 1, out((b - WAKE) / .8)) : s / 8; }, fresh = (b) => soft((b - WAKE) / 1.2);
/** Words that come one after another out of the light, and glow a little when they are new */
function rows(list, size, most) { // the words in up to three lines, about equally long
  if (!TALL) return [list]; const room = most / size, len = (l) => wide(l.join(" "), 100) / 100; let best = [list];
  for (let i = 1; i <= list.length; i++) for (let j = i; j <= list.length; j++) { const c = [list.slice(0, i), list.slice(i, j), list.slice(j)].filter((l) => l.length), m = (o) => Math.max(...o.map(len)); if (m(best) > room && m(c) < m(best) - 1e-6 || m(c) <= room && (c.length < best.length || c.length === best.length && m(c) < m(best))) best = c; } return best;
}
function speech(b, [from, to, words, who = 0, slow = 0], y = pick(262, 470), big = pick(122, 150)) {
  if (TALL) { const l = rows(words.split(" "), big, 960), size = Math.min(big, ...l.map((r) => big * 960 / wide(r.join(" "), big))); if (l.length > 2) y += size * .5; let n = 0; l.forEach((r, i) => { line(b, [from, to, r.join(" "), who, slow], y + (i - (l.length - 1) / 2) * size * 1.14, size, n); n += r.length; }); } else line(b, [from, to, words, who, slow], y, big);
}
function line(b, [from, to, words, who, slow], y, big, before = 0) {
  const list = words.split(" "), step = slow || STEP, size = Math.min(big, big * pick(1640, 970) / wide(words, big)), whole = wide(words, size), gone = clamp((b - to + .3) / .3); let x = CX - whole / 2; g.textAlign = "left";
  list.forEach((word, i) => { const k = (b - from - (i + before) * step) / .55, w = wide(i < list.length - 1 ? word + " " : word, size); if (k > 0) { const o = out(k), c = who ? GOLD : PALE; g.save(); g.globalAlpha = clamp(k * 2.4) * (1 - gone); g.translate(x, y + size * .35 + 46 * (1 - o) - 26 * gone); if (k < 3) { g.shadowColor = who ? "#ff9d2e" : b >= WAKE ? AWAKE.glow : BORED.glow; g.shadowBlur = 60 * SCALE * (1 - k / 3); } g.fillStyle = c; g.fillText(word, 0, 0); g.restore(); } x += w; });
}
function meter(b) { // what the app shows: a voice, a line, a number
  const k = out((b - .1) / 1), grow = swing((b - PRESS - .2) / 1.1), leave = swing((b - NAME[0] + .6) / 1), w = mix(pick(620, 760), pick(1060, 980), grow), h = 96, x = CX - w / 2, y = mix(mix(pick(470, 800), pick(40, 130), grow), -150, leave); if (leave >= 1) return; g.save(); g.globalAlpha = k;
  const e = g.createLinearGradient(x, 0, x + w, 0), tip = (b * .09) % 1, { a: A, z: Z } = b >= WAKE ? AWAKE : BORED; e.addColorStop(0, A); e.addColorStop(clamp(.2 + .6 * tip), Z); e.addColorStop(1, A); g.shadowColor = Z; g.shadowBlur = 34 * SCALE * (.3 + calm(b)); box(x, y, w, h, h / 2, "#120b20e6"); g.shadowBlur = 0; g.lineWidth = 3; g.strokeStyle = e; g.stroke();
  const press = b > PRESS - .15 && b < PRESS + .3 ? .88 : 1, mx = x + 50, my = y + h / 2; g.beginPath(); g.arc(mx, my, 32 * press, 0, 7); g.fillStyle = b < PRESS ? "#ffffff26" : A; g.fill(); g.strokeStyle = b < PRESS ? PALE : DARK; g.lineWidth = 4.4; g.lineCap = "round"; box(mx - 6.5, my - 17, 13, 22, 7, b < PRESS ? PALE : DARK); g.beginPath(); g.arc(mx, my - 4, 13, .25, Math.PI - .25); g.moveTo(mx, my + 10); g.lineTo(mx, my + 17); g.stroke();
  if (b < PRESS + .6) { g.globalAlpha = k * (1 - clamp((b - PRESS) / .5)); wide(HINT, Math.min(38, 38 * (w - 150) / wide(HINT, 38, 500)), 500); g.textAlign = "left"; g.fillStyle = PALE; g.fillText(HINT, x + 108, my + 13); }
  if (grow > .5) { g.globalAlpha = (grow - .5) * 2 * (1 - leave); const said = SAID.find(([f, t, , who]) => !who && b >= f && b < t - .6), l = x + 104; for (let i = 0; i < 9; i++) { const v = said ? .25 + .75 * Math.abs(Math.sin(b * (2.2 + i * .37) + i * 1.9)) : .1; box(l + i * 11, my - 24 * v, 5, 48 * v, 2.5, A); }
    const far2 = Math.max(150, wide(METER, 32, 500)) + 156; wide(METER, 32, 500); g.textAlign = "left"; g.fillStyle = "#c9bfe0"; g.fillText(METER, l + 122, my + 11); const from = l + far2, to = x + w - 176, n = 60; g.beginPath(); for (let i = 0; i <= n; i++) { const bb = b - (n - i) * .3, v = bb < ARRIVE[0] ? 0 : smooth(bb) / 100; g.lineTo(mix(from, to, i / n), my + 24 - 48 * v); } g.lineWidth = 5; g.lineJoin = "round"; const f = g.createLinearGradient(from, 0, to, 0); f.addColorStop(0, A + "00"); f.addColorStop(.35, A); f.addColorStop(1, A); g.strokeStyle = f; g.stroke(); g.beginPath(); g.arc(to, my + 24 - 48 * smooth(b) / 100, 8, 0, 7); g.fillStyle = PALE; g.fill();
    wide("100%", 44, 700); g.textAlign = "right"; g.fillStyle = PALE; g.fillText(`${level(Math.floor(b * 2) / 2)}%`, x + w - 42, my + 16); } g.restore();
}
const smooth = (b) => { const a = Math.floor(b * 4) / 4; return mix(level(a), level(a + .25), (b - a) * 4); };
const HAZE = .125, mist = document.createElement("canvas"), far = mist.getContext("2d"); mist.width = W * HAZE; mist.height = H * HAZE; const haze = () => { far.setTransform(1, 0, 0, 1, 0, 0); far.clearRect(0, 0, mist.width, mist.height); return far; }; // rows that aren't meant, drawn very small and shown large, are out of focus
function camera(b) { // where it is now; it creeps closer while it stands
  const at = ([, row, seat, z]) => { if (row < 0) return { x: TALL && b >= WAKE - 1 ? 1130 : 960, y: 720, z, row: 4 }; const l = CROWD.filter((q) => q.row === row), i = Math.floor(seat), a = l[i], c = l[Math.min(l.length - 1, i + 1)]; return { x: mix(a.x, c.x, seat - i), y: a.y - 20, z, row }; };
  let now = at(VIEW[0]); for (const v of VIEW) if (b >= v[0]) { const k = v[4] ? swing((b - v[0]) / v[4]) : 1, n = at(v); now = { x: mix(now.x, n.x, k), y: mix(now.y, n.y, k), z: now.z * (n.z / now.z) ** k * (1 + .007 * clamp(b - v[0] - v[4], 0, 7)), row: k > .5 ? n.row : now.row }; } return now;
}
function rings(b) { const press = BUTTON[1]; if (b > press && b < BUTTON[2]) for (let i = 0; i < 3; i++) { const r = (b - press - i * .28) * 420; if (r > 0) { g.globalAlpha = .55 * clamp(1 - r / 1500); g.beginPath(); g.ellipse(CX, pick(470, 800), r, r * pick(.62, 1.1), 0, 0, 7); g.lineWidth = 16; g.strokeStyle = "#d6ff7a"; g.stroke(); g.globalAlpha = 1; } } }
function button(b) { // the product: one press, and a ring of light goes over everybody
  const [a, press] = BUTTON, k = back((b - a - .5) / .7), leave = clamp((b - press - 1) / .4), s = k * (1 - leave) * (b > press - .12 && b < press + .25 ? .86 : 1) * pick(1, 1.25), x = CX, y = pick(470, 800); if (b > a + .5 && s > 0) { g.save(); g.translate(x, y); g.scale(s, s); g.shadowColor = "#c8ff5a"; g.shadowBlur = 90 * SCALE; g.beginPath(); g.arc(0, 0, 84, 0, 7); g.fillStyle = "#d6ff5e"; g.fill(); g.shadowBlur = 0; g.fillStyle = DARK; g.beginPath(); g.ellipse(0, 22, 32, 26, 0, 0, 7); g.fill(); for (const [px, py, t] of [[-40, -8, -.4], [-15, -31, -.12], [15, -31, .12], [40, -8, .4]]) { g.beginPath(); g.ellipse(px, py, 11, 16, t, 0, 7); g.fill(); } g.restore(); }
}
const near = (z) => pick(z, 1.5 * z ** .45); // the tall picture is close to the audience from the start
const logo = new Image(); if (LOGO) logo.src = `assets/${LOGO}`;
function title(b) { // the name, or the logo
  if (!LOGO) return speech(b, [NAME[0], 99, NAME[1]], pick(200, 340), pick(190, 200));
  const k = out((b - NAME[0]) / .8), s = Math.min(pick(1100, 880) / logo.width, pick(200, 300) / logo.height); if (k > 0) { g.save(); g.globalAlpha *= k; g.drawImage(logo, CX - logo.width * s / 2, pick(200, 340) - logo.height * s / 2 + 46 * (1 - k), logo.width * s, logo.height * s); g.restore(); }
}
const ready = Promise.all([LOGO && logo.decode(), ...[500, 600, 700, 800].map((w) => document.fonts.load(`${w} 60px Sora`))]);
stage.draw(async (t) => {
  await ready; const b = t / BEAT + 1e-4, p = calm(b), m = fresh(b), kick = b >= WAKE ? beat(b) : 0; g.setTransform(SCALE, 0, 0, SCALE, 0, 0); g.imageSmoothingQuality = "high"; g.drawImage(light(3 + b * .32 + 1.6 * soft((b - WAKE) / 2), p, m, kick), 0, 0, W, H);
  const rim = (b >= WAKE ? AWAKE : BORED).rim, cheer = b >= HAPPY && b < 62 ? 1 : 0, cam = camera(b); if (b > BUTTON[0]) rings(b);
  const lookAt = (q, ring) => b >= KEVIN[0] && q !== KEV ? [KEV.x, KEV.y] : b >= ASK && b < SAID[8][0] ? [ASKS.x, ASKS.y] : b >= DOG + .8 && b < BUTTON[0] || ring > .5 && !q.dog ? [DOGGY.x, DOGGY.y] : [960, 240];
  for (let row = 0; row < 4; row++) { const close = clamp((cam.z - 1.15) / .4), off = close * clamp(Math.abs(row - cam.row)); if (row > cam.row && off > .5) continue; // nobody stands in front of a close view
    const to = off > .02 ? haze(cam.z) : g; to.save(); if (to !== g) to.scale(HAZE, HAZE); to.translate(CX, LOW + pick(0, 170 * swing(clamp((cam.z - 1) / .5)))); to.scale(near(cam.z), near(cam.z)); to.translate(-cam.x + Math.sin(b * .11) * 7 * row, -cam.y);
    CROWD.filter((q) => q.row === row).forEach((q) => { const ring = b > BUTTON[1] && b < HAPPY + 5 ? clamp((b - BUTTON[1] - Math.hypot(q.x - 960, (q.y - 452) / .62) / 420) / .5) * (1 - clamp((b - HAPPY - 4) / 1)) : 0; head(to, q, b, { rim, look: lookAt(q, ring), lit: q.dog ? 0 : ring, cheer: q === KEV ? 0 : cheer, power: p }); }); to.restore();
    if (to !== g) { g.globalAlpha = 1 - .5 * off; g.drawImage(mist, 0, 0, W, H); g.globalAlpha = 1; } }
  if (cam.z > 1.2) { const y0 = pick(60, 150), y1 = pick(500, 1000), s = g.createLinearGradient(0, y0, 0, y0 + y1); s.addColorStop(0, DARK + "00"); s.addColorStop(.35, DARK + "b0"); s.addColorStop(1, DARK + "00"); g.globalAlpha = clamp((cam.z - 1.2) / .3); g.fillStyle = s; g.fillRect(0, y0, W, y1); g.globalAlpha = 1; } if (b > BUTTON[0]) button(b);
  SAID.forEach((s) => { if (b >= s[0] && b < s[1]) speech(b, s); }); meter(b);
  if (b >= NAME[0]) { const up = swing((b - KEVIN[1]) / .6); if (up < 1) { g.save(); g.globalAlpha = 1 - up; title(b); if (b < TAG[1]) speech(b, [TAG[0], TAG[1], TAG[2]], pick(352, 620), pick(66, 96)); g.restore(); } }
  if (b > END - 1.2) { g.globalAlpha = clamp((b - END + 1.2) / 1.1); g.fillStyle = DARK; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
});

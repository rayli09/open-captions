// What the drop does, by the beat. Every picture is the mean of several moments, so quick changes run into each other like the liquid they are.
const film = document.getElementById("film"), W = SW, H = SH, ALL = innerWidth / W, logo = new Image(), g = film.getContext("2d"); film.width = innerWidth; film.height = innerHeight; if (LOGO) logo.src = `assets/${LOGO}`;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, bump = (x) => x > 0 && x < 1 ? Math.sin(Math.PI * x) : 0;
const back = (x) => { x = clamp(x) - 1; return 1 + 2.7 * x ** 3 + 1.7 * x ** 2; }, spring = (t) => t <= 0 ? 0 : 1 - Math.exp(-7.5 * t) * Math.cos(9.5 * t);
const FACES = ["base", "office", "pirate", "lawyer", "mum", "poet", "sleuth", "teen", "gps", "viking", "wine", "stars", "sport", "grandpa", "founder", "baby", "cat"], ready = Promise.all([LOGO && logo.decode(), ...FACES.map((f) => document.fonts.load(`800 60px ${f}`))]);
const FULL = Object.fromEntries(Object.entries(SHAPES).map(([n, s]) => { // every shape gets 22 parts; the spare ones wait inside the biggest
  const big = s.p.reduce((a, b) => a[2] + a[5] >= b[2] + b[5] ? a : b), p = Array.from({ length: PARTS }, (_, i) => { const q = s.p[i]; return q ? [q[0], q[1], q[6] ?? 0, q[2], q[3], q[4], q[6] ?? 0, q[5]] : [big[0], big[1], 0, big[2] * .5, big[3], big[4], 0, big[5] * .5]; });
  return [n, { p, box: s.box ?? [0, 0, 0, 0, 0], eyes: s.eyes.flat(), k: s.k ?? .05 }]; }));
const BIG = { drop: .74, desk: .78, ship: .58, scales: .66, teapot: .68, swan: .63, glass: .82, pad: .66, pin: .74, helmet: .66, wine: .74, moon: .82, horn: .6, gent: .66, rocket: .62, bottle: .72, cat: .68, cow: .66 };
if (TALL) for (const n in BIG) BIG[n] *= .63; const LOW = -.4, AT = (side) => TALL ? { x: 0, y: LOW * side } : { x: .86 * side, y: -.02 }; // wide: right or left. Tall: under the words or over them
const LINE = [...SAID.map(([a, z, n, side, paper, ink]) => ({ a, z, n, ...AT(side), paper, ink, s: BIG[n] })),
  ...REEL.map((n, i) => ({ a: 73 + i * STEP, z: 73 + (i + 1) * STEP, n, ...AT(1), paper: PAPER, ink: SAID.find((s) => s[2] === n)[5], s: BIG[n] })),
  { a: 79.5, z: 88, n: "drop", x: 0, y: pick(-.27, -.12), paper: PAPER, ink: DROP, s: pick(.42, .4) }, { a: 88, z: 91.5, n: "drop", ...AT(1), paper: PAPER, ink: DROP, s: BIG.drop }, { a: 91.5, z: 97, n: GUEST[0], ...AT(1), ...(TALL ? {} : { x: .8 }), paper: GUEST[1], ink: GUEST[2], s: pick(.62, .41) }], far = (o, l) => pick(Math.abs(o.x - l.x), Math.abs(o.y - l.y)) > .5;
const wob = (b, i, q) => Math.sin(b * 2.1 + i * 1.9 + q) * .5 + Math.sin(b * 1.3 + i * .8 + q * 2) * .5;
function state(b) {
  const i = Math.max(0, LINE.findLastIndex((l) => b >= l.a - 1e-6)), l = LINE[i], o = LINE[Math.max(0, i - 1)], t = b - l.a, quick = l.z - l.a < 1 ? 2.1 : 1, N = FULL[l.n], O = FULL[o.n], first = i === 0;
  const A = new Float32Array(PARTS * 4), B = new Float32Array(PARTS * 4), melt = first ? 0 : bump((t * quick) / .85);
  for (let j = 0; j < PARTS; j++) { const e = first ? 1 : spring((t * quick - .012 * j) * 1.25), m = N.p[j], n = O.p[j], sway = .012 + .05 * melt; for (let c = 0; c < 4; c++) { A[j * 4 + c] = mix(n[c], m[c], e) + (c < 2 ? sway * wob(b, j, c) : 0); B[j * 4 + c] = mix(n[4 + c], m[4 + c], e) + (c < 2 ? sway * wob(b, j, c + 3) : 0); } A[j * 4 + 3] = Math.max(.004, A[j * 4 + 3]); B[j * 4 + 3] = Math.max(.004, B[j * 4 + 3]); }
  const e = first ? 1 : spring(t * quick * 1.25), go = first ? 1 : soft(t * quick / .45), at = [mix(o.x, l.x, go) + pick(0, .22) * bump(t * quick / .45) * far(o, l), mix(o.y, l.y, go) + pick(.22, 0) * bump(t * quick / .45) * far(o, l)];
  const eyes = N.eyes.map((v, c) => mix(O.eyes[c], v, clamp(first ? 1 : soft(t * quick / .4)))), box = N.box.map((v, c) => Math.max(0, mix(O.box[c], v, e)) * 1);
  if (N.box[2] === 0 && t * quick > .5) box.fill(0); const say = quick > 1 ? 0 : bump(((t - .15) % 1) / .55) * (t > .15 && t < 2.6); // it speaks: a small hop on each beat
  let sx = 1; if (first) { const f = clamp(b / .55); at[1] = mix(2.2, l.y, f * f); if (b > .55) { const q = b - .55; sx = 1 + .32 * Math.exp(-3.4 * q) * Math.cos(q * 8.5); } }
  sx *= 1 + .035 * say; for (let j = 0; j < PARTS; j++) for (const v of [A, B]) { v[j * 4] *= sx; v[j * 4 + 1] /= sx; } for (let c = 0; c < 2; c++) { eyes[c * 3] *= sx; eyes[c * 3 + 1] /= sx; }
  const lids = { cat: .34, desk: .3, pad: .26, wine: .2, moon: .1, scales: .14, glass: .08 }, lid0 = lids[l.n] ?? 0, blink = bump(((b + 1.4) % 3.7) / .4), side = -Math.sign(pick(l.x, -l.y)), look = l.n === "drop" && b > 80 && b < 88 ? [0, .8] : TALL ? [.2 * wob(b, 2, 1), t > .3 ? -.7 * side : 0] : [.75 * side * (t > .3 ? 1 : 0) || 0, .12 + .1 * wob(b, 2, 1)];
  return { A, B, E: [eyes[0], eyes[1], 0, eyes[2], eyes[3], eyes[4], 0, eyes[5]], look, box, k: N.k + .34 * melt, at, scale: mix(o.s, l.s, go) * (1 + .02 * say), turn: .05 * wob(b * .7, 5, 0) + (l.n === "scales" || l.n === "cow" ? 0 : .04 * Math.sin(b * Math.PI)) + (l.n === "cow" ? 0 : 0) + (first ? 0 : -.5 * side * bump(t * quick / .5) * far(o, l) * .5),
    lid: Math.max(clamp(mix(lids[o.n] ?? 0, lid0, soft(t / .4))), blink), paper: rgb(l.paper), paper0: rgb(o.paper), ink: rgb(l.ink).map((v, c) => mix(rgb(o.ink)[c], v, soft(t * quick / .35))), wipe: first ? 9 : Math.max(0, clamp(t * quick / .62) ** 1.4 - .02) + (t > .62 ? 2 : 0), from: [at[0], at[1]] };
}
function put(text, x, y, size, face, color, k, side = "left") { // a line that jumps into its place
  if (k <= 0) return; const p = back(k); g.save(); g.globalAlpha = clamp(k * 5); g.font = `800 ${size}px ${face}`; g.letterSpacing = face === "base" ? `${-.03 * size}px` : "0px"; g.textAlign = side; g.fillStyle = color; g.translate(x, y + size * .28 * (1 - p)); g.scale(.86 + .14 * p, .86 + .14 * p); g.fillText(text, 0, 0); g.restore();
}
const LEAD = { poet: .98, pirate: .92, teen: .72, baby: .84, sport: 1.12, gps: 1.25, sleuth: 1.15, grandpa: 1.2, cat: .92, mum: .95, viking: 1.12, wine: .92 };
const width = (w, size, face = "base") => { g.font = `800 ${size}px ${face}`; g.letterSpacing = face === "base" ? `${-.03 * size}px` : "0px"; return g.measureText(w).width; }, fit = (w, size, most) => Math.min(size, size * most / width(w, size));
function words(b) {
  const l = SAID.find(([a, z]) => b >= a && b < z);
  if (l) { const [a, , , side, , , who, lines, face, asked, color] = l, t = b - a, x = pick(side > 0 ? 130 : 1000, 80), room = pick(side > 0 ? 800 : 790, 920), size = asked * pick(1, Math.min(1.45, 560 / asked / lines.length / (LEAD[face] ?? 1.04), room / Math.max(...lines.map((w) => width(w, asked, face))))), high = size * (LEAD[face] ?? 1.04), top = pick(560, side > 0 ? 500 : 1430) - (lines.length - 1) * high / 2 + size * .3 + (who ? 40 : 0);
    if (who) { const k = (t - .12) / .3, p = back(k); if (k > 0) { g.save(); g.font = "800 50px base"; g.letterSpacing = "-1px"; const w = g.measureText(who).width + 60, y = top - size * .78 - 118; g.translate(x, y + 40); g.scale(p, p); g.fillStyle = color; g.beginPath(); g.roundRect(0, -40, w, 80, 40); g.fill(); g.fillStyle = l[4]; g.textAlign = "left"; g.fillText(who, 30, 17); g.restore(); } }
    g.font = `800 ${size}px ${face}`; const less = Math.min(1, room / Math.max(...lines.map((w) => g.measureText(w).width))); const step = face === "baby" ? .8 : a === 0 ? .3 : .24, first = a === 0 ? .75 : who ? .4 : .2; lines.forEach((w, i) => put(w, x, top + i * high, size * less, face, color, (t - first - i * step) / .3)); }
  if (b >= 73.2 && b < 79.5) { const most = pick(800, 920), z = Math.min(...ONCE.map((w) => fit(w, pick(126, 160), most))); put(ONCE[0], pick(130, 80), pick(520, 430), z, "base", DARK, (b - 73.2) / .35); put(ONCE[1], pick(130, 80), pick(660, 600), z, "base", STRONG, (b - 75) / .35); }
  if (b >= 79.7 && b < 88) { const k = (b - 79.7) / .4, p = back(k); if (!LOGO) put(NAME, W / 2, pick(330, 560), fit(NAME, 330, pick(1700, 940)), "base", STRONG, k, "center"); else if (k > 0) { const z = Math.min(pick(1100, 900) / logo.width, pick(230, 300) / logo.height) * (.86 + .14 * p); g.globalAlpha = clamp(k * 5); g.drawImage(logo, W / 2 - logo.width * z / 2, pick(230, 460) - logo.height * z / 2, logo.width * z, logo.height * z); g.globalAlpha = 1; }
    if (TALL) TAG.forEach((w, i) => put(w, W / 2, 1580 + i * 120, Math.min(...TAG.map((w) => fit(w, 104, 940))), "base", i ? STRONG : DARK, (b - 81.2 - 2 * i) / .35, "center")); else { const z = fit(TAG.join(" "), 96, 1760), w = width(TAG.join(" "), z), w0 = width(`${TAG[0]} `, z); put(TAG[0], 960 - w / 2, 992, z, "base", DARK, (b - 81.2) / .35); put(TAG[1], 960 - w / 2 + w0, 992, z, "base", STRONG, (b - 83.2) / .35); } }
  LAST.forEach((lines, j) => { if (j ? b < 91.6 : b < 88 || b >= 91.5) return; const z = Math.min(...lines.map((w) => fit(w, pick(180, 215), pick(800, 920)))); lines.forEach((w, i) => put(w, pick(130, 80), pick(560, 420) + i * pick(190, 220), z, "base", DARK, (b - (j ? 91.9 : 88.3) - i * .25) / .3)); });
}
const pot = Object.assign(document.createElement("canvas"), { width: film.width, height: film.height }), FINE = innerWidth > 1000; let paint;
stage.draw(async (t) => {
  await ready; paint ??= liquid(pot); const n = Math.floor(t * 30 + 1e-3); g.setTransform(1, 0, 0, 1, 0, 0);
  const since = n / 11 - LINE.findLast((l) => n / 11 >= l.a - .05).a, MANY = FINE ? (since < .7 ? 36 : 8) : 3; // the new paper runs fast, it needs more moments
  for (let i = 0; i < MANY; i++) { const f = state(Math.max(0, (n + (i + .5) / MANY * .6 - .3) / 11)); paint(f, [((i * .7549) % 1) - .5, ((i * .5698) % 1) - .5]); g.globalAlpha = 1 / (i + 1); g.drawImage(pot, 0, 0); }
  g.globalAlpha = 1; g.setTransform(ALL, 0, 0, ALL, 0, 0); words(n / 11);
});

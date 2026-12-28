// What the drop does, by the beat. Every picture is the mean of several moments, so quick changes run into each other like the liquid they are.
const film = document.getElementById("film"), W = 1920, H = 1080, ALL = innerWidth / W, g = film.getContext("2d"); film.width = innerWidth; film.height = innerHeight;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, bump = (x) => x > 0 && x < 1 ? Math.sin(Math.PI * x) : 0;
const back = (x) => { x = clamp(x) - 1; return 1 + 2.7 * x ** 3 + 1.7 * x ** 2; }, spring = (t) => t <= 0 ? 0 : 1 - Math.exp(-7.5 * t) * Math.cos(9.5 * t);
const FACES = ["base", "office", "pirate", "lawyer", "mum", "poet", "sleuth", "teen", "gps", "viking", "wine", "stars", "sport", "grandpa", "founder", "baby", "cat"], ready = Promise.all(FACES.map((f) => document.fonts.load(`800 60px ${f}`)));
const FULL = Object.fromEntries(Object.entries(SHAPES).map(([n, s]) => { // every shape gets 22 parts; the spare ones wait inside the biggest
  const big = s.p.reduce((a, b) => a[2] + a[5] >= b[2] + b[5] ? a : b), p = Array.from({ length: PARTS }, (_, i) => { const q = s.p[i]; return q ? [q[0], q[1], q[6] ?? 0, q[2], q[3], q[4], q[6] ?? 0, q[5]] : [big[0], big[1], 0, big[2] * .5, big[3], big[4], 0, big[5] * .5]; });
  return [n, { p, box: s.box ?? [0, 0, 0, 0, 0], eyes: s.eyes.flat(), k: s.k ?? .05 }]; }));
const BIG = { drop: .74, desk: .78, ship: .58, scales: .66, teapot: .68, swan: .63, glass: .82, pad: .66, pin: .74, helmet: .66, wine: .74, moon: .82, horn: .6, gent: .66, rocket: .62, bottle: .72, cat: .68, cow: .66 };
const LINE = [...SAID.map(([a, z, n, side, paper, ink]) => ({ a, z, n, x: .86 * side, y: -.02, paper, ink, s: BIG[n] })),
  ...REEL.map((n, i) => ({ a: 73 + i * STEP, z: 73 + (i + 1) * STEP, n, x: .86, y: -.02, paper: "#ffe9c9", ink: SAID.find((s) => s[2] === n)[5], s: BIG[n] })),
  { a: 79.5, z: 88, n: "drop", x: 0, y: -.27, paper: "#ffe9c9", ink: "#ff5a36", s: .42 }, { a: 88, z: 91.5, n: "drop", x: .86, y: -.02, paper: "#ffe9c9", ink: "#ff5a36", s: .74 }, { a: 91.5, z: 97, n: "cow", x: .8, y: -.02, paper: "#bfe6ff", ink: "#fbf6f0", s: .62 }];
const wob = (b, i, q) => Math.sin(b * 2.1 + i * 1.9 + q) * .5 + Math.sin(b * 1.3 + i * .8 + q * 2) * .5;
function state(b) {
  const i = Math.max(0, LINE.findLastIndex((l) => b >= l.a - 1e-6)), l = LINE[i], o = LINE[Math.max(0, i - 1)], t = b - l.a, quick = l.z - l.a < 1 ? 2.1 : 1, N = FULL[l.n], O = FULL[o.n], first = i === 0;
  const A = new Float32Array(PARTS * 4), B = new Float32Array(PARTS * 4), melt = first ? 0 : bump((t * quick) / .85);
  for (let j = 0; j < PARTS; j++) { const e = first ? 1 : spring((t * quick - .012 * j) * 1.25), m = N.p[j], n = O.p[j], sway = .012 + .05 * melt; for (let c = 0; c < 4; c++) { A[j * 4 + c] = mix(n[c], m[c], e) + (c < 2 ? sway * wob(b, j, c) : 0); B[j * 4 + c] = mix(n[4 + c], m[4 + c], e) + (c < 2 ? sway * wob(b, j, c + 3) : 0); } A[j * 4 + 3] = Math.max(.004, A[j * 4 + 3]); B[j * 4 + 3] = Math.max(.004, B[j * 4 + 3]); }
  const e = first ? 1 : spring(t * quick * 1.25), go = first ? 1 : soft(t * quick / .45), at = [mix(o.x, l.x, go), mix(o.y, l.y, go) + .22 * bump(t * quick / .45) * (Math.abs(o.x - l.x) > .5)];
  const eyes = N.eyes.map((v, c) => mix(O.eyes[c], v, clamp(first ? 1 : soft(t * quick / .4)))), box = N.box.map((v, c) => Math.max(0, mix(O.box[c], v, e)) * 1);
  if (N.box[2] === 0 && t * quick > .5) box.fill(0); const say = quick > 1 ? 0 : bump(((t - .15) % 1) / .55) * (t > .15 && t < 2.6); // it speaks: a small hop on each beat
  let sx = 1; if (first) { const f = clamp(b / .55); at[1] = mix(2.2, -.02, f * f); if (b > .55) { const q = b - .55; sx = 1 + .32 * Math.exp(-3.4 * q) * Math.cos(q * 8.5); } }
  sx *= 1 + .035 * say; for (let j = 0; j < PARTS; j++) for (const v of [A, B]) { v[j * 4] *= sx; v[j * 4 + 1] /= sx; } for (let c = 0; c < 2; c++) { eyes[c * 3] *= sx; eyes[c * 3 + 1] /= sx; }
  const lids = { cat: .34, desk: .3, pad: .26, wine: .2, moon: .1, scales: .14, glass: .08 }, lid0 = lids[l.n] ?? 0, blink = bump(((b + 1.4) % 3.7) / .4), side = -Math.sign(l.x), look = l.n === "drop" && b > 80 && b < 88 ? [0, .8] : [.75 * side * (t > .3 ? 1 : 0) || 0, .12 + .1 * wob(b, 2, 1)];
  return { A, B, E: [eyes[0], eyes[1], 0, eyes[2], eyes[3], eyes[4], 0, eyes[5]], look, box, k: N.k + .34 * melt, at, scale: mix(o.s, l.s, go) * (1 + .02 * say), turn: .05 * wob(b * .7, 5, 0) + (l.n === "scales" || l.n === "cow" ? 0 : .04 * Math.sin(b * Math.PI)) + (l.n === "cow" ? 0 : 0) + (first ? 0 : -.5 * side * bump(t * quick / .5) * (Math.abs(o.x - l.x) > .5) * .5),
    lid: Math.max(clamp(mix(lids[o.n] ?? 0, lid0, soft(t / .4))), blink), paper: rgb(l.paper), paper0: rgb(o.paper), ink: rgb(l.ink).map((v, c) => mix(rgb(o.ink)[c], v, soft(t * quick / .35))), wipe: first ? 9 : Math.max(0, clamp(t * quick / .62) ** 1.4 - .02) + (t > .62 ? 2 : 0), from: [at[0], at[1]] };
}
function put(text, x, y, size, face, color, k, side = "left") { // a line that jumps into its place
  if (k <= 0) return; const p = back(k); g.save(); g.globalAlpha = clamp(k * 5); g.font = `800 ${size}px ${face}`; g.letterSpacing = face === "base" ? `${-.03 * size}px` : "0px"; g.textAlign = side; g.fillStyle = color; g.translate(x, y + size * .28 * (1 - p)); g.scale(.86 + .14 * p, .86 + .14 * p); g.fillText(text, 0, 0); g.restore();
}
const TALL = { poet: .98, pirate: .92, teen: .72, baby: .84, sport: 1.12, gps: 1.25, sleuth: 1.15, grandpa: 1.2, cat: .92, mum: .95, viking: 1.12, wine: .92 };
function words(b) {
  const l = SAID.find(([a, z]) => b >= a && b < z);
  if (l) { const [a, , , side, , , who, lines, face, size, color] = l, t = b - a, x = side > 0 ? 130 : 1000, high = size * (TALL[face] ?? 1.04), top = 560 - (lines.length - 1) * high / 2 + size * .3 + (who ? 40 : 0);
    if (who) { const k = (t - .12) / .3, p = back(k); if (k > 0) { g.save(); g.font = "800 50px base"; g.letterSpacing = "-1px"; const w = g.measureText(who).width + 60, y = top - size * .78 - 118; g.translate(x, y + 40); g.scale(p, p); g.fillStyle = color; g.beginPath(); g.roundRect(0, -40, w, 80, 40); g.fill(); g.fillStyle = l[4]; g.textAlign = "left"; g.fillText(who, 30, 17); g.restore(); } }
    g.font = `800 ${size}px ${face}`; const fit = Math.min(1, (side > 0 ? 800 : 790) / Math.max(...lines.map((w) => g.measureText(w).width))); const step = face === "baby" ? .8 : a === 0 ? .3 : .24, first = a === 0 ? .75 : who ? .4 : .2; lines.forEach((w, i) => put(w, x, top + i * high, size * fit, face, color, (t - first - i * step) / .3)); }
  if (b >= 73.2 && b < 79.5) { put("One sentence.", 130, 520, 126, "base", DARK, (b - 73.2) / .35); put("Every voice.", 130, 660, 126, "base", "#e0402a", (b - 75) / .35); }
  if (b >= 79.7 && b < 88) { put(NAME, 960, 330, 330, "base", "#e0402a", (b - 79.7) / .4, "center"); g.font = "800 96px base"; g.letterSpacing = "-2.88px"; const w = g.measureText(`${TAG[0]} ${TAG[1]}`).width, w0 = g.measureText(`${TAG[0]} `).width; put(TAG[0], 960 - w / 2, 992, 96, "base", DARK, (b - 81.2) / .35); put(TAG[1], 960 - w / 2 + w0, 992, 96, "base", "#e0402a", (b - 83.2) / .35); }
  if (b >= 88 && b < 91.5) LAST[0].forEach((w, i) => put(w, 130, 560 + i * 190, 180, "base", DARK, (b - 88.3 - i * .25) / .3)); if (b >= 91.6) LAST[1].forEach((w, i) => put(w, 130, 560 + i * 190, 180, "base", DARK, (b - 91.9 - i * .25) / .3));
}
const pot = Object.assign(document.createElement("canvas"), { width: film.width, height: film.height }), FINE = innerWidth > 1000; let paint;
stage.draw(async (t) => {
  await ready; paint ??= liquid(pot); const n = Math.floor(t * 30 + 1e-3); g.setTransform(1, 0, 0, 1, 0, 0);
  const since = n / 11 - LINE.findLast((l) => n / 11 >= l.a - .05).a, MANY = FINE ? (since < .7 ? 36 : 8) : 3; // the new paper runs fast, it needs more moments
  for (let i = 0; i < MANY; i++) { const f = state(Math.max(0, (n + (i + .5) / MANY * .6 - .3) / 11)); paint(f, [((i * .7549) % 1) - .5, ((i * .5698) % 1) - .5]); g.globalAlpha = 1 / (i + 1); g.drawImage(pot, 0, 0); }
  g.globalAlpha = 1; g.setTransform(ALL, 0, 0, ALL, 0, 0); words(n / 11);
});

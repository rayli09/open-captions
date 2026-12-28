// ---------------------------------------------------------------- the film

// One small moth leads the way down one long page. The bass falls on b(0), b(1), ..., the short notes half way between them.
const BEAT = 60 / 135, b = (k) => .222 + k * BEAT, END = 29.8;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ASKED = [["the taxi?", YELLOW], ["the lunch?", "#ff9d5c"], ["the ink?", "#4fb7f5"], ["the cake?", PINK], ["the hotel?", "#b48cff"], ["the duck?", YELLOW], ["that plant?", "#59c08a"], ["that plant?", "#59c08a"]];

const FLAPS = [...Array(12)].map((_, i) => (i / 11).toFixed(2));
let THING;
const load = (name) => new Promise((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = no; i.src = `assets/pictures/${name}.webp`; });
async function ready() {
  await Promise.all([document.fonts.load("90px Bagel"), document.fonts.load("600 40px Fig"), document.fonts.load("500 20px Martian")]);
  const paper = SHOPS.map((_, n) => receipt(n, 430 + n % 3 * 40)), moth = {}, jobs = [];
  const add = (n) => jobs.push(load(n).then((i) => { moth[n] = i; }));
  for (const v of [0, 1]) { for (const f of FLAPS) add(`wings-${v}-${f}`); for (const fat of ["0", "0.35", "0.7", "1"]) for (const face of ["shut", "open", "happy"]) add(`body-${v}-${fat}-${face}`); }
  for (const f of FLAPS) add(`big-wings-0-${f}`); for (const n of ["0-shut", "0-open", "0.35-shut", "0.35-open", "0.35-happy"]) add(`big-body-0-${n}`);
  await Promise.all(jobs);
  THING = { paper, night: paper.map((p) => sheet(p.width, p.height, (c) => { c.drawImage(p, 0, 0); c.globalCompositeOperation = "source-atop"; c.fillStyle = "rgba(40,34,92,.5)"; c.fillRect(0, 0, p.width, p.height); })), near: paper.map((p) => blurred(p, 9)), far: paper.map((p) => blurred(p, 4)), lamp: lamp(), box: shoebox(), file: FILE.map((d) => d()), tool: stampTool(), stamp: stamped(), dish: DISHES.map((d) => d()), moth };
}

const put = (c, pic, x, y, k = 1, turn = 0, sx = 1) => { c.save(); c.translate(x, y); c.rotate(turn); c.scale(k * sx, k); c.drawImage(pic, -pic.width / 2, -pic.height / 2); c.restore(); };
const fill = (colour) => { g.fillStyle = colour; g.fillRect(0, 0, 1920, 1080); };
/** Words that jump up one after the other. */
const jump = (words, x, y, size, colour, t, at, { gap = BEAT / 4, align = "left", ...rest } = {}) => { const all = words.split(" "), space = size * .24, w = all.map((q) => wide(q, size)); let p = align === "center" ? x - (w.reduce((s, q) => s + q, 0) + space * (all.length - 1)) / 2 : x; all.forEach((q, i) => { const k = spring(t - at - i * gap, 15, 9); if (k > 0) { g.save(); g.translate(p + w[i] / 2, y + 90 * (1 - k)); g.rotate((1 - k) * .12); say(g, q, 0, 0, size, colour, { align: "center", ...rest }); g.restore(); } p += w[i] + space; }); };
/** A receipt with bites taken out of it from above. */
const nibbled = (n, bites, sure = 5) => sheet(340, THING.paper[n].height, (c) => { const p = THING.paper[n]; c.drawImage(p, 0, 0); c.globalCompositeOperation = "destination-out"; const d = dice(n * 77 + 5); for (let i = 0; i < bites; i++) { const row = Math.floor(i / 2), x = 85 + (i % 2) * 170 + d() * 20; bitten(c, x, 10 + row * p.height / sure * 1.05 + d() * 20, 112, d() * 6, 9); c.fill(); } });
const nibbles = new Map(), eaten = (n, k) => { const key = n + "/" + k; if (!nibbles.has(key)) nibbles.set(key, k ? nibbled(n, k) : THING.paper[n]); return nibbles.get(key); };

// ---------------------------------------------------------------- the moth: when, where, how big, how fat, which face, which way
// [time, x, y, size, fat, face, view (0 to us, 1 to the right, -1 to the left)]
const WAY = [
  [0, 2080, 240, .62, 0, "shut", -1], [b(1.2), 1740, 330, .62, 0, "shut", -1], [b(2), 1300, 520, .66, 0, "shut", -1], [b(2.8), 1180, 300, .6, 0, "shut", 1], [b(3.6), 1560, 220, .56, 0, "shut", 1], [b(4.4), 1730, 460, .64, 0, "shut", -1], [b(5.2), 1440, 600, .7, 0, "open", -1], [b(6), 1300, 560, .8, 0, "happy", 0], [b(6.7), 1180, 560, 1.0, 0, "open", 0], [b(7.3), 960, 560, 1.75, 0, "open", 0], [b(8), 960, 640, 1.2, 0, "open", 0],
  [b(8.8), 1590, 800, .78, 0, "happy", -1], [b(10), 1560, 850, .8, 0, "happy", 0], [b(11.3), 1590, 820, .8, 0, "open", -1],
  [b(12), 300, 470, .7, 0, "shut", 1], [b(12.5), 520, 420, .7, 0, "shut", 1], [b(13.5), 830, 400, .7, 0, "shut", 1], [b(14.5), 1090, 420, .7, 0, "shut", 1], [b(15.4), 1700, 470, .74, 0, "happy", -1], [b(16), 1720, 600, .74, 0, "shut", -1],
  [b(17), 1600, 760, .74, 0, "shut", -1], [b(18), 1620, 790, .74, 0, "open", -1], [b(19.3), 1560, 780, .8, 0, "shut", -1], [b(19.8), 200, 560, .9, 0, "open", 1],
  [b(20.5), 330, 420, .95, 0, "open", 1], [b(21), 560, 640, .95, 0, "happy", 1], [b(21.5), 800, 420, .95, .35, "open", 1], [b(22), 1060, 640, .95, .35, "happy", 1], [b(22.5), 1330, 430, .95, .35, "open", 1], [b(23), 1560, 620, 1.0, .35, "happy", 1], [b(23.5), 1200, 560, 1.4, .35, "open", 0], [b(24), 960, 560, 2.3, .35, "open", 0],
  [b(29.5), 960, 600, 2.3, .35, "happy", 0], [b(30.3), 160, 520, .95, .35, "shut", 1], [b(31), 270, 600, .95, .35, "open", 1], [b(32), 480, 600, .95, .35, "open", 1], [b(33), 690, 600, .95, .35, "open", 1], [b(34), 900, 600, .95, .35, "open", 1], [b(34.5), 1005, 600, .95, .7, "open", 1], [b(36), 1320, 600, .95, .7, "open", 1], [b(37.2), 1572, 590, .95, .7, "happy", 1],
  [b(38.2), 500, 260, .8, .7, "open", -1], [b(39), 440, 330, .8, .7, "open", -1], [b(43), 440, 800, .8, .7, "open", -1], [b(43.8), 760, 900, .8, .7, "happy", 1],
  [b(44.4), 1180, 560, .72, .7, "open", 1], [b(45), 1500, 640, .72, .7, "open", 1], [b(45.5), 1240, 720, .72, .7, "open", -1], [b(46), 1560, 800, .72, .7, "open", 1], [b(46.6), 1300, 860, .76, .7, "open", -1], [b(47.3), 1480, 400, .82, 1, "happy", 0],
  [b(48.3), 1500, 330, .8, 1, "shut", -1], [b(49.2), 1510, 350, .8, 1, "shut", -1], [b(50.2), 1500, 330, .85, 1, "happy", 0], [b(51.4), 1540, 300, .85, 1, "happy", 0],
  [b(52), 330, 460, .72, 1, "open", 1], [b(53.5), 1590, 460, .72, 1, "open", 1], [b(54), 1620, 790, .72, 1, "open", -1], [b(55.5), 330, 790, .72, 1, "open", -1], [b(56.1), 700, -260, 1.0, 1, "happy", 0],
  [b(57.4), 1010, -330, 1.25, 1, "happy", 0], [b(58), 1010, 236, 1.25, 1, "happy", 0], [END + 1, 1010, 236, 1.25, 1, "happy", 0],
];
const LAND = b(58);
function moth(t) {
  let i = 0; while (i < WAY.length - 2 && WAY[i + 1][0] <= t) i++;
  const p = WAY[Math.max(0, i - 1)], q = WAY[i], r = WAY[i + 1], s = WAY[Math.min(WAY.length - 1, i + 2)], u = part(t, q[0], r[0]), long = r[0] - q[0];
  const go = (n) => { if (t >= b(57.4)) return mix(q[n], r[n], u * u); const m0 = (r[n] - p[n]) / Math.max(.1, r[0] - p[0]) * long * .55, m1 = (s[n] - q[n]) / Math.max(.1, s[0] - q[0]) * long * .55, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * q[n] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * r[n] + (u3 - u2) * m1; };
  const still = t > LAND ? 0 : 1; return { x: go(1), y: go(2) + still * Math.sin((t - .222) / BEAT * Math.PI) * 11 * go(3), size: go(3), fat: q[4], face: q[5], view: q[6], since: t - q[0], grew: i && WAY[i - 1][4] !== q[4] ? t - q[0] : 9 };
}
const CRUMBS = [PAPER, PAPER, YELLOW, PINK, "#ffe9a0"];
function drawMoth(t) {
  // paper crumbs and wing dust fall behind it
  const d0 = Math.floor(t / .016); for (let n = d0 - 42; n <= d0; n++) { const at = n * .016; if (at < .1 || at > LAND) continue; const d = dice(n * 7919 + 13), age = t - at, m = moth(at), a = 1 - age / .67; if (a <= 0) continue; for (let j = 0; j < 3; j++) d(); const s = (5 + d() * 13) * (.4 + .6 * a) * Math.min(1.3, m.size), x = m.x + (d() - .5) * 150 * m.size, y = m.y + (d() - .3) * 130 * m.size + age * age * 420; g.save(); g.translate(x, y); g.rotate(d() * 6 + age * 5); g.globalAlpha = Math.min(1, a * 2); g.fillStyle = CRUMBS[Math.floor(d() * 5)]; g.fillRect(-s / 2, -s / 2, s, s * (.5 + d() * .5)); g.restore(); }
  const m = moth(t), n = moth(t + .02), v = moth(t - .02), vx = (n.x - v.x) / .04, calm = t > LAND, big = m.size > 1.5 && m.fat < .5;
  const chew = m.face === "open" && Math.floor(t / (BEAT / 2)) % 2 ? "shut" : m.face, view = big ? 0 : Math.abs(m.view), fat = String(m.fat);
  // one stroke of the wings to two beats: calm to look at, and it never flickers
  const at = calm ? 3.4 : .4 + 7.4 * (.5 - .5 * Math.cos((t - .222) / BEAT * Math.PI)), low = Math.min(10, Math.floor(at)), pre = big ? "big-" : "", body = THING.moth[`${pre}body-${view}-${fat}-${chew}`], wing = (k) => THING.moth[`${pre}wings-${view}-${FLAPS[k]}`];
  const pop = 1 + .16 * Math.exp(-7 * m.grew) * Math.cos(20 * m.grew);
  const hit = t - LAND, squash = calm ? 1 - .34 * Math.exp(-6 * hit) * Math.cos(17 * hit) : 1, burp = t - 28.62, puff = burp > 0 ? Math.exp(-9 * burp) * Math.sin(burp * 34) * .07 : 0;
  const mouth = !calm ? "" : burp > 0 && burp < .3 || (t > b(60.4) && t < b(61.5)) || (t > b(61.75) && t < b(62)) ? "open" : t > b(59.6) && t < b(62.4) ? "shut" : "happy", face = mouth ? THING.moth[`body-0-${fat}-${mouth}`] : body, w = 560 * m.size * (big ? 1 : 1.12);
  g.save(); g.translate(m.x, m.y); if (!calm) { g.globalAlpha = .13; g.fillStyle = "#120d2c"; g.filter = "blur(14px)"; g.beginPath(); g.ellipse(10, 175 * m.size, 95 * m.size * (1 + m.fat * .5), 17 * m.size, 0, 0, TAU); g.fill(); g.filter = "none"; g.globalAlpha = 1; }
  g.rotate(clamp(vx / 5200, -.42, .42)); const foot = 170 * m.size; if (calm) g.translate(0, foot); g.scale((m.view < 0 ? -1 : 1) * pop * (calm ? 2 - squash - puff : 1), pop * (squash + puff)); if (calm) g.translate(0, -foot); g.drawImage(wing(low), -w / 2, -w / 2, w, w); if (at > low) { g.globalAlpha = at - low; g.drawImage(wing(low + 1), -w / 2, -w / 2, w, w); g.globalAlpha = 1; } g.drawImage(face, -w / 2, -w / 2, w, w); g.restore();
}

// ---------------------------------------------------------------- the scenes: [starts at beat, comes by "scroll" or through a "hole", draw]
const rows = [[0, "Travel"], [1, "Food"], [2, "Office"], [3, "Travel"], [4, "Office"], [5, "Team"], [6, "Food"], [7, "Team?"]];
const SCENES = [
  [0, "scroll", (t) => {
    fill(NIGHT); const lit = .82 + .18 * spring(t - .05, 30, 9), l = g.createRadialGradient(1440, 330, 30, 1440, 560, 980); l.addColorStop(0, "rgba(255,226,140,.62)"); l.addColorStop(.35, "rgba(255,190,110,.24)"); l.addColorStop(1, "rgba(255,180,120,0)"); g.globalAlpha = lit; g.fillStyle = l; g.fillRect(0, 0, 1920, 1080);
    const cone = g.createLinearGradient(0, 300, 0, 1000); cone.addColorStop(0, "rgba(255,240,180,.42)"); cone.addColorStop(1, "rgba(255,230,160,.06)"); g.fillStyle = cone; g.beginPath(); g.moveTo(1270, 300); g.lineTo(1610, 300); g.lineTo(1900, 1010); g.lineTo(980, 1010); g.fill(); g.globalAlpha = 1;
    g.fillStyle = "#2b2550"; g.fillRect(0, 1000, 1920, 80); g.fillStyle = "rgba(255,226,150,.35)"; g.beginPath(); g.ellipse(1440, 1012, 520, 26, 0, 0, TAU); g.fill(); g.fillStyle = "#2b2550"; g.fillRect(0, 1030, 1920, 60);
    const d = dice(12); for (let i = 0; i < 15; i++) { const n = i % 10, x = 1170 + (i % 8) * 76 + d() * 30, a = (d() - .5) * .8, bob = Math.sin(t * 5 + i) * 4, up = 40 * Math.exp(-6 * Math.abs(((t - .222) % BEAT))) * (i % 3 === Math.floor((t - .222) / BEAT) % 3 ? 1 : 0); put(g, THING.paper[n], x, 760 + d() * 90 + bob - up, .62, a); }
    put(g, THING.box, 1440, 860, .98); put(g, THING.lamp, 1440, 170 + 0, 1, Math.sin(t * 2.4) * .02);
    const k = Math.floor((t - .222) / BEAT), i = clamp(k, 0, 7), at = b(i), q = spring(t - at, 18, 11), [word, colour] = ASKED[i];
    jump("Where is the", 130, 400, 128, CREAM, t, -.12, { gap: .05 }); jump("receipt for", 130, 540, 128, CREAM, t, 0, { gap: .05 }); const w = wide(word, 128); if (t > .2) { g.save(); g.translate(130 + w / 2, 660); g.rotate(-.02 + (1 - q) * .08); g.scale(mix(.7, 1, q), mix(.4, 1, q)); g.fillStyle = colour; box(g, -w / 2 - 34, -88, w + 68, 164, 44); g.fill(); say(g, word, 0, 42, 128, INK, { align: "center" }); g.restore(); }
  }],
  [8, "hole", (t) => {
    fill(CREAM); const u = t - b(7.6), fall = (list, n, seed, k, speed) => { const d = dice(seed); for (let i = 0; i < n; i++) { const x = 60 + d() * 1800, y0 = -d() * 1500 - 100, a = d() * 6, spin = (d() - .5) * 3, y = y0 + u * (speed + d() * 300); put(g, list[Math.floor(d() * 10)], x, y, k, a + spin * u, Math.cos(u * 3 + i)); } };
    fall(THING.far, 9, 31, .5, 1150); fall(THING.paper, 7, 57, .7, 1300); const q = spring(t - b(9), 14, 9);
    jump("You kept", 960, 500, 190, INK, t, b(8.1), { align: "center", gap: BEAT / 2 }); if (q > 0) { const w = wide("every one.", 190); g.fillStyle = YELLOW; g.save(); g.translate(960, 660); g.rotate(-.015); box(g, -w / 2 - 34, -98, (w + 68) * Math.min(1, q), 180, 30); g.fill(); g.restore(); } jump("every one.", 960, 720, 190, INK, t, b(9), { align: "center", gap: BEAT / 2 });
    // the nearest ones fall past at the sides, so the words stay readable
    { const d = dice(91); for (let i = 0; i < 4; i++) { const side = i % 2, x = (side ? 1700 : 40) + d() * 190, y = -300 - d() * 1700 + u * (2100 + d() * 400); put(g, THING.near[Math.floor(d() * 10)], x, y, 1.3, d() * 6 + u * 2); } }
  }],
  [12, "scroll", (t) => {
    fill(CREAM); jump("Now you have to", 960, 260, 104, INK, t, b(11.9), { align: "center", gap: .07 }); const X = [600, 860, 1050, 1370], Y = [650, 620, 620, 672], A = [-.05, .07, -.04, .05];
    THING.file.forEach((p, i) => { const at = b(12 + i) + BEAT / 2, k = t - at + .2; if (k <= 0) return; const fell = Math.min(1, (k / .2) ** 2), h = Math.max(0, t - at), hop = h > 0 ? Math.abs(Math.sin(h * 11)) * Math.exp(-7 * h) * 60 : 0, later = i < 3 ? Math.exp(-9 * Math.max(0, t - b(13 + i) - BEAT / 2)) * (t > b(13 + i) + BEAT / 2 ? 16 : 0) : 0; g.fillStyle = "rgba(34,27,58,.14)"; g.beginPath(); g.ellipse(X[i], 885, p.width * .42 * fell, 14, 0, 0, TAU); g.fill(); put(g, p, X[i], mix(-500, Y[i], fell) - hop - later, 1, A[i] + (1 - fell) * .5 + Math.sin(h * 14) * Math.exp(-6 * h) * .08); });
  }],
  [16, "scroll", (t) => {
    fill(PINK); const u = t - b(16), ring = (words, r, size, speed, colour) => { g.save(); g.translate(960, 470); g.rotate(u * speed); g.font = `${size}px Bagel`; g.textAlign = "center"; g.fillStyle = colour; const n = Math.floor(TAU * r / (size * .56)), all = words.repeat(9).slice(0, Math.round(n / words.length) * words.length || n); for (let i = 0; i < all.length; i++) { g.save(); g.rotate(i / all.length * TAU); g.fillText(all[i], 0, -r); g.restore(); } g.restore(); };
    ring("wrong date · too blurry · page 2 of 1 · ", 860, 92, .13, "#ff6585"); ring("please send it again · ", 690, 84, -.16, "#ff7592"); ring("missing receipt · ", 530, 78, .2, "#ff8aa2");
    const hits = [b(17), b(18), b(19)], n = hits.filter((h) => t >= h).length, last = n ? t - hits[n - 1] : 9, shake = Math.exp(-14 * last) * 7; put(g, THING.paper[5], 960, 500 + shake, 1.5, -.05 + shake * .001);
    const S = [[950, 300, -.16], [1000, 620, .14], [950, 460, -.1]]; for (let i = 0; i < n; i++) { const [x, y, a] = S[i]; g.save(); g.globalCompositeOperation = "multiply"; put(g, THING.stamp, x, y + shake, .92, a); g.restore(); }
    const next = hits.find((h) => h > t), k = Math.max(next ? 1 - part(t, next - .13, next) : 1, 0), away = n && last < .16 ? last / .16 : 1, lift = next ? Math.min(k, away) : away, j = next && k < away ? n : Math.max(0, n - 1), [x, y, a] = S[Math.min(2, j)]; if (t < b(19.6)) put(g, THING.tool, x + lift * 60, y - 185 - lift * 330, 1.25, a + lift * .3);
    { const w = wide("Stapled. Sent. Sent back.", 84); g.fillStyle = INK; box(g, 960 - w / 2 - 50, 916, w + 100, 128, 64); g.fill(); } ["Stapled.", "Sent.", "Sent back."].reduce((x, q, i) => { if (t > [b(16), b(17), b(18)][i]) say(g, q, x, 1008, 84, i > 1 ? YELLOW : CREAM); return x + wide(q + " ", 84); }, 960 - wide("Stapled. Sent. Sent back.", 84) / 2);
  }],
  [20, "scroll", (t) => {
    fill(NIGHT); const w = 1760, c = THING.crunch ??= sheet(1920, 1080, () => {}), x = c.getContext("2d"); x.clearRect(0, 0, 1920, 1080); x.globalCompositeOperation = "source-over"; const n = Math.floor((t - b(20)) / (BEAT / 2)); const word = "CRUNCH"; x.font = "470px Bagel"; const real = x.measureText(word).width, k = w / real; x.save(); x.translate(960, 700); x.scale(k, k); x.textAlign = "center"; x.fillStyle = YELLOW; x.fillText(word, 0, 0); x.restore();
    x.globalCompositeOperation = "destination-out"; const B = [[250, 330], [420, 660], [690, 380], [900, 690], [1180, 360], [1370, 640], [1640, 430], [1760, 690]]; for (let i = 0; i < Math.min(8, n); i++) { const s = spring(t - b(20) - (i + 1) * BEAT / 2, 22, 14); bitten(x, ...B[i], 138 * s, i * 1.3, 10); x.fill(); } g.drawImage(c, 0, 0);
    for (let i = 0; i < Math.min(8, n); i++) { const d = dice(i * 99 + 3), age = t - b(20) - (i + 1) * BEAT / 2; if (age > .9) continue; for (let j = 0; j < 16; j++) { const a = d() * TAU, v = 260 + d() * 620, s = 10 + d() * 26; g.save(); g.globalAlpha = clamp(2 - age * 2.4); g.translate(B[i][0] + Math.cos(a) * v * age, B[i][1] + Math.sin(a) * v * age + age * age * 1500); g.rotate(d() * 6 + age * 8); g.fillStyle = YELLOW; g.fillRect(-s / 2, -s / 3, s, s * .66); g.restore(); } }
  }],
  [24, "hole", (t) => {
    fill(MINT); const u = t - b(24); g.save(); g.translate(960, 560); for (let i = 0; i < 18; i++) { g.rotate(TAU / 18); g.fillStyle = i % 2 ? "#d3f2e2" : "#bfe9d3"; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 1300, u * .22, u * .22 + TAU / 18); g.fill(); } g.restore();
    // every half beat one receipt flies into its mouth
    for (let i = 0; i < 13; i++) { const at = b(24.5) + i * BEAT / 2, k = 1 - (at - t) / .62; if (k <= 0 || k >= 1) continue; const d = dice(i * 311 + 7), a = i * 2.4, r = 1250 * (1 - k * k), s = mix(.95, .16, k * k); put(g, THING.paper[i % 10], 960 + Math.cos(a + k * 1.6) * r, 545 + Math.sin(a + k * 1.6) * r * .72, s, a + k * 5); }
  }, (t) => { jump("Meet Hungrily.", 960, 190, 150, INK, t, b(24.4), { align: "center", gap: BEAT }); jump("It eats receipts.", 960, 1010, 112, INK, t, b(27), { align: "center", gap: BEAT / 2 }); }],
  [30, "scroll", (t) => {
    fill(SKY); const u = t - b(31), go = (u / BEAT) * 210; g.fillStyle = "#e4f1ff"; for (let i = 0; i < 7; i++) { box(g, ((i * 330 - go * .25) % 2310 + 2310) % 2310 - 300, 90 + i % 2 * 40, 240, 420, 120); g.fill(); }
    jump("So go to lunch.", 130, 250, 150, INK, t, b(30.1), { gap: BEAT / 3 });
    g.fillStyle = "#6a74a8"; g.fillRect(0, 900, 1920, 180); g.fillStyle = "#4b5488"; g.fillRect(0, 876, 1920, 40); g.fillStyle = "#5a64a0"; for (let i = -1; i < 18; i++) { const x = i * 120 - ((go % 120) + 120) % 120; g.beginPath(); g.moveTo(x, 880); g.lineTo(x + 60, 880); g.lineTo(x + 44, 912); g.lineTo(x - 16, 912); g.fill(); }
    for (let i = -3; i < 12; i++) { const x = 330 + i * 420 - go, near = moth(t).x + 60 - x; if (x < -300 || x > 2250) continue; const n = ((i % 10) + 10) % 10, k = near <= -20 ? 0 : near < 25 ? 2 : near < 70 ? 5 : near < 115 ? 8 : 11; if (k < 11) put(g, eaten(n, k), x + 6, 600, .86, .05 * Math.sin(t * 6 + i)); put(g, THING.dish[((i % 4) + 4) % 4], x, 760, .98); }
  }],
  [38, "scroll", (t) => {
    fill("#ffe08a"); jump("Show it once.", 1220, 170, 128, INK, t, b(38), { align: "center", gap: BEAT / 2 }); g.save(); g.shadowColor = "rgba(90,50,0,.3)"; g.shadowBlur = 60; g.shadowOffsetY = 26; g.fillStyle = PAPER; box(g, 640, 240, 1160, 760, 34); g.fill(); g.restore();
    say(g, "This month", 690, 318, 44, INK); const n = Math.floor((t - b(38.6)) / (BEAT / 2)); let sum = 0; g.save(); box(g, 640, 240, 1160, 760, 34); g.clip();
    rows.forEach(([shop, kind], i) => { const k = spring(t - b(39) - i * BEAT / 2, 14, 10); if (k <= 0) return; sum += +SHOPS[shop][2] * Math.min(1, part(t, b(39) + i * BEAT / 2, b(39.4) + i * BEAT / 2)); const y = 392 + i * 76, x = 690 + (1 - k) * 260, name = SHOPS[shop][0].toLowerCase().replace(/(^|[ ,&] ?)([a-z])/g, (m) => m.toUpperCase()); g.save(); g.globalAlpha = clamp(k * 1.5); g.fillStyle = i % 2 ? "#fff" : "#faf4e6"; box(g, x - 20, y - 40, 1100, 68, 18); g.fill(); g.fillStyle = SHOPS[shop][3]; g.beginPath(); g.arc(x + 22, y - 6, 22, 0, TAU); g.fill(); say(g, name[0], x + 22, y + 5, 27, PAPER, { align: "center" }); say(g, name, x + 66, y + 6, 32, INK, { font: "Fig", weight: 700 }); const done = t - b(39.4) - i * BEAT / 2 > 0; g.fillStyle = done ? MINT : "#eee7d6"; box(g, x + 560, y - 30, 190, 48, 24); g.fill(); say(g, done ? kind : "…", x + 655, y + 4, 26, "#1d5b40", { font: "Fig", weight: 700, align: "center" }); say(g, SHOPS[shop][2], x + 1040, y + 6, 32, INK, { font: "Fig", weight: 700, align: "right" }); g.restore(); }); g.restore();
    const s = sum.toFixed(2), q = wide(s, 58); g.fillStyle = INK; box(g, 1750 - q - 40, 262, q + 60, 76, 38); g.fill(); say(g, s, 1750 - q - 10, 320, 58, YELLOW);
    const bites = clamp(Math.floor((t - b(39)) / (BEAT / 2.4)), 0, 10), slide = spring(t - b(38.1), 12, 9); if (bites < 10) put(g, eaten(3, bites), 300, mix(1500, 610, slide), 1.55, -.04);
  }],
  [44, "scroll", (t) => {
    fill(NIGHT); const k = part(t, b(44), b(48)), d = dice(5); g.fillStyle = "#fff"; for (let i = 0; i < 70; i++) { g.globalAlpha = .25 + .5 * Math.abs(Math.sin(t * 2 + i)); g.beginPath(); g.arc(d() * 1920, d() * 760, 1 + d() * 2.6, 0, TAU); g.fill(); } g.globalAlpha = 1;
    const mx = mix(860, 1880, k), my = 330 - Math.sin(k * Math.PI) * 190; g.fillStyle = "#fff3c4"; g.shadowColor = "#ffe9a0"; g.shadowBlur = 90; g.beginPath(); g.arc(mx, my, 74, 0, TAU); g.fill(); g.shadowBlur = 0; g.fillStyle = "#ecdca4"; for (const [x, y, r] of [[-22, -14, 15], [24, 10, 20], [-12, 32, 10]]) { g.beginPath(); g.arc(mx + x, my + y, r, 0, TAU); g.fill(); }
    g.fillStyle = "#2b2550"; g.fillRect(0, 980, 1920, 100); g.save(); g.translate(470, 952); laptop(g, clamp(1 - part(t, b(44.1), b(44.5)) * .985, .015, 1)); g.restore();
    // the pile gets lower, one receipt at a time
    const left = Math.round(mix(26, 0, part(t, b(44.5), b(47.2)))), q = dice(21); for (let i = 0; i < 26; i++) { const x = 1430 + (q() - .5) * 440, a = (q() - .5) * 1.4, y = 930 - i * 17; if (i < left) { g.save(); g.translate(x, y); g.rotate(a); g.scale(.62, .4); g.drawImage(THING.night[i % 10], -170, -235); g.restore(); } }
    jump("Go to bed.", 130, 330, 130, CREAM, t, b(44), { gap: .07 }); jump("It’s still hungry.", 130, 470, 130, YELLOW, t, b(45), { gap: BEAT / 3 }); const min = Math.floor(mix(23 * 60 + 12, 30 * 60 + 41, soft(k))), clock = `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`; g.fillStyle = "#0e0c20"; box(g, 870, 962, 40, 24, 8); g.fill(); box(g, 1070, 962, 40, 24, 8); g.fill(); g.fillStyle = PINK; box(g, 840, 800, 300, 172, 46); g.fill(); g.fillStyle = "#0e0c20"; box(g, 862, 822, 256, 128, 28); g.fill(); say(g, clock, 990, 912, 78, "#ffe08a", { align: "center" });
  }],
  [48, "scroll", (t) => {
    fill("#ff7a4d"); jump("Can’t read it?", 130, 300, 140, CREAM, t, b(48), { gap: BEAT / 3 }); jump("It asks.", 130, 450, 140, INK, t, b(49), { gap: BEAT / 3 });
    const done = t - b(50); g.save(); g.translate(1240, 640); g.rotate(.03); g.shadowColor = "rgba(60,10,0,.35)"; g.shadowBlur = 50; g.shadowOffsetY = 24; g.fillStyle = PAPER; box(g, -430, -190, 860, 470, 34); g.fill(); g.shadowColor = "transparent"; say(g, "TOTAL", -370, -20, 62, INK, { font: "Martian", weight: 700 }); say(g, "4", 40, -10, 96, INK, { font: "Martian", weight: 700 }); say(g, ".90", 180, -10, 96, INK, { font: "Martian", weight: 700 });
    if (done < 0) { g.save(); g.filter = "blur(5px)"; g.globalAlpha = .8; say(g, "7", 112, -10, 96, INK, { font: "Martian", weight: 700 }); g.globalAlpha = .55; g.fillStyle = "#a8713a"; g.beginPath(); g.arc(146, -42, 58, 0, TAU); g.lineWidth = 16; g.strokeStyle = "#a8713a"; g.stroke(); g.restore(); } else { g.fillStyle = YELLOW; const s = spring(done, 16, 9); box(g, 104, -96, 76 * s, 112, 16); g.fill(); say(g, "7", 112, -10, 96, INK, { font: "Martian", weight: 700 }); }
    [["1", -190], ["7", 190]].forEach(([n, x], i) => { const on = i && done > -.06, p = i && Math.abs(done) < .09 ? .92 : 1; g.save(); g.translate(x, 160); g.scale(p, p); g.fillStyle = on ? "#59c08a" : "#efe7d4"; box(g, -160, -64, 320, 128, 40); g.fill(); say(g, n, 0, 36, 96, on ? PAPER : INK, { align: "center" }); g.restore(); }); g.restore();
    const f = soft(part(t, b(49.1), b(49.9))), hx = mix(2050, 1455, f), hy = mix(1180, 838, f) + (Math.abs(done) < .09 ? -8 : 0) + part(t, b(50.6), b(51.4)) * 500; g.save(); g.translate(hx, hy); g.rotate(-.25); g.fillStyle = "#ffd0a8"; g.strokeStyle = INK; g.lineWidth = 9; g.lineJoin = "round"; g.beginPath(); g.roundRect(-30, -8, 60, 210, 30); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-34, 118, 190, 190, 50); g.fill(); g.stroke(); g.fillStyle = "#ffd0a8"; g.fillRect(-24, 96, 48, 60); g.fillStyle = PINK; g.beginPath(); g.roundRect(-17, 4, 34, 42, 16); g.fill(); g.restore();
  }],
  [52, "scroll", (t) => {
    fill(MINT); jump("Twelve months. Twelve bites.", 960, 190, 116, INK, t, b(51.9), { align: "center", gap: .09 }); const c = THING.year ??= sheet(300, 300, () => {});
    MONTHS.forEach((m, i) => { const col = i < 6 ? i : 11 - i, x = 330 + col * 252, y = 470 + (i > 5 ? 320 : 0), at = b(52) + (i < 6 ? i * BEAT * 1.5 / 5 : BEAT * 2 + (i - 6) * BEAT * 1.5 / 5), k = t - at, come = spring(t - b(51.8) - col * .03, 13, 9), x2 = c.getContext("2d"); x2.globalCompositeOperation = "source-over"; x2.clearRect(0, 0, 300, 300); x2.fillStyle = PAPER; x2.beginPath(); x2.roundRect(40, 26, 220, 248, 26); x2.fill(); x2.fillStyle = [PINK, YELLOW, "#4fb7f5", "#ff9d5c"][i % 4]; x2.beginPath(); x2.roundRect(40, 26, 220, 62, [26, 26, 0, 0]); x2.fill(); say(x2, m, 150, 72, 42, i % 4 === 1 ? INK : PAPER, { align: "center" }); x2.fillStyle = "#e9e1cf"; for (let j = 0; j < 20; j++) { x2.beginPath(); x2.arc(72 + j % 5 * 39, 122 + Math.floor(j / 5) * 38, 10, 0, TAU); x2.fill(); }
      if (k > 0) { const s = spring(k, 20, 12); x2.globalCompositeOperation = "destination-out"; bitten(x2, 215, 215, 104 * s, i, 9); x2.fill(); } g.save(); g.translate(x, y + (1 - come) * 500 + (k > 0 ? Math.exp(-9 * k) * 14 : 0)); g.rotate(k > 0 ? Math.sin(k * 20) * Math.exp(-8 * k) * .1 : 0); g.drawImage(c, -150, -150); g.restore(); if (k > .08) { const s = spring(k - .08, 15, 9); g.save(); g.translate(x + 66, y + 74); g.scale(s, s); g.fillStyle = "#1f8a5b"; g.beginPath(); g.arc(0, 0, 42, 0, TAU); g.fill(); g.strokeStyle = PAPER; g.lineWidth = 11; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(-18, 1); g.lineTo(-5, 15); g.lineTo(19, -14); g.stroke(); g.restore(); } });
  }],
  [56, "scroll", (t) => {
    fill(PINK); const word = "Hungrily", size = 440, all = [...word], w = all.map((q) => wide(q, size)), sum = w.reduce((s, q) => s + q, 0), k0 = 1700 / sum, hit = t - LAND; let x = 960 - 850; const c = THING.last ??= sheet(1920, 1080, () => {}), q = c.getContext("2d"); q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, 1920, 1080);
    all.forEach((l, i) => { const come = spring(t - b(56) - i * BEAT / 4, 14, 9), mid = x + w[i] * k0 / 2, near = Math.exp(-(((mid - 1010) / 330) ** 2)), press = hit > 0 ? Math.exp(-5 * hit) * Math.cos(15 * hit) : 0, wave = hit > 0 && hit - Math.abs(mid - 1010) / 2600 > 0 ? Math.sin((hit - Math.abs(mid - 1010) / 2600) * 22) * Math.exp(-6 * hit) * 40 : 0, last = [b(61.5), b(62)].reduce((s, a) => s + (t > a ? Math.abs(Math.sin((t - a) * 14)) * Math.exp(-9 * (t - a)) * 46 : 0), 0); if (come > 0) { q.save(); q.translate(mid, 790 + (1 - come) * 700 - wave * (1 - near) - last); q.scale(k0 * (1 + .1 * press * near), k0 * (1 - .34 * press * near)); say(q, l, 0, 0, size, CREAM, { align: "center" }); q.restore(); } x += w[i] * k0; });
    q.globalCompositeOperation = "destination-out"; bitten(q, 1812, 500, 58, 1, 9); q.fill(); bitten(q, 128, 800, 66, 2, 8); q.fill(); g.drawImage(c, 0, 0); jump("It eats receipts.", 960, 985, 104, INK, t, b(59.5), { align: "center", gap: BEAT / 2 });
  }, (t) => {
    // one last receipt comes down, and goes the way of the others
    { const p = part(t, b(59), b(61.5)); if (p > 0 && t < b(62)) { const n = p < 1 ? 0 : 5, x = 1010 + Math.sin(p * 9) * 190 * (1 - p), y = mix(-190, 236, p) + (p < 1 ? 0 : 6); put(g, eaten(8, n), x, y, .42, Math.cos(p * 9) * .5 * (1 - p)); } }
    const k = spring(t - 28.78, 16, 9); if (k > 0) { g.save(); g.translate(1420, 180); g.scale(k, k); g.rotate(.04); g.fillStyle = PAPER; box(g, -190, -66, 380, 118, 56); g.fill(); g.beginPath(); g.moveTo(-160, 20); g.lineTo(-222, 78); g.lineTo(-96, 46); g.fill(); say(g, "Excuse me.", 0, 18, 62, INK, { align: "center" }); g.restore(); } }],
];

let once; stage.draw(async (t) => {
  await (once ??= ready()); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; let i = 0; while (i < SCENES.length - 1 && t >= b(SCENES[i + 1][0]) - .14) i++;
  const [at, how, draw, over] = SCENES[i], from = i ? SCENES[i - 1] : null, k = i ? part(t, b(at) - .14, b(at) + (how === "hole" ? .24 : .26)) : 1;
  if (k >= 1) { draw(t); }
  else if (how === "hole") { from[2](t); const m = moth(t), r = 1500 * soft(k) ** 1.5 + 30; g.save(); g.fillStyle = "rgba(20,14,40,.28)"; bitten(g, mix(m.x, 960, k), mix(m.y, 560, k) - 14, r * 1.03, .4, 13); g.fill(); g.fillStyle = PAPER; bitten(g, mix(m.x, 960, k), mix(m.y, 560, k), r * 1.018, .4, 13); g.fill(); bitten(g, mix(m.x, 960, k), mix(m.y, 560, k), r, .4, 13); g.clip(); draw(t); g.restore(); }
  else { const p = 1 - (1 - k) ** 3 , y = 1080 * p; g.save(); g.translate(0, -y); g.beginPath(); g.rect(0, 0, 1920, 1080); g.clip(); from[2](t); from[3]?.(t); g.restore(); g.save(); g.translate(0, 1080 - y); g.beginPath(); g.rect(0, 0, 1920, 1080); g.clip(); draw(t); g.restore(); }
  drawMoth(t); if (k >= 1 || how === "hole") over?.(t);
});

// ---------------------------------------------------------------- numbers

const W = 1920, H = 1080, CX = 960, CY = 540;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, out = (p, k = 3) => 1 - (1 - clamp(p)) ** k, back = (p) => { p = clamp(p) - 1; return 1 + 2.6 * p ** 3 + 1.6 * p ** 2; };
const PAPER = "#fdfdfb", INK = "#121315", RED = "#e02a17", GREEN = "#1f9d57";
const canvas = document.getElementById("film"), g = canvas.getContext("2d");

// ---------------------------------------------------------------- the clock

// 176 beats a minute, two pictures to a beat: every time in this film is a number of half beats, .17 seconds each.
const U = 60 / 176 / 2;
// The story. What is on the page from which half beat on, and how wide it is (1240 when nothing is said).
// A name with "!" was drawn larger, for a near look. A name with "~" is the same scene with Dave one step on: "a|a~" swaps the two on every half beat.
const SHOTS = [
  [0, "title"],
  [12, "word-once|word-once~"], [15, "word-upon|word-upon~"], [18, "word-deploy0"], [19, "word-deploy1"], [20, "word-deploy2"], [22, "word-there|word-there~"], [25, "word-was|word-was~"], [28, "word-abug|word-abug~", 1240, 0, 1, .5, .64], [32, "word-called|word-called~"], [35, "word-dave|word-dave~", 1240, 0, 1, .5, .64], [38, "word-dave~!|word-dave!", 1240, 0, 2.1, .50, .36],
  [41, "walk-desk0", 1000, -60], [42, "walk-desk1", 1000, -30], [43, "walk-desk2", 1000, 0], [44, "walk-toast0", 1000, 20], [46, "walk-toast1", 1000, 50], [48, "walk-donut0", 1000, 70], [50, "walk-donut1", 1000, 100],
  [52, "rack-0", 1240], [54, "rack-1", 1240], [55, "rack-2", 1240], [56, "rack-3", 1240], [58, "walk-paper0", 1240], [61, "walk-paper1", 1240], [64, "walk-paper2", 1240],
  ...["strawberry", "die", "piano", "melon", "football", "domino", "chess", "tennis", "pool", "sushi", "board", "barrier", "cactus", "croissant"].map((n, i) => [66 + i, "place-" + n, 960, 190 - i * 29]),
  ...["en", "fr", "de", "es", "ja"].map((n, i) => [80 + i * 2, "shelf-" + n, 1160]),
  [90, "word-nobody|word-nobody~", 1240, 0, 1, .5, .40], [93, "word-could|word-could~"], [96, "word-find|word-find~"], [99, "word-him0|word-him0~", 1240, 0, 1, .5, .40], [101, "word-him1", 1240, 0, 1, .5, .40], [102, "word-him2", 1240, 0, 1, .5, .40], ...[0, 1, 2, 3, 4, 5, 6].map((i) => [103 + i, "lens-" + i]),
  [110, "wall", 0], [116, "neon-night|neon-night~"], [122, "torch-off"], [124, "torch-on|torch-on~"], [127, "torch-on~!|torch-on!", 1240, 0, 2.6, .90, .77], [130, "neon-uhoh|neon-uhoh~"],
  [135, "search"], [156, "code"],
  [172, "into-0", 1240], [173, "into-1", 1270], [174, "into-2", 1300], [175, "into-3", 1330], [176, "into-5", 1360], [177, "into-6", 1400],
  ...["party", "cowboy", "crown", "chef", "sailor", "bee", "space", "wizard", "pirate", "detective"].map((n, i) => [178 + i, "hat-" + n, 1000]),
  [188, "end-now|end-now~"], [191, "end-every|end-every~"], [194, "end-bug|end-bug~"], [197, "end-can|end-can~"], [200, "end-be|end-be~"], [204, "end-found|end-found~"], [207, "end-found~!|end-found!", 1240, 0, 2.2, .52, .32], [210, "word-home|word-home~", 1240, 0, 1, .5, .64], [213, "word-home~!|word-home!", 1240, 0, 2.2, .50, .58], [216, "last"],
];
const END = 236, WALL = [["place-pool", 0, 0, 2, 2], ["shelf-en", 2, 0, 2, 1], ["place-cactus", 2, 1, 1, 1], ["walk-donut1", 3, 1, 1, 1], ["place-piano", 0, 2, 1, 1], ["walk-toast1", 1, 2, 2, 1], ["place-chess", 3, 2, 1, 1]];
// The torch goes through these in the dark. The numbers: where it comes from.
const SEARCH = [[135, "place-board", -.35, .1], [138, "place-piano", 1.3, -.1], [140, "place-domino", .2, 1.3], [142, "walk-donut1", 1.3, 1.1], [144, "place-tennis", -.3, .2], [146, "walk-desk2", 1.2, .9], [148, "place-cactus", .1, -.3], [150, "place-chess", 1.3, .4], [152, "walk-toast1", -.3, .9], [154, "place-pool", .9, -.3]];
const files = (n) => n.split("|").map((x) => x.replace("~", "b").replace("!", "-near")), LOADS = [...new Set([...SHOTS.map(([, n]) => n).filter((n) => !["title", "wall", "search", "code", "last"].includes(n)), ...WALL.map((w) => w[0]), ...SEARCH.map((s) => s[1]), "office-0|office-0~", "cut-a|cut-b"].flatMap(files))];
const pictures = {}; const load = async (n) => { const im = new Image(); im.src = `assets/pictures/${n}.${n.startsWith("cut") ? "webp" : "jpg"}`; await im.decode(); pictures[n] = im; };

// ---------------------------------------------------------------- pictures on the page

// a picture w wide and h high round (x, y): cut to fit, `near` larger inside its frame, looking at (fx, fy)
function put(n, x, y, w, h, near = 1, fx = .5, fy = .5) {
  const im = pictures[n], k = Math.max(w / im.width, h / im.height) * near, sw = w / k, sh = h / k; g.drawImage(im, clamp(fx * im.width - sw / 2, 0, im.width - sw), clamp(fy * im.height - sh / 2, 0, im.height - sh), sw, sh, x - w / 2, y - h / 2, w, h);
}
const SHAPE = 1.9;   // how much wider than high
function story(t, i) {
  const [at, name, w = 1240, dx = 0, nearer = 1, fx = .5, fy = .5] = SHOTS[i], end = SHOTS[i + 1][0], s = t - at * U, f = files(name), k = Math.floor((t / U - at) * (end - at > 4 ? .5 : 1) + 1e-3), long = end - at > 1, pop = long ? mix(.975, 1, out(s / .1)) : 1, near = nearer * (1 + .05 * s + (long ? .022 * Math.exp(-5 * ((t / U / 2) % 1)) : 0));   // it nods on every beat
  let a = 1; if (name.startsWith("neon")) a = s < U * .5 ? .25 : s < U ? 1 : s < U * 1.4 ? .4 : 1;
  if (a < 1) { g.fillStyle = "#07060a"; g.fillRect(CX + dx - w * pop / 2, CY - w * pop / SHAPE / 2, w * pop, w * pop / SHAPE); } g.globalAlpha = a; put(f[k % f.length], CX + dx, CY, w * pop, w * pop / SHAPE, near, fx, fy); g.globalAlpha = 1;
}
function wall(t) {
  const cw = 380, ch = 232, gap = 14, x0 = CX - (4 * cw + 3 * gap) / 2, y0 = CY - (3 * ch + 2 * gap) / 2;
  WALL.forEach(([n, x, y, w, h], i) => { const s = t - (110 + i * .55) * U; if (s < 0) return; const p = mix(.8, 1, out(s / .12)), pw = w * cw + (w - 1) * gap, ph = h * ch + (h - 1) * gap; put(n, x0 + x * (cw + gap) + pw / 2, y0 + y * (ch + gap) + ph / 2, pw * p, ph * p, 1 + .06 * s); });
}

// ---------------------------------------------------------------- the torch: a round light in a dark picture

function light(x, y, r, draw, warm = 0) { g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); draw(); if (warm) { g.globalCompositeOperation = "screen"; g.fillStyle = `rgba(255,214,130,${warm})`; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalCompositeOperation = "source-over"; } const v = g.createRadialGradient(x, y, r * .55, x, y, r); v.addColorStop(0, "rgba(255,226,150,.0)"); v.addColorStop(1, "rgba(20,12,0,.45)"); g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); g.strokeStyle = "rgba(255,240,200,.55)"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
const WW = 1360, WH = WW / SHAPE, DARK = "rgba(4,7,20,.90)";
function search(t) {
  let i = 0; while (i + 1 < SEARCH.length && t >= SEARCH[i + 1][0] * U - 1e-4) i++; const [at, n, fx, fy] = SEARCH[i], s = t / U - at, x0 = CX - WW / 2, y0 = CY - WH / 2, dave = [x0 + WW * .50, y0 + WH * .50];
  const p = soft(s / (i ? .95 : 1.9)), x = mix(x0 + WW * fx, dave[0], p) + Math.sin(p * Math.PI) * 120, y = mix(y0 + WH * fy, dave[1], p) - Math.sin(p * Math.PI) * 90, r = 200 + 130 * back((s - (i ? .8 : 1.8)) / .8) * (s > (i ? .8 : 1.8));
  g.save(); g.beginPath(); g.rect(x0, y0, WW, WH); g.clip(); put(n, CX, CY, WW, WH); g.fillStyle = DARK; g.fillRect(x0, y0, WW, WH); light(x, y, r, () => put(n, CX, CY, WW, WH)); g.restore();
}

// ---------------------------------------------------------------- the product: the same light goes down a page of code

const CODE = [["export async function ", "k", "checkout", "f", "(cart) {", ""], ["  const total = sum(cart.items);", ""], ["  const tax = ", "", "await ", "k", "taxFor(cart.address);", ""], ["  const card = ", "", "await ", "k", "cardOf(cart.user);", ""], [""], ["  const paid = ", "", "", "new", "charge(card, total + tax);", ""], ["  if (paid) {", ""], ["    ", "", "await ", "k", "ship(cart);", ""], ["  }", ""], ["  return paid;", ""], ["}", ""]];
const mono = (size) => `500 ${size}px Mono`, INKS = { k: "#ff8fb4", f: "#8fd3ff", new: "#7dffb0", "": "#e9ecf3" };
function code(t) {
  const s = t / U - 156, x0 = CX - WW / 2, y0 = CY - WH / 2, size = 33, step = 50, left = x0 + 150, top = y0 + 134, row = (i) => top + i * step, LINE = 5, typed = Math.floor(clamp((s - 9) / 2.4) * 6 + .001), fixed = s >= 11.6, lit = soft((s - 7.6) / 1.4);
  const page = (day) => {
    g.fillStyle = "#141826"; g.fillRect(x0, y0, WW, WH); g.fillStyle = "#1d2336"; g.fillRect(x0, y0, WW, 62); g.font = mono(24); g.fillStyle = "#aab2c8"; g.fillText("checkout.ts", left, y0 + 40); ["#ff6b5e", "#ffc53d", "#3ecf6b"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(x0 + 34 + i * 30, y0 + 31, 9, 0, 7); g.fill(); });
    if (s >= 5) { const c = fixed ? "rgba(62,207,107,.20)" : "rgba(255,90,70,.26)"; g.fillStyle = c; g.fillRect(x0, row(LINE) - 36, WW, step); }
    g.font = mono(size); CODE.forEach((parts, i) => { g.fillStyle = "#59617a"; g.fillText(String(209 + i), x0 + 56, row(i)); let x = left; for (let j = 0; j < parts.length; j += 2) { const kind = parts[j + 1] ?? "", w = kind === "new" ? "await ".slice(0, typed) : parts[j]; g.fillStyle = INKS[kind]; g.fillText(w, x, row(i)); x += g.measureText(w).width; } });
  };
  g.save(); g.beginPath(); g.rect(x0, y0, WW, WH); g.clip(); if (s >= 5 && s < 8) { const k = 1.5 + .03 * (s - 5); g.translate(x0 + WW * .5, y0 + WH * .5); g.scale(k, k); g.translate(-(left + 640), -(row(LINE) - 14)); } page();
  // Dave sleeps at the end of line 214, until he is found
  const go = soft((s - 11.8) / 3.6), dx = left + 955 + go * 460, dy = row(LINE) - 22, f = pictures[go > 0 && Math.floor(s * 2) % 2 ? "cut-b" : "cut-a"], dw = 270, hop = s > 5 && s < 6.4 ? -26 * Math.sin((s - 5) / 1.4 * Math.PI) : 0, dave = () => g.drawImage(f, dx - dw / 2, dy - dw * .62 * f.height / f.width + hop, dw, dw * f.height / f.width);
  dave();
  if (lit < 1) { g.fillStyle = `rgba(4,7,20,${.88 * (1 - lit)})`; g.fillRect(x0, y0, WW, WH); if (s >= 5) { g.save(); g.beginPath(); g.rect(x0, row(LINE) - 36, WW, step); g.clip(); page(); g.restore(); dave(); } const p = clamp(s / 4.6), x = p < .62 ? mix(x0 - 60, left + 330, soft(p / .62)) + Math.sin(p * 9) * 60 : mix(left + 330 + Math.sin(.62 * 9) * 60, dx, soft((p - .62) / .38)), y = mix(row(0) - 30, dy - 10, soft(p)), r = mix(165, 230, out((s - 4.6) / 1)) + lit * 1500; light(x, y, r, () => { page(); dave(); }, .24 * (1 - lit)); }
  g.restore();
  const note = (text, at, ink) => { const q = t / U - at; if (q < 0) return; const e = back(q / 1.1); g.font = "700 40px Grotesk"; const w = g.measureText(text).width + 60; g.save(); g.translate(CX, y0 + WH + 6); g.scale(mix(.7, 1, e), mix(.7, 1, e)); g.fillStyle = ink; g.beginPath(); g.roundRect(-w / 2, -38, w, 76, 38); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(text, 0, 14); g.restore(); };
  if (!fixed) note("Line 214. He forgot to await.", 161, RED); else note("Fixed. Bye, Dave.", 167.6, GREEN);
}

// ---------------------------------------------------------------- the name, with a picture in the middle of it

const NAME = 150; function type(text, x, y, size, weight = 700, ink = INK, tight = -.04) { g.font = `${weight} ${size}px Grotesk`; g.letterSpacing = `${tight * size}px`; g.fillStyle = ink; g.fillText(text, x, y); const w = g.measureText(text).width; g.letterSpacing = "0px"; return w; }
function width(text, size, weight = 700, tight = -.04) { g.font = `${weight} ${size}px Grotesk`; g.letterSpacing = `${tight * size}px`; const w = g.measureText(text).width; g.letterSpacing = "0px"; return w; }
// w: how wide the picture is; the two halves of the name make room for it
function name(n, w, h, y = CY, near = 1, fx = .5, fy = .5) { const a = width("Here", NAME), b = width("in", NAME), gap = 30 * clamp(w / 100), all = a + b + w + 2 * gap, x = CX - all / 2; type("Here", x, y + 48, NAME); type("in", x + a + w + 2 * gap, y + 48, NAME); if (w > 2) put(n, x + a + gap + w / 2, y, w, h, near, fx, fy); }
function title(t) {
  const s = t / U, blink = Math.floor(s) % 2 ? "office-0b" : "office-0";
  if (s < 4) name(blink, 190 * back(s / 1.6), 150, CY, 4.6, .5, .8);
  else if (s < 7) { const p = soft((s - 4) / 3); name(blink, mix(190, 1240, p), mix(150, 1240 / SHAPE, p), CY, mix(4.6, 1, p), .5, mix(.8, .5, p)); }
  else { const p = clamp((s - 8) / 4) ** 2.2; put(blink, CX, CY, 1240, 1240 / SHAPE, 1 + 5.5 * p, mix(.5, .50, p), mix(.5, .60, p)); }
}
function last(t) {
  const s = t / U - 216, p = soft(s / 3.4), n = Math.floor(s) % 2 ? "word-homeb" : "word-home", y = CY - 40 * soft((s - 4) / 1.5); const shut = 1 - soft((s - 6.4) / .9); name(n, mix(1240, 190, p) * shut, mix(1240 / SHAPE, 150, p) * mix(.6, 1, shut), y, mix(1, 2.9, p), mix(.5, .52, p), mix(.5, .60, p));
  if (s >= 7.4) { const text = "Finds where the bug is.", e = out((s - 7.4) / 1.2), w = width(text, 50, 500, -.02); g.globalAlpha = e; type(text, CX - w / 2, y + 170 + (1 - e) * 14, 50, 500, "#5b6068", -.02); g.globalAlpha = 1; }
}

// ---------------------------------------------------------------- the film

stage.draw(async (t) => {
  if (!pictures["cut-a"]) { await Promise.all([...LOADS.filter((n) => n !== "cut-a").map(load)]); await Promise.all(["500 40px Grotesk", "700 40px Grotesk", "500 40px Mono"].map((f) => document.fonts.load(f))); await load("cut-a"); }
  g.imageSmoothingQuality = "high"; g.globalAlpha = 1; g.textAlign = "left"; g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  let i = 0; while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][0] * U - 1e-4) i++; const n = SHOTS[i][1]; ({ title, wall, search, code, last }[n] ?? ((t) => story(t, i)))(t);
});

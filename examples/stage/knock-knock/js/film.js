// The words take the room. Every beat is [start, frames the move takes, { tile: [x, y, w, h, edge it comes from, tilt] }].
// A tile that is not named is gone. "film" is him, and he gets what is left.
const WORDS = {
  ijust: ["ink", "I JUST"], quit: ["red", "QUIT"], my: ["box", "MY"], job: ["paper", "JOB"], by: ["blue", "BY"], acci: ["red", "ACCI"], dent: ["ink", "DENT"],
  one: ["box", "ONE"], day: ["paper", "DAY"], twow: ["blue", "TWO WORDS"], iq: ["red", "“I QUIT”"], andi: ["ink", "AND I"], pressed: ["box", "PRESSED"],
  went: ["ink", "IT WENT"], out: ["red", "OUT"], onall: ["box", "ON ALL MY"], accounts: ["ink", "ACCOUNTS"], all: ["blue", "ALL"], five: ["red", "FIVE"],
  same: ["ink", "AT THE SAME"], time: ["box", "TIME"], andmy: ["paper", "AND MY"], boss: ["ink", "BOSS"], liked: ["red", "LIKED"], it: ["box", "IT"],
  she: ["blue", "SHE"], liked2: ["red", "LIKED"], it2: ["paper", "IT"], k1: ["ink", "KNOCK"], k2: ["red", "KNOCK"], pub: ["paper", "PubNio"], line: ["blue", "One post, every account."],
};
const W = 1080, H = 1920, full = [0, 0, W, H];
const five = (y, h) => Object.fromEntries([0, 1, 2, 3, 4].map((n) => ["f" + n, [n * 216, y, 216, h, n % 2 ? "bottom" : "top"]]));
const BEATS = [
  [0, 0, { film: [0, 0, W, 1420], ijust: [0, 1420, W, 500] }],
  [.5, 3, { film: [0, 0, W, 940], ijust: [0, 940, W, 260], quit: [0, 1200, W, 720, "bottom"] }],
  [.72, 3, { film: [0, 0, 640, 940], my: [640, 0, 440, 940, "right"], ijust: [0, 940, W, 260], quit: [0, 1200, W, 720] }],
  [.88, 3, { film: [0, 0, 640, 940], my: [640, 0, 440, 330], job: [640, 330, 440, 610, "bottom"], ijust: [0, 940, W, 260], quit: [0, 1200, W, 720] }],
  [1.2, 3, { by: [0, 0, W, 420, "top"], film: [0, 420, W, 1500] }],
  [1.6, 3, { by: [0, 0, 330, 1010], film: [330, 0, 750, 1010], acci: [0, 1010, W, 470, "left"] }],
  [1.79, 4, { by: [0, 0, 330, 1010], film: [330, 0, 750, 1010], acci: [0, 1010, W, 470], dent: [40, 1500, 1090, 470, "bottom", 7] }],

  [2.125, 3, { film: [0, 0, W, 1240], note: [0, 1240, W, 680, "bottom"] }],
  [3.6, 3, { film: [0, 0, W, 760], note: [0, 1360, W, 560], one: [0, 760, 520, 600, "left"], day: [520, 760, 560, 600, "right"] }],
  [4.29, 3, { film: [0, 0, W, 700], twow: [0, 700, W, 660, "left"], note: [0, 1360, W, 560] }],
  [4.833, 3, { iq: [0, 0, W, 860, "top"], film: [0, 860, W, 1060] }],
  [5.2, 3, { iq: [0, 0, W, 560], film: [330, 560, 750, 800], andi: [0, 560, 330, 800, "left"], press: [0, 1360, W, 560, "bottom"] }],
  [5.46, 3, { iq: [0, 0, W, 330], pressed: [0, 330, W, 380, "left"], film: [330, 710, 750, 650], andi: [0, 710, 330, 650], press: [0, 1360, W, 560] }],

  [5.917, 3, { film: [0, 0, 420, 1180], ui: [420, 0, 660, 1180, "top"], went: [0, 1180, W, 740, "bottom"] }],
  [6.14, 3, { film: [0, 0, 420, 1180], ui: [420, 0, 660, 1180], went: [0, 1180, W, 270], out: [0, 1450, W, 470, "bottom"] }],
  [6.38, 3, { film: [0, 0, 420, 1180], ui: [420, 0, 660, 1180], onall: [0, 1180, W, 340, "left"], out: [0, 1520, W, 400] }],
  [6.72, 3, { film: [0, 0, 420, 1180], ui: [420, 0, 660, 1180], onall: [0, 1180, W, 290], accounts: [0, 1470, W, 450, "right"] }],
  [7.3, 4, { ...five(520, 880), all: [0, 0, W, 520, "top"], five: [0, 1400, W, 520, "bottom"] }],
  [7.72, 4, { ...five(430, 640), all: [0, 0, 480, 430], five: [480, 0, 600, 430], same: [0, 1070, W, 300, "left"], time: [0, 1370, W, 550, "bottom"] }],

  [8.5, 3, { film: [0, 0, W, 1420], andmy: [0, 1420, W, 500, "bottom"] }],
  [8.73, 3, { andmy: [0, 0, W, 260], boss: [0, 260, W, 900, "top"], film: [0, 1160, W, 760] }],
  [8.95, 3, { andmy: [0, 0, W, 200], boss: [0, 200, W, 560], film: [0, 760, 430, 620], liked: [430, 760, 650, 620, "right"], it: [0, 1380, W, 540, "bottom"] }],
  [9.542, 3, { she: [0, 0, W, 620, "top"], film: [0, 620, W, 1300] }],
  [9.67, 3, { she: [0, 0, W, 520], film: [0, 520, 400, 640], liked2: [400, 520, 680, 640, "right"], it2: [0, 1160, W, 760, "bottom"] }],
  // Then it is quiet, and all the room there is, is behind him.
  [10.2, 5, { film: full }],
  [10.56, 2, { film: [0, 0, 760, H], k1: [760, 0, 320, 960, "right"] }],
  [10.81, 2, { film: [0, 0, 560, H], k1: [560, 0, 520, 960], k2: [560, 960, 520, 960, "right"] }],
  [11.583, 0, { film: full }],
  [11.83, 4, { film: [0, 0, W, 1250], pub: [0, 1250, W, 430, "bottom"], line: [0, 1680, W, 240, "bottom"] }],
];
const world = document.querySelector("#world"), tiles = {};
const add = (id, cls, inner = "") => { const e = document.createElement("div"); e.className = "tile " + cls; e.id = id; e.innerHTML = inner; e.style.display = "none"; world.append(e); return tiles[id] = e; };
add("under", "ink", "<canvas width=1080 height=1920></canvas>");
add("film", "ink", "<canvas width=1080 height=1920></canvas>");
for (let n = 0; n < 5; n++) add("f" + n, "ink", "<canvas width=540 height=960></canvas>");
add("note", "paper", "<small>Draft</small><p></p>"); add("press", "paper", "<b>Publish</b>"); add("ui", "paper", "<img>");
for (const id in WORDS) add(id, WORDS[id][0], `<span>${WORDS[id][1]}</span>`);

const edge = { left: ([x, y, w, h]) => [x, y, 0, h], right: ([x, y, w, h]) => [x + w, y, 0, h], top: ([x, y, w, h]) => [x, y, w, 0], bottom: ([x, y, w, h]) => [x, y + h, w, 0] };
const WD = [25, 50, 75, 100, 125, 151], size = new Map(), CAP = .711;
const pic = new Image(); const ui = [];
let ready = false;
async function prepare() {
  await document.fonts.load("1000 40px Flex"); await document.fonts.load("560 40px Flex");
  for (const id in WORDS) { const s = tiles[id].querySelector("span"); tiles[id].style.display = ""; size.set(id, WD.map((w) => { s.style.fontStretch = w + "%"; return s.offsetWidth / 100; })); tiles[id].style.display = "none"; }
  for (let n = 0; n < 43; n++) { const i = new Image(); i.src = `assets/ui/${n}.jpg`; await i.decode(); ui.push(i); }
  ready = true;
}
// Fill a tile with its word: the font's own width first, stretched only where that ends.
function fill(id, w, h) {
  const s = tiles[id].querySelector("span"), low = /[a-z]/.test(WORDS[id][1]), m = Math.min(26, w * .07, h * .12), turn = id === "k1" || id === "k2";
  const long = Math.max(1, (turn ? h : w) - 2 * m), high = Math.max(1, (turn ? w : h) - 2 * m), cap = low ? .95 : CAP, fs = Math.min(high / cap, low ? long / size.get(id)[2] : 1e9);
  const t = size.get(id), want = long / fs; let i = t.findIndex((v) => v >= want); i = i < 0 ? 5 : Math.max(1, i);
  const k = clamp((want - t[i - 1]) / (t[i] - t[i - 1])), wd = WD[i - 1] + k * (WD[i] - WD[i - 1]), got = (t[i - 1] + k * (t[i] - t[i - 1]));
  s.style.fontSize = fs + "px"; s.style.fontStretch = wd + "%";
  const sx = (want / got) * (1 + .04 / got), y = m - fs * (low ? .1 : .145) + (low ? (high - fs * .95) / 2 : 0), x = m - fs * .02 * sx;
  s.style.transform = turn ? `translate(${m + high + fs * .145}px, ${x}px) rotate(90deg) scaleX(${sx})` : `translate(${x}px, ${y}px) scaleX(${sx})`;
}
const clamp = (x) => Math.min(1, Math.max(0, x));
// How much of him must be in the picture: face and some of the room.
function look(cv, img, w, h, t, tight = 0) {
  const g = cv.getContext("2d"), bw = t < 2.1 ? 560 : 700, bh = t < 2.1 ? 640 : 860;
  const cw = Math.max(2, Math.round(w)), ch = Math.max(2, Math.round(h)); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  const s = Math.max(w / 1080, h / 1920, Math.min(w / bw, h / bh)), fy = t < 2.1 ? 770 : 800;
  const x = Math.min(0, Math.max(w - 1080 * s, w / 2 - 540 * s)), y = Math.min(0, Math.max(h - 1920 * s, h / 2 - fy * s));
  g.imageSmoothingQuality = "high"; g.drawImage(img, x, y, 1080 * s, 1920 * s);
}
const TYPED = [[2.125, "I was "], [2.305, "writing "], [2.55, "it\n"], [2.685, "for "], [2.83, "later."]];
stage.draw(async (t) => {
  if (!ready) await prepare();
  const now = BEATS.findLastIndex(([s]) => t >= s - .001), [start, frames, to] = BEATS[now], n = (t - start) * stage.fps + 1;
  const p = frames ? Math.min(1, n / frames) : 1, rest = frames ? Math.max(0, n - frames) : 99;
  const e = 1 - (1 - p) ** 3 + .045 * Math.sin(rest * 1.9) * Math.exp(-.7 * rest);
  const before = BEATS[now - 1]?.[2] ?? {}, plate = stage.image("plate");
  // Behind the moving tiles there is always him, never a black gap.
  tiles.under.style.cssText = "left:0;top:0;width:1080px;height:1920px;z-index:0"; look(tiles.under.firstChild, plate, W, H, t);
  for (const id in tiles) {
    if (id === "under") continue;
    const el = tiles[id], b = to[id]; el.style.display = b ? "" : "none"; if (!b) continue;
    const a = before[id] ?? (b[4] ? edge[b[4]](b) : b), [x, y, w, h] = [0, 1, 2, 3].map((i) => a[i] + (b[i] - a[i]) * e);
    Object.assign(el.style, { left: x + "px", top: y + "px", width: Math.max(0, w) + "px", height: Math.max(0, h) + "px", transform: b[5] ? `rotate(${b[5] * e}deg)` : "", transformOrigin: "0 0", zIndex: b[4] ? 2 : 1 });
    el.style.setProperty("--p", b[4] ? (p < 1 ? 1 : Math.exp(-.4 * rest)) : 0);
    if (WORDS[id]) fill(id, w, h);
    if (id === "film") look(el.firstChild, plate, w, h, t);
    if (/^f\d$/.test(id)) look(el.firstChild, await stage.still("plate", Math.max(5.95, t - (4 - id[1]) * .0)), w, h, t);
    if (id === "ui") { const k = Math.min(42, Math.floor(clamp((t - 5.917) / 1.05) * 42)), i = el.firstChild; if (i.src !== ui[k].src) { i.src = ui[k].src; await i.decode(); } const s = w / 640; i.style.width = 720 * s + "px"; i.style.left = -28 * s + "px"; i.style.top = (h - 1180) * .3 - (k > 22 ? 20 : 20) * s + "px"; }
  }
  if (to.note) { const s = TYPED.filter(([at]) => t >= at - .001).map(([at, w]) => w.slice(0, Math.ceil((t - at) * 60) + 1)).join(""); tiles.note.querySelector("p").innerHTML = s + (Math.floor(t * 2.4) % 2 || t < 3.3 ? "<i></i>" : ""); }
  if (to.press) tiles.press.style.setProperty("--d", t > 5.5 && t < 5.75 ? "3px" : "26px");
  // Every new word shakes the shelf a little, and the knocks shake it more.
  const jolt = [10.56, 10.81, 12.75, 13].reduce((s, k) => t >= k - .001 ? s + Math.exp(-(t - k) * 13) * Math.cos((t - k) * 75) : s, 0);
  world.style.transform = `translate(${-20 * jolt}px, ${7 * jolt}px) scale(${1 + .02 * Math.abs(jolt)})`;
  lab.textContent = (to.film ? "AI-generated person" : "AI-generated\nperson") + (to.ui ? "\nReal PubNio screen,\ntest accounts, sped up" : "");
const at = tiles[to.film ? "film" : "f0"].style; lab.style.left = parseFloat(at.left) + 22 + "px"; lab.style.top = parseFloat(at.top) + 22 + "px"; lab.style.fontSize = to.ui || !to.film ? "19px" : "25px";
  for (const id in to) if (WORDS[id]) stage.says(WORDS[id][1]);
});

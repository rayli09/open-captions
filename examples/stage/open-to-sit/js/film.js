// The story in cut paper. One clock of twelve pictures a second moves everything, him too.
const C = { red: "#d8321f", cream: "#f7ecd2", navy: "#16305f", yellow: "#f6bd2c", pink: "#f59aa5", green: "#2e7d4f", sky: "#5fb0dc", ink: "#191820", orange: "#ee7a24", white: "#fffdf6", li: "#1465b8", fb: "#2f6be8" };
const stand = document.querySelector("#stand"), pieces = [];
const rnd = (n) => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
// A torn or cut edge, in per cent, with teeth of its own.
function edge(seed, rough, n = 16) {
  const p = []; const j = () => rough * (rnd(seed += 1.37) - .5);
  for (let i = 0; i < n; i++) p.push([i / n * 100, 1.5 + j() * 2]); for (let i = 0; i < 5; i++) p.push([99 + j() * .6, i / 5 * 100]);
  for (let i = 0; i < n; i++) p.push([100 - i / n * 100, 98 + j() * 2]); for (let i = 0; i < 5; i++) p.push([1 + j() * .6, 100 - i / 5 * 100]);
  return `polygon(${p.map(([a, b]) => a.toFixed(2) + "% " + b.toFixed(2) + "%").join(",")})`;
}
let made = 0;
// One piece of paper: when it lands, when it is gone, where its middle is, and where it comes from.
function piece(from, till, x, y, html, o = {}) {
  const el = document.createElement("div"); el.className = "p"; const s = ++made * 7.3;
  el.innerHTML = html; el.style.zIndex = o.z ?? 20; stand.append(el);
  pieces.push({ el, from, till, x, y, turn: o.turn ?? (rnd(s) - .5) * 9, by: o.by ?? ["drop", "left", "right"][made % 3], seed: s, scale: o.scale ?? 1, path: o.path, still: o.still });
  return el;
}
const said = [];
function word(from, till, x, y, text, size, font, bg, fg, o = {}) {
  said.push([from, till, text]); const s = made * 3.1 + 1, cutout = o.torn === false ? 1.2 : 5;
  return piece(from, till, x, y, `<div class="rim paper" style="clip-path:${edge(s, cutout)}"></div><div class="face paper" style="clip-path:${edge(s + 40, cutout * .8)};background-color:${C[bg] ?? bg};background-position:${rnd(s) * 900}px ${rnd(s + 2) * 700}px;color:${C[fg] ?? fg};font:${size}px/1 ${font};padding:.16em .26em .2em;${o.css ?? ""}">${text}</div>`, o);
}
const img = (src, w, extra = "") => `<img src="assets/${src}" style="width:${w}px;${extra}">`;
const rimmed = "filter:drop-shadow(5px 0 0 #fdf8ec) drop-shadow(-5px 0 0 #fdf8ec) drop-shadow(0 5px 0 #fdf8ec) drop-shadow(0 -5px 0 #fdf8ec)";
const chair = (a, b, x, y, w, o = {}) => piece(a, b, x, y, `<div style="${rimmed}">${img("chair.webp", w)}</div>`, o);
const APP = { in: ["li", "in", "700 170px/1 Flex"], f: ["fb", "f", "800 200px/1 Flex"], x: ["ink", "X", "500 170px/1 Flex"], at: ["white", "@", "600 170px/1 Flex"], cam: ["#d63a86", "◎", "700 190px/1 Flex"] };
const app = (k, a, b, x, y, w, o = {}) => { const [bg, ch, f] = APP[k], s = made + 5; return piece(a, b, x, y, `<div class="rim paper" style="border-radius:52px"></div><div class="face paper" style="width:230px;height:230px;border-radius:48px;background-color:${C[bg] ?? bg};color:${bg === "white" ? C.ink : "#fff"};font:${f};display:grid;place-content:center">${ch}</div>`, { scale: w / 230, ...o }); };
const house = (a, b, x, y, w, o = {}) => piece(a, b, x, y, `<div style="${rimmed}"><div style="width:${w}px;height:${w * .42}px;background:url(assets/house.jpg) 0 ${-w * .145}px/${w * 1.28}px;clip-path:polygon(0 12%,6% 7%,19% 3%,42% 2%,64% 5%,99% 24%,100% 30%,96% 33%,96% 78%,60% 84%,0 86%)"></div></div>`, o);
const shape = (a, b, x, y, w, h, colour, clip, o = {}) => piece(a, b, x, y, `<div class="paper" style="width:${w}px;height:${h}px;background-color:${C[colour] ?? colour};clip-path:${clip}"></div>`, { turn: 0, ...o });
const sun = (n) => `polygon(${Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? 37 : 50, a = i / n * Math.PI; return `${(50 + r * Math.cos(a)).toFixed(1)}% ${(50 + r * Math.sin(a)).toFixed(1)}%`; }).join(",")})`;
const bubble = (w, h) => `polygon(4% 6%,50% 0,95% 5%,100% 40%,96% 74%,60% 80%,30% 81%,14% 100%,16% 79%,3% 72%,0 38%)`;

// Where he stands on the sheet: x, y, size.
const AT = [[0, 0, 0, 1], [10.917, -190, 0, .8], [13.5, 0, 40, .84], [14.958, 0, 10, .84], [16.5, 0, 0, .84], [18, 0, 0, 1]];
// The sheets behind it all.
const BG = [
  [0, C.sky, "rays"], [1.958, C.pink, "dots"], [3.208, C.yellow, "dots"], [5.625, C.red, "rays"], [7.958, C.navy, ""], [8.708, C.cream, "ruled"], [9.75, C.red, "rays"],
  [10.917, C.sky, "dots"], [13.5, C.yellow, "rays"], [14.958, C.navy, "stars"], [16.5, C.green, "check"], [18, C.orange, "rays"], [20.333, C.pink, "rays"], [22.917, C.navy, ""], [23.833, C.navy, "rays"],
];
const PRINT = {
  "": "none", dots: "radial-gradient(#fff5 26%, transparent 30%) 0 0/44px 44px, radial-gradient(#fff5 26%, transparent 30%) 22px 22px/44px 44px",
  rays: "repeating-conic-gradient(from 0deg at 45% 46%, #ffffff30 0 9deg, transparent 9deg 18deg)", ruled: "repeating-linear-gradient(transparent 0 70px, #3b6ea866 71px 75px)",
  check: "conic-gradient(#fff3 25%, transparent 0 50%, #fff3 0 75%, transparent 0) 0 0/150px 150px", stars: "radial-gradient(#fff9 12%, transparent 15%) 0 0/130px 130px, radial-gradient(#fff6 8%, transparent 10%) 60px 80px/170px 170px",
};
const bg = document.createElement("div"), tone = document.createElement("div"); bg.className = "bg"; tone.className = "bg"; tone.style.cssText = "background:url(assets/paper.jpg) 0 0/2400px;mix-blend-mode:soft-light;opacity:.9"; stand.append(bg, tone); bg.style.zIndex = 1; tone.style.zIndex = 2;
const him = document.createElement("canvas"); him.id = "him"; him.width = 1080; him.height = 1920; him.style.zIndex = 10; stand.append(him);
const REAL = 24.792; // From here on it is the garden itself.

// 1. This chair is on LinkedIn.
piece(0, 1.9, 800, 400, `<div class="rim paper"></div><div class="face paper" style="width:520px;height:600px;background:${C.white}"><div class="paper" style="height:190px;background-color:${C.li}"></div><div style="position:absolute;left:40px;top:60px;width:270px;height:270px;border-radius:50%;background:${C.cream};border:14px solid ${C.green};overflow:hidden">${img("chair.webp", 250, "margin:22px 8px")}</div><div style="position:absolute;left:40px;top:370px;font:800 74px/1 Flex;color:${C.ink}">Chair</div><div style="position:absolute;left:40px;top:455px;font:500 38px/1.3 Flex;color:#555">Seat at Mom’s house\n1974 to now</div><div style="position:absolute;right:22px;top:225px;font:700 28px/1 Flex;color:#fff;background:${C.green};padding:12px 16px;border-radius:40px">#OpenToSit</div></div>`, { turn: 4, by: "still", z: 6 });
word(0, 1.9, 200, 130, "THIS", 130, "Anton", "ink", "cream", { by: "still", turn: -6 });
word(.42, 1.9, 235, 320, "CHAIR", 118, "Alfa", "yellow", "red", { turn: 4 });
word(.95, 1.9, 300, 1560, "is on", 120, "Young", "cream", "ink");
word(1.22, 1.9, 610, 1720, "LinkedIn.", 190, "'Dela'", "li", "white", { turn: -4 });
// 2. Because of my mom.
word(1.98, 3.16, 330, 180, "BECAUSE", 140, "Anton", "cream", "ink", { turn: -5 });
word(2.4, 3.16, 760, 330, "of my", 130, "Courier", "yellow", "ink", { turn: 6 });
word(2.72, 3.16, 600, 1600, "MOM.", 330, "Chango", "red", "cream", { turn: -5 });
// 3. She's selling it, and I said okay, I'll put it on Facebook,
chair(3.22, 5.6, 790, 390, 520, { turn: 5, z: 6 });
word(3.25, 5.6, 270, 200, "She’s", 110, "Young", "cream", "ink", { turn: -5 });
word(3.5, 5.6, 290, 380, "SELLING", 130, "Alfa", "red", "cream", { turn: 3 });
piece(3.7, 5.6, 930, 560, `<div class="rim paper" style="clip-path:${sun(14)};inset:-14px"></div><div class="face paper" style="width:250px;height:250px;clip-path:${sun(14)};background-color:${C.green};color:#fff;display:grid;place-content:center;text-align:center;font:58px/1 Anton">$40\nO.B.O.</div>`, { turn: 12, by: "drop" });
word(4.1, 5.6, 300, 1500, "“okay”", 120, "Shrik", "sky", "white", { turn: -6 });
word(4.55, 5.6, 400, 1700, "put it on", 100, "Courier", "cream", "ink", { turn: 3 });
app("f", 5.0, 5.6, 890, 1600, 300, { turn: 9 });
// 4. and she goes, no no no, put it on ALL of them.
house(5.64, 7.9, 760, 330, 640, { turn: -3, z: 5, by: "right" });
word(5.98, 7.9, 230, 180, "NO", 190, "Anton", "cream", "ink", { turn: -8, by: "drop" });
word(6.25, 7.9, 470, 330, "NO", 230, "Alfa", "yellow", "ink", { turn: 7, by: "drop" });
word(6.5, 7.9, 240, 510, "NO", 260, "Chango", "ink", "yellow", { turn: -5, by: "drop" });
word(6.68, 7.9, 330, 1360, "put it on", 100, "Courier", "cream", "ink", { turn: -3 });
word(7.02, 7.9, 340, 1610, "ALL", 270, "Bagel", "yellow", "red", { turn: 4, by: "drop" });
word(7.4, 7.9, 800, 1790, "of them.", 120, "Shrik", "cream", "red", { turn: -4 });
[["f", 900, 1000], ["in", 760, 1470], ["x", 960, 1290], ["cam", 930, 1590], ["at", 900, 760]].forEach(([k, x, y], i) => app(k, 7.05 + i * .085, 7.9, x, y, 230, { turn: -14 + i * 8, by: "drop" }));
// 5. Mom.
word(8.0, 8.66, 540, 330, "mom.", 230, "Courier", "cream", "ink", { turn: -3, by: "drop" });
// 6. It's a chair.
chair(8.74, 9.7, 750, 420, 640, { turn: -4, z: 6, by: "drop" });
word(8.76, 9.7, 250, 200, "It’s a", 120, "Young", "sky", "white", { turn: -6 });
word(9.1, 9.7, 540, 1640, "CHAIR.", 260, "Alfa", "orange", "cream", { turn: 3, by: "drop" });
// 7. Put it on the LinkedIn!
house(9.76, 10.88, 780, 560, 560, { turn: 3, z: 5, by: "still" });
shape(9.78, 10.88, 480, 270, 940, 520, "white", bubble(), { by: "drop", z: 15, turn: -2 });
word(9.8, 10.88, 360, 150, "Put it on", 100, "Anton", "white", "ink", { turn: -3, torn: false });
word(10.12, 10.88, 480, 310, "THE", 120, "Anton", "yellow", "ink", { turn: -5, by: "drop" });
word(10.3, 10.88, 540, 1630, "LINKEDIN!", 200, "Dela", "li", "white", { turn: -4, by: "drop" });
// 8. So I put it on all of them.  (the real screen)
const phone = piece(10.95, 13.45, 750, 590, `<div class="rim paper" style="inset:-16px;border-radius:60px;background-color:${C.ink}"></div><div class="face" style="width:560px;height:1010px;border-radius:44px;overflow:hidden;background:#fcfcfa"><img id="ui" style="position:absolute;left:-14px;top:-6px;width:590px"></div>`, { turn: 4, by: "right", z: 12 });
word(11.0, 13.45, 210, 170, "SO I", 120, "Anton", "ink", "cream", { turn: -6 });
word(11.25, 13.45, 215, 330, "PUT IT", 110, "Alfa", "cream", "red", { turn: 4 });
word(11.55, 13.45, 330, 1560, "ON ALL", 200, "Bagel", "red", "cream", { turn: -4, by: "drop" });
word(12.1, 13.45, 730, 1730, "of them.", 150, "Shrik", "yellow", "ink", { turn: 3 });
// 9. It took me one minute.
piece(13.52, 14.92, 780, 330, `<div class="rim paper" style="border-radius:50%"></div><div class="face paper" style="width:470px;height:470px;border-radius:50%;background-color:${C.white};box-shadow:inset 0 0 0 26px ${C.red}">${Array.from({ length: 12 }, (_, i) => `<i style="position:absolute;left:227px;top:48px;width:16px;height:44px;background:${C.ink};transform-origin:8px 187px;transform:rotate(${i * 30}deg)"></i>`).join("")}<b id="hand" style="position:absolute;left:222px;top:75px;width:26px;height:180px;background:${C.red};transform-origin:13px 160px"></b></div>`, { turn: 0, by: "drop", z: 6 });
word(13.55, 14.92, 280, 200, "It took me", 90, "Courier", "cream", "ink", { turn: -5 });
word(14.0, 14.92, 270, 400, "ONE", 210, "Anton", "ink", "yellow", { turn: 5, by: "drop" });
word(14.25, 14.92, 540, 1640, "MINUTE.", 230, "Alfa", "red", "cream", { turn: -3, by: "drop" });
// 10. I told her it took all day.
piece(14.98, 16.46, 540, 300, `<div class="rim paper" style="clip-path:${sun(18)};inset:-16px"></div><div class="face paper" style="width:330px;height:330px;clip-path:${sun(18)};background-color:${C.yellow}"></div>`, { still: 1, z: 5, by: "still", path: (t) => { const a = -2.9 + (t - 14.98) / 1.48 * 2.7; return [540 + 560 * Math.cos(a), 760 + 620 * Math.sin(a)]; } });
word(15.0, 16.46, 340, 1380, "I told her", 100, "Courier", "cream", "ink", { turn: -4 });
word(15.65, 16.46, 330, 1570, "it took", 120, "Young", "pink", "ink", { turn: 3 });
word(15.9, 16.46, 600, 1750, "ALL DAY.", 220, "Chango", "yellow", "navy", { turn: -4, by: "drop" });
// 11. She made me a lasagna.
const wave = (seed) => `polygon(0 40%,${Array.from({ length: 21 }, (_, i) => `${i * 5}% ${(18 + 16 * Math.sin(i * 1.3 + seed)).toFixed(0)}%`).join(",")},100% 100%,0 100%)`;
piece(16.9, 17.96, 560, 1540, `<div style="position:relative;width:860px;height:400px">${[["#f3cf62", 0], ["#c92f1c", 46], ["#f9e8b4", 92], ["#8f2413", 138], ["#f3cf62", 184], ["#c92f1c", 230]].map(([c, y], i) => `<div class="paper" style="position:absolute;left:${40 + (i % 2) * 14}px;right:${40 + (i % 2) * 14}px;top:${y}px;height:120px;background-color:${c};clip-path:${wave(i * 2)}"></div>`).join("")}<div class="paper" style="position:absolute;left:0;right:0;top:270px;height:130px;background-color:${C.sky};clip-path:polygon(0 0,100% 0,100% 24%,95% 26%,90% 100%,10% 100%,5% 26%,0 24%)"></div></div>`, { turn: -3, by: "right", z: 14 });
word(16.52, 17.96, 240, 1330, "She made me", 84, "Young", "cream", "ink", { turn: -4, z: 22 });
word(17.0, 17.96, 540, 1780, "A LASAGNA.", 170, "Anton", "red", "cream", { turn: 2, by: "drop", z: 22 });
// 12. And then somebody buys it. Off LinkedIn!
chair(18.02, 20.3, 760, 450, 600, { turn: 6, z: 6, by: "still", path: (t) => t < 19.7 ? [760, 450] : [760 + ((t - 19.7) / .6) ** 2 * 900, 450 - (t - 19.7) * 160] });
word(18.05, 20.3, 230, 170, "And then", 90, "Courier", "cream", "ink", { turn: -5 });
word(18.4, 20.3, 270, 340, "SOMEBODY", 116, "Anton", "ink", "cream", { turn: 3 });
word(18.9, 20.3, 220, 500, "buys it.", 110, "Shrik", "red", "cream", { turn: -4 });
word(18.95, 19.72, 800, 480, "SOLD", 170, "Alfa", "red", "cream", { turn: -16, by: "drop", z: 21 });
word(19.36, 20.3, 260, 1480, "OFF", 190, "Bagel", "yellow", "ink", { turn: -6, by: "drop" });
word(19.62, 20.3, 590, 1700, "LINKEDIN!", 190, "Dela", "li", "white", { turn: 3, by: "drop" });
// 13. And my mom is so smug, she's like,
house(20.36, 22.88, 600, 420, 900, { turn: -2, z: 5, by: "left" });
word(20.38, 21.8, 260, 160, "And my mom", 96, "Young", "cream", "ink", { turn: -4 });
word(20.85, 21.8, 330, 1500, "is so", 120, "Courier", "yellow", "ink", { turn: 4 });
word(21.05, 21.8, 620, 1690, "SMUG", 330, "Chango", "red", "cream", { turn: -4, by: "drop" });
// 14. See? See?
shape(21.84, 22.88, 330, 320, 640, 620, "white", bubble(), { by: "drop", z: 15, turn: -5 });
word(21.86, 22.88, 330, 265, "SEE?", 160, "Alfa", "yellow", "ink", { turn: -6, by: "drop", z: 22 });
word(22.35, 22.88, 650, 1650, "SEE?", 360, "Alfa", "yellow", "red", { turn: 5, by: "drop" });
// 15. So I go, okay, who bought it?
word(22.95, 23.8, 540, 260, "So I go, okay,", 120, "Courier", "cream", "ink", { turn: -3 });
word(23.9, 24.75, 330, 200, "WHO", 240, "Anton", "yellow", "ink", { turn: -5, by: "drop" });
word(24.15, 24.75, 740, 390, "bought", 150, "Shrik", "cream", "red", { turn: 4 });
word(24.4, 24.75, 540, 1650, "IT?", 380, "Chango", "red", "cream", { turn: -6, by: "drop" });
// 16. It's my uncle. The papers are gone: he really stands there.
word(24.82, 26.1, 260, 170, "It’s my", 110, "Young", "cream", "ink", { turn: -5 });
word(25.15, 26.1, 540, 1650, "UNCLE.", 300, "Alfa", "yellow", "red", { turn: 3, by: "drop" });
// 17. He lives right there.
word(26.7, 28.27, 250, 140, "He lives", 110, "Courier", "cream", "ink", { turn: -5 });
word(27.1, 28.27, 440, 1560, "RIGHT", 250, "Anton", "red", "cream", { turn: -4, by: "drop" });
word(27.4, 28.27, 680, 1760, "THERE.", 200, "Bagel", "yellow", "ink", { turn: 3, by: "drop" });
shape(27.1, 28.27, 700, 300, 250, 190, "red", "polygon(0 35%,58% 35%,58% 5%,100% 50%,58% 95%,58% 65%,0 65%)", { by: "left", turn: 14, z: 21 });
// 18. He paid for shipping.
word(28.36, 29.95, 300, 160, "He paid for", 110, "Courier", "cream", "ink", { turn: -4 });
piece(28.9, 31.8, 800, 1540, `<div style="${rimmed}">${img("box.webp", 470)}</div>`, { by: "drop", turn: -4, z: 18 });
word(28.95, 29.95, 420, 1770, "SHIPPING.", 180, "Alfa", "red", "cream", { turn: -3, by: "drop" });
word(30.05, 31.8, 330, 1560, "PubNio", 180, "900 180px/1 Flex", "white", "ink", { turn: -3, by: "drop", torn: false, css: "font:900 180px/1 Flex;letter-spacing:-.03em;" });
word(30.3, 31.8, 420, 1745, "One post, every account.", 66, "600 66px/1 Flex", "yellow", "ink", { turn: 1, by: "left", torn: false, css: "font:650 66px/1 Flex;" });

const flat = new OffscreenCanvas(1080, 1920).getContext("2d"), ui = []; let ready = false;
stage.draw(async (time) => {
  if (!ready) {
    await Promise.all(["Alfa", "Anton", "Shrik", "Bagel", "Chango", "Young", "Courier", "Dela"].map((f) => document.fonts.load(`40px ${f}`))); await document.fonts.load("800 40px Flex");
    await Promise.all([...document.images].filter((i) => i.src).map((i) => i.decode()));
    for (const [a, b] of [[12, 20], [38, 88]]) for (let n = a; n <= b; n++) { const i = new Image(); i.src = `assets/ui/${n}.jpg`; await i.decode(); ui[n] = i; }
    for (const p of pieces) { p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; p.fit = Math.min(1, 1030 / p.w); }
    ready = true;
  }
  const t = Math.floor(time * 12 + .001) / 12, real = time >= REAL - .001;
  const k = BG.findLastIndex(([a]) => time >= a - .001), [since, colour, print] = BG[k];
  bg.style.display = tone.style.display = him.style.display = real ? "none" : ""; document.querySelector("#plate").style.visibility = real ? "" : "hidden";
  const drift = Math.floor((t - since) * 6); bg.style.background = PRINT[print] === "none" ? colour : `${PRINT[print].replace("from 0deg", `from ${drift * 1.5}deg`)}, ${colour}`; tone.style.backgroundPosition = `${-(k * 137) % 700}px ${-(Math.floor(t * 4) % 2) * 60}px`;
  if (!real) {
    const cutout = await stage.still("subject", t + .0001), g = him.getContext("2d");
    flat.globalCompositeOperation = "copy"; flat.drawImage(cutout, 0, 0, 1080, 1920); flat.globalCompositeOperation = "source-in"; flat.fillStyle = "#fdf8ec"; flat.fillRect(0, 0, 1080, 1920);
    g.clearRect(0, 0, 1080, 1920); g.save(); g.shadowColor = "#0007"; g.shadowBlur = 26; g.shadowOffsetX = 12; g.shadowOffsetY = 18; g.drawImage(flat.canvas, 0, 0); g.restore();
    for (let a = 0; a < 16; a++) g.drawImage(flat.canvas, Math.cos(a * Math.PI / 8) * 13, Math.sin(a * Math.PI / 8) * 13);
    g.drawImage(cutout, 0, 0, 1080, 1920);
    const [mx, my, mz] = AT.findLast(([a]) => time >= a - .001).slice(1); const pop = Math.exp(-(t - since) * 14) * .06, sway = Math.floor(t * 4) % 2 ? .35 : -.35;
    him.style.transformOrigin = "40% 100%"; him.style.transform = `translate(${mx}px, ${my}px) rotate(${sway}deg) scale(${mz + pop})`;
  }
  for (const p of pieces) {
    const on = time >= p.from - .021 && time < p.till; p.el.style.display = on ? "" : "none"; if (!on) continue;
    const n = p.by === "still" ? 9 : Math.floor((time - p.from + .021) * 12), e = [.42, .92, 1.04][n] ?? 1, boil = p.still ? 0 : (rnd(p.seed + Math.floor(t * 5)) - .5) * 1.6;
    let [x, y] = p.path ? p.path(t) : [p.x, p.y], z = p.scale * p.fit;
    if (p.by === "left") x -= (1 - e) * 900; if (p.by === "right") x += (1 - e) * 900; if (p.by === "drop") z *= 1 + (1 - e) * 1.2;
    // Nothing hangs over the edge that somebody has to read.
    const half = p.w * z / 2 * Math.cos(p.turn / 57.3) + p.h * z / 2 * Math.abs(Math.sin(p.turn / 57.3)); if (!p.path && e === 1 && half < 530) x = Math.min(1064 - half, Math.max(16 + half, x));
    Object.assign(p.el.style, { left: "0px", top: "0px", transform: `translate(${x - p.w / 2}px, ${y - p.h / 2}px) rotate(${p.turn + boil}deg) scale(${z})` });
  }
  if (time >= 10.9 && time < 13.45) { const c = time - 10.95, n = c < .75 ? Math.round(clamp(c / .75) * 8) + 12 : Math.min(88, Math.round(38 + (c - .75) / 1.05 * 48)), i = document.querySelector("#ui"); if (i.src !== ui[n].src) { i.src = ui[n].src; await i.decode(); } }
  if (time >= 13.5 && time < 14.95) document.querySelector("#hand").style.transform = `rotate(${Math.floor((t - 13.5) * 12) * 21}deg)`;
  lab.textContent = (real ? "AI-generated people" : "AI-generated person") + (time >= 10.95 && time < 13.45 ? "\nReal PubNio screen, test accounts, sped up" : "");
  for (const [a, b, text] of said) if (time >= a && time < b) stage.says(text);
});
function clamp(x) { return Math.min(1, Math.max(0, x)); }

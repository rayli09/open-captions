const { width: W, height: H } = stage;
const clamp = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k;
const land = (x, p = 3) => 1 - (1 - clamp(x)) ** p, ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const spring = (x, stiff = 15, damp = 7.5) => x <= 0 ? 0 : 1 - Math.exp(-damp * x) * Math.cos(stiff * x);
const top2d = document.querySelector("#top"); top2d.width = W; top2d.height = H;
const ink = top2d.getContext("2d");
const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
const CUT = 1.5;
// ---- A word blown up: where it stands, when it is said, how large it is then and how large it gets.
const words = [
  { text: "PRESSURE", rubber: [236, 92, 34], at: 1.86, x: 1562, y: 190, wide: 540, to: 620, lean: .04 },
  { text: "WORRY", rubber: [247, 184, 24], at: 4.32, x: 385, y: 235, wide: 470, to: 720, lean: -.07 },
  { text: "FEAR", rubber: [120, 84, 196], at: 4.9, x: 1566, y: 500, wide: 430, to: 610, lean: -.05 },
  { text: "ANGER", rubber: [216, 34, 44], at: 5.78, x: 380, y: 590, wide: 500, to: 730, lean: .06 },
  { text: "DESPAIR", rubber: [28, 110, 190], at: 6.3, x: 1556, y: 830, wide: 540, to: 640, lean: .04 },
];
// What is said between them, small and still.
const small = [
  { text: "Picture how you increase the", from: 0, to: 1.5, x: 960, y: 960 },
  { text: "increase the", from: 1.2, to: 1.86, x: 1580, y: 190, late: 1.5 },
  { text: "on yourself", from: 2.14, to: 3.6, x: 1580, y: 390 },
  { text: "by stewing in", from: 2.94, to: 4.7, x: 385, y: 105 },
  { text: "and", from: 4.6, to: 5.3, x: 1580, y: 370 },
  { text: "and", from: 5.94, to: 6.7, x: 1580, y: 700 },
  { text: "To get relief,", from: 7.26, to: 9.22, x: 385, y: 850 },
  { text: "you must", from: 8.32, to: 9.22, x: 385, y: 930 },
  { text: "reduce the", from: 8.6, to: 9.22, x: 385, y: 1010 },
];
const LET_GO = 8.6, pics = {};
let info, sheet;
// Any letter in any colour: assets/balloons.webp holds, one above the other, the light on it, its rim, a window and a lamp mirrored in it, and its shape. Here they become rubber.
function blown(ch, rgb) {
  const [x, w, h] = info.letters[ch], part = [0, 1, 2, 3, 4].map((k) => sheet.getImageData(x, k * info.high, w, h).data), out = new ImageData(w, h), base = rgb.map((v) => (v / 255) ** 2.2);
  for (let i = 0; i < w * h * 4; i += 4) {
    const light = (part[0][i] / 255) ** 2, rim = (part[1][i] / 255) ** 2, shine = (part[2][i] / 255) ** 2 * .95, lamp = (part[3][i] / 255) ** 2 * .3;
    base.forEach((b, j) => { const c = b * (.3 + .95 * light) + b * b * .25 + b * rim * .55 + shine * [1, .97, .9][j] + lamp * [1, .86, .62][j]; out.data[i + j] = 255 * Math.min(1, c) ** (1 / 2.2); }); out.data[i + 3] = part[4][i];
  }
  const c = new OffscreenCanvas(w, h); c.getContext("2d").putImageData(out, 0, 0); return c;
}
function balloonWord(w, t, i) {
  if (t < w.at || t < CUT) return;
  const u = t - w.at, blow = spring(u / .75, 13, 5.5), press = ease((t - w.at) / (7.6 - w.at)), strain = clamp((t - 6.6) / 1.4);
  const wide = lerp(w.wide, w.to, press) * (.25 + .75 * Math.max(0, blow)), n = w.text.length;
  const set = [...w.text].map((c) => info.letters[c]), total = set.reduce((s, m) => s + m[3] * .97, 0), k = wide / total;
  let x = -total / 2;
  set.forEach((m, j) => {
    const c = w.text[j], img = pics[`${w.text}-${c}`], mid = x + m[3] / 2; x += m[3] * .97;
    // Tight rubber trembles, more and more; then each letter is let go and shoots off.
    const shake = strain * (t < LET_GO ? 1 : 0) * Math.sin(t * 61 + j * 2.1 + i) * .018, breathe = Math.sin(t * 2.3 + j * .9 + i * 1.7);
    let px = w.x + mid * k * Math.cos(w.lean), py = w.y + mid * k * Math.sin(w.lean) + breathe * 5, turn = w.lean + breathe * .018 + shake, size = k;
    const free = t - LET_GO - ((j * 7 + i * 5) % 11) * .035;
    if (free > 0) {
      const a = (px < W / 2 ? Math.PI : 0) + ((j * 37 + i * 53) % 17 / 17 - .5) * 2.1, far = 900 * free + 1900 * free * free, wag = Math.sin(free * 27 + j * 2) * 90 * Math.min(1, free * 4);
      px += Math.cos(a) * far - Math.sin(a) * wag; py += Math.sin(a) * far * .8 + Math.cos(a) * wag; turn += free * (j % 2 ? 9 : -8); size *= Math.max(.16, 1 - free * 1.5);
    }
    const lag = clamp(u / .75 - j * .03), squash = 1 + (1 - lag) * .4 * Math.sin(u * 20), tall = lerp(1.25, 1.75, press) * (free > 0 ? Math.max(.6, 1 - free) : 1);
    if (px < -500 || px > W + 500 || py < -500 || py > H + 500) return;
    ink.save(); ink.translate(px, py); ink.rotate(turn);
    ink.save(); ink.rotate(-turn); ink.translate(16 + 26 * size, 22 + 40 * size); ink.rotate(turn); ink.scale(size / squash, size * squash * tall); ink.globalAlpha = .34; ink.drawImage(img.shade, -m[1] / 1.2, -m[2] / 1.2, m[1] / .6, m[2] / .6); ink.restore();
    ink.scale(size / squash, size * squash * tall); ink.drawImage(img.pic, -m[1] / 1.2, -m[2] / 1.2, m[1] / .6, m[2] / .6);
    ink.restore();
  });
}
function plain(text, x, y, size, alpha = 1, colour = "#2b1c10") {
  ink.save(); ink.globalAlpha = alpha; ink.font = `600 ${size}px Fredoka`; ink.textAlign = "center"; ink.fillStyle = colour; ink.fillText(text, x, y); ink.restore();
}
stage.draw(async (t) => {
  if (!info) {
    await document.fonts.load("600 60px Fredoka"); info = await (await fetch("assets/balloons.json")).json();
    const all = await picture("assets/pictures/balloons.webp"); sheet = new OffscreenCanvas(all.width, all.height).getContext("2d", { willReadFrequently: true }); sheet.drawImage(all, 0, 0);
    for (const w of words) for (const c of w.text) {
      const pic = blown(c, w.rubber), shade = new OffscreenCanvas(Math.ceil(pic.width * .42), Math.ceil(pic.height * .42)), s = shade.getContext("2d");
      s.filter = "blur(5px)"; s.drawImage(pic, 0, 0, shade.width, shade.height); s.filter = "none"; s.globalCompositeOperation = "source-in"; s.fillStyle = "#1c1004"; s.fillRect(0, 0, shade.width, shade.height); pics[`${w.text}-${c}`] = { pic, shade };
    }
  }
  ink.clearRect(0, 0, W, H);
  if (t < CUT + .36) {
    if (t < CUT) { const g = ink.createLinearGradient(0, 760, 0, H); g.addColorStop(0, "rgb(20 12 4 / 0)"); g.addColorStop(1, "rgb(20 12 4 / .6)"); ink.fillStyle = g; ink.fillRect(0, 760, W, 320); }
  }
  // Words come as they are heard.
  const heard = (s) => s.text.split(" ").reduce((o, w) => { const hit = stage.words.find((q) => q.start >= o.after - .01 && q.text.toLowerCase().replace(/[^a-z]/g, "") === w.toLowerCase().replace(/[^a-z]/g, "")); if (hit) o.after = hit.start; o.list.push([w, hit ? hit.start : s.from]); return o; }, { after: s.from - .2, list: [] }).list;
  words.forEach((w, i) => stage.says(w.text, () => balloonWord(w, t, i)));
  for (const s of small) if (t >= (s.late ?? s.from) && t < s.to) {
    const size = t < CUT && s.from === 0 ? 78 : 70; ink.save(); ink.font = `600 ${size}px Fredoka`; const all = ink.measureText(s.text).width; let x = s.x - all / 2; ink.fillStyle = s.from === 0 && t < CUT ? "#fff6e2" : "#2b1c10";
    stage.says(s.text, () => { for (const [w, at] of heard(s)) { ink.globalAlpha = t >= at - .02 ? 1 : 0; ink.fillText(w, x, s.y); x += ink.measureText(w + " ").width; } }); ink.restore();
  }
  if (t >= 9.22) { const u = t - 9.22; stage.says("pressure.", () => { ink.save(); ink.translate(1580, 560 + 14 * land(u / .5)); ink.scale(1, .72 + .28 * Math.exp(-u * 6) + .05 * Math.sin(u * 9) * Math.exp(-u * 3)); ink.font = "600 132px Fredoka"; ink.textAlign = "center"; ink.fillStyle = "#a33a10"; ink.fillText("pressure.", 0, 0); ink.restore(); }); }
});

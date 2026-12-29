const { width: W, height: H } = stage;
const clamp = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k, ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)), land = (x, p = 3) => 1 - (1 - clamp(x)) ** p;
const sheet = () => new OffscreenCanvas(W, H).getContext("2d"), suit = sheet(), sign = sheet(), front = sheet();
scene.width = W; scene.height = H; const paint = stage.shader(scene, THEATRE);
const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---- The speech, as wide as the suit. A new line pushes the old ones up.
const speech = ["It|0 gives|.2 me|.48", "a|.86 great|1.16 deal|1.6", "of|2.08 pleasure|2.36", "to|3.5 introduce|4.22", "to|4.84 you|5.2", "a|8.7 man|8.9 who|9.26", "needs|9.84 no|10.3", "introduction.|10.9", "I|12.6 give|12.94 you|13.22"]
  .map((l) => l.split(" ").map((w) => { const [text, at] = w.split("|"); return { text: text.toUpperCase(), at: +at }; }));
const WIDE = 690, FLOOR = 968;
function speak(ink, t) {
  const track = TRACK[Math.min(TRACK.length - 1, stage.frame)], cx = (track[0] + track[1]) / 2 + 16;
  let y = FLOOR; const rows = [];
  for (let i = speech.length - 1; i >= 0; i--) {
    const l = speech[i], from = l[0].at; if (t < from - .1) continue;
    ink.font = "100px Anton"; const size = Math.min(228, 100 * WIDE / ink.measureText(l.map((w) => w.text).join(" ")).width), tall = size * .86 + 26, k = land((t - from + .1) / .2, 3);
    rows.push({ l, size, y: y + tall * (1 - k), k, old: clamp((FLOOR - y) / tall - .85) / .5 }); y -= tall * k;
  }
  // Between two sentences the suit is wiped clean.
  const gone = (l) => l[0].at < 6 ? clamp((t - 5.52) / .22) : l[0].at < 12 ? clamp((t - 11.95) / .3) : clamp((t - 13.42) / .2);
  for (const { l, size, y, k, old } of rows) {
    const g = Math.max(gone(l), clamp(old)); if (g >= 1 || y < 380) continue; ink.font = `${size}px Anton`; ink.textBaseline = "alphabetic"; ink.textAlign = "left";
    let x = cx - ink.measureText(l.map((w) => w.text).join(" ")).width / 2;
    for (const { text, at } of l) { const on = land((t - at + .06) / .12, 2); if (t >= at - .06) stage.says(text, () => { ink.globalAlpha = on * (1 - g); ink.fillStyle = t < at + .34 ? "#ffcf4a" : "#d9cfb8"; ink.fillText(text, x, y - g * 90 + (1 - on) * 40); }); x += ink.measureText(text + " ").width; }
  }
  ink.globalAlpha = 1;
  // George's name, either side of his tie.
  for (const [text, x, y, at, turn] of [["GEORGE", 1262, 1052, 5.96, -.12], ["JOHNSON", 1610, 1050, 6.8, .13]]) { if (t < at - .05 || t > 8.4) continue; const on = land((t - at + .05) / .14), off = clamp((t - 8.1) / .3); stage.says(text, () => { ink.save(); ink.translate(x, y + (1 - on) * 40); ink.rotate(turn); ink.font = "58px Anton"; ink.textAlign = "center"; ink.globalAlpha = on * (1 - off); ink.fillStyle = "#ffcf4a"; ink.fillText(text, 0, 0); ink.restore(); }); }
}
// ---- His name in lamps.
const rows = [["GEORGE", 13.72, 10, 196], ["JOHNSON", 15.2, 232, 196]];
let lamps;
function wire() {                                                        // where the lamps sit: along the middle of the strokes
  lamps = []; const s = new OffscreenCanvas(W, H).getContext("2d", { willReadFrequently: true });
  rows.forEach(([word, , y, size], r) => { s.clearRect(0, 0, W, H); s.font = `${size}px Anton`; s.letterSpacing = "26px"; const w = s.measureText(word).width - 26; let x = (W - w * 1.62) / 2; for (const c of word) { const cw = s.measureText(c).width; s.save(); s.translate(x, y + size); s.scale(1.62, 1); s.fillStyle = "#fff"; s.fillText(c, 0, 0); s.restore(); x += cw * 1.62; }
    const d = s.getImageData(0, 0, W, H).data, on = (px, py) => d[(Math.round(py) * W + Math.round(px)) * 4 + 3] > 128, step = 22;
    for (let py = y; py < y + size + 20; py += step) for (let px = 60; px < W - 60; px += step) if (on(px, py) && on(px - 8, py) && on(px + 8, py) && on(px, py - 8) && on(px, py + 8)) lamps.push([px, py, r]); });
}
function lights(ink, t) {
  if (t < 13.3) return; if (!lamps) wire();
  rows.forEach(([word, at, y, size], r) => { const on = t < at ? .0 : 1; ink.save(); ink.font = `${size}px Anton`; ink.letterSpacing = "26px"; const w = ink.measureText(word).width - 26; let x = (W - w * 1.62) / 2;
    stage.says(word, () => { for (const c of word) { const cw = ink.measureText(c).width; ink.save(); ink.translate(x, y + size); ink.scale(1.62, 1); ink.fillStyle = on ? "#7a1410" : "#170a14"; if (on) { ink.shadowColor = "#ff8a2a"; ink.shadowBlur = 46; } ink.fillText(c, 0, 0); ink.shadowColor = "transparent"; ink.lineWidth = 6; ink.strokeStyle = on ? "#ffd071" : "#33202a"; ink.strokeText(c, 0, 0); ink.restore(); x += cw * 1.62; } }); ink.restore(); });
  for (const [x, y, r] of lamps) { const at = rows[r][1], since = t - at - (x / W) * .22, on = since > 0 ? .82 + .18 * Math.sin(t * 9 - x * .012 + y * .01) : 0;
    if (!on) { ink.fillStyle = "#3a2830"; ink.beginPath(); ink.arc(x, y, 5, 0, 7); ink.fill(); continue; }
    const g = ink.createRadialGradient(x, y, 0, x, y, 20); g.addColorStop(0, `rgb(255 250 225 / ${on})`); g.addColorStop(.32, `rgb(255 226 140 / ${on})`); g.addColorStop(.5, `rgb(255 150 50 / ${on * .35})`); g.addColorStop(1, "rgb(255 120 30 / 0)"); ink.fillStyle = g; ink.fillRect(x - 20, y - 20, 40, 40); }
}
function confetti(ink, t) {
  if (t < 15.25) return; const u = t - 15.25, cols = ["#ffcf4a", "#fbf3df", "#e2413a", "#f0a23c", "#8fc9e8"];
  for (let i = 0; i < 320; i++) { const s = i % 2 ? 1 : -1, x0 = s > 0 ? -20 : W + 20, vx = s * (300 + rnd(i) * 1050), vy = -900 - rnd(i + .3) * 1000, drag = (1 - Math.exp(-1.5 * u)) / 1.5, x = x0 + vx * drag, y = 900 + vy * drag + 330 * u * u + Math.sin(u * 5 + i) * 14; if (y > H + 30) continue;
    ink.save(); ink.translate(x, y); ink.rotate(u * (3 + rnd(i + .7) * 7) + i); ink.scale(1, Math.cos(u * (5 + rnd(i + .9) * 8) + i)); ink.fillStyle = cols[i % 5]; ink.fillRect(-15, -8, 30, 16); ink.restore(); }
}
stage.draw(async (t) => {
  await document.fonts.load("100px Anton");
  for (const ink of [suit, sign, front]) { ink.resetTransform(); ink.globalAlpha = 1; ink.clearRect(0, 0, W, H); }
  speak(suit, t); lights(sign, t); confetti(front, t);
  // The camera: both, George, both, and George for good.
  const g1 = ease((t - 5.75) / .7) * (1 - ease((t - 8.15) / .6)), g2 = ease((t - 13.45) / .9), drift = .03 * Math.min(1, t / 5);
  const zoom = lerp(lerp(1.06 + drift, 1.62, g1), 1.36, g2), eye = [lerp(lerp(900, 1330, g1), 1402, g2), lerp(lerp(512, 745, g1), 678, g2)];
  const who = Math.max(g1, g2); 
  paint({ plate: stage.image("plate"), subject: stage.image("subject"), suit: suit.canvas, sign: sign.canvas, front: front.canvas, frame: stage.frame, zoom, eye, leave: 760 * ease((t - 13.5) / .8), open: ease((t - 13.5) / .85) * .97, show: 0, lit: ease((t - 13.8) / .3), spot: [lerp(560, 1402, who), lerp(560, 800, who)] });
});

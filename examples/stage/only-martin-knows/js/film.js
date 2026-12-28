// The film is cut in frames, as film is. A picture is a still that the lens moves over, or a strip of ready frames.
const canvas = document.getElementById("film"), g = canvas.getContext("2d", { alpha: false }), W = 1920, H = 1080; canvas.width = W; canvas.height = H;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, out = (p) => 1 - (1 - clamp(p)) ** 3, ease = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };
const PAPER = "#f4ecdc", INK = "#1f1b16", SUN = "#f2622a", SEA = "#1d8f9c", QUIET = "#6a5f50";
// [picture, first frame, last frame, zoom at the first and the last, where the lens looks (0 to 1)]. "strip" plays the frames of assets/film by their numbers.
const SHOTS = [
  ["strip", 0, 122], ["portrait", 123, 125, 1, 1.03], ["portrait", 126, 129, 1.5, 1.56, .5, .42], ["crossing", 130, 139, 1.12, 1.04], ["wall", 140, 159, 1, 1.05],
  ["hands", 160, 161, 1, 1], ["negative", 162, 163, 1, 1], ["hands", 164, 165, 1.4, 1.4, .56, .5], ["eye", 166, 179, 1, 1.07], ["strip", 180, 198], ["poster", 199, 203, 1.08, 1.02],
  ["strip", 204, 206], ["pupil", 207, 214, 1.12, 1], ["phone", 215, 217, 1.7, 1.66, .5, .56], ["phone", 218, 225, 1.24, 1.2, .5, .54], ["office", 226, 237, 1, 1.03], ["strip", 238, 243],
  ["tv", 244, 282, 1.3, 1.36, .52, .40], ["tv", 283, 330, 1.92, 2.02, .42, .45], ["screen", 331, 470], ["strip", 471, 9999],
];
const HOLDS = { 96: 95, 97: 95, 99: 98, 100: 98, 101: 98 }, LAST = 581;               // the fingerprints stay on twos and threes
const kept = new Map(); // decoded pictures, the newest dozen
async function picture(file) {
  if (kept.has(file)) return kept.get(file); const image = await createImageBitmap(await (await fetch(`assets/${file}.webp`)).blob());
  kept.set(file, image); if (kept.size > 12) { const [old, was] = kept.entries().next().value; was.close(); kept.delete(old); } return image;
}
function say(text, x, y, size, colour, { weight = 700, align = "left", space = -.02, on = g } = {}) {
  on.font = `${weight} ${size}px bricolage`; on.letterSpacing = `${space * size}px`; on.textAlign = align; on.textBaseline = "alphabetic"; on.fillStyle = colour; stage.says(text, () => on.fillText(text, x, y)); return on.measureText(text).width;
}
const box = (c, x, y, w, h, r, colour) => { c.fillStyle = colour; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

// ---- words that lie in a picture: on the poster, in the phone, on the television. Places are pixels of the still.
const lie = (a, b, c, w, h, draw) => { g.save(); g.transform((b[0] - a[0]) / w, (b[1] - a[1]) / w, (c[0] - a[0]) / h, (c[1] - a[1]) / h, a[0], a[1]); draw(); g.restore(); };
const IN = {
  poster: () => lie([640, 95], [1270, 103], [632, 962], 740, 1000, () => { g.globalAlpha = .9; say(POSTER.over, 370, 160, 156, "#241c14", { weight: 800, align: "center", space: -.03 }); say(POSTER.under, 370, 890, 66, "#241c14", { align: "center" }); g.globalAlpha = 1; }),
  phone: () => lie([650, 262], [1012, 226], [866, 948], 480, 1000, () => { say(FEED.who, 98, 172, 40, INK); say(FEED.what, 30, 790, 66, INK, { weight: 800 }); say(FEED.more, 32, 850, 34, "#6b6254", { weight: 500 }); }),
  tv: (n) => lie([749, 334], [1200, 334], [749, 670], 900, 670, () => { const p = out((n - 246) / 7); g.beginPath(); g.roundRect(6, 0, 890, 662, 40); g.clip(); g.translate(0, (1 - p) * 220);
    g.fillStyle = "#c8301c"; g.fillRect(0, 440, 900, 76); g.fillStyle = PAPER; g.fillRect(0, 516, 900, 160); say(NEWS[0], 52, 496, 56, "#fff6e8", { weight: 800, space: 0 }); say(NEWS[1], 50, 602, 84, INK, { weight: 800 });
    g.translate(0, (p - 1) * 220); g.globalAlpha = .10; g.fillStyle = "#000"; for (let y = n % 2 * 3; y < 670; y += 6) g.fillRect(0, y, 900, 2.4); g.globalAlpha = .07; g.fillStyle = "#dff"; g.fillRect(0, (n * 23) % 900 - 160, 900, 130); g.globalAlpha = 1; }),
};

// ---- the app, filmed off a screen: drawn sharp on a sheet, then the lens keeps only its middle in focus
const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }), glass = sheet(W, H), s = glass.getContext("2d"), small = sheet(W / 6, H / 6), soft = small.getContext("2d"), hazed = sheet(W, H), z = hazed.getContext("2d");
function app(n, face) {
  s.fillStyle = PAPER; s.fillRect(0, 0, W, H); const on = s, typed = ASK.say.slice(0, clamp(Math.floor((n - ASK.from) / ASK.each) + 1, 0, ASK.say.length)), sent = out((n - 381) / 9), y = mix(560, 236, sent);
  // the question
  const wide = mix(1340, 1130, sent); s.shadowColor = "rgb(80 50 20 / .16)"; s.shadowBlur = 60; s.shadowOffsetY = 22; box(s, 290, y - 92, wide, 148, 74, "#fffdf8"); s.shadowColor = "transparent";
  const w = typed ? say(typed, 366, y + 4, 66, INK, { on, weight: 600 }) : 0; if (n < 381 && (n - ASK.from + 60) % 30 < 18 || (typed && typed.length < ASK.say.length)) { s.fillStyle = SUN; s.fillRect(372 + w, y - 52, 6, 70); }
  if (n < 383) { const p = n >= 380 ? .88 : 1; s.save(); s.translate(1550, y - 18); s.scale(p, p); s.fillStyle = typed ? SUN : "#d9cfbe"; s.beginPath(); s.arc(0, 0, 50, 0, 7); s.fill(); s.strokeStyle = "#fffdf8"; s.lineWidth = 9; s.lineCap = s.lineJoin = "round"; s.beginPath(); s.moveTo(0, 20); s.lineTo(0, -20); s.moveTo(-17, -4); s.lineTo(0, -21); s.lineTo(17, -4); s.stroke(); s.restore(); }
  // his answer, and the button
  const a = out((n - 384) / 8); if (a > 0) { s.globalAlpha = a; const Y = 402 + (1 - a) * 40; s.save(); s.beginPath(); s.arc(362, Y, 66, 0, 7); s.clip(); s.drawImage(face, 690, 170, 560, 560, 296, Y - 66, 132, 132); s.restore(); say(FROM[0], 456, Y - 4, 58, INK, { on, weight: 800 }); say(FROM[1], 456, Y + 50, 43, QUIET, { on, weight: 500 }); s.globalAlpha = 1; }
  STEPS.forEach(([what, from], i) => { const p = out((n - from) / 7); if (p <= 0) return; const Y = 592 + i * 142 + (1 - p) * 34; s.globalAlpha = p; box(s, 296, Y - 72, 100, 100, 30, i === 1 ? "#2f6fd6" : i ? INK : "#2f9a5f"); say(String(i + 1), 346, Y - 1, 58, "#fffdf8", { on, align: "center", weight: 800 }); say(what, 456, Y + 4, 82, INK, { on, weight: 700 }); s.globalAlpha = 1; });
  const b = n < STEPS[1][1] ? 0 : 1 + Math.exp(-(n - STEPS[1][1]) / 4) * -Math.cos((n - STEPS[1][1]) / 2.6); if (b > 0) { const X = 1610, Y = 742; s.save(); s.translate(X, Y); s.scale(b, b); box(s, -120, 58, 240, 66, 33, "rgb(60 40 20 / .16)"); s.fillStyle = "#cfc3ae"; s.beginPath(); s.ellipse(0, 40, 150, 72, 0, 0, 7); s.fill(); s.fillStyle = "#e6dcc9"; s.beginPath(); s.ellipse(0, 26, 150, 72, 0, 0, 7); s.fill();
    s.fillStyle = "#1c4690"; s.beginPath(); s.ellipse(0, 12, 112, 54, 0, 0, 7); s.fill(); s.fillRect(-112, -28, 224, 40); s.fillStyle = "#2f6fd6"; s.beginPath(); s.ellipse(0, -28, 112, 54, 0, 0, 7); s.fill(); s.fillStyle = "rgb(255 255 255 / .38)"; s.beginPath(); s.ellipse(-34, -46, 46, 14, -.18, 0, 7); s.fill(); s.restore(); }
  const c = POINTER.findIndex((k) => k[0] > n); if (c > 0) { const [f0, x0, y0] = POINTER[c - 1], [f1, x1, y1] = POINTER[c], p = ease((n - f0) / (f1 - f0)); s.save(); s.translate(mix(x0, x1, p), mix(y0, y1, p)); s.scale(2.5, 2.5); s.beginPath(); for (const [px, py] of [[0, 0], [0, 27], [6.5, 21], [11, 31], [15.5, 29], [11.2, 19.2], [20, 18.6]]) s.lineTo(px, py); s.closePath(); s.lineJoin = "round"; s.lineWidth = 4; s.strokeStyle = "#fffdf8"; s.stroke(); s.fillStyle = INK; s.fill(); s.restore(); }
}
function filmed(n) { // where the lens is: near the letters while they are typed, then back for the answer, then slowly in
  const back = ease((n - 378) / 13), p = (n - 331) / 50, x = mix(mix(860, 990, p), 930, back), y = mix(548, mix(560, 590, clamp((n - 391) / 80)), back), zoom = mix(mix(1.5, 1.42, p), mix(1.0, 1.09, clamp((n - 391) / 80)), back), turn = mix(mix(-.035, -.02, p), mix(.014, .004, clamp((n - 391) / 80)), back);
  const lens = (c, from) => { c.save(); c.translate(W / 2, H / 2); c.rotate(turn); c.scale(zoom, zoom); c.drawImage(from, -x, -y, W, H); c.restore(); };
  soft.imageSmoothingQuality = "high"; soft.drawImage(glass, 0, 0, W / 6, H / 6); g.fillStyle = PAPER; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = "high"; lens(g, glass);
  z.globalCompositeOperation = "source-over"; z.fillStyle = PAPER; z.fillRect(0, 0, W, H); lens(z, small); z.globalCompositeOperation = "destination-in"; const f = z.createLinearGradient(0, 0, 0, H); for (const [at, k] of [[0, 1], [.16, 0], [.88, 0], [1, 1]]) f.addColorStop(at, `rgb(0 0 0 / ${k * mix(1, .6, back)})`); z.fillStyle = f; z.fillRect(0, 0, W, H); g.drawImage(hazed, 0, 0);
  const l = g.createRadialGradient(900, 420, 200, 960, 540, 1250); l.addColorStop(0, "#ffffff"); l.addColorStop(.6, "#f6ebd8"); l.addColorStop(1, "#c4a988"); g.globalCompositeOperation = "multiply"; g.fillStyle = l; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over";
}

// ---- grain: one tile of noise, laid down somewhere else on every frame
let dice = 7; const toss = () => (dice = dice * 48271 % 2147483647) / 2147483647, tile = sheet(512, 512); { const c = tile.getContext("2d"), d = c.createImageData(512, 512); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (toss() + toss() + toss() - 1.5) * 105; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } c.putImageData(d, 0, 0); }
function grain(n, much) { g.save(); g.globalCompositeOperation = "overlay"; g.globalAlpha = much; g.translate(-(n * 197 % 512), -(n * 331 % 512)); g.scale(1.3, 1.3); g.fillStyle = g.createPattern(tile, "repeat"); g.fillRect(0, 0, W + 512, H + 512); g.restore(); }

const boot = Promise.all([500, 600, 700, 800].map((w) => document.fonts.load(`${w} 60px bricolage`)));
stage.draw(async (t) => {
  await boot; const n = Math.min(LAST, Math.floor(t * 30 + .01)), [name, from, till, z0 = 1, z1 = z0, cx = .5, cy = .5] = SHOTS.find((x) => n <= x[2]); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  if (name === "screen") { app(n, await picture("pictures/portrait")); filmed(n); return grain(n, .16); }
  if (name === "strip") g.drawImage(await picture(`film/${String(HOLDS[n] ?? n).padStart(3, "0")}`), 0, 0, W, H);
  else { const zoom = mix(z0, z1, till > from ? (n - from) / (till - from) : 0), shake = name === "tv" ? 0 : 2.2; g.save(); g.translate(W / 2 + Math.sin(n * 2.1) * shake, H / 2 + Math.cos(n * 2.9) * shake); g.scale(zoom, zoom); g.translate(-cx * W, -cy * H); const air = name === "tv" ? Math.floor((n - 244) * .8) : -1;
    g.drawImage(await picture(air >= 0 && air < 31 ? `film/tv${String(air).padStart(3, "0")}` : `pictures/${name}`), -6 * !!shake, -6 * !!shake, W + 12 * !!shake, H + 12 * !!shake); if (air >= 31) g.drawImage(await picture(`film/tv${String(air).padStart(3, "0")}`), 730, 320, 490, 370); IN[name]?.(n); g.restore(); }
  if (n >= RED.from && n < RED.till) { g.save(); g.translate(960, 760); g.rotate(-.05); const how = { align: "center", weight: 800, space: -.045 }; say(RED.say, 13, 188, 470, "#fff1da", how); say(RED.say, 0, 175, 470, "#e0200a", how); g.restore(); }
  if (n >= 283 && n <= 330) { const l = g.createLinearGradient(0, 0, 1150, 0); l.addColorStop(0, "rgb(8 7 6 / .82)"); l.addColorStop(.6, "rgb(8 7 6 / .5)"); l.addColorStop(1, "rgb(8 7 6 / 0)"); g.fillStyle = l; g.fillRect(0, 0, W, H); TITLE.forEach(([word, at], i) => { if (n >= at) say(word, 130, 390 + i * 190, 196 * (1 + .05 * (1 - out((n - at) / 4))), i === 1 ? "#ffb21f" : "#fff6e8", { weight: 800, space: -.04 }); }); }
  if (n >= 471) { const l = g.createLinearGradient(0, 0, 1050, 0); l.addColorStop(0, "rgb(4 52 56 / .72)"); l.addColorStop(.6, "rgb(4 52 56 / .42)"); l.addColorStop(1, "rgb(4 52 56 / 0)"); g.fillStyle = l; g.fillRect(0, 0, W, H);
    const a = out((n - PEACE.from) / 9) * (1 - ease((n - PEACE.till + 5) / 5)), b = out((n - NAME.from) / 9), c = out((n - NAME.from - 9) / 10), lift = Math.sin(n / 17) * 5;
    g.globalAlpha = a; if (a > 0) say(PEACE.say, 120, 350 + lift + (1 - a) * 14, 136, "#fffaf0"); g.globalAlpha = b; if (b > 0) say(NAME.say, 114, 330 + lift + (1 - b) * 18, 190, "#fffaf0", { weight: 800, space: -.045 }); g.globalAlpha = c; if (c > 0) say(NAME.line, 124, 420 + lift, 58, "#fffaf0", { weight: 600 }); g.globalAlpha = 1; }
  grain(n, n >= 471 ? .16 : .3);
});

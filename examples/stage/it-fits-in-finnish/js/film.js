const SOFT = { willReadFrequently: true }; // all by the processor: the graphics card is not needed
const W = 1920, H = 1080, TAU = Math.PI * 2, g = document.getElementById("film").getContext("2d", SOFT);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a));
const ease = (p) => (p = clamp(p), p * p * p * (p * (6 * p - 15) + 10)), hump = (p) => p <= 0 || p >= 1 ? 0 : Math.sin(Math.PI * p);
const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d", SOFT); };

// ---------------------------------------------------------------- WORDS
const NAME = "Otherwise", DOES = "translates software.";
const LATIN = "'Avenir Next'", ARAB = "'Geeza Pro'", HEBREW = "'Arial Hebrew'", THAI = "Thonburi", HAN = "'PingFang SC'", KANA = "'Hiragino Sans'", HANGUL = "'Apple SD Gothic Neo'";
// One minute, all round the earth: 20:00 in Greenwich, 21 June 2027.
const NOW = Date.UTC(2027, 5, 21, 20, 0);
// at: when it comes. ask, no, yes: the dialog. note: what the tool did; {..} is measured on the page.
const STOPS = [
  { at: -9, name: "English", city: "London", zone: "Europe/London", lat: 51.5, lon: -.1, ask: "Delete this photo?", no: "Delete", yes: "Keep", note: "" },
  { at: 2.4, name: "German", city: "Berlin", zone: "Europe/Berlin", lat: 52.5, lon: 13.4, ask: "Dieses Foto wirklich löschen?", no: "Löschen", yes: "Behalten", note: "Button let out by {belt} px." },
  { at: 4, name: "Finnish", city: "Helsinki", zone: "Europe/Helsinki", lat: 60.2, lon: 24.9, ask: "Haluatko varmasti poistaa tämän valokuvan?", no: "Poista", yes: "Säilytä", note: "Too long." },
  { at: 5.6, same: true, ask: "Poistetaanko tämä valokuva?", no: "Poista", yes: "Säilytä", note: "Reworded, not squeezed." },
  { at: 7.2, name: "Turkish", city: "Istanbul", zone: "Europe/Istanbul", lat: 41, lon: 29, ask: "Bu fotoğraf silinsin mi?", no: "Sil", yes: "Kalsın", note: "The i keeps its dot." },
  { at: 8.8, name: "Ukrainian", city: "Kyiv", zone: "Europe/Kiev", lat: 50.5, lon: 30.5, ask: "Видалити це фото?", no: "Видалити", yes: "Залишити", note: "" },
  { at: 9.6, name: "Arabic", city: "Cairo", zone: "Africa/Cairo", lat: 30, lon: 31.2, ask: "هل تريد حذف هذه الصورة؟", no: "حذف", yes: "احتفاظ", note: "Turned round.", face: ARAB, rtl: true, size: 80 },
  { at: 11.2, name: "Hebrew", city: "Jerusalem", zone: "Asia/Jerusalem", lat: 31.8, lon: 35.2, ask: "למחוק את התמונה הזאת?", no: "למחוק", yes: "להשאיר", note: "The dog did that himself.", face: HEBREW, rtl: true, size: 80 },
  { at: 12.8, name: "Thai", city: "Bangkok", zone: "Asia/Bangkok", lat: 13.8, lon: 100.5, ask: "ต้องการลบรูปนี้ไหม", no: "ลบ", yes: "เก็บไว้", note: "Raised by {rise} px, for the marks.", face: THAI, tall: 34, photo: 350 },
  { at: 14.4, name: "Vietnamese", city: "Hanoi", zone: "Asia/Ho_Chi_Minh", lat: 21, lon: 105.8, ask: "Bạn có muốn xóa ảnh này không?", no: "Xóa", yes: "Giữ lại", note: "", tall: 20, photo: 334 },
  { at: 15.3, name: "Chinese", city: "Beijing", zone: "Asia/Shanghai", lat: 39.9, lon: 116.4, ask: "删除这张照片？", no: "删除", yes: "保留", note: "Taken in by {in} px.", face: HAN, photo: 262 },
  { at: 16.9, name: "Korean", city: "Seoul", zone: "Asia/Seoul", lat: 37.6, lon: 127, ask: "이 사진을 삭제할까요?", no: "삭제", yes: "유지", note: "", face: HANGUL },
  { at: 17.7, name: "Japanese", city: "Tokyo", zone: "Asia/Tokyo", lat: 35.7, lon: 139.7, ask: "この写真を削除しますか？", no: "削除", yes: "残す", note: "", face: KANA, size: 68 },
  { at: 18.6, name: "Portuguese", city: "São Paulo", zone: "America/Sao_Paulo", lat: -23.5, lon: 313.4, ask: "Quer mesmo apagar esta foto?", no: "Apagar", yes: "Manter", note: "Asks if you really mean it." },
  { at: 20.2, name: "Icelandic", city: "Reykjavík", zone: "Atlantic/Reykjavik", lat: 64.1, lon: 338.1, ask: "Eyða þessari mynd?", no: "Eyða", yes: "Geyma", note: "" },
];
const REPLY = 21.8, SAYS = "Amma getur notað þetta núna.", MEANS = "Grandma can use this now.", LAST = 23.4, KEPT = "She kept the dog.";

// ---------------------------------------------------------------- MEASURES
const HORIZON = 846, MID = 474, R = 48, EDGE = 16, IN = 28, PAD = 46, BAR = 92, GAP = 12, MOST = 1400;
const LINE = 88;
const width = (text, font) => { g.font = font; return g.measureText(text).width; };
const big = (s) => `700 ${s.size ?? 76}px ${s.face ?? LATIN}`, small = (s) => `600 40px ${s.face ?? LATIN}`;
for (const s of STOPS) {
  s.no_ = Math.max(148, Math.round(width(s.no, small(s))) + 76); s.yes_ = Math.max(148, Math.round(width(s.yes, small(s))) + 76);
  s.long = Math.round(width(s.ask, big(s))); s.w = Math.min(MOST, Math.max(s.long + 2 * PAD, s.no_ + s.yes_ + GAP + 2 * IN)); s.w += s.w % 2;
  s.photo ??= 320; s.tall ??= 0; s.side = s.rtl ? -1 : 1; s.end = s.w;
}
const by = (name) => STOPS.find((s) => s.name === name);
const TRUE = { belt: by("German").yes_ - STOPS[0].yes_, rise: by("Thai").tall, in: by("Vietnamese").w - by("Chinese").w };
for (const s of STOPS) s.note = s.note.replace(/{(\w+)}/, (_, k) => TRUE[k]);
// After the last answer the box says something itself, and needs no buttons.
const WORDS = [...STOPS, { ...STOPS.at(-1), at: REPLY, same: true, ask: SAYS, w: Math.round(width(SAYS, big({}))) + 2 * PAD, photo: 320 }];
const PRESS = [...STOPS.slice(1).filter((s) => !s.same).map((s) => s.at), REPLY];

// ---------------------------------------------------------------- SPRINGS
// A spring is linear: every change adds its own answer to all before, so any moment can be asked for alone.
const answer = (u, fast, loss) => { if (u <= 0) return 0; const d = fast * Math.sqrt(1 - loss * loss); return 1 - Math.exp(-loss * fast * u) * (Math.cos(d * u) + loss * fast / d * Math.sin(d * u)); };
const follow = (key, t, { fast = 17, loss = .62, late = 0 } = {}) => WORDS.reduce((v, s, i) => i ? v + (s[key] - WORDS[i - 1][key]) * answer(t - s.at - late, fast, loss) : v, WORDS[0][key]);

// ---------------------------------------------------------------- INK: one line of type that flows into the next
// Each line is kept as distances to its edges. Between two lines the distances are mixed, first on the side where one begins to read.
const FAR = 16, AIR = 24;
function field(text, font, up, down) {
  const w = Math.ceil(width(text, font)) + 2 * AIR, h = up + down, c = sheet(w, h), INF = 1e9; c.font = font; c.direction = /[\u0590-\u06ff]/.test(text) ? "rtl" : "ltr"; c.textAlign = "center"; c.fillText(text, w / 2, up);
  const px = c.getImageData(0, 0, w, h).data, o = new Float64Array(w * h), n = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) { const a = px[i * 4 + 3] / 255; o[i] = a >= 1 ? 0 : a <= 0 ? INF : Math.max(0, .5 - a) ** 2; n[i] = a >= 1 ? INF : a <= 0 ? 0 : Math.max(0, a - .5) ** 2; }
  const line = (f, off, step, len, v, z, q) => { for (let i = 0; i < len; i++) q[i] = f[off + i * step]; let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let i = 1, s; i < len; i++) { do { const r = v[k]; s = (q[i] - q[r] + i * i - r * r) / (i - r) / 2; } while (s <= z[k] && --k > -1); k++; v[k] = i; z[k] = s; z[k + 1] = INF; }
    for (let i = 0, k = 0; i < len; i++) { while (z[k + 1] < i) k++; f[off + i * step] = q[v[k]] + (i - v[k]) ** 2; } };
  const L = Math.max(w, h) + 1, v = new Uint16Array(L), z = new Float64Array(L), q = new Float64Array(L); for (const f of [o, n]) { for (let x = 0; x < w; x++) line(f, x, w, h, v, z, q); for (let y = 0; y < h; y++) line(f, y * w, 1, w, v, z, q); }
  const d = new Float32Array(w * h); for (let i = 0; i < w * h; i++) d[i] = clamp(Math.sqrt(n[i]) - Math.sqrt(o[i]), -FAR, FAR); return { d, w, h };
}
const pot = sheet(W, 200);
// lines: [{ at, text, font, rtl }]. place(s, wide) says where the left edge of line s is now.
function flow(t, lines, place, base, colour, { up = 84, down = 40, wave = .2, long = .24, c = g } = {}) {
  let i = 0; while (i + 1 < lines.length && lines[i + 1].at <= t) i++; const b = lines[i], a = lines[i - 1], u = t - b.at, put = (s) => (s.wide ??= width(s.text, s.font), Math.round(place(s, s.wide)));
  if (!a || a.text === b.text || u >= wave + long) { if (!b.text) return; c.font = b.font; c.direction = b.rtl ? "rtl" : "ltr"; c.textAlign = b.rtl ? "right" : "left"; c.fillStyle = colour; stage.says(b.text, () => c.fillText(b.text, b.rtl ? put(b) + Math.round(b.wide) : put(b), base)); return; }
  const both = [a, b].map((s) => { const x = put(s) - AIR; if (!s.text) return { x, w: 0 }; s.kept ??= field(s.text, s.font, up, down); return { x, w: s.kept.w, d: s.kept.d }; }), [A, B] = both;
  const l = Math.min(...both.map((s) => s.w ? s.x : 1e9)), r = Math.max(...both.map((s) => s.x + s.w)), w = r - l, h = up + down, im = pot.createImageData(w, h), rgb = colour.match(/\d+/g);
  for (let x = 0; x < w; x++) {
    const p = ease((u - wave * (b.rtl ? 1 - x / w : x / w)) / long), xa = x + l - A.x, xb = x + l - B.x, swell = -.6 * Math.sin(Math.PI * p);
    for (let y = 0; y < h; y++) { const da = xa >= 0 && xa < A.w ? A.d[y * A.w + xa] : -FAR, db = xb >= 0 && xb < B.w ? B.d[y * B.w + xb] : -FAR, k = clamp(mix(da, db, p) + swell + .5), at = (y * w + x) * 4; if (k > 0) { im.data[at] = rgb[0]; im.data[at + 1] = rgb[1]; im.data[at + 2] = rgb[2]; im.data[at + 3] = k * 255; } }
  }
  pot.canvas.width = w; pot.canvas.height = h; pot.putImageData(im, 0, 0); stage.says(b.text || a.text, () => c.drawImage(pot.canvas, l, base - up));
}

// ---------------------------------------------------------------- SKY: where sun and moon really stand
const rad = Math.PI / 180, sin = (d) => Math.sin(d * rad), cos = (d) => Math.cos(d * rad), n = NOW / 864e5 - 10957.5;
const star = (lam, beta) => { const e = 23.439, x = cos(beta) * cos(lam), y = cos(e) * cos(beta) * sin(lam) - sin(e) * sin(beta), z = sin(e) * cos(beta) * sin(lam) + cos(e) * sin(beta); return { ra: Math.atan2(y, x) / rad, dec: Math.asin(z) / rad }; };
const m0 = 357.528 + .9856003 * n, sunLam = 280.46 + .9856474 * n + 1.915 * sin(m0) + .02 * sin(2 * m0), l0 = 218.316 + 13.176396 * n, m1 = 134.963 + 13.064993 * n, D0 = l0 - sunLam;
const SUN = star(sunLam, 0), MOON = star(l0 + 6.289 * sin(m1) + 1.274 * sin(2 * D0 - m1) + .658 * sin(2 * D0) - .186 * sin(m0), 5.128 * sin(93.272 + 13.22935 * n)), LIT = (1 - cos(D0)) / 2;
const stands = ({ ra, dec }, lat, lon) => { const h = 280.46062 + 360.98564737 * n + lon - ra; return { alt: Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(h)) / rad, west: cos(dec) * sin(h) }; };
const TRIP = STOPS.filter((s) => !s.same);
// The way goes east all the time, so the sun runs back the evening, through the night, into the morning.
function whereAt(t) { let lat = TRIP[0].lat, lon = TRIP[0].lon; TRIP.forEach((s, i) => { if (!i) return; const p = ease(ramp(t, s.at, s.at + (s.lon - TRIP[i - 1].lon > 60 ? .95 : .6))); lat += (s.lat - TRIP[i - 1].lat) * p; lon += (s.lon - TRIP[i - 1].lon) * p; }); return { lat, lon }; }
const LIGHT = [ // how high the sun stands: the sky in the evening, in the morning, the sea
  [-30, "#121a33", "#121a33", "#080d1c"], [-13, "#1d2745", "#1f2d50", "#0b1226"], [-8, "#6a3f4c", "#4a6490", "#131d37"], [-5, "#a94a40", "#7d90b8", "#16253f"], [-1.6, "#df653c", "#e9aa9c", "#1a3049"],
  [2.5, "#f5a04b", "#f6c795", "#1b445b"], [6, "#f9c354", "#fadb9e", "#1a4f64"], [13, "#d6e2c0", "#d6e4d2", "#17586c"], [20, "#97d1e2", "#a4d6e4", "#125b72"], [40, "#62b6dc", "#62b6dc", "#0c5a77"], [90, "#4aa4d6", "#4aa4d6", "#0a5674"]].map(([a, ...c]) => [a, c.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)))]);
const light = ({ alt, west }) => { let i = 0; while (i < LIGHT.length - 2 && LIGHT[i + 1][0] < alt) i++; const [a, x] = LIGHT[i], [b, y] = LIGHT[i + 1], p = ramp(alt, a, b), c = x.map((c, k) => c.map((v, j) => mix(v, y[k][j], p))); return [over(c[1], c[0], ease(ramp(west, -.35, .35))), c[2]]; };
const rgb = (c, a) => `rgba(${c.map((v) => Math.round(v)).join()},${a ?? 1})`, over = (a, b, p) => a.map((v, i) => mix(v, b[i], p));
const grain = sheet(256, 256); { const r = dice(5), im = grain.createImageData(256, 256); for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = r() > .5 ? 255 : 0; im.data[i + 3] = 5 * r(); } grain.putImageData(im, 0, 0); }

const STARS = (() => { const r = dice(41); return Array.from({ length: 74 }, () => [r(), r(), r()]); })();
function world(t) {
  const { lat, lon } = whereAt(t), sun = stands(SUN, lat, lon), moon = stands(MOON, lat, lon), [top, sea] = light(sun), face = ease(ramp(lat, -12, 12)) * 2 - 1, night = ramp(sun.alt, -1, -10);
  const x = (b) => 960 + 690 * b.west * face, y = (b) => HORIZON - b.alt * 17;
  g.fillStyle = rgb(top); g.fillRect(0, 0, W, HORIZON); const sunny = over([232, 66, 32], [255, 249, 222], ramp(sun.alt, 3, 17));
  if (night > 0) for (const [a, b, c] of STARS) { const X = ((a * 2600 - lon * 11) % 2600 + 2600) % 2600 - 100; g.fillStyle = rgb([255, 244, 220], night * (.25 + .6 * c)); g.beginPath(); g.arc(X, 12 + b * (HORIZON - 40), 1.2 + 1.9 * c * c, 0, TAU); g.fill(); }
  g.save(); g.beginPath(); g.rect(0, 0, W, HORIZON); g.clip(); g.fillStyle = rgb(sunny); g.beginPath(); g.arc(x(sun), y(sun), 92, 0, TAU); g.fill();
  // The moon, two and a half days past full; its dark rim is on the side away from the sun.
  if (night > 0 && moon.alt > -8) { const mx = x(moon), my = y(moon); g.globalAlpha = night; g.fillStyle = "#f1ead6"; g.beginPath(); g.arc(mx, my, 62, 0, TAU); g.fill(); g.clip(); g.translate(mx, my); g.scale(face, 1); g.fillStyle = rgb(top); g.beginPath(); g.arc(0, 0, 63, Math.PI / 2, -Math.PI / 2, true); g.ellipse(0, 0, 63 * (2 * LIT - 1), 63, 0, -Math.PI / 2, Math.PI / 2, false); g.fill(); }
  g.restore();
  g.fillStyle = rgb(sea); g.fillRect(0, HORIZON, W, H - HORIZON);
  // Their light on the water: short strokes, wider the nearer they come.
  // where words stand, the water stays dark.
  const path = (px, alt, colour, much, r) => { if (much <= .01) return; const d = dice(77); for (let i = 0; i < 46; i++) { const k = (i / 46) ** 1.7, yy = Math.round(HORIZON + 3 + k * 226), wide = (r * (.9 - .35 * k) + 60 * k) * (.35 + .9 * d()), off = (d() - .5) * r * (.5 + 1.2 * k) + 9 * Math.sin(t * (1.1 + d()) + i); const X = px + off, clear = yy < 872 ? 1 : ramp(X, 780, 940) * ramp(X, 1500, 1340); if (clear < .75) continue; g.fillStyle = rgb(colour, clear * much * (1 - .75 * k) * (.5 + .5 * Math.sin(t * (1.4 + 2 * d()) + i * 2.1) ** 2)); g.beginPath(); g.roundRect(px + off - wide / 2, yy, wide, 2.5 + 4 * k, 3); g.fill(); } };
  path(x(sun), sun.alt, sunny, ramp(sun.alt, -3.5, 1) * .85, 92); path(x(moon), moon.alt, [240, 232, 210], night * ramp(moon.alt, -1, 3) * .6, 62);
      const lamp = night > .5 ? moon : sun; return { sun, moon, top, night, lean: clamp((x(sun) - 960) / 690, -1, 1) * (1 - night) + clamp((x(moon) - 960) / 690, -1, 1) * night };
}

// ---------------------------------------------------------------- THE PHOTOGRAPH
const LAWN = [1480, 420], FEET = .845; // the garden is as wide as the widest box, and one sees as much of it as the box is wide
const garden = sheet(...LAWN), blades = sheet(...LAWN);
{ const [w, h] = LAWN, r = dice(11), G = garden, sky = G.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#31512f"); sky.addColorStop(.42, "#5d8240"); sky.addColorStop(.5, "#93ad54"); sky.addColorStop(1, "#6f9540"); G.fillStyle = sky; G.fillRect(0, 0, w, h);
  const layer = (blur, paint) => { const c = sheet(w, h); c.lineCap = "round"; paint(c); G.filter = blur ? `blur(${blur}px)` : "none"; G.drawImage(c.canvas, 0, 0); G.filter = "none"; };
  layer(13, (c) => { for (let i = 0; i < 420; i++) { const y = r() * 190, k = r(); c.fillStyle = `hsla(${84 + 42 * r()},${34 + 20 * r()}%,${14 + 34 * k * (1 - y / 320)}%,.55)`; c.beginPath(); c.ellipse(r() * w, y, 14 + 40 * r(), 10 + 24 * r(), r() * 3, 0, TAU); c.fill(); } });
  layer(5, (c) => { for (let i = 0; i < 90; i++) { c.fillStyle = `hsla(${58 + 20 * r()},80%,82%,${.12 + .3 * r()})`; c.beginPath(); c.arc(r() * w, r() ** 1.4 * 170, 4 + 12 * r(), 0, TAU); c.fill(); } });
  // What only the longest languages get to see: a ball at one end, a watering can at the other.
  layer(3.5, (c) => { const ball = c.createRadialGradient(118, 236, 6, 130, 252, 52); ball.addColorStop(0, "#8fd0ee"); ball.addColorStop(.5, "#2d86c4"); ball.addColorStop(1, "#12466f"); c.fillStyle = "rgba(20,40,10,.4)"; c.beginPath(); c.ellipse(140, 298, 58, 9, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(1372, 290, 72, 9, 0, 0, TAU); c.fill(); c.fillStyle = ball; c.beginPath(); c.arc(132, 252, 47, 0, TAU); c.fill();
    c.lineWidth = 9; c.strokeStyle = "#b9bfb8"; c.beginPath(); c.arc(1382, 214, 40, Math.PI, 0); c.stroke(); c.lineWidth = 13; c.beginPath(); c.moveTo(1344, 266); c.lineTo(1290, 204); c.stroke(); const can = c.createLinearGradient(1338, 0, 1426, 0); can.addColorStop(0, "#dfe3dc"); can.addColorStop(1, "#7f8983"); c.fillStyle = can; c.beginPath(); c.roundRect(1338, 212, 88, 76, 6); c.fill(); });
  const blade = (C, x, y, l, k, a) => { C.strokeStyle = `hsla(${70 + 24 * r()},${42 + 18 * r()}%,${k}%,${a})`; const s = (r() - .4) * l * .7; C.beginPath(); C.moveTo(x, y); C.quadraticCurveTo(x + s * .2, y - l * .7, x + s, y - l); C.stroke(); };
  for (let z = 0; z < 8; z++) layer(Math.max(0, Math.abs((z + .5) / 8 - .7) * 3.4 - .4).toFixed(1), (c) => { for (let y = 196 + z * 30; y < 226 + z * 30; y += 3.2) { const k = (y - 196) / 224; c.lineWidth = .8 + 2 * k; for (let i = 0; i < 330 - 130 * k; i++) blade(c, r() * w, y + 4 * r(), 5 + 26 * k, 26 + 36 * r() ** 1.3, .75); } });
  blades.lineWidth = 1.9; for (let i = 0; i < 1500; i++) blade(blades, r() * w, h * FEET + 6 + 13 * r(), 14 + 15 * r(), 30 + 32 * r(), .95);
  for (let i = 0; i < 15; i++) { const x = r() * w, y = h * FEET + 14 + 30 * r(); for (let k = 0; k < 9; k++) { blades.fillStyle = k % 2 ? "#fffdf4" : "#ece8da"; blades.beginPath(); blades.ellipse(x + 5 * Math.cos(k * .7), y - 9 + 3.4 * Math.sin(k * .7), 3.6, 2, k * .7, 0, TAU); blades.fill(); } blades.fillStyle = "#e9b32c"; blades.beginPath(); blades.ellipse(x, y - 9.5, 3, 2.3, 0, 0, TAU); blades.fill(); } }

// The dog, in his own measures: feet at 0, facing right. long: chest to rump. way: 1 right, -1 left. look: where the nose points, -1..1, 0 at us.
const kennel = sheet(1560, 460), FUR = (() => { const r = dice(23); return Array.from({ length: 5200 }, () => [r(), r(), r(), r()]); })();
const COAT = { dark: [74, 30, 14], mid: [158, 74, 30], pale: [226, 142, 74] };
function dog(t, { long, way, look, up, wide, sag, wag, step, flap, blink, tongue, worry }) {
  const c = kennel, X0 = 780, Y0 = 400; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 1560, 460); c.translate(X0, Y0);
  const f = way, half = long / 2, px = (x) => x * f, col = (k, a = 1) => rgb(k < .5 ? over(COAT.dark, COAT.mid, k * 2) : over(COAT.mid, COAT.pale, k * 2 - 1), a);
  const chest = [px(half - 58), -104], rump = [px(-half + 52), -100], end = Math.abs(f);
  const disc = (x, y, rx, ry = rx, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); };
  // A piece of coat: a shape, its light from above, and hair along `lie`.
  const coat = (shape, [x0, y0, w, h], lie, hi, lo, from, count) => { c.save(); shape(); const L = c.createLinearGradient(0, y0, 0, y0 + h); L.addColorStop(0, col(hi)); L.addColorStop(1, col(lo)); c.fillStyle = L; c.fill(); c.clip(); c.lineWidth = 1.4; for (let i = 0; i < count; i++) { const [p, q, d, e] = FUR[from + i], x = x0 + w * p, y = y0 + h * q, l = 7 + 8 * d, a = lie + (e - .5) * .5; c.strokeStyle = col(clamp(mix(hi, lo, q) + (d - .5) * .4), .5); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } c.restore(); };
  // Tail
  const tx = rump[0] - f * 38, ty = rump[1] - 26, sw = wag * Math.sin(t * 21) ; c.lineCap = "round"; for (let i = 0; i < 26; i++) { const k = i / 25, a = -2.35 - .5 * k + sw * .55 * k; const x = tx - f * k * 74 * Math.abs(Math.cos(a)) * 1.15, y = ty - k * 88 * (.75 + .25 * k) + sw * 10 * k * (1 - end * .5); c.fillStyle = col(.46 - .1 * k); disc(x + sw * 14 * k * (1 - end), y, 14 - 9 * k); c.fill(); if (i % 2) for (let j = 0; j < 7; j++) { const [p, q, d] = FUR[4000 + i * 7 + j], X = x + (p - .5) * (24 - 16 * k), Y = y + (q - .5) * (20 - 14 * k); c.strokeStyle = col(.25 + .6 * d, .5); c.lineWidth = 1.4; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - f * 5, Y - 9); c.stroke(); } }
  // Legs: the far pair first, darker.
  const leg = (x, far, hind, i) => { const lift = step * 13 * Math.max(0, Math.sin(t * 34 + i * 2.2)), fx = x + (far ? f * 20 + (1 - end) * 26 * (i % 2 ? 1 : -1) : 0), k = far ? .2 : .42, y = -lift - (far ? 7 : 0), down = Math.PI / 2 + f * .25;
    coat(() => { c.beginPath(); c.moveTo(fx - 19, -92); c.quadraticCurveTo(fx - (hind ? 22 * f + 14 : 17), -32 + y, fx - 14, -8 + y); c.lineTo(fx + 15, -8 + y); c.quadraticCurveTo(fx + 17, -40 + y, fx + 22, -92); }, [fx - 40, -100, 80, 96], down, k + .1, k - .14, 300 * i, 170);
    if (hind) coat(() => disc(fx - f * 2, -74 + y * .4, 38, 45, f * .3), [fx - 44, -122, 88, 96], down + f * .5, k + .2, k - .16, 300 * i + 170, 260);
    c.fillStyle = col(k + .08); disc(fx + f * 7, -8 + y, 23, 11.5); c.fill(); c.strokeStyle = col(.05, .7); c.lineWidth = 1.8; for (const d of [2, 10, 18]) { c.beginPath(); c.moveTo(fx + f * (d + 3), -13 + y); c.lineTo(fx + f * (d + 5), -4 + y); c.stroke(); } };
  leg(px(half - 74), 1, 0, 0); leg(px(-half + 60), 1, 1, 1);
  // Body: a back that sags when it is long, a deep chest, a belly tucked up behind.
  const back = (u) => -158 + sag * Math.sin(Math.PI * u) + 4 * u, belly = (u) => -52 - 20 * Math.sin(Math.PI * clamp(1.15 - u, 0, 1) * .5) ** 2 + sag * 1.06 * Math.sin(Math.PI * u), at = (u) => mix(rump[0] - f * 50, chest[0] + f * 56, u), N = 40;
  c.beginPath(); const pts = []; for (let i = 0; i <= N; i++) { const u = i / N, e = Math.sqrt(1 - (2 * clamp(u, 0, 1) - 1) ** 24), m = (back(u) + belly(u)) / 2; pts.push([at(u), mix(m, back(u), e), mix(m, belly(u), e)]); }
  c.save(); const hull = () => { c.beginPath(); pts.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y)); [...pts].reverse().forEach(([x, , y]) => c.lineTo(x, y)); c.closePath(); disc2(rump[0], rump[1], 52); disc2(chest[0], chest[1], 58); }, disc2 = (x, y, r) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU, f < 0); };
  hull(); c.fillStyle = col(.45); c.fill(); c.clip(); const G = c.createLinearGradient(0, -166, 0, -40); G.addColorStop(0, col(.86)); G.addColorStop(.26, col(.62)); G.addColorStop(.6, col(.36)); G.addColorStop(1, col(.1)); c.fillStyle = G; c.fillRect(-780, -200, 1560, 220);
  const many = Math.min(FUR.length, Math.round(long * end * 4.4) + 420); c.lineWidth = 1.5; for (let i = 0; i < many; i++) { const [a, b, d, e] = FUR[i], u = a * 1.12 - .06, y = mix(back(clamp(u)) - 4, belly(clamp(u)) + 6, b), x = at(u), l = 9 + 9 * d; c.strokeStyle = col(clamp(.9 - 1.05 * b + (e - .5) * .42, .02, 1), .55); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - f * l * .6, y + l * .08, x - f * l, y + l * (.2 + .35 * b)); c.stroke(); }
  // Shoulder and thigh, as soft shadows under the coat.
  for (const [x, y, r] of [[chest[0] - f * 26, -96, 60], [rump[0] + f * 10, -92, 58]]) { const S = c.createRadialGradient(x - f * 8, y - 14, r * .3, x, y, r); S.addColorStop(0, col(.75, .34)); S.addColorStop(.75, col(.1, .22)); S.addColorStop(1, col(.1, 0)); c.fillStyle = S; c.fillRect(x - r, y - r, 2 * r, 2 * r); } c.restore();
  leg(px(half - 92), 0, 0, 2); leg(px(-half + 42), 0, 1, 3);
  // Neck and collar
  const hx = chest[0] + f * 52 + look * 8, hy = -196 - 15 * up, nx = chest[0] + f * 10, ny = -128; const na = Math.atan2(hy - ny, hx - nx);
  coat(() => { const q = na + Math.PI / 2, u = [Math.cos(q), Math.sin(q)], hx_ = hx - f * 8, hy_ = hy + 20; c.beginPath(); c.moveTo(nx + u[0] * 54, ny + 24 + u[1] * 54); c.quadraticCurveTo(nx + u[0] * 34, ny - 14 + u[1] * 34, hx_ + u[0] * 36, hy_ + u[1] * 36); c.lineTo(hx_ - u[0] * 36, hy_ - u[1] * 36); c.quadraticCurveTo(nx - u[0] * 34, ny - 14 - u[1] * 34, nx - u[0] * 54, ny + 24 - u[1] * 54); c.arc(nx, ny + 24, 54, q + Math.PI, q, true); }, [Math.min(nx, hx) - 60, hy, 190, ny + 80 - hy], na + Math.PI - f * .3, .62, .34, 1400, 620);
  const kx = mix(nx, hx, .42), ky = mix(ny, hy, .42), ka = Math.atan2(hy - ny, hx - nx) + Math.PI / 2; c.save(); c.translate(kx, ky); c.rotate(ka); c.strokeStyle = "#f0b429"; c.lineWidth = 13; c.lineCap = "butt"; c.beginPath(); c.ellipse(0, 2, 37, 13, 0, f > 0 ? .12 : .5, f > 0 ? Math.PI - .5 : Math.PI - .12); c.stroke(); c.restore(); c.fillStyle = "#e9e4d4"; disc(kx + f * 17 + look * 8, ky + 36 + 3 * flap, 9.5); c.fill(); c.strokeStyle = "rgba(60,40,10,.5)"; c.lineWidth = 1.5; c.stroke();
  // Head: a small solid, turned by `look`. Everything on it is placed by its angle to the nose.
  const yaw = look * 1.25, S = (a) => Math.sin(yaw + a), C = (a) => Math.cos(yaw + a), pitch = up * .3 - worry * .1;
  c.save(); c.translate(hx, hy); c.rotate(-f * pitch * .5);
  const nose = [106 * S(0), 30 + 6 * C(0) - 14 * pitch], ear = (side, behind) => { const a = side * 1.45, x = 43 * S(a), front = C(a); if ((front < -.15) !== behind) return; const swing = side * .1 + S(a) * -.05 + flap * .5 * (x > 0 ? 1 : -1) - worry * .12 * (x > 0 ? 1 : -1); c.save(); c.translate(x * 1.16 - 5 * S(a), -20 - 6 * worry); c.rotate(-swing); c.scale(.6 + .4 * clamp(front * 1.3), behind ? .62 : 1); const E = c.createLinearGradient(-28, 0, 30, 90); E.addColorStop(0, col(.44)); E.addColorStop(1, col(.14)); c.fillStyle = E; c.beginPath(); c.moveTo(-13, -10); c.bezierCurveTo(-34, 14, -36, 74, -10, 92); c.bezierCurveTo(16, 100, 34, 62, 24, 20); c.bezierCurveTo(20, 0, 8, -16, -13, -10); c.fill(); c.save(); c.clip(); c.lineWidth = 1.4; for (let i = 0; i < 150; i++) { const [p, q, d, e] = FUR[i + 900]; c.strokeStyle = col(.12 + .5 * (1 - q) * e + .16 * p, .55); const X = -36 + 70 * p, Y = -12 + 100 * q; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + (p - .5) * 6, Y + 9 + 7 * d); c.stroke(); } c.restore(); c.restore(); };
  ear(1, true); ear(-1, true);
  const skull = () => { const a = Math.atan2(nose[1] - 6, nose[0]), d = Math.hypot(nose[0], nose[1] - 6), r1 = 46, r2 = 19, b = Math.acos(clamp((r1 - r2) / Math.max(d, r1 - r2 + .01), -1, 1)); c.beginPath(); c.arc(0, 0, r1, a + b, a - b + TAU); c.arc(nose[0], nose[1] - 1, r2, a - b, a + b); c.closePath(); };
  c.save(); skull(); c.fillStyle = col(.5); c.fill(); c.clip(); const K = c.createRadialGradient(-10 * f + 10 * look, -34, 6, 0, 0, 100); K.addColorStop(0, col(.92)); K.addColorStop(.42, col(.58)); K.addColorStop(1, col(.3)); c.fillStyle = K; c.fillRect(-130, -80, 260, 170);
  c.lineWidth = 1.4; for (let i = 0; i < 620; i++) { const [p, q, d, e] = FUR[i + 2000], X = -50 + 100 * p + nose[0] * q * .9, Y = -48 + 100 * d, dx = X - nose[0], dy = Y - nose[1] + 6, m = Math.hypot(dx, dy) + 1, l = 6 + 8 * e; c.strokeStyle = col(clamp(.86 - .0065 * (Y + 48) * 1.1 + (e - .5) * .4), .5); c.beginPath(); c.moveTo(X, Y); c.lineTo(X + dx / m * l, Y + dy / m * l + 1); c.stroke(); }
  const M = c.createRadialGradient(nose[0], nose[1] + 14, 4, nose[0] * .8, nose[1] + 10, 46); M.addColorStop(0, "rgba(246,196,140,.5)"); M.addColorStop(1, "rgba(246,196,140,0)"); c.fillStyle = M; c.fillRect(-130, -60, 260, 150); c.restore();
  // Mouth, tongue, nose
  const mx = nose[0] * .52 + 2 * f, my = nose[1] + 22; if (tongue > 0) { c.fillStyle = "#d9707a"; c.beginPath(); c.ellipse(nose[0] * .8, my + 6 + 9 * tongue, 9, 4 + 14 * tongue, 0, 0, TAU); c.fill(); c.strokeStyle = "rgba(130,30,40,.5)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(nose[0] * .8, my + 4); c.lineTo(nose[0] * .8, my + 6 + 16 * tongue); c.stroke(); }
  c.strokeStyle = col(.02, .9); c.lineWidth = 3; c.beginPath(); c.moveTo(nose[0] + 1, nose[1] + 7); c.quadraticCurveTo(nose[0] - 1 * Math.sign(look || 1), my + 1, mix(nose[0], mx, .5), my - 1); c.quadraticCurveTo(mx, my + 1 - 3 * tongue, mx - 14 * S(0), my - 9 - 5 * tongue + 7 * worry); c.stroke();
  if (Math.abs(look) < .5) { c.beginPath(); c.moveTo(nose[0], nose[1] + 7); c.quadraticCurveTo(nose[0] + 4, my, nose[0] + 18 * (1 - Math.abs(look)), my - 4); c.stroke(); }
  c.fillStyle = "#1a1110"; c.beginPath(); c.ellipse(nose[0] + 3 * S(0), nose[1] - 4, 15.5 - 2 * Math.abs(look), 11.5, 0, 0, TAU); c.fill(); c.fillStyle = "rgba(255,244,230,.75)"; c.beginPath(); c.ellipse(nose[0] + 3 * S(0) - 4 * f, nose[1] - 9, 4.6, 2.2, -.2, 0, TAU); c.fill();
  // Eyes, and brows that can worry
  for (const side of [-1, 1]) { const a = side * .52; if (C(a) < .12) continue; const x = 42 * S(a), sq = clamp(.35 + C(a)), y = -8, open = (1 - blink) * (1 + .22 * wide), r = 10.4 * (1 + .12 * wide); c.fillStyle = col(.04, .85); disc(x, y, (r + 2.6) * sq, Math.max(1.6, (r + 1.6) * open)); c.fill();
    if (open > .15) { c.fillStyle = "#f6efe2"; disc(x, y, r * sq, r * open * .94); c.fill(); c.fillStyle = "#2a1409"; const lx = 2.2 * look + (wide > .3 ? 0 : 0); disc(x + lx, y + .6, r * (.94 - .3 * wide) * sq, r * (.94 - .3 * wide) * Math.min(1, open)); c.fill(); c.fillStyle = "#fff"; disc(x + lx - 3.2, y - 3.6, 2.7); c.fill(); disc(x + lx + 3, y + 3.4, 1.2); c.fill(); }
    if (C(a) < .34) continue; c.strokeStyle = col(.9, .8); c.lineWidth = 5; c.beginPath(); const by = y - 19 - 5 * wide - 2 * up; c.moveTo(x - 7 * sq, by + (side < 0 ? 4 : -4) * worry + 1); c.quadraticCurveTo(x, by - 4, x + 7 * sq, by + (side < 0 ? -4 : 4) * worry + 1); c.stroke(); }
  ear(1, false); ear(-1, false); c.restore();
}

// ---------------------------------------------------------------- THE DIALOG
const pic = sheet(1500, 460);
function dialog(t, air) {
  let i = 0; while (i + 1 < WORDS.length && WORDS[i + 1].at <= t) i++; const s = WORDS[i], u = t - s.at, long = STOPS[2].at, short = STOPS[3].at;
  // It will not go any wider: it strains against its own edge until the line is put in other words.
  const strain = hump(ramp(t, long + .35, short + .1)) * 5 * Math.sin(t * 62), w = follow("w", t) + strain, side = follow("side", t, { fast: 13, loss: .8 }), photo = follow("photo", t, { fast: 15 }), tall = follow("tall", t, { fast: 15 });
  const out = answer(t - REPLY, 14, .9), low = mix(BAR + IN + 26, 104, out), h = EDGE + photo + 30 + LINE + tall + low, x = 960 - w / 2, y = MID - h / 2, R_ = Math.min(R, w / 2);
  const X = Math.round(x), Y = Math.round(y), WW = Math.round(x + w) - X, HH = Math.round(y + h) - Y;
  // Two shadows: a tight one where it is, and a long soft one that falls away from the sun or the moon.
  const box = (r = R, d = 0) => { g.beginPath(); g.roundRect(X + d, Y + d, WW - 2 * d, HH - 2 * d, r - d); };
  g.save(); g.fillStyle = "#fff"; g.shadowColor = `rgba(8,14,30,${mix(.34, .55, air.night)})`; g.shadowBlur = 90; g.shadowOffsetX = -air.lean * 46; g.shadowOffsetY = 44; box(); g.fill(); g.shadowColor = "rgba(8,14,30,.3)"; g.shadowBlur = 7; g.shadowOffsetX = 0; g.shadowOffsetY = 3; box(); g.fill(); g.restore();
  const paper = g.createLinearGradient(0, Y, 0, Y + HH); paper.addColorStop(0, rgb(over([252, 251, 248], [240, 240, 242], air.night))); paper.addColorStop(1, rgb(over([246, 244, 239], [229, 230, 234], air.night))); g.fillStyle = paper; box(); g.fill();
  // The photograph
  const pw = WW - 2 * EDGE, ph = Math.round(photo), px = X + EDGE, py = Y + EDGE; pic.canvas.width = pw; pic.canvas.height = ph; const cx = Math.round(pw / 2), base = Math.round(ph * FEET);
  const near = (key, a) => WORDS.reduce((v, q, k) => k ? v + a(t - q.at, k, q) : v, 0), dw = follow("w", t, { fast: 15, loss: .42, late: .03 }), quick = Math.abs(follow("w", t + .03, { fast: 15, loss: .42, late: .03 }) - follow("w", t - .03, { fast: 15, loss: .42, late: .03 })) / 30;
  const way = follow("side", t, { fast: 9, loss: .85, late: .45 }), stretch = clamp((dw - 900) / 480), stuck = ease(ramp(t, long + .2, long + .55)) * (1 - ease(ramp(t, short + .05, short + .35)));
  const joy = near("", (v) => v < 0 ? 0 : Math.exp(-3.2 * v)) + 1.2 * out, up = clamp(follow("tall", t, { fast: 12 }) / 34 * 1.1, -.2, 1.2), k = ph / 320;
  const flap = near("", (v, n_, q) => v < 0 ? 0 : .5 * Math.exp(-6 * v) * Math.sin(20 * v)), lid = [1.3, 6.85, 8.1, 10.8, 12.5, 14.9, 17.2, 19.7, 21.4, 22.9, 24.3].reduce((v, b) => Math.max(v, hump(ramp(t, b, b + .16))), 0);
  const gaze = way * mix(.56, .1, stuck) + .1 * Math.sin(t * .9), len = Math.max(200, Math.min(dw, w + 50) - 2 * EDGE - 250 * k) / k;
  dog(t, { long: len * .94, way, look: clamp(gaze + way * .2 * Math.sin(t * 1.7) * (1 - stuck), -1, 1), up, wide: stuck, sag: 26 * stretch + 3 * flap * 8, wag: .25 + .75 * clamp(joy) * (1 - stuck), step: clamp(quick), flap, blink: lid * (1 - stuck), tongue: ease(ramp(t, REPLY + .15, REPLY + .5)), worry: stuck });
  const off = Math.round(cx - LAWN[0] / 2), oy = base - Math.round(LAWN[1] * FEET); pic.drawImage(garden.canvas, off, oy);
  pic.save(); pic.filter = "blur(7px)"; pic.fillStyle = "rgba(22,40,10,.5)"; pic.beginPath(); pic.ellipse(cx - 10, base + 5, (Math.abs(way) * len * .5 + 50) * k, 13, 0, 0, TAU); pic.fill(); pic.restore();
  pic.drawImage(kennel.canvas, cx - (780 + 16 * way) * k, base + 2 - 400 * k, 1560 * k, 460 * k); pic.drawImage(blades.canvas, off, oy);
  const glow = pic.createLinearGradient(0, 0, pw, ph); glow.addColorStop(0, "rgba(255,222,150,.2)"); glow.addColorStop(.5, "rgba(255,222,150,0)"); glow.addColorStop(1, "rgba(20,30,40,.2)"); pic.fillStyle = glow; pic.fillRect(0, 0, pw, ph);
  g.save(); g.beginPath(); g.roundRect(px, py, pw, ph, R - EDGE); g.clip(); g.drawImage(pic.canvas, px, py); g.restore(); g.strokeStyle = "rgba(0,0,0,.14)"; g.lineWidth = 1; g.beginPath(); g.roundRect(px + .5, py + .5, pw - 1, ph - 1, R - EDGE - .5); g.stroke();
  // The question. What is too long is cut off by the edge.
  const base1 = Y + EDGE + ph + 30 + Math.round(tall * .8) + 66; g.save(); box(); g.clip(); flow(t, ASKS, (q, wide) => q.rtl ? X + WW - PAD - wide : X + PAD, base1, "rgb(27,26,25)", { up: 100, down: 44 });
  const by_ = Math.round(base1 + 22 + tall * .2 + 26);
  // Two buttons at the end of the line, wherever that is. A label may be too wide for its button for a moment; then the button gives.
  const no = follow("no_", t, { fast: 19, loss: .5, late: .06 }), yes = follow("yes_", t, { fast: 19, loss: .42, late: .1 }), turn = (1 - side) / 2, gone = 1 - out;
  if (gone > .01) { g.globalAlpha = clamp(gone * 1.4 - .4);
    const push = PRESS.reduce((v, a) => Math.max(v, t < a ? ease(ramp(t, a - .13, a - .05)) : 1 - ease(ramp(t, a + .02, a + .16))), 0), key = (wide, a, b) => Math.round(mix(a, b, turn));
    const nx = key(no, X + WW - IN - yes - GAP - no, X + IN + yes + GAP), yx = key(yes, X + WW - IN - yes, X + IN), nw = Math.round(no), yw = Math.round(yes);
    g.fillStyle = `rgba(27,26,25,.085)`; g.beginPath(); g.roundRect(nx, by_, nw, BAR, R - IN); g.fill(); flow(t, NOS, (q, wide) => nx + (nw - wide) / 2, by_ + 60, "rgb(27,26,25)", { up: 52, down: 32, wave: .1, long: .2 });
    const d = push * 5; const ring = PRESS.reduce((v, a) => t > a - .05 && t < a + .4 ? (t - a + .05) / .45 : v, 0); if (ring) { const o = 26 * (1 - (1 - ring) ** 3); g.strokeStyle = `rgba(176,72,28,${.8 * (1 - ring)})`; g.lineWidth = 5; g.beginPath(); g.roundRect(yx - o, by_ - o, yw + 2 * o, BAR + 2 * o, R - IN + o); g.stroke(); }
     g.save(); g.shadowColor = `rgba(110,38,8,${.38 * (1 - push)})`; g.shadowBlur = 10; g.shadowOffsetY = 4; const B = g.createLinearGradient(0, by_, 0, by_ + BAR); const dim = 1 - .28 * push; B.addColorStop(0, rgb([192 * dim, 82 * dim, 34 * dim])); B.addColorStop(1, rgb([164 * dim, 62 * dim, 22 * dim])); g.fillStyle = B; g.beginPath(); g.roundRect(yx + d, by_ + d, yw - 2 * d, BAR - 2 * d, R - IN - d * .5); g.fill(); g.restore();
    g.save(); g.beginPath(); g.roundRect(yx + d, by_ + d, yw - 2 * d, BAR - 2 * d, R - IN - d * .5); g.clip(); g.strokeStyle = `rgba(255,214,180,${.6 * (1 - push)})`; g.lineWidth = 2; g.beginPath(); g.roundRect(yx + d, by_ + d, yw - 2 * d, BAR * 2, R - IN - d * .5); g.stroke(); flow(t, YESES, (q, wide) => yx + (yw - wide) / 2, by_ + 60, "rgb(255,250,243)", { up: 52, down: 32, wave: .1, long: .2 }); g.restore(); g.globalAlpha = 1; }
  if (t > REPLY) flow(t, REPLIES, () => X + PAD, base1 + 74, "rgb(88,83,78)", { up: 60, down: 30 }); g.restore();
  // One pixel of light along the top edge, one of shade round the rest.
  g.save(); box(); g.clip(); g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 2; g.beginPath(); g.roundRect(X, Y, WW, HH + 80, R); g.stroke(); g.restore(); g.strokeStyle = "rgba(10,16,30,.12)"; g.lineWidth = 1; g.beginPath(); g.roundRect(X - .5, Y - .5, WW + 1, HH + 1, R + .5); g.stroke();
}
const ASKS = WORDS.map((s) => ({ at: s.at, text: s.ask, font: big(s), rtl: s.rtl })), NOS = STOPS.map((s) => ({ at: s.at, text: s.no, font: small(s), rtl: s.rtl })), YESES = STOPS.map((s) => ({ at: s.at, text: s.yes, font: small(s), rtl: s.rtl }));
const REPLIES = [{ at: 0, text: "", font: `500 52px ${LATIN}` }, { at: REPLY + .35, text: MEANS, font: `500 52px ${LATIN}` }];
const clock = (zone) => new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hour12: false }).format(NOW);
const NAMES = [...TRIP.map((s) => ({ at: s.at, text: s.name, font: `700 84px ${LATIN}` })), { at: LAST, text: KEPT, font: `700 84px ${LATIN}` }], NOTES = [...STOPS.map((s) => ({ at: s.at, text: s.note, font: `500 46px ${LATIN}` })), { at: REPLY, text: "", font: `500 46px ${LATIN}` }];
const CITIES = TRIP.map((s) => ({ at: s.at, text: s.city, font: `500 46px ${LATIN}` })), HOURS = TRIP.map((s) => ({ at: s.at, text: clock(s.zone), font: `700 84px ${LATIN}` }));

stage.draw((t) => {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; const air = world(t), day = .3 * air.top[0] + .59 * air.top[1] + .11 * air.top[2], dark = day > 118 ? 1 : 0;
  g.fillStyle = rgb(over([255, 246, 230], [18, 26, 38], dark)); g.direction = "ltr"; g.textAlign = "left"; g.font = `800 50px ${LATIN}`; const nw = Math.round(g.measureText(NAME + " ").width); stage.says(`${NAME} ${DOES}`, () => { g.fillText(NAME, 94, 104); g.font = `500 50px ${LATIN}`; g.fillText(DOES, 94 + nw, 104); });
  dialog(t, air);
  const L = () => 94, RR = (s, wide) => W - 94 - wide, cream = "rgb(255,246,230)";
  flow(t, NAMES, () => 91, 952, cream, { down: 34 }); flow(t, HOURS, RR, 952, cream, { down: 34 }); flow(t, NOTES, L, 1020, cream, { up: 50, down: 24 }); flow(t, CITIES, RR, 1020, cream, { up: 50, down: 24 });
  const f = Math.round(t * stage.fps); g.fillStyle = g.createPattern(grain.canvas, "repeat"); g.save(); g.translate(-(f * 67 % 256), -(f * 131 % 256)); g.fillRect(0, 0, W + 256, H + 256); g.restore();
});

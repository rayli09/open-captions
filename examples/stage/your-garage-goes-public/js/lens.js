// ---------------------------------------------------------------- the picture: things that turn, words, and a ring of prices round a thing
const X = innerWidth, Y = innerHeight, TALL = Y > X, C = X / 2, M = Y / 2, FPS = 30, BEAT = 60 / 174, film = document.getElementById("film"); film.width = X; film.height = Y;
const G = film.getContext("2d"), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x, p = 3) => 1 - (1 - clamp(x)) ** p;
const back = (x) => { x = clamp(x) - 1; return 1 + 2.2 * x * x * x + 1.2 * x * x; };
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// each picture is a sheet of small ones, six in a row, a few degrees apart: name -> [how many, how many degrees each, the first one's angle]
const TURNS = { ship: [24, 5, -60], horse: [48, 7.5, 0] }, turns = (n) => TURNS[n] ?? [24, 4, -48], PIC = {};
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
// a thing seen from `angle` degrees, its middle at x, y, `size` high and wide
function thing(name, x, y, size, angle, { tip = 0, c = G } = {}) {
  const p = PIC[name], [n, step, first] = turns(name), s = p.width / 6; let k = Math.round((angle - first) / step); k = n * step >= 360 ? ((k % n) + n) % n : clamp(k, 0, n - 1);
  c.save(); c.translate(x, y); c.rotate(tip); c.drawImage(p, (k % 6) * s + 2, Math.floor(k / 6) * s + 2, s - 4, s - 4, -size / 2, -size / 2, size, size); c.restore();
}
const font = (size, { face = "Wide", weight = 900, stretch = "extra-expanded", c = G } = {}) => { c.font = `${weight} ${size}px ${face}`; c.fontStretch = face === "Wide" ? stretch : "normal"; c.letterSpacing = (face === "Wide" ? -.035 : -.02) * size + "px"; };
const plain = (size, weight = 600) => font(size, { face: "Mono", weight });
const fill = (c) => { G.globalAlpha = 1; G.setTransform(1, 0, 0, 1, 0, 0); G.fillStyle = c; G.fillRect(0, 0, X, Y); };
const put = (t, x, y, c, align = "center") => { G.fillStyle = c; G.textAlign = align; G.fillText(t, x, y); };
const slab = (x, y, w, h, r, c) => { G.fillStyle = c; G.beginPath(); G.roundRect(x, y, w, h, r); G.fill(); };
// the largest size at which every line fits
const fits = (rows, size, wide, how) => { font(size, how); const w = Math.max(...rows.map((t) => G.measureText(t).width)); return w > wide ? size * wide / w : size; };
// lines of words that come up out of their own lower edge, one after the other; `a`: beats since the first should be there. y is the middle of the block
function say(rows, x, y, size, a, { ink = INK, align = "center", wide = X - (TALL ? 110 : 200), every = .5, lead = .98, how, gone = 99 } = {}) {
  rows = [rows].flat(); let now = fits(rows, size, wide, how);
  if (how?.face !== "Mono" && now < size * .52) {   // much too long: in two lines, or in narrower letters
    if (rows.length === 1) { const w = rows[0].split(" "), cuts = w.slice(1).map((_, i) => [w.slice(0, i + 1).join(" "), w.slice(i + 1).join(" ")]); for (const c of cuts) { const f = Math.min(fits(c, size, wide, how), size * .75); if (f > now * 1.15) { now = f; rows = c; } } }
    const slim = { ...how, stretch: "normal" }, f = fits(rows, size, wide, slim); if (now < size * .52 && f > now) { now = Math.min(f, size * .7); how = slim; }
  }
  size = now; const h = size * lead, top = y - h * rows.length / 2;
  rows.forEach((t, i) => { const k = out((a - i * every) / .45, 4), g = ease((a - gone) / .3); if (a - i * every <= 0 || g >= 1) return; G.save(); G.beginPath(); G.rect(0, top + i * h - size * .06, X, h + size * (i === rows.length - 1 ? .26 : .10)); G.clip(); font(size, how); put(t, x, top + i * h + size * .80 + (1 - k) * h * 1.2 - g * h * 1.3, ink, align); G.restore(); });
  return size;
}
// a ring of words that turns round a thing: the far half is drawn first, then `middle`, then the near half
function ring(text, x, y, r, turn, middle, { ink = INK, size = 40, tilt = .30, lean = -.16, face = "Mono", grow = 1 } = {}) {
  G.save(); plain(size, 700); G.letterSpacing = "0px"; const round = Math.PI * 2 * r, wide = G.measureText(text).width, times = Math.max(1, Math.round(round / wide)), all = [...text.repeat(times)], pitch = Math.PI * 2 / all.length;
  // the paper: outside white, inside in the shade; every letter stands on its own small piece of it
  const half = (near) => { const tall = size * 1.55; for (let j = 0; j < all.length * 2; j++) { const i = near ? j / 2 : j / 2; if (i / all.length > grow) continue; const a = i * pitch + turn, z = Math.cos(a), s = Math.sin(a); if (z > 0 !== near) continue; const a2 = a + pitch * .56, z2 = Math.cos(a2), s2 = Math.sin(a2), d = 1 + z * .16, d2 = 1 + z2 * .16; G.save(); G.translate(x, y); G.rotate(lean); G.beginPath(); G.moveTo(s * r * d, z * r * tilt - tall / 2 * d); G.lineTo(s2 * r * d2, z2 * r * tilt - tall / 2 * d2); G.lineTo(s2 * r * d2, z2 * r * tilt + tall / 2 * d2); G.lineTo(s * r * d, z * r * tilt + tall / 2 * d); G.fillStyle = near ? `hsl(45 40% ${mix(74, 97, clamp(z * 1.6))}%)` : `hsl(250 9% ${mix(74, 60, clamp(-z * 1.4))}%)`; G.fill(); G.restore(); }
    all.forEach((ch, i) => { if (i / all.length > grow) return; const a = (i + .5) * pitch + turn, z = Math.cos(a), s = Math.sin(a); if (z > 0 !== near || Math.abs(z) < .06) return; const d = 1 + z * .16; G.save(); G.translate(x, y); G.rotate(lean); G.translate(s * r * d, z * r * tilt); G.transform(Math.abs(z) * d, -s * tilt * Math.sign(z), 0, d, 0, 0); if (!near) G.scale(-1, 1); G.globalAlpha = near ? 1 : .22; put(ch, 0, size * .36, ink); G.restore(); }); };
  half(false); middle(); half(true); G.restore();
}
const money = (v, cents = true) => "$" + v.toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
const colourOf = (t, dark) => t.startsWith("▲") ? (dark ? LIT : UP) : t.startsWith("▼") ? (dark ? "#ff6b5e" : DOWN) : dark ? "#fff" : INK;
// the soft shadow a turning thing stands on
const shade = (x, y, w, a = .22) => { G.save(); G.translate(x, y); G.scale(1, .16); const g = G.createRadialGradient(0, 0, 0, 0, 0, w); g.addColorStop(0, `rgba(12,11,16,${a})`); g.addColorStop(1, "rgba(12,11,16,0)"); G.fillStyle = g; G.fillRect(-w, -w, w * 2, w * 2); G.restore(); };

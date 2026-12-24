const W = 1080, TAU = Math.PI * 2, g = document.getElementById("desk").getContext("2d");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a));
const both = (p) => { p = clamp(p); return p * p * p * (p * (6 * p - 15) + 10); }, out = (p, n = 3) => 1 - (1 - clamp(p)) ** n;
const hump = (p) => p <= 0 || p >= 1 ? 0 : Math.sin(Math.PI * p), ring = (t, fast = 24, loss = 8) => t <= 0 ? 0 : Math.exp(-loss * t) * Math.sin(fast * t);
const DESK = "#edeeea", INK = "#191817", RED = "#E5391F", CREAM = "#FFF4E4", LINK = "#0b57d0", PALE = "#a9a69f", PICK = "#b5d5ff", BLUE = "#2f7bf6";
const SANS = '"Helvetica Neue"', SLAB = "Superclarendon", MONO = '"IBM Plex Mono"';
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), blend = (a, b, p) => p <= 0 ? a : p >= 1 ? b : `rgb(${hex(a).map((v, i) => Math.round(mix(v, hex(b)[i], p)))})`;
const gentle = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };

// ---- The time table. The story is a ring of T seconds; the film begins BEGIN seconds into it. ----
// Three places on one straight line: the desk, the page, the name; the next lap starts L further on.
const T = stage.duration, BEGIN = .5, GROUND = 880, GAP = 36, MARCH = 320;
// Two cuts at the desk; the line is complete and sets off; cut to the page; the one left over leaps, is sent off; cut to the name; its second thought; back to the desk.
const SHOT = [2.42, 6.1], PULL = [9, 9.9], GO = 10.12, EIGHTH = [11.1, 11.9], CUT = 12.42, ASK = 17.86, SHOO = 18.48, CUT2 = 19.1, NAMED = 19.16, EVEN = 21.1, BACK = 23.02;

// ---- The things, in the order they are copied. y: how high they lie in their window. run: how far they walk to show how they walk. ----
// stride: the way of one step. beat: how long it takes. pace: when the next begins, in beats. lag: how much later the last part moves than the first.
// march: the step in the line, where all are equally fast. from, to: when it is copied and put down. off: how far from the page it waits. show: where on the page she shows it its place.
const TABLE = ["Sat 12 June", "19:30", "My lasagne"], CELL = [214, 52];
const THINGS = [
  { id: "url", text: "example.com/round-the-back", font: `400 36px ${SANS}`, y: 408, run: 560, stride: 56, beat: .3, pace: .8, lag: .06, high: 30, march: 64, from: 0.75, to: 15.52, off: 230, show: [560, 790] },
  { id: "address", text: "14 Quince Lane", font: `500 34px ${SANS}`, y: 470, run: 148, stride: 74, beat: .27, pace: 1.12, high: 46, march: 84, from: 3.0, to: 15.16, off: 190, show: [520, 730] },
  { id: "table", w: CELL[0], h: CELL[1] * 3, y: 506, run: 96, stride: 48, beat: .23, pace: 1.1, high: 0, march: 56, from: 4.0, to: 14.8, off: 270, show: [320, 650] },
  { id: "supper", text: "Supper", font: `900 80px ${SLAB}`, y: 432, run: 156, stride: 52, beat: .19, pace: 1, high: 6, march: 56, from: 4.98, to: 14.43, off: 262, show: [560, 270], legs: true },
  { id: "plate", w: 122, h: 176, y: 516, run: 116, stride: 58, beat: .24, pace: 1, high: 0, march: 84, from: 6.5, to: 14.05, show: [440, 540], legs: true },
  { id: "code", text: "border: 4px dashed;", font: `500 29px ${MONO}`, y: 420, run: 139.2, stride: 34.8, beat: .07, pace: 1.7, lag: .1, high: 6, march: 34.8, from: 7.4, to: 13.65, show: [230, 110] },
  { id: "chip", w: 84, h: 84, y: 436, run: 168, stride: 84, beat: .24, pace: 1.1, high: 0, march: 84, from: 8.25, to: 12.95, show: [300, 400] },
  { id: "pill", text: "lasagne delivery near me", font: `400 29px ${SANS}`, w: 396, h: 58, y: GROUND, stride: 40, beat: .1, pace: 1, high: 5, march: 40, from: 19.6, to: T + ASK },
];
const by = Object.fromEntries(THINGS.map((a) => [a.id, a])), LINE = THINGS.slice(0, 7), ORDER = [...LINE].reverse();
const wide = (text, font) => { g.font = font; return g.measureText(text).width; };
for (const a of THINGS) if (a.text) { a.x = [...a.text].map((c, k) => wide(a.text.slice(0, k + 1), a.font) - wide(c, a.font) / 2); a.long = wide(a.text, a.font); a.w ??= a.long; }
by.address.w += 40;
// Each lies where it will land: one gap behind the place she has got to. So the desk is as long as the line, and nobody has to make room.
LINE.forEach((a, k) => { const b = LINE[k - 1]; a.home = [k ? b.stop + b.w / 2 + GAP + a.w / 2 : 700, a.y]; a.stop = a.home[0] + a.run; });

// ---- The steps, worked out once. A step is [when, how long, how far, where it began]; picture and sound are read off these lists. ----
function go(a, from, till, to, stride = a.stride) {
  a.steps ??= []; const s = a.now ??= a.home[0], n = Math.max(1, Math.round((to - s) / stride)), far = (to - s) / n, each = (till - from) / n; together(a, from);
  for (let i = 0; i < n; i++) a.steps.push([from + i * each, each / a.pace, far, s + i * far]); a.now = to;
}
// Who has legs puts them together when it stops.
const together = (a, before = 1e9) => { const last = a.steps.at(-1); if (a.legs && last?.[2] && before > last[0] + last[1] + .34) for (const d of [.03, .18]) a.steps.push([last[0] + last[1] + d, .15, 0, last[3] + last[2]]); };
const UP = .1, FALL = .4, LANDED = UP + FALL;
LINE.forEach((a, k) => {
  // It lands, shakes itself and shows how it walks. Then the others close up, one after the other.
  if (k) go(a, a.from + .78, a.from + .78 + a.run / a.stride * a.beat * a.pace, a.stop); else go(a, 1.36, 3.3, a.stop);
  LINE.slice(0, k).reverse().forEach((b, i) => go(b, a.from + (k < 6 ? 1.06 + .07 * i : .86 + .05 * i), a.from + (k < 6 ? 1.48 + .07 * i : 1.22 + .05 * i), b.now + a.run));
});
const HEAD = by.chip.stop + 42 + 62, TAIL = by.url.now - by.url.w / 2, soft = (u) => u <= 0 ? 0 : u < .4 ? u * u / .8 : u - .2, lead = (t) => HEAD + MARCH * soft(t - GO), rear = (t) => TAIL + MARCH * soft(t - GO - .93);
// They set off one after the other, a tenth of a second apart, all equally fast: that spaces them evenly.
ORDER.forEach((a, i) => { const b = GO + .1 + .13 * i, each = a.march / MARCH, n = Math.ceil((CUT - b) / each); go(a, b, b + n * each, a.now + n * a.march, a.march); });
const PX = by.chip.now + 2 * 84 + 42 + 16, PY = 64, PW = 690, PH = 952, IN = 28, NAME = PX + 1000, L = NAME + 800;
ORDER.forEach((a, i) => { const last = a.steps.at(-1), b = last[0] + last[1] * a.pace, end = PX - 16 - (a.off ?? 0) - a.w / 2, k = a.id === "chip" ? 1 : 1.7;
  // Long ones wait outside the frame until the one ahead has leapt.
  if (a.off) { const free = ORDER[i - 1].to + .1; go(a, b, free, PX - 362 - a.w / 2, a.stride * k); go(a, free, a.to - .1, end, a.stride * k); } else go(a, b, a.to - .14, end, a.stride * k); together(a); });
{ const a = by.pill, end = PX + L - 16 - 198; a.now = a.home = [NAME - 230, GROUND]; a.now = a.home[0]; go(a, 19.7, 20.12, NAME + 70); go(a, 20.24, 20.54, NAME + 390); go(a, 20.66, 20.88, NAME + 592); go(a, BACK + .06, T + .04, L + 250);
  go(a, T + 1.5, T + 9.5, L + TAIL - 900); go(a, T + 10.3, T + 11.75, L + rear(11.75) - 65 - 198, 26); go(a, T + 11.75, T + CUT + .1, L + rear(CUT + .1) - 65 - 198, 26); go(a, T + CUT + .2, T + 17.2, end - 640); go(a, T + 17.3, T + 17.74, end); }
const upTo = (a, t) => { let i = 0, k = a.steps.length; while (i < k) { const m = (i + k) >> 1; a.steps[m][0] <= t ? i = m + 1 : k = m; } return i - 1; };
const gone = (a, t) => { const last = upTo(a, t); if (last < 0) return a.home[0]; let i = Math.max(0, last - 5), s = a.steps[i][3]; for (; i <= last; i++) s += a.steps[i][2] * gentle((t - a.steps[i][0]) / a.steps[i][1]); return s; };
const air = (a, t) => { let i = upTo(a, t), h = 0; for (let n = 0; n < 6 && i >= 0; n++, i--) { const [b, l, far] = a.steps[i]; h += hump((t - b) / l) * Math.min(1.25, .35 + .65 * far / a.stride); } return h; };

// ---- The camera: it goes along with the first one, stands (almost) still for the others, then goes back until all are in the picture, and a little more, for the one behind. ----
// Letters that cross the frame flicker, so it is she who leaves on the right, and after the cut she comes in on the left.
function cam(t) {
  if (t >= CUT && t < CUT2) return { x: PX + 188, z: 1, floor: GROUND };
  const [B, C] = SHOT, near = (t) => t < B ? [mix(535, 1180, gentle(ramp(t, .95, 2.9))) - 491, 982, 850] : t < C ? [mix(by.address.home[0] - 206, by.address.home[0] - 16, ramp(t, B, C)), 1200, 830] : [mix(by.plate.home[0] - 166, by.plate.home[0] - 36, ramp(t, C, 9.5)), 1200, 830];
  if (t >= CUT2) { const p = both(ramp(t, BACK + .06, T)); return { x: mix(NAME + 540, L + 535, p), z: mix(1, 1.1, p), floor: mix(GROUND, 850, p) }; }
  const p = both(ramp(t, ...PULL)), [left, span, floor] = near(t), r = lead(t) + 100, more = both(ramp(t, ...EIGHTH)), l = mix(rear(t), rear(t) - 65 - 396, more), all = r - l + 110, w = span * (all / span) ** p, right = mix(left + span, r + 55, p);
  return { x: right - w / 2, z: W / w, floor: mix(floor, 640, p) };
}

// ---- How a thing holds itself at t: where it is, how fast, how it leans, how it shakes itself after landing; and nobody stands quite still. ----
function held(a, t) {
  const x = gone(a, t), speed = (gone(a, t + .05) - gone(a, t - .11)) / .16, u = t - a.from - LANDED - .03, knock = a === by.pill ? 0 : Math.sin(u * 46) * hump(u / .29) * .8, idle = clamp(1 - Math.abs(speed) / 90) * .02 * Math.sin(TAU * t * 11 / T + a.w);
  return { x, speed, knock, lean: clamp(speed / 5200, -.15, .15) + knock * .13 + idle };
}
// Getting up: a dip, a small hop, and down out of the window. Being put down: a dip, a jump, a squash.
const rise = (a, t, late = 0) => clamp((t - a.from - UP - late) / FALL), leap = (a, t, late = 0, long = .34) => gentle((t - a.to - late) / long);
const lift = (a, p) => (GROUND - a.home[1]) * (1 - p * (1.8 * p - .8));
const pinch = (a, t, late = 0, long = .34, first = 0) => 1 - .2 * hump(ramp(t, a.from - .04, a.from + .12)) - .3 * hump(ramp(t, a.from + LANDED + first - .02, a.from + LANDED + first + .16)) - .24 * hump(ramp(t, a.to + late - .15, a.to + late + .03)) - .3 * ring(t - a.to - late - long, 22, 10);

// ---- Drawing ----
const blob = document.createElement("canvas"); blob.width = 128; blob.height = 32; { const b = blob.getContext("2d"); b.scale(1, .25); const f = b.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, "rgba(40,34,26,.62)"); f.addColorStop(.45, "rgba(40,34,26,.34)"); f.addColorStop(1, "rgba(40,34,26,0)"); b.fillStyle = f; b.fillRect(0, 0, 128, 128); }
const shade = (x, y, w, h = 0, strong = 1) => { const a = strong / (1 + h / 26); if (a < .02) return; g.globalAlpha = a; const k = w * (1 + h / 90); g.drawImage(blob, x - k / 2, y - 5, k, 12); g.globalAlpha = 1; };
const box = (x, y, w, h, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const word = (text, x, y, font, colour, side = "left") => { g.font = font; g.fillStyle = colour; g.textAlign = side; g.fillText(text, x, y); };
const glyph = (c, x, y, font, colour, { r = 0, sx = 1, sy = 1, up = 0 } = {}) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(sx, sy); word(c, 0, up, font, colour, "center"); g.restore(); };

// What is pasted takes on the page's colour exactly where it lies over the page: it is drawn once for each side of the edge.
let cloth = false; const dye = (colour) => cloth ? CREAM : colour;

// The places on the page.
const SLOT = { supper: { x: PX + 345, y: PY + 218, k: 1.66 }, plate: { x: PX + 345, y: PY + 448, k: 2.45 }, table: { x: PX + 62, y: PY + 682, k: 1.22 }, address: { x: PX + PW - 62, y: PY + 687.4, k: 1.12 }, url: { x: PX + 345, y: PY + 884, k: 570 / by.url.long }, pill: { x: PX + 480, y: PY + 816 } };

// Letters: out of the window, along the ground, into the page. `walked` says how one is held while walking.
function letters(a, t, colour, walked, slot, { late = 0, long = .34, high = 90, scale = 1 } = {}) {
  const mid = a.long / 2;
  [...a.text].forEach((c, k) => {
    if (c === " ") return;
    const off = a.x[k] - mid, first = k * late * .5, down = rise(a, t, first), q = walked(k, off), wait = (a.text.length - 1 - k) * late, into = leap(a, t, wait, long), dip = pinch(a, t, wait, long, first);
    let x = q.x, y = GROUND, h = (q.h ?? 0) * down + lift(a, down), r = (q.r ?? 0) * down, k2 = 1;
    if (into > 0) { x = mix(x, slot.x + off * scale, into); y = mix(y, slot.y, into); h = h * (1 - into) + hump(into) * high; r *= 1 - into; k2 = mix(1, scale, into); }
    if (into < 1) shade(x, y + 2 + (q.low ?? 0), (a.x[1] - a.x[0]) * 1.5 * k2, h, down * (1 - into) * (q.shade ?? 1));
    glyph(c, x, y - h - (q.hip ?? 0) * k2, a.font, dye(colour), { r, sx: k2 / Math.sqrt(dip), sy: k2 * dip, up: q.hip ?? 0 });
  });
}

const DRAW = {
  // A caterpillar: a hump runs from its tail to its head, and only what is in the hump moves.
  url(a, t) {
    const n = a.text.length, d = held(a, t), late = .008, pts = [...a.text].map((_, k) => { const late = k / (n - 1); return { x: gone(a, t - a.lag * late) + a.x[k] - a.long / 2, h: air(a, t - .5 * late) * a.high * .8 + d.knock * 9 * Math.sin(k * .9) }; });
    letters(a, t, LINK, (k) => { const b = pts[Math.min(n - 1, k + 1)], c = pts[Math.max(0, k - 1)]; return { ...pts[k], h: pts[k].h + 9, r: -Math.atan2(b.h - c.h, b.x - c.x), shade: .4 }; }, SLOT.url, { late, high: 120, scale: SLOT.url.k });
    // Its underline is one line, whatever the letters do.
    g.strokeStyle = dye(LINK); g.lineWidth = 2.5; g.lineJoin = "round"; g.beginPath();
    pts.forEach((p, k) => { const e = leap(a, t, (n - 1 - k) * late), down = rise(a, t, k * late * .5); const edge = k ? k === n - 1 ? 9 : 0 : -10; g.lineTo(mix(p.x + edge, SLOT.url.x + (a.x[k] - a.long / 2 + edge) * SLOT.url.k, e), mix(GROUND - (p.h + 9) * down - lift(a, down), SLOT.url.y, e) - hump(e) * 120 + mix(7, 9, e)); }); g.stroke();
  },
  // A pin on a spring; the address is the flag it carries.
  address(a, t) {
    const d = held(a, t), e = leap(a, t, .156), last = a.steps[upTo(a, t)], since = last ? t - last[0] - last[1] : 9, K = SLOT.address.k, slot = { x: SLOT.address.x - a.long * K / 2, y: SLOT.address.y }, H = (u) => air(a, u) * a.high, squash = 1 - .26 * hump(ramp(since, -.03, .1));
    letters(a, t, INK, (k, off) => { const s = held(a, t - .003 * (k + 1)); return { x: s.x + 20 + off, h: H(t - .02 * (k + 1)) + 4 + s.knock * 7 * (k % 2 ? 1 : -1), r: s.lean * .6, shade: .32 }; }, slot, { late: .012, high: 130, scale: K });
    const down = rise(a, t), x = mix(d.x - a.long / 2 - 2, slot.x - a.long * K / 2 - 28, e), h = (H(t) * down + lift(a, down)) * (1 - e) + hump(e) * 130;
    if (e < 1) shade(x, GROUND + 2, 34, h, down * (1 - e)); pin(x, mix(GROUND, slot.y, e) - h + 3, dye(INK), squash * pinch(a, t, .156), d.lean * 1.4 * (1 - e), mix(1, K, e));
  },
  // Three cells of a table go as a cupboard is walked: the front edge steps out and the cells are drawn wider, then the back edge catches up.
  table(a, t) {
    const st = a.steps[upTo(a, t)], d = held(a, t), e = leap(a, t), down = rise(a, t), [w, ch] = CELL; let back = a.home[0], front = back, lb = 0, lf = 0;
    if (st) { const p = clamp((t - st[0]) / st[1]), s = st[3]; front = s + st[2] * gentle(p / .55); back = s + st[2] * gentle((p - .45) / .55); lf = hump(p / .55) * Math.min(14, st[2] * .3); lb = hump((p - .45) / .55) * Math.min(14, st[2] * .3); }
    const h = lift(a, down) * (1 - e), k = d.knock * 8, x0 = back - w / 2 + k, x1 = front + w / 2 + k, y0 = GROUND - lb - h, y1 = GROUND - lf - h;
    if (e < 1) { shade(x0 + 16, GROUND + 2, 70, lb * 2 + h, down * (1 - e)); shade(x1 - 16, GROUND + 2, 70, lf * 2 + h, down * (1 - e)); shade((x0 + x1) / 2, GROUND + 1, w * 1.1, h, .6 * down * (1 - e)); }
    const sl = SLOT.table, sc = mix(1, sl.k, e), y = mix(y0, sl.y + 2 * 58 + 15 * sl.k, e) - hump(e) * 120, x = mix(x0, sl.x - 18 * sl.k, e), sy = pinch(a, t);
    g.save(); g.transform(mix((x1 - x0) / w, 1, e) * sc / Math.sqrt(sy), mix((y1 - y0) / w, 0, e), 0, sc * sy, x, y);
    const lean = d.lean * 50 * (1 - e);
    TABLE.forEach((text, n) => { const j = 2 - n, sx = lean * (j + .5) + d.knock * -7 * j, top = -(j + 1) * mix(ch, 58 / sl.k, e); if (!cloth) { g.fillStyle = "#fff"; g.fillRect(sx, top, w, ch); g.strokeStyle = "#a5a29b"; g.lineWidth = 1.5; g.strokeRect(sx, top, w, ch); } word(text, 18 + sx, top + 37, `500 32px ${SANS}`, dye(INK)); }); g.restore();
  },
  // Two letters have feet. The p in front swings while the other one stands, and S, u, e, r are carried.
  supper(a, t) {
    const d = held(a, t), foot = feet(a, t, 13), LEG = 62, bob = (u) => { const q = a.steps[upTo(a, u)]; return q && q[2] ? hump((u - q[0]) / q[1]) * 7 : 0; };
    letters(a, t, INK, (k, off) => {
      if (k === 2 || k === 3) { const f = foot[k - 2], dx = clamp(f.x - d.x, -19, 19); return { x: d.x + off - dx * .1, h: 17 + bob(t) * .4 + f.up, r: -dx / LEG + d.knock * .3, hip: 40, low: 0, shade: 1.2 }; }
      const side = k < 2 ? -1 : 1, u = t - Math.abs(k - 2.5) * .022; return { x: d.x + off + d.knock * 3 * k * .3, h: 20 + bob(u) + d.knock * 9 * side, r: d.lean * .7 + side * Math.sin(bob(u) / 3.5) * .035 + d.knock * .25 * side, shade: .3 };
    }, SLOT.supper, { late: .03, high: 150, scale: SLOT.supper.k });
  },
  // The plate goes on its fork and its knife, as on stilts: a planted one stays where it is until the plate has passed over it.
  plate(a, t) {
    const i = upTo(a, t), d = held(a, t), down = rise(a, t), e = leap(a, t, 0, .4), LONG = 118, f = feet(a, t, 15), stand = f[(i + 2) % 2], arm = Math.min(80, Math.abs(stand.x - d.x)), hip = Math.sqrt(LONG * LONG - arm * arm);
    const S = SLOT.plate, k = mix(1, S.k, e), h = lift(a, down) * (1 - e), cx = mix(d.x + d.knock * 9, S.x, e), cy = mix(GROUND - hip + 8, S.y, e) - h - hump(e) * 170, tilt = (d.lean * 1.3 + d.knock * .16) * down * (1 - e);
    if (e < 1) { f.forEach((q, n) => shade(q.x + (n ? 19 : -19), GROUND + 2, 40, q.up * 2 + h, down * (1 - e))); shade(d.x, GROUND + 2, 90, 60 + h, .8 * down * (1 - e)); }
    // Fork and knife keep their length: what is not needed as a leg is behind the plate. On the page they lie beside it, handles down.
    f.forEach((q, n) => { const side = n ? 1 : -1, fx = q.x - d.x, fy = hip - 8 - q.up, far = clamp(Math.hypot(fx, fy), 68, 136), a1 = Math.atan2(fy, fx), dx = Math.cos(a1), dy = Math.sin(a1), under = Math.min(down, 1 - e);
      cutlery(n, cx + mix(side * 82, side * 19 + dx * (far - LONG), under) * k, cy + mix(54, dy * (far - LONG), under) * k, mix(Math.PI * side, Math.atan2(-dx, dy), under), k, dye("#23211f")); });
    dish(cx, cy, 56 * k, tilt, pinch(a, t, 0, .4), e);
  },
  // Code moves as it is typed: one character after the other, each by whole places, and nothing in between.
  code(a, t) {
    const n = a.text.length, d = held(a, t), run = ramp(t, a.to + .2, a.to + .85), len = 2 * (PW + PH - 4 * IN);
    if (run >= 1) return;
    if (run <= 0) letters(a, t, INK, (k, off) => { const u = t - a.lag * (n - 1 - k) / n; return { x: gone(a, u) + off, h: 8 + air(a, u) * a.high + Math.abs(d.knock) * 26 * hump(ramp(t - a.from - LANDED, k * .012, k * .012 + .09)), shade: .38 }; }, { x: PX + IN + a.long / 2, y: PY + IN + 9 }, { late: 0, long: .2, high: 70 });
    else [...a.text].forEach((c, k) => { const q = hem(a.x[k] + gentle(run) * (len - a.long)); glyph(c, q.x, q.y, a.font, CREAM, { r: q.r, up: 9 }); });
  },
  // A square has four corners, and rolls over one after the other. It is slow to tip and quick to fall.
  chip(a, t) {
    if (t > a.to + .3) return;
    const st = a.steps[upTo(a, t)], d = held(a, t), w = a.w, p = st ? clamp((t - st[0]) / st[1]) : 1, turn = p < 1 ? Math.PI / 2 * p * p * (1.75 - .75 * p) : 0, since = st ? t - st[0] - st[1] : 9, down = rise(a, t), e = leap(a, t, 0, .3), sq = pinch(a, t, 0, .3);
    // Its middle goes round the corner it stands on.
    const c = Math.SQRT1_2 * w, f = Math.PI * .75 - turn, gx = p < 1 ? st[3] + w / 2 + c * Math.cos(f) : d.x, h = (c * Math.sin(f) - w / 2 + lift(a, down)) * (1 - e) + hump(e) * 210, x = mix(gx + d.knock * 12, PX + PW * .375, e), y = mix(GROUND, PY + PH * .375 + w / 2, e);
    if (e < 1) shade(x, GROUND + 2, w * 1.35, h * 1.2, down * (1 - e));
    g.save(); g.translate(x, y - h - w / 2 + (1 - sq) * w / 2); g.rotate(turn + (since > 0 ? ring(since, 38, 14) * .1 : 0) + d.knock * .3 + Math.PI * e); g.scale(1 / Math.sqrt(sq), sq); g.fillStyle = RED; box(-w / 2, -w / 2, w, w, 9 * (1 - e)); g.fill(); g.restore();
  },
  // The one nobody asked for: on tiptoe, behind the others, out of breath when it has run.
  pill(a, t) {
    const d = held(a, Math.min(t, a.to)), S = SLOT.pill, asked = leap(a, t, 0, .36), hit = t - T - SHOO, tip = air(a, t), hurry = clamp(d.speed / 700), pant = clamp(1 - d.speed / 200) * (t > 20.5 && t < BACK || t > T + 17.2 ? 1 : .35) * Math.sin(t * 21) * .035;
    let x = d.x, y = GROUND, h = tip * a.high * (1 + hurry), r = d.lean * .55 + (tip - .5) * .03 * hurry, sx = 1 - pant * .4 + hurry * .03, sy = 1 + pant;
    if (asked > 0) { x = mix(x, S.x + L, asked); y = mix(y, S.y, asked); h += hump(asked) * 130; sy *= pinch(a, t, 0, .36); }
    if (hit > 0) { const q = clamp(hit / .62); if (q >= 1) return; x = mix(S.x, PX - 660, 1 - (1 - q) ** 1.5) + L; h = q < .55 ? hump(q / .55) * 170 : hump((q - .55) / .45) * 50; r = -TAU * q; }
    shade(x, y + 2, a.w * .98, h); g.save(); g.translate(x, y - h); g.scale(sx, sy); g.translate(0, -a.h / 2); g.rotate(r); field(-a.w / 2, -a.h / 2, a); g.restore();
  },
};
// Two feet, taking turns: one swings, the other stays where it was put, half a step ahead of where the body was.
function feet(a, t, high) { const i = upTo(a, t), st = a.steps[i], plant = (n) => n < 0 ? a.home[0] : a.steps[n][3] + a.steps[n][2] * 1.5; if (!st) return [0, 1].map(() => ({ x: a.home[0], up: 0 })); const p = clamp((t - st[0]) / st[1]); return [0, 1].map((n) => i % 2 === n ? { x: mix(plant(i - 2), plant(i), gentle(p)), up: hump(p) * (st[2] ? high : 5) } : { x: plant(i - 1), up: 0 }); }
function field(x, y, a) { g.fillStyle = "#fff"; g.strokeStyle = "#c9c6be"; g.lineWidth = 1.5; box(x, y, a.w, a.h, a.h / 2); g.fill(); g.stroke(); g.strokeStyle = "#6f6c66"; g.lineWidth = 3; g.beginPath(); g.arc(x + 32, y + 27, 9, 0, TAU); g.moveTo(x + 38.6, y + 33.6); g.lineTo(x + 46, y + 41); g.stroke(); word(a.text, x + 60, y + 40.5, a.font, INK); }
function pin(x, y, colour, sq = 1, r = 0, k = 1) { g.save(); g.translate(x, y); g.rotate(r); g.scale(k / Math.sqrt(sq), k * sq); g.fillStyle = colour; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-4, -12, -15, -18, -15, -31); g.arc(0, -31, 15, Math.PI, 0); g.bezierCurveTo(15, -18, 4, -12, 0, 0); g.moveTo(5.5, -31); g.arc(0, -31, 5.5, 0, TAU, true); g.fill("evenodd"); g.restore(); }
function dish(x, y, r, tilt = 0, sq = 1, laid = 0) { g.save(); g.translate(x, y); g.rotate(tilt); g.scale(1 / Math.sqrt(sq), sq); const disc = (k, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r * k, 0, TAU); g.fill(); }; disc(1, cloth ? "#cf2d15" : "#23211f"); disc(1 - .035 * (1 - laid) - .0, "#ffffff"); disc(.7, "#d9d4ca"); disc(.68, "#f7f3ea"); g.restore(); }
// Drawn from the end of the handle, pointing down: the fork (0) stands on its prongs, the knife (1) on its tip.
function cutlery(which, x, y, r, k, colour) { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); g.fillStyle = colour; g.beginPath();
  if (which) { g.roundRect(-4.5, 0, 9, 54, 4.5); g.moveTo(-5, 52); g.lineTo(8, 52); g.bezierCurveTo(9, 80, 7, 104, -5, 118); g.closePath(); }
  else { g.roundRect(-4, 0, 8, 80, 4); g.moveTo(-13, 118); g.lineTo(-13, 88); g.bezierCurveTo(-13, 74, 13, 74, 13, 88); g.lineTo(13, 118); g.lineTo(8.5, 118); g.lineTo(8.5, 94); g.lineTo(4.6, 94); g.lineTo(4.6, 118); g.lineTo(-.4 + .4 + 2.2 - 4.4, 118); g.lineTo(-2.2, 94); g.lineTo(-6.6, 94); g.lineTo(-8.5, 94); g.lineTo(-8.5, 118); g.closePath(); }
  g.fill(); g.restore(); }

// ---- The desk: seven windows in a row, only hinted at, each with one real thing in it, which lies at 0, 0. ----
const bar = (x, y, w, h = 12) => { g.fillStyle = "#e6e4df"; box(x, y, w, h, h / 2); g.fill(); };
function pane(x, y, w, h, head = 40) { shadowed(() => { box(x, y, w, h, 14); g.fillStyle = "#fcfcfa"; g.fill(); }); g.strokeStyle = "#d5d2cb"; g.lineWidth = 1; box(x + .5, y + .5, w - 1, h - 1, 14); g.stroke(); if (head) { for (let i = 0; i < 3; i++) { g.fillStyle = "#dcd9d2"; g.beginPath(); g.arc(x + 22 + i * 20, y + head / 2 + 2, 6, 0, TAU); g.fill(); } } }
const shadowed = (draw) => { g.save(); g.shadowColor = "rgba(60,50,36,.10)"; g.shadowBlur = 22; g.shadowOffsetY = 8; draw(); g.restore(); };
let lit = 1; const dim = (k) => { g.globalAlpha = lit * k; };
function desk(t, back = 1) {
  const she = cursor(t), small = `400 24px ${SANS}`, marked = (a, draw) => { if (t > a.from - (a.text || a.id === "table" ? .34 : .1) && t < a.from + 1) { g.save(); draw(); g.restore(); } }, pick = (x, y, w, h) => { g.fillStyle = PICK; g.fillRect(x, y, w, h); }, swept = (a, x, y, w, h) => marked(a, () => pick(x, y, clamp(she.x - a.home[0] - x, 0, w), h));
  // A window is shut once she has what she came for. On the way back (`back`, 0 to 1) the first opens again.
  const open = (a, x, y, w, h, head, draw) => { const p = Math.max(gentle(ramp(t, a.from + .42, a.from + .72)), 1 - gentle(back)); if (p >= 1) return; g.save(); lit = 1 - p; dim(1); g.translate(a.home[0], a.home[1]); g.translate(x + w / 2, y + h / 2); g.scale(1 - .08 * p, 1 - .08 * p); g.translate(-x - w / 2, -y - h / 2); pane(x, y, w, h, head); draw(a); g.restore(); lit = 1; };
  const inside = (x, y, w, h, r, draw) => { g.save(); box(x + 1, y + 1, w - 2, h - 2, r); g.clip(); draw(); g.restore(); }, half = (a) => a.long / 2;
  open(by.url, -308, -116, 616, 300, 50, (a) => { const x = -half(a);
    g.fillStyle = "#efeeea"; box(-292, -46, 584, 68, 34); g.fill(); g.strokeStyle = PALE; g.lineWidth = 2.5; g.beginPath(); g.arc(x - 22, -18, 5.5, Math.PI, 0); g.stroke(); g.fillStyle = PALE; box(x - 31, -18, 18, 15, 3); g.fill(); bar(-270, 58, 250, 16); bar(-270, 96, 470); bar(-270, 124, 510); bar(-270, 152, 390);
    swept(a, x - 2, -35, a.long + 4, 47); word(a.text, 0, 0, a.font, PALE, "center"); });
  open(by.address, -178, -190, 356, 260, 0, (a) => { inside(-178, -190, 356, 134, [13, 13, 0, 0], () => { g.fillStyle = "#f1efea"; g.fillRect(-178, -190, 356, 140); g.strokeStyle = "#fcfcfa"; g.lineWidth = 15; g.beginPath(); g.moveTo(-190, -88); g.lineTo(190, -146); g.moveTo(-80, -200); g.lineTo(-40, -40); g.moveTo(70, -200); g.lineTo(92, -40); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(-190, -150); g.lineTo(-60, -168); g.moveTo(84, -84); g.lineTo(190, -98); g.stroke(); });
    swept(a, 16 - half(a), -32, a.long + 8, 44); word(a.text, 20, 0, a.font, PALE, "center"); pin(-half(a) - 2, 3, PALE); bar(20 - half(a), 26, 150); });
  open(by.table, -180, -216, 360, 268, 0, (a) => { const [w, h] = CELL, x = -w / 2, y = -3 * h, n = clamp(Math.ceil((she.y - a.home[1] - y + 4) / h), 1, 3);
    inside(-180, -216, 360, 268, 13, () => { g.fillStyle = "#f3f2ee"; g.fillRect(-180, -216, 360, 60); g.fillRect(-180, -216, 73, 270); g.strokeStyle = "#dedbd4"; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i < 5; i++) { g.moveTo(-180, y + i * h); g.lineTo(180, y + i * h); } for (const v of [x, -x]) { g.moveTo(v, -216); g.lineTo(v, 60); } g.stroke(); word("B", 0, -177, small, PALE, "center"); word("C", 144, -177, small, PALE, "center"); for (let i = 0; i < 4; i++) word(String(4 + i), -144, y + 36 + i * h, small, PALE, "center"); });
    marked(a, () => { dim(.45); pick(x, y, w, h * n); }); TABLE.forEach((s, i) => word(s, x + 18, y + 37 + i * h, `500 32px ${SANS}`, PALE));
    marked(a, () => { g.strokeStyle = BLUE; g.lineWidth = 4; if (t > a.from) { g.setLineDash([12, 8]); g.lineDashOffset = -t * 40; } g.strokeRect(x, y, w, h * n); }); });
  open(by.supper, -half(by.supper) - 22, -136, by.supper.long + 44, 250, 0, (a) => { swept(a, -half(a) - 5, -72, a.long + 10, 98); word(a.text, 0, 0, a.font, PALE, "center"); bar(-half(a) + 4, 48, 220); bar(-half(a) + 4, 76, 130); });
  open(by.plate, -142, -252, 284, 284, 0, (a) => { const c = -110, disc = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(0, c, r, 0, TAU); g.fill(); }; g.fillStyle = "#f1efe9"; g.fillRect(-128, -230, 256, 240); cutlery(0, -82, c + 54, Math.PI, 1, "#b9b6ae"); cutlery(1, 82, c + 54, -Math.PI, 1, "#b9b6ae"); disc(56, "#b9b6ae"); disc(54, "#fff"); disc(39, "#e4e1da"); disc(38, "#faf8f3");
    marked(a, () => { g.strokeStyle = BLUE; g.lineWidth = 2; g.strokeRect(-128, -230, 256, 240); g.fillStyle = "#fff"; for (const [i, j] of [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]]) { g.fillRect(-133 + i * 128, -235 + j * 120, 10, 10); g.strokeRect(-133 + i * 128, -235 + j * 120, 10, 10); } }); });
  open(by.code, -half(by.code) - 62, -132, by.code.long + 86, 252, 0, (a) => { const x = -half(a); for (let i = 0; i < 5; i++) word(String(6 + i).padStart(2), x - 14, -80 + i * 40, `400 24px ${MONO}`, "#c9c6be", "right"); swept(a, x - 2, -30, a.long + 6, 42); bar(x, -96, 90); bar(x, -56, 180); word(a.text, 0, 0, a.font, PALE, "center"); bar(x, 24, 210); bar(x, 64, 60); });
  open(by.chip, -150, -160, 300, 250, 0, (a) => { marked(a, () => { g.strokeStyle = BLUE; g.lineWidth = 4; box(-50, -92, 100, 100, 16); g.stroke(); }); [[-100, "#e9e6df"], [100, "#dcd9d2"]].forEach(([x, c]) => { g.fillStyle = c; box(x - 30, -72, 60, 60, 8); g.fill(); }); g.fillStyle = RED; box(-42, -84, 84, 84, 9); g.fill(); word("Tomato", 0, 56, `400 30px ${SANS}`, "#76736c", "center"); });
}

// ---- The page: a cloth that is unfolded, a hem that is sewn. ----
const hem = (s) => { const w = PW - 2 * IN, h = PH - 2 * IN, x = PX + IN, y = PY + IN; s = clamp(s, 0, 2 * (w + h)); return s < w ? { x: x + s, y, r: 0 } : s < w + h ? { x: x + w, y: y + s - w, r: Math.PI / 2 } : s < 2 * w + h ? { x: x + 2 * w + h - s, y: y + h, r: Math.PI } : { x, y: y + 2 * w + 2 * h - s, r: -Math.PI / 2 }; };
function page(t) {
  shadowed(() => { g.fillStyle = "#fff"; g.fillRect(PX, PY, PW, PH); }); g.strokeStyle = "#d5d2cb"; g.lineWidth = 1; g.strokeRect(PX - .5, PY - .5, PW + 1, PH + 1);
  const a = by.chip.to + .3, qw = PW / 4, qh = PH / 4; if (t < a) { if (t > CUT && (t * 1.9) % 1 < .55) { g.fillStyle = INK; g.fillRect(PX + 74, PY + 92, 3, 54); } return; }
  // It lands as a sixteenth, and is folded out: right, down, to both sides, up and down.
  const each = .13, p = (n) => gentle((t - a - .06 - n * each) / each), fold = (x, y, w, h, q, dx, dy) => { if (q <= 0) return; const c = -Math.cos(Math.PI * q); g.fillStyle = q >= 1 ? RED : blend(c < 0 ? "#c22a12" : RED, "#a8220d", .5 * Math.sin(Math.PI * q)); if (dx) { const hinge = dx > 0 ? x : x + w; g.fillRect(Math.min(hinge, hinge + dx * w * c), y, w * Math.abs(c), h); } else { const hinge = dy > 0 ? y : y + h; g.fillRect(x, Math.min(hinge, hinge + dy * h * c), w, h * Math.abs(c)); } };
  const land = out((t - a) / .12), w0 = mix(84, qw, land), h0 = mix(84, qh, land), mx = PX + PW * .375, my = PY + PH * .375;
  if (t > a + .06 + 4 * each) { g.fillStyle = RED; g.fillRect(PX, PY, PW, PH); }
  else { g.fillStyle = RED; g.fillRect(mx - w0 / 2, my - h0 / 2, w0, h0); if (p(0) >= 1) g.fillRect(PX + qw, PY + qh, 2 * qw, qh); if (p(1) >= 1) g.fillRect(PX + qw, PY + qh, 2 * qw, 2 * qh); if (p(2) >= 1) g.fillRect(PX, PY + qh, PW, 2 * qh);
    fold(PX + 2 * qw, PY + qh, qw, qh, p(0), 1, 0); fold(PX + qw, PY + 2 * qh, 2 * qw, qh, p(1), 0, 1); fold(PX, PY + qh, qw, 2 * qh, p(2), -1, 0); fold(PX + 3 * qw, PY + qh, qw, 2 * qh, p(2), 1, 0); fold(PX, PY, PW, qh, p(3), 0, -1); fold(PX, PY + 3 * qh, PW, qh, p(3), 0, 1); }
  // Stitches, as many as fit exactly, up to where the thread has got.
  const run = gentle(ramp(t, by.code.to + .2, by.code.to + .85)); if (run > 0) { const w = PW - 2 * IN, h = PH - 2 * IN, len = 2 * (w + h), end = run >= 1 ? len : by.code.x[0] + run * (len - by.code.long); g.fillStyle = CREAM; let from = 0; for (const side of [w, h, w, h]) { const n = Math.round(side / 36), pitch = side / n; for (let i = 0; i < n; i++) { const s = from + (i + .5) * pitch; if (s < end) { const q = hem(s); g.save(); g.translate(q.x, q.y); g.rotate(q.r); box(-11, -2, 22, 4, 2); g.fill(); g.restore(); } } from += side; } }
}
// It is set and gone in place: black letters that rush across the frame would flicker.
const BIG = 100 * 920 / wide("Brood", `900 100px ${SLAB}`);
function name(t) {
  const x = NAME + 80, p = gentle(ramp(t, BACK - .1, BACK + .1)); if (p >= 1) return; g.save(); g.globalAlpha = 1 - p;
  const up = (text, x, y, font, from, tall) => { const q = out((t - from) / .28); if (q <= 0) return; g.save(); g.beginPath(); g.rect(x - 20, y - tall, W, tall * 1.28); g.clip(); word(text, x, y + (1 - q) * tall * 1.1, font, INK); g.restore(); };
  stage.says("Brood", () => { let at = x; [..."Brood"].forEach((c, k) => { const f = `900 ${BIG}px ${SLAB}`; up(c, at, 470, f, NAMED + k * .05, BIG * .8); at = x + wide("Brood".slice(0, k + 1), f); }); });
  stage.says("Remembers everything you copy.", () => up("Remembers everything you copy.", x + 8, 600, `500 58px ${SANS}`, NAMED + .34, 52));
  stage.says("Even that.", () => up("Even that.", x + 8, 678, `500 58px ${SANS}`, EVEN, 52)); g.restore();
}

// ---- She. Where she is when: over each window, before the line, over the page, beside the name. ----
const KEYS = [];
LINE.forEach((a, k) => { const [x, y] = a.home, f = a.from, half = (a.long ?? 0) / 2; if (a.text) KEYS.push([f - .36, x - half - 6 + (k === 1 ? 20 : 0), y - 8], [f - .06, x + half + 8 + (k === 1 ? 20 : 0), y - 8], [f + .16, x + half + 8 + (k === 1 ? 20 : 0), y - 8]); else if (a.id === "table") KEYS.push([f - .36, x - 60, y - 140], [f - .06, x + 70, y - 24], [f + .16, x + 70, y - 24]); else KEYS.push([f - .12, x + 12, y - (k === 4 ? 100 : 36)], [f + .16, x + 12, y - (k === 4 ? 100 : 36)]);
  if (!k) KEYS.push([1.42, x + half + 100, 800], [2, x + half + 300, 800], [SHOT[0] - .001, x + half + 760, 760], [SHOT[0], x + half + 470, 640]); if (k === 3) KEYS.push([5.55, x + half + 60, y + 40], [SHOT[1] - .001, x + half + 330, 640], [SHOT[1], x + half + 40, 640]); });
KEYS.push([9.1, HEAD, 800], [GO, HEAD, 800], [CUT, lead(CUT), 800]);
ORDER.forEach((a) => KEYS.push([a.to - .1, PX + a.show[0], PY + a.show[1]], [a.to + .12, PX + a.show[0], PY + a.show[1]]));
KEYS.push([by.url.to + .5, PX + 596, PY + 560], [SHOO - .28, PX + 596, PY + 560], [SHOO - .13, PX + 640, PY + 735], [SHOO + .02, PX + 470, PY + 775], [SHOO + .14, PX + 330, PY + 750], [SHOO + .52, PX + 596, PY + 560], [CUT2 - .001, PX + 596, PY + 560], [CUT2, NAME + 560, 800], [19.8, NAME + 850, 790], [BACK, NAME + 850, 790], [T + .3, L + KEYS[0][1] - 40, 480]);
KEYS.unshift([BACK - T, NAME + 850 - L, 790], [.3, KEYS[0][1] - 40, 480]); KEYS.sort((a, b) => a[0] - b[0]);
function cursor(t) {
  if (t > GO && t < CUT) return { x: lead(t), y: 800 };
  let i = 0; while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++; const [a, x, y] = KEYS[i], [b, X, Y] = KEYS[i + 1], p = gentle(ramp(t, a, b)), d = Math.hypot(X - x, Y - y);
  return { x: mix(x, X, p), y: mix(y, Y, p) + hump(p) * (t < CUT ? t > 2.5 && t < 8.3 && d > 260 ? d * .2 : 0 : t < CUT2 ? -Math.min(30, d * .06) : 0) };
}
function arrow(t, z) {
  const { x, y } = cursor(t); let n = 1, at = -9; for (const a of ORDER) { if (t >= a.from) { n++; at = Math.max(at, a.from); } if (t >= a.to + .1) { n--; at = Math.max(at, a.to + .1); } }
  const press = Math.max(...ORDER.flatMap((a) => [a.from, a.to]).map((b) => hump((t - b + .07) / .16)), hump((t - SHOO + .05) / .15));
  // A cursor belongs to the screen: when the camera goes back it does not get as small as the rest.
  g.save(); g.translate(x, y); g.scale(z ** -.5, z ** -.5);
  g.save(); g.scale(1 - .1 * press, 1 - .1 * press); g.beginPath(); [[0, 0], [0, 50], [11.5, 39.5], [19.5, 58], [28, 54.4], [20.2, 36.4], [35.5, 36]].forEach(([a, b]) => g.lineTo(a, b)); g.closePath(); g.save(); g.shadowColor = "rgba(30,24,16,.35)"; g.shadowBlur = 7; g.shadowOffsetY = 4; g.lineJoin = "round"; g.lineWidth = 6; g.strokeStyle = "#fff"; g.stroke(); g.restore(); g.fillStyle = INK; g.fill(); g.restore();
  // The key she presses, for as long as it takes to read.
  for (const [b, key] of ORDER.flatMap((a) => [[a.from, "\u2318C"], [a.to, "\u2318V"]])) { const u = t - b, p = out((u + .08) / .1) * (1 - gentle((u - .3) / .12)); if (p > 0) { g.save(); g.translate(-44, 34 + 10 * (1 - p)); g.scale(1 - .06 * hump((u + .02) / .16), 1 - .06 * hump((u + .02) / .16)); g.globalAlpha = p; g.fillStyle = INK; box(-36, -23, 72, 46, 10); g.fill(); word(key, 0, 10, `500 29px ${SANS}`, "#fff", "center"); g.restore(); } }
  const k = 1 + .5 * ring(t - at + .02, 22, 9); g.translate(48, 74); g.scale(k, k); g.fillStyle = "#fff"; g.beginPath(); g.arc(0, 0, 25, 0, TAU); g.fill(); g.fillStyle = RED; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.fill(); word(String(n), 0, 10.5, `700 30px ${SANS}`, "#fff", "center"); g.restore();
}

const story = (t) => ((t + BEGIN) % T + T) % T;
g.textRendering = "geometricPrecision"; g.fontKerning = "normal";
stage.draw((film) => {
  const t = story(film), { x, z, floor } = cam(t), last = () => { g.save(); g.translate(-L, 0); DRAW.pill(by.pill, t + T); g.restore(); };
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = DESK; g.fillRect(0, 0, W, W); g.setTransform(z, 0, 0, z, W / 2 - x * z, floor - GROUND * z);
  if (t < CUT) { desk(t); last(); LINE.forEach((a) => { if (t >= a.from - .02) DRAW[a.id](a, t); }); }
  else if (t < CUT2) {
    page(t);
    const half = (over, x, w, draw) => { g.save(); g.beginPath(); g.rect(x, -W, w, 3 * W); g.clip(); cloth = over; draw(); cloth = false; g.restore(); };
    LINE.forEach((a) => { const draw = () => DRAW[a.id](a, t); if (a.id === "chip" || t <= a.to) draw(); else { half(false, PX - W, W, draw); half(true, PX, PW + 200, draw); } }); last();
  } else { if (t > BACK) { g.save(); g.translate(L, 0); desk(0, ramp(t, T - .55, T - .1)); g.restore(); } if (t > NAMED) name(t); if (t > by.pill.from) DRAW.pill(by.pill, t); }
  arrow(t, z);
});

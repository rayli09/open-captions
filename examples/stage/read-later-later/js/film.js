// Eventually. Every number of a picture is its frame at 30 a second; 18 frames are one beat.
const LAST = 704, SHOT = WIDE ? [1220, 880] : [930, 1010], CLOSE = [W / 2 + SHOT[0] * .195, H / 2 - SHOT[1] / 2 + SHOT[0] * .063], // the first window, and its cross
  fill = p => { g.fillStyle = PAPER[p] ?? p; g.fillRect(0, 0, W, H); };
const WORDS = [[29, 'OPEN.', 'sky', 'sun'], [47, 'SKIM.', 'rose', 'mint'], [65, 'KEEP.', 'mint', 'lilac'], [83, 'ANOTHER.', 'sun', 'sky']];
// [first frame, picture, paper behind, paper in the window, middle, width, turn]
const FLASH = [ // in an order in which light and dark take turns as seldom as possible
  [35, 'moon', 'sky', 'sun', [.48, .5], 1, -1], [37, 'telescope', 'rose', 'sky', [.48, .5], 1.02, -1], [39, 'slippers', 'mint', 'rose', [.5, .51], 1.04, 3],
  [41, 'chair', 'sun', 'sky', [.52, .5], 1, 3], [43, 'guitar', 'mint', 'coral', [.53, .5], .98, -2], [45, 'rocker', 'sky', 'coral', [.5, .48], 1, -2],
  [53, 'mushrooms', 'sky', 'rose', [.5, .52], 1, 1], [55, 'tub', 'sun', 'mint', [.52, .52], 1.03, 1], [57, 'bread', 'rose', 'lilac', [.49, .5], 1, -1],
  [59, 'ship', 'coral', 'sky', [.5, .5], 1.02, 2], [61, 'lobster', 'mint', 'lilac', [.48, .49], 1.03, -2], [63, 'dog', 'lilac', 'mint', [.52, .51], .98, 2],
  [71, 'umbrella', 'rose', 'sun', [.47, .52], 1.02, 2], [73, 'watch', 'lilac', 'sun', [.47, .5], 1, -3], [75, 'octopus', 'coral', 'mint', [.5, .47], 1.05, 3],
  [77, 'sofa', 'coral', 'sun', [.5, .48], 1.04, -3], [79, 'cat', 'sun', 'rose', [.5, .5], 1.0, -3], [81, 'shoes', 'lilac', 'sky', [.51, .52], 1.02, 2],
];
const PILE = [['ship', 'mint'], ['cat', 'sun'], ['sofa', 'rose'], ['moon', 'lilac'], ['guitar', 'sky'], ['shoes', 'sun'], ['lobster', 'mint'], ['chair', 'rose'], ['octopus', 'sky']];
const KEYS = [123, 125, 127, 128, 130, 132, 133, 135, 137, 138, 140, 142, 143, 145, 147, 148, 150, 152, 153, 155, 157, 158, 160, 162, 163, 165, 167, 169, 170, 172, 173, 175];
// the hunt: which tab the pointer tries, and what is behind it
const HUNT = [[177, 3, 'tub', 'sun'], [182, 17, 'mushrooms', 'mint'], [183, 9, 'dog', 'rose'], [186, 21, 'sofa', 'sky'], [188, 5, 'watch', 'lilac'], [189, 14, 'ship', 'sun'], [192, 24, 'moon', 'mint'], [195, 11, 'ship', 'rose'], [198, 1, 'bread', 'sky'], [202, 19, 'ship', 'sun'], [205, 7, 'ship', 'mint']];
const DENSE = [207, 211, 213, 215, 219, 220, 222, 224, 225, 228, 229];
const DAYS = [[231, 2, 'JAN', 'bread', 'mint'], [239, 9, 'JAN', 'chair', 'sun'], [246, 16, 'JAN', 'guitar', 'rose'], [253, 6, 'FEB', 'telescope', 'sky'], [260, 6, 'MAR', 'cat', 'lilac'], [267, 3, 'APR', 'shoes', 'mint'], [275, 5, 'JUN', 'umbrella', 'coral'], [282, 4, 'SEP', 'octopus', 'sun'], [289, 4, 'DEC', 'sofa', 'sky'], [296, 25, 'DEC', 'bread', 'rose']];
const HITS = [319, 324, 328, 330, 335, 337, 340, 342, 343, 346, 348, 349, 350, 354, 355, 358, 360, 361];
const FOUND = [[468, 'bread', 'sun', 'sourdough, day one', ['Day four smells odd.', 'That’s normal.']], [504, 'chair', 'sky', 'does this chair fit', ['12 cm too wide.', 'Sorry.']], [540, 'cat', 'rose', 'is my cat mad at me', ['No.', 'That’s just its face.']]];

const caption = (lines, a, y = H - 144, x = W / 2) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = font(86); const w = Math.max(...lines.map(l => g.measureText(l).width)) + 84, h = lines.length * 90 + 44; box(x - w / 2, y - h / 2, w, h, 30, PAGE, 7); lines.forEach((l, i) => type(l, x, y - h / 2 + 100 + i * 90, 86)); g.restore(); };

function first(n) {                                                             // the window everything starts with, and comes back to
  const z = lerp(1.09, 1, out(ramp(n, 8, 28))); fill('sun'); put('bread', W / 2, H / 2, ...SHOT, 'mint', { z, sy: [.01, .02, .05, .13, .3, .54, .78, .97][n - 5] ?? (n < 5 ? 0 : 1) });
  const p = out(ramp(n, 0, 4)); pointer(lerp(W * .8, W / 2, p), lerp(H * .84, H / 2, p) + ramp(n, 8, 24) * H * .24, 1.25, n === 4 || n === 5 ? 1 : 0);
}
function word([at, text, back, own], n) {
  fill(back); const e = 1 - ramp(n, at, at + 5), s = 1 + .055 * e * e, x = WIDE ? 330 : 70, y = H / 2 - 235, h = 420; g.save(); g.translate(W / 2, H / 2); g.scale(s, s); g.translate(-W / 2, -H / 2);
  g.fillStyle = PAPER[own]; g.fillRect(-60, y + h, W + 120, H); g.fillStyle = INK; g.fillRect(-60, y + h - 6, W + 120, 12); tab(x, y, W - 2 * x, h + 7, 90, PAPER[own], 12); g.fillStyle = PAPER[own]; g.fillRect(x - 74, y + h + 6, W - 2 * x + 148, 40); g.fillStyle = INK; g.fillRect(-60, y + h - 6, x + 60 - 70, 12); g.fillRect(W - x + 70, y + h - 6, x, 12);
  const size = text.length > 6 ? WIDE ? 224 : 168 : WIDE ? 300 : 252; cross(W - x - 92, y + 92, 25, 14);
  if (n === at + 1) type(text, W / 2 - 20 - 14, y + 300, size, { fill: RED, weight: 900 });
  type(text, W / 2 - 20, y + 300, size, { weight: 900 }); g.restore();
}
function pile(n) {
  fill('coral'); PILE.forEach(([name, paper], i) => { const at = 89 + 2 * i; if (n < at) return; put(name, ...(WIDE ? [390 + i * 143, 300 + i * 60, 660, 520] : [330 + i * 53, 330 + i * 84, 600, 560]), paper, { z: n === at ? 1.05 : 1, r: n === at ? 2 : 0 }); });
}
/** The strip: ever more tabs share one row. */
function strip(n) {
  fill('coral'); const k = n - 107, many = Math.round((WIDE ? 7 : 4) * 1.19 ** k), y = WIDE ? 90 : 170, w = (W + 40) / many, i = k / 3 | 0;
  const paper = ['sun', 'mint', 'rose', 'sky', 'lilac', 'sun'][i]; for (let j = 0; j < many; j++) if (j !== many - 1) tab(j * w + 4, y + 22, w - 8, 150, Math.min(26, w * .3), Object.values(PAPER)[j * 5 % 6], Math.min(6, w * .12));
  g.drawImage(print(['telescope', 'lobster', 'cat', 'ship', 'moon', 'bread'][i], W, H - y - 160, paper), 0, y + 160); g.fillStyle = INK; g.fillRect(0, y + 160, W, 8);
  for (let j = 0; j < many; j++) if (w > 24) { g.fillStyle = RED; g.beginPath(); g.arc(j * w + w * (w > 120 ? .2 : .5), y + 98, Math.min(17, w * .3), 0, 7); g.fill(); if (w > 150) type(['bread', 'cat', 'chair', 'moon', 'shoes', 'sofa', 'dog', 'tub', 'ship', 'watch', 'guitar', 'lobster', 'bread', 'cat'][j], j * w + w * .32, y + 112, 44, { align: 'left', weight: 700, max: w * .6 }); }
  caption(['they add up.'], ramp(n, 109, 112), H - 160);
}
const COUNT = i => i > 30 ? 212 : Math.round(9 + 203 * (i / 31) ** 1.7);
/** The wall: the same windows, seen from further and further away. */
function wall(n) {
  const i = KEYS.findLastIndex(k => k <= n), cw = 520 * .943 ** i, ch = cw * 1.02; fill(['coral', 'mint', 'sky', 'rose'][i >> 3]);
  const nx = Math.ceil(W / cw / 2 + .5), ny = Math.ceil(H / ch / 2 + .5), ps = Object.keys(PAPER);
  for (let y = -ny; y <= ny; y++) for (let x = -nx; x <= nx; x++) { const q = ((x * 7 + y * 5) % 18 + 18) % 18, c = ((x * 2 + y * 3 + (q >> 2)) % 6 + 6) % 6; const a = windowOf(NAMES[q], cw * .9, ch * .9, ps[c], cw < 210 ? '' : undefined); g.drawImage(a, W / 2 + x * cw - a.width / 2, H / 2 + y * ch - a.height / 2); }
  if (n < 132) caption(['they add up.'], 1, H - 160); else { box(W / 2 - 330, H / 2 - 190, 660, 380, 60, PAGE, 11); type(String(COUNT(i > 29 ? 31 : i - i % 3)), W / 2, H / 2 + 62, 290, { weight: 900 }); type('tabs open', W / 2, H / 2 + 146, 72, { weight: 700 }); }
}
function hunt(n) {
  const i = HUNT.findLastIndex(h => h[0] <= n), [at, j, name, paper] = HUNT[i], many = WIDE ? 46 : 26, w = W / many, z = 1 + (n - 177) * .0012, y = WIDE ? 80 : 150; fill('lilac'); g.save(); g.translate(W / 2, y); g.scale(z, z); g.translate(-W / 2, -y);
  const on = WIDE ? j * 1.7 + .5 | 0 : j; for (let k = 0; k < many; k++) { tab(k * w + 3, y - (k === on ? 26 : 0), w - 6, 150 + (k === on ? 26 : 0), 10, Object.values(PAPER)[k * 5 % 6], 5); g.fillStyle = k === on ? RED : INK; g.beginPath(); g.arc(k * w + w / 2, y + 62, 10, 0, 7); g.fill(); }
  g.fillStyle = INK; g.fillRect(-40, y + 147, W + 80, 9); const px = (j * (WIDE ? 1.7 : 1) + .5 | 0) * w + w / 2, x = W / 2;
  put(name, x, y + (WIDE ? 500 : 580), WIDE ? 1000 : 720, WIDE ? 660 : 760, paper, { z: n === at ? 1.03 : 1, title: name === 'ship' ? `flights to lisbon (${[2, 3, 4, 5][HUNT.slice(0, i + 1).filter(h => h[2] === 'ship').length - 1]})` : undefined }); g.restore(); pointer(px - 4, y + 78, 1.15, n === at ? 1 : 0);
  caption(['until you can’t find', 'the first one.'], ramp(n, 181, 185), H - 154);
}
function dense(n) {                                                             // every window opened so far stays, and more fall on top
  const i = DENSE.findLastIndex(k => k <= n), ps = Object.keys(PAPER); fill('lilac');
  for (let j = 0; j <= i; j++) { const R = rnd(41 + j), s = 500 - j * 17, MANY = WIDE ? 8 : 6; for (let k = 0; k < MANY; k++) { const q = (k + (j % 2) * .5) / MANY * 6.2832 + j, d = k % 2 ? .27 : .47; put(NAMES[(k * 5 + j * 7) % 18], W * (.5 + Math.cos(q) * d) , H * (.47 + Math.sin(q) * d), s, s, ps[(k + j) % 6], { r: (R() - .5) * 40 }); } }
  caption(['until you can’t find', 'the first one.'], 1, H - 154);
}
/** Saturdays: a calendar that somebody keeps tearing. */
function sheet(d) {
  const w = 760, h = 800, x = -w / 2, y = -h / 2; box(x + 14, y + 16, w, h, 34, INK); box(x, y, w, h, 34, PAPER[d[4]], 11); g.save(); g.beginPath(); g.roundRect(x, y, w, h, 34); g.clip(); g.fillStyle = RED; g.fillRect(x, y, w, 150); g.fillStyle = INK; g.fillRect(x, y + 150, w, 10); g.restore();
  type('SATURDAY', 0, y + 108, 96, { fill: PAGE, weight: 900 }); type(String(d[1]), -170, y + 420, 270, { weight: 900 }); type(d[2], -170, y + 540, 110, { weight: 800 });
  put(d[3], 180, y + 370, 320, 330, d[4] === 'sun' ? 'sky' : 'sun', { r: 5, title: '' }); type('read tabs', 60, y + 710, 92, { weight: 700 }); g.lineWidth = 9; g.strokeStyle = INK; g.strokeRect(x + 110, y + 640, 72, 72); box(x, y, w, h, 34, null, 11);
}
function days(n) {
  const i = DAYS.findLastIndex(d => d[0] <= n), at = DAYS[i][0], z = Math.exp((n - 231) * .0036); fill(n >= 279 && n < 292 ? 'coral' : 'lilac');
  g.save(); g.translate(WIDE ? 1330 : W / 2, WIDE ? H / 2 : 800); g.scale(WIDE ? z * .9 : z, WIDE ? z * .9 : z); sheet(DAYS[i]); const p = (n - at) / 3;
  if (i && p < 1) { g.save(); g.translate((i % 2 ? 1 : -1) * p * 900, -260 * p + 900 * p * p); g.rotate((i % 2 ? 1 : -1) * p * .7); sheet(DAYS[i - 1]); g.restore(); } g.restore();
  caption(['you’ll read them', 'this weekend.'], ramp(n, 240, 245), WIDE ? H / 2 : 196, WIDE ? 470 : W / 2);
}
/** One button, pressed eighteen times. Each time it promises a little more. */
function button(n) {
  const k = HITS.filter(h => h <= n).length, hit = HITS.includes(n), p = ramp(n, 319, 362), R = rnd(n), jx = 0, jy = 0, size = WIDE ? 136 : 124, lh = WIDE ? 158 : 138, x = WIDE ? 75 : 56, y = WIDE ? 130 : 150, DOWN = WIDE ? 270 : 330, across = WIDE ? 5 : 3, step = WIDE ? 344 : 308;
  const rows = Math.ceil((k + 2) / across), all = ['read', ...Array(k + 1).fill('later')], w = Math.min(across, k + 2) * step + 40, h = rows * lh + 84; fill(['sky', 'sky', 'mint', 'mint', 'sun', 'sun', 'rose', 'rose', 'lilac', 'lilac'][k >> 1]);
  g.save(); g.translate(jx, jy + (n < 319 ? DOWN : lerp(DOWN, 0, out(ramp(n, 319, 328))))); const dn = 0; box(x + 16, y + 18, w, h, 60, INK); box(x + dn, y + dn, w, h, 60, PAPER.coral, 11);
  all.forEach((t, i) => type(t, x + dn + 40 + i % across * step, y + dn + 40 + lh * ((i / across | 0) + .78), size, { weight: 900, align: 'left', max: step - 18 }));
  const i = all.length - 1; pointer(x + 40 + i % across * step + 225 + (R() - .5) * 30 * p, y + 40 + lh * ((i / across | 0) + .8), 1.6, hit ? 1 : 0); g.restore();
}
/** The mark: a red full stop. */
const dot = (x, y, r) => { g.fillStyle = RED; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
function quiet(n) {
  fill(PAGE); if (n < 432) { g.save(); g.globalAlpha = ramp(n, 373, 381); type('you were never', W / 2, H / 2 - 85, 120); type('going to read them.', W / 2, H / 2 + 37, 120, { max: 960 }); g.globalAlpha = ramp(n, 409, 417); type('that’s okay.', W / 2, H / 2 + 175, 100, { fill: '#c23a1c', weight: 700 }); g.restore(); return; }
  if (n < 443) { const q = [.94, .7, .42, .18, .05][n - 438] ?? 1; put('bread', W / 2, H / 2, ...SHOT, 'mint', { z: lerp(1, .5, 1 - q), sy: q }); if (n < 438) { const p = out(ramp(n, 431, 436)); pointer(lerp(CLOSE[0] + 180, CLOSE[0] - 3, p), lerp(CLOSE[1] + 460, CLOSE[1] - 2, p), 1.25, n > 436 ? 1 : 0); } return; }
  dot(W / 2, H / 2, [60, 40, 26][n - 443] ?? 30);
}
function found(n) {
  fill(PAGE); const m = out(ramp(n, 446, 454)), away = ramp(n, 621, 629), k = away * away; g.save(); if (away) { g.translate(W / 2 * k, H / 2 * k); g.scale(1 - k * .985, 1 - k * .985); }
  dot(lerp(W / 2, 100, m), lerp(H / 2, 132, m), 30); if (n >= 451) { g.globalAlpha = ramp(n, 451, 455); type('212 tabs, read and closed.', 156, 158, 76, { align: 'left', max: 860 }); g.globalAlpha = 1; }
  FOUND.forEach(([at, name, paper, ask, say], i) => {
    if (n < at) return; const p = out(ramp(n, at, at + 7)), [x, y, w, h] = WIDE ? [70 + i * 602, 226, 568, 690] : [62, 236 + i * 322, 948, 294], [pw, ph] = WIDE ? [w - 44, 390] : [250, 250];
    g.save(); g.translate(x, y + (1 - p) * 160); g.globalAlpha = ramp(n, at, at + 3); box(12, 12, w, h, 34, INK); box(0, 0, w, h, 34, PAPER[paper], 8);
    g.save(); g.beginPath(); g.roundRect(22, 22, pw, ph, 20); g.clip(); g.drawImage(print(name, pw, ph, paper === 'sun' ? 'mint' : 'sun'), 22, 22); g.restore(); box(22, 22, pw, ph, 20, null, 6);
    const [tx, ty, size] = WIDE ? [28, 480, 60] : [306, 80, 70]; type(ask, tx, ty, WIDE ? 44 : 48, { align: 'left', weight: 600 }); say.forEach((l, j) => type(l, tx, ty + 80 + j * 74, size, { align: 'left', max: WIDE ? 512 : 620 })); g.restore();
  });
  if (n >= 576) { g.save(); g.globalAlpha = ramp(n, 576, 580); type('The other 209? Nothing you’d miss.', W / 2, H - 60, 64, { weight: 700, max: 960 }); g.restore(); } g.restore();
}
function ending(n) {
  const BIG = WIDE ? 230 : 180, line = WIDE ? 330 : 560;
  fill(PAGE); g.font = font(BIG, 900); const w = g.measureText('Eventually').width, x = W / 2 - w / 2 - 26, p = out(ramp(n, 630, 640)); g.save(); g.beginPath(); g.rect(0, 0, W * p + 40, H); g.clip(); type('Eventually', x, line, BIG, { align: 'left', weight: 900 }); g.restore();
  dot(lerp(W / 2, x + w + 38, p), lerp(H / 2, line - BIG * .117, p), BIG * .128); g.save(); g.globalAlpha = ramp(n, 645, 651); WIDE ? type('Reads your tabs, so you can close them.', W / 2, 480, 88, { weight: 700 }) : [['Reads your tabs,', 700], ['so you can close them.', 800]].forEach(([l, y]) => type(l, W / 2, y, 88, { weight: 700 })); g.restore();
  const up = out(ramp(n, 656, 666)); if (up > 0) g.drawImage(print('face', 800, 640, 'page'), W / 2 - 400, H - 500 * up);
}
function frame(n) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; ink = n > 28 && n < 231 ? n < 107 ? '#745fe8' : n < 123 ? '#8f7ff4' : '#8270f0' : INK;
  if (n < 29) return first(n);
  if (n < 89) { const w = WORDS.find(w => n >= w[0] && n < w[0] + 6); if (w) return word(w, n); const [at, name, back, own, [x, y], z, r] = FLASH.findLast(f => f[0] <= n); fill(back); return put(name, x * W, y * H, (WIDE ? 1210 : 950) * z, (WIDE ? 890 : 1080) * z, own, { r, z: n > at ? 1.015 : 1 }); }
  if (n < 107) return pile(n); if (n < 123) return strip(n); if (n < 177) return wall(n); if (n < 207) return hunt(n); if (n < 230) return dense(n);
  if (n === 230) return fill('lilac'); if (n < 303) return days(n); if (n < 363) return button(n); if (n < 446) return quiet(n); if (n < 630) return found(n); ending(n);
}
const ready = Promise.all([...NAMES.map(async n => { const i = new Image(); i.src = `assets/pictures/${n}.webp`; await i.decode(); P[n] = i; }), document.fonts.load('800 100px Gab', 'A')]);
stage.draw(async t => { await ready; frame(Math.min(LAST, Math.round(t * 30))); });

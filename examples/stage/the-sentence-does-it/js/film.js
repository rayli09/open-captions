// ---------------------------------------------------------------- when things happen, in seconds

const T = {
  drag: 1.5, drop: 3.1, oven: 3.25, day: 5.75,                       // the oven's time is pulled earlier
  second: 6.7, pick: 8.35, turn: 10.0,                    // loaf becomes bun; the sign
  third: 13.0, ask: 14.9, sent: 15.1, types: 16.0, back: 17.2,
  list: 20.0, last: 21.3, out: 23.2, dark: 24.5,          // everything is one page; lights out
  when: 25.2, opens: 26.3, say: 27.6,
};

// ---------------------------------------------------------------- small helpers

const TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide), W = pick(1920, 1080), H = pick(1080, 1920);
for (const id of ["room", "hand"]) Object.assign(document.getElementById(id), { width: W, height: H });
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const settle = (x) => x <= 0 ? 0 : 1 - Math.exp(-7 * x) * (1 + 7 * x);
const spring = (x, wild = 9, calm = 6) => x <= 0 ? 0 : 1 - Math.exp(-calm * x) * Math.cos(wild * x);
const press = (t, at) => at === undefined ? 0 : soft(ramp(t, at - .09, at)) * (1 - settle((t - at - .05) * 5));


// ---------------------------------------------------------------- the canvases the light falls on

const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d"); };
const ink = sheet(W, H), emit = sheet(W, H), low = sheet(W / 2, H / 2), high = sheet(W / 4, H / 4), shade = sheet(W / 2, H / 2), glow = sheet(W / 8, H / 8);
// The same drawing is done four times: what colour a thing has, what light it gives off, and
// the shadow of flat things and of those that stand further from the wall.
let g = ink, mode = "ink", sun = [10, 14];
const css = (c, a = 1) => `rgba(${c.map(Math.round).join()},${a})`;
const paint = (c, own = 0, a = 1) => mode === "ink" ? css(c, a) : mode === "emit" ? css(c.map((v) => v * own), a) : css([0, 0, 0], a);
function lifted(height, tall, draw) {
  if (mode === "low" && tall || mode === "high" && !tall) return;
  g.save(); if (mode === "low" || mode === "high") g.translate(sun[0] * height, sun[1] * height); draw(); g.restore();
}
function box(x, y, w, h, r, fill) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); }

// ---------------------------------------------------------------- setting a sentence

const face = (size) => `${size}px Young`, ruler = sheet(8, 8);
const wide = (text, size) => { ruler.font = face(200); ruler.letterSpacing = "-3px"; return ruler.measureText(text).width / 200 * size; };
// The rules are in `words.js`: [so] is a button that says when, {so} one that says what. A comma or full stop behind a button stands by itself.
const NAMES = ["oven", "sign", "ask", "lock"], WORD = FILM.word;
const LINES = Object.fromEntries(NAMES.map((name, i) => [name, FILM.rules[i].lines.map((line) => [...line.matchAll(/\[([^\]]+)\]|\{([^}]+)\}|[^\s[{]+/g)].map(([all, when, what]) => when ? [when, "if"] : what ? [what, "do"] : all))]));
const PAD = .27;
// `room`: a line that is longer goes on in the next one.
function set(name, x, y, size, lead, room = 0) {
  const out = []; let at = x, row = y;
  LINES[name].forEach((line, i) => {
    if (i && lead) { at = x; row += lead; }
    line.forEach((word, j) => {
      const button = Array.isArray(word), text = button ? word[0] : word, tight = /^[,.]$/.test(text);
      if (!tight && (j || i && !lead)) at += size * .27;
      const w = wide(text, size) + (button ? size * PAD * 2 : 0);
      if (room && j && !tight && at + w + (/^[,.]$/.test([].concat(line[j + 1] ?? "")[0]) ? size * .25 : 0) > x + room) { at = x; row += lead; }
      out.push({ id: button ? `${name}.${word[1]}` : "", text, first: !i && !j, kind: button ? word[1] : "", x: at + (tight ? size * .03 : 0), y: row, size, w });
      at += w;
    });
  });
  return out;
}
const X = pick(130, 80), TOP = pick(420, 470), ROOM = pick(0, 930); let SIZE = 136, LEAD = 206, SMALL = pick(50, 60);
const large_ = (name) => set(name, X, TOP, SIZE, LEAD, ROOM), small_ = (name, i) => set(name, PAGE.x + pick(78, 60), ROW(i), SMALL, pick(0, 1.5 * SMALL)); // as it stands on the wall, and on the page

// One word or button. `up` is how far it has come out of the wall, 0 to 1; `lit` its own light.
function word(k, { up = () => 1, lit = 0, down = 0, own = 0, label, shift = 0, roll } = {}) {
  const { x, y, size, w, text, kind } = k, s = size / 142;
  if (kind) {
    const p = up(0); if (p <= 0) return;
    const h = size * 1.18, top = y - size * .925, deep = 11 * s, sink = down * deep * .85, colour = kind === "if" ? BUTTER : TOMATO, r = size * .29;
    const cx = x + w / 2, cy = top + h / 2, z = mix(.82, 1, p), a = clamp(p * 1.6);
    const glowing = Math.max(own, lit * .8);
    lifted(1.15 * s * p * (1 - down * .6), false, () => {
      g.globalAlpha *= a; g.translate(cx + shift, cy); g.scale(z, z); g.translate(-cx, -cy);
      box(x, top + deep, w, h, r, paint(colour.map((v) => v * .56), glowing));             // its side
      g.translate(0, sink);
      let fill = paint(colour, glowing);
      if (mode === "ink" || mode === "emit") { const f = g.createLinearGradient(0, top, 0, top + h); f.addColorStop(0, paint(colour.map((v) => mix(v, 255, .2)), glowing)); f.addColorStop(.35, paint(colour, glowing)); f.addColorStop(1, paint(colour.map((v) => v * .9), glowing)); fill = f; }
      box(x, top, w, h, r, fill);
      if (mode === "ink" || mode === "emit") {                                                            // the glaze
        g.save(); g.beginPath(); g.roundRect(x, top, w, h, r); g.clip();
        g.lineWidth = 5 * s; g.strokeStyle = paint([255, 250, 235], glowing, .5); g.beginPath(); g.roundRect(x + 1.5 * s, top + 2.5 * s, w - 3 * s, h + 30 * s, r); g.stroke();
        g.fillStyle = paint(kind === "if" ? INK : CREAM, Math.max(own, lit * (kind === "if" ? .3 : 1.1)));
        g.font = face(size); g.letterSpacing = `${-size * .015}px`;
        const show = label ?? text, dx = x + (w - wide(show, size)) / 2;
        if (roll) { const [from, to, q] = roll; g.fillText(from, x + (w - wide(from, size)) / 2, y - q * h); g.fillText(to, x + (w - wide(to, size)) / 2, y + (1 - q) * h); }
        else g.fillText(show, dx, y);
        g.restore();
      }
    });
    return;
  }
  [...text].forEach((c, i) => {
    const p = up(i); if (p <= 0) return;
    const left = x + wide(text.slice(0, i + 1), size) - wide(c, size), mid = left + wide(c, size) / 2, z = mix(.8, 1, p);
    lifted(.42 * s * p, false, () => {
      g.globalAlpha *= clamp(p * 1.7); g.translate(mid, y - size * .3); g.scale(z, z); g.translate(-mid, -(y - size * .3));
      g.font = face(size); g.letterSpacing = "0px";
      const on = typeof lit === "function" ? lit(i) : lit;
      if (mode === "ink") { g.fillStyle = css(INK.map((v, n) => v * .5)); g.fillText(c, left, y + 3 * s); }
      g.fillStyle = mode === "emit" ? css(LAMP.map((v, n) => v * on + INK[n] * own)) : paint(INK); g.fillText(c, left, y);
    });
  });
}

// A sentence comes out of the wall word by word, and goes back into it.
const arrive = (t, at, n) => (i) => { const x = t - at - n * .07 - i * .014; return x <= 0 ? 0 : spring(x * 1.5, 7, 6.5); };
const leave = (t, at, n) => (i) => 1 - soft((t - at - n * .025 - i * .006) / .2);
function sentence(t, name, from, to, extra = {}) {
  if (t < from - .01 || t > to + .75) return;
  large_(name).forEach((k, n) => {
    if (k.first) return;
    const come = from < 0 ? () => 1 : arrive(t, from + .16, n), go = leave(t, to, n);
    word(k, { up: (i) => come(i) * go(i), ...extra.all, ...extra[k.id] });
  });
}

// ---------------------------------------------------------------- the sign, the messages, the page

const NAIL = pick([1510, 566], [540, 1090]);
function sign(t) {
  const come = settle((t - T.second - .5) * 2.4), go = soft((t - T.third) / .35), up = come * (1 - go); if (up <= .001) return;
  const since = t - T.turn - .12, turn = since < 0 ? 0 : Math.PI * (1 - Math.exp(-3.6 * since) * Math.cos(5.2 * since));
  const sway = (since > 0 ? .055 * Math.exp(-1.5 * since) * Math.sin(6.4 * since) : 0) + .05 * Math.exp(-2.4 * Math.max(0, t - T.second - .5)) * Math.sin(6.4 * (t - T.second - .5));
  const c = Math.cos(turn), back = c < 0, w = 500, h = 214, drop = 96;
  lifted(2.1, true, () => {
    g.globalAlpha *= clamp(up * 2); g.translate(NAIL[0], NAIL[1] - (1 - up) * 26); g.rotate(sway); g.scale(pick(1, 1.6), pick(1, 1.6));
    const edge = (u, v) => { const z = u * Math.sin(turn), k = 1 / (1 + z / 1900); return [u * c * k, drop + h / 2 + (v - h / 2) * k]; };
    g.lineWidth = 5; g.strokeStyle = paint([70, 44, 34]); for (const u of [-w * .4, w * .4]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(...edge(u, 8)); g.stroke(); }
    // In upright strips, so that the near side is taller than the far one.
    const N = 40, art = mode === "ink" ? (back ? SIGNS.gone : SIGNS.open) : null;
    for (let i = 0; i < N; i++) {
      const u0 = -w / 2 + w * i / N, u1 = u0 + w / N, [a, top] = edge(u0, 0), [b, down] = edge(u1, h), x = Math.min(a, b), wd = Math.abs(b - a) + .7;
      if (mode === "ink") { const n = back ? N - 1 - i : i; g.drawImage(art, n * art.width / N, 0, art.width / N, art.height, x, top, wd, down - top); }
      else { g.fillStyle = mode === "emit" ? "#000" : "#000"; g.fillRect(x, top, wd, down - top); }
    }
    if (mode === "ink") { g.globalAlpha *= .3 * Math.abs(Math.sin(turn)); g.fillStyle = back ? "#000" : "#fff"; g.fillRect(Math.min(edge(-w / 2, 0)[0], edge(w / 2, 0)[0]), drop, Math.abs(w * c), h); }
  });
  lifted(.3, false, () => { g.globalAlpha *= clamp(up * 2); g.beginPath(); g.arc(NAIL[0], NAIL[1], 10, 0, 7); g.fillStyle = paint([150, 104, 48]); g.fill(); g.beginPath(); g.arc(NAIL[0] - 3, NAIL[1] - 3, 3.5, 0, 7); g.fillStyle = paint([250, 220, 160]); if (mode === "ink") g.fill(); });
}
const SIGNS = {};
function letterSign(ground, letter, big, small) {
  const c = sheet(1000, 428); c.fillStyle = css(ground); c.beginPath(); c.roundRect(0, 0, 1000, 428, 46); c.fill();
  const f = c.createLinearGradient(0, 0, 0, 428); f.addColorStop(0, "rgba(255,255,255,.22)"); f.addColorStop(.3, "rgba(255,255,255,0)"); f.addColorStop(1, "rgba(0,0,0,.12)"); c.fillStyle = f; c.fill();
  c.strokeStyle = css(letter); c.lineWidth = 7; c.beginPath(); c.roundRect(24, 24, 952, 380, 28); c.stroke();
  c.fillStyle = css(letter); c.textAlign = "center"; c.letterSpacing = "-3px"; c.font = "190px Young"; c.fillText(big, 500, 236); c.font = "66px Young"; c.letterSpacing = "0px"; c.fillText(small, 500, 336);
  return c.canvas;
}

const lines = (text, size, room) => text.split(" ").reduce((l, w) => { const n = `${l.at(-1)} ${w}`.trim(); if (l.at(-1) && wide(n, size) > room) l.push(w); else l[l.length - 1] = n; return l; }, [""]);
function bubble(t, at, x, y, text, mine, dots) {
  const end = soft((t - T.list) / .35), p = spring((t - at) * 1.5, 7, 6.5) * (1 - end); if (t < at || p <= 0) return;
  const size = TALL ? 58 : Math.min(58, 58 * (mine ? 1450 : 940) / wide(text, 58)), rows = lines(text, size, pick(9999, 700)), full = Math.max(...rows.map((r) => wide(r, size))) + 84, w = dots ? mix(150, full, settle((t - dots) * 4.5)) : full, h = 112 + 72 * (rows.length - 1), left = mine ? x - w : x;
  lifted(1.5, true, () => {
    const ox = mine ? x : x, oy = y + h; g.globalAlpha *= clamp(p * 1.8); g.translate(ox, oy); g.scale(mix(.7, 1, p), mix(.7, 1, p)); g.translate(-ox, -oy);
    const c = mine ? TOMATO : CREAM; g.beginPath(); g.roundRect(left, y, w, h, mine ? [46, 46, 12, 46] : [46, 46, 46, 12]); g.fillStyle = paint(c, .16); g.fill();
    if (mode !== "ink" && mode !== "emit") return;
    if (dots && t < dots + .12) for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(left + 49 + i * 26, y + h / 2 - 7 * Math.max(0, Math.sin((t - at) * 8 - i * .9)), 8, 0, 7); g.fillStyle = paint(INK, .1, .6 * (1 - ramp(t, dots, dots + .12))); g.fill(); }
    const show = dots ? ramp(t, dots + .1, dots + .3) : 1; g.save(); g.beginPath(); g.rect(left, y, w, h); g.clip();
    g.font = face(size); g.letterSpacing = `${-size * .015}px`; g.fillStyle = paint(mine ? CREAM : INK, .16, show); rows.forEach((r, i) => g.fillText(r, left + 42, y + 76 + i * 72)); g.restore();
  });
}

const ROWS = NAMES.map((name, i) => [name, FILM.rules[i].ran]);
const PAGE = pick({ x: 200, y: 112, w: 1520, h: 840 }, { x: 60, y: 270, w: 960, h: 1330 }), ROW = (i) => PAGE.y + pick(304, 330) + i * pick(142, 254), EDGE = pick(78, 60);
const dies = (i) => T.out + .3 + i * .22;               // the lamps go off one row after another
const lamp = (t, at) => t < at ? 1 : t < at + .05 ? .25 : t < at + .09 ? .7 : Math.exp(-(t - at - .09) * 16) * .5;
// With `stays`, the page goes dark and the rules go on shining: the work goes on by itself.
const STAYS = Boolean(FILM.stays), NIGHT = [46, 30, 30], closed = (t) => STAYS ? soft((t - T.out - .1) / .25) : 0;
function page(t) {
  const p = settle((t - T.list) * 1.9); if (t < T.list || t > T.when) return;
  const y = (1 - p) * H, all = STAYS ? 1 : lamp(t, dies(4)), shut = closed(t), card = CREAM.map((v, n) => mix(v, NIGHT[n], shut)), type = INK.map((v, n) => mix(v, CREAM[n], shut));
  lifted(2.2, true, () => {
    g.translate(0, y); const { x, y: top, w, h } = PAGE;
    box(x, top, w, h, 34, paint(mode === "ink" ? card.map((v) => v * .72) : card, .8 * all));
    if (mode !== "ink" && mode !== "emit") return;
    g.fillStyle = paint(type, .8 * all); const head = shut > .5 ? FILM.stays.title : FILM.page.title; g.font = face(Math.min(54, 54 * pick(1000, 620) / wide(head, 54))); g.letterSpacing = "-1px"; g.fillText(head, x + EDGE, top + 122);
    g.font = "500 32px Small"; g.letterSpacing = "0px"; g.textAlign = "right"; g.fillStyle = paint(type, .8 * all, .62); g.fillText(FILM.page.day, x + w - EDGE, top + 118); g.textAlign = "left";
    ROWS.forEach(([, ran], i) => {
      const own = STAYS ? 1 : lamp(t, dies(i)), line = ROW(i), beat = STAYS ? 6 * Math.exp(-(((t - dies(i) - .06) / .09) ** 2)) : 0;
      g.fillStyle = paint(type, .8 * all, .13); g.fillRect(x + EDGE, line - 92, w - EDGE * 2, 2);
      const show = settle((t - T.list - .75 - i * .1) * 3), done = i < 3 ? 1 : ramp(t, T.out, T.out + .08);
      g.textAlign = "right"; g.fillStyle = paint(type, .8 * all, .62 * show); g.fillText(i === 3 && t < T.out ? FILM.rules[3].before : i < 3 && shut > .5 ? FILM.stays.ran : ran, x + w - EDGE - 46, line - 6); g.textAlign = "left";
      g.beginPath(); g.arc(x + w - EDGE - 12, line - 15, 9 + beat, 0, 7); g.fillStyle = paint(done ? [70, 142, 84] : [190, 176, 156], own * .9, show); g.fill();
    });
  });
  // The sentences: the one just seen flies to its line, the others are there already.
  ROWS.forEach(([name], i) => {
    const small = small_(name, i), large = large_(name), early = arrive(t, T.list + .62 + i * .12, 0), own = .8 * (STAYS ? 1 : lamp(t, dies(i))), lit = closed(t) * .9;
    small.forEach((k, n) => {
      let up = () => 1, dy = 0;
      if (name === "ask") { const q = soft((t - T.list - n * .018) / .85), b = large[n]; const second = b.y > TOP, lead = second ? soft((t - T.list - n * .018) / .6) : q, late = second ? soft((t - T.list - .22 - n * .018) / .75) : q; k.x = mix(b.x, k.x, lead); k.y = mix(b.y, k.y, late) + (second ? 95 * Math.sin(Math.PI * late) : 0); for (const v of ["size", "w"]) k[v] = mix(b[v], k[v], lead); dy = 0; }
      else if (name !== "lock") { up = early; dy = 0; } else up = arrive(t, T.last, n);
      const down = k.id === "lock.do" ? press(t, T.out) : 0;
      word({ ...k, y: k.y + dy }, { up, own: name === "ask" ? own * soft((t - T.list) / .7) : own, lit, down });
    });
  });
}

// ---------------------------------------------------------------- the name

// If the word opens into the name (When, Whereupon), it does. Otherwise the word goes out and the name comes on.
const HEAD = [...WORD].findLastIndex((_, i) => i && !FILM.logo && FILM.name.startsWith(WORD.slice(0, i)) && FILM.name.endsWith(WORD.slice(i)) && FILM.name.length > WORD.length), OPENS = HEAD > 0;
let BIG = 262;
// A logo hangs on the wall like the letters do, and shines.
const logo = new Image(); if (FILM.logo) logo.src = `assets/${FILM.logo}`; let flat;
function mark(t, at, y) {
  const p = spring((t - at) * 1.6, 7, 6.5); if (t < at || p <= 0) return; const z = Math.min(pick(1100, 860) / logo.width, 260 / logo.height), w = logo.width * z, h = logo.height * z, on = flicker(t - at);
  if (!flat) { flat = sheet(Math.ceil(w), Math.ceil(h)); flat.drawImage(logo, 0, 0, w, h); flat.globalCompositeOperation = "source-in"; flat.fillRect(0, 0, w, h); }
  lifted(.6 * p, false, () => { g.globalAlpha *= clamp(p * 1.7); g.translate(W / 2, y); g.scale(mix(.8, 1, p), mix(.8, 1, p)); if (mode === "emit") g.filter = `brightness(${.92 * on})`; g.drawImage(mode === "ink" || mode === "emit" ? logo : flat.canvas, -w / 2, -h / 2, w, h); g.filter = "none"; });
}
function name(t) {
  // The word never moves until the end: every sentence hangs on it.
  const hidden = t > T.list && t < T.when - .02; if (hidden) return;
  const on = t < T.second + .1 ? lamp(t, T.day) : t < T.when ? 0 : flicker(t - T.when), full = wide(FILM.name, BIG), say = () => { if (t > T.say) { const text = FILM.tagline, s = Math.min(78, 78 * (W - 140) / wide(text, 78)); word({ x: (W - wide(text, s)) / 2, y: pick(748, 1060), size: s, text, kind: "" }, { up: (i) => spring((t - T.say - i * .03) * 1.6, 7, 6.5), lit: .92 }); } };
  if (FILM.ends) { // the word finishes one last sentence, and the name answers it
    const move = soft((t - T.opens + .1) / .8), z = Math.min(92, 92 * pick(1660, 940) / wide(`${WORD} ${FILM.ends}`, 92)), rest = FILM.ends.split(" "), line = `${WORD} ${FILM.ends}`; let at = (W - wide(line, z)) / 2;
    const centred = (text, size, y, from, step) => { if (t > from) word({ x: (W - wide(text, size)) / 2, y, size, text, kind: "" }, { up: (i) => spring((t - from - i * step) * 1.6, 7, 6.5), lit: .92 }); };
    word({ x: mix(X, at, move), y: mix(TOP, pick(320, 640), move), size: mix(SIZE, z, move), text: WORD, kind: "" }, { lit: on }); at += wide(`${WORD} `, z);
    rest.forEach((text, n) => { const from = T.opens + .2 + n * .07; if (t > from) word({ x: at, y: pick(320, 640), size: z, text, kind: "" }, { up: (i) => spring((t - from - i * .012) * 1.6, 7, 6.5), lit: .92 }); at += wide(`${text} `, z); });
    if (FILM.logo) mark(t, T.say - .3, pick(560, 860)); else centred(FILM.name, BIG, pick(640, 920), T.say - .3, .05); return centred(FILM.tagline, Math.min(72, 72 * (W - 140) / wide(FILM.tagline, 72)), pick(820, 1080), T.say, .008);
  }
  if (!OPENS) {
    const gone = t < T.opens ? 0 : soft((t - T.opens) / .25); if (gone < 1) word({ x: X, y: TOP, size: SIZE, text: WORD, kind: "" }, { up: () => 1 - gone, lit: on * (1 - gone) });
    if (FILM.logo) mark(t, T.opens + .2, pick(500, 830)); else [...FILM.name].forEach((c, i) => { const at = T.opens + .2 + i * .55 / FILM.name.length, p = spring((t - at) * 1.6, 7, 6.5); if (t > at) word({ x: (W - full) / 2 + wide(FILM.name.slice(0, i + 1), BIG) - wide(c, BIG), y: pick(590, 900), size: BIG, text: c, kind: "" }, { up: () => p, lit: flicker(t - at) }); });
    return say();
  }
  const open = settle((t - T.opens) * 2.1), grow = soft((t - T.opens + .1) / 1.1), z = mix(SIZE, BIG, grow), x = mix(X, (W - full) / 2, grow), y = mix(TOP, pick(590, 900), grow);
  const head = WORD.slice(0, HEAD), rest = WORD.slice(HEAD), inner = FILM.name.slice(HEAD, FILM.name.length - rest.length), a = wide(head, z), gap = wide(head + inner, z) - a;
  word({ x, y, size: z, text: head, kind: "" }, { lit: on });
  [...inner].forEach((c, i) => {
    const at = T.opens + .28 + i * .07, p = spring((t - at) * 1.6, 7, 6.5), here = x + wide(head + inner.slice(0, i + 1), z) - wide(c, z);
    if (t > at) word({ x: here, y, size: z, text: c, kind: "" }, { up: () => p, lit: flicker(t - at) });
  });
  word({ x: x + a + gap * open, y, size: z, text: rest, kind: "" }, { lit: on });
  say();
}
const flicker = (x) => x < 0 ? 0 : x < .05 ? .8 : x < .1 ? .1 : x < .15 ? .6 : x < .19 ? .3 : 1;

// ---------------------------------------------------------------- what each button does

const TIMES = FILM.rules[0].from;
// A small line in the same letters: who is being told, and what came of it.
function note(t, text, y, size, from, to) {
  if (text && t > from && t < to + .3) word({ x: X, y, size, text, kind: "" }, { up: (i) => (from < 0 ? 1 : spring((t - from - i * .008) * 1.6, 7, 6.5)) * (1 - soft((t - to) / .25)), lit: lamp(t, T.day) });
}
function things(t) {
  const pull = soft((t - T.drag - .1) / (T.drop - T.drag - .2)) * 5, step = Math.min(4, Math.floor(pull)), q = soft((pull - step - .25) / .5);
  const held = soft(ramp(t, T.drag - .1, T.drag)) * (1 - settle((t - T.drop) * 5));
  if (t < T.second + 1) sentence(t, "oven", -1, T.second, { all: { lit: lamp(t, T.day) }, "oven.do": { down: held, shift: -20 * soft((t - T.drag) / (T.drop - T.drag)) * (1 - spring((t - T.drop) * 1.4, 8, 6)), roll: [TIMES[step], TIMES[step + 1], q] } });
  if (t > T.second && t < T.third + 1) sentence(t, "sign", T.second, T.third, { "sign.if": { down: press(t, T.pick), roll: [FILM.rules[1].was, FILM.rules[1].now, soft((t - T.pick - .05) / .32)] }, "sign.do": { down: press(t, T.turn) } });
  if (t > T.third && t < T.list) sentence(t, "ask", T.third, 99, { "ask.do": { down: press(t, T.ask) } });
  note(t, FILM.to, pick(215, 250), Math.min(58, 58 * (W - 2 * X) / Math.max(1, wide(FILM.to, 58))), -1, T.list - .25); note(t, FILM.did, pick(830, 1330), Math.min(66, 66 * pick(1200, 920) / Math.max(1, wide(FILM.did, 66))), T.oven + .25, T.second - .1);
  sign(t);
  bubble(t, T.sent, pick(1790, 1000), pick(716, 1060), FILM.message.sent, true);
  bubble(t, T.types, pick(820, 80), pick(862, 1340), FILM.message.back, false, T.back);
  g.save(); g.globalAlpha = 1 - (STAYS ? ramp(t, T.dark + .4, T.when - .05) : ramp(t, T.dark + .1, T.when - .15)); page(t); g.restore();
  name(t);
}

// ---------------------------------------------------------------- the hand

// It goes to the buttons, wherever their words put them.
let HAND = [];
function path() {
  const at = (id, dx, dy) => { const k = large_(id.split(".")[0]).find((k) => k.id === id); return [Math.round(k.x + k.w / 2 + Math.min(dx, k.w * pick(.5, .36))), k.y + dy]; }, last = small_("lock", 3).find((k) => k.id === "lock.do");
  const drag = at("oven.do", 156, 14), drop = [drag[0] - 100, drag[1]], change = at("sign.if", 48, 8), turn = at("sign.do", 263, -16), ask = at("ask.do", 238, -14), out = [Math.round(last.x + last.w / 2 + 12), last.y - 2];
  if (TALL) return [[0, 760, 2040], [.35, 760, 2040], [T.drag - .15, ...drag], [T.drag, ...drag], [T.drop, ...drop], [T.drop + .5, ...drop], [4.9, 820, 1500], [T.second + .8, 820, 1500], [T.pick - .15, ...change], [T.pick + .35, ...change], [T.turn - .15, ...turn], [T.turn + .3, ...turn], [T.turn + 1.5, 820, 1680], [T.third + .9, 820, 1680], [T.ask - .15, ...ask], [T.ask + .3, ...ask], [T.ask + 1.4, 860, 1640], [T.list + .3, 860, 1640], [T.last + .2, 860, 1720], [T.last + .6, 860, 1720], [T.out - .2, ...out], [T.out + 1.2, ...out]];
  return [[0, 1500, 1160], [.35, 1500, 1160], [T.drag - .15, ...drag], [T.drag, ...drag], [T.drop, ...drop], [T.drop + .5, ...drop], [4.9, 1290, 900], [T.second + .8, 1290, 900], [T.pick - .15, ...change], [T.pick + .35, ...change], [T.turn - .15, ...turn], [T.turn + .3, ...turn], [T.turn + 1.5, 930, 860], [T.third + .9, 930, 860], [T.ask - .15, ...ask], [T.ask + .3, ...ask], [T.ask + 1.4, 560, 850], [T.list + .3, 560, 850], [T.last + .2, 1150, 990], [T.last + .6, 1150, 990], [T.out - .2, ...out], [T.out + 1.2, ...out]];
}
const TAPS = [T.pick, T.turn, T.ask, T.out], pen = document.getElementById("hand").getContext("2d");
function hand(t) {
  pen.clearRect(0, 0, W, H); const gone = ramp(t, T.dark - .35, T.dark - .1); if (gone >= 1) return;
  let i = HAND.findLastIndex((k) => k[0] <= t), a = HAND[i], b = HAND[Math.min(i + 1, HAND.length - 1)], p = b === a ? 0 : soft(ramp(t, a[0], b[0]));
  const x = mix(a[1], b[1], p), far = Math.hypot(b[1] - a[1], b[2] - a[2]), y = mix(a[2], b[2], p) - Math.sin(Math.PI * p) * far * .05;
  const held = soft(ramp(t, T.drag - .1, T.drag)) * (1 - soft(ramp(t, T.drop, T.drop + .12))), down = Math.max(held, ...TAPS.map((at) => press(t, at)));
  pen.save(); pen.globalAlpha = 1 - gone; pen.translate(x, y); pen.scale(2.7 - .3 * down, 2.7 - .3 * down);
  pen.beginPath(); [[0, 0], [0, 17.2], [4.1, 13.4], [6.9, 19.7], [9.9, 18.4], [7.2, 12.2], [12.6, 11.8]].forEach((q, n) => n ? pen.lineTo(...q) : pen.moveTo(...q)); pen.closePath();
  pen.shadowColor = "rgba(20,5,10,.4)"; pen.shadowBlur = 14 - 6 * down; pen.shadowOffsetY = 8 - 4 * down; pen.shadowOffsetX = 4; pen.lineJoin = "round"; pen.lineWidth = 2.6; pen.strokeStyle = "#fffaf0"; pen.stroke(); pen.shadowColor = "transparent"; pen.fillStyle = "#2a0f14"; pen.fill(); pen.restore();
}

// ---------------------------------------------------------------- the wall and its light

// Plaster, worked out once: slow swells, trowel strokes and a fine tooth.
const plaster = (() => {
  const c = sheet(W, H), img = c.createImageData(W, H); let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const grid = Float32Array.from({ length: 65536 }, rnd), at = (x, y) => grid[(x & 255) + (y & 255) * 256];
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b); };
  for (let y = 0, n = 0; y < H; y++) for (let x = 0; x < W; x++, n += 4) {
    const big = noise(x / 310, y / 260), bend = noise(x / 900 + 9, y / 900) * 4, a = x * Math.cos(bend) + y * Math.sin(bend), b = y * Math.cos(bend) - x * Math.sin(bend);
    const h = big * .5 + noise(a / 150, b / 26) * .07 + noise(a / 60 + 7, b / 9) * .025 + noise(x / 60, y / 54) * .2 + noise(x / 7, y / 7) * .08 + noise(x / 2.3, y / 2.3) * .06;
    img.data[n] = h * 255; img.data[n + 1] = noise(x / 520 + 40, y / 390) * 255; img.data[n + 2] = (h * 255 % 1) * 255; img.data[n + 3] = 255;
  }
  c.putImageData(img, 0, 0); return c.canvas;
})();
const light = stage.shader(document.getElementById("room"), `
  uniform sampler2D wall, ink, emit, shade, glow; uniform float air_r, air_g, air_b, sun_r, sun_g, sun_b, wx, wy, lean, softly, oven, now;
  vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
  float tall(vec2 p) { vec4 w = texture(wall, p); return w.r + w.b / 255.; }
  float band(float x, float a, float b, float s) { return smoothstep(a - s, a + s, x) * (1. - smoothstep(b - s, b + s, x)); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 px = at * vec2(${W}, ${H}), e = vec2(1.5) / vec2(${W}, ${H});
    vec2 slope = vec2(tall(at + vec2(e.x, 0)) - tall(at - vec2(e.x, 0)), tall(at + vec2(0, e.y)) - tall(at - vec2(0, e.y)));
    // The sun through a shop window: three panes by two, softer the further it has come.
    vec2 q = ${pick("px - vec2(wx, wy)", "(px - vec2(wx * .4, wy * 1.2)) / 1.55")}; q.x += q.y * lean; q.y += q.x * .10;
    float s = softly * (1. + .5 * at.x), panes = (band(q.x, 0., 470., s) + band(q.x, 505., 975., s) + band(q.x, 1010., 1480., s)) * (band(q.y, 0., 380., s) + band(q.y, 412., 1000., s));
    vec3 sun = vec3(sun_r, sun_g, sun_b) * panes, air = vec3(air_r, air_g, air_b) * (1.08 - .3 * length((at - vec2(.35, .35)) * vec2(1, .8)));
    float flame = .9 + .06 * sin(now * 9.1) + .05 * sin(now * 15.7 + 1.) + .04 * sin(now * 23.3);
    vec2 o = (px - ${pick("vec2(1240, 1230)", "vec2(760, 2100)")}) / ${pick("vec2(1500, 760)", "vec2(1100, 1150)")}; vec3 fire = vec3(1., .33, .07) * oven * flame * exp(-dot(o, o) * 2.6) * 1.5;
    float dark = texture(shade, at).a;
    float rake = clamp(1. - dot(slope, vec2(5.5, 4.)), .5, 1.6), under = clamp(1. + slope.y * 11., .4, 1.8);
    vec4 w = texture(wall, at);
    vec3 paint = vec3(${WALL.map((v) => v.toFixed(3)).join()}) * (.93 + .12 * w.g) * (.94 + .12 * w.r);
    vec3 halo = lin(texture(glow, at).rgb) ;
    vec3 c = paint * (air * (1. - .45 * dark) + sun * rake * (1. - .93 * dark) + fire * under * (1. - .3 * dark) + halo * 1.15 * (1. + .5 * slope.y));
    vec4 i = texture(ink, at); vec4 l = texture(emit, at);
    vec3 thing = i.a > .001 ? lin(i.rgb / i.a) : vec3(0), own = l.a > .001 ? lin(l.rgb / l.a) : vec3(0);
    c = mix(c, thing * (air * 1.08 + sun * 1.1 + fire * .8) + own * 1.12, i.a);
    c = c * (1. + c * .12) / (1. + c * .42) * 1.22;
    c = pow(max(c, 0.), vec3(1. / 2.2)) + (hash(px + fract(now * 7.13) * 91.) - .5) * .016;
    colour = vec4(c, 1);
  }`);

//            time            air                sun                window x, y, lean, blur   shadow
const DAY = [[0, [.026, .038, .092], [.022, .036, .085], 60, 330, .75, 46, [6, 10]],
  [4.3, [.028, .040, .096], [.022, .036, .085], 60, 330, .75, 46, [6, 10]],
  [6.6, [.30, .30, .40], [.92, .42, .26], 120, 250, .62, 34, [20, 8]],
  [8.6, [.56, .58, .56], [.62, .55, .42], 210, 110, .40, 20, [16, 12]],
  [12.8, [.58, .60, .58], [.62, .54, .40], 250, 70, .30, 18, [14, 14]],
  [14.6, [.46, .42, .42], [.92, .60, .30], 330, 60, .02, 24, [8, 16]],
  [19.8, [.36, .31, .37], [.86, .42, .17], 430, 90, -.24, 32, [-4, 17]],
  [22.0, [.115, .105, .19], [.10, .03, .02], 520, 190, -.5, 46, [-6, 16]],
  [T.out, [.075, .078, .15], [0, 0, 0], 540, 210, -.5, 46, [-6, 16]],
  [T.dark, [.008, .010, .022], [.004, .006, .014], 540, 210, -.5, 46, [-6, 14]], [40, [.008, .010, .022], [.004, .006, .014], 540, 210, -.5, 46, [0, 12]]];
function hour(t) {
  let i = DAY.findLastIndex((k) => k[0] <= t), a = DAY[i], b = DAY[i + 1], p = ramp(t, a[0], b[0]), of = (u, v) => Array.isArray(u) ? u.map((x, n) => mix(x, v[n], p)) : mix(u, v, p);
  return a.map((u, n) => of(u, b[n]));
}

// Lines that would not fit stop the film, by name. The name gets smaller instead.
function tooWide() {
  const long = [], fits = (what, w, most) => { if (w > most) long.push(`${what}: ${Math.round(w)} wide, ${most} fit`); }, end = (k) => k.x + k.w;
  if (FILM.rules.length !== 4 || TIMES.length !== 6) long.push("there are 4 rules, and `from` has 6 steps");
  // Longer sentences make the type smaller, in all of them alike, down to four fifths.
  if (TALL) { // smaller until no sentence needs more than five lines and no word is cut, then smaller lines on the page
    const all = () => NAMES.map((name) => large_(name)), bad = () => all().some((r, i) => r.some((k) => end(k) > X + ROOM + 4) || (r.at(-1).y - TOP) / LEAD > (i === 1 ? 2.1 : i === 2 ? 2.1 : 4.1));
    SIZE = 128; LEAD = 186; while (SIZE > 84 && bad()) { SIZE -= 2; LEAD = SIZE * 1.45; } if (bad()) long.push("a sentence is too long for a tall film");
    SMALL = Math.min(60, ...NAMES.map((name) => 50 * 660 / Math.max(...set(name, 0, 0, 50, 78).map(end)))); if (SMALL < 34) long.push("a line is too long for the tall page");
  } else {
  const most = Math.max(...NAMES.map((name, i) => Math.max(...set(name, 0, 0, 136, LEAD).map((k) => end(k) / (i === 1 && k.y ? 1100 : 1700))))); SIZE = Math.min(136, Math.max(110, Math.floor(136 / most)));
  SMALL = Math.min(50, ...NAMES.map((name) => 50 * 1130 / end(set(name, 0, 0, 50, 0).at(-1)))); }
  FILM.rules.forEach((r, i) => {
    if (r.lines.length !== 2) return long.push(`rule ${i + 1} needs two lines`); const all = r.lines.join(" "); if (all.split("[").length !== 2 || all.split("{").length !== 2 || !r.lines[0].startsWith(`${WORD} `)) return long.push(`rule ${i + 1} needs one [button], one {button}, and "${WORD}" in front`); if (TALL) return;
    const big = set(NAMES[i], 0, 0, SIZE, LEAD); [0, 1].forEach((n) => fits(`rule ${i + 1}, line ${n + 1}`, Math.max(...big.filter((k) => k.y === n * LEAD).map(end)), n && i === 1 ? 1100 : 1700)); fits(`rule ${i + 1}, small on the page`, end(set(NAMES[i], 0, 0, 38, 0).at(-1)), 1130);
  });
  const slot = (id, shown, what) => { const k = set(id.split(".")[0], 0, 0, SIZE, LEAD).find((k) => k.id === id); if (k) for (const s of shown) fits(`${what} "${s}"`, wide(s, SIZE), k.w - SIZE * .2); };
  slot("oven.do", TIMES, "rule 1, from"); slot("sign.if", [FILM.rules[1].was, FILM.rules[1].now], "rule 2, was"); for (const side of ["front", "back"]) { fits(`sign.${side}`, wide(FILM.sign[side][0], 190), 900); fits(`sign.${side}, small`, wide(FILM.sign[side][1], 66), 900); }
  if (TALL) { for (const side of ["sent", "back"]) if (lines(FILM.message[side], 58, 700).length > 3) long.push(`message.${side}: too long`); } else { fits("message.sent", wide(FILM.message.sent, 42), 1450); fits("message.back", wide(FILM.message.back, 42), 940); } fits("ends", FILM.ends ? wide(`${WORD} ${FILM.ends}`, 72) : 0, 1660); if (STAYS) { fits("stays.title", wide(FILM.stays.title, 54), 1000); fits("stays.ran", wide(FILM.stays.ran, 32), 230); } BIG = Math.min(262, 262 * pick(1640, 930) / wide(FILM.name, 262));
  if (long.length) throw new Error(`words.js: ${long.join("; ")}`);
}

stage.draw(async (t) => {
  await document.fonts.load("80px Young"); await document.fonts.load("500 32px Small"); if (FILM.logo) await logo.decode();
  if (!SIGNS.open) { tooWide(); HAND = path(); SIGNS.open = letterSign(CREAM, INK, ...FILM.sign.front); SIGNS.gone = letterSign(INK, CREAM, ...FILM.sign.back); }
  const [, air, sunlight, wx, wy, lean, softly, dir] = hour(t); sun = dir;
  for (const [c, m, k] of [[ink, "ink", 1], [emit, "emit", 1], [low, "low", .5], [high, "high", .25]]) { g = c; mode = m; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(k, 0, 0, k, 0, 0); things(t); }
  shade.clearRect(0, 0, W, H); shade.filter = "blur(2.6px)"; shade.globalAlpha = .9; shade.drawImage(low.canvas, 0, 0); shade.filter = "blur(11px)"; shade.globalAlpha = .75; shade.drawImage(high.canvas, 0, 0, W / 2, H / 2); shade.filter = "none"; shade.globalAlpha = 1;
  const paged = ramp(t, T.list, T.list + .5) * (1 - ramp(t, T.dark, T.when)); glow.globalCompositeOperation = "source-over"; glow.fillStyle = "#000"; glow.fillRect(0, 0, W, H); glow.globalCompositeOperation = "lighter";
  for (const [b, a] of [[3, .6 * (1 - .8 * paged)], [11, .55 * (1 - .6 * paged)], [30, .5]]) { glow.filter = `blur(${b}px)`; glow.globalAlpha = a; glow.drawImage(emit.canvas, 0, 0, W / 8, H / 8); }
  glow.filter = "none"; glow.globalAlpha = 1;
  const oven = soft((t - T.oven) / .9) * (1 - soft((t - 6.2) / 2)) + .5 * Math.exp(-(((t - T.oven - .16) / .1) ** 2));
  light({ wall: plaster, ink: ink.canvas, emit: emit.canvas, shade: shade.canvas, glow: glow.canvas, air_r: air[0], air_g: air[1], air_b: air[2], sun_r: sunlight[0], sun_g: sunlight[1], sun_b: sunlight[2], wx, wy, lean, softly, oven, now: t });
  hand(t);
});

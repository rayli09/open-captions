// ---------------------------------------------------------------- when everything happens, in seconds

const T = { send: 2.55, bug: 3, duck: 11, live: 17.25, app: 19.6, open: 21.4, close: 23.75, ask: 24.1, press: 25.65, cake: 25.8, name: 27.6, again: 29.85, warn: 31.75, end: 34 };
const W = SW, H = SH, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); }, out = (x) => 1 - (1 - clamp(x)) ** 3;
const spring = (x, wild = 11, calm = 6) => x <= 0 ? 0 : 1 - Math.exp(-calm * x) * Math.cos(wild * x);
const THING = Object.fromEntries(USED.map((n, i) => [n, i]));
const INK = FILM.colours.ink, CREAM = FILM.colours.cream, logo = new Image(); if (LOGO) logo.src = `assets/${LOGO}`;

// ---------------------------------------------------------------- the jobs, from `words.js`: when each one lands

const AT = [3, 5, 6.5, 8, 9.5, T.duck, 13.5, 14.75, 16, T.live], INKS = { dark: INK, light: CREAM }, inked = (j) => ({ ...j, ink: INKS[j.ink] });
// The three quick ones only swing round: a full turn that close to the next would flash.
const JOBS = [{ at: -9, thing: "bubble", ...FILM.typing, yaw: 0 }, ...FILM.jobs.map((j, i) => ({ ...j, at: AT[i], turn: i > 5 && i < 9 ? 0 : 1 }))].map(inked);
const AFTER = [{ at: T.cake, yaw: -.22, ...FILM.yes }, { at: T.again, thing: "bubble", ...FILM.typing, yaw: 0 }, { at: T.warn, thing: "duck", yaw: 0, ...FILM.last }].map(inked);

// ---------------------------------------------------------------- drawing

const [ground, over] = ["ground", "over"].map((id) => Object.assign(document.getElementById(id), { width: lumpCanvas.width, height: lumpCanvas.height }).getContext("2d"));
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), shadeOf = (c) => { const [r, g, b] = hex(c); return [r * r * .42 + .02, g * g * .36 + .01, b * b * .46 + .04]; };
const text = (g, s, x, y, size, weight, color, align = "center", tight = -.025) => { g.font = `${weight} ${size}px Say`; g.letterSpacing = `${tight * size}px`; g.fillStyle = color; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillText(s, x + (align === "center" ? tight * size / 2 : 0), y); };
const wide = (g, s, size, weight, tight = -.025) => { g.font = `${weight} ${size}px Say`; g.letterSpacing = `${tight * size}px`; return g.measureText(s).width; };
const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const lift = (g, blur, y, color) => { g.shadowBlur = blur; g.shadowOffsetY = y; g.shadowColor = color; }, flat = (g) => { g.shadowBlur = 0; g.shadowOffsetY = 0; g.shadowColor = "transparent"; };
const X = W / 2, Y = pick(418, 790), LOWER = Y - 418, HALF = pick(505, 530), UNIT = HALF / 2.06;

// The ground: the next colour opens from under the lump, like a drop on wet paper.
function floor(list, t, x = X, y = Y + .92 * UNIT) {
  const k = list.findLastIndex((j) => t >= j.at - .16), now = list[k], prev = list[k - 1], p = prev ? ramp(t, now.at - .16, now.at + .34) : 1; ground.setTransform(Z, 0, 0, Z, 0, 0);
  const paint = (c, clip) => { ground.save(); if (clip) { ground.beginPath(); ground.ellipse(x, y, clip, clip * .94, 0, 0, TAU); ground.clip(); } ground.fillStyle = c; ground.fillRect(0, 0, W, H); const l = ground.createRadialGradient(X, 330 + LOWER, 60, X, 420 + LOWER, pick(1150, 1400)); l.addColorStop(0, "rgba(255,255,255,.20)"); l.addColorStop(.55, "rgba(255,255,255,0)"); l.addColorStop(1, "rgba(20,10,60,.16)"); ground.fillStyle = l; ground.fillRect(0, 0, W, H); ground.restore(); };
  if (p < 1) { paint(prev.ground); if (p > 0) paint(now.ground, pick(1330, 1500) * (p < .5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2)); } else paint(now.ground);
  return [0, 1, 2].map((i) => mix(shadeOf((prev || now).ground)[i], shadeOf(now.ground)[i], soft(p * 1.6)));
}
const fitted = (s, size, weight, tight, most) => Math.min(size, size * most / wide(over, s, size, weight, tight));
// A line that is too long for a tall page stands on two rows, cut where both are about as long as each other.
const rowsOf = (s, long) => { const w = s.split(" "); if (!TALL || w.length < 2 || !long) return [s]; const cost = (i) => Math.abs(w.slice(0, i).join(" ").length * 2 - s.length) - (/[.,]$/.test(w[i - 1]) ? 8 : 0); let k = 1; for (let i = 2; i < w.length; i++) if (cost(i) < cost(k)) k = i; return [w.slice(0, k).join(" "), w.slice(k).join(" ")]; };
// One jump: it ducks, leaves the ground, is nothing in particular for a moment, and lands as the next thing.
const UP = .24, DOWN = .26;
function pose(list, t) {
  let k = list.findLastIndex((j) => t >= j.at - UP); if (k < 0) k = 0; const now = list[k], prev = list[k - 1], o = { b: THING[now.thing], lids: 1 }; const s = t - now.at, slow = (j, at) => j.yaw + (j.thing === "bubble" ? 0 : Math.sin((at - j.at) * .9) * .16);
  if (prev && s < DOWN) { const p = ramp(s, -UP, DOWN), e = soft(p); o.a = THING[prev.thing]; o.m = soft((p - .16) / .62); o.puff = .62 * Math.sin(Math.PI * clamp((p - .12) / .76)) ** 1.2; o.hover = 2.5 * p * (1 - p) * .82; const from = slow(prev, t), way = k % 2 ? 1 : -1; o.yaw = mix(from, slow(now, t) + way * TAU * (now.turn ?? 1), e) + (now.turn === 0 ? way * .5 * Math.sin(Math.PI * p) : 0); o.twist = way * 1.0 * Math.sin(Math.PI * p); o.squash = -.13 * Math.sin(Math.PI * p); }
  else { o.a = o.b; o.m = 0; o.yaw = slow(now, t); const d = s - DOWN; if (prev) { o.squash = .20 * Math.exp(-7.5 * d) * Math.cos(d * 21); o.twist = .12 * Math.exp(-6 * d) * Math.sin(d * 19); } }
  const next = list[k + 1]; if (next) { const d = t - (next.at - UP - .16); if (d > 0) o.squash = (o.squash || 0) + .15 * soft(d / .13); }
  return { ...o, now, s };
}
function line(list, t, top = 0) {
  list.forEach((j, i) => { if (!j.say) return; const next = list[i + 1], s = t - j.at - .02, gone = next ? soft((t - next.at + .24) / .2) : 0; if (s < 0 || gone >= 1) return; over.save(); over.globalAlpha = 1 - gone; over.translate(0, -34 * gone - top); const rows = rowsOf(j.say, wide(over, j.say, 104, 800, -.035) > 940), size = Math.min(...rows.map((r) => fitted(r, pick(104, rows.length > 1 ? 124 : 104), 800, -.035, pick(1700, 940)))), space = wide(over, " ", size, 800, -.035); let n = -1;
    rows.forEach((row, k) => { let x = X - wide(over, row, size, 800, -.035) / 2; row.split(" ").forEach((w) => { n++; const q = spring((s - n * .055) * 1.5, 7, 7), l = wide(over, w, size, 800, -.035); if (q > 0) { over.save(); over.globalAlpha *= clamp((s - n * .055) * 12); over.translate(x + l / 2, (j.more ? 872 : 900) + pick(0, LOWER + 40) + k * 130 + (1 - q) * 64); text(over, w, 0, 0, size, 800, j.ink, "center", -.035); over.restore(); } x += l + space; }); });
    if (j.more) { const q = soft((s - .36) / .3); over.globalAlpha *= q * .86; text(over, j.more, X, 946 + pick(0, LOWER + 46) + (rows.length - 1) * 130 + (1 - q) * 18, fitted(j.more, pick(44, 50), 500, -.012, pick(1700, 940)), 500, j.ink, "center", -.012); } over.restore(); });
}
// Words on the bubble. They are flat, and it only turns once they are gone.
function onBubble(s, x, y, unit, squash = 0, hover = 0) { over.save(); over.translate(x, y - (.20 + hover) * unit * .985); over.scale(1 + squash * .3, 1 - squash); text(over, s, 0, 24, .275 * unit, 700, INK, "center", -.02); over.restore(); }

const FIRST = FILM.first, KEYS = [...FIRST].map((c, i) => .42 + i * .062 + (i % 4 === 2 ? .03 : 0));
function start(t, shade) {
  const p = pose(JOBS, t); lump({ x: X, y: Y, half: HALF, ...p, shade, ...life(p, t) }); if (t < T.bug - .22) { const n = KEYS.filter((k) => t >= k).length, s = FIRST.slice(0, n), fade = 1 - soft((t - T.send) / .16); over.save(); over.globalAlpha = fade; onBubble(s, X, Y, UNIT, p.squash, p.hover); if (t < 2.3 && (n < FIRST.length || (t * 1.9) % 1 < .6)) { const w = wide(over, s, .275 * UNIT, 700, -.02) / 2; over.fillStyle = FILM.typing.ground; over.fillRect(X + w + 4, Y - .20 * UNIT - 34, 6, 72); } over.restore(); }
}
// The duck is the only one who has an opinion. The rocket only burns.
function life(p, t) {
  if (p.now.thing === "rocket") return { wag: Math.sin(t * 31) * .6 + Math.sin(t * 47) * .4, hover: (p.hover || 0) + .10 * soft((p.s - .3) / .8) + .03 * Math.sin(t * 3) };
  if (p.now.thing !== "duck" || p.s < .2) return {}; const s = p.s, last = p.now.at > 20, blink = (at) => 1 - Math.max(0, 1 - Math.abs(s - at) / .07), wag = Math.sin(s * (last ? 6 : 3.4)) * (last ? .55 : .5);
  return last ? { lids: (1 + soft((s - .3) / .12)) * blink(1.62), wag, yaw: 0 } : { lids: s < 1.15 ? blink(.7) : mix(1, .42, soft((s - 1.2) / .16)) * blink(2.0), wag, yaw: p.yaw + .32 * soft((s - 1.35) / .3) };
}

// ---------------------------------------------------------------- the app

// In the app stand the nine that landed before the last, and `alsoDone` between the eighth and the ninth.
const tile = ({ thing, tile: [name, more, yaw, tint], ground }) => [thing, name, more, yaw, tint || "#" + hex(ground).map((v) => Math.round(255 * mix(1, v, .4)).toString(16).padStart(2, "0")).join("")];
const TILES = [...FILM.jobs.slice(0, 8), FILM.alsoDone, FILM.jobs[8]].map(tile), TINT = TILES.map((x) => x[4]);
const GREY = FILM.colours.grey, GREEN = FILM.colours.done, WINDOW = pick([130, 50, 1660, 980], [40, 220, 1000, 1470]), PANEL = pick([600, 192, 1130, 790], [86, 400, 908, 1190]);
const tick = (g, x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = GREEN; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 5; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(-9, 1); g.lineTo(-2.5, 8); g.lineTo(10, -7); g.stroke(); g.restore(); };
const place = (i) => TALL ? [WINDOW[0] + 150 + (i % 4) * 234, WINDOW[1] + 440 + (i / 4 | 0) * 282] : [WINDOW[0] + 440 + 114 + (i % 5) * 232, WINDOW[1] + 262 + (i / 5 | 0) * 268];
const YES = pick([WINDOW[0] + 1462, WINDOW[1] + 861], [WINDOW[0] + 820, WINDOW[1] + 1372]);
const opened = (t) => spring((t - T.open) * 1.5, 6, 8) * (t < T.close ? 1 : 1 - soft((t - T.close) / .24));
const pressed = (t, at) => 1 - .07 * soft((t - at + .1) / .08) * (1 - soft((t - at - .02) / .08));
function app(t) {
  const s = t - T.app, leave = soft((t - T.press - .12) / .34), p = spring(s * 1.05, 6, 6.5), g = over, dy = mix(pick(1150, 1900), 0, p) + pick(1150, 1900) * leave, [x, top, w, h] = WINDOW, minis = []; g.save(); g.translate(0, dy); lift(g, 90, 30, "rgba(10,10,50,.42)"); g.fillStyle = "#fffdf8"; box(g, x, top, w, h, 44); g.fill(); flat(g);
  g.save(); box(g, x, top, w, h, 44); g.clip(); g.fillStyle = "#f3eee3"; g.fillRect(x, top, pick(380, w), pick(h, 190)); g.restore();
  text(g, FILM.name, x + 46, top + pick(96, 112), fitted(FILM.name, pick(50, 64), 900, -.05, pick(310, 500)), 900, INK, "left", -.05); if (!TALL) FILM.app.side.forEach(([n, c], i) => { const y = top + 158 + i * 78; if (!i) { g.fillStyle = "#e3dccd"; box(g, x + 24, y, 332, 66, 20); g.fill(); } text(g, n, x + 48, y + 44, 33, i ? 600 : 800, i ? GREY : INK, "left", -.01); if (c) text(g, c, x + 330, y + 44, 29, 700, GREY, "right", 0); });
  // what was said, and what it is about
  g.save(); if (TALL) g.translate(w - 390, 230 - h); g.fillStyle = FILM.typing.ground; box(g, x + 28, top + h - 196, 324, 82, 26); g.fill(); g.beginPath(); g.moveTo(x + 60, top + h - 122); g.lineTo(x + 54, top + h - 86); g.lineTo(x + 100, top + h - 122); g.fill(); text(g, FIRST, x + 190, top + h - 144, 30, 700, "#fff", "center", -.015); text(g, FILM.app.said, x + pick(46, 116), top + h - pick(46, 76), 27, 600, GREY, "left", 0); g.restore();
  text(g, FILM.app.title, x + pick(440, 46), top + pick(104, 296), TALL ? fitted(FILM.app.title, 64, 800, -.035, 630) : 58, 800, INK, "left", -.035); const n = TILES.filter((_, i) => s > .28 + i * .085 + .5).length; const px = x + w - pick(60, 44), py = top + pick(56, 240); g.fillStyle = n === 10 ? FILM.colours.doneSoft : "#efe9dc"; box(g, px - 250, py, 250, 66, 33); g.fill(); text(g, `${n} of 10 ${FILM.app.done}`, px - 125, py + 44, 32, 700, n === 10 ? FILM.colours.doneInk : GREY, "center", -.01);
  TILES.forEach(([thing, name, more, yaw], i) => { const at = .28 + i * .085, q = spring((s - at) * 1.3, 8, 7), [cx, cy] = place(i); if (q <= 0) return; const k = q * (i ? 1 : pressed(t, T.open - .04)); g.save(); g.translate(cx, cy); g.scale(k, k); g.globalAlpha = clamp((s - at) * 10); g.fillStyle = TINT[i]; box(g, -106, -100, 212, 174, 32); g.fill(); const d = spring((s - at - .5) * 1.5, 9, 7); if (d > 0) tick(g, 84, -80, d);
    text(g, name, 0, 114, 30, 700, INK, "center", -.015); text(g, more, 0, 146, 26, 600, GREY, "center", 0); g.restore(); minis.push({ x: cx, y: cy + dy + 2, half: 118 * k, a: THING[thing], yaw: yaw + Math.sin((t + i) * 1.1) * .12, shade: shadeOf(TINT[i]), squash: .12 * Math.exp(-6 * Math.max(0, s - at)) * Math.cos((s - at) * 18) }); });
  // The one thing it won't decide for you.
  const a = t - T.ask, q = spring(a * 1.2, 7, 7); if (a > 0) { g.save(); g.globalAlpha = clamp(a * 8); g.translate(0, (1 - q) * 70); const [ax, ay] = pick([x + 434, top + 786], [x + 34, top + 1180]), tx = ax + pick(160, 210); g.fillStyle = "#f6f1e7"; box(g, ax, ay, pick(1166, 932), pick(150, 256), 38); g.fill(); text(g, FILM.app.ask, tx, ay + pick(66, 82), TALL ? fitted(FILM.app.ask, 48, 800, -.03, 690) : 42, 800, INK, "left", -.03); text(g, FILM.app.more, tx, ay + pick(114, 134), pick(32, 36), 600, GREY, "left", -.005); const press = pressed(t, T.press); g.translate(...YES); g.scale(press, press); g.fillStyle = press < .965 ? FILM.app.pressed : FILM.yes.ground; box(g, -116, -42, 232, 84, 42); g.fill(); text(g, FILM.app.button, 0, 12, 34, 700, "#fff", "center", -.01); g.restore(); if (t < T.cake - .1) minis.push({ x: ax + pick(80, 106), y: ay + pick(74, 118) + dy + (1 - q) * 70, half: pick(96, 118) * clamp(q, 0, 1.2), a: THING[FILM.yes.thing], yaw: -.22, shade: [.4, .33, .25] }); }
  g.restore(); return minis;
}
// One of the ten, opened: what was wrong, what it changed, and that it works.
function opening(t) {
  const q = opened(t); if (t < T.open || q <= .01) return; const g = over, [cx, cy] = place(0); let [X1, Y1, W1, H1] = PANEL; const TOP = Y1, k = clamp(q), x = mix(cx - 106, X1, q), y = mix(cy - 100, Y1, q), w = mix(212, W1, q), h = mix(174, H1, q), s = t - T.open; g.save(); g.globalAlpha = clamp(q * 5); lift(g, 60 * k, 18 * k, "rgba(20,20,60,.34)"); g.fillStyle = TINT[0]; box(g, x, y, Math.max(1, w), Math.max(1, h), mix(32, 44, k)); g.fill(); flat(g); box(g, x, y, Math.max(1, w), Math.max(1, h), 40); g.clip();
  const show = (at) => soft((s - at) / .22) * (t < T.close ? 1 : 1 - soft((t - T.close) / .1)), rise = (at) => (1 - soft((s - at) / .3)) * 16, L = X1 + pick(440, 60), WIDE = pick(636, 788); Y1 += pick(0, 470); g.globalAlpha = show(.22); text(g, FILM.opened.title, L, Y1 + 118 + rise(.22), 62, 800, INK, "left", -.035); g.globalAlpha = show(.3); text(g, FILM.opened.more, L, Y1 + 172 + rise(.3), 33, 600, "#4d6a60", "left", -.01);
  // the change itself, line by line
  g.globalAlpha = show(.42); g.fillStyle = "#17152a"; box(g, L, Y1 + 216 + rise(.42), WIDE, 226, 28); g.fill(); const code = (c, y, colour, at, back) => { g.globalAlpha = show(at); if (back) { g.fillStyle = back; g.fillRect(L, y - 40, WIDE, 58); } g.font = `500 ${pick(33, 38)}px Code`; g.letterSpacing = "0px"; g.textAlign = "left"; g.fillStyle = colour; g.fillText(c, L + 32, y); };
  code(FILM.opened.file, Y1 + 270, "#8f8aa8", .46); code("- " + FILM.opened.before, Y1 + 336, "#ff9c92", .58, "rgba(255,90,80,.16)"); code("+ " + FILM.opened.after, Y1 + 400, "#7fe3b4", .8, "rgba(60,220,150,.16)");
  FILM.opened.proof.map((c, i) => [c, .98 + i * .14]).forEach(([c, at], i) => { const y = Y1 + 510 + i * 76; g.globalAlpha = 1; const d = spring((s - at) * 1.5, 9, 7) * show(at); if (d > 0) tick(g, L + 24, y - 11, d); g.globalAlpha = show(at); text(g, c, L + 64, y, 36, 700, INK, "left", -.015); }); g.restore();
  wipe(); lump({ x: mix(cx, X1 + pick(222, 454), q), y: mix(cy + 2, TOP + pick(400, 290), q), half: mix(118, pick(250, 270), q), a: THING[TILES[0][0]], yaw: mix(-.5, .45, k) + Math.sin(t * 1.3) * .12, shade: shadeOf(TINT[0]) }); over.drawImage(lumpCanvas, 0, 0, W, H); wipe();
}
// The hand opens the first one, closes it by pressing beside it, and says yes.
function pointer(t) {
  const [bx, by] = place(0), OFF = pick([1745, 1000], [980, 1735]), IN = [YES[0] + 28, YES[1] + 19], WAY = [[T.open - .75, ...pick([1760, 1120], [900, 1980])], [T.open - .08, bx + 34, by + 26], [T.close - .75, bx + 34, by + 26], [T.close - .1, ...OFF], [T.ask + .55, ...OFF], [T.press - .12, ...IN], [T.press + .14, ...IN], [T.press + .44, IN[0], IN[1] + pick(900, 1500)]]; if (t < WAY[0][0] || t > T.press + .44) return;
  const k = WAY.findLastIndex((w) => t >= w[0]), a = WAY[k], b = WAY[k + 1] || a, p = soft((t - a[0]) / Math.max(.01, b[0] - a[0])), g = over, down = Math.min(...[T.open, T.close, T.press].map((at) => pressed(t, at))); g.save(); g.translate(mix(a[1], b[1], p), mix(a[2], b[2], p)); const z = 2 - 3 * (1 - down); g.scale(z, z); lift(g, 10, 4, "rgba(0,0,0,.35)"); g.beginPath(); for (const [x, y] of [[0, 0], [0, 23], [5.6, 17.8], [9.4, 26.4], [13.4, 24.6], [9.7, 16.3], [17, 16]]) g.lineTo(x, y); g.closePath(); g.fillStyle = INK; g.fill(); flat(g); g.strokeStyle = "#fff"; g.lineWidth = 1.7; g.lineJoin = "round"; g.stroke(); g.restore();
}

function name(t) {
  const s = t - T.name, away = soft((t - T.again + .3) / .35); if (s < 0 || away >= 1) return; const size = Math.min(300, 300 * pick(1500, 960) / wide(over, FILM.name, 300, 900, -.055)), w = wide(over, FILM.name, size, 900, -.055); let x = X - w / 2; over.save(); over.globalAlpha = 1 - away; over.translate(0, -60 * away);
  const base = pick(590, 930); if (LOGO) { const q = spring((s - .04) * 1.3, 7, 6.5), z = Math.min(pick(1100, 860) / logo.width, pick(250, 280) / logo.height); if (q > 0) { over.save(); over.globalAlpha *= clamp((s - .04) * 10); over.drawImage(logo, X - logo.width * z / 2, base + 20 - logo.height * z + (1 - q) * 130, logo.width * z, logo.height * z); over.restore(); } } else [...FILM.name].forEach((c, i) => { const q = spring((s - .04 - i * .035) * 1.3, 7, 6.5), before = wide(over, FILM.name.slice(0, i), size, 900, -.055); if (q > 0) { over.save(); over.globalAlpha *= clamp((s - .04 - i * .035) * 10); over.translate(0, (1 - q) * 130); text(over, c, x + before, base, size, 900, CREAM, "left", -.055); over.restore(); } });
  const q = soft((s - .75) / .35); over.globalAlpha *= q; const rows = rowsOf(FILM.tagline, true), z = Math.min(...rows.map((r) => fitted(r, pick(58, 68), 600, -.02, pick(1700, 940)))); rows.forEach((r, i) => text(over, r, X, pick(720, 1070) + i * 88 + (1 - q) * 22, z, 600, CREAM, "center", -.02)); over.restore();
}

// Every line has a room. One that is too long stops the film and says so.
function tooWide() {
  const f = FILM, a = f.app, o = f.opened, all = [["first", f.first, 750, .275 * UNIT, 700, -.02], ["again", f.again, 750, .275 * UNIT, 700, -.02], ["first, in the app", f.first, 300, 30, 700, -.015], ["yes.say", f.yes.say, 1300, 104, 800, -.035], ["last.say", f.last.say, 1300, 104, 800, -.035], ["tagline", f.tagline, 1500, 58, 600, -.02],
    ["app.title", a.title, 840, 58, 800, -.035], ["app.said", a.said, 320, 27, 600, 0], ["app.ask", a.ask, 730, 42, 800, -.03], ["app.more", a.more, 730, 32, 600, -.005], ["app.button", a.button, 200, 34, 700, -.01], ["opened.title", o.title, 660, 62, 800, -.035], ["opened.more", o.more, 660, 33, 600, -.01],
    ...o.proof.map((c, i) => [`opened.proof[${i}]`, c, 580, 36, 700, -.015]), ...a.side.map(([n], i) => [`app.side[${i}]`, n, 240, 33, 800, -.01]), ...TILES.flatMap(([thing, n, m]) => [[`tile of ${thing}, name`, n, 222, 30, 700, -.015], [`tile of ${thing}, line`, m, 222, 26, 600, 0]])];
  f.jobs.forEach((j, i) => { all.push([`jobs[${i}].say`, j.say, 1300, 104, 800, -.035]); if (j.more) all.push([`jobs[${i}].more`, j.more, 1000, 44, 500, -.012]); });
  const bad = all.map(([where, s, room, ...how]) => [where, s, room, Math.round(wide(over, s, ...how))]).filter(([, , room, w]) => w > room).map(([where, s, room, w]) => `${where} "${s}" is ${w} wide and has room for ${room}`);
  for (const [k, n] of [["file", 28], ["before", 26], ["after", 26]]) if (o[k].length > n) bad.push(`opened.${k} "${o[k]}" has ${o[k].length} letters and room for ${n}`);
  for (const i of [7, 8]) if (f.jobs[i].more) bad.push(`jobs[${i}] is on screen for 1.25 s, so it can have no "more"`); if (f.jobs.length !== 10) bad.push(`there must be 10 jobs, and there are ${f.jobs.length}`);
  if (o.proof.length !== 3) bad.push("opened.proof must have three lines"); for (const n of USED) if (!SHELF[n]) bad.push(`there is no "${n}" in shelf.js`);
  if (bad.length) throw new Error("words.js: " + bad.join("; "));
}

// The small ones stand in the app: drawn by the same hand, then laid on its page.
function small(all) { wipe(); for (const m of all) lump(m); over.drawImage(lumpCanvas, 0, 0, W, H); wipe(); }

let ready = false;
stage.draw(async (t) => {
  if (!ready) { await Promise.all([LOGO && logo.decode(), ...[500, 600, 700, 800, 900].map((w) => document.fonts.load(`${w} 60px Say`)).concat(document.fonts.load("500 30px Code"))]); ready = true; tooWide(); }
  over.setTransform(Z, 0, 0, Z, 0, 0); over.globalAlpha = 1; flat(over); over.clearRect(0, 0, W, H); wipe();
  if (t < T.cake - .16) {
    const shade = floor(JOBS, t);
    if (t < T.app + .5) line(JOBS, t); if (t >= T.app) { small(app(t)); opening(t); pointer(t); } if (t < T.app + .5) start(t, shade);
  } else {
    const list = [{ ...JOBS.at(-1), at: 0, yaw: -.22, thing: FILM.yes.thing }, ...AFTER], shade = floor(list, t);
    if (t < T.press + .5) { small(app(t)); opening(t); pointer(t); }
    if (t >= T.name - .1 && t < T.again - .2) name(t);
    if (t < T.name + .1) { const grow = spring((t - T.cake + .02) * 1.15, 7, 6), leave = soft((t - T.name + .28) / .3); lump({ x: X, y: mix(Y + 360, Y, clamp(grow, 0, 1.2)) - pick(760, 1250) * leave, half: HALF * Math.max(.05, grow), a: THING[FILM.yes.thing], yaw: -.22 - TAU * (1 - clamp(grow, 0, 1.1)) + Math.sin(t) * .1, shade, ground: 1 - leave }); over.save(); over.globalAlpha = 1 - leave; if (t >= T.cake + .28) line([list[0], { ...list[1], at: T.cake + .28 }], t); over.restore(); }
    if (t >= T.again - .25) { const s = t - T.again, grow = spring((s + .2) * 1.15, 7, 6.5); const p = s < .3 ? { a: 0, b: 0, yaw: 0, squash: 0, now: list[2], s } : pose(list, t); lump({ x: X, y: Y, half: HALF * clamp(grow, .02, 1.3), ...p, shade, ...life(p, t) }); const said = FILM.again, n = Math.floor((s - .25) / .042), fade = 1 - soft((t - T.warn + .42) / .16); if (n > 0 && fade > 0) { over.save(); over.globalAlpha = fade; onBubble(said.slice(0, n), X, Y, UNIT * Math.min(1, grow), p.squash || 0, 0); over.restore(); } line(list.slice(2), t); if (t > T.warn + .5) { over.save(); over.globalAlpha = soft((t - T.warn - .75) / .3) * .9; text(over, FILM.name, X, pick(1010, 1490), pick(46, 60), 900, INK, "center", -.04); over.restore(); } }
  }
});

// The scenes. Each draws the whole picture at beat b, in a space of 1920 by 1080.
const film = document.getElementById("film"), W = 1920, H = 1080, ALL = innerWidth / W, page = film.getContext("2d"); film.width = innerWidth; film.height = innerHeight;
const sheet = Object.assign(document.createElement("canvas"), { width: film.width, height: film.height }), g = sheet.getContext("2d");
const fill = (c) => { g.fillStyle = c; g.fillRect(-W, -H, W * 3, H * 3); }, view = (x, y, zoom, turn, fn) => { g.save(); g.translate(W / 2, H / 2); g.scale(zoom, zoom); if (turn) g.rotate(turn); g.translate(-x, -y); fn(); g.restore(); };
const slam = (words, x, y, size, k, color, o = {}) => { if (k <= 0) return; put(g, x, y, mix(1.5, 1, out(k * 1.6)), 0, () => { g.globalAlpha = clamp(k * 6); say(g, words, 0, size * .34, size, color, { align: "center", ...o }); g.globalAlpha = 1; }); };
function bubble(words, x, y, size, k, { color = PAPER, ink = INK, side = -1 } = {}) { if (k <= 0) return; type(g, size, 600); const w = g.measureText(words).width + size * 1.2, h = size * 1.75, s = back(k); put(g, x, y, s, (1 - s) * .2 * side, () => { g.beginPath(); g.moveTo(side < 0 ? 14 : w * side - 0, 0); g.lineTo(side < 0 ? -size * .35 : size * .35, size * .42); g.lineTo(side < 0 ? size * .6 : -size * .6, -size * .1); g.closePath(); g.fillStyle = color; g.fill(); box(g, side < 0 ? 0 : -w, -h + size * .1, w, h, size * .62, color); say(g, words, (side < 0 ? 0 : -w) + size * .6, -h * .5 + size * .42, size, ink, { weight: 600 }); }); }

function nobodyDares(b) {
  fill(TOMATO); const zoom = path([[0, 1.95], [.3, 1, 2.2]], b), shy = clamp((b - 3.6) / 1), quake = b > 3.6 && b < 4.75 ? Math.sin(b * 38) * 7 * shy : 0, hover = path([[0, 0], [3.1, 1, .35], [4.75, 0, .3]], b);
  view(960, 540, zoom, 0, () => {
    const i = GROWS.findLastIndex(([at]) => now >= at), words = (j) => `Ship to ${GROWS[j][1].toLocaleString("en")} ${j ? "people" : "person"}`, sag = 26 * out((b - 4.9) / .5), long = (j) => g.measureText(words(j)).width + 150; type(g, 112, 700); const w = mix(long(Math.max(0, i - 1)), long(i), back((b - GROWS[i][0]) / .3));
    put(g, 960 + quake, 560 + sag, 1 + .045 * hover, quake * .0011, () => { lift(g, -w / 2, -130, w, 260, 130, blend(INK, COBALT, hover)); say(g, words(i), 0, 39, 112, PAPER, { align: "center" }); });
    if (b > 1.2) put(g, 960, 300, back((b - 1.2) / .6), 0, () => { lift(g, -230, -48, 460, 96, 48, PAPER, .5); dot(g, -180, 0, 14, TOMATO); say(g, FEATURE, -146, 17, 50, INK, { weight: 600 }); });
  });
  const at = path([[0, [2050, 1180]], [2.1, [1240, 610], 1], [4.75, [1560, 830], .5], [5.45, [2100, 1200], .55]], b), name = DOUBT.findLast(([t]) => b >= t)?.[1] ?? "You"; cursor(g, at[0] + quake, at[1], 1.7, { name, turn: -.25 * (1 - clamp((b - 2.1) / 1)) + 1.6 * clamp((b - 5.4) / .3), tag: INK, color: INK });
}
function garyFirst(b) {
  fill(INK); const roll = b - 6, r = mix(900, 330, out(roll / .9)); 
  for (let i = 0; i < 9; i++) { const a = i * .698 + roll * .16 - .4, k = back((roll - .06 * i) / .6); if (k > 0) put(g, 960 + Math.cos(a) * 1010, 540 + Math.sin(a) * 560, k, a * .3, () => { const c = [PINK, COBALT, BUTTER, MINT, TOMATO][i % 5]; if (i % 3 === 0) toggle(g, 0, 0, 300, 140, soft((roll - .5 - i * .12) / .4), { on: c, off: "#4a4468" }); else if (i % 3 === 1) face(g, 3 + i, 0, 0, 105); else { box(g, -130, -80, 260, 160, 36, c); for (let j = 0; j < 4; j++) box(g, -92 + j * 50, 50 - 100 * out((roll - .3 - j * .1) / .6) * (.35 + .22 * j), 34, 100 * out((roll - .3 - j * .1) / .6) * (.35 + .22 * j), 8, i % 2 ? PAPER : INK); } }); }
  face(g, 0, 1400, 540, r * .92, { smile: b > 7.5 ? 1 : 0, shut: b > 7.2 && b < 7.35, look: -1, turn: .06 * Math.sin(roll * 3) });
  FIRST.forEach(([at, w], i) => { const k = b - at; if (k < 0) return; g.save(); g.globalAlpha = clamp(k * 8); say(g, w, 190 - 160 * (1 - out(k / .5)), 380 + i * 210, 208, i === 1 ? TOMATO : PAPER); g.restore(); });
}
function onForGary(b) {
  if (b < 14) {
    fill(PINK); const zoom = path([[9, 1.75], [10.5, 1, .8], [12.7, 1.08, 1.4]], b), on = swing((b - 12) / .55), drop = path([[9, [560, 1120]], [9.25, [600, 560], .75]], b), held = b < 10.6; const w = 1240, h = 380;
    view(path([[9, 700], [10.5, 960, .8]], b), 560, zoom, 0, () => {
      const shine = { off: "#fff1f7", on: COBALT, word: "On for Gary", knob: (h2, r) => { if (b >= 10.2) face(h2, 0, 0, 0, r, { turn: on * 6.283 * (b < 12.6 ? 1 : 0), smile: b > 12.3 ? 1 : 0 }); } };
      toggle(g, 960, 560, w, h, on, shine);
      if (b < 10.2) put(g, drop[0] - 70, drop[1], 1, mix(.5, 0, soft((b - 9.25) / .75)), () => { face(g, 0, 0, 0, 156, { smile: 0 }); });
      if (held) put(g, b < 10.2 ? drop[0] - 70 : 530, b < 10.2 ? drop[1] : 560, 1, b < 10.2 ? mix(.5, 0, soft((b - 9.25) / .75)) : 0, () => handles(g, 330, 330, 6));
      if (b > 10.6) put(g, 960, 260, back((b - 10.6) / .5), 0, () => say(g, FEATURE, 0, 30, 104, INK, { align: "center" }));
      if (b > 11) for (let i = 0; i < 3; i++) dot(g, 960 + (i - 1) * 54, 560, 9 * back((b - 11 - i * .08) / .3) * (1 - clamp((b - 12) * 5)), "#f0a9c8");
    });
    const c = path([[9, [640, 1180]], [9.25, [590, 580], .75], [10.6, [1150, 860], .6], [11.35, [620, 640], .5], [12.45, [1500, 960], .7]], b); cursor(g, c[0], c[1], 1.9, { press: b < 10.4 || (b > 11.9 && b < 12.2) ? 1 : 0, turn: -.3 * Math.sin(clamp((b - 10.6) / .6) * 3.1) });
  } else {
    fill(COBALT); const paid = b >= 15.5, k = out((b - 14) / .6);
    put(g, path([[14, 960], [15.95, 610, .6]], b), 620 + 900 * (1 - k), 1, -.05 * (1 - k) - .035 * soft((b - 15.95) / .6), () => { phone(); say(g, FEATURE, -250, -345, 58, INK); lift(g, -262, -290, 524, 330, 40, FOG, 0); boot(0, -120, 1.25, spring((b - 14.4) / 1.6)); say(g, "Rubber boots", -250, 110, 44, INK, { weight: 600 }); say(g, "€39", 250, 110, 44, INK, { align: "right" });
      const press = b > 15.2 && b < 15.5; put(g, 0, 212, press ? .95 : 1, 0, () => { box(g, -262, -62, 524, 124, 62, blend(INK, "#12a472", soft((b - 15.5) / .25))); if (paid) tick(g, 0, 0, 46, (b - 15.5) / .6, PAPER); else say(g, PAY[0], 0, 19, 56, PAPER, { align: "center" }); }); });
    const c = path([[14, [1500, 1200]], [14.3, [1010, 850], .8], [15.95, [1290, 690], .6]], b); if (b < 15.95) cursor(g, c[0], c[1], 1.9, { name: GARY[0], tag: TOMATO, press: b > 15.2 && b < 15.5 ? 1 : 0 });
    if (b > 15.95) { face(g, 0, 1100, 740, 170 * back((b - 15.95) / .5), { shut: b > 16.6 && b < 16.72 }); const talk = b >= 17; if (talk) bubble(GARY[1], 1240, 590, 104, (b - 16.92) / .4); else if (b > 16.2) { bubble("      ", 1240, 590, 104, (b - 16.2) / .35); for (let i = 0; i < 3; i++) dot(g, 1338 + i * 48, 508 - 16 * Math.max(0, Math.sin(b * 9 - i * .9)), 17 * clamp((b - 16.35) * 6), "#aaa5c2"); } }
  }
}
function phone(h = 1250, w = 640) { box(g, -w / 2 - 18, -478, w + 36, h, 104, INK); box(g, -w / 2, -460, w, h - 36, 88, PAPER); box(g, -84, -440, 168, 40, 20, INK); }
function boot(x, y, s, k) { put(g, x, y + 60 * (1 - k), s, .1 * Math.sin(k * 6) * (1 - clamp(k)), () => { for (const [dx, c] of [[-58, "#d8432a"], [34, TOMATO]]) { g.save(); g.translate(dx, dx < 0 ? -8 : 4); g.beginPath(); g.roundRect(-38, -96, 70, 150, 16); g.fillStyle = c; g.fill(); g.beginPath(); g.moveTo(-38, 20); g.lineTo(32, 20); g.bezierCurveTo(90, 26, 100, 60, 96, 82); g.lineTo(-38, 82); g.closePath(); g.fill(); box(g, -42, 76, 142, 18, 8, INK); box(g, -44, -100, 82, 24, 10, BUTTER); g.restore(); } }); }

function crowd(b, have, zoom, { cx = 0, cy = 0, dance = 0, come = -9 } = {}) { // have(p) says since which beat a person has it, or Infinity
  view(cx, cy, zoom, 0, () => { const X = W / 2 / zoom + 60, Y = H / 2 / zoom + 60; for (const p of CROWD) { if (Math.abs(p.x - cx) > X || Math.abs(p.y - cy) > Y) continue; const k = b - have(p), lit = k >= 0, pop = lit ? 1 + .34 * Math.exp(-5 * k) * Math.sin(Math.min(k, .6) * 9) : .92, up = dance ? -16 * dance * Math.max(0, Math.sin((b - p.ring * .11) * 2.0944)) : 0, here = p.ring ? out((b - come - p.ring * .07) / .4) : 1, r = (p.ring ? 46 : 58) * pop * here; if (here <= 0) continue; g.globalAlpha = lit ? 1 : .5; if (zoom > 1.3 && p.ring < 1) face(g, 0, p.x, p.y + up, r); else g.drawImage(stamp(p.who, lit ? 1 : 0), p.x - r, p.y + up - r, r * 2, r * 2); } g.globalAlpha = 1; });
}
function slider(b, stops, y, { from = 0, press = 0 } = {}) { // the card with the slider. stops: [beat, step]
  let s = from; for (const [at, to] of stops) s = mix(s, to, swing((b - at + .3) / .55)); const i = Math.min(STEPS.length - 2, Math.floor(s)), pct = mix(STEPS[i], STEPS[i + 1], s - i), x = (n) => -640 + 1280 * n / (STEPS.length - 1);
  put(g, 960, y, 1, 0, () => { lift(g, -760, -150, 1520, 300, 64, PAPER, 1.4); say(g, FEATURE, -680, -52, 62, INK); say(g, `${pct < 1 && pct > 0 ? "<1" : Math.round(pct)}%`, 680, -38, 108, COBALT, { align: "right" }); box(g, -668, 34, 1336, 40, 20, FOG); box(g, -668, 34, x(s) + 688, 40, 20, COBALT); STEPS.forEach((v, n) => { if (n > 0) say(g, `${v}%`, x(n), 122, 30, n <= s + .1 ? INK : "#a7a2bd", { align: "center", weight: 600 }); }); dot(g, x(s), 60, 50, "#17122e22"); dot(g, x(s), 54, 48, PAPER); dot(g, x(s), 54, 30, COBALT); });
  cursor(g, 960 + x(s) + 8, y + 64, 1.7, { press, turn: -.12 });
}
function onePercent(b) {
  fill(SKY); const zoom = path([[18, 6], [18.05, 1.2, 1.3]], b); crowd(b, (p) => { const n = RINGS.findIndex((r) => p.ring <= r); return n < 0 ? Infinity : n < 1 ? -9 : DRAG[n - 1][0] + (p.ring - RINGS[n - 1] - 1) * .28 + p.late * .3; }, zoom, { cy: mix(0, 150, soft((b - 18.2) / 1)) / 1.1, come: 18.9 });
  if (b > 19) slider(b, DRAG, 850 + 460 * (1 - out((b - 19) / .6)), { press: 1 });
}
const ORDERS = (x) => 320 - 520 * x + 30 * Math.sin(x * 17), DROP = 29;
function goesWrong(b) {
  if (b < 30) {
    const bad = b >= DROP, x = clamp((b - 27) / 2) * .8 + clamp((b - DROP) / 1) * .16, y = (u) => u <= .8 ? ORDERS(u) : ORDERS(.8) + 620 * into((u - .8) / .16) ** .55, X = (u) => 1700 * u; fill(PAPER);
    const hx = X(x), hy = y(x); view(860, 60, 1 + .035 * (b - 27), 0, () => {
      g.strokeStyle = "#17122e0c"; g.lineWidth = 4; for (let i = -6; i < 9; i++) { g.beginPath(); g.moveTo(-900, i * 260); g.lineTo(3000, i * 260); g.stroke(); }
      const trace = (from, to, c) => { g.beginPath(); for (let u = from; u <= to + .001; u += .004) g.lineTo(X(Math.min(u, to)), y(Math.min(u, to))); g.strokeStyle = c; g.lineWidth = 26; g.lineCap = g.lineJoin = "round"; g.stroke(); };
      g.beginPath(); g.moveTo(X(0), 1500); for (let u = 0; u <= Math.min(x, .8); u += .004) g.lineTo(X(u), y(u)); g.lineTo(X(Math.min(x, .8)), 1500); g.fillStyle = "#2b3bff1c"; g.fill(); trace(0, Math.min(x, .8), COBALT); if (bad) trace(.8, x, TOMATO);
      dot(g, hx, hy, 34, bad ? TOMATO : COBALT); dot(g, hx, hy, 15, PAPER); const n = Math.round(bad ? 1204 - 373 * clamp(now - DROP) : 640 + 564 * clamp((now - 27) / 2)); put(g, Math.max(470, X(Math.min(x, .8)) - 30), y(Math.min(x, .8)) - 100, 1, 0, () => { type(g, 80, 700); const w = 470; lift(g, -w, -120, w, 128, 40, bad ? TOMATO : COBALT, .6); say(g, `${n.toLocaleString("en")} orders`, -w / 2, -28, 72, PAPER, { align: "center" }); });
    });
  } else { fill(TOMATO); slam(CRASH[0], 960, 480, 520, (b - 30) / .5, PAPER); if (b > 30.4) { g.globalAlpha = clamp((b - 30.4) * 5); say(g, CRASH[1], 960, 850, 96, INK, { align: "center" }); g.globalAlpha = 1; } }
}
function german(b) { // the button and its word. Later the word breaks in two and all is well
  fill(b < 40 ? BUTTER : MINT); const fixed = b > 40, words = PAY[2].filter((_, i) => b >= PAYS[1][i]).join(""), text = b < PAYS[0] ? PAY[0] : [PAY[1], words, b >= PAYS[2] ? PAY[3] : ""].filter(Boolean).join(" ");
  const steps = [PAYS[0], ...PAYS[1], PAYS[2]], last = steps.findLast((s) => b >= s) ?? 31, kick = Math.exp(-7 * (b - last)), size = 104; type(g, size, 700); const long = Math.max(620, g.measureText(text).width + 130), prev = german.w?.(last) ?? 620;
  const w = fixed ? mix(1790, 700, back((b - 42.5) / .5)) : mix(prev, long, back((b - last) / .3)), h = fixed ? mix(190, 290, back((b - 42.5) / .5)) : 190, tip = fixed ? 0 : .05 * spring((b - 35) / 1.4) * (b > 35 ? 1 : 0), top = fixed ? 0 : 0;
  put(g, 960, 540, path([[31, 1.12], [34.4, 1, .4], [42, 1], [43.3, 1.12, .8]], b), tip, () => {
    put(g, 0, -40, 1, 0, () => { phone(1500, 780); say(g, FEATURE, -330, -300, 74, INK); say(g, "Total", -330, -170, 62, "#8d88a6", { weight: 600 }); say(g, "€39", 330, -170, 62, INK, { align: "right" }); });
    put(g, 0, 40, 1 + .03 * kick, 0, () => { box(g, -w / 2, -h / 2 + top, w, h, 95, fixed && b > 43.5 ? "#12a472" : INK); if (fixed && b > 43.5) tick(g, 0, 0, 84, (b - 43.5) / .4, PAPER); else if (fixed && b >= 42.5) { say(g, "Zahlungspflichtig", 0, -14, 62, PAPER, { align: "center" }); say(g, "bestellen", 0, 66, 62, PAPER, { align: "center" }); } else say(g, fixed ? "Jetzt zahlungspflichtig bestellen" : text, 0, 35, size, PAPER, { align: "center" }); });
    say(g, "or pay with a card", 0, 290, 50, "#8d88a6", { align: "center", weight: 600 });
  });
  if (!fixed) { const c = path([[31, [1500, 1200]], [31.1, [1080, 620], .7]], b), shove = Math.max(0, w / 2 - 10); cursor(g, Math.max(c[0], b > 32.9 ? 960 + shove : 0), c[1] + 40 * soft((b - 32.9) / .3), 1.9, { name: "Uwe", tag: COBALT, turn: .5 * soft((b - 34.5) / .3) }); } else { const c = path([[42, [1500, 1250]], [42.6, [1060, 640], .7]], b); cursor(g, c[0], c[1], 1.9, { name: "Uwe", tag: COBALT, press: b > 43.35 && b < 43.6 ? 1 : 0 }); }
}
german.w = (at) => { const steps = [PAYS[0], ...PAYS[1], PAYS[2]], i = steps.indexOf(at); if (i <= 0) return 620; const t = steps[i - 1], words = PAY[2].filter((_, j) => t >= PAYS[1][j]).join(""); return Math.max(620, g.measureText([PAY[1], words].filter(Boolean).join(" ")).width + 130); };
function countries(b) {
  fill(MINT); const pull = swing((b - 38) / .7), offs = swing((b - 39.25) / .4), away = into((b - 41.5) / .5);
  const card = (i, k) => { const [name, color, ink] = LANDS[i], late = i === LATE, back2 = late ? blend(color, "#cfcadd", offs) : color; box(g, -270, -330, 540, 660, 60, back2); say(g, name, -204, -214, 88, ink); const n = late ? 25 : Math.round(25 + 12 * clamp((b - 38) / 3.5) * (.7 + .6 * hash(i, 5))); say(g, `${late && offs > .5 ? 0 : n}%`, -214, 20, 170, ink); const three = [1, 2, 3].map((j) => 1 + (i * 5 + j * 3) % (KINDS - 1)); three.forEach((who, j) => g.drawImage(stamp(who, late && offs > .5 ? 0 : 1), -222 + j * 78, 66, 104, 104)); toggle(g, -92, 246, 244, 104, late ? 1 - offs : 1, { on: color === COBALT ? TOMATO : color === TOMATO ? INK : COBALT, off: "#a7a2bd" }); };
  for (let i = LANDS.length - 1; i >= 0; i--) { if (i === LATE && pull > 0) continue; const k = out((b - 36 - (LANDS.length - 1 - i) * .16) / .6); if (k <= 0) continue; const slide = (b - 36) * -8; g.save(); g.translate(195 + i * 270 + slide + 120 * (1 - k) + (pull * (i < LATE ? -60 : 60)) , 520 - (i - 3) * 22 + 1100 * away + 1000 * (1 - k)); g.transform(.56, .16, 0, 1, 0, 0); card(i); g.restore(); }
  if (pull > 0) { const p = pull; g.save(); g.translate(mix(195 + LATE * 270 - 28, 960, p), mix(520, 470, Math.sin(p * 1.57)) - 120 * Math.sin(p * 3.1) + 1300 * away); g.scale(mix(1, 1.18, p), mix(1, 1.18, p)); g.transform(mix(.56, 1, p), mix(.16, 0, p), 0, 1, 0, 0); box(g, -270 + 10, -330 + 34 * p, 520, 660, 60, "#17122e22"); card(LATE); if (b < 39) handles(g, 540, 660, 5); g.restore(); }
  const c = path([[36.8, [1900, 1200]], [37, [1000, 580], .8], [38, [1050, 600], .7], [38.75, [890, 780], .4], [40, [1500, 1000], .8]], b); cursor(g, c[0], c[1] + 900 * away, 1.9, { press: (b > 37.9 && b < 38.7) || (b > 39.15 && b < 39.45) ? 1 : 0 });
  if (b > 40) { g.save(); g.translate(0, 700 * away); type(g, 116, 700); const w = g.measureText(WAITS).width + 130, k = back((b - 40) / .45); put(g, 960, 985, k, 0, () => { box(g, -w / 2, -92, w, 176, 88, INK); say(g, WAITS, 0, 36, 116, PAPER, { align: "center" }); }); g.restore(); }
}
function germanyToo(b) { fill(TOMATO); const on = swing((b - 44.28) / .4), k = out((b - 43.95) / .3); put(g, 960, 540, mix(1.3, 1, k), 0, () => toggle(g, 0, 0, 1500, 460, on, { off: "#ffb09f", on: INK, word: "Germany", knob: (h, r) => face(h, 11, 0, 0, r, { turn: on * 6.283 }) })); const c = path([[43.9, [700, 900]], [44, [560, 640], .25], [44.5, [1500, 1000], .5]], b); cursor(g, c[0], c[1], 2, { press: b > 44.2 && b < 44.4 ? 1 : 0 }); }
function numbers(b) { const i = COUNT.findLastIndex(([at]) => b >= at), [at, w, ground, ink] = COUNT[i]; fill(ground); const k = (b - at); put(g, 960, 540, mix(1.35, 1, out(k / .4)) + .05 * k, 0, () => say(g, w, 0, 270, 800, ink, { align: "center", weight: 800, tight: -.05 })); box(g, 0, 1010, W * (STEPS.length ? mix([.25, .5, .75][i], [.5, .75, .99][i], out(k / .5)) : 0), 70, 0, ink === INK ? TOMATO : BUTTER); }
function everybody(b) { fill(COBALT); crowd(b, (p) => 47.95 + p.ring * .1 + p.late * .12, .92, { dance: soft((b - 49.4) / .6) }); if (b > 49) { const k = back((b - 49) / .5); type(g, 190, 700); const w = g.measureText("Everybody.").width + 190; put(g, 960, 540, k, 0, () => { lift(g, -w / 2, -150, w, 300, 150, PAPER, 1.5); say(g, "Everybody.", 0, 62, 190, INK, { align: "center" }); }); } }
const TILES = [ // [x, y, w, h, ground, what moves in it], on a grid of 12 by 6
  [0, 0, 4, 3, PINK, (b, w, h) => toggle(g, 0, 0, w * .66, w * .22, soft(Math.abs(((b / 1.5) % 2) - 1) * 3 - 1), { off: PAPER })],
  [4, 0, 3, 3, BUTTER, (b, w, h) => face(g, 0, 0, 0, h * .36, { shut: (b % 1.5) < .12, turn: .12 * Math.sin(b * 2.0944) })],
  [7, 0, 5, 3, PAPER, (b, w, h) => { g.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60 * out((b - 51.6) / 1.4); g.lineTo(-w * .4 + w * .8 * u, h * .28 - h * .55 * u - h * .05 * Math.sin(u * 19)); } g.lineWidth = 20; g.lineCap = g.lineJoin = "round"; g.strokeStyle = COBALT; g.stroke(); }],
  [0, 3, 3, 3, COBALT, (b, w, h) => tick(g, 0, 0, h * .34, (b - 52.5) / .6, COBALT, PAPER)],
  [3, 3, 5, 3, INK, (b, w, h) => say(g, `${Math.round(100 * out((b - 52) / 1.6))}%`, 0, h * .2, Math.min(h * .58, w * .34), PAPER, { align: "center", weight: 800 })],
  [8, 3, 4, 3, MINT, (b, w, h) => [12, 5, 18, 9].forEach((who, i) => { const k = back((b - 52.7 - i * .15) / .4); if (k > 0) { const r = Math.min(h * .2, w * .15) * k; g.drawImage(stamp(who, 1), (i - 1.5) * w * .2 - r, -r - 12 * Math.max(0, Math.sin(b * 4.189 - i)), r * 2, r * 2); } })],
];
function wall(b) { fill(TOMATO); const fall = clamp((b - 56.4) / .6); view(960, 540, path([[51, 1.25], [51.02, 1, 2.2], [54, .94, 2]], b), 0, () => TILES.forEach(([x, y, w, h], i) => { const [, , , , c, what] = TILES[(i + Math.max(0, Math.floor(b - 53)) * 2) % 6]; const k = back((b - 51 - i * .2) / .5); if (k <= 0) return; const u = 152, px = 48 + (x + w / 2) * u, py = 84 + (y + h / 2) * u; put(g, px, py + 1500 * into(fall * 1.3 - .05 * i), k, .5 * into(fall) * (i % 2 ? 1 : -1), () => { const ww = w * u - 24, hh = h * u - 24; box(g, -ww / 2, -hh / 2, ww, hh, 56, c); what(b, ww, hh); }); })); }
const WIDE = ["ultra-condensed", "extra-condensed", "condensed", "semi-condensed", "normal", "semi-expanded", "expanded", "extra-expanded", "extra-expanded"], AT = [57, 57.5, 57.8, 58.1, 58.4, 58.5, 58.67, 58.83, 59];
function name(b) {
  fill(INK); const all = [...NAME], size = (i) => 235 + i * 20 + (i ? 0 : 60), set = (i, k) => { g.fontStretch = WIDE[Math.min(8, Math.floor(i * k + .001))]; g.font = `800 ${size(i)}px Any`; g.letterSpacing = "0px"; }, widths = all.map((c, i) => { set(i, 1); return g.measureText(c).width + 8; }), total = widths.reduce((a, w) => a + w), hitk = b >= 59.5 ? Math.exp(-5 * (b - 59.5)) : 0; let x = -total / 2;
  put(g, 960, 610 - 170 * swing((b - 60.2) / .7), Math.min(1, 1640 / total) * (1 + .05 * hitk), 0, () => all.forEach((c, i) => { const k = b - AT[i]; if (k > 0) { set(i, clamp(.3 + k * 2.4)); g.fillStyle = b < 59.5 ? PAPER : BUTTER; g.textAlign = "left"; g.fillText(c, x, 0 + 220 * (1 - out(k / .35)) ** 2); } x += widths[i]; })); g.fontStretch = "normal";
  if (b > 60.4) { g.globalAlpha = clamp((b - 60.4) * 4); say(g, TAG, 960, 625 + 40 * (1 - out((b - 60.4) / .6)), 104, PAPER, { align: "center", weight: 600 }); g.globalAlpha = 1; }
  if (b > 61.5) { const k = back((b - 61.5) / .5); face(g, 0, 480, 1080 - 215 * k + 30, 195, { smile: b < 62.6 ? 1 : 0, shut: b > 64.4 && b < 64.55, look: b > 63 ? 1 : 0 }); bubble(GARY[2], 720, 900, 104, (b - 62.4) / .4); }
}
const SCENES = [[0, nobodyDares], [6, garyFirst], [9, onForGary], [18, onePercent], [27, goesWrong], [31, german], [36, countries], [42, german], [44, germanyToo], [45, numbers], [48, everybody], [51, wall], [57, name]];
const QUICK = [[.2, 2.2], [9.2, 10.1], [10.5, 11.3], [18, 19.8], [29, 30], [36, 37.4], [38, 38.7], [41.5, 42], [56.4, 57]]; // the camera or many things move fast here: blurred over half a picture's time
let now = 0; // the beat of the picture itself. Counting numbers go by it, or they would smear
const ready = Promise.all(["700 60px Funnel", "600 60px Funnel", "800 60px Funnel", "800 60px Any"].map((f) => document.fonts.load(f)));
stage.draw(async (t) => {
  await ready; const b = now = t / BEAT + 1e-4, scene = SCENES.findLast(([at]) => b >= at)[1], many = QUICK.some(([a, z]) => b >= a && b < z) ? 6 : 1;
  for (let i = 0; i < many; i++) { g.setTransform(ALL, 0, 0, ALL, 0, 0); g.globalAlpha = 1; scene(b + i / many / 60); page.globalAlpha = 1 / (i + 1); page.drawImage(sheet, 0, 0); } page.globalAlpha = 1;
});

// The window, the camera, the messages, the roof and the words. Rooms are in js/rooms.js, times and words in js/words.js.
const film = document.getElementById("film"), SCALE = innerWidth / W, g = film.getContext("2d"); film.width = innerWidth; film.height = innerHeight;
const TALL = HEAD + ROOM, BARE = 60, EDGE = 14, IDS = Object.keys(FLATS), ORDER = IDS.slice().sort((a, z) => FLATS[a].open - FLATS[z].open);
const HIGH = { "3B": [0, 3, "4A"], "3C": [1, 3, "4B"], "2B": [0, 2, "3A"], "2C": [1, 2, "3B"], "2A": [0, 1, "2A"], "3A": [1, 1, "2B"], "1": [0, 0, "1"] }; // the tall house: two flats on each of four floors, still everybody above whom they bother
const place = (id) => { const [c, f] = pick(FLATS[id].at, HIGH[id]); return { x: c * (PANE + GAP), y: (3 - f) * (TALL + GAP), w: id === "1" ? GROUND : PANE, h: TALL }; };
const around = (list) => { const r = list.map(place), x = Math.min(...r.map((p) => p.x)), y = Math.min(...r.map((p) => p.y)); return { x, y, w: Math.max(...r.map((p) => p.x + p.w)) - x, h: Math.max(...r.map((p) => p.y + p.h)) - y }; };
const HOME = place("2B"), PILL = { x: HOME.x + PANE / 2 - 205, y: HOME.y + TALL / 2 - 46, w: 410, h: 92 };
const between = (a, z, k) => Object.fromEntries(Object.keys(a).map((n) => [n, mix(a[n], z[n], k)]));
function frame(b) { // the inside of the window: it grows whenever a pane opens
  let r = PILL, list = []; for (const id of ORDER) { const at = FLATS[id].open; if (b < at) break; list = [...list, id]; r = between(r, around(list), out((b - at) / 1.3)); } return r;
}
const TWO = around(["2A", "2B", "2C", "3A", "3B", "3C"]), WHOLE = around(IDS);
function target(names) { // what the camera wants: [x, y, zoom]
  const [n] = names; if (n === "pill") return [PILL.x + PILL.w / 2, PILL.y + PILL.h / 2, pick(2.5, 2.1)];
  if (n === "house") return [WHOLE.x + WHOLE.w / 2, WHOLE.y + WHOLE.h / 2 - 190, pick(.54, .62)]; if (n === "side") return [WHOLE.x + WHOLE.w / 2 - pick(1050, 0), WHOLE.y + WHOLE.h / 2 - pick(160, 850), pick(.42, .5)];
  if (n === "1") return [WHOLE.x + WHOLE.w / 2 + 10, WHOLE.y + WHOLE.h - 236, pick(1.42, 1.3)];
  const r = n === "all" ? { ...TWO, y: TWO.y - BARE, h: TWO.h + BARE } : names.length > 1 ? { ...around(names), y: around(names).y - BARE, h: around(names).h + BARE } : around(names), one = names.length === 1 && n !== "all"; return [r.x + r.w / 2, r.y + r.h / 2, Math.min((one ? pick(1700, 1010) : pick(1760, 1010)) / r.w, (one ? 1010 : pick(1000, 1600)) / r.h)];
}
function camera(b) { let now = target(VIEW[0][1]); for (const [at, names, long] of VIEW) if (b >= at) { const z = target(names), k = long ? swing((b - at) / long) : 1; now = [mix(now[0], z[0], k), mix(now[1], z[1], k), now[2] * (z[2] / now[2]) ** k]; if (names[0] !== "pill") now[2] *= 1 + .006 * clamp(b - at - long, 0, 6); } return now; }
const lively = (id, b) => b >= SONG ? 1 : b >= HUSH ? 0 : b >= (id === "2B" ? 7 : FLATS[id].open + (id === "3B" ? 1 : .6)) ? 1 : 0, night = (b) => swing((b - SAT + .6) / 1.6);
function bubble(x, y, words, k, app) { // a message; x, y is its lower left corner, or lower right for the app's own
  if (k <= 0) return; const size = fit(g, words, 31, PANE - 96, 600), w = wide(g, words, size, 600) + 48, h = 66; put(g, x, y, back(k), 0, () => { const l = app ? -w : 0; box(g, l, -h + 5, w, h, 26, "#17132b2e"); box(g, l, -h, w, h, 26, app ? LEAF : WHITE); shape(g, app ? LEAF : WHITE, app ? [[-34, -8], [-6, 14], [-10, -26]] : [[34, -8], [6, 14], [10, -26]]); say(g, words, l + 24, -21, size, INK); });
}
function flat(id, b) {
  const p = place(id), f = FLATS[id], dark = night(b); g.save(); g.translate(p.x, p.y); g.beginPath(); g.roundRect(0, 0, p.w, p.h, 12); g.clip();
  if (b < f.open) { g.fillStyle = "#241f42"; g.fillRect(0, 0, p.w, p.h); g.restore(); return; }
  g.fillStyle = "#2b2550"; g.fillRect(0, 0, p.w, HEAD); const label = pick(id, HIGH[id][2]); say(g, label, 18, 33, 28, WHITE, { weight: 800 }); say(g, f.who, 18 + wide(g, label, 28, 800) + 14, 33, 26, "#b9b3e6", { weight: 500 }); dot(g, p.w - 28, HEAD / 2, 8, lively(id, b) && b < SONG ? "#ff6a48" : LEAF);
  g.save(); g.translate(0, HEAD); g.beginPath(); g.rect(0, 0, p.w, ROOM); g.clip(); ROOMS[id](g, b, lively(id, b), dark); g.restore();
  SAID.forEach(([who, at, until, words, app]) => { if (who === id && b < until) bubble(app ? p.w - 22 : id === "1" ? pick(1100, 770) : 22, id === "1" ? 180 : p.h - 28, words, Math.min((b - at) / .7, (until - b) / .25), app); }); g.restore();
}
function sky(b, [cx, cy, z]) {
  const n = night(b), p = g.createLinearGradient(0, 0, 0, H); p.addColorStop(0, blend(DAY[0], NIGHT[0], n)); p.addColorStop(1, blend(DAY[1], NIGHT[1], n)); g.fillStyle = p; g.fillRect(0, 0, W, H);
  if (n > 0) { g.globalAlpha = n; for (let i = 0; i < 70; i++) dot(g, W * hash(i, 1), pick(900, 1500) * hash(i, 2), 1.4 + 2 * hash(i, 3), "#d9d4ff"); const mx = pick(260, 890); dot(g, mx, 190, 74, "#fff3c4"); dot(g, mx - 24, 172, 13, "#f1dfa0"); dot(g, mx + 26, 214, 9, "#f1dfa0"); g.globalAlpha = 1; }
  else for (let i = 0; i < 4; i++) { const x = ((hash(i, 7) * 2400 + b * 9 - cx * .12) % 2400 + 2400) % 2400 - 240, y = 130 + pick(230, 480) * i; box(g, x, y, 270, 62, 31, "#ffffff99"); box(g, x + 60, y - 36, 130, 80, 40, "#ffffff99"); }
}
function street(b) { // the houses next door, seen only from far away
  const low = WHOLE.y + WHOLE.h + EDGE + 6; g.fillStyle = "#0d0a28"; g.fillRect(-6000, low, 14000, 2400);
  [[-3080, 820, 640], [-2120, 700, 420], [-1300, 900, 560], [2190, 760, 700], [3100, 900, 500]].forEach(([x, w, h], i) => { box(g, x, low - h, w, h + 20, 14, "#211a55"); shape(g, "#2d2470", [[x - 40, low - h + 6], [x + w + 40, low - h + 6], [x + w * .5, low - h - 220]]); for (let c = 0; c < 3; c++) for (let r = 0; r < Math.floor(h / 230); r++) { const lit = hash(i * 9 + c, r) > .45, bob = lit && b > NEXT[0] ? 6 * beat(b) : 0; box(g, x + 60 + c * (w - 100) / 3, low - h + 70 + r * 220, (w - 240) / 3, 120, 8, lit ? "#ffd98a" : "#191445"); if (lit) { dot(g, x + 60 + c * (w - 100) / 3 + (w - 240) / 6, low - h + 140 + r * 220 - bob, 24, "#5a3a6e"); box(g, x + 60 + c * (w - 100) / 3 + (w - 240) / 6 - 34, low - h + 160 + r * 220 - bob, 68, 30 + bob, 14, "#5a3a6e"); } } });
}
function roof(b, r) { // it lands on the title bar, and the window is a house
  const k = (b - ROOF) / .9; if (k <= 0) return; const drop = k < 1 ? -1500 * (1 - into2(k)) : -26 * Math.abs(Math.sin((k - 1) * 5)) * Math.exp(-3.2 * (k - 1)), y = r.y - BARE - EDGE + 8 + drop, l = r.x - 110, w = r.w + 220;
  box(g, l + w * .7, y - 400, 150, 260, 8, "#8a3a2a"); box(g, l + w * .7 - 18, y - 420, 186, 44, 8, "#a94a36");
  if (k > 1) for (let i = 0; i < 5; i++) { const s = ((b * .16 + i / 5) % 1); g.globalAlpha = .55 * (1 - s) * clamp((k - 1) * 2); dot(g, l + w * .7 + 75 + 60 * Math.sin(s * 5 + i) + 170 * s, y - 440 - 420 * s, 34 + 70 * s, "#cfc8ff"); g.globalAlpha = 1; }
  g.save(); g.beginPath(); g.moveTo(l, y); g.lineTo(l + 330, y - 330); g.quadraticCurveTo(l + 345, y - 345, l + 370, y - 345); g.lineTo(l + w - 370, y - 345); g.quadraticCurveTo(l + w - 345, y - 345, l + w - 330, y - 330); g.lineTo(l + w, y); g.closePath(); g.clip(); g.fillStyle = "#ff6a48"; g.fillRect(l, y - 350, w, 360);
  for (let j = 0; j < 6; j++) for (let i = -1; i < 25; i++) { g.beginPath(); g.arc(l + i * 96 + (j % 2) * 48, y - 345 + j * 58, 48, 0, Math.PI); g.fillStyle = (i + j) % 3 ? "#f05a3a" : "#ff7d5c"; g.fill(); } g.restore();
  const cx = l + w / 2; dot(g, cx, y - 165, 104, "#a93a22"); dot(g, cx, y - 165, 86, "#ffe08a"); box(g, cx - 5, y - 251, 10, 172, 0, "#a93a22"); box(g, cx - 86, y - 170, 172, 10, 0, "#a93a22"); box(g, l - 10, y - 14, w + 20, 30, 12, "#c2432a");
}
const into2 = (x) => clamp(x) ** 2;
function house(b) {
  const r = frame(b), k = clamp((b - 2.6) / 1.1), dark = night(b), deep = mix(18, 60, k), shut = 46 * (1 - k) + 26 * k, top = BARE * swing((b - 2.7) / 1), x = r.x - EDGE, y = r.y - top - EDGE * (top / BARE), w = r.w + EDGE * 2, h = r.h + top + EDGE * (1 + top / BARE);
  for (const [grow, a] of [[1.6, "0e"], [1, "14"], [.45, "18"]]) box(g, x + 10 - 12 * grow, y + deep * grow, w - 20 + 24 * grow, h, shut + 14 * grow, "#17132b" + a); box(g, x, y, w, h, shut, INK);
  if (top > 1) { g.globalAlpha = clamp((b - 3) / .6); ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => dot(g, x + 34 + i * 32, y + top / 2 + 4, 10, c)); const m = MANY.filter(([at]) => b >= at).at(-1), text = b >= SAT ? WHEN : APP; say(g, text, x + w / 2, y + top / 2 + 15, 29, WHITE, { weight: 700, align: "center" }); if (m && b < SEND + 1) put(g, x + w - 40, y + top / 2 + 5, back((b - m[0]) / .5) * .3 + .7, 0, () => { box(g, -70, -21, 92, 42, 21, "#ff6a48"); say(g, `${m[1]}`, -24, 11, 30, WHITE, { weight: 800, align: "center" }); }); g.globalAlpha = 1; }
  g.save(); g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, 14); g.clip(); if (b > 2.6) { const list = ORDER.filter((id) => { const p = place(id); return p.x < r.x + r.w && p.y < r.y + r.h && p.x + p.w > r.x && p.y + p.h > r.y; }); list.forEach((id) => flat(id, b)); }
  if (k < 1) { g.globalAlpha = 1 - clamp((b - 2.6) / .5); box(g, r.x, r.y, r.w, r.h, 46, INK); const s = back((b - .2) / .7); dot(g, PILL.x + 46, PILL.y + 47, 13 * s + 3 * beat(b, 3), LEAF); say(g, FIRST, PILL.x + 80, PILL.y + 59, fit(g, FIRST, 40, 306, 700), WHITE, { weight: 700 }); g.globalAlpha = 1; } g.restore();
}
function words(b, cam) {
  const see = (x, y) => [CX + (x - cam[0]) * cam[2], CY + (y - cam[1]) * cam[2]];
  if (b < 4) { const [x, y] = see(PILL.x + PILL.w * .72, PILL.y + 62), k = swing((b - .7) / 1.5), o = swing((b - 2.8) / .8); cursor(g, mix(pick(1650, 940), x, k) + 500 * o, mix(pick(1000, 1600), y, k) + 700 * o, 1.7, b > CLICK - .15 && b < CLICK + .25 ? 1 : 0); }
  const c = Math.min((b - HUSH - .3) / .8, (SEND + .9 - b) / .4); if (c > 0) { g.globalAlpha = clamp(c) * .5; g.fillStyle = INK; g.fillRect(0, 0, W, H); g.globalAlpha = 1; const s = out(c), n = Math.floor(PLAN.length * clamp((b - TYPE[0]) / (TYPE[1] - TYPE[0]))), [plan, ps] = laid(g, PLAN, pick(65, 76), pick(1268, 850), pick(2, 4), 700), BW = pick(1380, 980), BH = 300 + (plan.length - 1) * ps * 1.2, top = -BH / 2, SX = BW / 2 - 150, SY = top + BH - 62;
    put(g, CX, CY + 90 * (1 - s), .9 + .1 * s, 0, () => { g.globalAlpha = clamp(c * 2); box(g, -BW / 2, top + 10, BW, BH, 44, "#17132b40"); box(g, -BW / 2, top, BW, BH, 44, WHITE); say(g, TO, 56 - BW / 2, top + 72, 34, "#7b74a8", { weight: 500 }); let left = n; plan.forEach((l, i) => { const t = l.slice(0, Math.max(0, left)), w = wide(g, t, ps, 700), y = top + 168 + i * ps * 1.2; say(g, t, 56 - BW / 2, y, ps, INK, { weight: 700 }); if (left >= 0 && (left <= l.length || i === plan.length - 1) && b < SEND && (n < PLAN.length || b % 1 < .5)) box(g, 56 - BW / 2 + w + 8, y - 60, 6, 70, 3, LEAF); left -= l.length + 1; });
      const p = b > SEND - .15 && b < SEND + .25 ? .94 : 1; put(g, SX, SY, p, 0, () => { box(g, -106, -40, 212, 80, 40, n < PLAN.length ? "#d8f5e8" : LEAF); say(g, GO, 0, 14, fit(g, GO, 40, 180, 700), INK, { weight: 700, align: "center" }); }); g.globalAlpha = 1; });
    const k = swing((b - 55) / 1.5), o = swing((b - SEND - .4) / .6); cursor(g, mix(W + 80, CX + SX + 10, k) + 500 * o, mix(H + 70, CY + SY + 2, k) + 600 * o, 1.7, p01(b, SEND)); }
  const d = Math.min((b - SAT + .4) / .4, (SONG + .1 - b) / .3); if (d > 0) { g.globalAlpha = clamp(d) * .72; g.fillStyle = NIGHT[0]; g.fillRect(0, 0, W, H); g.globalAlpha = clamp(d * 2); const [day, ds] = laid(g, WHEN, 212, pick(1760, 960), pick(1, 2), 800); put(g, CX, CY + 60, 1.12 - .12 * back((b - SAT + .4) / .7), 0, () => day.forEach((l, i) => say(g, l, 0, (i - (day.length - 1) / 2) * ds * 1.05, ds, WHITE, { weight: 800, align: "center" }))); g.globalAlpha = 1; }
  if (b > NAME[0]) { const at = pick(112, 76), room = pick(830, 930), ts = Math.min(...[TAG[1], TAG[2]].map((l) => fit(g, l, pick(56, 66), room, 600))); if (LOGO) { const k = out((b - NAME[0]) / .8), z = Math.min(pick(760, 860) / logo.width, pick(150, 190) / logo.height); g.globalAlpha = k; g.drawImage(logo, at, pick(460, 420) - logo.height * z + 40 * (1 - k), logo.width * z, logo.height * z); g.globalAlpha = 1; } else rise(NAME[1], at, pick(440, 420), fit(g, NAME[1], pick(126, 160), room, 800), (b - NAME[0]) / .8, 800); rise(TAG[1], at + 4, pick(540, 530), ts, (b - TAG[0]) / .8, 600); rise(TAG[2], at + 4, pick(608, 610), ts, (b - TAG[0] - .3) / .8, 600); }
  if (b > NEXT[0]) { const k = back((b - NEXT[0]) / .7); put(g, pick(112, 76), pick(742, 712), k, 0, () => { const ns = fit(g, NEXT[1], 44, pick(700, 790), 700), w = wide(g, NEXT[1], ns, 700) + 124; box(g, 0, -46, w, 92, 46, INK); g.lineWidth = 3; g.strokeStyle = "#6a5cc8"; g.stroke(); dot(g, 50, 0, 13 + 3 * beat(b, 3), LEAF); say(g, NEXT[1], 84, 15, ns, WHITE, { weight: 700 }); }); }
}
const p01 = (b, at) => b > at - .15 && b < at + .25 ? 1 : 0, rise = (words, x, y, size, k, weight) => { if (k <= 0) return; g.save(); g.beginPath(); g.rect(x - 20, y - size * 1.05, 1000, size * 1.4); g.clip(); say(g, words, x, y + size * 1.3 * (1 - out(k)), size, WHITE, { weight }); g.restore(); };
const OPEN = 4; // how many pictures long the shutter stays open while the camera travels: panes and the dark lines between them would flicker
const moving = (b) => VIEW.some(([at, , long]) => long && b > at && b < at + long * .95) || ORDER.some((id) => b > FLATS[id].open && b < FLATS[id].open + .6), logo = new Image(), ready = Promise.all([document.fonts.load("700 60px Park"), LOGO && Object.assign(logo, { src: `assets/${LOGO}` }).decode()]);
stage.draw(async (t) => {
  await ready; const b0 = t / BEAT + 1e-4, many = moving(b0) ? OPEN * 7 : 1, cut = VIEW.find(([at, , long]) => !long && at > b0)?.[0] ?? 1e9;
  if (many === 1) picture2(b0, b0); else { sum.width = film.width; sum.height = film.height; for (let i = 0; i < many; i++) { picture2(Math.min(cut - 1e-3, b0 + i / many * OPEN / 60 / BEAT), b0); s2.globalAlpha = 1 / (i + 1); s2.drawImage(film, 0, 0); } g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sum, 0, 0); }
  g.setTransform(SCALE, 0, 0, SCALE, 0, 0); words(b0, camera(b0));
});
const sum = document.createElement("canvas"), s2 = sum.getContext("2d");
function picture2(b) {
  const cam = camera(b), mess = b > MESS && b < HUSH ? 1 : 0, jolt = mess * 7 * beat(b, 4); g.setTransform(SCALE, 0, 0, SCALE, 0, 0); sky(b, cam); g.save(); g.translate(CX + jolt * Math.sin(Math.floor(b) * 2.4), CY - jolt); g.scale(cam[2], cam[2]); g.translate(-cam[0], -cam[1]); if (b > ROOF - 1) street(b); if (b > ROOF) roof(b, frame(b)); house(b); g.restore();
}

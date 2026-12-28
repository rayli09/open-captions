// One world: a phone at night, its tiles, the sun, and a wall of tiles in the morning. y is up, and tiles lie on the plane z = 0.
const film = document.getElementById("film"), W = 1920, page = film.getContext("2d"); film.width = innerWidth; film.height = innerHeight;
const G = 1.14, lerp = (a, z, k) => a.map((v, i) => mix(v, z[i], k)), hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
const HOURS = [ // [beat, sky below, sky above, light from the sky, light of the sun, glow of the tiles, height of the sun]
  [0, "#3a2a66", "#141433", [.2, .2, .36], [.42, .36, .62], .74, -.9], [16, "#33265f", "#10112e", [.17, .18, .34], [.38, .34, .62], .72, -.9], [44, "#1d1b45", "#080a1f", [.13, .15, .3], [.3, .3, .58], .7, -.9],
  [52, "#33315f", "#0c1030", [.16, .17, .32], [.34, .3, .5], .62, -.8], [60, "#b8627a", "#28305f", [.26, .24, .36], [.7, .42, .4], .42, -.55], [68, "#ffb070", "#6d7fc4", [.4, .38, .46], [1, .66, .42], .12, -.1], [84, "#ffd9a3", "#8cc3f0", [.52, .54, .6], [.86, .68, .5], .06, .5], [140, "#ffe3bd", "#97cdf5", [.54, .56, .62], [.84, .7, .54], .06, .8],
];
function hour(b) { let i = HOURS.findLastIndex(([at]) => b >= at); const a = HOURS[i], z = HOURS[Math.min(i + 1, HOURS.length - 1)], k = soft((b - a[0]) / Math.max(1, z[0] - a[0])); return { low: lerp(hex(a[1]), hex(z[1]), k), high: lerp(hex(a[2]), hex(z[2]), k), sky: lerp(a[3], z[3], k), sunlight: lerp(a[4], z[4], k), glow: mix(a[5], z[5], k), sun: mix(a[6], z[6], k) }; }
const SLOTS = { users: [0, 0], mail: [-.57, -G], mum: [.57, -G], server: [-.57, -2 * G], fiji: [.57, -2 * G], no: [-.57, -3 * G], no2: [.57, -3 * G] }, TOP = 1.32; // places on the phone, from the wide tile down
const people = (b) => b < 4 ? "?" : b < 12.4 ? "1" : b < ONE + .4 ? "0" : GROWS.findLast(([at]) => b >= at + .4)?.[1] ?? "1", FLIPS = [12, ONE, ...GROWS.map(([at]) => at)];
let now = 0;
function tile(name, x, y, z, { ax = 0, ay = 0, az = 0, s = 1, floor = 0, extra = "", glow = null, dark = 1 } = {}) {
  const [w, h] = size(name), m = M.mul(M.put(x, y, z, s), M.turn(ax, ay, az)), up = Math.max(0, z - floor), sd = .42 / (1 + up * 1.6) * dark; if (floor !== null && sd > .02) shadow(M.mul(M.put(x + .05 + up * .35, y - .09 - up * .6, floor + .012, s), M.turn(0, 0, az)), w * (Math.abs(Math.cos(ay)) || .1), h * Math.max(.12, Math.abs(Math.cos(ax))), .24, .1 + up * .3, sd);
  return () => solid(m, w, h, .17, .25, picture(name, now * BEAT, extra), { glow: glow ?? light.glow });
}
const flip = (b, at) => { const k = clamp((b - at) / .8); return k <= 0 || k >= 1 ? 0 : k < .5 ? -Math.PI / 2 * (k * 2) ** 2 : Math.PI / 2 * (1 - k) * 2 * (1 - (k - .5)); }; // the face changes while one sees only its edge
function users(b, x, y, z, o = {}) { const at = FLIPS.findLast((f) => b >= f) ?? -9, k = clamp((b - at) / .8), a = flip(b, at); return tile("users", x, y, z + .55 * Math.sin(k * Math.PI), { ...o, ax: a + (o.ax || 0), extra: people(Math.max(b, 0)) }); }
function bubble(id, words, x, y, z, k, { size: px = .4, color = "#ffffff", ink = COAL, glow = .35, typed = 1 } = {}) { // a question, on a tile of its own
  if (k <= 0) return () => {}; const g = document.createElement("canvas").getContext("2d"); g.font = "700 100px Bri"; g.letterSpacing = "-2px"; const w = Math.ceil((g.measureText(words).width / 100 + 1.25) * px * 50) / 50, h = px * 1.85, s = back(k), n = Math.round(words.length * clamp(typed));
  const t = face("ask" + id, w, h, 380, n, (c, W2, H2) => { c.fillStyle = color; c.fillRect(0, 0, W2, H2); const s2 = px * 100; c.font = `700 ${s2}px Bri`; c.letterSpacing = `${-s2 * .02}px`; c.textAlign = "left"; c.fillStyle = ink; const full = c.measureText(words).width, x0 = (W2 - full) / 2; c.fillText(words.slice(0, n), x0, H2 * .5 + s2 * .34); if (typed < 1) c.fillRect(x0 + c.measureText(words.slice(0, n)).width + 2, H2 * .2, 3, H2 * .6); });
  return () => solid(M.mul(M.put(x, y, z, s), M.turn(0, 0, (1 - s) * .15)), w, h, .13, h * .46, t, { glow });
}
const wide = (words, px) => { const g = page; g.font = "700 100px Bri"; g.letterSpacing = "-2px"; const w = Math.ceil((g.measureText(words).width / 100 + 1.25) * px * 50) / 50; g.letterSpacing = "0px"; return w; };
const clock = (b) => b < 16 ? "23:47" : b >= 52 ? (b >= 68 ? "06:04" : DAWN) : NIGHT.findLast(([at]) => b >= at)?.[3] ?? "23:47";
function phone(b, h, y) { const c = clock(b), t = face("phone", 2.72, 5.72, 330, c + "|" + Math.round(b * 2), (g, w, hh) => { g.fillStyle = "#0b0c14"; g.fillRect(0, 0, w, hh); g.save(); g.beginPath(); g.roundRect(10, 10, w - 20, hh - 20, 36); g.clip(); const s = g.createLinearGradient(0, 0, 0, hh), css = (v, k) => `rgb(${v.map((x) => Math.round(clamp(x * k) * 255))})`; s.addColorStop(0, css(h.high, 1.25)); s.addColorStop(1, css(h.low, 1.1)); g.fillStyle = s; g.fillRect(0, 0, w, hh); say(g, c, 26, 42, 21, "#fff", "left", 700); bar(g, w / 2 - 24, 20, 48, 14, 7, "#0b0c14"); bar(g, w - 48, 28, 24, 12, 4, "#ffffffcc"); bar(g, w / 2 - 34, hh - 21, 68, 4, 2, "#ffffffb0"); g.restore(); });
  shadow(M.put(.25, y - .35, -.55), 2.72, 5.72, .46, .7, .45); solid(M.put(0, y, -.3), 2.72, 5.72, .3, .46, t, { glow: .55, shine: .7 }); }

function start(b) { // one tile, very large
  const pull = swing((b - 15.2) / 2.2), near = b < 9 ? 0 : 1; look({ to: [mix(0, -2.0, pull), mix(TOP + .25, -.62, pull), 0], far: mix(mix(6.9, 6.3, soft(b / 14)), 12.4, pull), tilt: mix(-.08, .06, pull), turn: mix(.16 - .02 * b, -.2, pull), open: .5 });
  const list = []; if (pull > 0) { gl.depthMask(true); phone(b, light, -.55); }
  const k = clamp((b - 3.2) / .9), hello = b < 3.2 ? null : users(b, 0, TOP, .02 + 2.4 * (1 - out(k)), { ax: -5.2 * (1 - out(k)), floor: pull > .02 ? 0 : null }); if (hello) list.push(hello);
  list.push(bubble("q", ASK, 0, TOP + 1.18 + 3 * swing((b - 15) / 1.2), .1, clamp((b + .8) / .6), { size: .258, typed: clamp(.42 + b * .24) })); list.push(bubble("not", NOT_ME, .9, TOP - .98 - 8 * swing((b - 15) / 1.2), .25, (b - 8.6) / .55, { size: .3, color: BLUE, ink: "#ffffff", glow: .55 })); list.forEach((f) => f());
}
const LEFT = -4.35; // where the questions stand
function night(b) {
  const near = swing((b - 51.5) / 4), off = swing((b - 62.6) / .5) - swing((b - 63.4) / .6) * 0; look({ to: [mix(-2.0, -.55, near), mix(-.62, .55, near), 0], far: mix(12.4 - .035 * (b - 17), 7.9, near), tilt: mix(.06, -.05, near), turn: mix(-.2 + .009 * (b - 17), .2, near) + .012 * Math.sin(b * .5), open: .5 });
  phone(b, light, -.55); const list = [users(b, 0, TOP, .02)];
  NIGHT.forEach(([at, , name]) => { const [x, y] = SLOTS[name], k = clamp((b - at - 2.35) / .75); if (k > 0) { const f = 1 - out(k), hop = name === "no" ? out((b - NO + .3) / .9) : 0; list.push(tile(name, x - 1.6 * f - 1.75 * hop, TOP + y + .4 * f + 2.0 * hop, .02 + 3.2 * f + 1.2 * hop, { ax: 1.2 * f, ay: -2.4 * f, az: .5 * f + .12 * hop, s: 1 + .3 * hop, glow: hop ? .75 : null })); } });
  const line = (b - 0); NIGHT.forEach(([at, words], i) => { const k = (b - at) / .5; if (k <= 0) return; const later = NIGHT.filter(([a]) => b > a && a > at).map(([a]) => swing((b - a) / .55)).reduce((s, v) => s + v, 0), w = wide(words, .38), gone = swing((b - 50.4) / 1.1), y = -1.75 + later * .88; if (later > 3.4) return; list.push(bubble("n" + i, words, -1.78 - w / 2 - 7 * gone, y, .1 - later * .16, clamp(k) * (1 - soft(later - 2.4)), { size: .38, glow: mix(.55, .1, clamp(later * .42)), typed: clamp((b - at) / 1.5 + .25) })); });
  if (b > 59.6) list.push(bubble("isme", IS_ME, -2.3, .95, .5, (b - 59.7) / .5, { size: .3, color: BLUE, ink: "#ffffff", glow: .5 })); list.forEach((f) => f());
}
// the wall of the morning: rows of four small tiles' width, over and over
const ROWS = [["bars", "oslo", "coffee", "stars", "bugs", "sun"], ["up", "sale", "lagos", "dog", "mumbuys", "rate"], ["heart", "hot", "users", "lima", "berlin"], ["sun", "rate", "stars", "bugs", "bars", "oslo"], ["mail", "berlin", "up", "coffee", "sale", "heart"]];
const WALL = (() => { const list = []; [ROWS[3], ROWS[4], ...ROWS, ROWS[0], ROWS[1]].forEach((mid, j) => { const more = ROWS[(j + 2) % 5].map((n) => n === "users" ? "stars" : n), r = [...more, ...mid, ...more]; let x = 0; const units = r.reduce((n, t) => n + TILES[t][0], 0); r.forEach((name, i) => { const c = TILES[name][0]; list.push({ name, x: (x + c / 2 - units / 2) * G, y: (4 - j) * G, i: list.length }); x += c; }); }); const u = list.find((t) => t.name === "users"); return list.map((t) => ({ ...t, x: t.x - (t.y === u.y ? u.x : 0), far: Math.hypot(t.x - u.x, t.y - u.y) })); })();
const board = () => { const c = light.low.map((v, i) => mix(v, 1, .3)); solid(M.put(0, 0, -1), 60, 40, 1, .3, face("board", 1, 1, 64, "b", (g, w, h) => { g.fillStyle = "#ffe2bd"; g.fillRect(0, 0, w, h); }), { glow: .3, shine: 0 }); };
function wall(b, from, { nos = 9999, gone = 9999 } = {}) { const list = []; WALL.forEach((t) => { const k = t.name === "users" ? 1 : clamp((b - from - t.far * .55) / .8), f = 1 - out(k); if (k <= 0) return; const w = b >= nos ? clamp((b - nos - t.far * .16) / .8) : 0, turned = t.name !== "users" && w >= .5 && b < nos + 5 - 1.2 + t.far * .1, w2 = clamp((b - nos - 4 - t.far * .12) / .8), a = w > 0 && w < 1 ? flip(w * .8, 0) : w2 > 0 && w2 < 1 ? flip(w2 * .8, 0) : 0, g2 = into(clamp((b - gone - (7 - Math.min(t.far, 7)) * .14) / .85)), name = b >= nos && w >= .5 && w2 < .5 && t.name !== "users" ? (t.i % 2 ? "no" : "no2") : t.name, up = .02 + 1.3 * f + .5 * Math.sin(Math.PI * (w % 1)) + .5 * Math.sin(Math.PI * (w2 % 1)) + .5 * g2; if (g2 >= 1) return;
  if (t.name === "users") list.push(users(b, t.x, t.y, up, { s: 1 - g2 })); else if (name !== t.name && TILES[t.name][0] === 2) { list.push(tile(name, t.x - G / 2, t.y, up, { ax: a })); list.push(tile(name === "no" ? "no2" : "no", t.x + G / 2, t.y, up, { ax: a })); } else list.push(tile(name, t.x, t.y, up, { ax: a + .9 * f, s: (1 - .75 * f) * (1 - g2), az: .5 * g2 * (t.i % 2 ? 1 : -1) })); }); return list; }
const into = (x) => clamp(x) ** 3;
function morning(b) {
  if (b < 76) { const k = swing((b - 64.5) / 2.4); look({ to: [mix(-.55, 0, k), mix(.55 - TOP, 0, k), 0], far: mix(7.9, 12.5, k) + .1 * (b - 68), tilt: mix(-.05, .32, k), turn: mix(.2 + .012 * Math.sin(32.25), .28 - .03 * (b - 68), k), roll: 0, open: .5 }); }
  else if (b < 80) look({ to: [2.1 - .1 * (b - 76), .5, 0], far: 7.2 - .14 * (b - 76), tilt: .62, turn: -.5, roll: .12, open: .5 }); // no flight along the wall: rows of light and dark that slide past flicker
  else look({ to: [-1.9 + .1 * (b - 80), .1, 0], far: 7.2 - .14 * (b - 80), tilt: .5, turn: .55, roll: -.1, open: .5 });
  board(); wall(b, b < 76 ? 65.4 : 50).forEach((f) => f());
}
function closeups(b) { const [at, name] = CLOSE.findLast(([a]) => b >= a), k = b - at, i = CLOSE.findIndex(([a]) => a === at), t = WALL.filter((x) => x.name === name).sort((p, q) => p.far - q.far)[0]; look({ to: [t.x, t.y, .1], far: 4.35 - .16 * k, tilt: [.2, -.12, .22, .1][i], turn: [-.35, .32, .28, -.3][i] * (1 - .16 * k), roll: [.05, -.05, .04, -.04][i], open: .5 }); board(); const push = .12 * Math.exp(-4 * k); wall(b, 50).forEach((f) => f()); }
function chorus(b) { const all = swing((b - 107) / 3); look({ to: [0, 0, 0], far: b < 100 ? mix(5.2, 7.8, out((b - 92) / 7)) : mix(10.5, 15.2, all), tilt: b < 100 ? .1 : mix(.42, .15, all), turn: b < 100 ? .12 - .03 * (b - 92) : mix(-.34 + .02 * (b - 100), 0, all), open: .5 }); board(); const list = wall(b, 50, { nos: 100, gone: 109.6 }); if (b < 100 && b > 95.6) list.push(bubble("again", NIGHT[4][1], 0, -1.18, .6, (b - 95.8) / .5, { size: .29, color: BLUE, ink: "#ffffff" })); list.forEach((f) => f()); }
const LAND = [112, 113, 114, 115, 116, 117, 117.7, 118.4, 119.2, 120];
function name(b) {
  const on = swing((b - 120.6) / 1); look({ to: [0, mix(.35, -.5, on), 0], far: mix(15, 14.2, soft((b - 112) / 8)), tilt: .16, turn: .1 * Math.cos((b - 112) * .12), open: .5 }); board(); const list = [];
  LAND.forEach((at, i) => { const k = clamp((b - at + .55) / .7); if (k <= 0) return; const f = 1 - out(k), hop = b > 120 ? .5 * Math.max(0, Math.sin((b - 120 - i * .12) * 2.6)) * Math.exp(-(b - 120) * .55) * (b - 120 - i * .12 > 0 ? 1 : 0) : 0; list.push(tile("letter" + i, (i - 4.5) * 1.1, .55, .02 + 5 * f + hop, { ax: -1.6 * f, az: (i % 2 ? .8 : -.8) * f, ay: f })); });
  if (b > 121) list.push(bubble("tag", TAG, 0, -.72, .02, (b - 121) / .5, { size: .4, color: COAL, ink: "#ffffff", glow: .2 }));
  if (b > 123.4) { const f = 1 - out((b - 123.4) / .9); list.push(users(b, -1.75, -2.1, .02 + 4 * f, { ax: -2 * f, s: 1.3 })); } if (b > 125.4) list.push(bubble("not2", NOT_ME, 1.75, -2.1, .15, (b - 125.4) / .5, { size: .38, color: BLUE, ink: "#ffffff" })); list.forEach((f) => f());
}
const SCENES = [[0, start], [17.4, night], [BAND + .5, morning], [84, closeups], [92, chorus], [111.6, name]], CALM = [[4.6, 8.6], [9.4, 12], [13, 15.2], [53, 56.8], [58.2, 59.6], [60.4, 62.6], [122.4, 123.4], [126.2, 128], [129, 140]];
const ready = Promise.all(["600 60px Bri", "700 60px Bri", "800 60px Bri"].map((f) => document.fonts.load(f))), DRAFT = innerWidth < 1900;
stage.draw(async (t) => {
  await ready; now = t / BEAT + 1e-4; const scene = SCENES.findLast(([at]) => now >= at)[1], many = CALM.some(([a, z]) => now >= a && now < z) ? 2 : DRAFT ? 5 : 12;
  for (let i = 0; i < many; i++) { const b = now + i / many * .7 / 60 / BEAT * (many > 2 ? 1 : .5), h = hour(b); light = { ...h, ground: h.low.map((v, j) => v * .3 * (1 - h.glow) + h.sky[j] * .4), sun: [-.42, .5, .76] }; backdrop({ low: h.low, high: h.high, sunc: [.55, .3, .12].map((v) => v * soft((h.sun + .8) / .9)), at: [-.55, h.sun, .13] }); scene(b); page.globalAlpha = 1 / (i + 1); page.drawImage(gl3, 0, 0, film.width, film.height); } page.globalAlpha = 1;
});

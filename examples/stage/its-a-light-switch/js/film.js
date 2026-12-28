// ---------------------------------------------------------------- the shots
const sub = (a, b) => a.map((x, i) => x - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, rad = (x) => x * Math.PI / 180;
const go = (a, b, p) => a.map((x, i) => mix(x, b[i], p));
// a soft box: where, half its width, half its height (it looks at `aim`), how bright
const box = (p, wide, high, c, aim = [0, 0, 0]) => { const f = norm(sub(aim, p)), r = norm(cross(Math.abs(f[1]) > .95 ? [0, 0, 1] : [0, 1, 0], f)), u = cross(f, r); return [p, r.map((x) => x * wide), u.map((x) => x * high), Array.isArray(c) ? c : [c, c * 1.02, c * 1.08]]; };
const NONE = [[0, 0, 9], [0, 0, 0], [0, 0, 0], [0, 0, 0]], UP = -.38, DOWN = .38;
let N = 0;
const plate = ({ eye, at, fov = 30, roll = 0, focus, open = .006, flip = UP, boxes = [], plate = [.80, .79, .76], wall = [.05, .05, .055], sky = [0, 0, 0], paper = 0, amb = 0, gloss = .10, coat = .04, spp = 5, tagged = 0 }) => {
  const l = [...boxes]; while (l.length < 4) l.push(NONE);
  shoot(SWITCH, { eye, at, lens: [rad(fov), roll, focus ?? Math.hypot(...sub(at, eye)), open], flip, Lp: l.map((x) => x[0]), Lu: l.map((x) => x[1]), Lv: l.map((x) => x[2]), Lc: l.map((x) => x[3]), plate, wall, sky, paper, amb, gloss, coat, spp, tagged, seed: N % 64 });
};
const SUN = norm([.62, .42, .35]), LOW = norm([.18, .075, -1]);
const town = (o) => shoot(TOWN, { lens: [rad(o.fov ?? 40), 0, 0, 0], seed: N % 64, late: .5, dave: 0, stars: 0, dusk: 0, wave: [0, -9, 0, 0], ...o });
const land = (o) => shoot(LAND, { lens: [rad(o.fov ?? 40), 0, 0, 0], seed: N % 64, spp: 3, flip: UP, day: 1, sea: 0, size: 3, now: N / 24, foot: [0, 0, 0], sun: SUN, ...o });
const screens = (o) => shoot(SCREENS, { lens: [rad(o.fov ?? 40), rad(o.roll ?? 0), 0, 0], seed: N % 64, on: 1, ...o });
const flick = (s, at, from = UP, to = DOWN) => mix(from, to, ease((s - at + .12) / .24));   // the lever snaps over
const G = Object.assign(document.createElement("canvas"), { width: X, height: Y }).getContext("2d"), font = (c, size, weight = 500) => { c.font = `${weight} ${size}px Sans`; c.letterSpacing = -size * .02 + "px"; };
const put = (c, text, x, y, colour, align = "left") => { c.fillStyle = colour; c.textAlign = align; c.fillText(text, x, y); };
const slab = (c, x, y, w, h, r, colour) => { c.fillStyle = colour; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const clear = () => { G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1; G.fillStyle = "#000"; G.fillRect(0, 0, X, Y); };
const WARM = [.62, .50, .28], room = (k) => ({ paper: 1, wall: WARM, amb: .27 * k, boxes: [box([-.8, 1.9, 2.2], .5, .5, [2.9 * k, 2.4 * k, 1.8 * k])] });

function inbox(s) {   // mails pour in, the number runs
  clear(); const n = Math.floor(out(s / 3, 1.2) * 15) + 9; for (let i = 0; i < 9; i++) { const k = n - i, y = 176 + i * 104 - (1 - out((s / 3 * 34) % 1, 2)) * 0; slab(G, 60, y, 1180, 92, 18, i % 2 ? "#141c2c" : "#1a2438"); G.fillStyle = ["#ff6a4d", "#4da3ff", "#ffd24d", "#5de08a"][k % 4]; G.beginPath(); G.arc(118, y + 46, 26, 0, 7); G.fill(); font(G, 42, 600); put(G, MAILS[k % MAILS.length], 176, y + 61, "#fff"); font(G, 30); put(G, i ? `${i} min` : "now", 1206, y + 57, "#8fa3c4", "right"); }
  font(G, 74, 700); put(G, "Inbox", 60, 122, "#fff"); slab(G, 1310, 176, 550, 924, 30, "#e8322a"); font(G, 188, 700); put(G, (4000 + n * 37).toLocaleString("en-US"), 1585, 660, "#fff", "center"); font(G, 58, 600); put(G, "unread", 1585, 760, "#ffd2cc", "center");
}
function meeting(s, left) {
  clear(); PEOPLE.forEach((p, i) => { const x = 30 + (i % 3) * 625, y = 24 + Math.floor(i / 3) * 348, talk = Math.floor(s * 2) * 4 % 9 === i; if (left && i !== 4) return; const c = ["#3a5fb0", "#8a4fa8", "#3b8f73", "#8a4fa8", "#c2683a", "#b8902f", "#4a7a9c", "#a84a5c", "#39404f"][i];
    slab(G, x, y, 610, 334, 26, talk ? "#8dff9c" : "#10141c"); slab(G, x + 8, y + 8, 594, 318, 20, c); G.save(); G.beginPath(); G.roundRect(x + 8, y + 8, 594, 318, 20); G.clip(); const bob = talk ? Math.sin(s * 18) * 7 : 0; G.fillStyle = "#ffffffd8"; G.beginPath(); G.arc(x + 305, y + 142 + bob, 62, 0, 7); G.fill(); G.beginPath(); G.ellipse(x + 305, y + 336 + bob * .5, 140, 118, 0, 0, 7); G.fill(); G.restore();
    if (left) return; font(G, 32, 600); slab(G, x + 24, y + 270, G.measureText(p).width + 34, 48, 12, "#000a"); put(G, p, x + 41, y + 305, "#fff"); });
  if (left) { slab(G, 690, 566, 540, 104, 52, "#0b0d12"); font(G, 50, 600); put(G, "You’re on mute", 960, 636, "#fff", "center"); }
}
function chat(s) {
  clear(); const n = Math.min(CHAT.length, 1 + Math.floor(s / 3 * CHAT.length * .8)), all = CHAT.slice(0, n); let y = 1040; font(G, 74, 600);
  for (let i = n - 1; i >= 0 && y > -100; i--) { const [t, side] = all[i], w = G.measureText(t).width + 100, k = i === n - 1 ? out((s / 3 * CHAT.length * .8 % 1) * 2.4) : 1; y -= 150 * k; G.globalAlpha = k; slab(G, side ? X - 90 - w : 90, y, w, 128, 60, side ? "#2378ea" : "#a9b4c4"); put(G, t, side ? X - 40 - w : 140, y + 88, side ? "#fff" : "#020408"); G.globalAlpha = 1; }
}
function app(s) {   // the product: one clock, three things, one switch
  clear(); slab(G, 90, 60, 1740, 960, 70, "#0e1526"); const off = (i) => ease((s - 1.5 - i * .5) / .3); const late = s > 1.4; font(G, 250, 600); put(G, late ? "6:00" : "5:59", 190, 350, "#fff"); font(G, 60); put(G, off(2) > .5 ? "Nightly is on. Work is off." : "Nightly", 200, 450, "#92a4c8");
  ["Inbox", "Meetings", "Chat"].forEach((t, i) => { const y = 530 + i * 150, k = off(i); slab(G, 190, y, 1540, 128, 40, "#1a2540"); font(G, 66, 600); G.globalAlpha = 1 - .5 * k; put(G, t, 250, y + 87, "#fff"); G.globalAlpha = 1; font(G, 46); if (k > .5) put(G, "until 9:00", 1470, y + 81, "#92a4c8", "right"); slab(G, 1520, y + 24, 150, 80, 40, k > .5 ? "#3a4766" : "#ff9f43"); G.fillStyle = "#fff"; G.beginPath(); G.arc(mix(1630, 1560, k), y + 64, 32, 0, 7); G.fill(); });
}
const T_ = Object.assign(document.createElement("canvas"), { width: 1040, height: 312 }).getContext("2d");
function label() { T_.fillStyle = "#b3201c"; T_.fillRect(0, 0, 1040, 312); T_.font = "700 230px Sans"; T_.letterSpacing = "26px"; T_.textAlign = "center"; T_.fillStyle = "#fbeeea"; T_.fillText("WORK", 533, 238); }

//             beats, what is seen (s: beats since the shot began, k: 0 to 1 over the shot); it gives back how it is printed
const STUDIO = { plate: [.17, .17, .18], wall: [.02, .02, .023], coat: .22, gloss: .055, spp: 7 }, LOW_KEY = { expose: 1.6, glow: .28 };   // in the dark it is lacquer; in the light it is plastic
const SHOTS = [
  [4, (s, k) => (plate({ ...STUDIO, flip: DOWN, eye: go([-.62, 1.02, .42], [-.36, 1.0, .5], k), at: go([-.26, .5, 0], [-.10, .44, 0], k), fov: 27, roll: -.5, boxes: [box(go([-1.3, 1.5, -.10], [-.9, 1.15, .10], ease(k)), .02, .5, 20 * ease(s / 1.6)), box(go([1.5, -.2, .9], [-.1, -.9, .95], ease(k)), .05, .9, 4 * ease(s / 1.6))] }), LOW_KEY) ],
  [3.5, (s, k) => (plate({ ...STUDIO, flip: DOWN, eye: go([.40, .52, .34], [.30, .42, .30], k), at: [0, .335, .02], fov: 24, open: .012, roll: .2, boxes: [box(go([-1.2, .8, .30], [.7, 1.2, .34], ease(k)), .06, .5, 2.4), box([1.2, .2, .08], .03, .5, 2), box(go([-1.5, .3, .8], [-.5, -.2, .9], ease(k)), .06, .9, 4)] }), LOW_KEY) ],
  [3.5, (s, k) => (plate({ ...STUDIO, flip: DOWN, eye: go([1.0, -.16, .30], [.92, .06, .42], k), at: [0, .03, .08], fov: 25, open: .010, boxes: [box(go([-.5, 1.1, .4], [-.3, .7, .6], k), .4, .06, 8), box([-1.2, 0, .22], .03, .9, 8)] }), LOW_KEY) ],
  [3, (s, k) => (plate({ ...STUDIO, flip: DOWN, eye: go([-.12, -1.0, .24], [.02, -.95, .30], k), at: [0, -.1, .02], fov: 32, open: .012, focus: .82, boxes: [box(go([-1, .6, .16], [1, .8, .16], ease(k)), .04, .7, 9)] }), LOW_KEY) ],
  [3, (s, k) => (plate({ ...STUDIO, flip: DOWN, eye: go([.62, -.85, .36], [.5, -.92, .44], k), at: [.14, -.38, 0], fov: 28, roll: .45, open: .010, boxes: [box(go([.95, -1.3, -.02], [1.15, -.8, .10], ease(k)), .03, .6, 15), box(go([-1.4, .3, .85], [-.3, .9, .95], ease(k)), .05, .9, 4)] }), LOW_KEY) ],
  [3, (s, k) => (plate({ ...STUDIO, spp: 16, flip: DOWN, eye: go([-.34, .22, .56], [-.18, .16, .44], k), at: [0, .05, .14], fov: 24, open: .020, focus: go([.50], [.33], k)[0], boxes: [box([.7, .8, .22], .05, .4, 6), box([-1, -.3, .3], .03, .5, 2), box(go([1.3, -.2, 1], [.5, -.6, 1], ease(k)), .06, .8, 4)] }), LOW_KEY) ],
  [2, (s, k) => (plate({ ...STUDIO, eye: [0, -.12, 3.0 - .1 * k], at: [0, 0, 0], fov: 32, boxes: [box([0, 1.5, .28], .7, .06, 13 * (1 - .4 * k))], flip: flick(s, 1.95, DOWN, UP) }), LOW_KEY) ],
  [3.5, (s) => (plate({ eye: [.12, .05, 3.5 - s * .12], at: [0, 0, 0], fov: 36, ...room(s < .12 ? .5 : s < .3 ? .2 : 1) }), { glow: .2, expose: 1 }) ],
  [3.5, (s) => { const on = s < 3 ? 1 : .0; plate({ eye: go([.34, .02, 1.45], [.26, -.02, 1.25], s / 3.5), at: [.02, -.06, .02], fov: 32, tagged: 1, open: .01, flip: flick(s, 3), ...room(on) }); return { glow: .2, expose: 1 }; } ],
  [4, (s) => { inbox(Math.min(s, 3)); upload(2, G); screens({ eye: go([-.9, .8, 2.7], [-.5, .85, 2.35], s / 3), at: [.1, .60, 0], fov: 48, roll: -2, on: off(s, 3) }); } ],
  [4, (s) => { meeting(s, s >= 1.75); upload(2, G); screens({ eye: go([.9, 1.0, 2.6], [.5, .95, 2.4], s / 3), at: [-.05, .62, 0], fov: 50, roll: 2, on: off(s, 3.5) }); } ],
  [4, (s) => { chat(Math.min(s, 3)); upload(2, G); screens({ eye: go([-.6, .5, 2.6], [-.3, .6, 2.3], s / 3), at: [0, .62, 0], fov: 52, roll: -3, on: off(s, 3) }); } ],
  [6, (s, k) => { town({ eye: go([2.5, 1.6, 8.5], [2.3, 2.1, 7.8], k), at: go([0, 6.4, 0], [0, 7.2, 0], k), fov: 50, dusk: .6 * (1 - ease((s - 4.6) / 1)), late: .62, wave: [0, Math.floor(clamp((s - 1.5) / 3.5) * 28) / 28 * 12, 0, 0], stars: ease((s - 4.8) / 1) }); return { expose: .9 }; } ],
  [6, (s, k) => { town({ eye: go([14, 13, 26], [12, 12, 24], k), at: go([0, 2.5, 0], [0, 8.6, 0], ease((s - 1.5) / 4.2)), fov: 42, dusk: .5 * (1 - ease((s - 3.4) / 1.3)), late: .34, wave: [1, s < 1 ? -9 : Math.floor((s - 1) * 4) / 4 * 9 * (.4 + s * .25), 0, 0], stars: ease((s - 3.8) / 1.4) }); return { expose: 1 }; } ],
  [4.5, (s, k) => { const d = 1 - ease((s - 2.5) / .35); land({ eye: go([5.4, .5, 13.5], [1.6, .75, 10.2], out(k, 1.6)), at: go([0, 2.5, 0], [0, 2.7, 0], k), fov: 42, day: d, flip: flick(s, 2.5) }); return { expose: mix(1.1, .42, d), glow: mix(.4, .15, d) }; } ],
  [4.5, (s, k) => { const d = 1 - ease((s - 2.5) / .35); land({ eye: go([-3.6, .45, 9.6], [-1.1, .8, 7.6], out(k, 1.6)), at: go([.8, 1.7, 0], [.7, 1.8, 0], k), fov: 42, sea: 1, sun: LOW, foot: [0, .25, 0], day: d, flip: flick(s, 2.5) }); return { expose: mix(1.1, .40, d), glow: mix(.4, .15, d) }; } ],
  [3, (s, k) => { town({ eye: go([9, 10, 20], [1.9, 8.7, 6.2], k ** 2.2), at: go([1.4, 8.0, 0], [.30, 8.5, 0], k ** 1.4), fov: mix(38, 24, k), late: 0, dave: 1, stars: 1 }); return { expose: 1.1 }; } ],
  [5, (s, k) => { town({ eye: go([.5, 8.45, 3.4], [.4, 8.5, 3.0], ease(k)), at: [.10, 8.57, 0], fov: 8.5, late: 0, dave: off(s, 2.8), stars: 1 }); return { expose: 1.2 }; } ],
  [5, (s) => { app(s); upload(2, G); screens({ eye: go([-.5, .9, 2.5], [.1, .9, 2.25], ease(s / 4)), at: [0, .88, 0], fov: 46 }); } ],
  [7, (s) => { const on = s < 5 ? 1 : 0; plate({ eye: [.92, .04, 3.25 - s * .035], at: [.92, 0, 0], fov: 30, open: .004, wall: [.80, .79, .77], amb: .42 * on, flip: flick(s, 5), boxes: on ? [box([-.9, 1.7, 1.8], .5, .5, [2.2, 2.1, 2.0])] : [box([-.9, .9, .10], .03, .6, 5 * ease((s - 5) / 1))] }); return { glow: .15, expose: 1.05 }; } ],
  [5, (s) => { const on = s < 2 ? 0 : 1; plate({ eye: [.12, .05, 3.5 - s * .06], at: [0, 0, 0], fov: 36, tagged: 1, flip: flick(s, 2, DOWN, UP), ...room(on) }); return { glow: .2, expose: 1 }; } ],
];
const off = (s, at) => s < at ? 1 : .16 * Math.exp(-(s - at) * 9);   // a lamp cools down for a moment
const STARTS = SHOTS.reduce((a, [d]) => [...a, a.at(-1) + d], [0]);

function speak(q, s) {
  for (const [shot, a, b, text] of SAID) { if (shot !== q || s < a || s >= b) continue; const big = q > 6, k = out((s - a) / (big ? .3 : .9)); W.globalAlpha = big ? 1 : k * (1 - ease((s - b + .35) / .35)); font(W, big ? 104 : 64, big ? 600 : 500);
    if (q === 7 || q === 8 || q === 20 || (q > 11 && q < 16)) { W.shadowColor = "#000a"; W.shadowBlur = 40; } put(W, text, 110, 968 + (1 - k) * (big ? 24 : 0), "#fff"); W.shadowBlur = 0; W.globalAlpha = 1; }
  if (q === 19) { const dark = s >= 5, k = out(s / .9), j = out((s - 1.2) / .9), c = dark ? "#f3efe6" : "#191817"; W.globalAlpha = k; font(W, 268, 700); W.letterSpacing = "-12px"; put(W, NAME, 800, 570 + 30 * (1 - k), c); W.globalAlpha = j; font(W, 76, 500); put(W, LINE, 814, 692 + 20 * (1 - j), c); W.globalAlpha = 1; }
}
const ready = Promise.all([400, 500, 600, 700].map((x) => document.fonts.load(`${x} 90px Sans`))).then(() => { label(); upload(3, T_); });
stage.draw(async (t) => {
  await ready; N = Math.round(t * FPS); const b = N / FPS / BEAT; let q = 0; while (q + 1 < SHOTS.length && b >= STARTS[q + 1] - 1e-6) q++; const s = b - STARTS[q];
  W.setTransform(1, 0, 0, 1, 0, 0); W.clearRect(0, 0, X, Y); const how = SHOTS[q][1](s, s / SHOTS[q][0]) ?? {}; speak(q, s); print(N, { under: q > 8 && q < 14 ? 1 : 0, ...how });
});

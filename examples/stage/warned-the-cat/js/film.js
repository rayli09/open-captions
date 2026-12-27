// ---------------------------------------------------------------- when everything happens, in seconds

const T = { send: 2.55, van: 3, cat: 11, home: 17.25, app: 19.6, ask: 22.0, press: 23.55, pizza: 23.7, name: 25.5, dog: 27.75, warn: 29.75, end: 32 };
const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); }, out = (x) => 1 - (1 - clamp(x)) ** 3;
const spring = (x, wild = 11, calm = 6) => x <= 0 ? 0 : 1 - Math.exp(-calm * x) * Math.cos(wild * x);
const THING = { bubble: 0, van: 1, carton: 2, key: 3, plug: 4, letter: 5, cat: 6, router: 7, cone: 8, mug: 10, cactus: 11, pizza: 12, house: 13 };
const INK = "#17152a", CREAM = "#fff6e6";

// ---------------------------------------------------------------- the jobs: what it turns into, on which colour, and the line under it

const JOBS = [
  { at: -9, thing: "bubble", ground: "#2f59e8", ink: CREAM, yaw: 0 },
  { at: 3, thing: "van", ground: "#83c9f4", ink: INK, yaw: .42, say: "Booked the van.", more: "Friday at eight. Two people, one piano." },
  { at: 5, thing: "carton", ground: "#f9c3cd", ink: INK, yaw: -.5, say: "Ordered forty boxes.", more: "The strong ones. You own books." },
  { at: 6.5, thing: "key", ground: "#1c6a55", ink: CREAM, yaw: -.25, say: "Told the landlord.", more: "Politely." },
  { at: 8, thing: "plug", ground: "#ef5230", ink: CREAM, yaw: .38, say: "Moved the electricity.", more: "Both meters read, both ends on." },
  { at: 9.5, thing: "letter", ground: "#f6b83c", ink: INK, yaw: -.3, say: "Forwarded the post.", more: "Even the bills. Sorry." },
  { at: 11, thing: "cat", ground: "#c9b7f3", ink: INK, yaw: .12, say: "Warned the cat." },
  { at: 13.5, thing: "router", ground: "#1b2552", ink: CREAM, yaw: .35, say: "Got the internet in.", more: "Before the sofa." },
  { at: 14.75, thing: "cone", ground: "#9bd8c5", ink: INK, yaw: .6, say: "Saved you a space." },
  { at: 15.75, thing: "mug", ground: "#f8d552", ink: INK, yaw: -.35, say: "Packed the good mug last." },
  { at: 16.5, thing: "cactus", ground: "#f7906f", ink: INK, yaw: .2, say: "Watered him." },
  { at: T.home, thing: "house", ground: "#30357c", ink: CREAM, yaw: -.5, say: "You're home.", more: "It is Friday, ten past six." },
];
const AFTER = [
  { at: T.pizza, thing: "pizza", ground: "#1a8a73", ink: CREAM, yaw: -.22, say: "On its way." },
  { at: T.dog, thing: "bubble", ground: "#2f59e8", ink: CREAM, yaw: 0 },
  { at: T.warn, thing: "cat", ground: "#c9b7f3", ink: INK, yaw: 0, say: "Warning the cat." },
];

// ---------------------------------------------------------------- drawing

const ground = document.getElementById("ground").getContext("2d"), over = document.getElementById("over").getContext("2d");
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), shadeOf = (c) => { const [r, g, b] = hex(c); return [r * r * .42 + .02, g * g * .36 + .01, b * b * .46 + .04]; };
const text = (g, s, x, y, size, weight, color, align = "center", tight = -.025) => { g.font = `${weight} ${size}px Say`; g.letterSpacing = `${tight * size}px`; g.fillStyle = color; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillText(s, x + (align === "center" ? tight * size / 2 : 0), y); };
const wide = (g, s, size, weight, tight = -.025) => { g.font = `${weight} ${size}px Say`; g.letterSpacing = `${tight * size}px`; return g.measureText(s).width; };
const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const lift = (g, blur, y, color) => { g.shadowBlur = blur; g.shadowOffsetY = y; g.shadowColor = color; }, flat = (g) => { g.shadowBlur = 0; g.shadowOffsetY = 0; g.shadowColor = "transparent"; };
const X = 960, Y = 418, HALF = 505, UNIT = HALF / 2.06;

// The ground: the next colour opens from under the lump, like a drop on wet paper.
function floor(list, t, x = X, y = Y + .92 * UNIT) {
  const k = list.findLastIndex((j) => t >= j.at - .16), now = list[k], prev = list[k - 1], p = prev ? ramp(t, now.at - .16, now.at + .34) : 1; ground.setTransform(1, 0, 0, 1, 0, 0);
  const paint = (c, clip) => { ground.save(); if (clip) { ground.beginPath(); ground.ellipse(x, y, clip, clip * .94, 0, 0, TAU); ground.clip(); } ground.fillStyle = c; ground.fillRect(0, 0, W, H); const l = ground.createRadialGradient(X, 330, 60, X, 420, 1150); l.addColorStop(0, "rgba(255,255,255,.20)"); l.addColorStop(.55, "rgba(255,255,255,0)"); l.addColorStop(1, "rgba(20,10,60,.16)"); ground.fillStyle = l; ground.fillRect(0, 0, W, H); ground.restore(); };
  if (p < 1) { paint(prev.ground); if (p > 0) paint(now.ground, 1330 * (p < .5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2)); } else paint(now.ground);
  return [0, 1, 2].map((i) => mix(shadeOf((prev || now).ground)[i], shadeOf(now.ground)[i], soft(p * 1.6)));
}
// One jump: it ducks, leaves the ground, is nothing in particular for a moment, and lands as the next thing.
const UP = .24, DOWN = .26;
function pose(list, t) {
  let k = list.findLastIndex((j) => t >= j.at - UP); if (k < 0) k = 0; const now = list[k], prev = list[k - 1], o = { b: THING[now.thing], lids: 1 }; const s = t - now.at, slow = (j, at) => j.yaw + (j.thing === "bubble" ? 0 : Math.sin((at - j.at) * .9) * .16);
  if (prev && s < DOWN) { const p = ramp(s, -UP, DOWN), e = soft(p); o.a = THING[prev.thing]; o.m = soft((p - .16) / .62); o.puff = .62 * Math.sin(Math.PI * clamp((p - .12) / .76)) ** 1.2; o.hover = 2.5 * p * (1 - p) * .82; const from = slow(prev, t), way = k % 2 ? 1 : -1; o.yaw = mix(from, slow(now, t) + way * TAU, e); o.twist = way * 1.0 * Math.sin(Math.PI * p); o.squash = -.13 * Math.sin(Math.PI * p); }
  else { o.a = o.b; o.m = 0; o.yaw = slow(now, t); const d = s - DOWN; if (prev) { o.squash = .20 * Math.exp(-7.5 * d) * Math.cos(d * 21); o.twist = .12 * Math.exp(-6 * d) * Math.sin(d * 19); } }
  const next = list[k + 1]; if (next) { const d = t - (next.at - UP - .16); if (d > 0) o.squash = (o.squash || 0) + .15 * soft(d / .13); }
  return { ...o, now, s };
}
function line(list, t, top = 0) {
  list.forEach((j, i) => { if (!j.say) return; const next = list[i + 1], s = t - j.at - .02, gone = next ? soft((t - next.at + .24) / .2) : 0; if (s < 0 || gone >= 1) return; over.save(); over.globalAlpha = 1 - gone; over.translate(0, -34 * gone - top); const size = 104, words = j.say.split(" "); let x = X - wide(over, j.say, size, 800, -.035) / 2; const space = wide(over, " ", size, 800, -.035);
    words.forEach((w, n) => { const q = spring((s - n * .055) * 1.5, 7, 7), l = wide(over, w, size, 800, -.035); if (q > 0) { over.save(); over.globalAlpha *= clamp((s - n * .055) * 12); over.translate(x + l / 2, (j.more ? 872 : 900) + (1 - q) * 64); text(over, w, 0, 0, size, 800, j.ink, "center", -.035); over.restore(); } x += l + space; });
    if (j.more) { const q = soft((s - .36) / .3); over.globalAlpha *= q * .86; text(over, j.more, X, 946 + (1 - q) * 18, 44, 500, j.ink, "center", -.012); } over.restore(); });
}
// Words on the bubble. They are flat, and it only turns once they are gone.
function onBubble(s, x, y, unit, squash = 0, hover = 0) { over.save(); over.translate(x, y - (.20 + hover) * unit * .985); over.scale(1 + squash * .3, 1 - squash); text(over, s, 0, 24, .275 * unit, 700, INK, "center", -.02); over.restore(); }

const FIRST = "We're moving on Friday.", KEYS = [...FIRST].map((c, i) => .42 + i * .062 + (i % 4 === 2 ? .03 : 0));
function start(t, shade) {
  const p = pose(JOBS, t); lump({ x: X, y: Y, half: HALF, ...p, shade, ...life(p, t) }); if (t < T.van - .22) { const n = KEYS.filter((k) => t >= k).length, s = FIRST.slice(0, n), fade = 1 - soft((t - T.send) / .16); over.save(); over.globalAlpha = fade; onBubble(s, X, Y, UNIT, p.squash, p.hover); if (t < 2.3 && (n < FIRST.length || (t * 1.9) % 1 < .6)) { const w = wide(over, s, .275 * UNIT, 700, -.02) / 2; over.fillStyle = "#2f59e8"; over.fillRect(X + w + 4, Y - .20 * UNIT - 34, 6, 72); } over.restore(); }
}
// The cat is the only one who has an opinion.
function life(p, t) {
  if (p.now.thing !== "cat" || p.s < .2) return {}; const s = p.s, last = p.now.at > 20, blink = (at) => 1 - Math.max(0, 1 - Math.abs(s - at) / .07), wag = Math.sin(s * (last ? 6 : 3.4)) * (last ? .55 : .5);
  return last ? { lids: (1 + soft((s - .3) / .12)) * blink(1.62), wag, yaw: 0 } : { lids: s < 1.15 ? blink(.7) : mix(1, .42, soft((s - 1.2) / .16)) * blink(2.0), wag, yaw: p.yaw + .32 * soft((s - 1.35) / .3) };
}

// ---------------------------------------------------------------- the app

const TILES = [["van", "Van", "Fri 8:00", .42], ["carton", "Boxes", "40, strong", -.5], ["key", "Landlord", "Told", -.2], ["plug", "Power", "Both ends", .3], ["letter", "Post", "Forwarded", -.25], ["cat", "Cat", "Warned", .1], ["router", "Internet", "Live", .35], ["cone", "Parking", "2 spaces", .6], ["mug", "Good mug", "Packed last", -.35], ["cactus", "Cactus", "Watered", .2]];
const TINT = ["#d8eefc", "#fde3e8", "#d3ebe2", "#fddbd2", "#fdeac2", "#e9e1fb", "#dbe0f6", "#d9f1e9", "#fdf0b9", "#fddccf"];
function app(t) {
  const s = t - T.app, leave = soft((t - T.press - .12) / .34), p = spring(s * 1.05, 6, 6.5); const g = over, top = mix(1200, 60, p) + 1150 * leave, x = 330; g.save(); lift(g, 90, 30, "rgba(10,10,50,.42)"); g.fillStyle = "#fffdf8"; box(g, x, top, 1260, 960, 54); g.fill(); flat(g);
  text(g, "Moving house", x + 64, top + 104, 58, 800, INK, "left", -.035); const said = "We're moving on Friday."; const w = wide(g, said, 32, 600, -.01) + 60; g.fillStyle = "#2f59e8"; box(g, x + 1260 - 60 - w, top + 56, w, 72, 36); g.fill(); text(g, said, x + 1260 - 60 - w / 2, top + 103, 32, 600, "#fff", "center", -.01);
  const minis = [];
  TILES.forEach(([thing, name, more, yaw], i) => { const at = .28 + i * .085, q = spring((s - at) * 1.3, 8, 7), cx = x + 60 + 114 + (i % 5) * 228, cy = top + 178 + (i / 5 | 0) * 282; if (q <= 0) return; g.save(); g.translate(cx, cy + 128); g.scale(q, q); g.globalAlpha = clamp((s - at) * 10); g.fillStyle = TINT[i]; box(g, -104, -128, 208, 178, 34); g.fill(); const d = spring((s - at - .5) * 1.5, 9, 7); if (d > 0) { g.save(); g.translate(82, -106); g.scale(d, d); g.fillStyle = "#17946f"; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 5; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(-9, 1); g.lineTo(-2.5, 8); g.lineTo(10, -7); g.stroke(); g.restore(); }
    text(g, name, 0, 92, 30, 700, INK, "center", -.015); text(g, more, 0, 124, 23, 500, "#827c90", "center", 0); g.restore(); minis.push({ x: cx, y: cy + 82, half: 118 * q, a: THING[thing], yaw: yaw + Math.sin((t + i) * 1.1) * .12, shade: shadeOf(TINT[i]), squash: .12 * Math.exp(-6 * Math.max(0, s - at)) * Math.cos((s - at) * 18) }); });
  // The one thing it won't decide for you.
  const a = t - T.ask, q = spring(a * 1.2, 7, 7); if (a > 0) { g.save(); g.globalAlpha = clamp(a * 8); g.translate(0, (1 - q) * 70); g.fillStyle = "#f6f1e7"; box(g, x + 60, top + 750, 1140, 154, 40); g.fill(); text(g, "Pizza on Friday night?", x + 236, top + 818, 42, 800, INK, "left", -.03); text(g, "Nobody will find the pans.", x + 236, top + 864, 30, 500, "#827c90", "left", -.005); const press = 1 - .07 * soft((t - T.press + .1) / .08) * (1 - soft((t - T.press - .02) / .08)); g.translate(x + 1040, top + 827); g.scale(press, press); g.fillStyle = press < .965 ? "#0f6a56" : "#1a8a73"; box(g, -122, -42, 244, 84, 42); g.fill(); text(g, "Yes, please", 0, 12, 34, 700, "#fff", "center", -.01); g.restore(); if (t < T.pizza - .1) minis.push({ x: x + 150, y: top + 818 + (1 - q) * 70, half: 106 * clamp(q, 0, 1.2), a: THING.pizza, yaw: -.22, shade: [.4, .33, .25] }); }
  g.restore();
  return minis;
}
function pointer(t) { const a = t - T.ask - .45; if (a < 0 || t > T.press + .35) return; const p = soft(a / .75), g = over, x = mix(1720, 1392, p), y = mix(1120, 908, p) + 900 * soft((t - T.press - .14) / .3); g.save(); g.translate(x, y); const k = 1 - .12 * soft((t - T.press + .1) / .08) * (1 - soft((t - T.press - .02) / .1)); g.scale(1.9 * k, 1.9 * k); lift(g, 10, 4, "rgba(0,0,0,.35)"); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 23); g.lineTo(5.6, 17.8); g.lineTo(9.4, 26.4); g.lineTo(13.4, 24.6); g.lineTo(9.7, 16.3); g.lineTo(17, 16); g.closePath(); g.fillStyle = INK; g.fill(); flat(g); g.strokeStyle = "#fff"; g.lineWidth = 1.7; g.lineJoin = "round"; g.stroke(); g.restore(); }

function name(t) {
  const s = t - T.name, away = soft((t - T.dog + .3) / .35); if (s < 0 || away >= 1) return; const size = 300, w = wide(over, "Forthwith", size, 900, -.055); let x = X - w / 2; over.save(); over.globalAlpha = 1 - away; over.translate(0, -60 * away);
  [..."Forthwith"].forEach((c, i) => { const q = spring((s - .04 - i * .035) * 1.3, 7, 6.5), before = wide(over, "Forthwith".slice(0, i), size, 900, -.055); if (q > 0) { over.save(); over.globalAlpha *= clamp((s - .04 - i * .035) * 10); over.translate(0, (1 - q) * 130); text(over, c, x + before, 590, size, 900, CREAM, "left", -.055); over.restore(); } });
  const q = soft((s - .75) / .35); over.globalAlpha *= q; text(over, "Say it once. It gets on with it.", X, 720 + (1 - q) * 22, 58, 600, CREAM, "center", -.02); over.restore();
}

// The small ones stand in the app: drawn by the same hand, then laid on its page.
function small(all) { wipe(); for (const m of all) lump(m); over.drawImage(lumpCanvas, 0, 0); wipe(); }

let ready = false;
stage.draw(async (t) => {
  if (!ready) { await Promise.all([500, 600, 700, 800, 900].map((w) => document.fonts.load(`${w} 60px Say`))); ready = true; }
  over.setTransform(1, 0, 0, 1, 0, 0); over.globalAlpha = 1; flat(over); over.clearRect(0, 0, W, H); wipe();
  if (t < T.pizza - .16) {
    const shade = floor(JOBS, t);
    if (t < T.app + .5) line(JOBS, t); if (t >= T.app) { small(app(t)); pointer(t); } if (t < T.app + .5) start(t, shade);
  } else {
    const list = [{ ...JOBS.at(-1), at: 0, yaw: -.22, thing: "pizza" }, ...AFTER], shade = floor(list, t);
    if (t < T.press + .5) { small(app(t)); pointer(t); }
    if (t >= T.name - .1 && t < T.dog - .2) name(t);
    if (t < T.name + .1) { const grow = spring((t - T.pizza + .02) * 1.15, 7, 6), leave = soft((t - T.name + .28) / .3); lump({ x: X, y: mix(Y + 360, Y, clamp(grow, 0, 1.2)) - 760 * leave, half: HALF * Math.max(.05, grow), a: THING.pizza, yaw: -.22 - TAU * (1 - clamp(grow, 0, 1.1)) + Math.sin(t) * .1, shade, ground: 1 - leave }); over.save(); over.globalAlpha = 1 - leave; if (t >= T.pizza + .28) line([list[0], { ...list[1], at: T.pizza + .28 }], t); over.restore(); }
    if (t >= T.dog - .25) { const s = t - T.dog, grow = spring((s + .2) * 1.15, 7, 6.5); const p = s < .3 ? { a: 0, b: 0, yaw: 0, squash: 0, now: list[2], s } : pose(list, t); lump({ x: X, y: Y, half: HALF * clamp(grow, .02, 1.3), ...p, shade, ...life(p, t) }); const said = "And we're getting a dog.", n = Math.floor((s - .25) / .042), fade = 1 - soft((t - T.warn + .42) / .16); if (n > 0 && fade > 0) { over.save(); over.globalAlpha = fade; onBubble(said.slice(0, n), X, Y, UNIT * Math.min(1, grow), p.squash || 0, 0); over.restore(); } line(list.slice(2), t); if (t > T.warn + .5) { over.save(); over.globalAlpha = soft((t - T.warn - .75) / .3) * .9; text(over, "Forthwith", X, 1010, 46, 900, INK, "center", -.04); over.restore(); } }
  }
});

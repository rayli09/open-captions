// The cuts are the notes of the tune, so both are counted from the same list: how long each note is, in eighths.
const FROM = 1.9, FIRST = [1, 1, 1, 1, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 4], SECOND = [1, 1, 1, 1, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 1, 1, 1, 1, 2, 1, 1, 2, 4];
const CUTS = []; { let s = FROM; for (const [notes, eighth] of [[FIRST, .178], [SECOND, .158], [FIRST, .135]]) for (const n of notes) { CUTS.push(s); s += n * eighth; } CUTS.push(s); }
const OH = CUTS[76], LIFT = OH + 1.62, SKY = OH + 1.95, G = .262, HOT = SKY + 24 * G, END = 27.4;
// first picture, last picture, what is asked, what comes out
const ASKED = [[0, 12, "The cup?", "Fine."], [13, 25, "The coffee?", "Fine."], [26, 38, "The weather?", "Fine."], [39, 62, "The time?", "Hm."], [63, 76, "And you?", "Oh."]];
const QUESTION = "Why is my coffee cold?", INK = "#14233f", PAPER = "#f6efe0", LIGHT = "#f4e9d2";

const film = document.getElementById("film"), g = film.getContext("2d");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), part = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => x * x * (3 - 2 * x), out = (x) => 1 - (1 - x) ** 4, into = (x) => x ** 3;
const spring = (x) => x <= 0 ? 0 : 1 - Math.exp(-7 * x) * Math.cos(11 * x);
const held = new Map(); async function picture(name) { if (!held.has(name)) { const i = new Image(); i.src = `assets/pictures/${name}.webp`; held.set(name, i.decode().then(() => i)); } return held.get(name); }
const say = (words, x, y, size, colour, { font = "Gloock", align = "left", alpha = 1, weight = 400 } = {}) => { g.save(); g.globalAlpha *= alpha; g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.fillStyle = colour; g.fillText(words, x, y); g.restore(); };
const box = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

// ---------------------------------------------------------------- the lens: a black tube with a round window, drawn once and moved about
const R = 500, tube = document.createElement("canvas"); tube.width = tube.height = 3000;
{ const c = tube.getContext("2d"), m = 1500; c.translate(m, m);
  const d = c.createRadialGradient(0, 0, R - 2, 0, 0, 1490); for (const [at, v] of [[0, "#000"], [.02, "#2a2622"], [.035, "#0a0908"], [.06, "#171412"], [.10, "#050505"], [.16, "#121010"], [.19, "#060606"], [.3, "#0b0a0a"], [.93, "#060606"], [.96, "rgba(6,6,6,.92)"], [1, "rgba(6,6,6,0)"]]) d.addColorStop(at, v);
  c.fillStyle = d; c.beginPath(); c.arc(0, 0, 1495, 0, 2 * Math.PI); c.closePath(); c.moveTo(R, 0); c.arc(0, 0, R, 0, 2 * Math.PI, true); c.closePath(); c.fill();
  // threads cut into the metal, catching a little light from above on the left
  for (let i = 0; i < 16; i++) { const r = R + 10 + i * 7.5 + i * i * .5, a = c.createConicGradient(-2.6, 0, 0), v = .20 * (1 - i / 18); a.addColorStop(0, `rgba(255,236,205,${v})`); a.addColorStop(.13, "rgba(255,236,205,.015)"); a.addColorStop(.45, `rgba(170,190,220,${v * .35})`); a.addColorStop(.62, "rgba(255,236,205,.01)"); a.addColorStop(1, `rgba(255,236,205,${v})`); c.strokeStyle = a; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
  // the glass is darker and a little coloured at its edge
  const e = c.createRadialGradient(0, 0, R * .80, 0, 0, R + 1); e.addColorStop(0, "rgba(20,8,0,0)"); e.addColorStop(.72, "rgba(20,8,0,.10)"); e.addColorStop(.93, "rgba(16,8,4,.34)"); e.addColorStop(1, "rgba(0,0,0,.92)"); c.fillStyle = e; c.beginPath(); c.arc(0, 0, R + 1, 0, 7); c.fill();
  c.lineWidth = 3; c.strokeStyle = "rgba(255,150,70,.16)"; c.beginPath(); c.arc(0, 0, R - 9, 0, 7); c.stroke(); c.strokeStyle = "rgba(90,150,255,.16)"; c.beginPath(); c.arc(0, 0, R - 14, 0, 7); c.stroke(); }
function lens(x, y, inside, size = 1) {
  g.save(); g.translate(960 + x, 540 + y); g.beginPath(); g.arc(0, 0, R, 0, 7); g.clip(); g.scale(size, size); g.drawImage(inside, -520, -520, 1040, 1040); g.restore();
  g.drawImage(tube, 960 + x - 1500, 540 + y - 1500);
}

// ---------------------------------------------------------------- the world: one tall picture of a cup under a morning sky
const TALL = 3120, LOW = TALL - 1080;
async function world(top, near = 1) {
  const cup = await picture("cup"), sky = await picture("sky"), s = near; g.save(); g.translate(960, 760); g.scale(s, s); g.translate(-960, -760 - top); g.drawImage(cup, 0, 0, 1920, TALL);
  // high up, where nothing is near, the clouds are sharp
  const clear = 1 - soft(part(top, 700, 1700)); if (clear > 0) { g.globalAlpha = clear; g.drawImage(sky, 0, 0, 1920, TALL); } g.restore();
}
// the same cup, cold in the morning and warm at the end
const light = (colour, how, kind) => { g.save(); g.globalCompositeOperation = kind; g.globalAlpha = how; g.fillStyle = colour; g.fillRect(0, 0, 1920, 1080); g.restore(); };
// steam: soft puffs that climb, widen and lean on each other
const puff = document.createElement("canvas"); puff.width = puff.height = 128; { const c = puff.getContext("2d"), d = c.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, "rgba(255,255,255,.5)"); d.addColorStop(.4, "rgba(255,255,255,.2)"); d.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = d; c.fillRect(0, 0, 128, 128); }
function steam(t, x, y, how) {
  if (how <= 0) return; g.save();
  for (let w = 0; w < 3; w++) for (let i = 0; i < 46; i++) {
    const age = ((t * .34 + i / 46 + w * .137) % 1), up = age * 520, lean = Math.sin(age * 5.2 - t * 1.1 + w * 2.1) * (12 + 62 * age) + Math.sin(age * 11 + t * .8 + w) * 14 * age, r = 15 + 58 * age, a = how * .42 * Math.min(1, age * 7) * (1 - age) ** 1.5;
    g.globalAlpha = a; g.drawImage(puff, x + (w - 1) * 62 * (1 - age * .5) + lean - r, y - up - r * 1.4, r * 2, r * 2.8);
  } g.restore();
}

// ---------------------------------------------------------------- the app
function field(y, words, { come = 1, caret = false, go = 0, wide = 860 } = {}) {
  g.save(); g.translate(960, y); g.scale(.86 + .14 * come, .86 + .14 * come); g.globalAlpha = clamp(come * 1.6); g.shadowColor = "rgba(30,40,70,.28)"; g.shadowBlur = 50; g.shadowOffsetY = 18; g.fillStyle = "#fffdf8"; box(-wide / 2, -58, wide, 116, 58); g.fill(); g.shadowColor = "transparent";
  say(words, -wide / 2 + 52, 18, 52, INK, { font: "Instrument", weight: 500 }); g.font = "500 52px Instrument"; if (caret) { g.fillStyle = "#d8552b"; g.fillRect(-wide / 2 + 56 + g.measureText(words).width, -29, 4, 58); }
  const x = wide / 2 - 58; g.fillStyle = go ? "#d8552b" : INK; g.beginPath(); g.arc(x, 0, 40 * (1 - .14 * Math.sin(Math.PI * clamp(go))), 0, 7); g.fill();
  g.strokeStyle = "#fffdf8"; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.arc(x - 3, -3, 12, 0, 7); g.moveTo(x + 6, 6); g.lineTo(x + 15, 15); g.stroke(); g.restore();
}
const FOUND = [["01", "The cup", "Fine"], ["17", "The coffee", "Fine"], ["29", "The weather", "Fine"], ["62", "The time", "47 min later"], ["76", "You", "Reading"]];
async function answer(t) {
  const leave = into(part(t, SKY + 4.0, SKY + 4.42)), come = spring(t - SKY - .02); if (come <= 0 || leave >= 1) return;
  g.save(); g.translate(960, 540 - 150 * leave + 90 * (1 - Math.min(1, come))); g.scale(.9 + .1 * come, .9 + .1 * come); g.globalAlpha = clamp((t - SKY) * 9) * (1 - leave);
  g.shadowColor = "rgba(30,40,70,.30)"; g.shadowBlur = 90; g.shadowOffsetY = 34; g.fillStyle = "#fffdf8"; box(-720, -370, 1440, 740, 46); g.fill(); g.shadowColor = "transparent";
  say(QUESTION, -650, -282, 36, "#7b8194", { font: "Instrument", weight: 500 }); say("77 things looked up", 650, -282, 30, "#7b8194", { font: "Instrument", weight: 500, align: "right" });
  const line = (words, at, y) => { let x = -650; g.font = "400 90px Gloock"; words.split(" ").forEach((w, i) => { const p = part(t, SKY + at + i * G / 3, SKY + at + i * G / 3 + .2); if (p > 0) say(w, x, y + 26 * (1 - out(p)), 90, INK, { alpha: p }); x += g.measureText(w + " ").width; }); };
  line("You went to look something up.", .05, -148); line("That was 47 minutes ago.", G * 3, -26);
  for (let i = 0; i < 5; i++) { const s = SKY + G * (6 + i), p = spring((t - s) * 1.15); if (p <= 0) continue; const x = -650 + 84 + i * 283, im = await picture(FOUND[i][0]), bad = i > 2;
    g.save(); g.translate(x, 142); g.scale(p, p); g.beginPath(); g.arc(0, 0, 92, 0, 7); g.fillStyle = "#17130f"; g.fill(); g.beginPath(); g.arc(0, 0, 84, 0, 7); g.clip(); g.drawImage(im, -88, -88, 176, 176); g.restore();
    say(FOUND[i][1], x, 282, 32, INK, { font: "Instrument", weight: 600, align: "center", alpha: clamp(p) }); say(FOUND[i][2], x, 322, 30, bad ? "#d8552b" : "#4d7a55", { font: "Instrument", weight: 600, align: "center", alpha: clamp(p) }); }
  g.restore();
}

// ---------------------------------------------------------------- the film
async function scene(t) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(0, 0, 1920, 1080);
  if (t < FROM) {
    await world(LOW, 1 + .05 * soft(part(t, 0, FROM))); light("#9db4d6", .55, "multiply"); const n = Math.floor(clamp((t - .12) / .98) * QUESTION.length); field(236, QUESTION.slice(0, n), { caret: t < 1.35, go: part(t, 1.3, 1.5) });
    if (t > 1.5) { const p = part(t, 1.5, FROM - .02), k = 1 - out(p); lens(1900 * k, 1250 * k, await picture("00"), 1 + .5 * k); } return;
  }
  if (t < SKY + .02) {
    let k = CUTS.length - 1; while (CUTS[k] > t + 1e-4) k--; const since = t - CUTS[k], im = await picture(String(k).padStart(2, "0")), up = into(part(t, LIFT, SKY));
    if (up > 0) await world(0);
    lens(0, -2200 * up, im, k === 76 ? 1 + .07 * soft(part(t, OH, OH + 1.8)) : 1 + .035 * (1 - out(clamp(since / .15)))); if (up > 0) g.globalAlpha = 1 - clamp(up * 6);
    const s = ASKED.findIndex(([, b]) => k <= b), [a, b, ask, found] = ASKED[s], come = part(t, CUTS[a], CUTS[a] + .14), right = s === 4 ? OH + .84 : CUTS[s === 3 ? 49 : b], done = part(t, right, right + .12);
    say(ask, 424, 562, ask.length > 11 ? 66 : 74, LIGHT, { align: "right", alpha: come }); if (done > 0) { g.save(); g.translate(1498, 562); const z = 1.35 - .35 * out(done); g.scale(z, z); say(found, 0, 0, 92, s > 2 ? "#ff8a5c" : LIGHT, { alpha: done }); g.restore(); }
    say(SEEN[k][0], 1866, 962, 25, LIGHT, { align: "right", font: "Instrument", weight: 600, alpha: .92 }); say(SEEN[k][1], 1866, 997, 25, LIGHT, { align: "right", font: "Instrument", weight: 500, alpha: .6 }); g.globalAlpha = 1; return;
  }
  // the sky, the answer, and down again to a fresh cup
  const down = soft(part(t, SKY + 4.05, SKY + 6.6)), top = LOW * down + 26 * (t - SKY) * (1 - down); await world(top, 1 + .03 * part(t, SKY + 6, END));
  light("#ffb070", .5 * down, "soft-light"); steam(t, 960, 2560 - top, part(t, SKY + 4, SKY + 5)); await answer(t);
  const name = spring((t - SKY - 4.45) * 1.1); if (name > 0) { const up = soft(part(t, SKY + 4.7, SKY + 5.7)), y = 540 - 312 * up, size = 250 - 42 * up; say("Curiously", 960, y + 60 * (1 - Math.min(1, name)), size, INK, { align: "center", alpha: clamp((t - SKY - 4.45) * 7) });
    // the second half of the line waits for the steam
    const p = part(t, SKY + 5.2, SKY + 5.4), q = part(t, HOT, HOT + .12), one = "Looks it up ", two = "while it’s hot."; g.font = "400 60px Gloock"; const w = g.measureText(one).width, x = 960 - (w + g.measureText(two).width) / 2, l = y + 104; say(one, x, l + 20 * (1 - out(p)), 60, INK, { alpha: p }); if (q > 0) say(two, x + w, l + 14 * (1 - out(q)), 60, "#b8401c", { alpha: q }); }
}
let ready; stage.draw(async (t) => { await (ready ??= Promise.all([document.fonts.load("400 90px Gloock"), document.fonts.load("500 40px Instrument"), document.fonts.load("600 40px Instrument"), picture("cup"), picture("sky")])); await scene(t); });

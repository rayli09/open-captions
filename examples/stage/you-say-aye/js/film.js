// ---------------------------------------------------------------- numbers

const W = 1920, H = 1080, TAU = Math.PI * 2, FPS = 25;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, out = (p) => 1 - (1 - clamp(p)) ** 3;
const ORANGE = "#ff4b1f", CREAM = "#fff3dd", INK = "#2a0f08";

// ---------------------------------------------------------------- the order

// 125 beats a minute, so a sixteenth is three pictures and a beat is twelve. The places and hands were drawn in this order (blender/film.py):
// the place, the hand, and how many sixteenths it stays.
const STEP = 3, BEAT = 12, CUTS = 120, LAST = 288, PRESS = 336, WHITE = 346, END = 360;
const SHOTS = [
  ["sofa", "paw", 1], ["sofa", "mitt", 1], ["kitchen", "mitt", 2], ["kitchen", "rubber", 1], ["sink", "rubber", 2], ["sink", "claw", 1],
  ["slope", "knit", 1], ["slope", "sticks", 1], ["slope", "knit", 2], ["desert", "mummy", 1], ["desert", "bones", 1], ["desert", "mummy", 2], ["deck", "hook", 2], ["deck", "tentacle", 1], ["deck", "hook", 1],
  ["jungle", "dino", 2], ["jungle", "human", 1], ["jungle", "dino", 1], ["reef", "claw", 1], ["reef", "diver", 2], ["reef", "tentacle", 1], ["reef", "diver", 1],
  ["factory", "robot", 2], ["factory", "catcher", 1], ["factory", "robot", 1], ["ring", "boxing", 2], ["ring", "mitt", 1], ["ring", "boxing", 1], ["yard", "sticks", 2], ["yard", "knit", 1], ["yard", "paw", 1],
  ["stadium", "catcher", 2], ["stadium", "boxing", 1], ["moon", "space", 2], ["moon", "dino", 1], ["moon", "space", 1],
  ["graves", "bones", 2], ["graves", "mummy", 1], ["camp", "human", 1], ["graves", "bones", 1], ["camp", "paw", 1], ["deck", "diver", 1], ["city", "knit", 1],
];

const canvas = document.getElementById("film"), g = canvas.getContext("2d");
const store = new Map();
async function picture(i) {
  const key = String(i).padStart(3, "0"); if (!store.has(key)) { const im = new Image(); im.src = `assets/pictures/${key}.webp`; store.set(key, im.decode().then(() => im)); for (const k of store.keys()) { if (store.size < 14) break; store.delete(k); } } return store.get(key);
}

// ---------------------------------------------------------------- the answer bursts out of the phone

// Everything cream on the phone's screen, as points: the face, the question and the button. PHONE is where the screen stands in the picture.
const PHONE = { x: 960, y: 566, w: 250, h: 540 };
let seed = 11; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const RAYS = Array.from({ length: 1700 }, (_, i) => {
  const part = random(), a = random() * TAU, r = Math.sqrt(random()); let x, y;
  if (part < .42) { x = (random() - .5) * .82; y = .27 + (random() - .5) * .16; } else if (part < .74) { x = (random() - .5) * .74; y = -.045 + (random() - .5) * .09; } else { x = Math.cos(a) * r * .15; y = -.28 + Math.sin(a) * r * .07; }
  const px = PHONE.x + x * PHONE.w, py = PHONE.y + y * PHONE.h, way = Math.atan2(py - (PHONE.y + .20 * PHONE.h), (px - PHONE.x) * 1.6) + (random() - .5) * .55;
  return { x: px, y: py, dx: Math.cos(way), dy: Math.sin(way), far: 260 + 1500 * random() ** 1.5, late: random() * 2.6 + (part < .42 ? 0 : part < .74 ? .8 : 1.6), fat: 1.6 + 5 * random() ** 1.5 };
});
function burst(f) {
  g.save(); g.lineCap = "round"; g.strokeStyle = CREAM; g.shadowColor = "rgba(255,225,180,.9)"; g.shadowBlur = 0;
  for (const r of RAYS) { const t = f - r.late; if (t <= 0) continue; const head = r.far * (t / 6) ** 1.7 * 1.15, back = r.far * (Math.max(0, t - 2.2) / 6) ** 1.7 * .8; g.lineWidth = r.fat * (1 + t * .45); g.beginPath(); g.moveTo(r.x + r.dx * back, r.y + r.dy * back); g.lineTo(r.x + r.dx * head, r.y + r.dy * head); g.stroke(); }
  g.restore();
  const glow = clamp((f - 1) / 7), q = g.createRadialGradient(PHONE.x, PHONE.y + 90, 0, PHONE.x, PHONE.y + 90, 260 + 1500 * glow); q.addColorStop(0, `rgba(255,243,221,${.95 * glow})`); q.addColorStop(.35, `rgba(255,236,205,${.6 * glow})`); q.addColorStop(1, "rgba(255,230,190,0)"); g.fillStyle = q; g.fillRect(0, 0, W, H);
  g.fillStyle = CREAM; g.globalAlpha = soft((f - 5.5) / 4); g.fillRect(0, 0, W, H); g.globalAlpha = 1;
}

// ---------------------------------------------------------------- the last words

const say = (text, x, y, size, { ink = CREAM, weight = 700, align = "center", tight = -.02, alpha = 1 } = {}) => { g.save(); g.globalAlpha *= clamp(alpha); g.font = `${weight} ${size}px Work`; g.letterSpacing = `${tight * size}px`; g.textAlign = align; g.fillStyle = ink; g.fillText(text, x, y); const w = g.measureText(text).width; g.restore(); return w; };
function face(x, y, r, { shut = 0, grin = 1 } = {}) {
  g.save(); g.translate(x, y); g.scale(r, r); g.fillStyle = CREAM; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.fillStyle = INK;
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * .37, -.2, .15, Math.max(.025, .15 * (1 - shut)), 0, 0, TAU); g.fill(); }
  g.lineWidth = .105; g.lineCap = "round"; g.strokeStyle = INK; g.beginPath(); g.arc(0, .1, .42, mix(Math.PI * .32, Math.PI * .1, grin), mix(Math.PI * .68, Math.PI * .9, grin)); g.stroke(); g.restore();
}
function ending(f) {
  const s = f - END; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = 1 - soft((s - 90) / 9);
  // the face is what is left of the light
  const hot = Math.exp(-s / 2.2), r = 64 + 120 * Math.exp(-s / 1.6), x = 960, y = 372;
  if (hot > .02) { const q = g.createRadialGradient(x, y, 0, x, y, 760); q.addColorStop(0, `rgba(255,232,200,${.8 * hot})`); q.addColorStop(1, "rgba(255,200,150,0)"); g.fillStyle = q; g.fillRect(0, 0, W, H); }
  const blink = [30, 74].reduce((m, t) => Math.max(m, 1 - Math.abs(s - t) / 2.2), 0);
  face(x, y, r, { shut: clamp(blink), grin: soft((s - 2 * BEAT) / 5) });
  const line = (text, at, y, ink) => { const t = s - at; if (t < 0) return; const p = out((t + 1) / 4); say(text, 960, y + 26 * (1 - p), 132, { ink, alpha: p }); };
  line("Your agents ask.", BEAT, 616); line("You say aye.", 2 * BEAT, 760, ORANGE); { const t = s - 4 * BEAT; if (t >= 0) say("Aye. From wherever.", 960, 880, 52, { weight: 500, tight: 0, alpha: out((t + 1) / 5), ink: "#b9aa97" }); }
  g.restore();
}

// ---------------------------------------------------------------- the film

stage.draw(async (t) => {
  await document.fonts.load("700 40px Work"); await document.fonts.load("500 40px Work");
  const f = Math.round(t * FPS);
  if (f >= END) return ending(f);
  if (f > WHITE) { g.fillStyle = CREAM; g.fillRect(0, 0, W, H); return; }
  g.imageSmoothingQuality = "high"; g.drawImage(await picture(f), 0, 0, W, H);
  if (f > PRESS) burst(f - PRESS);
});

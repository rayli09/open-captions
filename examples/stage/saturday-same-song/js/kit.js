// Small tools: eases, type, boxes, the cursor, and a person made of a few shapes.
const UPRIGHT = innerHeight > innerWidth, pick = (wide, tall) => (UPRIGHT ? tall : wide), W = pick(1920, 1080), H = pick(1080, 1920), CX = W / 2, CY = H / 2; // a tall page has its own house and places
const clamp = (x, a = 0, z = 1) => Math.min(z, Math.max(a, x)), mix = (a, z, k) => a + (z - a) * k, out = (x) => 1 - (1 - clamp(x)) ** 4, swing = (x) => (x = clamp(x), x < .5 ? 8 * x ** 4 : 1 - 8 * (1 - x) ** 4), back = (x) => (x = clamp(x) - 1, 1 + 2.4 * x ** 3 + 1.4 * x * x);
const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, beat = (b, sharp = 5) => Math.exp(-sharp * (b - Math.floor(b))); // beat: 1 on each beat, then it dies away
const blend = (a, z, k) => { const n = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), A = n(a), Z = n(z); return "#" + A.map((v, i) => Math.round(mix(v, Z[i], clamp(k))).toString(16).padStart(2, "0")).join(""); };
function type(g, size, weight = 600) { g.font = `${weight} ${size}px Park`; g.letterSpacing = `${size * -.02}px`; g.fontKerning = "normal"; }
function say(g, words, x, y, size, color, { weight = 600, align = "left" } = {}) { type(g, size, weight); g.textAlign = align; g.fillStyle = color; g.fillText(words, x, y); }
const wide = (g, words, size, weight) => { type(g, size, weight); return g.measureText(words).width; };
const fit = (g, words, size, room, weight) => Math.min(size, size * room / wide(g, words, size, weight)); // no wider than room
/** Words in up to `most` lines of about the same length: [lines, size]. */
function laid(g, words, size, room, most, weight) {
  const set = (s, r) => { const list = [""]; words.split(" ").forEach((w) => { const next = list.at(-1) ? `${list.at(-1)} ${w}` : w; if (list.length < most && list.at(-1) && wide(g, next, s, weight) > r) list.push(w); else list[list.length - 1] = next; }); return list; }, far = (list, s) => Math.max(...list.map((l) => wide(g, l, s, weight)));
  for (let s = size; ; s *= .97) { let list = set(s, room); if (far(list, s) > room && s > 12) continue; for (let r = room * .97; list.length > 1; r *= .97) { const next = set(s, r); if (next.length > list.length || far(next, s) > r) break; list = next; } return [list, s]; }
}
function box(g, x, y, w, h, r, color) { g.beginPath(); g.roundRect(x, y, Math.max(0, w), Math.max(0, h), Math.max(0, Math.min(r, w / 2, h / 2))); g.fillStyle = color; g.fill(); }
function dot(g, x, y, r, color) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fillStyle = color; g.fill(); }
function oval(g, x, y, w, h, color, turn = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0, w), Math.max(0, h), turn, 0, 7); g.fillStyle = color; g.fill(); }
function shape(g, color, points) { g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = color; g.fill(); }
function rope(g, color, thick, ...p) { g.beginPath(); g.moveTo(...p[0]); if (p.length === 3) g.quadraticCurveTo(...p[1], ...p[2]); else p.slice(1).forEach((q) => g.lineTo(...q)); g.lineWidth = thick; g.lineCap = g.lineJoin = "round"; g.strokeStyle = color; g.stroke(); }
const put = (g, x, y, s, turn, fn) => { if (s <= 0) return; g.save(); g.translate(x, y); if (turn) g.rotate(turn); g.scale(s, s); fn(); g.restore(); };
function cursor(g, x, y, s, press = 0) { put(g, x, y, s * (1 - .16 * press), 0, () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(17, 48); g.lineTo(25, 27); g.lineTo(46, 20); g.closePath(); g.lineJoin = "round"; g.lineWidth = 11; g.strokeStyle = WHITE; g.stroke(); g.lineWidth = 3; g.fillStyle = g.strokeStyle = INK; g.stroke(); g.fill(); }); }
/** A person. The place is the middle of the hips; hands are given as places. hold(g) draws what is in the hands, before the arms. */
function human(g, x, y, { skin = "#f3bd93", hair = "#2a1c1a", cut = 0, top = WHITE, legs = "#2b2550", lean = 0, tip = 0, left = [-50, -40], right = [50, -40], mouth = "o", eyes = 1, sit = 0, hold, glasses = 0, s = 1, bob = 0 } = {}) {
  put(g, x, y, s, 0, () => {
    if (!sit) { rope(g, legs, 34, [-17, -8], [-19, 78]); rope(g, legs, 34, [17, -8], [19, 78]); box(g, -46, 74, 42, 20, 10, INK); box(g, 4, 74, 42, 20, 10, INK); }
    g.translate(0, bob); g.rotate(lean); const arm = (sx, to) => rope(g, blend(top, "#000000", .1), 24, [sx, -92], [mix(sx, to[0], .5) + Math.sign(sx) * 26, mix(-92, to[1], .5) + 14], to);
    g.beginPath(); g.moveTo(-40, 0); g.quadraticCurveTo(-50, -118, -16, -118); g.lineTo(16, -118); g.quadraticCurveTo(50, -118, 40, 0); g.closePath(); g.fillStyle = top; g.fill();
    put(g, 0, -122, 1, tip, () => {
      box(g, -13, -14, 26, 28, 8, blend(skin, "#803018", .22));
      if (cut === 1) { box(g, -52, -98, 104, 104, 46, hair); } if (cut === 2) oval(g, 0, -108, 22, 20, hair); if (cut === 4) [-1, 1].forEach((k) => { oval(g, k * 52, -44, 16, 26, hair, k * -.4); });
      dot(g, -42, -48, 9, skin); dot(g, 42, -48, 9, skin); oval(g, 0, -50, 42, 46, skin);
      g.save(); g.beginPath(); g.ellipse(0, -50, 43, 47, 0, 0, 7); g.clip(); if (cut !== 3) oval(g, cut === 0 ? 10 : 0, -92, 58, cut === 1 ? 26 : 28, hair, cut === 0 ? .16 : 0); g.restore();
      if (cut === 3) [-1, 1].forEach((k) => oval(g, k * 41, -56, 9, 18, hair));
      oval(g, -25, -36, 8, 5, blend(skin, "#ff5a4a", .35)); oval(g, 25, -36, 8, 5, blend(skin, "#ff5a4a", .35));
      for (const k of [-1, 1]) if (eyes) oval(g, k * 15, -50, 4.6, 6.4, INK); else rope(g, INK, 4.4, [k * 15 - 7, -49], [k * 15, -45], [k * 15 + 7, -49]);
      if (glasses) { g.lineWidth = 3.6; g.strokeStyle = INK; for (const k of [-1, 1]) { g.beginPath(); g.arc(k * 16, -50, 13, 0, 7); g.stroke(); } }
      if (mouth === "o") oval(g, 0, -26, 7, 8, "#7c1f2b"); if (mouth === "smile") rope(g, "#7c1f2b", 4.6, [-13, -30], [0, -17], [13, -30]); if (mouth === "sad") rope(g, "#7c1f2b", 4.6, [-11, -22], [0, -32], [11, -22]); if (mouth === "beard") { oval(g, 0, -20, 30, 17, hair); oval(g, 0, -25, 9, 4, "#7c1f2b"); }
    });
    if (hold) hold(); arm(-34, left); arm(34, right); dot(g, ...left, 14, skin); dot(g, ...right, 14, skin);
  });
}

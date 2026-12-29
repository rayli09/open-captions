// Small tools: eases, type, boxes, cursors with names. The film is drawn in a space of 1920 by 1080, or of 1080 by 1920 when the page is tall.
const TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide), W = pick(1920, 1080), H = pick(1080, 1920), CX = W / 2, CY = H / 2;
const clamp = (x, a = 0, z = 1) => Math.min(z, Math.max(a, x)), mix = (a, z, k) => a + (z - a) * k, soft = (x) => (x = clamp(x), x * x * (3 - 2 * x)), out = (x) => 1 - (1 - clamp(x)) ** 4, into = (x) => clamp(x) ** 3;
const swing = (x) => (x = clamp(x), x < .5 ? 8 * x ** 4 : 1 - 8 * (1 - x) ** 4), back = (x) => (x = clamp(x) - 1, 1 + 2.7 * x ** 3 + 1.7 * x * x), hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const path = (list, b) => { let now = list[0][1]; for (const [at, to, long = .5] of list) if (b >= at) { const k = swing((b - at) / long); now = Array.isArray(to) ? to.map((v, i) => mix(now[i], v, k)) : mix(now, to, k); } return now; }; // [beat, value or values, how long the way there takes]
const TIGHT = { Young: -.025, One: -.02 };
function type(g, size, family = "Young", weight = family === "Young" ? 400 : 600) { g.font = `${weight} ${size}px ${family}`; g.letterSpacing = `${size * TIGHT[family]}px`; g.fontKerning = "normal"; }
function say(g, words, x, y, size, color, { family = "Young", weight, align = "left" } = {}) { type(g, size, family, weight); g.textAlign = align; g.fillStyle = color; g.fillText(words, x, y); }
const wide = (g, words, size, family = "Young", weight) => { type(g, size, family, weight); return g.measureText(words).width; };
const fit = (g, words, size, room, family, weight) => Math.min(size, size * room / wide(g, words, size, family, weight)); // no wider than room
/** Lines as they are, or on a tall page broken again: as large as they can be in `most` lines. Gives [lines, size]. */
function broken(g, lines, size, room, most, family = "Young", weight) {
  if (!TALL) return [lines, Math.min(...lines.map((l) => fit(g, l, size, room, family, weight)))];
  const all = lines.join(" ").split(" "); for (let s = size; ; s -= 2) { const list = [""]; all.forEach((w) => { const next = list.at(-1) ? `${list.at(-1)} ${w}` : w; if (list.at(-1) && wide(g, next, s, family, weight) > room) list.push(w); else list[list.length - 1] = next; }); if (s < 20 || (list.length <= most && list.every((l) => wide(g, l, s, family, weight) <= room))) return [list, s]; }
}
function box(g, x, y, w, h, r, color) { g.beginPath(); g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); g.fillStyle = color; g.fill(); }
function dot(g, x, y, r, color) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fillStyle = color; g.fill(); }
function lift(g, x, y, w, h, r, color, deep = 1) { box(g, x + 6 * deep, y + 30 * deep, w - 12 * deep, h, r, "#2a1d0e12"); box(g, x + 2 * deep, y + 13 * deep, w - 4 * deep, h, r, "#2a1d0e18"); box(g, x, y + 3 * deep, w, h, r, "#2a1d0e14"); box(g, x, y, w, h, r, color); } // a soft shadow without a blur, which would be slow
const put = (g, x, y, s, turn, fn) => { if (s <= 0) return; g.save(); g.translate(x, y); if (turn) g.rotate(turn); g.scale(s, s); fn(); g.restore(); };
function cursor(g, x, y, s, name, color, { press = 0, turn = 0 } = {}) {
  put(g, x, y, s * (1 - .14 * press), turn, () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(17, 48); g.lineTo(25, 27); g.lineTo(46, 20); g.closePath(); g.lineJoin = "round"; g.lineWidth = 12; g.strokeStyle = WHITE; g.stroke(); g.lineWidth = 3; g.fillStyle = g.strokeStyle = color; g.stroke(); g.fill(); });
  if (name) put(g, x + 38 * s, y + 46 * s, s, 0, () => { const w = wide(g, name, 28, "One") + 34; box(g, 0, 0, w, 46, 14, color); say(g, name, 17, 32, 28, WHITE, { family: "One" }); });
}
function disc(g, x, y, r, who) { const [name, color] = WHO[who]; dot(g, x, y, r + 4, WHITE); dot(g, x, y, r, color); say(g, name[0], x, y + r * .36, r * 1.05, WHITE, { family: "One", weight: 700, align: "center" }); }
/** One line of words, broken where it would be wider than room: [{ key, text, who, x, y, w }], set round the middle of the page at the height y. */
function set(g, words, size, room, y) {
  type(g, size); const gap = size * .235, lines = [[]]; let x = 0;
  words.forEach(([key, raw, who = "ann"], i) => { const near = raw[0] === "^", text = near ? raw.slice(1) : raw, w = g.measureText(text).width, next = words[i + 1]?.[1] ?? "", tail = next[0] === "^" ? g.measureText(next.slice(1)).width : 0; let at = x + (x && !near ? gap : 0); if (!near && at + w + tail > room && x) { lines.push([]); at = 0; } lines.at(-1).push({ key, text, who, x: at, w }); x = at + w; });
  const high = size * 1.1; return lines.flatMap((line, i) => { const whole = line.at(-1).x + line.at(-1).w; return line.map((t) => ({ ...t, size, x: CX - whole / 2 + t.x, y: y + (i - (lines.length - 1) / 2) * high + size * .33 })); });
}

// ---------------------------------------------------------------- the words, and what happens

const TITLE = ["Release", "notes"], INTRO = "What is new in version 2 of this page:";
const ITEMS = [
  "New typeface.",
  "Margins.",
  "Sound.",
  "Headlines you can read from the back.",
  "Fixed: the last word no longer sits alone.",
  "Dark mode, at sunset.",
  "Find as you type.",
  "German, Japanese and Arabic.",
  "Fits a phone.",
  "Drag to reorder.",
  "Undo goes all the way back.",
  "20 times faster.",
  "Removed all exclamation marks!",
  "Known issue: this list sometimes ends without warn",
];
// Every line of this table changes the page from then on. `n`: how many items there are.
// `long`: seconds a word takes to its new place; `apart`: how much later the next word sets off.
const FILM = [
  { at: 0, n: 0, face: "Times", roomy: 0, big: 0, even: 0, order: [], long: .5, apart: 0 },
  { at: 1.5, n: 1 }, { at: 2.5, face: "Inter", long: .3, apart: .028 },
  { at: 4, n: 2 }, { at: 4.75, roomy: 1, long: .7, apart: 0 },
  { at: 6, n: 3 }, { at: 10, n: 4 }, { at: 12, big: 1, long: .6, apart: 0 },
  { at: 14, n: 5 }, { at: 16, even: 1, long: .55 },
  { at: 17.5, n: 6 }, { at: 22.5, n: 7 }, { at: 27, n: 8 }, { at: 32.5, n: 9 }, { at: 38, n: 10 },
  { at: 39.4, order: [9], long: 1 }, { at: 41.5, n: 11 }, { at: 43, n: 12 }, { at: 44.5, n: 13 }, { at: 48.5, n: 14 },
];
const HOP = 7, SUNSET = [18.5, 21.6], FIND = { from: 23.5, to: 26.6, keys: [24, 24.5, 25, 25.5], word: "note" };
const TONGUES = [28.5, 29.5, 30.5, 31.5], PHONE = [33.5, 34.9, 36.2, 37], DRAG = [39, 39.4, 40.5], MARK = 46;
const LAST = 48.5;                       // from here the words come one by one
// Undo: when the keys go down, and what moment of the film each press goes back to.
const UNDO = 43, PRESS = [[43, 41.4], [43.4, 37.9], [43.75, 31.9], [44.05, 26.9], [44.3, 22.4], [44.5, 17.4], [44.68, 13.9], [44.84, 9.9], [44.98, 5.9], [45.1, 3.9], [45.22, 0]];
const FASTER = 46.4, AGAIN = 47.85, TIMES = 20, ON = AGAIN + UNDO / TIMES;
const LANG = {
  de: { face: "Inter", title: ["Versions-", "hinweise"], intro: "Neu in Version 2 dieser Seite:", items: ["Neue Schrift.", "Ränder.", "Ton.", "Überschriften, die man hinten noch liest.", "Behoben: Das letzte Wort steht nicht mehr allein.", "Dunkel, sobald die Sonne untergeht.", "Suche beim Tippen."], hero: ["Deutsch,", "Japanisch und", "Arabisch."] },
  ja: { face: "Noto Sans JP", title: ["リリース", "ノート"], intro: "このページのバージョン2の新機能：", items: ["新しい書体。", "余白。", "音。", "後ろの席からも読める見出し。", "修正：最後の一語が独りぼっちにならない。", "日没とともにダークモード。", "入力と同時に検索。"], hero: ["ドイツ語、", "日本語、", "アラビア語。"] },
  ar: { face: "Noto Sans Arabic", right: true, title: ["ملاحظات", "الإصدار"], intro: "الجديد في الإصدار 2 من هذه الصفحة:", items: ["خط جديد.", "هوامش.", "صوت.", "عناوين تُقرأ من الصف الأخير.", "إصلاح: الكلمة الأخيرة لم تعد وحيدة.", "الوضع الداكن عند الغروب.", "بحث أثناء الكتابة."], hero: ["الألمانية", "واليابانية", "والعربية."] },
};

// ---------------------------------------------------------------- the clock of the film

const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
// Off at once, and a long way to settle: a spring that just does not swing back.
const settle = (x) => x <= 0 ? 0 : x >= 1 ? 1 : (1 - Math.exp(-9 * x) * (1 + 9 * x)) / (1 - Math.exp(-9) * 10);
function clock(t) {
  if (t < UNDO) return t;
  if (t >= ON) return t - ON + UNDO;
  if (t >= AGAIN) return (t - AGAIN) * TIMES;
  let now = UNDO; for (const [at, back] of PRESS) now = mix(now, back, settle((t - at) / .16)); return now;
}

// ---------------------------------------------------------------- setting type

const g = document.getElementById("page").getContext("2d"), widths = new Map();
const TIGHT = { Times: 0, Inter: -.028, "Noto Sans JP": -.02, "Noto Sans Arabic": 0 };
function type(face, size, weight) { g.font = `${weight} ${size}px ${face === "Inter" || face === "Times" ? face : `"${face}"`}`; g.letterSpacing = `${size * (TIGHT[face] - (face === "Inter" && size > 60 ? .012 * ramp(size, 60, 200) : 0))}px`; }
// Inter has a cut of its own for each size below 32, a little wider; anything larger is measured once.
function wide(text, face, weight, size) {
  const px = size < 32 ? size : 200, key = text + "|" + face + weight + "|" + px; let w = widths.get(key);
  if (w === undefined) { g.font = `${weight} ${px}px "${face}"`; g.letterSpacing = "0px"; w = g.measureText(text).width / px; widths.set(key, w); }
  return (w + text.length * (TIGHT[face] - (face === "Inter" && size > 60 ? .012 * ramp(size, 60, 200) : 0))) * size;
}
// A line as words, each with a name of its own. What hangs on to the word before it has no space.
const split = (text, name) => text.split(" ").flatMap((w) => /.!$|sunset\.$/.test(w) ? [w.slice(0, -1), w.slice(-1)].map((c, i) => ({ text: c, on: i > 0 })) : [{ text: w }]).map((w, i) => ({ ...w, name: `${name}.${i}` }));
const words = { intro: split(INTRO, "intro"), items: ITEMS.map((text, i) => split(text, i)) };
words.intro.slice(-2).forEach((w) => (w.link = true));
// Sets words from x, first line at y, and breaks them at the width; `even` finds the narrowest
// width that needs no more lines, so that no word is left alone. Returns how many lines it took.
function run(out, list, x, y, size, lead, width, face, weight, even, more) {
  const space = wide(" ", face, weight, size), breaks = (limit) => { const lines = [[]]; let w = 0; for (const word of list) { const own = wide(word.text, face, weight, size); if (!word.on && lines.at(-1).length && w + space + own > limit) { lines.push([]); w = 0; } w += (lines.at(-1).length && !word.on ? space : 0) + own; lines.at(-1).push([word, w - own]); } return lines; };
  let lines = breaks(width); if (even && lines.length > 1) { let limit = width; while (limit > width * .4 && breaks(limit - 8).length === lines.length) limit -= 8; lines = breaks(limit); }
  if (more?.foot) y -= (lines.length - 1) * lead;
  lines.forEach((line, i) => line.forEach(([word, left]) => out.set(word.name, { word, text: word.text, x, off: left / size, y: y + i * lead, size, face, weight, role: more?.role })));
  return lines.length;
}

// The page as it stands with these features, at this width: where every word is.
const kept = new Map();
function look(step, width) {
  width = Math.round(width * 4) / 4; const key = step + "|" + width; if (kept.has(key)) return kept.get(key);
  const c = FILM[step], out = new Map(), face = c.face, list = [...c.order, ...ITEMS.keys()].filter((v, i, all) => v < c.n && all.indexOf(v) === i);
  const dot = (i, x, y, size) => out.set(i + ".dot", { dot: true, x, off: 0, y, size });
  if (!c.big) {
    // One column: first as a browser leaves it, then with some air.
    const r = c.roomy, x = r ? 372 : 24, body = r ? 52 : 48, bold = face === "Times" ? 700 : 680, plain = face === "Times" ? 400 : 440;
    run(out, TITLE.map((text, i) => ({ text, name: "title." + i })), x, r ? 262 : 112, r ? 104 : 96, 0, 1800, face, bold, false, { role: "title" });
    let y = r ? 372 : 212; run(out, words.intro, x, y, body, 0, 1800, face, plain); y += r ? 112 : 96;
    for (const i of list) { dot(i, r ? x - 40 : 92, y - body * (r ? .355 : .31), r ? 8.5 : 9); y += (r ? 78 : 55) * run(out, words.items[i], r ? x : 120, y, body, r ? 78 : 55, 1700, face, plain); }
  } else {
    // The poster: headline and the newest item on the left, all the others on the right. Too
    // narrow for two columns, it folds into one.
    const hero = c.order.includes(c.n - 1) && FILM[step].order ? -1 : c.n - 1, two = width >= 1080, k = two ? width / W : width / 500, size = two ? 236 * k : 104 * k, x0 = (W - width) / 2, x = x0 + (two ? 120 : 36) * k;
    const top = two ? 120 * k + 172 * k : 150 * k;
    TITLE.forEach((text, i) => out.set("title." + i, { text, x: x - size * .055, off: 0, y: top + i * size * .9, size, face, weight: 700, role: "title" }));
    let y = two ? 0 : top + size * .9 + 54 * k; run(out, words.intro, two ? x0 + 1064 * k : x, two ? 149 * k : y, two ? 40 * k : 22 * k, 28 * k, two ? 800 * k : 440 * k, face, 480, true);
    const big = two ? 104 * k : 58 * k, room = two ? 850 * k : 436 * k; if (!two) y += 88 * k;
    if (hero >= 0) { const lines = run(out, words.items[hero], x - big * .05, two ? H - 118 : y, big, big * 1.03, room, face, 640, c.even, { role: "hero", foot: two }); if (!two) y += lines * big * 1.03 + 22 * k; }
    let row = two ? 245 * k : y; const small = two ? 40 * k : 25 * k, left = two ? x0 + 1064 * k : x + 24 * k;
    for (const i of list) if (i !== hero) { dot(i, left - small * .62, row - small * .355, small * .15); const lines = run(out, words.items[i], left, row, small, small * 1.24, two ? 800 * k : 410 * k, face, 480, !two); row += two ? 59.75 * k : lines * small * 1.24 + 9 * k; }
  }
  kept.set(key, out); return out;
}
FILM.forEach((step, i) => { if (i) FILM[i] = { ...FILM[i - 1], long: .5, apart: 0, ...step }; });

// How wide the page is; a word that has to move for it comes a little after the edge.
const width = (now) => now < PHONE[0] || now > PHONE[3] ? W : now < PHONE[2] ? mix(W, 500, soft(ramp(now, PHONE[0], PHONE[1]))) : mix(500, W, soft(ramp(now, PHONE[2], PHONE[3])));
// While the edge moves fast the words go dim: big white letters rushing past are a row of flashes.
// The same when the film runs at twenty times its speed, through three languages and a phone.
let rushing = false;
const dim = (now) => 1 - .67 * soft(ramp(Math.abs(width(now + .02) - width(now - .02)) / .04, 90, 420));
function place(name, step, now) {
  if (now < PHONE[0] || now > PHONE[3] + .4) return look(step, W).get(name);
  const all = [], w = width(now); for (let i = 0; i < 6; i++) { const v = width(now - i * .022), one = look(step, v).get(name); if (one) all.push({ ...one, x: (one.x - (W - v) / 2) / v }); }
  if (!all.length) return; const sum = (key) => all.reduce((s, one) => s + one[key], 0) / all.length; return { ...all[0], x: (W - w) / 2 + sum("x") * w, off: sum("off"), y: sum("y"), size: sum("size") };
}

// ---------------------------------------------------------------- the sky behind the page

const SKY = [[0, "#ffffff", "#ffffff", "#ffffff", "#ffffff"], [.22, "#fdf6ea", "#fff0d8", "#ffe0ae", "#ffc877"], [.45, "#c9b7d6", "#f0b8a8", "#ff9f69", "#ff6f3a"], [.72, "#22375f", "#58557c", "#b4625f", "#f26a38"], [1, "#050c18", "#091727", "#112a3a", "#43302f"]];
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
function sky(now) { const p = ramp(now, ...SUNSET), i = Math.max(1, SKY.findIndex(([at]) => at >= p)), q = ramp(p, SKY[i - 1][0], SKY[i][0]); return [1, 2, 3, 4].map((k) => hex(SKY[i - 1][k]).map((v, c) => mix(v, hex(SKY[i][k])[c], q))); }
const behind = (bands, y) => { const p = clamp(y / H) * 3, i = Math.min(2, Math.floor(p)); return bands[i].map((v, c) => mix(v, bands[i + 1][c], p - i)); };
const light = (c) => c.map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const paint = stage.shader(document.getElementById("sky"), `
    uniform float bands[12], width, corner, seed; uniform vec4 sun;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main() {
      vec2 p = at * vec2(1920., 1080.); float y = at.y * 3.; int i = int(min(2., floor(y))) * 3; float f = y - float(i / 3);
      vec3 c = mix(vec3(bands[i], bands[i + 1], bands[i + 2]), vec3(bands[i + 3], bands[i + 4], bands[i + 5]), f);
      float d = length(p - sun.xy); if (sun.z > 0.) { c += sun.w * vec3(.34, .13, .02) * exp(-max(0., d - sun.z) / 210.); c = mix(c, mix(vec3(1., .30, .12), vec3(1., .47, .16), clamp((sun.y - p.y) / sun.z * .5 + .5, 0., 1.)), smoothstep(1., -1., d - sun.z)); }
      vec2 q = abs(p - vec2(960., 540.)) - vec2(width * .5, 540.) + corner; float edge = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - corner;
      if (width < 1919.5) c = mix(c, vec3(0.), smoothstep(-.7, .7, edge));
      c += (hash(p + seed) - .5) / 255. * 4. * smoothstep(0., .05, 1. - min(c.g, c.b)); colour = vec4(c, 1.);
    }`);

// ---------------------------------------------------------------- one moment of the film

const LIGHT = "#f5f2ea", DARK = "#0b0b0d", ACCENT = ["#0000ee", "#ff9b5c"];
const order = [...TITLE.map((_, i) => "title." + i), ...words.intro.map((w) => w.name), ...words.items.flatMap((item) => item.map((w) => w.name))];
const stop = words.items[5].at(-1).name, bang = words.items[12].at(-1).name;
const query = (now) => now < FIND.from || now >= FIND.to ? "" : FIND.word.slice(0, FIND.keys.filter((k) => now >= k).length);

function film(now) {
  const bands = sky(now), black = (y) => light(behind(bands, y)) > .18, ink = (y) => black(y) ? DARK : LIGHT, accent = (y) => ACCENT[black(y) ? 0 : 1];
  let step = FILM.length - 1; while (FILM[step].at > now) step--;
  // Where each word is now: from layout to layout, the newest last.
  const at = new Map(), first = Math.max(0, step - 4);
  for (const name of [...look(step, W).keys()]) {
    let from = null; const i = order.indexOf(name.replace("dot", "0"));
    for (let k = first; k <= step; k++) {
      const to = place(name, k, now); if (!to) continue;
      if (!from) { from = { ...to, born: k ? FILM[k].at : -1 }; if (k === first) from.born = -1; continue; }
      const { at: since, long, apart, order: moved } = FILM[k]; let p = settle((now - since - i * apart) / long);
      if (since === DRAG[1]) p = name.startsWith("9.") ? soft(ramp(now, DRAG[1], DRAG[2])) : settle((now - DRAG[1] - .62) / .4);
      const swap = p > 0; const early = since === DRAG[1] && name.startsWith("9.") ? soft(ramp(now, DRAG[1], DRAG[2] - .3)) : p; from = { ...(swap ? to : from), born: from.born, x: mix(from.x, to.x, early), off: mix(from.off, to.off, p), y: mix(from.y, to.y, p), size: mix(from.size, to.size, p), weight: mix(from.weight, to.weight, p) };
    }
    // `x` was where the line begins, and `off` how far along it the word stands, in its own size.
    from.x += from.off * from.size; if (name === "9.dot" && now < DRAG[2]) continue; at.set(name, from);
  }
  const w = width(now), dot = at.get(stop), set = ramp(now, ...SUNSET), suns = now > SUNSET[0] && set < 1 && dot;
  let sun = [0, 0, 0, 0]; if (suns) { const grow = soft(ramp(set, 0, .34)), r = mix(dot.size * .062, 190, grow); sun = [mix(dot.x + dot.size * .13, 980, soft(ramp(set, .02, .7))), mix(dot.y - dot.size * .06, H + 215, ramp(set, .16, 1) ** 1.5), r, soft(ramp(set, .1, .4))]; }
  paint({ bands: bands.flat(), width: w, corner: 62 * soft(ramp(w, 1900, 1500)), seed: Math.floor(now * 60) % 97, sun });

  g.save(); if (w < W) { g.beginPath(); g.roundRect((W - w) / 2, 0, w, H, 62); g.clip(); }
  const tongue = TONGUES.findLastIndex((at) => now >= at);
  if (now > TONGUES[0] && now < TONGUES[3] + .4) { g.globalAlpha = rushing ? .33 : 1; other(now, ink, accent); g.globalAlpha = 1; } else { g.globalAlpha = rushing ? .33 : dim(now); page(now, at, ink, accent); g.globalAlpha = 1; }
  g.restore();
  find(now); hands(now, at);
}

function put(text, x, y, colour) { g.fillStyle = colour; g.fillText(text, x, y); }
function page(now, at, ink, accent) {
  const q = query(now); let found = 0; const lines = new Map();
  const shown = (name) => !name.startsWith("13.") || now >= LAST + .25 * Number(name.slice(3));
  for (const [name, one] of at) {
    if (one.dot) { const grown = one.born < 0 ? 1 : settle((now - one.born) / .5); g.fillStyle = now < FILM[2].at ? DARK : accent(one.y); g.beginPath(); g.arc(one.x, one.y, one.size * grown, 0, TAU); g.fill(); continue; }
    if (now < one.born || !shown(name)) continue; if (name === stop && now > SUNSET[0] && now < SUNSET[1]) continue; if (name === bang && now >= MARK) continue;
    const line = name.split(".")[0]; if (!lines.has(line)) lines.set(line, []); lines.get(line).push([name, one]);
  }
  // What is being carried lies on a card of its own, above the rest.
  const held = now > DRAG[0] && now < DRAG[2] + .1 ? lines.get("9") : null; if (held) { lines.delete("9"); lines.set("9", held); }
  for (const [, list] of lines) { if (list === held) { const a = held[0][1], b = held.at(-1)[1], up = settle((now - DRAG[0]) / .2) * (1 - soft(ramp(now, DRAG[2], DRAG[2] + .1))), pad = a.size * .42, end = b.x + wide(b.text, b.face, Math.round(b.weight), b.size); g.save(); g.globalAlpha = up; g.fillStyle = "#1d3a4b"; g.shadowColor = "rgb(0 0 0 / .55)"; g.shadowBlur = 50; g.shadowOffsetY = 22; g.beginPath(); g.roundRect(a.x - pad, a.y - a.size * .98, end - a.x + pad * 2, a.size * 1.34, a.size * .26); g.fill(); g.restore(); }
    stage.says(list.map(([, one]) => one.text).join(" "), () => {
    for (const [name, one] of list) {
      const hop = now - HOP - order.indexOf(name) * .125, up = hop > 0 && hop < .5 && now < HOP + 2.6 ? Math.sin(Math.PI * clamp(hop / .3)) * 16 * (hop < .3) : 0, struck = hop > 0 && hop < .22 && now < HOP + 2.6;
      type(one.face, one.size, Math.round(one.weight)); g.textBaseline = "alphabetic"; const { x } = one, y = one.y - up;
      const colour = one.word?.link || struck ? accent(y) : ink(y - one.size * .35);
      put(one.text, x, y, colour);
      if (one.word?.link) { const own = wide(one.text, one.face, Math.round(one.weight), one.size), end = one.text.endsWith(":") ? own - wide(":", one.face, Math.round(one.weight), one.size) : own + wide(" ", one.face, Math.round(one.weight), one.size); g.fillStyle = accent(y); g.fillRect(x, y + one.size * .1, end, Math.max(1.5, one.size * .05)); }
      // What the search has found so far is marked, letters and all.
      if (q) { let k = -1; const low = one.text.toLowerCase(); while ((k = low.indexOf(q, k + 1)) >= 0) { found++; const w0 = Math.round(one.weight), a = x + (k ? g.measureText(one.text.slice(0, k)).width : 0), b = x + g.measureText(one.text.slice(0, k + q.length)).width, pad = one.size * .03; g.save(); g.beginPath(); g.roundRect(a - pad, y - one.size * .78, b - a + pad * 2, one.size * 1.0, one.size * .08); g.fillStyle = found === 1 ? "#ff9b3d" : "#ffd84a"; g.fill(); g.clip(); put(one.text, x, y, DARK); g.restore(); } }
    }
  }); }
  film.found = found;
}

// The same page in another tongue. The change runs down it line by line.
function other(now, ink, accent) {
  const rows = [["title", 0], ["title", 1], ["intro"], ["hero", 0], ["hero", 1], ["hero", 2], ...LANG.de.items.map((_, i) => ["items", i])];
  const order = (what, i) => what === "title" ? i : what === "intro" ? 2 : what === "hero" ? 5 + i : i;
  for (const [what, i = 0] of rows) {
    const k = TONGUES.findLastIndex((at) => now >= at + order(what, i) * .035), key = ["de", "ja", "ar"][k], lang = LANG[key] ?? { face: "Inter", title: TITLE, intro: INTRO, items: ITEMS, hero: ["German,", "Japanese", "and Arabic."] };
    const text = what === "intro" ? lang.intro : lang[what][i]; if (!text) continue;
    const face = lang.face, heavy = { "Noto Sans JP": 700, "Noto Sans Arabic": 700 }[face]; let size = { title: 236, intro: 40, hero: 104, items: 40 }[what], weight = heavy && what !== "items" && what !== "intro" ? heavy : { title: 700, intro: heavy ? 400 : 480, hero: 640, items: heavy ? 400 : 480 }[what];
    let own = wide(text, face, weight, size); const room = what === "items" || what === "intro" ? 736 : 850; if (own > room) { size *= room / own; own = room; }
    let x = { title: 120 - size * .055, intro: 1064, hero: 120 - size * .05, items: 1064 }[what]; const y = { title: 292 + i * 212, intro: 149, hero: 962 - (2 - i) * 107.1, items: 245 + i * 59.75 }[what];
    if (lang.right) x = W - x - own; type(face, size, weight); g.direction = lang.right ? "rtl" : "ltr"; g.textAlign = "left";
    stage.says(text, () => put(text, x, y, ink(y)));
    if (what === "items") { const side = lang.right ? W - 1064 + 25 : 1064 - 25; g.fillStyle = accent(y); g.beginPath(); g.arc(side, y - 14, 6, 0, TAU); g.fill(); }
  }
}

// The search field, and the count of what it has found.
function find(now) {
  if (now < FIND.from || now >= FIND.to) return; const q = query(now), y = mix(1100, 888, settle((now - FIND.from) / .4)) + 212 * soft(ramp(now, FIND.to - .2, FIND.to)), x = 1040;
  g.save(); g.fillStyle = "rgb(255 255 255 / .1)"; g.strokeStyle = "rgb(255 255 255 / .3)"; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, 760, 80, 20); g.fill(); g.stroke();
  g.strokeStyle = LIGHT; g.lineWidth = 4; g.lineCap = "round"; g.beginPath(); g.arc(x + 42, y + 37, 13, 0, TAU); g.moveTo(x + 52, y + 47); g.lineTo(x + 61, y + 56); g.stroke();
  type("Inter", 40, 520); const end = x + 86 + g.measureText(q).width; if (q) stage.says(q, () => put(q, x + 86, y + 54, LIGHT)); g.fillStyle = "#ff9b5c"; g.fillRect(end + 4, y + 20, 3, 42);
  if (q) { const count = `${film.found} found`; type("Inter", 30, 460); stage.says(count, () => put(count, x + 730 - g.measureText(count).width, y + 51, "#c9c6cf")); } g.restore();
}

// The pointer: it pulls the edge in, lets it go, and carries an item to the top of the list.
function hands(now, at) {
  const pull = now > PHONE[0] - .7 && now < PHONE[3] + .3, drag = now > DRAG[0] - .7 && now < DRAG[2] + .5; if (!pull && !drag) return;
  let x, y, press = 0; const from = [1500, 1130];
  if (pull) { const near = settle((now - PHONE[0] + .7) / .6), edge = W / 2 + width(now) / 2 - 6, off = settle((now - PHONE[3]) / .4); x = mix(from[0], edge - (now < PHONE[0] ? 6 : 0), near) + off * 120; y = mix(from[1], 640, near); press = now > PHONE[0] - .08 && now < PHONE[3] ? 1 : 0; }
  else { const one = at.get("9.0"), near = settle((now - DRAG[0] + .7) / .6), off = settle((now - DRAG[2] - .15) / .5); x = mix(from[0], one.x + one.size * 1.5, near); y = mix(from[1], one.y - one.size * .2, near); x += off * 260; y += off * 900 * off; press = now > DRAG[0] && now < DRAG[2] + .1 ? 1 : 0; }
  g.save(); g.translate(x, y); if (pull && press) {
    // On the edge it is the two-headed arrow.
    g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * 4, -3); g.lineTo(s * 20, -3); g.lineTo(s * 20, -12); g.lineTo(s * 36, 0); g.lineTo(s * 20, 12); g.lineTo(s * 20, 3); g.lineTo(s * 4, 3); g.closePath(); }
  } else { const k = 1.75 - .15 * press; g.scale(k, k); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 24.5); g.lineTo(5.6, 19.4); g.lineTo(9.3, 28); g.lineTo(13.6, 26.2); g.lineTo(9.9, 17.8); g.lineTo(17.4, 17.6); g.closePath(); }
  g.shadowColor = "rgb(0 0 0 / .4)"; g.shadowBlur = 14; g.shadowOffsetY = 4; g.lineJoin = "round"; g.strokeStyle = "#fff"; g.lineWidth = 4; g.stroke(); g.shadowColor = "transparent"; g.fillStyle = "#0b0b0d"; g.fill(); g.restore();
}

// ---------------------------------------------------------------- around the film

// Two keys, pressed as often as it takes.
function keys(t) {
  const near = settle((t - UNDO + .9) / .45) * (1 - soft(ramp(t, PRESS.at(-1)[0] + .25, PRESS.at(-1)[0] + .5))); if (near <= 0 || t > 46) return;
  const down = PRESS.reduce((m, [at]) => Math.max(m, ramp(t, at - .05, at) * (1 - ramp(t, at + .05, at + .13))), 0);
  ["⌘", "Z"].forEach((name, i) => {
    const x = 1504 + i * 156, y = 806 + (1 - near) * 320, press = i ? down : soft(ramp(t, UNDO - .3, UNDO - .15)), sink = press * 9;
    g.save(); g.fillStyle = "#8f8c86"; g.beginPath(); g.roundRect(x, y + 11, 140, 140, 28); g.shadowColor = "rgb(0 0 0 / .35)"; g.shadowBlur = 34; g.shadowOffsetY = 16; g.fill(); g.shadowColor = "transparent";
    const face = g.createLinearGradient(0, y, 0, y + 140); face.addColorStop(0, press > .5 ? "#e6e2d9" : "#fbf9f4"); face.addColorStop(1, press > .5 ? "#dcd7cc" : "#ebe7de"); g.fillStyle = face; g.beginPath(); g.roundRect(x, y + sink, 140, 140, 28); g.fill();
    type("Inter", 66, 560); g.textAlign = "center"; stage.says(name, () => put(name, x + 70, y + sink + 94, DARK)); g.restore();
  });
}
// On the bare page, where the undoing ended: one more line, in Times again.
function faster(t) {
  if (t < FASTER || t >= AGAIN) return; type("Times", 48, 400); g.fillStyle = DARK; g.beginPath(); g.arc(92, 308 - 15, 9, 0, TAU); g.fill(); stage.says(ITEMS[11], () => put(ITEMS[11], 120, 308, DARK));
}
// The mark tips over, falls, bounces along the foot of the frame and leaves.
const FALL = (() => { const G = 3400, parts = []; let t = 0, v = 0, y = 962 - 32, floor = H - 34; const first = Math.sqrt(2 * (floor - y) / G); parts.push([0, first, y, 0]); t = first; v = G * first; for (let i = 0; i < 6; i++) { v *= -.0; } let up = [980, 700, 470, 300, 180]; for (const u of up) { parts.push([t, t + 2 * u / G, floor, -u]); t += 2 * u / G; } return { G, parts, floor }; })();
function mark(now) {
  const s = now - MARK; if (s < 0 || s > 3) return; const spot = look(FILM.findIndex((f) => f.n === 13), W).get(bang), one = { ...spot, x: spot.x + spot.off * spot.size }, tip = soft(ramp(s, 0, .22)), f = Math.max(0, s - .2), part = FALL.parts.findLast(([a]) => f >= a), u = f - part[0], up = f > FALL.parts.at(-1)[1] ? FALL.floor : part[2] + part[3] * u + FALL.G * u * u / 2;
  const x = one.x + one.size * .14 + 14 * tip + 560 * f, y = Math.min(up, FALL.floor) + (one.y - 962), turn = .5 * tip + 5.2 * f;
  g.save(); g.translate(x, y); g.rotate(turn); type("Inter", one.size, 640); stage.says("!", () => put("!", -one.size * .14, 32, ACCENT[1])); g.restore();
}

const ready = Promise.all([document.fonts.load("500 40px Inter"), document.fonts.load("48px Times"), document.fonts.load('700 40px "Noto Sans JP"', "ノート"), document.fonts.load('700 40px "Noto Sans Arabic"', "خط")]);
stage.draw(async (t) => { await ready; g.clearRect(0, 0, W, H); const now = clock(t + 1e-4); rushing = t >= AGAIN && t < ON && now > 27.6 && now < 38; film(now); faster(t); keys(t); if (t >= ON) mark(now); });

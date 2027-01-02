// The 2D canvas: it writes what is drawn into one long list of numbers. The native side reads that list; nothing is drawn here.
//
// native.face(family, weight, italic, capitals, width)      -> number of a font face, or -1
// native.shape(faces, size, text, gap, word, how)    -> [width, ascent, descent, left, right, up, down, top of the em, piece, piece, ...]
// native.hit(list)                                   -> whether a point lies in a path, or on its line
// native.read, native.write                          -> a part of a canvas as numbers
(() => {
  const window = globalThis, inside = window.__inside, { refuse, missing, check } = inside;

  // plain: only moved or scaled alike; uneven: scaled more one way; turned: turned and scaled alike; skewed: all else that is not flat.
  const kind = (m) => {
    const [a, b, c, d] = m, det = a * d - b * c, near = (x, y) => Math.abs(x - y) <= 1e-6 * (Math.abs(x) + Math.abs(y));
    if (!(Math.abs(det) > 0)) return "flat";
    if (!b && !c && a > 0 && d > 0) return near(a, d) ? "plain" : "uneven";
    if (det < 0) return "mirrored";
    return near(Math.hypot(a, b), Math.hypot(c, d)) && Math.abs(a * c + b * d) <= 1e-6 * det ? "turned" : "skewed";
  };

  // ---- A list of numbers that grows ----
  class List {
    constructor() { this.data = new Float32Array(4096); this.n = 0; }
    room(more) { if (this.n + more > this.data.length) { const next = new Float32Array(Math.max(this.data.length * 2, this.n + more)); next.set(this.data.subarray(0, this.n)); this.data = next; } }
    put(...numbers) { this.room(numbers.length); this.data.set(numbers, this.n); this.n += numbers.length; }
    all(list) { this.room(list.length); this.data.set(list, this.n); this.n += list.length; }
  }
  // What src/skia.rs reads. Every list begins with a TARGET; nothing here works out how a thing is drawn, only what Blink would tell Skia.
  const TARGET = 1, RESET = 2, SAVE = 3, RESTORE = 4, MATRIX = 5, WAY = 6, CLIP = 7, RECT = 8, DRAW = 9, TEXT = 10, IMAGE = 11, WIPE = 12, KEEP = 13, NEAR = 20, ALONE = 22, SOLID = 23;
  const MOVE = 0, LINE = 1, QUAD = 2, CUBIC = 3, CLOSE = 4, ARC = 5, BOX = 6, ROUND = 7, TURN = 8, TANGENT = 9, PART = 10, ELLIPTIC = 11;
  const OPS = ["source-over", "destination-out", "destination-in", "source-in", "source-atop", "destination-over", "lighter", "xor", "copy", "source-out", "destination-atop", "multiply", "screen", "overlay", "darken", "lighten", "color-dodge", "color-burn", "hard-light", "soft-light", "difference", "exclusion", "hue", "saturation", "color", "luminosity"];

  const frame = new List();
  let canvases = 0, patterns = 0, target = -1;
  const put = (...numbers) => frame.put(...numbers);
  // Hands over what is drawn so far. The chip has it in order; nobody waits for it.
  const send = () => { target = -1; cuts.length = uses.length = 0; if (frame.n) { const n = frame.n; frame.n = 0; native.submit(frame.data.subarray(0, n)); } };
  // The list by canvases: where one's orders begin, and whose they are; and which canvas read which.
  const cuts = [], uses = [];
  const begin = (id) => { cuts.push([frame.n, id]); };
  // Hands over what was drawn on one canvas and leaves the others' waiting, as Chrome does: edges come out a little otherwise where drawing is broken off.
  const send_one = (id) => {
    if (uses.some(([reader, read]) => read === id || reader === id && cuts.some(([, whose]) => whose === read)) || cuts.some(([, whose]) => whose < 0)) return send();
    const now = new List(), later = new List(), left = []; let at = 0, whose = -1;
    for (const [to, next] of [...cuts, [frame.n, -1]]) { if (to > at) { if (whose !== id) left.push([later.n, whose]); (whose === id ? now : later).all(frame.data.subarray(at, to)); } at = to; whose = next; }
    cuts.splice(0, cuts.length, ...left); target = -1; frame.n = 0; frame.all(later.data.subarray(0, later.n)); if (now.n) native.submit(now.data.subarray(0, now.n));
  };

  // ---- Colours ----
  const { read_colour, told_colour, wrongly } = inside, colours = new Map();
  // What a text says: its colour and how the page reads it back, or null.
  function reading(text) {
    let c = colours.get(text);
    if (c === undefined) { c = read_colour(text); if (c) c.told = told_colour(c); if (colours.size > 5000) colours.clear(); colours.set(text, c); }
    return c;
  }
  const colour = (text) => reading(text).c;

  // ---- Fonts ----
  const fonts = new Map(), shapes = new Map();
  const CAPITALS = ["normal", "small-caps", "all-small-caps", "petite-caps", "all-petite-caps", "unicase", "titling-caps"];
  const cut_size = (v) => Math.fround(Math.floor(Math.fround(Math.fround(v) * 100)) / 100);
  const GENERIC = native.generic ?? { serif: "Times New Roman", "sans-serif": "Arial", monospace: "Menlo", cursive: "Script", fantasy: "Impact", "system-ui": ".AppleSystemUIFont", BlinkMacSystemFont: ".AppleSystemUIFont" };   // what the headless Chrome sets on a Mac (web_preferences.cc), not what the one with windows does
  const WIDTHS = inside.font_widths = { "ultra-condensed": 50, "extra-condensed": 62.5, condensed: 75, "semi-condensed": 87.5, "semi-expanded": 112.5, expanded: 125, "extra-expanded": 150, "ultra-expanded": 200 };
  const WEIGHTS = { normal: 400, bold: 700, bolder: 700, lighter: 100 }, INCHES = { px: 1, pt: 4 / 3, pc: 16, in: 96, cm: 96 / 2.54, mm: 96 / 25.4, q: 96 / 101.6 };
  const told_name = ([name, plain]) => plain || /^-?[a-z_][\w-]*$/i.test(name) && !(name in GENERIC) ? name : `"${name.replace(/["\\]/g, "\\$&")}"`;
  // What a font's text says: { weight, italic, caps, width, size, names, told: how the page reads it back }, or null.
  function parts(text, em = 10) {
    const m = /^\s*((?:(?:normal|italic|oblique|small-caps|bold|bolder|lighter|[\d.]+%?|[a-z]+-?(?:condensed|expanded)|condensed|expanded)\s+)*)([\d.]+(?:e-?\d+)?)([a-z%]+)(?:\s*\/\s*[\w.%]+)?\s+(.+)$/i.exec(text); if (!m) return null; let weight = 400, italic = 0, width = 100, caps = "normal";
    for (const word of m[1].toLowerCase().split(/\s+/)) { if (/^[\d.]+$/.test(word)) weight = +word; else if (/^[\d.]+%$/.test(word)) width = parseFloat(word); else if (word in WIDTHS) width = WIDTHS[word]; else if (word !== "normal" && word in WEIGHTS) weight = WEIGHTS[word]; else if (word === "italic" || word === "oblique") italic = 1; else if (word === "small-caps") caps = word; }
    const u = m[3].toLowerCase(), size = +m[2] * (INCHES[u] ?? { em, "%": em / 100, rem: 16, ex: em / 2, vw: innerWidth / 100, vh: innerHeight / 100 }[u] ?? NaN); if (Number.isNaN(size)) return null; const names = [];
    for (const one of m[4].matchAll(/\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|([^,"']+))\s*(?:,|$)/g)) { const quoted = one[1] ?? one[2]; if (quoted !== undefined) names.push([quoted.replace(/\\(.)/g, "$1"), false]); else { const n = one[3].trim().replace(/\s+/g, " "); if (!n.split(" ").every((w) => /^-?[a-z_\u0080-\uffff][\w\u0080-\uffff-]*$/i.test(w))) return null; const kind = n.toLowerCase(); names.push(kind in GENERIC ? [kind, true] : [n, n in GENERIC]); } } if (!names.length) return null;
    const told = (caps) => [italic && "italic", weight === 700 ? "bold" : weight !== 400 && weight, caps === "small-caps" && caps, `${+size.toPrecision(6)}px`, names.map(told_name).join(", ")].filter(Boolean).join(" ");
    return { weight, italic, caps, width, size: cut_size(size), names: names.map(([n]) => n), plain: names.filter(([, p]) => p).map(([n]) => n), told };   // in single precision, then cut to hundredths, as Blink has it (font_description.cc)
  }
  inside.font_parts = parts; let fonts_turn = 0; inside.fonts_changed = () => { fonts.clear(); fonts_turn++; inside.places++; }; inside.fonts_turn = () => fonts_turn;
  // caps: what fontVariantCaps says, if not what the text does. more: features and axes, "tnum=1 opsz:32". wide: what fontStretch says, if not what the text does.
  function font(text, caps = null, more = "", wide = null, em = 10) {
    const key = caps === null && !more && wide === null && em === 10 ? text : `${caps}/${more}/${wide}/${em}/${text}`; let f = fonts.get(key);
    if (f) return f; const asked = parts(text, em); if (!asked) return null; const { italic, size, names, plain, told } = asked, [weight, width] = [asked.weight, wide ?? asked.width].map((v) => Math.trunc(v * 4) / 4);   // Chrome keeps them in quarters (FontSelectionValue)
    caps ??= asked.caps;
    // Every font of the list may give letters that those before it lack, at last the one Chrome is set to.
    let face = -1, family, small; const faces = [], wants = [];
    for (const name of [...names, "Times New Roman"]) {
      const own = plain.includes(name) ? null : inside.web_face?.(name, weight, italic, size, more, width) ?? null;   // `serif` without quotes is never a font of the page's
      if (typeof own === "object" && own) { wants.push(own); continue; } if (own !== null) { if (caps !== "normal") missing("fontVariantCaps", `${caps} of a font from a file`); if (!faces.length) { family = "of the page"; face = own; } if (!faces.includes(own)) faces.push(own); continue; }
      const real = plain.includes(name) ? GENERIC[name] : name; let n = native.face(real, weight, italic, CAPITALS.indexOf(caps), width); if (n === -1) continue;
      if (n === -2) { if (CAPITALS.indexOf(caps) > 2) missing("fontVariantCaps", `${caps} that ${name} does not have`); n = native.face(real, weight, italic, 0, width); if (!faces.length) small = CAPITALS.indexOf(caps) - 1; }
      n = native.vary(n, /opsz~/.test(more) ? more : `${more} opsz~${size}`.trim()); if (!faces.length) { family = real; face = n; } if (!faces.includes(n)) faces.push(n);
    }
    if (face < 0) missing("font", `the font ${names}`);
    f = { face, faces, wants, turn: fonts_turn, small, size, text, told: told(caps), width, caps, family, weight, slant: italic ? "italic" : "upright" };
    if (fonts.size > 5000) fonts.clear();
    fonts.set(key, f);
    return f;
  }
  // [width, ascent, descent, ink left, right, up, down, top of the em, pieces], a piece being [face, size, glyph, x, y, glyph, x, y, ...].
  const faces_by_name = new Set(window.__proven.font.face);
  // A letter the font lacks but has the parts of ("\u1ed1" from "\u00f4" and an accent) is put together from them before another font is asked, as HarfBuzz does.
  const ACCENTED = /[\u00c0-\u052f\u1e00-\u1fff]/g, ACCENTS = /[\u00c0-\u052f\u1e00-\u1fff]/, made_of = new Map();
  const put_together = (f, c) => {
    const key = `${f.faces[0]}/${c}`; let to = made_of.get(key); if (to !== undefined) return to; const apart = c.normalize("NFD"), only = (t) => { const s = native.shape(f.faces, 100, t, 0, 0, 0).slice(8); return s.length > 0 && s.every((p) => p[0] === f.faces[0] && p.every((g, i) => i < 2 || (i - 2) % 3 || g > 0)); };
    const last = [...apart].at(-1), step = apart.slice(0, -last.length).normalize("NFC") + last; to = apart === c || only(c) || !only(apart) ? c : only(step) && step.length === last.length + 1 ? step : missing("font", `${c}, put together from more than two parts`); made_of.set(key, to); return to;
  };
  const shaped = (f, size, ...how) => { if (f.family === "Courier" && /[^ -~]/.test(how[0])) missing("fillText", `letters of Courier beyond ASCII, which that font keeps in places of its own: ${how[0]}`); if (/\u0644[\u064b-\u065f\u0670]*\u0644[\u064b-\u065f\u0670]+\u0647/.test(how[0])) missing("fillText", "the name of God with its vowels, for which fonts have a sign of its own"); if (ACCENTS.test(how[0])) how[0] = how[0].replace(ACCENTED, (c) => put_together(f, c)); const s = native.shape(f.faces, size, ...how); if (s.length === 1) missing("font", `more than ${s[0]} fonts`); return [...s.slice(0, 8), s.slice(8)]; };
  // Small capitals the font does not have are its large ones, smaller. f.small: 0 for small letters only, 1 for all.
  function small(f, text, gap, word, how) {
    const out = shaped(f, f.size, "", 0, 0, how), parts = f.small ? [text] : text.match(/[\p{Ll}\p{M}]+|[^\p{Ll}]+/gu) ?? [];
    for (const part of parts) {
      const s = shaped(f, f.small || /\p{Ll}/u.test(part) ? Math.round(Math.fround(f.size * Math.fround(.7))) : f.size, part.toUpperCase(), gap, word, how), x = out[0]; out[0] += s[0];
      if (s[4] > s[3]) { const first = out[4] === out[3]; out[3] = first ? s[3] + x : Math.min(out[3], s[3] + x); out[4] = first ? s[4] + x : Math.max(out[4], s[4] + x); out[5] = first ? s[5] : Math.max(out[5], s[5]); out[6] = first ? s[6] : Math.max(out[6], s[6]); }
      for (const [face, size, ...g] of s[8]) { for (let i = 1; i < g.length; i += 3) g[i] += x; out[8].push([face, size, ...g]); }
    }
    return out;
  }
  // The same font without the strength that macOS adds to letters.
  const thinned = inside.thinned = (f, smoothing) => { const how = smoothing === "antialiased" ? 12 : 4, thin = f.thin ??= {}; return thin[how] ??= { ...f, thin: null, face: native.feign(f.face, how), faces: f.faces.map((n) => native.feign(n, how)) }; };
  function shape(f, text, gap, word = 0, how = 0) {
    for (const one of f.wants) one.load();
    const key = `${f.faces}/${f.small ?? ""}/${f.size}/${gap}/${word}/${how}/${text}`;
    let s = shapes.get(key);
    if (!s) { if (shapes.size > 20000) shapes.clear(); shapes.set(key, s = f.small === undefined ? shaped(f, f.size, text, gap, word, how) : small(f, text, gap, word, how)); }
    return s;
  }

  // ---- Paths, as Blink keeps them (canvas_path.cc): in the page's own numbers, moved back whenever the matrix changes ----
  // A lone line and a lone turn stay what they are, since Skia draws those by other ways than a path.
  const F = Math.fround, WHOLE = F(2 * Math.PI), DEG = 180 / Math.PI;
  const real = (...n) => isFinite(n.reduce((a, b) => a + b, 0));
  const times = (m, a, b, c, d, e, f) => [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]];
  const back = ([a, b, c, d, e, f]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k]; };
  const angles = (from, to, reverse) => {
    from = F(from); to = F(to); let a = F(from % WHOLE); if (a < 0) { a = F(a + WHOLE); if (a >= WHOLE) a = F(a - WHOLE); } let b = F(to + F(a - from));
    if (!reverse && F(b - a) >= WHOLE) b = F(a + WHOLE); else if (reverse && F(a - b) >= WHOLE) b = F(a - WHOLE); else if (!reverse && a > b) b = F(a + F(WHOLE - F(F(a - b) % WHOLE))); else if (reverse && a < b) b = F(a - F(WHOLE - F(F(b - a) % WHOLE)));
    return [a, b];
  };
  class Way {
    v = []; line = null; arc_ = null; begun = false;
    get empty() { return !this.v.length && !this.line && !this.arc_; }
    settle() {
      const { line, arc_ } = this; this.line = this.arc_ = null;
      if (line) { this.v.push(MOVE, line[0], line[1]); if (line.length > 2) this.v.push(LINE, line[2], line[3]); this.begun = true; }
      if (arc_) { this.#turn(...arc_); if (arc_.closed) this.v.push(CLOSE); }
      return this;
    }
    #turn(x, y, rx, ry, from, sweep) { this.begun = true; this.v.push(ARC, F(x - rx), F(y - ry), F(x + rx), F(y + ry), F(from * DEG), F(sweep * DEG)); }
    #curve(kind, ...p) { if (!real(...p)) return; this.settle(); if (!this.begun) { this.v.push(MOVE, p[0], p[1]); this.begun = true; } this.v.push(kind, ...p); }
    // Turned by m: points so far go to its other side.
    move(m) { if (this.empty) return; this.settle(); const v = this.v, n = v.length - 7; if (this.turned === v.length) v.splice(n + 1, 6, ...times(m, ...v.slice(n + 1))); else v.push(TURN, ...m); this.turned = v.length; }
    // Another path in this one, moved by a matrix of its own.
    add(way, m) { const { v } = Object.assign(new Way(), way, { v: [...way.v] }).settle(); this.settle(); this.v.push(PART, v.length, ...m, ...v); this.begun ||= v.length > 0; }

    moveTo(x, y) { if (!real(x, y)) return; if (this.empty) this.line = [x, y]; else { this.settle(); this.v.push(MOVE, x, y); this.begun = true; } }
    lineTo(x, y) { if (!real(x, y)) return; if (this.empty) this.line = [x, y]; if (this.line?.length === 2 && !this.v.length) { this.line.push(x, y); return; } this.settle(); if (!this.begun) { this.v.push(MOVE, x, y); this.begun = true; } this.v.push(LINE, x, y); }
    quadraticCurveTo(a, b, x, y) { this.#curve(QUAD, a, b, x, y); }
    bezierCurveTo(a, b, c, d, x, y) { this.#curve(CUBIC, a, b, c, d, x, y); }
    closePath() {
      if (this.empty) return;
      if (this.line && (this.line.length === 2 || this.line[0] === this.line[2] && this.line[1] === this.line[3])) { this.line.length = 2; return; }
      if (this.arc_) this.arc_.closed = true; else { this.settle(); this.v.push(CLOSE); }
    }
    arcTo(a, b, c, d, r) { if (r < 0) throw wrongly("IndexSizeError", "a radius below 0"); this.#curve(TANGENT, a, b, c, d, r); }
    rect(x, y, w, h) { if (!real(x, y, w, h)) return; if (!w && !h) return this.moveTo(x, y); this.settle(); this.begun = true; x = F(x); y = F(y); this.v.push(BOX, x, y, F(x + F(w)), F(y + F(h))); }
    arc(x, y, r, from, to, reverse = false) {
      if (!real(x, y, r, from, to)) return; if (r < 0) throw wrongly("IndexSizeError", "a radius below 0");
      this.settle(); if (!r || from === to) return this.lineTo(x + r * Math.cos(from), y + r * Math.sin(from));
      const [a, b] = angles(from, to, reverse); x = F(x); y = F(y); r = F(r);
      if (this.empty && r >= 1) this.arc_ = [x, y, r, r, a, F(b - a)]; else this.#turn(x, y, r, r, a, F(b - a));
    }
    ellipse(x, y, rx, ry, turn, from, to, reverse = false) {
      if (!real(x, y, rx, ry, turn, from, to)) return; if (rx < 0 || ry < 0) throw wrongly("IndexSizeError", "a radius below 0");
      const [a, b] = angles(from, to, reverse), c = Math.cos(turn), s = Math.sin(turn); this.settle();
      if (!rx || !ry || a === b) { const on = (t) => this.lineTo(x + rx * Math.cos(t) * c - ry * Math.sin(t) * s, y + rx * Math.cos(t) * s + ry * Math.sin(t) * c); on(a); if (!rx && !ry || a === b) return; const q = Math.PI / 2; if (b > a) for (let t = a - a % q + q; t < b; t += q) on(t); else for (let t = a - a % q; t > b; t -= q) on(t); return on(b); }
      if (!turn) return this.#turn(x, y, rx, ry, a, F(b - a));
      const m = [c, s, -s, c, x, y]; this.move(back(m)); this.#turn(0, 0, rx, ry, a, F(b - a)); this.move(m);
    }
    roundRect(x, y, w, h, radii = 0) {
      if (!real(x, y, w, h)) return;
      const r = [radii].flat().map((v) => typeof v === "object" ? [v.x ?? 0, v.y ?? 0] : [+v, +v]), [a, b = a, c = a, d = b] = r; if (r.flat().some((v) => v < 0)) throw Object.assign(new RangeError("a radius below 0"));
      let q = [a, b, c, d]; if (w < 0) { x += w; w = -w; q = [q[1], q[0], q[3], q[2]]; } if (h < 0) { y += h; h = -h; q = [q[3], q[2], q[1], q[0]]; }
      this.settle(); this.begun = true; this.v.push(ROUND, x, y, F(x + w), F(y + h), ...q.flat()); if (q.flat().some(Boolean) && w && h) this.v.push(MOVE, x, y);
    }
    // How far it reaches, or further: what lies between is not left out. Everything where that is not simple.
    box() {
      const { line, arc_, v } = this, b = [Infinity, Infinity, -Infinity, -Infinity], at = (x, y) => { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); };
      if (line) { at(line[0], line[1]); if (line.length > 2) at(line[2], line[3]); } if (arc_) { const [x, y, p, q] = arc_; at(x - p, y - q); at(x + p, y + q); }
      for (let i = 0; i < v.length;) { const kind = v[i++], n = [2, 2, 4, 6, 0, 6, 4, 12][kind]; if (n === undefined) return [-Infinity, -Infinity, Infinity, Infinity]; for (let k = 0; k < (kind >= ARC ? 4 : n); k += 2) at(v[i + k], v[i + k + 1]); i += n; }
      return b;
    }
    // As a list: which rule fills it (1 for evenodd), what it is (1 a lone line, 2 a lone turn, 0 all else), how many numbers, and those.
    write(list, rule) {
      const { line, arc_, v } = this;
      if (line) list.put(rule, 1, 4, ...line, ...line.length === 2 ? line : []); else if (arc_) list.put(rule, 2, 7, ...arc_, arc_.closed ? 1 : 0); else { list.put(rule, 0, v.length); list.all(v); }
    }
  }

  // ---- Paints that are not one colour: the numbers they begin with ----
  class CanvasGradient {
    #whole = null;
    constructor(row, kind, ...q) { this.row = row; this.how = [kind, ...q]; this.stops = []; if (!q.every(Number.isFinite)) throw new TypeError(`${row}: a value that is not finite`); }
    addColorStop(at, text) { at = +at; if (!(at >= 0 && at <= 1)) throw wrongly("IndexSizeError", `${at} is not between 0 and 1`); if (!reading(text = String(text))) throw wrongly("SyntaxError", `${text} is no colour`); at = F(at); let i = this.stops.length; while (i && this.stops[i - 1][0] > at) i--; this.stops.splice(i, 0, [at, ...colour(text)]); this.#whole = null; }
    numbers() { return this.#whole ??= [...this.how, this.stops.length, ...this.stops.flat()]; }
  }
  const REPEATS = { repeat: [1, 1], "repeat-x": [1, 0], "repeat-y": [0, 1], "no-repeat": [0, 0], "": [1, 1] };
  class CanvasPattern {
    constructor(id, repeats) { Object.assign(this, { id, repeats, m: [1, 0, 0, 1, 0, 0] }); }
    setTransform(m) { const { a, b, c, d, e, f } = DOMMatrix.from(m); this.m = [a, b, c, d, e, f]; }
    numbers(smooth) { return [4, this.id, smooth, ...this.repeats, ...this.m]; }
  }

  // ---- CSS filters, as Blink builds them (filter_effect_builder.cc): how many, then for each its kind, how many numbers, and those ----
  const BLUR = 1, SHADOW = 2, COLOURS = 3, LINEAR = 4, TABLE = 5, FADE = 6;
  const TONES = {
    brightness: (k) => [LINEAR, 2, k, 0], contrast: (k) => [LINEAR, 2, k, .5 - .5 * k], opacity: (k) => [FADE, 2, 0, Math.min(1, k)], invert: (k) => { k = Math.min(1, k); return [TABLE, 2, k, 1 - k]; },
    grayscale: (k) => { const o = 1 - Math.min(1, k); return [COLOURS, 20, .2126 + .7874 * o, .7152 - .7152 * o, .0722 - .0722 * o, 0, 0, .2126 - .2126 * o, .7152 + .2848 * o, .0722 - .0722 * o, 0, 0, .2126 - .2126 * o, .7152 - .7152 * o, .0722 + .9278 * o, 0, 0, 0, 0, 0, 1, 0]; },
    sepia: (k) => { const o = 1 - Math.min(1, k); return [COLOURS, 20, .393 + .607 * o, .769 - .769 * o, .189 - .189 * o, 0, 0, .349 - .349 * o, .686 + .314 * o, .168 - .168 * o, 0, 0, .272 - .272 * o, .534 - .534 * o, .131 + .869 * o, 0, 0, 0, 0, 0, 1, 0]; },
    saturate: (n) => [COLOURS, 20, .213 + .787 * n, .715 - .715 * n, .072 - .072 * n, 0, 0, .213 - .213 * n, .715 + .285 * n, .072 - .072 * n, 0, 0, .213 - .213 * n, .715 - .715 * n, .072 + .928 * n, 0, 0, 0, 0, 0, 1, 0],
    "hue-rotate": (a) => { const c = Math.cos(a), s = Math.sin(a); return [COLOURS, 20, .213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928, 0, 0, .213 - c * .213 + s * .143, .715 + c * .285 + s * .14, .072 - c * .072 - s * .283, 0, 0, .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072, 0, 0, 0, 0, 0, 1, 0]; },
  };
  const LENGTHS = { px: 1, pt: 4 / 3, em: 16, rem: 16, "": 1 }, length = (t) => { const m = /^([+-]?[\d.]+(?:e[+-]?\d+)?)([a-z]*)$/i.exec(t); return m && m[2] in LENGTHS ? m[1] * LENGTHS[m[2]] : NaN; };
  const TURNS = { deg: Math.PI / 180, rad: 1, turn: 2 * Math.PI, grad: Math.PI / 200, "": 1 }, angle = (t) => { const m = /^([+-]?[\d.]+(?:e[+-]?\d+)?)([a-z]*)$/i.exec(t); return m && m[2] in TURNS ? m[1] * TURNS[m[2]] : NaN; };
  // Splits at spaces, or at any other sign, that lie in no brackets.
  const pieces = (text, at = /\s/) => { const out = [""]; let deep = 0; for (const c of text) { if (c === "(") deep++; if (c === ")") deep--; if (!deep && at.test(c)) out.push(""); else out[out.length - 1] += c; } return out.map((x) => x.trim()).filter(Boolean); };
  const filters = new Map();
  // Gives { facts: what there is to check, numbers }, or null for what Blink does not understand.
  // canvas: whose drawing it is for; a filter of the page's own is measured by it.
  function filter(text, canvas = null) {
    let f = filters.get(text), own = false; if (f !== undefined) return f;
    const facts = [], numbers = [0], read = () => {
      if (text.trim() !== "none") for (const one of pieces(text)) {
        const [, name, inner] = /^([a-z-]+)\((.*)\)$/s.exec(one) ?? [];
        if (name === "blur") { const s = length(inner.trim() || "0"); if (!(s >= 0)) return null; if (!s) continue; facts.push({ blur: s }); numbers.push(BLUR, 1, s); }
        else if (name === "drop-shadow") { const p = pieces(inner), n = p.map(length), l = n.filter((v) => !Number.isNaN(v)), c = p.find((_, i) => Number.isNaN(n[i])); if (l.length < 2 || c && !reading(c)) return null; facts.push({ "shadow's blur": l[2] ?? 0 }); numbers.push(SHADOW, 7, l[0], l[1], l[2] ?? 0, ...colour(c ?? "#000")); }
        else if (name in TONES) { const t = inner.trim(), v = name === "hue-rotate" ? angle(t || "0") : t.endsWith("%") ? parseFloat(t) / 100 : +(t || 1); if (Number.isNaN(v)) return null; facts.push({}); numbers.push(...TONES[name](v)); }
        else if (name === "url") { own = true; const made = canvas && inside.effect(inner.trim().replace(/^(["'])(.*)\1$/, "$2"), null, null, [0, 0, canvas.width, canvas.height]); if (!made) continue; facts.push({}); numbers.push(...made); }
        else return null;
        numbers[0]++;
      }
      return { facts, numbers };
    };
    f = read(); if (own) return f; if (filters.size > 2000) filters.clear(); filters.set(text, f); return f;
  }

  const CAPS = ["butt", "round", "square"], JOINS = ["miter", "round", "bevel"];
  // What a canvas is set to at first, beside its font.
  const PLAIN = { fillStyle: "#000000", strokeStyle: "#000000", globalAlpha: 1, globalCompositeOperation: "source-over", lineWidth: 1, lineCap: "butt", lineJoin: "miter", miterLimit: 10, lineDashOffset: 0, shadowBlur: 0, shadowColor: "rgba(0, 0, 0, 0)", shadowOffsetX: 0, shadowOffsetY: 0, textAlign: "start", textBaseline: "alphabetic", letterSpacing: "0px", wordSpacing: "0px", fontKerning: "auto", textRendering: "auto", direction: "ltr", lang: "inherit", filter: "none", imageSmoothingEnabled: true, imageSmoothingQuality: "low" };

  // What a setting may be set to; anything else leaves it as it was. Gives what it is then.
  const number = (ok) => (v) => { v = Number(v); return Number.isFinite(v) && ok(v) ? v : undefined; }, one_of = (...all) => (v) => all.includes(v = String(v)) ? v : undefined, paint_of = (v) => v instanceof CanvasGradient || v instanceof CanvasPattern ? v : reading(v = String(v))?.told;
  const far_off = (v) => { v = String(v); return Number.isNaN(length(v)) || /^-?[\d.]+$/.test(v) && parseFloat(v) ? undefined : v; };
  const SETTINGS = {
    fillStyle: paint_of, strokeStyle: paint_of, shadowColor: (v) => reading(String(v))?.told, globalAlpha: number((v) => v >= 0 && v <= 1), globalCompositeOperation: one_of(...OPS), lineWidth: number((v) => v > 0), lineCap: one_of("butt", "round", "square"),
    lineJoin: one_of("miter", "round", "bevel"), miterLimit: number((v) => v > 0), lineDashOffset: number(() => true), shadowBlur: number((v) => v >= 0), shadowOffsetX: number(() => true), shadowOffsetY: number(() => true), textAlign: one_of("start", "left", "center", "right", "end"),
    textBaseline: one_of("alphabetic", "top", "middle", "bottom", "hanging", "ideographic"), letterSpacing: far_off, wordSpacing: far_off, fontKerning: one_of("auto", "normal", "none"), textRendering: one_of("auto", "optimizeSpeed", "optimizeLegibility", "geometricPrecision"), direction: one_of("ltr", "rtl", "inherit"), lang: String,
    filter: (v) => filter(v = String(v)) ? v : undefined, imageSmoothingEnabled: Boolean, imageSmoothingQuality: one_of("low", "medium", "high"),
  };
  // The size of something in canvas pixels.
  const px = (m, w, h) => ({ width: Math.abs(w) * Math.hypot(m[0], m[1]), height: Math.abs(h) * Math.hypot(m[2], m[3]) });

  const UNSET = { ...font("10px Helvetica") }, FLAT = [1, 0, 0, 1, 0, 0];

  // An SVG file as pixels, in its own size.
  const whole_drawing = ({ drawing: p, width: w, height: h }) => { const c = plain_canvas(Math.round(w) || 1, Math.round(h) || 1); c.getContext("2d").drawImage(new window.ImageBitmap(p), 0, 0, c.width, c.height); return inside.source(c, null); };
  class Context2D {
    #font = UNSET; #saved = []; #m = FLAT; #moved = false; #way = new Way(); #dashes = []; #again = false;
    near = false; #solid;
    // often: willReadFrequently. Such a canvas is drawn by the processor.
    // solid: it was asked for without transparency, and is black where nothing is.
    constructor(canvas, often, solid = false) { this.#solid = solid; this.canvas = canvas; this.id = canvases++; if (solid) { begin(this.id); put(SOLID, this.id); target = -1; } if (canvas.$alone) { begin(this.id); put(ALONE, this.id); target = -1; } this.#often = often; if (often) this.#bring(); this.#plain(); }
    #bring(near = true) { this.near = near; begin(this.id); put(NEAR, this.id, near ? 1 : 0); target = -1; }
    #often = false; #reads = 0; #touched = false; #stays = false;
    // Once a page has read a canvas twice, the processor draws it from then on.
    // As soon as something that lies on the chip is drawn on it, the chip draws it from then on (WillDrawImage), also one that was asked for with willReadFrequently.
    #sees(from) {
      const c = from?.__context ?? (from instanceof window.ImageBitmap ? from.canvas?.__context : null); if (!this.near || this.canvas.$alone || !c || c.near) return;
      if (this.#often) { this.#often = false; this.#stays = true; } this.#bring(false);
    }
    #plain() {
      const { width, height } = this.canvas; check("canvas", { width, height }); if (Math.max(width, height) > 16384) missing("canvas", `${width}x${height}, more than the graphics chip takes`);
      Object.assign(this, PLAIN); this.#font = UNSET; this.#saved = []; this.#dashes = []; this.#grained = 0; this.#m = FLAT; this.#moved = false; this.#way = new Way(); target = this.id; begin(this.id); put(TARGET, this.id, width, height, RESET); if (this.#solid) this.#black(0, 0, width, height);
    }
    reset() { this.#plain(); this.#again = true; }
    #black(...box) { const own = {}; for (const k of ["fillStyle", "globalAlpha", "globalCompositeOperation", "shadowColor", "filter"]) { own[k] = this[k]; this[k] = PLAIN[k]; } this.fillRect(...box); Object.assign(this, own); }
    get fontVariantCaps() { return this.#font.caps; }
    set fontVariantCaps(v) { if (!CAPITALS.includes(v = String(v)) || v === this.#font.caps) return; if (v !== "normal") check("fontVariantCaps", { value: v }); this.#font = font(this.#font.text, v, "", this.#font.width, this.#font.em); }
    get fontStretch() { const { width } = this.#font; return Object.keys(WIDTHS).find((k) => WIDTHS[k] === width) ?? "normal"; }
    set fontStretch(v) { const width = (v = String(v)) === "normal" ? 100 : WIDTHS[v]; if (width === undefined || width === this.#font.width) return; check("fontStretch", { value: v }); this.#font = font(this.#font.text, this.#font.caps, "", width, this.#font.em); }
    get font() { return this.#font.told; }
    // A new font is without small capitals and as wide as it says itself, whatever was set before.
    // The same words again change nothing, not even what fontVariantCaps and fontStretch said since.
    set font(text) { const em = /[\d.](em|ex|%)/i.test(text = String(text)) && this.canvas.isConnected ? inside.styled(this.canvas).fontSize : 10, f = text === this.#font.text && this.#font !== UNSET && em === 10 ? null : font(text, null, "", null, em); if (f) this.#font = f.em === em ? f : Object.assign(f, { em }); }

    #here() { this.#touched = true; if (target !== this.id) { target = this.id; begin(this.id); put(TARGET, this.id, this.canvas.width, this.canvas.height); } }
    #ready() { this.#here(); if (this.#moved) { this.#moved = false; put(MATRIX, ...this.#m); } }
    // reader: the context that draws it; null: somebody wants its texture now.
    give(reader) { if (reader) uses.push([reader.id, this.id]); else send_one(this.id); }
    get how() { return 0; } get high() { return this.canvas.height; }

    save() { check("save", {}); this.#here(); put(SAVE); const s = { m: this.#m, font: this.#font, dashes: this.#dashes, grained: this.#grained }; for (const k in PLAIN) s[k] = this[k]; this.#saved.push(s); }
    restore() { const s = this.#saved.pop(); if (!s) return; this.#here(); put(RESTORE); this.#turn(s.m); this.#font = s.font; this.#dashes = s.dashes; this.#grained = s.grained; for (const k in PLAIN) this[k] = s[k]; }
    get #flat() { const m = this.#m; return !(m[0] * m[3] - m[1] * m[2]); }
    // To another matrix altogether.
    #turn(m) { if (!this.#way.empty) { if (!this.#flat) this.#way.move(this.#m); this.#m = m; if (!this.#flat) this.#way.move(back(m)); } this.#m = m; this.#moved = true; }
    #by(...n) { if (!real(...n)) return; this.#m = times(this.#m, ...n); this.#moved = true; if (!this.#way.empty && !this.#flat) this.#way.move(back(n)); }
    setTransform(a = 1, b = 0, c = 0, d = 1, e = 0, f = 0) { if (typeof a === "object") ({ a, b, c, d, e, f } = DOMMatrix.from(a)); if (real(a, b, c, d, e, f)) this.#turn([a, b, c, d, e, f]); }
    resetTransform() { this.#turn(FLAT); }
    getTransform() { return new DOMMatrix(this.#m); }
    transform(a, b, c, d, e, f) { this.#by(a, b, c, d, e, f); }
    translate(x, y) { this.#by(1, 0, 0, 1, x, y); }
    scale(x, y) { if (!real(x, y)) return; check("scale", { factor: Math.min(Math.abs(x), Math.abs(y)) }); check("scale", { factor: Math.max(Math.abs(x), Math.abs(y)) }); this.#by(x, 0, 0, y, 0, 0); }
    rotate(a) { const snap = (v) => Math.abs(v) <= 1 / 65536 ? 0 : v, c = snap(Math.cos(a)), s = snap(Math.sin(a)); this.#by(c, s, -s, c, 0, 0); }   // a turn by a right angle is exact (SkScalarSinSnapToZero)
    beginPath() { this.#way = new Way(); }
    moveTo(x, y) { this.#way.moveTo(x, y); }
    lineTo(x, y) { this.#way.lineTo(x, y); }
    quadraticCurveTo(a, b, x, y) { this.#way.quadraticCurveTo(a, b, x, y); }
    bezierCurveTo(a, b, c, d, x, y) { this.#way.bezierCurveTo(a, b, c, d, x, y); }
    closePath() { this.#way.closePath(); }
    arcTo(a, b, c, d, r) { check("arcTo", {}); this.#way.arcTo(a, b, c, d, r); }
    rect(x, y, w, h) { this.#way.rect(x, y, w, h); }
    #round(row, ...r) { const m = this.#m, k = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])); if (k) check(row, { radius: Math.max(...r) * k, matrix: kind(m) }); else check(row, { matrix: "flat" }); }
    arc(x, y, r, from, to, reverse) { this.#round("arc", r); this.#way.arc(x, y, r, from, to, reverse); }
    ellipse(x, y, rx, ry, turn, from, to, reverse) { this.#round("ellipse", rx, ry); this.#way.ellipse(x, y, rx, ry, turn, from, to, reverse); }
    roundRect(x, y, w, h, radii) { check("roundRect", { ...px(this.#m, w, h), matrix: kind(this.#m) }); this.#way.roundRect(x, y, w, h, radii); }

    // Whether fills, bit 1, and lines, bit 2, are dithered: once one was drawn in a gradient, all that follow it in this state are.
    #grained = 0;
    // How to put something down. kind: 0 filled, 1 as a line, 2 a picture. The numbers begin where the frame's list ends.
    #paint(kind) {
      const style = kind === 1 ? this.strokeStyle : this.fillStyle, more = kind === 2 || typeof style === "string" ? null : style.numbers(this.#smooth), f = this.filter === "none" ? null : filter(this.filter, this.canvas), k = this.#dashes, op = OPS.indexOf(this.globalCompositeOperation);
      if (this.#solid && /^(copy|xor|(source|destination)-(in|out)|destination-atop)$/.test(this.globalCompositeOperation)) missing("alpha: false", `with ${this.globalCompositeOperation}`);
      check("globalAlpha", { value: this.globalAlpha }); check("globalCompositeOperation", { value: this.globalCompositeOperation }); if (more && style.row) check(style.row, { stops: style.stops.length });
      frame.room(40 + (more?.length ?? 0) + (f?.numbers.length ?? 0) + k.length); const d = frame.data; let i = frame.n;
      if (more && style.row) this.#grained |= 1 << kind;
      d[i++] = kind | (this.#grained >> kind & 1) << 2; d[i++] = this.globalAlpha; d[i++] = op;
      const s = this.shadowBlur || this.shadowOffsetX || this.shadowOffsetY ? colour(this.shadowColor) : null;
      if (s?.[3]) { check("shadowBlur", { value: this.shadowBlur }); d[i++] = 1; d[i++] = this.shadowBlur / 2; d[i++] = this.shadowOffsetX; d[i++] = this.shadowOffsetY; d[i++] = s[0]; d[i++] = s[1]; d[i++] = s[2]; d[i++] = s[3]; } else d[i++] = 0;
      if (f) { for (const one of f.facts) check("filter", one); d.set(f.numbers, i); i += f.numbers.length; } else d[i++] = 0;
      if (kind === 1) { this.#width(); d[i++] = this.lineWidth; d[i++] = CAPS.indexOf(this.lineCap); d[i++] = JOINS.indexOf(this.lineJoin); d[i++] = this.miterLimit; d[i++] = this.lineDashOffset; d[i++] = k.length; d.set(k, i); i += k.length; }
      if (more) { d.set(more, i); i += more.length; } else if (kind < 2) { const c = colour(style); d[i++] = 0; d[i++] = c[0]; d[i++] = c[1]; d[i++] = c[2]; d[i++] = c[3]; }
      frame.n = i;
    }
    get #smooth() { return this.imageSmoothingEnabled ? 1 + ["low", "medium", "high"].indexOf(this.imageSmoothingQuality) : 0; }
    #width() {
      const m = this.#m, w = this.lineWidth, a = w * Math.hypot(m[0], m[1]), b = w * Math.hypot(m[2], m[3]); check("lineWidth", { pixels: Math.min(a, b) }); check("lineWidth", { pixels: Math.max(a, b) }); check("lineCap", { value: this.lineCap }); check("lineJoin", { value: this.lineJoin });
      check("miterLimit", { value: this.miterLimit }); if (this.#dashes.length) check("setLineDash", { count: this.#dashes.length }); if (this.lineDashOffset) check("lineDashOffset", { value: this.lineDashOffset });
    }
    #draw(kind, way, rule) { if (this.#flat || way.empty || way.line && (!kind || way.line.length === 2)) return; this.#ready(); put(WAY); way.write(frame, rule === "evenodd" ? 1 : 0); put(DRAW); this.#paint(kind); }
    fill(a = "nonzero", b = "nonzero") { const [way, rule] = a instanceof Path2D ? [a, b] : [this.#way, a]; check("fill", { rule }); this.#draw(0, way, rule); }
    stroke(path) { check("stroke", { matrix: kind(this.#m) }); this.#draw(1, path ?? this.#way); }
    clip(a = "nonzero", b = "nonzero") { const [way, rule] = a instanceof Path2D ? [a, b] : [this.#way, a]; check("clip", { rule }); this.#ready(); put(WAY); way.write(frame, rule === "evenodd" ? 1 : 0); put(CLIP); }
    #rect(kind_, row, x, y, w, h) {
      if (!real(x, y, w, h)) return; check(row, { ...px(this.#m, w, h), matrix: kind(this.#m) }); if (this.#flat || !w && !h) return; if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
      this.#ready(); put(RECT, x, y, F(F(x) + F(w)), F(F(y) + F(h))); this.#paint(kind_);
    }
    fillRect(x, y, w, h) { this.#rect(0, "fillRect", x, y, w, h); }
    strokeRect(x, y, w, h) { this.#rect(1, "strokeRect", x, y, w, h); }
    clearRect(x, y, w, h) { if (!real(x, y, w, h)) return; check("clearRect", { ...px(this.#m, w, h), matrix: kind(this.#m) }); if (this.#flat) return; if (this.#solid) return this.#black(x, y, w, h); this.#ready(); put(WIPE, Math.min(x, x + w), Math.min(y, y + h), Math.max(x, x + w), Math.max(y, y + h)); }
    setLineDash(list) { const l = [...list].map(Number); if (l.every((v) => v >= 0 && v < Infinity)) this.#dashes = l.length % 2 ? [...l, ...l] : l; }
    getLineDash() { return [...this.#dashes]; }
    createLinearGradient(...q) { return new CanvasGradient("createLinearGradient", 1, ...q.slice(0, 4).map(Number)); }
    createRadialGradient(...q) { if (q[2] < 0 || q[5] < 0) throw wrongly("IndexSizeError", "a radius below 0"); return new CanvasGradient("createRadialGradient", 2, ...q.slice(0, 6).map(Number)); }
    createConicGradient(...q) { return new CanvasGradient("createConicGradient", 3, ...q.slice(0, 3).map(Number)); }
    // Keeps the picture as it is now, whatever becomes of its canvas.
    createPattern(from, how) {
      const repeats = REPEATS[how ?? ""]; if (!repeats) throw wrongly("SyntaxError", `${how} is no way to repeat`); let source = inside.source(from, this); if (source?.drawing) source = whole_drawing(source); if (!source && from.localName !== "canvas") return null; check("createPattern", { repeats: how || "repeat" });
      const id = patterns++; if (source) { target = -1; begin(-1); put(KEEP, id, source.id, source.how, source.high); } return new CanvasPattern(id, repeats);
    }

    // What a font and the settings of a text must be, whether it is drawn or measured.
    #text0() {
      const f = this.#face; if (f === UNSET && (!this.canvas.isConnected || this.#again)) refuse("font", "never set since the canvas was made or reset"); check("font", { ...(f.family !== "of the page" && { [faces_by_name.has(f.family) ? "face" : "family"]: f.family }), weight: f.weight, slant: f.slant, size: f.size }); if (f.slant === "italic") check("font", { "weight of italics": f.weight });
      check("letterSpacing", { em: +(this.#wide(this.letterSpacing) / (f.size || 1)).toFixed(6) });
      check("textAlign", { value: this.textAlign }); check("textBaseline", { value: this.textBaseline });
    }
    // The font as it is by now: a file may have come since it was set.
    get #face() { const f = this.#font; return f.turn === fonts_turn || f === UNSET ? f : this.#font = Object.assign(font(f.text, f.caps, "", f.width, f.em), { em: f.em }); }
    #wide(text) { return /em$/.test(text) ? parseFloat(text) * this.#font.size : length(text); }
    // What a text is set with, beside its font.
    #set(text) {
      const cut = (v) => Math.trunc(this.#wide(v) * 65536) / 65536, gap = cut(this.letterSpacing), loose = this.fontKerning === "none"; if (parseFloat(this.wordSpacing)) check("wordSpacing", {}); for (const k of ["fontKerning", "textRendering", "direction", "lang"]) if (this[k] !== PLAIN[k]) check(k, { value: this[k] });
      const smooth = inside.smoothing_said && this.canvas.isConnected ? inside.styled(this.canvas).webkitFontSmoothing : "auto", thin = this.textRendering === "geometricPrecision" || smooth === "antialiased";
      return shape(thin ? thinned(this.#face, smooth) : this.#face, text, gap, cut(this.wordSpacing), loose + 18 * (!loose && (this.fontKerning === "normal" || /^(opt.*ity|geo.*)$/.test(this.textRendering))) + 4 * (this.textRendering === "optimizeSpeed") + 8 * (this.direction === "rtl"));
    }
    get #side() { const a = this.textAlign, back = this.direction === "rtl"; return a === "start" ? back ? "right" : "left" : a === "end" ? back ? "left" : "right" : a; }
    measureText(text) {
      this.#text0(); check("measureText", {}); const s = this.#set(String(text)), by = { left: 0, center: s[0] / 2, right: s[0] }[this.#side];
      return { width: s[0], fontBoundingBoxAscent: s[1], fontBoundingBoxDescent: s[2], actualBoundingBoxLeft: by - s[3], actualBoundingBoxRight: s[4] - by, actualBoundingBoxAscent: s[5], actualBoundingBoxDescent: s[6] };
    }
    fillText(text, x, y, most) { this.#text(0, "fillText", text, x, y, most); }
    strokeText(text, x, y, most) { this.#text(1, "strokeText", text, x, y, most); }
    #text(kind_, row, text, x, y, most) {
      text = String(text).replace(/[\t\n\f\r]/g, " "); this.#text0();
      { const m = this.#m, [a, b, c, d] = m, u = a * a + b * b + c * c + d * d, det = a * d - b * c, size = this.#font.size * Math.sqrt((u + Math.sqrt(Math.max(0, u * u - 4 * det * det))) / 2); check(row, { ...(det ? { size: Math.max(.01, size) } : {}), matrix: kind(m), reach: Math.max(Math.abs(a * x + c * y + m[4]), Math.abs(b * x + d * y + m[5])), mixing: this.globalCompositeOperation }); }
      const s = this.#set(text), f = this.#font, all = s[8], side = this.#side; if (this.#flat || !all.length || !real(x, y) || most !== undefined && !(most > 0 && most < Infinity)) return;
      const k = most < s[0] ? most / s[0] : 1, wide = s[0] * k; if (side === "center") x -= wide / 2; else if (side === "right") x -= wide;
      const em = Math.round(f.size * 64) / 64;   // Blink keeps the em in 64ths of a pixel
      y += { alphabetic: 0, top: s[7], hanging: .8 * s[1], middle: s[7] - em / 2, ideographic: -s[2], bottom: s[7] - em }[this.textBaseline];
      if (k !== 1) { this.save(); this.translate(x, y); this.#by(k, 0, 0, 1, 0, 0); x = y = 0; }   // narrower, if it would be wider than that
      // Where it begins, where its ink lies, and its pieces, each in one font: which, how large, how many letters, and each letter with its place.
      this.#ready(); put(TEXT); this.#paint(kind_); put(x, y, x + s[3], y - s[5], x + s[4], y + s[6], all.length); for (const [face, size, ...g] of all) { put(face, size, g.length / 3); frame.all(g); }
      if (k !== 1) this.restore();
    }
    drawImage(from, ...a) {
      let source = inside.source(from, this), { width, height } = source ?? from; if (source?.drawing) [width, height] = source.drawing.size(this.canvas.width, this.canvas.height); if (from.localName === "canvas" && !(from.width && from.height)) throw wrongly("InvalidStateError", "The image argument is a canvas element with a width or height of 0.");
      let [sx, sy, sw, sh, x, y, w, h] = a.length > 4 ? a : [0, 0, width, height, a[0], a[1], a[2] ?? width, a[3] ?? height];
      { const m = this.#m, whole = (v) => Math.abs(v - Math.round(v)) < 1e-6, same = kind(m) === "plain" && Math.abs(m[0] - 1) < 1e-9 && w === sw && h === sh; check("drawImage", { size: same ? "as it is" : "scaled or turned", place: whole(m[0] * x + m[2] * y + m[4]) && whole(m[1] * x + m[3] * y + m[5]) && whole(sx) && whole(sy) ? "whole pixels" : "part pixels", width: Math.abs(sw), height: Math.abs(sh), mixing: this.globalCompositeOperation }); }
      if (!source || this.#flat || !real(sx, sy, sw, sh, x, y, w, h) || !sw || !sh || !w || !h) return;
      // Turned the right way round, and no more of it than there is.
      if (sw < 0) { sx += sw; sw = -sw; } if (sh < 0) { sy += sh; sh = -sh; } if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
      const kx = w / sw, ky = h / sh, l = Math.max(0, sx), t = Math.max(0, sy), r = Math.min(width, sx + sw), b = Math.min(height, sy + sh); if (r <= l || b <= t) return;
      x += (l - sx) * kx; y += (t - sy) * ky; const m_ = this.#m;
      if (source.drawing) {
        const p = [[x, y], [x + (r - l) * kx, y], [x, y + (b - t) * ky], [x + (r - l) * kx, y + (b - t) * ky]].map(([a, b]) => [m_[0] * a + m_[2] * b + m_[4], m_[1] * a + m_[3] * b + m_[5]]), X = Math.max(0, Math.floor(Math.min(...p.map((q) => q[0]))) - 1), Y = Math.max(0, Math.floor(Math.min(...p.map((q) => q[1]))) - 1), W = Math.min(this.canvas.width, Math.ceil(Math.max(...p.map((q) => q[0]))) + 1) - X, H = Math.min(this.canvas.height, Math.ceil(Math.max(...p.map((q) => q[1]))) + 1) - Y; if (!(W > 0 && H > 0)) return;
        const c = inside.drawn_as(source.drawing, [width, height], [l, t, r - l, b - t], [x, y, (r - l) * kx, (b - t) * ky], [m_[0], m_[1], m_[2], m_[3], m_[4] - X, m_[5] - Y], W, H); this.save(); this.setTransform(1, 0, 0, 1, 0, 0); this.drawImage(c, X, Y); this.restore(); return;
      }
      this.#sees(from); this.#ready(); put(IMAGE, source.id, source.how | (source.element ? 80 : 64) | (source.frame ?? 0) << 7, source.high, this.#smooth, l, t, r, b, x, y, x + (r - l) * kx, y + (b - t) * ky); this.#paint(2);
    }
    getImageData(x, y, w, h) {
      [x, y, w, h] = [x, y, w, h].map(Math.trunc); if (!w || !h) throw wrongly("IndexSizeError", "a size of 0"); if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
      check("getImageData", { width: w, height: h }); send_one(this.id); const out = new ImageData(w, h); native.read(this.id, x, y, w, h, out.data, 1); if (this.#touched && !this.near && !this.#stays && !this.canvas.$alone && ++this.#reads >= 2) this.#bring(); return out;
    }
    // Straight into the canvas, whatever its clip, mixing and matrix.
    putImageData(from, x, y, a = 0, b = 0, w = from.width, h = from.height) {
      [x, y, a, b, w, h] = [x, y, a, b, w, h].map(Math.trunc); if (w < 0) { a += w; w = -w; } if (h < 0) { b += h; h = -h; }
      const l = Math.max(a, 0, -x), t = Math.max(b, 0, -y), r = Math.min(a + w, from.width, this.canvas.width - x), d = Math.min(b + h, from.height, this.canvas.height - y);
      check("putImageData", {}); if (r <= l || d <= t) return; send_one(this.id); native.write(this.id, x + l, y + t, r - l, d - t, from.data, (t * from.width + l) * 4, from.width * 4, 1);
    }
    createImageData(w, h) { check("createImageData", {}); return typeof w === "object" ? new ImageData(w.width, w.height) : new ImageData(Math.abs(w), Math.abs(h)); }
    // The point goes to where the path's numbers are counted from. A line round it is as fine as the matrix asks.
    #hit(way, x, y, rule, pen) { if (this.#flat || way.empty || !real(x, y)) return false; const m = back(this.#m), l = new List(); l.put(m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]); way.write(l, rule === "evenodd" ? 1 : 0); l.all(pen); return native.hit(l.data.subarray(0, l.n)); }
    isPointInPath(...a) { const [way, x, y, rule] = a[0] instanceof Path2D ? a : [this.#way, ...a]; check("isPointInPath", {}); return this.#hit(way, x, y, rule, [0]); }
    isPointInStroke(...a) { const [way, x, y] = a[0] instanceof Path2D ? a : [this.#way, ...a], k = this.#dashes; check("isPointInStroke", {}); return this.#hit(way, x, y, "", [1, ...this.#m, this.lineWidth, CAPS.indexOf(this.lineCap), JOINS.indexOf(this.lineJoin), this.miterLimit, this.lineDashOffset, k.length, ...k]); }
  }
  // ---- Points and matrices ----
  class DOMPoint { constructor(x = 0, y = 0, z = 0, w = 1) { Object.assign(this, { x, y, z, w }); } static fromPoint(p) { return new DOMPoint(p.x, p.y, p.z, p.w); } matrixTransform(m) { return DOMMatrix.from(m).transformPoint(this); } }
  // Sixteen numbers, column by column.
  // Quarter turns are exact. (gfx::SinCosDegrees)
  const sine = (a) => { const q = Math.floor(a / 90 + .5), n = (a - 90 * q) * (Math.PI / 180), s = Math.sin(n), c = Math.cos(n); return [[s, c], [c, -s], [-s, -c], [-c, s]][(q % 4 + 4) % 4].map((v) => v || 0); };
  class DOMMatrix {
    constructor(from) {
      this.n = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
      if (typeof from === "string") this.n = inside.matrix(from); else if (from?.length === 6 || from?.length === 16) { const a = [...from].map(Number); this.n = a.length === 16 ? a : [a[0], a[1], 0, 0, a[2], a[3], 0, 0, 0, 0, 1, 0, a[4], a[5], 0, 1]; }
    }
    static from(m) { if (m instanceof DOMMatrix) return m; const o = new DOMMatrix(); for (const k in m ?? {}) if (k in SPOTS) o[k] = m[k]; return o; }
    static fromMatrix(m) { return DOMMatrix.from(m).#copy(); } static fromFloat32Array(a) { return new DOMMatrix(a); } static fromFloat64Array(a) { return new DOMMatrix(a); }
    #copy() { const o = new DOMMatrix(); o.n = [...this.n]; return o; }
    get is2D() { const n = this.n; return !n[2] && !n[3] && !n[6] && !n[7] && !n[8] && !n[9] && n[10] === 1 && !n[11] && !n[14] && n[15] === 1; }
    get isIdentity() { return this.n.every((v, i) => v === (i % 5 ? 0 : 1)); }
    multiplySelf(m) { const a = this.n, b = DOMMatrix.from(m).n; this.n = a.map((_, i) => { const c = i >> 2, r = i & 3; return a[r] * b[4 * c] + a[4 + r] * b[4 * c + 1] + a[8 + r] * b[4 * c + 2] + a[12 + r] * b[4 * c + 3]; }); return this; }
    preMultiplySelf(m) { this.n = DOMMatrix.from(m).multiply(this).n; return this; }
    translateSelf(x = 0, y = 0, z = 0) { return this.multiplySelf(new DOMMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1])); }
    scaleSelf(x = 1, y = x, z = 1, ox = 0, oy = 0, oz = 0) { this.translateSelf(ox, oy, oz).multiplySelf(new DOMMatrix([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1])); return ox || oy || oz ? this.translateSelf(-ox, -oy, -oz) : this; }
    scale3dSelf(k = 1, ox = 0, oy = 0, oz = 0) { return this.scaleSelf(k, k, k, ox, oy, oz); }
    rotateSelf(x = 0, y, z) { if (y === undefined && z === undefined) [x, z] = [0, x]; return this.rotateAxisAngleSelf(0, 0, 1, z ?? 0).rotateAxisAngleSelf(0, 1, 0, y ?? 0).rotateAxisAngleSelf(1, 0, 0, x); }
    rotateFromVectorSelf(x = 0, y = 0) { return this.rotateSelf(Math.atan2(y, x) * 180 / Math.PI); }
    rotateAxisAngleSelf(x = 0, y = 0, z = 0, a = 0) { const l = Math.hypot(x, y, z); if (!l || !a) return this; x /= l; y /= l; z /= l; const [s, c] = sine(a), t = 1 - c; return this.multiplySelf(new DOMMatrix([t * x * x + c, t * x * y + s * z, t * x * z - s * y, 0, t * x * y - s * z, t * y * y + c, t * y * z + s * x, 0, t * x * z + s * y, t * y * z - s * x, t * z * z + c, 0, 0, 0, 0, 1])); }
    skewXSelf(a = 0) { return this.multiplySelf(new DOMMatrix([1, 0, Math.tan(a * Math.PI / 180), 1, 0, 0])); } skewYSelf(a = 0) { return this.multiplySelf(new DOMMatrix([1, Math.tan(a * Math.PI / 180), 0, 1, 0, 0])); }
    invertSelf() {
      const m = [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => this.n[4 * c + r]).concat([0, 1, 2, 3].map((c) => +(c === r))));
      for (let c = 0; c < 4; c++) { let p = c; for (let r = c + 1; r < 4; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r; if (!m[p][c]) { this.n = Array(16).fill(NaN); return this; } [m[c], m[p]] = [m[p], m[c]]; const k = m[c][c]; m[c] = m[c].map((v) => v / k); for (let r = 0; r < 4; r++) if (r !== c && m[r][c]) { const f = m[r][c]; m[r] = m[r].map((v, i) => v - f * m[c][i]); } }
      this.n = this.n.map((_, i) => m[i & 3][4 + (i >> 2)]); return this;
    }
    transformPoint(p = {}) { const { x = 0, y = 0, z = 0, w = 1 } = p, n = this.n, at = (r) => n[r] * x + n[4 + r] * y + n[8 + r] * z + n[12 + r] * w; return new DOMPoint(at(0), at(1), at(2), at(3)); }
    toFloat32Array() { return new Float32Array(this.n); } toFloat64Array() { return new Float64Array(this.n); }
    toString() { const n = this.n; return this.is2D ? `matrix(${[n[0], n[1], n[4], n[5], n[12], n[13]].join(", ")})` : `matrix3d(${n.join(", ")})`; }
    setMatrixValue(text) { this.n = new DOMMatrix(text).n; return this; }
  }
  for (const name of ["multiply", "translate", "scale", "scale3d", "rotate", "rotateFromVector", "rotateAxisAngle", "skewX", "skewY"]) DOMMatrix.prototype[name] = function (...a) { return DOMMatrix.fromMatrix(this)[`${name}Self`](...a); };
  DOMMatrix.prototype.inverse = function () { return DOMMatrix.fromMatrix(this).invertSelf(); }; DOMMatrix.prototype.flipX = function () { return this.multiply(new DOMMatrix([-1, 0, 0, 1, 0, 0])); }; DOMMatrix.prototype.flipY = function () { return this.multiply(new DOMMatrix([1, 0, 0, -1, 0, 0])); };
  const SPOTS = { a: 0, b: 1, c: 4, d: 5, e: 12, f: 13 }; for (let i = 0; i < 16; i++) SPOTS[`m${(i >> 2) + 1}${(i & 3) + 1}`] = i;
  for (const [k, i] of Object.entries(SPOTS)) Object.defineProperty(DOMMatrix.prototype, k, { enumerable: true, get() { return this.n[i]; }, set(v) { this.n[i] = +v; } });
  Object.assign(window, { DOMMatrix, DOMMatrixReadOnly: DOMMatrix, WebKitCSSMatrix: DOMMatrix, DOMPoint, DOMPointReadOnly: DOMPoint });

  for (const [k, ok] of Object.entries(SETTINGS)) Object.defineProperty(Context2D.prototype, k, { enumerable: true, ...Function("ok", `return { get() { return this.$${k}; }, set(v) { v = ok(v); if (v !== undefined) this.$${k} = v; } }`)(ok) });

  // ---- The element, and a canvas that no page shows ----
  class Canvas extends inside.HTMLElement {
    #w = 300; #h = 150;
    constructor() { super("canvas"); }
    get width() { return this.#w; } set width(v) { this.setAttribute("width", v >>> 0); } get height() { return this.#h; } set height(v) { this.setAttribute("height", v >>> 0); }
    // A size that is written down again wipes the canvas, even if it is the same.
    setAttribute(k, v) { if (/^(width|height)$/i.test(k) && this.getAttribute(k) === String(v)) this.__context?.reset(); else super.setAttribute(k, v); }
    $attribute(k, v) { const m = /^\s*\+?(\d+)/.exec(v ?? ""); if (k === "width") this.#w = m ? +m[1] : 300; else if (k === "height") this.#h = m ? +m[1] : 150; else return; this.__context?.reset(); }
    // The same without a word to the page.
    __size(w, h) { this.#w = w; this.#h = h; this.__context?.reset(); }
    getContext(kind, asked) {
      const known = { "2d": 0, webgl: 1, "experimental-webgl": 1, webgl2: 2 }[kind]; if (known === undefined) return kind === "bitmaprenderer" ? missing(kind) : null;
      check("canvas", { width: this.#w, height: this.#h });
      if (!this.__context) { this.__kind = known; this.__context = known ? inside.webgl(this, known, asked) : new Context2D(this, !!asked?.willReadFrequently, asked?.alpha === false); }
      return this.__kind === known ? this.__context : null;
    }
    #file(type = "image/png", quality) {
      const kind = String(type).toLowerCase(), jpeg = kind === "image/jpeg"; if (kind === "image/webp") missing("toBlob", kind); const p = this.width && this.height && (inside.frames.pixels(this, jpeg) ?? { width: this.width, height: this.height, data: new Uint8Array(this.width * this.height * 4) }); if (!p) return null;
      return new Blob([native.encoded(p.data, p.width, p.height, jpeg ? Math.trunc((quality >= 0 && quality <= 1 ? quality : .92) * 100 + .5) : -1)], { type: jpeg ? kind : "image/png" });
    }
    toDataURL(type, quality) { const b = this.#file(type, quality); return b ? `data:${b.type};base64,${btoa(Array.from(b.$bytes, (v) => String.fromCharCode(v)).join(""))}` : "data:,"; }
    toBlob(done, type, quality) { const b = this.#file(type, quality); setTimeout(() => done(b)); } captureStream() { return missing("captureStream"); }
  }
  window.HTMLCanvasElement = Canvas; inside.kind("canvas", Canvas);
  const plain_canvas = (w, h) => { const c = new Canvas(); c.__size(w, h); return c; };
  // The same thing underneath, but no HTMLCanvasElement to a page that asks.
  class OffscreenCanvas extends Canvas {
    constructor(w, h) { super(); this.$alone = true; this.__size(w, h); }
    convertToBlob({ type, quality } = {}) { return new Promise((done) => this.toBlob(done, type, quality)); }
    transferToImageBitmap() { const { width, height } = this, copy = plain_canvas(width, height); copy.getContext("2d").drawImage(this, 0, 0); const g = this.__context; if (g instanceof Context2D) { g.save(); g.resetTransform(); g.clearRect(0, 0, width, height); g.restore(); } else this.__size(width, height); return new window.ImageBitmap({ canvas: copy, width, height }); }
  }
  Object.defineProperty(Canvas, Symbol.hasInstance, { value(c) { return this === Canvas ? Function.prototype[Symbol.hasInstance].call(Canvas, c) && !c.$alone : Function.prototype[Symbol.hasInstance].call(this, c); } });
  window.OffscreenCanvas = OffscreenCanvas;
  class Path2D extends Way {
    constructor(from) { super(); check("Path2D", {}); if (from === undefined) return; if (from instanceof Path2D) this.v = [...Object.assign(new Way(), from, { v: [...from.v] }).settle().v]; else written(this, String(from)); this.settle(); this.begun = this.v.length > 0; }
    addPath(path, m) { const { a, b, c, d, e, f } = DOMMatrix.from(m); this.add(path, [a, b, c, d, e, f]); }
  }
  window.Path2D = Path2D;
  // The path language of SVG. What follows a mistake is left out.
  function written(way, text) {
    const NUMBER = /[\s,]*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/y, FLAG = /[\s,]*([01])/y, WORD = /[\s,]*([a-zA-Z])/y; let i = 0, x = 0, y = 0, sx = 0, sy = 0, cx, cy, last = "";
    const take = (r) => { r.lastIndex = i; const m = r.exec(text); if (m) i = r.lastIndex; return m?.[1]; }, HOW = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
    for (let word = take(WORD); word;) {
      const up = word.toUpperCase(), n = HOW[up], to = word !== up; if (n === undefined || !last && up !== "M") break;
      const p = []; for (let k = 0; k < n; k++) { const v = take(up === "A" && (k === 3 || k === 4) ? FLAG : NUMBER); if (v === undefined) break; p.push(+v); } if (p.length < n) break;
      if (to && up !== "H" && up !== "V" && up !== "A") for (let k = 0; k < n; k += 2) { p[k] += x; p[k + 1] += y; } if (to && up === "H") p[0] += x; if (to && up === "V") p[0] += y; if (to && up === "A") { p[5] += x; p[6] += y; }
      if (up === "H") p.push(y); if (up === "V") p.unshift(x);
      if (up === "M") { way.moveTo(...p); [sx, sy] = p; } else if (up === "L" || up === "H" || up === "V") way.lineTo(...p); else if (up === "Z") { way.settle().v.push(CLOSE); p.push(sx, sy); }
      else if (up === "C" || up === "S") { if (up === "S") p.unshift(..."CS".includes(last) ? [2 * x - cx, 2 * y - cy] : [x, y]); way.bezierCurveTo(...p); [cx, cy] = p.slice(2); }
      else if (up === "Q" || up === "T") { if (up === "T") p.unshift(..."QT".includes(last) ? [2 * x - cx, 2 * y - cy] : [x, y]); way.quadraticCurveTo(...p); [cx, cy] = p; }
      else way.settle().v.push(ELLIPTIC, ...p);
      [x, y] = p.slice(-2); last = up; const next = take(WORD); if (next || up === "Z") { word = next; continue; } if (/^[\s,]*$/.test(text.slice(i))) break; if (up === "M") word = to ? "l" : "L";
    }
  }
  const ImageData = window.ImageData = class { constructor(a, b, c) { if (typeof a === "number") { this.width = a | 0; this.height = b | 0; this.data = new Uint8ClampedArray(this.width * this.height * 4); } else { this.data = a; this.width = b; this.height = c ?? a.length / 4 / b; } this.colorSpace = "srgb"; } };
  window.CanvasGradient = CanvasGradient; window.CanvasPattern = CanvasPattern; window.CanvasRenderingContext2D = Context2D;
  // Hands over all that is drawn on a canvas so far, and gives its number. For one whose rows run the other way round, or whose colours are not multiplied, that is a copy.
  inside.shown = (canvas) => {
    let c = canvas.__context; if (c.how) { const copy = canvas.$copied ??= new Context2D(plain_canvas(canvas.width, canvas.height)); if (copy.canvas.width !== canvas.width || copy.canvas.height !== canvas.height) copy.canvas.__size(canvas.width, canvas.height); copy.reset(); copy.drawImage(canvas, 0, 0); c.shown(); c = copy; }
    send(); return c.id;
  };
  Object.assign(inside, { font, shape, shaped, filter, colour, put, List, frame, Way, Context2D, plain_canvas, frames: {
    canvas: () => canvases++, send, begin, use(reader, id) { uses.push([reader.id, id]); }, waits: (id) => uses.some(([, read]) => read === id),
    // Only of a canvas: { id, how, give(), taken() }.
    picture(from) { const c = from?.__context, p = from?.$picture; if (p?.plate !== undefined) return { ...inside.source(from, null), give() {}, taken() {} }; return c && !c.near ? { id: c.id, how: c.how, give: () => c.give(null), taken() {} } : null; },
    // Its colours as numbers, red, green, blue, alpha, rows from the top. multiplied: by their alpha.
    pixels(from, multiplied) {
      let s = inside.source(from, null); if (s?.drawing) s = whole_drawing(s); if (!s) return from.localName === "canvas" ? { width: from.width, height: from.height, data: new Uint8Array(from.width * from.height * 4) } : null; const { width: w, height: h } = s, out = new Uint8Array(w * h * 4); if (s.how === 8) native.pixels(s.id, out, multiplied ? 0 : s.element || from.$plain ? 2 : 1); else { if (s.how & 4) missing("texImage2D", "numbers of a WebGL canvas that is not multiplied"); native.read(s.id, 0, 0, w, h, out, multiplied ? 0 : 1); if (s.how & 1) for (let y = 0; y < h >> 1; y++) { const a = y * w * 4, b = (h - 1 - y) * w * 4, line = out.slice(a, a + w * 4); out.copyWithin(a, b, b + w * 4); out.set(line, b); } } return { width: w, height: h, data: out, multiplied };
    },
  } });
})();

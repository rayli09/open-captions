// The browser's side of the page: a small DOM and a 2D canvas that writes what is drawn into one
// long list of numbers. The native side reads that list once per frame; nothing is drawn here.
//
// native.face(family, weight, italic, capitals)      -> number of a font face, or -1
// native.shape(faces, size, text, gap, word, how)    -> [width, ascent, descent, left, right, up, down, top of the em, piece, piece, ...]
// native.hit(list)                                   -> whether a point lies in a path, or on its line
// native.read, native.write                          -> a part of a canvas as numbers
(() => {
  const window = globalThis;

  // ---- What is proven: src/proven.json, the one source for this check, the tests and survey/matrix.md ----
  // Every call that draws tells what it is about to do, in canvas pixels, and anything outside a proven range is refused.
  const proven = window.__proven, refused = new Set();
  const refuse = (row, why) => { refused.add(`${row}: ${why}`); };
  const missing = (row, why = "not built") => { refuse(row, typeof proven[row] === "string" ? proven[row] : why); throw new Error(`not in this renderer yet: ${row}, ${why}`); };
  const check = (row, facts) => {
    const p = proven[row];
    if (typeof p !== "object") return refuse(row, p ?? "not in proven.json");
    for (const k in facts) {
      const v = facts[k], r = p[k];
      if (!r) refuse(row, `${k} has no proven range`);
      else if (typeof v === "number" ? !(v >= r[0] && v <= r[1]) : !r.includes(v)) refuse(row, `${k} ${typeof v === "number" ? +v.toPrecision(6) : v}, proven ${typeof v === "number" ? `${r[0]} to ${r[1]}` : r.join(", ")}`);
    }
  };
  window.__refused = () => { const all = [...refused].join("\n"); refused.clear(); return all; };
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
  const TARGET = 1, RESET = 2, SAVE = 3, RESTORE = 4, MATRIX = 5, WAY = 6, CLIP = 7, RECT = 8, DRAW = 9, TEXT = 10, IMAGE = 11, WIPE = 12, KEEP = 13;
  const MOVE = 0, LINE = 1, QUAD = 2, CUBIC = 3, CLOSE = 4, ARC = 5, BOX = 6, ROUND = 7, TURN = 8, TANGENT = 9, PART = 10, ELLIPTIC = 11;
  const OPS = ["source-over", "destination-out", "destination-in", "source-in", "source-atop", "destination-over", "lighter", "xor", "copy", "source-out", "destination-atop", "multiply", "screen", "overlay", "darken", "lighten", "color-dodge", "color-burn", "hard-light", "soft-light", "difference", "exclusion", "hue", "saturation", "color", "luminosity"];

  const frame = new List();
  let canvases = 0, patterns = 0, target = -1;
  const put = (...numbers) => frame.put(...numbers);
  // Hands over what is drawn so far. The chip has it in order; nobody waits for it.
  const send = () => { target = -1; if (frame.n) { const n = frame.n; frame.n = 0; native.submit(frame.data.subarray(0, n)); } };

  // ---- Colours ----
  const { read_colour, told_colour } = window.__inside, colours = new Map();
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
  const GENERIC = { serif: "Times", "sans-serif": "Helvetica", monospace: "Menlo", cursive: "Apple Chancery", fantasy: "Papyrus", "system-ui": ".AppleSystemUIFont", "-apple-system": ".AppleSystemUIFont", BlinkMacSystemFont: ".AppleSystemUIFont" };
  // caps: what fontVariantCaps says. What fontStretch says changes nothing: Chrome does not ask macOS for it.
  function font(text, caps = "normal") {
    const key = caps === "normal" ? text : `${caps}/${text}`; let f = fonts.get(key);
    if (f) return f;
    const m = /^\s*((?:[\w.%-]+\s+)*?)([\d.]+)(px|em|rem|pt)(?:\s*\/\s*[\w.%]+)?\s+(.+)$/.exec(text);
    if (!m) return null;
    let weight = 400, italic = 0;
    for (const word of m[1].split(/\s+/)) { if (/^\d+$/.test(word)) weight = +word; else if (word === "bold") weight = 700; else if (word === "italic" || word === "oblique") italic = 1; }
    const size = cut_size(m[2] * ({ px: 1, em: 16, rem: 16, pt: 4 / 3 })[m[3]]);   // in single precision, then cut to hundredths, as Blink has it (font_description.cc)
    let face = -1;
    // Every font of the list may give letters that those before it lack, at last the one Chrome is set to.
    let family, small; const faces = [];
    for (const name of [...m[4].split(",").map((x) => x.trim().replace(/^["']|["']$/g, "")), "Times New Roman"]) {
      const real = GENERIC[name] ?? name; let n = native.face(real, weight, italic, CAPITALS.indexOf(caps)); if (n === -1) continue;
      if (n === -2) { if (CAPITALS.indexOf(caps) > 2) missing("fontVariantCaps", `${caps} that ${name} does not have`); n = native.face(real, weight, italic, 0); if (!faces.length) small = CAPITALS.indexOf(caps) - 1; }
      if (!faces.length) { family = real; face = n; } if (!faces.includes(n)) faces.push(n);
    }
    if (face < 0) missing("font", `the font ${m[4]}`);
    f = { face, faces, small, size, text, caps, family, weight, slant: italic ? "italic" : "upright" };
    if (fonts.size > 5000) fonts.clear();
    fonts.set(key, f);
    return f;
  }
  // [width, ascent, descent, ink left, right, up, down, top of the em, pieces], a piece being [face, size, glyph, x, y, glyph, x, y, ...].
  const shaped = (f, size, ...how) => { const s = native.shape(f.faces, size, ...how); if (s[0] === -4 && s.length === 1) missing("fillText", `letters made bold: ${how[0]}`); if (s[0] === -3 && s.length === 1) missing("fillText", `letters that are pictures: ${how[0]}`); if (s.length === 1) missing("font", `more than ${s[0]} fonts`); return [...s.slice(0, 8), s.slice(8)]; };
  // Small capitals the font does not have are its large ones, smaller. f.small: 0 for small letters only, 1 for all.
  function small(f, text, gap, word, how) {
    const out = shaped(f, f.size, "", 0, 0, how), parts = f.small ? [text] : text.match(/[\p{Ll}\p{M}]+|[^\p{Ll}]+/gu) ?? [];
    for (const part of parts) {
      const s = shaped(f, f.small || /\p{Ll}/u.test(part) ? Math.round(f.size * Math.fround(.7)) : f.size, part.toUpperCase(), gap, word, how), x = out[0]; out[0] += s[0];
      if (s[4] > s[3]) { const first = out[4] === out[3]; out[3] = first ? s[3] + x : Math.min(out[3], s[3] + x); out[4] = first ? s[4] + x : Math.max(out[4], s[4] + x); out[5] = first ? s[5] : Math.max(out[5], s[5]); out[6] = first ? s[6] : Math.max(out[6], s[6]); }
      for (const [face, size, ...g] of s[8]) { for (let i = 1; i < g.length; i += 3) g[i] += x; out[8].push([face, size, ...g]); }
    }
    return out;
  }
  function shape(f, text, gap, word = 0, how = 0) {
    const key = `${f.faces}/${f.small ?? ""}/${f.size}/${gap}/${word}/${how}/${text}`;
    let s = shapes.get(key);
    if (!s) { if (shapes.size > 20000) shapes.clear(); shapes.set(key, s = f.small === undefined ? shaped(f, f.size, text, gap, word, how) : small(f, text, gap, word, how)); }
    return s;
  }

  // ---- Paths, as Blink keeps them (canvas_path.cc): in the page's own numbers, moved back whenever the matrix changes ----
  // A lone line and a lone turn stay what they are, since Skia draws those by other ways than a path.
  const F = Math.fround, WHOLE = F(2 * Math.PI), DEG = 180 / Math.PI;
  const wrongly = (name, text) => Object.assign(new Error(text), { name }), real = (...n) => isFinite(n.reduce((a, b) => a + b, 0));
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
  function filter(text) {
    let f = filters.get(text); if (f !== undefined) return f;
    const facts = [], numbers = [0], read = () => {
      if (text.trim() !== "none") for (const one of pieces(text)) {
        const [, name, inner] = /^([a-z-]+)\((.*)\)$/s.exec(one) ?? [];
        if (name === "blur") { const s = length(inner.trim() || "0"); if (!(s >= 0)) return null; if (!s) continue; facts.push({ blur: s }); numbers.push(BLUR, 1, s); }
        else if (name === "drop-shadow") { const p = pieces(inner), n = p.map(length), l = n.filter((v) => !Number.isNaN(v)), c = p.find((_, i) => Number.isNaN(n[i])); if (l.length < 2 || c && !reading(c)) return null; facts.push({ "shadow's blur": l[2] ?? 0 }); numbers.push(SHADOW, 7, l[0], l[1], l[2] ?? 0, ...colour(c ?? "#000")); }
        else if (name in TONES) { const t = inner.trim(), v = name === "hue-rotate" ? angle(t || "0") : t.endsWith("%") ? parseFloat(t) / 100 : +(t || 1); if (Number.isNaN(v)) return null; facts.push({}); numbers.push(...TONES[name](v)); }
        else if (name === "url") missing("filter", "url()");
        else return null;
        numbers[0]++;
      }
      return { facts, numbers };
    };
    f = read(); if (filters.size > 2000) filters.clear(); filters.set(text, f); return f;
  }

  const CAPS = ["butt", "round", "square"], JOINS = ["miter", "round", "bevel"];
  // What a canvas is set to at first, beside its font.
  const PLAIN = { fillStyle: "#000000", strokeStyle: "#000000", globalAlpha: 1, globalCompositeOperation: "source-over", lineWidth: 1, lineCap: "butt", lineJoin: "miter", miterLimit: 10, lineDashOffset: 0, shadowBlur: 0, shadowColor: "rgba(0, 0, 0, 0)", shadowOffsetX: 0, shadowOffsetY: 0, textAlign: "start", textBaseline: "alphabetic", letterSpacing: "0px", wordSpacing: "0px", fontKerning: "auto", fontStretch: "normal", $caps: "normal", textRendering: "auto", direction: "ltr", lang: "inherit", filter: "none", imageSmoothingEnabled: true, imageSmoothingQuality: "low" };

  // What a setting may be set to; anything else leaves it as it was. Gives what it is then.
  const number = (ok) => (v) => { v = Number(v); return Number.isFinite(v) && ok(v) ? v : undefined; }, one_of = (...all) => (v) => all.includes(v = String(v)) ? v : undefined, paint_of = (v) => v instanceof CanvasGradient || v instanceof CanvasPattern ? v : reading(v = String(v))?.told;
  const far_off = (v) => { v = String(v); return Number.isNaN(length(v)) || /^-?[\d.]+$/.test(v) && parseFloat(v) ? undefined : v; };
  const SETTINGS = {
    fillStyle: paint_of, strokeStyle: paint_of, shadowColor: (v) => reading(String(v))?.told, globalAlpha: number((v) => v >= 0 && v <= 1), globalCompositeOperation: one_of(...OPS), lineWidth: number((v) => v > 0), lineCap: one_of("butt", "round", "square"),
    lineJoin: one_of("miter", "round", "bevel"), miterLimit: number((v) => v > 0), lineDashOffset: number(() => true), shadowBlur: number((v) => v >= 0), shadowOffsetX: number(() => true), shadowOffsetY: number(() => true), textAlign: one_of("start", "left", "center", "right", "end"),
    textBaseline: one_of("alphabetic", "top", "middle", "bottom", "hanging", "ideographic"), letterSpacing: far_off, wordSpacing: far_off, fontKerning: one_of("auto", "normal", "none"), textRendering: one_of("auto", "optimizeSpeed", "optimizeLegibility", "geometricPrecision"), direction: one_of("ltr", "rtl", "inherit"), lang: String,
    fontStretch: one_of("ultra-condensed", "extra-condensed", "condensed", "semi-condensed", "normal", "semi-expanded", "expanded", "extra-expanded", "ultra-expanded"),
    filter: (v) => filter(v = String(v)) ? v : undefined, imageSmoothingEnabled: Boolean, imageSmoothingQuality: one_of("low", "medium", "high"),
  };
  // The size of something in canvas pixels.
  const px = (m, w, h) => ({ width: Math.abs(w) * Math.hypot(m[0], m[1]), height: Math.abs(h) * Math.hypot(m[2], m[3]) });

  let picture = null;   // the page's own canvas
  const UNSET = { ...font("10px Helvetica") }, FLAT = [1, 0, 0, 1, 0, 0];

  class Context2D {
    #font = UNSET; #saved = []; #m = FLAT; #moved = false; #way = new Way(); #dashes = []; #again = false;
    constructor(canvas) { this.canvas = canvas; this.id = canvases++; this.#plain(); }
    #plain() {
      const { width, height } = this.canvas; check("canvas", { width, height }); if (Math.max(width, height) > 16384) missing("canvas", `${width}x${height}, more than the graphics chip takes`);
      Object.assign(this, PLAIN); this.#font = UNSET; this.#saved = []; this.#dashes = []; this.#m = FLAT; this.#moved = false; this.#way = new Way(); target = this.id; put(TARGET, this.id, width, height, RESET);
    }
    reset() { this.#plain(); this.#again = true; }
    get fontVariantCaps() { return this.$caps; }
    set fontVariantCaps(v) { if (!CAPITALS.includes(v = String(v)) || v === this.$caps) return; if (v !== "normal") check("fontVariantCaps", { value: v }); this.$caps = v; this.#font = font(this.#font.text, v); }
    get font() { return this.#font.text; }
    set font(text) { if (this.#font !== UNSET && text === this.#font.text) return; this.#font = font(text) ?? this.#font; }   // a new font is without small capitals, whatever fontVariantCaps says

    #here() { if (target !== this.id) { target = this.id; put(TARGET, this.id, this.canvas.width, this.canvas.height); } }
    #ready() { this.#here(); if (this.#moved) { this.#moved = false; put(MATRIX, ...this.#m); } }
    // For gl.js: a canvas of ours is always read in its turn, so nobody has to be told to hurry.
    flush() {}
    give(reader) { if (!reader) send(); }
    get how() { return 0; } get high() { return this.canvas.height; }

    save() { check("save", {}); this.#here(); put(SAVE); const s = { m: this.#m, font: this.#font, dashes: this.#dashes }; for (const k in PLAIN) s[k] = this[k]; this.#saved.push(s); }
    restore() { const s = this.#saved.pop(); if (!s) return; this.#here(); put(RESTORE); this.#turn(s.m); this.#font = s.font; this.#dashes = s.dashes; for (const k in PLAIN) this[k] = s[k]; }
    get #flat() { const m = this.#m; return !(m[0] * m[3] - m[1] * m[2]); }
    // To another matrix altogether.
    #turn(m) { if (!this.#way.empty) { if (!this.#flat) this.#way.move(this.#m); this.#m = m; if (!this.#flat) this.#way.move(back(m)); } this.#m = m; this.#moved = true; }
    #by(...n) { if (!real(...n)) return; this.#m = times(this.#m, ...n); this.#moved = true; if (!this.#way.empty && !this.#flat) this.#way.move(back(n)); }
    setTransform(a = 1, b = 0, c = 0, d = 1, e = 0, f = 0) { if (typeof a === "object") ({ a, b, c, d, e, f } = DOMMatrix.from(a)); if (real(a, b, c, d, e, f)) this.#turn([a, b, c, d, e, f]); }
    resetTransform() { this.#turn(FLAT); }
    getTransform() { return new DOMMatrix(this.#m); }
    transform(a, b, c, d, e, f) { this.#by(a, b, c, d, e, f); }
    translate(x, y) { this.#by(1, 0, 0, 1, x, y); }
    scale(x, y) { check("scale", { factor: Math.min(Math.abs(x), Math.abs(y)) }); check("scale", { factor: Math.max(Math.abs(x), Math.abs(y)) }); this.#by(x, 0, 0, y, 0, 0); }
    rotate(a) { const snap = (v) => Math.abs(v) <= 1 / 65536 ? 0 : v, c = snap(Math.cos(a)), s = snap(Math.sin(a)); this.#by(c, s, -s, c, 0, 0); }   // a turn by a right angle is exact (SkScalarSinSnapToZero)
    beginPath() { this.#way = new Way(); }
    moveTo(x, y) { this.#way.moveTo(x, y); }
    lineTo(x, y) { this.#way.lineTo(x, y); }
    quadraticCurveTo(a, b, x, y) { this.#way.quadraticCurveTo(a, b, x, y); }
    bezierCurveTo(a, b, c, d, x, y) { this.#way.bezierCurveTo(a, b, c, d, x, y); }
    closePath() { this.#way.closePath(); }
    arcTo(a, b, c, d, r) { check("arcTo", {}); this.#way.arcTo(a, b, c, d, r); }
    rect(x, y, w, h) { this.#way.rect(x, y, w, h); }
    #round(row, ...r) { const m = this.#m, k = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])); check(row, { radius: Math.max(...r) * k, matrix: kind(m) }); }
    arc(x, y, r, from, to, reverse) { this.#round("arc", r); this.#way.arc(x, y, r, from, to, reverse); }
    ellipse(x, y, rx, ry, turn, from, to, reverse) { this.#round("ellipse", rx, ry); this.#way.ellipse(x, y, rx, ry, turn, from, to, reverse); }
    roundRect(x, y, w, h, radii) { check("roundRect", { ...px(this.#m, w, h), matrix: kind(this.#m) }); this.#way.roundRect(x, y, w, h, radii); }

    // How to put something down. kind: 0 filled, 1 as a line, 2 a picture. The numbers begin where the frame's list ends.
    #paint(kind) {
      const style = kind === 1 ? this.strokeStyle : this.fillStyle, more = kind === 2 || typeof style === "string" ? null : style.numbers(this.#smooth), f = this.filter === "none" ? null : filter(this.filter), k = this.#dashes, op = OPS.indexOf(this.globalCompositeOperation);
      check("globalAlpha", { value: this.globalAlpha }); check("globalCompositeOperation", { value: this.globalCompositeOperation }); if (more && style.row) check(style.row, { stops: style.stops.length });
      frame.room(40 + (more?.length ?? 0) + (f?.numbers.length ?? 0) + k.length); const d = frame.data; let i = frame.n;
      d[i++] = kind; d[i++] = this.globalAlpha; d[i++] = op;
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
      check(row, { ...px(this.#m, w, h), matrix: kind(this.#m) }); if (this.#flat || !w && !h || !real(x, y, w, h)) return; if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
      this.#ready(); put(RECT, x, y, F(F(x) + F(w)), F(F(y) + F(h))); this.#paint(kind_);
    }
    fillRect(x, y, w, h) { this.#rect(0, "fillRect", x, y, w, h); }
    strokeRect(x, y, w, h) { this.#rect(1, "strokeRect", x, y, w, h); }
    clearRect(x, y, w, h) { check("clearRect", { ...px(this.#m, w, h), matrix: kind(this.#m) }); if (this.#flat || !real(x, y, w, h)) return; this.#ready(); put(WIPE, Math.min(x, x + w), Math.min(y, y + h), Math.max(x, x + w), Math.max(y, y + h)); }
    setLineDash(list) { const l = [...list].map(Number); if (l.every((v) => v >= 0 && v < Infinity)) this.#dashes = l.length % 2 ? [...l, ...l] : l; }
    getLineDash() { return [...this.#dashes]; }
    createLinearGradient(...q) { return new CanvasGradient("createLinearGradient", 1, ...q.slice(0, 4).map(Number)); }
    createRadialGradient(...q) { if (q[2] < 0 || q[5] < 0) throw wrongly("IndexSizeError", "a radius below 0"); return new CanvasGradient("createRadialGradient", 2, ...q.slice(0, 6).map(Number)); }
    createConicGradient(...q) { return new CanvasGradient("createConicGradient", 3, ...q.slice(0, 3).map(Number)); }
    // Keeps the picture as it is now, whatever becomes of its canvas.
    createPattern(from, how) {
      const repeats = REPEATS[how ?? ""]; if (!repeats) throw wrongly("SyntaxError", `${how} is no way to repeat`); if (!(from instanceof Canvas)) missing("createPattern", "of anything but a canvas"); check("createPattern", { repeats: how || "repeat" });
      const source = from.__context, id = patterns++; if (source) { source.give(this); target = -1; put(KEEP, id, source.id, source.how, source.high); } return new CanvasPattern(id, repeats);
    }

    // What a font and the settings of a text must be, whether it is drawn or measured.
    #text0() {
      const f = this.#font; if (f === UNSET && (this !== picture?.__context || this.#again)) refuse("font", "never set since the canvas was made or reset"); check("font", { family: f.family, weight: String(f.weight), slant: f.slant, size: f.size }); if (f.slant === "italic") check("font", { "weight of italics": String(f.weight) });
      check("letterSpacing", { em: +(this.#wide(this.letterSpacing) / (f.size || 1)).toFixed(6) });
      check("textAlign", { value: this.textAlign }); check("textBaseline", { value: this.textBaseline });
    }
    #wide(text) { return /em$/.test(text) ? parseFloat(text) * this.#font.size : length(text); }
    // What a text is set with, beside its font.
    #set(text) {
      const cut = (v) => Math.trunc(this.#wide(v) * 65536) / 65536, gap = cut(this.letterSpacing), loose = this.fontKerning === "none"; if (parseFloat(this.wordSpacing)) check("wordSpacing", {}); for (const k of ["fontKerning", "textRendering", "direction", "lang"]) if (this[k] !== PLAIN[k]) check(k, { value: this[k] });
      return shape(this.#font, text, gap, cut(this.wordSpacing), loose + 2 * (!loose && (this.fontKerning === "normal" || this.textRendering === "optimizeLegibility")) + 4 * (this.textRendering === "optimizeSpeed") + 8 * (this.direction === "rtl"));
    }
    measureText(text) {
      this.#text0(); check("measureText", {}); const s = this.#set(String(text));
      return { width: s[0], fontBoundingBoxAscent: s[1], fontBoundingBoxDescent: s[2], actualBoundingBoxLeft: -s[3], actualBoundingBoxRight: s[4], actualBoundingBoxAscent: s[5], actualBoundingBoxDescent: s[6] };
    }
    fillText(text, x, y, most) { this.#text(0, "fillText", text, x, y, most); }
    strokeText(text, x, y, most) { this.#text(1, "strokeText", text, x, y, most); }
    #text(kind_, row, text, x, y, most) {
      text = String(text).replace(/[\t\n\f\r]/g, " "); this.#text0();
      { const m = this.#m, [a, b, c, d] = m, u = a * a + b * b + c * c + d * d, det = a * d - b * c, size = this.#font.size * Math.sqrt((u + Math.sqrt(Math.max(0, u * u - 4 * det * det))) / 2); check(row, { size: Math.max(.01, size), matrix: kind(m), reach: Math.max(Math.abs(a * x + c * y + m[4]), Math.abs(b * x + d * y + m[5])), mixing: this.globalCompositeOperation }); }
      const s = this.#set(text), f = this.#font, all = s[8]; if (this.#flat || !all.length || !real(x, y) || most !== undefined && !(most > 0 && most < Infinity)) return;
      const k = most < s[0] ? most / s[0] : 1, wide = s[0] * k, side = this.textAlign === "start" ? this.direction === "rtl" ? "right" : "left" : this.textAlign === "end" ? this.direction === "rtl" ? "left" : "right" : this.textAlign; if (side === "center") x -= wide / 2; else if (side === "right") x -= wide;
      const em = Math.round(f.size * 64) / 64;   // Blink keeps the em in 64ths of a pixel
      y += { alphabetic: 0, top: s[7], hanging: .8 * s[1], middle: s[7] - em / 2, ideographic: -s[2], bottom: s[7] - em }[this.textBaseline];
      if (k !== 1) { this.save(); this.translate(x, y); this.#by(k, 0, 0, 1, 0, 0); x = y = 0; }   // narrower, if it would be wider than that
      // Where it begins, where its ink lies, and its pieces, each in one font: which, how large, how many letters, and each letter with its place.
      this.#ready(); put(TEXT); this.#paint(kind_); put(x, y, x + s[3], y - s[5], x + s[4], y + s[6], all.length); for (const [face, size, ...g] of all) { put(face, size, g.length / 3); frame.all(g); }
      if (k !== 1) this.restore();
    }
    drawImage(from, ...a) {
      const source = from.__context; if (!(from instanceof Canvas)) missing("drawImage", "of anything but a canvas");
      let [sx, sy, sw, sh, x, y, w, h] = a.length > 4 ? a : [0, 0, from.width, from.height, a[0], a[1], a[2] ?? from.width, a[3] ?? from.height];
      { const m = this.#m, whole = (v) => Math.abs(v - Math.round(v)) < 1e-6, same = kind(m) === "plain" && Math.abs(m[0] - 1) < 1e-9 && w === sw && h === sh; check("drawImage", { size: same ? "as it is" : "scaled or turned", place: whole(m[0] * x + m[2] * y + m[4]) && whole(m[1] * x + m[3] * y + m[5]) && whole(sx) && whole(sy) ? "whole pixels" : "part pixels", width: Math.abs(sw), height: Math.abs(sh), mixing: this.globalCompositeOperation }); }
      if (!source || this.#flat || !real(sx, sy, sw, sh, x, y, w, h) || !sw || !sh || !w || !h) return;
      // Turned the right way round, and no more of it than there is.
      if (sw < 0) { sx += sw; sw = -sw; } if (sh < 0) { sy += sh; sh = -sh; } if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
      const kx = w / sw, ky = h / sh, l = Math.max(0, sx), t = Math.max(0, sy), r = Math.min(from.width, sx + sw), b = Math.min(from.height, sy + sh); if (r <= l || b <= t) return;
      x += (l - sx) * kx; y += (t - sy) * ky; source.give(this);
      this.#ready(); put(IMAGE, source.id, source.how, source.high, this.#smooth, l, t, r, b, x, y, x + (r - l) * kx, y + (b - t) * ky); this.#paint(2);
    }
    getImageData(x, y, w, h) {
      [x, y, w, h] = [x, y, w, h].map(Math.trunc); if (!w || !h) throw wrongly("IndexSizeError", "a size of 0"); if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
      check("getImageData", { width: w, height: h }); send(); const out = new ImageData(w, h); native.read(this.id, x, y, w, h, out.data, 1); return out;
    }
    // Straight into the canvas, whatever its clip, mixing and matrix.
    putImageData(from, x, y, a = 0, b = 0, w = from.width, h = from.height) {
      [x, y, a, b, w, h] = [x, y, a, b, w, h].map(Math.trunc); if (w < 0) { a += w; w = -w; } if (h < 0) { b += h; h = -h; }
      const l = Math.max(a, 0, -x), t = Math.max(b, 0, -y), r = Math.min(a + w, from.width, this.canvas.width - x), d = Math.min(b + h, from.height, this.canvas.height - y);
      check("putImageData", {}); if (r <= l || d <= t) return; send(); native.write(this.id, x + l, y + t, r - l, d - t, from.data, (t * from.width + l) * 4, from.width * 4, 1);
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
  class DOMMatrix {
    constructor(from) {
      this.n = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
      if (typeof from === "string") this.n = window.__inside.matrix(from); else if (from?.length === 6 || from?.length === 16) { const a = [...from].map(Number); this.n = a.length === 16 ? a : [a[0], a[1], 0, 0, a[2], a[3], 0, 0, 0, 0, 1, 0, a[4], a[5], 0, 1]; }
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
    rotateAxisAngleSelf(x = 0, y = 0, z = 0, a = 0) { const l = Math.hypot(x, y, z); if (!l || !a) return this; x /= l; y /= l; z /= l; const r = a * Math.PI / 180, s = Math.sin(r), c = Math.cos(r), t = 1 - c; return this.multiplySelf(new DOMMatrix([t * x * x + c, t * x * y + s * z, t * x * z - s * y, 0, t * x * y - s * z, t * y * y + c, t * y * z + s * x, 0, t * x * z + s * y, t * y * z - s * x, t * z * z + c, 0, 0, 0, 0, 1])); }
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

  // ---- As much of a document as pages with one canvas need ----
  class Element {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.style = { setProperty() {}, getPropertyValue: () => "" }; this.dataset = {}; this.children = []; }
    append(...all) { this.children.push(...all); } appendChild(one) { this.children.push(one); return one; }
    setAttribute(name, value) { this[name] = value; } getAttribute(name) { return name === "style" ? "" : this[name] ?? null; }
    toggleAttribute() {} addEventListener() {}
  }
  class Canvas extends Element {
    #w = 300; #h = 150;
    constructor() { super("canvas"); }
    get width() { return this.#w; } set width(v) { this.#w = v | 0; this.__context?.reset(); }
    get height() { return this.#h; } set height(v) { this.#h = v | 0; this.__context?.reset(); }
    getContext(kind, asked) {
      const known = { "2d": 0, webgl: 1, "experimental-webgl": 1, webgl2: 2 }[kind]; if (known === undefined) return kind === "bitmaprenderer" ? missing(kind) : null;
      check("canvas", { width: this.#w, height: this.#h });
      if (!this.__context) { this.__kind = known; this.__context = known ? window.__inside.webgl(this, known, asked) : new Context2D(this); }
      return this.__kind === known ? this.__context : null;
    }
  }
  window.window = window; window.self = window;
  window.HTMLCanvasElement = Canvas; window.HTMLImageElement = class {}; 
  window.OffscreenCanvas = function (w, h) { const c = new Canvas(); c.width = w; c.height = h; return c; };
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
  window.location = { pathname: "/index.html", href: "http://stage.localhost/index.html", origin: "http://stage.localhost", search: "", hash: "" };
  window.performance = {};
  window.CSSStyleSheet = class { replaceSync() {} };
  window.CanvasGradient = CanvasGradient; window.CanvasPattern = CanvasPattern; window.CanvasRenderingContext2D = Context2D;
  window.requestAnimationFrame = (fn) => { Promise.resolve().then(fn); return 0; };
  const byId = new Map(), root = new Element("html"), body = new Element("body");
  window.document = {
    documentElement: root, body, head: new Element("head"), adoptedStyleSheets: [], scripts: [], styleSheets: [], fonts: { ready: Promise.resolve(), load: async () => [], add() {} },
    addEventListener() {}, getAnimations: () => [], querySelectorAll: () => [], querySelector: () => null,
    getElementById: (id) => byId.get(id) ?? null,
    createElement: (tag) => tag.toLowerCase() === "canvas" ? new Canvas() : new Element(tag),
  };
  const said = [], show = (v) => typeof v === "string" ? v : JSON.stringify(v) ?? String(v);
  window.console = { log: (...a) => said.push(a.map(show).join(" ")), error: (...a) => said.push("error: " + a.map(show).join(" ")), warn() {} };
  window.__console = () => said.splice(0).join("\n");

  // Reads the page's own text: its canvases, then its scripts. The first canvas is the picture.
  window.__page = (html) => {
    const plain = html.replace(/<!--[^]*?-->/g, ""), scripts = [];
    const tags = plain.replace(/<(script|style)[^>]*>([^]*?)<\/\1>/g, (_, tag, code) => { if (tag === "script") scripts.push(code); return ""; });
    for (const [, tag, rest] of tags.matchAll(/<([a-z][\w-]*)([^>]*)>/g)) {
      if (tag === "meta") continue;
      if (tag !== "canvas") missing(`<${tag}> in a page`);
      const c = new Canvas(), a = Object.fromEntries([...rest.matchAll(/([\w-]+)(?:=["']?([^"'\s>]*)["']?)?/g)].map(([, k, v]) => [k, v]));
      if (a["data-layer"]) missing("footage");
      if (picture) missing("a second canvas in the page");
      if (a.width) c.width = +a.width; if (a.height) c.height = +a.height; if (a.id) { c.id = a.id; byId.set(a.id, c); }
      picture = c;
    }
    return scripts.join("\n;\n");
  };
  // The page's picture at this moment, and all that was drawn handed over.
  let page_of = null;
  window.__picture = () => {
    let shown = picture.__context;
    if (shown.how) { page_of ??= new Canvas(); page_of.width = picture.width; page_of.height = picture.height; const c = page_of.__context ??= new Context2D(page_of); c.drawImage(picture, 0, 0); shown.shown(); shown = c; }
    send(); return shown.id;
  };
  const same = (from) => from instanceof Canvas ? from.__context : null;
  Object.assign(window.__inside, { refuse, missing, check, frames: {
    canvas: () => canvases++, send,
    picture(from) { const c = same(from); return c && { id: c.id, how: c.how, give: () => c.give(null), taken() {} }; },
    // Its colours as numbers, red, green, blue, alpha, rows from the top. multiplied: by their alpha.
    pixels(from, multiplied) { const plain = !multiplied; const c = same(from); if (!c) return null; const w = from.width, h = from.height, out = new Uint8Array(w * h * 4); c.give(null); native.read(c.id, 0, 0, w, h, out, plain ? 1 : 0); return { width: w, height: h, data: out, multiplied: !plain }; },
  } });
})();

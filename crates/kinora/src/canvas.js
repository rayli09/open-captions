// The browser's side of the page: a small DOM and a 2D canvas that writes what is drawn into one
// long list of numbers. The native side reads that list once per frame; nothing is drawn here.
//
// native.face(family, weight, italic, capitals)      -> number of a font face, or -1
// native.shape(face, size, text, gap, word, how) -> [width, ascent, descent, left, right, up, down, top of the em, piece, piece, ...]
// apart: letters that are spaced out are never joined into one, such as fi.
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
    add(list) { this.room(list.n); this.data.set(list.data.subarray(0, list.n), this.n); this.n += list.n; }
  }
  const TARGET = 1, CLEAR = 2, RECT = 3, PATH = 4, GLYPHS = 5, MASK = 7, STROKE = 8, OUTLINED = 9, OVAL = 10, FRAME = 11, TURN = 12, PAINT = 13, FILTER = 14, HEAD = 16;
  const MOVE = 0, LINE = 1, QUAD = 2, CUBIC = 3, CLOSE = 4, CONIC = 5;
  const OPS = ["source-over", "destination-out", "destination-in", "source-in", "source-atop", "destination-over", "lighter", "xor", "copy", "source-out", "destination-atop", "multiply", "screen", "overlay", "darken", "lighten", "color-dodge", "color-burn", "hard-light", "soft-light", "difference", "exclusion"];

  const frame = new List();
  let canvases = 0;
  // Hands over what is drawn so far. The chip has it in order; nobody waits for it.
  const send = () => { if (frame.n) { const n = frame.n; frame.n = 0; native.submit(frame.data.subarray(0, n)); } };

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

  // Every piece of it ends where it began.
  const still = (v) => { let x = 0, y = 0; for (let i = 0; i < v.length;) { const n = [2, 2, 4, 6, 0, 4][v[i]]; if (v[i] === MOVE) [x, y] = [v[i + 1], v[i + 2]]; for (let k = 1; k <= n; k += 2) if (Math.abs(v[i + k] - x) > 1e-9 || Math.abs(v[i + k + 1] - y) > 1e-9) return false; i += 1 + n + (v[i] === CONIC ? 1 : 0); } return true; };

  // ---- Paths: points are moved to the canvas's own pixels as they come ----
  class Trace {
    constructor() { this.v = []; this.x = this.y = this.sx = this.sy = 0; this.open = this.dot = false; this.move = this.box = null; this.alone = 0; this.oval = this.frame = this.turn = null; }
    // The same, moved by some pixels.
    shifted(x, y) {
      const t = Object.assign(new Trace(), this), move = (a, i) => a && a.map((v, k) => k === i ? v + x : k === i + 1 ? v + y : v), v = t.v = [...this.v];
      for (let i = 0; i < v.length;) { const n = [2, 2, 4, 6, 0, 4][v[i]]; for (let k = 1; k <= n; k += 2) { v[i + k] += x; v[i + k + 1] += y; } i += 1 + n + (v[i] === CONIC ? 1 : 0); }
      t.oval = move(t.oval, 8); t.frame = move(t.frame, 8); t.turn = move(t.turn, 0); t.box = t.box && [t.box[0] + x, t.box[1] + y, t.box[2] + x, t.box[3] + y]; return t;
    }
    // One line, one rectangle or one turn and nothing else: Skia works out the edge of those, and samples that of all others.
    get plain() { return this.alone === this.v.length || this.v.length === 6 && this.v[3] === LINE; }
    // A move counts once something starts from it: one that nothing starts from leaves a lone rectangle or line alone. A circle is one no longer.
    moveTo(x, y) { this.oval = this.turn = null; this.move = [x, y]; this.sx = this.x = x; this.sy = this.y = y; this.open = true; }
    put(...n) { this.box = null; if (this.move) { this.v.push(MOVE, ...this.move); this.move = null; } this.v.push(...n); }
    begin(x, y) { if (!this.open) this.moveTo(x, y); }
    lineTo(x, y) { if (!this.open) this.moveTo(x, y); this.put(LINE, x, y); this.x = x; this.y = y; }
    quad(a, b, x, y) { this.begin(a, b); this.put(QUAD, a, b, x, y); this.x = x; this.y = y; }
    cubic(a, b, c, d, x, y) { this.begin(a, b); this.put(CUBIC, a, b, c, d, x, y); this.x = x; this.y = y; }
    close() { if (this.open) { this.put(CLOSE); this.x = this.sx; this.y = this.sy; } }
    conic(a, b, x, y, w) { this.begin(a, b); this.put(CONIC, a, b, x, y, w); this.x = x; this.y = y; }
    // Only a rectangle so far, square to the pixels: [x0, y0, x1, y1].
    rect(m, x, y, w, h) {
      // Nor do pieces without length before it count, unless round or square ends make dots of them.
      if (this.v.length && still(this.v)) { this.v = []; this.dot = true; }
      const first = !this.v.length, p = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]);
      this.moveTo(...p[0]); this.lineTo(...p[1]); this.lineTo(...p[2]); this.lineTo(...p[3]); this.close();
      if (first) { this.alone = this.v.length; this.frame = [Math.min(x, x + w), Math.min(y, y + h), Math.max(x, x + w), Math.max(y, y + h), ...m]; this.sides = px(m, w, h); }
      if (first && (!m[1] && !m[2] || !m[0] && !m[3])) this.box = [Math.min(p[0][0], p[2][0]), Math.min(p[0][1], p[2][1]), Math.max(p[0][0], p[2][0]), Math.max(p[0][1], p[2][1])];
    }
    // A turn from a to b on a circle or ellipse, in quarters and what is left, as Skia has it.
    arc(m, x, y, rx, ry, turn, from, to, back) {
      const full = 2 * Math.PI; let sweep = to - from;
      // As Blink has it: the way back from 0 to a full turn is a full turn too.
      const way = back ? -1 : 1; sweep *= way; sweep = way * (sweep >= full - 1e-9 ? full : sweep < 0 ? full - (-sweep % full) : sweep);
      const round = Math.abs(m[0] * m[2] + m[1] * m[3]) < 1e-6 && Math.abs(Math.hypot(m[0], m[1]) - Math.hypot(m[2], m[3])) < 1e-6;
      if (this.v.length || this.open) turn ??= 0;   // null: a circle, which counts as one if it is alone in its path
      const cos = Math.cos(turn), sin = Math.sin(turn), quarter = Math.sign(sweep) * Math.PI / 2;
      const at = (u, v) => { const px = x + rx * u * cos - ry * v * sin, py = y + rx * u * sin + ry * v * cos; return [m[0] * px + m[2] * py + m[4], m[1] * px + m[3] * py + m[5]]; };
      if (this.open) this.lineTo(...at(Math.cos(from), Math.sin(from))); else this.moveTo(...at(Math.cos(from), Math.sin(from)));
      const f = Math.fround, box = () => [f(f(x) - f(rx)), f(f(y) - f(rx)), f(f(x) + f(rx)), f(f(y) + f(rx))];
      // A circle, or a part of one, alone in its path. Skia holds the rectangle round it in single precision, which shows if it is huge.
      const whole = () => {
        if (turn !== null) return;
        if (Math.abs(sweep) !== full) { if (round) { const [cx, cy] = at(0, 0), [px, py] = at(Math.cos(from), Math.sin(from)), [qx, qy] = at(Math.cos(from + sweep), Math.sin(from + sweep)), r = Math.hypot(px - cx, py - cy); if (rx >= 1) { this.alone = this.v.length; this.turn = [cx, cy, r, (px - cx) / r, (py - cy) / r, (qx - cx) / r, (qy - cy) / r, sweep * Math.sign(m[0] * m[3] - m[1] * m[2])]; } } return; }
        if (rx < 1) return;   // less than two units wide, whatever the matrix makes of it: sampled
        this.alone = this.v.length; this.oval = [...box(), ...m];
      };
      // Huge ones are cut into straight pieces here, where numbers are exact enough, and finely only near the canvas.
      const reach = Math.max(rx, ry) * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
      // A whole circle: the corners and middles of the rectangle round it, by the middle and the radius in single precision, as Skia does.
      if (reach > 1.5e6) this.huge = true;
      if (turn === null && Math.abs(sweep) === full && reach > 100 && reach < 1e9) {
        const b = box(), cx = f(f(b[0] + b[2]) / 2), cy = f(f(b[1] + b[3]) / 2), q = f(f(b[2] - b[0]) / 2), [l, t, r, d] = [f(cx - q), f(cy - q), f(cx + q), f(cy + q)], p = [[r, cy], [r, d], [cx, d], [l, d], [l, cy], [l, t], [cx, t], [r, t]].map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]);
        const first = Math.round(from / (Math.PI / 2)) & 3, way = back ? -1 : 1;
        if (Math.abs(from - Math.round(from / (Math.PI / 2)) * Math.PI / 2) < 1e-6) {
          for (let i = 1; i <= 4; i++) { const at = (k) => p[(2 * first + way * k + 16) % 8]; this.put(CONIC, ...at(2 * i - 1), ...at(2 * i), Math.SQRT1_2); }
          whole(); return;
        }
      }
      if (reach > 4000) {
        const cut = (a, b, p, q) => {
          const c = (a + b) / 2, o = at(Math.cos(c), Math.sin(c)), bulge = reach * (1 - Math.cos((b - a) / 2)), away = (i, most) => Math.max(p[i], q[i], o[i]) + 2 * Math.abs(bulge) < 0 || Math.min(p[i], q[i], o[i]) - 2 * Math.abs(bulge) > most;
          if (Math.abs(b - a) < .8 && (Math.abs(bulge) < .05 || away(0, 4096) || away(1, 4096))) this.lineTo(...q); else { cut(a, c, p, o); cut(c, b, o, q); }
        };
        cut(from, from + sweep, at(Math.cos(from), Math.sin(from)), at(Math.cos(from + sweep), Math.sin(from + sweep)));
        whole(); return;
      }
      for (let a = 0; Math.abs(sweep - a) > 1e-6;) {
        const step = Math.abs(sweep - a) > Math.PI / 2 ? quarter : sweep - a, b = from + a + step, c = b - step / 2, w = Math.cos(step / 2), [px, py] = at(Math.cos(c) / w, Math.sin(c) / w), [qx, qy] = at(Math.cos(b), Math.sin(b));
        this.put(CONIC, px, py, qx, qy, w); this.x = qx; this.y = qy; a += step;
      }
      whole();
    }
  }
  // The box round all points of a path.
  const spread = (v) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < v.length;) { const n = [2, 2, 4, 6, 0, 4][v[i]]; for (let k = 1; k <= n; k += 2) { const x = v[i + k], y = v[i + k + 1]; if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } i += 1 + n + (v[i] === CONIC ? 1 : 0); } return [a, b, c, d]; };
  const times = (m, a, b, c, d, e, f) => [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]];

  const inverse = (m) => { const det = m[0] * m[3] - m[1] * m[2]; return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det, (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det]; };
  const over = (m, n) => times(m, ...n);

  // ---- Paints that are not one colour. kind: 1 along a line, 2 from circle to circle, 3 round a point, 4 a picture ----
  const wrongly = (name, text) => Object.assign(new Error(text), { name });
  class CanvasGradient {
    constructor(row, kind, ...q) { this.row = row; this.kind = kind; this.q = q; this.stops = []; if (!q.every(Number.isFinite)) throw new TypeError(`${row}: a value that is not finite`); }
    addColorStop(at, text) { at = Math.fround(at); if (!(at >= 0 && at <= 1)) throw wrongly("IndexSizeError", `${at} is not between 0 and 1`); if (!reading(text = String(text))) throw wrongly("SyntaxError", `${text} is no colour`); const c = colour(text); let i = this.stops.length; while (i && this.stops[i - 1][0] > at) i--; this.stops.splice(i, 0, [at, ...c]); }
    // How thick text in it is: as if it were in the mean of its colours, those that Blink puts at the ends too (SkGradientBaseShader::onAsLuminanceColor).
    get tint() { const s = this.stops, all = [...(s[0][0] > 0 ? [s[0]] : []), ...s, ...(s.at(-1)[0] < 1 ? [s.at(-1)] : [])]; return [...[1, 2, 3].map((k) => all.reduce((sum, c) => sum + c[k], 0) / all.length), 1]; }
    // Nothing at all is drawn with one of these.
    get void() { const [a, b, c, d, e, f] = this.q; return !this.stops.length || (this.kind === 1 ? a === c && b === d : this.kind === 2 && a === d && b === e && c === f); }
    // m: from its own units to the canvas's pixels.
    numbers(m) { const n = this.stops.length; return [this.kind, -1, n, 0, ...inverse(m), ...this.q, ...Array(10 - this.q.length).fill(0), ...this.stops.flat()]; }
  }
  const REPEATS = { repeat: [1, 1], "repeat-x": [1, 0], "repeat-y": [0, 1], "no-repeat": [0, 0], "": [1, 1] };
  class CanvasPattern {
    constructor(source, wide, high, repeats) { Object.assign(this, { source, wide, high, repeats, m: [1, 0, 0, 1, 0, 0] }); }
    setTransform(m) { const { a, b, c, d, e, f } = DOMMatrix.from(m); this.m = [a, b, c, d, e, f]; }
    numbers(m, smooth) { return picture_numbers(this.source, over(m, this.m), [0, 0, this.wide, this.high], smooth, this.repeats); }
  }
  // A picture as a paint. m: from its pixels to the canvas's. part: what of it may be read. repeats: 0 nothing beside it, 1 again and again, 2 its last pixels.
  const picture_numbers = (source, m, part, smooth, repeats = [2, 2]) => [4, source.id, 0, smooth, ...inverse(m), ...part, ...repeats, source.how, source.high, 0, 0];   // the last but one: only how much of it is there counts, the colour is that of the drawing

  // ---- Filters: a list of steps, each from one layer to the next ----
  // blur: sigma. colours: one change after the other, each 0 and the 20 numbers of a matrix, or 1 and 256 values for each of red, green, blue and
  // alpha, which Blink cuts to whole ones (fe_component_transfer.cc). shadow: x, y, sigma, colour.
  const steps_of = (rgb, a = (v) => v) => [1, ...[rgb, rgb, rgb, a].flatMap((f) => Array.from({ length: 256 }, (_, i) => Math.trunc(Math.max(0, Math.min(255, f(i) + 1e-9))) / 255))];
  const LUMA = [.213, .715, .072], toward = (k, w) => [0, ...[0, 1, 2].flatMap((r) => [...[0, 1, 2].map((c) => w[c] + (r === c ? 1 - w[c] : -w[c]) * k), 0, 0]).concat([0, 0, 0, 1, 0])];
  const COLOURS = {
    brightness: (k) => steps_of((v) => k * v), contrast: (k) => steps_of((v) => k * v + 255 * (.5 - .5 * k)), saturate: (k) => toward(k, LUMA), opacity: (k) => steps_of((v) => v, (v) => v * Math.min(1, k)),
    grayscale: (k) => toward(1 - Math.min(1, k), [.2126, .7152, .0722]), invert: (k) => { k = Math.min(1, k); return steps_of((v) => 255 * (k + v / 255 * (1 - 2 * k))); },
    sepia: (k) => { const o = 1 - Math.min(1, k); return [0, .393 + .607 * o, .769 - .769 * o, .189 - .189 * o, 0, 0, .349 - .349 * o, .686 + .314 * o, .168 - .168 * o, 0, 0, .272 - .272 * o, .534 - .534 * o, .131 + .869 * o, 0, 0, 0, 0, 0, 1, 0]; },
    "hue-rotate": (a) => { const c = Math.cos(a), s = Math.sin(a); return [0, .213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928, 0, 0, .213 - c * .213 + s * .143, .715 + c * .285 + s * .14, .072 - c * .072 - s * .283, 0, 0, .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072, 0, 0, 0, 0, 0, 1, 0]; },
  };
  const LENGTHS = { px: 1, pt: 4 / 3, em: 16, rem: 16, "": 1 }, length = (t) => { const m = /^([+-]?[\d.]+(?:e[+-]?\d+)?)([a-z]*)$/i.exec(t); return m && m[2] in LENGTHS ? m[1] * LENGTHS[m[2]] : NaN; };
  const TURNS = { deg: Math.PI / 180, rad: 1, turn: 2 * Math.PI, grad: Math.PI / 200, "": 1 }, angle = (t) => { const m = /^([+-]?[\d.]+(?:e[+-]?\d+)?)([a-z]*)$/i.exec(t); return m && m[2] in TURNS ? m[1] * TURNS[m[2]] : NaN; };
  // Splits at spaces, or at any other sign, that lie in no brackets.
  const pieces = (text, at = /\s/) => { const out = [""]; let deep = 0; for (const c of text) { if (c === "(") deep++; if (c === ")") deep--; if (!deep && at.test(c)) out.push(""); else out[out.length - 1] += c; } return out.map((x) => x.trim()).filter(Boolean); };
  const filters = new Map();
  function filter(text) {
    let f = filters.get(text); if (f) return f;
    f = [];
    if (text.trim() !== "none") for (const one of pieces(text)) {
      const [, name, inner] = /^([a-z-]+)\((.*)\)$/s.exec(one) ?? [];
      if (name === "blur") { const s = length(inner.trim() || "0"); if (!(s >= 0)) return null; if (s) f.push({ blur: s }); }
      else if (name === "drop-shadow") { const p = pieces(inner), n = p.map(length), l = n.filter((v) => !Number.isNaN(v)), c = p.find((_, i) => Number.isNaN(n[i])); if (l.length < 2 || c && !reading(c)) return null; f.push({ shadow: [l[0], l[1], l[2] ?? 0, colour(c ?? "#000")] }); }
      else if (name in COLOURS) { const t = inner.trim(), v = name === "hue-rotate" ? angle(t || "0") : t.endsWith("%") ? parseFloat(t) / 100 : +(t || 1); if (Number.isNaN(v)) return null; const m = COLOURS[name](v), last = f.at(-1); if (last?.colours) { last.colours.push(...m); last.count++; } else f.push({ colours: [...m], count: 1 }); }
      else if (name === "url") f.push({ url: inner.trim().replace(/^["']|["']$/g, "") });
      else return null;
    }
    if (filters.size > 2000) filters.clear(); filters.set(text, f); return f;
  }
  const outward = ([a, b, c, d], x, y = x) => [a - x, b - y, c + x, d + y], common = (p, q) => [Math.max(p[0], q[0]), Math.max(p[1], q[1]), Math.min(p[2], q[2]), Math.min(p[3], q[3])], whole = ([a, b, c, d]) => [Math.floor(a), Math.floor(b), Math.ceil(c), Math.ceil(d)], bare = ([a, b, c, d]) => !(c > a && d > b);
  // Layers, used again and again. Each covers a part of some canvas, given by where it begins. One that a canvas has yet to read is left alone if it
  // can be: then all that is put on that canvas is one pass, which is faster, and Chrome's rounding.
  const layers = new Map(), room = (v) => v <= 64 ? 64 : Math.ceil(v / 128) * 128;
  const layer = (area) => { const w = room(area[2] - area[0]), h = room(area[3] - area[1]), key = `${w}/${h}`; let all = layers.get(key); if (!all) layers.set(key, all = []); let l = all.find((x) => !x.taken && !x.awaited) ?? (all.length < 64 ? null : all.find((x) => !x.taken)); if (!l) { const c = new Canvas(); c.width = w; c.height = h; l = new Context2D(c); all.push(l); } l.taken = true; l.small = null; l.at(area); return l; };
  const radius = (s) => s <= .03 ? 0 : Math.ceil(3 * s);
  // The weights of a blur, from the middle outwards.
  const bell = (s, r) => { const w = Array.from({ length: r + 1 }, (_, i) => Math.exp(-i * i / (2 * s * s))), sum = w[0] + 2 * w.slice(1).reduce((a, b) => a + b, 0); return w.map((v) => v / sum); };
  // As Skia has it (SkBlurEngine.cpp, SkImageFilterTypes.cpp): up to a sigma of 4 as it is; what is wider is made smaller first, by halves and
  // then the rest, blurred there and made larger only as it is put down (small) or as the next filter reads it (full). wanted: the part of the result that is needed. drawn: where
  // anything is, if Skia knows: the smaller pictures are counted from its middle, or from that of all it would read.
  function blurred(from, sigma, wanted, drawn = [-1e9, -1e9, 1e9, 1e9]) {
    const r = radius(sigma); if (!r) return from;
    const out = whole(common(outward(from.area, r), wanted)); if (bare(out)) return null;
    const step = (source, area, kind, ...numbers) => { const l = layer(area); l.filtered(source, kind, ...numbers); if (source !== from) source.taken = false; return l; };
    if (sigma <= 4) return smear(from, sigma, r, out, step);
    const scale = 4 / sigma; let steps = Math.ceil(Math.log2(Math.ceil(1 / scale))); if (steps > 0 && scale * 2 ** (steps - 1) >= (steps === 1 ? .999 : .9)) steps--;
    const read = whole(common(outward(wanted, r), drawn)), x = (read[0] + read[2]) / 2, y = (read[1] + read[3]) / 2, on = (a, k) => [(a[0] - x) * k, (a[1] - y) * k, (a[2] - x) * k, (a[3] - y) * k], from0 = common(from.area, outward(out, r));
    let small = from, k = 1;
    for (let i = steps; i > 0; i--) {   // each smaller one counts its own pixels from there
      const by = i > 1 ? .5 : scale * 2 ** (steps - 1), first = i === steps; k *= by;
      small = step(small, whole(on(from0, k)), 2, 1 / by, first ? x : 0, first ? y : 0);
    }
    small = smear(small, Math.min(4, sigma * k), radius(Math.min(4, sigma * k)), whole(outward(on(out, k), 1)), step);
    small.small = { k, x, y, out }; return small;
  }
  function full(from) {
    if (!from?.small) return from; const { k, x, y, out } = from.small, l = layer(out); l.filtered(from, 2, k, -x * k, -y * k); from.taken = false; return l;
  }
  function smear(from, s, r, out, step) {
    if (!r) return from;
    if ((2 * r + 1) ** 2 <= 28) return step(from, out, 3, r, ...bell(s, r));
    const across = step(from, [out[0], Math.max(from.area[1], out[1] - r), out[2], Math.min(from.area[3], out[3] + r)], 1, 1, 0, r, ...bell(s, r));
    return step(across, out, 1, 0, 1, r, ...bell(s, r));
  }
  // The shade of a blurred circle from its middle outwards, in 64 steps, as Skia keeps it (GrBlurUtils.cpp): full up to solid, gone at solid + reach.
  const halos = new Map();
  function halo(r, sigma) {
    const key = `${r}/${sigma}`; let h = halos.get(key); if (h) return h; const N = 64, profile = Array(N).fill(0), whole_of = (v) => Math.round(Math.min(1, v) * 255) / 255; let solid, reach;
    if (sigma / r < .1) {
      solid = r - 3 * sigma; reach = 6 * sigma; const k = Array.from({ length: N / 2 }, (_, i) => Math.exp(-((i + .5) ** 2) / (2 * (N / 6) ** 2))), all = 2 * k.reduce((a, b) => a + b, 0); let sum = 0;
      for (let i = 0; i < N / 2; i++) { sum += k[N / 2 - 1 - i] / all; profile[N - 1 - i] = whole_of(sum); } for (let i = 0; i < N / 2; i++) { sum += k[i] / all; profile[N / 2 - 1 - i] = whole_of(sum); }
    } else {
      sigma = r * Math.min(sigma / r, 8); solid = .2; reach = r + 3 * sigma; const u = N / reach, s = sigma * u, R = r * u, H = ((Math.ceil(6 * s) + 1) & ~1) >> 1, k = Array.from({ length: H }, (_, i) => Math.exp(-((i + .5) ** 2) / (2 * s * s))), all = 2 * k.reduce((a, b) => a + b, 0), upto = []; let sum = 0;
      for (let i = 0; i < H; i++) { k[i] /= all; sum += k[i]; upto.push(sum); }
      const high = (x) => { if (Math.abs(x) >= R) return 0; const y = Math.sqrt(R * R - x * x) - 1; if (y < 0) return upto[0] * 2 * (y + 1); const i = Math.floor(y); return i >= H - 1 ? 1 : 2 * (upto[i] + (upto[i + 1] - upto[i]) * (y - i)); };
      for (let i = 0; i < N; i++) { let v = 0; for (let j = 0; j < H; j++) v += k[j] * (high(i + 1 + j) + high(i - j)); profile[i] = whole_of(v); }
    }
    profile[N - 1] = 0; if (halos.size > 2000) halos.clear(); halos.set(key, h = { solid, reach, profile }); return h;
  }
  // Runs a list of steps on a layer and gives another one.
  function run(from, steps, wanted) {
    // What each step must give for the next one to have all it reads.
    const need = [wanted]; for (let i = steps.length - 1; i > 0; i--) { const { blur, shadow } = steps[i]; need[i] ??= wanted; let n = need[i]; if (blur) n = outward(n, radius(blur)); if (shadow) { const r = radius(shadow[2]); n = [Math.min(n[0], n[0] - shadow[0] - r), Math.min(n[1], n[1] - shadow[1] - r), Math.max(n[2], n[2] - shadow[0] + r), Math.max(n[3], n[3] - shadow[1] + r)]; } need[i - 1] = n; }
    if (steps.length > 1) need[steps.length - 1] = wanted;
    for (let i = 0; i < steps.length && from; i++) {
      const { blur, colours, count, shadow, url } = steps[i], old = from = full(from);
      if (blur) from = blurred(from, blur, need[i]);
      else if (colours) { from = layer(old.area); from.filtered(old, 4, count, ...colours); }
      else if (shadow) { const [x, y, s, c] = shadow, soft = full(blurred(old, s, [need[i][0] - x, need[i][1] - y, need[i][2] - x, need[i][3] - y])) ?? old; from = layer(whole(common([Math.min(old.area[0], soft.area[0] + x), Math.min(old.area[1], soft.area[1] + y), Math.max(old.area[2], soft.area[2] + x), Math.max(old.area[3], soft.area[3] + y)], need[i]))); from.lay(soft, x, y, c); from.lay(old, 0, 0); if (soft !== old) soft.taken = false; }
      else if (url !== undefined) from = window.__inside.effect(url, old, need[i]);
      if (from !== old) old.taken = false;
    }
    return from;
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
  // A colour's row, and the mixing every drawing goes through.
  const px = (m, w, h) => ({ width: Math.abs(w) * Math.hypot(m[0], m[1]), height: Math.abs(h) * Math.hypot(m[2], m[3]) });
  const curved = (v) => { for (let i = 0; i < v.length;) { if (v[i] === QUAD || v[i] === CUBIC || v[i] === CONIC) return true; i += [3, 3, 5, 7, 1, 6][v[i]]; } return false; };
  // All points of a path of a few straight lines on one line: Chrome may leave a stray pixel of it.
  const empty = (v) => { const p = []; for (let i = 0; i < v.length;) { if (v[i] > LINE && v[i] !== CLOSE || p.length > 4) return false; if (v[i] !== CLOSE) p.push([v[i + 1], v[i + 2]]); i += v[i] === CLOSE ? 1 : 3; } const [a, b] = p[0] ?? [], [c, d] = p.find(([x, y]) => x !== a || y !== b) ?? []; return c !== undefined && p.every(([x, y]) => Math.abs((x - a) * (d - b) - (y - b) * (c - a)) < 1e-6); };
  // Is there a stretch without any length in it? With round or square ends Chrome makes dots of some of those.
  const dots = (v) => { let at = null, steps = 0, moved = false, found = false; const end = () => { if (at && steps && !moved) found = true; steps = 0; moved = false; };
    for (let i = 0; i < v.length;) { const n = [2, 2, 4, 6, 0, 4][v[i]]; if (v[i] === MOVE) { end(); at = [v[i + 1], v[i + 2]]; } else { steps++; for (let k = 1; k <= n; k += 2) if (Math.abs(v[i + k] - at?.[0]) > 1e-6 || Math.abs(v[i + k + 1] - at?.[1]) > 1e-6) moved = true; } i += 1 + n + (v[i] === CONIC ? 1 : 0); } end(); return found; };
  // Does a straight piece go back along the one before it, to within two degrees? What Chrome makes of such a corner is a coin toss.
  const turns = (v) => { let x = 0, y = 0, sx = 0, sy = 0, a = 0, b = 0, first = null, found = false; const go = (p, q) => { const u = p - x, w = q - y, n = Math.hypot(u, w); x = p; y = q; if (n < 1e-9) return; if ((a || b) && u * a + w * b < -.9994 * n) found = true; a = u / n; b = w / n; first ??= [a, b]; };
    for (let i = 0; i < v.length;) { const k = v[i], n = [2, 2, 4, 6, 0, 4][k]; if (k === MOVE) { x = sx = v[i + 1]; y = sy = v[i + 2]; a = b = 0; first = null; } else if (k === LINE) go(v[i + 1], v[i + 2]); else if (k === CLOSE) { go(sx, sy); if (first && first[0] * a + first[1] * b < 1e-9 - 1) found = true; a = b = 0; first = null; } else { x = v[i + n - 1]; y = v[i + n]; a = b = 0; first ??= [0, 0]; } i += 1 + n + (k === CONIC ? 1 : 0); } return found; };
  // All of it in one place: Chrome draws nothing, whatever the mixing.
  const point = (v) => { for (let i = 0; i < v.length;) { const n = [2, 2, 4, 6, 0, 4][v[i]]; for (let k = 1; k <= n; k += 2) if (Math.abs(v[i + k] - v[1]) > 1e-9 || Math.abs(v[i + k + 1] - v[2]) > 1e-9) return false; i += 1 + n + (v[i] === CONIC ? 1 : 0); } return true; };
  const far = (v) => { let most = 0; for (let i = 0; i < v.length;) { const n = [2, 2, 4, 6, 0, 4][v[i]]; for (let k = 1; k <= n; k++) { const a = Math.abs(v[i + k]); if (!(a <= most)) most = a; } i += 1 + n + (v[i] === CONIC ? 1 : 0); } return most; };

  let picture = null;   // the page's own canvas
  const UNSET = { ...font("10px Helvetica") };

  class Context2D {
    #font = UNSET; #saved = []; #m = [1, 0, 0, 1, 0, 0]; #clip; #trace = new Trace(); #list = new List(); #readers = new Map(); #dashes = []; #again = false; #lists = 0; #masks = 0; #paints = 0; #seen = null;
    constructor(canvas) { this.canvas = canvas; this.id = canvases++; this.size(); }
    size() { const { width, height } = this.canvas; check("canvas", { width, height }); if (Math.max(width, height) > 16384) missing("canvas", `${width}x${height}, more than the graphics chip takes`); this.#blank(); this.#put(CLEAR, 4, this.canvas.width, this.canvas.height); this.#plain(); }
    #plain() { Object.assign(this, PLAIN); this.#font = UNSET; this.#saved = []; this.#dashes = []; this.#m = [1, 0, 0, 1, 0, 0]; this.#clip = { box: [0, 0, this.canvas.width, this.canvas.height], masks: [] }; this.#trace = new Trace(); }
    reset() { this.#before(); this.size(); this.#again = true; }
    get fontVariantCaps() { return this.$caps; }
    set fontVariantCaps(v) { if (!CAPITALS.includes(v = String(v)) || v === this.$caps) return; if (v !== "normal") check("fontVariantCaps", { value: v }); this.$caps = v; this.#font = font(this.#font.text, v); }
    get font() { return this.#font.text; }
    set font(text) { if (this.#font !== UNSET && text === this.#font.text) return; this.#font = font(text) ?? this.#font; }   // a new font is without small capitals, whatever fontVariantCaps says

    // What others have still to read from this canvas must be read before it changes.
    #before() { if (this.#readers.size) { for (const [r, n] of this.#readers) if (r.#lists === n) r.flush(); this.#readers.clear(); } }
    // Forgets what is not handed over yet.
    #blank() { this.#list.n = 0; this.#masks = this.#paints = 0; this.#lists++; this.#seen = null; }
    #put(...numbers) { const l = this.#list; l.room(numbers.length); l.data.set(numbers, l.n); l.n += numbers.length; }
    flush() { if (this.#list.n) { frame.room(7); frame.data.set([TARGET, 7, this.id, this.canvas.width, this.canvas.height, this.area?.[0] ?? 0, this.area?.[1] ?? 0], frame.n); frame.n += 7; frame.add(this.#list); this.#list.n = 0; this.#lists++; this.#masks = this.#paints = 0; this.#seen = null; } }
    // Somebody is about to draw this canvas, as it is now. taken: he has, on the chip.
    give(reader) { this.flush(); if (reader) this.#readers.set(reader, reader.#lists); else send(); }
    get how() { return 0; } get high() { return this.canvas.height; }

    get awaited() { for (const [r, n] of this.#readers) if (r.#lists !== n) this.#readers.delete(r); return this.#readers.size > 0; }
    // ---- As a layer: a part of some canvas, whose pixels keep their numbers ----
    at(area) { this.#before(); this.#blank(); this.area = area; this.#put(CLEAR, 4, this.canvas.width, this.canvas.height); this.#plain(); this.#clip = { box: area, masks: [] }; }
    // Drawn as another canvas would, but for its clip, mixing, shadow and filter. x, y: moved by that. flat: any colour will do.
    like(o, x, y, flat) { for (const k of ["fillStyle", "strokeStyle", "globalAlpha", "lineWidth", "lineCap", "lineJoin", "miterLimit", "lineDashOffset", "textAlign", "textBaseline", "letterSpacing", "wordSpacing", "fontKerning", "fontStretch", "$caps", "textRendering", "direction", "lang", "imageSmoothingEnabled", "imageSmoothingQuality"]) this[k] = o[k]; if (flat) { this.globalAlpha = 1; for (const k of ["fillStyle", "strokeStyle"]) if (typeof this[k] === "string") this[k] = "#fff"; } this.#font = o.#font; this.#dashes = o.#dashes; this.#m = [...o.#m.slice(0, 4), o.#m[4] + x, o.#m[5] + y]; this.#trace = x || y ? o.#trace.shifted(x, y) : o.#trace; }
    filtered(from, kind, ...numbers) { this.#blank(); from.give(this); this.#put(FILTER, 8 + numbers.length, kind, from.id, from.area[0], from.area[1], this.area[0], this.area[1], ...numbers); }
    // Puts a layer down, as it is or in one colour.
    lay(from, x, y, tint) {
      from.give(this); const t = from.small, [a, b, c, d] = t ? t.out : from.area, m = t ? [1 / t.k, 0, 0, 1 / t.k, from.area[0] / t.k + t.x + x, from.area[1] / t.k + t.y + y] : [1, 0, 0, 1, a + x, b + y];
      const n = picture_numbers(from, m, [0, 0, from.canvas.width, from.canvas.height], !t && Number.isInteger(x) && Number.isInteger(y) ? 0 : 1, [0, 0]); if (tint) n[18] = 1;
      this.#box(whole([a + x, b + y, c + x, d + y]), { tint, numbers: () => n });
    }
    get #shade() { return this.shadowColor !== PLAIN.shadowColor && (this.shadowBlur || this.shadowOffsetX || this.shadowOffsetY) && colour(this.shadowColor)[3] > 0; }
    get #busy() { return this.filter !== "none" || this.#shade; }
    // Whatever has a shadow or a filter is drawn on a layer first. draw: does it. box: about where it lies.
    #aside(box, style, draw, { round, square } = {}) {
      const steps = filter(String(this.filter)) ?? [], shade = this.#shade, own = this.globalAlpha, seen = whole(this.#clip.box);
      for (const { blur, shadow, colours, url } of steps) { if (blur) check("filter", { blur }); if (colours) check("filter", {}); if (shadow) check("filter", { "shadow's blur": shadow[2] }); if (url !== undefined) check("filter", {}); }
      if (shade) { check("shadowBlur", { value: this.shadowBlur }); if (/-light$/.test(this.globalCompositeOperation)) refuse("shadowColor", `with ${this.globalCompositeOperation}`); }   // shapes that touch: a seam between their shadows in Chrome is not in ours
      const alone = (l) => { try { this.#unveiled(l); } finally { this.globalAlpha = own; } };
      const lone = (round || square) && this.shadowBlur <= .06, sigma = lone ? 0 : this.shadowBlur / 2, [x, y] = [this.shadowOffsetX, this.shadowOffsetY], tint = colour(this.shadowColor), flat = typeof style === "string", straight = !steps.length && this.globalCompositeOperation !== "lighter";   // light is added from a layer: the edges are mixed before it is cut off at white
      let grown = seen; for (const s of steps) { const r = radius(s.blur ?? s.shadow?.[2] ?? 0), [u, v] = s.shadow ?? [0, 0]; if (s.url !== undefined) grown = outward(grown, 200); grown = outward(grown, r + Math.abs(u), r + Math.abs(v)); }
      if (straight && !sigma && flat) return alone(() => { const { fillStyle, strokeStyle, globalAlpha } = this, trace = this.#trace, m = this.#m, c = `rgba(${tint.slice(0, 3).map((v) => Math.round(v * 255)).join()},${tint[3] * colour(style)[3]})`; this.fillStyle = this.strokeStyle = c; this.#m = [...m.slice(0, 4), m[4] + x, m[5] + y]; this.#trace = trace.shifted(x, y); draw(this); Object.assign(this, { fillStyle, strokeStyle, globalAlpha }); this.#m = m; this.#trace = trace; draw(this); });
      if (straight && round && flat) return alone(() => { const [cx, cy, r] = round, c = [...tint]; c[3] *= colour(style)[3]; const { solid, reach, profile } = halo(r, sigma), i = this.#head(TURN, 10, { tint: c, numbers: () => [5, -1, 0, 0, ...profile] }); this.#list.data.set([cx + x, cy + y, solid, reach, 0, 0, 0, 0, -1, 0], i); draw(this); });
      if (straight && square && flat) return alone(() => { const c = [...tint]; c[3] *= colour(style)[3]; this.#list.data.set([square[0] + x, square[1] + y, square[2] + x, square[3] + y, sigma, 0, 0, 0, -2, 0], this.#head(TURN, 10, { tint: c, numbers: () => [5, -1, 0, 0] })); draw(this); });
      if (straight) {
        const c = [...tint]; if (flat) c[3] *= colour(style)[3] * own;
        alone(() => { this.globalAlpha = 1; this.#softly(box, sigma, c, (l) => { l.like(this, x, y, flat); if (!flat) l.globalAlpha = own; draw(l); }); });
        return alone(() => draw(this));
      }
      const area = whole(common(outward(box, 2), shade ? outward(grown, radius(sigma) + Math.abs(x), radius(sigma) + Math.abs(y)) : grown)); if (bare(area)) return;
      const l = layer(area); l.like(this, 0, 0, false); draw(l); const done = run(l, steps, shade ? outward(seen, radius(sigma) + Math.abs(x), radius(sigma) + Math.abs(y)) : seen); if (!done) return;
      alone(() => { this.globalAlpha = 1; if (shade) { const soft = blurred(full(done), sigma, [seen[0] - x, seen[1] - y, seen[2] - x, seen[3] - y]); if (soft) { this.lay(soft, x, y, tint); if (soft !== done) soft.taken = false; } } this.lay(done, 0, 0); done.taken = false; });
    }
    #round_box(x, y, w, h) { const p = [this.#at(x, y), this.#at(x + w, y), this.#at(x, y + h), this.#at(x + w, y + h)], xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
    #line_box(v) { const m = this.#m; return outward(spread(v), this.lineWidth * Math.max(Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3])) * (this.lineJoin === "miter" ? Math.max(1.5, this.miterLimit) : 1.5) / 2); }

    save() { check("save", { depth: this.#saved.length + 1 }); const s = { m: this.#m, clip: this.#clip, font: this.#font, dashes: this.#dashes }; for (const k in PLAIN) s[k] = this[k]; this.#saved.push(s); }
    restore() { const s = this.#saved.pop(); if (!s) return; this.#m = s.m; this.#clip = s.clip; this.#font = s.font; this.#dashes = s.dashes; for (const k in PLAIN) this[k] = s[k]; }
    setTransform(a = 1, b = 0, c = 0, d = 1, e = 0, f = 0) { if (typeof a === "object") { const m = DOMMatrix.from(a); this.#m = [m.a, m.b, m.c, m.d, m.e, m.f]; } else this.#m = [a, b, c, d, e, f]; }
    resetTransform() { this.#m = [1, 0, 0, 1, 0, 0]; }
    getTransform() { return new DOMMatrix(this.#m); }
    transform(a, b, c, d, e, f) { this.#m = times(this.#m, a, b, c, d, e, f); }
    translate(x, y) { this.#m = times(this.#m, 1, 0, 0, 1, x, y); }
    scale(x, y) { check("scale", { factor: Math.min(Math.abs(x), Math.abs(y)) }); check("scale", { factor: Math.max(Math.abs(x), Math.abs(y)) }); this.#m = times(this.#m, x, 0, 0, y, 0, 0); }
    rotate(a) { const c = Math.cos(a), s = Math.sin(a); this.#m = times(this.#m, c, s, -s, c, 0, 0); }

    beginPath() { this.#trace = new Trace(); }
    #at(x, y) { const m = this.#m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
    moveTo(x, y) { this.#trace.moveTo(...this.#at(x, y)); }
    lineTo(x, y) { this.#trace.lineTo(...this.#at(x, y)); }
    // The longest side of a curve, in canvas pixels.
    #size(...p) { const at = []; for (let i = 0; i < p.length; i += 2) at.push(this.#at(p[i], p[i + 1])); return at.length > 1 ? Math.max(...at.slice(1).map((q, i) => Math.hypot(q[0] - at[i][0], q[1] - at[i][1]))) : 0; }
    quadraticCurveTo(a, b, x, y) { check("quadraticCurveTo", { size: this.#size(a, b, x, y) }); this.#trace.quad(...this.#at(a, b), ...this.#at(x, y)); }
    bezierCurveTo(a, b, c, d, x, y) { check("bezierCurveTo", { size: this.#size(a, b, c, d, x, y) }); this.#trace.cubic(...this.#at(a, b), ...this.#at(c, d), ...this.#at(x, y)); }
    closePath() { this.#trace.close(); }
    rect(x, y, w, h) { this.#trace.rect(this.#m, x, y, w, h); }
    #round(row, rx, ry, from, to) { const m = this.#m, k = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])); check(row, { radius: Math.max(rx, ry) * k, turn: +Math.abs(to - from).toFixed(9), matrix: kind(m) }); if (row === "ellipse") { check(row, { "smaller radius": Math.min(rx, ry) * k }); if (Math.min(rx, ry) * k < 2 && Math.min(rx, ry) * 10 < Math.max(rx, ry)) this.#trace.needle = true; } }
    arc(x, y, r, from, to, back = false) { this.#round("arc", r, r, from, to); this.#trace.arc(this.#m, x, y, r, r, null, from, to, back); }
    ellipse(x, y, rx, ry, turn, from, to, back = false) { this.#round("ellipse", rx, ry, from, to); this.#trace.arc(this.#m, x, y, rx, ry, turn, from, to, back); }
    // As SkPath::arcTo has it: a line up to where the circle touches, and a part of the circle.
    arcTo(a, b, x, y, r) {
      if (r < 0) throw wrongly("IndexSizeError", "a radius below 0"); check("arcTo", {}); const t = this.#trace, m = this.#m, det = m[0] * m[3] - m[1] * m[2]; if (!t.open) t.moveTo(...this.#at(a, b)); if (!det) return;
      const u = t.x - m[4], v = t.y - m[5], px = (m[3] * u - m[2] * v) / det, py = (m[0] * v - m[1] * u) / det, unit = (x, y) => { const l = Math.hypot(x, y); return l ? [x / l, y / l] : [0, 0]; }, [fx, fy] = unit(a - px, b - py), [gx, gy] = unit(x - a, y - b), cos = fx * gx + fy * gy, sin = fx * gy - fy * gx;
      if (!r || !(fx || fy) || !(gx || gy) || Math.abs(sin) < 1 / 4096) return t.lineTo(...this.#at(a, b));
      const far = Math.abs(r * (1 - cos) / sin); t.lineTo(...this.#at(a - far * fx, b - far * fy)); t.conic(...this.#at(a, b), ...this.#at(a + far * gx, b + far * gy), Math.sqrt(.5 + cos * .5));
    }
    __conic(a, b, x, y, w) { this.#trace.conic(...this.#at(a, b), ...this.#at(x, y), w); }
    // Another path in this one, moved by a matrix of its own.
    __within(steps, m) { const own = this.#m; this.#m = times(own, ...m); this.#trace.open = false; for (const [name, ...a] of steps) this[name](...a); this.#m = own; }
    // A Path2D as it lies under the matrix of now.
    #laid(path) { const own = this.#trace; this.#trace = new Trace(); try { for (const [name, ...a] of path.steps) this[name](...a); return this.#trace; } finally { this.#trace = own; } }
    // Runs with a Path2D in the place of the canvas's own path.
    #with(path, run) { const own = this.#trace; this.#trace = this.#laid(path); try { return run(); } finally { this.#trace = own; } }
    roundRect(x, y, w, h, radii = 0) {
      const r = [radii].flat().map((v) => typeof v === "object" ? v.x : v), [a, b = a, c = a, d = b] = r, k = Math.min(1, w / (a + b || 1), w / (c + d || 1), h / (a + d || 1), h / (b + c || 1)), t = this.#trace, m = this.#m, q = Math.PI / 2;
      const corner = (cx, cy, r, from) => r ? t.arc(m, cx, cy, r, r, 0, from, from + q, false) : t.lineTo(...this.#at(cx, cy));
      const [A, B, C, D] = [a * k, b * k, c * k, d * k];
      check("roundRect", { ...px(m, w, h), corner: Math.max(A, B, C, D) * Math.hypot(m[0], m[1]), matrix: kind(m) }); if (!(w >= 0 && h >= 0 && r.every((v) => v >= 0))) refuse("roundRect", "a negative size");
      if (!(A + B + C + D)) return t.rect(m, x, y, w, h);   // as Skia has it
      t.moveTo(...this.#at(x + A, y)); corner(x + w - B, y + B, B, -q); corner(x + w - C, y + h - C, C, 0); corner(x + D, y + h - D, D, q); corner(x + A, y + A, A, 2 * q); t.close();
    }

    // Code, length, then how to put it down: colour, mixing, clip.
    #head(code, more, style, row = "fillStyle") {
      this.#before();
      const plain = typeof style === "string"; if (!plain && style.row) check(style.row, { stops: style.stops.length }); check("globalAlpha", { value: this.globalAlpha }); check("globalCompositeOperation", { value: this.globalCompositeOperation }); check("clip", { "not rectangles": this.#clip.masks.length });
      const op = OPS.indexOf(this.globalCompositeOperation), { box, masks } = this.#clip, l = this.#list, n = 2 + HEAD + more;
      if (op < 0) missing("globalCompositeOperation", this.globalCompositeOperation);
      if (masks.length > 4) missing("clip", "more than four clips that are not rectangles");
      for (const m of masks) if (m.list !== this.#lists) { m.list = this.#lists; const id = m.id = this.#masks++, { rule, v } = m; this.#put(MASK, 4 + v.length, id, rule === "evenodd" ? 1 : 0, ...v); }   // the clip's mask has to be in the same list
      // Text drawn with a picture is as thick as black text: Chrome asks for its letters before the picture is there.
      const c = plain ? colour(style) : style.tint ?? [0, 0, 0, 1], paint = plain ? 0 : this.#paint(style); l.room(n); const d = l.data; let i = l.n;
      d[i++] = code; d[i++] = n; d[i++] = c[0]; d[i++] = c[1]; d[i++] = c[2]; d[i++] = c[3] * this.globalAlpha; d[i++] = op;
      d[i++] = box[0]; d[i++] = box[1]; d[i++] = box[2]; d[i++] = box[3]; d[i++] = masks.length;
      for (let k = 0; k < 4; k++) d[i++] = masks[k]?.id ?? -1;
      d[i] = 0; d[i + 1] = paint; i += HEAD - 14; l.n += n; return i;
    }
    // Its number in this list, from 1.
    #paint(style) {
      if (this.#seen?.style === style && style.stops && this.#seen.m === this.#m && this.#seen.stops === style.stops.length) return this.#paints;
      const n = style.numbers(this.#m, this.#smooth); this.#put(PAINT, 2 + n.length, ...n); this.#seen = { style, m: this.#m, stops: style.stops?.length }; return ++this.#paints;
    }
    get #smooth() { return this.imageSmoothingEnabled ? 1 + ["low", "medium", "high"].indexOf(this.imageSmoothingQuality) : 0; }
    // A paint that puts nothing down.
    #nothing(style) { return typeof style !== "string" && style.void; }
    #box(b, style) {
      const i = this.#head(RECT, 4, style), d = this.#list.data; d[i] = b[0]; d[i + 1] = b[1]; d[i + 2] = b[2]; d[i + 3] = b[3]; }
    #path(trace, rule, style) {
      if (trace.oval && trace.plain) { const i = this.#head(OVAL, 10, style); this.#list.data.set(trace.oval, i); return; }
      if (trace.frame && trace.plain) return this.#frame(trace.frame, 0, 0, 1, 0, style, "fillStyle");
      if (trace.turn && trace.plain) return this.#turn(trace.turn, 0, 0, style, "fillStyle");
      const v = trace.v, i = this.#head(PATH, v.length + 1, style), d = this.#list.data; d[i - 2] = trace.plain ? 1 : 0; d[i] = rule === "evenodd" ? 1 : 0; d.set(v, i + 1);
    }

    // One rectangle, circle or line, filled or as a line of twice s round it, under any matrix. r: its corners' radius. join: 1 sharp, 0 cut, -1 round. seam: 1 for what Skia draws as a line.
    #frame(box, r, s, join, seam, style, row) { const i = this.#head(FRAME, 14, style, row), d = this.#list.data; d.set(box, i); d[i + 10] = r; d[i + 11] = s; d[i + 12] = join; d[i + 13] = seam; }
    // A part of a circle. s: half the line's width, 0 for a filled one. round: its ends.
    #turn(turn, s, round, style, row) { const i = this.#head(TURN, 10, style, row), d = this.#list.data; d.set(turn, i); d[i + 8] = s; d[i + 9] = round; }

    fillRect(x, y, w, h) { if (this.#nothing(this.fillStyle)) return; if (this.#busy) return this.#aside(this.#round_box(x, y, w, h), this.fillStyle, (c) => c.fillRect(x, y, w, h), this.#m[1] || this.#m[2] ? {} : { square: this.#round_box(x, y, w, h) }); check("fillRect", { ...px(this.#m, w, h), matrix: kind(this.#m) }); const t = new Trace(); t.rect(this.#m, x, y, w, h); if (t.box) this.#box(t.box, this.fillStyle); else this.#path(t, "nonzero", this.fillStyle); }
    clearRect(x, y, w, h) {
      check("clearRect", { ...px(this.#m, w, h), matrix: kind(this.#m) });
      const t = new Trace(); t.rect(this.#m, x, y, w, h);
      if (!t.box) missing("clearRect", "under a turn");
      // Whole pixels only: Blink clears without smoothing.
      const [a, b, c, d] = t.box.map(Math.round), all = this.#clip.box, W = this.canvas.width, H = this.canvas.height;
      if (a <= 0 && b <= 0 && c >= W && d >= H && !this.#clip.masks.length && all[0] <= 0 && all[1] <= 0 && all[2] >= W && all[3] >= H) { this.#before(); this.#blank(); return this.#put(CLEAR, 4, W, H); }
      const [op, alpha] = [this.globalCompositeOperation, this.globalAlpha];
      this.globalCompositeOperation = "destination-out"; this.globalAlpha = 1; this.#box([a, b, c, d], "#000"); this.globalCompositeOperation = op; this.globalAlpha = alpha;
    }
    fill(a = "nonzero", b) { if (typeof a === "object") return this.#with(a, () => this.fill(b)); const t = this.#trace; if (!t.v.length || point(t.v) || this.#nothing(this.fillStyle)) return; if (this.#busy) return this.#aside(spread(t.v), this.fillStyle, (c) => c.fill(a), t.oval && t.plain && ["plain", "turned"].includes(kind(this.#m)) ? { round: [...this.#at((t.oval[0] + t.oval[2]) / 2, (t.oval[1] + t.oval[3]) / 2), (t.oval[2] - t.oval[0]) / 2 * Math.hypot(this.#m[0], this.#m[1])] } : t.box && t.plain ? { square: t.box } : {}); check("fill", { rule: a, reach: far(t.v) }); if (t.huge && !t.plain) refuse("fill", "a huge circle with anything else in its path"); if (empty(t.v)) refuse("fill", "a shape without any area"); if (t.box) this.#box(t.box, this.fillStyle); else this.#path(t, a, this.fillStyle); }
    clip(rule = "nonzero", more) {
      if (typeof rule === "object") return this.#with(rule, () => this.clip(more));
      check("clip", { rule, reach: far(this.#trace.v) }); if (this.#trace.huge && !this.#trace.plain) refuse("clip", "a huge circle with anything else in its path");
      { const { frame, box, plain, sides } = this.#trace; if (plain && frame && !box && Math.min(sides.width, sides.height) < 2) refuse("clip", "a turned rectangle thinner than two pixels"); }
      const { box, masks: own } = this.#clip, t = this.#trace, b = t.box ?? (t.v.length ? null : [0, 0, 0, 0]);
      if (b) { this.#clip = { box: [Math.max(box[0], b[0]), Math.max(box[1], b[1]), Math.min(box[2], b[2]), Math.min(box[3], b[3])], masks: own }; return; }
      this.#clip = { box, masks: [...own, { rule, v: t.v, list: -1 }] };
    }
    #pen() { const m = this.#m, k = this.#dashes; return [this.lineWidth, Math.max(0, CAPS.indexOf(this.lineCap)), Math.max(0, JOINS.indexOf(this.lineJoin)), this.miterLimit, this.lineDashOffset, m[0], m[1], m[2], m[3], k.length, ...k]; }
    #width() { const m = this.#m, w = this.lineWidth, a = w * Math.hypot(m[0], m[1]), b = w * Math.hypot(m[2], m[3]); check("lineWidth", { pixels: Math.min(a, b) }); check("lineWidth", { pixels: Math.max(a, b) }); check("lineCap", { value: this.lineCap }); check("lineJoin", { value: this.lineJoin }); check("miterLimit", { value: this.miterLimit }); if (this.#dashes.length) check("setLineDash", { count: this.#dashes.length }); if (this.lineDashOffset) check("lineDashOffset", { value: this.lineDashOffset }); }
    // Lines that Skia works out instead of sampling them: round a rectangle or circle, or one straight one. True: it is done.
    #alone(t) {
      if (!t.plain || this.#dashes.length || t.oval && this.lineCap === "square") return false;
      const s = this.lineWidth / 2, m = this.#m, det = m[0] * m[3] - m[1] * m[2], round = this.lineJoin === "round" ? -1 : this.lineJoin === "bevel" || this.miterLimit < Math.SQRT2 ? 0 : 1;
      if (!det) return false;
      const thin = () => check("stroke", { "matrix round one rectangle, circle or line": kind(m), "width round one rectangle, circle or line": this.lineWidth * Math.min(Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3])) });
      if (t.oval) { thin(); const far = ((t.oval[2] - t.oval[0]) / 2 + s) * Math.sqrt(Math.abs(det)); check("stroke", { "radius of a circle's line": far }); this.#frame(t.oval, (t.oval[2] - t.oval[0]) / 2, s, round, 1, this.strokeStyle, "strokeStyle"); return true; }
      if (t.frame) { const [a, b, c, d] = t.frame, flat = +(a === c) + (b === d); if (flat === 2 || flat && round < 0) return false; thin(); if (!flat && Math.abs(Math.min(c - a, d - b) - 2 * s) < 1e-3) refuse("stroke", "a rectangle whose hole the line just closes"); if (flat && round >= 0) this.#frame([a - (a === c ? s : 0), b - (b === d ? s : 0), c + (a === c ? s : 0), d + (b === d ? s : 0), ...t.frame.slice(4)], 0, 0, 1, 1, this.strokeStyle, "strokeStyle"); else this.#frame(t.frame, 0, s, round, 1, this.strokeStyle, "strokeStyle"); return true; }
      if (t.turn) { if (this.lineCap === "square") return false; thin(); if (t.turn[2] < s * Math.sqrt(Math.abs(det)) + 1) refuse("stroke", "a line as wide as the arc it runs along"); this.#turn(t.turn, s * Math.sqrt(Math.abs(det)), this.lineCap === "round" ? 1 : 0, this.strokeStyle, "strokeStyle"); return true; }
      if (t.v.length !== 6) return false;
      const back = (x, y) => { x -= m[4]; y -= m[5]; return [(m[3] * x - m[2] * y) / det, (m[0] * y - m[1] * x) / det]; }, [ax, ay] = back(t.v[1], t.v[2]), [bx, by] = back(t.v[4], t.v[5]), long = Math.hypot(bx - ax, by - ay);
      if (!long) return false;
      thin();
      const u = (bx - ax) / long, v = (by - ay) / long, on = times(m, u, v, -v, u, ax, ay), cap = this.lineCap;
      if (cap === "round") this.#frame([0, 0, long, 0, ...on], 0, s, -1, 1, this.strokeStyle, "strokeStyle"); else { const more = cap === "square" ? s : 0; this.#frame([-more, -s, long + more, s, ...on], 0, 0, 1, 1, this.strokeStyle, "strokeStyle"); }
      return true;
    }
    #stroke(trace) { if (!trace.v.length || this.#nothing(this.strokeStyle)) return; this.#width(); if (this.#dashes.length && (trace.oval || trace.turn)) check("setLineDash", { "width round a circle": this.lineWidth * Math.sqrt(Math.abs(this.#m[0] * this.#m[3] - this.#m[1] * this.#m[2])) }); if (trace.dot && this.lineCap !== "butt") refuse("stroke", "a stretch without length, with round or square ends"); check("stroke", { reach: far(trace.v), matrix: kind(this.#m) }); if (trace.plain && trace.frame && trace.sides && (Math.max(trace.sides.width, trace.sides.height) < proven.strokeRect.height[0] || !trace.sides.width || !trace.sides.height)) refuse("stroke", "a rectangle smaller than strokeRect's"); if (this.#alone(trace)) return; if (this.lineCap !== "butt" && dots(trace.v)) refuse("stroke", "a stretch without length, with round or square ends"); if (trace.needle) refuse("stroke", "a line round an ellipse as flat as a needle"); if (turns(trace.v)) refuse("stroke", "a line that goes almost straight back"); if (curved(trace.v)) { const m = this.#m; check("stroke", { "width along a curve": this.lineWidth * Math.min(Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3])) }); } const pen = this.#pen(), i = this.#head(STROKE, pen.length + trace.v.length, this.strokeStyle, "strokeStyle"), d = this.#list.data; d.set(pen, i); d.set(trace.v, i + pen.length); }
    stroke(path) { if (path) return this.#with(path, () => this.stroke()); if (this.#busy && this.#trace.v.length) return this.#aside(this.#line_box(this.#trace.v), this.strokeStyle, (c) => c.stroke()); this.#stroke(this.#trace); }
    strokeRect(x, y, w, h) { if (this.#busy) return this.#aside(outward(this.#round_box(x, y, w, h), this.lineWidth * 2 * Math.max(...this.#m.slice(0, 4).map(Math.abs))), this.strokeStyle, (c) => c.strokeRect(x, y, w, h)); check("strokeRect", { ...px(this.#m, w, h), matrix: kind(this.#m) }); const t = new Trace(); t.rect(this.#m, x, y, w, h); this.#stroke(t); }
    setLineDash(list) { const l = [...list].map(Number); if (l.every((v) => v >= 0 && v < Infinity)) this.#dashes = l.length % 2 ? [...l, ...l] : l; }
    getLineDash() { return [...this.#dashes]; }
    createLinearGradient(...q) { return new CanvasGradient("createLinearGradient", 1, ...q.slice(0, 4).map(Number)); }
    createRadialGradient(...q) { if (q[2] < 0 || q[5] < 0) throw wrongly("IndexSizeError", "a radius below 0"); return new CanvasGradient("createRadialGradient", 2, ...q.slice(0, 6).map(Number)); }
    createConicGradient(...q) { return new CanvasGradient("createConicGradient", 3, ...q.slice(0, 3).map(Number)); }
    createPattern(from, how) { const repeats = REPEATS[how ?? ""]; if (!repeats) throw wrongly("SyntaxError", `${how} is no way to repeat`); check("createPattern", { repeats: how || "repeat" }); const c = frozen(from); return new CanvasPattern(c, c.wide, c.high, repeats); }

    // What a font and the settings of a text must be, whether it is drawn or measured.
    #text0(text) {
      const f = this.#font; if (f === UNSET && (this !== picture?.__context || this.#again)) refuse("font", "never set since the canvas was made or reset"); check("font", { family: f.family, weight: String(f.weight), slant: f.slant, size: Math.max(.01, f.size) }); if (f.slant === "italic") check("font", { "weight of italics": String(f.weight) });
      check("letterSpacing", { em: +(this.#wide(this.letterSpacing) / f.size).toFixed(6) });
      check("textAlign", { value: this.textAlign }); check("textBaseline", { value: this.textBaseline });
    }
    #wide(text) { return /em$/.test(text) ? parseFloat(text) * this.#font.size : length(text); }
    // What a text is set with, beside its font.
    #set(text) {
      const cut = (v) => Math.trunc(this.#wide(v) * 65536) / 65536, gap = cut(this.letterSpacing), loose = this.fontKerning === "none"; if (parseFloat(this.wordSpacing)) check("wordSpacing", {}); for (const k of ["fontKerning", "textRendering", "direction", "lang"]) if (this[k] !== PLAIN[k]) check(k, { value: this[k] });
      return shape(this.#font, text, gap, cut(this.wordSpacing), loose + 2 * (!loose && (this.fontKerning === "normal" || this.textRendering === "optimizeLegibility")) + 4 * (this.textRendering === "optimizeSpeed") + 8 * (this.direction === "rtl"));
    }
    measureText(text) {
      text = String(text); this.#text0(text); check("measureText", {}); const s = this.#set(text);
      return { width: s[0], fontBoundingBoxAscent: s[1], fontBoundingBoxDescent: s[2], actualBoundingBoxLeft: -s[3], actualBoundingBoxRight: s[4], actualBoundingBoxAscent: s[5], actualBoundingBoxDescent: s[6] };
    }
    // Narrower, if it would be wider than that.
    #squeezed(text, x, y, most, draw) { if (!(most > 0)) return; const wide = this.measureText(text).width; if (wide <= most) return draw(x, y); const own = this.#m; this.#m = times(own, most / wide, 0, 0, 1, x, y); draw(0, 0); this.#m = own; }
    fillText(text, x, y, most) { if (most !== undefined) return this.#squeezed(text, x, y, most, (x, y) => this.fillText(text, x, y)); this.#text("fillText", text, x, y, GLYPHS, [], this.fillStyle, "fillStyle"); }
    strokeText(text, x, y, most) { if (most !== undefined) return this.#squeezed(text, x, y, most, (x, y) => this.strokeText(text, x, y)); this.#width(); this.#text("strokeText", text, x, y, OUTLINED, this.#pen(), this.strokeStyle, "strokeStyle"); }
    #text(row, text, x, y, code, pen, style, from) {
      text = String(text).replace(/[\t\n\f\r]/g, " "); this.#text0(text);
      { const [a, b, c, d] = this.#m, u = a * a + b * b + c * c + d * d, det = a * d - b * c, size = this.#font.size * Math.sqrt((u + Math.sqrt(Math.max(0, u * u - 4 * det * det))) / 2); check(row, { size: Math.max(.01, size), matrix: kind(this.#m), reach: Math.max(...this.#at(x, y).map(Math.abs)), mixing: this.globalCompositeOperation }); }
      const s = this.#set(text), f = this.#font, n = s[8].length, wide = s[0];
      if (!n || this.#nothing(style)) return;
      const align = this.textAlign, line = this.textBaseline;
      const side = this.textAlign === "start" ? this.direction === "rtl" ? "right" : "left" : this.textAlign === "end" ? this.direction === "rtl" ? "left" : "right" : this.textAlign; if (side === "center") x -= wide / 2; else if (side === "right") x -= wide;
      y += { alphabetic: 0, top: s[7], hanging: .8 * s[1], middle: s[7] - f.size / 2, ideographic: -s[2], bottom: s[7] - f.size }[this.textBaseline];
      // Blink leaves out a text whose ink, and whose shadow, lies outside what can be seen.
      { const p = [[s[3], -s[5]], [s[4], -s[5]], [s[3], s[6]], [s[4], s[6]]].map(([u, v]) => this.#at(x + u, y + v)), b = this.#clip.box, xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); if (colour(this.shadowColor)[3]) { const x = this.shadowOffsetX, y = this.shadowOffsetY, r = this.shadowBlur; xs.push(Math.min(...xs) + x - r, Math.max(...xs) + x + r); ys.push(Math.min(...ys) + y - r, Math.max(...ys) + y + r); } if (Math.max(...xs) <= b[0] || Math.min(...xs) >= b[2] || Math.max(...ys) <= b[1] || Math.min(...ys) >= b[3]) return; }
      const glyphs = s[8]; if (this.#busy && this.filter === "none" && code === GLYPHS && typeof style === "string") { this.#shadowed(x, y, glyphs, style); return this.#unveiled(() => this.#letters(code, pen, style, from, x, y, glyphs)); }
      if (this.#busy) { const wide = pen.length ? this.lineWidth * 5 : 1; return this.#aside(this.#round_box(x + s[3] - wide, y - s[5] - wide, s[4] - s[3] + 2 * wide, s[5] + s[6] + 2 * wide), style, (c) => { c.textAlign = "start"; c.textBaseline = "alphabetic"; c[row](text, x, y); if (c === this) { c.textAlign = align; c.textBaseline = line; } }); }
      this.#letters(code, pen, style, from, x, y, glyphs);
    }
    // pieces: as shaped() has them. soft: the sigma they are blurred with, each by itself; -1: they are paths.
    #letters(code, pen, style, from, x, y, pieces, soft = 0) { for (const p of pieces) this.#piece(code, pen, style, from, x, y, p, soft); }
    #piece(code, pen, style, from, x, y, piece, soft) {
      const m = this.#m, n = piece.length - 2; let i = this.#head(code, pen.length + 10 + n, style, from); const d = this.#list.data; d.set(pen, i); i += pen.length;
      d[i++] = piece[0]; d[i++] = piece[1]; d[i++] = m[0]; d[i++] = m[1]; d[i++] = m[2]; d[i++] = m[3]; d[i++] = m[0] * x + m[2] * y + m[4]; d[i++] = m[1] * x + m[3] * y + m[5]; d[i++] = n / 3; d[i++] = soft;
      for (let k = 2; k < n + 2; k++) d[i++] = piece[k];
    }
    // The shadow of a text: Skia blurs every letter by itself, on the processor if with its blur it is at most 256 pixels wide and high, else as a path.
    #shadowed(x, y, glyphs, style) {
      check("shadowBlur", { value: this.shadowBlur });
      const f = this.#font, c = colour(this.shadowColor), sigma = this.shadowBlur / 2, own = this.#m, tint = [...c.slice(0, 3), c[3] * colour(style)[3]], small = [], large = [];
      for (const [face, size, ...g] of glyphs) for (let i = 0; i < g.length; i += 3) { const [a, b, w, h] = native.box(face, size, g[i]), box = this.#round_box(x + g[i + 1] + a, y + g[i + 2] + b, w, h); if (w && h) (sigma && Math.max(box[2] - box[0], box[3] - box[1]) + 2 * Math.ceil(3 * sigma) > 254 ? large : small).push([[face, size, g[i], g[i + 1], g[i + 2]], box]); }
      this.#unveiled(() => {
        this.#m = [...own.slice(0, 4), own[4] + this.shadowOffsetX, own[5] + this.shadowOffsetY];
        if (small.length) this.#letters(GLYPHS, [], `rgba(${tint.slice(0, 3).map((v) => Math.round(v * 255)).join()},${tint[3]})`, "fillStyle", x, y, small.map(([one]) => one), sigma);
        for (const [one, box] of large) this.#softly(box, sigma, tint, (l) => { l.#m = this.#m; l.#font = f; l.#letters(GLYPHS, [], "#fff", "fillStyle", x, y, [one], -1); });
        this.#m = own;
      });
    }
    // Without shadow and filter.
    #unveiled(draw) { const own = { filter: this.filter, shadowColor: this.shadowColor }; this.filter = "none"; this.shadowColor = PLAIN.shadowColor; try { draw(); } finally { Object.assign(this, own); } }
    // Draws on a layer, blurs it and puts it down in one colour. box: about where it lies before it is moved to its shadow's place.
    #softly(box, sigma, tint, draw) {
      const x = this.shadowOffsetX, y = this.shadowOffsetY, at = [box[0] + x, box[1] + y, box[2] + x, box[3] + y], seen = whole(this.#clip.box), area = whole(common(outward(at, 2), outward(seen, radius(sigma)))); if (bare(area)) return;
      const l = layer(area); draw(l); const soft = full(blurred(l, sigma, seen, whole(at))); if (soft) this.lay(soft, 0, 0, tint); if (soft && soft !== l) soft.taken = false; l.taken = false;
    }
    drawImage(from, ...a) {
      const source = from.__context; if (!(from instanceof Canvas)) missing("drawImage", "of anything but a canvas");
      if (!source) return;
      let [sx, sy, sw, sh, x, y, w, h] = a.length > 4 ? a : [0, 0, from.width, from.height, a[0], a[1], a[2] ?? from.width, a[3] ?? from.height];
      if (source === this) return this.drawImage(frozen(from).canvas, sx, sy, sw, sh, x, y, w, h);
      { const m = this.#m, [ox, oy] = this.#at(x, y), whole = (v) => Math.abs(v - Math.round(v)) < 1e-6, same = kind(m) === "plain" && Math.abs(m[0] - 1) < 1e-9 && w === sw && h === sh; check("drawImage", { size: same ? "as it is" : "scaled or turned", place: whole(ox) && whole(oy) && whole(sx) && whole(sy) ? "whole pixels" : "part pixels", width: Math.abs(sw), height: Math.abs(sh), mixing: this.globalCompositeOperation }); }
      // Turned the right way round, and no more of it than there is.
      const part = sx || sy || sw !== from.width || sh !== from.height; if (sw < 0) { sx += sw; sw = -sw; } if (sh < 0) { sy += sh; sh = -sh; } if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
      const l = Math.max(0, sx), u = Math.max(0, sy), r = Math.min(from.width, sx + sw), d = Math.min(from.height, sy + sh); if (!(r > l && d > u && w && h)) return;
      { const p = w / sw, q = h / sh; x += (l - sx) * p; y += (u - sy) * q; w = (r - l) * p; h = (d - u) * q; sx = l; sy = u; sw = r - l; sh = d - u; }
      if (this.#busy) return this.#aside(this.#round_box(x, y, w, h), null, (c) => c.drawImage(from, sx, sy, sw, sh, x, y, w, h));
      source.give(this);
      // The picture is the paint of a rectangle.
      const smooth = this.#smooth, paint = { numbers: (m) => picture_numbers(source, over(m, [w / sw, 0, 0, h / sh, x - sx * w / sw, y - sy * h / sh]), [0, 0, from.width, from.height], smooth) }, t = new Trace();
      t.rect(this.#m, x, y, w, h);
      // Square to the pixels, those whose middle it misses get nothing, unless it is thinner than one (ShouldDrawImageAntialiased in Blink).
      if (t.box) { const [a, b, c, d] = t.box, near = (v) => Math.floor(v + .5); this.#box(c - a < 1 || d - b < 1 ? t.box : part ? [near(a), near(b), near(c), near(d)] : [Math.max(a, near(a)), Math.max(b, near(b)), Math.min(c, near(c)), Math.min(d, near(d))], paint); } else this.#frame(t.frame, 0, 0, 1, 0, paint);
    }
    getImageData(x, y, w, h) {
      [x, y, w, h] = [x, y, w, h].map(Math.trunc); if (!w || !h) throw wrongly("IndexSizeError", "a size of 0"); if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
      check("getImageData", { width: w, height: h }); this.give(null); const out = new ImageData(w, h); native.read(this.id, x, y, w, h, out.data, 1); return out;
    }
    // Straight into the canvas, whatever its clip, mixing and matrix.
    putImageData(from, x, y, a = 0, b = 0, w = from.width, h = from.height) {
      [x, y, a, b, w, h] = [x, y, a, b, w, h].map(Math.trunc); if (w < 0) { a += w; w = -w; } if (h < 0) { b += h; h = -h; }
      const l = Math.max(a, 0, -x), t = Math.max(b, 0, -y), r = Math.min(a + w, from.width, this.canvas.width - x), d = Math.min(b + h, from.height, this.canvas.height - y);
      check("putImageData", {}); this.#before(); if (r <= l || d <= t) return; this.give(null); native.write(this.id, x + l, y + t, r - l, d - t, from.data, (t * from.width + l) * 4, from.width * 4, 1);
    }
    createImageData(w, h) { check("createImageData", {}); return typeof w === "object" ? new ImageData(w.width, w.height) : new ImageData(Math.abs(w), Math.abs(h)); }
    isPointInPath(path, x, y, rule = "nonzero") {
      if (typeof path !== "object") return this.#within(this.#trace.v, path, x, y); check("isPointInPath", {}); return this.#with(path, () => this.#within(this.#trace.v, x, y, rule));
    }
    // How often the path goes round the point.
    #within(v, x, y, rule = "nonzero") {
      check("isPointInPath", {}); let turns = 0, px = 0, py = 0, sx = 0, sy = 0; const side = (qx, qy) => { if (py <= y !== qy <= y) { const s = (qx - px) * (y - py) - (x - px) * (qy - py); if (qy > py ? s > 0 : s < 0) turns += qy > py ? 1 : -1; } px = qx; py = qy; };
      for (let i = 0; i < v.length;) {
        const c = v[i], p = v.slice(i + 1, i + 7); i += [3, 3, 5, 7, 1, 6][c];
        if (c === MOVE || c === CLOSE) side(sx, sy); if (c === MOVE) [px, py, sx, sy] = [p[0], p[1], p[0], p[1]]; if (c === LINE) side(p[0], p[1]);
        if (c === QUAD || c === CONIC || c === CUBIC) { const ox = px, oy = py; for (let k = 1; k <= 64; k++) { const t = k / 64, u = 1 - t; if (c === CUBIC) { const [A, B, C, D] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; side(A * ox + B * p[0] + C * p[2] + D * p[4], A * oy + B * p[1] + C * p[3] + D * p[5]); } else { const [A, B, C] = [u * u, 2 * u * t * (c === CONIC ? p[4] : 1), t * t], w = A + B + C; side((A * ox + B * p[0] + C * p[2]) / w, (A * oy + B * p[1] + C * p[3]) / w); } } }
      }
      side(sx, sy); return rule === "evenodd" ? turns % 2 !== 0 : turns !== 0;
    }
    isPointInStroke(path, x, y) {
      if (typeof path !== "object") [path, x, y] = [null, path, x]; check("isPointInStroke", {}); if (path) return this.#with(path, () => this.isPointInStroke(x, y));
      return native.hit(Float32Array.from([...this.#pen(), ...this.#trace.v]), x, y);
    }
  }
  // A picture as it is now, whatever becomes of its canvas.
  const frozen = (from) => { const own = from.__context; if (!(from instanceof Canvas)) missing("createPattern", "of anything but a canvas"); const c = new Canvas(); c.width = from.width; c.height = from.height; const to = c.getContext("2d"); if (own) { to.drawImage(from, 0, 0); to.give(null); } return Object.assign(to, { wide: from.width }); };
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
  class Path2D {
    constructor(from) { check("Path2D", {}); this.steps = from === undefined ? [] : from instanceof Path2D ? [...from.steps] : written(String(from)); }
    addPath(path, m) { const n = m ? DOMMatrix.from(m) : null; this.steps.push(["__within", [...path.steps], n ? [n.a, n.b, n.c, n.d, n.e, n.f] : [1, 0, 0, 1, 0, 0]]); }
  }
  for (const name of ["moveTo", "lineTo", "quadraticCurveTo", "bezierCurveTo", "closePath", "rect", "arc", "ellipse", "arcTo", "roundRect"]) Path2D.prototype[name] = function (...a) { this.steps.push([name, ...a]); };
  window.Path2D = Path2D;
  // The path language of SVG, as steps. What follows a mistake is left out.
  const paths = new Map();
  function written(text) {
    let steps = paths.get(text); if (steps) return [...steps]; steps = [];
    const NUMBER = /[\s,]*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/y, FLAG = /[\s,]*([01])/y, WORD = /[\s,]*([a-zA-Z])/y; let i = 0, x = 0, y = 0, sx = 0, sy = 0, cx, cy, last = "";
    const take = (r) => { r.lastIndex = i; const m = r.exec(text); if (m) i = r.lastIndex; return m?.[1]; }, HOW = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
    for (let word = take(WORD); word;) {
      const up = word.toUpperCase(), n = HOW[up], to = word !== up; if (n === undefined || !steps.length && up !== "M") break;
      const p = []; for (let k = 0; k < n; k++) { const v = take(up === "A" && (k === 3 || k === 4) ? FLAG : NUMBER); if (v === undefined) break; p.push(+v); } if (p.length < n) break;
      if (to && up !== "H" && up !== "V" && up !== "A") for (let k = 0; k < n; k += 2) { p[k] += x; p[k + 1] += y; } if (to && up === "H") p[0] += x; if (to && up === "V") p[0] += y; if (to && up === "A") { p[5] += x; p[6] += y; }
      if (up === "H") p.push(y); if (up === "V") p.unshift(x);
      if (up === "M") { steps.push(["moveTo", ...p]); [sx, sy] = p; } else if (up === "L" || up === "H" || up === "V") steps.push(["lineTo", ...p]); else if (up === "Z") { steps.push(["closePath"]); p.push(sx, sy); }
      else if (up === "C" || up === "S") { if (up === "S") p.unshift(...("CS".includes(last) && last ? [2 * x - cx, 2 * y - cy] : [x, y])); steps.push(["bezierCurveTo", ...p]); [cx, cy] = p.slice(2); }
      else if (up === "Q" || up === "T") { if (up === "T") p.unshift(...("QT".includes(last) && last ? [2 * x - cx, 2 * y - cy] : [x, y])); steps.push(["quadraticCurveTo", ...p]); [cx, cy] = p; }
      else steps.push(...round(x, y, ...p));
      [x, y] = p.slice(-2); last = up; const next = take(WORD); if (next || up === "Z") { word = next; continue; } if (/^[\s,]*$/.test(text.slice(i))) break; if (up === "M") word = to ? "l" : "L";
    }
    if (paths.size > 2000) paths.clear(); paths.set(text, steps); return [...steps];
  }
  // A part of an ellipse from one point to another, as SkPath::arcTo has it.
  function round(x, y, rx, ry, turn, large, sweep, u, v) {
    if (!rx || !ry) return [["lineTo", u, v]]; if (x === u && y === v) return []; rx = Math.abs(rx); ry = Math.abs(ry); const f = turn * Math.PI / 180, c = Math.cos(f), s = Math.sin(f), hx = (x - u) / 2, hy = (y - v) / 2, mx = c * hx + s * hy, my = c * hy - s * hx, over = (mx / rx) ** 2 + (my / ry) ** 2; if (over > 1) { rx *= Math.sqrt(over); ry *= Math.sqrt(over); }
    const unit = (x, y) => [(c * x + s * y) / rx, (c * y - s * x) / ry], [ax, ay] = unit(x, y), [bx, by] = unit(u, v), dx = bx - ax, dy = by - ay; let k = Math.sqrt(Math.max(1 / (dx * dx + dy * dy) - .25, 0)); if (!!sweep === !!large) k = -k;
    const ox = (ax + bx) / 2 - k * dy, oy = (ay + by) / 2 + k * dx, from = Math.atan2(ay - oy, ax - ox); let way = Math.atan2(by - oy, bx - ox) - from; if (way < 0 && sweep) way += 2 * Math.PI; else if (way > 0 && !sweep) way -= 2 * Math.PI;
    if (Math.abs(way) < Math.PI / 1e6) return [["lineTo", u, v]]; const n = Math.ceil(Math.abs(way / (2 * Math.PI / 3))), each = way / n, t = Math.tan(each / 2), w = Math.sqrt(.5 + Math.cos(each) * .5), back = (x, y) => [c * rx * x - s * ry * y, s * rx * x + c * ry * y], out = []; if (!Number.isFinite(t)) return [];
    for (let i = 1; i <= n; i++) { const a = from + i * each, ex = ox + Math.cos(a), ey = oy + Math.sin(a), end = i === n ? [u, v] : back(ex, ey); out.push(["__conic", ...back(ex + t * Math.sin(a), ey - t * Math.cos(a)), ...end, w]); } return out;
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
    shown.flush(); send(); return shown.id;
  };
  const same = (from) => from instanceof Canvas ? from.__context : null;
  Object.assign(window.__inside, { refuse, missing, check, frames: {
    canvas: () => canvases++, send, layer, run, blurred,
    picture(from) { const c = same(from); return c && { id: c.id, how: c.how, give: () => c.give(null), taken() {} }; },
    // Its colours as numbers, red, green, blue, alpha, rows from the top. multiplied: by their alpha.
    pixels(from, multiplied) { const plain = !multiplied; const c = same(from); if (!c) return null; const w = from.width, h = from.height, out = new Uint8Array(w * h * 4); c.give(null); native.read(c.id, 0, 0, w, h, out, plain ? 1 : 0); return { width: w, height: h, data: out, multiplied: !plain }; },
  } });
})();

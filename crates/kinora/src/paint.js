// What the page looks like: its boxes in the order of CSS 2's Appendix E, told to Skia as Blink tells it (box_painter_base.cc, box_border_painter.cc,
// text_painter.cc, paint_chunks_to_cc_layer.cc), with Blink's rounding to whole pixels.
(() => {
  const window = globalThis, inside = window.__inside, { missing, styled, beside, at, words, commas, HTML, SVG, value_of, read_colour, told_colour, split_css, Box, font_of, shape, frames, plain_canvas, put, frame, Way, colour } = inside;
  const solid = (t) => read_colour(t)?.c[3] === 1, near = (v) => Math.floor(v + .5), seen = (t) => (read_colour(t) ?? missing("CSS", `the colour ${t}`)).c[3] > 0;
  // The style as it is now: a box keeps the one it was laid out with.
  const now = (S) => { const n = S.$of; return n ? S.pseudo === "marker" ? inside.marker_of(n) : S.pseudo ? beside(n, S.pseudo) ?? S : n.$css?.S ?? S : S; };
  // A rectangle on whole pixels; what is not nothing is at least one pixel wide.
  const span = (v, w) => { const a = near(v), b = near(v + w) - a; return [a, b || Math.abs(w) <= 4 / 64 ? b : Math.sign(w)]; }, snap = ([x, y, w, h]) => { const [a, c] = span(x, w), [b, d] = span(y, h); return [a, b, c, d]; };
  const px = (v, of) => typeof v === "number" ? v : typeof v === "function" ? v(of) : 0;

  // ---- Transforms ----
  const ANGLE = (t) => { const v = value_of(t); return typeof v === "number" ? v : missing("transform", t); };
  // A list of transforms as one matrix. w, h: the size that shares are of.
  function matrix(text, S = null, w = 0, h = 0) {
    const m = new DOMMatrix(); if (!text || text === "none") return m; const len = (t, of) => { const v = value_of(t.trim(), S); return v === undefined ? missing("transform", t) : at(v, of); }, num = (t) => Math.fround(len(t, 1));   // numbers in single precision, as Blink keeps them; whether letters lie by a hair here or there hangs on it
    for (const one of split_css(text, /\s/).filter(Boolean)) {
      const [, name, inner] = /^([\w-]+)\(([^]*)\)$/.exec(one) ?? missing("transform", one), a = commas(inner), f = name.toLowerCase();
      switch (f) {
        case "translate": m.translateSelf(len(a[0], w), a[1] ? len(a[1], h) : 0); break; case "translatex": m.translateSelf(len(a[0], w), 0); break; case "translatey": m.translateSelf(0, len(a[0], h)); break; case "translatez": m.translateSelf(0, 0, len(a[0], 0)); break; case "translate3d": m.translateSelf(len(a[0], w), len(a[1], h), len(a[2], 0)); break;
        case "scale": m.scaleSelf(num(a[0]), num(a[1] ?? a[0])); break; case "scalex": m.scaleSelf(num(a[0]), 1); break; case "scaley": m.scaleSelf(1, num(a[0])); break; case "scalez": m.scaleSelf(1, 1, num(a[0])); break; case "scale3d": m.scaleSelf(num(a[0]), num(a[1]), num(a[2])); break;
        case "rotate": case "rotatez": m.rotateSelf(0, 0, ANGLE(a[0])); break; case "rotatex": m.rotateAxisAngleSelf(1, 0, 0, ANGLE(a[0])); break; case "rotatey": m.rotateAxisAngleSelf(0, 1, 0, ANGLE(a[0])); break; case "rotate3d": m.rotateAxisAngleSelf(num(a[0]), num(a[1]), num(a[2]), ANGLE(a[3])); break;
        case "skew": m.multiplySelf(new DOMMatrix([1, Math.tan(ANGLE(a[1] ?? "0") * Math.PI / 180), Math.tan(ANGLE(a[0]) * Math.PI / 180), 1, 0, 0])); break; case "skewx": m.skewXSelf(ANGLE(a[0])); break; case "skewy": m.skewYSelf(ANGLE(a[0])); break;
        case "matrix": case "matrix3d": if (a.some((t) => /\d(px|%|em|rem)$/i.test(t.trim())) || a.length !== (f === "matrix" ? 6 : 16)) missing("transform", one); m.multiplySelf(new DOMMatrix(a.map(num))); break;
        case "perspective": { if (a[0] === "none") break; const d = Math.max(1, len(a[0], 0)); m.multiplySelf(new DOMMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, -1 / d, 0, 0, 0, 1])); break; }
        default: missing("transform", name);
      }
    } return m;
  }
  inside.matrix = (text) => matrix(text).n;
  const spot = (text, w, h, S) => { const w3 = words(text), [x, y] = inside.place(w3.slice(0, 2).join(" ")); return [px(value_of(x, S), w), px(value_of(y, S), h), w3[2] ? px(value_of(w3[2], S), 0) : 0]; };
  // All that turns or moves an element, about its own middle or wherever it says, for a box of that size; null: nothing does.
  const volume = (n) => { let d = 0; for (const [i, j, k, l, s] of ALL_FOUR) d += s * n[i] * n[4 + j] * n[8 + k] * n[12 + l]; return d; }, ALL_FOUR = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) for (let l = 0; l < 4; l++) if (new Set([i, j, k, l]).size === 4) { const p = [i, j, k, l]; let s = 1; for (let x = 0; x < 4; x++) for (let y = x + 1; y < 4; y++) if (p[x] > p[y]) s = -s; ALL_FOUR.push([...p, s]); }
  function move_of(S, w, h) {
    if (S.transform === "none" && S.translate === "none" && S.rotate === "none" && S.scale === "none") return null;
    const [x, y, z] = spot(S.transformOrigin, w, h, S), m = new DOMMatrix().translateSelf(x, y, z);
    if (S.translate !== "none") { const [a, b = "0", c = "0"] = words(S.translate); m.translateSelf(px(value_of(a, S), w), px(value_of(b, S), h), px(value_of(c, S), 0)); }
    if (S.rotate !== "none") { const p = words(S.rotate), a = p.find((t) => /(deg|rad|turn)$/i.test(t)) ?? p.at(-1), axis = p.filter((t) => t !== a); if (!axis.length) m.rotateSelf(0, 0, ANGLE(a)); else m.rotateAxisAngleSelf(...(axis.length === 1 ? { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[axis[0]] : axis.map(Number)), ANGLE(a)); }
    if (S.scale !== "none") { const n = words(S.scale).map((t) => Math.fround(px(value_of(t, S), 1))); m.scaleSelf(n[0], n[1] ?? n[0], n[2] ?? 1); }
    return m.multiplySelf(matrix(S.transform, S, w, h)).translateSelf(-x, -y, -z);
  }
  inside.matrix_of = (n, S) => { const b = n.$box; return matrix(S.transform, S, b?.w ?? 0, b?.h ?? 0).n; };
  // What lies between two lists of transforms that are not built alike (css-transforms-1, 11 and 12).
  inside.mix_matrices = (a, b, p, S) => {
    const box = S?.$of?.$box, take = (t) => { const m = matrix(t, S, box?.w ?? 0, box?.h ?? 0); if (!m.is2D) missing("transform", "between two that turn in space"); let { a, b, c, d, e, f } = m, det = a * d - b * c, sx = Math.hypot(a, b), sy = Math.hypot(c, d); if (det < 0) if (a < d) sx = -sx; else sy = -sy; if (sx) { a /= sx; b /= sx; } if (sy) { c /= sy; d /= sy; } const turn = Math.atan2(b, a); if (turn) { const s = -b, k = a, [m11, m12, m21, m22] = [a, b, c, d]; a = k * m11 + s * m21; b = k * m12 + s * m22; c = k * m21 - s * m11; d = k * m22 - s * m12; } return { e, f, sx, sy, turn: turn * 180 / Math.PI, m: [a, b, c, d] }; }, x = take(a), y = take(b);
    if (x.sx < 0 && y.sy < 0 || x.sy < 0 && y.sx < 0) { x.sx = -x.sx; x.sy = -x.sy; x.turn += x.turn < 0 ? 180 : -180; } x.turn ||= 360; y.turn ||= 360; if (Math.abs(x.turn - y.turn) > 180) if (x.turn > y.turn) x.turn -= 360; else y.turn -= 360;
    const k = (u, v) => u + (v - u) * p; return `translate(${k(x.e, y.e)}px, ${k(x.f, y.f)}px) matrix(${x.m.map((v, i) => k(v, y.m[i])).join()}, 0, 0) rotate(${k(x.turn, y.turn)}deg) scale(${k(x.sx, y.sx)}, ${k(x.sy, y.sy)})`.replace(/^(translate\([^)]*\)) (matrix\([^)]*\)) (rotate\([^)]*\))/, "$1 $2 $3");
  };

  // ---- Where things are ----
  const place = (b) => b.spot ??= inside.place_in(b, null), above = (b) => b.home ?? b.up;
  // Boxes in space: their matrices up to the page's, for scripts that ask.
  const moves_of = (b) => { const [, , w, h] = inside.flat(b); return b.inner === "inline" ? null : move_of(now(b.S), w, h); };
  const sight = (b) => { const S = now(b.S); if (S.perspective === "none") return null; const [x, y] = spot(S.perspectiveOrigin, b.w, b.h, S), d = Math.max(1, px(S.perspective, 0)); return new DOMMatrix().translateSelf(x, y).multiplySelf(new DOMMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, -1 / d, 0, 0, 0, 1])).translateSelf(-x, -y); };
  inside.on_screen = (b, [x, y, w, h]) => {
    let p = [[x, y, 0, 1], [x + w, y, 0, 1], [x, y + h, 0, 1], [x + w, y + h, 0, 1]], moved = false;
    for (let k = b; k; k = k.out ? k.held : above(k)) { const S = now(k.S), m = moves_of(k), v = k !== b && sight(k); if (v) { const [X, Y] = place(k), all = new DOMMatrix().translateSelf(X, Y).multiplySelf(v).translateSelf(-X, -Y); p = p.map((q) => { const r = all.transformPoint({ x: q[0], y: q[1], z: q[2], w: q[3] }); return [r.x, r.y, r.z, r.w]; }); moved = true; } if (!m) continue; const [X, Y] = place(k), all = new DOMMatrix().translateSelf(X, Y).multiplySelf(m).translateSelf(-X, -Y), up = above(k); moved = true; p = p.map((q) => { const r = all.transformPoint({ x: q[0], y: q[1], z: q[2], w: q[3] }); return [r.x, r.y, up && now(up.S).transformStyle === "preserve-3d" || up && now(up.S).perspective !== "none" ? r.z : 0, r.w]; }); void S; }
    if (!moved) return [x, y, w, h]; const q = p.map(([a, b, , d]) => [Math.fround(a / d), Math.fround(b / d)]), xs = q.map((v) => v[0]), ys = q.map((v) => v[1]), l = Math.min(...xs), t = Math.min(...ys); return [l, t, Math.max(...xs) - l, Math.max(...ys) - t];
  };

  // ---- Shapes of boxes ----
  const CORNERS = ["borderTopLeftRadius", "borderTopRightRadius", "borderBottomRightRadius", "borderBottomLeftRadius"], EDGES = ["Top", "Right", "Bottom", "Left"];
  // The corners' radii, across and down, made smaller together if they do not fit. null: all of them are square.
  function corners(S, w, h, on = null) {
    const all = CORNERS.map((k, i) => { const v = on && !on(i) ? 0 : S[k]; if (typeof v !== "string") return [px(v, w), px(v, h)]; const [a, b = a] = words(v); return [px(value_of(a, S), w), px(value_of(b, S), h)]; }).map(([a, b]) => a > 0 && b > 0 ? [a, b] : [0, 0]); if (!all.some((r) => r[0])) return null;
    const [a, b, c, d] = all, k = Math.min(1, w / (a[0] + b[0]), w / (d[0] + c[0]), h / (a[1] + d[1]), h / (b[1] + c[1])); return k < 1 ? all.map((r) => [r[0] * k, r[1] * k]) : all;
  }
  // Corners of a box that is so much smaller inside: top, right, bottom, left.
  const inner = (r, [t, e, b, l]) => r && [[r[0][0] - l, r[0][1] - t], [r[1][0] - e, r[1][1] - t], [r[2][0] - e, r[2][1] - b], [r[3][0] - l, r[3][1] - b]].map(([a, b]) => a > 0 && b > 0 ? [a, b] : [0, 0]);
  const shrunk = ([x, y, w, h], [t, r, b, l]) => [x + l, y + t, Math.max(0, w - l - r), Math.max(0, h - t - b)];
  // ---- What is told to Skia: src/skia.rs reads these ----
  const deep_ = (m) => m.n[3] || m.n[7] || m.n[15] !== 1;
  const TARGET = 1, RESET = 2, SAVE = 3, RESTORE = 4, WAY = 6, CLIP = 7, RECT = 8, DRAW = 9, TEXT = 10, IMAGE = 11, LAYER = 14, SPACE = 15, CLIP_BOX = 16, BOX = 17, RING = 18, CAST = 21, FAINT = 24, MANY = 25;
  const OPS = ["normal", "destination-out", "destination-in", "source-in", "source-atop", "destination-over", "plus-lighter", "xor", "copy", "source-out", "destination-atop", "multiply", "screen", "overlay", "darken", "lighten", "color-dodge", "color-burn", "hard-light", "soft-light", "difference", "exclusion", "hue", "saturation", "color", "luminosity"];
  const four = (r) => r ? r.flat() : [0, 0, 0, 0, 0, 0, 0, 0], BLACK = [0, 0, 0, 1];
  // Draws on one canvas; a style is a colour or the numbers of a brush.
  // m: where it draws now. under: where what it draws on now, if that is a surface (straight), will go.
  // sheets: the layers begun and not ended, and how far what is on them reaches, in the numbers that held when they began. Skia makes them no larger,
  // and letters lie by them: a quarter pixel here or there is decided by where a layer begins.
  const NOWHERE = [Infinity, Infinity, -Infinity, -Infinity], EVERYWHERE = [-Infinity, -Infinity, Infinity, Infinity], both = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; let sheet_number = 0;
  const through = (m, b) => { if (b[0] > b[2]) return NOWHERE; if (deep_(m) || !b.every(Number.isFinite)) return EVERYWHERE; const { a, b: c, c: d, d: e, e: f, f: g } = m, X = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].map(([x, y]) => [a * x + d * y + f, c * x + e * y + g]), x = X.map((p) => p[0]), y = X.map((p) => p[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
  const grown = (b, n) => [b[0] - n, b[1] - n, b[2] + n, b[3] + n];
  // How far a thing reaches once it went through filters.
  const filtered = (b, f) => {
    for (let i = 1, n = f[0]; n--; i += 2 + f[i + 1]) {
      const v = f.slice(i + 2, i + 2 + f[i + 1]); if (b[0] > b[2] && f[i] !== 9) continue;
      if (f[i] === 1) b = grown(b, 3 * v[0] + 1); else if (f[i] === 2) b = both(b, grown([b[0] + v[0], b[1] + v[1], b[2] + v[0], b[3] + v[1]], 3 * v[2] + 1));
      else if (f[i] === 11) b = v[6] || v[7] ? EVERYWHERE : through(new DOMMatrix([v[0], v[3], v[1], v[4], v[2], v[5]]), b);
      else if (f[i] === 9) { let k = 1, room; for (let parts = v[0]; parts--;) { room = v.slice(k + 2, k + 6); k += 7 + v[k + 6]; k += 1 + v[k]; } b = room.every(Number.isFinite) ? room : EVERYWHERE; }
    } return b;
  };
  class Painter {
    constructor(canvas) { this.canvas = canvas; this.id = canvas.getContext("2d").id; this.m = new DOMMatrix(); this.under = this.m; this.kept = []; this.sheets = []; }
    begin() { frames.begin(this.id); this.many = 0; this.told = frame.n + 2; if (native.bent) put(MANY, this.id, 0); put(TARGET, this.id, this.canvas.width, this.canvas.height, RESET, SPACE, ...this.m.n); this.on = true; }
    // Chrome draws a page with several samples a pixel once six of its shapes are neither simple nor small (cc, CountSlowPaths and GetMSAASampleCountForRaster).
    #count(way, stroke) { if (this.many > 5 || !native.bent) return; let k = way.$bent; if (k === undefined || way.$long !== way.v.length) { const l = new frame.constructor(); way.write(l, 0); k = way.$bent = native.bent(l.data.subarray(0, l.n)); way.$long = way.v.length; } this.many += (stroke ? k > 0 : k > 1) + (stroke?.dashes?.length > 0); }
    end() { if (this.many > 5 && frame.data[this.told - 2] === MANY && frame.data[this.told - 1] === this.id) frame.data[this.told] = 1; }
    // Another canvas was drawn on in between.
    again() { this.#more(); frames.begin(this.id); put(TARGET, this.id, this.canvas.width, this.canvas.height); }
    // What is on a layer is more than one thing that is simply put down.
    #more() { const s = this.sheets.at(-1); if (s) s.lone = -1; }
    save() { this.#more(); put(SAVE); this.kept.push([this.m, this.under]); }
    restore() {
      put(RESTORE); const [m, under, sheet] = this.kept.pop(); this.m = m; this.under = under; if (!sheet) return; this.sheets.pop(); const { at, number, box, filters } = sheet;
      // One thing alone on a layer that is only clear is put down that much clearer, without the layer: where it lies on another, each of the four samples of a pixel counts by itself.
      if (sheet.lone > 0 && frame.data[at] === LAYER && frame.data[at + 1] === number) { frame.data[at + 1] = 0; frame.data[at] = FAINT; frame.data[sheet.lone] *= sheet.alpha; } else
      if (box.every(Number.isFinite) && frame.data[at] === LAYER && frame.data[at + 1] === number) frame.data.set([1, Math.floor(box[0]), Math.floor(box[1]), Math.ceil(box[2]), Math.ceil(box[3])], at + 1);
      else if (frame.data[at] === LAYER && frame.data[at + 1] === number) frame.data[at + 1] = 0;   // the mark is ours alone: what is drawn must read the same each time
      if (this.sheets.length) this.reach(filtered(box, filters));
    }
    // Something is drawn that reaches so far.
    reach(b) { const s = this.sheets.at(-1); if (!s || s.box === EVERYWHERE) return; if (s.m !== this.m) { s.m = this.m; s.rest = s.from.multiply(this.m); } const to = through(s.rest, b); s.box = to === EVERYWHERE ? to : both(s.box, to); }
    #how_far(b, { stroke = 0, shadow = null } = {}) { if (!this.sheets.length) return; const wide = typeof stroke === "object" ? stroke.width * (stroke.join ? 1 : Math.max(1, stroke.miter)) : stroke * 4; if (wide) b = grown(b, wide / 2 + 1); if (shadow) b = both(b, grown([b[0] + shadow.x, b[1] + shadow.y, b[2] + shadow.x, b[3] + shadow.y], 1.5 * shadow.blur + 1)); this.reach(b); }
    set(m) { this.#more(); this.m = m; put(SPACE, ...m.n); } turn(m) { this.set(this.m.multiply(m)); } translate(x, y) { if (x || y) this.turn(new DOMMatrix([1, 0, 0, 1, x, y])); }
    // How to put something down (skia.rs, pen). hard: without smoothed edges. stroke: a line's width, or all of { width, cap, join, miter, phase, dashes }; shadow: only that of it, { x, y, blur, colour }.
    #pen(style, { alpha = 1, op = "normal", stroke = 0, shadow = null, image = false, hard = false } = {}) {
      const s = this.sheets.at(-1); if (s) s.lone = s.lone || shadow || op !== "normal" ? -1 : frame.n + 1;
      put((image ? 2 : stroke ? 1 : 0) | (hard ? 8 : 0), alpha, OPS.indexOf(op)); if (shadow) put(2, shadow.blur / 2, shadow.x, shadow.y, ...colour(shadow.colour)); else put(0); put(0);
      if (typeof stroke === "object") put(stroke.width, stroke.cap, stroke.join, stroke.miter, stroke.phase, stroke.dashes.length, ...stroke.dashes); else if (stroke) put(stroke, 0, 0, 4, 0, 0); if (image) return; if (typeof style === "string") put(0, ...colour(style)); else frame.all(style);
    }
    fill([x, y, w, h], r, style, how) { this.#how_far([x, y, x + w, y + h], how); if (r && r.some((c) => c[0])) put(BOX, x, y, x + w, y + h, ...four(r)); else put(RECT, x, y, x + w, y + h); this.#pen(style, how); }
    ring([x, y, w, h], r, [X, Y, W, H], R, style, how) { this.#how_far([x, y, x + w, y + h], how); put(RING, x, y, x + w, y + h, ...four(r), X, Y, X + W, Y + H, ...four(R)); this.#pen(style, how); }
    // out: all but what is in it.
    clip([x, y, w, h], r = null, out = false) { this.#more(); put(CLIP_BOX, +out, x, y, x + w, y + h, ...four(r)); }
    clip_way(way, rule) { this.#count(way, 1); this.#more(); put(WAY); way.write(frame, rule === "evenodd" ? 1 : 0); put(CLIP); }
    draw(way, rule, style, how) { this.#count(way, how?.stroke); if (this.sheets.length) this.#how_far(way.box(), how); put(WAY); way.write(frame, rule === "evenodd" ? 1 : 0); put(DRAW); this.#pen(style, how); }
    poly(points, style) { const w = new Way(); points.forEach((p, i) => i ? w.lineTo(...p) : w.moveTo(...p)); w.closePath(); this.draw(w, "nonzero", style); }
    words(s, x, y, style, how) { const all = s[8]; if (!all.length) return; this.#more(); this.#how_far([x + Math.min(0, s[3]), y - Math.max(s[1], s[5]), x + Math.max(s[0], s[4]), y + Math.max(s[2], s[6])], how); put(TEXT); this.#pen(style, how); this.#more(); put(x, y, x + s[3], y - s[5], x + s[4], y + s[6], all.length); for (const [face, size, ...g] of all) { put(face, size, g.length / 3); frame.all(g); } }
    // from: { id, how, high }; smooth: 0 not at all, 1 low, 2 medium, 3 high.
    // A canvas through filters that see it before it has become pixels of the page.
    cast(from, [x, y, w, h], smooth, filters) { this.#more(); if (this.sheets.length) this.reach(filtered([x, y, x + w, y + h], filters)); put(CAST, from.id, from.how, from.high, smooth, 0, 0, from.width, from.height, x, y, x + w, y + h); frame.all(filters); }
    image(from, [a, b, c, d], [x, y, w, h], smooth, how) { if (from.drawing) return inside.draw_drawing(this, from.drawing, [from.width, from.height], [a, b, c, d], [x, y, w, h], how); this.#how_far([x, y, x + w, y + h], how); put(IMAGE, from.id, from.how | (from.smooth === 2 ? 16 : 0) | (from.frame ?? 0) << 7 | (how?.hard ? 32 : 0), from.high, smooth, a, b, a + c, b + d, x, y, x + w, y + h); this.#pen(null, { ...how, image: true }); }
    // All until the next restore goes down as one. filters: numbers as in skia.rs, how many of them first.
    layer({ alpha = 1, op = "normal", filters = [0] } = {}) {
      this.#more(); const sheet = { at: frame.n, alpha, lone: alpha < 1 && op === "normal" && !filters[0] ? 0 : -1, number: 2 + sheet_number++ % 1e6, box: OPS.indexOf(op) > 0 && OPS.indexOf(op) < 11 ? EVERYWHERE : NOWHERE, filters, from: this.m.inverse(), m: null }; put(LAYER, sheet.number, 0, 0, 0, 0, alpha, OPS.indexOf(op)); frame.all(filters); this.sheets.push(sheet); this.kept.push([this.m, this.under, sheet]);
    }
  }
  inside.Painter = Painter;

  // ---- Backgrounds, borders, shadows ----
  const widths = (S, begins = true, ends = true) => [S.borderTopWidth, ends ? S.borderRightWidth : 0, S.borderBottomWidth, begins ? S.borderLeftWidth : 0], pads = (S, w) => ["Top", "Right", "Bottom", "Left"].map((k) => px(S[`padding${k}`], w));
  // box: the border's, not on whole pixels yet. begins, ends: whether a piece of something in lines has its left and right end.
  const strip = (p, x, y) => { const all = p.box.pieces, w = all.map((q) => q.w), i = all.indexOf(p); return [x - w.slice(0, i).reduce((m, n) => m + n, 0), y, w.reduce((m, n) => m + n, 0), p.h]; };
  function dress(g, S, box, node, { begins = true, ends = true, tall = false, only = null, words_of = null, strip = null } = {}) {
    if (g.stencil) return; g.words_of = words_of && (() => { g.stencil = true; words_of(); g.stencil = false; });
    const whole = snap(box), b = node?.$box?.collapsed && !S.pseudo ? [0, 0, 0, 0] : tall ? [begins ? S.borderTopWidth : 0, S.borderRightWidth, ends ? S.borderBottomWidth : 0, S.borderLeftWidth] : widths(S, begins, ends); const r = corners(S, box[2], box[3], begins && ends ? null : (i) => ((tall ? i < 2 : i === 0 || i === 3) ? begins : ends)); if (!(whole[2] && whole[3])) return;
    const shadows = S.boxShadow === "none" ? [] : commas(S.boxShadow).map((t) => shadow_of(t, S)); for (const s of [...shadows].reverse()) if (!s.inset) outer_shadow(g, whole, r, s, S);
    // What a border or a cut would let shine through at a round edge (box_decoration_data.cc): the ground ends below the border, or all is put together first and cut once.
    const layers = S.backgroundImage === "none" ? 0 : commas(S.backgroundImage).length, ground_ = only !== "no ground" && (layers || seen(S.backgroundColor)), lined = b.some((v, i) => v && seen(S[`border${EDGES[i]}Color`]));
    const under = r && ground_ && lined && b.every((v, i) => v && covers(S, EDGES[i])), once = r && ground_ && !under && (lined || layers > 1 || layers && seen(S.backgroundColor)); if (once) { g.save(); g.clip(whole, r); g.layer(); }
    if (ground_) { const half = under && b.map((v) => v * (EDGES.some((k) => S[`border${k}Style`] === "double") ? 1 / 6 : .5)); ground(g, S, box, whole, r, b, strip && [strip, widths(S)], once ? [whole, null] : half && [shrunk(whole, half), inner(r, half)]); }
    for (const s of [...shadows].reverse()) if (s.inset) inner_shadow(g, shrunk(whole, b), inner(r, b), s);
    if (b.some(Boolean)) edge(g, S, whole, r, b, once); if (once) { g.restore(); g.restore(); }
  }
  const shadow_of = (t, S) => { const w = words(t), n = w.filter(inside.is_length).map((v) => px(value_of(v, S), 0)), c = w.find((v) => !inside.is_length(v) && !/^inset$/i.test(v)) ?? "currentcolor"; return { x: n[0] ?? 0, y: n[1] ?? 0, blur: Math.max(0, n[2] ?? 0), more: n[3] ?? 0, colour: /^currentcolor$/i.test(c) ? S.color : c, inset: w.some((v) => /^inset$/i.test(v)) }; };
  function outer_shadow(g, box, r, s) {
    if (!seen(s.colour) || !s.blur && !s.x && !s.y && !s.more) return; const [x, y, w, h] = box, m = s.more, to = [x - m, y - m, w + 2 * m, h + 2 * m]; if (!(to[2] > 0 && to[3] > 0)) return;
    // Corners grow with the box, less so the smaller they are.
    const grow = (v) => { if (!v) return 0; if (m <= 0 || v >= m) return Math.max(0, v + m); const k = v / m - 1; return v + m * (1 + k * k * k); }, R = r && r.map(([a, b]) => [grow(a), grow(b)]);
    g.save(); g.clip(box, r, 2); g.fill(to, R, "#000", { shadow: s }); g.restore();
  }
  function inner_shadow(g, box, r, s) {
    if (!seen(s.colour) || !(box[2] && box[3])) return; const [x, y, w, h] = box, m = s.more, hole = [x + m, y + m, w - 2 * m, h - 2 * m]; if (!(hole[2] > 0 && hole[3] > 0)) return g.fill(box, r, s.colour);
    const R = r && r.map(([a, b]) => [Math.max(0, a - m), Math.max(0, b - m)]), far = s.blur + Math.max(0, -m), l = Math.min(x, x - s.x) - far, t = Math.min(y, y - s.y) - far, right = Math.max(x + w, x + w - s.x) + far, low = Math.max(y + h, y + h - s.y) + far;
    g.save(); g.clip(box, r); g.ring([l, t, right - l, low - t], null, hole, R, "#000", { shadow: s }); g.restore();
  }
  // strip: all pieces of a broken line one after another, with its borders: a picture runs on from piece to piece.
  function ground(g, S, box, whole, r, b, strip, low) {
    const pictures = S.backgroundImage === "none" ? null : commas(S.backgroundImage), clips = commas(S.backgroundClip), last = clips.at(-1), colour = S.backgroundColor;
    const mixed = pictures && S.backgroundBlendMode !== "normal" && commas(S.backgroundBlendMode).some((m) => m !== "normal"); if (mixed) g.layer(); const M = commas(S.backgroundBlendMode);
    // What shows only through the letters: the ground on a sheet of its own, then the words cut it out.
    const through = (f) => { if (!g.words_of) return; g.layer(); f(); g.layer({ op: "destination-in" }); g.words_of(); g.restore(); g.restore(); };
    if (seen(colour)) { const [area, R] = low && last === "border-box" ? low : area_of(last === "text" ? "border-box" : last, S, whole, r, b, box); if (last === "text") through(() => g.fill(area, R, colour)); else g.fill(area, R, colour); }
    if (!pictures) return; const pick = (k) => { const l = commas(S[k]); return (i) => l[i % l.length]; }, X = pick("backgroundPositionX"), Y = pick("backgroundPositionY"), Z = pick("backgroundSize"), R = pick("backgroundRepeat"), O = pick("backgroundOrigin"), A = pick("backgroundAttachment");
    for (let i = pictures.length - 1; i >= 0; i--) { const p = pictures[i]; if (p === "none") continue; const fixed = A(i) === "fixed", clip = clips[i % clips.length], [area, round] = low && clip === "border-box" ? low : area_of(clip === "text" ? "border-box" : clip, S, whole, r, b, box); if (fixed && !g.m.isIdentity) missing("CSS", "background-attachment: fixed in what is turned"); const [home] = fixed ? [[0, 0, window.innerWidth, window.innerHeight]] : strip ? area_of(O(i), S, snap(strip[0]), null, strip[1], strip[0]) : area_of(O(i), S, whole, null, b, box), go = () => inside.tiles(g, p, { S, area, round, home, x: X(i), y: Y(i), size: Z(i), repeat: R(i), how: { op: M[i % M.length] }, last: i === pictures.length - 1, loose: strip || fixed ? area : edgeless(clip === "text" || clip === "border-box" && !b.every((v, i) => v && covers(S, EDGES[i])) ? "border-box" : clip === "border-box" ? "padding-box" : clip, S, b, box), free: strip || fixed ? home : edgeless(O(i), S, b, box) }); if (clip === "text") through(go); else go(); }
    if (mixed) g.restore();
  }
  const area_of = (which, S, whole, r, b, box) => { if (which === "border-box") return [whole, r]; let e = b; if (which === "content-box") { const p = pads(S, box[2]); e = b.map((v, i) => v + p[i]); } return [snap(shrunk(whole, e)), inner(r, e)]; };
  const covers = (S, k) => /^(solid|double|groove|ridge|inset|outset)$/.test(S[`border${k}Style`]) && read_colour(S[`border${k}Color`]).c[3] >= 1;
  const edgeless = (which, S, b, box) => { const p = which === "content-box" ? pads(S, box[2]) : [0, 0, 0, 0]; return shrunk(box, which === "border-box" ? p : b.map((v, i) => v + p[i])); };
  // One picture of a background, as often as it goes in.
  const tiles = new Map(); let kept_tiles = 1 << 20;
  // A picture drawn once, to be laid out again and again.
  inside.tile = (p, w, h, S, W = w, H = h, dx = w, dy = h) => {
    const key = [p, w, h, W, H, dx, dy, S.color, S.fontSize].join("/"); let t = tiles.get(key); if (t) return t; const c = plain_canvas(W, H), g = new Painter(c); g.begin(); g.turn(new DOMMatrix([W / dx, 0, 0, H / dy, 0, 0])); inside.draw_picture(g, p, [0, 0, w, h], S);
    if (tiles.size > 500) tiles.clear(); put(13, t = kept_tiles++, g.id, 0, H); tiles.set(key, t = { id: t, w: W, h: H }); return t;
  };
  inside.keep = (c) => { const id = (1 << 20) - 1; put(13, id, c.getContext("2d").id, 0, c.height); return id; };   // until the next one: it is drawn with at once
  inside.tiles = (g, p, { S, area, round, home, x, y, size, repeat, how, last, loose, free = home }) => {
    const [hx, hy, hw, hh] = home, own = inside.picture_size(p, S), [sw, sh = "auto"] = words(size); let w, h; if (!(area[2] > 0 && area[3] > 0 && hw > 0 && hh > 0)) return;
    if (/^(cover|contain)$/i.test(size)) { const k = own.r ? Math[size.toLowerCase() === "cover" ? "max" : "min"](hw / own.r, hh) : null; [w, h] = own.r ? [k * own.r, k] : [hw, hh]; const least = /contain/i.test(size) ? (v) => Math.max(1, near(v)) : (v) => Math.max(1, v); if (own.r) { if (Math.abs(w - hw) > 1 / 64) w = least(w); if (Math.abs(h - hh) > 1 / 64) h = least(h); } }
    else { w = sw === "auto" ? null : px(value_of(sw, S), hw); h = sh === "auto" ? null : px(value_of(sh, S), hh); if (w === null && h === null) { w = own.w; h = own.h; if (own.r && (w === null || h === null)) { if (w !== null) h = w / own.r; else if (h !== null) w = h * own.r; else { h = Math.min(hh, hw / own.r); w = h * own.r; } } w ??= hw; h ??= hh; } else if (w === null) w = own.r ? h * own.r : own.w ?? hw; else if (h === null) h = own.r ? w / own.r : own.h ?? hh; }
    if ((w < 1 || h < 1) && w > 0 && h > 0 && own.w !== null) missing("CSS", "a picture behind a box, so small"); if (!(w > 0 && h > 0)) return; const [ra, rb = /^repeat-/.test(ra) ? null : ra] = words(repeat), [mx, my] = rb === null ? ra === "repeat-x" ? ["repeat", "no-repeat"] : ["no-repeat", "repeat"] : [ra, rb]; if (mx === "round") { const n = Math.max(1, near(hw / w)), was = w; w = hw / n; if (sh === "auto" && my !== "round" && own.r) h *= w / was; } if (my === "round") { const n = Math.max(1, near(hh / h)), was = h; h = hh / n; if (sw === "auto" && mx !== "round" && own.r) w *= h / was; }
    if (own.w === null) { const at = (v) => Math.max(1 / 64, Math.floor(v * 64) / 64); w = at(w); h = at(h); } let ox = hx + px(value_of(x, S), free[2] - w), oy = hy + px(value_of(y, S), free[3] - h), dx = w, dy = h; if (mx === "no-repeat") ox = near(ox); if (my === "no-repeat") oy = near(oy);
    if (mx === "space") { const n = Math.floor(hw / w + 1e-4); if (n > 1) { ox = hx; dx = w + (hw - n * w) / (n - 1); } } if (my === "space") { const n = Math.floor(hh / h + 1e-4); if (n > 1) { oy = hy; dy = h + (hh - n * h) / (n - 1); } } const across = /^(repeat|round)$/.test(mx) || mx === "space" && hw >= 2 * w, down = /^(repeat|round)$/.test(my) || my === "space" && hh >= 2 * h; g.save(); g.clip(area, round);
    let x0 = ox, y0 = oy, nx = 1, ny = 1; if (across) { x0 = ox - Math.ceil((ox - area[0]) / dx) * dx; nx = Math.ceil((area[0] + area[2] - x0) / dx); } if (down) { y0 = oy - Math.ceil((oy - area[1]) / dy) * dy; ny = Math.ceil((area[1] + area[3] - y0) / dy); }
    // What a page paints itself, more than once or under a cut that is not on whole pixels, is a picture as large as it is seen, laid out.
    const all = (V) => (!across || ox <= V[0] && ox + w >= V[0] + V[2]) && (!down || oy <= V[1] && oy + h >= V[1] + V[3]), once = last && all(area) || all(loose);
    if (own.w === null) {
      const l = across ? area[0] : near(ox), t = down ? area[1] : near(oy), [, , sw, sh] = snap([ox, oy, w, h]), to = [l, t, across ? area[2] : sw, down ? area[3] : sh];
      if (once) { g.clip(to); inside.draw_picture(g, p, [ox, oy, w, h], S, how); return g.restore(); } if (!across) dx = w; if (!down) dy = h;
      const m = g.m, deep = deep_(m), at = (k, v) => Math.ceil(Math.fround((deep ? 1 : k) * v)) || 1, one = inside.tile(p, w, h, S, at(Math.hypot(m.a, m.b), dx), at(Math.hypot(m.c, m.d), dy), dx, dy), full = across && down;
      g.again(); if (full) g.restore(); g.fill(to, full ? round : null, [4, one.id, 1, 1, 1, dx / one.w, 0, 0, dy / one.h, x0, y0], how); if (!full) g.restore(); return;
    }
    if (nx * ny > 4 && dx === w && dy === h) { const one = inside.tile(p, near(w) || 1, near(h) || 1, S); g.again(); g.fill([across ? area[0] : x0, down ? area[1] : y0, across ? area[2] : w, down ? area[3] : h], null, [4, one.id, 1, 1, 1, w / one.w, 0, 0, h / one.h, x0, y0], how); }
    else for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) inside.draw_picture(g, p, [x0 + i * dx, y0 + j * dy, w, h], S, how); g.restore();
  };
  const SOLID = /^(solid)$/;
  // cut: the outer edge is cut already, with all that is in it.
  const outside = ([x, y, w, h], inn, R) => { const way = round_way(inn, R); way.rect(x - 1, y - 1, w + 2, h + 2); return way; };
  function edge(g, S, whole, r, b, cut) {
    const c = EDGES.map((k) => S[`border${k}Color`]), style = EDGES.map((k, i) => b[i] ? S[`border${k}Style`] : "none"), live = [0, 1, 2, 3].filter((i) => b[i] && seen(c[i])); if (!live.length) return; const inn = shrunk(whole, b), odd = live.find((i) => !SOLID.test(style[i])), [x, y, w, h] = whole;
    if (odd !== undefined) return inside.odd_edge(g, S, whole, r, b, c, style, live);
    if (live.every((i) => c[i] === c[live[0]]) && (!r || b.every((v, i) => !v || live.includes(i)))) {
      const C = c[live[0]], on = (i) => live.includes(i) ? b[i] : 0; if (r) return cut ? g.draw(outside(whole, inn, inner(r, b)), "evenodd", C) : g.ring(whole, r, inn, inner(r, b), C); if (live.length === 4 && b.every((v) => v === b[0])) return g.fill([x + b[0] / 2, y + b[0] / 2, w - b[0], h - b[0]], null, C, { stroke: b[0] });
      const way = new Way(); if (on(0)) way.rect(x, y, w, b[0]); if (on(2)) way.rect(x, y + h - b[2], w, b[2]); if (on(1)) way.rect(x + w - b[1], y + on(0), b[1], h - on(0) - on(2)); if (on(3)) way.rect(x, y + on(0), b[3], h - on(0) - on(2)); return g.draw(way, "nonzero", C);
    }
    // Colours that meet in the corners.
    const o = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], n = [[inn[0], inn[1]], [inn[0] + inn[2], inn[1]], [inn[0] + inn[2], inn[1] + inn[3]], [inn[0], inn[1] + inn[3]]];
    for (const i of live) { const j = (i + 1) % 4; if (!r) { g.poly([o[i], o[j], n[j], n[i]], c[i]); continue; } const way = new Way(); [o[i], o[j], n[j], n[i]].forEach((p, k) => k ? way.lineTo(...p) : way.moveTo(...p)); way.closePath(); g.save(); g.clip_way(way); g.ring(whole, cut ? null : r, inn, inner(r, b), c[i]); g.restore(); }
  }
  // ---- Dashes, dots and double lines (styled_stroke_data.cc, box_border_painter.cc) ----
  // How a line so wide and long is parted. around: it comes back to where it began. null: it is one piece.
  function parted(style, wide, long, around = false) {
    const gap_of = (dash, gap) => { const n = Math.floor((around ? long : long + gap) / (dash + gap)), k = around ? n : n - 1, a = (long - n * dash) / k, b = (long - (n + 1) * dash) / (k + 1); return b <= 0 || Math.abs(a - gap) < Math.abs(b - gap) ? a : b; };
    if (style === "dotted" && wide > 3) return { cap: 1, dashes: long < 2 * wide ? [0, 2 * wide] : [0, gap_of(wide, wide) + wide - .01] };
    const dash = wide * (style === "dotted" ? 1 : wide >= 3 ? 2 : 3), gap = wide * (style === "dotted" ? 1 : wide >= 3 ? 1 : 2); if (style === "dotted") return { cap: 0, dashes: [dash, gap] };
    if (long <= 2 * dash) return null; if (long <= 2 * dash + gap) { const k = long / (2 * dash + gap); return { cap: 0, dashes: [dash * k, gap * k] }; } return { cap: 0, dashes: [dash, gap_of(dash, gap)] };
  }
  const pen_for = (style, wide, long, around, width = wide) => { const p = parted(style, wide, long, around); return { width, cap: p?.cap ?? 0, join: 0, miter: 4, phase: 0, dashes: p?.dashes ?? [] }; };
  // A line down the middle, across or not, from one end to the other.
  function stroke_line(g, x, y, x2, y2, wide, style, colour, words = false) {
    const real = words ? wide : near(wide); wide = near(wide); const long = near(x2 - x + y2 - y), across = y === y2; if (style === "dotted" && wide <= 3) {
      // Thin dots lie on whole pixels: one at each end, and as many between as fit, evenly but for the ends. Read off Chrome's own, whose dashes of so few pixels fall as its rounding has it.
      const w = wide, D = long - 2 * w, way = new Way(), dot = (k, n = w) => across ? way.rect(x + k, y - Math.floor(w / 2), n, w) : way.rect(x - Math.floor(w / 2), y + k, w, n); if (words) { for (let k = 0; k < long; k += 2 * w) dot(k, Math.min(w, long - k)); return g.draw(way, "nonzero", colour); } if (long < 13) missing("CSS", "a dotted border less than 13 pixels long"); dot(0); dot(long - w); const left = D % (2 * w);
      if (w === 1) for (let k = D % 2; k < D; k += 2) dot(1 + k); else if (w === 2) for (let i = 0, k = [1, 1, 2, 3][left]; i < Math.floor(D / 4); i++, k += 4) dot(w + k); else { if (!left && D > 0) { dot(w, 1); dot(w + D - 1, 1); } for (let i = 0, k = [4, 2, 2, 3, 4, 4][left]; i < Math.floor((D - 1) / 6); i++, k += 6) dot(w + k); }
      return g.draw(way, "nonzero", colour);
    } const pen = { ...pen_for(style, wide, long), width: real }, half = pen.cap ? wide / 2 : 0, off = wide % 2 ? .5 : 0, way = new Way(); if (across) { way.moveTo(x + half, y + off); way.lineTo(x2 - half, y + off); } else { way.moveTo(x + off, y + half); way.lineTo(x + off, y2 - half); } g.draw(way, "nonzero", colour, { stroke: pen });
  }
  const round_way = ([x, y, w, h], r) => { const way = new Way(); if (r) way.roundRect(x, y, w, h, r.map(([a, b]) => ({ x: a, y: b }))); else way.rect(x, y, w, h); return way; };
  inside.odd_edge = (g, S, whole, r, b, c, style, live) => {
    style = style.map((s, i) => s === "double" && b[i] < 3 ? "solid" : s); const [x, y, w, h] = whole, bad = live.find((i) => !/^(solid|dashed|dotted|double)$/.test(style[i])); if (bad !== undefined) missing("CSS", `border-style: ${style[bad]}`); const inn = shrunk(whole, b), same = live.length === 4 && live.every((i) => style[i] === style[0] && c[i] === c[0]);
    // The two lines of a double one, each a third of it.
    if (same && style[0] === "solid") return g.ring(whole, r, inn, inner(r, b), c[0]);
    if (same && style[0] === "double") { const part = (k) => { const m = b.map((v) => near(v * k / 3)); return [shrunk(whole, m), inner(r, m)]; }, [a, A] = part(1), [z, Z] = part(2); g.ring(whole, r, a, A, c[0]); g.ring(z, Z, inn, inner(r, b), c[0]); return; }
    if (r) { g.save(); g.clip(whole, r); if (inn[2] > 0 && inn[3] > 0) g.clip(inn, inner(r, b), true); }
    // With round corners the sides part along the same slants, but as far in as they go.
    const far = r ? Math.min(w / (b[1] + b[3]), h / (b[0] + b[2])) : 1, d = b.map((v) => v * far), o = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], n = [[x + d[3], y + d[0]], [x + w - d[1], y + d[0]], [x + w - d[1], y + h - d[2]], [x + d[3], y + h - d[2]]];
    for (const i of [0, 2, 3, 1].filter((i) => live.includes(i))) {
      const j = (i + 1) % 4, met = b[(i + 1) % 4] || b[(i + 3) % 4], t = b[i], s = style[i]; g.save(); if (met) { const way = new Way(); [o[i], o[j], n[j], n[i]].forEach((p, k) => k ? way.lineTo(...p) : way.moveTo(...p)); way.closePath(); g.clip_way(way); }
      if (r) {
        const m = b.map((v) => Math.floor(v / 2)), middle = round_way(shrunk(whole, m), inner(r, m)), long = Math.trunc(inside.measured(middle)[0]);
        if (s === "solid") g.fill(whole, r, c[i]); else if (s === "double") missing("CSS", "border-style: double on some sides of a round box"); else g.draw(middle, "nonzero", c[i], { stroke: pen_for(s, t, long, true, s === "dotted" && t > 3 ? t : Math.max(t, b[j], b[(i + 3) % 4]) * 2.2) });
      } else if (s === "solid") g.fill(i % 2 ? [i === 1 ? x + w - t : x, y, t, h] : [x, i ? y + h - t : y, w, t], null, c[i]);
      else if (s === "double") { const third = Math.floor((t + 1) / 3), at = i % 2 ? i === 1 ? x + w - t : x : i ? y + h - t : y; for (const p of [at, at + t - third]) g.fill(i % 2 ? [p, y, third, h] : [x, p, w, third], null, c[i]); }
      else { const half = Math.floor(t / 2); if (i % 2) { const X = (i === 1 ? x + w - t : x) + half; stroke_line(g, X, y, X, y + h, t, s, c[i]); } else { const Y = (i ? y + h - t : y) + half; stroke_line(g, x, Y, x + w, Y, t, s, c[i]); } }
      g.restore();
    }
    if (r) g.restore();
  };
  function outline(g, S, box) { if (S.outlineStyle === "none" || !S.outlineWidth || !seen(S.outlineColor)) return; if (S.outlineStyle === "auto") missing("CSS", "outline: auto"); if (S.outlineOffset < -Math.min(box[2], box[3]) / 2 || S.outlineOffset < 0 && !(box[2] > 1 && box[3] > 1)) missing("CSS", "an outline further in than the middle"); const line = S.outlineStyle === "auto" ? "solid" : S.outlineStyle; const w = S.outlineWidth, o = near(S.outlineOffset), [x, y, W, H] = snap(box), inn = [x - o, y - o, W + 2 * o, H + 2 * o], out = [inn[0] - w, inn[1] - w, inn[2] + 2 * w, inn[3] + 2 * w], r = corners(S, box[2], box[3]), R = r && r.map(([a, b]) => a ? [a + o, b + o] : [0, 0]); const O = R && R.map(([a, b]) => a ? [a + w, b + w] : [0, 0]); if (line === "solid") g.ring(out, O, inn, R, S.outlineColor); else inside.odd_edge(g, S, out, O, [w, w, w, w], Array(4).fill(S.outlineColor), Array(4).fill(line), [0, 1, 2, 3]); }

  // ---- Words ----
  // The top of what a word lies in, within its block: the line, or a box in it. That is put on whole pixels first, and the letters keep their way to it (PhysicalBoxRect).
  const home_of = (l, b) => { for (; b?.inner === "inline"; b = b.up) { const S = b.S; if (b.p.some(Boolean) || b.b.some(Boolean) || b.m.some(Boolean) || S.position !== "static" || S.backgroundImage !== "none" || S.boxShadow !== "none" || S.outlineStyle !== "none" || seen(S.backgroundColor)) { const p = l.pieces.find((q) => q.box === b); if (p) return p.y; } } return l.y; };
  const STENCIL = { webkitTextFillColor: "#000", webkitTextStrokeColor: "#000", textShadow: "none", paintOrder: "normal" };
  // x, y: where the first letter stands on the line.
  function letters(g, f, x, low, tall = false) {
    const y = tall ? low : near(low);   // a line of letters stands on whole pixels before anything turns it
    let S = now(f.S); if (S.visibility !== "visible") return; if (g.stencil) S = { ...STENCIL, webkitTextStrokeWidth: S.webkitTextStrokeWidth, textDecorationLine: "none" }; const F = font_of(f.S), s = f.stretch ? shape(F, f.text, F.gap, F.word + f.stretch, F.how) : inside.shaped(f.S, f.text), fill = S.webkitTextFillColor, w = S.webkitTextStrokeWidth;
    // Letters that stand are turned back around the middle of their line.
    const put = f.S.upright ? (style, how) => { g.save(); g.translate(x, low - inside.sunk(f.S)); g.turn(new DOMMatrix([0, -1, 1, 0, 0, 0])); g.words(s, 0, 0, style, how); g.restore(); } : (style, how) => g.words(s, x, y, style, how);
    const shadows = S.textShadow === "none" ? [] : commas(S.textShadow).map((t) => shadow_of(t, S)), lines = g.stencil ? [] : marks_of(f);
    shadows.reverse(); const cast = () => { for (const h of shadows) if (seen(h.colour)) put(solid(fill) ? fill : "#000", { shadow: h }); };   // the letters cast it whole, however clear they are; their outline casts none, and lies under it if it comes first
    for (const l of lines) if (!l.over_text) { underline(g, l, f, x, y, shadows, true); underline(g, l, f, x, y, []); }
    const line = () => { if (w > 0 && seen(S.webkitTextStrokeColor)) put(S.webkitTextStrokeColor, { stroke: w }); }, first = /^stroke/.test(S.paintOrder);
    if (first) line(); cast(); if (seen(fill)) put(fill); if (!first) line();
    for (const l of lines) if (l.over_text) { underline(g, l, f, x, y, shadows, true); underline(g, l, f, x, y, []); }
  }
  // The lines under, over and through a piece of text: those of every element around it that asks for them.
  function marks_of(f) {
    const out = [], own = now(f.S); for (let n = f.S.$of; n?.nodeType === 1; n = n.parentNode) { const S = styled(n); if (S.textDecorationLine !== "none") { if (S.fontSize !== own.fontSize || own.verticalAlign !== "baseline" && n !== f.S.$of || own.textShadow !== "none") missing("CSS", "a line under letters of several sizes, or with a shadow"); for (const k of words(S.textDecorationLine)) if (k !== "none") out.push({ kind: k, S, over_text: k === "line-through" }); } const d = S.display; if (/^inline-/.test(d) || S.position === "absolute" || S.position === "fixed") break; } return out.reverse();
  }
  // cast: only the shadows. They fall from the line as it is parted, onto the letters' own shadows.
  function underline(g, { kind, S }, f, x, y, shadows, cast = false) {
    if (cast && !shadows.some((h) => seen(h.colour))) return;
    const style = S.textDecorationStyle, F = font_of(S), up = F.at[0], t = S.textDecorationThickness, thick = typeof t === "number" ? Math.max(1, near(t)) : t === "from-font" ? Math.max(1, F.at[7]) : Math.max(1, S.fontSize / 10), o = S.textUnderlineOffset;
    const top = kind === "underline" ? typeof o === "number" ? near(o) : S.writingMode !== "horizontal-tb" && S.textOrientation !== "sideways" ? Math.floor(S.fontSize / 2 - (F.at[0] - F.at[1]) / 2) + 1 : Math.max(1, Math.ceil(thick / 2)) : kind === "overline" ? -up - Math.floor(thick) : -up + 2 * up / 3 - Math.floor(thick / 2), Y = near(y + top), H = style === "double" || typeof t !== "number" ? Math.max(1, Math.floor(thick)) : near(thick), ink = S.textDecorationColor === "currentcolor" ? S.color : S.textDecorationColor; if (!seen(ink)) return;
    // Where letters reach down through the line it is parted: through any of the two, both are.
    const wavy = style === "wavy", twin = style === "double" ? kind === "overline" ? -(thick + 1) : thick + 1 : 0, wave = wavy ? { long: 1 + 2 * near(2 * thick + .5), high: .5 + near(3 * thick + .5), y: near(y + top + (kind === "line-through" ? 0 : (kind === "overline" ? -1 : 1) * (thick + 1))) + .5 } : null, reach = wavy ? Math.ceil(wave.high * Math.sqrt(3) / 6 + thick / 2) : 0;
    const high = wavy ? wave.y - y - reach : top + Math.min(0, twin), tall = wavy ? 2 * reach : thick + Math.abs(twin), cuts = kind === "line-through" || f.S.upright || S.textDecorationSkipInk === "none" ? [] : inside.crossings(inside.shaped(f.S, f.text), high, high + tall), more = Math.min(thick, 13), parts = []; if (cast) { let at = x; for (let i = 0; i < cuts.length; i += 2) { parts.push([at, x + cuts[i] - more]); at = x + cuts[i + 1] + more; } parts.push([at, x + f.w]); } else if (cuts.length) { g.save(); for (let i = 0; i < cuts.length; i += 2) g.clip([x + cuts[i] - more, y + high - 1, cuts[i + 1] - cuts[i] + 2 * more, tall + 2], null, 2); }
    if (/^da|^do[^u]/.test(style)) { if (cast) missing("CSS", `text-decoration-style: ${style} with a shadow`); const at = Math.floor(y + top + Math.max(thick / 2, .5)); stroke_line(g, Math.floor(x), at, Math.floor(x + f.w), at, thick, style, ink, true); }
    else if (wavy) {
      if (cast) missing("CSS", "text-decoration-style: wavy with a shadow"); const { long, high, y: Y } = wave, way = new Way(); way.moveTo(x - long, Y);
      for (let k = x - long; k < x + f.w + long; k += long) way.bezierCurveTo(k + long / 2, Y + high, k + long / 2, Y - high, k + long, Y); g.save(); g.clip([x, Y - high - thick, f.w, 2 * (high + thick)]); g.draw(way, "nonzero", ink, { stroke: thick }); g.restore();
    }
    else for (const d of twin ? [0, twin] : [0]) { const Y = near(y + top + d); if (cast) { for (const h of shadows) if (seen(h.colour)) for (const [a, b] of parts) if (b > a) g.fill([a, Y, b - a, H], null, ink, { shadow: h }); } else g.fill([x, Y, f.w, H], null, ink); }
    if (cuts.length && !cast) g.restore();
  }
  // From where to where the letters of a text reach into a stripe under or over its line.
  const crossed = new Map(); inside.crossings = (s, a, b) => { let key = crossed.get(s); if (!key) { if (crossed.size > 2000) crossed.clear(); crossed.set(s, key = new Map()); } const k = `${a}/${b}`; let l = key.get(k); if (!l) { const list = [a, b, s[8].length]; for (const [face, size, ...g] of s[8]) list.push(face, size, g.length / 3, ...g); key.set(k, l = native.crossings(new Float32Array(list))); } return l; };

  // ---- The order of painting ----
  const effects = (S) => S.opacity < 1 || S.filter !== "none" || S.mixBlendMode !== "normal" || S.isolation === "isolate" || S.clipPath !== "none" || S.maskImage !== "none" || S.backdropFilter !== "none", turning = (S) => S.transform !== "none" || S.translate !== "none" || S.rotate !== "none" || S.scale !== "none" || S.perspective !== "none" || S.transformStyle === "preserve-3d";
  const item = (b) => b.up && /^(flex|grid)$/.test(b.up.inner) && !b.out;
  // Whether what is in it is one thing for all around it.
  const own_stack = (b, S) => !b.up || effects(S) || turning(S) && b.inner !== "inline" || S.position === "fixed" || S.zIndex !== "auto" && (S.position !== "static" || item(b)) || /\b(opacity|transform|filter|perspective)\b/.test(S.willChange) || /\b(strict|content|paint|layout)\b/.test(S.contain), apart = (b, S) => S.position !== "static" || own_stack(b, S);
  // What the body says of its overflow holds for the window instead, unless the root says something itself.
  const windows = (S) => { const b = document.body?.$box, r = document.documentElement.$box?.S; return !!b && b.S === S && (!r || r.overflowX === "visible" && r.overflowY === "visible"); };
  inside.is_group = (b) => own_stack(b, now(b.S));
  const level = (S) => S.zIndex === "auto" ? 0 : +S.zIndex || 0, clips = (S) => (S.overflowX !== "visible" || S.overflowY !== "visible") && !windows(S) || /\b(strict|content|paint)\b/.test(S.contain);
  const kids = (b) => b.inner === "flex" || b.inner === "grid" ? [...b.kids].sort((p, q) => (p.S?.order || 0) - (q.S?.order || 0)) : b.kids;
  function gathered(b) { const out = [], go = (p) => { for (const k of kids(p)) { if (!(k instanceof Box)) continue; const S = now(k.S); if (apart(k, S)) { const own = own_stack(k, S); out.push({ b: k, S, own, z: own && (S.position !== "static" || item(k)) ? level(S) : 0 }); if (own) continue; } go(k); } }; go(b); return out.map((k, i) => [k, i]).sort(([p, i], [q, j]) => p.z - q.z || i - j).map(([k]) => k); }
  const clip = (g, box, r) => g.clip(box, r);
  const padding_box = (b, S, [x, y]) => { const e = widths(S), box = shrunk(snap([x, y, b.w, b.h]), e), r = inner(corners(S, b.w, b.h), e); return [box, r]; };
  // The clips between a box and the one whose things are being painted, outermost first.
  function fences(b, root) { const all = []; for (let k = b.out ? b.held : above(b); k && k !== above(root); k = k.out ? k.held : above(k)) { const S = now(k.S); if (clips(S) && k.inner !== "inline" && k.up) all.unshift(k); if (k === root) break; } return all; }
  function fence(g, b, S, o) { const [X, Y] = place(b), [box, r] = padding_box(b, S, [X - o[0], Y - o[1]]); if (S.overflowX === "visible" || S.overflowY === "visible") { const [x, y, w, h] = box, far = 1e4; clip(g, S.overflowX === "visible" ? [x - far, y, w + 2 * far, h] : [x, y - far, w, h + 2 * far], null); } else clip(g, box, r); }
  // What goes on within the edge of a box, on a surface of its own if the box is turned and holds canvases.
  function within(g, b, S, o, draw) { g.save(); const own = aslant(g.m) && b.kids.some(canvas_in) && parts(b)[0] > 1 && straight(g); fence(g, b, S, o); draw(); if (own) { g.restore(); g.restore(); } g.restore(); }
  // The positioned ones, each cut by what it lies in; neighbours in the same turned box share its surface.
  function several(g, list, root, o) {
    const slant = aslant(g.m); for (let i = 0; i < list.length;) {
      const one = (k, f) => { g.save(); for (const p of f) fence(g, p, now(p.S), o); if (k.own) stack(g, k.b, k.S, o); else painted(g, k.b, k.S, o, false); g.restore(); }, f = fences(list[i].b, root), at = slant ? f.findIndex((p) => p.kids.some(canvas_in) && parts(p)[0] > 1) : -1; if (at < 0) { one(list[i++], f); continue; }
      g.save(); for (const p of f.slice(0, at)) fence(g, p, now(p.S), o); within(g, f[at], now(f[at].S), o, () => { for (; i < list.length; i++) { const h = fences(list[i].b, root); if (f.slice(0, at + 1).some((p, j) => h[j] !== p)) break; one(list[i], h.slice(at + 1)); } }); g.restore();
    }
  }
  // A box that is one thing by itself. o: what lies at the zero point of g, in the page's units.
  function stack(g, b, S, o) {
    const [X, Y] = place(b), at_ = [X - o[0], Y - o[1]], up = b.out ? b.held ?? above(b) : above(b); let home = o; if (b.up && S.backfaceVisibility === "hidden" && b.inner !== "inline" && behind(g, b, S, at_)) return; g.save();
    const m = b.inner === "inline" ? null : move_of(S, b.w, b.h); if (m && !m.is2D && S.transformStyle !== "preserve-3d" && !(Math.abs(volume(m.n)) > 1e-12)) { g.restore(); return; }
    if (m || turning(S)) {
      const view = up && b.inner !== "inline" ? sight(up) : null, [x, y] = [near(at_[0]), near(at_[1])];
      // What stands in the page of its parent is pressed flat there, unless both are in one space.
      if (view) { const [px, py] = place(up); g.translate(px - o[0], py - o[1]); g.turn(view); g.translate(o[0] - px, o[1] - py); }
      g.translate(x, y); if (m) g.turn(m); if (S.transformStyle !== "preserve-3d" || effects(S) || clips(S)) { const n = [...g.m.n]; n[8] = n[9] = n[11] = n[2] = n[6] = n[14] = 0; n[10] = 1; g.m = new DOMMatrix(n); }
      const p = g.m; if (Math.abs(p.a * p.d - p.b * p.c) < 1e-12) { g.restore(); return; } const moved = !m || m.is2D && Math.fround(m.a) === 1 && !m.b && !m.c && Math.fround(m.d) === 1; home = [X - (moved ? at_[0] - x : 0), Y - (moved ? at_[1] - y : 0)];
    }
    if (effects(S) || b.up && mixes(b)) grouped(g, b, S, home); else painted(g, b, S, home, true); g.restore();
  }
  // Whether its back is turned to us.
  function behind(g, b, S, [x, y]) { const m = move_of(S, b.w, b.h), up = b.out ? b.held ?? above(b) : above(b), view = up ? sight(up) : null; let t = g.m.translate(x, y); if (view) { const [px, py] = place(up), [X, Y] = place(b); t = g.m.translate(x - X + px, y - Y + py).multiply(view).translate(X - px, Y - py); } if (m) t = t.multiply(m); const n = new DOMMatrix(t).inverse; void n; const i = t.inverse(); return i.n[10] < 0; }
  // What makes a group of it: how clear it is, its filter, how it mixes, what it is cut out by.
  function grouped(g, b, S, o) {
    const [X, Y] = place(b), box = b.inner === "inline" ? (([x, y, w, h]) => [x - o[0], y - o[1], w, h])(inside.flat(b)) : [X - o[0], Y - o[1], b.w, b.h]; let deep = 0, inner_o = o;
    if (S.opacity <= 0) return;
    if (S.clipPath !== "none") { if (b.inner === "inline") missing("CSS", "clip-path of a part of a line"); if (aslant(g.m) && (deep_(g.m) || !/^(inset|xywh|rect)\((?![^]*\bround\b)/i.test(S.clipPath)) && b.kids.some(canvas_in) && straight(g)) deep += 2; g.save(); deep++; if (inside.clip_path(g, S, box, b) === false) { while (deep--) g.restore(); return; } }
    if (S.backdropFilter !== "none") inside.behind(g, b, S, box);
    const masked = S.maskImage !== "none", away = !masked && surface(g, b, S, box); if (away) deep += 2; else if (masked || S.opacity < 1 || S.mixBlendMode !== "normal" || S.filter === "none" && mixes(b)) { g.layer({ alpha: Math.min(1, S.opacity), op: S.mixBlendMode }); deep++; }
    if (S.filter !== "none" && !away) { const f = inside.css_filter(S.filter, S, b, box, g); if (f[0]) { const own = /url\(/i.test(S.filter), [hx, hy] = b.inner === "inline" ? place(b.home) : [X, Y], x = near(hx - o[0]), y = near(hy - o[1]); if (own) { g.save(); g.translate(x, y); deep++; inner_o = [o[0] + x, o[1] + y]; } const lone = one_texture(b, S, o, g); if (lone) { const [from, [c, d, w, h], fine] = lone; g.cast(from, own ? [c - x, d - y, w, h] : [c, d, w, h], fine, f); } else g.layer({ filters: f }); if (lone) { while (deep > (masked ? 1 : 0)) { g.restore(); deep--; } if (masked) { inside.mask(g, b, S, box); g.restore(); } return; } deep++; } }
    painted(g, b, S, inner_o, true); while (deep > (masked ? 1 : 0)) { g.restore(); deep--; } if (masked) { inside.mask(g, b, S, box); g.restore(); }
  }
  // A group with canvases in it that is turned: Chrome's compositor draws it straight first, as large as it will be seen, and puts that picture down turned. Not so one that is clear or mixed only and all in one piece.
  const canvas_in = (k) => k instanceof Box && now(k.S).display !== "none" && (k.inner === "replaced" ? k.node.localName === "canvas" : k.kids.some(canvas_in));
  const parts = (b) => { let n = 0, moved = false; for (const k of b.kids) if (canvas_in(k)) { const T = now(k.S), p = k.inner === "replaced" ? [1, false] : parts(k); n += p[0]; moved ||= p[1] || turning(T); } else n++; const S = now(b.S); return [n + (seen(S.backgroundColor) || S.backgroundImage !== "none" ? 1 : 0), moved]; };
  const aslant = (m) => !!deep_(m) || !!((m.b || m.c) && (m.a || m.d));
  function surface(g, b, S, box) {
    if (!aslant(g.under.multiply(g.m)) || /url\(/i.test(S.filter) || !b.kids.some(canvas_in)) return false;
    const f = S.filter === "none" ? [0] : inside.css_filter(S.filter, S, b, box, g), mixed = S.mixBlendMode !== "normal", [n, moved] = parts(b); if (!f[0] && !((S.opacity < 1 || mixed) && n > 1 || mixed && moved)) return false;
    return straight(g, { alpha: Math.min(1, S.opacity), op: S.mixBlendMode, filters: f });
  }
  // Goes on straight, and puts it down as the matrix says at the end: at two restores.
  function straight(g, { alpha = 1, op = "normal", filters = [0] } = {}) {
    const m = g.m, deep = deep_(m), x = deep ? 1 : Math.hypot(m.a, m.b), y = deep ? 1 : Math.hypot(m.c, m.d); if (!(x > 0 && y > 0)) return false; const flat = new DOMMatrix([x, 0, 0, y, 0, 0]), n = flat.inverse().multiply(m).n;
    g.save(); g.under = g.under.multiply(m).multiply(flat.inverse()); g.set(flat); g.layer({ alpha, op, filters: [filters[0] + 1, ...filters.slice(1), 11, 9, n[0], n[4], n[12], n[1], n[5], n[13], n[3], n[7], n[15]] }); return true;
  }
  // A canvas with nothing of its own around it is one texture to Chrome's compositor, which puts the filter on that and not on what is drawn of it.
  function one_texture(b, S, o, g) {
    if (b.inner !== "replaced" || b.node.localName !== "canvas" || S.visibility !== "visible" || g.stencil || CORNERS.some((k) => S[k] !== 0) || S.boxShadow !== "none" || S.outlineStyle !== "none" || seen(S.backgroundColor) || S.backgroundImage !== "none" || widths(S).some(Boolean) || pads(S, b.w).some(Boolean) || S.objectFit !== "fill") return null;
    const from = inside.source(b.node, g), [X, Y] = place(b); return from && b.w > 0 && b.h > 0 ? [from, snap([X - o[0], Y - o[1], b.w, b.h]), /^(pixelated|crisp-edges)$/.test(S.imageRendering) ? 0 : from.smooth ?? 1] : null;
  }
  // How far everything of a box may be drawn (visual overflow), counted from its corner; for one in lines, from the corner of the block that holds the lines.
  const joined_box = (p, q) => { if (!q) return p; if (!p) return q; const x = Math.min(p[0], q[0]), y = Math.min(p[1], q[1]); return [x, y, Math.max(p[0] + p[2], q[0] + q[2]) - x, Math.max(p[1] + p[3], q[1] + q[3]) - y]; };
  const floor64 = (v) => Math.floor(v * 64) / 64, ceil64 = (v) => Math.ceil(v * 64) / 64;
  function drawn_of(b, S) {
    let out = null; const add = (r) => { out = joined_box(out, r); };
    const frame = (S, [x, y, w, h]) => {
      let [l, t, r, d] = [0, 0, 0, 0]; if (S.boxShadow !== "none") for (const c of commas(S.boxShadow)) { const s = shadow_of(c, S); if (s.inset) continue; const far = Math.ceil(1.5 * s.blur) + s.more; l = Math.max(l, far - s.x); t = Math.max(t, far - s.y); r = Math.max(r, far + s.x); d = Math.max(d, far + s.y); }
      if (S.outlineStyle !== "none" && S.outlineWidth) { const far = Math.max(0, S.outlineWidth + S.outlineOffset); [l, t, r, d] = [l, t, r, d].map((v) => Math.max(v, far)); } add([x - l, y - t, w + l + r, h + t + d]);
    };
    const line = (all, within) => { for (const l of all) {
      for (const p of l.pieces) if (within(p.box)) frame(now(p.box.S), [p.x + (p.box.dx ?? 0), p.y + (p.box.dy ?? 0), p.w, p.h]);
      for (const f of l.frags) { const up = f.st.box ?? null; if (f.br || f.box || !f.text || !within(up)) continue; const F = font_of(f.S), T = now(f.S), s = inside.shaped(f.S, f.text), dx = up?.dx ?? 0, dy = up?.dy ?? 0; let [l1, t1, r1, d1] = [Math.min(0, floor64(s[3])), Math.min(-F.at[0], floor64(-s[5])), Math.max(f.w, ceil64(s[4])), Math.max(F.at[1], ceil64(s[6]))]; const w = T.webkitTextStrokeWidth / 2 || 0; l1 -= w; t1 -= w; r1 += w; d1 += w; add([f.x + dx + l1, f.y + dy + t1, r1 - l1, d1 - t1]); if (T.textShadow !== "none") for (const c of commas(T.textShadow)) { const h = shadow_of(c, T), far = Math.ceil(1.5 * h.blur); add([f.x + dx + l1 + h.x - far, f.y + dy + t1 + h.y - far, r1 - l1 + 2 * far, d1 - t1 + 2 * far]); } }
    } };
    if (b.inner === "inline") { line(b.home.lines ?? [], (e) => { for (let k = e; k && k !== b.home; k = k.up) { if (k === b) return true; if (apart(k, now(k.S))) return false; } return false; }); return out ?? [0, 0, 0, 0]; }
    frame(S, [0, 0, b.w, b.h]); if (clips(S) || /^(replaced|svg)$/.test(b.inner)) return out; const [X, Y] = place(b);
    if (b.words) line(b.lines ?? [], (e) => { for (let k = e; k && k !== b; k = k.up) if (apart(k, now(k.S))) return false; return true; });
    for (const k of b.kids) if (k instanceof Box && k.inner !== "inline") { const T = now(k.S); if (apart(k, T)) continue; const [x, y] = place(k), r = drawn_of(k, T); add([r[0] + x - X, r[1] + y - Y, r[2], r[3]]); } return out;
  }
  // The box that the filter of an element goes by: all that it draws, with everything in it that is painted by itself.
  function reach_of(b) {
    const S = now(b.S), from = b.inner === "inline" ? b.home : b; let out = drawn_of(b, S); if (b.inner !== "inline" && clips(S)) return out; const [X, Y] = place(from);
    for (const k of gathered(b)) { let r = reach_of(k.b); const [x, y] = place(k.b.inner === "inline" ? k.b.home : k.b), m = k.b.inner === "inline" ? null : move_of(k.S, k.b.w, k.b.h); if (m) { const c = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => m.transformPoint({ x: r[0] + i * r[2], y: r[1] + j * r[3] })), xs = c.map((p) => p.x / p.w), ys = c.map((p) => p.y / p.w), l = Math.min(...xs), t = Math.min(...ys); r = [l, t, Math.max(...xs) - l, Math.max(...ys) - t]; } out = joined_box(out, [r[0] + x - X, r[1] + y - Y, r[2], r[3]]); } return out;
  }
  inside.reach_of = reach_of;
  // Whether something in it mixes with what else is in it: such a box is a group.
  const mixes = (b) => { for (const k of b.kids) if (k instanceof Box) { const S = now(k.S); if (S.mixBlendMode !== "normal" || !(apart(k, S) && own_stack(k, S)) && mixes(k)) return true; } return false; };
  // Each step of a filter as skia.rs wants it (render_surface_filters.cc): how many, then its kind, how many numbers, and those.
  const lin = (k, o = 0) => [3, 20, k, 0, 0, 0, o, 0, k, 0, 0, o, 0, 0, k, 0, o, 0, 0, 0, 1, 0];
  inside.css_filter = (text, S, b, box, g) => {
    const out = [0]; for (const one of split_css(text, /\s/).filter(Boolean)) {
      const [, name, inner] = /^([\w-]+)\(([^]*)\)$/.exec(one) ?? missing("filter", one), t = inner.trim(), k = () => { if (!t) return 1; const v = t.endsWith("%") ? parseFloat(t) / 100 : value_of(t, S); return typeof v === "number" && v >= 0 ? v : missing("filter", one); };
      switch (name.toLowerCase()) {
        case "blur": { const v = t ? px(value_of(t, S), 0) : 0; if (!v) continue; out.push(1, 1, v); break; }
        case "drop-shadow": { const s = shadow_of(t, S); out.push(2, 7, Math.floor(s.x), Math.floor(s.y), s.blur, ...colour(s.colour)); break; }
        case "brightness": out.push(...lin(k())); break; case "contrast": { const v = k(); out.push(...lin(v, .5 - .5 * v)); break; } case "invert": { const v = Math.min(1, k()); out.push(...lin(1 - 2 * v, v)); break; }
        case "opacity": { const v = Math.min(1, k()); if (v === 1) continue; out.push(3, 20, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, v, 0); break; }
        case "grayscale": case "sepia": case "saturate": case "hue-rotate": { const f = inside.filter(one)?.numbers ?? missing("filter", one); out.push(...f.slice(1)); break; }
        case "url": { const f = inside.effect(t.replace(/^["']|["']$/g, ""), S, b, box, g); if (!f) continue; out.push(9, ...f.slice(1)); break; }
        default: missing("filter", name);
      } out[0]++;
    } return out;
  };
  // own: with what stands before and behind it; without, only what is its own.
  function painted(g, b, S, o, own) {
    const all = own ? gathered(b) : [], low = all.filter((k) => k.z < 0), high = all.filter((k) => k.z >= 0);
    if (b.inner === "inline") { several(g, low, b, o); runs(g, b, o); several(g, high, b, o); return; }
    if (b.up) backs(g, b, S, o); several(g, low, b, o); const inner = () => { below(g, b, o); fronts(g, b, o); rims(g, b, o); };
    if (b.up && !/^(replaced|svg)$/.test(b.inner) && clips(S)) within(g, b, S, o, inner); else inner();
    if (S.visibility === "visible" && b.up) { const [X, Y] = place(b); outline(g, S, [X - o[0], Y - o[1], b.w, b.h]); }
    several(g, high, b, o);
  }
  const backs = (g, b, S, o) => { if (b.node && S.visibility === "visible" && b.inner !== "svg" && !(b === root_ground && b.b.every((v) => !v) && S.boxShadow === "none")) { if (b === root_ground) S = new Proxy(S, { get: (o, k) => k === "backgroundColor" ? "transparent" : k === "backgroundImage" ? "none" : o[k] }); const [X, Y] = place(b); dress(g, S, [X - o[0], Y - o[1], b.w, b.h], b.node, { words_of: /text/.test(S.backgroundClip) ? () => { below(g, b, o); fronts(g, b, o); } : null }); } };
  const alone = (b) => b.outer === "inline" || item(b);
  // The grounds of all blocks in it, then their words and pictures.
  function below(g, b, o) { if (b.words) return; for (const k of kids(b)) { const S = now(k.S); if (apart(k, S) || alone(k)) continue; backs(g, k, S, o); if (/^(replaced|svg)$/.test(k.inner)) continue; g.save(); if (clips(S)) fence(g, k, S, o); below(g, k, o); g.restore(); } if (b.plan?.joined && b.inner === "table") joined(g, b, o); }
  // The outlines of the blocks in it, over all of their letters.
  function rims(g, b, o) { if (b.words || /^(replaced|svg)$/.test(b.inner)) return; for (const k of kids(b)) { const S = now(k.S); if (apart(k, S) || alone(k)) continue; if (S.visibility === "visible" && S.outlineStyle !== "none") { const [X, Y] = place(k); outline(g, S, [X - o[0], Y - o[1], k.w, k.h]); } g.save(); if (clips(S)) fence(g, k, S, o); rims(g, k, o); g.restore(); } }
  // The borders of a table whose cells share them: each line once, the widest last, so that it goes through where lines meet.
  function joined(g, b, o) {
    const all = new Map(), wide = new Map(), meet = (x, y, w, across) => { const k = `${across}/${x}/${y}`; wide.set(k, Math.max(wide.get(k) ?? 0, w)); };
    for (const { c, edge } of b.plan.list) {
      const [X, Y] = place(c), x = X - o[0], y = Y - o[1], ends = [[x, y, x + c.w, y], [x + c.w, y, x + c.w, y + c.h], [x, y + c.h, x + c.w, y + c.h], [x, y, x, y + c.h]];
      edge.forEach(([w, n, s], i) => { if (!w) return; const S = now(n.S), l = ends[i], across = i % 2; all.set(l.join(), { l, w, across, style: S[`border${s}Style`], colour: S[`border${s}Color`] }); meet(l[0], l[1], w, across); meet(l[2], l[3], w, across); });
    }
    for (const { l, w, across, style, colour } of [...all.values()].sort((p, q) => p.w - q.w)) {
      if (!seen(colour)) continue; if (!SOLID.test(style)) missing("CSS", `border-style: ${style} of a table's shared borders`); const half = (x, y) => wide.get(`${1 - across}/${x}/${y}`) ?? 0, a = half(l[0], l[1]) / 2, z = half(l[2], l[3]) / 2, k = w / 2;
      g.fill(snap(across ? [l[0] - k, l[1] - a, w, l[3] - l[1] + a + z] : [l[0] - a, l[1] - k, l[2] - l[0] + a + z, w]), null, colour);
    }
  }
  // The mark outside of a list's item, beside its first line (list_marker.cc).
  function mark(g, b, o) {
    const { S, sign, text } = b.mark, T = now(S), F = font_of(S), [X, Y] = place(b), x = X - o[0] + b.b[3] + b.p[3], base = Y - o[1] + (b.base ?? b.b[0] + b.p[0] + F.at[0]); if (T.visibility !== "visible" || now(b.S).visibility !== "visible") return;
    if (text !== undefined) { if (text) letters(g, { S, text, st: {}, w: 0 }, x - inside.wide(S, text), near(base)); return; } const a = F.at[0], big = Math.trunc(a * 2 / 3), w = Math.trunc((big + 1) / 2), box = snap([x - big - 7 - 1 + 1, base - a + Math.trunc(3 * (a - big) / 2), w, w]), c = T.color, r = [0, 1, 2, 3].map(() => [w / 2, w / 2]);
    if (sign === "square") g.fill(box, null, c); else if (sign === "disc") g.fill(box, r, c); else g.fill(box, r, c, { stroke: 1 });
  }
  function fronts(g, b, o) {
    if (b.mark) mark(g, b, o);
    if (b.inner === "replaced" || b.inner === "svg") return inside.replaced(g, b, now(b.S), o); if (b.words) return lines(g, b, b.lines ?? [], o, null);
    for (const k of kids(b)) { const S = now(k.S); if (apart(k, S)) continue; if (alone(k)) { g.save(); painted(g, k, S, o, false); g.restore(); continue; } if (clips(S) && !/^(replaced|svg)$/.test(k.inner)) within(g, k, S, o, () => fronts(g, k, o)); else fronts(g, k, o); }
  }
  // Pieces of an element in lines that is painted by itself.
  function runs(g, b, o) { const home = b.home; if (home?.lines) lines(g, home, home.lines, o, b); }
  // only: just what is in this element.
  function lines(g, b, all, o, only) {
    const [hx, hy] = place(b); const X = hx - o[0], Y = hy - o[1];
    const within = (e) => { for (let k = e; k && k !== b; k = k.up) { if (k === only) return true; if (apart(k, now(k.S))) return false; } return !only; };
    const shift = (e) => { let x = 0, y = 0; for (let k = e; k && k !== b && k.inner === "inline"; k = k.up) { x += k.dx ?? 0; y += k.dy ?? 0; } return [x, y]; };
    for (const l of all) {
      // The ground of an element comes after the words before it, so it can cover what of them hangs over (the order of the line's fragment items).
      const holds = (e, k) => { for (; k && k !== b; k = k.up) if (k === e) return true; return false; };
      const due = [...l.pieces].reverse().map((p) => { let i = l.frags.findIndex((f) => holds(p.box, f.box ?? f.st?.box)); if (i < 0) i = l.frags.findIndex((f) => f.x >= p.x); return [i < 0 ? l.frags.length : i, p]; });
      const ground = (p) => { if (!within(p.box)) return; const S = now(p.box.S); if (S.visibility !== "visible") return; const [dx, dy] = shift(p.box); if (S.boxShadow !== "none" && p.box.pieces.length > 1 && S.boxDecorationBreak !== "clone") missing("CSS", "a shadow of a box in several lines"); dress(g, S, [X + p.x + dx, Y + p.y + dy, p.w, p.h], p.box.node, { ...p, ...S.boxDecorationBreak === "clone" ? { begins: true, ends: true } : null, strip: S.backgroundImage !== "none" && S.boxDecorationBreak !== "clone" && p.box.pieces.length > 1 ? strip(p, X + p.x + dx, Y + p.y + dy) : null, words_of: /text/.test(S.backgroundClip) ? () => lines(g, b, all, o, p.box) : null }); };
      for (const [n, f] of l.frags.entries()) { for (const [i, p] of due) if (i === n) ground(p); const up = f.st.box ?? null; if (f.br || !within(f.box ?? up) || f.box && apart(f.box, now(f.box.S))) continue; if (f.box && !within(up)) continue; const [dx, dy] = shift(up); if (f.box) { g.save(); painted(g, f.box, now(f.box.S), o, false); g.restore(); } else if (b.turned) {
        const e = X + dx + (b.turned.back ? b.w : 2 * l.y + l.h); g.save(); g.turn(new DOMMatrix([0, 1, -1, 0, e, near(Y + dy)])); letters(g, f, f.x, f.y + inside.sunk(f.S), true); g.restore();
      } else { const from = home_of(l, up); letters(g, f, X + f.x + dx, near(Y + from + dy) + f.y - from); } } for (const [i, p] of due) if (i === l.frags.length) ground(p);
      for (const p of l.pieces) { if (!within(p.box)) continue; const S = now(p.box.S), [dx, dy] = shift(p.box); if (S.outlineStyle !== "none" && S.outlineWidth && p.box.pieces.length > 1) missing("CSS", "an outline around several lines"); if (S.visibility === "visible") outline(g, S, [X + p.x + dx, Y + p.y + dy, p.w, p.h]); }
    }
  }

  // ---- Pictures: canvases, images ----
  // Where a picture lies in its box, by object-fit and object-position.
  function fitted(S, [x, y, w, h], pw, ph) {
    const how = S.objectFit; if (how === "fill" || !(pw && ph)) return [x, y, w, h]; let k = Math.min(w / pw, h / ph); if (how === "cover") k = Math.max(w / pw, h / ph); else if (how === "none") k = 1; else if (how === "scale-down") k = Math.min(1, k);
    const W = pw * k, H = ph * k, [a, b] = spot(S.objectPosition, w - W, h - H, S); return [x + a, y + b, W, H];
  }
  // A canvas is put on the screen by itself (viz), a pixel whole or not at all: where it ends is moved to the pixels' edges and its picture stays where it is.
  // Without a graphics card Chrome smooths a canvas's edges like any other's; that isn't followed, films are drawn on cards.
  function whole_pixels(g, [a, b, c, d], [x, y, w, h]) {
    const m = g.m, turned = !m.a && !m.d; if (!m.is2D || !turned && (m.b || m.c)) return [[a, b, c, d], [x, y, w, h]];
    const side = (from, size, k, o) => { const p = (v) => (Math.ceil(v * k + o - .5 - 1e-4) - o) / k; return [p(from), p(from + size) - p(from)]; }, [X, W] = turned ? side(x, w, m.b, m.f) : side(x, w, m.a, m.e), [Y, H] = turned ? side(y, h, m.c, m.e) : side(y, h, m.d, m.f);
    return [[a + (X - x) * c / w, b + (Y - y) * d / h, W * c / w, H * d / h], [X, Y, W, H]];
  }
  const drawing_size = ({ drawing: { own: [w, h, r] } }, room) => w !== null && h !== null ? [w, h] : r ? room[2] / room[3] > r ? [room[3] * r, room[3]] : [room[2], room[2] / r] : [w ?? room[2], h ?? room[3]];
  inside.replaced = (g, b, S, o) => {
    if (S.visibility !== "visible" && b.inner !== "svg" || g.stencil) return; if (b.inner === "svg") return inside.draw_svg(g, b, S, o); const n = b.node, [X, Y] = place(b), p = pads(S, b.w), e = widths(S).map((v, i) => v + p[i]), room = shrunk([X - o[0], Y - o[1], b.w, b.h], e), from = inside.source(n, g); if (!from || !(room[2] > 0 && room[3] > 0)) return;
    const r = inner(corners(S, b.w, b.h), e), to = fitted(S, room, ...from.drawing ? drawing_size(from, room) : [from.width, from.height]), over = to[0] < room[0] || to[1] < room[1] || to[2] > room[2] || to[3] > room[3], cut = r || over && S.overflowX !== "visible"; if (cut) { g.save(); g.clip(snap(room), r); }
    if (from.drawing) { const at = snap(to); g.image({ ...from, width: to[2], height: to[3] }, [0, 0, to[2], to[3]], at, 1); if (cut) g.restore(); return; }
    const [part, at] = n.localName === "canvas" && !cut ? whole_pixels(g, [0, 0, from.width, from.height], snap(to)) : [[0, 0, from.width, from.height], snap(to)];
    if (S.imageRendering !== "auto" && from.how === 8 && (at[2] < from.width || at[3] < from.height)) missing("CSS", `image-rendering: ${S.imageRendering} of a picture made smaller`);
    g.image(from, part, at, /^(pixelated|crisp-edges)$/.test(S.imageRendering) ? 0 : from.smooth ?? 1, { hard: n.localName === "canvas" }); if (cut) g.restore();
  };

  // ---- The whole page ----
  let sheet = null, root_ground = null;
  // The canvas that already is the page's picture, if only one can be seen and it covers all of it as it is.
  function only_one(page) {
    let found = null; const W = window.innerWidth, H = window.innerHeight, white = (S) => S.backgroundImage === "none" && !(read_colour(S.backgroundColor).c[3] > 0 && read_colour(S.backgroundColor).c.some((v) => v < 1)), go = (b) => {
      const S = now(b.S); if (effects(S) || turning(S) || !b.up && !white(S)) return false; if (b.inner === "replaced") { if (S.visibility !== "visible") return true; if (found || b.node.localName !== "canvas") return false; const [x, y] = place(b), n = b.node; if (x || y || b.w !== W || b.h !== H || n.width !== W || n.height !== H || b.ex || b.ey || CORNERS.some((k) => S[k] !== 0) || S.boxShadow !== "none" || !white(S) || S.outlineStyle !== "none" || !n.__context || n.__context.near) return false; found = n; return true; }
      if (b.inner === "svg" || b.lines?.length) return false; if (b.up && (b.node === document.body ? !white(S) : seen(S.backgroundColor) || S.backgroundImage !== "none") || b.w && b.h && (b.ex + b.ey && widths(S).some(Boolean) || S.boxShadow !== "none" || S.outlineStyle !== "none")) return false; if (clips(S) && b.up && b.node !== document.body) return false; for (const k of b.kids) if (k instanceof Box ? !go(k) : true) return false; return true;
    }; return go(page) ? found : null;
  }
  // WebGL's canvases as they are now: getting one sends off all that waits for the one before, which must not happen half way through the page.
  function webgl_first(b) { const c = b.inner === "replaced" && b.node.__context; if (c && c.how & 1) c.give(null); for (const k of b.kids) if (k instanceof Box) webgl_first(k); }
  // Draws the page as it is now and gives the number of the canvas it is on.
  window.__picture = () => { inside.moment++;
    const page = inside.tree(), W = window.innerWidth, H = window.innerHeight; const one = page && only_one(page); if (one) return inside.shown(one);
    if (!sheet) sheet = new Painter(plain_canvas(W, H)); const g = sheet; if (page) webgl_first(page); g.m = new DOMMatrix(); g.kept = []; g.sheets = []; g.begin(); g.fill([0, 0, W, H], null, "#fff");
    if (page) { const S = now(page.S); if (S.opacity < 1 || S.filter !== "none" || S.mixBlendMode !== "normal" || S.maskImage !== "none" || S.clipPath !== "none") missing("CSS", "an effect on the whole page"); if (document.body && now(inside.styled(document.body)).zIndex < 0) missing("CSS", "a page behind itself"); const body = document.body?.$box, B = body && now(body.S), bare = (T) => !seen(T.backgroundColor) && T.backgroundImage === "none", T = bare(S) && B ? B : S; root_ground = T === B ? body : null; if (!(seen(T.backgroundColor) && colour(T.backgroundColor)[3] === 1) && T.backgroundImage === "none" && mixes(page)) missing("CSS", "mix-blend-mode on a page without a ground"); if (!bare(T)) { const [x, y] = T === B ? place(body) : [0, 0]; void x; void y; const b = widths(T); void b; if (seen(T.backgroundColor)) { g.fill([0, 0, W, H], null, T.backgroundColor); } if (T.backgroundImage !== "none") { const home = snap([page.x, page.y, page.w, page.h]), k = page.h ? home : [home[0], home[1], home[2], H], pick = (n, i) => { const l = commas(T[n]); return l[i % l.length]; }; commas(T.backgroundImage).map((p, i) => [p, i]).reverse().forEach(([p, i]) => { if (p !== "none") inside.tiles(g, p, { S: T, area: [0, 0, W, H], loose: [0, 0, W, H], round: null, home: pick("backgroundAttachment", i) === "fixed" ? [0, 0, W, H] : k, x: pick("backgroundPositionX", i), y: pick("backgroundPositionY", i), size: pick("backgroundSize", i), repeat: pick("backgroundRepeat", i) }); }); } } stack(g, page, S, [0, 0]); }
    g.end(); frames.send(); return g.id;
  };
  Object.assign(inside, { round_in: (S, b) => inner(corners(S, b.w, b.h), widths(S).map((v, i) => v + pads(S, b.w)[i])), dress, now_of: now, stack, painted, letters, lines, corners, snap, near, move_of, sight, spot, grouped, now, place_of: place, seen });
})();

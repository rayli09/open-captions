// Where everything lies: boxes for the elements, and CSS's ways of putting them down, after Blink's (LayoutNG). Lengths go to 64ths of a pixel, as there.
(() => {
  const window = globalThis, inside = window.__inside, { missing, styled, beside, at, words, commas, HTML, SVG, Style, value_of, NOTHING } = inside;
  const LU = (v) => Math.trunc(v * 64) / 64, UP = (v) => Math.ceil(v * 64 - 1e-7) / 64, sum = (l) => l.reduce((a, b) => a + b, 0), clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  // A length in pixels, or null for "auto" and for a share of something that is not known.
  const num = (v, of) => typeof v === "number" ? LU(v) : typeof v === "function" ? of === null ? v.share && !v.share[1] ? LU(v.share[0]) : null : LU(v(of)) : null;

  // ---- Letters ----
  const fonts = new WeakMap();
  // The font of a style and what of it counts for lines: [ascent, descent, gap, height of an x, of a capital, width of a 0, underline's place and thickness].
  function font_of(S) {
    let f = fonts.get(S); if (f?.turn === inside.fonts_turn()) return f; const caps = S.fontVariantCaps;
    const base = inside.font(`${S.fontStyle === "normal" ? "" : "italic "}${S.fontWeight} ${S.fontStretch}% ${plain(S.fontSize)}px ${S.fontFamily}`, caps, features(S)); f = { ...S.textRendering === "geometricprecision" || S.webkitFontSmoothing === "antialiased" ? inside.thinned(base, S.webkitFontSmoothing) : base, turn: inside.fonts_turn() }; f.at = native.metrics(f.face, f.size, S.textRendering === "geometricprecision"); f.how = S.fontKerning === "none" || S.textRendering === "optimizespeed" ? 3 : 2; if (S.fontVariantLigatures === "none" || S.textRendering === "optimizespeed") f.how |= 4; if (S.upright) f.how |= 32; if (S.leftward) f.how |= 8;
    f.gap = S.letterSpacing; f.word = S.wordSpacing; fonts.set(S, f); return f;
  }
  const plain = (v) => { const t = String(v); return t.includes("e") ? v.toFixed(12) : t; };
  const NUMERIC = { "tabular-nums": "tnum", "proportional-nums": "pnum", "lining-nums": "lnum", "oldstyle-nums": "onum", "diagonal-fractions": "frac", "stacked-fractions": "afrc", ordinal: "ordn", "slashed-zero": "zero" }, LIGATURES = { "common-ligatures": "liga=1", "no-common-ligatures": "liga=0", "discretionary-ligatures": "dlig=1", "historical-ligatures": "hlig=1", contextual: "calt=1", "no-contextual": "calt=0" };
  // What is asked of the font beside family, size and weight, as text: "tnum=1 wght:250".
  function features(S) {
    const out = []; if (S.fontVariantNumeric !== "normal") for (const w of words(S.fontVariantNumeric)) out.push(NUMERIC[w] ? `${NUMERIC[w]}=1` : missing("font-variant-numeric", w)); if (!/^(normal|none)$/.test(S.fontVariantLigatures)) for (const w of words(S.fontVariantLigatures)) out.push(LIGATURES[w] ?? missing("font-variant-ligatures", w));
    if (S.fontFeatureSettings !== "normal") for (const one of commas(S.fontFeatureSettings)) { const [tag, v = "1"] = words(one); out.push(`${tag.replace(/["']/g, "")}=${v === "on" ? 1 : v === "off" ? 0 : v}`); } if (S.fontVariationSettings !== "normal") for (const one of commas(S.fontVariationSettings)) { const [tag, v] = words(one); out.push(`${tag.replace(/["']/g, "")}:${v}`); }
    if (S.fontVariantEastAsian !== "normal") missing("font-variant-east-asian", S.fontVariantEastAsian); if (S.fontVariantPosition !== "normal") missing("font-variant-position", S.fontVariantPosition); if (S.magnified !== 1) out.push(`opsz~${S.fontSize / S.magnified}`);   // a font that is drawn otherwise for small print goes by the size without the zoom
    return out.sort().join(" ");
  }
  const shaped = (S, text) => { const f = font_of(S); return inside.shape(f, text, f.gap, f.word, f.how); };
  inside.wide = (S, t) => wide(S, t); inside.font_of = font_of; inside.shaped = shaped; inside.font_height = (S) => { const [a, d, g] = font_of(S).at; return a + d + g; };
  inside.font_unit = (S, u) => { const m = font_of(S.$up && S.fontSize === undefined ? S.$up : S).at; return u === "ex" ? m[3] : u === "cap" ? m[4] : u === "ic" ? S.fontSize : m[5]; };
  // In lines from top to bottom letters hang on their middle, unless all lie on their side.
  const rise = (S) => { const [a, d] = font_of(S).at; if (S.writingMode === "horizontal-tb" || S.textOrientation === "sideways") return [a, d]; const low = Math.floor((a + d) / 2); return [a + d - low, low]; };
  inside.sunk = (S) => font_of(S).at[0] - rise(S)[0];
  // The letters that stand upright there (Unicode's Vertical_Orientation), and a style for them.
  const UP_RIGHT = /[\u00a7\u00a9\u00ae\u00b1\u00bc-\u00be\u00d7\u00f7\u02ea\u02eb\u1100-\u11ff\u1401-\u167f\u18b0-\u18ff\u2016\u2020\u2021\u2030\u2031\u203b\u203c\u2042\u2047-\u2049\u2051\u2065\u20dd-\u20e0\u20e2-\u20e4\u2100\u2101\u2103-\u2109\u210f\u2113\u2114\u2116\u2117\u211e-\u2123\u2125\u2127\u2129\u212e\u2135-\u213f\u2145-\u214a\u214c\u214d\u214f-\u2189\u218c-\u218f\u221e\u2234\u2235\u2300-\u2307\u230c-\u231f\u2324-\u2328\u232b\u237d-\u239a\u23be-\u23cd\u23cf\u23d1-\u23db\u23e2-\u2422\u2424-\u24ff\u25a0-\u2767\u2776-\u2793\u2b12-\u2b2f\u2b50-\u2b59\u2b97\u2bb8-\u2bd1\u2bd3-\u2beb\u2bf0-\u2bff\u2e50\u2e51\u2e80-\ua4cf\ua960-\ua97f\uac00-\ud7ff\ue000-\ufaff\ufe10-\ufe1f\ufe30-\ufe48\ufe50-\ufe57\ufe5f-\ufe62\ufe67-\ufe6f\uff01-\uff0c\uff0e-\uff1b\uff1f-\uff60\uffe0-\uffe7\u{1f000}-\u{1faff}\u{20000}-\u{3ffff}]/u, standing = new WeakMap();
  const turned_left = new WeakMap(), leftward = (S) => { let U = turned_left.get(S); if (!U) { turned_left.set(S, U = Object.create(S)); U.leftward = true; } return U; }, rtl = (b) => b.S.direction === "rtl";
  const upright = (S) => { let U = standing.get(S); if (!U) { standing.set(S, U = Object.create(S)); U.upright = true; } return U; };
  const lead = (S) => { const [a, d] = rise(S), more = LU(S.line_height) - a - d, up = Math.floor(more / 2); return [a + up, d + more - up]; };

  // ---- Boxes ----
  class Box {
    // inner: how it lays out what is in it: flow, flex, grid, table, rows, row, cell, inline, replaced, svg. outer: block or inline.
    constructor(node, S, inner, outer) { this.node = node; this.S = S; this.inner = inner; this.outer = outer; this.up = null; this.kids = []; this.x = this.y = this.w = this.h = 0; this.lines = null; this.out = false; }
  }
  const DISPLAY = { block: ["flow", "block"], "flow-root": ["flow", "block"], inline: ["inline", "inline"], "inline-block": ["flow", "inline"], flex: ["flex", "block"], "inline-flex": ["flex", "inline"], grid: ["grid", "block"], "inline-grid": ["grid", "inline"], table: ["table", "block"], "inline-table": ["table", "inline"], "list-item": ["flow", "block"], "table-row-group": ["rows", "block"], "table-header-group": ["rows", "block"], "table-footer-group": ["rows", "block"], "table-row": ["row", "block"], "table-cell": ["cell", "block"], "table-caption": ["caption", "block"], "-webkit-box": ["box", "block"], "-webkit-flex": ["flex", "block"], "-webkit-inline-flex": ["flex", "inline"] };
  const REPLACED = /^(canvas|img|video)$/;
  // What an element's box is called there: every element has at most one here, and its pieces where it is parted into lines.
  function box_for(n, S, up, blockify) {
    if (S.display === "none" || S.display.startsWith("table-column")) return null; if (S.float !== "none") missing("CSS", "float"); let [inner, outer] = DISPLAY[S.display] ?? missing("CSS", `display: ${S.display}`);
    const out = S.position === "absolute" || S.position === "fixed"; if (n.nodeType === 1 && !S.pseudo) { if (n.namespaceURI === SVG) inner = "svg"; else if (REPLACED.test(n.localName)) inner = "replaced"; else if (/^(iframe|object|embed|input|textarea|select|audio|progress|meter)$/.test(n.localName)) missing("HTML", `<${n.localName}>`); }
    if (out || blockify) { outer = "block"; if (inner === "inline") inner = "flow"; } if (inner === "box" || inner === "caption") missing("CSS", `display: ${S.display}`); if (S.columnCount !== "auto" || S.columnWidth !== "auto") missing("CSS", "columns"); if (S.WebkitLineClamp === S.WebkitLineClamp && typeof S.webkitLineClamp === "number" && !Number.isNaN(S.webkitLineClamp)) missing("CSS", "line-clamp");
    const b = new Box(n, S, inner, outer); b.up = up; count(n, S); b.out = out; if (S.position !== "static") b.placed = true; if (!S.pseudo) n.$box = b; else (n.$pseudo ??= {})[S.pseudo] = b; const mark = S.display === "list-item" ? marked(b, n, S) : null; if (mark && S.direction === "rtl") missing("CSS", "a list from right to left"); if (mark && S.listStylePosition !== "inside") b.mark = mark;
    if (inner !== "replaced" && inner !== "svg") { const kids = S.pseudo ? pseudo_kids(b, n, S) : kids_of(n, S, b); if (mark && !b.mark) kids.unshift(mark.sign ? missing("CSS", `list-style: inside ${mark.sign}`) : { text: mark.text, S: mark.S, node: null }); fill(b, kids); } if (!S.pseudo) for (const l of counters.values()) while (l.at(-1)?.up === n) l.pop(); return b;
  }
  function* sources(n, S) { const a = beside(n, "before"); if (a) yield [n, a]; for (const k of n.$kids) { if (k.nodeType === 3) yield [k, S]; else if (k.nodeType === 1) { const T = styled(k); if (T.display === "contents") yield* sources(k, T); else yield [k, T]; } } const z = beside(n, "after"); if (z) yield [n, z]; }
  function kids_of(n, S, b) {
    const out = [], block = /^(flex|grid)$/.test(b.inner);
    for (const [k, T] of sources(n, S)) if (k.nodeType === 3) out.push({ text: k.$data, S: T, node: k }); else if (k.localName === "br" && !T.pseudo) out.push({ br: true, S: T, node: k }); else if (k.localName === "wbr") out.push({ text: "\u200b", S: T, node: k }); else { const c = box_for(k, T, b, block); if (c) out.push(c); } return out;
  }
  // ---- Counters (CSS Lists) ----
  // What each of them stands at, the innermost last. up: the element whose children it counts.
  const counters = new Map(), pairs = (t, d) => { const out = [], w = words(t); for (let i = 0; i < w.length; i++) { const back = /^reversed\((.*)\)$/i.exec(w[i]); out.push([back ? back[1] : w[i], /^[-+]?\d+$/.test(w[i + 1] ?? "") ? +w[++i] : d]); } return out; };
  function count(n, S) {
    const up = S.pseudo ? n : n.parentNode, li = !S.pseudo && n.localName === "li", list = !S.pseudo && /^(ol|ul|menu)$/.test(n.localName), here = (k, v) => { const l = counters.get(k) ?? counters.set(k, []).get(k); if (l.at(-1)?.up === up) l.pop(); l.push({ v, up }); }, at_ = (k) => counters.get(k)?.at(-1) ?? (here(k, 0), counters.get(k).at(-1)), said = (k) => S[k] === "none" ? [] : pairs(S[k], k === "counterIncrement" ? 1 : 0);
    if (list) { const back = n.localName === "ol" && n.hasAttribute("reversed"), from = parseInt(n.getAttribute("start")); here("list-item", Number.isNaN(from) || n.localName !== "ol" ? back ? n.$kids.filter((k) => k.localName === "li").length + 1 : 0 : from + (back ? 1 : -1)); counters.get("list-item").at(-1).step = back ? -1 : 1; }
    for (const [k, v] of said("counterReset")) here(k, v); const steps = said("counterIncrement"); if ((li || S.display === "list-item") && !steps.some(([k]) => k === "list-item")) { const c = at_("list-item"); c.v += c.step ?? 1; }
    for (const [k, v] of steps) at_(k).v += v; const own = li ? parseInt(n.getAttribute("value")) : NaN; if (!Number.isNaN(own)) at_("list-item").v = own; for (const [k, v] of said("counterSet")) at_(k).v = v;
  }
  const letters_of = (v, all) => { let t = ""; for (; v > 0; v = Math.floor((v - 1) / all.length)) t = all[(v - 1) % all.length] + t; return t; }, LATIN = [..."abcdefghijklmnopqrstuvwxyz"], GREEK = [..."\u03b1\u03b2\u03b3\u03b4\u03b5\u03b6\u03b7\u03b8\u03b9\u03ba\u03bb\u03bc\u03bd\u03be\u03bf\u03c0\u03c1\u03c3\u03c4\u03c5\u03c6\u03c7\u03c8\u03c9"];
  const roman = (v) => { let t = ""; for (const [n, s] of [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]]) for (; v >= n; v -= n) t += s; return t; };
  function numbered(v, how) {
    const k = how.toLowerCase(), plain = String(v); switch (k) {
      case "decimal": return plain; case "decimal-leading-zero": return v < 0 ? `-${String(-v).padStart(2, "0")}` : plain.padStart(2, "0"); case "disc": return "\u2022"; case "circle": return "\u25e6"; case "square": return "\u25aa"; case "none": return "";
      case "lower-alpha": case "lower-latin": return v > 0 ? letters_of(v, LATIN) : plain; case "upper-alpha": case "upper-latin": return v > 0 ? letters_of(v, LATIN).toUpperCase() : plain; case "lower-greek": return v > 0 ? letters_of(v, GREEK) : plain;
      case "lower-roman": return v > 0 && v < 4000 ? roman(v) : plain; case "upper-roman": return v > 0 && v < 4000 ? roman(v).toUpperCase() : plain; } return missing("CSS", `the counter style ${how}`);
  }
  // counter(name, style) and counters(name, "between", style).
  function counted(w) { const m = /^(counters?)\(([^]*)\)$/i.exec(w), a = commas(m[2]), all = m[1].length > 7, l = counters.get(a[0]) ?? [], how = a[all ? 2 : 1] ?? "decimal"; return all ? l.length ? l.map((c) => numbered(c.v, how)).join(inside.unescaped(a[1].slice(1, -1))) : numbered(0, how) : numbered(l.at(-1)?.v ?? 0, how); }
  // The mark of a list's item: a sign that is drawn, or words.
  function marked(b, n, S) {
    const M = inside.marker_of(n), said = M.content; if (said === "none") return null; if (S.listStyleImage !== "none" && said === "normal") missing("CSS", "list-style-image"); M.whiteSpaceCollapse = "preserve"; M.textWrapMode = "nowrap"; if (M.fontVariantNumeric === "normal") M.fontVariantNumeric = "tabular-nums"; M.textTransform = "none"; M.pseudo = "marker";
    if (said !== "normal") return { S: M, text: pseudo_kids(b, n, M).map((k) => k.text).join("") }; const how = S.listStyleType; if (how === "none") return null; if (/^["']/.test(how)) return { S: M, text: inside.unescaped(how.slice(1, -1)) }; if (/^(disc|circle|square)$/i.test(how)) return { S: M, sign: how.toLowerCase() }; return { S: M, text: `${numbered(counters.get("list-item").at(-1).v, how)}. ` };
  }
  // What `content` says: words, attributes, counters, pictures.
  let quoted = 0;
  function pseudo_kids(b, n, S) {
    const out = []; for (const w of words(S.content)) { const m = /^(["'])([^]*)\1$/.exec(w); if (m) out.push({ text: inside.unescaped(m[2]), S, node: null }); else if (/^attr\(/i.test(w)) out.push({ text: n.getAttribute(w.slice(5, -1).trim().split(/[\s,]/)[0]) ?? "", S, node: null }); else if (/^counters?\(/i.test(w)) out.push({ text: counted(w), S, node: null }); else if (/quote$/.test(w)) { const q = quotes(S); if (w === "close-quote") quoted--; if (!w.startsWith("no-")) out.push({ text: q[Math.min(Math.max(quoted, 0) * 2 + (w === "close-quote" ? 1 : 0), q.length - (w === "close-quote" ? 1 : 2))], S, node: null }); if (w === "open-quote") quoted++; } else missing("content", w); } return out.filter((k) => k.text !== "");
  }
  const quotes = (S) => S.quotes === "auto" ? ["\u201c", "\u201d", "\u2018", "\u2019"] : S.quotes === "none" ? [""] : words(S.quotes).map((q) => inside.unescaped(q.slice(1, -1)));
  inside.unescaped = (t) => t.replace(/\\([0-9a-fA-F]{1,6})\s?|\\\n|\\([^])/g, (_, hex, c) => hex ? String.fromCodePoint(parseInt(hex, 16)) : c ?? "");
  const nameless = (b, inner = "flow") => { const c = new Box(null, new Style(b.S, null), inner, "block"); c.up = b; return c; }, blank = (k) => k.text !== undefined && /^[ \t\r\n]*$/.test(k.text) && !k.S.whiteSpaceCollapse.startsWith("preserve") && k.S.whiteSpaceCollapse !== "break-spaces";
  // Puts them in: rows of words between blocks get a box of their own.
  function fill(b, kids) {
    if (b.inner === "inline") { b.kids = kids; return; }
    if (/^(table|rows|row)$/.test(b.inner)) { const want = { table: /^(rows|row)$/, rows: /^row$/, row: /^cell$/ }[b.inner]; b.kids = []; let loose = null; for (const k of kids) { if (blank(k)) continue; if (k instanceof Box && (k.out || want.test(k.inner))) { if (b.inner === "table" && k.inner === "row") { if (!loose) b.kids.push(loose = nameless(b, "rows")); loose.kids.push(k); k.up = loose; } else b.kids.push(k); } else missing("CSS", "a table with something loose in it"); } return; }
    const own = /^(flex|grid)$/.test(b.inner), flow = kids.filter((k) => !(k instanceof Box && k.out)); if (kids.some((k) => /^(rows|row|cell)$/.test(k.inner))) missing("CSS", "a part of a table without its table");
    if (!own && !flow.some((k) => k instanceof Box && k.outer === "block")) { b.kids = kids; b.words = true; return; }
    let run = null; b.kids = []; const end = () => { if (run && !run.kids.every((k) => blank(k) || k instanceof Box && k.out)) b.kids.push(run); else if (run) for (const k of run.kids) if (k instanceof Box) { k.up = b; b.kids.push(k); } run = null; };
    for (const k of kids) { if (k instanceof Box && k.outer === "block" && !(k.out && run && !own)) { end(); b.kids.push(k); } else { if (!run) { run = nameless(b); run.words = true; } run.kids.push(k); if (k instanceof Box) k.up = run; } } end();
  }

  // ---- Sizes ----
  const SIDE = ["Top", "Right", "Bottom", "Left"], M = SIDE.map((s) => `margin${s}`), P = SIDE.map((s) => `padding${s}`), B = SIDE.map((s) => `border${s}Width`);
  // Margins (null: auto), borders and paddings, in the order top, right, bottom, left; shares are of the width around it.
  function edges(b, cw) { const S = b.S; b.m = M.map((k) => num(S[k], cw ?? 0)); b.b = B.map((k) => S[k]); b.p = P.map((k) => num(S[k], cw ?? 0) ?? 0); if (mirrors(b.up) && !b.out) b.m = [b.m[0], b.m[3], b.m[2], b.m[1]]; if (b.inner === "table" && S.borderCollapse === "collapse") { table_plan(b); b.p = [0, 0, 0, 0]; } if (b.collapsed) b.b = b.collapsed; if (b.inner === "inline" && S.writingMode !== "horizontal-tb") for (const k of ["m", "b", "p"]) { const [t, r, d, l] = b[k]; b[k] = [r, d, l, t]; } b.ex = b.b[1] + b.b[3] + b.p[1] + b.p[3]; b.ey = b.b[0] + b.b[2] + b.p[0] + b.p[2]; }
  const KEY = /^(auto|none|min-content|max-content|fit-content|stretch|-webkit-fill-available|normal|content)$/;
  // A width or height that is written down, as that of the border's box, or null.
  const given = (b, v, of, across) => { const n = num(v, of); if (n === null) return null; return b.S.boxSizing === "border-box" ? Math.max(n, across ? b.ex : b.ey) : Math.max(0, n) + (across ? b.ex : b.ey); };
  function width_said(b, v, cw, room) { const n = given(b, v, cw, true); if (n !== null) return n; if (typeof v !== "string") return null; if (v === "min-content") return sizes(b).min; if (v === "max-content") return sizes(b).max; if (v === "fit-content") return fit(b, room); if (/^(stretch|-webkit-fill-available)$/.test(v)) return room; return null; }
  const within = (b, w, cw, room = cw) => { const S = b.S, hi = width_said(b, S.maxWidth, cw, room), lo = width_said(b, S.minWidth, cw, room); if (hi !== null) w = Math.min(w, hi); if (lo !== null) w = Math.max(w, lo); return Math.max(w, b.ex); };
  const high = (b, h, ch) => { const S = b.S, hi = given(b, S.maxHeight, ch, false), lo = given(b, S.minHeight, ch, false); if (hi !== null) h = Math.min(h, hi); if (lo !== null) h = Math.max(h, lo); return Math.max(h, b.ey); };
  const fit = (b, room) => { const s = sizes(b); return Math.min(s.max, Math.max(s.min, room)); };
  const ratio_of = (b) => { const t = b.S.aspectRatio; if (t === "auto") return null; const m = /([\d.]+)\s*(?:\/\s*([\d.]+))?/.exec(t); return m ? { r: +m[1] / +(m[2] ?? 1), auto: /auto/.test(t) } : null; };
  // A picture's own size.
  function natural(b) {
    const n = b.node, a = ratio_of(b); let w = null, h = null, r = null;
    if (n.localName === "canvas") { w = n.width; h = n.height; r = h ? w / h : null; } else if (n.$picture?.drawing) [w, h, r] = n.$picture.own; else if (n.localName === "img" || n.localName === "video") { w = n.naturalWidth ?? 0; h = n.naturalHeight ?? 0; r = h ? w / h : null; }
    else { const v = inside.view_box?.(n), px = (k) => { const t = n.getAttribute(k); if (!t || /%$/.test(t)) return null; const x = value_of(/^[\d.]+$/.test(t) ? `${t}px` : t, b.S); return typeof x === "number" ? x : null; }; w = px("width"); h = px("height"); r = w !== null && h ? w / h : v && v[3] ? v[2] / v[3] : null; }
    if (a && !(a.auto && r)) r = a.r; if (b.S.magnified !== 1 && /^(canvas|img|video)$/.test(n.localName)) { if (w !== null) w *= b.S.magnified; if (h !== null) h *= b.S.magnified; } return { w, h, r };
  }
  // CSS 2's 10.3.2, 10.6.2 and the table of 10.4.
  function picture_size(b, cw, ch, room = cw) {
    const S = b.S, { w: nw, h: nh, r } = natural(b), W = width_said(b, S.width, cw, cw), H = given(b, S.height, ch, false), ex = b.ex, ey = b.ey, hi = width_said(b, S.maxWidth, cw, cw), lo = width_said(b, S.minWidth, cw, cw), hih = given(b, S.maxHeight, ch, false), loh = given(b, S.minHeight, ch, false);
    const cx = (w) => Math.max(lo ?? 0, Math.min(hi ?? Infinity, w), ex), cy = (h) => Math.max(loh ?? 0, Math.min(hih ?? Infinity, h), ey);
    if (W !== null) { const w = cx(W); return [w, H !== null ? cy(H) : cy(r ? LU((w - ex) / r) + ey : (nh ?? 150) + ey)]; } if (H !== null) { const h = cy(H); return [cx(r ? LU((h - ey) * r) + ex : (nw ?? 300) + ex), h]; }
    let w = nw ?? (nh !== null && r ? nh * r : r && b.outer === "block" && !b.out ? room - ex - (b.m[1] ?? 0) - (b.m[3] ?? 0) : r && cw !== null && (b.node.namespaceURI === SVG || b.node.$picture?.drawing) ? room - ex - (b.m[1] ?? 0) - (b.m[3] ?? 0) : 300), h = nh ?? (r ? w / r : 150); w = LU(w) + ex; h = LU(h) + ey; if (!r) return [cx(w), cy(h)];
    const a = cx(w); if (a !== w) { const k = cy(LU((a - ex) / r) + ey); return [cx(k !== LU((a - ex) / r) + ey ? LU((k - ey) * r) + ex : a), k]; } const k = cy(h); return k !== h ? [cx(LU((k - ey) * r) + ex), k] : [w, h];
  }
  // How narrow and how wide it would like to be, border and all.
  let keep = 0;   // counts up when the boxes are made anew
  function sizes(b) {
    if (b.wish?.keep === keep) return b.wish; if (!b.b || b.b === undefined) edges(b, null); const S = b.S; let min, max, set = given(b, S.width, null, true);
    if (b.inner === "replaced" || b.inner === "svg") { const [w] = picture_size(b, null, null); min = typeof S.width === "function" || typeof S.maxWidth === "function" ? b.ex : w; max = w; }
    else if (set !== null) min = max = set; else if (turned(b)) { const at_ = b.up?.ih ?? null; b.done = null; lay(b, 1e5, at_); min = max = b.w; b.done = null; b.wish = null; } else {
      const a = ratio_of(b), H = a ? given(b, S.height, null, false) : null; if (H !== null) { min = max = LU((H - b.ey) * a.r) + b.ex; } else {
        let s; switch (b.inner) { case "flow": case "cell": s = b.words ? word_sizes(b) : block_sizes(b); break; case "flex": s = flex_sizes(b); break; case "grid": s = grid_sizes(b); break; case "table": s = table_sizes(b); break; default: missing("CSS", `the size of ${b.inner}`); } min = s.min + b.ex; max = Math.max(s.min, s.max) + b.ex; }
    }
    const hi = given(b, S.maxWidth, null, true) ?? (/^(min|max)-content$/.test(S.maxWidth) ? S.maxWidth === "min-content" ? min : max : null), lo = given(b, S.minWidth, null, true) ?? (S.minWidth === "max-content" ? max : null); if (hi !== null) { min = Math.min(min, hi); max = Math.min(max, hi); } if (lo !== null) { min = Math.max(min, lo); max = Math.max(max, lo); }
    return b.wish = { min, max, keep };
  }
  const outside = (b) => { if (!b.m) edges(b, null); return (b.m[1] ?? 0) + (b.m[3] ?? 0); };
  const block_sizes = (b) => { let min = 0, max = 0; for (const k of b.kids) { if (k.out) continue; edges(k, null); const s = sizes(k), o = outside(k); min = Math.max(min, s.min + o); max = Math.max(max, s.max + o); } return { min, max }; };

  // ---- Putting one box down ----
  // cw, ch: the size around it, ch null where that is not known; fw, fh: a size it has to take.
  function lay(b, cw, ch, fw = null, fh = null) {
    const S = b.S, key = `${cw}/${ch}/${fw}/${fh}`; if (b.done === key && b.keep === keep) return b; b.done = key; b.keep = keep; edges(b, cw);
    if (b.inner === "replaced" || b.inner === "svg") { const [w, h] = fw !== null && fh !== null ? [fw, fh] : picture_size(b, cw, ch); b.w = fw ?? w; b.h = fh ?? h; if (fw !== null && fh === null && S.height === "auto") { const { r } = natural(b); if (r) b.h = high(b, LU((fw - b.ex) / r) + b.ey, ch); } if (fh !== null && fw === null && S.width === "auto") { const { r } = natural(b); if (r) b.w = within(b, LU((fh - b.ey) * r) + b.ex, cw); } b.st = strut(b.m[0] ?? 0); b.sb = strut(b.m[2] ?? 0); b.base = b.last = null; return b; }
    const a = ratio_of(b); let H = fh ?? given(b, S.height, ch, false); if (H !== null && fh === null) H = high(b, H, ch); const room = cw - (b.m[1] ?? 0) - (b.m[3] ?? 0);
    b.w = fw ?? within(b, width_said(b, S.width, cw, room) ?? (a && H !== null ? LU((H - b.ey) * a.r) + b.ex : b.inner === "table" ? fit(b, room) : room), cw, room);
    if (H === null && a) { H = high(b, LU((b.w - b.ex) / a.r) + b.ey, ch); b.loose = S.minHeight === "auto"; }
    if (turned(b)) return lay_turned(b, H, fh, ch);
    const iw = Math.max(0, b.w - b.ex), ih = H === null ? null : Math.max(0, H - b.ey); const tall = lay_in(b, iw, ih);
    b.h = H !== null && !(b.loose && tall + b.ey > H) ? H : high(b, tall + b.ey, ch); if (fh === null && b.fresh === undefined) void 0; return b;
  }
  // From right to left: laid out as if from left to right, with margins that have changed sides, and then seen in a mirror.
  const mirrors = (b) => b && rtl(b) && /^(flex|grid)$/.test(b.inner);
  function mirrored(b, iw, h) { if (!mirrors(b)) return h; if (/left|right/.test(b.S.justifyContent + b.S.justifyItems) || b.kids.some((k) => /left|right/.test(k.S?.justifySelf))) missing("CSS", "left and right in a box from right to left"); const X = b.b[3] + b.p[3]; for (const k of b.kids) if (!k.out) k.x = 2 * X + iw - k.x - k.w; return h; }
  const strut = (v) => ({ p: Math.max(0, v), n: Math.min(0, v) }), join = (a, b) => ({ p: Math.max(a.p, b.p), n: Math.min(a.n, b.n) }), whole = (s) => s.p + s.n;
  const alone = (b) => b.out || b.outer === "inline" || b.item || b.inner !== "flow" || b.S.overflowX !== "visible" || b.S.overflowY !== "visible" || b.S.display === "flow-root" || /\b(strict|content|paint|layout)\b/.test(b.S.contain) || !b.up;
  // What is in it, from the inner edge of its padding on; gives how high that came out.
  function lay_in(b, iw, ih) {
    b.st = strut(b.m[0] ?? 0); b.sb = strut(b.m[2] ?? 0); b.through = false; b.base = b.last = null; b.iw = iw; b.ih = ih;
    switch (b.inner) { case "flow": case "cell": return b.words ? lay_words(b, iw, ih) : lay_blocks(b, iw, ih); case "flex": return mirrored(b, iw, lay_flex(b, iw, ih)); case "grid": return mirrored(b, iw, lay_grid(b, iw, ih)); case "table": if (rtl(b)) missing("CSS", "a table from right to left"); return lay_table(b, iw, ih); }
    return missing("CSS", `a loose ${b.inner}`);
  }
  // Blocks one under the other; margins that touch become one, through the edges of boxes without border and padding too.
  function lay_blocks(b, iw, ih) {
    const X = b.b[3] + b.p[3], Y = b.b[0] + b.p[0], bfc = alone(b), open = !bfc && !Y, S = b.S, shut = bfc || b.b[2] + b.p[2] > 0 || ih !== null; let y = 0, wait = strut(0), first = true;
    for (const k of b.kids) {
      if (k.out) { k.still = [X, Y + y + (first && open ? 0 : whole(wait)), "block", iw]; continue; }
      lay(k, iw, ih); const auto = [k.m[3] === null, k.m[1] === null], left = iw - k.w - (k.m[1] ?? 0) - (k.m[3] ?? 0); k.x = X + (k.m[3] ?? 0) + (left > 0 ? auto[0] && auto[1] ? LU(left / 2) : auto[0] || rtl(b) && !auto[1] ? left : 0 : rtl(b) ? left : 0);
      wait = join(wait, k.st); if (k.through) { k.y = Y + y + (first && open ? 0 : whole(wait)); wait = join(wait, k.sb); k.waits = first && open; continue; }
      if (first && open) b.st = join(b.st, wait); else y += whole(wait); k.y = Y + y; y += k.h; wait = k.sb; first = false; if (k.base !== null) { b.base ??= k.y + k.base; } if (k.last !== null) b.last = k.y + k.last;
    }
    if (first && open && !shut && !(num(S.minHeight, 0) > 0)) { b.through = true; b.st = join(b.st, wait); b.sb = join(b.sb, wait); return 0; }
    if (first && open) { b.st = join(b.st, wait); wait = strut(0); }
    if (shut) return y + (b.b[2] + b.p[2] > 0 || bfc ? whole(wait) : 0); b.sb = join(b.sb, wait); return y;
  }

  // ---- Words in lines ----
  const TEXT = "\ufffc", WALL = "\u2029", UPPER = { uppercase: (t) => t.toUpperCase(), lowercase: (t) => t.toLowerCase(), capitalize: (t, before) => t.replace(/(^|[^\p{L}\p{N}\p{M}'\u2019])(\p{L})/gu, (all, a, c, i) => i === 0 && !a && /[\p{L}\p{N}'\u2019]$/u.test(before) ? all : a + c.toUpperCase()) };
  // All that stands in the lines of a box as one text, and its parts: words, the begin and end of boxes, whole boxes, forced ends.
  function gather(b) {
    if (b.text?.keep === keep) return b.text; const items = []; let all = "", space = true;
    const go = (kids) => { for (const k of kids) {
      if (k.br) { items.push({ kind: "br", S: k.S, from: all.length, to: all.length + 1, node: k.node }); all += "\n"; space = true; continue; }
      if (k instanceof Box) { if (k.out) { items.push({ kind: "out", box: k, from: all.length, to: all.length }); continue; } if (k.inner === "inline") { edges(k, null); items.push({ kind: "open", box: k, S: k.S, from: all.length, to: all.length }); go(k.kids); items.push({ kind: "close", box: k, from: all.length, to: all.length }); continue; } const own = k.outer === "block"; items.push({ kind: own ? "block" : "box", box: k, S: k.S, from: all.length, to: all.length + 1 }); all += own ? WALL : TEXT; space = own; continue; }
      const S = k.S, how = S.whiteSpaceCollapse, map = how === "collapse" || how === "preserve-breaks" ? [] : null; let t = k.text;
      if (map) { let out = ""; for (let i = 0; i < t.length; i++) { const c = t[i], line = c === "\n" && how === "preserve-breaks"; if (line) { if (out.endsWith(" ")) { out = out.slice(0, -1); map.pop(); } out += "\n"; map.push(i); space = true; } else if (c === " " || c === "\n" || c === "\t" || c === "\r") { if (!space) { out += " "; map.push(i); space = true; } } else { out += c; map.push(i); space = false; } } t = out; } else { t = t.replace(/\r\n?/g, "\n"); space = false; }
      if (S.textTransform !== "none") { const f = UPPER[words(S.textTransform)[0]] ?? missing("text-transform", S.textTransform), u = f(t, all); if (u.length !== t.length && map) map.length = 0; t = u; } if (S.webkitTextSecurity !== "none") missing("CSS", "-webkit-text-security");
      // Where a line is forced to end, in its own part.
      for (let i = 0; i < t.length;) { const j = t.indexOf("\n", i), end = j < 0 ? t.length : j; if (end > i) if (S.writingMode === "horizontal-tb" || S.textOrientation === "sideways") items.push({ kind: "text", S, node: k.node, from: all.length + i, to: all.length + end, map, at: i });
        else { let a = i, up = null; const put = (z) => { if (z > a && up && (S.textDecorationLine !== "none" || b.S.textDecorationLine !== "none")) missing("CSS", "a line along upright letters"); if (z > a) items.push({ kind: "text", S: up ? upright(S) : S, node: k.node, from: all.length + a, to: all.length + z, map, at: a }); a = z; }; for (let q = i; q < end;) { const c = String.fromCodePoint(t.codePointAt(q)), stands = /\p{M}/u.test(c) && up !== null ? up : S.textOrientation === "upright" || UP_RIGHT.test(c); if (stands !== up) { put(q); up = stands; } q += c.length; } put(end); } if (j >= 0) items.push({ kind: "br", S, from: all.length + j, to: all.length + j + 1, own: true }); i = j < 0 ? t.length : j + 1; } all += t;
    } };
    go(b.kids); const both = rtl(b) || inside.runs_left(all); if (both) {
      if (b.S.writingMode !== "horizontal-tb") missing("CSS", "vertical lines from right to left"); const JOINS = /[\u0620-\u064a\u066e-\u06d3]/; let last = null;
      for (const i of items) { if (i.kind === "open" && i.S.direction !== b.S.direction) missing("CSS", "a part of a line with a direction of its own"); if (i.kind === "text") { if (last && last.to === i.from && JOINS.test(all[i.from - 1]) && JOINS.test(all[i.from])) missing("CSS", "an Arabic word of several parts"); last = i; } }
    } if (all.includes("\u00ad")) missing("CSS", "soft hyphens"); return b.text = { all, items, breaks: breaks(all, items), levels: both ? inside.levels(all, b.S.direction) : null, keep };
  }
  const WIDE = /[\u2e80-\u2fff\u3040-\u30ff\u3100-\u31bf\u31f0-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uf900-\ufaff\uff01-\uff9d]/, NO_START = /[\u3001\u3002\uff0c\uff0e\uff01\uff1f\uff1a\uff1b\u300d\u300f\u3011\u3015\u3017\u3019\u3009\u300b\uff09\uff3d\uff5d\u30fc\u30fb\u3005\u3041\u3043\u3045\u3047\u3049\u3063\u3083\u3085\u3087\u308e\u30a1\u30a3\u30a5\u30a7\u30a9\u30c3\u30e3\u30e5\u30e7\u30ee\u30f5\u30f6\u2019\u201d\u2026!-\/:;?\]})%]/, NO_END = /[\u300c\u300e\u3010\u3014\u3016\u3018\u3008\u300a\uff08\uff3b\uff5b\u2018\u201c(\[{]/, NUMBER = /[0-9]/, WORDY = /[\p{L}\p{N}]/u;
  // Where a line may end: 1, or must: 2, before each letter (ICU's rules with Blink's table for ASCII, as far as they are needed).
  function breaks(all, items) {
    const out = new Uint8Array(all.length + 1), S_at = new Array(all.length); for (const i of items) if (i.S) for (let k = i.from; k < i.to; k++) S_at[k] = i.S;
    for (let i = 1; i < all.length; i++) {
      const a = all[i - 1], b = all[i], S = S_at[i - 1], T = S_at[i]; if (a === "\n" || a === WALL || b === WALL) { out[i] = 2; continue; } if (b === " " && S.whiteSpaceCollapse !== "break-spaces" || b === "\n" || S.textWrapMode === "nowrap" && (T.textWrapMode === "nowrap" || a !== " ")) continue;
      if (a === " " || a === "\u200b" || a === "\t") { out[i] = 1; continue; } if (/[\u00a0\u202f\u2060\u2011]/.test(a) || /[\u00a0\u202f\u2060\u2011]/.test(b) || /[\udc00-\udfff\u200d\ufe0f\p{M}]/u.test(b) || a === "\u200d") continue;
      if (a === TEXT || b === TEXT) { out[i] = 1; continue; } if (S.wordBreak === "break-all" || S.lineBreak === "anywhere") { out[i] = 1; continue; }
      if (WIDE.test(a) || WIDE.test(b)) { if (S.wordBreak !== "keep-all" && !NO_START.test(b) && !NO_END.test(a)) out[i] = 1; continue; }
      if (a === "-" && WORDY.test(b)) { if (!NUMBER.test(b) || WORDY.test(all[i - 2] ?? " ")) if (i > 1 && all[i - 2] !== " ") out[i] = 1; continue; } if ((a === "\u2010" || a === "\u2013") && WORDY.test(b)) { out[i] = 1; continue; } if (a === "\u2014" && b !== "\u2014" && !NO_START.test(b) || b === "\u2014" && a !== "\u2014" && !NO_END.test(a)) { out[i] = 1; continue; } if (a === "?" && WORDY.test(b)) out[i] = 1;
    }
    if (all.at(-1) === "\n" || all.at(-1) === WALL) out[all.length] = 2; return out;
  }
  // Where a text ends that begins at x: a tab goes on to the next of its places, at least half a space away (Font::TabWidth).
  const tab = (S, x) => { const space = shaped(S, " ")[0], each = typeof S.tabSize === "number" ? S.tabSize * space : num(S.tabSize, 0) || 8 * space; let d = each - x % each; if (d < space / 2) d += each; return LU(x + d); }, tabbed = (S, text, x, more = 0) => { if (!text.includes("\t")) return x + wide(S, text, more); text.split("\t").forEach((t, i) => { if (i) x = tab(S, x); if (t) x += wide(S, t); }); return x; };
  const wide = (S, text, more = 0) => text ? Math.max(0, UP(shaped(S, text)[0] + more)) : 0, side = (k, i) => k.b[i] + k.p[i] + (k.m[i] ?? 0);
  // Letters are kerned with those of the next element too, if it writes with the same font and nothing sets the two apart (InlineNode::ShapeText). What the last letter of a part gets by that.
  function joint(text, i) {
    if (i.joint !== undefined) return i.joint; i.joint = 0; if (text.levels) return 0; const { items, all } = text, F = font_of(i.S); let n = items.indexOf(i) + 1;
    for (; n < items.length && items[n].kind !== "text"; n++) { const { kind, box: k } = items[n]; if (kind !== "open" && kind !== "close" || side(k, kind === "open" ? 3 : 1) || k.S.verticalAlign !== "baseline") return 0; }
    const j = items[n]; if (!j) return 0; const G = font_of(j.S); if (F !== G && !["face", "size", "gap", "word", "how"].every((k) => F[k] === G[k])) return 0;
    const a = /\S*\s?$/.exec(all.slice(Math.max(i.from, i.to - 16), i.to))[0], b = /^\s?\S*/.exec(all.slice(j.from, Math.min(j.to, j.from + 16)))[0]; if (!a || !b || /[\t\n]/.test(a + b)) return 0;
    const w = (t) => inside.shape(F, t, F.gap, F.word, F.how | 4)[0]; return i.joint = w(a + b) - w(a) - w(b);
  }
  // The width of what stands between two places, without the spaces that hang over at its end.
  function reach(text, from, to, clone, spaces = false) {
    let w = 0, end = to; while (!spaces && end > from && text.all[end - 1] === " " && hangs(text, end - 1)) end--; if (text.all[end - 1] === "\n") end--;
    for (const i of text.items) { if (i.from > to || i.from === to && i.kind !== "close" && !(i.kind === "out")) { if (i.from > to || i.kind === "open" || i.kind === "text" || i.kind === "box" || i.kind === "block" || i.kind === "br") break; } if (i.to < from || i.to === from && i.kind !== "open" || i.kind === "out") continue; if (i.kind === "open") { if (i.from >= from) w += side(i.box, 3); else if (clone) w += side(i.box, 3); } else if (i.kind === "close") w += side(i.box, 1); else if (i.kind === "box" && i.S.$up?.writingMode !== "horizontal-tb" && i.box.h) w += i.box.h + (i.box.m[0] ?? 0) + (i.box.m[2] ?? 0); else if (i.kind === "box" || i.kind === "block") w += i.box.w + (i.box.m[1] ?? 0) + (i.box.m[3] ?? 0); else if (i.kind === "text") { const a = Math.max(i.from, from), z = Math.min(i.to, end); if (z > a) w = tabbed(i.S, text.all.slice(a, z), w, z === i.to && z < end ? joint(text, i) : 0); } } return w;
  }
  const hangs = (text, i) => { const it = text.items.find((k) => k.from <= i && i < k.to); return it?.kind === "text" && it.S.whiteSpaceCollapse !== "break-spaces" && !(it.S.whiteSpaceCollapse === "preserve" && it.S.textWrapMode === "nowrap"); };
  // Where the lines end for a width.
  function part(text, W, indent = 0) {
    const { all, breaks: B, items } = text, out = []; let from = 0; const strong = (i) => { const it = items.find((k) => k.from <= i && i < k.to); return it?.S && (/^(anywhere|break-word)$/.test(it.S.overflowWrap) || it.S.wordBreak === "break-word") && it.S.textWrapMode !== "nowrap"; };
    while (from < all.length) {
      while (out.length && B[from] !== 2 && all[from] === " " && hangs(text, from)) from++; let end = null, room = W - (out.length ? 0 : indent);
      for (let i = from + 1; i <= all.length; i++) { const must = B[i] === 2 || i === all.length; if (!must && !B[i]) continue; if (reach(text, from, i) > room + 1e-6 && (end !== null || !must || i > from + 1)) { if (end === null) { if (strong(from)) { let j = from + 1; while (j < i && reach(text, from, j + 1) <= room) j++; end = Math.max(j, from + 1); break; } end = i; if (must) break; } break; } end = i; if (must) break; }
      out.push([from, end]); from = end;
    } return out;
  }
  // text-wrap: pretty. Where a paragraph ends with one short word alone, its last four lines are parted anew (score_line_breaker.cc, after Minikin).
  function pretty(text, parts, W, indent, S) {
    const { all, breaks: B } = text, out = [...parts]; for (let z = 0; z < parts.length; z++) {
      if (z + 1 < parts.length && B[parts[z][1]] !== 2) continue; let a = z; while (a > 0 && z - a < 3 && B[parts[a][0]] !== 2) a--; const [from, to] = parts[z], inner = (i, j) => { for (let k = i + 1; k < j; k++) if (B[k] === 1 && reach(text, k, j) > 0) return true; return false; };
      if (a === z || !(reach(text, from, to) < W / 3) || inner(from, to)) continue; const start = parts[a][0], marks = [{ at: start, on: 0, off: 0, more: 0 }];
      for (let k = start + 1; k < to; k++) if (B[k] === 1 && reach(text, k, to) > 0) marks.push({ at: k, off: reach(text, start, k), on: reach(text, start, k, false, true), more: 0 }); marks.push({ at: to, off: reach(text, start, to), on: 0, more: 0 }); if (marks.length < 5) continue; marks.at(-2).more = 1e4;
      const each = S.textAlign === "justify" ? 0 : 4 * W * S.fontSize, room = (n) => a + n ? W : W - indent, best = [{ score: 0, prev: 0, line: 0 }]; let open = 0;
      for (let e = 1; e < marks.length; e++) { const E = marks[e], last = e === marks.length - 1; let least = Infinity, prev = 0; for (let s = open; s < e; s++) { const left = room(best[s].line) - (E.off - marks[s].on), score = best[s].score + (left < 0 ? 1e12 : last ? 4 * marks[s].more : left * left); if (left < 0) open = s + 1; if (score <= least) { least = score; prev = s; } } best.push({ score: least + E.more + each, prev, line: best[prev].line + 1 }); }
      const ends = []; for (let i = marks.length - 1; i > 0; i = best[i].prev) ends.unshift(marks[i].at); if (ends.length === z - a + 1) ends.forEach((end, i) => { out[a + i] = [i ? ends[i - 1] : start, end]; });
    } return out;
  }
  function word_sizes(b) {
    const text = gather(b), { all, breaks: B } = text; const boxes = text.items.filter((i) => i.kind === "box" || i.kind === "block"); for (const i of boxes) edges(i.box, null);
    if (b.S.writingMode !== "horizontal-tb") for (const i of boxes) lay(i.box, window.innerWidth, null); const old = boxes.map((i) => { const s = sizes(i.box); return [i.box, s]; }); let min = 0, max = 0;
    for (const [k, s] of old) k.w = s.max; for (let from = 0; from < all.length;) { let i = from + 1; while (i < all.length && B[i] !== 2) i++; max = Math.max(max, reach(text, from, i)); from = i; }
    for (const [k, s] of old) k.w = s.min; for (let from = 0; from < all.length;) { let i = from + 1; while (i < all.length && !B[i]) i++; min = Math.max(min, reach(text, from, i)); from = i; }
    if (!all.length) max = min = reach(text, 0, 0); const it = text.items.find((k) => k.S && k.S.overflowWrap === "anywhere"); if (it) missing("CSS", "the least width of words that may break anywhere"); const indent = num(b.S.textIndent, 0) ?? 0; for (const [k] of old) k.keep = -1; return { min: min + Math.max(0, indent), max: max + indent };
  }
  function lay_words(b, iw, ih) {
    const X = b.b[3] + b.p[3], Y = b.b[0] + b.p[0], S = b.S, text = gather(b), { all, items } = text, indent = num(S.textIndent, iw) ?? 0; b.lines = []; b.over = null;
    for (const i of items) { if (i.kind === "block") lay(i.box, iw, ih); else if (i.kind === "box") { const k = i.box; edges(k, iw); if (k.inner === "replaced" || k.inner === "svg") lay(k, iw, ih); else { const room = iw - outside(k), w = within(k, width_said(k, k.S.width, iw, room) ?? fit(k, room), iw, room); lay(k, iw, ih, w); } } else if (i.kind === "open") edges(i.box, iw); if (i.kind === "open") i.box.pieces = []; }
    if (!all.length && !items.some((i) => i.kind === "open" && side(i.box, 1) + side(i.box, 3))) { for (const i of items) if (i.kind === "out") i.box.still = [X, Y, i.box.S.$inline ? "inline" : "block", iw]; if (b.mark) { const [a, d] = lead(S); b.base = b.last = Y + a; return a + d; } if (!alone(b) && !Y && !(b.b[2] + b.p[2]) && ih === null) { b.through = true; const m = join(b.st, b.sb); b.st = b.sb = m; } return 0; }
    let parts = part(text, iw, indent); if (S.textWrapStyle === "balance" && parts.length > 1 && parts.length <= 6) { let lo = 0, hi = iw; const n = parts.length; for (let k = 0; k < 24 && hi - lo > 1 / 64; k++) { const mid = LU((lo + hi) / 2); if (part(text, mid, indent).length <= n && !part(text, mid, indent).some(([f, t]) => reach(text, f, t) > mid)) hi = mid; else lo = mid + 1 / 64; } parts = part(text, hi, indent); } else if (S.textWrapStyle === "pretty") parts = pretty(text, parts, iw, indent, S);
    let y = 0, open = [], hang = null; const shut = b.b[2] + b.p[2] > 0 || ih !== null || alone(b); if (!parts.length) parts = [[0, 0]]; parts.forEach(([from, to], n) => { const l = line(b, text, from, to, open, X + (n || rtl(b) ? 0 : indent), Y + y, iw - (n ? 0 : indent), n === parts.length - 1 || all[to - 1] === "\n", n === parts.length - 1); open = l.open; if (l.empty) return;
      if (l.block) { const k = l.block, s = hang ? join(hang, k.st) : k.st; if (!b.lines.length && !alone(b) && !Y) b.st = join(b.st, s); else y += whole(s); l.move(Y + y); hang = k.sb; } else if (hang) { y += whole(hang); l.move(Y + y); hang = null; }
      y += l.h; b.lines.push(l); if (l.base !== null) { b.base ??= l.base; b.last = l.base; } }); if (hang) if (shut) y += whole(hang); else b.sb = join(b.sb, hang); return y;
  }
  // One line. open: the boxes that began on an earlier one.
  function line(b, text, from, to, open, X, Y, W, last, end) {
    const { all, items } = text, S = b.S; let stop = to; while (stop > from && all[stop - 1] === " " && hangs(text, stop - 1)) stop--; if (all[stop - 1] === "\n") { stop--; while (stop > from && all[stop - 1] === " " && hangs(text, stop - 1)) stop--; }
    const frags = [], root = { S, up: null, shift: 0, A: lead(S)[0], D: lead(S)[1], top: 0 }, stack = [root]; let x = 0, seen = false; const outs = [];
    let block = null; const enter = (k, begins) => { const st = { S: k.S, box: k, up: stack.at(-1), x: 0, begins, frags: [] }; [st.A, st.D] = lead(k.S); if (begins || k.S.boxDecorationBreak === "clone") { x += k.m[3] ?? 0; st.x = x; x += k.b[3] + k.p[3]; } else st.x = x; st.shift = lift(st, st.up); stack.push(st); return st; }, piece = [], leave = (ends) => { const st = stack.pop(), k = st.box, more = ends || k.S.boxDecorationBreak === "clone"; if (more) x += k.p[1] + k.b[1]; piece.push([st, st.x, x, ends]); if (more) x += k.m[1] ?? 0; };
    for (const k of open) enter(k, false);
    for (const i of items) {
      if (i.from > to || i.from === to && !end && (i.kind !== "close")) break; if (i.to < from || i.from < from && i.kind !== "text" || i.kind === "close" && i.from === from && from > 0 && !stack.some((s) => s.box === i.box)) continue; if (i.kind === "text" && i.to <= from) continue; if (i.kind === "open" && i.from === from && open.includes(i.box) || i.from === from && from > 0 && i.kind === "open" && i.box.pieces.length) continue;
      const st = stack.at(-1); if (i.kind === "open") { enter(i.box, true); if (side(i.box, 3) || side(i.box, 1)) seen = true; } else if (i.kind === "close") leave(true); else if (i.kind === "out") outs.push([i.box, x]);
      else if (i.kind === "block") { seen = true; block = i.box; frags.push({ box: i.box, st, S: i.S, x: 0, shift: 0, A: 0, D: 0 }); } else if (i.kind === "br") { seen = true; frags.push({ br: true, st, S: i.S }); } else if (i.kind === "box") { const k = i.box, a = { box: k, st, x: x + (k.m[3] ?? 0), S: k.S }; const over = S.writingMode !== "horizontal-tb"; x += over ? k.h + (k.m[0] ?? 0) + (k.m[2] ?? 0) : k.w + outside(k); if (over) a.x += (k.m[0] ?? 0) - (k.m[3] ?? 0); const tall = over ? k.w + outside(k) : k.h + (k.m[0] ?? 0) + (k.m[2] ?? 0), base = over ? S.textOrientation === "sideways" ? tall : tall - Math.floor(tall / 2) : /^(replaced|svg)$/.test(k.inner) || k.last === null || k.S.overflowY !== "visible" && k.inner === "flow" ? tall : (k.m[0] ?? 0) + (k.inner === "flow" ? k.last : k.base); a.A = base; a.D = tall - base; a.shift = lift(a, st); frags.push(a); seen = true; }
      else { const a = Math.max(i.from, from), z = Math.min(i.to, stop); if (z <= a) { if (Math.min(i.to, to) > a) seen ||= !hangs(text, a); continue; } const set = (S, a, z, level) => { const t = all.slice(a, z), w = wide(S, t, z === i.to && z < stop ? joint(text, i) : 0); frags.push({ text: t, S, st, x, w, node: i.node, from: a, item: i, level }); x += w; };
        if (all.slice(a, z).includes("\t")) { if (text.levels) missing("CSS", "tabs in a line from right to left"); if (S.textAlign === "justify" || i.S.textDecorationLine !== "none") missing("CSS", "tabs in an underlined or justified text"); for (let p = a; p < z;) { if (all[p] === "\t") { x = tab(i.S, x); p++; continue; } let q = p; while (q < z && all[q] !== "\t") q++; set(i.S, p, q); p = q; } } else if (!text.levels) set(i.S, a, z); else for (let p = a; p < z;) { let q = p + 1; while (q < z && text.levels[q] === text.levels[p]) q++; set(text.levels[p] % 2 ? leftward(i.S) : i.S, p, q, text.levels[p]); p = q; } seen = true; }
    }
    const left = stack.slice(1).map((s) => s.box); while (stack.length > 1) leave(false);
    if (!seen && !(b.lines.length)) { for (const [k, at_] of outs) k.still = [X + at_, Y, "inline", b.iw]; return { empty: true, open: left }; }
    // A block has a line of its own; what it stands in has no piece there.
    if (block) {
      const k = block, room = W - k.w - (k.m[1] ?? 0) - (k.m[3] ?? 0), auto = [k.m[3] === null, k.m[1] === null], f = frags.find((q) => q.box === k); k.x = f.x = X + (k.m[3] ?? 0) + (room > 0 ? auto[0] && auto[1] ? LU(room / 2) : auto[0] ? room : 0 : 0); k.up = f.st.box ?? b; k.home = b; f.home = b;
      const ghosts = piece.map(([st]) => { const p = { ghost: true, box: st.box, x: X, w: W, h: k.h, y: 0 }; (st.box.pieces ??= []).push(p); st.box.home = b; return p; }), l = { x: X, y: Y, w: k.w, h: k.h, base: null, frags: [f], pieces: [], open: left, from, to, block: k, move: (y) => { l.y = k.y = f.y = y; for (const p of ghosts) p.y = y; l.base = k.last === null ? null : y + k.last; } }; for (const [q, at_] of outs) q.still = [X + at_, Y, "inline", b.iw]; return l;
    }
    // Letters that run to the left: the parts of the line change places, and the boxes around them go along.
    if (text.levels) {
      const low = rtl(b) ? 1 : 0, sorted = inside.reordered(frags.filter((f) => !f.br), (f) => f.level ?? low), within_ = (f) => { const l = []; for (let s = f.st; s !== root; s = s.up) l.unshift(s); return l; }; let at = 0, open = [];
      const edge = (st, i) => { const p = piece.find((q) => q[0] === st), k = st.box, first = rtl(b) ? 1 : 3, whole = k.S.boxDecorationBreak === "clone" || (i === first ? st.begins : p[3]); return whole ? [k.m[i] ?? 0, k.b[i] + k.p[i]] : [0, 0]; };
      const shut = (st) => { const p = piece.find((q) => q[0] === st), [m, e] = edge(st, 1); at += e; p[2] = at; at += m; st.shut = true; };
      const begin = (st) => { const p = piece.find((q) => q[0] === st); if (st.shut) missing("CSS", "a box in a line whose letters are not side by side"); const [m, e] = edge(st, 3); at += m; p[1] = at; at += e; };
      for (const f of [...sorted, null]) { const now_ = f ? within_(f) : []; while (open.length && open.at(-1) !== now_[open.length - 1]) shut(open.pop()); while (open.length < now_.length) { const st = now_[open.length]; begin(st); open.push(st); } if (!f) break; const by = at + (f.box ? f.box.m[3] ?? 0 : 0); at += f.box ? f.box.w + outside(f.box) : f.w; f.x = by; }
      for (const p of piece) if (!p[0].shut) { if (Math.abs(p[2] - p[1]) > 0) missing("CSS", "an empty box in a line from right to left"); p[1] = p[2] = at; }
      frags.splice(0, frags.length, ...sorted, ...frags.filter((f) => f.br)); if (rtl(b)) for (const p of piece) { const { begins } = p[0]; p[0].begins = p[3]; p[3] = begins; }
    }
    // Up and down: everything against the line's own letters first, then what goes to its top or its foot.
    let A = root.A, D = root.D; const free = [], count = (e, a, d) => { const h = hung(e); if (h) { h.A = Math.max(h.A ?? -1e9, a - (h.shift)); h.D = Math.max(h.D ?? -1e9, d + h.shift); if (!free.includes(h)) free.push(h); } else { A = Math.max(A, a); D = Math.max(D, d); } };
    const hung = (e) => { for (let s = e; s; s = s.up ?? s.st) if (/^(top|bottom)$/.test(s.S.verticalAlign) && s !== root && !s.text) return s; return null; };
    for (const [st] of piece) count(st, st.A - st.shift, st.D + st.shift); for (const f of frags) { if (f.box) count(f, f.A - f.shift, f.D + f.shift); else if (f.text && f.S.lineHeight === "normal") for (const p of shaped(f.S, f.text)[8]) if (p[0] !== font_of(f.S).face) { const [a, d, g] = native.metrics(p[0], p[1], f.S.textRendering === "geometricprecision"), up = Math.floor(g / 2); count({ ...f.st, S: f.st.S, up: f.st.up }, a + up - f.st.shift, d + g - up + f.st.shift); } }
    for (const h of free) { const tall = h.A + h.D; if (tall > A + D) { if (h.S.verticalAlign === "top") D = tall - A; else A = tall - D; } } for (const h of free) { const d = h.S.verticalAlign === "top" ? h.A - A : D - h.D, by = d - h.shift; for (const st of [...piece.map((p) => p[0]), ...frags]) if (st !== h && hung(st) === h && st.shift !== undefined) st.shift += by; h.shift = d; }
    const base = Y + A, room = W - x, how = S.textAlignLast !== "auto" && last ? S.textAlignLast : last && S.textAlign === "justify" ? "start" : S.textAlign, off = /^(center|-webkit-center)$/.test(how) ? LU(room / 2) : /^(right|-webkit-right)$/.test(how) || how === (rtl(b) ? "start" : "end") || how === "justify" && rtl(b) ? room : 0, dx = X + (how === "justify" && room > 0 && frags.some((f) => f.text?.includes(" ")) ? 0 : off > 0 || how !== "center" && off < 0 ? off : Math.max(0, off)); let grow = null;
    if (how === "justify" && room > 0) { const gaps = frags.reduce((n, f) => n + (f.text ? f.text.split(" ").length - 1 : 0), 0); if (gaps) { let used = 0; grow = room / gaps; const add = []; for (const f of frags) { const n = f.text ? f.text.split(" ").length - 1 : 0; add.push([f.x, n * grow]); f.stretch = n ? grow : 0; f.x += used; f.w = f.text ? f.w + n * grow : f.w; used += n * grow; } for (const p of piece) { const more = (v) => sum(add.filter((q) => q[0] < v - 1e-6).map((q) => q[1])); p[2] += more(p[2]); p[1] += more(p[1]); } } }
    for (const f of frags) { f.x += dx; f.y = base + f.st.shift; if (f.box) { f.y = base + f.shift; f.box.x = f.x; f.box.y = f.y - f.A + (f.box.m[S.writingMode === "horizontal-tb" ? 0 : 1] ?? 0); f.box.up = f.st.box ?? b; f.box.home = b; } f.home = b; }
    const pieces = piece.map(([st, a, z, ends]) => { const k = st.box, [up, down] = rise(k.S), p = { box: k, S: k.S, x: a + dx, w: z - a, y: base + st.shift - up - k.p[0] - k.b[0], h: up + down + k.ey, begins: st.begins, ends, line: b.lines.length, base: base + st.shift }; (k.pieces ??= []).push(p); k.home = b; return p; }); for (const [k, at_] of outs) k.still = [dx + at_, Y, "inline", b.iw];
    const l = { x: dx, y: Y, w: x, h: A + D, base, frags, pieces, open: left, from, to, move: (y) => { const d = y - l.y; l.y += d; l.base += d; for (const f of frags) { f.y += d; if (f.box) f.box.y += d; } for (const p of pieces) { p.y += d; p.base += d; } } }; return l;
  }
  // How far below the letters around it something sits, by vertical-align.
  function lift(e, up) {
    const v = e.S.verticalAlign, S = up.S, [a, d] = rise(S), x = font_of(S).at[3]; if (v === "baseline") return up.shift; if (v === "sub") return up.shift + LU(S.fontSize / 5 + 1); if (v === "super") return up.shift - LU(S.fontSize / 3 + 1); if (v === "middle") return up.shift - LU(x / 2) + LU((e.A - e.D) / 2); if (v === "text-top") return up.shift - a + e.A; if (v === "text-bottom") return up.shift + d - e.D; if (v === "top" || v === "bottom") return up.shift; return up.shift - num(v, e.S.line_height);
  }

  // ---- Flexible boxes (CSS Flexbox, 9) ----
  const order = (b) => b.kids.filter((k) => !k.out).map((k, i) => [k, i]).sort(([a, i], [c, j]) => (a.S.order || 0) - (c.S.order || 0) || i - j).map(([k]) => k), gap = (v, of) => v === "normal" ? 0 : num(v, of) ?? 0;
  const flex_sizes = (b) => { const row = b.S.flexDirection.startsWith("row"), kids = order(b).map((k) => { k.item = true; edges(k, null); const s = sizes(k), basis = row && k.S.flexBasis !== "auto" && k.S.flexBasis !== "content" ? given(k, k.S.flexBasis, null, true) : null, o = outside(k); return { min: s.min + o, max: Math.max(s.min, basis !== null && !(k.S.flexGrow > 0) ? basis : s.max) + o }; }), g = gap(b.S.columnGap, 0) * Math.max(0, kids.length - 1); return row ? { min: b.S.flexWrap === "nowrap" ? sum(kids.map((k) => k.min)) + g : Math.max(0, ...kids.map((k) => k.min)), max: sum(kids.map((k) => k.max)) + g } : { min: Math.max(0, ...kids.map((k) => k.min)), max: Math.max(0, ...kids.map((k) => k.max)) }; };
  // Room shared out between things on one line: [before the first, between two].
  function spread(how, room, n, reverse) {
    how = how.replace(/^(safe|unsafe)\s+/, ""); if (room < 0 && /^space|^stretch/.test(how)) how = how === "space-between" || how === "stretch" ? "start" : "center"; if (how === "space-between" && n < 2) how = "start";
    switch (how) { case "center": return [room / 2, 0]; case "end": case "right": return [room, 0]; case "flex-end": return [reverse ? 0 : room, 0]; case "flex-start": return [reverse ? room : 0, 0]; case "space-between": return [0, room / (n - 1)]; case "space-around": return [room / n / 2, room / n]; case "space-evenly": return [room / (n + 1), room / (n + 1)]; } return [how === "start" || how === "left" || !reverse ? 0 : room, 0];
  }
  function lay_flex(b, iw, ih) {
    const S = b.S, row = S.flexDirection.startsWith("row"), back = S.flexDirection.endsWith("reverse"), kids = order(b), main = row ? iw : ih, cross = row ? ih : iw, [mg, cg] = row ? [gap(S.columnGap, iw), gap(S.rowGap, ih)] : [gap(S.rowGap, ih), gap(S.columnGap, iw)], X = b.b[3] + b.p[3], Y = b.b[0] + b.p[0];
    const align = (k) => { let a = k.S.alignSelf; if (a === "auto") a = S.alignItems; a = a.replace(/^(safe|unsafe)\s+/, ""); return a === "normal" ? "stretch" : a; }, [m0, m1, c0, c1] = row ? [3, 1, 0, 2] : [0, 2, 3, 1];
    const all = kids.map((k) => {
      k.item = true; edges(k, iw); const T = k.S, pad = row ? k.ex : k.ey, said = T.flexBasis === "auto" ? row ? T.width : T.height : T.flexBasis; let base = given(k, said, main, row); const a = ratio_of(k) ?? (k.inner === "replaced" || k.inner === "svg" ? natural(k) : null);
      const other = row ? given(k, T.height, ih, false) ?? (align(k) === "stretch" && S.flexWrap === "nowrap" && ih !== null && T.height === "auto" && k.m[0] !== null && k.m[2] !== null ? ih - k.m[0] - k.m[2] : null) : given(k, T.width, iw, true) ?? (align(k) === "stretch" && S.flexWrap === "nowrap" && k.m[1] !== null && k.m[3] !== null ? within(k, iw - k.m[1] - k.m[3], iw) : null);
      const content = () => { if (row) { if (k.inner === "replaced" || k.inner === "svg") return a?.r && other !== null ? LU((other - k.ey) * a.r) + k.ex : picture_size(k, iw, ih)[0]; if (a?.r && other !== null) return LU((other - k.ey) * a.r) + k.ex; if (typeof said === "string" && /content$/.test(said) && said !== "content") return width_said(k, said, iw, iw); return sizes_free(k).max; } const w = other ?? within(k, fit(k, iw - outside(k)), iw); if (a?.r) return LU((w - k.ex) / a.r) + k.ey; const keepH = T.height; void keepH; lay(k, iw, ih, w); return k.free ?? tall_free(k, iw, ih, w); };
      if (base === null) base = content();
      let lo = row ? width_said(k, T.minWidth, iw, iw) : given(k, T.minHeight, ih, false); const hi = row ? width_said(k, T.maxWidth, iw, iw) : given(k, T.maxHeight, ih, false);
      if (lo === null) { if ((row ? T.overflowX : T.overflowY) !== "visible" && T.overflowX !== "clip") lo = pad; else { const set = given(k, row ? T.width : T.height, main, row); lo = row ? k.inner === "replaced" || k.inner === "svg" ? content() : Math.min(sizes_free(k).min, Infinity) : content(); if (set !== null) lo = Math.min(lo, set); if (hi !== null) lo = Math.min(lo, hi); } }
      const o = (k.m[m0] ?? 0) + (k.m[m1] ?? 0), hypo = Math.max(lo, Math.min(hi ?? Infinity, base), pad); return { k, base, hypo, lo, hi: hi ?? Infinity, o, pad, other, size: hypo };
    });
    const lines = []; if (S.flexWrap === "nowrap" || main === null) lines.push(all); else { let l = [], used = 0; for (const i of all) { const w = i.hypo + i.o; if (l.length && used + mg + w > main + 1e-6) { lines.push(l); l = []; used = 0; } used += (l.length ? mg : 0) + w; l.push(i); } if (l.length) lines.push(l); }
    for (const l of lines) if (main !== null) grow(l, main - mg * (l.length - 1));
    const laid = lines.map((l) => {
      let up = 0, down = 0, most = 0; for (const i of l) { const { k } = i, st = align(k); if (row) lay(k, iw, i.other ?? ih, i.size, given(k, k.S.height, ih, false) !== null || k.inner === "replaced" ? null : null); else lay(k, iw, ih, i.other ?? within(k, width_said(k, k.S.width, iw, iw) ?? fit(k, iw - outside(k)), iw), i.size); i.c = (row ? k.h : k.w); i.co = (k.m[c0] ?? 0) + (k.m[c1] ?? 0); if (row && /baseline$/.test(st) && k.m[0] !== null && k.m[2] !== null) { const a = (k.base ?? k.h) + k.m[0]; up = Math.max(up, a); down = Math.max(down, i.c + i.co - a); } else most = Math.max(most, i.c + i.co); } return { l, h: Math.max(most, up + down), up };
    });
    if (laid.length === 1 && S.flexWrap === "nowrap") laid[0].h = cross ?? clamp(laid[0].h, 0, Infinity); else if (laid.length === 1 && cross !== null && /^(normal|stretch)$/.test(S.alignContent)) laid[0].h = Math.max(laid[0].h, cross);
    let total = sum(laid.map((l) => l.h)) + cg * (laid.length - 1); const minimum = row && ih === null ? Math.max(0, (given(b, S.minHeight, null, false) ?? 0) - b.ey) : 0; if (laid.length === 1 && S.flexWrap === "nowrap" && row && ih === null) laid[0].h = total = Math.max(total, minimum); const span = cross ?? Math.max(total, minimum), free = span - total; let how = S.alignContent === "normal" ? "stretch" : S.alignContent, start = 0, between = 0; if (S.flexWrap !== "nowrap" || laid.length > 1) { if (how === "stretch") { if (free > 0) for (const l of laid) l.h += free / laid.length; } else [start, between] = spread(how, free, laid.length, S.flexWrap === "wrap-reverse"); }
    let c = start; const width = main ?? Math.max(high_in(b), ...lines.map((l) => sum(l.map((i) => i.size + i.o)) + mg * Math.max(0, l.length - 1)));
    for (const { l, h, up } of laid) {
      let left = width - sum(l.map((i) => i.size + i.o)) - mg * (l.length - 1); const autos = sum(l.map((i) => (i.k.m[m0] === null) + (i.k.m[m1] === null))); let [p, more] = autos && left > 0 ? [0, 0] : spread(S.justifyContent === "normal" || S.justifyContent === "stretch" ? "flex-start" : S.justifyContent, left, l.length, back); const each = autos && left > 0 ? left / autos : 0; if (autos && left < 0) p = 0;
      for (const i of back ? [...l].reverse() : l) {
        const { k } = i, a = align(k), T = k.S; p += k.m[m0] ?? each; const place = p; p += i.size + (k.m[m1] ?? each) + mg + more;
        if (a === "stretch" && k.m[c0] !== null && k.m[c1] !== null && (row ? T.height : T.width) === "auto" && !(k.inner === "replaced" && 0)) { const room = h - i.co; if (row) { const t = high(k, room, ih); if (t !== k.h) lay(k, iw, ih, i.size, t); } else { const w = within(k, room, iw); if (w !== k.w) lay(k, iw, ih, w, i.size); } i.c = row ? k.h : k.w; }
        const rest = h - i.c - i.co, na = (k.m[c0] === null) + (k.m[c1] === null); let q = k.m[c0] ?? 0; if (na && rest > 0) q = k.m[c0] === null ? rest / na : q; else if (a === "center") q += rest / 2; else if (/^(end|flex-end|self-end|right)$/.test(a)) q += rest; else if (/baseline$/.test(a) && row) q += up - (k.base ?? k.h) - k.m[0]; if (S.flexWrap === "wrap-reverse" && /^(stretch|flex-start|flex-end)$/.test(a)) q = h - i.c - q + (k.m[c0] ?? 0) - (k.m[c1] ?? 0) + 0;
        const u = S.flexWrap === "wrap-reverse" ? span - c - h + q : c + q; [k.x, k.y] = row ? [X + LU(place), Y + LU(u)] : [X + LU(u), Y + LU(place)];
      } c += h + cg + between;
    }
    const first = laid[0]?.l[0]?.k; if (first) { const l = laid[0].l.find((i) => /baseline/.test(align(i.k)))?.k ?? first; b.base = b.last = l.y + (l.base ?? l.h); }
    for (const k of b.kids) if (k.out) k.still = [X, Y, row ? "flex-row" : "flex-column", iw, null, b];
    return row ? span : width;
  }
  const high_in = (b) => Math.max(0, (given(b, b.S.minHeight, null, false) ?? 0) - b.ey);
  // The size of what is in it, whatever it was told itself.
  const sizes_free = (k) => { if (k.S.width === "auto" && !(k.S.minWidth !== "auto" || k.S.maxWidth !== "none")) return sizes(k); if (k.inner === "replaced" || k.inner === "svg") return sizes(k); const s = k.words && k.inner === "flow" ? word_sizes(k) : k.inner === "flow" || k.inner === "cell" ? block_sizes(k) : k.inner === "flex" ? flex_sizes(k) : k.inner === "grid" ? grid_sizes(k) : table_sizes(k); return { min: s.min + k.ex, max: s.max + k.ex }; };
  const tall_free = (k, iw, ih, w) => { edges(k, iw); if (k.inner === "replaced" || k.inner === "svg") { const { r } = natural(k); return r ? LU((w - k.ex) / r) + k.ey : picture_size(k, iw, ih)[1]; } k.w = w; const t = lay_in(k, Math.max(0, w - k.ex), null) + k.ey; k.done = null; return t; };
  // Sizes that grow or shrink until the line is full (9.7).
  function grow(l, room) {
    const used = sum(l.map((i) => i.hypo + i.o)), up = used < room, k = (i) => up ? i.k.S.flexGrow : i.k.S.flexShrink; let live = []; for (const i of l) { if (!k(i) || (up ? i.base > i.hypo : i.base < i.hypo)) i.size = i.hypo; else live.push(i); }
    const start = room - sum(l.map((i) => (live.includes(i) ? i.base : i.size) + i.o));
    while (live.length) { let free = room - sum(l.map((i) => (live.includes(i) ? i.base : i.size) + i.o)); const flex = sum(live.map(k)); if (flex < 1 && Math.abs(start * flex) < Math.abs(free)) free = start * flex; const scaled = sum(live.map((i) => k(i) * (i.base - i.pad))); let off = 0; for (const i of live) { const v = free ? up ? i.base + free * k(i) / flex : scaled ? i.base + free * k(i) * (i.base - i.pad) / scaled : i.base : i.base; i.size = Math.max(i.lo, Math.min(i.hi, v), i.pad); i.off = i.size - v; off += i.off; } live = Math.abs(off) < 1e-6 ? [] : live.filter((i) => off > 0 ? i.off <= 0 : i.off >= 0); }
    for (const i of l) i.size = LU(i.size + 1e-6);
  }

  // ---- Grids (CSS Grid, 7, 8 and 11) ----
  function tracks(text, room, S) {
    if (text === "none") return { list: [], names: {} }; const list = [], names = {}, name = (t) => { for (const n of t.slice(1, -1).trim().split(/\s+/)) (names[n] ??= []).push(list.length + 1); };
    const size = (t) => { const m = /^(minmax|fit-content)\(([^]*)\)$/.exec(t); if (m?.[1] === "minmax") { const [a, b] = commas(m[2]); return { lo: one(a), hi: one(b) }; } if (m) return { lo: "auto", hi: "max-content", cap: one(m[2]) }; const v = one(t); return { lo: typeof v === "object" ? "auto" : v, hi: v }; }, one = (t) => { if (/^(auto|min-content|max-content)$/.test(t)) return t; const m = /^([\d.]+)fr$/.exec(t); if (m) return { fr: +m[1] }; const v = value_of(t, S); return num(v, room) ?? "auto"; };
    for (const t of words(text)) { if (t[0] === "[") { name(t); continue; } const m = /^repeat\(([^]*)\)$/.exec(t); if (!m) { if (t === "subgrid" || t === "masonry") missing("CSS", t); list.push(size(t)); continue; } const [n, ...rest] = commas(m[1]), body = words(rest.join(",")); let count = +n; if (Number.isNaN(count)) { const each = sum(body.filter((x) => x[0] !== "[").map((x) => { const s = size(x); return typeof s.hi === "number" ? s.hi : typeof s.lo === "number" ? s.lo : missing("CSS", `repeat(${n}) without a size`); })), g = tracks.gap; count = room === null ? 1 : Math.max(1, Math.floor((room + g) / (each + g * body.filter((x) => x[0] !== "[").length))); if (n === "auto-fit") tracks.fit = true; } for (let i = 0; i < count; i++) for (const x of body) x[0] === "[" ? name(x) : list.push(size(x)); } return { list, names };
  }
  // Which cells every child has: [row, rows, column, columns] from 0, and how many there are. Those with a place of their own go first.
  function cells(b, R, C) {
    const S = b.S, areas = S.gridTemplateAreas === "none" ? [] : words(S.gridTemplateAreas).map((t) => t.slice(1, -1).trim().split(/\s+/)), nr = Math.max(R.list.length, areas.length), nc = Math.max(C.list.length, areas[0]?.length ?? 0), area = {}; areas.forEach((r, y) => r.forEach((n, x) => { if (/^\.+$/.test(n)) return; const a = area[n] ??= [y, y, x, x]; a[1] = Math.max(a[1], y); a[3] = Math.max(a[3], x); }));
    const spot = (t, n, names, end, k) => { if (t === "auto") return null; const w = words(t), num_ = w.find((x) => /^[+-]?\d+$/.test(x)), id = w.find((x) => /^[a-z_]/i.test(x) && x !== "span"); if (w.includes("span")) { if (id) missing("CSS", "grid: span to a name"); return { span: +(num_ ?? 1) }; } if (id) { const a = area[id]; if (a) return a[k] + (end ? 1 : 0); const l = names[id] ?? names[`${id}-${end ? "end" : "start"}`]; if (!l) return n; return l[(num_ > 0 ? num_ : 1) - 1] - 1; } return +num_ > 0 ? num_ - 1 : n + 1 + +num_; };
    const pair = (a, z, n, names, k) => { const s = spot(a, n, names, false, k), e = spot(z, n, names, true, k + 1); if (s === null || s?.span) { if (typeof e === "number") { const w = s?.span ?? 1; return [e - w, w]; } return [null, s?.span ?? e?.span ?? 1]; } if (e === null || e?.span) return [s, e?.span ?? 1]; return e > s ? [s, e - s] : e < s ? [e, s - e] : [s, 1]; };
    const kids = order(b).map((k) => { const T = k.S, [r, rs] = pair(T.gridRowStart, T.gridRowEnd, nr, R.names, 0), [c, cs] = pair(T.gridColumnStart, T.gridColumnEnd, nc, C.names, 2); return { k, r, rs, c, cs }; }), taken = new Set(), free = (r, c, rs, cs) => { for (let y = r; y < r + rs; y++) for (let x = c; x < c + cs; x++) if (taken.has(`${y},${x}`)) return false; return true; }, take = (i) => { for (let y = i.r; y < i.r + i.rs; y++) for (let x = i.c; x < i.c + i.cs; x++) taken.add(`${y},${x}`); };
    if (kids.some((i) => i.r !== null && i.r < 0 || i.c !== null && i.c < 0)) missing("CSS", "grid: cells before the first"); const col = S.gridAutoFlow.includes("column"), dense = S.gridAutoFlow.includes("dense"), [mj, mjs, mn, mns] = col ? ["c", "cs", "r", "rs"] : ["r", "rs", "c", "cs"]; let wide_ = Math.max(1, col ? nr : nc, ...kids.map((i) => (i[mn] ?? 0) + i[mns])); const can = (i, a, z) => col ? free(z, a, i.rs, i.cs) : free(a, z, i.rs, i.cs);
    for (const i of kids) if (i.r !== null && i.c !== null) take(i); for (const i of kids) if (i[mj] !== null && i[mn] === null) { let z = 0; while (!can(i, i[mj], z)) z++; i[mn] = z; wide_ = Math.max(wide_, z + i[mns]); take(i); } let a = 0, z = 0; for (const i of kids) { if (i[mj] !== null) continue; if (dense) a = z = 0; if (i[mn] !== null) { if (i[mn] < z) a++; z = i[mn]; while (!can(i, a, z)) a++; i[mj] = a; } else { for (;;) { if (z + i[mns] > wide_) { z = 0; a++; } if (can(i, a, z)) break; z++; } i[mj] = a; i[mn] = z; } take(i); }
    return { kids, rows: Math.max(nr, ...kids.map((i) => i.r + i.rs), 0), cols: Math.max(nc, ...kids.map((i) => i.c + i.cs), 0) };
  }
  // The sizes of the columns or rows. want(item, "min" | "max" | "auto"): how much one would like. room: null when it is not known; then `for` says for which.
  function track_sizes(list, items, room, g, want, stretch, ask = "max") {
    const T = list.map((t) => { const base = typeof t.lo === "number" ? t.lo : 0; return { ...t, base, limit: typeof t.hi === "number" ? Math.max(t.hi, base) : Infinity, fr: t.hi?.fr }; });
    for (const span of [...new Set(items.map((i) => i.n))].sort((a, c) => a - c)) for (const flexible of [false, true]) {
      const some = items.filter((i) => i.n === span && T.slice(i.at, i.at + i.n).some((t) => t.fr !== undefined) === flexible); if (!some.length) continue;
      const raise = (part, key, pick, wish) => { const plan = new Map(); for (const i of some) { const on = T.slice(i.at, i.at + i.n), to = on.filter((t) => pick(t) && (!flexible || key !== "base" || t.fr !== undefined)); if (!to.length) continue; const have = sum(on.map((t) => key === "base" ? t.base : t.limit === Infinity ? t.base : t.limit)) + g * (i.n - 1), need = wish(i) - have; if (need <= 0 && key === "base") { continue; } const each = Math.max(0, need) / to.length; let left = Math.max(0, need), fixed = to.filter((t) => key === "base" && t.limit !== Infinity && t.base + each > t.limit); for (const t of fixed) { const v = Math.max(0, t.limit - t.base); plan.set(t, Math.max(plan.get(t) ?? 0, v)); left -= v; } const rest = to.filter((t) => !fixed.includes(t)), over = rest.length ? rest : to; for (const t of over) plan.set(t, Math.max(plan.get(t) ?? 0, (rest.length ? 0 : plan.get(t) ?? 0) + left / over.length)); } for (const [t, v] of plan) if (key === "base") { t.base += v; if (t.limit < t.base) t.limit = t.base; } else t.limit = (t.limit === Infinity ? t.base : t.limit) + v; };
      raise("lo", "base", (t) => typeof t.lo !== "number", (i) => want(i, T.slice(i.at, i.at + i.n).every((t) => t.lo === "auto") && ask !== "max" || room !== null ? "auto" : "auto")); raise("lo", "base", (t) => t.lo === "min-content" || t.lo === "max-content", (i) => want(i, "min")); raise("lo", "base", (t) => t.lo === "max-content", (i) => want(i, "max"));
      if (!flexible) { raise("hi", "limit", (t) => typeof t.hi !== "number", (i) => want(i, "min")); raise("hi", "limit", (t) => t.hi === "auto" || t.hi === "max-content", (i) => { const w = want(i, "max"), cap = T[i.at].cap; return i.n === 1 && cap !== undefined ? Math.max(Math.min(w, cap), T[i.at].base) : w; }); }
    }
    for (const t of T) if (t.limit === Infinity) t.limit = t.fr !== undefined ? t.base : t.base; const G = g * Math.max(0, T.length - 1); let free = room === null ? ask === "max" ? Infinity : 0 : room - G - sum(T.map((t) => t.base));
    if (free === Infinity) for (const t of T) t.base = t.limit; else for (let live = T.filter((t) => t.limit > t.base); free > 1e-9 && live.length;) { const each = Math.min(free / live.length, ...live.map((t) => t.limit - t.base)); for (const t of live) t.base += each; free -= each * live.length; live = live.filter((t) => t.limit > t.base + 1e-9); }
    const flex = T.filter((t) => t.fr !== undefined); if (flex.length) { let one = 0; if (room === null) { if (ask === "max") { one = Math.max(0, ...flex.map((t) => t.base / Math.max(1, t.fr)), ...items.filter((i) => T.slice(i.at, i.at + i.n).some((t) => t.fr !== undefined)).map((i) => { const on = T.slice(i.at, i.at + i.n); return (want(i, "max") - g * (i.n - 1) - sum(on.filter((t) => t.fr === undefined).map((t) => t.base))) / Math.max(1, sum(on.map((t) => t.fr ?? 0))); })); } } else { let on = flex; for (;;) { one = (room - G - sum(T.filter((t) => !on.includes(t)).map((t) => t.base))) / Math.max(1, sum(on.map((t) => t.fr))); const no = on.filter((t) => t.base > one * t.fr + 1e-9); if (!no.length) break; on = on.filter((t) => !no.includes(t)); if (!on.length) break; } } for (const t of flex) t.base = Math.max(t.base, one * t.fr); }
    else if (stretch && room !== null) { const auto = T.filter((t) => t.hi === "auto"), left = room - G - sum(T.map((t) => t.base)); if (left > 0 && auto.length) for (const t of auto) t.base += left / auto.length; } return T.map((t) => LU(t.base + 1e-6));
  }
  const more = (list, n, text, room, S) => { const auto = tracks(text, room, S).list; let i = 0; while (list.length < n) list.push(auto[i++ % auto.length]); return list; };
  const column_wish = (i, how) => { const k = i.k; edges(k, null); const s = sizes(k), o = outside(k); return (how === "max" ? s.max : how === "auto" && typeof k.S.minWidth !== "string" ? Math.max(sizes_min(k), k.ex) : k.S.overflowX !== "visible" && how === "auto" && k.S.width === "auto" ? k.ex : s.min) + o; }, sizes_min = (k) => num(k.S.minWidth, 0) + (k.S.boxSizing === "border-box" ? 0 : k.ex);
  function grid_sizes(b) { const S = b.S, g = gap(S.columnGap, 0); tracks.gap = g; const C = tracks(S.gridTemplateColumns, null, S), R = tracks(S.gridTemplateRows, null, S), p = cells(b, R, C); more(C.list, p.cols, S.gridAutoColumns, null, S); const items = p.kids.map((i) => { i.k.item = true; return { ...i, at: i.c, n: i.cs }; }), size = (ask) => sum(track_sizes(C.list, items, null, g, column_wish, false, ask)) + g * Math.max(0, C.list.length - 1); return { min: size("min"), max: size("max") }; }
  function lay_grid(b, iw, ih) {
    const S = b.S, X = b.b[3] + b.p[3], Y = b.b[0] + b.p[0], cg = gap(S.columnGap, iw), rg = gap(S.rowGap, ih); tracks.gap = cg; tracks.fit = false; const C = tracks(S.gridTemplateColumns, iw, S); if (tracks.fit) missing("CSS", "repeat(auto-fit)"); tracks.gap = rg; const R = tracks(S.gridTemplateRows, ih, S), p = cells(b, R, C); more(C.list, p.cols, S.gridAutoColumns, iw, S); more(R.list, p.rows, S.gridAutoRows, ih, S); for (const i of p.kids) i.k.item = true;
    const full = (v) => /^(normal|stretch)$/.test(v), cols = track_sizes(C.list, p.kids.map((i) => ({ ...i, at: i.c, n: i.cs })), iw, cg, column_wish, full(S.justifyContent)), across = (i) => sum(cols.slice(i.c, i.c + i.cs)) + cg * (i.cs - 1), just = (k) => { let a = k.S.justifySelf; if (a === "auto") a = S.justifyItems === "legacy" ? "normal" : S.justifyItems.replace(/^legacy\s+/, ""); return a.replace(/^(un)?safe\s+/, ""); }, align = (k) => { let a = k.S.alignSelf; if (a === "auto") a = S.alignItems; return a.replace(/^(un)?safe\s+/, ""); };
    // Its width in its columns; "normal" stretches all but pictures.
    const measure = (i) => { const { k } = i, W = across(i); edges(k, W); const pic = k.inner === "replaced" || k.inner === "svg", room = W - outside(k), said = width_said(k, k.S.width, W, room); i.W = W; if (pic) { if (just(k) === "stretch" && k.S.width === "auto") i.w = room; else i.w = null; return; } i.w = within(k, said ?? (full(just(k)) && k.m[1] !== null && k.m[3] !== null && !(ratio_of(k) && k.S.height !== "auto") ? room : fit(k, room)), W, room); };
    for (const i of p.kids) measure(i); const tall = (i) => { const { k } = i; lay(k, i.W, null, i.w); return k.h + (k.m[0] ?? 0) + (k.m[2] ?? 0); }, rows = track_sizes(R.list, p.kids.map((i) => ({ ...i, at: i.r, n: i.rs, src: i })), ih, rg, (i, how) => how === "auto" && typeof i.k.S.minHeight !== "string" && i.k.S.height === "auto" ? Math.max(num(i.k.S.minHeight, 0) + (i.k.S.boxSizing === "border-box" ? 0 : i.k.ey), i.k.ey) + (i.k.m[0] ?? 0) + (i.k.m[2] ?? 0) : tall(i.src), full(S.alignContent));
    const Gw = sum(cols) + cg * Math.max(0, cols.length - 1), Gh = sum(rows) + rg * Math.max(0, rows.length - 1); let [x0, xm] = spread(full(S.justifyContent) ? "start" : S.justifyContent, iw - Gw, cols.length), [y0, ym] = spread(full(S.alignContent) ? "start" : S.alignContent, (ih ?? Gh) - Gh, rows.length); if (ih === null) { y0 = ym = 0; const h = high_in(b); if (h > Gh) { if (full(S.alignContent)) { const auto = R.list.map((t, i) => t.hi === "auto" ? i : -1).filter((i) => i >= 0); for (const i of auto) rows[i] += (h - Gh) / auto.length; } else [y0, ym] = spread(S.alignContent, h - Gh, rows.length); } }
    const line = (list, g, from, extra) => { const out = [from]; for (const v of list) out.push(out.at(-1) + v + g + extra); return out; }, xs = line(cols, cg, x0, xm), ys = line(rows, rg, y0, ym);
    for (const i of p.kids) {
      const { k } = i, W = xs[i.c + i.cs] - cg - xm - xs[i.c], H = ys[i.r + i.rs] - rg - ym - ys[i.r], a = align(k), pic = k.inner === "replaced" || k.inner === "svg"; edges(k, W); const mv = (k.m[0] ?? 0) + (k.m[2] ?? 0), up = (a === "stretch" || a === "normal" && !pic) && k.S.height === "auto" && k.m[0] !== null && k.m[2] !== null && !(ratio_of(k) && a === "normal"); lay(k, W, H, i.w, up ? high(k, H - mv, H) : null);
      const put = (how, room, m0, m1) => { const left = room - (m0 ?? 0) - (m1 ?? 0); if (left > 0 && (m0 === null || m1 === null)) return m0 === null ? m1 === null ? left / 2 : left : m0; return (m0 ?? 0) + (/^(center)$/.test(how) ? left / 2 : /^(end|flex-end|right|self-end)$/.test(how) ? left : 0); }; if (/baseline/.test(a)) missing("CSS", "baselines in a grid"); k.x = X + LU(xs[i.c] + put(just(k), W - k.w, k.m[3], k.m[1])); k.y = Y + LU(ys[i.r] + put(a, H - k.h, k.m[0], k.m[2]));
    }
    b.lines_of = { xs, ys, cg: cg + xm, rg: rg + ym, X, Y }; for (const k of b.kids) if (k.out) k.still = [X, Y, "grid", iw, ih ?? Gh, b]; const f = [...p.kids].sort((m, n) => m.r - n.r || m.c - n.c)[0]?.k; if (f) b.base = b.last = f.y + (f.base ?? f.h); return Gh;
  }

  // ---- Tables (CSS 2, 17) ----
  function table_plan(b) {
    if (b.plan?.keep === keep) return b.plan; const S = b.S, joined = S.borderCollapse === "collapse", rows = []; const groups = b.kids.filter((g) => !g.out); const rank = (g) => g.S.display === "table-header-group" ? 0 : g.S.display === "table-footer-group" ? 2 : 1; groups.sort((p, q) => rank(p) - rank(q)); for (const g of groups) for (const r of g.kids) if (!r.out) rows.push(r); const taken = [], list = []; let cols = 0;
    rows.forEach((r, y) => { let x = 0; for (const c of r.kids) { if (c.out) continue; while (taken[y]?.[x]) x++; const cs = +c.node?.getAttribute?.("colspan") || 1, rs = +c.node?.getAttribute?.("rowspan") || 1; for (let j = y; j < y + rs; j++) for (let i = x; i < x + cs; i++) (taken[j] ??= [])[i] = true; list.push({ c, r: y, x, cs, rs: Math.min(rs, rows.length - y) }); x += cs; cols = Math.max(cols, x); } });
    // Borders that are one: the widest wins, half of it lies on either side.
    if (joined) { const line = (n, s) => n.S[`border${s}Style`] === "none" || n.S[`border${s}Style`] === "hidden" ? 0 : n.S[`border${s}Width`], find = (y, x) => list.find((k) => y >= k.r && y < k.r + k.rs && x >= k.x && x < k.x + k.cs); for (const k of list) { const near = [find(k.r - 1, k.x), find(k.r, k.x + k.cs), find(k.r + k.rs, k.x), find(k.r, k.x - 1)]; k.edge = SIDE.map((s, i) => { const o = near[i], other = SIDE[(i + 2) % 4], row = rows[i === 2 ? k.r + k.rs - 1 : k.r], cand = [[line(k.c, s), k.c, s]]; if (o) cand.push([line(o.c, other), o.c, other]); else cand.push([line(b, s), b, s]); if (i === 0 || i === 2) { cand.push([line(row, s), row, s]); const next = rows[i === 0 ? k.r - 1 : k.r + k.rs]; if (next) cand.push([line(next, other), next, other]); } else if (!o) cand.push([line(row, s), row, s]); return cand.reduce((m, c) => c[0] > m[0] ? c : m); }); k.c.collapsed = k.edge.map(([w]) => w / 2); k.c.edge = k.edge; } b.collapsed = SIDE.map((s, i) => Math.max(0, ...list.filter((k) => i === 0 ? k.r === 0 : i === 2 ? k.r + k.rs === rows.length : i === 1 ? k.x + k.cs === cols : k.x === 0).map((k) => k.edge[i][0] / 2))); }
    const h = joined ? 0 : num(S.webkitBorderHorizontalSpacing, 0), v = joined ? 0 : num(S.webkitBorderVerticalSpacing, 0); return b.plan = { groups, rows, list, cols, h, v, joined, keep };
  }
  // For every column the least and the most, and a share if one is asked for.
  function column_wishes(b) { const p = table_plan(b), out = Array.from({ length: p.cols }, () => ({ min: 0, max: 0, set: null, share: null })); for (const k of [...p.list].sort((m, n) => m.cs - n.cs)) { edges(k.c, null); const s = sizes(k.c), W = k.c.S.width; if (k.cs === 1) { const o = out[k.x]; o.min = Math.max(o.min, s.min); o.max = Math.max(o.max, s.max); if (typeof W === "number") { o.set = Math.max(o.set ?? 0, given(k.c, W, null, true)); o.max = Math.max(o.min, o.set); } else if (typeof W === "function" && W.share) o.share = Math.max(o.share ?? 0, W.share[1]); } else { const on = out.slice(k.x, k.x + k.cs), g = p.h * (k.cs - 1); for (const key of ["min", "max"]) { const lack = s[key] - g - sum(on.map((o) => o[key])), all = sum(on.map((o) => o.max)); if (lack > 0) for (const o of on) o[key] += all ? lack * o.max / all : lack / on.length; } } } return out; }
  function table_sizes(b) { const p = table_plan(b), w = column_wishes(b), g = p.h * (p.cols + 1); edges(b, null); const min = sum(w.map((c) => c.min)) + g; let max = sum(w.map((c) => c.max)) + g; for (const c of w) if (c.share) max = Math.max(max, c.max / c.share + g); return { min, max: Math.max(min, max) }; }
  function lay_table(b, iw, ih) {
    const p = table_plan(b), w = column_wishes(b), X = b.b[3] + b.p[3], Y = b.b[0] + b.p[0], room = iw - p.h * (p.cols + 1); let size;
    if (b.S.tableLayout === "fixed" && b.S.width !== "auto") { const first = p.list.filter((k) => k.r === 0), said = Array(p.cols).fill(null); for (const k of first) { const v = width_said(k.c, k.c.S.width, room, null); if (v !== null) for (let i = 0; i < k.cs; i++) said[k.x + i] = v / k.cs; } const left = room - sum(said.map((v) => v ?? 0)), n = said.filter((v) => v === null).length; size = said.map((v) => v ?? Math.max(0, left / n)); }
    else { const min = sum(w.map((c) => c.min)), max = sum(w.map((c) => c.max)); if (w.some((c) => c.share)) { const taken = w.map((c) => c.share ? Math.max(c.min, c.share * room) : null), left = room - sum(taken.map((v) => v ?? 0)), rest = w.filter((c) => !c.share), all = sum(rest.map((c) => c.max)); size = w.map((c, i) => taken[i] ?? (all ? Math.max(c.min, left * c.max / all) : left / rest.length)); } else if (room >= max) { const free = w.filter((c) => c.set === null), on = free.length ? free : w, all = sum(on.map((c) => c.max)); size = w.map((c) => c.max + (on.includes(c) ? all ? (room - max) * c.max / all : (room - max) / on.length : 0)); } else { const k = max > min ? (room - min) / (max - min) : 0; size = w.map((c) => c.min + (c.max - c.min) * Math.max(0, k)); } }
    const xs = [p.h]; for (const v of size) xs.push(xs.at(-1) + LU(v) + p.h); const tall = p.rows.map((r) => { edges(r, iw); return given(r, r.S.height, null, false) ?? 0; }), base = p.rows.map(() => 0);
    for (const k of [...p.list].sort((m, n) => m.rs - n.rs)) { const { c } = k, W = xs[k.x + k.cs] - p.h - xs[k.x]; k.W = W; c.item = true; edges(c, iw); k.own = tall_free(c, iw, null, W); k.h = Math.max(k.own, given(c, c.S.height, null, false) ?? 0); k.base = c.base ?? k.own - c.b[2] - c.p[2]; if (k.rs === 1 && valign(c) === "baseline") base[k.r] = Math.max(base[k.r], k.base); } for (const k of [...p.list].sort((m, n) => m.rs - n.rs)) { const need = k.rs === 1 && valign(k.c) === "baseline" ? base[k.r] + k.h - k.base : k.h, have = sum(tall.slice(k.r, k.r + k.rs)) + p.v * (k.rs - 1); if (need > have) tall[k.r + k.rs - 1] += need - have; }
    const ys = [p.v]; let whole_ = sum(tall) + p.v * (tall.length + 1); const h = ih ?? high_in(b); if (h > whole_ && tall.length) { const add = h - whole_, all = sum(tall); tall.forEach((v, i) => { tall[i] = v + (all ? add * v / all : add / tall.length); }); whole_ = h; } for (const v of tall) ys.push(ys.at(-1) + v + p.v);
    for (const k of p.list) { const { c } = k, H = ys[k.r + k.rs] - p.v - ys[k.r]; lay(c, iw, null, k.W, k.own); const v = valign(c), down = v === "middle" ? LU((H - k.own) / 2) : v === "bottom" ? H - k.own : v === "baseline" && k.rs === 1 ? base[k.r] - k.base : 0; c.h = H; c.down = down; for (const q of c.words ? [] : c.kids) q.y += down; if (c.words) shift(c, down); c.done = null; c.x = xs[k.x]; c.y = 0; }
    let n = 0; for (const g of p.groups) { edges(g, iw); const from = n; g.x = X; g.y = Y + ys[n]; g.w = iw; for (const r of g.kids) { if (r.out) continue; r.x = 0; r.y = ys[n] - ys[from]; r.w = iw; r.h = tall[n++]; } g.h = n > from ? ys[n] - p.v - ys[from] : 0; } if (p.rows.length) b.base = b.last = Y + ys[0] + base[0]; return whole_;
  }
  const valign = (c) => /^(top|middle|bottom)$/.test(c.S.verticalAlign) ? c.S.verticalAlign : "baseline";
  const shift = (b, d) => { if (!d) return; for (const l of b.lines) l.move(l.y + d); if (b.base !== null) { b.base += d; b.last += d; } };

  // ---- Lines that run from top to bottom: laid out as if they ran across, and turned when they are drawn ----
  const turned = (b) => b.S.writingMode !== "horizontal-tb" && b.inner !== "inline" && (!b.up || mode_of(b.up) !== b.S.writingMode), mode_of = (b) => b.S.writingMode;
  function lay_turned(b, H, fh, ch) {
    const { S } = b, back = S.writingMode === "vertical-rl", four = [b.b, b.p]; if (!/^vertical-(rl|lr)$/.test(S.writingMode) || b.inner !== "flow" || !b.words) missing("CSS", `writing-mode: ${S.writingMode} here`); if (gather(b).items.some((i) => i.kind === "block")) missing("CSS", "a block in a line from top to bottom");
    const turn = ([t, r, d, l]) => back ? [r, d, l, t] : [l, d, r, t]; b.b = turn(b.b); b.p = turn(b.p); const room = (ch ?? page.view?.[1] ?? window.innerHeight) - b.ey, span = H !== null ? H - b.ey : Math.min(word_sizes(b).max, Math.max(word_sizes(b).min, room)), deep = lay_in(b, span, null);
    [b.b, b.p] = four; b.h = H ?? high(b, span + b.ey, ch); if (S.width === "auto" && b.w > deep + b.ex) b.w = deep + b.ex; b.turned = { back }; b.through = false; b.base = b.last = null;
    // From here on the boxes lie as they are seen; letters stay as they were laid out, and are turned when they are drawn.
    for (const l of b.lines) { const flip = (y, h) => back ? b.w - y - h : l.y + l.h - (y - l.y) - h; for (const p of l.pieces) { [p.x, p.y, p.w, p.h] = [flip(p.y, p.h), p.x, p.h, p.w]; p.tall = true; } for (const f of l.frags) if (f.box) { const k = f.box; [k.x, k.y] = [flip(k.y, k.w), k.x]; } } return b;
  }

  // ---- What is taken out of the lines and put down by its own (position: absolute and fixed) ----
  const holds = (b, fixed) => { const S = b.S; return S.transform !== "none" || S.translate !== "none" || S.rotate !== "none" || S.scale !== "none" || S.perspective !== "none" || S.filter !== "none" || S.backdropFilter !== "none" || /\b(transform|perspective|filter|translate|rotate|scale)\b/.test(S.willChange) || /\b(strict|content|paint|layout)\b/.test(S.contain) || S.transformStyle === "preserve-3d" || !fixed && S.position !== "static"; };
  // Where a box lies in one above it.
  const place_in = (b, to) => { let x = 0, y = 0; for (let k = b; k !== to; k = k.home ?? k.up) { x += k.x + (k.dx ?? 0); y += k.y + (k.dy ?? 0); } return [x, y]; };
  function lay_out(b, root) {
    const S = b.S; let home = b.up; while (home && !holds(home, S.position === "fixed")) home = home.up; let ox, oy, W, H; const flow = b.home ?? b.up;
    if (!home) { ox = oy = 0; W = root.view[0]; H = root.view[1]; const [ux, uy] = place_in(flow, null); ox -= ux; oy -= uy; } else if (home.inner === "inline") { const p = home.pieces, f = p[0], l = p.at(-1), [hx, hy] = place_in(home.home, flow.home ?? null), [fx, fy] = place_in(flow, flow.home ?? null); ox = hx + f.x + home.b[3] - fx; oy = hy + f.y + home.b[0] - fy; W = l.x + l.w - home.b[1] - f.x - home.b[3]; H = l.y + l.h - home.b[2] - f.y - home.b[0]; } else { edges_kept(home); const [hx, hy] = place_in(home, null), [ux, uy] = place_in(flow, null); ox = hx + home.b[3] - ux; oy = hy + home.b[0] - uy; W = home.w - home.b[1] - home.b[3]; H = home.h - home.b[0] - home.b[2]; }
    if (home?.inner === "grid" && b.up === home && [S.gridRowStart, S.gridRowEnd, S.gridColumnStart, S.gridColumnEnd].some((v) => v !== "auto")) missing("CSS", "position: absolute in a named place of a grid");
    edges(b, W); const { inner } = b, pic = inner === "replaced" || inner === "svg", T = num(S.top, H), R = num(S.right, W), F = num(S.bottom, H), L = num(S.left, W), still = b.still ?? [0, 0, "block", W]; if (L === null && R === null && b.up && rtl(b.up)) missing("CSS", "position: absolute without left or right in a box from right to left"); let [sx, sy] = still; sx -= ox; sy -= oy;
    let mw = (b.m[1] ?? 0) + (b.m[3] ?? 0), mh = (b.m[0] ?? 0) + (b.m[2] ?? 0), w, h = null; const roomw = L !== null && R !== null ? W - L - R - mw : (L !== null ? W - L : R !== null ? W - R : W - sx) - mw, said = pic ? null : given(b, S.height, H, false), a = ratio_of(b);
    if (pic) [w, h] = picture_size(b, W, H, W - (L ?? 0) - (R ?? 0)); else { h = said !== null ? high(b, said, H) : T !== null && F !== null && !/content$/.test(S.height) && !(a && S.width !== "auto") ? high(b, H - T - F - mh, H) : null; w = width_said(b, S.width, W, roomw); if (w === null) w = a && h !== null ? LU((h - b.ey) * a.r) + b.ex : L !== null && R !== null ? roomw : inner === "table" || b.turnedw ? fit(b, roomw) : turned(b) ? roomw : fit(b, Math.max(0, roomw)); w = within(b, w, W, roomw); }
    b.done = null; lay(b, W, H, w, h); if (b.turned && S.width === "auto") w = b.w;
    const solve = (s, e, size, m0, m1, room, stay, how) => { if (s !== null && e !== null) { const left = room - s - e - size; if (m0 === null && m1 === null) return s + (left > 0 || how === "y" ? left / 2 : 0); if (m0 === null) return s + left - m1; if (m1 === null) return s + m0; return s + m0; } if (s !== null) return s + (m0 ?? 0); if (e !== null) return room - e - size - (m1 ?? 0); return stay + (m0 ?? 0); };
    if (still[5] && (L === null && R === null || T === null && F === null)) { const f = still[5], G = f.S, own = (v, all) => { v = v === "auto" ? all : v; return v.replace(/^(un)?safe\s+/, ""); }, iw = f.w - f.ex, ih = f.h - f.ey, by = (how, left) => /^center$/.test(how) ? left / 2 : /^(end|flex-end|right|self-end)$/.test(how) ? left : /^space-(around|evenly)$/.test(how) ? left / 2 : 0, mx = iw - b.w - mw, my = ih - b.h - mh, ai = own(S.alignSelf, G.alignItems); if (f.inner === "flex") { const back = G.flexDirection.endsWith("reverse"), j = by(G.justifyContent, 1), J = (left) => back && /^(normal|flex-start)$/.test(G.justifyContent) ? left : left * j; if (still[2] === "flex-row") { sx += J(mx); sy += by(ai, my); } else { sy += J(my); sx += by(ai, mx); } } else { sx += by(own(S.justifySelf, G.justifyItems), mx); sy += by(ai, my); } }
    b.x = ox + LU(solve(home && rtl(home) && R !== null && S.width !== "auto" && b.m[1] !== null && b.m[3] !== null ? null : L, R, b.w, b.m[3], b.m[1], W, sx, "x")); b.y = oy + LU(solve(T, F, b.h, b.m[0], b.m[2], H, sy, "y")); b.home = b.home ?? null; b.held = home;
  }
  const edges_kept = (b) => { if (!b.b) edges(b, 0); };
  // position: relative.
  function nudge(b) { const S = b.S; b.dx = b.dy = 0; if (S.position !== "relative") return; let up = b.home ?? b.up; const W = up ? up.w - up.ex : 0, H = up ? up.ih ?? null : null, L = num(S.left, W), R = num(S.right, W), T = num(S.top, H), F = num(S.bottom, H); b.dx = up && rtl(up) && R !== null ? -R : L ?? (R === null ? 0 : -R); b.dy = T ?? (F === null ? 0 : -F); }

  // ---- The whole page ----
  let page = null, stamp = -1;
  const every = (b, f) => { f(b); for (const k of b.kids) if (k instanceof Box) every(k, f); };
  function tree() {
    const root = document.documentElement; inside.current_sheets(); each_style(root); if (page && stamp === inside.places) { return page; }
    stamp = inside.places; keep++; quoted = 0; counters.clear(); const S = styled(root); for (const n of inside.walk(document)) { n.$box = undefined; n.$pseudo = undefined; } page = box_for(root, S, null, true); if (!page) return null; const [w, h] = [window.innerWidth, window.innerHeight]; page.view = [w, h];
    lay(page, w, h); page.x = page.m[3] ?? 0; page.y = whole(page.st); const outs = []; every(page, (b) => { nudge(b); if (b.out) outs.push(b); }); for (const b of outs) { lay_out(b, page); every(b, (k) => { if (k !== b) nudge(k); }); } return page;
  }
  // All styles are looked at once, so that what an element's style changes is known before anything is measured.
  function each_style(n) { const S = styled(n); if (S.display === "none") return; if (n.localName === "svg" && n.namespaceURI === SVG) return; for (const k of n.$kids) if (k.nodeType === 1) each_style(k); }
  inside.tree = tree; inside.Box = Box;

  // ---- What scripts ask ----
  // The border's box of an element beside its page, without transforms: [x, y, width, height]; for one in lines all of its pieces.
  const flat = (b) => { if (b.inner === "inline") { const p = b.pieces ?? []; if (!p.length) return [0, 0, 0, 0]; const [hx, hy] = place_in(b.home, null), x = Math.min(...p.map((q) => q.x)), y = Math.min(...p.map((q) => q.y)); return [hx + x + (b.dx ?? 0), hy + y + (b.dy ?? 0), Math.max(...p.map((q) => q.x + q.w)) - x, Math.max(...p.map((q) => q.y + q.h)) - y]; } return [...place_in(b, null), b.w, b.h]; };
  inside.flat = flat; inside.place_in = place_in;
  const NIL = [0, 0, 0, 0];
  inside.box = (n, what) => {
    if (!n.isConnected) return what === "parent" ? null : what === "seen" ? false : NIL; tree(); const b = n.$box; if (n.namespaceURI === SVG && (!b || b.inner !== "svg") && n.localName !== "svg") return what === "seen" ? true : inside.svg_box(n); if (!b) return what === "parent" ? null : what === "seen" ? false : NIL; if (what === "seen") return b.S.visibility === "visible" || true; const r = flat(b);
    if (what === "border") return r; if (what === "client") return inside.on_screen(b, r); if (what === "padding") return b.inner === "inline" ? NIL : [b.b[3], b.b[0], n === document.documentElement ? window.innerWidth : b.w - b.b[1] - b.b[3], n === document.documentElement ? window.innerHeight : b.h - b.b[0] - b.b[2]]; if (what === "content") return [0, 0, b.w - b.ex, b.h - b.ey];
    if (what === "scroll") { let w = b.w - b.b[1] - b.b[3], h = b.h - b.b[0] - b.b[2]; const [X, Y] = place_in(b, null); every(b, (k) => { if (k === b) return; const [x, y, kw, kh] = flat(k); w = Math.max(w, x + kw - X - b.b[3]); h = Math.max(h, y + kh - Y - b.b[0]); }); every(b, (k) => { for (const l of k.lines ?? []) { const [x, y] = place_in(k, null); w = Math.max(w, x + l.x + l.w - X - b.b[3]); h = Math.max(h, y + l.y + l.h - Y - b.b[0]); } }); return [0, 0, w, h]; }
    let up = n.parentNode; if (b.S.position !== "fixed") while (up?.nodeType === 1 && up !== document.body && !(up.$box && (holds(up.$box, false) || /^(td|th|table)$/.test(up.localName)))) up = up.parentNode; else up = null; if (what === "parent") return up?.nodeType === 1 ? up : null; if (!up?.$box || up === document.body && !holds(up.$box, false)) return r; const o = flat(up.$box); return [r[0] - o[0] - up.$box.b[3], r[1] - o[1] - up.$box.b[0], r[2], r[3]];
  };
  inside.boxes = (n) => { tree(); const b = n.$box; if (!b) return []; if (b.inner !== "inline") return [inside.on_screen(b, flat(b))]; const [x, y] = place_in(b.home, null); return b.pieces.map((p) => inside.on_screen(b, [x + p.x, y + p.y, p.w, p.h])); };
  // Where a stretch of text lies, line by line.
  inside.range_boxes = (r) => {
    tree(); const n = r.startContainer; if (n !== r.endContainer) missing("Range", "over more than one text"); if (n.nodeType === 1) return [...n.$kids.slice(r.startOffset, r.endOffset)].flatMap((k) => k.nodeType === 1 ? inside.boxes(k) : k.nodeType === 3 ? inside.range_boxes({ startContainer: k, endContainer: k, startOffset: 0, endOffset: k.length }) : []); const out = []; let b = n.parentNode.$box; if (!b) return out; const home = b.words ? b : b.home ?? b.kids.find((k) => k.words && k.kids.some((q) => q.node === n)); if (!home) return out; const [hx, hy] = place_in(home, null);
    for (const l of home.lines ?? []) for (const f of l.frags) if (f.node === n && f.text) { const map = f.item.map, own = (i) => { const k = i - f.item.from + f.item.at; return map ? map[k] ?? n.length : k; }; let a = 0; while (a < f.text.length && own(f.from + a) < r.startOffset) a++; let z = a; while (z < f.text.length && own(f.from + z) < r.endOffset) z++; if (z <= a) continue; const x0 = shaped(f.S, f.text.slice(0, a))[0], x1 = shaped(f.S, f.text.slice(0, z))[0], [up, down] = font_of(f.S).at; out.push(inside.on_screen(home, [hx + f.x + x0, hy + f.y - up, x1 - x0, up + down])); } return out;
  };
  inside.inner_text = (n) => { if (!n.isConnected) return n.textContent; tree(); const b = n.$box; if (!b) return n.textContent; const go = (k) => k.words ? gather(k).all.replaceAll(TEXT, "").trim() : k.kids.filter((q) => q instanceof Box).map(go).join("\n"); return b.inner === "inline" ? n.textContent : go(b); };
})();

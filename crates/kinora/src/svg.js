// SVG: shapes, words, groups, gradients, cut-outs and filters, as Blink draws them (svg_shape_painter.cc, layout_svg_*.cc, svg_fe_*.cc, filter_effect_builder.cc).
(() => {
  const window = globalThis, inside = window.__inside, { missing, SVG, words, value_of, read_colour, Way, snap, font_of } = inside;
  const now = inside.now_of, F = Math.fround, said = (n, k) => n.$attrs?.get(k) ?? null, nums = (t) => (t ?? "").match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi)?.map(Number) ?? [];
  const px = (v, of) => typeof v === "number" ? v : typeof v === "function" ? v(of) : 0, address = (t) => { const m = /^url\(\s*(["']?)([^]*?)\1\s*\)/i.exec(t.trim()); return m ? m[2] : null; };
  const named = (a, from) => { if (!a) return null; if (!a.startsWith("#")) { const i = a.indexOf("#"); if (i < 0 || a.slice(0, i) !== location.href.replace(/#.*/, "")) return missing("SVG", `a part of another file: ${a.slice(0, 60)}`); a = a.slice(i); } const id = decodeURIComponent(a.slice(1)); return (from?.isConnected === false ? inside.walk && [...inside.walk(from.getRootNode())].find((k) => k.nodeType === 1 && said(k, "id") === id) : document.getElementById(id)) ?? null; };
  // A length: a plain number is in the units of the drawing, a share is one of the size of what is seen.
  const len = (t, S, of) => { if (t === null || t === "") return null; t = t.trim(); if (/\bvar\(/i.test(t)) missing("SVG", `var() in an attribute: ${t}`); if (/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t)) return F(+t); const v = value_of(t, S); return v === undefined ? null : px(v, of); };
  const across = (V) => Math.hypot(V.w, V.h) / Math.SQRT2;
  // What an element says about its place: in CSS, or as an attribute.
  const part = (n, S, k, of) => { if (S.$said.has(k)) { const v = S[k]; if (v !== "auto") return px(v, of); return null; } return len(said(n, k), S, of); };
  const T2 = (m) => [m.a, m.b, m.c, m.d, m.e, m.f], M = (...a) => new DOMMatrix(a);

  // ---- Where things are ----
  // A list of moves in the attribute's own language.
  const moved = new Map();
  function moves(text) {
    let m = moved.get(text); if (m) return m; m = new DOMMatrix(); let rest = text.trim();
    // One that is wrong anywhere counts for nothing.
    const N = "[-+]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[-+]?\\d+)?", J = "(?:\\s*,\\s*|\\s+|(?=[-+.]))", few = (n) => `${N}(?:${J}${N}){${n}}`, one = `(?:(?:translate|scale)\\s*\\(\\s*${few("0,1")}|rotate\\s*\\(\\s*(?:${few(2)}|${N})|skew[XY]\\s*\\(\\s*${N}|matrix\\s*\\(\\s*${few(5)})\\s*\\)`; if (rest && !new RegExp(`^${one}(?:[\\s,]*${one})*$`, "i").test(rest)) rest = "";
    for (let one; one = /^[\s,]*(\w+)\s*\(([^)]*)\)/.exec(rest); rest = rest.slice(one[0].length)) { const a = nums(one[2]); switch (one[1]) { case "translate": m.translateSelf(a[0], a[1] ?? 0); break; case "scale": m.scaleSelf(a[0], a[1] ?? a[0]); break; case "rotate": m.translateSelf(a[1] ?? 0, a[2] ?? 0).rotateSelf(0, 0, a[0]).translateSelf(-(a[1] ?? 0), -(a[2] ?? 0)); break; case "skewX": m.skewXSelf(a[0]); break; case "skewY": m.skewYSelf(a[0]); break; case "matrix": m.multiplySelf(M(...a)); break; default: missing("SVG", `transform: ${one[1]}`); } }
    if (moved.size > 5000) moved.clear(); moved.set(text, m); return m;
  }
  function turn_of(n, S, V) {
    const css = ["translate", "rotate", "scale"].some((k) => S[k] !== "none"), own = S.$said.has("transform"), t = own ? null : said(n, "transform") ?? said(n, "gradientTransform"); if (!S.$said.has("transform-origin") && said(n, "transform-origin")) missing("SVG", "transform-origin"); if (!css && (!own || S.transform === "none")) { if (!t || !S.$said.has("transform-origin")) return t ? moves(t) : null; } if (S.perspective !== "none" || /3d|[xyw]z?\(.*(rotate[xy]|perspective)|rotate[xy]|translatez|perspective/i.test(own ? S.transform : "")) missing("SVG", "a part that turns in space");
    const fill = /^(fill|content)-box$/.test(S.transformBox), box = fill || /^(stroke|border)-box$/.test(S.transformBox) ? extent(n, S, V) ?? [0, 0, 0, 0] : [0, 0, V.w, V.h]; if (/^(stroke|border)-box$/.test(S.transformBox)) missing("SVG", `transform-box: ${S.transformBox}`);
    const turned = t ? { transform: `matrix(${T2(moves(t)).join(", ")})` } : null, like = S.$said.has("transform-origin") ? turned ? beside(S, turned) : S : beside(S, { transformOrigin: "0px 0px", ...turned }), m = inside.move_of(like, box[2], box[3]) ?? new DOMMatrix(), all = fill ? M(1, 0, 0, 1, box[0], box[1]).multiply(m).multiply(M(1, 0, 0, 1, -box[0], -box[1])) : m; return all;
  }
  const beside = (S, more) => new Proxy(S, { get: (o, k) => k in more ? more[k] : o[k] });
  // How a picture of its own size lies in a box (preserveAspectRatio).
  function fit(how, [vx, vy, vw, vh], W, H) {
    const [at = "xMidYMid", cut] = (how ?? "").trim().split(/\s+/).filter((t) => t && t !== "defer"); if (at === "none") return M(W / vw, 0, 0, H / vh, -vx * W / vw, -vy * H / vh); const k = Math[cut === "slice" ? "max" : "min"](W / vw, H / vh), m = /^x(Min|Mid|Max)Y(Min|Mid|Max)$/.exec(at) ?? [, "Mid", "Mid"], s = { Min: 0, Mid: .5, Max: 1 };
    return M(k, 0, 0, k, (W - vw * k) * s[m[1]] - vx * k, (H - vh * k) * s[m[2]] - vy * k);
  }
  const view_box = inside.view_box = (n) => { const v = nums(said(n, "viewBox")); return v.length === 4 && v[2] >= 0 && v[3] >= 0 ? v : null; };

  // ---- Shapes ----
  const paths = new Map(), path = (d) => { let p = paths.get(d); if (!p) { if (paths.size > 3000) paths.clear(); paths.set(d, p = new window.Path2D(d)); } return p; };
  const KINDS = /^(path|rect|circle|ellipse|line|polyline|polygon)$/;
  // { way, box: for what is a plain rectangle, round: for an ellipse, its box }, or null for nothing.
  function outline(n, S, V) {
    const at = (k, of) => part(n, S, k, of) ?? 0, way = new Way();
    switch (n.localName) {
      case "path": { let d = said(n, "d"); if (S.$said.has("d")) d = S.d === "none" ? null : /^path\(\s*(["'])([^]*)\1\s*\)$/i.exec(S.d)?.[2] ?? missing("SVG", `d: ${S.d.slice(0, 40)}`); if (!d) return null; const p = path(d); return p.v.length ? { way: p } : null; }
      case "rect": {
        const w = Math.max(0, S.$said.has("width") ? part(n, S, "width", V.w) ?? 0 : at("width", V.w)), h = Math.max(0, at("height", V.h)), x = at("x", V.w), y = at("y", V.h); if (!(w > 0 && h > 0)) return null; let rx = part(n, S, "rx", V.w), ry = part(n, S, "ry", V.h); rx ??= ry ?? 0; ry ??= rx; rx = Math.min(Math.max(0, rx), w / 2); ry = Math.min(Math.max(0, ry), h / 2);
        if (rx && ry) { way.roundRect(x, y, w, h, [{ x: rx, y: ry }]); return { way, round: [rx, ry], extent: [x, y, w, h] }; } way.rect(x, y, w, h); return { way, box: [x, y, w, h], extent: [x, y, w, h] };
      }
      case "circle": case "ellipse": { const x = at("cx", V.w), y = at("cy", V.h); let rx, ry; if (n.localName === "circle") rx = ry = at("r", across(V)); else { rx = part(n, S, "rx", V.w); ry = part(n, S, "ry", V.h); rx ??= ry ?? 0; ry ??= rx; } if (!(rx > 0 && ry > 0)) return null; way.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); way.closePath(); return { way, round: [rx, ry], extent: [x - rx, y - ry, 2 * rx, 2 * ry] }; }
      case "line": way.moveTo(at("x1", V.w), at("y1", V.h)); way.lineTo(at("x2", V.w), at("y2", V.h)); way.settle(); return { way, line: true };
      default: { const p = nums(said(n, "points")); if (p.length < 2) return null; for (let i = 0; i + 1 < p.length; i += 2) if (i) way.lineTo(p[i], p[i + 1]); else way.moveTo(p[0], p[1]); if (n.localName === "polygon") way.closePath(); way.settle(); return { way }; }
    }
  }
  // exact: as Chrome measures a <path> for a script; what lies along a path goes by Skia's measure, which is a little coarser.
  const measured = (way, at = [], exact = way instanceof window.Path2D) => { const list = [exact ? 1 : 0, at.length, ...at]; way.write({ put: (...a) => list.push(...a), all: (v) => { for (const x of v) list.push(x); } }, 0); return native.measure(new Float32Array(list)); };
  inside.measured = measured;
  const lengths = new WeakMap();
  const about = (way) => { let v = lengths.get(way); if (!v) lengths.set(way, v = measured(way)); return v; };
  const shape_box = (s) => { if (s.extent) return s.extent; const [, l, t, r, b] = about(s.way); return [l, t, r - l, b - t]; };
  const joined = (a, b) => { if (!a) return b; if (!b) return a; const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]); return [x, y, Math.max(a[0] + a[2], b[0] + b[2]) - x, Math.max(a[1] + a[3], b[1] + b[3]) - y]; };
  const through = (m, [x, y, w, h]) => { const p = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([a, b]) => [m.a * a + m.c * b + m.e, m.b * a + m.d * b + m.f]), l = Math.min(...p.map((q) => q[0])), t = Math.min(...p.map((q) => q[1])); return [l, t, Math.max(...p.map((q) => q[0])) - l, Math.max(...p.map((q) => q[1])) - t]; };
  const GROUPS = /^(g|a|svg|switch|use|symbol)$/, shown = (n) => n.nodeType === 1 && n.namespaceURI === SVG && now(inside.styled(n)).display !== "none";
  // The box around what an element holds, in its own units (getBBox).
  function extent(n, S, V) {
    if (KINDS.test(n.localName)) { const s = outline(n, S, V); return s && shape_box(s); }
    if (n.localName === "text") { const t = written(n, S, V, 1); return t.box; } if (n.localName === "image") return [part(n, S, "x", V.w) ?? 0, part(n, S, "y", V.h) ?? 0, part(n, S, "width", V.w) ?? n.$image?.width ?? 0, part(n, S, "height", V.h) ?? n.$image?.height ?? 0];
    if (!GROUPS.test(n.localName)) return null; let all = null; const [m, W] = n.localName === "svg" && n.parentNode?.namespaceURI === SVG ? nested(n, S, V) : [null, V]; for (const k of kids(n, S, V)) { if (!shown(k)) continue; const T = now(inside.styled(k)), b = extent(k, T, W); if (!b) continue; let t = turn_of(k, T, W); if (k.localName === "svg" ) t = (t ?? new DOMMatrix()).multiply(nested(k, T, W)[0]); all = joined(all, t ? through(t, b) : b); } void m; return all;
  }
  // What an element shows: its children, or a copy of what it points at.
  function kids(n, S, V) {
    if (n.localName === "switch") { const k = n.$kids.find((k) => k.nodeType === 1 && !["requiredExtensions", "systemLanguage"].some((a) => said(k, a) !== null)); return k ? [k] : []; } if (n.localName !== "use") return n.$kids; const from = named(said(n, "href"), n); if (!from) return [];
    if (n.$copy_of?.from !== from || n.$copy_of.at !== inside.places) { for (let p = n; p; p = p.parentNode) if (p === from) return []; const copy = from.cloneNode(true), alike = (a, b) => { if (a.nodeType === 1) a.$like = b.$like ?? b; a.$kids.forEach((k, i) => alike(k, b.$kids[i])); }, g = inside.made("g", SVG); g.parentNode = n; g.$kids = [copy]; copy.parentNode = g; alike(copy, from); g.setAttribute("transform", `translate(${part(n, S, "x", V.w) ?? 0} ${part(n, S, "y", V.h) ?? 0})`); if (/^(svg|symbol)$/.test(copy.localName)) { for (const k of ["width", "height"]) if (said(n, k)) copy.setAttribute(k, said(n, k)); if (copy.localName === "symbol") { const s = inside.made("svg", SVG); for (const [k, v] of copy.$attrs ?? []) s.setAttribute(k, v); s.$kids = copy.$kids; for (const k of s.$kids) k.parentNode = s; s.parentNode = g; g.$kids = [s]; } } n.$copy_of = { from, at: inside.places, g }; }
    return [n.$copy_of.g];
  }
  // An <svg> in an <svg>: where its units go and how large what it shows is.
  function nested(n, S, V) { const x = part(n, S, "x", V.w) ?? 0, y = part(n, S, "y", V.h) ?? 0, w = len(said(n, "width"), S, V.w) ?? V.w, h = len(said(n, "height"), S, V.h) ?? V.h, v = view_box(n), m = M(1, 0, 0, 1, x, y); return v && v[2] && v[3] ? [m.multiply(fit(said(n, "preserveAspectRatio"), v, w, h)), { w: v[2], h: v[3] }, [x, y, w, h]] : [m, { w, h }, [x, y, w, h]]; }

  // ---- Colours ----
  const SPREAD = { reflect: 2, repeat: 1 };
  // What lines and areas are painted with: a colour's text, the numbers of a brush, or null. box: of the shape; units: a matrix that is on top of the brush's.
  function ink(text, S, V, box, units, g) {
    const a = address(text); if (a === null) return /^none$/i.test(text) ? null : /^context-(fill|stroke)$/i.test(text) ? context && !/^url/i.test(context[/fill/i.test(text) ? "fill" : "stroke"]) ? ink(context[/fill/i.test(text) ? "fill" : "stroke"], context, V, box, units, g) : context ? missing("SVG", text) : null : /^currentcolor$/i.test(text) ? S.color : text;
    const other = text.slice(text.indexOf(")", text.indexOf(a) + a.length) + 1).trim(), server = named(a, S.$of); if (!server) return other ? ink(other, S, V, box, units, g) : null; if (server.localName === "pattern") return pattern(server, S, V, box, units, g) ?? (other ? ink(other, S, V, box, units, g) : null); if (!/^(linear|radial)Gradient$/.test(server.localName)) return other ? ink(other, S, V, box, units, g) : null;
    const line = [server]; for (let n = server, k; (k = said(n, "href")) && (n = named(k, n)) && !line.includes(n);) line.push(n); const get = (k) => { for (const n of line) { const v = said(n, k); if (v !== null) return v; } return null; }, with_stops = line.find((n) => n.$kids.some((k) => k.localName === "stop"));
    const stops = []; let most = 0; for (const k of with_stops?.$kids ?? []) { if (k.localName !== "stop") continue; const T = now(inside.styled(k)), o = said(k, "offset") ?? "0"; most = Math.max(most, Math.min(1, Math.max(0, parseFloat(o) / (/%\s*$/.test(o) ? 100 : 1) || 0))); const c = read_colour(T.stopColor, read_colour(T.color)?.c)?.c ?? [0, 0, 0, 1]; stops.push([most, c[0], c[1], c[2], c[3] * Math.min(1, Math.max(0, T.stopOpacity))]); }
    if (!stops.length) return null; const last = stops.at(-1), flat = [0, ...last.slice(1)]; if (stops.length === 1) return flat; const own = get("gradientUnits") !== "userSpaceOnUse"; if (own && !(box[2] > 0 && box[3] > 0)) return other ? ink(other, S, V, box, units, g) : null;
    const W = own ? { w: 1, h: 1 } : V, at = (k, start, of) => { const t = get(k) ?? start; return own && /%$/.test(t) ? parseFloat(t) / 100 : len(t, S, of) ?? 0; }; let m = units ?? new DOMMatrix(); if (own) m = m.multiply(M(box[2], 0, 0, box[3], box[0], box[1])); const t = get("gradientTransform"); if (t) m = m.multiply(moves(t));
    if (stops[0][0] > 0) stops.unshift([0, ...stops[0].slice(1)]); if (last[0] < 1) stops.push([1, ...last.slice(1)]); let v, kind; if (server.localName === "linearGradient") { kind = 1; v = [at("x1", "0%", W.w), at("y1", "0%", W.h), at("x2", "100%", W.w), at("y2", "0%", W.h), 0, 0]; if (v[0] === v[2] && v[1] === v[3]) return flat; }
    else { kind = 4; const cx = at("cx", "50%", W.w), cy = at("cy", "50%", W.h), r = at("r", "50%", across(W)); if (!(r > 0)) return flat; v = [get("fx") === null ? cx : at("fx", "0", W.w), get("fy") === null ? cy : at("fy", "0", W.h), at("fr", "0%", across(W)), cx, cy, r]; }
    return [5, kind, 4 + (SPREAD[get("spreadMethod")] ?? 0), 0, 0, ...T2(m), ...v, stops.length, ...stops.flat()];
  }
  let context = null;   // whose colours context-fill and context-stroke are, in a marker
  // A <pattern>: one tile, drawn as large as it is seen, and laid out as a brush.
  function pattern(server, S, V, box, units, g) {
    const line = [server]; for (let n = server, k; (k = said(n, "href")) && (n = named(k, n)) && n.localName === "pattern" && !line.includes(n);) line.push(n); const get = (k) => { for (const n of line) { const v = said(n, k); if (v !== null) return v; } return null; }, home = line.find((n) => n.$kids.some((k) => k.nodeType === 1)); if (!home) return null;
    const own = get("patternUnits") !== "userSpaceOnUse", inner = get("patternContentUnits") === "objectBoundingBox"; if ((own || inner) && !(box[2] > 0 && box[3] > 0)) return null; const at = (k, of, size) => { const t = get(k); return t === null ? 0 : own ? (/%\s*$/.test(t) ? parseFloat(t) / 100 : +t) * size : len(t, S, of) ?? 0; };
    const x = at("x", V.w, box[2]) + (own ? box[0] : 0), y = at("y", V.h, box[3]) + (own ? box[1] : 0), w = at("width", V.w, box[2]), h = at("height", V.h, box[3]); if (!(w > 0 && h > 0)) return null; const v = nums(get("viewBox")), seen = v.length === 4; if (seen && !(v[2] > 0 && v[3] > 0)) return null;
    let m = units ?? new DOMMatrix(); const t = get("patternTransform"); if (t) m = m.multiply(moves(t)); m = m.multiply(M(1, 0, 0, 1, x, y)); const all = g.m.multiply(m); let kx = Math.hypot(all.a, all.b), ky = Math.hypot(all.c, all.d); if (!(kx > 0 && ky > 0)) return null; const much = Math.sqrt(Math.min(1, 2048 * 2048 / (kx * w * ky * h))), W = Math.ceil(F(kx * much * w)), H = Math.ceil(F(ky * much * h));
    if (server.$busy) return null; server.$busy = true; const c = server.$tile ??= inside.plain_canvas(1, 1); c.__size(W, H); const p = new inside.Painter(c); p.m = M(W / w, 0, 0, H / h, 0, 0); p.begin(); p.save(); if (seen) p.turn(fit(get("preserveAspectRatio"), v, w, h)); else if (inner) p.turn(M(box[2], 0, 0, box[3], 0, 0)); const Q = seen ? { w: v[2], h: v[3] } : inner ? { w: 1, h: 1 } : V; for (const k of home.$kids) if (k.nodeType === 1 && k.namespaceURI === SVG) draw(p, k, Q); p.restore();
    server.$busy = false; const id = inside.keep(c); g.again(); return [4, id, 1, 1, 1, ...T2(m.multiply(M(w / W, 0, 0, h / H, 0, 0)))];
  }
  // Where a path's pieces meet, for markers: [x, y, the way in, the way out], a way being an angle in degrees or null.
  function joints(v) {
    const out = [], angle = (...d) => { for (let i = 0; i < d.length; i += 2) if (d[i] || d[i + 1]) return Math.atan2(d[i + 1], d[i]) * 180 / Math.PI; return 0; }; let x = 0, y = 0, sx = 0, sy = 0, first = null;
    const go = (a, b, inn, away) => { if (out.length) out.at(-1)[3] = away; out.push([a, b, inn, null]); x = a; y = b; };
    for (let i = 0; i < v.length;) switch (v[i]) {
      case 0: [x, y] = [sx, sy] = v.slice(i + 1, i + 3); out.push([x, y, null, null]); first = out.length - 1; i += 3; break;
      case 1: { const [a, b] = v.slice(i + 1, i + 3), t = angle(a - x, b - y); go(a, b, t, t); i += 3; break; }
      case 2: { const [a, b, c, d] = v.slice(i + 1, i + 5); go(c, d, angle(c - a, d - b, c - x, d - y), angle(a - x, b - y, c - x, d - y)); i += 5; break; }
      case 3: { const [a, b, c, d, e, f] = v.slice(i + 1, i + 7); go(e, f, angle(e - c, f - d, e - a, f - b, e - x, f - y), angle(a - x, b - y, c - x, d - y, e - x, f - y)); i += 7; break; }
      case 4: { const t = angle(sx - x, sy - y); go(sx, sy, t, t); if (first !== null && out[first][3] !== null) { out.at(-1).closes = out[first][3]; out[first].closed = t; } i += 1; break; }
      case 11: { const [rx, ry, turn, large, sweep, a, b] = v.slice(i + 1, i + 8), [s, e] = arc_ends(x, y, rx, ry, turn, large, sweep, a, b); go(a, b, e, s); i += 8; break; }
      default: missing("SVG", "markers on such a path");
    }
    return out;
  }
  // The angles at which an arc of a path sets out and comes in.
  function arc_ends(x, y, rx, ry, turn, large, sweep, a, b) {
    rx = Math.abs(rx); ry = Math.abs(ry); const straight = Math.atan2(b - y, a - x) * 180 / Math.PI; if (!rx || !ry) return [straight, straight]; const f = turn * Math.PI / 180, C = Math.cos(f), Z = Math.sin(f), dx = (x - a) / 2, dy = (y - b) / 2, p = C * dx + Z * dy, q = C * dy - Z * dx, l = (p / rx) ** 2 + (q / ry) ** 2; if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
    const n = Math.sqrt(Math.max(0, (rx * ry) ** 2 / ((rx * q) ** 2 + (ry * p) ** 2) - 1)) * (!!large === !!sweep ? -1 : 1), cx = n * rx * q / ry, cy = -n * ry * p / rx, way = (u, w) => { const t = Math.atan2((w - cy) / ry, (u - cx) / rx), k = sweep ? 1 : -1, i = -Math.sin(t) * rx * k, j = Math.cos(t) * ry * k; return Math.atan2(Z * i + C * j, C * i - Z * j) * 180 / Math.PI; }; return [way(p, q), way(-p, -q)];
  }
  const half = (a, b) => { if (Math.abs(a - b) > 180) a += 360; return (a + b) / 2; };
  function markers(g, n, S, V, s) {
    const all = joints(Object.assign(new Way(), s.way, { v: [...s.way.v] }).settle().v), wide = px(S.strokeWidth, across(V)); all.forEach(([x, y, inn, away, ], i) => {
      const one = all[i], which = i === 0 ? "Start" : i === all.length - 1 ? "End" : "Mid", text = S[`marker${which}`]; if (text === "none") return; const k = named(address(text), n); if (!k || k.localName !== "marker") return; const T = now(inside.styled(k)), v = view_box(k), w = len(said(k, "markerWidth") ?? "3", T, V.w), h = len(said(k, "markerHeight") ?? "3", T, V.h); if (!(w > 0 && h > 0) || v && !(v[2] > 0 && v[3] > 0)) return;
      const enter = one.closed ?? inn, leave = one.closes ?? away; let turn = enter === null ? leave ?? 0 : leave === null ? enter : half(enter, leave); const how = said(k, "orient") ?? "0"; if (how === "auto-start-reverse") { if (which === "Start") turn += 180; } else if (how !== "auto") turn = parseFloat(how) * (/rad$/.test(how) ? 180 / Math.PI : /turn$/.test(how) ? 360 : 1) || 0;
      const inner = v ? fit(said(k, "preserveAspectRatio"), v, w, h) : new DOMMatrix(), W = v ? { w: v[2], h: v[3] } : { w, h }, at = (a, of) => { const t = said(k, a); return t === null ? 0 : { left: 0, top: 0, center: .5, right: 1, bottom: 1 }[t] !== undefined ? { left: 0, top: 0, center: .5, right: 1, bottom: 1 }[t] * of + (v ? v[a === "refX" ? 0 : 1] : 0) : len(t, T, of) ?? 0; }, [rx, ry] = [at("refX", W.w), at("refY", W.h)], big = said(k, "markerUnits") === "userSpaceOnUse" ? 1 : wide;
      g.save(); g.turn(M(1, 0, 0, 1, x, y).rotate(turn).scale(big).translate(-(inner.a * rx + inner.e), -(inner.d * ry + inner.f)).multiply(inner)); if (T.overflowX !== "visible") g.clip(v ?? [0, 0, w, h]); if (T.opacity < 1) g.layer({ alpha: T.opacity }); const before = context; context = S; for (const c of k.$kids) if (c.nodeType === 1 && c.namespaceURI === SVG) draw(g, c, W); context = before; if (T.opacity < 1) g.restore(); g.restore();
    });
  }
  function pen_of(n, S, V, s) {
    const w = px(S.strokeWidth, across(V)); if (!(w > 0)) return null; if (S.vectorEffect !== "none") missing("SVG", `vector-effect: ${S.vectorEffect}`); let dashes = [], phase = 0;
    if (S.strokeDasharray !== "none") { dashes = S.strokeDasharray.split(/[\s,]+(?![^(]*\))/).filter(Boolean).map((t) => len(t, S, across(V)) ?? 0); if (dashes.some((v) => v < 0) || !dashes.some((v) => v > 0)) dashes = []; else { if (dashes.length % 2) dashes = [...dashes, ...dashes]; phase = px(S.strokeDashoffset, across(V)); const long = said(n, "pathLength"); if (long !== null && s) { const all = about(s.way)[0], k = +long > 0 ? all / +long : 0; dashes = dashes.map((v) => v * k); phase *= k; if (!k) dashes = []; } } }
    return { width: w, cap: { butt: 0, round: 1, square: 2 }[S.strokeLinecap] ?? 0, join: { miter: 0, round: 1, bevel: 2 }[S.strokeLinejoin] ?? missing("SVG", `stroke-linejoin: ${S.strokeLinejoin}`), miter: S.strokeMiterlimit, phase, dashes };
  }
  const order = (S) => { const w = S.paintOrder === "normal" ? [] : words(S.paintOrder); for (const k of ["fill", "stroke", "markers"]) if (!w.includes(k)) w.push(k); return w; };

  // ---- Drawing ----
  const EFFECT = (S) => S.opacity < 1 || S.mixBlendMode !== "normal" || S.isolation === "isolate" || S.filter !== "none" || S.clipPath !== "none" || S.maskImage !== "none";
  function draw(g, n, V) {
    const S = now(inside.styled(n)), name = n.localName; if (S.display === "none") return; if (S.mixBlendMode !== "normal" && n.ownerSVGElement?.$box && inside.is_group(n.ownerSVGElement.$box)) missing("SVG", "mix-blend-mode in a drawing that is a group"); if (!KINDS.test(name) && !GROUPS.test(name) && !/^(text|image)$/.test(name)) { if (/^(foreignObject)$/.test(name)) missing("SVG", `<${name}>`); return; }
    if (S.outlineStyle !== "none" && S.outlineWidth) missing("SVG", "outline"); if (S.display === "contents") missing("SVG", "display: contents"); if (S.opacity <= 0) return; const m = turn_of(n, S, V), effects = EFFECT(S); if (m && Math.abs(m.a * m.d - m.b * m.c) < 1e-12) return; if (m || effects) g.save(); if (m) g.turn(m); let deep = 0, masked = false, box = null;
    if (effects) {
      if (S.filter !== "none" || S.clipPath !== "none" || S.maskImage !== "none") box = extent(n, S, V) ?? [0, 0, 0, 0]; masked = S.maskImage !== "none";
      if (masked || S.opacity < 1 || S.mixBlendMode !== "normal" || S.isolation === "isolate") { g.layer({ alpha: S.opacity, op: S.mixBlendMode }); deep++; }
      if (S.clipPath !== "none") { g.save(); deep++; if (inside.clip_path(g, S, box, null) === false) { while (deep--) g.restore(); g.restore(); return; } }
      if (S.filter !== "none") { const f = inside.css_filter(S.filter, S, null, box, g, V); if (f[0]) { g.layer({ filters: f }); deep++; } }
    }
    if (KINDS.test(name)) shape_(g, n, S, V); else if (name === "text") text(g, n, S, V); else if (name === "image") image(g, n, S, V);
    else if (name === "svg") { const [t, W, room] = nested(n, S, V); g.save(); if (S.overflowX !== "visible") g.clip(room); g.turn(t); for (const k of n.$kids) if (k.nodeType === 1 && k.namespaceURI === SVG) draw(g, k, W); g.restore(); }
    else for (const k of kids(n, S, V)) if (k.nodeType === 1 && k.namespaceURI === SVG) draw(g, k, V);
    while (deep > (masked ? 1 : 0)) { g.restore(); deep--; } if (masked) { inside.mask(g, null, S, box, V); g.restore(); } if (m || effects) g.restore();
  }
  function shape_(g, n, S, V) {
    if (S.visibility !== "visible") return; const hard = /^(crispedges|optimizespeed)$/i.test(S.shapeRendering ?? "auto"); const s = outline(n, S, V); if (!s) return; let box; const lies = () => box ??= shape_box(s);
    for (const k of order(S)) {
      if (k === "markers") { if (!/^(rect|circle|ellipse)$/.test(n.localName) && ["Start", "Mid", "End"].some((k) => S[`marker${k}`] !== "none")) markers(g, n, S, V, s); continue; }
      const v = k === "fill" && s.line ? null : ink(S[k], S, V, /^url/i.test(S[k]) ? lies() : null, undefined, g); if (v === null) continue; const how = { alpha: Math.min(1, Math.max(0, S[`${k}Opacity`])), hard }; if (k === "stroke") { how.stroke = pen_of(n, S, V, s); if (!how.stroke) continue; }
      if (s.box) g.fill(s.box, null, v, how); else if (s.round && !how.stroke?.dashes.length) g.fill(s.extent, [s.round, s.round, s.round, s.round], v, how); else g.draw(s.way, k === "fill" ? S.fillRule : "nonzero", v, how);
    }
  }
  function image(g, n, S, V) {
    const p = n.$image; if (S.visibility !== "visible" || !p) return; const [x, y, w, h] = extent(n, S, V), from = inside.source(p, g); if (!from || !(w > 0 && h > 0)) return; const m = fit(said(n, "preserveAspectRatio"), [0, 0, from.width, from.height], w, h), to = through(m, [0, 0, from.width, from.height]); g.save(); if (/slice/.test(said(n, "preserveAspectRatio") ?? "")) g.clip([x, y, w, h]); g.image(from, [0, 0, from.width, from.height], [x + to[0], y + to[1], to[2], to[3]], from.smooth ?? 1); g.restore();
  }

  // ---- Words ----
  const sized = new WeakMap(), KEEP = ["fontStyle", "fontWeight", "fontFamily", "fontVariantCaps", "fontVariantNumeric", "fontVariantLigatures", "fontVariantEastAsian", "fontVariantPosition", "fontFeatureSettings", "fontVariationSettings", "fontOpticalSizing", "fontStretch", "fontKerning", "textRendering", "webkitFontSmoothing"];
  // The same letters k times as large: Blink sets them in the size they are seen in.
  function larger(S, k) { let all = sized.get(S); if (!all) sized.set(S, all = new Map()); let L = all.get(k); if (!L) { if (all.size > 60) all.clear(); L = Object.fromEntries(KEEP.map((n) => [n, S[n]])); L.fontSize = S.fontSize * k; L.magnified = (S.magnified ?? 1) * k; L.letterSpacing = (S.letterSpacing || 0) * k; L.wordSpacing = (S.wordSpacing || 0) * k; all.set(k, L); } return L; }
  // Where each piece of a <text> stands: { all: [{ S, text, x, y, s, font }], box }. k: how much larger it is set.
  // On a path each letter stands by itself where its middle falls, turned with it.
  function written(n, S, V, k) {
    if (S.writingMode !== "horizontal-tb") missing("SVG", `writing-mode: ${S.writingMode}`); const letters = []; let gap = true, on = null;
    const go = (e, T) => { if (T.display === "contents") missing("SVG", "display: contents"); const from = letters.length; for (const c of e.$kids) { if (c.nodeType === 3) { const keep = /^(preserve|break-spaces|preserve-spaces)$/.test(T.whiteSpaceCollapse) || said(e, "xml:space") === "preserve"; let words_ = c.data; if (T.textTransform !== "none") { words_ = T.textTransform === "uppercase" ? c.data.toUpperCase() : T.textTransform === "lowercase" ? c.data.toLowerCase() : missing("SVG", `text-transform: ${T.textTransform}`); if (words_.length !== c.data.length || /[^\0-\u024f\u2000-\u206f\u2e80-\uffef]/.test(c.data)) missing("SVG", "text-transform of such letters"); } for (const ch of words_) { const space = /[ \t\n\r]/.test(ch); if (space && !keep) { if (gap) continue; gap = true; letters.push({ ch: " ", T, soft: true, on }); } else { gap = false; letters.push({ ch: space ? " " : ch, T, on }); } } } else if (c.nodeType === 1 && shown(c)) { if (/^(tspan|a)$/.test(c.localName)) go(c, now(inside.styled(c))); else if (c.localName === "textPath") { const from = letters.length; on = road(c, V); if (on) go(c, now(inside.styled(c))); on = null; if (letters[from]) letters[from].starts = true; if (letters.length > from) letters.next = letters.length; } else missing("SVG", `<${c.localName}> in <text>`); } }
      if (["rotate", "textLength"].some((a) => said(e, a) !== null)) missing("SVG", "text with rotate or textLength"); for (const [a, of] of [["x", V.w], ["y", V.h], ["dx", V.w], ["dy", V.h]]) { const t = said(e, a); if (t === null) continue; if (/\p{M}|[\ud800-\udfff]/u.test(e.textContent) && t.trim().split(/[\s,]+/).length > 1) missing("SVG", "several places for letters of several signs"); t.trim().split(/[\s,]+/).forEach((v, i) => { const q = letters[from + i]; if (q) q[a] ??= len(v, T, of) ?? 0; }); } };
    go(n, S); while (letters.at(-1)?.soft) letters.pop(); const all = []; let x = 0, y = 0, chunk = [], box = null;
    const settle = () => { if (!chunk.length) return; const wide = x - chunk[0].x, a = chunk[0].T.textAnchor, by = a === "middle" ? -wide / 2 : a === "end" ? -wide : 0; for (const p of chunk) { p.x += by; const [up, down] = font_of(p.T).at; box = joined(box, [p.x, p.y - up, p.w, up + down]); } chunk = []; };
    for (let i = 0; i < letters.length;) { const q = letters[i], T = q.T; if (q.on) q.y = undefined; if (q.starts) { settle(); x = y = 0; } if (q.x !== undefined || q.y !== undefined) { settle(); x = q.x ?? x; y = q.y ?? y; } x += q.dx ?? 0; y += q.dy ?? 0; let j = i, t = ""; do t += letters[j++].ch; while (j < letters.length && letters[j].T === T && letters[j].on === q.on && ["x", "y", "dx", "dy"].every((a) => letters[j][a] === undefined)); const L = larger(T, k), s = inside.shaped(L, t), w = s[0] / k, p = { T, text: t, x, y, w, s, down: base(T), on: q.on }; p.y += p.down; chunk.push(p); x += w; i = j;
      if (!q.on) { all.push(p); continue; } if (/\p{M}/u.test(t) || inside.runs_left(t)) missing("SVG", "marks and letters from right to left on a <textPath>");
      chunk.pop(); const list = s[8].flatMap(([face, size, ...g]) => Array.from({ length: g.length / 3 }, (_, i) => [face, size, g[3 * i], g[3 * i + 1], g[3 * i + 2]])); x = p.x; list.forEach(([face, size, one, at, up], i) => { const wide = Math.ceil(((list[i + 1]?.[3] ?? s[0]) - at) * 64 - 1e-4) / 64, r = { ...p, x, w: wide / k, s: [wide, s[1], s[2], Math.min(0, s[3]), wide + size, s[5], s[6], s[7], [[face, size, one, 0, up]]] }; all.push(r); chunk.push(r); x += r.w; });
    }
    settle(); if (all.some((p) => p.on)) { box = null; for (let i = 0; i < all.length;) { const p = all[i], half = p.w / 2; if (p.on) { const at = p.x + half + p.on.from; if (at < 0 || at > p.on.long) { all.splice(i, 1); continue; } const [px_, py_, tx, ty] = measured(p.on.way, [at], false).slice(5), m = new DOMMatrix([tx, ty, -ty, tx, px_, py_]); p.turn = m; p.x = -half; } const [up, down] = font_of(p.T).at, b = [p.x, p.y - up, p.w, up + down]; box = joined(box, p.turn ? through(p.turn, b) : b); i++; } } return { all, box };
  }
  // The path under a <textPath>: { way, long, from }, or null if there is none.
  function road(n, V) {
    const href = said(n, "href") ?? said(n, "xlink:href"), own = said(n, "path"), to = own !== null ? null : href?.startsWith("#") ? document.getElementById(href.slice(1)) : null; if (own === null && !to) return null; if (said(n, "side") === "right") missing("SVG", "side of a <textPath>"); if (/^stretch$/.test(said(n, "method") ?? "")) missing("SVG", "method of a <textPath>"); let way = own !== null ? new window.Path2D(own) : outline(to, now(inside.styled(to)), V)?.way; if (!way) missing("SVG", "a <textPath> on this shape");
    const m = to && turn_of(to, now(inside.styled(to)), V); if (m) { const turned = new window.Path2D(); turned.addPath(way, m); way = turned; } const long = measured(way, [], false)[0], t = said(n, "startOffset") ?? "0", all = to ? said(to, "pathLength") : null, from = /%\s*$/.test(t) ? parseFloat(t) / 100 * long : (len(t, now(inside.styled(n)), V.w) ?? 0) * (all !== null && +all > 0 ? long / +all : 1); return { way, long, from };
  }
  // How far the letters are moved down for the line they are to stand on.
  function base(S) { const b = S.dominantBaseline ?? "auto", [up, down, , high] = font_of(S).at, shift = S.baselineShift; if (shift !== "baseline" && shift !== 0) missing("SVG", "baseline-shift"); switch (b) { case "auto": case "alphabetic": case "use-script": case "no-change": case "reset-size": return 0; case "middle": return high / 2; case "central": return (up - down) / 2; case "hanging": return up * 8 / 10; case "text-before-edge": case "text-top": return up; case "mathematical": return up / 2; case "ideographic": case "text-after-edge": case "text-bottom": return -down; default: return missing("SVG", `dominant-baseline: ${b}`); } }
  function text(g, n, S, V) {
    const { a, b, c, d } = g.m, k = S.textRendering === "geometricprecision" ? 1 : F(Math.sqrt((a * a + b * b + c * c + d * d) / 2)); if (!k) return; const { all, box } = written(n, S, V, k); if (!all.length) return; g.save(); g.turn(M(1 / k, 0, 0, 1 / k, 0, 0)); const units = M(k, 0, 0, k, 0, 0);
    for (const p of all) { const { T } = p; if (T.visibility !== "visible") continue; if (T.textDecorationLine !== "none") missing("SVG", "text-decoration"); if (T.textShadow !== "none") missing("SVG", "text-shadow"); for (const o of order(T)) { const v = o === "markers" ? null : ink(T[o], T, V, box, units, g); if (v === null) continue; const how = { alpha: Math.min(1, Math.max(0, T[`${o}Opacity`])) }; if (o === "stroke") { const s = pen_of(n, T, V, null); if (!s) continue; how.stroke = { ...s, width: s.width * k, phase: s.phase * k, dashes: s.dashes.map((v) => v * k) }; } if (p.turn) { if (/^url/i.test(T[o])) missing("SVG", "a gradient on a <textPath>"); g.save(); const m = p.turn; g.turn(new DOMMatrix([m.a, m.b, m.c, m.d, m.e * k, m.f * k])); } g.words(p.s, p.x * k, p.y * k, v, how); if (p.turn) g.restore(); } } g.restore();
  }

  // ---- The drawing in a page ----
  // From its units to those of its box, and the size of what is seen.
  function inner_of(b, S) { const e = b.b.map((v, i) => v + b.p[i]), w = Math.max(0, b.w - e[1] - e[3]), h = Math.max(0, b.h - e[0] - e[2]), v = view_box(b.node), m = M(1, 0, 0, 1, e[3], e[0]); return v && v[2] && v[3] ? [m.multiply(fit(said(b.node, "preserveAspectRatio"), v, w, h)), { w: v[2], h: v[3] }, [e[3], e[0], w, h]] : [S.magnified === 1 ? m : m.scale(S.magnified), { w: w / S.magnified, h: h / S.magnified }, [e[3], e[0], w, h]]; }
  inside.draw_svg = (g, b, S, o) => {
    if (S.boxShadow !== "none") missing("SVG", "box-shadow"); if (said(b.node, "transform")) missing("SVG", "transform on <svg>"); if (/auto|scroll/.test(S.overflowX + S.overflowY)) missing("SVG", "overflow: auto");
    const [X, Y] = inside.place_of(b), box = [X - o[0], Y - o[1], b.w, b.h]; if (S.visibility === "visible") inside.dress(g, S, box, b.node); if (!(b.w > 0 && b.h > 0)) return; const [m, V, room] = inner_of(b, S), [x, y] = snap(box); if (!(room[2] > 0 && room[3] > 0) || view_box(b.node)?.some((v, i) => i > 1 && !v)) return;
    g.save(); if (S.overflowX !== "visible" || S.overflowY !== "visible") g.clip(snap([box[0] + room[0], box[1] + room[1], room[2], room[3]]), inside.round_in(S, b)); g.turn(M(1, 0, 0, 1, x, y).multiply(m)); for (const k of b.node.$kids) if (k.nodeType === 1 && k.namespaceURI === SVG) draw(g, k, V); g.restore();
  };
  // ---- An SVG file as a picture: a document of its own, with its own sheets and nothing from elsewhere ----
  inside.svg_picture = (text) => {
    text = text.replace(/<!DOCTYPE[^[>]*(\[[^]*?\])?[^>]*>|<\?[^]*?\?>/gi, "").replace(/<!\[CDATA\[([^]*?)\]\]>/g, "$1"); const n = inside.read_html(text).find((k) => k.localName === "svg" && k.nodeType === 1); if (!n) return null;
    if (/mix-blend-mode/i.test(text)) missing("SVG", "a file whose parts mix"); if (/<animate|<set[\s>]|@keyframes/i.test(text)) missing("SVG", "a file that moves"); if (/@import|@font-face/i.test(text)) missing("SVG", "a file with fonts or sheets of its own"); n.$book = inside.book_of(n.querySelectorAll("style").map((k) => k.textContent)); for (const k of n.querySelectorAll("image")) if (!/^data:/i.test(said(k, "href") ?? "")) k.removeAttribute("href");
    const S = now(inside.styled(n)); if (EFFECT(S) || S.boxShadow !== "none") missing("SVG", "a file with an effect on all of it"); if (["width", "height"].some((k) => said(n, k) !== null && !(parseFloat(said(n, k)) > 0)) || view_box(n)?.slice(2).some((v) => !v)) missing("SVG", "a file without a size"); const size = (k) => { const t = said(n, k)?.trim(); if (!t || /%$/.test(t)) return null; return len(t, S, 0); }, w = size("width"), h = size("height"), v = view_box(n), r = w !== null && h !== null ? h ? w / h : null : v && v[3] ? v[2] / v[3] : null;
    // How large it is where W x H is offered to it.
    const p = { drawing: n, own: [w, h, r], size: (W = 300, H = 150) => w !== null && h !== null ? [w, h] : w !== null ? [w, r ? w / r : H] : h !== null ? [r ? h * r : W, h] : r ? W / H > r ? [H * r, H] : [W, W / r] : [W, H] }; [p.width, p.height] = p.size(); return p;
  };
  // A part of such a picture, made for a room of size, put into a box: sharp at any size, for it is drawn there and then.
  inside.draw_drawing = (g, p, [W, H], [a, b, c, d], [x, y, w, h], how = {}) => {
    const n = p.drawing, R = Math.round, rw = R(W), rh = R(H); if (!(rw > 0 && rh > 0 && c > 0 && d > 0)) return; const whole = how.op && how.op !== "normal" || (how.alpha ?? 1) !== 1; if (whole) g.layer(how); g.save(); const l = Math.floor(x), t = Math.floor(y); g.clip([l, t, Math.ceil(x + w) - l, Math.ceil(y + h) - t]);
    g.turn(M(w / c * W / rw, 0, 0, h / d * H / rh, x - a * w / c, y - b * h / d)); const own = view_box(n), v = own ?? (p.own[0] !== null && p.own[1] !== null ? [0, 0, p.own[0], p.own[1]] : null), S = now(inside.styled(n)); if (S.visibility === "visible") inside.dress(g, S, [0, 0, rw, rh], n);
    if (S.display !== "none" && !(v && !(v[2] && v[3]))) { const T = turn_of(n, S, { w: rw, h: rh }); if (T) g.turn(T); if (S.opacity < 1) g.layer({ alpha: S.opacity }); if (v) g.turn(fit(own ? said(n, "preserveAspectRatio") : "none", v, rw, rh)); for (const k of n.$kids) if (k.nodeType === 1 && k.namespaceURI === SVG) draw(g, k, v ? { w: v[2], h: v[3] } : { w: rw, h: rh }); if (S.opacity < 1) g.restore(); }
    g.restore(); if (whole) g.restore();
  };
  // The same as a canvas of so many pixels, each of them where the matrix has it. at: its corner there.
  inside.drawn_as = (p, room, part, box, m, w, h) => { const c = p.sheet ??= inside.plain_canvas(1, 1); c.__size ? c.__size(w, h) : (c.width = w, c.height = h); const g = new inside.Painter(c); g.m = new DOMMatrix(m); g.begin(); inside.draw_drawing(g, p, room, part, box); return c; };

  // The matrices from a part of a drawing up to its box: [matrix, the size of what is seen, the box].
  function up_to(n) { const line = []; let p = n; while (p && !(p.$box?.inner === "svg")) { line.unshift(p); p = p.parentNode; } if (!p) return null; const b = p.$box; let [m, V] = inner_of(b, now(b.S)); for (const k of line) { const S = now(inside.styled(k)), t = turn_of(k, S, V); if (t) m = m.multiply(t); if (k.localName === "svg" && k !== n) { const [u, W] = nested(k, S, V); m = m.multiply(u); V = W; } } return [m, V, b]; }
  inside.svg_box = (n) => { inside.tree(); const u = up_to(n); if (!u) return [0, 0, 0, 0]; const [m, V, b] = u, e = extent(n, now(inside.styled(n)), V); if (!e) return [0, 0, 0, 0]; const [x, y, w, h] = through(m, e), [X, Y] = inside.place_of(b); return inside.on_screen(b, [X + x, Y + y, w, h]); };

  // ---- Cut-outs ----
  inside.clip_by = (g, a, box, S) => {
    const n = named(a, S.$of); if (!n || n.localName !== "clipPath") return true; const C = now(inside.styled(n)), own = said(n, "clipPathUnits") === "objectBoundingBox", all = new Way(); let rule = "nonzero", any = false; if (C.clipPath !== "none") missing("SVG", "clip-path on <clipPath>"); const root = S.$of?.ownerSVGElement?.$box, V = own ? { w: 1, h: 1 } : root ? inner_of(root, now(root.S))[1] : { w: window.innerWidth, h: window.innerHeight };
    let m = own ? M(box[2], 0, 0, box[3], box[0], box[1]) : S.$of?.namespaceURI === SVG && S.$of.$box?.inner !== "svg" ? new DOMMatrix() : M(1, 0, 0, 1, box[0], box[1]); const t = turn_of(n, C, V); if (t) m = m.multiply(t); const parts = n.$kids.filter(shown);
    for (const k of parts) { let e = k, mk = m; const go = (e, mk) => { const T = now(inside.styled(e)); if (T.visibility !== "visible") return; if (T.clipPath !== "none") missing("SVG", "clip-path in <clipPath>"); if (e.localName === "ellipse" && ["rx", "ry"].some((k) => said(e, k) === "auto")) missing("SVG", "an ellipse whose radius is auto"); const u = turn_of(e, T, V); if (u) mk = mk.multiply(u); if (e.localName === "use") { for (const c of kids(e, T, V)) for (const q of c.$kids) go(q, mk.multiply(turn_of(c, now(inside.styled(c)), V) ?? new DOMMatrix())); return; } if (!KINDS.test(e.localName)) return missing("SVG", `<${e.localName}> in <clipPath>`); const s = outline(e, T, V); if (!s) return; if (T.clipRule === "evenodd") if (parts.length > 1) missing("SVG", "clip-rule of several shapes"); else rule = "evenodd"; all.add(s.way, T2(mk)); any = true; }; go(e, mk); }
    if (!any) return false; g.clip_way(all, rule); return true;
  };
  inside.mask_by = (g, a, box, S, V) => {
    const n = named(a, S.$of); if (!n || n.localName !== "mask") return missing("SVG", "a mask that is not there"); V ??= { w: window.innerWidth, h: window.innerHeight }; const T = now(inside.styled(n)), own = said(n, "maskUnits") !== "userSpaceOnUse", at = region(n, T, box, own, V), of_html = S.$of?.namespaceURI !== SVG || S.$of.$box?.inner === "svg"; g.save(); if (of_html && !own) { g.translate(box[0], box[1]); } g.clip(at); g.layer({ filters: T.maskType === "alpha" ? [0] : [1, 8, 0] }); if (said(n, "maskContentUnits") === "objectBoundingBox") g.turn(M(box[2], 0, 0, box[3], box[0], box[1])); else if (of_html && own) g.translate(box[0], box[1]);
    const W = said(n, "maskContentUnits") === "objectBoundingBox" ? { w: 1, h: 1 } : V; for (const k of n.$kids) if (k.nodeType === 1 && k.namespaceURI === SVG) draw(g, k, W); g.restore(); g.restore();
  };
  // The part that a mask or a filter works in: a tenth more on every side, or as it says.
  const region = (n, S, box, own, V) => { const at = (k, start, of, from, size) => { const t = said(n, k) ?? start; return own ? from + (/%$/.test(t) ? parseFloat(t) / 100 : +t) * size : len(t, S, of); }; return [at("x", "-10%", V.w, box[0], box[2]), at("y", "-10%", V.h, box[1], box[3]), at("width", "120%", V.w, 0, box[2]), at("height", "120%", V.h, 0, box[3])]; };

  // ---- Filters ----
  const CHANNEL = { R: 0, G: 1, B: 2, A: 3 }, OPS = ["normal", "destination-out", "destination-in", "source-in", "source-atop", "destination-over", "plus-lighter", "xor", "copy", "source-out", "destination-atop", "multiply", "screen", "overlay", "darken", "lighten", "color-dodge", "color-burn", "hard-light", "soft-light", "difference", "exclusion", "hue", "saturation", "color", "luminosity"];
  const matrix_of = (kind, v) => {
    if (kind === "saturate") { const s = v[0] ?? 1; return [.213 + .787 * s, .715 - .715 * s, .072 - .072 * s, 0, 0, .213 - .213 * s, .715 + .285 * s, .072 - .072 * s, 0, 0, .213 - .213 * s, .715 - .715 * s, .072 + .928 * s, 0, 0, 0, 0, 0, 1, 0]; }
    if (kind === "hueRotate") { const a = (v[0] ?? 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928, 0, 0, .213 - c * .213 + s * .143, .715 + c * .285 + s * .14, .072 - c * .072 - s * .283, 0, 0, .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072, 0, 0, 0, 0, 0, 1, 0]; }
    if (kind === "luminanceToAlpha") return [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .2125, .7154, .0721, 0, 0]; return v.length === 20 ? v : [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];
  };
  // How each of 256 steps of a channel goes on.
  const table = (f) => {
    const kind = f ? said(f, "type") : null, num = (k, start) => { const v = said(f, k); return v === null || v === "" ? start : +v; }, out = Array.from({ length: 256 }, (_, i) => i), cut = (v) => Math.trunc(Math.min(255, Math.max(0, v)));
    if (kind === "linear") return out.map((i) => cut(num("slope", 1) * i + 255 * num("intercept", 0))); if (kind === "gamma") return out.map((i) => cut(255 * (num("amplitude", 1) * (i / 255) ** num("exponent", 1) + num("offset", 0)))); const t = nums(f && said(f, "tableValues")).map(F), n = t.length; if (!n) return out;
    if (kind === "table") return out.map((i) => { const c = i / 255, k = Math.trunc(c * (n - 1)), a = t[k], b = t[Math.min(k + 1, n - 1)]; return cut(255 * (a + (c * (n - 1) - k) * (b - a))); }); if (kind === "discrete") return out.map((i) => cut(255 * t[Math.min(Math.trunc(i * n / 255), n - 1)])); return out;
  };
  const kept = new WeakMap();
  // A <filter> as the numbers of one step for skia.rs: parts that take the pictures of others. box: what it is measured by.
  inside.effect = (a, S, b, box, g, V) => {
    const n = named(a, S?.$of); if (!n || n.localName !== "filter") return null; if (said(n, "href") ?? said(n, "xlink:href")) missing("SVG", "a filter that takes over another"); if (n.querySelector("feDisplacementMap") && /currentcolor/i.test(n.outerHTML + S.filter)) missing("SVG", "a filter that must not see its colours"); if (b) box = inside.reach_of(b); V ??= { w: window.innerWidth, h: window.innerHeight }; const key = `${box.join()}/${inside.places}`, old = kept.get(n); if (old?.key === key) return old.made;
    const T = now(inside.styled(n)), own = said(n, "filterUnits") !== "userSpaceOnUse", all = region(n, T, box, own, V), inner = said(n, "primitiveUnits") === "objectBoundingBox", nodes = [], results = new Map(), pair = (t, start) => { const v = nums(t); return v.length ? [v[0], v[1] ?? v[0]] : [start, start]; }; let last = -1; if (!(all[2] > 0 && all[3] > 0)) return null;
    for (const e of n.$kids) {
      if (e.nodeType !== 1 || !/^fe/.test(e.localName)) continue; const E = now(inside.styled(e)), name = e.localName, num = (k, start = 0) => { const v = said(e, k); return v === null || v === "" ? start : +v; }, input = (k) => { const v = said(e, k); if (v === null || v === "") return last; if (v === "SourceGraphic") return -1; if (v === "SourceAlpha") return -2; if (results.has(v)) return results.get(v); if (/^(BackgroundImage|BackgroundAlpha|FillPaint|StrokePaint)$/.test(v)) return missing("SVG", `in="${v}"`); return last; };
      let linear = !/^srgb$/i.test(E.colorInterpolationFilters ?? "linearRGB") ? 1 : 0, kind, from = [], how = []; const sx = inner ? box[2] : 1, sy = inner ? box[3] : 1;
      switch (name) {
        case "feGaussianBlur": { const [x, y] = pair(said(e, "stdDeviation"), 0); kind = 1; from = [input("in")]; how = x < 0 || y < 0 ? [0, 0] : [x * sx, y * sy]; if (said(e, "edgeMode") && said(e, "edgeMode") !== "none") missing("SVG", "feGaussianBlur edgeMode"); break; }
        case "feOffset": kind = 2; from = [input("in")]; how = [num("dx") * sx, num("dy") * sy]; break;
        case "feMorphology": { const [x, y] = pair(said(e, "radius"), 0); from = [input("in")]; kind = x < 0 || y < 0 || !x && !y ? 2 : said(e, "operator") === "dilate" ? 4 : 3; how = kind === 2 ? [0, 0] : [x * sx, y * sy]; break; }
        case "feComposite": { const op = said(e, "operator") ?? "over"; from = [input("in"), input("in2")]; if (op === "arithmetic") { kind = 6; how = [num("k1"), num("k2"), num("k3"), num("k4")]; } else { kind = 5; how = [OPS.indexOf({ over: "normal", in: "source-in", out: "source-out", atop: "source-atop", xor: "xor", lighter: "plus-lighter" }[op] ?? "normal")]; } break; }
        case "feBlend": kind = 5; from = [input("in"), input("in2")]; how = [Math.max(0, OPS.indexOf(said(e, "mode") ?? "normal"))]; break;
        case "feMerge": kind = 7; from = e.$kids.filter((k) => k.localName === "feMergeNode").map((k) => { const v = said(k, "in"); return v === null || v === "" ? last : v === "SourceGraphic" ? -1 : v === "SourceAlpha" ? -2 : results.get(v) ?? last; }); break;
        case "feFlood": { kind = 8; linear = 0; const c = read_colour(E.floodColor, read_colour(E.color)?.c)?.c ?? [0, 0, 0, 1]; how = [c[0], c[1], c[2], c[3] * Math.min(1, Math.max(0, E.floodOpacity))]; break; }
        case "feColorMatrix": kind = 9; from = [input("in")]; how = matrix_of(said(e, "type") ?? "matrix", nums(said(e, "values"))); break;
        case "feComponentTransfer": { kind = 10; from = [input("in")]; const f = (k) => table(e.$kids.findLast((c) => c.localName === `feFunc${k}`)); how = ["A", "R", "G", "B"].flatMap(f); break; }
        case "feTurbulence": { if (Math.abs(+said(e, "seed")) > 1e6) missing("SVG", "a seed so large"); const [x, y] = pair(said(e, "baseFrequency"), 0), stitch = said(e, "stitchTiles") === "stitch"; kind = 11; how = [said(e, "type") === "fractalNoise" ? 1 : 0, F(x / sx), F(y / sy), Math.max(0, Math.min(9, Math.trunc(num("numOctaves", 1)))), num("seed"), stitch ? 1 : 0]; if (x < 0 || y < 0) { kind = 8; how = [0, 0, 0, 0]; } break; }
        case "feDisplacementMap": kind = 12; from = [input("in"), input("in2")]; how = [CHANNEL[said(e, "xChannelSelector")] ?? 3, CHANNEL[said(e, "yChannelSelector")] ?? 3, num("scale") * sx]; break;
        case "feDropShadow": { kind = 13; from = [input("in")]; const [x, y] = pair(said(e, "stdDeviation"), 2), c = read_colour(E.floodColor, read_colour(E.color)?.c)?.c ?? [0, 0, 0, 1]; how = [num("dx", 2) * sx, num("dy", 2) * sy, x * sx, y * sy, c[0], c[1], c[2], c[3] * Math.min(1, Math.max(0, E.floodOpacity))]; if (linear) how.splice(4, 3, ...c.slice(0, 3).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); break; }
        case "feTile": kind = 14; from = [input("in")]; break;
        default: missing("SVG", `<${name}>`);
      }
      // Where it may draw: what its inputs may, unless one of them is the thing itself.
      let room = !from.length || name === "feTile" || from.some((i) => i < 0) ? all : from.map((i) => nodes[i].room).reduce(joined); const P = inner ? { w: 1, h: 1 } : V, one = (k, of, from, size) => { const t = said(e, k); return t === null ? null : inner ? from + (/%$/.test(t) ? parseFloat(t) / 100 : +t) * size : len(t, E, of); }, x = one("x", P.w, box[0], box[2]), y = one("y", P.h, box[1], box[3]), w = one("width", P.w, 0, box[2]), h = one("height", P.h, 0, box[3]); room = [x ?? room[0], y ?? room[1], w ?? room[2], h ?? room[3]];
      if (kind === 14) how = from[0] < 0 ? all : nodes[from[0]].room; nodes.push({ kind, linear, room, from, how }); last = nodes.length - 1; const r = said(e, "result"); if (r) results.set(r, last);
    }
    if (!nodes.length) return null; const list = [nodes.length, ...nodes.flatMap((p) => [p.kind, p.linear, p.room[0], p.room[1], p.room[0] + p.room[2], p.room[1] + p.room[3], p.from.length, ...p.from, p.how.length, ...p.how])], made = [7, list.length, ...list]; kept.set(n, { key, made }); return made;
  };

  // ---- What scripts ask ----
  class SVGGraphicsElement extends window.SVGElement {
    getBBox() { inside.tree(); const u = this.isConnected && up_to(this), S = now(inside.styled(this)), [x, y, w, h] = extent(this, S, u ? u[1] : { w: 300, h: 150 }) ?? [0, 0, 0, 0]; return new window.DOMRect(x, y, w, h); }
    getCTM() { inside.tree(); const u = up_to(this); return u && u[0]; } getScreenCTM() { inside.tree(); const u = up_to(this); if (!u) return null; const [X, Y] = inside.place_of(u[2]), at = (x, y) => inside.on_screen(u[2], [X + x, Y + y, 0, 0]), o = at(0, 0), p = at(1, 0), q = at(0, 1); return M(p[0] - o[0], p[1] - o[1], q[0] - o[0], q[1] - o[1], o[0], o[1]).multiply(u[0]); }
  }
  class SVGGeometryElement extends SVGGraphicsElement {
    #way() { const s = outline(this, now(inside.styled(this)), (this.isConnected && (inside.tree(), up_to(this))?.[1]) || { w: 0, h: 0 }); return s?.way ?? null; }
    getTotalLength() { const w = this.#way(); return w ? about(w)[0] : 0; }
    getPointAtLength(far) { const w = this.#way(); if (!w) throw inside.wrongly("InvalidStateError", "The element's path is empty."); const all = about(w)[0], [x, y] = measured(w, [Math.min(all, Math.max(0, +far))]).slice(5); return new window.DOMPoint(x, y); }
    isPointInFill() { return missing("SVG", "isPointInFill"); } isPointInStroke() { return missing("SVG", "isPointInStroke"); }
  }
  class SVGPathElement extends SVGGeometryElement {} class SVGSVGElement extends SVGGraphicsElement { createSVGPoint() { return new window.DOMPoint(); } createSVGMatrix() { return new DOMMatrix(); } createSVGRect() { return new window.DOMRect(); } }
  class SVGTextElement extends SVGGraphicsElement { getComputedTextLength() { inside.tree(); const u = this.isConnected && up_to(this), S = now(inside.styled(this)); return written(this, S, u ? u[1] : { w: 0, h: 0 }, 1).all.reduce((n, p) => n + p.w, 0); } getNumberOfChars() { return written(this, now(inside.styled(this)), { w: 0, h: 0 }, 1).all.reduce((n, p) => n + p.text.length, 0); } }
  class SVGImageElement extends SVGGraphicsElement { get $image() { const a = said(this, "href"); if (!a) return null; if (this.$had?.a !== a) { const p = inside.read_picture(a); if (!p) console.error(`cannot load ${a}`); this.$had = { a, p: p && new window.ImageBitmap(p) }; } return this.$had.p; } }
  inside.svg_kind("path", SVGPathElement); inside.svg_kind("rect circle ellipse line polyline polygon", SVGGeometryElement); inside.svg_kind("g a use switch", SVGGraphicsElement); inside.svg_kind("text tspan", SVGTextElement); inside.svg_kind("svg", SVGSVGElement); inside.svg_kind("image", SVGImageElement);
})();

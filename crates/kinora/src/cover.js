// Pictures in backgrounds, and what cuts an element out: gradients (css_gradient_value.cc), clip-path (shape_clip_path_operation.cc), masks,
// what lies behind glass, grounds that show only through letters.
(() => {
  const window = globalThis, inside = window.__inside, { missing, commas, words, value_of, at, read_colour, split_css, Painter, Way, frame, put, near, snap, spot } = inside;
  const px = (v, of) => typeof v === "number" ? v : typeof v === "function" ? v(of) : 0, len = (t, S, of) => { const v = value_of(t, S); return v === undefined ? missing("CSS", `the length ${t}`) : px(v, of); }, F = Math.fround;
  const is_length = inside.is_length, ink = (t, S) => read_colour(t, read_colour(S.color)?.c) ?? missing("CSS", `the colour ${t}`);
  const SPACES = ["", "srgb-linear", "lab", "oklab", "lch", "oklch", "hsl", "hwb", "display-p3", "a98-rgb", "prophoto-rgb", "rec2020", "srgb"], HUES = ["shorter", "longer", "increasing", "decreasing"];
  // ---- Gradients ----
  const kept = new Map();   // a gradient's text, taken apart
  function parts(text) {
    let g = kept.get(text); if (g) return g; const m = /^(?:-webkit-)?(repeating-)?(linear|radial|conic)-gradient\(([^]*)\)$/i.exec(text.trim()); if (!m || /^-webkit-/i.test(text)) return missing("CSS", text.slice(0, 60));
    if (/\bnone\b|infinity|\bnan\b/i.test(m[3])) missing("CSS", text); const all = commas(m[3]), kind = m[2].toLowerCase(), first = words(all[0]), about = first.some((w) => /^(to|at|from|in|circle|ellipse|closest-side|closest-corner|farthest-side|farthest-corner)$/i.test(w)) || kind === "linear" && first.length === 1 && /^([+-]?[\d.]+(deg|rad|grad|turn)|calc\([^]*(deg|rad|grad|turn)[^]*\)|0)$/i.test(first[0]) || kind === "radial" && first.every(is_length);
    let how = about ? words(all.shift()) : [], space = 12, hue = 0; const i = how.findIndex((w) => /^in$/i.test(w));
    if (i >= 0) { space = SPACES.indexOf(how[i + 1].toLowerCase()); if (space < 1) missing("CSS", `a gradient in ${how[i + 1]}`); const turn = HUES.indexOf(how[i + 2]?.toLowerCase()); if (turn >= 0 && /^hue$/i.test(how[i + 3] ?? "")) hue = turn; how.splice(i, hue || turn === 0 && /^hue$/i.test(how[i + 3] ?? "") ? 4 : 2); }
    const stops = []; for (const one of all) { const w = words(one), lengths = w.filter((t) => is_length(t)), colour = w.find((t) => !is_length(t)); if (colour === undefined) stops.push({ hint: lengths[0] }); else { stops.push({ colour, at: lengths[0] }); if (lengths[1]) stops.push({ colour, at: lengths[1] }); } }
    kept.set(text, g = { kind, again: !!m[1], how, space, said: i >= 0, hue, stops }); if (kept.size > 2000) kept.delete(kept.keys().next().value); return g;
  }
  // Every stop's place, 0 to 1, and its colour. whole: how long the line is in pixels.
  function placed(g, S, whole) {
    const turn = g.kind === "conic", of = (t) => { const v = value_of(t, S); return turn ? typeof v === "function" ? v(1) : v / 360 : typeof v === "function" ? whole > 0 ? v(whole) / whole : v(1) : whole > 0 ? v / whole : 0; }, s = g.stops.map((p) => p.hint !== undefined ? { hint: of(p.hint) } : { c: ink(p.colour, S), at: p.at === undefined ? null : of(p.at) });
    const real = s; if (real[0].at === null) real[0].at = 0; const last = real.at(-1); if (last.at === null) last.at = 1; let most = -Infinity; for (const p of real) { if (p.hint !== undefined) { p.at = p.hint; } if (p.at !== null) most = p.at = Math.max(p.at, most); }
    for (let i = 1; i < real.length; i++) if (real[i].at === null) { let j = i; while (real[j].at === null) j++; const a = real[i - 1].at, d = (real[j].at - a) / (j - i + 1); for (let k = i; k < j; k++) real[k].at = a + d * (k - i + 1); i = j; }
    const mix = (a, b, t) => { const A = a[3] + (b[3] - a[3]) * t; return A ? [0, 1, 2].map((k) => (a[k] * a[3] + (b[k] * b[3] - a[k] * a[3]) * t) / A).concat(A) : [0, 0, 0, 0]; }, out = [];
    for (let i = 0; i < real.length; i++) {
      const p = real[i]; if (p.hint === undefined) { out.push(p); continue; } const a = real[i - 1], b = real[i + 1], left = p.at - a.at, right = b.at - p.at, all = left + right; if (left === right) continue; if (left <= 0) { out.push({ at: p.at, c: b.c }); continue; } if (right <= 0) { out.push({ at: p.at, c: a.c }); continue; }
      if (g.space !== 12) missing("CSS", "a gradient with a hint in another space"); const where = left > right ? [...[0, 1, 2, 3, 4, 5, 6].map((y) => a.at + left * (7 + y) / 13), p.at + right / 3, p.at + right * 2 / 3] : [a.at + left / 3, a.at + left * 2 / 3, ...[0, 1, 2, 3, 4, 5, 6].map((y) => p.at + right * y / 13)], k = Math.log(.5) / Math.log(left / all);
      for (const x of where) out.push({ at: x, c: { c: mix(a.c.c, b.c.c, ((x - a.at) / all) ** k), old: a.c.old && b.c.old } });
    } return out;
  }
  // The numbers of a brush for skia.rs, for a picture that lies at x, y and is so large.
  inside.gradient = (text, [x, y, w, h], S) => {
    const g = parts(text), move = [1, 0, 0, 1, x, y]; let v, m = move, whole = 1, first;
    if (g.kind === "linear") {
      let a = 180, side = null; if (/^to$/i.test(g.how[0] ?? "")) { side = g.how.slice(1).map((t) => t.toLowerCase()); if (side.length === 1) a = { top: 0, right: 90, bottom: 180, left: 270 }[side[0]]; else { const X = side.includes("left") ? -1 : 1, Y = side.includes("bottom") ? -1 : 1; a = Math.atan2(X * h, Y * w) * 180 / Math.PI; } } else if (g.how[0]) a = value_of(g.how[0], S);
      a = (a % 360 + 360) % 360; let p; if (a === 0) p = [0, h, 0, 0]; else if (a === 90) p = [0, 0, w, 0]; else if (a === 180) p = [0, 0, 0, h]; else if (a === 270) p = [w, 0, 0, 0];
      else { const slope = Math.tan((90 - a) * Math.PI / 180), over = -1 / slope, H = h / 2, W = w / 2, [cx, cy] = a < 90 ? [W, H] : a < 180 ? [W, -H] : a < 270 ? [-W, -H] : [-W, H], c = cy - over * cx, ex = c / (slope - over), ey = over * ex + c; p = [W - ex, H + ey, W + ex, H - ey]; }
      whole = Math.hypot(p[2] - p[0], p[3] - p[1]); v = p;
    } else {
      const k = g.how.findIndex((t) => /^at$/i.test(t)), [cx, cy] = k >= 0 ? spot(g.how.slice(k + 1).join(" "), w, h, S) : [w / 2, h / 2], how = k >= 0 ? g.how.slice(0, k) : g.how;
      if (g.kind === "conic") { const f = how.findIndex((t) => /^from$/i.test(t)), turn = f >= 0 ? value_of(how[f + 1], S) : 0; v = [cx, cy, 0, 360]; const r = (turn - 90) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); m = [c, s, -s, c, x + cx - c * cx + s * cy, y + cy - s * cx - c * cy]; }
      else {
        const sizes = how.filter(is_length), word = how.find((t) => /^(closest|farthest)-/i.test(t))?.toLowerCase() ?? "farthest-corner", round = how.some((t) => /^circle$/i.test(t)) || sizes.length === 1, X = [Math.abs(cx), Math.abs(w - cx)], Y = [Math.abs(cy), Math.abs(h - cy)]; let rx, ry;
        if (sizes.length) { rx = len(sizes[0], S, w); ry = round ? rx : len(sizes[1], S, h); }
        else if (/side$/.test(word)) { const f = word[0] === "c" ? Math.min : Math.max; if (round) rx = ry = f(...X, ...Y); else { rx = f(...X); ry = f(...Y); } }
        else { const f = word[0] === "c" ? Math.min : Math.max, all = X.flatMap((a) => Y.map((b) => [a, b])), d = f(...all.map(([a, b]) => Math.hypot(a, b))), c = all.find(([a, b]) => Math.hypot(a, b) === d); if (round) rx = ry = d; else { const k = f(...X) / f(...Y); if (!(k > 0 && k < Infinity)) { rx = ry = 0; } else { rx = Math.hypot(c[0], c[1] * k); ry = rx / k; } } }
        const flat = rx > 0 && ry > 0 ? rx / ry : 1; if (!(rx > 0 && ry > 0)) rx = 1e-5; whole = rx; v = [cx, cy, 0, rx]; m = [1, 0, 0, 1 / flat, x, y + cy - cy / flat];
      }
    }
    let s = placed(g, S, whole); const space = g.said ? g.space : s.every((p) => p.c.old) ? 12 : 3; first = s[0].at; const last = s.at(-1).at;
    // Stops that lie beyond the line, or come again: the line is made to fit them (gradient_generated_image).
    if (g.again || first < 0 || last > 1) {
      const span = last - first; if (Math.abs(span) < 1.1920929e-7) { if (g.kind === "radial" && !g.again && first > 1) v = [v[0], v[1], 0, v[3] * first]; const a = Math.max(0, Math.min(1, first)); s = g.again ? [{ at: a, c: s.at(-1).c }] : [{ at: a, c: s[0].c }, { at: a, c: s.at(-1).c }]; }
      else {
        s = s.map((p) => ({ at: Math.min(1, (p.at - first) / span), c: p.c }));
        if (g.kind === "linear") { const [a, b, c, d] = v; v = [a + first * (c - a), b + first * (d - b), a + last * (c - a), b + last * (d - b)]; }
        else if (g.kind === "conic") v = [v[0], v[1], v[2] + 360 * first, v[2] + 360 * last];
        else { let r0 = v[3] * first, r1 = v[3] * last; if (r0 < 0) { if (g.again) { const n = Math.ceil(-r0 / (r1 - r0)) * (r1 - r0); r0 += n; r1 += n; } else { const cut = -r0 / (r1 - r0), i = s.findIndex((p) => p.at > cut); if (i < 0) { s = [{ at: 0, c: s.at(-1).c }]; } else { const a = s[i - 1], b = s[i], t = (cut - a.at) / (b.at - a.at), A = a.c.c, B = b.c.c, al = A[3] + (B[3] - A[3]) * t, c = al ? [0, 1, 2].map((k) => (A[k] * A[3] * (1 - t) + B[k] * B[3] * t) / al).concat(al) : [0, 0, 0, 0]; s = [{ at: 0, c: { c } }, ...s.slice(i).map((p) => ({ at: (p.at - cut) / (1 - cut), c: p.c }))]; } r0 = 0; } } v = [v[0], v[1], r0, r1]; }
      }
    }
    return [5, { linear: 1, radial: 2, conic: 3 }[g.kind], g.again ? 1 : 0, space, g.hue, ...m, ...v, ...Array(6 - v.length).fill(0), s.length, ...s.flatMap((p) => [p.at, ...p.c.c])];
  };

  // ---- Pictures by their address ----
  const address = (p) => { const m = /^url\(\s*(["']?)([^]*?)\1\s*\)$/i.exec(p.trim()); return m ? m[2] : null; }, is_gradient = (p) => /gradient\(/i.test(p);
  const found = (p) => { const a = address(p); if (a === null) return missing("CSS", p.slice(0, 60)); const made = inside.read_picture(a); if (!made) console.error(`cannot load ${a}`); return made; };
  inside.picture_size = (p) => { if (is_gradient(p)) return { w: null, h: null, r: null }; const f = found(p); if (f?.drawing) return { w: f.own[0], h: f.own[1], r: f.own[2] }; return f ? { w: f.width, h: f.height, r: f.height ? f.width / f.height : null } : { w: 0, h: 0, r: null }; };
  inside.draw_picture = (g, p, box, S, how, part = box) => {
    if (is_gradient(p)) return g.fill(part, null, inside.gradient(p, box, S), how); const f = found(p); if (!f) return; if (f.drawing) return inside.draw_drawing(g, f, [box[2], box[3]], [0, 0, box[2], box[3]], box, how); g.again?.();
    const from = inside.source(new window.ImageBitmap(f), g); g.image(from, [0, 0, f.width, f.height], box, /^(pixelated|crisp-edges)$/.test(S.imageRendering) ? 0 : from.smooth ?? 1, how);
  };

  // ---- Shapes that cut ----
  // A shape in a box as { box, r } or { way, rule }. null: it lets everything through; false: nothing.
  inside.basic_shape = (text, [x, y, w, h], S) => {
    const [, name, all] = /^([\w-]+)\(([^]*)\)$/.exec(text) ?? missing("CSS", `clip-path: ${text.slice(0, 40)}`), L = (t, of) => len(t, S, of);
    const cut = (rest, l, t, W, H) => { const r = rest.length ? round(rest.join(" "), W, H, S, w, h) : null; return { box: [l, t, Math.max(0, W), Math.max(0, H)], r }; }, rounds = (a) => { const i = a.findIndex((t) => /^round$/i.test(t)); return i < 0 ? [a, []] : [a.slice(0, i), a.slice(i + 1)]; };
    switch (name.toLowerCase()) {
      case "inset": { const [a, r] = rounds(words(all)), [t, e = t, b = t, l = e] = a; let T = L(t, h), R = L(e, w), B = L(b, h), E = L(l, w); if (E + R > w) { const k = w / (E + R); E *= k; R *= k; } if (T + B > h) { const k = h / (T + B); T *= k; B *= k; } return cut(r, x + E, y + T, w - E - R, h - T - B); }
      case "xywh": { const [a, r] = rounds(words(all)); return cut(r, x + L(a[0], w), y + L(a[1], h), L(a[2], w), L(a[3], h)); }
      case "rect": { const [a, r] = rounds(words(all)), v = (t, of, auto) => /^auto$/i.test(t) ? auto : L(t, of), T = v(a[0], h, 0), R = v(a[1], w, w), B = v(a[2], h, h), E = v(a[3], w, 0); return cut(r, x + E, y + T, Math.max(0, R - E), Math.max(0, B - T)); }
      case "circle": case "ellipse": { const a = words(all), k = a.findIndex((t) => /^at$/i.test(t)), [cx, cy] = k >= 0 ? spot(a.slice(k + 1).join(" "), w, h, S) : [w / 2, h / 2], size = k >= 0 ? a.slice(0, k) : a, X = [Math.abs(cx), Math.abs(w - cx)], Y = [Math.abs(cy), Math.abs(h - cy)], one = (t, d, of) => !t || /^closest-side$/i.test(t) ? Math.min(...d) : /^farthest-side$/i.test(t) ? Math.max(...d) : Math.max(0, L(t, of)), round = name.toLowerCase() === "circle", rx = round ? one(size[0], [...X, ...Y], Math.hypot(w, h) / Math.SQRT2) : one(size[0], X, w), ry = round ? rx : one(size[1], Y, h); return { box: [x + cx - rx, y + cy - ry, 2 * rx, 2 * ry], r: [[rx, ry], [rx, ry], [rx, ry], [rx, ry]] }; }
      case "polygon": { const a = commas(all); let rule = "nonzero"; if (/^(nonzero|evenodd)$/i.test(a[0])) rule = a.shift().toLowerCase(); if (/^round\b/i.test(a[0])) missing("CSS", "polygon(round …)"); const way = new Way(); a.forEach((p, i) => { const [u, v] = words(p), q = [x + L(u, w), y + L(v, h)]; if (i) way.lineTo(...q); else way.moveTo(...q); }); way.closePath(); return { way, rule }; }
      case "path": { const a = commas(all); let rule = "nonzero"; if (/^(nonzero|evenodd)$/i.test(a[0])) rule = a.shift().toLowerCase(); const way = new Way(); way.add(new window.Path2D(a.join(",").trim().replace(/^(["'])([^]*)\1$/, "$2")), [1, 0, 0, 1, x, y]); return { way, rule }; }
      default: return missing("CSS", `clip-path: ${name}()`);
    }
  };
  // Corner radii as after "round", made to fit.
  const round = (text, w, h, S, of_w = w, of_h = h) => { const four = (t) => { const [a, b = a, c = a, d = b] = words(t); return [a, b, c, d]; }, [p, q = p] = split_css(text, /\//), X = four(p).map((t) => Math.max(0, len(t, S, of_w))), Y = four(q).map((t) => Math.max(0, len(t, S, of_h))), all = X.map((v, i) => v > 0 && Y[i] > 0 ? [v, Y[i]] : [0, 0]), [a, b, c, d] = all, k = Math.min(1, w / (a[0] + b[0]), w / (d[0] + c[0]), h / (a[1] + d[1]), h / (b[1] + c[1])); return all.some((r) => r[0]) ? k < 1 ? all.map((r) => [r[0] * k, r[1] * k]) : all : null; };
  // A canvas is a layer of its own to Chrome's compositor, which cuts a layer by a rectangle on whole pixels, those it touches kept.
  const layered = (b) => b?.inner === "replaced" && b.node.localName === "canvas";
  function wide(g, [x, y, w, h]) { const m = g.m; if (!m.is2D || m.b || m.c || !(m.a > 0 && m.d > 0)) return [x, y, w, h]; const low = (v, k, o) => (Math.floor(v * k + o + 1e-3) - o) / k, up = (v, k, o) => (Math.ceil(v * k + o - 1e-3) - o) / k, X = low(x, m.a, m.e), Y = low(y, m.d, m.f); return [X, Y, up(x + w, m.a, m.e) - X, up(y + h, m.d, m.f) - Y]; }
  // Only then do Chrome's compositor and not its painter mix, and cut otherwise.
  const canvas_mixes = () => [...document.getElementsByTagName("canvas")].some((c) => { for (let k = c.$box; k; k = k.up) if (inside.now_of(k.S).mixBlendMode !== "normal") return true; return false; });
  inside.clip_path = (g, S, box, b) => {
    const w = words(S.clipPath), shape = w.find((t) => /\(/.test(t)), which = w.find((t) => /-box$/i.test(t)) ?? "border-box"; let [x, y, W, H] = box; if (!b && (w.some((t) => /-box$/i.test(t)) || shape && !/^url\(/i.test(shape) && /%|\bcalc/i.test(shape) && !w)) missing("SVG", `clip-path: ${S.clipPath}`); if (shape && /^url\(/i.test(shape) && S.magnified !== 1 && S.magnified !== undefined) missing("CSS", "clip-path of another element and zoom");
    if (b && b.b && !/^(border|stroke|view)-box$/i.test(which)) { const add = /^margin-box$/i.test(which) ? b.m.map((v) => -(v ?? 0)) : /^(content|fill)-box$/i.test(which) ? b.b.map((v, i) => v + b.p[i]) : b.b; x += add[3]; y += add[0]; W -= add[1] + add[3]; H -= add[0] + add[2]; }
    if (!shape) { g.clip([x, y, W, H], inside.corners(S, W, H)); return true; } const a = address(shape); if (a !== null) return inside.clip_by(g, a, [x, y, W, H], S);
    const s = inside.basic_shape(shape, [x, y, W, H], S); if (s.way) { if (s.way.empty) return false; g.clip_way(s.way, s.rule); } else { if (!(s.box[2] > 0 && s.box[3] > 0)) return false; const own = layered(b); if (S.mixBlendMode !== "normal" && (s.r || !own && s.box.some((v) => Math.abs(v - Math.round(v)) > 1e-3)) && canvas_mixes()) missing("CSS", "mix-blend-mode on what clip-path cuts by an inset or a circle, where a canvas mixes too"); g.clip(own && !s.r ? wide(g, s.box) : s.box, s.r); } return true;
  };

  // ---- Masks ----
  // Cuts what was painted since the last layer began by the mask of an element.
  inside.mask = (g, b, S, box) => {
    const all = commas(S.maskImage), pick = (k, auto) => { const l = commas(S[k] ?? auto); return (i) => l[i % l.length]; }, P = pick("maskPosition"), Z = pick("maskSize"), R = pick("maskRepeat"), O = pick("maskOrigin", "border-box"), C = pick("maskClip", "border-box"); g.layer({ op: "destination-in" });
    for (let i = all.length - 1; i >= 0; i--) { const p = all[i], id = address(p); if (p === "none") continue; if (id?.startsWith("#")) { inside.mask_by(g, id, box, S); continue; } const [x, y] = inside.place(P(i)), whole = snap(box), e = b?.b ?? [0, 0, 0, 0], pad = b?.p ?? [0, 0, 0, 0], area = (k, loose) => { const d = /^content/.test(k) ? e.map((v, i) => v + pad[i]) : /^padding/.test(k) ? e : [0, 0, 0, 0]; const at = (w) => [w[0] + d[3], w[1] + d[0], w[2] - d[1] - d[3], w[3] - d[0] - d[2]]; return loose ? at(box) : snap(at(whole)); }; inside.tiles(g, p, { S, area: area(C(i)), round: null, home: area(O(i)), x, y, size: Z(i), repeat: R(i), loose: area(C(i), true), free: area(O(i), true) }); }
    g.restore();
  };

  // ---- Glass ----
  // What is under an element already, through its filter, within its box.
  inside.behind = (g, b, S, box) => { if (S.filter !== "none" || S.maskImage !== "none" || /url\(/i.test(S.clipPath) || !b.up || inside.sizes_blurred?.(S)) missing("CSS", "backdrop-filter together with another effect"); if (/url\(/i.test(S.backdropFilter) || Math.max(box[2], box[3]) > 8192) missing("CSS", "backdrop-filter by a drawing, or of a very large box"); for (const m of S.backdropFilter.matchAll(/blur\(\s*([\d.]+)px/gi)) if (+m[1] > 200) missing("CSS", `backdrop-filter: ${S.backdropFilter}`); const f = inside.css_filter(S.backdropFilter, S, b, box, g); if (!f[0]) return; const [x, y, w, h] = snap(box), r = inside.corners(S, box[2], box[3]); put(19, x, y, x + w, y + h, ...(r ? r.flat() : [0, 0, 0, 0, 0, 0, 0, 0]), Math.min(1, S.opacity)); frame.all(f); };
})();

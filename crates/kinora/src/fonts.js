// Fonts that come with the page: @font-face, FontFace and document.fonts.
(() => {
  const window = globalThis, inside = window.__inside, { missing, wrongly, commas, words } = inside;
  const plain = (name) => name.trim().replace(/^["']|["']$/g, "").toLowerCase(), read = new Map();
  // A font's file as a face at its plain setting, with its axes: { face, axes }. null: nobody can read it.
  function taken(key, bytes) { if (key && read.has(key)) return read.get(key); const face = bytes ? native.font(bytes) : -1, f = face < 0 ? null : { face, axes: native.axes(face) }; if (key) read.set(key, f); return f; }
  const WEIGHT = { normal: 400, bold: 700 };
  class FontFace {
    #from; #text;
    constructor(family, from, how = {}) {
      this.family = String(family); Object.assign(this, { style: "normal", weight: "normal", stretch: "normal", unicodeRange: "U+0-10FFFF", variant: "normal", featureSettings: "normal", display: "auto", ascentOverride: "normal", descentOverride: "normal", lineGapOverride: "normal", sizeAdjust: "100%" }, how); this.status = "unloaded"; this.#from = from;
      this.loaded = new Promise((done, fail) => { this.$done = done; this.$fail = fail; }); this.loaded.catch(() => {}); if (typeof from !== "string") this.$finish();
      for (const k of ["unicodeRange", "ascentOverride", "descentOverride", "lineGapOverride", "sizeAdjust"]) if (this[k] !== { unicodeRange: "U+0-10FFFF", sizeAdjust: "100%" }[k] && this[k] !== "normal") missing("@font-face", k);
    }
    // A file is there a little later, never within the same turn of the page's script: until then the next font of the list writes.
    load() { if (this.status === "unloaded") { this.status = "loading"; Promise.resolve().then(() => this.$finish()); } return this.loaded; }
    $finish() {
      if (this.$tried) return; this.$tried = true; let f = null;
      if (typeof this.#from === "string") for (const one of commas(this.#from)) { const m = /^url\(\s*(["']?)([^]*?)\1\s*\)/i.exec(one), l = /^local\(\s*(["']?)([^]*?)\1\s*\)/i.exec(one); if (l) missing("@font-face", "local()"); if (!m) continue; f = taken(m[2], read.has(m[2]) ? null : inside.file(m[2])); if (f) break; console.error(`cannot load the font ${m[2]}`); }
      else { const b = this.#from; f = taken(null, new Uint8Array(b.buffer ?? b, b.byteOffset ?? 0, b.byteLength)); }
      this.$font = f; this.status = f ? "loaded" : "error"; inside.fonts_changed(); if (f) this.$done(this); else this.$fail(new window.DOMException("A network error occurred.", "NetworkError"));
    }
    get $widths() { return this.$wide ??= words(String(this.stretch)).map((w) => w === "normal" ? 100 : inside.font_widths[w] ?? parseFloat(w)); }
    get $weights() { return this.$range ??= words(String(this.weight)).map((w) => WEIGHT[w] ?? +w); }
  }
  const all = [], own = new Set(); let styled = [];
  class FontFaceSet extends window.EventTarget {
    status = "loaded"; get ready() { inside.fonts_settle(); return Promise.resolve(this); } get size() { return here().length; }
    add(f) { if (!own.has(f)) { own.add(f); gather(); } return this; } delete(f) { const had = own.delete(f); gather(); return had; } clear() { own.clear(); gather(); } has(f) { return here().includes(f); } forEach(fn) { here().forEach((f) => fn(f, f, this)); }
    values() { return here().values(); } keys() { return here().values(); } entries() { return here().map((f) => [f, f]).values(); } [Symbol.iterator]() { return here().values(); }
    async load(text) { inside.current_sheets(); const f = inside.font_parts(String(text), 16); if (!f) throw wrongly("SyntaxError", `Could not resolve '${text}' as a font.`); const out = []; for (const name of f.names) { const one = pick(name, f.weight, f.italic); if (one) { await one.load(); out.push(one); } } return out; }
    check(text) { inside.current_sheets(); const f = inside.font_parts(String(text), 16); if (!f) throw wrongly("SyntaxError", `Could not resolve '${text}' as a font.`); return f.names.every((name) => { const one = pick(name, f.weight, f.italic); return !one || one.status === "loaded"; }); }
  }
  const here = () => { inside.current_sheets(); return all; };
  // Everything the page writes with now is loaded.
  inside.fonts_settle = () => { if (here().every((f) => f.$tried)) return; inside.tree(); for (const f of all) if (f.status === "loading") f.$finish(); };
  const gather = () => { all.splice(0, all.length, ...styled, ...own); inside.fonts_changed(); };
  // The faces the page's style sheets name.
  const made = new Map(); inside.page_faces = (faces) => {
    // A family called `serif` without quotes is no name, and Chrome drops the rule.
    const next = faces.filter((d) => !/^\s*(serif|sans-serif|cursive|fantasy|monospace|system-ui|math)\s*$/i.test(d["font-family"] ?? "")).map((d) => { const key = JSON.stringify(d); let f = made.get(key); if (!f) { const { "font-family": family = "", src = "", "font-weight": weight = "normal", "font-style": style = "normal", "unicode-range": range, "font-stretch": stretch = "normal", "size-adjust": size = "100%", "font-display": display = "auto", ...more } = d; for (const k in more) missing("@font-face", k); made.set(key, f = new FontFace(plain(family), src, { weight, style, stretch, display, sizeAdjust: size, ...range ? { unicodeRange: range } : {} })); } return f; });
    if (next.length !== styled.length || next.some((f, i) => f !== styled[i])) { styled = next; gather(); }
  };
  // The face of a family nearest to a weight, by the CSS rules; of equals the last. null: the page brings no such family.
  function pick(name, weight, italic) {
    const key = plain(name); if (new Set(all.filter((f) => plain(f.family) === key).map((f) => String(f.stretch))).size > 1) missing("@font-face", "font-stretch: faces of several widths"); let best = null, least = Infinity;
    for (const f of all) {
      if (plain(f.family) !== key) continue; const [a, b = a] = f.$weights, slanted = !/^normal/.test(f.style); let off = weight >= a && weight <= b ? 0 : weight < a ? a - weight : weight - b;
      if (off) { const under = weight > b; if (weight < 400 ? !under : weight > 500 ? under : under ? true : a > 500) off += 1000; if (weight >= 400 && weight <= 500 && !under && a > 500) off += 1000; } if (slanted !== !!italic) off += 1e5; if (off <= least) { least = off; best = f; }
    } return best;
  }
  // The number of the face to write with, its FontFace if that has to be loaded first, or null if the page brings no such family. more: "tnum=1 opsz:32", what else is asked of it.
  inside.web_face = (name, weight, italic, size, more = "", width = 100) => {
    inside.current_sheets(); const f = pick(name, weight, italic); if (!f) return null; if (!f.$tried) return f; if (!f.$font) return null; const { face, axes } = f.$font, [a, b = a] = f.$weights, to = {};
    const lacks = (weight >= 600 && b < 600 ? 1 : 0) | (italic && /^normal/.test(f.style) ? 2 : 0);
    if (italic && (axes.ital || axes.slnt)) missing("@font-face", "a slant that can be varied"); if (axes.wght && lacks & 1 && String(f.weight) === "normal") missing("@font-face", "a weight that can be varied without a font-weight"); if (axes.wght) to.wght = Math.max(axes.wght[0], Math.min(axes.wght[2], Math.max(a, Math.min(b, weight)))); if (axes.wdth) { const [c, d = c] = f.$widths; to.wdth = Math.max(axes.wdth[0], Math.min(axes.wdth[2], Math.max(c, Math.min(d, width)))); } if (axes.opsz) to.opsz = Math.max(axes.opsz[0], Math.min(axes.opsz[2], size));
    const rest = []; for (const w of more.split(" ").filter(Boolean)) { if (w.startsWith("opsz~")) { if (axes.opsz && !/opsz:/.test(more)) to.opsz = Math.max(axes.opsz[0], Math.min(axes.opsz[2], +w.slice(5))); continue; } const m = /^(....):(.+)$/.exec(w); if (m) { if (axes[m[1]]) to[m[1]] = Math.max(axes[m[1]][0], Math.min(axes[m[1]][2], +m[2])); } else rest.push(w); }
    return native.feign(native.vary(face, [...Object.entries(to).map(([k, v]) => `${k}:${v}`), ...rest].join(" ")), lacks);
  };
  Object.assign(window, { FontFace, FontFaceSet }); window.document.fonts = new FontFaceSet();
})();

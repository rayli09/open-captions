// Style sheets: reading them, which of their lines an element gets, what those come to, and how they move in time.
(() => {
  const window = globalThis, inside = window.__inside, { missing, split_css, read_colour, told_colour, selectors, matching, kebab, camel, HTML, SVG, wrongly } = inside;

  // ---- Reading a sheet ----
  const bare = (t) => t.replace(/\/\*[^]*?\*\//g, " ");
  // Splits "head { body } head { body } a: b;" into parts, whatever stands in quotes and brackets.
  function* pieces(text) {
    let from = 0, deep = 0, quote = null, head = null, round = 0;
    for (let i = 0; i < text.length; i++) {
      const c = text[i]; if (quote) { if (c === "\\") i++; else if (c === quote) quote = null; continue; }
      if (c === '"' || c === "'") quote = c; else if (c === "\\") i++; else if (c === "(") { round++; if (/url\($/i.test(text.slice(i - 3, i + 1)) && !/^\s*["']/.test(text.slice(i + 1, i + 9))) { i = text.indexOf(")", i); if (i < 0) i = text.length; round--; } } else if (c === ")") round--;
      else if (round > 0) continue;
      else if (c === "{") { if (!deep++) { head = text.slice(from, i).trim(); from = i + 1; } } else if (c === "}") { if (!--deep) { yield [head, text.slice(from, i)]; from = i + 1; head = null; } if (deep < 0) { deep = 0; from = i + 1; } } else if (c === ";" && !deep) { const line = text.slice(from, i).trim(); if (line) yield [line, null]; from = i + 1; }
    }
    if (deep) yield [head, text.slice(from)]; else { const line = text.slice(from).trim(); if (line) yield [line, null]; }
  }
  const declaration = (line) => { const at = line.indexOf(":"); if (at < 1) return null; let value = line.slice(at + 1).trim(), name = line.slice(0, at).trim(); if (!/^[\w-]+$/.test(name)) return null; const how = /!\s*important\s*$/i.test(value); if (how) value = value.replace(/!\s*important\s*$/i, "").trim(); if (!name.startsWith("--")) name = name.toLowerCase(); return value || name.startsWith("--") ? [name, value, how] : null; };
  // rules: { list of selectors, lines, order }; frames by name; kinds by custom property; fonts.
  function read_sheet(text, into) {
    const { rules } = into;
    const inner = (body, list, deep) => {
      let lines = []; const flush = () => { if (lines.length && list) rules.push({ list, lines, order: into.order++, layer: into.layer }); lines = []; };
      for (const [head, block] of pieces(body)) {
        if (block === null) { if (head[0] === "@") at_line(head); else if (list) { if (/^[^:]*\\/.test(head)) missing("CSS", head); const d = declaration(head); if (d) lines.push(...lined(...d)); } continue; }
        flush();
        if (head[0] === "@") at_block(head, block, list, deep);
        else {
          let own; try { own = selectors(list ? nested(head, deep) : head); } catch { continue; }   // a selector nobody can read takes its rule with it
          inner(block, own, list ? nested(head, deep) : head);
        }
      }
      flush();
    };
    const nested = (head, outer) => split_css(head, /,/).map((s) => { s = s.trim(); const o = split_css(outer, /,/).length > 1 ? `:is(${outer})` : outer; return s.includes("&") ? s.replaceAll("&", o) : `${o} ${s}`; }).join(", ");
    const at_line = (head) => { const [, name, rest] = /^@([\w-]+)\s*([^]*)$/.exec(head) ?? []; if (name === "import") { const url = /^(?:url\()?\s*["']?([^"')\s]+)/.exec(rest)?.[1], b = url && inside.file(url); if (b) read_sheet(bare(new TextDecoder().decode(b)), into); else console.error(`cannot load ${url}`); } else if (name === "layer") for (const n of rest.split(",")) into.layers.add(n.trim()); };
    const at_block = (head, block, list, deep) => {
      const [, name, rest] = /^@([\w-]+)\s*([^]*)$/.exec(head) ?? [];
      switch (name.replace(/^-webkit-/, "")) {
        case "media": if (media(rest)) inner(block, list, deep); break; case "supports": if (window.CSS.supports(rest)) inner(block, list, deep); break;
        case "layer": { const old = into.layer; if (rest) into.layers.add(rest); into.layer = rest || `${into.order}`; into.layers.add(into.layer); inner(block, list, deep); into.layer = old; break; }
        case "keyframes": { const frames = []; for (const [stops, body] of pieces(block)) { if (body === null) continue; const lines = [...pieces(body)].flatMap(([l, b]) => b === null ? [declaration(l)].filter(Boolean) : []); for (const s of stops.split(",")) { const t = s.trim(); frames.push({ at: t === "from" ? 0 : t === "to" ? 1 : parseFloat(t) / 100, lines: lines.flatMap(([k, v]) => lined(k, v, false)) }); } } into.frames.set(rest.trim().replace(/^["']|["']$/g, ""), frames); break; }
        case "font-face": into.faces.push(Object.fromEntries([...pieces(block)].flatMap(([l]) => { const d = declaration(l); return d ? [[d[0], d[1]]] : []; }))); break;
        case "property": into.kinds.set(rest.trim(), Object.fromEntries([...pieces(block)].flatMap(([l]) => { const d = declaration(l); return d ? [[d[0], d[1]]] : []; }))); break;
        case "container": case "scope": case "starting-style": missing(`@${name}`); break;
        default: break;   // @page, @font-feature-values: nothing on a screen
      }
    };
    inner(bare(text), null, "");
  }
  // Media queries that a stage can answer.
  function media(text) {
    return split_css(text.toLowerCase(), /,/).some((q) => { q = q.trim(); const not = /^not\s/.test(q); q = q.replace(/^(not|only)\s+/, ""); const yes = q.split(/\s+and\s+/).every((part) => {
      part = part.trim(); if (part === "all" || part === "screen" || !part) return true; if (part === "print") return false; const m = /^\(\s*(?:(min|max)-)?([\w-]+)\s*(?:([:<>=]+)\s*([^)]+))?\)$/.exec(part); if (!m) return missing("@media", part);
      const [, side, name, sign, value] = m, W = window.innerWidth, H = window.innerHeight, v = value?.trim(), n = () => /\//.test(v) ? v.split("/").reduce((a, b) => a / b) : number_of(v, null);
      const is = { width: W, height: H, "aspect-ratio": W / H, "device-pixel-ratio": 1, resolution: 1, "-webkit-device-pixel-ratio": 1 }[name];
      if (is !== undefined) return side === "min" ? is >= n() : side === "max" ? is <= n() : sign === undefined ? is > 0 : sign === ":" || sign === "=" ? Math.abs(is - n()) < 1e-6 : sign === ">" ? is > n() : sign === ">=" ? is >= n() : sign === "<" ? is < n() : is <= n();
      return ({ orientation: W >= H ? "landscape" : "portrait", "prefers-color-scheme": "light", "prefers-reduced-motion": "no-preference", hover: "hover", pointer: "fine", "color-gamut": "srgb", scripting: "enabled" })[name] === v;
    }); return yes !== not; });
  }
  window.matchMedia = (text) => ({ matches: media(text), media: text, addEventListener() {}, addListener() {}, removeEventListener() {} });

  // ---- Numbers and lengths ----
  // A length is a number of pixels, or, where a share of something not known yet is in it, a function of that something, with .share = [pixels, share] if it is that simple.
  const UNITS = { px: 1, pt: 4 / 3, pc: 16, in: 96, cm: 96 / 2.54, mm: 96 / 25.4, q: 96 / 101.6 }, TURNS = { deg: 1, grad: .9, rad: 180 / Math.PI, turn: 360 };
  const mixed = (px, share) => share ? Object.assign((of) => px + share * of, { share: [px, share] }) : px;
  const at = (v, of) => typeof v === "function" ? v(of) : v;
  const TOKENS = /\s*(?:([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)([a-z%]*)|(-?[a-z][\w-]*)(\()?|([()+*/,-]))/giy;
  function unit(n, u, S) {
    if (!u) return n; u = u.toLowerCase(); const big = S?.magnified ?? 1; if (UNITS[u]) return n * UNITS[u] * big; if (TURNS[u]) return n * TURNS[u];
    switch (u) {
      case "%": return mixed(0, n / 100); case "em": return n * (S ? S.em : 16); case "rem": return n * (inside.root_size?.() ?? 16) * big; case "s": return n * 1000; case "ms": return n; case "dppx": case "x": return n;
      case "vw": case "svw": case "lvw": case "dvw": case "vi": case "cqw": case "cqi": return n * window.innerWidth / 100 * big; case "vh": case "svh": case "lvh": case "dvh": case "vb": case "cqh": case "cqb": return n * window.innerHeight / 100 * big; case "vmin": case "cqmin": return n * Math.min(window.innerWidth, window.innerHeight) / 100 * big; case "vmax": case "cqmax": return n * Math.max(window.innerWidth, window.innerHeight) / 100 * big;
      case "ex": case "cap": case "ic": if (S?.$of) missing("CSS", `the unit ${u}`); case "ch": return n * inside.font_unit(S, u); case "lh": return n * S.line_height; case "fr": return n;
    }
    return missing("CSS", `the unit ${u}`);
  }
  const join = (a, b, f) => { if (typeof a === "number" && typeof b === "number") return f(a, b); return Object.assign((of) => f(at(a, of), at(b, of)), {}); };
  const add = (a, b, k = 1) => { if (typeof a === "number" && typeof b === "number") return a + k * b; const p = a.share ?? (typeof a === "number" ? [a, 0] : null), q = b.share ?? (typeof b === "number" ? [b, 0] : null); return p && q ? mixed(p[0] + k * q[0], p[1] + k * q[1]) : join(a, b, (x, y) => x + k * y); };
  const times = (a, k) => typeof a === "number" ? a * k : a.share ? mixed(a.share[0] * k, a.share[1] * k) : (of) => a(of) * k;
  const D = Math.PI / 180;
  // Reads one value, sums and all. Gives undefined if it is none.
  function value_of(text, S) {
    const quick = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)([a-z%]*)$/i.exec(text); if (quick) return unit(+quick[1], quick[2], S);
    if (!/^[+-]?(calc|min|max|clamp|round|mod|rem|sin|cos|tan|asin|acos|atan|atan2|pow|sqrt|hypot|log|exp|abs|sign|-webkit-calc)\(/i.test(text)) return undefined;
    const list = []; TOKENS.lastIndex = 0; let end = 0; while (end < text.length) { TOKENS.lastIndex = end; const m = TOKENS.exec(text); if (!m) { if (/^\s*$/.test(text.slice(end))) break; return undefined; } end = TOKENS.lastIndex; if (m[1] !== undefined) { const last = list.at(-1); if (/^[+-]/.test(m[1]) && last && (last.n !== undefined || last === ")") && !/^\s/.test(m[0])) { list.push(m[1][0], { n: unit(+m[1].slice(1), m[2], S) }); } else list.push({ n: unit(+m[1], m[2], S) }); } else if (m[3]) list.push(m[4] ? { f: m[3].toLowerCase() } : { word: m[3].toLowerCase() }); else list.push(m[5]); }
    let i = 0; const sum = () => { let v = product(); while (list[i] === "+" || list[i] === "-") { const k = list[i++] === "+" ? 1 : -1; v = add(v, product(), k); } return v; };
    const product = () => { let v = one(); while (list[i] === "*" || list[i] === "/") { if (list[i++] === "*") { const w = one(); v = typeof w === "number" ? times(v, w) : typeof v === "number" ? times(w, v) : join(v, w, (a, b) => a * b); } else { const w = one(); v = typeof w === "number" ? times(v, 1 / w) : join(v, w, (a, b) => a / b); } } return v; };
    const several = () => { const all = []; do { if (list[i]?.word && /^(nearest|up|down|to-zero|none)$/.test(list[i].word)) all.push(list[i++].word); else all.push(sum()); } while (list[i] === "," && ++i); i++; return all; };
    const one = () => {
      const t = list[i++]; if (t === "(") { const v = sum(); i++; return v; } if (t === "-") return times(one(), -1); if (t === "+") return one(); if (t?.n !== undefined) return t.n; if (t?.word) return { pi: Math.PI, e: Math.E, infinity: Infinity, "-infinity": -Infinity, nan: NaN }[t.word] ?? missing("CSS", `calc() with ${t.word}`);
      const a = t?.f ? several() : missing("CSS", text), all = (f) => a.slice(1).reduce((x, y) => join(x, y, f), a[0]), only = (f) => typeof a[0] === "number" ? f(a[0]) : (of) => f(a[0](of));
      switch (t.f) {
        case "calc": case "-webkit-calc": return a[0]; case "min": return all(Math.min); case "max": return all(Math.max); case "clamp": return join(a[0] === "none" ? -Infinity : a[0], join(a[1], a[2] === "none" ? Infinity : a[2], Math.min), Math.max);
        case "sin": return only((v) => Math.sin(angled(a, v))); case "cos": return only((v) => Math.cos(angled(a, v))); case "tan": return only((v) => Math.tan(angled(a, v))); case "asin": return Math.asin(a[0]) / D; case "acos": return Math.acos(a[0]) / D; case "atan": return Math.atan(a[0]) / D; case "atan2": return join(a[0], a[1], (y, x) => Math.atan2(y, x) / D);
        case "pow": return a[0] ** a[1]; case "sqrt": return Math.sqrt(a[0]); case "hypot": return typeof a[0] === "number" ? Math.hypot(...a) : missing("CSS", text); case "log": return a.length > 1 ? Math.log(a[0]) / Math.log(a[1]) : Math.log(a[0]); case "exp": return Math.exp(a[0]); case "abs": return only(Math.abs); case "sign": return only(Math.sign);
        case "mod": return join(a[0], a[1], (x, y) => x - y * Math.floor(x / y)); case "rem": return join(a[0], a[1], (x, y) => x % y);
        case "round": { const how = typeof a[0] === "string" ? a.shift() : "nearest"; return join(a[0], a[1] ?? 1, (x, y) => y * ({ nearest: Math.round, up: Math.ceil, down: Math.floor, "to-zero": Math.trunc })[how](x / y)); }
      }
      return missing("CSS", `${t.f}()`);
    };
    // Angles come as degrees; a sine of a bare number takes it as radians.
    const angled = (_, v) => /\d(deg|grad|rad|turn)\b/i.test(text) ? v * D : v;
    return sum();
  }
  const number_of = (text, S) => { const v = value_of(text, S); return typeof v === "number" ? v : NaN; };

  // ---- The properties: whether children have them too, what they are when nobody says, and of which kind ----
  const LP = (t, S) => /\)\s+[\w.+-]/.test(t) && words(t).length > 1 ? t : value_of(t, S) ?? t, LEN = (t, S) => { const v = value_of(t, S); return v === undefined ? (({ thin: 1, medium: 3, thick: 5, normal: 0, none: 0 })[t] ?? 0) * (S?.magnified ?? 1) : at(v, 0); }, NUM = (t, S) => { const v = value_of(t, S); return v === undefined ? NaN : at(v, 1); }, WORD = (t) => t.toLowerCase(), RAW = (t) => t;
  const COLOUR = (t, S) => /^currentcolor$/i.test(t) ? S.color : seen_colour(t, S);
  const seen_colour = (t, S) => { const c = read_colour(t, () => read_colour(S.color).c); return c ? /currentcolor/i.test(t) ? told_colour(c) : t : missing("CSS", `the colour ${t}`); };
  const P = {}, define = (heirs, kind, text) => { for (const line of text.trim().split(/\s*\n\s*|\s*;\s*/)) if (line) { const [name, start = ""] = line.split(/\s*:\s*/); P[name] = { heirs, kind, start }; } };
  define(true, WORD, "visibility: visible; white-space-collapse: collapse; text-wrap-mode: wrap; text-wrap-style: auto; text-align: start; text-align-last: auto; text-transform: none; direction: ltr; writing-mode: horizontal-tb; text-orientation: mixed; word-break: normal; overflow-wrap: normal; line-break: auto; hyphens: manual; list-style-position: outside; border-collapse: separate; caption-side: top; empty-cells: show; font-style: normal; font-kerning: auto; font-variant-caps: normal; font-variant-numeric: normal; font-variant-ligatures: normal; font-variant-east-asian: normal; font-variant-position: normal; font-optical-sizing: auto; font-synthesis: weight style small-caps; text-rendering: auto; -webkit-font-smoothing: auto; image-rendering: auto; pointer-events: auto; cursor: auto; user-select: auto; text-anchor: start; stroke-linecap: butt; stroke-linejoin: miter; fill-rule: nonzero; clip-rule: nonzero; shape-rendering: auto; color-interpolation: srgb; color-interpolation-filters: linearrgb; paint-order: normal; dominant-baseline: auto; text-emphasis-position: over; ruby-position: over; text-underline-position: auto; text-decoration-skip-ink: auto; -webkit-text-security: none; color-scheme: normal; hanging-punctuation: none; print-color-adjust: economy; forced-color-adjust: auto");
  define(true, RAW, "font-family: \"Times New Roman\"; font-feature-settings: normal; font-variation-settings: normal; quotes: auto; list-style-image: none; marker-start: none; marker-mid: none; marker-end: none; stroke-dasharray: none; text-shadow: none; text-emphasis-style: none; hyphenate-character: auto; font-palette: normal; font-size-adjust: none");
  define(true, RAW, "list-style-type: disc");
  define(true, COLOUR, "color: #000; caret-color: auto"); define(true, RAW, "fill: #000; stroke: none; -webkit-text-fill-color: currentcolor; -webkit-text-stroke-color: currentcolor; text-emphasis-color: currentcolor");
  define(true, NUM, "fill-opacity: 1; stroke-opacity: 1; stroke-miterlimit: 4; orphans: 2; widows: 2"); define(true, LEN, "letter-spacing: normal; word-spacing: normal; border-spacing: 0; -webkit-text-stroke-width: 0"); define(true, LP, "text-indent: 0; stroke-width: 1px; stroke-dashoffset: 0; tab-size: 8; text-underline-offset: auto; -webkit-border-horizontal-spacing: 0; -webkit-border-vertical-spacing: 0");
  define(false, WORD, "display: inline; position: static; float: none; clear: none; box-sizing: content-box; overflow-x: visible; overflow-y: visible; flex-direction: row; flex-wrap: nowrap; justify-content: normal; align-items: normal; align-content: normal; align-self: auto; justify-items: legacy; justify-self: auto; grid-auto-flow: row; table-layout: auto; unicode-bidi: normal; mix-blend-mode: normal; isolation: auto; transform-style: flat; backface-visibility: visible; transform-box: view-box; object-fit: fill; text-decoration-line: none; text-decoration-style: solid; background-blend-mode: normal; mask-mode: match-source; mask-composite: add; mask-type: luminance; contain: none; content-visibility: visible; resize: none; box-decoration-break: slice; column-span: none; column-fill: balance; text-overflow: clip; vector-effect: none; will-change: auto; appearance: none; scroll-behavior: auto; overscroll-behavior: auto; overflow-anchor: auto; break-inside: auto; break-before: auto; break-after: auto; initial-letter: normal; border-top-style: none; border-right-style: none; border-bottom-style: none; border-left-style: none; outline-style: none; column-rule-style: none; background-repeat: repeat; background-attachment: scroll; background-clip: border-box; background-origin: padding-box; mask-repeat: repeat; mask-clip: border-box; mask-origin: border-box; container-type: normal; touch-action: auto; page-break-inside: auto; interpolate-size: numeric-only; text-box-trim: none; text-box-edge: auto; field-sizing: fixed; offset-rotate: auto");
  define(false, RAW, "counter-reset: none; counter-increment: none; counter-set: none; background-image: none; background-position-x: 0%; background-position-y: 0%; background-size: auto; mask-image: none; mask-position: 0% 0%; mask-size: auto; mask-border: none; border-image-source: none; border-image-slice: 100%; border-image-width: 1; border-image-outset: 0; border-image-repeat: stretch; content: normal; counter-reset: none; counter-increment: none; counter-set: none; clip-path: none; clip: auto; filter: none; backdrop-filter: none; box-shadow: none; transform: none; translate: none; rotate: none; scale: none; transform-origin: 50% 50%; perspective-origin: 50% 50%; object-position: 50% 50%; grid-template-columns: none; grid-template-rows: none; grid-template-areas: none; grid-auto-columns: auto; grid-auto-rows: auto; grid-row-start: auto; grid-row-end: auto; grid-column-start: auto; grid-column-end: auto; aspect-ratio: auto; animation-name: none; animation-duration: 0s; animation-delay: 0s; animation-timing-function: ease; animation-iteration-count: 1; animation-direction: normal; animation-fill-mode: none; animation-play-state: running; animation-composition: replace; animation-timeline: auto; transition-property: all; transition-duration: 0s; transition-delay: 0s; transition-timing-function: ease; transition-behavior: normal; offset-path: none; offset-anchor: auto; offset-position: normal; shape-outside: none; shape-margin: 0; will-change: auto; d: none; mask: none; -webkit-box-reflect: none; container-name: none; view-transition-name: none; initial-letter: normal; -webkit-mask-box-image: none");
  define(false, LP, "width: auto; height: auto; min-width: auto; min-height: auto; max-width: none; max-height: none; top: auto; right: auto; bottom: auto; left: auto; margin-top: 0; margin-right: 0; margin-bottom: 0; margin-left: 0; padding-top: 0; padding-right: 0; padding-bottom: 0; padding-left: 0; border-top-left-radius: 0; border-top-right-radius: 0; border-bottom-right-radius: 0; border-bottom-left-radius: 0; flex-basis: auto; column-width: auto; column-count: auto; column-gap: normal; row-gap: normal; vertical-align: baseline; perspective: none; text-decoration-thickness: auto; baseline-shift: baseline; offset-distance: 0; x: 0; y: 0; cx: 0; cy: 0; r: 0; rx: auto; ry: auto; contain-intrinsic-width: none; contain-intrinsic-height: none");
  define(false, LEN, "outline-width: medium; outline-offset: 0; column-rule-width: medium"); define(false, NUM, "opacity: 1; flex-grow: 0; flex-shrink: 1; order: 0; stop-opacity: 1; flood-opacity: 1; shape-image-threshold: 0; -webkit-line-clamp: none; zoom: 1");
  define(false, COLOUR, "background-color: transparent; border-top-color: currentcolor; border-right-color: currentcolor; border-bottom-color: currentcolor; border-left-color: currentcolor; outline-color: currentcolor; column-rule-color: currentcolor; text-decoration-color: currentcolor; stop-color: #000; flood-color: #000; lighting-color: #fff"); define(false, WORD, "z-index: auto; line-clamp: none; text-box: normal");
  const NO_SHARE = Object.assign(() => 0, { share: [0, Number.MIN_VALUE] }); P["flex-basis"] = { heirs: false, start: "auto", kind: (t, S) => /^[+-]?0*\.?0+%$/.test(t) ? NO_SHARE : LP(t, S) };   // flex: 1 is a share of a height, and in a column that goes by what is in it that is nobody's
  for (const side of ["top", "right", "bottom", "left"]) P[`border-${side}-width`] = { heirs: false, start: "medium", kind: (t, S) => { if (/^(none|hidden)$/.test(S[`border${side[0].toUpperCase()}${side.slice(1)}Style`])) return 0; const v = LEN(t, S); return v > 0 && v < 1 ? 1 : Math.floor(v); } };
  P["outline-width"].kind = P["column-rule-width"].kind = (t, S) => { const v = LEN(t, S); return v > 0 && v < 1 ? 1 : Math.floor(v); };
  const size_said = (t, S) => { const above = (S.$up?.fontSize ?? 16) * (S.magnified ?? 1) / (S.$up?.magnified ?? 1), word = { "xx-small": 9, "x-small": 10, small: 13, medium: 16, large: 18, "x-large": 24, "xx-large": 32, "xxx-large": 48, }[t], big = S.magnified ?? 1; if (word) return word * big; if (t === "larger") return above * 1.2; if (t === "smaller") return above / 1.2; const v = value_of(t, { em: above, magnified: big, $up: S.$up, get line_height() { return S.$up?.line_height ?? 18; }, fontSize: above }); return v === undefined ? above : Math.max(0, at(v, above)); };
  P["font-size"] = { heirs: true, start: "medium", kind: (t, S) => { const v = size_said(t, S), z = S.magnified ?? 1; return z === 1 ? v : Math.fround(Math.fround(v / z) * Math.fround(z)); } };   // as single a precision as Blink's
  P["font-weight"] = { heirs: true, start: "400", kind: (t, S) => { const above = S.$up?.fontWeight ?? 400; return t === "normal" ? 400 : t === "bold" ? 700 : t === "bolder" ? above < 350 ? 400 : above < 550 ? 700 : Math.max(900, above) : t === "lighter" ? above < 100 ? above : above < 550 ? 100 : above < 750 ? 400 : 700 : Math.min(1000, Math.max(1, NUM(t, S))); } };
  P["font-stretch"] = { heirs: true, start: "100%", kind: (t) => { return t === "normal" ? 100 : inside.font_widths[t] ?? parseFloat(t); } };
  P["line-height"] = { heirs: true, start: "normal", kind: (t, S) => { if (t === "normal") return "normal"; const m = /^[+-]?[\d.]+$/.exec(t); if (m) return { times: +t }; const v = value_of(t, S); return v === undefined ? "normal" : /^calc\([^a-z%]*\)$/i.test(t) ? { times: v } : at(v, S.fontSize); } };
  P["-webkit-text-fill-color"].kind = P["-webkit-text-stroke-color"].kind = P["text-emphasis-color"].kind = COLOUR;
  const NAMES = Object.fromEntries(Object.keys(P).map((k) => [k, camel(k.replace(/^-webkit-/, "webkit-"))])); inside.properties = P;

  // ---- Short forms: one line for several properties ----
  const SIDES = ["top", "right", "bottom", "left"], CORNERS = ["top-left", "top-right", "bottom-right", "bottom-left"];
  const words = (t) => split_css(t, /\s/).filter(Boolean), commas = (t) => split_css(t, /,/).map((s) => s.trim());
  const four = (t) => { const [a, b = a, c = a, d = b] = words(t); return [a, b, c, d]; }, is_line = (t) => /^(none|hidden|dotted|dashed|solid|double|groove|ridge|inset|outset|auto)$/i.test(t), is_length = (t) => /^[+-]?[\d.]|^(calc|min|max|clamp|round|abs|sin|cos|hypot|pow|sqrt|mod|rem)\(/i.test(t), is_picture = (t) => /^(url|(-webkit-)?(repeating-)?(linear|radial|conic)-gradient|image-set|-webkit-image-set|cross-fade|image|element|paint)\(/i.test(t);
  const pairs = (k, a, b) => (t) => { const [x, y = x] = words(t); return [[a, x], [b, y]]; };
  const border = (names) => (t) => { let w = "medium", s = "none", c = "currentcolor"; for (const p of words(t)) if (is_line(p)) s = p; else if (is_length(p) || /^(thin|medium|thick)$/i.test(p)) w = p; else c = p; return names.flatMap((n) => [[`${n}-width`, w], [`${n}-style`, s], [`${n}-color`, c]]); };
  // Several pictures, one over the other: each its own list of places, sizes and so on.
  const layered = (kind) => (t) => {
    const all = { image: [], x: [], y: [], size: [], repeat: [], attachment: [], origin: [], clip: [] }; let colour = "transparent", bad = false, tinted = false;
    for (const one of commas(t)) {
      const [front, back] = split_css(one, /\//), spot = [], box = [], how = []; let picture = "none", move = "scroll", size = "auto", own = false; bad ||= tinted;
      const take = (p) => { if (is_picture(p)) picture = p; else if (/^(border|padding|content|fill|stroke|view)-box$|^text$|^no-clip$/i.test(p)) box.push(p); else if (/^(repeat|no-repeat|repeat-x|repeat-y|space|round)$/i.test(p)) how.push(p); else if (/^(scroll|fixed|local)$/i.test(p)) move = p; else if (/^(left|right|top|bottom|center)$/i.test(p) || is_length(p)) spot.push(p); else if (/^(none)$/i.test(p)) picture = "none"; else if (/^(alpha|luminance|match-source|add|subtract|intersect|exclude)$/i.test(p)) { if (kind === "mask" && !/^(match-source|add)$/i.test(p)) missing("mask", p); } else { bad ||= kind === "mask" || own; own = true; colour = p; } };
      for (const p of words(front)) take(p); if (back) { const w = words(back), s = []; while (w.length && s.length < 2 && (is_length(w[0]) || /^(auto|cover|contain)$/i.test(w[0]))) s.push(w.shift()); size = s.join(" "); w.forEach(take); }
      const [x, y] = place(spot.join(" ") || "0% 0%"); all.image.push(picture); all.x.push(x); all.y.push(y); all.size.push(size); all.repeat.push(how.join(" ") || "repeat"); all.attachment.push(move); all.origin.push(box[0] ?? (kind === "mask" ? "border-box" : "padding-box")); all.clip.push(box[1] ?? box[0] ?? "border-box"); tinted = own;
    }
    if (bad) return [];   // a colour stands in the last layer only
    const say = (k) => all[k].join(", ");
    return kind === "mask" ? [["mask-image", say("image")], ["mask-position", all.x.map((x, i) => `${x} ${all.y[i]}`).join(", ")], ["mask-size", say("size")], ["mask-repeat", say("repeat")], ["mask-origin", say("origin")], ["mask-clip", say("clip")]] : [["background-color", colour], ["background-image", say("image")], ["background-position-x", say("x")], ["background-position-y", say("y")], ["background-size", say("size")], ["background-repeat", say("repeat")], ["background-attachment", say("attachment")], ["background-origin", say("origin")], ["background-clip", say("clip")]];
  };
  // "right 10px bottom 5%" as two sums from the left and the top.
  function place(t) {
    const w = words(t.toLowerCase()), SPOT = { left: "0%", top: "0%", center: "50%", right: "100%", bottom: "100%" }; if (w.length === 1) return /^(top|bottom)$/.test(w[0]) ? ["50%", SPOT[w[0]]] : [SPOT[w[0]] ?? w[0], "50%"];
    if (w.length === 2) { if (/^(top|bottom)$/.test(w[0]) || /^(left|right)$/.test(w[1])) w.reverse(); return w.map((p) => SPOT[p] ?? p); }
    let x = "50%", y = "50%"; for (let i = 0; i < w.length; i++) { const p = w[i], off = is_length(w[i + 1] ?? "") ? w[++i] : null, v = off === null ? SPOT[p] : /^(right|bottom)$/.test(p) ? `calc(100% - ${off})` : off; if (/^(left|right)$/.test(p)) x = v; else if (/^(top|bottom)$/.test(p)) y = v; } return [x, y];
  }
  const WIDE = /^(inherit|initial|unset|revert|revert-layer)$/i;
  const FULL_FONT = ["font-style", "font-variant-caps", "font-weight", "font-stretch", "font-size", "line-height", "font-family"];
  const read_font = (t) => {
    if (/^(caption|icon|menu|message-box|small-caption|status-bar)$/i.test(t)) return missing("CSS", `font: ${t}`); const w = words(t), out = { "font-style": "normal", "font-variant-caps": "normal", "font-weight": "400", "font-stretch": "100%", "line-height": "normal" };
    let i = 0; for (; i < w.length; i++) { const p = w[i]; if (/^(italic|oblique)$/i.test(p)) out["font-style"] = p; else if (/^small-caps$/i.test(p)) out["font-variant-caps"] = p; else if (/^(bold|bolder|lighter|\d+)$/i.test(p) && !/^\d+(\/|$)/.test(w[i + 1] === undefined ? "0/" : "")) out["font-weight"] = p; else if (/condensed|expanded/i.test(p)) out["font-stretch"] = p; else if (!/^normal$/i.test(p)) break; }
    let [size, high] = split_css(w[i] ?? "", /\//); i++; if (w[i] === "/") { high = w[i + 1]; i += 2; } else if (w[i]?.startsWith("/")) { high = w[i].slice(1); i++; } else if (high === "" && w[i]) high = w[i++]; if (high) out["line-height"] = high; if (!size || i >= w.length) return [];
    out["font-size"] = size; out["font-family"] = w.slice(i).join(" "); return [...Object.entries(out), ["font-variant-numeric", "normal"], ["font-variant-ligatures", "normal"], ["font-feature-settings", "normal"], ["font-variation-settings", "normal"], ["font-kerning", "auto"], ["font-optical-sizing", "auto"]];
  };
  const ANIMATED = { "animation-duration": "0s", "animation-timing-function": "ease", "animation-delay": "0s", "animation-iteration-count": "1", "animation-direction": "normal", "animation-fill-mode": "none", "animation-play-state": "running", "animation-name": "none" };
  const read_animation = (t) => { const all = Object.fromEntries(Object.keys(ANIMATED).map((k) => [k, []])); for (const one of commas(t)) { const o = { ...ANIMATED }; let times_ = 0; for (const p of words(one)) { const l = p.toLowerCase(); if (/^[+-]?[\d.]+m?s$/.test(l) || /^calc\(/.test(l) && /\ds\b|\dms\b/.test(l)) o[times_++ ? "animation-delay" : "animation-duration"] = p; else if (/^(ease|linear|ease-in|ease-out|ease-in-out|step-start|step-end)$|^(cubic-bezier|steps|linear)\(/.test(l)) o["animation-timing-function"] = p; else if (/^(infinite|[\d.]+)$/.test(l)) o["animation-iteration-count"] = l; else if (/^(normal|reverse|alternate|alternate-reverse)$/.test(l) && o["animation-direction"] === "normal") o["animation-direction"] = l; else if (/^(forwards|backwards|both)$/.test(l) && o["animation-fill-mode"] === "none") o["animation-fill-mode"] = l; else if (/^(running|paused)$/.test(l)) o["animation-play-state"] = l; else if (l !== "none") o["animation-name"] = p.replace(/^["']|["']$/g, ""); } for (const k in all) all[k].push(o[k]); } return Object.entries(all).map(([k, v]) => [k, v.join(", ")]); };
  const lines_of = (t) => { const [a, b = /^[a-z_]/i.test(a) && !/^(auto|span)\b/i.test(a) ? a : "auto"] = split_css(t, /\//).map((s) => s.trim()); return [a, b]; };
  const SHORT = {
    margin: (t) => four(t).map((v, i) => [`margin-${SIDES[i]}`, v]), padding: (t) => four(t).map((v, i) => [`padding-${SIDES[i]}`, v]), inset: (t) => four(t).map((v, i) => [SIDES[i], v]),
    "margin-inline": pairs(0, "margin-left", "margin-right"), "margin-block": pairs(0, "margin-top", "margin-bottom"), "padding-inline": pairs(0, "padding-left", "padding-right"), "padding-block": pairs(0, "padding-top", "padding-bottom"), "inset-inline": pairs(0, "left", "right"), "inset-block": pairs(0, "top", "bottom"),
    border: border(SIDES.map((s) => `border-${s}`)), ...Object.fromEntries(SIDES.map((s) => [`border-${s}`, border([`border-${s}`])])), "border-inline": border(["border-left", "border-right"]), "border-block": border(["border-top", "border-bottom"]), outline: border(["outline"]), "column-rule": border(["column-rule"]),
    "border-width": (t) => four(t).map((v, i) => [`border-${SIDES[i]}-width`, v]), "border-style": (t) => four(t).map((v, i) => [`border-${SIDES[i]}-style`, v]), "border-color": (t) => four(t).map((v, i) => [`border-${SIDES[i]}-color`, v]),
    "border-radius": (t) => { const [a, b] = split_css(t, /\//), x = four(a), y = b ? four(b) : x; return CORNERS.map((c, i) => [`border-${c}-radius`, x[i] === y[i] ? x[i] : `${x[i]} ${y[i]}`]); },
    "border-image": (t) => /^none$/i.test(t) ? [["border-image-source", "none"]] : missing("CSS", "border-image"),
    background: layered("background"), mask: layered("mask"), "background-position": (t) => { const all = commas(t).map(place); return [["background-position-x", all.map((p) => p[0]).join(", ")], ["background-position-y", all.map((p) => p[1]).join(", ")]]; },
    font: read_font, "font-variant": (t) => { const w = words(t), of = (r, start = "normal") => w.filter((x) => r.test(x)).join(" ") || start; return [["font-variant-caps", of(/caps$|^unicase$/)], ["font-variant-numeric", of(/nums$|fractions$|^ordinal$|zero$/)], ["font-variant-ligatures", w.includes("none") ? "none" : of(/ligatures$|contextual$/)]]; },
    flex: (t) => { if (/^none$/i.test(t)) t = "0 0 auto"; else if (/^auto$/i.test(t)) t = "1 1 auto"; const w = words(t), n = w.filter((p) => /^[\d.]+$/.test(p)), b = w.find((p) => !/^[\d.]+$/.test(p)) ?? (n.length === 3 ? n[2] : null); if (n.length > 2 && +n[2]) return []; return [["flex-grow", n[0] ?? "1"], ["flex-shrink", n[1] ?? "1"], ["flex-basis", b ?? "0%"]]; }, "flex-flow": (t) => { const w = words(t); return [["flex-direction", w.find((p) => /row|column/.test(p)) ?? "row"], ["flex-wrap", w.find((p) => /wrap/.test(p)) ?? "nowrap"]]; },
    gap: pairs(0, "row-gap", "column-gap"), "grid-gap": pairs(0, "row-gap", "column-gap"), overflow: pairs(0, "overflow-x", "overflow-y"), "place-content": pairs(0, "align-content", "justify-content"), "place-items": pairs(0, "align-items", "justify-items"), "place-self": pairs(0, "align-self", "justify-self"),
    "list-style": (t) => { const w = words(t); return [["list-style-position", w.find((p) => /side$/.test(p)) ?? "outside"], ["list-style-image", w.find(is_picture) ?? "none"], ["list-style-type", w.find((p) => !/side$/.test(p) && !is_picture(p)) ?? "disc"]]; },
    "text-decoration": (t) => { const o = { line: [], style: "solid", color: "currentcolor", thickness: "auto" }; for (const p of words(t)) if (/^(underline|overline|line-through|none|blink)$/i.test(p)) o.line.push(p); else if (/^(solid|double|dotted|dashed|wavy)$/i.test(p)) o.style = p; else if (is_length(p) || /^(auto|from-font)$/i.test(p)) o.thickness = p; else o.color = p; return [["text-decoration-line", o.line.join(" ") || "none"], ["text-decoration-style", o.style], ["text-decoration-color", o.color], ["text-decoration-thickness", o.thickness]]; },
    animation: read_animation, transition: (t) => { const all = commas(t).map((one) => { const w = words(one), s = w.filter((p) => /^[+-]?[\d.]+m?s$/i.test(p)); return [w.find((p) => /^(all|none|--?[\w-]+|[a-z]+(-[a-z]+)*)$/i.test(p) && !/^(ease|linear|step)/i.test(p)) ?? "all", s[0] ?? "0s", w.find((p) => /^(ease|linear|step|cubic)/i.test(p)) ?? "ease", s[1] ?? "0s"]; }); return ["property", "duration", "timing-function", "delay"].map((k, i) => [`transition-${k}`, all.map((a) => a[i]).join(", ")]); },
    "grid-area": (t) => { const [a, b, c, d] = split_css(t, /\//).map((s) => s.trim()), own = (v) => /^[a-z_]/i.test(v) && !/^(auto|span)\b/i.test(v) ? v : "auto"; return [["grid-row-start", a], ["grid-column-start", b ?? own(a)], ["grid-row-end", c ?? own(a)], ["grid-column-end", d ?? own(b ?? a)]]; }, "grid-row": (t) => { const [a, b] = lines_of(t); return [["grid-row-start", a], ["grid-row-end", b]]; }, "grid-column": (t) => { const [a, b] = lines_of(t); return [["grid-column-start", a], ["grid-column-end", b]]; },
    "grid-template": (t) => { if (/["']/.test(t)) { const [rows, cols = "none"] = split_css(t, /\//); const areas = [], sizes = []; for (const p of words(rows)) if (/^["']/.test(p)) { areas.push(p); sizes.push("auto"); } else sizes[sizes.length - 1] = p; return [["grid-template-areas", areas.join(" ")], ["grid-template-rows", sizes.join(" ")], ["grid-template-columns", cols.trim()]]; } const [r, c = "none"] = split_css(t, /\//); return [["grid-template-rows", r.trim()], ["grid-template-columns", c.trim()], ["grid-template-areas", "none"]]; }, grid: (t) => SHORT["grid-template"](t),
    "white-space": (t) => { const m = { normal: ["collapse", "wrap"], nowrap: ["collapse", "nowrap"], pre: ["preserve", "nowrap"], "pre-wrap": ["preserve", "wrap"], "pre-line": ["preserve-breaks", "wrap"], "break-spaces": ["break-spaces", "wrap"] }[t.toLowerCase()]; return m ? [["white-space-collapse", m[0]], ["text-wrap-mode", m[1]]] : []; }, "text-wrap": (t) => { const w = words(t); return [["text-wrap-mode", w.includes("nowrap") ? "nowrap" : "wrap"], ["text-wrap-style", w.find((p) => /^(balance|pretty|stable)$/.test(p)) ?? "auto"]]; },
    "-webkit-text-stroke": (t) => { const w = words(t); return [["-webkit-text-stroke-width", w.find((p) => is_length(p) || /^(thin|medium|thick)$/i.test(p)) ?? "0"], ["-webkit-text-stroke-color", w.find((p) => !is_length(p) && !/^(thin|medium|thick)$/i.test(p)) ?? "currentcolor"]]; }, columns: (t) => { const w = words(t); return [["column-width", w.find((p) => /[a-z]/i.test(p) && p !== "auto") ?? "auto"], ["column-count", w.find((p) => /^\d+$/.test(p)) ?? "auto"]]; }, marker: (t) => ["start", "mid", "end"].map((k) => [`marker-${k}`, t]), "text-emphasis": () => missing("CSS", "text-emphasis"),
    "border-spacing": pairs(0, "-webkit-border-horizontal-spacing", "-webkit-border-vertical-spacing"), offset: () => missing("CSS", "offset"), all: () => missing("CSS", "all"),
  };
  // Other names for the same thing. Text that runs downwards would need more than this; layout.js turns the box instead.
  const ALSO = { "word-wrap": "overflow-wrap", "grid-column-gap": "column-gap", "grid-row-gap": "row-gap", "inline-size": "width", "block-size": "height", "min-inline-size": "min-width", "max-inline-size": "max-width", "min-block-size": "min-height", "max-block-size": "max-height", "margin-inline-start": "margin-left", "margin-inline-end": "margin-right", "margin-block-start": "margin-top", "margin-block-end": "margin-bottom", "padding-inline-start": "padding-left", "padding-inline-end": "padding-right", "padding-block-start": "padding-top", "padding-block-end": "padding-bottom", "inset-inline-start": "left", "inset-inline-end": "right", "inset-block-start": "top", "inset-block-end": "bottom", "font-width": "font-stretch", "-webkit-font-kerning": "font-kerning", "-webkit-font-feature-settings": "font-feature-settings", "-webkit-print-color-adjust": "print-color-adjust", "-webkit-tap-highlight-color": "cursor", "-moz-osx-font-smoothing": "cursor", "font-smooth": "-webkit-font-smoothing", "line-clamp": "-webkit-line-clamp" };
  // What Chrome reads in a value and we do not.
  const NEWER = /(^|[\s,(])(contrast-color|light-dark|sibling-index|sibling-count|progress|if|(-webkit-)?image-set|(-webkit-)?cross-fade|paint|anchor|anchor-size|random|calc-size|shape|calc-mix|inherit|alpha|-webkit-gradient|superellipse)\(/i;
  const lined = (name, value, how) => { if (NEWER.test(value)) missing("CSS", `${name}: ${value}`);
    if (name.startsWith("--")) { const t = value.replace(/"[^"]*"|'[^']*'|url\([^)]*\)/gi, ""); let deep = 0, low = 0; for (const c of t) { if (/[([{]/.test(c)) deep++; else if (/[)\]}]/.test(c)) low = Math.min(low, --deep); } if (name === "--" || deep || low || /[!;]/.test(t.replace(/\{[^}]*\}/g, ""))) missing("CSS", `${name}: ${value}`); return [[name, value, how]]; } const sides = LOGICAL.test(name) ? [["!sides", "auto", how]] : NOTHING_SAID; name = ALSO[name] ?? name; if (!P[name] && !SHORT[name] && name.startsWith("-webkit-")) { const plain = name.slice(8); name = ALSO[plain] ?? plain; }
    if (SHORT[name]) { if (/\bvar\(/i.test(value)) return [[name, value, how]]; if (WIDE.test(value)) return LONG[name] ? LONG[name].map((k) => [k, value, how]) : missing("CSS", `${name}: ${value}`); return [...SHORT[name](value).map(([k, v]) => [k, v, how]), ...sides]; }
    if (!P[name]) return OTHER.has(name) ? [] : inside.known_elsewhere(name) ? [[`!${name}`, value, how]] : [];
    if (name === "-webkit-font-smoothing") inside.smoothing_said = true;
    return is_right(name, value) ? [[name, value, how], ...sides] : [];
  };
  const OTHER = new Set(["speak", "src", "unicode-range", "font-display", "-webkit-box-orient", "zoom", "syntax", "inherits", "initial-value", "page", "size"]);
  const NOTHING_SAID = [], LOGICAL = /-(inline|block)-(start|end)$|^(min-|max-)?(inline|block)-size$|^(margin|padding|inset)-(inline|block)$/;   // go by the way the letters run
  const LONG = { margin: SIDES.map((s) => `margin-${s}`), padding: SIDES.map((s) => `padding-${s}`), inset: SIDES, border: SIDES.flatMap((s) => ["width", "style", "color"].map((k) => `border-${s}-${k}`)), "border-radius": CORNERS.map((c) => `border-${c}-radius`), background: ["background-color", "background-image", "background-position-x", "background-position-y", "background-size", "background-repeat", "background-attachment", "background-origin", "background-clip"], font: FULL_FONT, flex: ["flex-grow", "flex-shrink", "flex-basis"], overflow: ["overflow-x", "overflow-y"], "text-decoration": ["text-decoration-line", "text-decoration-style", "text-decoration-color", "text-decoration-thickness"], animation: Object.keys(ANIMATED), gap: ["row-gap", "column-gap"], "white-space": ["white-space-collapse", "text-wrap-mode"], outline: ["outline-width", "outline-style", "outline-color"], "border-width": SIDES.map((s) => `border-${s}-width`), "border-style": SIDES.map((s) => `border-${s}-style`), "border-color": SIDES.map((s) => `border-${s}-color`), "list-style": ["list-style-position", "list-style-image", "list-style-type"], transition: ["transition-property", "transition-duration", "transition-delay", "transition-timing-function"] };
  // A value that cannot be right leaves the line before it standing.
  const NUMBERS = new Set(["opacity", "flex-grow", "flex-shrink", "order", "fill-opacity", "stroke-opacity", "stroke-miterlimit", "stop-opacity", "flood-opacity"]), LENGTHS = new Set(Object.keys(P).filter((k) => P[k].kind === LP || P[k].kind === LEN || /^font-size$|-width$/.test(k)));
  const LOOSE = /^(stroke-width|stroke-dashoffset|tab-size|column-count|x|y|cx|cy|r|rx|ry|baseline-shift|offset-distance)$/;
  const right = new Map();
  function is_right(name, value) {
    const key = `${name}:${value}`; let ok = right.get(key); if (ok !== undefined) return ok; if (/\bvar\(|\benv\(/i.test(value) || WIDE.test(value) || name.startsWith("--")) ok = true;
    else if (P[name].kind === COLOUR || /^(fill|stroke)$/.test(name) && !/^(none|url\(|context-)/i.test(value)) ok = /^currentcolor$|^auto$/i.test(value) || !!read_colour(value, () => [0, 0, 0, 1]);
    else if (name === "order") ok = /^[+-]?\d+$|\(/.test(value);
    else if (NUMBERS.has(name)) ok = is_length(value) && (/^[+-]?[\d.]+(e[+-]?\d+)?%?$/i.test(value) || /\(/.test(value));
    else if (LENGTHS.has(name) && !LOOSE.test(name) && /\b(?:min|max|clamp)\((?:[^()]*,)?\s*[-+]?[\d.]+\s*[,)]/i.test(value) && !/^line-height$/.test(name)) ok = false;
    else if (LENGTHS.has(name)) ok = words(value).every((w) => !/^[+-]?[\d.]/.test(w) ? /^[a-z-]+(\(|$)/i.test(w) : /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?[a-z%]+$/i.test(w) || +w === 0 || LOOSE.test(name));
    else ok = value !== ""; if (right.size > 20000) right.clear(); right.set(key, ok); return ok;
  }
  inside.is_valid = (name, value) => name.startsWith("--") || (() => { const all = lined(name, value, false); return all.length > 0 || !(P[ALSO[name] ?? name] || SHORT[ALSO[name] ?? name]); })();
  // What a property says when it is written out: "margin" says four things. Which ones is known from its first value on.
  const said_by = new Map();
  inside.parts = (name, value = "") => { let all = said_by.get(name); if (all) return all; const own = ALSO[name] ?? name; if (!SHORT[own]) all = new Set([own]); else if (LONG[own]) all = new Set([...LONG[own], ...own === "border" ? ["border-image-source"] : []]); else if (!value || /\bvar\(/i.test(value) || WIDE.test(value)) return new Set([own]); else all = new Set(SHORT[own](value).map(([k]) => k)); said_by.set(name, all); return all; };
  inside.written_out = (name, value) => lined(name, value, false).filter(([k]) => k[0] !== "!").map(([k, v]) => [k, v]);
  // el.style.margin, put together from its parts.
  inside.joined = (all, name) => { const k = LONG[name]; if (!k) return ""; const v = k.map((n) => all.get(n)?.value); return v.every((x) => x !== undefined) ? v.every((x) => x === v[0]) ? v[0] : v.join(" ") : ""; };
  window.CSS.supports = (a, b) => { if (/\bvar\([^)]*\)|!|;|--\s*:/i.test(`${a}${b ?? ""}`)) missing("@supports", `${a}${b === undefined ? "" : `: ${b}`}`); if (b !== undefined) return a.startsWith("--") || !!(P[ALSO[a] ?? a] || SHORT[ALSO[a] ?? a] || P[a.replace(/^-webkit-/, "")]) && lined(a, b, false).length > 0; a = a.trim(); const not = /^not\s+/i.exec(a); if (not) return !window.CSS.supports(a.slice(not[0].length)); for (const [word, f] of [["or", "some"], ["and", "every"]]) { const parts = split_css(a, /\s/).filter(Boolean), out = [[]]; for (const p of parts) if (p.toLowerCase() === word) out.push([]); else out.at(-1).push(p); if (out.length > 1) return out[f]((p) => window.CSS.supports(p.join(" "))); } const sel = /^selector\(([^]*)\)$/i.exec(a); if (sel) { try { selectors(sel[1]); return true; } catch { return false; } } const m = /^\(([^]*)\)$/.exec(a); if (!m) return missing("@supports", a); const at_ = m[1].indexOf(":"); return /^\s*[\w-]+\s*:/.test(m[1]) ? window.CSS.supports(m[1].slice(0, at_).trim(), m[1].slice(at_ + 1).trim()) : window.CSS.supports(m[1]); };

  // ---- What the browser itself says about HTML ----
  const OWN = `html, body, div, p, address, article, aside, blockquote, center, details, summary, dialog, dd, dl, dt, fieldset, figcaption, figure, footer, form, h1, h2, h3, h4, h5, h6, header, hgroup, hr, main, menu, nav, ol, ul, pre, search, section, legend, optgroup { display: block } head, script, style, title, meta, link, template, base, area, datalist, noscript, param, rp, noembed, noframes, [hidden]:not(svg) { display: none } li { display: list-item }
    body { margin: 8px } p, dl { margin: 1em 0 } blockquote, figure { margin: 1em 40px } dd { margin-left: 40px } ul, ol, menu { margin: 1em 0; padding-left: 40px } ol { list-style-type: decimal } :is(ul, ol, menu, dl) :is(ul, ol, menu, dl) { margin-top: 0; margin-bottom: 0 } :is(ul, ol, menu) ul { list-style-type: circle } :is(ul, ol, menu) :is(ul, ol, menu) ul { list-style-type: square }
    h1 { font-size: 2em; margin: .67em 0; font-weight: bold } h2 { font-size: 1.5em; margin: .83em 0; font-weight: bold } h3 { font-size: 1.17em; margin: 1em 0; font-weight: bold } h4 { margin: 1.33em 0; font-weight: bold } h5 { font-size: .83em; margin: 1.67em 0; font-weight: bold } h6 { font-size: .67em; margin: 2.33em 0; font-weight: bold }
    b, strong { font-weight: bolder } i, em, cite, var, dfn, address { font-style: italic } u, ins { text-decoration: underline } s, strike, del { text-decoration: line-through } code, kbd, samp, pre, tt { font-family: monospace } pre { white-space: pre; margin: 1em 0 } small { font-size: smaller } big { font-size: larger } sub { vertical-align: sub; font-size: smaller } sup { vertical-align: super; font-size: smaller } mark { background-color: yellow; color: black } center { text-align: center } a[href] { color: #0000ee; text-decoration: underline } nobr { white-space: nowrap }
    hr { border: 1px inset; margin: .5em auto; color: gray; overflow: hidden } q::before { content: open-quote } q::after { content: close-quote } table { display: table; border-collapse: separate; border-spacing: 2px; box-sizing: border-box; text-indent: initial } thead { display: table-header-group; vertical-align: middle } tbody { display: table-row-group; vertical-align: middle } tfoot { display: table-footer-group; vertical-align: middle } tr { display: table-row; vertical-align: inherit } td, th { display: table-cell; vertical-align: inherit; padding: 1px } th { font-weight: bold; text-align: center } caption { display: table-caption; text-align: center } col { display: table-column } colgroup { display: table-column-group }
    img, canvas, video, iframe { overflow: clip } button, input, select, textarea { display: inline-block; font: 13.3333px Arial } fieldset { border: 2px groove #c0c0c0; margin: 0 2px; padding: .35em .75em .625em } ruby { display: ruby } rt { display: ruby-text; font-size: 50% }`;
  const OWN_SVG = "svg:not(svg svg) { overflow: hidden } svg svg, symbol, marker, pattern, image, foreignObject { overflow: hidden } foreignObject { display: block } defs, linearGradient, radialGradient, stop, clipPath, mask, pattern, marker, symbol, filter, title, desc, metadata, style, script, animate, animateTransform, animateMotion, set { display: none } svg text { text-indent: 0; white-space-collapse: collapse } svg:not(svg svg) { transform-origin: 50% 50% }";
  // Attributes that are style too, for SVG and for a few of HTML's.
  const SVG_STYLE = new Set("fill stroke fill-opacity stroke-opacity stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset fill-rule clip-rule opacity color display visibility font-family font-size font-weight font-style font-variant font-stretch letter-spacing word-spacing text-anchor text-decoration text-rendering shape-rendering image-rendering stop-color stop-opacity flood-color flood-opacity lighting-color color-interpolation color-interpolation-filters clip-path mask filter transform-origin paint-order marker-start marker-mid marker-end marker mix-blend-mode dominant-baseline baseline-shift writing-mode direction overflow pointer-events vector-effect mask-type".split(" "));
  const sized = (v) => /^\d+(\.\d+)?$/.test(v.trim()) ? `${v.trim()}px` : v;
  const OLD = ["border", "cellpadding", "cellspacing", "bgcolor", "background", "valign", "text", "link", "hspace", "vspace", "size", "compact", "nowrap", "clear", "type", "bordercolor", "frame", "rules"];
  function given(n) {
    if (!n.$attrs) return NOTHING; const out = [];
    if (n.namespaceURI === SVG) { for (const [k, v] of n.$attrs) if (SVG_STYLE.has(k) && v) out.push(...lined(k, /^(font-size|letter-spacing|word-spacing|stroke-width|stroke-dashoffset|baseline-shift)$/.test(k) ? sized(v) : v, false)); if (n.localName === "svg") for (const k of ["width", "height"]) { const v = n.$attrs.get(k); if (v) out.push([k, sized(v), false]); } return out; }
    const a = n.$attrs; if (a.size === 0) return NOTHING; const is = n.localName; for (const k of OLD) if (a.has(k) && /^(table|td|th|tr|tbody|thead|tfoot|col|body|img|hr|ul|ol|li|font|br|caption|p|div)$/.test(is)) missing("HTML", `${k}="${a.get(k)}"`); if (/^(img|table|td|th|hr|iframe|video)$/.test(is)) for (const k of ["width", "height"]) if (a.has(k)) out.push([k, sized(a.get(k)), false]);
    if (a.has("bgcolor")) out.push(["background-color", a.get("bgcolor"), false]); if (a.has("align") && /^(div|p|td|th|tr|h\d)$/.test(is)) out.push(["text-align", a.get("align"), false]); if (a.has("dir")) { let way = a.get("dir").toLowerCase(); if (way === "auto") { inside.ways_by_text = true; way = inside.first_way(n.textContent) ? "rtl" : "ltr"; } out.push(["direction", way, false]); } if (is === "font") { if (a.has("color")) out.push(["color", a.get("color"), false]); if (a.has("face")) out.push(["font-family", a.get("face"), false]); } return out;
  }
  const NOTHING = Object.freeze([]);

  // ---- All sheets of the page, sorted by what they look for ----
  let book = null, epoch = 1, own_book = null;
  const new_book = () => ({ rules: [], frames: new Map(), faces: [], kinds: new Map(), order: 0, layer: null, layers: new Set() });
  const sheets = new Map();   // the text of a sheet, read once
  // A sheet that a page makes or changes by hand.
  class CSSStyleSheet { constructor() { this.$text = ""; this.disabled = false; } replaceSync(t) { this.$text = String(t); turned(); } async replace(t) { this.replaceSync(t); return this; } insertRule(t, i = 0) { const all = this.cssRules.map((r) => r.cssText); all.splice(i, 0, String(t)); this.$write(all.join("\n")); return i; } deleteRule(i) { const all = this.cssRules.map((r) => r.cssText); all.splice(i, 1); this.$write(all.join("\n")); } addRule(s, b) { this.insertRule(`${s}{${b}}`, this.cssRules.length); return -1; } $write(t) { this.$text = t; turned(); } get cssRules() { return [...pieces(bare(this.$text))].map(([head, body]) => ({ cssText: body === null ? `${head};` : `${head} { ${body.trim()} }`, selectorText: head })); } }
  class OwnedSheet extends CSSStyleSheet { constructor(n) { super(); this.ownerNode = n; } get $text() { return this.ownerNode?.textContent ?? ""; } set $text(t) { if (this.ownerNode) this.ownerNode.textContent = t; } }
  window.CSSStyleSheet = CSSStyleSheet; inside.sheet_of = (n) => n.$sheet ??= new OwnedSheet(n);
  inside.sheets = () => document.querySelectorAll("style, link[rel~=stylesheet]").map((n) => inside.sheet_of(n));
  const turned = () => { book = null; epoch++; };
  function index(b) {
    b.rules.sort((p, q) => rank(b, p) - rank(b, q) || p.order - q.order); b.by = { id: new Map(), class: new Map(), tag: new Map(), rest: [] }; b.watched = { attributes: new Set(), before: false };
    b.rules.forEach((r, i) => { r.at = i; for (const s of r.list) { const t = s.parts[0].text ?? key_of(s), file = t ? b.by[t[0]] : null; if (file) { const all = file.get(t[1]); if (all) all.push([r, s]); else file.set(t[1], [[r, s]]); } else b.by.rest.push([r, s]); } });
    return b;
  }
  const rank = (b, r) => r.layer === null ? 1e9 : [...b.layers].indexOf(r.layer);
  // What the rightmost part of a selector asks for by name, if anything.
  const key_of = (s) => { const last = /(?:^|[\s>+~])([^\s>+~]*)$/.exec(s.text.replace(/\([^()]*(\([^()]*\)[^()]*)*\)|\[[^\]]*\]/g, "")); const t = last?.[1] ?? ""; let m; if (m = /#([\w-]+)/.exec(t)) return ["id", m[1]]; if (m = /\.([\w-]+)/.exec(t)) return ["class", m[1]]; if (m = /^([a-zA-Z][\w-]*)/.exec(t)) return ["tag", m[1].toLowerCase()]; return null; };
  function current() {
    const mine = document.adoptedStyleSheets; if (book && book.adopted.length === mine.length && mine.every((s, i) => book.adopted[i] === s && book.adopted_text[i] === s.$text)) return book;
    book = new_book(); epoch++;
    if (!own_book) { own_book = new_book(); read_sheet(`${OWN} ${OWN_SVG}`, own_book); index(own_book); }
    for (const n of document.querySelectorAll("style, link[rel~=stylesheet]")) { if (n.media && !media(n.media) || n.hasAttribute("disabled")) continue; let t; if (n.localName === "style") t = n.textContent; else { const b = inside.file(n.getAttribute("href")); if (!b) { console.error(`cannot load ${n.getAttribute("href")}`); continue; } t = new TextDecoder().decode(b); } read_sheet(t, book); }
    book.adopted = [...mine]; book.adopted_text = mine.map((s) => s.$text); for (const s of mine) read_sheet(s.$text, book);
    inside.page_faces?.(book.faces); return index(book);
  }

  inside.book_of = (sheets) => { const b = new_book(); for (const t of sheets) read_sheet(t, b); return index(b); };   // for a drawing from a file

  // ---- What an element gets ----
  // All lines for it, the weakest first; pseudo: for what stands before or after what is in it.
  function found(n, pseudo, sheets_of) {
    const own = pseudo ? null : n.style?.$all, out = [], strong = [], look = (b) => {
      const hits = [], file = (all) => { if (all) for (const hit of all) if ((hit[1].pseudo ?? null) === pseudo && matching(n, hit[1], n)) hits.push(hit); };
      const id = n.$attrs?.get("id"), c = n.$attrs?.get("class"); if (id) file(b.by.id.get(id)); if (c) for (const one of new Set(c.split(/\s+/))) if (one) file(b.by.class.get(one)); file(b.by.tag.get(n.localName.toLowerCase())); file(b.by.rest);
      hits.sort(([p, s], [q, t]) => rank(b, p) - rank(b, q) || s.weight - t.weight || p.at - q.at); let last = null; for (const [r] of hits) { if (r === last) continue; last = r; for (const l of r.lines) (l[2] ? strong : out).push(l); }
    };
    look(own_book); if (!pseudo) out.push(...given(n)); look(sheets_of ?? current()); const inline_strong = []; if (own) for (const [k, { value, how }] of own) (how ? inline_strong : out).push(...lined(k, value, !!how)); return { normal: out, strong: [...strong, ...inline_strong] };
  }
  // Puts in what var() stands for. null: there is none, and the line does not count.
  function filled(text, vars, S, deep = 0) {
    if (!/\bvar\(|\benv\(/i.test(text)) return text; if (deep > 30) missing("CSS", "var() that goes round in a circle"); if (/\bvar\([^()]*!|\bvar\(\s*--[^\s,()]+\s+,/i.test(text)) missing("CSS", text);
    for (;;) {
      const m = /\b(var|env)\(/i.exec(text); if (!m) return text; let i = m.index + m[0].length, d = 1, q = null; for (; i < text.length && d; i++) { const c = text[i]; if (q) { if (c === q) q = null; } else if (c === '"' || c === "'") q = c; else if (c === "(") d++; else if (c === ")") d--; }
      const [name, ...rest] = split_css(text.slice(m.index + m[0].length, i - 1), /,/), k = name.trim(); if (k.includes("\\")) missing("CSS", text); let v = m[1].toLowerCase() === "env" ? undefined : vars[k]; S?.asked?.add(k);
      if (typeof v === "string" && v.includes("var(")) v = filled(v, vars, S, deep + 1) ?? undefined; if (v === undefined || v === null || /^initial$/i.test(v)) { const kind = book?.kinds.get(k); v = kind?.["initial-value"]; if (rest.length) v = filled(rest.join(",").trim(), vars, S, deep + 1); else if (v === undefined) return null; }
      if (v === null) return null; text = text.slice(0, m.index) + (/[\w)]$/.test(text.slice(0, m.index)) ? " " : "") + v + (/^[\w(#.%-]/.test(text.slice(i)) ? " " : "") + text.slice(i);
    }
  }
  class Style {
    // up: its parent's. lines: name -> text, what was said. Everything is worked out when first asked for.
    constructor(up, node) { this.$up = up; this.$of = node; this.$said = new Map(); this.vars = up ? Object.create(up.vars) : {}; this.asked = null; }
    // How much CSS zoom makes everything bigger here. A drawing is zoomed as a whole.
    get magnified() { const v = !this.$up ? this.zoom || 1 : this.$of?.parentNode?.namespaceURI === "http://www.w3.org/2000/svg" ? 1 : this.zoom === 1 ? this.$up.magnified : this.$up.magnified * (this.zoom || 1); Object.defineProperty(this, "magnified", { value: v }); return v; }
    get em() { return this.fontSize; }
    text(name) { const t = this.$said.get(name); if (t !== undefined && !WIDE.test(t)) return t; const p = P[name]; if (t !== undefined ? /^inherit$/i.test(t) || /^unset$/i.test(t) && p.heirs : p.heirs) return this.$up ? this.$up.text(name) : p.start; return p.start; }
    get line_height() { const v = this.lineHeight; return v === "normal" ? inside.font_height(this) : typeof v === "object" ? Math.floor(Math.floor(Math.fround(Math.fround(Math.round(this.fontSize / this.magnified * 64) / 64 * Math.fround(v.times * 100)) / 100) * 64) * this.magnified + 1e-6) / 64 : Math.round(v * 64) / 64; }
  }
  // Letters of `monospace` alone are smaller, 13 for 16, unless their size was said in pixels here or further up (FontBuilder::CheckForGenericFamilyChange).
  const typed = (S, t, v) => {
    const up = S.$up, mono = /^\s*monospace\s*$/i.test(S.text("font-family")), own = t !== undefined && !/^(inherit|unset)$/i.test(t), word = own && /^(xx-small|x-small|small|medium|large|x-large|xx-large|xxx-large|initial|revert|revert-layer)$/i.test(t);
    if (up && !up.typed) void up.fontSize; S.typed = { mono, fixed: own ? word ? false : /^(larger|smaller)$|%|\dr?em\b(?<!rem)|\d(ex|ch|cap|ic|lh)\b/i.test(t) ? !!up?.typed?.fixed : true : !!up?.typed?.fixed, word: word ? t : own ? null : up?.typed?.word ?? null };
    if (word) return mono ? /^(medium|initial)$/i.test(t) ? v * 13 / 16 : missing("CSS", `font-size: ${t} in monospace`) : v; const before = up?.typed?.mono ?? false;
    if (S.typed.fixed || mono === before) return v; if (S.typed.word && !/^(medium|initial)$/i.test(S.typed.word)) missing("CSS", `font-size: ${S.typed.word} in monospace`); return mono ? v * 13 / 16 : v * 16 / 13;
  };
  const MAGNIFIED = new Set(["font-size", "line-height", "letter-spacing", "word-spacing", "text-indent", "border-spacing", "-webkit-text-stroke-width"]);   // lengths that children have from their parent
  for (const [name, { heirs, kind, start }] of Object.entries(P)) {
    const key = NAMES[name]; Object.defineProperty(Style.prototype, key, { configurable: true, get() {
      const t = this.$said.get(name); let v;
      if (t === undefined ? heirs : /^inherit$/i.test(t) || heirs && /^unset$/i.test(t)) { v = this.$up ? this.$up[key] : kind(start, this); if (!heirs && /^(transform|translate|transform-origin|perspective-origin|background-position-[xy]|clip-path)$/.test(name) && /\d(em|ex|ch|lh|cap|ic)\b/i.test(this.$up?.text(name) ?? "")) missing("CSS", `${name}: inherit`); if (!heirs && kind === COLOUR && this.$up && /^currentcolor$/i.test(this.$up.text(name)) && this.$up.color !== this.color) missing("CSS", `${name}: inherit`); if (MAGNIFIED.has(name) && this.$up && typeof v === "number" && this.magnified !== this.$up.magnified) v *= this.magnified / this.$up.magnified; } else v = kind(t === undefined || WIDE.test(t) ? start : t, this); if (name === "font-size" && this.$of) v = typed(this, t, v);
      Object.defineProperty(this, key, { value: v, writable: true, configurable: true }); return v;
    } });
  }
  // currentcolor as such goes down to the children, not the colour it was.
  for (const k of ["-webkit-text-fill-color", "-webkit-text-stroke-color"]) Object.defineProperty(Style.prototype, NAMES[k], { configurable: true, get() { return COLOUR(this.text(k), this); } });
  function worked_out(node, up, pseudo) {
    const S = new Style(up, node); S.sheets_of = up ? up.sheets_of : node.$book; const { normal, strong } = pseudo ? found(node, pseudo, S.sheets_of) : node.$found?.epoch === epoch ? node.$found : (node.$found = Object.assign(found(node, null, S.sheets_of), { epoch })); S.asked = new Set();
    const put = (all) => { for (const [k, v] of all) if (k.startsWith("--")) { if (/\bvar\([^()]*,\s*(inherit|initial|unset|revert|revert-layer)\s*\)/i.test(v)) missing("CSS", `${k}: ${v}`); if (WIDE.test(v)) { if (/^initial$/i.test(v)) S.vars[k] = undefined; else delete S.vars[k]; } else S.vars[k] = v; } }; put(normal); put(strong); const kinds = book?.kinds;
    if (kinds?.size) for (const [k, how] of kinds) if (how.inherits === "false" && !Object.hasOwn(S.vars, k)) S.vars[k] = how["initial-value"];
    const say = (all) => { for (const [k, v] of all) { if (k.startsWith("--")) continue; if (!/\bvar\(|\benv\(/i.test(v)) { inside.within(k, v); S.$said.set(k, v); continue; } const t = filled(v, S.vars, S); if (t === null) { for (const l of LONG[k] ?? [k]) S.$said.set(l, "unset"); continue; } const good = lined(k, t.trim(), false); if (!good.length) for (const l of LONG[k] ?? [k]) S.$said.set(l, "unset"); for (const [l, w] of good) { inside.within(l, w); S.$said.set(l, w); } } };
    say(normal); const moved = inside.moved?.(node, pseudo, S); if (moved) { put(moved.filter(([k]) => k.startsWith("--"))); if (moved.some(([k]) => k.startsWith("--"))) say(normal); say(moved); } say(strong); if (S.$said.has("!sides") && (S.direction === "rtl" || S.writingMode !== "horizontal-tb")) missing("CSS", "sides that go by the way the letters run");
    if (!pseudo) for (const which of shown_parts()) if (found(node, which, S.sheets_of).normal.length) missing("CSS", `::${which}`); return S;
  }
  // The style of an element, kept until something it hangs on changes. A style that comes out the same as before stays the same object.
  const styled = (n) => {
    const up = n.parentNode?.nodeType === 1 ? styled(n.parentNode) : null, old = n.$css; current();
    if (old && old.up === up && old.epoch === epoch && old.stamp === n.$stamp && !old.S.live) return old.S;
    const S = worked_out(n, up, null); S.live = inside.is_moving?.(n) ?? false;
    if (old && old.up === up && old.epoch === epoch && alike(old.S, S)) { old.stamp = n.$stamp; old.S.live = S.live; return old.S; }
    n.$css = { S, up, epoch, stamp: n.$stamp }; n.$before = n.$after = undefined; if (!old || changes_place(old.S, S, up !== old.up)) inside.places++; return S;
  };
  inside.places = 1;   // counts up whenever something may lie elsewhere
  const alike = (a, b) => { if (a.$said.size !== b.$said.size) return false; for (const [k, v] of b.$said) if (a.$said.get(k) !== v) return false; for (const k of Object.keys(b.vars)) if (a.vars[k] !== b.vars[k]) return false; return Object.keys(a.vars).length === Object.keys(b.vars).length; };
  // What only changes how a thing looks, not where the others lie.
  const LOOKS = new Set("color background-color background-image background-position-x background-position-y background-size background-repeat background-clip background-origin background-blend-mode opacity transform translate rotate scale transform-origin perspective perspective-origin transform-style backface-visibility filter backdrop-filter mix-blend-mode isolation clip-path mask-image mask-position mask-size mask-repeat box-shadow text-shadow visibility outline-color outline-width outline-style outline-offset border-top-color border-right-color border-bottom-color border-left-color border-top-left-radius border-top-right-radius border-bottom-left-radius border-bottom-right-radius text-decoration-color text-decoration-line text-decoration-style text-decoration-thickness fill stroke fill-opacity stroke-opacity stroke-dasharray stroke-dashoffset stop-color stop-opacity -webkit-text-fill-color -webkit-text-stroke-color -webkit-text-stroke-width will-change animation-delay animation-name z-index cursor pointer-events object-position".split(" "));
  const changes_place = (a, b, above) => { if (above) return true; const other = (p, q) => { for (const [k, v] of p) if (!LOOKS.has(k) && q.get(k) !== v) return true; return false; }; return other(a.$said, b.$said) || other(b.$said, a.$said); };
  const beside = (n, which) => { const S = styled(n), key = `$${which}`; if (n[key] && n[key].up === S && !n[key].S?.live) return n[key].S; const P_ = has_pseudo(which) ? worked_out(n, S, which) : null, ok = P_ && P_.content !== "normal" && P_.content !== "none" && P_.display !== "none"; if (P_) P_.live = inside.is_moving?.(n, which) ?? false; n[key] = { up: S, S: ok || P_?.live ? P_ : null }; if (ok) P_.pseudo = which; return ok ? P_ : null; };
  inside.marker_of = (n) => worked_out(n, styled(n), "marker");
  // Parts of an element that only Chrome draws in a way of their own.
  const shown_parts = () => { const b = current(); return b.shown_parts ??= [...new Set(b.rules.flatMap((r) => r.list.map((s) => s.pseudo)))].filter((p) => p && inside.never.test(p)); };
  const has_pseudo = (which) => [current(), own_book].some((b) => (b.pseudos ??= new Set(b.rules.flatMap((r) => r.list.map((s) => s.pseudo)))).has(which));
  inside.on_change = (what, node, name) => {
    if (what === "text") { inside.places++; if (inside.ways_by_text) epoch++; const p = node.parentNode; if (p?.localName === "style") turned(); return; }
    if (what === "style") { node.$stamp = (node.$stamp ?? 0) + 1; node.$found = undefined; return; }
    if (what === "attribute") { if (node.localName === "style" || node.localName === "link") turned(); }
    epoch++; inside.places++; if (what === "tree") { for (let p = node; p; p = p.parentNode) if (p.localName === "style") { turned(); break; } if (node.$kids?.some((k) => k.localName === "style" || k.localName === "link" || k.nodeType === 1 && k.$kids.length && k.querySelector("style"))) turned(); }
  };

  // ---- Moving in time ----
  // The curves of CSS, solved as Chrome solves them (gfx::CubicBezier).
  function bezier(a, b, c, d) {
    const cx = 3 * a, bx = 3 * (c - a) - cx, ax = 1 - cx - bx, cy = 3 * b, by = 3 * (d - b) - cy, ay = 1 - cy - by, X = (t) => ((ax * t + bx) * t + cx) * t, Y = (t) => ((ay * t + by) * t + cy) * t, dX = (t) => (3 * ax * t + 2 * bx) * t + cx;
    const first = a > 0 ? b / a : !b && c > 0 ? d / c : !b && !d ? 1 : 0, last = c < 1 ? (d - 1) / (c - 1) : d === 1 && a < 1 ? (b - 1) / (a - 1) : d === 1 && b === 1 ? 1 : 0, N = 11, marks = Array.from({ length: N }, (_, i) => X(i / (N - 1)));
    const solve = (x) => { let t0 = 0, t1 = 0, t2 = x, x2 = 0; const step = 1 / (N - 1); for (let i = 1; i < N; i++) if (x <= marks[i]) { t1 = step * i; t0 = t1 - step; t2 = t0 + (t1 - t0) * (x - marks[i - 1]) / (marks[i] - marks[i - 1]); break; } const near = Math.min(1e-7, 1e-7); for (let i = 0; i < 4; i++) { x2 = X(t2) - x; if (Math.abs(x2) < near) return t2; const s = dX(t2); if (Math.abs(s) < 1e-7) break; t2 -= x2 / s; } if (Math.abs(x2) < 1e-7) return t2; while (t0 < t1) { x2 = X(t2); if (Math.abs(x2 - x) < 1e-7) return t2; if (x > x2) t0 = t2; else t1 = t2; t2 = (t1 + t0) * .5; if (t2 === t0 || t2 === t1) break; } return t2; };
    return (x) => x < 0 ? first * x : x > 1 ? 1 + last * (x - 1) : Y(solve(x));
  }
  const curves = new Map(), NAMED = { ease: [.25, .1, .25, 1], "ease-in": [.42, 0, 1, 1], "ease-out": [0, 0, .58, 1], "ease-in-out": [.42, 0, .58, 1] };
  // before: the moment lies in the time before it starts, which matters where it goes in steps.
  function curve(text) {
    text = String(text).trim(); let f = curves.get(text); if (f) return f; const t = text.toLowerCase(), m = /^([\w-]+)\(([^]*)\)$/.exec(t), list = m && commas(m[2]);
    if (t === "linear") f = (x) => x; else if (NAMED[t]) f = bezier(...NAMED[t]); else if (m?.[1] === "cubic-bezier" && list.length === 4) f = bezier(...list.map((v) => number_of(v)));
    else if (t === "step-start") f = steps(1, "start"); else if (t === "step-end") f = steps(1, "end"); else if (m?.[1] === "steps") f = steps(+list[0], list[1] ?? "end");
    else if (m?.[1] === "linear") { const p = list.flatMap((s) => { const w = words(s), v = +w.find((x) => !x.endsWith("%")), at_ = w.filter((x) => x.endsWith("%")).map((x) => parseFloat(x) / 100); return at_.length ? at_.map((x) => [x, v]) : [[null, v]]; }); if (p[0][0] === null) p[0][0] = 0; if (p.at(-1)[0] === null) p.at(-1)[0] = 1; let most = -Infinity; for (const q of p) if (q[0] !== null) q[0] = most = Math.max(most, q[0]); for (let i = 1; i < p.length; i++) if (p[i][0] === null) { let j = i; while (p[j][0] === null) j++; for (let k = i; k < j; k++) p[k][0] = p[i - 1][0] + (p[j][0] - p[i - 1][0]) * (k - i + 1) / (j - i + 1); } f = (x) => { if (p.length === 1) return p[0][1]; let i = 0; while (i < p.length - 2 && x >= p[i + 1][0]) i++; const [a, u] = p[i], [b, v] = p[i + 1]; return b === a ? v : u + (v - u) * (x - a) / (b - a); }; }
    else throw new TypeError(`'${text}' is not a valid value for easing`); curves.set(text, f); return f;
  }
  const steps = (n, how) => { const jumps = how === "jump-none" ? n - 1 : how === "jump-both" ? n + 1 : n; return (x, before) => { let s = Math.floor(x * n + 1e-9); if (/^(start|jump-start|jump-both)$/.test(how)) s++; if (before && Number.isInteger(+(x * n).toFixed(9))) s--; if (x >= 0 && s < 0) s = 0; if (x <= 1 && s > jumps) s = jumps; return s / jumps; }; };
  inside.curve = curve;

  // Two values and what lies between them: numbers of the same place in both texts are mixed, whatever stands around them.
  const BITS = /#[0-9a-f]{3,8}\b|(?:calc|min|max|clamp|round|mod|rem|abs|hypot|pow|sqrt)\((?:[^()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))*\)|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)|[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?[a-z%]*|[a-z_-][\w-]*\(?|"[^"]*"|'[^']*'|[(),/]|\S/gi;
  const bits = new Map(), split = (t) => { let b = bits.get(t); if (!b) { b = (t.match(BITS) ?? []).map((s) => { const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)([a-z%]*)$/i.exec(s); if (m) return { n: +m[1], u: m[2].toLowerCase() }; if (/^(calc|min|max|clamp|round|mod|rem|abs|hypot|pow|sqrt)\(/i.test(s)) return { k: s }; if (/^#|\($|\)$/.test(s) && s.length > 1 && !s.endsWith("(") || /^[a-z]+$/i.test(s) && read_colour(s)) { const c = read_colour(s); if (c) return { c }; } return { w: s }; }); if (bits.size > 20000) bits.clear(); bits.set(t, b); } return b; };
  const plain_number = (v) => { const t = String(v); return t.includes("e") ? v.toFixed(20) : t; };
  const mix_colour = (a, b, p) => { const alpha = a.c[3] + (b.c[3] - a.c[3]) * p; if (a.old && b.old || a.c.length && !a.space && !b.space) { const k = alpha ? [0, 1, 2].map((i) => (a.c[i] * a.c[3] + (b.c[i] * b.c[3] - a.c[i] * a.c[3]) * p) / alpha) : [0, 0, 0]; return `rgba(${k.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255)).join(", ")}, ${plain_number(Math.max(0, Math.min(1, alpha)))})`; } return `color-mix(in oklab, ${told_colour(a)}, ${told_colour(b)} ${plain_number(p * 100)}%)`; };
  const ZERO = { scale: "1", scalex: "1", scaley: "1", scalez: "1", scale3d: "1", brightness: "1", contrast: "1", saturate: "1", opacity: "1" };
  const zero_of = (t) => split_css(t, /\s/).filter(Boolean).map((f) => { const m = /^([\w-]+)\(([^]*)\)$/.exec(f), one = ZERO[m?.[1].toLowerCase()] ?? null; if (!m) return f; if (/^matrix/i.test(m[1])) return m[1].length > 6 ? "matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)" : "matrix(1,0,0,1,0,0)"; if (/^rotate3d$/i.test(m[1])) { const p = commas(m[2]); return `rotate3d(${p.slice(0, 3)}, 0deg)`; } if (/^drop-shadow$/i.test(m[1])) return "drop-shadow(0px 0px 0px transparent)"; if (/^perspective$/i.test(m[1])) return "perspective(none)"; return `${m[1]}(${commas(m[2]).map((a) => one ?? a.replace(/[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/g, "0")).join(", ")})`; }).join(" ");
  function between(name, a, b, p, S) {
    if (a === b) return a; if (p === 0) return a; if (p === 1) return b; const half = p < .5 ? a : b;
    if (name === "visibility") return a === "visible" || b === "visible" ? p <= 0 ? a : p >= 1 ? b : "visible" : half; if (name === "display") return a === "none" || b === "none" ? p <= 0 ? a : p >= 1 ? b : a === "none" ? b : a : half;
    if (/^(transform|filter|backdrop-filter)$/.test(name)) {
      if (a === "none") a = zero_of(b); else if (b === "none") b = zero_of(a);
      if (name === "transform") { const f = (t) => split_css(t, /\s/).filter(Boolean), x = f(a), y = f(b), kind = (t) => t.replace(/\([^]*/, "").toLowerCase().replace(/^(translate|scale)[xyz]$/, "$1").replace(/^(translate|scale)3d$/, "$1"), long = Math.max(x.length, y.length); let same = 0; while (same < Math.min(x.length, y.length) && kind(x[same]) === kind(y[same]) && !/^matrix/.test(kind(x[same]))) same++; if (same === Math.min(x.length, y.length)) for (; same < long; same++) { if (x[same] === undefined) x.push(zero_of(y[same])); else if (y[same] === undefined) y.push(zero_of(x[same])); } const head = x.slice(0, same).map((t, i) => t.replace(/\([^]*/, "") === y[i].replace(/\([^]*/, "") ? blend(t, y[i], p) : blend(whole_move(t), whole_move(y[i]), p)); return same === long ? head.join(" ") : `${head.join(" ")} ${inside.mix_matrices(x.slice(same).join(" "), y.slice(same).join(" "), p, S)}`; }
      const x = split_css(a, /\s/).filter(Boolean), y = split_css(b, /\s/).filter(Boolean); for (let i = 0; i < Math.max(x.length, y.length); i++) { if (x[i] === undefined) x.push(zero_of(y[i])); else if (y[i] === undefined) y.push(zero_of(x[i])); } a = x.join(" "); b = y.join(" ");
    }
    if (name === "clip-path" && /^inset\(/i.test(a) && /^inset\(/i.test(b)) { a = whole_inset(a); b = whole_inset(b); if (a.includes("round") !== b.includes("round")) { const none = " round 0px 0px 0px 0px / 0px 0px 0px 0px)"; if (a.includes("round")) b = b.slice(0, -1) + none; else a = a.slice(0, -1) + none; } }
    if (/^(background|mask)-size$/.test(name) && !a.includes(",") && !b.includes(",")) { const two = (t) => /^(cover|contain)$/.test(t) || words(t).length > 1 ? t : `${t} auto`; a = two(a); b = two(b); }
    if (/^(box-shadow|text-shadow)$/.test(name)) { const x = a === "none" ? [] : commas(a), y = b === "none" ? [] : commas(b), none = (t) => `${/\binset\b/.test(t) ? "inset " : ""}0px 0px 0px ${name[0] === "b" ? "0px " : ""}transparent`; return Array.from({ length: Math.max(x.length, y.length) }, (_, i) => mix_shadow(x[i] ?? none(y[i]), y[i] ?? none(x[i]), p, name[0] === "b")).join(", "); }
    if (/^(translate|rotate|scale)$/.test(name)) { if (a === "none") a = name === "scale" ? words(b).map(() => "1").join(" ") : name === "rotate" ? b.replace(/[+-]?[\d.]+(?=(deg|rad|turn|grad))/, "0") : words(b).map(() => "0px").join(" "); if (b === "none") b = name === "scale" ? words(a).map(() => "1").join(" ") : name === "rotate" ? a.replace(/[+-]?[\d.]+(?=(deg|rad|turn|grad))/, "0") : words(a).map(() => "0px").join(" "); const x = words(a), y = words(b), fill = name === "scale" ? (l) => l[0] : () => "0px"; if (name !== "rotate") { while (x.length < y.length) x.push(fill(x)); while (y.length < x.length) y.push(fill(y)); } a = x.join(" "); b = y.join(" "); }
    return blend(a, b, p) ?? half;
  }
  // inset() with all it leaves out.
  const whole_inset = (t) => { const w = words(t.slice(6, -1)), i = w.findIndex((x) => /^round$/i.test(x)), four = (l) => { const [a = "0px", b = a, c = a, d = b] = l; return [a, b, c, d].join(" "); }; if (i < 0) return `inset(${four(w)})`; const [x, y = x] = split_css(w.slice(i + 1).join(" "), /\//).map((s) => words(s.trim())); return `inset(${four(w.slice(0, i))} round ${four(x)} / ${four(y)})`; };
  const whole_move = (t) => { const [, f, v] = /^(\w+)\(([^]*)\)$/.exec(t), a = commas(v), k = f.toLowerCase(), z = k.startsWith("scale") ? "1" : "0px"; if (k === "translate" || k === "scale") return `${k}3d(${a[0]}, ${a[1] ?? (k === "scale" ? a[0] : z)}, ${z})`; if (/3d$/.test(k)) return t; const axis = k.at(-1); return `${k.slice(0, -1)}3d(${["x", "y", "z"].map((c) => c === axis ? a[0] : z).join(", ")})`; };
  const mix_shadow = (a, b, p, wide) => { const read = (t) => { const w = words(t), n = w.filter(is_length); while (n.length < (wide ? 4 : 3)) n.push("0px"); return { n, inset: w.some((x) => /^inset$/i.test(x)), c: w.find((x) => !is_length(x) && !/^inset$/i.test(x)) ?? "currentcolor" }; }, x = read(a), y = read(b); if (x.inset !== y.inset) return p < .5 ? a : b; return `${x.inset ? "inset " : ""}${x.n.map((v, i) => blend(v, y.n[i], p)).join(" ")} ${blend(x.c, y.c, p) ?? (p < .5 ? x.c : y.c)}`; };
  // null: they are not built alike.
  function blend(a, b, p) {
    const x = split(a), y = split(b); if (x.length !== y.length) return null; let out = "";
    for (let i = 0; i < x.length; i++) {
      const s = x[i], t = y[i]; let v;
      if (s.c && t.c) v = mix_colour(s.c, t.c, p); else if (s.k && t.k || s.k && t.n !== undefined || t.k && s.n !== undefined) { const one = (o) => o.k ?? `${plain_number(o.n)}${o.u || (o.n ? "" : "px")}`; v = s.k === t.k ? s.k : `calc(${one(s)} * ${plain_number(1 - p)} + ${one(t)} * ${plain_number(p)})`; }
      else if (s.n !== undefined && t.n !== undefined) { const n = s.n + (t.n - s.n) * p; if (s.u === t.u) v = `${plain_number(n)}${s.u}`; else if (!s.n && !s.u || !t.n && !t.u) v = `${plain_number(n)}${s.u || t.u}`; else if (s.u in TURNS && t.u in TURNS) v = `${plain_number(s.n * TURNS[s.u] + (t.n * TURNS[t.u] - s.n * TURNS[s.u]) * p)}deg`; else if (s.u && t.u) v = `calc(${plain_number(s.n * (1 - p))}${s.u} + ${plain_number(t.n * p)}${t.u})`; else return null; }
      else if (s.w !== undefined && s.w === t.w) v = s.w; else return null; const w = v; out += out && !/[(]$/.test(out) && !/^[),]/.test(w) ? ` ${w}` : w;
    } return out;
  }
  inside.between = between;

  // Web Animations: an effect, the time it is at, and what the page's own @keyframes make.
  const milliseconds = (t) => t === undefined || t === "auto" ? 0 : typeof t === "string" ? number_of(t) : +t;
  class AnimationEffect {
    constructor(how = {}) { this.$how = { delay: 0, endDelay: 0, fill: "auto", iterationStart: 0, iterations: 1, duration: "auto", direction: "normal", easing: "linear", ...typeof how === "number" ? { duration: how } : how }; curve(this.$how.easing); this.animation = null; }
    getTiming() { return { ...this.$how }; } updateTiming(more) { if (more.easing) curve(more.easing); Object.assign(this.$how, more); inside.on_change("style", this.target ?? document.documentElement); }
    getComputedTiming() {
      const h = this.$how, duration = milliseconds(h.duration), active = duration * h.iterations || 0, t = this.animation?.currentTime ?? null, end = Math.max(0, h.delay + active + h.endDelay), back = (this.animation?.playbackRate ?? 1) < 0, fill = h.fill === "auto" ? "none" : h.fill, more = { ...h, fill, duration, activeDuration: active, endTime: end, localTime: t };
      if (t === null) return { ...more, progress: null, currentIteration: null };
      const start = Math.min(h.delay, end), stop = Math.max(Math.min(h.delay + active, end), 0), phase = t < start || back && t === start ? "before" : t > stop || !back && t === stop ? "after" : "active", at_ = phase === "before" ? /^(backwards|both)$/.test(fill) ? Math.max(t - h.delay, 0) : null : phase === "active" ? t - h.delay : /^(forwards|both)$/.test(fill) ? Math.max(Math.min(t - h.delay, active), 0) : null;
      if (at_ === null) return { ...more, progress: null, currentIteration: null };
      const overall = (duration ? at_ / duration : phase === "before" ? 0 : h.iterations) + h.iterationStart; let simple = overall === Infinity ? h.iterationStart % 1 : overall % 1; if (!simple && phase !== "before" && at_ === active && h.iterations) simple = 1;
      const turn = phase === "after" && h.iterations === Infinity ? Infinity : simple === 1 ? Math.floor(overall) - 1 : Math.floor(overall), other = h.direction === "reverse" || h.direction === "alternate" && turn % 2 === 1 || h.direction === "alternate-reverse" && turn % 2 === 0, directed = other ? 1 - simple : simple;
      return { ...more, progress: curve(h.easing)(directed, phase === "before" && !other || phase === "after" && other), currentIteration: turn };
    }
  }
  class KeyframeEffect extends AnimationEffect {
    constructor(target, frames, how) { super(how); this.target = target; this.pseudoElement = how?.pseudoElement ?? null; this.composite = how?.composite ?? "replace"; this.setKeyframes(frames); }
    setKeyframes(frames) {
      let all = []; if (Array.isArray(frames)) all = frames.map((f) => ({ ...f })); else if (frames) { const { offset, easing, composite, ...rest } = frames, by = []; for (const [k, v] of Object.entries(rest)) { const l = Array.isArray(v) ? v : [v]; l.forEach((x, i) => { const o = l.length > 1 ? i / (l.length - 1) : 1; let f = by.find((q) => q.offset === o); if (!f) by.push(f = { offset: o }); f[k] = x; }); } by.sort((p, q) => p.offset - q.offset); by.forEach((f, i) => { if (easing) f.easing = Array.isArray(easing) ? easing[i % easing.length] : easing; }); all = by; void offset; void composite; }
      if (all.length) { all.at(-1).offset ??= 1; if (all.length > 1) all[0].offset ??= 0; for (let i = 1; i < all.length; i++) if (all[i].offset === undefined || all[i].offset === null) { let j = i; while (all[j].offset === undefined || all[j].offset === null) j++; for (let k = i; k < j; k++) all[k].offset = all[i - 1].offset + (all[j].offset - all[i - 1].offset) * (k - i + 1) / (j - i + 1); } }
      this.$frames = all; this.$tracks = tracks(all.map((f) => ({ at: +f.offset, easing: f.easing ?? "linear", lines: Object.entries(f).flatMap(([k, v]) => ["offset", "easing", "composite", "computedOffset"].includes(k) ? [] : lined(k.startsWith("--") ? k : k === "cssOffset" ? "offset" : kebab(k), String(v), false)) })));
    }
    getKeyframes() { return this.$frames.map((f) => ({ easing: "linear", composite: "auto", computedOffset: f.offset, ...f })); }
  }
  // For each property its own stops, sorted: [where, text, easing to the next].
  function tracks(frames) { const by = new Map(); frames.map((f, i) => [f, i]).sort(([a, i], [b, j]) => a.at - b.at || i - j).forEach(([f]) => { for (const [k, v] of f.lines) { if (k === "animation-timing-function") continue; const all = by.get(k); if (all) all.push([f.at, v, f.easing]); else by.set(k, [[f.at, v, f.easing]]); } }); return by; }
  const playing = new Set();
  class Animation extends window.EventTarget {
    constructor(effect = null, timeline = document.timeline) { super(); this.id = ""; this.timeline = timeline; this.playbackRate = 1; this.$time = null; this.playState = "idle"; this.effect = effect; this.finished = this.ready = Promise.resolve(this); }
    get effect() { return this.$effect; } set effect(e) { this.$effect = e; if (e) e.animation = this; this.$told(); }
    get currentTime() { return this.$time; } set currentTime(t) { t = t === null ? null : +t; if (t === this.$time) return; this.$time = t; this.$told(); } get startTime() { return null; } set startTime(t) { this.currentTime = performance.now() - t; } get pending() { return false; } get replaceState() { return "active"; }
    $told() { const n = this.$effect?.target; if (n) { n.$stamp = (n.$stamp ?? 0) + 1; } }
    play() { this.playState = "running"; this.$time ??= 0; if (this.$effect?.target) { (this.$effect.target.$played ??= new Set()).add(this); playing.add(this); } this.$told(); } pause() { this.playState = "paused"; this.$time ??= 0; } finish() { this.currentTime = this.$effect.getComputedTiming().endTime; this.playState = "finished"; } cancel() { this.$time = null; this.playState = "idle"; this.$effect?.target?.$played?.delete(this); playing.delete(this); this.$told(); } reverse() { this.playbackRate *= -1; this.play(); } updatePlaybackRate(r) { this.playbackRate = r; } commitStyles() { missing("commitStyles"); } persist() {}
  }
  class CSSAnimation extends Animation { constructor(effect, name) { super(effect); this.animationName = name; } }
  Object.assign(window, { AnimationEffect, KeyframeEffect, Animation, CSSAnimation });
  inside.animate = (n, frames, how) => { const a = new Animation(new KeyframeEffect(n, frames, how)); if (how?.id) a.id = how.id; a.play(); return a; };
  // The animations that style sheets give an element: made once and kept as long as they are asked for by name.
  const list_of = (t) => commas(t), nth = (all, i) => all[i % all.length];
  function sheet_animations(n, S, pseudo) {
    const names = S.text("animation-name"), key = pseudo ? `$moves_${pseudo}` : "$moves", old = n[key]; if (names === "none") { if (old) n[key] = undefined; return NOTHING; }
    const how = ["duration", "delay", "timing-function", "iteration-count", "direction", "fill-mode"].map((k) => S.text(`animation-${k}`)), mark = `${names}|${how.join("|")}`; if (old && old.mark === mark && old.book === book) return old.all;
    const [duration, delay, easing, count, direction, fill] = how.map(list_of), before = [...old?.all ?? []], all = [];
    list_of(names).forEach((name, i) => {
      name = name.replace(/^["']|["']$/g, ""); if (name === "none") return; const frames = book.frames.get(name); if (!frames) return; const pace = nth(easing, i), timing = { duration: number_of(nth(duration, i)), delay: number_of(nth(delay, i)), iterations: /^infinite$/i.test(nth(count, i)) ? Infinity : +nth(count, i), direction: nth(direction, i), fill: nth(fill, i), easing: "linear" };
      const same = before.findIndex((a) => a.animationName === name); let a = same >= 0 ? before.splice(same, 1)[0] : null; if (!a) { a = new CSSAnimation(new KeyframeEffect(n, null, timing), name); a.$time = 0; a.playState = "running"; } else Object.assign(a.effect.$how, timing); a.effect.pseudoElement = pseudo ? `::${pseudo}` : null;
      a.effect.$tracks = tracks(frames.map((f) => ({ at: f.at, easing: f.lines.find(([k]) => k === "animation-timing-function")?.[1] ?? pace, lines: f.lines }))); a.effect.$css = true; all.push(a);
    }); n[key] = { mark, all, book }; return all;
  }
  const all_of = (n, S, pseudo) => { const own = sheet_animations(n, S, pseudo); return n.$played?.size ? [...own, ...[...n.$played].filter((a) => (a.effect.pseudoElement ?? null) === (pseudo ? `::${pseudo}` : null))] : own; };
  inside.is_moving = (n, pseudo) => !!(n[pseudo ? `$moves_${pseudo}` : "$moves"]?.all.length || n.$played?.size);
  // The lines that animations put over the others at this moment.
  inside.moved = (n, pseudo, S) => {
    const all = all_of(n, S, pseudo); if (!all.length) return null; const out = new Map();
    for (const a of all) {
      const { progress: p } = a.effect.getComputedTiming(); if (p === null) continue; if (a.effect.composite !== "replace") missing("Animation", `composite: ${a.effect.composite}`);
      for (const [k, stops] of a.effect.$tracks) {
        if (/^(animation|transition)-/.test(k)) continue; const own = () => out.get(k) ?? (k.startsWith("--") ? S.vars[k] ?? book.kinds.get(k)?.["initial-value"] ?? "" : S.text(k)), list = [...stops]; if (list[0][0] > 0) list.unshift([0, null, a.effect.$css ? easing_of(S, a, list) : "linear"]); if (list.at(-1)[0] < 1) list.push([1, null, "linear"]);
        let i = 0; if (p >= 1) i = list.findLastIndex((s) => s[0] < 1); else while (i < list.length - 2 && p >= list[i + 1][0]) i++; i = Math.max(0, Math.min(i, list.length - 2)); const [x, u, easing] = list[i], [y, v] = list[i + 1] ?? list[i], q = y === x ? 1 : curve(easing)((p - x) / (y - x)), text = (t) => { if (t === null) return own(); const f = filled(t, S.vars, S); return f === null || WIDE.test(f) ? /^inherit$/i.test(f ?? "") ? S.$up?.text(k) ?? P[k].start : P[k]?.start ?? "" : f; };
        out.set(k, k.startsWith("--") ? mix_custom(k, text(u), text(v), q) : between(k, whole_text(k, text(u), S), whole_text(k, text(v), S), q, S));
      }
    } return [...out].map(([k, v]) => [k, v, false]);
  };
  const easing_of = (S, a) => list_of(S.text("animation-timing-function"))[0] ?? (void a, "ease");
  const mix_custom = (k, a, b, p) => { const kind = book.kinds.get(k)?.syntax; return !kind || /^["']?\*["']?$/.test(kind) ? p < .5 ? a : b : between(k, a, b, p, null); };
  const whole_text = (k, t, S) => P[k]?.kind === COLOUR && /^currentcolor$/i.test(t) ? S.color : k === "font-weight" ? String(P[k].kind(t, S)) : k === "line-height" && t === "normal" ? t : t;
  inside.animations = (root = null, deep = true) => {
    const out = [], one = (n) => { const S = styled(n); out.push(...all_of(n, S, null)); for (const p of ["before", "after"]) if (has_pseudo(p)) { const Q = worked_out(n, S, p); if (Q.content !== "normal" && Q.content !== "none") out.push(...all_of(n, Q, p)); } };
    if (root) { one(root); if (deep) for (const n of inside.below(root)) one(n); return out; } if (![...current().rules].some((r) => r.lines.some(([k]) => k === "animation-name" || k === "animation")) && !playing.size && !document.querySelector("[style*=animation]")) return out; for (const n of inside.below(document)) one(n); return out;
  };

  // ---- getComputedStyle ----
  // Six digits, as Chrome writes a number down.
  const six = (v) => Math.abs(v) >= 1e6 ? Math.round(v) : +v.toPrecision(6);
  const used = { width: (n) => `${six(inside.box(n, "content")[2] / styled(n).magnified)}px`, height: (n) => `${six(inside.box(n, "content")[3] / styled(n).magnified)}px` };
  // Colours as getComputedStyle writes them, also inside of a longer value.
  const rgb = (c) => c.old && c.c[3] === 1 ? `rgb(${c.c.slice(0, 3).map((v) => Math.round(v * 255)).join(", ")})` : told_colour(c), coloured = (t) => t.replace(/"[^"]*"|'[^']*'|url\([^)]*\)|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\((?:[^()]|\([^()]*\))*\)|#[\da-f]+\b|(?<![\w-])[a-z]+(?![\w(-])/gi, (w) => { if (/^(["']|url)/i.test(w)) return w; const c = read_colour(w); return c ? rgb(c) : w; }), few = (v) => { const [a, b, c, d] = v; return (b !== d ? v : a !== c ? [a, b, c] : a !== b ? [a, b] : [a]).join(" "); };
  const shade = (t, S, wide) => t === "none" ? t : commas(t).map((one) => { const w = words(one), n = w.filter(is_length), c = w.find((x) => !is_length(x) && !/^inset$/i.test(x)) ?? "currentcolor"; while (n.length < (wide ? 4 : 3)) n.push("0px"); return [rgb(read_colour(/^currentcolor$/i.test(c) ? S.color : c)), ...n.map((v) => { const l = value_of(v, S); return typeof l === "number" ? `${six(l / S.magnified)}px` : v; }), ...w.some((x) => /^inset$/i.test(x)) ? ["inset"] : []].join(" "); }).join(", ");
  const said = (n, S, name) => {
    if (/^(margin|padding|inset)$/.test(name)) return few(LONG[name].map((k) => said(n, S, k))); if (name === "white-space") { const a = S.whiteSpaceCollapse, b = S.textWrapMode; return { "collapse wrap": "normal", "collapse nowrap": "nowrap", "preserve nowrap": "pre", "preserve wrap": "pre-wrap", "preserve-breaks wrap": "pre-line", "break-spaces wrap": "break-spaces" }[`${a} ${b}`] ?? `${a} ${b}`; }
    if (name === "font" || /^(transform|perspective)-origin$/.test(name)) return missing("getComputedStyle", name); if (/^(box|text)-shadow$/.test(name)) return shade(S[NAMES[name]], S, name[0] === "b"); if (name === "font-family") return commas(S.fontFamily).map((f) => { const t = f.replace(/^(["'])([^]*)\1$/, "$2"); return t !== f || !/^[-\w ]+$/.test(t) ? `"${t}"` : t; }).join(", ");
    if (/^((margin|padding)-)?(top|right|bottom|left)$/.test(name) && S.display !== "none") { const v = S[NAMES[name]]; if (typeof v !== "number" && (v !== "auto" || name.startsWith("margin") || S.position !== "static")) missing("getComputedStyle", `${name}: ${S.text(name)}`); }
    if (name.startsWith("--")) { const kind = book.kinds.get(name), v = filled(S.vars[name] ?? kind?.["initial-value"] ?? "", S.vars, S) ?? ""; return kind && !/\*/.test(kind.syntax) ? v.replace(/[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?(?![\w(-]*\()/gi, (d) => six(+d)) : v; } if (SHORT[name]) return (LONG[name] ?? []).map((k) => said(n, S, k)).filter((v, i, all) => all.indexOf(v) === i || !/^(margin|padding|inset|border-radius|gap|overflow)$/.test(name)).join(" ");
    const p = P[ALSO[name] ?? name]; if (!p) return ""; if (used[name] && inside.box && S.display !== "none" && S.display !== "inline") return used[name](n); const v = S[NAMES[ALSO[name] ?? name]];
    if (p.kind === COLOUR || /^(fill|stroke)$/.test(name) && !/^(none|url)/.test(v)) { const c = read_colour(/^currentcolor$/i.test(v) ? S.color : v); return c ? rgb(c) : String(v); } if (name === "transform") return v === "none" ? v : new DOMMatrix(inside.matrix_of(n, S)).toString().replace(/-?\d+\.\d+(e-?\d+)?/g, (d) => six(+d)); if (name === "line-height") return typeof v === "string" ? v : `${six(typeof v === "object" ? v.times * S.fontSize : v)}px`; if (/^(opacity|flex-grow|flex-shrink|order|font-weight|z-index|fill-opacity|stroke-opacity|zoom)$/.test(name)) return typeof v === "number" ? String(six(v)) : String(v); if (typeof v === "number") return `${six(v / S.magnified)}px`; if (typeof v === "function") return v.share && !v.share[0] ? `${six(v.share[1] * 100)}%` : S.text(name); return coloured(String(v));
  };
  window.getComputedStyle = (n, pseudo) => { const which = pseudo?.replace(/^::?/, "") || null, look = () => { const S = styled(n); return which ? beside(n, which) ?? worked_out(n, S, which) : S; }; return new Proxy({}, { get: (_, k) => k === "getPropertyValue" ? (name) => said(n, look(), name.startsWith("--") ? name : name.toLowerCase()) : typeof k === "string" ? said(n, look(), kebab(k)) : undefined, has: () => true }); };
  inside.is_size = (k) => P[k]?.kind === LP; Object.assign(inside, { styled, beside, value_of, number_of, at, words, commas, place, is_length, is_picture, filled, lined, seen_colour, Style, worked_out, current_sheets: current, epoch: () => epoch, root_size: () => document.documentElement.$css?.S.fontSize ?? 16, NOTHING });
})();

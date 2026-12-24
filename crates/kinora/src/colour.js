// CSS colours, as Blink reads them: a text becomes [red, green, blue, alpha], sRGB, 0 to 1. What it does not know gives null.
(() => {
  const NAMES = Object.fromEntries(`aliceblue f0f8ff antiquewhite faebd7 aqua 00ffff aquamarine 7fffd4 azure f0ffff beige f5f5dc bisque ffe4c4 black 000000 blanchedalmond ffebcd blue 0000ff blueviolet 8a2be2 brown a52a2a burlywood deb887
    cadetblue 5f9ea0 chartreuse 7fff00 chocolate d2691e coral ff7f50 cornflowerblue 6495ed cornsilk fff8dc crimson dc143c cyan 00ffff darkblue 00008b darkcyan 008b8b darkgoldenrod b8860b darkgray a9a9a9 darkgreen 006400 darkgrey a9a9a9
    darkkhaki bdb76b darkmagenta 8b008b darkolivegreen 556b2f darkorange ff8c00 darkorchid 9932cc darkred 8b0000 darksalmon e9967a darkseagreen 8fbc8f darkslateblue 483d8b darkslategray 2f4f4f darkslategrey 2f4f4f darkturquoise 00ced1
    darkviolet 9400d3 deeppink ff1493 deepskyblue 00bfff dimgray 696969 dimgrey 696969 dodgerblue 1e90ff firebrick b22222 floralwhite fffaf0 forestgreen 228b22 fuchsia ff00ff gainsboro dcdcdc ghostwhite f8f8ff gold ffd700 goldenrod daa520
    gray 808080 green 008000 greenyellow adff2f grey 808080 honeydew f0fff0 hotpink ff69b4 indianred cd5c5c indigo 4b0082 ivory fffff0 khaki f0e68c lavender e6e6fa lavenderblush fff0f5 lawngreen 7cfc00 lemonchiffon fffacd lightblue add8e6
    lightcoral f08080 lightcyan e0ffff lightgoldenrodyellow fafad2 lightgray d3d3d3 lightgreen 90ee90 lightgrey d3d3d3 lightpink ffb6c1 lightsalmon ffa07a lightseagreen 20b2aa lightskyblue 87cefa lightslategray 778899 lightslategrey 778899
    lightsteelblue b0c4de lightyellow ffffe0 lime 00ff00 limegreen 32cd32 linen faf0e6 magenta ff00ff maroon 800000 mediumaquamarine 66cdaa mediumblue 0000cd mediumorchid ba55d3 mediumpurple 9370db mediumseagreen 3cb371 mediumslateblue 7b68ee
    mediumspringgreen 00fa9a mediumturquoise 48d1cc mediumvioletred c71585 midnightblue 191970 mintcream f5fffa mistyrose ffe4e1 moccasin ffe4b5 navajowhite ffdead navy 000080 oldlace fdf5e6 olive 808000 olivedrab 6b8e23 orange ffa500
    orangered ff4500 orchid da70d6 palegoldenrod eee8aa palegreen 98fb98 paleturquoise afeeee palevioletred db7093 papayawhip ffefd5 peachpuff ffdab9 peru cd853f pink ffc0cb plum dda0dd powderblue b0e0e6 purple 800080 rebeccapurple 663399
    red ff0000 rosybrown bc8f8f royalblue 4169e1 saddlebrown 8b4513 salmon fa8072 sandybrown f4a460 seagreen 2e8b57 seashell fff5ee sienna a0522d silver c0c0c0 skyblue 87ceeb slateblue 6a5acd slategray 708090 slategrey 708090 snow fffafa
    springgreen 00ff7f steelblue 4682b4 tan d2b48c teal 008080 thistle d8bfd8 tomato ff6347 turquoise 40e0d0 violet ee82ee wheat f5deb3 white ffffff whitesmoke f5f5f5 yellow ffff00 yellowgreen 9acd32 transparent 00000000`.split(/\s+/).reduce((l, v, i, a) => (i % 2 ? l.push([a[i - 1], "#" + v]) : 0, l), []));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), by = (m, v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
  // ---- To and from CIE XYZ, D65 (css-color-4) ----
  const line = (c) => c.map((v) => { const a = Math.abs(v); return a <= .04045 ? v / 12.92 : Math.sign(v) * ((a + .055) / 1.055) ** 2.4; });
  const bent = (c) => c.map((v) => { const a = Math.abs(v); return a <= .0031308 ? 12.92 * v : Math.sign(v) * (1.055 * a ** (1 / 2.4) - .055); });
  const RGB = [[506752 / 1228815, 87881 / 245763, 12673 / 70218], [87098 / 409605, 175762 / 245763, 12673 / 175545], [7918 / 409605, 87881 / 737289, 1001167 / 1053270]];
  const RGB_ = [[12831 / 3959, -329 / 214, -1974 / 3959], [-851781 / 878810, 1648619 / 878810, 36519 / 878810], [705 / 12673, -2585 / 12673, 705 / 667]];
  const P3 = [[608311 / 1250200, 189793 / 714400, 198249 / 1000160], [35783 / 156275, 247089 / 357200, 198249 / 2500400], [0, 32229 / 714400, 5220557 / 5000800]];
  const P3_ = [[446124 / 178915, -333277 / 357830, -72051 / 178915], [-14852 / 17905, 63121 / 35810, 423 / 17905], [11844 / 330415, -50337 / 660830, 316169 / 330415]];
  const A98 = [[573536 / 994567, 263643 / 1420810, 187206 / 994567], [591459 / 1989134, 6239551 / 9945670, 374412 / 4972835], [53769 / 1989134, 351524 / 4972835, 4929758 / 4972835]];
  const REC = [[63426534 / 99577255, 20160776 / 139408157, 47086771 / 278816314], [26158966 / 99577255, 472592308 / 697040785, 8267143 / 139408157], [0, 19567812 / 697040785, 295819943 / 278816314]];
  const PRO = [[.7977666449006423, .13518129740053308, .0313477341283922], [.2880748288194013, .711835234241873, .00008993693872564], [0, 0, .8251046025104602]];
  const D65 = [[.955473421488075, -.02309845494876471, .06325924320057072], [-.0283697093338637, 1.0099953980813041, .021041441191917323], [.012314014864481998, -.020507649298898964, 1.330365926242124]];   // from D50
  const D50 = [[1.0479297925449969, .022946870601609652, -.05019226628920524], [.02962780877005599, .9904344267538799, -.017073799063418826], [-.009243040646204504, .015055191490298152, .7518742814281371]];
  const LMS = [[.819022437996703, .3619062600528904, -.1288737815209879], [.0329836539323885, .9292868615863434, .0361446663506424], [.0481771893596242, .2642395317527308, .6335478284694309]];
  const LMS_ = [[1.2268798758459243, -.5578149944602171, .2813910456659647], [-.0405757452148008, 1.112286803280317, -.0717110580655164], [-.0763729366746601, -.4214933324022432, 1.5869240198367816]];
  const OK = [[.210454268309314, .7936177747023054, -.0040720430116193], [1.9779985324311684, -2.4285922420485799, .450593709617411], [.0259040424655478, .7827717124575296, -.8086757549230774]];
  const OK_ = [[1, .3963377773761749, .2158037573099136], [1, -.1055613458156586, -.0638541728258133], [1, -.0894841775298119, -1.2914855480194092]];
  const WHITE = [.3457 / .3585, 1, (1 - .3457 - .3585) / .3585], E = 216 / 24389, K = 24389 / 27;
  const pow = (g) => (c) => c.map((v) => Math.sign(v) * Math.abs(v) ** g), polar = ([l, a, b]) => [l, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360], flat = ([l, c, h]) => [l, c * Math.cos(h * Math.PI / 180), c * Math.sin(h * Math.PI / 180)];
  const oklab = { to: (c) => by(LMS_, by(OK_, c).map((v) => v ** 3)), from: (x) => by(OK, by(LMS, x).map(Math.cbrt)) };
  const lab = { to: ([l, a, b]) => { const f = (l + 16) / 116, x = f + a / 500, z = f - b / 200; return by(D65, [x ** 3 > E ? x ** 3 : (116 * x - 16) / K, l > K * E ? f ** 3 : l / K, z ** 3 > E ? z ** 3 : (116 * z - 16) / K].map((v, i) => v * WHITE[i])); },
    from: (x) => { const [p, q, r] = by(D50, x).map((v, i) => v / WHITE[i]).map((v) => v > E ? Math.cbrt(v) : (K * v + 16) / 116); return [116 * q - 16, 500 * (p - q), 200 * (q - r)]; } };
  const hue = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
  const turned = ([r, g, b]) => { const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; let h = 0; if (d) h = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, d ? (l === 0 || l === 1 ? 0 : (M - l) / Math.min(l, 1 - l)) : 0, l, M, m]; };
  const srgb = { to: (c) => by(RGB, line(c)), from: (x) => bent(by(RGB_, x)) };
  const SPACES = {
    srgb, "srgb-linear": { to: (c) => by(RGB, c), from: (x) => by(RGB_, x) }, "display-p3": { to: (c) => by(P3, line(c)), from: (x) => bent(by(P3_, x)) }, "a98-rgb": { to: (c) => by(A98, pow(563 / 256)(c)) },
    rec2020: { to: (c) => by(REC, pow(2.4)(c)) }, "prophoto-rgb": { to: (c) => by(D65, by(PRO, c.map((v) => Math.abs(v) <= 16 / 512 ? v / 16 : Math.sign(v) * Math.abs(v) ** 1.8))) },
    xyz: { to: (c) => c, from: (x) => x }, "xyz-d65": { to: (c) => c, from: (x) => x }, "xyz-d50": { to: (c) => by(D65, c), from: (x) => by(D50, x) }, lab, oklab,
    lch: { to: (c) => lab.to(flat(c)), from: (x) => polar(lab.from(x)), hue: 2 }, oklch: { to: (c) => oklab.to(flat(c)), from: (x) => polar(oklab.from(x)), hue: 2 },
    hsl: { to: ([h, s, l]) => srgb.to(hue(h, s, l)), from: (x) => turned(srgb.from(x)).slice(0, 3), hue: 0 },
    hwb: { to: ([h, w, b]) => srgb.to(whitened(h, w, b)), from: (x) => { const [h, , , M, m] = turned(srgb.from(x)); return [h, m, 1 - M]; }, hue: 0 },
  };
  const whitened = (h, w, b) => w + b >= 1 ? Array(3).fill(w / (w + b)) : hue(h, 1, .5).map((v) => v * (1 - w - b) + w);

  // ---- Reading ----
  // Splits at what parts it, but not inside brackets.
  // Between words: one also ends where its brackets close.
  const split = (text, at) => { const out = [""], blank = at.test(" "); let deep = 0, quote = "", last = ""; for (const c of text) { const free = !quote; if (quote) { if (last !== "\\" && c === quote) quote = ""; } else if (c === '"' || c === "'") quote = c; else if (c === "(") deep++; else if (c === ")") deep--; last = last === "\\" ? "" : c; if (free && !quote && !deep && at.test(c)) out.push(""); else out[out.length - 1] += c; if (free && c === ")" && !deep && blank) out.push(""); } return out.map((v) => v.trim()).filter(Boolean); };
  const angle = (t) => { const m = /^([-+\d.e]+)(deg|rad|grad|turn)?$/i.exec(t); return m ? ((m[1] * ({ rad: 180 / Math.PI, grad: .9, turn: 360 })[m[2]?.toLowerCase()] || +m[1] * (m[2] && !/deg/i.test(m[2]) ? 0 : 1)) % 360 + 360) % 360 : NaN; };
  // A part: one is what 1 stands for as a number, all what 100 % is.
  const part = (t, all, one = 1) => t === "none" ? 0 : t.endsWith("%") ? parseFloat(t) / 100 * all : /^[-+\d.]/.test(t) ? parseFloat(t) * one : NaN;
  // A sum in a colour as the number, share or angle that comes out.
  const worked = (t) => { if (!/^[a-z-]+\(/.test(t)) return t; const v = globalThis.__inside.value_of(t); return typeof v === "number" ? v + (/\d(deg|rad|grad|turn)\b/.test(t) ? "deg" : "") : v?.share && !v.share[0] ? v.share[1] * 100 + "%" : t; };
  const byte = (v) => Math.round(clamp(v, 0, 255)) / 255;
  // Gives { c: sRGB and alpha, old: kept in eight bits }.
  function read(text, current) {
    const s = text.trim().toLowerCase(); let m;
    if (s in NAMES) return read(NAMES[s]);
    if (s === "currentcolor") return { c: current ?? [0, 0, 0, 1], old: true };
    if (s[0] === "#") { if (!/^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.test(s)) return null; const h = s.length < 6 ? [...s.slice(1)].map((x) => x + x).join("") : s.slice(1); return { c: [0, 2, 4, 6].map((i) => i < h.length ? parseInt(h.slice(i, i + 2), 16) / 255 : 1), old: true }; }
    if (!(m = /^([a-z]+(?:-mix)?)\((.*)\)$/s.exec(s))) return null;
    const [, name, inside] = m; if (/^from\s/.test(inside.trim())) return null;
    if (name === "color-mix") return mixed(inside, current);
    const [front, after] = split(inside, /\//), v = split(front, /[\s,]/).map(worked), space = name === "color" ? v.shift() : name;
    if (after !== undefined) v.push(worked(after)); if (v.length < 3 || v.length > 4) return null;
    // Chrome's quick reader of colours takes seven decimals of how clear it is. (css_parser_fast_paths.cc)
    if (/^(rgb|hsl)a?$/.test(name) && !/\s$/.test(inside)) v[3] = v[3]?.replace(/^(\d*\.\d{7})\d+$/, "$1");
    const alpha = v[3] === undefined ? 1 : clamp(part(v[3], 1)); if (alpha !== alpha) return null;
    const old = (c) => ({ c: [...c.map((v) => byte(v * 255)), Math.round(alpha * 255) / 255], old: true }), real = (c) => c.some((x) => x !== x) ? null : c; let c;
    if (name === "rgb" || name === "rgba") return front.includes(",") && new Set(v.slice(0, 3).map((t) => t.endsWith("%"))).size > 1 ? null : (c = real(v.slice(0, 3).map((t) => t.endsWith("%") ? Math.fround(part(t, 255)) : part(t, 255)))) && old(c.map((x) => x / 255));
    if (name === "hsl" || name === "hsla") return (c = real([t0(v[0]), part(v[1], 1, .01), part(v[2], 1, .01)])) && old(hue(c[0], clamp(c[1]), clamp(c[2])));
    if (name === "hwb") return (c = real([t0(v[0]), part(v[1], 1, .01), part(v[2], 1, .01)])) && old(whitened(c[0], Math.max(0, c[1]), Math.max(0, c[2])));
    if (name === "lab") c = [clamp(part(v[0], 100), 0, 100), part(v[1], 125), part(v[2], 125)]; else if (name === "lch") c = [clamp(part(v[0], 100), 0, 100), Math.max(0, part(v[1], 150)), t0(v[2])];
    else if (name === "oklab") c = [clamp(part(v[0], 1)), part(v[1], .4), part(v[2], .4)]; else if (name === "oklch") c = [clamp(part(v[0], 1)), Math.max(0, part(v[1], .4)), t0(v[2])];
    else if (name === "color" && SPACES[space] && !/^(lab|lch|ok|h)/.test(space)) c = v.slice(0, 3).map((t) => part(t, 1)); else return null;
    return real(c) && { c: [...space === "srgb" ? c : srgb.from(SPACES[space].to(c)), alpha], old: false };
  }
  const t0 = (t) => t === "none" ? 0 : angle(t);
  function mixed(inside, current) {
    const [how, ...two] = split(inside, /,/), m = /^in\s+([a-z\d-]+)(?:\s+(shorter|longer|increasing|decreasing)\s+hue)?$/.exec(how); if (!m || two.length !== 2 || !SPACES[m[1]]?.from) return null;
    const parts = two.map((t) => { const p = /(?:^|\s)([-\d.]+)%(?:\s|$)/.exec(t.replace(/\(.*\)/s, (x) => "_".repeat(x.length))); return { p: p && +p[1], c: read(p ? t.slice(0, p.index) + " " + t.slice(p.index + p[0].length) : t, current) }; }); if (parts.some((x) => !x.c)) return null;
    let [p, q] = parts.map((x) => x.p); if (p === null && q === null) p = q = 50; else if (p === null) p = 100 - q; else if (q === null) q = 100 - p;
    const sum = p + q; if (!(sum > 0)) return null; const t = q / sum, s = SPACES[m[1]], [a, b] = parts.map((x) => m[1] === "srgb" ? x.c.c.slice(0, 3) : s.from(srgb.to(x.c.c.slice(0, 3)))), [f, g] = parts.map((x) => x.c.c[3]), alpha = f * (1 - t) + g * t;
    // A grey has no hue, and a clear colour no colour: the other's is taken.
    if (s.hue !== undefined) { const none = (c) => /^h/.test(m[1]) ? (m[1] === "hsl" ? c[1] < 1e-5 : c[1] + c[2] > 1 - 1e-5) : c[1] < (m[1] === "lch" ? .0015 : 4e-6); if (none(a)) a[s.hue] = b[s.hue]; else if (none(b)) b[s.hue] = a[s.hue]; }
    const c = a.map((v, i) => {
      if (i !== s.hue) return alpha ? (v * f * (1 - t) + b[i] * g * t) / alpha : 0;
      let d = b[i] - v; const way = m[2] ?? "shorter"; if (way === "shorter") d += d > 180 ? -360 : d < -180 ? 360 : 0; else if (way === "longer") d += d > 0 && d < 180 ? -360 : d <= 0 && d > -180 ? 360 : 0; else if (way === "increasing") d += d < 0 ? 360 : 0; else d -= d > 0 ? 360 : 0; return (v + d * t + 360) % 360;
    });
    return { c: [...m[1] === "srgb" ? c : srgb.from(s.to(c)), alpha * Math.min(1, sum / 100)], old: false };
  }
  // How the page reads it back: legacy colours as #rrggbb or rgba(…).
  const told = (r) => { const [a, b, c] = r.c.map((v) => Math.round(v * 255)); if (!r.old) return `color(srgb ${r.c.slice(0, 3).map((v) => +v.toFixed(6)).join(" ")}${r.c[3] < 1 ? ` / ${+r.c[3].toFixed(6)}` : ""})`; return r.c[3] === 1 ? "#" + [a, b, c].map((v) => v.toString(16).padStart(2, "0")).join("") : `rgba(${a}, ${b}, ${c}, ${+(r.c[3]).toFixed(Math.abs(Math.round(+r.c[3].toFixed(2) * 255) - r.c[3] * 255) < .5 ? 2 : 3)})`; };
  globalThis.__inside = Object.assign(globalThis.__inside ?? {}, { read_colour: read, told_colour: told, split_css: split });
})();

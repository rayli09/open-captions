// Which way each letter of a line runs: Unicode's bidirectional algorithm (UAX #9), without the marks that switch it by hand. Even levels run to the right, odd ones to the left.
(() => {
  const inside = globalThis.__inside, { missing } = inside;
  const KINDS = [["AN", /[\u0660-\u0669\u066b\u066c\u06dd\u0600-\u0605]/], ["EN", /[0-9\u06f0-\u06f9\u00b2\u00b3\u00b9\u2070-\u2079]/], ["ES", /[+\-\u2212]/], ["ET", /[#$%\u00a2-\u00a5\u00b0\u00b1\u066a\u2030\u2031\u20a0-\u20cf]/], ["CS", /[,.\/:\u00a0\u060c]/], ["NSM", /[\p{Mn}\p{Me}]/u], ["WS", /[ \t\f\u2000-\u200a\u2028\u3000]/],
    ["AL", /[\u0608\u060b\u060d\u061b-\u064a\u066d-\u066f\u0671-\u06d5\u06e5\u06e6\u06ee\u06ef\u06fa-\u070d\u070f-\u07bf\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/], ["R", /[\u0590-\u05ff\u07c0-\u085f\u200f\ufb1d-\ufb4f]/], ["L", /[\p{L}\p{N}\p{Mc}\u200e]/u]];
  const kind = (c) => { for (const [k, r] of KINDS) if (r.test(c)) return k; return "ON"; }, PAIRS = { "(": ")", "[": "]", "{": "}", "\u2329": "\u232a", "\u3008": "\u3009", "\u27e8": "\u27e9", "\uff08": "\uff09" }, CLOSING = new Set(Object.values(PAIRS));
  inside.runs_left = (text) => /[\u0590-\u08ff\u200f\ufb1d-\ufdff\ufe70-\ufeff]/.test(text);
  // The way of the first letter that has one; left: true.
  inside.first_way = (text) => { for (const c of text) { const k = kind(c); if (k === "L") return false; if (k === "R" || k === "AL") return true; } return null; };
  // The levels of a paragraph whose own way is given.
  function paragraph(text, base) {
    const n = text.length, was = new Array(n), out = new Uint8Array(n), side = base ? "R" : "L"; for (let i = 0; i < n;) { const c = String.fromCodePoint(text.codePointAt(i)), k = kind(c); for (let j = 0; j < c.length; j++) was[i++] = k; }
    const t = [...was]; let strong = side;
    for (let i = 0; i < n; i++) { if (t[i] === "NSM") t[i] = i ? t[i - 1] : side; else if (t[i] === "EN" && strong === "AL") t[i] = "AN"; if (/^(L|R|AL)$/.test(t[i])) strong = t[i]; }
    for (let i = 0; i < n; i++) if (t[i] === "AL") t[i] = "R";
    for (let i = 1; i < n - 1; i++) if ((t[i] === "ES" || t[i] === "CS") && t[i - 1] === "EN" && t[i + 1] === "EN") t[i] = "EN"; else if (t[i] === "CS" && t[i - 1] === "AN" && t[i + 1] === "AN") t[i] = "AN";
    for (let i = 0; i < n; i++) if (t[i] === "ET") { let j = i; while (j < n && t[j] === "ET") j++; const as = i && t[i - 1] === "EN" || t[j] === "EN" ? "EN" : "ON"; while (i < j) t[i++] = as; i--; }
    strong = side; for (let i = 0; i < n; i++) { if (/^(ES|CS)$/.test(t[i])) t[i] = "ON"; if (t[i] === "L" || t[i] === "R") strong = t[i]; else if (t[i] === "EN" && strong === "L") t[i] = "L"; }
    const way = (k) => k === "L" ? "L" : k === "R" || k === "EN" || k === "AN" ? "R" : null, open = [], pairs = [];
    for (let i = 0; i < n; i++) if (t[i] === "ON") { const c = text[i]; if (PAIRS[c]) open.push([PAIRS[c], i]); else if (CLOSING.has(c)) for (let k = open.length - 1; k >= 0; k--) if (open[k][0] === c) { pairs.push([open[k][1], i]); open.length = k; break; } }
    for (const [a, z] of pairs.sort((p, q) => p[0] - q[0])) {
      let same = false, other = false; for (let i = a + 1; i < z; i++) { const w = way(t[i]); if (w === side) same = true; else if (w) other = true; } let to = same ? side : null;
      if (!same && other) { let before = side; for (let i = a - 1; i >= 0; i--) { const w = way(t[i]); if (w) { before = w; break; } } to = before !== side ? before : side; } if (to) for (const i of [a, z]) { t[i] = to; for (let j = i + 1; j < n && was[j] === "NSM"; j++) t[j] = to; }
    }
    for (let i = 0; i < n; i++) if (!way(t[i])) { let j = i; while (j < n && !way(t[j])) j++; const a = i ? way(t[i - 1]) : side, z = j < n ? way(t[j]) : side, as = a === z ? a : side; while (i < j) t[i++] = as; i--; }
    const low = base ? 1 : 0; for (let i = 0; i < n; i++) out[i] = t[i] === "L" ? low + low % 2 : t[i] === "R" ? low + (1 - low % 2) : low + (low % 2 ? 1 : 2); return out;
  }
  // The levels of a text of several paragraphs. way: "ltr", "rtl", or "auto": each as its first letter.
  inside.levels = (text, way) => {
    if (/[\u202a-\u202e\u2066-\u2069]/.test(text)) missing("CSS", "marks that switch the direction of writing"); const out = new Uint8Array(text.length); for (let i = 0; i < text.length;) { let j = i; while (j < text.length && text[j] !== "\n" && text[j] !== "\u2029") j++; const t = text.slice(i, j), base = way === "auto" ? inside.first_way(t) ?? false : way === "rtl"; out.set(paragraph(t, base), i); if (j < text.length) out[j] = base ? 1 : 0; i = j + 1; } return out;
  };
  // Pieces in the order in which they stand, from the left: every stretch from a level up is turned round, the highest first.
  inside.reordered = (list, level) => { let out = [...list]; const all = out.map(level); for (let v = Math.max(...all); v > 0; v--) for (let i = 0; i < out.length; i++) if (level(out[i]) >= v) { let j = i; while (j < out.length && level(out[j]) >= v) j++; out = [...out.slice(0, i), ...out.slice(i, j).reverse(), ...out.slice(j)]; i = j; } return out; };
})();

// The last digit of a sine: V8 rounds these functions as if there were no end to their digits (llvm-libc), the system now and then to the other side. Pages that
// make their own chance out of `Math.sin(n * 127.1) * 43758.5453`, or go on from what they found the frame before, end up with other pictures by it.
// So here all is worked out in two parts, the second far below the first, and rounded only when they are put together.
(() => {
  const f = new Float64Array(1), w = new Uint32Array(f.buffer), { abs } = Math, high = (x) => { f[0] = x; return w[1] | 0; }, P = 180n, one = 1n << P;
  const split = (v, to, at) => { const near = Number(v) * 2 ** -180; to[at] = near; to[at + 1] = Number(v - BigInt(near * 2 ** 90) * (1n << 90n)) * 2 ** -180; };
  // Sine and cosine of every 128th up to a half turn: one is turned into the next. And two to every 128th.
  const table = new Float64Array(4 * 404), powers = new Float64Array(2 * 128);
  { const turn = [0n, 0n], x = one >> 7n; for (let i = 0, term = one; term; term = (term * x >> P) / BigInt(++i)) turn[i & 1] += i & 2 ? -term : term;
    for (let k = 0, s = 0n, c = one; k < 404; k++) { split(s, table, 4 * k); split(c, table, 4 * k + 2); [s, c] = [s * turn[0] + c * turn[1] >> P, c * turn[0] - s * turn[1] >> P]; }
    let step = one * 2n; for (let i = 0; i < 7; i++) { const n = step << P; let y = one * 2n; for (;;) { const z = y + n / y >> 1n; if (z >= y) break; y = z; } step = y; } for (let k = 0, v = one; k < 128; k++) { split(v, powers, 2 * k); v = v * step >> P; } }

  let low = 0; const part = 134217729;
  const times = (a, b) => { const p = a * b, u = a * part, v = b * part, a1 = u - (u - a), b1 = v - (v - b), a2 = a - a1, b2 = b - b1; low = a1 * b1 - p + a1 * b2 + a2 * b1 + a2 * b2; return p; };
  const plus = (a, b) => { const s = a + b, t = s - a; low = a - (s - t) + (b - t); return s; };
  // Sine into sh + sl, cosine into ch + cl. more: what a lacks.
  let sh = 0, sl = 0, ch = 0, cl = 0; const both = (a, more) => {
    const less = a < 0; if (less) { a = -a; more = -more; } const at = a * 128 + .5 | 0, k = 4 * at, r = a - at / 128, rr = r * r, s = r * rr * (-.16666666666666666 + rr * (.008333333333333333 + rr * (-1.984126984126984e-4 + rr * 2.7557319223985893e-6))) + more, c = rr * (-.5 + rr * (.041666666666666664 + rr * (-.001388888888888889 + rr * 2.48015873015873e-5))) - r * more;
    const S = table[k], C = table[k + 2]; let p = times(C, r), l = low; sh = plus(S, p); sl = low + (l + S * c + C * s + table[k + 1] + table[k + 3] * r); p = times(S, r); l = low; ch = plus(C, -p); cl = low + (C * c - S * s - l + table[k + 3] - table[k + 1] * r);
    p = sh + sl; sl += sh - p; sh = less ? -p : p; if (less) sl = -sl; p = ch + cl; cl += ch - p; ch = p;
  };
  // Which quarter an angle lies in, and what is left of it (s_sin.c).
  let left = 0, ra = 0, rb = 0; const reduce = (x) => { f[0] = x * .6366197723675814 + 6755399441055744; left = w[0]; const n = f[0] - 6755399441055744, y = x - n * 1.5707963407039642 - n * -1.3909067564377153e-8; let t1 = n * -4.9789962314799099e-17; const t2 = y - t1; let more = y - t2 - t1; t1 = n * -1.9034889620193266e-25; ra = t2 - t1; rb = more + (t2 - ra - t1); };
  const its = Object.fromEntries(["sin", "cos", "tan", "atan", "atan2", "asin", "acos", "cbrt", "exp", "log"].map((k) => [k, Math[k]])), fine = (x) => abs(x) < 1e150 && abs(x) > 1e-150, near = (x) => abs(x) < 1e8;
  const sin = (x) => { x = +x; if (!near(x)) return its.sin(x); if (abs(x) < 3.14) { if (abs(x) < 1e-8) return x; both(x, 0); return sh; } reduce(x); both(ra, rb); const v = left & 1 ? ch : sh; return left & 2 ? -v : v; };
  const cos = (x) => { x = +x; if (!near(x)) return its.cos(x); if (abs(x) < 3.14) { both(x, 0); return ch; } reduce(x); both(ra, rb); const v = left & 1 ? sh : ch; return left + 1 & 2 ? -v : v; };
  const tan = (x) => { x = +x; if (!near(x)) return its.tan(x); if (abs(x) < 1e-8) return x; let n = 0; if (abs(x) <= .7853981633974483) both(x, 0); else { reduce(x); n = left; both(ra, rb); } if (n & 1) { const s = sh, l = sl; sh = -ch; sl = -cl; ch = s; cl = l; } const t = sh / ch, p = times(t, ch); return t + (sh - p + (sl - low - t * cl)) / ch; };
  // The way back: the system's result is at most one step off, and what it lacks shows in its own sine and cosine.
  const atan2 = (y, x) => { y = +y; x = +x; const a = its.atan2(y, x); if (!fine(x) || !fine(y) || !fine(y / x)) return a; both(a, 0); const p = times(y, ch), l = low, q = times(x, sh); return a + (p - q + (l - low + y * cl - x * sl)) / (x * ch + y * sh); };
  const atan = (x) => atan2(x, 1);
  const asin = (x) => { x = +x; const a = its.asin(x); if (!(abs(x) < 1) || !fine(x)) return a; both(a, 0); const e = (x - sh - sl) / ch; return a + (e + e * e * sh / ch / 2); };
  const acos = (x) => { x = +x; const a = its.acos(x); if (!(abs(x) < 1)) return a; both(a, 0); const e = (ch - x + cl) / sh; return a + (e - e * e * ch / sh / 2); };
  const cbrt = (x) => { x = +x; const y = its.cbrt(x); if (!fine(x)) return y; const p = times(y, y), l = low, q = times(p, y); return y + (x - q - (low + l * y)) / (3 * p); };
  // e to the x into eh + el, times two to the `twice`.
  let eh = 0, el = 0, twice = 0; const grow = (x) => {
    const n = Math.floor(x * 184.6649652337873 + .5), at = n & 127, a = x - n * 0.00541521234663378, r = a - n * 1.4907929131586486e-12, more = a - r - n * 1.4907929131586486e-12 - n * 3.339980929490351e-22, T = powers[2 * at], q = r * r * (.5 + r * (.16666666666666666 + r * (.041666666666666664 + r * (.008333333333333333 + r * .001388888888888889)))) + more, p = times(T, r), l = low;
    eh = plus(T, p); el = low + (l + T * q + powers[2 * at + 1] + powers[2 * at + 1] * r); twice = n - at >> 7;
  };
  const exp = (x) => { x = +x; if (!(abs(x) < 700)) return its.exp(x); grow(x); const v = eh + el; w[0] = 0; w[1] = 1023 + twice << 20; return v * f[0]; };
  const log = (x) => { x = +x; const y = its.log(x); if (!(x > 1e-300 && x < 1e300) || abs(y) < 1e-5) return y; grow(-y); w[0] = 0; w[1] = 1023 + twice << 20; const z = x * f[0], p = times(z, eh); return y + (p - 1 + (low + z * el)); };

  // A whole power: JavaScriptCore multiplies and rounds each time, V8 asks the system, which rounds once. So twice the digits here, and the system only where they stand almost in the middle.
  const power = (x, n) => {
    if (typeof x !== "number" || !(n > 2 && n <= 1000) || n % 1) return x ** n; const plain = x ** n; if (!(abs(plain) < 1e290 && abs(plain) > 1e-250 && abs(x) < 1e140)) return plain;
    let rh = 1, rl = 0, bh = x, bl = 0; for (let left = n; ;) { if (left & 1) { const p = times(rh, bh), e = low + (rh * bl + rl * bh); rh = p + e; rl = p - rh + e; } left >>= 1; if (!left) break; const p = times(bh, bh), e = low + 2 * bh * bl; bh = p + e; bl = p - bh + e; }
    w[1] = high(rh) & 0x7ff00000; w[0] = 0; return abs(rl / f[0]) > 1.06e-16 ? native.power(x, n) : rh;
  };
  for (const [name, f] of Object.entries({ sin, cos, tan, atan, atan2, asin, acos, cbrt, exp, log, pow: (x, y) => power(+x, +y) })) Object.defineProperty(Math, name, { value: f, writable: true, configurable: true });

  // `a ** n` in a page's script, where nothing but its text can be changed: it becomes `__power(a, n)`, unless n is written there and is not a whole number above 2.
  const word = /\s+|\/\/[^\n]*|\/\*[^]*?\*\/|[\p{ID_Start}$_#][\p{ID_Continue}$\u200c\u200d]*|(?:0[xXbBoO][\da-fA-F_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d+)?)n?|"(?:[^"\\]|\\[^])*"|'(?:[^'\\]|\\[^])*'|\*\*=?|=>|\?\.(?!\d)|\+\+|--|[^]/uy, pattern = /\/(?:[^\\/[\n]|\\.|\[(?:[^\\\]\n]|\\.)*\])+\/[a-z]*/y;
  const words = (text, at, list, inside) => {
    let deep = 0, last = ""; while (at < text.length) {
      const c = text[at]; let next;
      if (c === "`") { next = template(text, at); } else if (c === "/" && !/[/*]/.test(text[at + 1]) && !(/^[\w$)\]}#"'`]/.test(last) && !/^(?:return|typeof|case|in|of|do|else|void|delete|throw|new|instanceof|await|yield)$/.test(last))) { pattern.lastIndex = at; const m = pattern.exec(text); next = at + (m ? m[0].length : 1); } else { word.lastIndex = at; next = at + word.exec(text)[0].length; }
      const w = text.slice(at, next); if (inside && w === "}" && !deep) return at; if (w === "{") deep++; if (w === "}") deep--; list?.push(w); if (!/^\s|^\/[/*]/.test(w)) last = w; at = next;
    } return at;
  };
  const template = (text, at) => { for (at++; at < text.length; at++) { if (text[at] === "\\") at++; else if (text[at] === "`") return at + 1; else if (text[at] === "$" && text[at + 1] === "{") at = words(text, at + 2, null, true); } return at; };
  const blank = (w) => /^(?:\s|\/[/*])/.test(w), open = { ")": "(", "]": "[", "}": "{" };
  const change = (text) => {
    const l = []; words(text, 0, l); for (let i = 0; i < l.length; i++) if (l[i][0] === "`" && l[i].includes("**")) l[i] = in_template(l[i]);
    for (let i = l.length; --i >= 0;) { if (l[i] !== "**") continue;
      let b = i + 1; while (blank(l[b])) b++; let e = b; if (/^[-+!~]$/.test(l[e]) || /^(?:typeof|void|await)$/.test(l[e])) { e++; while (blank(l[e])) e++; } e = after(l, e);
      const said = l.slice(b, e).join(""); if (/^-?[\d.]+$/.test(said) && !(+said > 2 && +said % 1 === 0)) continue;
      let a = i - 1; while (blank(l[a])) a--; const end = a + 1; for (;;) { if (open[l[a]]) { let deep = 1; const o = open[l[a]], c = l[a]; while (deep) { a--; if (l[a] === c) deep++; if (l[a] === o) deep--; } } let p = a - 1; while (p >= 0 && blank(l[p])) p--; if (p < 0) break; if (l[p] === "." || l[p] === "?.") { a = p - 1; while (blank(l[a])) a--; } else if (/^[([`]/.test(l[a]) && /^(?:[\p{ID_Start}$_#]|[)\]`"'])/u.test(l[p]) && !/^(?:return|typeof|case|in|of|do|else|void|delete|throw|new|instanceof|await|yield|if|while|for)$/.test(l[p])) a = p; else break; }
      l.splice(a, e - a, `__power(${change(l.slice(a, end).join(""))}, ${said})`); i = a; }
    return l.join("");
  };
  // Where the operand that starts here ends.
  const after = (l, at) => { let i = at, first = true; for (;;) { while (i < l.length && blank(l[i])) i++; const w = l[i]; if (w === "(" || w === "[") { let deep = 0; do { if (/^[([{]$/.test(l[i])) deep++; if (/^[)\]}]$/.test(l[i])) deep--; i++; } while (deep); } else if (w === "." || w === "?.") { i++; first = true; continue; } else if (first || w?.[0] === "`") i++; else break; first = false; let n = i; while (n < l.length && blank(l[n])) n++; if (!/^(?:[([.`]|\?\.)/.test(l[n] ?? "")) return i; i = n; } return i; };
  const in_template = (t) => { let out = "", from = 0; for (let at = 1; at < t.length; at++) { if (t[at] === "\\") at++; else if (t[at] === "$" && t[at + 1] === "{") { const end = words(t, at + 2, null, true); out += t.slice(from, at + 2) + change(t.slice(at + 2, end)); from = at = end; } } return out + t.slice(from); };
  globalThis.__power = power; globalThis.__powers = (text) => (text.includes("**") ? change(text) : text);
})();

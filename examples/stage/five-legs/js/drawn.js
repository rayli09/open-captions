// ---------------------------------------------------------------- the pen and the ruler

const sheet = document.getElementById("sheet").getContext("2d"); let g = sheet;
const PAPER = "#fbf9f4", INK = "#17161c", RULE = "#2446d6", RED = "#e8402a";

const speck = (() => { const c = Object.assign(document.createElement("canvas"), { width: 512, height: 512 }), p = c.getContext("2d"), d = p.createImageData(512, 512), r = chance(3); for (let i = 0; i < d.data.length; i += 4) { const v = r(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v > .5 ? 255 : 40; d.data[i + 3] = Math.abs(v - .5) * 22; } p.putImageData(d, 0, 0); return c; })();
function paper(rules = 0, shift = 0) {
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H); const l = g.createRadialGradient(700, 300, 100, 960, 540, 1300); l.addColorStop(0, "rgba(255,255,255,.7)"); l.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = l; g.fillRect(0, 0, W, H);
  if (rules > 0) { g.strokeStyle = RULE; g.lineWidth = 1; for (let i = 0; i < 49; i++) { const p = clamp(rules * 1.8 - i / 60); if (p <= 0) continue; g.globalAlpha = i % 4 ? .07 : .17; g.beginPath(); g.moveTo(i * 40 + 10.5, 0); g.lineTo(i * 40 + 10.5, H * p); g.stroke(); if (i < 28) { g.beginPath(); g.moveTo(0, i * 40 + .5); g.lineTo(W * p, i * 40 + .5); g.stroke(); } } g.globalAlpha = 1; }
  g.fillStyle = g.createPattern(speck, "repeat"); g.fillRect(0, 0, W, H);
}

// A hand: the line goes where it should, but not quite, and a bit too far.
function shaky(points, seed, much) {
  const r = chance(seed), w = [r() * 6, r() * 6, r() * 6, r() * 6], n = points.length; return points.map(([x, y], i) => { const p = i / Math.max(1, n - 1) * 5; return [x + much * (Math.sin(p * 1.3 + w[0]) * 5 + Math.sin(p * 3.7 + w[1]) * 2.2), y + much * (Math.sin(p * 1.1 + w[2]) * 5 + Math.sin(p * 4.1 + w[3]) * 2)]; });
}
const along = (a, b, n = 16) => Array.from({ length: n + 1 }, (_, i) => between(a, b, i / n));
function felt(points, p, wide = 15, ink = INK) {
  if (p <= 0) return; const n = (points.length - 1) * clamp(p), k = Math.floor(n); g.strokeStyle = ink; g.lineCap = g.lineJoin = "round"; g.lineWidth = wide; g.beginPath(); g.moveTo(...points[0]);
  for (let i = 1; i <= k; i++) { const a = points[i], b = points[i + 1] ?? a; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } if (k < points.length - 1) g.lineTo(...between(points[k], points[k + 1], n - k)); g.stroke(); return between(points[k], points[Math.min(k + 1, points.length - 1)], n - k);
}
// What two circles look like with a string round them.
function string(a, ra, b, rb) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < Math.abs(ra - rb) + .5) { const [c, r] = ra > rb ? [a, ra] : [b, rb]; return Array.from({ length: 33 }, (_, i) => [c[0] + r * Math.cos(i / 32 * TAU), c[1] + r * Math.sin(i / 32 * TAU)]); }
  const w = Math.atan2(b[1] - a[1], b[0] - a[0]), q = Math.acos(clamp((ra - rb) / d, -1, 1)), o = []; for (let i = 0; i <= 14; i++) { const v = w + q + (TAU - 2 * q) * i / 14; o.push([a[0] + ra * Math.cos(v), a[1] + ra * Math.sin(v)]); } for (let i = 0; i <= 14; i++) { const v = w - q + 2 * q * i / 14; o.push([b[0] + rb * Math.cos(v), b[1] + rb * Math.sin(v)]); } o.push(o[0]); return o;
}
function hull(points) { const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; const o = half(p).concat(half(p.reverse())); o.push(o[0]); return o; }
function rim(cam, at, axis, r, N = 32) { const d = Math.hypot(...axis), n = axis.map((v) => v / d), s = Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0], x = [n[1] * s[2] - n[2] * s[1], n[2] * s[0] - n[0] * s[2], n[0] * s[1] - n[1] * s[0]], l = Math.hypot(...x), a = x.map((v) => v / l), b = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]]; return Array.from({ length: N + 1 }, (_, i) => cam.see(add(add(at, a, r * Math.cos(i / N * TAU)), b, r * Math.sin(i / N * TAU))).slice(0, 2)); }
const smooth = (loop, n = 44) => { const long = [0]; for (let i = 1; i < loop.length; i++) long.push(long[i - 1] + Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1])); return Array.from({ length: n + 1 }, (_, k) => { const s = long[long.length - 1] * k / n; let i = 1; while (i < long.length - 1 && long[i] < s) i++; return between(loop[i - 1], loop[i], (s - long[i - 1]) / (long[i] - long[i - 1] || 1)); }); };
const path = (points) => { g.beginPath(); points.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); };
const corners = (p) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [p.a[0] + (i & 1 ? 1 : -1) * p.b[0], p.a[1] + (i & 2 ? 1 : -1) * p.b[1], p.a[2] + (i & 4 ? 1 : -1) * p.b[2]]);

// The line one would draw for a part.
function stroke(p, cam) {
  if (p.pen === "none") return null; if (p.pen === "top") { const c = corners(p).map((q) => cam.see(q).slice(0, 2)); return smooth([c[2], c[3], c[7], c[6], c[2]]); }
  const a = cam.see(p.a), b = cam.see(p.b); if (p.pen === "dot") return Array.from({ length: 9 }, (_, i) => [a[0] + 5 * Math.cos(i), a[1] + 5 * Math.sin(i)]);
  if (p.pen === "loop") return smooth(p.kind === CONE || p.kind === HOOD ? hull([...rim(cam, p.a, add(p.b, p.a, -1), p.r), ...rim(cam, p.b, add(p.b, p.a, -1), p.s)]) : string(a, p.r * a[2], b, p.s * b[2]));
  return along(a.slice(0, 2), b.slice(0, 2));
}
// The drawing, p from 0 to 1; at m the ruler has it: lines go straight, and get as thick as the thing will be.
function drawing(parts, cam, p, m, seed) {
  const list = parts.map((part, i) => ({ part, i, line: stroke(part, cam), z: (cam.see(part.a)[3] + cam.see(part.b)[3]) / 2 })), pens = list.filter((l) => l.line), n = pens.length; let tip = null;
  if (m > 0) {
    for (const l of list) if (l.part.kind === SLAB) l.z = cam.see(l.part.a)[3];
    for (const { part, line } of [...list].sort((a, b) => b.z - a.z)) {
      const a = cam.see(part.a), b = cam.see(part.b), grow = out(m); g.lineJoin = "round"; g.fillStyle = PAPER; g.strokeStyle = RULE; g.lineWidth = 2.6; g.globalAlpha = clamp(m * 2);
      if (part.kind === SLAB) { const c = corners(part), s = c.map((q) => cam.see(q)); for (const [f, axis, way] of [[[0, 1, 3, 2], 2, -1], [[4, 5, 7, 6], 2, 1], [[0, 2, 6, 4], 0, -1], [[1, 3, 7, 5], 0, 1], [[0, 1, 5, 4], 1, -1], [[2, 3, 7, 6], 1, 1]]) if ((cam.eye[axis] - c[f[0]][axis]) * way > 0) { path([...f, f[0]].map((i) => s[i])); g.fill(); g.stroke(); } }
      else if (part.kind === CONE || part.kind === HOOD) { const ax = add(part.b, part.a, -1), A = rim(cam, part.a, ax, part.r * grow), B = rim(cam, part.b, ax, part.s * grow); path(hull([...A, ...B])); g.fill(); g.stroke(); path(B); g.lineWidth = 1.6; g.stroke(); }
      else { path(string(a, Math.max(1, part.r * a[2] * grow), b, Math.max(1, part.s * b[2] * grow))); g.fill(); g.stroke(); if (line && part.pen === "line") { g.setLineDash([22, 7, 5, 7]); g.lineWidth = 1.4; g.globalAlpha = .75 * m; path([a, b]); g.stroke(); g.setLineDash([]); } }
      g.globalAlpha = 1;
    }
  }
  if (m < 1) { g.globalAlpha = 1 - soft(m * 1.5); pens.forEach(({ line, i }, k) => { const from = k / n * .97, q = clamp((p - from) / (1 / n * .86)); const at = felt(shaky(line, seed + i, 1 - m), q, mix(16, 4, soft(m))); if (q > 0 && q < 1) tip = at; }); g.globalAlpha = 1; }
  return tip;
}

const words = (say, x, y, size, { weight = 700, ink = INK, font = "Say", tight = -.035, align = "left" } = {}) => { g.font = `${weight} ${size}px ${font}`; g.letterSpacing = `${size * tight}px`; g.fillStyle = ink; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillText(say, x, y); };
const wide = (say, size, weight = 700, font = "Say", tight = -.035) => { g.font = `${weight} ${size}px ${font}`; g.letterSpacing = `${size * tight}px`; return g.measureText(say).width; };
// A number on the plan, written as one would letter it.
function note(n, cam, p) {
  if (p <= 0) return; const q = out(p), chars = Math.ceil(n.say.length * clamp(p * 1.6 - .5)), size = 34; g.strokeStyle = RED; g.fillStyle = RED; g.lineWidth = 2.4; g.lineCap = "round";
  if (n.q) { const o = n.off, a = cam.see(n.p), b = cam.see(n.q), A = [a[0] + o[0], a[1] + o[1]], B = [b[0] + o[0], b[1] + o[1]], M = between(A, B, .5), l = (s, e, w = 2.4) => { g.lineWidth = w; g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(e[0], e[1]); g.stroke(); }; l(between(a, A, .2), between(a, A, .2 + .86 * q), 1.3); l(between(b, B, .2), between(b, B, .2 + .86 * q), 1.3); l(between(M, A, q), between(M, B, q)); const w = Math.atan2(B[1] - A[1], B[0] - A[0]) + .8; for (const e of [between(M, A, q), between(M, B, q)]) l([e[0] - 11 * Math.cos(w), e[1] - 11 * Math.sin(w)], [e[0] + 11 * Math.cos(w), e[1] + 11 * Math.sin(w)], 3);
    const up = Math.abs(o[0]) > Math.abs(o[1]); words(n.say.slice(0, chars), up ? M[0] + Math.sign(o[0]) * 20 : M[0], up ? M[1] + 12 : M[1] + (o[1] > 0 ? 50 : -20), size, { weight: 500, font: "Note", tight: -.04, ink: RED, align: up ? (o[0] < 0 ? "right" : "left") : "center" }); }
  else { const a = cam.see(n.p), e = [a[0] + n.to[0] * q, a[1] + n.to[1] * q], way = Math.sign(n.to[0]); g.beginPath(); g.arc(a[0], a[1], 6 * q, 0, TAU); g.fill(); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(e[0], e[1]); g.lineTo(e[0] + way * 34 * q, e[1]); g.stroke(); words(n.say.slice(0, chars), e[0] + way * 46, e[1] + 12, size, { weight: 500, font: "Note", tight: -.04, ink: RED, align: way < 0 ? "right" : "left" }); }
}

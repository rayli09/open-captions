// ---- The page of the book, as it stands and as it stands in the morning. Marks are taken out of it one for one. ----
const PAGE = ["\u201cMore soup?\u201d", "asked Ada; she held the spoon.", "\u201cThank you, Ada\u2026", "no more soup!\u201d"];
const MORNING = ["\u201cMore soup?\u201d", "asked Ada; she held the spoon.", "\u201cThank you Ada\u2026", "no, more soup!\u201d"];
// ---- The plates: which mark, its names, its note, the numbered parts ([x, y] on the picture, then the name of the part). ----
const PLATES = [
  { mark: ",", name: "The Comma", latin: "Virgula vulgaris", note: "Settles wherever a reader breathes.", parts: [[1186, 430, 1010, 226, "head, goes first"], [1236, 650, 1300, 900, "tail"], [1588, 400, 1540, 94, "scales, all of them commas"]] },
  { mark: "?", name: "The Question Mark", latin: "Quaestio erecta", note: "Flies upward at the end?", parts: [[700, 380, 1010, 160, "hook"], [600, 780, 640, 1016, "the point, kept apart"]] },
  { mark: ";", name: "The Semicolon", latin: "Semivirgula timida", note: "Shy; seldom seen since school.", parts: [[1330, 300, 1060, 190, "one thought"], [1330, 700, 1120, 910, "another"]] },
  { mark: "!", name: "The Exclamation Mark", latin: "Clamator solitarius", note: "Harmless, except in swarms!", parts: [] },
  { mark: "\u201c", name: "Quotation Marks", latin: "Gemini repetentes", note: "\u201cAlways in pairs. Repeat what others have said.\u201d", parts: [] },
  { mark: "\u2026", name: "The Ellipsis", latin: "Tres tacentes", note: "Nobody knows where they\u2026", parts: [] },
  { mark: ".", name: "The Full Stop", latin: "Punctum", note: "Does not fly.", parts: [] },
];
// ---- Times, in bars of a second and a half. ----
const AT = { stir: 1.5, leave: 3, bare: 7.5, plates: [9, 13.5, 18, 22.5, 25.5, 30, 34.5], whole: 37.5, morning: 43.5, land: 45, last: 48, end: 54 };

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, part = (t, a, b, ease = soft) => ease((t - a) / (b - a)), step = (a, b, x) => soft((x - a) / (b - a)), out = (x) => 1 - (1 - clamp(x)) ** 3;
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const tint = (a, b, k) => a.map((v, i) => v + (b[i] - v) * clamp(k)), css = (c, a = 1) => `rgba(${c.map((v) => clamp(v, 0, 255) | 0).join()},${a})`;

// ---- The pictures: two wings of each kind, one long from the root, out along x, forward is up; fur, a feeler, the paper, sun through leaves. ----
const load = (name) => { const p = new Image(); p.src = `assets/pictures/${name}`; return p; };
const FUR = load("fur.jpg"), FEELER = load("feeler.webp"), PAPER = load("page.webp"), SUN = load("morning.jpg");
// ---- The kinds: their wings, how long these are in ems, where they are joined, how much smaller the hind ones are; the colour of the fur, dark and light; head and feelers. ----
const KINDS = {
  ",": { wings: "comma", long: .66, root: [0, .02], hind: .92, fur: [[96, 48, 20], [226, 150, 72]], head: [0, -.16], feelers: [.34, .9] },
  "?": { wings: "question", long: .74, root: [.02, -.12], hind: .9, fur: [[150, 138, 100], [236, 232, 206]], head: [-.03, -.36], feelers: [.25, 1.25] },
  ";": { wings: "semicolon", long: .56, root: [0, -.02], hind: .9, fur: [[78, 74, 90], [186, 178, 196]], head: [0, -.3], feelers: [.26, .7] },
  "!": { wings: "exclaim", long: .8, root: [0, -.12], hind: .7, fur: [[70, 14, 12], [232, 66, 40]], head: [0, -.36], feelers: [.2, .55] },
  "\u201d": { wings: "quote", long: .62, root: [0, .05], hind: .94, fur: [[140, 98, 42], [246, 226, 184]], heads: [[-.125, -.075], [.115, -.075]], feelers: [.2, .75] },
  ".": { wings: "dot", long: .3, root: [0, 0], hind: .86, fur: [[78, 98, 118], [206, 224, 236]], head: [0, -.05], feelers: [.13, .8] },
};
for (const k of Object.values(KINDS)) k.wings = [0, 1].map((h) => load(`${k.wings}-${h}.webp`));
const ready = Promise.all([FUR, FEELER, PAPER, SUN, ...Object.values(KINDS).flatMap((k) => k.wings)].map((p) => p.decode()));

// ---- A wing is its picture. The comma is seen so near that one sees its scales: a second wing, laid over the first as the camera comes near,
// ---- with rows from the edge to the root, each scale in the colour the picture has there, and every scale is a comma. ----
const SPAN = 1.32, LEFT = .1, TOP = [.7, .22];
const scaled = (sign, h) => {
  const photo = KINDS[sign].wings[h];
  const N = 2400, c = canvas(N, N), g = c.getContext("2d"), k = N / SPAN, rnd = dice(44 + h), few = canvas(600, 600), f = few.getContext("2d", { willReadFrequently: true }); g.drawImage(photo, 0, 0, N, N); f.drawImage(photo, 0, 0, 600, 600); const bits = f.getImageData(0, 0, 600, 600).data;
  g.setTransform(k, 0, 0, k, LEFT * k, TOP[h] * k); g.font = "700 100px Baskerville"; const m = g.measureText(sign), up = m.actualBoundingBoxAscent, low = m.actualBoundingBoxDescent, tall = .0175, size = tall / (up + low), broad = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, wide = broad * size, mid = [(m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, (low - up) / 2];
  for (let r = 1.02, row = 0; r > .16; r -= tall * .56, row++) for (let a = -.9 + (row % 2) * wide * .5 / r; a < 1.5; a += wide * 1.02 / r) {
    const x = Math.cos(a) * r, y = Math.sin(a) * r, i = (Math.round((y + TOP[h]) / SPAN * 600) * 600 + Math.round((x + LEFT) / SPAN * 600)) * 4; if (!(bits[i + 3] > 250)) continue;
    const col = [bits[i], bits[i + 1], bits[i + 2]], lit = .86 + rnd() * .44, seen = step(.16, .4, r) * (rnd() < .03 ? 0 : 1);
    g.save(); g.translate(x, y); g.rotate(a - Math.PI / 2 + (rnd() - .5) * .24); g.scale(size, size); g.translate(-mid[0], -mid[1]);
    g.fillStyle = css(col.map((v) => v * .16), .55 * seen); g.fillText(sign, 3, 8); g.fillStyle = css(col.map((v) => v * lit + 6), .82 * seen); g.fillText(sign, 0, 0); g.restore(); }
  return c;
};

// ---- A body: the printed mark, and the same mark round and furry, with feelers. One em is 900 across. ----
const NB = 1080, EM = 900, TUFTS = [];     // tufts are cut out of the picture of fur, pointed below
const cutter = () => { const rnd = dice(31); for (const near of [.6, 1]) TUFTS.push(Array.from({ length: 48 }, () => { const c = canvas(90, 190), g = c.getContext("2d"), u = 90 * near, v = 190 * near, x = rnd() * (FUR.naturalWidth - u), y = rnd() * (FUR.naturalHeight - v); g.filter = "blur(4px)"; for (let j = 0; j < 9; j++) { g.beginPath(); const m = 24 + 42 * rnd(), n = 115 + 60 * rnd(); g.moveTo(m, 12); g.bezierCurveTo(m - 20, 40, m - 13, n * .7, m + 10 * rnd() - 5, n); g.bezierCurveTo(m + 13, n * .7, m + 20, 40, m, 12); g.fill(); } g.globalCompositeOperation = "source-in"; g.filter = `brightness(${(.88 + .26 * rnd()).toFixed(2)}) contrast(1.7)`; g.drawImage(FUR, x, y, u, v, 0, 0, 90, 190); return c; })); };
const body = (sign) => {
  const kind = KINDS[sign], rnd = dice(sign.charCodeAt(0)), plain = canvas(NB, NB), p = plain.getContext("2d", { willReadFrequently: true }); p.font = `700 ${EM}px Baskerville`;
  const m = p.measureText(sign), cx = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, cy = (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2; p.fillStyle = "#fff"; p.fillText(sign, NB / 2 - cx, NB / 2 - cy);
  const bits = p.getImageData(0, 0, NB, NB).data, far = new Float32Array(NB * NB); for (let i = 0; i < far.length; i++) far[i] = bits[i * 4 + 3] > 127 ? 1e4 : 0;
  for (let y = 1; y < NB; y++) for (let x = 1; x < NB - 1; x++) { const i = y * NB + x; far[i] = Math.min(far[i], far[i - 1] + 1, far[i - NB] + 1, far[i - NB - 1] + 1.414, far[i - NB + 1] + 1.414); } for (let y = NB - 2; y >= 0; y--) for (let x = NB - 2; x > 0; x--) { const i = y * NB + x; far[i] = Math.min(far[i], far[i + 1] + 1, far[i + NB] + 1, far[i + NB + 1] + 1.414, far[i + NB - 1] + 1.414); }
  // Round it off, so that the fur has no seam along the middle.
  for (let turn = 0; turn < 2; turn++) for (const [one, lines] of [[1, NB], [NB, 1]]) for (let k = 0; k < NB; k++) { let sum = 0; const w = 9, start = k * lines, from = Float32Array.from({ length: NB }, (_, j) => far[start + j * one]); for (let j = 0; j < w; j++) sum += from[j]; for (let j = 0; j < NB; j++) { if (j + w < NB) sum += from[j + w]; if (j - w - 1 >= 0) sum -= from[j - w - 1]; if (from[j]) far[start + j * one] = sum / (2 * w + 1); } }
  const inside = []; for (let i = 0; i < far.length; i += 7) if (far[i] > 1) inside.push(i); inside.sort(() => rnd() - .5);
  const fine = sign === "," ? 2 : 1, tuft = (to, x, y, a, l, w) => { to.save(); to.translate(x, y); to.rotate(a - Math.PI / 2); to.drawImage(TUFTS[fine - 1][rnd() * 48 | 0], -w / 2, -l * .14, w, l); to.restore(); };
  const c = canvas(NB * fine, NB * fine), g = c.getContext("2d"), coat = () => { const x = canvas(NB * fine, NB * fine).getContext("2d", { willReadFrequently: true }); x.scale(fine, fine); return x; }; g.scale(fine, fine);
  // The tufts are laid down grey; then light and colour go over them, asked for with the place and the grey of the hair.
  const dye = (x, colour) => { const d = x.getImageData(0, 0, NB * fine, NB * fine), b = d.data; for (let j = 0, i = 0; j < NB * fine; j++) for (let k = 0; k < NB * fine; k++, i += 4) if (b[i + 3]) { const [u, v, w] = colour(k / fine, j / fine, b[i] / 178); b[i] = u; b[i + 1] = v; b[i + 2] = w; } x.putImageData(d, 0, 0); g.drawImage(x.canvas, 0, 0, NB, NB); };
  // The chest that carries the wings, dim, under the mark.
  { const x = NB / 2 + kind.root[0] * EM, y = NB / 2 + (kind.root[1] + .03) * EM, w = kind.long * 74, under = coat(); for (let i = 0; i < 260; i++) { const a = rnd() * TAU, d = Math.sqrt(1 - i / 260), X = x + Math.cos(a) * d * w, Y = y + Math.sin(a) * d * w * 1.7; tuft(under, X, Y, Math.atan2(Y - y + w, X - x), w * (.7 + .5 * rnd()), w * .42); } dye(under, (X, Y, v) => tint([0, 0, 0], tint(kind.fur[0], kind.fur[1], .25), .1 + .75 * v ** 2)); }
  // Feelers first, under the head: one picture, dyed, and mirrored for the other side.
  const heads = (kind.heads ?? [kind.head]).map(([x, y]) => [NB / 2 + x * EM, NB / 2 + y * EM]), [long, spread] = kind.feelers;
  { const f = canvas(FEELER.naturalWidth, FEELER.naturalHeight), d = f.getContext("2d"); d.drawImage(FEELER, 0, 0); d.globalCompositeOperation = "multiply"; d.fillStyle = css(tint(kind.fur[0], kind.fur[1], .85)); d.fillRect(0, 0, f.width, f.height); d.globalCompositeOperation = "destination-in"; d.drawImage(FEELER, 0, 0);
    const l = long * EM * 1.04, w = l * f.width / f.height * (sign === "!" ? .42 : sign === "?" ? 1.15 : .95); for (const [hx, hy] of heads) for (const side of [-1, 1]) { g.save(); g.translate(hx + side * .02 * EM, hy); g.scale(-side, 1); g.rotate(-(.16 + spread * .30)); g.drawImage(f, -w * .36, -l, w, l); g.restore(); } }
  const at = (x, y) => far[clamp(y | 0, 0, NB - 1) * NB + clamp(x | 0, 0, NB - 1)];
  // Light on a round thing: the mark, blurred, is its height, also a little outside of it, so that the hair at the rim is lit as the rest is.
  const hill = canvas(NB, NB).getContext("2d", { willReadFrequently: true }); for (const [r, a] of [[34, 1], [16, .5]]) { hill.filter = `blur(${r}px)`; hill.globalAlpha = a; hill.drawImage(plain, 0, 0); } const bump = hill.getImageData(0, 0, NB, NB).data, up = (x, y) => bump[(clamp(y | 0, 0, NB - 1) * NB + clamp(x | 0, 0, NB - 1)) * 4 + 3];
  const shade = (x, y) => clamp(.60 + ((up(x + 7, y) - up(x - 7, y)) * .55 + (up(x, y + 7) - up(x, y - 7)) * .8) / 78 + (up(x, y) - 170) / 850, .10, 1.12);
  // The mark itself: hair laid along the slope, from the rim to the middle, shorter where the mark is thin.
  const top = coat(); top.drawImage(plain, 0, 0); top.globalCompositeOperation = "source-in"; top.fillStyle = "#707070"; top.fillRect(0, 0, NB, NB); top.globalCompositeOperation = "source-over";
  inside.slice(0, 5200).map((i) => [far[i] + 26 * rnd(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i).forEach((i) => { const x = i % NB, y = i / NB | 0, e = 6, nx = at(x - e, y) - at(x + e, y), ny = at(x, y - e) - at(x, y + e), n = Math.hypot(nx, ny) || 1, sure = clamp(n / 7), a = Math.atan2(ny / n * sure + 1.5, nx / n * sure) + (rnd() - .5) * (.35 + .5 * sure), l = (32 + 50 * clamp(far[i] / 46)) * (.8 + .5 * rnd()) * (sign === "." ? .62 : 1); top.globalAlpha = .9; tuft(top, x, y, a, l, l * .5); });
  dye(top, (x, y, v) => { const s = shade(x, y), band = .5 + .5 * Math.sin((y - NB / 2) / EM * 62), k = s * .95 - .12 + band * .10 + (v - 1) * .9; return tint(kind.fur[0], kind.fur[1], k).map((q) => clamp(q * (.32 + s * .68) * (.30 + .70 * v ** 1.5), 0, 255)); });
  for (const [hx, hy] of heads) for (const side of [-1, 1]) { const ex = hx + side * .042 * EM * (sign === "." || kind.heads ? .7 : 1), ey = hy + 4; const r = sign === "." || kind.heads ? 9 : 15; g.beginPath(); g.arc(ex, ey, r, 0, TAU); g.fillStyle = "#0a0708"; g.fill(); g.beginPath(); g.arc(ex - r * .3, ey - r * .35, r * .26, 0, TAU); g.fillStyle = "rgba(255,250,235,.9)"; g.fill(); }
  return { c, plain, off: [cx / EM, cy / EM], high: (m.actualBoundingBoxDescent + m.actualBoundingBoxAscent) / EM };
};

// ---- The page of the book: where every letter and every mark stands. ----
const TEXT = 118, LEAD = 172, INDENT = 178, FIRST = 318, SLEEPY = "\u201c\u201d,;?!\u2026.";
const pen = canvas(8, 8).getContext("2d"); pen.fontKerning = "normal";
const face = (mark) => `${mark ? 700 : 600} ${TEXT}px Baskerville`;
const layout = (lines) => { const letters = [], marks = []; lines.forEach((line, n) => { let x = INDENT, run = ""; const y = FIRST + n * LEAD, put = () => { if (!run) return; pen.font = face(0); letters.push({ s: run, x, y }); x += pen.measureText(run).width; run = ""; };
  for (const ch of line) { if (!SLEEPY.includes(ch)) { run += ch; continue; } put(); pen.font = face(1); for (const s of ch === "\u2026" ? [".", ".", "."] : [ch]) { const sign = s === "\u201c" ? "\u201d" : s, m = pen.measureText(sign), cx = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, cy = (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2; marks.push({ sign, ch: s, trail: ch === "\u2026", x: x + (s === "\u201c" ? m.width - cx : cx), y: y + cy, turned: s === "\u201c" ? Math.PI : 0 }); x += m.width * (ch === "\u2026" ? 1.25 : 1) + (s === "\u201c" ? 6 : 0); } } put(); }); return { letters, marks }; };
const NIGHT = layout(PAGE), DAWN = layout(MORNING);
const WIDE = 2300, HIGH = 1300, FINE = 1.6;                                     // the page is larger than the picture, with 190 and 110 to spare on each side
const printed = ({ letters }, still) => { const c = canvas(WIDE * FINE, HIGH * FINE), g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.setTransform(FINE, 0, 0, FINE, 190 * FINE, 110 * FINE); g.fillStyle = "#fff"; g.fontKerning = "normal"; if (still) { g.font = face(0); for (const l of letters) g.fillText(l.s, l.x, l.y); g.font = "italic 34px Baskerville"; g.textAlign = "center"; g.fillText("12", 960, 1010); } return c; };

// ---- Drawing. A small WebGL painter: the page or the dark ground first, then each moth as bent sheets. ----
const raw = canvas(1920, 1080), gl = raw.getContext("webgl2", { preserveDrawingBuffer: true, antialias: true, premultipliedAlpha: true, alpha: false });
const program = (vert, frag) => { const p = gl.createProgram(); for (const [type, code] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) { const sh = gl.createShader(type); gl.shaderSource(sh, "#version 300 es\nprecision highp float;\n" + code); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.log(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); } gl.bindAttribLocation(p, 0, "uv"); gl.linkProgram(p); const at = {}; return { use: (values) => { gl.useProgram(p); let unit = 0; for (const [k, v] of Object.entries(values)) { at[k] ??= gl.getUniformLocation(p, k); if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(at[k], unit++); } else if (Array.isArray(v)) gl[`uniform${v.length}f`](at[k], ...v); else gl.uniform1f(at[k], v); } } }; };
const picture = (c, old) => { const x = old ?? gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const sharp = gl.getExtension("EXT_texture_filter_anisotropic"); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8); return x; };
const GRID = 20, corners = []; for (let y = 0; y < 4; y++) for (let x = 0; x < GRID; x++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) corners.push((x + a) / GRID, (y + b) / 4);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const EYE = 1800;   // how high the camera stands over the page; one pixel there is one pixel here

const sheet = program(`
    in vec2 uv; out vec2 cloth; out vec3 where; uniform vec4 box; uniform vec3 place, eye, turn; uniform vec2 root, blur; uniform float size, flap, bow, side, lift, zoom, focus;
    void main() {
      vec2 p = box.xy + uv * box.zw; float a = flap + bow * p.x; vec3 q = vec3(side * p.x * cos(a) + root.x, p.y + root.y, p.x * sin(a) + lift);
      float c = cos(turn.y), s = sin(turn.y); q = vec3(q.x, c * q.y - s * q.z, s * q.y + c * q.z); c = cos(turn.z); s = sin(turn.z); q = vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z); c = cos(turn.x); s = sin(turn.x); q = vec3(c * q.x - s * q.y, s * q.x + c * q.y, q.z);
      where = place + q * size; cloth = uv; float w = (${EYE}. - where.z) / ${EYE}.; vec2 at = (where.xy - eye.xy + blur * (1. - w / (1. - focus / ${EYE}.))) * zoom / vec2(960., 540.);
      gl_Position = vec4(at.x, -at.y, 0., w); }`, `
    in vec2 cloth; in vec3 where; out vec4 colour; uniform sampler2D skin, plain; uniform vec3 lamp, warm, dark; uniform float alive, fade, sheen, flat_;
    void main() {
      vec4 c = texture(skin, cloth), k = texture(plain, cloth);
      vec3 n = normalize(cross(dFdx(where), dFdy(where))); if (n.z < 0.) n = -n; vec3 l = normalize(lamp - where), v = normalize(vec3(0., 0., ${EYE}.) - vec3(where.xy * .3, where.z));
      vec2 e = vec2(1.5) / vec2(textureSize(skin, 0)); float rise = dot(texture(skin, cloth + e).rgb - texture(skin, cloth - e).rgb, vec3(.5)); n = normalize(n + vec3(-rise, -rise, 0.) * .22);
      float d = max(dot(n, l), 0.), s = pow(max(dot(n, normalize(l + v)), 0.), 26.);
      vec3 lit = mix(c.rgb * (dark + warm * d) + c.rgb * warm * s * sheen, c.rgb * dot(warm + dark, vec3(.24)), flat_);
      vec4 moth = vec4(lit, c.a), ink = vec4(vec3(.105, .085, .075) * (dark + warm * .8), 1.) * k.a;
      colour = mix(ink, moth, alive) * fade; }`);
const page = program(WHOLE, NOISE + `
    in vec2 at; out vec4 colour; uniform sampler2D text, shade, sheet, sun_; uniform vec3 eye; uniform vec2 blur; uniform float zoom, focus, night, day, time;
    void main() {
      vec2 p = (at - .5) * vec2(1920., 1080.) / zoom + eye.xy - blur * (1. - 1. / (1. - focus / ${EYE}.)), q = (p + vec2(190., 110.)) / vec2(${WIDE}., ${HIGH}.);
      // The paper is a picture; its tooth is what it has against its own soft copy, and there the ink takes less.
      vec3 paper = texture(sheet, q).rgb * vec3(1.0, .985, .955); float tooth = (paper.g - textureLod(sheet, q, 4.).g) * 9.; paper += tooth * .02;
      float ink = texture(text, q).r, back = texture(text, vec2(1. - q.x, q.y) + vec2(.02, .013), 3.).r; ink = smoothstep(.25, .75, ink + clamp(tooth, -.5, .5) * .22) * (.97 - .10 * smoothstep(.62, .75, noise(p * .55)));
      paper *= 1. - .035 * back; paper = mix(paper, vec3(.105, .085, .075) * (1.1 + .5 * tooth), ink);
      float gutter = exp(-max(p.x + 130., 0.) / 150.); paper *= 1. - .62 * gutter;
      vec2 o = p - vec2(1250., 330.); float pool = exp(-dot(o, o) / (2. * 900. * 900.)); vec3 light = vec3(1., .82, .58) * (.12 + .98 * pool) * night;
      // In the morning the sun comes through a window and the leaves in front of it.
      vec2 w = q + vec2(.0032 * sin(time * .8 + q.y * 5.), .0026 * sin(time * 1.1 + q.x * 6.)); float sun = smoothstep(.22, .92, texture(sun_, w).r); light += (vec3(.74, .80, .89) * .84 + vec3(1., .90, .70) * .42 * sun) * (1.04 - .14 * smoothstep(300., 2000., p.x)) * day;
      float s = texture(shade, (p + vec2(190., 110.)) / vec2(${WIDE}., ${HIGH}.)).a; light *= 1. - s;
      colour = vec4(paper * light, 1.); }`);
const ground = program(WHOLE, NOISE + `
    in vec2 at; out vec4 colour; uniform vec3 glow; uniform vec2 heart; uniform float wide;
    void main() { vec2 p = at * vec2(1920., 1080.), o = (p - heart) / wide; float g = exp(-dot(o, o)), n = cloud(p * .008) - .45, stone = noise(p * .9) * noise(p * .37 + 9.); colour = vec4(vec3(.030, .029, .034) + glow * g * (.8 + .7 * n) + (stone - .25) * .012, 1.); }`);
const film = stage.shader(document.getElementById("film"), `
    uniform sampler2D raw; uniform float t, soften; ${NOISE.replace(/float cloud.*$/, "")}
    float grain(vec2 p) { p += floor(t * 24. + .01) * vec2(37., 91.); return (hash(p) + hash(p + 7.5) + hash(floor(p * .5)) * 1.2) / 3.2 - .5; }
    void main() { vec3 c = texture(raw, at).rgb, g = vec3(0.); for (int i = 3; i < 7; i++) g += textureLod(raw, at, float(i)).rgb * .25; c += max(g - .10, 0.) * vec3(.13, .10, .075);
      vec2 v = (at - .5) * vec2(1.2, 1.); c *= 1. - .5 * smoothstep(.3, .95, length(v)); c = c * 1.04 / (1. + max(c - .75, 0.) * .6); float y = dot(c, vec3(.3, .6, .1)); c = mix(vec3(y), c, .92) * .985 + vec3(.012, .011, .013);
      c += grain(at * vec2(1920., 1080.)) * (.030 + .05 * sqrt(max(y, 0.)) * (1. - y)); colour = vec4(clamp(c, 0., 1.), 1.); }`);

// ---- Everything drawn once. ----
const SKIN = {}; let SHEET, LIGHT; ready.then(() => { cutter(); SHEET = picture(PAPER); LIGHT = picture(SUN); for (const sign of Object.keys(KINDS)) { const b = body(sign); SKIN[sign] = { wings: [0, 1].map((h) => picture(KINDS[sign].wings[h])), scales: sign === "," ? [0, 1].map((h) => picture(scaled(sign, h))) : null, body: picture(b.c), plain: picture(b.plain), flat: KINDS[sign].wings.map((w) => { const c = canvas(200, 200), g = c.getContext("2d"); g.drawImage(w, 0, 0, 200, 200); g.globalCompositeOperation = "source-in"; g.fillRect(0, 0, 200, 200); return c; }) }; } });
const LETTERS = [NIGHT, DAWN].map((l) => picture(printed(l, true))), BLANK = picture(printed(NIGHT, false));
const shadow = canvas(WIDE / 2, HIGH / 2), dim = shadow.getContext("2d"), SHADE = picture(shadow);

// ---- One moth. x, y, z in pixels, z towards us; `em` is the size of the type it is; `turn` its heading;
// ---- `open` 0 has the wings closed over its back, where from above only the mark is seen, and 1 has them flat. ----
const moth = (m, view) => {
  const k = KINDS[m.sign], skin = SKIN[m.sign], alive = m.alive ?? 1, common = { place: [m.x, m.y, m.z ?? 0], turn: [m.turn ?? 0, m.pitch ?? 0, m.roll ?? 0], size: m.em, eye: view.eye, zoom: view.zoom, focus: view.focus ?? 0, blur: (view.blur ?? [0, 0]).map((v) => v * (1 - .75 * step(300, 1200, m.z ?? 0))), lamp: view.lamp, warm: view.warm.map((v) => v * (m.dim ?? 1)), dark: view.dark.map((v) => v * (m.dim ?? 1)), fade: m.fade ?? 1, plain: skin.plain };
  const shut = m.flap ?? mix(1.52, .06, m.open ?? 1), grown = step(0, .45, alive);
  if (grown > 0) for (const h of [1, 0]) for (const side of [-1, 1]) { const long = k.long * (h ? k.hind : 1); for (const [skins, seen] of [[skin.wings, 1], [skin.scales, m.near ?? 0]]) if (seen) { sheet.use({ ...common, box: [-LEFT * long, -TOP[h] * long, SPAN * long, SPAN * long], root: [k.root[0], k.root[1] + (h ? .05 * k.long : 0)], side, flap: (shut + (side > 0 ? m.lag ?? 0 : 0)) * (h ? .92 : 1), bow: (m.bow ?? -.35) / k.long * .6, lift: .02 + (h ? 0 : .01), skin: skins[h], alive: 1, sheen: 1.1, flat_: 0, fade: (m.fade ?? 1) * grown * seen }); gl.drawArrays(gl.TRIANGLES, 0, corners.length / 2); } }
  const b = NB / EM; sheet.use({ ...common, box: [-b / 2, -b / 2, b, b], root: [0, 0], side: 1, flap: 0, bow: 0, lift: .05 * alive, skin: skin.body, alive, sheen: 0, flat_: .35 }); gl.drawArrays(gl.TRIANGLES, 0, corners.length / 2);
};
const bareBody = (m, view) => { const b = NB / EM, skin = SKIN[m.sign]; sheet.use({ place: [m.x, m.y, 0], turn: [0, 0, 0], size: m.em, eye: view.eye, zoom: view.zoom, focus: 0, blur: [0, 0], lamp: view.lamp, warm: view.warm, dark: view.dark, fade: 1, plain: skin.plain, box: [-b / 2, -b / 2, b, b], root: [0, 0], side: 1, flap: 0, bow: 0, lift: 0, skin: skin.body, alive: 1, sheen: 0, flat_: .35 }); gl.drawArrays(gl.TRIANGLES, 0, corners.length / 2); };
// Its shadow on the page, softer the higher it is.
const cast = (m, light) => { const z = m.z ?? 0; if (z < 3 || z > 700) return; const k = KINDS[m.sign], shut = m.flap ?? mix(1.52, .06, m.open ?? 1), a = Math.exp(-z / 260) * .62 * (m.fade ?? 1); dim.save(); dim.filter = `blur(${(2 + z * .055).toFixed(1)}px)`; dim.setTransform(.5, 0, 0, .5, 95, 55); dim.translate(m.x + light[0] * z, m.y + light[1] * z); dim.rotate(m.turn ?? 0); dim.fillStyle = `rgba(0,0,0,${a})`; dim.beginPath(); dim.ellipse(0, 0, m.em * .09, m.em * .2, 0, 0, TAU); dim.fill(); for (const h of [0, 1]) for (const side of [-1, 1]) { const long = k.long * (h ? k.hind : 1) * m.em; dim.save(); dim.translate(k.root[0] * m.em, k.root[1] * m.em); dim.scale(side * long * Math.max(.06, Math.cos(shut)), long); dim.globalAlpha = a; dim.drawImage(SKIN[m.sign].flat[h], -LEFT, -TOP[h], SPAN, SPAN); dim.restore(); } dim.restore(); };

// ---- Out of the page: each mark has a time to leave, the full stop none. The comma goes first and stays longest. ----
const spline = (keys, t) => { const n = keys.length; t = clamp(t, keys[0][0], keys[n - 1][0] - 1e-6); const i = keys.findIndex((k, j) => t < keys[j + 1][0]), [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((j) => keys[clamp(j, 0, n - 1)]), s = (t - b[0]) / (c[0] - b[0]); return [1, 2, 3].map((x) => { const u = (c[x] - a[x]) / (c[0] - a[0] || 1) * (c[0] - b[0]) * (i ? 1 : 0), v = (d[x] - b[x]) / (d[0] - b[0] || 1) * (c[0] - b[0]) * (i < n - 2 ? 1 : 0); return (2 * s ** 3 - 3 * s * s + 1) * b[x] + (s ** 3 - 2 * s * s + s) * u + (3 * s * s - 2 * s ** 3) * c[x] + (s ** 3 - s * s) * v; }); };
const about = (a, b, k) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * k; };
const beat = (t, i) => .42 + .92 * Math.sin(TAU * (7.6 + (i % 5) * .23) * t + i * 1.7);
// A flight along keys [time, x, y, z]: heading and lean come from where it is going.
const flight = (m, i, keys, t, { up, down }) => {
  const [x, y, z] = spline(keys, t), [u, v] = spline(keys, t + .04), [p, q] = spline(keys, t - .04), vx = u - p, vy = v - q, fast = Math.hypot(vx, vy), air = step(up, up + .35, t) * (1 - step(down - .32, down, t));
  const wander = air * (14 + z * .04) * clamp(1 - z / 1100), X = x + wander * Math.sin(t * 9 + i * 2), Y = y + wander * Math.cos(t * 7.3 + i * 3), turn = about(m.turned, fast > .5 ? Math.atan2(vx, -vy) : m.turned, air * step(.5, 4, fast));
  return { sign: m.sign, em: TEXT, x: X, y: Y, z: z + air * 12 * Math.sin(t * 15 + i), turn, roll: air * .25 * Math.sin(t * 6 + i), flap: mix(1.52, mix(.12, beat(t, i), air), step(up - .75, up - .15, t) * (1 - step(down - .02, down + .4, t))), alive: step(up - .85, up - .35, t) * (1 - step(down + .1, down + .5, t)) };
};
const comma = NIGHT.marks.findIndex((m) => m.sign === ","), stays = (m) => m.sign === "." && !m.trail;
{ let k = 0; const rnd = dice(5); for (const [i, m] of NIGHT.marks.entries()) if (!stays(m) && i !== comma) { m.up = AT.leave + 1.1 + .24 * [4, 0, 7, 2, 9, 3, 5, 8, 1, 6][k++ % 10]; const s = rnd() < .5 ? 1 : -1; m.keys = [[m.up, m.x, m.y, 0], [m.up + .5, m.x + s * 40, m.y - 90, 90], [m.up + 1.1, mix(m.x, 1400, .4) + s * 120, mix(m.y, 200, .4) + 60, 200], [m.up + 1.7, mix(m.x, 1500, .8) - s * 60, mix(m.y, 0, .75), 330], [m.up + 2.3, 1720 + 160 * rnd(), -420, 560]]; } }
const going = [[AT.leave, NIGHT.marks[comma].x, NIGHT.marks[comma].y, 0], [3.6, 1010, 560, 90], [4.5, 1260, 760, 190], [5.4, 640, 800, 250], [6.3, 420, 470, 260], [7.2, 900, 250, 330], [8.0, 1130, 480, 620], [8.6, 968, 538, 1250], [9.05, 957, 541, 1705]];
{ let k = 0; const rnd = dice(8); for (const m of DAWN.marks) { if (stays(m)) continue; if (m.sign === ",") { const o = NIGHT.marks[comma]; m.down = AT.last + 2; m.keys = [[AT.last - 1, -260, 300, 520], [AT.last - .2, 420, 420, 300], [AT.last + .5, o.x + 10, o.y - 34, 90], [AT.last + 1, o.x - 6, o.y - 20, 60], [AT.last + 1.55, (o.x + m.x) / 2 + 60, (o.y + m.y) / 2 - 50, 120], [m.down, m.x, m.y, 0]]; continue; } m.down = AT.land + 1 + .22 * [3, 1, 6, 0, 8, 5, 7, 9, 2, 4][k++ % 10]; const s = rnd() * 2 - 1; m.keys = [[m.down - 1.9, -320, -100 + 500 * rnd(), 560], [m.down - 1.2, mix(m.x, 0, .55), mix(m.y, 200, .5) + 160 * s, 330], [m.down - .5, m.x - 60 * s - 40, m.y - 110, 130], [m.down, m.x, m.y, 0]]; } }

// ---- The plates, each with its own clock. ----
const PLAY = [
  (t) => { const k = part(t, 0, 2.7, (x) => { x = clamp(x); return 1 - (1 - x ** 2) ** 2; }), zoom = Math.exp(mix(Math.log(2.3), 0, k)), j = 1 - (1 - 1 / zoom) / (1 - 1 / 2.3); return { eye: [mix(1560, 960, j), mix(448, 540, j)], zoom, glow: [.075, .055, .035], heart: [1240, 520], moths: [{ sign: ",", x: 1240, y: 520, em: 830, near: mix(.22, 1, step(1, 1.9, zoom)), fade: mix(.14, 1, part(t, 0, 1.2)), flap: .16 + .10 * Math.sin(t * 2.2 + 1) }] }; },
  (t) => { const fly = part(t, 3.85, 4.6, (x) => clamp(x) ** 2.4); return { glow: [.05, .066, .05], heart: [630, 540], moths: [{ sign: "?", x: 620, y: 535 - 1500 * fly, z: 0, em: 730, flap: mix(1.52, .12 + .08 * Math.sin(t * 2.1), part(t, .55, 1.35, out)) + 1.1 * step(3.7, 3.85, t) * (.5 + .5 * Math.sin((t - 3.7) * 30)) }] }; },
  (t) => { const near = part(t, .7, 1.7), shut = part(t, 3.55, 3.75); return { glow: [.05 * near, .048 * near, .062 * near], heart: [1330, 560], moths: [{ sign: ";", x: 1330 + 120 * (1 - near), y: 545 + 40 * (1 - near), em: 850, fade: mix(.10, 1, near), flap: mix(mix(1.52, .2 + .07 * Math.sin(t * 2.4), part(t, 1.3, 2.4)), 1.5, shut) }] }; },
  (t) => { const pop = part(t, .04, .2, out), more = []; const rnd = dice(77); for (let i = 0; i < 13; i++) { const a = rnd(), b = rnd(), c = rnd(), go = 1.25 + a * .9, u = (t - go) / 1.15; if (u < 0 || u > 1) continue; const x = -160 + 2240 * u, y = 640 - 560 * b - 160 * u + 60 * Math.sin(u * 6 + c * 6); more.push({ sign: "!", x, y, z: -100 - 700 * c, em: 230 + 130 * a, turn: 1.40 + .3 * Math.cos(u * 6 + c * 6), flap: beat(t * .7, i), fade: .7 }); } return { glow: [.10, .038, .030], heart: [1230, 470], moths: [...more, { sign: "!", x: 1240, y: 520, em: 860 * (1 + .07 * Math.exp(-t * 7) * Math.cos(t * 30)), flap: mix(1.4, .10 + .05 * Math.sin(t * 9), pop) }] }; },
  (t) => ({ glow: [.06, .052, .036], heart: [960, 540], moths: [{ sign: "\u201d", turn: Math.PI, x: 276, y: 296, em: 640, flap: mix(1.52, .14 + .08 * Math.sin(t * 2.2), part(t, .15, .8, out)) + .9 * Math.exp(-(((t - 2.25) / .13) ** 2)) }, { sign: "\u201d", x: 1644, y: 780, em: 640, flap: mix(1.52, .14 + .08 * Math.sin((t - .5) * 2.2), part(t, .9, 1.55, out)) + .9 * Math.exp(-(((t - 3) / .13) ** 2)) }] }),
  (t) => ({ glow: [.03, .042, .055], heart: [800, 420], moths: [0, 1, 2].map((i) => { const go = .1 + i * .75, k = part(t, go, go + .9, out); return { sign: ".", x: 400 + i * 560 + 260 * (1 - k), y: 420 + 90 * (1 - k) + 8 * Math.sin(t * 1.7 + i), em: 960, fade: k, dim: [1, .40, .13][i], flap: k < 1 ? mix(beat(t, i), .15, k) : .15 + .08 * Math.sin(t * 2.3 + i) }; }) }),
  (t) => { const j = t - 1.9, hop = j > 0 && j < .34 ? 46 * 4 * (j / .34) * (1 - j / .34) : 0; return { glow: [.036, .036, .042], heart: [960, 470], moths: [{ sign: ".", x: 960, y: 470 - hop, em: 1150, bare: true }] }; },
  (t) => { const k = part(t, 0, 6, (x) => out(x)), wave = (i) => .14 + .09 * Math.sin(t * 2.1 - i * .5) + (1 - part(t, .1 + i * .11, .8 + i * .11, out)) * 1.38; return { zoom: mix(1.09, 1, k), glow: [.052, .05, .05], heart: [960, 470], moths: [
    { sign: "\u201d", turn: Math.PI, x: 372, y: 262, em: 420, flap: wave(2) }, { sign: "\u201d", x: 1548, y: 262, em: 420, flap: wave(2) }, { sign: ",", x: 960, y: 235, em: 450, flap: wave(1) },
    { sign: "?", x: 330, y: 690, em: 400, flap: wave(4) }, { sign: "!", x: 1590, y: 700, em: 400, flap: wave(4) }, { sign: ";", x: 960, y: 742, em: 470, flap: wave(3) },
    { sign: ".", x: 640, y: 470, em: 440, flap: wave(3) }, { sign: ".", x: 960, y: 470, em: 440, bare: true }, { sign: ".", x: 1280, y: 470, em: 440, flap: wave(3) }] }; },
];

// ---- The words beside them, printed in cream. ----
const NS = "http://www.w3.org/2000/svg", board = document.getElementById("notes"), lines = document.querySelector("svg"), put = (cls, text, style) => { const e = document.createElement("div"); e.className = cls; e.textContent = text; Object.assign(e.style, style); board.append(e); return e; };
const PLACES = [{ x: 130, y: 640 }, { x: 1220, y: 600 }, { x: 130, y: 420 }, { x: 130, y: 720 }, { x: 960, y: 462, middle: 1, wide: 520 }, { x: 960, y: 770, middle: 1, wide: 900 }, { x: 960, y: 700, middle: 1, wide: 700 }];
const FIGURES = PLATES.map((p, n) => {
  const { x, y, middle, wide = 560 } = PLACES[n], left = middle ? `${x - 600}px` : `${x}px`, more = middle ? { width: "1200px", textAlign: "center" } : {};
  const all = [[put("fig", `FIG. ${n + 1}`, { left, top: `${y - 62}px`, ...more }), .0], [put("name", p.name, { left, top: `${y}px`, ...more }), .1], [put("latin", p.latin, { left, top: `${y + 82}px`, ...more }), .3], [put("note", p.note, { left: middle ? `${x - wide / 2}px` : left, top: `${y + 144}px`, width: `${wide}px`, textAlign: middle ? "center" : "left" }), .75]];
  const from = [1.5, .5, .2, .15, .3, .3, .3][n], parts = p.parts.map(([X, Y, U, V, what], i) => { const l = document.createElementNS(NS, "line"); lines.append(l); const right = U > X; return { l, X, Y, U, V, no: put("key", what, { left: `${right ? U + 12 : U - 412}px`, top: `${V - 20}px`, width: "400px", textAlign: right ? "left" : "right" }), at: 1.9 + i * .22 }; });
  return { show: (t) => { for (const [e, d] of all) { const k = t < 0 ? 0 : part(t, from + d, from + d + .35); e.style.opacity = k; e.style.visibility = k ? "" : "hidden"; } for (const q of parts) { const k = t < 0 ? 0 : part(t, q.at, q.at + .4), j = t < 0 ? 0 : part(t, q.at + .3, q.at + .6); for (const [a, v] of [["x1", q.X], ["y1", q.Y], ["x2", mix(q.X, q.U, k)], ["y2", mix(q.Y, q.V, k)]]) q.l.setAttribute(a, v); q.l.style.visibility = k ? "" : "hidden"; q.no.style.opacity = j; q.no.style.visibility = j ? "" : "hidden"; } } };
});
const title = [put("name", "Moths of the Printed Page", { left: "360px", top: "946px", width: "1200px", textAlign: "center", fontSize: "62px" }), put("latin", "drawn by lamplight", { left: "360px", top: "1016px", width: "1200px", textAlign: "center", fontSize: "32px" })];
FIGURES.push({ show: (t) => title.forEach((e, i) => { const k = t < 0 ? 0 : part(t, 1 + i * .3, 1.5 + i * .3); e.style.opacity = k; e.style.visibility = k ? "" : "hidden"; }) });
const notes = (n, t) => FIGURES[n].show(t);

stage.draw(async (t) => {
  await ready;
  const tick = Math.round((t * stage.fps - Math.floor(t * stage.fps + .001)) * 24), a = tick * 2.39996, far = Math.sqrt((tick * 7 % 12 + .5) / 12) * 7, blur = [Math.cos(a) * far, Math.sin(a) * far];
  gl.viewport(0, 0, 1920, 1080); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const cut = t + .001, night = cut < AT.plates[0], morning = cut >= AT.morning; let plate = -1;
  if (night || morning) {
    const T = morning ? t - AT.morning : t, near = part(t, AT.last + 2.3, AT.last + 5), zoom = morning ? mix(1, 1.6, near) : mix(1.0, 1.05, t / 9), eye = morning ? [mix(960, 700, (1 - 1 / zoom) / (1 - 1 / 1.6)), mix(540, 852, (1 - 1 / zoom) / (1 - 1 / 1.6)), 0] : [960, 540, 0], book = morning ? DAWN : NIGHT, list = [];
    for (const [i, m] of book.marks.entries()) {
      if (stays(m)) { list.push({ sign: m.sign, em: TEXT, x: m.x, y: m.y, z: 0, flap: 1.52, alive: 0 }); continue; }
      if (morning) { if (t > m.keys[0][0]) list.push(flight(m, i, m.keys, t, { up: -9, down: m.down })); continue; }
      if (i !== comma) { if (t < m.up + 2.3) list.push(flight(m, i, m.keys, t, { up: m.up, down: 99 })); continue; }
      const twitch = Math.exp(-(((t - AT.stir - .3) / .16) ** 2)) + .75 * Math.exp(-(((t - AT.stir - .8) / .12) ** 2)), c = flight(m, i, going, t, { up: AT.leave, down: 99 }); if (t < AT.leave - .75) { c.flap = 1.52 - 1.15 * twitch; c.alive = clamp(twitch * 1.6); } const glide = step(8.1, 8.6, t); c.flap = mix(c.flap, .18, glide); c.turn = about(c.turn, .1, glide); list.push(c);
    }
    const light = morning ? [.55, .30] : [-.55, .50]; dim.setTransform(1, 0, 0, 1, 0, 0); dim.clearRect(0, 0, shadow.width, shadow.height); for (const m of list) if (m.alive > .02) cast(m, light); picture(shadow, SHADE);
    const view = { eye, zoom, focus: morning ? 0 : 0, blur, lamp: morning ? [-900, -300, 1500] : [1500, -60, 820], warm: morning ? [.98, .96, .92] : [1.3, 1.04, .74], dark: morning ? [.44, .46, .50] : [.20, .17, .15] };
    gl.disable(gl.BLEND); const show = (words) => { page.use({ text: words ? LETTERS[+morning] : BLANK, shade: SHADE, sheet: SHEET, sun_: LIGHT, time: t, eye, zoom, blur, focus: 0, night: morning ? 0 : 1, day: morning ? 1 : 0 }); gl.drawArrays(gl.TRIANGLES, 0, corners.length / 2); };
    show(false); stage.says((morning ? MORNING : PAGE).join(" "), () => show(true)); gl.enable(gl.BLEND);
    for (const m of list.sort((p, q) => p.z - q.z)) moth(m, view);
  } else {
    plate = AT.plates.findLastIndex((x) => cut >= x); if (cut >= AT.whole) plate = 7; const T = Math.max(0, t - (plate === 7 ? AT.whole : AT.plates[plate])), p = PLAY[plate](T), eye = [...(p.eye ?? [960, 540]), 0], zoom = p.zoom ?? 1;
    const view = { eye, zoom, focus: 0, blur: [0, 0], lamp: [500 + 420 * T, -500, 1250], warm: [1.02, .98, .92], dark: [.36, .36, .40] };
    gl.disable(gl.BLEND); ground.use({ glow: p.glow, heart: p.heart.map((v, i) => (v - eye[i]) * zoom + [960, 540][i]), wide: 620 * zoom }); gl.drawArrays(gl.TRIANGLES, 0, corners.length / 2); gl.enable(gl.BLEND);
    for (const m of p.moths) m.bare ? bareBody(m, view) : moth(m, view);
    notes(plate, T);
  }
  for (const [i, el] of FIGURES.entries()) if (i !== plate) el.show(-1);
  film({ raw, t });
});

// Large words: text, from, until, column, row, size, and ink if it is not the plain one.
const TITLES = [
  ["Your servers", 1.5, 5, 10, 8, 2], ["talk all night.", 2, 5, 10, 19, 2],
  ["Almost none", 7.5, 11.5, 8, 3, 1], ["of it matters.", 8, 11.5, 8, 9, 1],
  ["This does.", 13, 15, 8, 3, 1],
  ["41,306 lines.", 20, 25, 8, 3, 1], ["One ring.", 21, 25, 8, 9, 1],
  ["Reads every line.", 26, 99, 7, 30, 1, 3], ["Rings once.", 27, 99, 74, 30, 1, 3],
];
const FOUND = "03:12:17 tern-2 disk 97% full";       // The one line that matters. It has to fit a third of the screen.
const NIGHT = 0, DAY = 1, TURNED = 2, FOG = 0, PAPER = 1, LAMP = 2, ALARM = 3;
const GROUND = [[12, 17, 48], [244, 231, 208], [22, 28, 74]];       // night, day, and letters of night by day
const INK = [[[132, 158, 214], [250, 240, 220], [255, 196, 84], [255, 112, 84]], [[66, 84, 132], [22, 28, 74], [214, 120, 30], [196, 34, 22]]]; INK[TURNED] = INK[NIGHT];

const W = 1920, H = 1080, COLS = 128, ROWS = 36, CW = W / COLS, CH = H / ROWS, N = COLS * ROWS;
const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ramp = (x, a, b) => clamp((x - a) / (b - a)), soft = (x, a, b) => { x = ramp(x, a, b); return x * x * (3 - 2 * x); };
const hash = (a, b = 0) => { let x = Math.imul(a + 7 | 0, 374761393) ^ Math.imul(b + 13 | 0, 668265263); x = Math.imul(x ^ x >>> 13, 1274126177); return ((x ^ x >>> 16) >>> 0) / 4294967296; };

// ---- The grid: every cell holds one character, its ink, how strong the ink is, and night or day behind it ----
const cells = { code: new Uint32Array(N), ink: new Uint8Array(N), light: new Float32Array(N), day: new Uint8Array(N) };
const FONT = `${CW / .6021}px Menlo`;
const put = (i, code, ink, light) => { cells.code[i] = code; cells.ink[i] = ink; cells.light[i] = light; };
const blank = (x, y, wide, high) => { for (let r = Math.max(0, y); r < Math.min(ROWS, y + high); r++) for (let c = Math.max(0, x); c < Math.min(COLS, x + wide); c++) put(r * COLS + c, 32, 0, 0); };
const type = (text, x, y, ink = PAPER, light = 1) => stage.says(text, () => { [...text].forEach((c, i) => { if (x + i >= 0 && x + i < COLS) put(y * COLS + x + i, c.codePointAt(0), ink, light); }); });

// Blocks and quarters of blocks are drawn by hand, as terminals do it, so that they meet.
const QUARTERS = " ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█", quarters = new Map([...QUARTERS].map((c, n) => [c.codePointAt(0), n]).slice(1));
const glyph = (g, code, x, y) => {
  const q = quarters.get(code); if (!q) return g.fillText(String.fromCodePoint(code), x, y + CH * .74);
  if (q === 15) return g.fillRect(x, y, CW, CH);
  for (let k = 0; k < 4; k++) if (q >> k & 1) g.fillRect(x + k % 2 * 8, y + (k >> 1) * CH / 2, 8 - k % 2, CH / 2);       // whole pixels, or a seam shows
};
const g = document.getElementById("screen").getContext("2d");
function show() {
  const night = `rgb(${GROUND[0]})`; g.fillStyle = night; g.fillRect(0, 0, W, H); g.font = FONT; g.textBaseline = "alphabetic";
  for (const day of [DAY, TURNED]) for (let i = (g.fillStyle = `rgb(${GROUND[day]})`, 0); i < N; i++) if (cells.day[i] === day) g.fillRect(i % COLS * CW, Math.floor(i / COLS) * CH, CW, CH);
  const by = new Map();
  for (let i = 0; i < N; i++) { const l = Math.round(cells.light[i] * 10); if (cells.code[i] === 32 || !l) continue; const key = cells.day[i] * 64 + cells.ink[i] * 16 + l; by.get(key)?.push(i) ?? by.set(key, [i]); }
  for (const [key, list] of by) {
    const day = key >> 6, a = GROUND[day], b = INK[day][key >> 4 & 3], l = (key & 15) / 10;
    g.fillStyle = `rgb(${a.map((v, k) => Math.round(Math.sqrt(v * v + (b[k] * b[k] - v * v) * l ** 1.2)))})`;
    for (const i of list) glyph(g, cells.code[i], i % COLS * CW, Math.floor(i / COLS) * CH);
  }
}

// ---- Any picture into the grid ----
// Each cell is looked at in 3 by 6 parts, and so is every character: how much of each part its
// strokes cover. The character whose parts are most like the picture's takes the cell.
const SX = 3, SY = 6, PARTS = SX * SY, eye = canvas(COLS * SX, ROWS * SY), e = eye.getContext("2d", { willReadFrequently: true });
function table(set) {
  const k = 6, s = canvas(SX * k, SY * k), c = s.getContext("2d", { willReadFrequently: true }), codes = [...new Set(set)].map((x) => x.codePointAt(0)), parts = new Float32Array(codes.length * PARTS), size = new Float32Array(codes.length);
  c.fillStyle = "#fff"; c.font = FONT; c.textBaseline = "alphabetic";
  codes.forEach((code, n) => {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s.width, s.height); c.setTransform(s.width / CW, 0, 0, s.height / CH, 0, 0); glyph(c, code, 0, 0);
    const d = c.getImageData(0, 0, s.width, s.height).data;
    for (let y = 0; y < SY * k; y++) for (let x = 0; x < SX * k; x++) parts[n * PARTS + Math.floor(y / k) * SX + Math.floor(x / k)] += d[(y * SX * k + x) * 4 + 3] / 255 / k / k;
    for (let i = 0; i < PARTS; i++) size[n] += parts[n * PARTS + i] ** 2;
  });
  return { codes, parts, size };
}
const ASCII = table(Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join(""));
// `source`: a canvas, an image or a frame of video. `from`: a function that draws instead, on 384 by 216.
// `set`: the characters to choose from. `words`: (column, row) => code, to use a text instead and let the
// strength of the ink be the light. `ink`: one ink, or (r, g, b) => ink. `where`: (column, row) => whether.
const look = new Float32Array(PARTS);
function picture(source, { set = ASCII, words, ink, where, bright = 1, solid = false } = {}) {
  e.globalCompositeOperation = "source-over"; e.clearRect(0, 0, eye.width, eye.height);
  if (typeof source === "function") source(e); else { e.fillStyle = "#000"; e.fillRect(0, 0, eye.width, eye.height); e.drawImage(source, 0, 0, eye.width, eye.height); }
  const d = e.getImageData(0, 0, eye.width, eye.height).data, count = set.codes.length;
  for (let i = 0; i < N; i++) {
    const col = i % COLS, row = Math.floor(i / COLS); if (where && !where(col, row)) continue;
    const day = cells.day[i]; let r = 0, gr = 0, b = 0, a = 0, sum = 0, top = 0;
    for (let p = 0; p < PARTS; p++) {
      const o = ((row * SY + Math.floor(p / SX)) * COLS * SX + col * SX + p % SX) * 4, w = d[o + 3] / 255;
      r += d[o]; gr += d[o + 1]; b += d[o + 2]; a += w; let v = (.3 * d[o] + .59 * d[o + 1] + .11 * d[o + 2]) / 255; if (day === DAY && !solid) v = 1 - Math.sqrt(v); v *= w * bright; look[p] = v; sum += v; if (v > top) top = v;
    }
    if (a < PARTS * .02) continue;
    sum /= PARTS; const which = typeof ink === "function" ? ink(r / PARTS / 255, gr / PARTS / 255, b / PARTS / 255, col, row) : ink ?? nearest(day, r, gr, b);
    if (words) { put(i, words(col, row), which, Math.min(1, sum)); continue; }
    const full = solid ? 1 : .95 * Math.max(.04, top) ** -.3; let best = 0, least = 1e9;
    for (let n = 0; n < count; n++) { let dot = 0; for (let p = 0, o = n * PARTS; p < PARTS; p++) dot += set.parts[o + p] * look[p]; const off = set.size[n] - 2 * full * dot; if (off < least) { least = off; best = n; } }
    put(i, set.codes[best], which, solid ? 1 : clamp(.35 + .8 * top));
  }
}
const nearest = (day, r, gr, b) => { const m = Math.max(r, gr, b, 1); let best = 0, least = 9; INK[day].forEach((c, k) => { const q = Math.max(...c), off = Math.hypot(r / m - c[0] / q, gr / m - c[1] / q, b / m - c[2] / q); if (off < least) { least = off; best = k; } }); return best; };

// ---- Large letters, made for this grid: a stroke is two columns or one row, so it is as thick down as across ----
// Nine rows: two above, five for an "x", two below.
const LETTERS = Object.fromEntries(`
    A #####/#...#/#...#/#####/#...#/#...#/#...#
    O #####/#...#/#...#/#...#/#...#/#...#/#####
    R #####/#...#/#...#/#####/#.#../#..#./#...#
    T #####/..#../..#../..#../..#../..#../..#..
    Y #...#/#...#/#...#/#####/..#../..#../..#..
    0 ####/#..#/#..#/#..#/#..#/#..#/####
    1 ##./.#./.#./.#./.#./.#./###
    3 ####/...#/...#/.###/...#/...#/####
    4 #..#/#..#/#..#/####/...#/...#/...#
    6 ####/#.../#.../####/#..#/#..#/####
    B ####./#...#/#...#/####./#...#/#...#/####.
    C #####/#..../#..../#..../#..../#..../#####
    D ####./#...#/#...#/#...#/#...#/#...#/####.
    E #####/#..../#..../####./#..../#..../#####
    F #####/#..../#..../####./#..../#..../#....
    G #####/#..../#..../#.###/#...#/#...#/#####
    H #...#/#...#/#...#/#####/#...#/#...#/#...#
    I ###/.#./.#./.#./.#./.#./###
    J ..###/...#./...#./...#./#..#./#..#./####.
    K #...#/#..#./#.#../##.../#.#../#..#./#...#
    L #.../#.../#.../#.../#.../#.../####
    M #...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#
    N #...#/##..#/##..#/#.#.#/#..##/#..##/#...#
    P #####/#...#/#...#/#####/#..../#..../#....
    Q #####/#...#/#...#/#...#/#.#.#/#..#./###.#
    S #####/#..../#..../#####/....#/....#/#####
    U #...#/#...#/#...#/#...#/#...#/#...#/#####
    V #...#/#...#/#...#/#...#/.#.#./.#.#./..#..
    W #.#.#/#.#.#/#.#.#/#.#.#/#.#.#/#.#.#/#####
    X #...#/#...#/.#.#./..#../.#.#./#...#/#...#
    Z #####/....#/...#./..#../.#.../#..../#####
    2 ####/...#/...#/####/#.../#.../####
    5 ####/#.../#.../####/...#/...#/####
    7 ####/...#/...#/..#./..#./.#../.#..
    8 ####/#..#/#..#/####/#..#/#..#/####
    9 ####/#..#/#..#/####/...#/...#/####
    b #.../#.../####/#..#/#..#/#..#/####
    j .#//.#/.#/.#/.#/.#/.#/##
    q //####/#..#/#..#/#..#/####/...#/...#
    w //#.#.#/#.#.#/#.#.#/#.#.#/#####
    x //#...#/.#.#./..#../.#.#./#...#
    z //####/...#/.##./#.../####
    ! #/#/#/#/#//#
    ? ####/...#/...#/.###/.#..//.#..
    : //#////#
    - ////###
    ’ #/#
    $ ..#../#####/#.#../#####/..#.#/#####/..#..
    % #..#/...#/..#./..#./.#../#.../#..#
    a //####/...#/####/#..#/####
    c //####/#.../#.../#.../####
    d ...#/...#/####/#..#/#..#/#..#/####
    e //####/#..#/####/#.../####
    f ###/#../###/#../#../#../#..
    g //####/#..#/#..#/#..#/####/...#/####
    h #.../#.../####/#..#/#..#/#..#/#..#
    i #//#/#/#/#/#
    k #.../#.../#..#/#.#./##../#.#./#..#
    l #/#/#/#/#/#/#
    m //#####/#.#.#/#.#.#/#.#.#/#.#.#
    n //####/#..#/#..#/#..#/#..#
    o //####/#..#/#..#/#..#/####
    p //####/#..#/#..#/#..#/####/#.../#...
    r //###/#../#../#../#..
    s //####/#.../####/...#/####
    t /#../###/#../#../#../###
    u //#..#/#..#/#..#/#..#/####
    v //#...#/#...#/.#.#./.#.#./..#..
    y //#..#/#..#/#..#/#..#/####/...#/####
    , //////#/#
    . //////#`.trim().split("\n").map((l) => [l.trim()[0], l.trim().slice(2).split("/")]));
// `size` 2 is that size, 1 is half of it. `words`: a text that runs through the letters, light on dark.
function title(text, x, y, size, { ink = PAPER, words, clear = 1, since = 9 } = {}) {
  text = text.slice(0, 1 + Math.floor(since * 30 + 1e-3));
  const full = new Set(), at = (c, r) => r * COLS * 2 + c, round = Math.ceil(size / 2.5); let left = x * 2;       // quarters of cells
  for (const c of text) {
    if (c === " ") { left += size * 3; continue; }
    const rows = LETTERS[c], on = (px, py) => rows[py]?.[px] === "#", wide = Math.max(...rows.map((r) => r.length));
    rows.forEach((row, py) => [...row].forEach((k, px) => {
      if (k !== "#") return; const u = size * 2, v = size;
      for (let b = 0; b < v; b++) for (let a = 0; a < u; a++) {
        // Where a stroke turns, the outside of the corner goes.
        const right = a >= u / 2, low = b >= v / 2, da = right ? u - 1 - a : a, db = low ? v - 1 - b : b, sx = right ? 1 : -1, sy = low ? 1 : -1;
        if (size > 1 && da + db < round && !on(px + sx, py) && !on(px, py + sy) && on(px - sx, py) && on(px, py - sy)) continue;
        full.add(at(left + px * u + a, y * 2 + py * v + b));
      }
    }));
    left += wide * size * 2 + size;
  }
  if (clear) blank(x - 2, y - 1, Math.ceil(left / 2 - x) + 3, Math.ceil((/[gpy,]/.test(text) ? 9 : 7) * size / 2) + 2);
  stage.says(text, () => { for (let i = 0; i < N; i++) {
    const c = i % COLS * 2, r = Math.floor(i / COLS) * 2, q = [at(c, r), at(c + 1, r), at(c, r + 1), at(c + 1, r + 1)].reduce((q, k, n) => q + (full.has(k) << n), 0); if (!q) continue;
    if (q === 15 && words) { put(i, words(c / 2, r / 2), PAPER, .8); cells.day[i] = TURNED; } else put(i, QUARTERS.codePointAt(q), ink, 1);
  } });
}

// ---- What the servers say ----
const PANE = 43, WHO = ["basket", "search", "login", "images", "mail", "orders", "stock", "prices"], WHAT = [(h) => `GET /items/${1000 + h % 8999} 200`, (h) => `GET /?q=${["kettle", "lamp", "boots", "rope", "tea", "map"][h % 6]} 200`, () => "health ok", (h) => `cache hit ${80 + h % 19}%`, (h) => `POST /basket 201`, (h) => `queue ${h % 40} waiting`, (h) => `sent ${1 + h % 9} mails`, (h) => `GET /pic/${h % 9999} 304`, (h) => `session ${(h * 7919 % 65536).toString(16).padStart(4, "0")} opened`];
const lines = new Map();
function line(pane, n) {
  const key = pane * 1e6 + n; if (lines.has(key)) return lines.get(key);
  const h = Math.floor(hash(n, pane) * 1e6), s = 12 * 60 + 7 + Math.floor(n / 14), text = `03:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")} ${WHO[h % 8].padEnd(7)}${WHAT[Math.floor(h / 8) % 9](Math.floor(h / 72))}`.padEnd(35) + `${1 + Math.floor(hash(n, pane + 9) ** 3 * 240)}ms`.padStart(6);
  lines.set(key, text.slice(0, PANE - 2).padEnd(PANE)); return lines.get(key);
}
const said = (t, pane) => 3 + 5 * Math.max(0, t - .4 - pane * .23) ** 2.1 * (1 + pane * .07);       // how many lines so far
const wall = (t) => { const n = [0, 1, 2].map((p) => Math.floor(said(t, p))); return (col, row) => { const pane = Math.floor(col / PANE), k = row + Math.max(0, n[pane] - ROWS + 1); return k < n[pane] * (t >= .4 + pane * .23) ? line(pane, k).charCodeAt(col % PANE) : 32; }; };

// ---- Pictures ----
// The sea at night or at dawn. Red is the light, green says what it is (0 water, 1 air and land), blue how much of it is lamplight.
const seaCanvas = canvas(COLS * SX, ROWS * SY), sea = stage.shader(seaCanvas, `
    uniform float t, turn, tilt, lit, day, sun;
    const vec3 LAMP = vec3(6.9, 5.7, 11.);
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
    vec2 beam(vec3 p) { vec3 b = normalize(vec3(sin(turn), tilt, cos(turn))), q = p - LAMP; float a = dot(q, b), s = length(q - b * a); float one = a > 0. ? exp(-pow(s / (.22 + .075 * a), 2.)) / (1. + .035 * a) : 0.; return vec2(one, a); }
    void main() {
      vec2 p = (at - .5) * vec2(3.5556, -2.); float edge = .16; vec3 eye = vec3(0, 2.6, 0), d = normalize(vec3(p.x, p.y - edge, 1.75)); float far = 90., tone = 0., what = 1., warm = 0.; vec3 hit;
      if (d.y < -.0008) { far = min(eye.y / -d.y, 90.); hit = eye + d * far; what = 0.;
        vec2 b = beam(vec3(hit.x, 0., hit.z)); warm = b.x * lit; tone = warm;
        if (day > 0.) { float glint = exp(-pow((p.x - .3) / (.12 + .4 * (edge - p.y)), 2.)) * smoothstep(.3, .6, noise(vec2(p.x * 9., far * 3. + t * 1.4))); warm = glint * sun; }
      } else {
        // Air, or the sun coming up.
        if (day > 0.) { float r = length((p - vec2(.3, edge - .5 + .72 * sun))); float disc = smoothstep(.45, .44, r); tone = 1. - .85 * disc - .3 * smoothstep(.62, .8, noise(vec2(p.x * 1.6 + t * .05, p.y * 11.)) ) * smoothstep(edge, edge + .15, p.y) * smoothstep(1., .5, p.y); warm = disc; }
      }
      // The beam in the air, added up along the way to what is behind it.
      if (lit > 0.) { float air = 0.; float end = min(far, 40.); for (int i = 0; i < 56; i++) { float s = (float(i) + .5) / 56. * end; air += beam(eye + d * s).x; } air *= end / 56. * .36 * lit; tone += air; warm += air; }
      // The lighthouse, on its rock.
      vec2 l = vec2(LAMP.x, LAMP.y - eye.y) / LAMP.z * 1.75 + vec2(0, edge), q = (p - l) / 1.4; float foot = (l.y - edge) / 1.4 + .02, y = -q.y / foot, half_ = mix(.045, .078, clamp(y, 0., 1.)); 
      float tower = step(.11, y) * step(y, 1.02) * step(abs(q.x), half_), room = step(abs(q.x), .043) * step(-.045, q.y) * step(q.y, .048), roof = step(q.y, .125 - abs(q.x) * 1.3) * step(.048, q.y) * step(abs(q.x), .062), deck = step(abs(q.x), .078) * step(abs(q.y + .06), .014);
      float rock = step(p.y, edge - .03 + (.09 + .07 * noise(vec2(p.x * 13., 3.))) * smoothstep(.36, .1, abs(p.x - l.x + .05))) * step(edge - .06, p.y);
      float round_ = sqrt(max(0., 1. - pow(q.x / half_, 2.))), side = .5 - .5 * q.x / half_, band = step(.5, fract(y * 2.5 + .1));
      if (rock > 0.) { tone = day > 0. ? .28 : .16 + .25 * noise(p * 40.); what = 1.; warm = 0.; }
      if (tower > 0.) { tone = (day > 0. ? .5 * side * (1. - band) : (.16 + .62 * side * round_) * (1. - .72 * band)); what = 1.; warm = 0.; }
      if (deck + roof > 0.) { tone = day > 0. ? .12 : .5; what = 1.; warm = 0.; }
      if (room > 0.) { tone = day > 0. ? .8 : .25 + lit; what = 1.; warm = day > 0. ? 0. : lit; }
      colour = vec4(clamp(tone, 0., 1.), what, clamp(warm, 0., 1.), 1);
    }`);

// A bell of bronze, seen from a little below. Red is the light, green whether it is the bell.
const bellCanvas = canvas(COLS * SX, ROWS * SY), bell = stage.shader(bellCanvas, `
    uniform float swing, clapper, shake;
    mat2 spin(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
    float outline(float y) { return .40 + .44 * exp(-y * 4.6) + .10 * exp(-pow((y - .02) / .06, 2.)) - .34 * smoothstep(.82, 1.08, y) * smoothstep(.82, 1.08, y); }
    float box(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
    float map(vec3 p, out float kind) {
      vec3 q = p - vec3(0, .92, 0); q.xy = spin(swing) * q.xy; q.y += 1.12; float r = length(q.xz), y = q.y;
      float wall = abs(r - outline(clamp(y, 0., 1.1)) + .025) - .03; float ribs = .012 * (exp(-pow((y - .2) / .012, 2.)) + exp(-pow((y - .26) / .01, 2.)) + exp(-pow((y - .80) / .012, 2.)) + exp(-pow((y - .74) / .01, 2.)));
      float d = max((wall - ribs) * .55, max(-y, y - 1.02)); d = min(d, max(r - .2, abs(y - 1.0) - .035)); kind = 1.;
      float loop = length(vec2(length(q.xy - vec2(0, 1.09)) - .075, q.z)) - .03; d = min(d, loop);
      vec3 c = p - vec3(0, .72, 0); c.xy = spin(clapper) * c.xy; float ball = min(length(c - vec3(0, -.98, 0)) - .1, max(length(c.xz) - .024, abs(c.y + .5) - .5)); if (ball < d) { d = ball; kind = 2.; }
      float yoke = box(p - vec3(0, 1.06, 0), vec3(1.5, .07, .09)) - .01; if (yoke < d) { d = yoke; kind = 3.; }
      return d; }
    void main() {
      vec2 p = (at - .5) * vec2(3.5556, -2.); p.x += shake; vec3 eye = vec3(0, -.62, -4.1), d = normalize(vec3(p.x, p.y + 1.1, 5.1)); float s = 2.4, kind = 0., got = 0.;
      for (int i = 0; i < 110; i++) { float gap = map(eye + d * s, kind); if (gap < .0015) { got = 1.; break; } s += gap * .8; if (s > 7.) break; }
      float tone = 0.; if (got > 0.) { vec3 h = eye + d * s; float k; vec2 u = vec2(.004, 0); vec3 n = normalize(vec3(map(h + u.xyy, k) - map(h - u.xyy, k), map(h + u.yxy, k) - map(h - u.yxy, k), map(h + u.yyx, k) - map(h - u.yyx, k)));
        vec3 l = normalize(vec3(-.75, .55, -.55)), r = reflect(d, n); float in_ = 1.; for (float a = .03; a < .5; a *= 1.8) in_ = min(in_, clamp(map(h + n * a, k) / a, 0., 1.) * .8 + .2);
        tone = (.07 + .6 * max(0., dot(n, l)) + 1.1 * pow(max(0., dot(r, l)), 14.) + .5 * pow(1. - max(0., -dot(n, d)), 3.) * smoothstep(-.2, .9, n.x)) * in_; if (kind == 1. && dot(n.xz, h.xz - vec2(sin(-swing) * 1., 0.)) < 0. && h.y < .4) tone *= .3; if (kind == 3.) tone *= .55; if (kind == 2.) tone = .25 + tone; }
      colour = vec4(clamp(tone, 0., 1.), got, kind / 3., 1);
    }`);
// Reads one of the two back, as light for each part of each cell.
const back = canvas(COLS * SX, ROWS * SY), bk = back.getContext("2d", { willReadFrequently: true });
const read = (c) => { bk.drawImage(c, 0, 0); return bk.getImageData(0, 0, back.width, back.height); };
// The three colours of a shader, sorted out: the light alone as grey, and what is in each cell.
function sort(image) {
  const d = image.data, what = new Float32Array(N), warm = new Float32Array(N);
  for (let y = 0; y < ROWS * SY; y++) for (let x = 0; x < COLS * SX; x++) { const o = (y * COLS * SX + x) * 4, i = Math.floor(y / SY) * COLS + Math.floor(x / SX); what[i] += d[o + 1] / 255 / PARTS; warm[i] += d[o + 2] / 255 / PARTS; d[o + 1] = d[o + 2] = d[o]; }
  bk.putImageData(image, 0, 0); return { what, warm };
}

// ---- The film ----
const HOLD = 1 / 15, STRIKE = 17, TARGET = Math.atan2(-7.15, -3.8);
// The water is the servers' lines, each one a wave: they heave, and the nearer hides the further.
const SHORE = 15, WAVES = [16, 17, 18, 19, 20, 22, 24, 26, 28, 30, 32, 34, 37, 40];
const heave = (c, k, t) => { const x = (c - 64) / (.22 + .78 * (WAVES[k] - SHORE) / 25); return .62 * Math.sin(x * .05 + t * 1.2 + k * .8) + .38 * Math.sin(x * .083 - t * 1.6 + k * 2.1); };
// `warm`: where light falls on it, cell by cell.
function water(t, { high, words, warm, found, day }) {
  WAVES.forEach((base, k) => { const near = (base - SHORE) / 25; for (let c = 0; c < COLS; c++) {
    const h = heave(c, k, t), row = Math.round(base - 1 - high * (h + .1) * 4.2 * (.12 + near)); if (row < SHORE + 1 && high > .3 && row < base - 2) continue;
    const pool = warm[Math.min(ROWS - 1, base) * COLS + c], crest = clamp(.5 + h * .75);
    for (let r = Math.max(SHORE, row); r < ROWS; r++) put(r * COLS + c, 32, 0, 0);
    if (row < SHORE || row >= ROWS) continue;
    if (found && k === 6 && c >= PANE && c < PANE * 2) put(row * COLS + c, FOUND.charCodeAt(c - PANE) || 32, ALARM, 1);
    else put(row * COLS + c, words(c, base % ROWS), pool > .12 ? day ? ALARM : LAMP : crest > .86 ? PAPER : FOG, clamp(mix(.62, .16 + .75 * crest ** 2, day ? .7 : high) + pool * 1.2) * (found ? .55 : 1));
  } });
}
function night(t, { high, lit, turn, words, found }) {
  sea({ t, turn, tilt: -.704, lit, day: 0, sun: 0 }); const { what, warm } = sort(read(seaCanvas));
  water(t, { high, words, warm, found });
  picture(back, { ink: (r, a, b, c, row) => warm[row * COLS + c] > .1 ? LAMP : r > .2 ? PAPER : FOG, where: (c, r) => what[r * COLS + c] > .5 });
  for (let i = 0; i < 13 * COLS; i++) if (cells.code[i] === 32 && hash(i, 3) < .035) put(i, ".'+*".charCodeAt(hash(i, 4) ** 2 * 4), hash(i, 6) < .2 ? PAPER : FOG, .45 + .35 * Math.sin(t * 2 + i));       // stars
}
function dawn(t, { sun, words }) {
  sea({ t, turn: 0, tilt: 0, lit: 0, day: 1, sun }); const { what, warm } = sort(read(seaCanvas));
  water(t, { high: .42, words, warm, day: true });
  picture(back, { ink: (r, a, b, c, row) => warm[row * COLS + c] > .16 ? ALARM : PAPER, where: (c, r) => what[r * COLS + c] > .5 });
}
const mix = (a, b, k) => a + (b - a) * k;

stage.draw((time) => {
  const t = Math.floor(time / HOLD + 1e-4) * HOLD;
  cells.code.fill(32); cells.light.fill(0); cells.day.fill(0);
  if (time < 5) {
    const w = wall(t); for (let i = 0; i < N; i++) put(i, w(i % COLS, Math.floor(i / COLS)), FOG, .62);
    if (time < .4) put(0, 0x2588, PAPER, 1);
  } else if (time < 15) {
    const calm = soft(t, 10.4, 12), turn = TARGET - 2 * Math.PI * (1 - soft(t, 6.4, 11.6)) * 1.6;
    night(t, { high: soft(t, 5, 7) * (1 - .86 * calm), lit: soft(t, 6.2, 6.8), turn, words: wall(5 + (t - 5) * .06), found: time >= 12 });
    // What is left of the wall above the water goes line by line, from the top.
    const w = wall(4.93); for (let i = Math.floor(clamp((time - 5) / .5) * 16) * COLS; i < 16 * COLS; i++) put(i, w(i % COLS, Math.floor(i / COLS)), FOG, .62);
    if (time >= 12) stage.says(FOUND);
  } else if (time < 20) {
    const s = t - STRIKE, before = Math.min(1, (t - 14.6) / 1.2), swing = s < 0 ? .5 * before * Math.sin(Math.PI * (t - 15.5) + Math.PI) * -1 : -.5 * Math.cos(Math.PI * s * 1.02) * Math.exp(-s * .55);
    bell({ swing, clapper: s < 0 ? swing * .3 : swing * .8 + .25 * Math.exp(-s * 2), shake: s >= 0 ? .012 * Math.sin(s * 95) * Math.exp(-s * 5) : 0 });
    const front = s < 0 ? -1 : 6 + s * 70; const { what } = sort(read(bellCanvas));
    for (let i = 0; i < N; i++) { const x = (i % COLS - 63.5) * CW / CH, y = Math.floor(i / COLS) - 26, r = Math.hypot(x, y); cells.day[i] = r * 2 < front ? 1 : 0; }
    picture(back, { bright: 1.25, ink: (r, _, __, c, row) => cells.day[row * COLS + c] ? PAPER : r > .55 ? PAPER : LAMP, where: (c, r) => what[r * COLS + c] > .12 });
    if (s >= 0) picture((e) => { e.lineWidth = 7; e.strokeStyle = "#fff"; e.beginPath(); e.arc(192, 159, front * 3, 0, 7); e.stroke(); e.lineWidth = 2.5; e.beginPath(); e.arc(192, 159, front * 3 + 16, 0, 7); e.stroke(); }, { ink: LAMP, solid: true, where: (c, r) => what[r * COLS + c] < .12 });
  } else {
    cells.day.fill(1);
    if (time < 25) {
      dawn(t, { sun: soft(t, 19.6, 23.5), words: wall(5.6 + (t - 20) * .03) });
    } else {
      title("peal", 7, 1, 6, { clear: 0, words: wall(4.8) });
      type("$ peal watch app.log", 100, 1); type("41,306 lines read", 100, 3); type("1 ring", 100, 4); type(FOUND.slice(0, 15), 100, 6, ALARM); type(FOUND.slice(16), 100, 7, ALARM);
      type("128 x 36 = 4,608", 100, 19); type("characters a picture", 100, 20); type("An invented tool", 100, 22, FOG);
    }
  }
  for (const [text, from, until, x, y, size, ink = PAPER] of TITLES) if (time >= from && time < until) title(text, x, y, size, { ink, since: time - from });
  show();
});

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], p)) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => p * p * (3 - 2 * p), slow = (p) => p * p * p * (p * (6 * p - 15) + 10);
const dice = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;

// ---------------------------------------------------------------- the times

const SEA = 3.6, PLANET = 6.5, AGAIN = 9.4, BACK = 11.0, THERE = 14.8, LIGHT = 15.6, BILL = 19.6, LUNCH = 27.2, ROLL = BILL + 3.2, STOP = ROLL + 1.4;

// ---------------------------------------------------------------- the paper: eight old invoices, crumpled. All lengths are in centimetres.

// Where each sheet lies, how it is turned, and the peaks it is pushed up into: [x, z, height, half its foot], from the sheet's own middle.
const SHEETS = [
  { at: [-19, -21], turn: .12, peaks: [[-1, -1, 23, 10.5], [8, 2, 13.5, 7.5], [-9.5, 2, 13, 8]] },
  { at: [18, -21], turn: -.10, peaks: [[7, -1, 18.5, 9], [-10, 1, 8.8, 8], [0, 2, 9.5, 7]] },
  { at: [0, -13], turn: .32, peaks: [[-7, 0, 9.5, 8], [5, 1, 6.6, 7]] },
  { at: [25, -9], turn: -.42, peaks: [[0, -1, 14.5, 9], [-9, 3, 6.5, 7]] },
  { at: [-27, -7], turn: .5, peaks: [[0, 0, 12.5, 9], [9, -2, 7.5, 7]] },
  { at: [-4, 1], turn: -.2, peaks: [[-6, -2, 4.8, 8], [7, 1, 4, 7]] },
  { at: [18, 7], turn: .25, peaks: [[4, 0, 6.4, 8], [-8, -2, 2.8, 6]] },
  { at: [-20, 9], turn: -.35, peaks: [[-4, 0, 7, 8], [7, 2, 3, 6]] },
], LONG = 29.7, DEEP = 21, MAP = { x: -44, z: -40, w: 88, d: 66, per: 24 }, NW = MAP.w * MAP.per, ND = MAP.d * MAP.per;

// Crumpled paper is flat bits that meet in creases: heights at the corners of an uneven net, and planes between them, at four sizes.
function crease(out, box, cell, seed, rise) {
  const [x0, z0, x1, z1] = box, nx = Math.ceil((x1 - x0) / cell) + 2, nz = Math.ceil((z1 - z0) / cell) + 2, r = dice(seed), P = [], once = new Float32Array(out.length);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (i - .5 + (r() - .5) * .9) * cell, z = z0 + (j - .5 + (r() - .5) * .9) * cell; P.push([x, z, rise(x, z, r() * 2 - 1)]); }
  const tri = (a, b, c) => {
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(area) < 1e-6) return;
    const gx = ((b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1])) / area, gz = ((c[2] - a[2]) * (b[0] - a[0]) - (b[2] - a[2]) * (c[0] - a[0])) / area;
    const px = (x) => (x - MAP.x) * MAP.per - .5, pz = (z) => (z - MAP.z) * MAP.per - .5;
    const lo = Math.max(0, Math.ceil(pz(Math.min(a[1], b[1], c[1])))), hi = Math.min(ND - 1, Math.floor(pz(Math.max(a[1], b[1], c[1]))));
    for (let j = lo; j <= hi; j++) {
      const z = MAP.z + (j + .5) / MAP.per; let l = 1e9, h = -1e9;
      for (const [p, q] of [[a, b], [b, c], [c, a]]) if ((p[1] <= z) !== (q[1] <= z)) { const x = p[0] + (z - p[1]) / (q[1] - p[1]) * (q[0] - p[0]); l = Math.min(l, x); h = Math.max(h, x); }
      for (let i = Math.max(0, Math.ceil(px(l))), e = Math.min(NW - 1, Math.floor(px(h) - 1e-9)); i <= e; i++) once[j * NW + i] = a[2] + gx * (MAP.x + (i + .5) / MAP.per - a[0]) + gz * (z - a[1]);
    }
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * (nx + 1) + i, a = P[k], b = P[k + 1], c = P[k + nx + 1], d = P[k + nx + 2];
    if (Math.hypot(a[0] - d[0], a[1] - d[1]) < Math.hypot(b[0] - c[0], b[1] - c[1])) { tri(a, b, d); tri(a, d, c); } else { tri(a, b, c); tri(b, d, c); }
  }
  for (let k = 0; k < out.length; k++) out[k] += once[k];
}
const layers = SHEETS.map(({ at, turn, peaks }, n) => {
  const out = new Float32Array(NW * ND), c = Math.cos(turn), s = Math.sin(turn), wide = Math.abs(LONG / 2 * c) + Math.abs(DEEP / 2 * s) + 1, deep = Math.abs(LONG / 2 * s) + Math.abs(DEEP / 2 * c) + 1;
  const box = [at[0] - wide, at[1] - deep, at[0] + wide, at[1] + deep], own = (x, z) => { const u = x - at[0], v = z - at[1]; return [u * c + v * s, -u * s + v * c]; };
  const hill = (x, z) => { const [u, v] = own(x, z); let h = 0; for (const [a, b, H, R] of peaks) { const d = Math.hypot(u - a, (v - b) * 1.15) / R, w = Math.atan2(v - b, u - a); h = Math.max(h, H * Math.max(0, 1 - d * (1 + .22 * Math.sin(w * 3 + n) + .12 * Math.sin(w * 5 + n * 2))) ** 1.12); } return h; };
  const rim = (x, z) => { const [u, v] = own(x, z); return Math.max(0, 1 - Math.min(LONG / 2 - Math.abs(u), DEEP / 2 - Math.abs(v)) / 4); };
  crease(out, box, 3.4, 11 + n * 7, (x, z, r) => { const h = hill(x, z); return .5 + n * .06 + h + (n === 4 ? 3 * soft(ramp(-32 - x, 0, 4)) : 0) + r * (.45 + h * .13) + rim(x, z) * (.7 + .9 * r); });
  crease(out, box, 1.35, 12 + n * 7, (x, z, r) => r * (.17 + .055 * hill(x, z)));
  crease(out, box, .52, 13 + n * 7, (x, z, r) => r * (.050 + .010 * hill(x, z)));
  crease(out, box, .2, 14 + n * 7, (x, z, r) => r * .012);
  // Beyond its edge a sheet falls away, so that nobody meets it there; the edge itself is cut in the shader.
  for (let j = 0; j < ND; j++) for (let i = 0; i < NW; i++) { const k = j * NW + i, [u, v] = own(MAP.x + (i + .5) / MAP.per, MAP.z + (j + .5) / MAP.per), o = Math.max(Math.abs(u) - LONG / 2, Math.abs(v) - DEEP / 2); if (o > .3) out[k] = -30; else out[k] = Math.max(out[k], .02 + n * .01); }
  return out;
});
const four = (list) => { const all = new Float32Array(NW * ND * 4); list.forEach((l, c) => { for (let k = 0; k < l.length; k++) all[k * 4 + c] = l[k]; }); return all; };

// The bin bag: long pulls and small crinkles, on top of which the shader rolls the swell.
const SEAMAP = { x: -96, z: -42, w: 72, d: 72, n: 1600 };
const bag = new Float32Array(SEAMAP.n * SEAMAP.n);
{ const K = SEAMAP.n / SEAMAP.w;
  // (the same net, stretched sideways: plastic pulls into long folds)
  const net = (cell, seed, a) => { const r = dice(seed), n = Math.ceil(SEAMAP.w / cell) + 3, V = Array.from({ length: n * n }, () => [(r() - .5) * .8, (r() - .5) * .8, r() * 2 - 1]);
    for (let j = 0; j < SEAMAP.n; j++) for (let i = 0; i < SEAMAP.n; i++) { let x = i / K, z = j / K; x += 1.7 * Math.sin(z * .31 + seed) + .5 * Math.sin(z * .9 + x * .2); const u = x * .34 / cell + 4, v = z / cell; let f1 = 9, f2 = 9, h = 0; const I = Math.floor(u), J = Math.floor(v);
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const c = V[((J + q + n) % n) * n + (I + p + n) % n], e = Math.hypot(I + p + .5 + c[0] - u, J + q + .5 + c[1] - v); if (e < f1) { f2 = f1; f1 = e; h = c[2]; } else if (e < f2) f2 = e; }
      bag[j * SEAMAP.n + i] += a * (Math.exp(-(f2 - f1) * 7) * .8 - f1 * .5 + .12 * h * Math.min(1, (f2 - f1) * 5)); } };
  net(2.6, 5, .20); net(1.0, 9, .11); net(.42, 17, .04); }

// ---------------------------------------------------------------- what is printed

const EURO = (x) => x.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const COSTS = [["Mountains", "old invoices", 0], ["Cloud", "cotton wool", .03], ["Sea", "1 bin bag", .14], ["Ship", "stapler", 0], ["Planet", "1 tangerine", .38], ["Moon", "1 aspirin", .03], ["Sun", "borrowed", 0]];
const TOTAL = Math.round(COSTS.reduce((a, [, , c]) => a + c, 0) * 100); if (TOTAL !== 58) throw new Error("the bill does not add up");
const sheet = (w, h, draw) => { const c = new OffscreenCanvas(w, h), g = c.getContext("2d"); draw(g, w, h); return c; };
const invoice = sheet(1188, 840, (g, w, h) => {
  g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#333"; g.font = "700 52px Helvetica Neue"; g.fillText("INVOICE", 80, 110); g.font = "400 21px Helvetica Neue"; const r = dice(3); let sum = 0;
  ["Cold storage, 40 TB", "Colder storage, 40 TB", "Getting it back out", "Asking how much that is", "Support, bronze"].forEach((x, i) => { const y = 250 + i * 62; g.fillText(x, 80, y); g.textAlign = "right"; const cost = Math.round(12000 + r() * 400000) / 100; sum += cost; g.fillText(EURO(cost), w - 80, y); g.textAlign = "left"; g.fillRect(80, y + 20, w - 160, 1.5); });
  g.font = "700 30px Helvetica Neue"; g.fillText("Total, before tax and egress", 80, 640); g.textAlign = "right"; g.fillText(EURO(sum), w - 80, 640); g.fillRect(80, 740, 420, 2); g.fillRect(80, 770, 300, 2);
});
// The bill in centimetres, and its dots to a centimetre.
const PAPER = [8, 11.6], DOT = 190;
const receipt = sheet(PAPER[0] * DOT, PAPER[1] * DOT, () => {}), till = receipt.getContext("2d");
const printed = [];          // each line, and how far down the sheet it stands
{
  const g = till, W = receipt.width, L = 70, R = W - 70; g.fillStyle = "#fff"; g.fillRect(0, 0, W, receipt.height); g.fillStyle = "#1c1a22";
  const put = (s, x, y, f, side = "left") => { g.font = f; g.textAlign = side; g.fillText(s, x, y); printed.push([s, y / DOT]); };
  const line = (y) => { for (let x = L; x < R - 8; x += 26) g.fillRect(x, y, 15, 4); }, small = "500 74px IBM Plex Mono", large = "700 104px IBM Plex Mono";
  put("This film", L, 200, large); line(260);
  COSTS.forEach(([a, b, c], i) => { const y = 370 + i * 122; put(a, L, y, small); put(b, L + 465, y, small); put(EURO(c), R, y, small, "right"); });
  const y = 370 + COSTS.length * 122; line(y - 45); put("Total", L, y + 75, large); put("€" + EURO(TOTAL / 100), R, y + 75, large, "right");
  line(y + 150); put("Servers", L, y + 300, large); put("€4,812,000", R, y + 300, large, "right"); line(y + 380);
  put("Please keep this receipt.", W / 2, y + 520, small, "center"); put("We keep everything else.", W / 2, y + 625, small, "center");
  g.textAlign = "left";
}
const plate = new OffscreenCanvas(1920, 1080), etch = plate.getContext("2d");
const words = new OffscreenCanvas(1920, 1080), pen = words.getContext("2d");
function say(rows, pen) { pen.fillStyle = "#000"; pen.fillRect(0, 0, 1920, 1080); pen.fillStyle = "#fff"; for (const [text, x, y, font, side = "left", gap = 0] of rows) { pen.font = font; pen.textAlign = side; pen.letterSpacing = gap + "px"; stage.says(text, () => pen.fillText(text, x + (side === "center" ? gap / 2 : 0), y)); } }

// ---------------------------------------------------------------- the light

const canvas = document.querySelector("#film");
const film = stage.rays(canvas, `
    uniform sampler2D sheetsA, sheetsB, bag, invoice, receipt, words; uniform vec4 lie[8]; uniform vec3 eye, right, up, ahead, lampAt, lampDir, lampCol, tint; uniform vec2 lens; uniform vec3 ink, fill; uniform sampler2D onGlass; uniform float shift, neck, winy; uniform float tan2, seed, time, room, fog, glass, over, bars, show, peel, cardX, expo, spill;
    const float PI = 3.14159265; const vec4 MAP = vec4(${MAP.x}, ${MAP.z}, ${MAP.w}, ${MAP.d}), SEA = vec4(${SEAMAP.x}, ${SEAMAP.z}, ${SEAMAP.w}, ${SEAMAP.d}); const vec2 A4 = vec2(${LONG / 2}, ${DEEP / 2});
    float rnd() { return chance(); }
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .25 + noise(p * 4.3 + 3.) * .15 + noise(p * 8.7) * .1; }
    float noise3(vec3 p) { float i = floor(p.y), f = fract(p.y); f = f * f * (3. - 2. * f); return mix(noise(p.xz + i * 17.3), noise(p.xz + (i + 1.) * 17.3), f); }
    vec3 sphere() { float a = rnd() * 2. * PI, z = rnd() * 2. - 1.; return vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z); }

    // What there is: 1 table, 2 wall, 3 blue card, 4 black card, 5 the window's card, 6 clip, 7 bill, 8 sea, 9 stapler, 10 lamp, 11 its light, 12 fruit's skin, 13 its flesh, 14 pith,
    // 15 aspirin, 16 skewer and putty, 17 tape, 18 floor, 20 to 27 the sheets
    struct Hit { float far; vec3 n; int is; };
    bool slab(vec3 o, vec3 d, vec3 lo, vec3 hi, out float f, out float g) { vec3 m = 1. / d, a = (lo - o) * m, b = (hi - o) * m, s = min(a, b), e = max(a, b); f = max(max(s.x, s.y), s.z); g = min(min(e.x, e.y), e.z); return f < g && g > 0.; }
    void box(vec3 o, vec3 d, vec3 lo, vec3 hi, int is, inout Hit hit) { float f, g; if (!slab(o, d, lo, hi, f, g) || f < 1e-3 || f > hit.far) return; vec3 p = o + d * f, c = (p - (lo + hi) * .5) / (hi - lo) * 2., a = abs(c), n = a.x > a.y && a.x > a.z ? vec3(1, 0, 0) : a.y > a.z ? vec3(0, 1, 0) : vec3(0, 0, 1); hit = Hit(f, n * sign(dot(c, n)), is); }

    // ---- paper
    vec2 own(int k, vec2 q) { vec4 l = lie[k]; q -= l.xy; return vec2(q.x * l.z + q.y * l.w, -q.x * l.w + q.y * l.z); }
    bool on(int k, vec2 q) { vec2 u = own(k, q); return abs(u.x) < A4.x && abs(u.y) < A4.y; }
    vec2 mapped(vec2 q) { return (q - MAP.xy) / MAP.zw; }
    float lay(int k, vec2 q) { return k < 4 ? textureLod(sheetsA, mapped(q), 0.)[k] : textureLod(sheetsB, mapped(q), 0.)[k - 4]; }
    void paper(vec3 o, vec3 d, int steps, inout Hit hit) {
      float f, g; if (!slab(o, d, vec3(MAP.x, 0, MAP.y), vec3(MAP.x + MAP.z, 27., MAP.y + MAP.w), f, g)) return; g = min(g, hit.far); float t = max(f, 1e-3); vec3 p = o + d * t; vec4 a = p.y - textureLod(sheetsA, mapped(p.xz), 0.), b = p.y - textureLod(sheetsB, mapped(p.xz), 0.);
      for (int i = 0; i < steps && t < g; i++) {
        vec4 m = min(abs(a), abs(b)); float go = clamp(min(min(m.x, m.y), min(m.z, m.w)) * .42, .035 + .0006 * t, 2.5); t += go; p = o + d * t;
        vec4 a1 = p.y - textureLod(sheetsA, mapped(p.xz), 0.), b1 = p.y - textureLod(sheetsB, mapped(p.xz), 0.); bvec4 x = lessThan(a * a1, vec4(0)), y = lessThan(b * b1, vec4(0));
        if (any(x) || any(y)) { float best = 1e9; int is = -1; for (int k = 0; k < 8; k++) if (k < 4 ? x[k] : y[k - 4]) { float u = k < 4 ? a[k] : b[k - 4], v = k < 4 ? a1[k] : b1[k - 4]; float lo = t - go, hi = t, at = hi; for (int q = 0; q < 7; q++) { at = lo + (hi - lo) * (q < 1 ? .5 : clamp(u / (u - v), .1, .9)); vec3 z = o + d * at; float w = z.y - lay(k, z.xz); if (w * u > 0.) { lo = at; u = w; } else { hi = at; v = w; } } if (min(abs(u), abs(v)) < .12 && at < best && on(k, (o + d * at).xz)) { best = at; is = k; } }
          if (is >= 0 && best < hit.far) { hit = Hit(best, vec3(0, 1, 0), 20 + is); return; } }
        a = a1; b = b1;
      }
    }
    vec3 paperN(int k, vec2 q) { const float E = .05; return normalize(vec3(lay(k, q - vec2(E, 0)) - lay(k, q + vec2(E, 0)), 2. * E, lay(k, q - vec2(0, E)) - lay(k, q + vec2(0, E)))); }

    // ---- the sea: a swell that rolls towards us, with the bag's own folds on it
    float crest(float x) { return pow(1. - abs(sin(x)), 1.5); }
    float sea(vec2 q) {
      float edge = smoothstep(0., 7., min(min(q.x + 93., -34. - q.x) * 2.3, min(q.y + 41., 29. - q.y))), w = noise(q * vec2(.045, .06) + 3.) * 3.4;
      float h = 1.25 * crest(q.y * .21 - time * .75 + w + q.x * .015) + .62 * crest(q.y * .37 + q.x * .06 - time * 1.05 + noise(q * vec2(.07, .13)) * 3.4) + .26 * crest(q.y * .74 - q.x * .12 - time * 1.5 + noise(q * vec2(.15, .3) + 9.) * 3.);
      return .35 + edge * h * (.6 + .8 * noise(q * .05 + vec2(time * .05, 0))) + textureLod(bag, (q - SEA.xy) / SEA.zw, 0.).r * .8;
    }
    void water(vec3 o, vec3 d, int steps, inout Hit hit) {
      float f, g; if (!slab(o, d, vec3(-93, 0, -41), vec3(-34, 5., 29), f, g)) return; g = min(g, hit.far); float t = max(f, 1e-3), a = (o + d * t).y - sea((o + d * t).xz);
      for (int i = 0; i < steps && t < g; i++) { float go = clamp(abs(a) * .5, .04 + t * .0012, 1.6); t += go; vec3 p = o + d * t; float b = p.y - sea(p.xz); if (a > 0. && b <= 0.) { t -= go * b / (b - a); p = o + d * t; const float E = .045; hit = Hit(t, normalize(vec3(sea(p.xz - vec2(E, 0)) - sea(p.xz + vec2(E, 0)), 2. * E, sea(p.xz - vec2(0, E)) - sea(p.xz + vec2(0, E)))), 8); return; } a = b;
        // (a ray that skims the waves and runs out of steps has met the water, not the table under it)
        if (i == steps - 1 && steps > 60 && a < .4) { const float E = .045; hit = Hit(t, normalize(vec3(sea(p.xz - vec2(E, 0)) - sea(p.xz + vec2(E, 0)), 2. * E, sea(p.xz - vec2(0, E)) - sea(p.xz + vec2(0, E)))), 8); } }
    }

    // ---- small things, as distances
    float rbox(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
    float rod(vec3 p, vec3 a, vec3 b, float r) { vec3 u = p - a, v = b - a; return length(u - v * clamp(dot(u, v) / dot(v, v), 0., 1.)) - r; }
    float disc(vec3 p, vec3 n, float r, float h) { float y = dot(p, n); vec2 q = vec2(length(p - n * y) - r, abs(y) - h); return length(max(q, 0.)) + min(max(q.x, q.y), 0.); }
    const vec3 FRUIT = vec3(70, 17, -5), MOON = vec3(81.2, 22.4, -20), SPACE = vec3(70.2, 18.6, 6), SHIP = vec3(-50, 1.75, -31);
    const vec3 WOOL[5] = vec3[5](vec3(-37, 20.5, -36), vec3(-36, 26.5, -37), vec3(32, 21.5, -37), vec3(42, 25, -35), vec3(-1, 17., -38)), WIDE[5] = vec3[5](vec3(11, 3.4, 4), vec3(6.5, 2.4, 3), vec3(9, 2.7, 3.4), vec3(8, 3.2, 4), vec3(6, 1.5, 2.4));
    vec2 pick(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
    vec2 fruit(vec3 p) {
      p -= FRUIT; p.y *= 1.12; float r = length(p); if (r > 9.) return vec2(r - 8.2, 12.); 
      if (peel < .5) return vec2((r - 3.4) * .9, 12.);
      float a = atan(p.z, p.x) + .25, w = 2. * PI / 10., s = (fract(a / w) - .5) * w, rho = length(p.xz); float side = (w * .5 - abs(s)) * rho;
      // ten segments, two of them gone
      float flesh = r - 3.02 + .30 * exp(-side * 5.) + .012 * noise(vec2(a * 9., p.y * 3.));
      float a2 = mod(a - 2. * w + PI, 2. * PI) - PI; float gone = min(sin(a2), sin(2. * w - a2)) * rho - .03; if (abs(a2 - w) < PI * .5) flesh = max(flesh, gone); flesh = max(flesh, .22 - rho);
      vec2 d = vec2(flesh * .7, 13.);
      // the skin: a cup below, and from its rim five tongues that bend outwards
      float edge = -.75 + .22 * sin(a * 5. + 1.) + .1 * sin(a * 11.); float cup = max(abs(r - 3.27) - .13, p.y - edge); 
      float five = 2. * PI / 5., b = (fract(a / five + .6) - .5) * five; const float T = -.26, B = 2.3; vec2 c = vec2(cos(T), sin(T)) * (3.27 + B), q = vec2(rho * cos(b), p.y) - c; float turnd = atan(q.y, q.x), along = PI + T - turnd; if (along < -.5) along += 2. * PI; 
      float wide = 1.75 * sqrt(max(0., 1. - along * along / 5.5225)) + .1 * sin(along * 9. + a * 2.), tongue = max(max(abs(length(q) - B) - .12, abs(rho * sin(b)) - wide), max(-along - .15, along - 2.35));
      float h = clamp(.5 + .5 * (tongue - cup) / .3, 0., 1.), skin = mix(tongue, cup, h) - .3 * h * (1. - h); if (skin * .7 < d.x) { bool inner = cup < tongue ? r < 3.2 : length(q) > B; d = vec2(skin * .7, inner ? 14. : 12.); } return d;
    }
    // A ray only asks for the things whose ball it goes through.
    bool gLamp, gNeck, gShip, gFruit, gStick, gMoon, gTape, gClips;
    bool ball(vec3 o, vec3 d, vec3 c, float r, inout float f, inout float g) { vec3 u = o - c; float b = dot(u, d), h = b * b - dot(u, u) + r * r; if (h < 0.) return false; h = sqrt(h); if (h - b < 0.) return false; f = min(f, -b - h); g = max(g, h - b); return true; }
    vec2 things(vec3 p) {
      vec2 d = vec2(1e3, 0.);
      // lamp: a round flat head on a neck
      if (gLamp || gNeck) { vec3 q = p - lampAt; if (neck > .5) d = pick(d, vec2(disc(q + lampDir * .55, lampDir, 3.1, .45) - .06, 10.)); d = pick(d, vec2(disc(q, lampDir, 3.2, .12), 11.)); if (neck > .5) { vec3 b = lampAt - lampDir * 1.2, m = vec3(b.x, b.y - 4., b.z - 2.2); d = pick(d, vec2(min(rod(p, b, m, .42), rod(p, m, vec3(b.x, 1., b.z - 2.2), .42)), 10.)); d = pick(d, vec2(disc(p - vec3(b.x, .6, b.z - 2.2), vec3(0, 1, 0), 5., .5) - .1, 10.)); } }
      // stapler
      if (gShip) { vec3 q = p - SHIP; q /= .55; q.y -= .5 * sin(time * 1.1); float c = .05 * sin(time * 1.1 + 1.); q.xy = vec2(q.x + c * q.y, q.y - c * q.x); float s = length(q) - 9.; if (s > 1.) d = pick(d, vec2(s * .55, 9.)); else {
        float base = rbox(q - vec3(0, -.2, 0), vec3(7.2, .32, 1.5), .25), up = q.y - .80 + (q.x + 6.) * -.05; vec3 r = vec3(q.x - .2, up, q.z); float arm = rbox(r, vec3(6.7, .62, 1.05 - .1 * r.y), .45), hinge = rbox(q - vec3(5.9, .9, 0), vec3(1.2, 1.35, 1.3), .5), nose = rbox(q - vec3(-6.1, .5, 0), vec3(.55, .6, .7), .12); 
        d = pick(d, vec2(min(min(base, arm), min(hinge, nose)) * .55, 9.)); } }
      // planet, moon, and what holds them up
      if (gFruit) d = pick(d, fruit(p));
      if (gStick || gMoon) { d = pick(d, vec2(rod(p, FRUIT - vec3(0, 3., 0), vec3(FRUIT.x, 1., FRUIT.z), .16), 16.)); vec3 q = p - vec3(FRUIT.x, .7, FRUIT.z); d = pick(d, vec2((length(q * vec3(1, 1.5, 1.1)) - 1.7 + .25 * sin(q.x * 2.1) * sin(q.z * 2.7 + 1.)) * .6, 16.));
        q = p - MOON; vec3 n = normalize(vec3(-.35, .12, 1)); float h = disc(q, n, .62, .16) - .05; vec3 e = normalize(cross(vec3(.3, 1, 0), n)); h = max(h, -(max(abs(dot(q, e)) - .035, .13 - dot(q, n)))); d = pick(d, vec2(h, 15.)); d = pick(d, vec2(rod(p, MOON, MOON + (MOON - SPACE) * .3846, .05), 16.)); }
      // a roll of tape, lying
      if (gTape) { vec3 q = p - vec3(-20, 1.2, 31); float l = length(q.xz); d = pick(d, vec2(max(rbox(vec3(l - 3.6, q.y, 0), vec3(1., 1.2, 1.), .06), abs(q.y) - 1.2), 17.)); }
      // two clips that hold the card up
      if (gClips) for (int s = -1; s <= 1; s += 2) { vec3 q = p - vec3(float(s) * 15.5, 1.1, 22); float up = clamp((q.y + 1.1) / 2.6, 0., 1.); d = pick(d, vec2(max(rbox(q, vec3(1.6, 1.25, 1.35 * (1. - up) + .22), .1), -rbox(q + vec3(0, .25, 0), vec3(1.7, 1.2, 1.15 * (1. - up) + .1), .05)) * .8, 6.)); vec3 h = q - vec3(0, 1.1, 1.0); h.yz = vec2(h.y * .8 - h.z * .6, h.y * .6 + h.z * .8); float ring = abs(length(max(abs(h.xy - vec2(0, .8)) - vec2(.35, .55), 0.)) - .35); d = pick(d, vec2(length(vec2(ring, h.z)) - .085, 10.)); }
      return d;
    }
    void stuff(vec3 o, vec3 d, int steps, inout Hit hit) {
      float f = 1e9, g = 0.; bool all = show < .5;
      gLamp = ball(o, d, lampAt, 3.8, f, g); gNeck = neck > .5 && show != 2. && ball(o, d, vec3(lampAt.x, lampAt.y * .5, lampAt.z - 1.5), 9.5, f, g); gShip = (all || show == 2.) && ball(o, d, SHIP, 5.4, f, g);
      gFruit = gStick = gMoon = false; if (all || show == 3.) { gFruit = ball(o, d, FRUIT, peel > .5 ? 8.4 : 3.7, f, g); gStick = ball(o, d, vec3(FRUIT.x, 7., FRUIT.z), 8., f, g); gMoon = ball(o, d, MOON + (MOON - SPACE) * .19, 6.5, f, g); }
      gTape = all && ball(o, d, vec3(-20, 1.2, 31), 5., f, g); gClips = all && ball(o, d, vec3(0, 1.5, 22), 18.5, f, g) && (ball(o, d, vec3(-15.5, 1.5, 22.5), 3., f, g) || ball(o, d, vec3(15.5, 1.5, 22.5), 3., f, g));
      if (g <= 0.) return; float t = max(f, 2e-3), far = min(min(hit.far, 330.), g); for (int i = 0; i < steps && t < far; i++) { vec3 p = o + d * t; vec2 w = things(p); if (w.x < 4e-4 + t * 4e-5) { const vec2 E = vec2(1, -1) * .012; vec3 n = normalize(E.xyy * things(p + E.xyy).x + E.yyx * things(p + E.yyx).x + E.yxy * things(p + E.yxy).x + E.xxx * things(p + E.xxx).x); hit = Hit(t, n, int(w.y + .5)); return; } t += w.x; }
    }
    const vec2 WIN = vec2(12., 5.02); const float WINZ = 22.;
    float curl(vec2 u) { return .24 + .010 * u.y * u.y + .9 * pow(max(abs(u.y) - 3.6, 0.) / 3., 2.) + .10 * sin(u.x * .7 + u.y * .5) + .05 * sin(u.y * 1.7 + 1.); }
    const vec3 SLIP = vec3(39, 0, 33); const float SLIPA = -.06;
    vec2 slip(vec2 q) { q -= SLIP.xz; float c = cos(SLIPA), s = sin(SLIPA); return vec2(q.x * c + q.y * s, -q.x * s + q.y * c); }
    Hit meet(vec3 o, vec3 d, int steps) {
      Hit hit = Hit(1e4, vec3(0), 0); box(o, d, vec3(-105, -3, -48), vec3(105, 0, 48), 1, hit); { float f = (-60. - o.z) / d.z; if (f > 1e-3 && f < hit.far) hit = Hit(f, vec3(0, 0, 1), 2); f = (-74. - o.y) / d.y; if (f > 1e-3 && f < hit.far) hit = Hit(f, vec3(0, 1, 0), 18); }
      box(o, d, vec3(cardX - 47., 0, -42.3), vec3(cardX + 47., 41, -42), 3, hit); if (show != 1.) box(o, d, vec3(47, 0, -30.3), vec3(103, 37, -30), 4, hit);
      if (show < .5) { float f = (WINZ - o.z) / d.z; vec3 p = o + d * f; vec2 q = abs(p.xy - vec2(0, winy)); if (f > 1e-3 && f < hit.far && abs(p.x) < 20. && p.y > 0. && p.y < 19.5 && (q.x > WIN.x || q.y > WIN.y)) hit = Hit(f, vec3(0, 0, sign(-d.z)), 5); 
        vec2 a = slip(o.xz), b = slip(o.xz + d.xz) - a; vec3 lo = vec3(-4, 0, -5.8), hi = vec3(4, 3.2, 5.8), O = vec3(a.x, o.y, a.y), D = vec3(b.x, d.y, b.y); float g; if (slab(O, D, lo, hi, f, g)) { f = max(f, 1e-3); g = min(g, hit.far); float w = (g - f) / 24., t = f, y = O.y + D.y * t - curl((O + D * t).xz); for (int i = 0; i < 24; i++) { t += w; float z = O.y + D.y * t - curl((O + D * t).xz); if (y * z < 0.) { t -= w * z / (z - y); vec2 u = (O + D * t).xz; const float E = .05; vec3 n = normalize(vec3(curl(u - vec2(E, 0)) - curl(u + vec2(E, 0)), 2. * E, curl(u - vec2(0, E)) - curl(u + vec2(0, E)))); hit = Hit(t, n, 7); break; } y = z; } } }
      stuff(o, d, steps, hit);
      if (show < 1.5) paper(o, d, steps * 2, hit);
      if (show < .5 || show > 1.5 && show < 2.5) water(o, d, steps, hit);
      // threads that hold the wool, seen only from the eye
      if (steps == 90 && neck > .5 && peel < .5) for (int k = 0; k < 5; k++) { vec2 u = o.xz - WOOL[k].xz; float A = dot(d.xz, d.xz), t = -dot(u, d.xz) / A; if (t > 0. && t < hit.far && o.y + d.y * t > WOOL[k].y && length(u + d.xz * t) < .035) hit = Hit(t, normalize(vec3(-d.x, 0, -d.z)), 19); }
      return hit;
    }

    // ---- what falls where
    const vec3 TUBE = vec3(-105, 105, 50);
    vec3 beam(vec3 p) { vec3 l = lampAt - p; float r = dot(l, l), c = max(dot(-normalize(l), lampDir), 0.); return lampCol * pow(c, .6) / (1. + r / 480.); }
    vec3 direct(vec3 p, vec3 n, bool shade, int steps) {
      vec3 sum = vec3(0), q = p + n * .012; vec3 a = normalize(cross(lampDir, vec3(.1, 1, .2))), b = cross(lampDir, a); float r = sqrt(rnd()) * 2.9, w = rnd() * 2. * PI; vec3 to = lampAt + lampDir * .16 + (a * cos(w) + b * sin(w)) * r - q; float far = length(to); vec3 l = to / far; float c = dot(n, l);
      if (c > 0. && dot(l, lampDir) < 0.) { Hit h; h.is = 0; h.far = 1e4; if (shade) h = meet(q, l, steps); if (h.is == 0 || h.is == 11 || h.far > far - .3) sum += beam(p) * c; }
      if (room > .01) { vec3 t = TUBE + vec3((rnd() - .5) * 130., 0, (rnd() - .5) * 60.) - q; far = length(t); l = t / far; c = dot(n, l); if (c > 0.) { Hit h; h.is = 0; h.far = 1e4; if (shade) h = meet(q, l, steps); if (h.far > far) sum += room * vec3(.98, 1.05, 1.0) * c * sqrt(max(l.y, 0.)) * 1.45; } }
      return sum;
    }
    vec3 air(vec3 d) { return room * vec3(.27, .31, .315) * (.55 + .45 * d.y) + fill * (1. - .5 * room) * (.7 + .3 * d.y); }
    // From far off, for light that has bounced once.
    vec3 rough(int is) { return is == 1 ? vec3(.47, .62, .56) : is == 2 ? vec3(.66, .64, .60) : is == 3 ? vec3(.05, .13, .34) : is == 4 || is == 5 || is == 8 ? vec3(.02) : is >= 20 || is == 7 ? vec3(.80, .79, .76) : is == 12 ? vec3(.85, .27, .02) : is == 13 ? vec3(.9, .36, .04) : is == 18 ? vec3(.12) : vec3(.3); }
    vec3 card(vec3 p) { vec2 q = (p.xy - vec2(lampAt.x, lampAt.y - 1.)) * vec2(.72, 1.); float r = length(q); return spill * (tint * exp(-r / 6.) * 2.2 + tint * vec3(.75, .55, .62) * exp(-r / 17.) * .55 + vec3(.030, .075, .19) * (1.1 - .012 * p.y)); }

    vec3 through = vec3(1), mist = vec3(0);
    float thick(vec3 p) { float y = max(p.y - .3, 0.); float w = noise3(vec3(p.x * .11 - time * .35, p.y * .3 - time * .1, p.z * .13 + time * .12)) * .65 + noise3(p * vec3(.33, .6, .36) + vec3(-time * .6, 0, 3.)) * .35; return fog * (exp(-y / 2.6) * smoothstep(.28, .75, w) * .10 + exp(-y / 14.) * .0042); }
    float wool(vec3 p, int k) { vec3 q = p - WOOL[k], e = q / WIDE[k]; float f = noise3(p * vec3(.42, .55, .5) + float(k) * 9.) * .55 + noise3(p * vec3(1.0, 1.2, 1.1)) * .28 + noise3(p * vec3(2.6, 2.9, 2.6)) * .17; e.y *= e.y < 0. ? 1.5 : 1.; return smoothstep(.0, .34, 1. - dot(e, e) * .95 + (f - .56) * 2.2) * .8; }
    void clouds(vec3 o, vec3 d, float far) {
      if (show > 1.5) return;
      for (int k = 0; k < 5; k++) { vec3 u = (o - WOOL[k]) / WIDE[k] / 1.25, v = d / WIDE[k] / 1.25; float A = dot(v, v), B = dot(u, v), C = dot(u, u) - 1., D = B * B - A * C; if (D < 0.) continue; D = sqrt(D); float f = (-B - D) / A, g = min((-B + D) / A, far); if (g <= f || f < 0.) continue;
        const int N = 12; float w = (g - f) / float(N), j = rnd(), t = 1.; vec3 sum = vec3(0);
        for (int i = 0; i < N && t > .02; i++) { vec3 p = o + d * (f + (float(i) + j) * w); float x = wool(p, k); if (x < .01) continue; float s = 1. - exp(-x * w * .9); vec3 l = normalize(lampAt - p); float z = 0.; for (int q = 0; q < 3; q++) z += wool(p + l * (.4 + float(q) * .8 + rnd() * .5), k); vec3 r = lampAt - p;
          vec3 c = lampCol / (1. + dot(r, r) / 480.) * (exp(-z * .9) * .62 + .10 * exp(-z * .2)) * vec3(1., .86, .74) + fill * 1.7 * (.75 + .25 * (p.y - WOOL[k].y) / WIDE[k].y); if (room > .01) { vec3 m = normalize(TUBE - p); float y = wool(p + m * .9, k) + wool(p + m * 2., k); c += room * (vec3(.40, .45, .44) + vec3(.9, .95, .9) * exp(-y * .6)); } sum += t * s * c; t *= 1. - s; }
        mist = mist * t + sum; through *= t; }
    }
    void veil(vec3 o, vec3 d, float far) {
      float f = 0., g; if (d.z > -.05 || fog < .01) return; f = max(0., (24. - o.z) / d.z); g = min(far, (-41. - o.z) / d.z); if (d.y < 0.) g = min(g, -o.y / d.y); if (g <= f) return;
      const int N = 9; float w = (g - f) / float(N), j = rnd(); float t = 1.; int k = int(rnd() * float(N)); vec3 sum = vec3(0);
      for (int i = 0; i < N; i++) { vec3 p = o + d * (f + (float(i) + j) * w); float s = 1. - exp(-thick(p) * w); vec3 c = vec3(.10, .15, .27) * .55 * spill;
        if (i == k) { vec3 l = lampAt - p; float r = length(l), m = dot(d, l / r); Hit h = Hit(1e4, vec3(0), 0); paper(p, l / r, 60, h); if (h.far > r) c += float(N) * beam(p) * (.10 + .9 * pow(max(m, 0.), 7.)) * .42; }
        sum += t * s * c; t *= 1. - s; }
      mist = sum; through = vec3(t);
    }
    float turn = 0., dic = -1.;
    void ray() {
      if (dic < 0.) dic = rnd(); turn += 1.; vec4 e = fract(dic * vec4(1., 7.3, 3.1, 5.7) + turn * vec4(.6180340, .7548777, .5698403, .3247180));
      vec2 s = (at + (e.yz - .5) * 1.3 / vec2(1920, 1080)) * 2. - 1.; s.y = -s.y; float w = textureLod(words, at, 0.).r * over;
      if (bars > .5 && abs(s.y) > .7443) { glow = vec3(0); hint = 0.; far = 5.; return; }
      vec3 d = normalize(ahead + right * s.x * tan2 * 16. / 9. + up * (s.y + shift) * tan2), o = eye;
      if (lens.x > 0.) { float a = rnd() * 2. * PI, r = sqrt(rnd()) * lens.x; vec3 f = eye + d * lens.y / dot(d, ahead); o = eye + (right * cos(a) + up * sin(a)) * r; d = normalize(f - o); }
      through = vec3(1); mist = vec3(0);
      Hit hit = meet(o, d, 90); vec3 p = o + d * hit.far, v = -d; int is = hit.is; far = min(hit.far, 900.); veil(o, d, hit.far); clouds(o, d, hit.far);
      float pane = 0.; if (glass > .5) { float f = (WINZ - o.z) / d.z; vec3 q = o + d * f; vec2 u = (q.xy - vec2(0, winy)) / WIN.x * vec2(1, -16. / 9.) * .5 + .5; if (f > 0. && f <= hit.far + .1 && abs(q.x) < WIN.x && abs(q.y - winy) < WIN.y) pane = textureLod(onGlass, u, 0.).r; }
      vec3 n = hit.n; float gloss = 0., rgh = .05, thin = 0.; vec3 lit = vec3(0);
      if (is == 4 && show > 2.5) hit.n = n = vec3(0, 0, 1);
      if (is == 0) { glow = air(d); }
      else if (is == 11) { lit = lampCol * 1.6 * tint / max(tint.r, .01); }
      else if (is == 1) { float g = noise(p.xz * 40.); paint = vec3(.47, .62, .56) * (.97 + .05 * noise(p.xz * .3) + .03 * g); gloss = .25; rgh = .12; if (n.y < .5) paint = vec3(.40, .27, .16) * (.8 + .4 * noise(vec2(p.x * .5, p.y * 14.))); }
      else if (is == 2) { paint = vec3(.70, .665, .62) * (.95 + .08 * fbm(p.xy * .04)); n = normalize(n + .05 * vec3(noise(p.xy * 3.) - .5, noise(p.xy * 3. + 9.) - .5, 0)); }
      else if (is == 3) { paint = vec3(.045, .125, .345) * (.92 + .16 * noise(p.xy * 9.)); lit = card(p) * (1. - .75 * room); vec2 c = vec2(abs(p.x - cardX) - 44.8, p.y - 38.8); if (abs(dot(c, vec2(.7, .7))) < 1.1 && abs(dot(c, vec2(.7, -.7))) < 4.) { paint = vec3(.72, .64, .42); lit *= .5; } }
      else if (is == 4) { paint = (show > 2.5 ? vec3(.0006, .0007, .0011) : vec3(.007, .0075, .010)) * (.8 + .4 * noise(p.xy * 7.)); vec2 g = floor(p.xy / 1.5), c = .15 + .7 * vec2(hash(g + 3.), hash(g + 40.)); float h = hash(g + 9.), r = .022 + .075 * pow(hash(g + 77.), 7.); if (h < .62 && textureLod(words, at, 5.).r < .004) lit = mix(vec3(.75, .85, 1.1), vec3(1.2, .95, .7), hash(g + 5.)) * smoothstep(r * 1.25, r * .75, length((fract(p.xy / 1.5) - c) * 1.5)) * (.5 + 1.6 * hash(g + 21.)) * 1.3; }
      else if (is == 5) { paint = vec3(.016, .016, .018) * (.8 + .4 * noise(p.xy * 6.)); if (d.z > 0.) paint = vec3(.4, .36, .3); }
      else if (is == 6) { paint = vec3(.02); gloss = .6; rgh = .1; }
      else if (is == 7) { vec2 u = slip(p.xz); vec3 r = textureLod(receipt, (u + vec2(4, 5.8)) / vec2(8, 11.6), 0.).rgb; paint = vec3(.93, .925, .90) * (.98 + .04 * noise(p.xz * 30.)) * mix(vec3(.006, .006, .012), vec3(1), r.r); vec2 j[3] = vec2[3](vec2(3.0, 5.25), vec2(-3.25, 4.55), vec2(-2.75, 5.0)); for (int k = 0; k < 3; k++) { float z = length(u - j[k]) + .05 * noise(u * 5.) , R = k == 0 ? .42 : k == 1 ? .27 : .12; paint *= mix(vec3(1), vec3(1., .80, .48), smoothstep(R, R - .04, z) * (.55 + .45 * smoothstep(R - .13, R - .02, z))); } if (dot(n, d) > 0.) n = -n; thin = .25; }
      else if (is == 8) { paint = vec3(.006, .008, .012); gloss = 1.; rgh = .09; }
      else if (is == 9) { paint = vec3(.60, .035, .03); gloss = .7; rgh = .06; if (p.y - SHIP.y < .05) paint = vec3(.05); }
      else if (is == 10) { paint = vec3(.72, .72, .70); gloss = .3; }
      else if (is == 12) { vec3 q = p - FRUIT; vec2 u = vec2(atan(q.z, q.x) * 3.4, q.y * 1.2); vec3 h = vec3(0); float pit = 0.; for (int k = 0; k < 2; k++) { float z = k == 0 ? .16 : .10; vec3 g = q / z + float(k) * 7., i = floor(g), b = fract(g) - .35 - .3 * vec3(hash(i.xy + i.z * 7.1), hash(i.yz + i.x * 3.7), hash(i.zx + i.y * 5.3)); float r = .24 + .2 * hash(i.xz + i.y * 9.), m = smoothstep(r, 0., length(b)); pit = max(pit, m * (k == 0 ? 1. : .6)); h += b * m * (k == 0 ? 2.6 : 1.4); }
        n = normalize(n + (h - n * dot(n, h)) * .6 + .10 * (vec3(noise(u * 1.3), noise(u * 1.3 + 5.), noise(u * 1.3 + 9.)) - .5)); float big = fbm(u * .8 + 4.); paint = mix(vec3(.84, .175, .006), vec3(.90, .27, .012), big) * (1. - .28 * pit) * (.94 + .1 * noise(u * 14.)); paint = mix(paint, vec3(.42, .42, .06), .35 * smoothstep(2.6, 3.4, q.y + big)); gloss = room > .5 || peel > .5 ? .4 : .02; rgh = .42; }
      else if (is == 13) { vec3 q = p - FRUIT; float a = atan(q.z, q.x) + .25; float w = 2. * PI / 10., a2 = mod(a - 2. * w + PI, 2. * PI) - PI, cut = min(abs(sin(a2)), abs(sin(2. * w - a2))) * length(q.xz), out2 = length(q), y = q.y * 1.12; bool face = abs(a2 - w) < PI * .5 && cut < .09;
        float string = pow(1. - abs(2. * noise(vec2(a * 5. + 1.6 * noise(vec2(y * 1.3, a * 2.)), y * .7)) - 1.), 9.) * .8 + pow(1. - abs(2. * noise(vec2(a * 9. + 3., y * 1.7 + 2. * noise(vec2(a * 4., y)))) - 1.), 14.) * .5, seam = exp(-abs((fract(a / w + .5) - .5) * w) * length(q.xz) * 11.);
        paint = mix(vec3(.88, .22, .008), vec3(.88, .30, .022), noise(vec2(a * 3., y * 1.4))); if (face) { float ray = noise(vec2(atan(q.y, length(q.xz) - 3.4) * 16., 1.)) * .6 + noise(vec2(atan(q.y, length(q.xz) - 3.4) * 41., 4.)) * .4; paint = mix(vec3(.96, .40, .03), vec3(.95, .60, .16), ray); paint = mix(paint, vec3(.93, .80, .58), smoothstep(2.72, 2.95, out2 * 1.04) * .8); string = 0.; seam = 0.; }
        paint = mix(paint, vec3(.94, .82, .62), clamp(string * .55 + seam * .5, 0., .75)); gloss = .35; rgh = .2; thin = .7; }
      else if (is == 14) { vec3 q = p - FRUIT; paint = vec3(.92, .80, .58) * (.86 + .2 * noise(q.xy * 6. + q.z * 5.)); n = normalize(n + .08 * (vec3(noise(q.xy * 9.), noise(q.yz * 9.), noise(q.zx * 9.)) - .5)); }
      else if (is == 15) { paint = vec3(.90, .90, .88) * (.95 + .08 * noise((p.xy) * 60.)); }
      else if (is == 16) { paint = p.y < 2.4 ? vec3(.30, .48, .66) : vec3(.62, .46, .26); }
      else if (is == 17) { float l = length(p.xz - vec2(-20, 31)); paint = l < 2.95 ? vec3(.55, .42, .28) : vec3(.74, .66, .44) * (.9 + .1 * noise(vec2(l * 60., 1.))); gloss = .4; }
      else if (is == 19) paint = vec3(.75);
      else if (is == 18) paint = vec3(.10, .11, .12);
      else if (is >= 20) { int k = is - 20; n = paperN(k, p.xz); if (dot(n, d) > 0.) n = -n; vec2 u = own(k, p.xz); vec3 ink = textureLod(invoice, u / (A4 * 2.) + .5, 0.).rgb; if (k == 1 || k == 4 || k == 7) ink = textureLod(invoice, vec2(.5) - u / (A4 * 2.), 0.).rgb; if (k == 2 || k == 0) ink = vec3(1); paint = vec3(.86, .855, .84) * (.985 + .03 * noise(p.xz * 22.)) * mix(vec3(.12, .13, .18), vec3(1), ink); thin = .55; }
      facing = n;
      if (is != 0 && is != 11) {
        hint = dot(direct(p, n, false, 0), vec3(.33));
        vec3 got = direct(p, n, true, 55), l = normalize(n + sphere() * .999); Hit next = meet(p + n * .012, l, 40);
        if (next.is < 1) got += air(l); else if (next.is != 11) { vec3 q = p + n * .012 + l * next.far; vec3 m = next.is >= 20 ? paperN(next.is - 20, q.xz) : next.n; if (dot(m, l) > 0.) m = -m; got += rough(next.is) * (direct(q, m, true, 40) + air(m)) + (next.is == 3 ? card(q) * (1. - .75 * room) : vec3(0)); if (next.is >= 20) got += rough(20) * .3 * vec3(1., .78, .52) * direct(q, -m, false, 0); }
        // thin paper lets some light through from behind
        if (thin > 0.) { vec3 b = direct(p, -n, true, 55); got += thin * (is == 13 ? vec3(1.2, .5, .12) : vec3(1., .74, .46)) * b * .55; }
        light = got;
        if (gloss > 0.) { vec3 m = normalize(n + sphere() * rgh * .5), r = reflect(d, m); if (dot(r, n) > 0.) { float f = .04 + .96 * pow(clamp(1. - dot(m, v), 0., 1.), 5.); Hit h = meet(p + n * .02, r, 40); vec3 c = air(r); vec3 q = p + r * h.far; if (h.is == 11) c = min(lampCol * 9., vec3(60.)); else if (h.is == 3) c = card(q) * (1. - .75 * room) + rough(3) * room * .6; else if (h.is > 0) c = rough(h.is) * (direct(q, h.is >= 20 ? vec3(0, 1, 0) : h.n, false, 0) * .6 + air(h.n)); if (room > .01 && h.far > 140. && r.y > 0.) { vec3 z = p + r * (150. - p.y) / r.y - TUBE; if (abs(z.x) < 65. && abs(fract(z.z / 30.) - .5) < .12 && abs(z.z) < 30.) c += room * 9.; } lit += gloss * f * c; } }
      }
      glow = is == 0 ? glow : lit; paint *= through; glow = glow * through + mist;
      // the words, on the glass or on the film
      if (pane > w) { w = pane; glow = mix(glow, vec3(.93, .90, .84) * mix(1.05, .35, room) / expo, w); } else glow = mix(glow, ink / expo, w); paint *= 1. - w; hint += 4. * w;
    }
    vec3 finish(vec3 v) {
      vec2 px = at * vec2(1920, 1080), c = at - .5; v *= expo * (1. - .55 * dot(c, c)); v = v * (2.51 * v + .03) / (v * (2.43 * v + .59) + .14); v = pow(clamp(v, 0., 1.), vec3(1. / 2.2));
      float g = dot(v, vec3(.3, .6, .1)); v = mix(vec3(g), v, .92); if (bars > .5 && abs(at.y - .5) > .3722) return vec3(.012); g = hash(px * .73 + seed * 91.7) + hash(floor(px / 2.) + seed * 37.1) - 1.; return .016 + .968 * (v + g * .028 * (.25 + 2.4 * v * (1. - v)));
    }`, { few: 6, many: 16 });
const gl = canvas.getContext("webgl2"); if (!gl.getExtension("OES_texture_float_linear")) throw new Error("this card cannot smooth fractions");
const keep = (w, h, inside, format, data) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, format, gl.FLOAT, data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
const sheetsA = keep(NW, ND, gl.RGBA32F, gl.RGBA, four(layers.slice(0, 4))), sheetsB = keep(NW, ND, gl.RGBA32F, gl.RGBA, four(layers.slice(4))), sea = keep(SEAMAP.n, SEAMAP.n, gl.R32F, gl.RED, bag);

// ---------------------------------------------------------------- the shots

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
const TAN = 12 / 26, EPIC = "Big Caslon", PLAIN = "Helvetica Neue";
const big = (text, y, size, gap) => [text, 960, y, `500 ${size}px ${EPIC}`, "center", gap];
const LIFT = .5, TWO = [big("FOR TWO EUROS", 345, 126, 26), big("A TERABYTE A MONTH", 440, 56, 22)];
// The tube catches, thinks again, and is there.
const tubes = (t) => t < LIGHT ? 0 : t < LIGHT + .1 ? .3 : t < LIGHT + .3 ? .04 : mix(.72, 1, soft(ramp(t, LIGHT + .3, LIGHT + 1)));
function shot(t) {
  // In every shot the same lamp is the sun; between the shots somebody has carried it, and the blue card, along the table.
  const base = { eye: [0, 7, 48], to: [0, 7, -10], shift: LIFT, tan: TAN, lamp: [9, 9, -33], lampTo: [0, 5, 20], col: [6.4, 4.0, 2.1], tint: [1, .50, .20], fill: [.045, .070, .125], card: 0, spill: 1, fog: 1, room: 0, show: 1, neck: 0, peel: 0, bars: 1, over: 1, glass: 0, lens: [0, 50], expo: 1, words: [], plate: [], ink: [.93, .90, .84] };
  if (t < SEA) { const p = t / SEA; return { ...base, eye: [mix(-1.6, 1.2, p), 7.2, mix(50, 46, p)], to: [mix(-.6, .6, p), 7.2, -10], lamp: [9, mix(6.6, 9.6, p), -33], words: [big("BOXROOM", 355, 164, 40), big("CLOUD STORAGE", 455, 56, 24)] }; }
  if (t < PLANET) { const p = (t - SEA) / (PLANET - SEA); return { ...base, show: 2, eye: [mix(-65, -62.5, p), 9, 34], to: [mix(-64, -62, p), 9, -20], shift: -.14, tan: .385, lamp: [-72, mix(7.6, 8.4, p), -39], lampTo: [-62, 0, 20], col: [4.4, 5.0, 6.0], tint: [.55, .72, 1], fill: [.012, .018, .032], card: -62, spill: .42, fog: .5, words: [big("EVERY FILE", 330, 150, 34)] }; }
  if (t < AGAIN) { const p = (t - PLANET) / (AGAIN - PLANET); return { ...base, show: 3, eye: [70.2, 18.6, mix(5.4, 6.6, p)], to: [mix(70.7, 71.1, p), 18.6, -5], shift: .62, lamp: [52, 28, -23], lampTo: [70, 17, -5], col: [9, 7.8, 6.6], fill: [.001, .0012, .002], fog: 0, spill: 0, words: [big("FOR EVER", 380, 150, 34)] }; }
  if (t < BILL) {
    const p = slow(ramp(t, BACK, THERE)), on = t >= LIGHT ? 1 : 0, tube = tubes(t), creep = ramp(t, LIGHT + .5, BILL) ** 2, eye = mix([0, 7, 48], [4, mix(62, 60, creep), mix(176, 169, creep)], p), to = mix([0, 7, -10], [0, 17, -4], p);
    return { ...base, eye, to, shift: LIFT * (1 - p), neck: 1, lamp: [9, mix(9.6, 11.5, p), -33], fog: mix(1, .35, p), fill: mix([.045, .070, .125], [.012, .017, .03], p), room: tube, show: 0, bars: t < BACK ? 1 : 0, over: on, glass: 1, expo: mix(mix(1, 1.15, p), .74, clamp(tube * 1.6)), plate: TWO, ink: [.02, .02, .03], words: t >= LIGHT + .5 ? [["This film cost 58 cents. The rest went on the servers.", 110, 140, `500 66px ${PLAIN}`]] : [] };
  }
  if (t < LUNCH) return { ...base, show: 0, neck: 0, room: .62, bars: 0, over: 0, shift: 0, fog: 0, eye: [39.1, 9.6, mix(33.1, 38.37, slow(ramp(t, ROLL, STOP)))], to: [38.9, 0, mix(30.1, 35.37, slow(ramp(t, ROLL, STOP)))], tan: .46, lens: [.12, 9.9], lamp: [9, 13, 4], lampTo: [39, 0, 33], col: [5.4, 3.9, 2.6], expo: .74 };
  const p = (t - LUNCH) / (stage.duration - LUNCH); return { ...base, show: 3, peel: 1, eye: [mix(74, 74.4, p), 21.5, mix(17.5, 18.5, p)], to: [74.9, 16.6, -5], shift: 0, lamp: [48, 29, 10], lampTo: [70, 17, -5], col: [4.6, 4.2, 3.8], fill: [.003, .0035, .005], fog: 0, spill: 0, words: [["The planet was lunch.", 1190, 500, `500 64px ${PLAIN}`], ...(t < LUNCH + 1.7 ? [] : [["BOXROOM", 1190, 610, `500 62px ${EPIC}`, "left", 13], ["€2 a terabyte a month", 1190, 672, `400 42px ${PLAIN}`]])] };
}
stage.draw((t) => {
  // When the light goes on, the sea stops rolling and the ship stops bobbing: it is a bag and a stapler.
  const s = shot(t), ahead = unit(s.to.map((x, i) => x - s.eye[i])), right = unit(cross(ahead, [0, 1, 0])), up = cross(right, ahead); say(s.words, pen); say(s.plate, etch);
  if (t >= BILL && t < LUNCH) for (const [line, y] of printed) if (t < ROLL ? y < 5.4 : t >= STOP && y > 5.4) stage.says(line);
  film({ sheetsA, sheetsB, bag: sea, invoice, receipt, words, onGlass: plate, ink: s.ink, fill: s.fill, shift: s.shift, winy: 7 + LIFT * TAN * 9 / 16 * 26, neck: s.neck, lie: SHEETS.flatMap(({ at, turn }) => [...at, Math.cos(turn), Math.sin(turn)]), eye: s.eye, right, up, ahead, lampAt: s.lamp, lampDir: unit(s.lampTo.map((x, i) => x - s.lamp[i])), lampCol: s.col, tint: s.tint, lens: s.lens, tan2: s.tan * 9 / 16,
    seed: Math.floor(t * stage.fps + .01) % 997, time: Math.min(t, LIGHT), room: s.room, fog: s.fog, glass: s.glass, over: s.over, bars: s.bars, show: s.show, peel: s.peel, cardX: s.card, expo: s.expo, spill: s.spill });
  gl.finish(); if (gl.isContextLost()) throw new Error("the graphics card went away");
  const dot = new Uint8Array(4); gl.readPixels(960, 540, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (dot[3] === 0) throw new Error("a frame came out empty");
});

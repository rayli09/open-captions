const W = 1920, H = 1080, TAU = Math.PI * 2, { sin, cos, min, max, floor, abs, hypot, exp, sqrt, round } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], p)) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((x) => x / l); };
const less = (a, b) => a.map((x, i) => x - b[i]), dice = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;

// ---------------------------------------------------------------- the story, and its times

const SAID = ["Don\u2019t mention the boat", "She knows about the boat", "It was a lovely boat", "Well, I sold the boat"];
const FACE = "Cochin", NEW = 4.4, APRIL = 10.6, PLAN = 14.0, JUNE = 17.6, OTHER = 20.6;

// ---------------------------------------------------------------- the ring. A size is the way round the inside, in millimetres: ISO 8653

const WIDE = 5.7, THICK = 1.7, SIZE = 54, BIG = 62, CAP = 1.95, BEAD = .40;   // mm
const inner = (size) => size / TAU;

// What is cut into the wall, unrolled: R, how far a point lies inside a letter (.5 is its edge, RANGE mm to either side); B, when the pen comes by: which letter, counted in fours, and how far on in it.
const PX = 4096, BAND = 4.0, RANGE = .22;
function reach(inside, w, h) {                            // distance to the nearest point that is on, exactly: Felzenszwalb and Huttenlocher
  const far = 1e9, d = new Float32Array(w * h), n = max(w, h), f = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1), out = new Float32Array(n), who = new Int32Array(w * h), from = new Int32Array(n), keep = new Int32Array(n);
  for (let i = 0; i < w * h; i++) { d[i] = inside[i] ? 0 : far; who[i] = i; }
  const pass = (start, step, count) => {
    for (let i = 0; i < count; i++) { f[i] = d[start + i * step]; keep[i] = who[start + i * step]; }
    let k = 0; v[0] = 0; z[0] = -far; z[1] = far;
    for (let q = 1; q < count; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = far; }
    for (let q = 0, k = 0; q < count; q++) { while (z[k + 1] < q) k++; const r = v[k]; out[q] = (q - r) ** 2 + f[r]; from[q] = keep[r]; }
    for (let q = 0; q < count; q++) { d[start + q * step] = out[q]; who[start + q * step] = from[q]; }
  };
  for (let x = 0; x < w; x++) pass(x, w, h);
  for (let y = 0; y < h; y++) pass(y * w, 1, w);
  return { d, who };
}
function engraved(text, size, mark = String(size)) {
  const per = PX / size, w = PX, h = round(BAND * per), sheet = new OffscreenCanvas(w, h), c = sheet.getContext("2d", { willReadFrequently: true });
  const em = CAP / .70 * per, base = h / 2 + CAP * per * .42;
  c.font = `italic bold ${em}px ${FACE}`; c.textBaseline = "alphabetic"; c.fillStyle = "#fff"; c.fontKerning = "normal";
  const long = c.measureText(text).width, left = w / 2 - (long + 1.1 * per) / 2;
  if ((long / per + 1.1 + 4) > size) throw new Error(`"${text}" is ${(long / per).toFixed(1)} mm long: too much for size ${size}`);
  const letters = [...text].map((ch, i) => { const x = left + c.measureText(text.slice(0, i)).width; return { ch, x, end: left + c.measureText(text.slice(0, i + 1)).width }; });
  const got = new Uint8Array(w * h), order = new Float32Array(w * h), path = [];
  // Each letter by itself, so that the pen can walk through it: from its first corner on, as water would run along the stroke.
  letters.forEach(({ ch, x, end }, n) => {
    path.push([]); if (ch === " ") return;
    c.clearRect(0, 0, w, h); c.fillText(ch, x, base);
    const x0 = max(0, floor(x - em * .3)), x1 = min(w, floor(end + em * .3)), bw = x1 - x0, bits = c.getImageData(x0, 0, bw, h).data, on = (i) => bits[i * 4 + 3] > 127;
    const step = new Int32Array(bw * h).fill(-1); let from = [], last = 0, seen = 0, all = 0; for (let i = 0; i < bw * h; i++) if (on(i)) all++;
    while (seen < all) {
      let first = -1; for (let a = 0; a < bw && first < 0; a++) for (let y = h - 1; y >= 0; y--) if (on(y * bw + a) && step[y * bw + a] < 0) { first = y * bw + a; break; }
      from = [first]; step[first] = last;
      while (from.length) { const next = []; let sx = 0, sy = 0; for (const i of from) { seen++; const a = i % bw, y = floor(i / bw); sx += a; sy += y;
          for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = a + p, Y = y + q, j = Y * bw + X; if (X >= 0 && Y >= 0 && X < bw && Y < h && on(j) && step[j] < 0) { step[j] = last + 1; next.push(j); } } }
        // The pen itself is where most of the metal gives way: the point of this front nearest to where it was.
        const was = path[n].at(-1); let best = from[0], near = 1e9; const mx = sx / from.length, my = sy / from.length;
        for (const i of from) { const a = i % bw, y = floor(i / bw), e = was ? hypot(a + x0 - was[0], y - was[1]) + .35 * hypot(a - mx, y - my) : hypot(a - mx, y - my); if (e < near) { near = e; best = i; } }
        path[n].push([best % bw + x0, floor(best / bw)]); last++; from = next; }
    }
    for (let i = 0; i < bw * h; i++) if (on(i)) { const j = floor(i / bw) * w + i % bw + x0; got[j] = 1; order[j] = (n % 4 + .98 * step[i] / last) / 4; }
  });
  const small = 1.05 * per; c.clearRect(0, 0, w, h); c.font = `bold ${small}px ${FACE}`; const at = left + long + 3.4 * per; c.fillText(mark, at, base - .1 * per);
  { const a = c.getImageData(0, 0, w, h).data; for (let i = 0; i < w * h; i++) if (a[i * 4 + 3] > 127) got[i] = 1; }
  const out = reach(got, w, h), into = reach(got.map((v) => 1 - v), w, h), pic = c.createImageData(w, h);
  const box = new Float32Array(w * h); for (let i = 0; i < w * h; i++) box[i] = order[out.who[i]];
  // The distances come from square points and have steps in them; five points' mean takes them out, or the light would find each one.
  let field = new Float32Array(w * h); for (let i = 0; i < w * h; i++) field[i] = clamp((sqrt(into.d[i]) - sqrt(out.d[i])) / per, -RANGE, RANGE);
  for (const step of [1, w, 1, w]) { const f = new Float32Array(field); for (let i = 3 * w; i < w * (h - 3); i++) f[i] = (field[i - 2 * step] + field[i - step] + field[i] + field[i + step] + field[i + 2 * step]) / 5; field = f; }
  for (let i = 0; i < w * h; i++) { const d = field[i]; pic.data[i * 4] = clamp(.5 + d / RANGE / 2) * 255; pic.data[i * 4 + 2] = box[i] * 255; pic.data[i * 4 + 3] = 255; }
  c.putImageData(pic, 0, 0);
  const mm = (x, y) => [x / per - size / 2, (h / 2 - y) / per];
  return { sheet, size, w, h, got, letters: letters.map(({ x, end }) => [x / per - size / 2, end / per - size / 2]), path: path.map((p) => p.map(([x, y]) => mm(x, y))), stop: mm(left + long + .55 * per, base - BEAD * .8 * per) };
}
const CUT = SAID.map((s, i) => engraved(s, i < 3 ? SIZE : BIG));
// One picture for the change: R the old letters, G the new ones, B the way of the pen through the new ones.
function pair(a, b) {
  const c = new OffscreenCanvas(a.w, a.h).getContext("2d"), p = a.sheet.getContext("2d").getImageData(0, 0, a.w, a.h), q = b.sheet.getContext("2d").getImageData(0, 0, a.w, a.h);
  for (let i = 0; i < p.data.length; i += 4) { p.data[i + 1] = q.data[i]; p.data[i + 2] = q.data[i + 2]; }
  c.putImageData(p, 0, 0); return c.canvas;
}
const PAIR = [pair(CUT[0], CUT[1]), pair(CUT[1], CUT[2]), pair(CUT[2], CUT[2])];

// ---------------------------------------------------------------- light thrown by the ring on the floor: sun counted ray by ray, once for each place it lies in

const AREA = 64, CELLS = 640;                             // mm, points
function thrown(sun, rings) {
  const sum = new Float32Array(CELLS * CELLS), any = dice(77), s = unit(sun), each = AREA / CELLS, rays = 700000;
  const flat = unit([s[2], 0, -s[0]]), up = cross(s, flat);
  for (const { at, size, turn, cut } of rings) {
    const r = inner(size), out = r + THICK;
    const one = 2 * out * WIDE / (rays / 2) / each / each;                   // sunlight carried by one ray, over a cell, on a wall standing upright
    for (let i = 0; i < rays; i++) {
      const inside = i & 1, R = inside ? r : out, a = any() * TAU, y = any() * WIDE, n = [sin(a), 0, cos(a)];
      const j = [any() - .5, any() - .5], d = unit(s.map((x, k) => -x + (flat[k] * j[0] + up[k] * j[1]) * .022));
      const face = (d[0] * n[0] + d[2] * n[2]) * (inside ? 1 : -1); if (face <= 0) continue;
      const p = [n[0] * R, y, n[2] * R];
      if (inside) {                                       // did it come in over the rim?
        const b = p[0] * d[0] + p[2] * d[2], l = d[0] ** 2 + d[2] ** 2, back = 2 * b / l; if (y - d[1] * back < WIDE) continue;
        let u = (a - turn) / TAU; u -= floor(u + .5); const X = floor((u + .5) * cut.w), Y = floor(cut.h / 2 - (y - WIDE / 2) * cut.w / size); if (Y > 0 && Y < cut.h && cut.got[Y * cut.w + X]) continue;
      }
      const lean = (y / WIDE - .5) * (inside ? .05 : .16) + (any() - .5) * (inside ? .05 : .01), m = unit([n[0] * (inside ? -1 : 1), lean, n[2] * (inside ? -1 : 1)]);
      let k = 2 * (d[0] * m[0] + d[1] * m[1] + d[2] * m[2]), e = [d[0] - k * m[0], d[1] - k * m[1], d[2] - k * m[2]], q = p, power = one * face * Math.PI * .5 * .9;
      for (let hop = 0; hop < 3 && e[1] < 0; hop++) {
        const f = -q[1] / e[1], g = [q[0] + e[0] * f, q[2] + e[2] * f];
        if (!inside || hypot(...g) < r) { const X = floor((g[0] + at[0]) / each + CELLS / 2), Z = floor((g[1] + at[1]) / each + CELLS / 2); if (X >= 0 && Z >= 0 && X < CELLS && Z < CELLS) sum[Z * CELLS + X] += power; break; }
        const b = q[0] * e[0] + q[2] * e[2], l = e[0] ** 2 + e[2] ** 2, c = q[0] ** 2 + q[2] ** 2 - r * r, w = (-b + sqrt(max(0, b * b - l * c))) / l;   // once more round the wall
        q = [q[0] + e[0] * w, q[1] + e[1] * w, q[2] + e[2] * w]; const o = unit([-q[0], 0, -q[2]]), v = 2 * (e[0] * o[0] + e[2] * o[2]); e = [e[0] - v * o[0], e[1], e[2] - v * o[2]]; power *= .9;
      }
    }
  }
  const c = new OffscreenCanvas(CELLS, CELLS).getContext("2d"), pic = c.createImageData(CELLS, CELLS);
  for (let i = 0; i < CELLS * CELLS; i++) { pic.data[i * 4] = sqrt(clamp(sum[i] / 8)) * 255; pic.data[i * 4 + 3] = 255; }
  c.putImageData(pic, 0, 0); return c.canvas;
}

const SOAP = [64, 43];
const stamp = (() => { const c = new OffscreenCanvas(512, 330).getContext("2d"); c.fillStyle = "#000"; c.fillRect(0, 0, 512, 330); c.fillStyle = "#fff"; c.font = `bold 112px ${FACE}`; c.textAlign = "center"; c.filter = "blur(3px)"; c.fillText("SOAP", 256, 200); return c.canvas; })();

// ---------------------------------------------------------------- the picture

const LOOK = /* glsl */`
    uniform sampler2D cut, cut2, spots, stamp;
    uniform vec3 eye, eye2, right, up, ahead, right2, ahead2, sun, warm, bead[2], bead2; uniform mat3 lay[2]; uniform vec4 ring[2], drop[16], soap, foam[14]; uniform vec4 basin; uniform vec3 bars;
    uniform float tan2, lens, focus, roll, nib, spill, seed, bright; uniform vec2 mark[27], turnsoap;
    const float PI = 3.14159265, WIDE = ${WIDE}, THICK = ${THICK}, BAND = float(${BAND}), RANGE = ${RANGE}, BEAD = float(${BEAD});
    const vec3 GREEN = vec3(.21, .034, .105);             // what a millimetre of the soap takes away
    uniform vec3 GLAZE;

    int own_ = -1; float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }

    // ---- the room, as far as it is not here: tiles, a window over them, a garden, and the dark of the room behind us
    vec3 garden(vec3 d) {
      vec2 p = vec2(d.x, d.y) / max(.05, d.z); float leaf = noise(p * 5. + 3.) * .6 + noise(p * 11.) * .4;
      vec3 green = mix(vec3(.16, .33, .13), vec3(.60, .82, .38), smoothstep(.25, .8, leaf));
      return mix(green, vec3(1.25, 1.36, 1.42) * 1.5, smoothstep(.75, 1.35, p.y + .5 * (leaf - .5))) * mix(vec3(1), warm, .5);
    }
    vec3 world(vec3 o, vec3 d) {
      const float BACK = 125., SILL = 92.;
      if (d.z > .01) {
        float t = (BACK - o.z) / d.z; vec3 p = o + d * t; float blur = 1.2 + .004 * t;
        float in_ = smoothstep(-blur, blur, p.y - SILL) * smoothstep(-blur, blur, 330. - abs(p.x - 20.)) * smoothstep(-blur, blur, 620. - p.y);
        vec2 q = vec2(p.x - 14., p.y - SILL + 60.); vec2 g = abs(fract(vec2(q.x / 74., q.y / 74.)) - .5) * 74.; vec2 id = floor(q / 74.);
        float gap = smoothstep(35.4, 36.4 , max(g.x, g.y));
        vec3 tile = mix(vec3(.86, .87, .84) * (.90 + .14 * hash(id)), vec3(.42, .46, .47), gap) * (.62 + .22 * smoothstep(0., 90., p.y));
        float bars = smoothstep(5., 5. + 2. * blur, abs(p.x + 60.)) * smoothstep(5., 5. + 2. * blur, abs(p.y - 330.));
        vec3 wall = p.y > SILL - 2. ? vec3(.58, .62, .63) * .7 : tile; if (p.y > SILL - 7. && p.y < SILL) wall = vec3(.85, .87, .85);
        return mix(wall, mix(vec3(.66, .70, .71) * .55, garden(d), bars), in_);
      }
      // Behind the camera: a pale room in its own shade, with an open door, darker. Metal needs something dark to mirror.
      float h = d.y; vec3 c = mix(vec3(.20, .20, .205), vec3(.42, .43, .43), smoothstep(-.1, .9, h));
      c = mix(c, vec3(.045, .05, .055), smoothstep(.10, .06, abs(d.x / max(.05, -d.z) - .25) - .22) * smoothstep(1.15, 1.05, h / max(.05, -d.z)));
      return c;
    }

    // ---- the things
    float box2(vec2 q, vec2 b, float r) { q = abs(q) - b + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
    float band(vec3 p, float R) { return box2(vec2(length(p.xz) - R - THICK * .5, p.y - WIDE * .5), vec2(THICK, WIDE) * .5, .52); }
    float meetRing(int k, vec3 o, vec3 d, float far) {
      vec3 a = lay[k] * (o - ring[k].xyz), b = lay[k] * d; float R = ring[k].w, O = R + THICK;
      // Only within the can that holds it.
      vec3 c = a - vec3(0, WIDE * .5, 0); float m = dot(c, b), q = dot(c, c) - (O * O + WIDE * WIDE * .25) - .1, s = m * m - q; if (s < 0.) return 1e9;
      s = sqrt(s); float t = max(0., -m - s), end = min(far, -m + s);
      for (int i = 0; i < 56 && t < end; i++) { float e = band(a + b * t, R); if (e < .0015) return t; t += e; }
      return 1e9;
    }
    float ball(vec3 o, vec3 d, vec3 c, float r) { vec3 e = o - c; float b = dot(e, d), q = b * b - dot(e, e) + r * r; if (q < 0.) return 1e9; float t = -b - sqrt(q); return t > 0. ? t : 1e9; }
    vec3 bar(vec3 p) { p -= vec3(soap.x, soap.w * .5, soap.y); return vec3(turnsoap.x * p.x + turnsoap.y * p.z, p.y, -turnsoap.y * p.x + turnsoap.x * p.z); }
    float soapy(vec3 p) {
      p = bar(p); float thin = soap.w, re = min(thin * .48, 8.), e = box2(p.xz, vec2(float(${SOAP[0] / 2}), float(${SOAP[1] / 2})) - (22. - thin) * .2, 17.); vec2 w = vec2(e, abs(p.y) - thin * .5 ) + re;
      return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - re;
    }
    float meetSoap(vec3 o, vec3 d, float far) {
      if (soap.w < .1) return 1e9;
      vec3 c = o - vec3(soap.x, soap.w * .5, soap.y); float m = dot(c, d), s = m * m - dot(c, c) + 1700.; if (s < 0.) return 1e9; s = sqrt(s); float t = max(0., -m - s), end = min(far, -m + s);
      for (int i = 0; i < 40 && t < end; i++) { float e = soapy(o + d * t); if (e < .01) return t; t += e; }
      return 1e9;
    }
    vec3 soapUp(vec3 p) { vec2 e = vec2(.05, 0); return normalize(vec3(soapy(p + e.xyy) - soapy(p - e.xyy), soapy(p + e.yxy) - soapy(p - e.yxy), soapy(p + e.yyx) - soapy(p - e.yyx))); }
    float bowl(vec3 p) { float a = p.y, b = basin.w - length(p - vec3(basin.x, basin.w * .42, basin.y)), k = 16., h = max(k - abs(a - b), 0.) / k; return max(a, b) + h * h * k * .25; }
    float meetFloor(vec3 o, vec3 d) {
      if (d.y > -1e-4 || o.y < 0.) return 1e9; float t = -o.y / d.y; vec3 p = o + d * t;
      if (length(p.xz - basin.xy) > basin.w + 14.) return t;
      for (int i = 0; i < 50; i++) { float e = bowl(o + d * t); if (e < .02) return t; t += e; }
      return t;
    }
    vec3 floorUp(vec3 p) { if (length(p.xz - basin.xy) > basin.w + 14.) return vec3(0, 1, 0); vec2 e = vec2(.1, 0); return normalize(vec3(bowl(p + e.xyy) - bowl(p - e.xyy), bowl(p + e.yxy) - bowl(p - e.yxy), bowl(p + e.yyx) - bowl(p - e.yyx))); }

    // The window's own shadow: two bars, and a branch outside.
    float pane(vec3 p) { vec2 f = normalize(sun.xz), g = vec2(f.y, -f.x), q = vec2(dot(p.xz - sun.xz / sun.y * p.y, g), dot(p.xz - sun.xz / sun.y * p.y, f)) - bars.xy;
      float a = smoothstep(2.6, 5.2, abs(q.x)) * smoothstep(2.6, 5.2, abs(q.x - 44.)) * smoothstep(2.6, 5.2, abs(q.y - 30.));
      return a * mix(1., smoothstep(.30, .52, noise(q * .055 + bars.z) * .7 + noise(q * .13 + 9.) * .3), bars.z < -9. ? 0. : .55); }
    vec3 reaches(vec3 p, vec3 d) {                          // how much of the sun gets here, and in which colour
      if (meetRing(0, p, d, 1e3) < 1e8 || meetRing(1, p, d, 1e3) < 1e8) return vec3(0);
      vec3 c = vec3(pane(p)); float t = meetSoap(p, d, 1e3);
      if (t < 1e8) { vec3 a = p + d * t; float l = .3; for (int i = 0; i < 12; i++) { float e = -soapy(a + d * l); if (e < .02) break; l += e; } c *= exp(-l * GREEN * 1.2) * .62; }
      for (int i = 0; i < 16; i++) if (i != own_ && drop[i].z > .1) { float r = drop[i].z, h = drop[i].w, R = (r * r + h * h) / 2. / h; vec3 e = p - vec3(drop[i].x, h - R, drop[i].y); float b = dot(e, d); if (-b < 0.) continue; float m = sqrt(max(0., dot(e, e) - b * b)); vec3 at_ = p - d * b; if (m < R && at_.y > 0. ) { float w = m / R; c *= mix(.5, 1.9, exp(-w * w * 9.)); } }
      return c;
    }
    vec3 lace(vec2 p) { vec2 q = p / float(${AREA}) + .5; if (q != clamp(q, 0., 1.)) return vec3(0); float v = textureLod(spots, q, 0.).r; return v * v * 8. * warm * vec3(1, .985, .96) * spill * .8; }
    float under(vec2 p) { float a = 1.; for (int k = 0; k < 2; k++) if (ring[k].w > 1.) a *= mix(.85, 1., smoothstep(ring[k].w * .7, ring[k].w + 5., length(p - ring[k].xz))); return a; }
    vec3 tint(int k) { return k == 0 ? vec3(.945, .955, .96) : vec3(1., .755, .47); }
    vec3 ringUp(int k, vec3 q) {                            // in the ring's own place
      float l = length(q.xz), R = ring[k].w; vec2 e = vec2(l - R - THICK * .5, q.y - WIDE * .5), w = abs(e) - vec2(THICK, WIDE) * .5 + .52, n;
      if (w.x > 0. && w.y > 0.) n = normalize(w) * sign(e); else n = w.x > w.y ? vec2(sign(e.x), .10 * e.y / WIDE) : vec2(0, sign(e.y));
      return normalize(vec3(q.x / l * n.x, n.y, q.z / l * n.x));
    }

    // What a ray sees that comes off something shiny: rougher sums than for what the camera sees itself.
    vec3 seen(vec3 o, vec3 d) {
      vec3 k = vec3(1);
      for (int b = 0; b < 4; b++) {
        float t = meetFloor(o, d), s; int id = 0;
        for (int r = 0; r < 2; r++) { s = meetRing(r, o, d, t); if (s < t) { t = s; id = 1 + r; } }
        s = meetSoap(o, d, t); if (s < t) { t = s; id = 3; }
        if (t > 1e8) return k * world(o, d);
        vec3 p = o + d * t;
        if (id == 0) { vec3 n = floorUp(p); vec3 c = GLAZE * (warm * bright * max(0., dot(n, sun)) * reaches(p + n * .02, sun) + vec3(.27, .285, .30) * under(p.xz) + lace(p.xz)); return k * c; }
        if (id == 3) { vec3 n = soapUp(p); return k * (vec3(.02, .20, .075) * (.4 + .9 * max(0., dot(n, sun))) + .05); }
        vec3 q = lay[id - 1] * (p - ring[id - 1].xyz), n = transpose(lay[id - 1]) * ringUp(id - 1, q);
        k *= tint(id - 1) * .96; d = reflect(d, n); o = p + n * .01;
      }
      return k * .25;
    }

    // ---- the letters
    float deep(int k, vec2 a, out float ink) {              // a, in mm: along the wall, up the wall
      vec2 q = vec2(a.x / (ring[k].w * 2. * PI) + .5, .5 - a.y / BAND); ink = 0.; if (q.y < 0. || q.y > 1.) return 0.;
      vec4 c = k == 0 ? textureLod(cut, q, 0.) : textureLod(cut2, q, 0.); float d;
      if (k == 0) {
        float old = (c.r - .5) * 2. * RANGE, new_ = (c.g - .5) * 2. * RANGE, gone = smoothstep(roll - .25, roll + .25, a.x) * (roll > -50. ? step(a.x, ${(CUT[0].stop[0] + 1).toFixed(2)}) : 1.), done = 0.;
        if (nib > 0.) { for (int i = 0; i < 27; i++) if (a.x >= mark[i].x && a.x < mark[i].y) { int four = int(c.b * 3.999), own = i + (four - i % 4 + 5) % 4 - 1; done = smoothstep(0., .08, nib - float(own) - (c.b * 4. - float(four)) / .98); break; } if (nib > 26.5) done = 1.; }
        float a1 = smoothstep(-.02, .15, old) * (1. - gone), a2 = smoothstep(-.02, .15, new_) * done; ink = max(a1, a2); return ink * .15;
      }
      ink = smoothstep(-.02, .15, (c.r - .5) * 2. * RANGE); return ink * .15;
    }

    bool wrong(vec3 v) { uvec3 b = floatBitsToUint(v) & 0x7f800000u; return any(equal(b, uvec3(0x7f800000u))); }   // no number: told by its bits, since a fast compiler thinks that cannot be
    void thing(vec3 o, vec3 d, float t, int id, int which, float lag, vec2 dice2, vec3 ball0);
    void ray() {
      float lag = fract(chance() * .02 + float(stage_ray) * .618034 + hash(gl_FragCoord.xy + 7.));
      vec2 dice1 = fract(vec2(hash(gl_FragCoord.xy + 1.3), hash(gl_FragCoord.xy * 1.7 + 9.1)) + float(stage_ray) * vec2(.7548777, .5698403));
      vec2 dice2 = fract(vec2(hash(gl_FragCoord.xy + 21.3), hash(gl_FragCoord.xy * 1.3 + 39.1)) + float(stage_ray) * vec2(.5698403, .7548777));
      vec2 s = (vec2(at.x, 1. - at.y) - .5 + (vec2(chance(), chance()) - .5) / vec2(1920., 1080.)) * vec2(16. / 9., 1.) * 2. * tan2;
      vec3 from = mix(eye, eye2, lag), ahead_ = normalize(mix(ahead, ahead2, lag)), right_ = normalize(mix(right, right2, lag)), up_ = cross(ahead_, right_), d = normalize(ahead_ + right_ * s.x + up_ * s.y);
      float turn_ = dice1.x * 2. * PI, r_ = sqrt(dice1.y) * lens; vec3 aim = from + d * (focus / dot(d, ahead_)), o = from + (right_ * cos(turn_) + up_ * sin(turn_)) * r_; d = normalize(aim - o);
      vec3 ball0 = mix(bead[0], bead2, lag);

      float t = meetFloor(o, d), u; int id = t < 1e8 ? 1 : 0;
      for (int k = 0; k < 2; k++) if (ring[k].w > 1.) { u = meetRing(k, o, d, t); if (u < t) { t = u; id = 10 + k; } u = ball(o, d, k == 0 ? ball0 : bead[1], BEAD); if (u < t) { t = u; id = 20 + k; } }
      u = meetSoap(o, d, t); if (u < t) { t = u; id = 3; }
      int which = 0; for (int i = 0; i < 16; i++) if (drop[i].z > .1) { float r = drop[i].z, h = drop[i].w, R = (r * r + h * h) / 2. / h; u = ball(o, d, vec3(drop[i].x, h - R, drop[i].y), R); if (u < t && (o + d * u).y > 0.) { t = u; id = 4; which = i; } }
      far = min(t, 400.); vec3 p = o + d * t; own_ = -1; thing(o, d, t, id, which, lag, dice2, ball0);
      // Foam: skins with nothing in them, so the ray goes on, and leaves a little of itself at each.
      float clear_ = 1.; vec3 shine = vec3(0);
      for (int i = 0; i < 14; i++) if (foam[i].w > 0.) { vec3 e = o - foam[i].xyz; float b = dot(e, d), r = foam[i].w, q = b * b - dot(e, e) + r * r; if (q < 0.) continue; q = sqrt(q);
        for (int j = 0; j < 2; j++) { float u = -b + (j == 0 ? -q : q); vec3 a = o + d * u; if (u > t || u < 0. || a.y < 0.) continue; vec3 n = (a - foam[i].xyz) / r; float c = min(1., abs(dot(d, n))), F = .055 + .80 * pow(1. - c, 3.2), h = 9. + 5. * n.y + 1.3 / (.25 + c);
          vec3 oil = .62 + .38 * cos(h + vec3(0, 2.1, 4.2)); vec3 m = reflect(d, j == 0 ? n : -n); shine += clear_ * F * oil * world(a, m) * 1.15 + clear_ * smoothstep(.996, .999, dot(m, sun)) * 5. * warm; clear_ *= 1. - F * .8; } }
      light *= clear_; glow = min(glow * clear_ + shine, 12.);
      if (wrong(light)) light = vec3(0); if (wrong(glow)) glow = vec3(.3); if (wrong(facing)) facing = vec3(0, 1, 0); if (wrong(paint)) paint = vec3(0); if (wrong(vec3(far, hint, 0))) { far = 20.; hint = 0.; }
    }

    void thing(vec3 o, vec3 d, float t, int id, int which, float lag, vec2 dice2, vec3 ball0) {
      vec3 p = o + d * t;

      if (id == 0) { glow = world(o, d); facing = -d; return; }
      if (id == 1) {
        vec3 n = floorUp(p); facing = n;
        vec2 w = p.xz * .06; vec3 m = normalize(n + .004 * vec3(noise(w) - .5, 0, noise(w + 40.) - .5) + .0016 * vec3(noise(p.xz * .7) - .5, 0, noise(p.xz * .7 + 9.) - .5));
        paint = GLAZE * (1. - .035 * smoothstep(.74, .86, noise(p.xz * 1.1 + 5.)) * noise(p.xz * 5.));
        // The sun, a little wide; then one ray somewhere into the half room above.
        vec3 a = normalize(cross(sun, vec3(0, 0, 1))), b = cross(sun, a), l = normalize(sun + (a * cos(dice2.x * 6.2832) + b * sin(dice2.x * 6.2832)) * sqrt(dice2.y) * .016);
        light = warm * bright * max(0., dot(n, sun)) * reaches(p + n * .02, l) + lace(p.xz);
        float r2 = sqrt(dice2.y), f2 = dice2.x * 2. * PI + 1.; vec3 tx = normalize(cross(n, vec3(0, .01, 1))), ty = cross(n, tx), v = normalize(tx * r2 * cos(f2) + ty * r2 * sin(f2) + n * sqrt(1. - dice2.y));
        vec3 q = p + n * .02; float near = 1e9; int what = 0; for (int k = 0; k < 2; k++) if (ring[k].w > 1.) { float e = meetRing(k, q, v, 60.); if (e < near) { near = e; what = 1 + k; } } float e = meetSoap(q, v, 90.); if (e < near) { near = e; what = 3; }
        light += what == 0 ? min(world(q, v), 1.4) * .52 : what == 3 ? vec3(.03, .30, .12) : tint(what - 1) * .20;
        float F = .04 + .96 * pow(1. - clamp(-dot(d, m), 0., 1.), 5.); glow = F * seen(p + n * .01, reflect(d, m)); hint = dot(lace(p.xz), vec3(.3)) * .8;
        return;
      }
      if (id == 4) {                                        // a drop: dark on the side of the sun, bright on the other
        float r = drop[which].z, h = drop[which].w, R = (r * r + h * h) / 2. / h; vec3 c = vec3(drop[which].x, h - R, drop[which].y), n = normalize(p - c); facing = n;
        vec3 w = refract(d, n, 1. / 1.333); float s_ = p.y / max(.05, -w.y); vec2 q = p.xz + w.xz * s_, e = (q - c.xz) / r; float side = dot(e, -normalize(sun.xz)), rim = dot(e, e);
        own_ = which; vec3 lit = warm * bright * sun.y * reaches(vec3(q.x, h + .1, q.y), sun) * (.42 + 2.4 * smoothstep(.15, .72, side) * smoothstep(1.25, .8, rim)) + .27 * under(q) * (1. - .35 * rim) + lace(q);
        float F = .02 + .98 * pow(1. - clamp(-dot(d, n), 0., 1.), 5.); glow = GLAZE * vec3(.97, 1., .995) * lit * (1. - F) + F * seen(p + n * .01, reflect(d, n)) + smoothstep(.9985, .9995, dot(reflect(d, n), sun)) * 14. * warm * reaches(p + n * .05, sun);
        return;
      }
      if (id == 3) {
        vec3 n = soapUp(p), q = bar(p); facing = n; vec2 st = vec2(q.x, -q.z) / vec2(48., 31.) + .5; float worn = smoothstep(4., 21., soap.w);
        if (n.y > .5 && st == clamp(st, 0., 1.)) { vec2 e = vec2(.004, 0); float g = 1.1 * worn; n = normalize(n - g * .5 * vec3(-1, 0, 0) * (textureLod(stamp, st + e, 0.).r - textureLod(stamp, st - e, 0.).r) - g * .5 * vec3(0, 0, 1) * (textureLod(stamp, st + e.yx, 0.).r - textureLod(stamp, st - e.yx, 0.).r)); }
        float cut_ = n.y > .5 && st == clamp(st, 0., 1.) ? textureLod(stamp, st, 0.).r * worn : 0.; n = normalize(n + .018 * (vec3(noise(q.xz * .35), noise(q.xz * .35 + 7.), noise(q.xz * .35 + 17.)) - .5));
        float F = .035 + .965 * pow(1. - clamp(-dot(d, n), 0., 1.), 5.); vec3 r = refract(d, n, 1. / 1.47); float l = .2;
        for (int i = 0; i < 24; i++) { float e = -soapy(p + r * l); if (e < .015) break; l += e; }
        vec3 out_ = p + r * l, body = vec3(0); float down = soap.w - out_.y;
        vec3 end = r.y < 0. ? GLAZE * (warm * bright * sun.y * exp(-soap.w * 1.5 * GREEN) * .8 + .30 * exp(-soap.w * GREEN)) : world(out_, r) * .8;
        body = end * exp(-l * GREEN);
        for (int i = 0; i < 3; i++) { float a = (float(i) + lag) / 3. * l; vec3 m = p + r * a; float g = .2; for (int j = 0; j < 7; j++) { float e = -soapy(m + sun * g); if (e < .05) break; g += e; } body += l / 3. * .0075 * exp(-(a + g) * GREEN) * (warm * bright * .8 + .25); }
        body = mix(body, vec3(.16, .42, .24) * (warm * bright * max(0., dot(n, sun)) * reaches(p + n * .05, sun) + .35), .22) * (1. - .38 * cut_); glow = body * (1. - F) + F * 1.4 * seen(p + n * .02, reflect(d, n)); return;
      }
      if (id >= 20) {
        vec3 n = normalize(p - (id == 20 ? ball0 : bead[1])); facing = n; float F = .06 + .94 * pow(1. - clamp(-dot(d, n), 0., 1.), 5.);
        glow = vec3(.012, .36, .135) * (warm * bright * max(0., dot(n, sun)) * reaches(p + n * .02, sun) * .8 + .55 + .35 * n.y) + F * seen(p + n * .01, reflect(d, n)) + smoothstep(.985, .995, dot(reflect(d, n), sun)) * 3. * reaches(p + n * .02, sun);
        return;
      }
      int k = id - 10; vec3 q = lay[k] * (p - ring[k].xyz), n = ringUp(k, q), v = lay[k] * d; float l = length(q.xz), R = ring[k].w, ink = 0.; bool wall = l < R + .12 && abs(n.y) < .3;
      vec3 along = normalize(vec3(q.z, 0, -q.x)), T = tint(k) * .97; vec2 a = vec2(atan(q.x, q.z) * R, q.y - WIDE * .5);
      if (wall) {
        const float E = .020; float i0, i1, i2, g = deep(k, a, ink), gx = deep(k, a + vec2(E, 0), i1), gy = deep(k, a + vec2(0, E), i2);
        vec3 m = n; n = normalize(m + 1.15 * (along * (gx - g) + vec3(0, 1, 0) * (gy - g)) / E);
        // Drawn round by a fine cloth: hairlines run along the wall, so what it mirrors is smeared up and down.
        float hair = noise(vec2(a.x * .35, a.y * 60.)) + .5 * noise(vec2(a.x * .9 + 7., a.y * 140.)) - .75, scar = smoothstep(.985, 1., noise(vec2(a.x * 1.1 + a.y * 2., a.y * 23. - a.x * .8 + 11.)));
        n = normalize(n + vec3(0, 1, 0) * (hair * .075 + (dice2.x - .5) * .15 + scar * .15) + along * (dice2.y - .5) * .035);
        T *= mix(vec3(1), vec3(.26, .265, .275), ink);
        // A groove mirrors itself: its upper side looks down into it and goes dark, its lower side looks up and catches the window. Else cut letters look raised.
        float side = clamp((gy - g) / E * .9, -1., 1.); T *= side > 0. ? 1. + 1.6 * side : 1. + .62 * side;
      } else {
        float scar = smoothstep(.90, .98, noise(vec2(a.x * .8 + a.y * 9., a.y * 1.2 - a.x * 6.))); n = normalize(n + vec3(0, 1, 0) * ((noise(vec2(a.x * .5, a.y * 30.)) - .5) * .012 + scar * .03) + along * scar * .03);
      }
      if (dot(n, v) > -.02) n = normalize(n - v * (dot(n, v) + .05));
      vec3 N = transpose(lay[k]) * n; facing = N; glow = T * seen(p + N * .012, reflect(d, N));
      // Straight from the sun: a glint.
      vec3 up2 = reflect(d, N); glow += T * warm * bright * smoothstep(.992, .9995, dot(up2, sun)) * 2.5 * reaches(p + N * .02, sun);
      hint = ink * .6; far += ink * 5.;
    }

    vec3 finish(vec3 c) {
      c *= .80; vec2 q = at - .5; c *= 1. - .30 * dot(q, q);
      c = max(vec3(0), c); c *= 1.12; c = c * (1. + c / 7.) / (1. + c * .60); c = pow(c, vec3(1. / 2.2)); vec3 b = min(c, 1.); c = mix(c, b * b * (3. - 2. * b), .34);
      c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1.02); c = .022 + c * .965;
      vec2 g = gl_FragCoord.xy; float n = hash(g + seed) + hash(floor(g * .5) + seed * 1.7) - 1.; float y = dot(c, vec3(.33));
      return c + n * .020 * (4. * y * (1. - y) * .8 + .2);
    }`;

// ---------------------------------------------------------------- where everything is, at any time

const tilted = (a, by) => { const c = cos(a), s = sin(a), C = cos(by), S = sin(by), k = 1 - C; return [C + c * c * k, s * S, c * s * k, -s * S, C, c * S, c * s * k, -c * S, C + s * s * k]; };   // leaning over the axis (c, 0, s)
const turned = (a) => [cos(a), 0, sin(a), 0, 1, 0, -sin(a), 0, cos(a)];   // columns: turns a place in the room into one in the ring
const times = (A, B) => { const o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(A[r] * B[c * 3] + A[r + 3] * B[c * 3 + 1] + A[r + 6] * B[c * 3 + 2]); return o; };
const onWall = ([u, v], size, turn, at, deep = .10) => { const R = inner(size), a = u / R + turn, r = R - BEAD + deep; return [at[0] + sin(a) * r, v + WIDE / 2, at[1] + cos(a) * r]; };
const wet = (seed, n, own, free) => { const any = dice(seed), out = own.map(([x, z, r]) => [x, z, r, r * (.44 + .14 * any())]); for (let guard = 0; out.length < n && guard < 900; guard++) { const x = -45 + any() * 90, z = -26 + any() * 75, r = .7 + 2.6 * any() ** 2.4; if (free(x, z, r) && out.every((o) => hypot(o[0] - x, o[1] - z) > o[2] + r + .5)) out.push([x, z, r, r * (.42 + .16 * any())]); } while (out.length < 16) out.push([0, 0, 0, 1]); return out.slice(0, 16); };

const PORCELAIN = [.36, .59, .74];
const DAYS = [
  { sun: [-.50, .84, -.20], warm: [1.0, .975, .93], bright: 1.7, soap: [17, 37, 0, 21], lean: -.20, seed: 5, bars: [20, 2, 3], wet: [[-17, 9, 2.6], [-14.5, 15, 1.2], [-22, 3, 1.5], [-12.5, -6, .9]], foam: 8 },
  { sun: [-.40, .80, -.34], warm: [1.0, .97, .92], bright: 1.75, soap: [15, 35, 0, 11], lean: .14, seed: 17, bars: [16, -6, 11], wet: [[-15.5, 4, 1.9], [-19, 12, 3.0], [-13.6, -4, .8]], foam: 5 },
  { sun: [-.40, .80, -.34], warm: [1.0, .97, .92], bright: 1.75, soap: [-37, 25, 0, 11], lean: .10, seed: 23, bars: [-8, 34, 11], wet: [[14, -8, 1.6], [-7, 12, 1.0], [15.5, 5, .7]], foam: 5, plan: 1 },
  { sun: [-.60, .72, -.10], warm: [1.12, .92, .78], bright: 1.9, soap: [23, 32, 0, 4.2], lean: -.32, seed: 41, bars: [-24, 6, 23], wet: [[-16, 6, 2.3], [-13, 13, 1.1], [-20, 14, 1.7], [-15, -5, 3.1], [12.6, -9, 1.0]], foam: 0 },
  { sun: [-.06, .985, -.12], warm: [1.0, .975, .93], bright: 1.5, soap: [17, 37, 0, 21], lean: -.20, seed: 5, bars: [900, -900, -99], wet: [], foam: 6 },   // the first day from close by, with the sun high enough to light the floor in the ring
].map((d, i) => {
  const sun = unit(d.sun), rings = [{ at: [0, 0], size: SIZE, turn: 0, cut: CUT[[0, 1, 1, 2, 0][i]] }]; if (i === 3) rings.push({ at: [26.5, 1.5], size: BIG, turn: .1, cut: CUT[3] });
  const c = cos(d.lean), s = sin(d.lean), any = dice(d.seed * 3), inSoap = (x, z, r) => { const p = [x - d.soap[0], z - d.soap[1]]; return abs(c * p[0] + s * p[1]) < SOAP[0] / 2 + r + 1 && abs(-s * p[0] + c * p[1]) < SOAP[1] / 2 + r + 1; };
  // Foam sits where the soap meets the floor, on the side we see.
  const foam = []; for (let k = 0; k < 14; k++) { if (k >= d.foam) { foam.push(0, 0, 0, 0); continue; } const a = (any() - .62) * SOAP[0] * .55, r = .6 + 1.7 * any() ** 2, y = -SOAP[1] / 2 + (22 - d.soap[3]) * .2 - r * .5; foam.push(d.soap[0] + c * a - s * y, r * .25, d.soap[1] + s * a + c * y, r); }
  return { ...d, sun, rings, foam, lace: thrown(sun, rings), drops: wet(d.seed, 13, d.wet, (x, z, r) => !inSoap(x, z, r) && !(d.plan && z < -9) && rings.every((g) => { const l = hypot(x - g.at[0], z - g.at[1]), R = inner(g.size); return l > R + THICK + r + .6; })) };
});

const camera = (eye, to, wide, lens, focus, roll = 0) => { const ahead = unit(less(to, eye)), r = unit(cross([sin(roll), cos(roll), 0], ahead)), up = cross(ahead, r); return { eye, right: r, up, ahead, tan2: Math.tan(wide / 2 * TAU / 360) * 9 / 16, lens, focus: focus ?? hypot(...less(to, eye)) }; };
const round_ = (a, far, high, at = [0, 0]) => [at[0] + sin(a) * far, high, at[1] - cos(a) * far];

// The full stop is the pen. First it rolls the old letters flat, from the end to the beginning; then it writes, letter by letter.
const ROLL = NEW + .75, FLAT = ROLL + 1.85, WRITE = FLAT + .35, DONE = WRITE + 2.75;
function pen(t) {
  const old = CUT[0], now = CUT[1], left = now.letters[0][0] - .9;
  if (t < ROLL) return { roll: 99, nib: 0, bead: old.stop, letters: now.letters };
  if (t < FLAT) { const p = soft(ramp(t, ROLL, FLAT)), u = mix(old.stop[0], left, p); return { roll: u, nib: 0, letters: now.letters, bead: [u, mix(old.stop[1], .1, min(1, p * 9)) + sin(p * TAU * 7) * .95 * min(1, p * 8, (1 - p) * 8)] }; }
  if (t < WRITE) return { roll: -99, nib: 0, letters: now.letters, bead: [left, mix(.1, now.path[0][0][1], soft(ramp(t, FLAT, WRITE)))] };
  const n = now.letters.length, k = min(n, ramp(t, WRITE, DONE - .12) * n), i = min(n - 1, floor(k)), way = now.path[i], f = k - i;
  let bead; if (way.length) bead = way[min(way.length - 1, floor(f * way.length))]; else { const a = now.path[i - 1].at(-1), b = now.path[i + 1][0]; bead = [mix(a[0], b[0], f), mix(a[1], b[1], f)]; }
  if (t > DONE - .12) { const p = soft(ramp(t, DONE - .12, DONE)); bead = mix(now.path[n - 1].at(-1), now.stop, p); }
  return { roll: -99, nib: k >= n ? 99 : k, bead, letters: now.letters };
}
// A ring that has just been put down: it runs round on its edge, faster and flatter, until it lies.
const REST = .8, settle = (p) => p >= REST ? null : { by: .16 * (1 - p / REST) ** 1.4, a: 2 + 26 * (1 - (1 - p / REST) ** .55) };

const PLANE = 74;                                         // mm across the picture, seen from above
function at(t) {
  if (t < NEW) return { day: DAYS[0], roll: 99, nib: 0, pair: PAIR[0], bead: CUT[0].stop, c: camera(round_(mix(.17, -.04, t / NEW), 19.3, 13.6), [-4.6, 2.6, 2.5], 70, .22, 24.5) };
  if (t < APRIL) {
    const p = pen(t), q = pen(max(NEW, t - .14)), n = pen(t + .14), u = (p.bead[0] + q.bead[0] + n.bead[0]) / 3, near = soft(ramp(t, FLAT - .5, WRITE + .3)), a = (u - 2) / inner(SIZE) * mix(.85, .72, near), r = mix(6.8, 6.2, near);
    return { day: DAYS[4], ...p, pair: PAIR[0], c: camera([-sin(a) * r, 4.5, -cos(a) * r], [sin(a) * 8.6, 2.62, cos(a) * 8.6], 54, .13) };
  }
  if (t < PLAN) { const p = t - APRIL; return { day: DAYS[1], roll: 99, nib: 0, pair: PAIR[1], bead: CUT[1].stop, rock: settle(p), c: camera(round_(mix(.13, .01, p / (PLAN - APRIL)), 17.6, 16.2), [-4.4, 2.4, 2.5], 70, .22, 24.5) }; }
  if (t < JUNE) return { day: DAYS[2], roll: 99, nib: 0, pair: PAIR[1], bead: CUT[1].stop, c: camera([-15, 70, -1.5], [-15, 0, -1.49], 2 * Math.atan(PLANE / 2 / 68) * 360 / TAU, .5, 68) };
  const p = soft(ramp(t, OTHER, OTHER + 1.5));
  return { day: DAYS[3], roll: 99, nib: 0, pair: PAIR[2], bead: CUT[2].stop, rock: settle(t - JUNE), c: camera(round_(mix(.35, -.1, ramp(t, JUNE, stage.duration)), 19.3, 13.8, [mix(0, 26.5, p), 0]), [mix(-4.4, 21.5, p), mix(2.2, 3.7, p), 2.5], 70, .22, 24.5) };
}

const film = document.querySelector("#film"), draw = stage.rays(film, LOOK, { few: 5, many: 16 }), gl = film.getContext("webgl2");
function shoot(t) {
  const a = at(t), b = at(t + (t > ROLL && t < FLAT ? .5 : .25) / stage.fps), { day, c } = a, two = day.rings[1], first = day.rings[0], rock = a.rock ? tilted(a.rock.a, a.rock.by) : null, lift = a.rock ? (inner(SIZE) + THICK) * sin(a.rock.by) : 0, back = a.rock ? tilted(a.rock.a, -a.rock.by) : null, place = (p) => { if (!rock) return p; const q = [p[0] - first.at[0], p[1], p[2] - first.at[1]]; return [0, 1, 2].map((i) => rock[i] * q[0] + rock[i + 3] * q[1] + rock[i + 6] * q[2] + [first.at[0], lift, first.at[1]][i]); };
  draw({ ...c, eye2: b.c.eye, right2: b.c.right, ahead2: b.c.ahead, sun: day.sun, warm: day.warm, bright: day.bright, cut: a.pair, cut2: CUT[3].sheet, spots: day.lace, stamp,
    lay: [...times(turned(first.turn), back ?? turned(0)), ...turned(two?.turn ?? 0)], ring: [first.at[0], lift, first.at[1], inner(SIZE), two?.at[0] ?? 0, two ? 0 : -500, two?.at[1] ?? 0, two ? inner(BIG) : 0],
    bead: [place(onWall(a.bead, SIZE, first.turn, first.at)), two ? onWall(CUT[3].stop, BIG, two.turn, two.at) : [0, -900, 0]], bead2: place(onWall(b.bead, SIZE, first.turn, first.at)), foam: day.foam,
    drop: day.drops, soap: day.soap, turnsoap: [cos(day.lean), sin(day.lean)], basin: [30, -98, 0, 84], bars: [day.bars[0], day.bars[1], day.bars[2] + .16 * sin(t * 1.1) + .07 * sin(t * 2.3 + 1)], GLAZE: PORCELAIN, roll: a.roll, nib: a.nib, spill: a.rock ? 1 - a.rock.by * 5 : 1, seed: floor(t * stage.fps + .01) % 97 + 1,
    mark: Array.from({ length: 27 }, (_, i) => a.letters?.[i] ?? [99, 99]) });
}

const INK = "#10291d", type = document.querySelector("#type").getContext("2d");
const SAYS = [
  { at: 0, till: NEW, x: 104, y: 168, rows: ["Not Aloud"], size: 112, bold: 1, stop: 1 }, { at: 0, till: NEW, x: 108, y: 250, rows: ["A ring that keeps one sentence."], size: 58 },
  { at: NEW + .1, till: FLAT, x: 108, y: 1008, rows: ["Mutter a new one."] }, { at: WRITE, till: APRIL, x: 108, y: 1008, rows: ["The full stop does the writing."] },
  { at: APRIL, till: PLAN, x: 108, y: 160, rows: ["Half a soap later."] },
  { at: PLAN, till: JUNE, x: 0, y: 0, rows: [], own: unrolled },
  { at: JUNE, till: OTHER, x: 108, y: 160, rows: ["One soap later."] },
  { at: OTHER + 2.0, till: 99, x: 108, y: 142, rows: ["Size 62 gets a comma."] }, { at: OTHER + 3.7, till: 99, x: 109, y: 210, rows: ["Not Aloud. Sizes 48 to 70."], size: 46 },
];
function unrolled(t) {
  const mm = W / PLANE, x = 108, y = 968, p = soft(ramp(t, PLAN + .35, PLAN + 1.35)), long = SIZE * mm; type.fillStyle = INK;
  type.fillRect(x, y, round(long * p), 3); for (let i = 0; i <= SIZE; i++) if (i <= SIZE * p) type.fillRect(round(x + i * mm) - 1, y, 2, i % 10 ? 12 : 24);
  if (p >= 1) type.fillRect(round(x + long) - 1, y, 3, 24);
  type.font = `66px ${FACE}`; type.fillText("Size 54 has 54 mm of room.", 108, 800);
  const c = CUT[1], k = CAP / .70 * mm, u = SIZE * p; type.save(); type.beginPath(); type.rect(x, y - 90, long * p, 100); type.clip(); type.font = `italic bold ${k}px ${FACE}`; const at = x + (c.letters[0][0] + SIZE / 2) * mm; type.fillText(SAID[1], at, y - 18); type.fillStyle = "#0c8f4c"; type.beginPath(); type.arc(x + (c.stop[0] + SIZE / 2) * mm, y - 18 - BEAD * mm * .8, BEAD * mm, 0, TAU); type.fill(); type.restore();
}
function say(t) {
  type.clearRect(0, 0, W, H); const now = SAYS.filter((s) => t >= s.at && t < s.till);
  stage.says(now.map((s) => s.own ? "Size 54 has 54 mm of room." : s.rows.join(" ")).join(" ") || "", () => { for (const s of now) { if (s.own) { s.own(t); continue; } const size = s.size ?? 66; type.font = `${s.bold ? "bold" : ""} ${size}px ${FACE}`; type.fillStyle = INK; s.rows.forEach((r, i) => type.fillText(r, s.x, s.y + i * size * 1.18));
    if (s.stop) { type.fillStyle = "#0c8f4c"; type.beginPath(); type.arc(s.x + type.measureText(s.rows[0]).width + size * .15, s.y - size * .085, size * .098, 0, TAU); type.fill(); } } });
}

stage.draw((t) => {
  say(t); shoot(t); gl.finish(); if (gl.isContextLost()) throw new Error("the graphics card has gone");
  const one = new Uint8Array(4); gl.readPixels(W / 2, H / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);   // the darkest place in the film is still a little above black
  if (one[0] + one[1] + one[2] === 0) throw new Error(`nothing was drawn at ${t}`);
});

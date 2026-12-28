const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], p)) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => p * p * (3 - 2 * p), slow = (p) => p * p * p * (p * (6 * p - 15) + 10);

// ---------------------------------------------------------------- the times

// Everything falls on a beat of half a second.
const GO = 1, THERE = 4.5, BACK = 6, DUSK = 7.25, LAMPS = [7.5, 8], SLIDES = [8.5, 11], ABOVE = 13.5, ANSWER = 15;

// ---------------------------------------------------------------- the block

const WORDS = ["FAST", "CHEAP"], PAIRS = [[0, 0], [1, 1], [2, 2], [3, 3], [3, 4]];   // which letter of the one meets which of the other
const TALL = 2.3, WIDE = [1.2, .96], GAP = [.16, .14], STROKE = .34, BASE = .3, WALL = 9.6;
// Letters as strokes: straight ones [x0, y0, x1, y1] and arcs { x, y, from, to } round a centre, in turns from the right, upward.
// Their ends are cut square. w is the letter's width, h its height, and r the radius of its bends.
const r = (w) => (w - STROKE) / 2, S2 = STROKE / 2;
const LETTERS = {
  F: (w, h) => [["bar", 0, 0, STROKE, h], ["bar", 0, h - STROKE, w, h], ["bar", 0, h * .5 - .13, w * .86, h * .5 - .13 + STROKE]],
  A: (w, h) => [["bar", 0, 0, STROKE, h - w / 2], ["bar", w - STROKE, 0, w, h - w / 2], ["arc", w / 2, h - w / 2, r(w), 0, .5], ["bar", 0, h * .36 - S2, w, h * .36 + S2]],
  T: (w, h) => [["bar", 0, h - STROKE, w, h], ["bar", w / 2 - S2, 0, w / 2 + S2, h]],
  C: (w, h) => [["bar", 0, w / 2, STROKE, h - w / 2], ["arc", w / 2, h - w / 2, r(w), 0, .5], ["arc", w / 2, w / 2, r(w), .5, 1], ["bar", w - STROKE, h - w / 2 - .2, w, h - w / 2], ["bar", w - STROKE, w / 2, w, w / 2 + .2]],
  H: (w, h) => [["bar", 0, 0, STROKE, h], ["bar", w - STROKE, 0, w, h], ["bar", 0, h * .5 - S2, w, h * .5 + S2]],
  E: (w, h) => [["bar", 0, 0, STROKE, h], ["bar", 0, h - STROKE, w, h], ["bar", 0, 0, w, STROKE], ["bar", 0, h * .5 - S2, w * .88, h * .5 + S2]],
  P: (w, h) => { const b = h * .56, q = w / 2; return [["bar", 0, 0, STROKE, h], ["bar", 0, h - STROKE, w - q, h], ["bar", 0, h - b, w - q, h - b + STROKE], ["arc", w - q, h - q, r(w), 0, .25], ["arc", w - q, h - b + q, r(w), .75, 1], ["bar", w - STROKE, h - b + q, w, h - q]]; },
  S: (w, h) => { const m = h / 2, q = w / 2, up = m + S2, lo = m - S2; return [["arc", q, h - q, r(w), 0, .5], ["bar", w - STROKE, h - q - .12, w, h - q], ["bar", 0, up + r(w) - S2, STROKE, h - q], ["arc", q, m + r(w), r(w), .5, .75], ["arc", q, m - r(w), r(w), 0, .25], ["bar", w - STROKE, q, w, m - r(w)], ["arc", q, q, r(w), .5, 1], ["bar", 0, q, STROKE, q + .12]]; },
};
// How far a point is from a letter: below nought inside it.
const away = (shape, x, y) => {
  let d = 9;
  for (const [kind, a, b, c, e, f] of shape) {
    if (kind === "bar") { const u = Math.abs(x - (a + c) / 2) - (c - a) / 2, v = Math.abs(y - (b + e) / 2) - (e - b) / 2; d = Math.min(d, Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0)); }
    else {
      const u = x - a, v = y - b, long = Math.hypot(u, v), mid = (e + f) * Math.PI, half = (f - e) * Math.PI; let turn = Math.atan2(v, u) - mid; turn = Math.abs(turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI)));
      // Beyond its ends an arc is a square cut, seen from there.
      if (turn < half) d = Math.min(d, Math.abs(long - c) - S2, 9);
      else for (const s of [e, f]) { const ca = Math.cos(s * 2 * Math.PI), sa = Math.sin(s * 2 * Math.PI), along = u * ca + v * sa, off = Math.abs(-u * sa + v * ca), m = Math.max(Math.abs(along - c) - S2, 0); d = Math.min(d, Math.max(Math.hypot(m, off), 1e-4)); }
    }
  }
  return d;
};
const SLOTS = WORDS.flatMap((word, side) => [...word].map((letter) => ({ letter, side, shape: LETTERS[letter](WIDE[side], TALL) })));
const CELL = [1.4, 2.5], FINE = 200, RIM = .1, field = new Float32Array(CELL[0] * FINE * SLOTS.length * CELL[1] * FINE);
const FW = CELL[0] * FINE * SLOTS.length, FH = CELL[1] * FINE;
SLOTS.forEach(({ shape }, n) => { for (let j = 0; j < FH; j++) for (let i = 0; i < CELL[0] * FINE; i++) field[j * FW + n * CELL[0] * FINE + i] = away(shape, (i + .5) / FINE - RIM, (j + .5) / FINE - RIM); });
const ink = (n, x, y) => away(SLOTS[n].shape, x, y) < 0;

// Where each pair stands: [left edge along x, left edge along z, slot, slot].
const left = (side, i) => -(WORDS[side].length * WIDE[side] + (WORDS[side].length - 1) * GAP[side]) / 2 + i * (WIDE[side] + GAP[side]);
const BODIES = PAIRS.map(([a, b]) => [left(0, a), -left(1, b), a, WORDS[0].length + b]);

// The claim, worked out: every pair is one piece of stone, and shows each letter whole.
for (const [, , a, b] of BODIES) {
  const N = 26, M = 56, on = new Uint8Array(N * N * M), at = (i, j, k) => (k * N + j) * N + i, name = SLOTS[a].letter + SLOTS[b].letter; let count = 0;
  for (let k = 0; k < M; k++) { const y = (k + .5) / M * TALL, p = [...Array(N).keys()].map((i) => ink(a, (i + .5) / N * WIDE[0], y)), q = [...Array(N).keys()].map((i) => ink(b, (i + .5) / N * WIDE[1], y)); if (p.some(Boolean) !== q.some(Boolean)) throw new Error(`${name}: one letter has a gap where the other has none`); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (p[i] && q[j]) { on[at(i, j, k)] = 1; count++; } }
  const todo = [on.indexOf(1)]; let found = 0; on[todo[0]] = 0;
  while (todo.length) { const v = todo.pop(), i = v % N, j = Math.floor(v / N) % N, k = Math.floor(v / N / N); found++; for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const I = i + x, J = j + y, K = k + z; if (I < 0 || J < 0 || K < 0 || I >= N || J >= N || K >= M || !on[at(I, J, K)]) continue; on[at(I, J, K)] = 0; todo.push(at(I, J, K)); } }
  if (found !== count) throw new Error(`${name} falls into pieces: ${found} of ${count}`);
}

// ---------------------------------------------------------------- what is painted on the walls

const SIGNS = [["Engineering wants", "the AI model that is"], ["Finance wants", "the AI model that is"]], PER = 256;
const signs = new OffscreenCanvas(8 * PER, 4 * PER), brush = signs.getContext("2d");
// Both are always on the walls; `seen` says when one can read them. From above only a torn white line is left of them, so there they are away.
function paint(t) {
  const seen = [t < GO + 1.2 || t > LAMPS[0] && t < ABOVE, t > THERE - 1 && t < BACK + 1.2 || t > LAMPS[1] && t < ABOVE]; brush.fillStyle = "#000"; brush.fillRect(0, 0, 8 * PER, 4 * PER); brush.fillStyle = "#fff"; brush.font = `500 ${.5 * PER}px Futura`;
  if (t < ABOVE) SIGNS.forEach((rows, n) => rows.forEach((row, i) => { const draw = () => brush.fillText(row, 0, (n * 2 + .62 + i * .62) * PER); if (seen[n]) stage.says(row, draw); else draw(); }));
}
const slide = new OffscreenCanvas(1920, 1080), pane = slide.getContext("2d");
function show(rows) { pane.fillStyle = "#000"; pane.fillRect(0, 0, 1920, 1080); pane.fillStyle = "#fff"; for (const [text, x, y, size, side = "left"] of rows) { pane.font = `500 ${size}px Futura`; pane.textAlign = side; stage.says(text, () => pane.fillText(text, x, y)); } }

// ---------------------------------------------------------------- the light

const canvas = document.querySelector("#film");
const film = stage.rays(canvas, `
    uniform sampler2D letters, signs, slide; uniform vec4 body[5]; uniform vec3 eye0, right0, up0, ahead0, eye1, right1, up1, ahead1, sun, sunny, zenith, haze, eyeH, rightH, upH, aheadH; uniform vec2 lamps; uniform float tan2, tanH, seed, thrown, top, iris;
    const float PI = 3.14159265, W = ${WALL.toFixed(3)}, BASE = ${BASE}, TALL = ${TALL}; const vec2 WIDE = vec2(${WIDE}); const float HIGH = 4.5, LOW = 2.75, STEP = -4.7; const float THICK = .55, FAR = 24.;
    float rnd() { return chance(); }
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .25 + noise(p * 4.3 + 3.) * .15 + noise(p * 8.7) * .1; }

    struct Hit { float far; vec3 n; int is; };
    float letter(float slot, vec2 u) { return textureLod(letters, vec2((slot * ${CELL[0]} + clamp(u.x + ${RIM}, .004, ${CELL[0] - .004}) ) / ${(CELL[0] * SLOTS.length).toFixed(3)}, (u.y + ${RIM}) / ${CELL[1]}), 0.).r; }
    // The block: what both letters share, its edges a little worn.
    float solid(vec4 b, vec3 p) { const float R = .016; float y = p.y - BASE; vec2 u = vec2(letter(b.z, vec2(p.x - b.x, y)), letter(b.w, vec2(b.y - p.z, y))); return min(max(u.x, u.y), -R) + length(max(u + R, 0.)); }
    void box(vec3 o, vec3 d, vec3 lo, vec3 hi, int is, inout Hit hit) { vec3 m = 1. / d, a = (lo - o) * m, b = (hi - o) * m, s = min(a, b), e = max(a, b); float f = max(max(s.x, s.y), s.z), g = min(min(e.x, e.y), e.z); if (f > g || f < 1e-4 || f > hit.far) return; hit = Hit(f, -sign(d) * step(s.yzx, s.xyz) * step(s.zxy, s.xyz), is); }
    void block(vec3 o, vec3 d, bool any, inout Hit hit) {
      vec3 m = 1. / d;
      for (int i = 0; i < 5; i++) {
        vec4 b = body[i]; vec3 a = (vec3(b.x, BASE, b.y - WIDE.y) - o) * m, c = (vec3(b.x + WIDE.x, BASE + TALL, b.y) - o) * m, s = min(a, c), e = max(a, c); float f = max(max(max(s.x, s.y), s.z), 1e-3), g = min(min(min(e.x, e.y), e.z), hit.far); if (f >= g) continue;
        int k = 0; for (; k < 90 && f < g; k++) {
          vec3 p = o + d * f; float w = solid(b, p);
          if (w < 6e-4) { vec3 n = vec3(0, 1, 0); if (!any) { const vec2 E = vec2(1, -1) * .0025; n = normalize(E.xyy * solid(b, p + E.xyy) + E.yyx * solid(b, p + E.yyx) + E.yxy * solid(b, p + E.yxy) + E.xxx * solid(b, p + E.xxx)); } hit = Hit(f, n, 5 + i); if (any) return; break; }
          f += max(w, 6e-4);
        }
        if (any && k == 90) { hit = Hit(f, vec3(0, 1, 0), 5 + i); return; }      // it has crept along a face all the way
      }
    }
    Hit meet(vec3 o, vec3 d, bool any) {
      Hit hit = Hit(1e5, vec3(0), 0); float f = -o.y / d.y; if (f > 1e-4) hit = Hit(f, vec3(0, 1, 0), 1);
      // Two walls, low where they meet, each with a course that stands out a little at the top.
      const float A = -W - THICK, O = -W + .07;
      box(o, d, vec3(A, 0, A), vec3(FAR, LOW, -W), 2, hit); box(o, d, vec3(A, 0, A), vec3(-W, LOW, FAR), 3, hit); box(o, d, vec3(STEP, LOW, A), vec3(FAR, HIGH, -W), 2, hit); box(o, d, vec3(A, LOW, STEP), vec3(-W, HIGH, FAR), 3, hit);
      box(o, d, vec3(STEP - .03, HIGH - .13, A), vec3(FAR, HIGH + .02, O), 2, hit); box(o, d, vec3(A, HIGH - .13, STEP - .03), vec3(O, HIGH + .02, FAR), 3, hit); box(o, d, vec3(A, LOW - .13, A), vec3(STEP, LOW + .02, O), 2, hit); box(o, d, vec3(A, LOW - .13, A), vec3(O, LOW + .02, STEP), 3, hit);
      box(o, d, vec3(-3, -1, -3), vec3(3, BASE, 3), 4, hit); block(o, d, any, hit); return hit;
    }
    vec3 sky(vec3 d) { return mix(haze, zenith, smoothstep(-.1, .75, d.y)); }
    const vec3 STONE = vec3(.345, .322, .282), PLASTER = vec3(.38, .043, .032), FLOOR = vec3(.315, .070, .050);
    vec3 stuff(Hit hit) { return hit.is >= 4 ? STONE : hit.is == 1 ? FLOOR : PLASTER; }      // from far off
    // From close by: colour, and a height in thousandths. Concrete shows the boards it was poured between.
    float pores(vec2 q, float size, float share) { vec2 g = floor(q / size), c = .3 + .4 * vec2(hash(g + 3.), hash(g + 71.)); float r = (.07 + .2 * hash(g + 17.)) * step(hash(g + 40.), share); return smoothstep(r, r * .55, length((fract(q / size) - c) * vec2(1., 1.25))); }
    float poured(vec3 p, vec3 n, float id, out vec3 tone) {
      bool lid = n.y > .8; float s = abs(n.x) > abs(n.z) ? p.z : p.x, y = lid ? p.z : p.y - BASE, side = abs(n.x) > abs(n.z) ? 9. : 0.; vec2 q = vec2(s + id * 7.3, y);
      float broad = fbm(q * vec2(1.7, 1.1) + side + 20.), blot = fbm(q * 6. + side), h = 0.; tone = STONE * (1. + .10 * (hash(vec2(id, 4.)) - .5));
      if (!lid) {
        float b = floor(y / .153), f = fract(y / .153), k = hash(vec2(b, id + side)), butt = abs(fract((s + k * 5.) / 1.9) - .5) * 1.9, edge = min(f, 1. - f) * .153 + (noise(vec2(s * 14., b)) - .5) * .004;
        float grain = noise(vec2(s * 7. + k * 90., y * 190.)) * .6 + noise(vec2(s * 21. + k * 50., y * 420.)) * .4, joint = smoothstep(.0065, .001, edge), fin = joint * smoothstep(.45, .7, noise(vec2(s * 9., b * 3.)));
        h += (k - .5) * 7. + grain * 3.2 - joint * 9. + fin * 17.; tone *= 1. + .34 * (k - .5) + .16 * (grain - .5) - .30 * joint * (1. - fin); tone *= 1. - .22 * smoothstep(.006, .001, butt);
        // Rain has run down from the top, and the floor has splashed the foot.
        float run = smoothstep(.45, .8, noise(vec2(s * 13. + side, y * .5))) * smoothstep(.2, 1., (y + .5) / TALL); tone *= 1. - .17 * run * vec3(.9, 1., 1.15); tone = mix(tone, FLOOR * 1.5, .32 * smoothstep(.22, .0, abs(y) + (blot - .5) * .3));
      } else { tone *= .93 + .12 * blot; tone = mix(tone, FLOOR * 1.7, .16 * smoothstep(.4, .75, broad)); h += noise(q * 60.) * 1.2; }
      float hole = max(pores(q + side, .075, .07 + .22 * smoothstep(.45, .7, broad)) * .8, pores(q * 1.03 + side + 5., .034, .20) * .8); h -= hole * 11.; tone *= (1. - .52 * hole) * (1. + .16 * (broad - .5) + .12 * (blot - .5)); return h;
    }
    float render(vec3 p, vec3 n, float id, out vec3 tone) {
      vec2 q = vec2(id < 2.5 ? p.x : -p.z + 40., p.y); if (n.y > .8) q.y = p.z + p.x; float broad = fbm(q * .55 + 3.), blot = fbm(q * 2.3 + 11.), h;
      float sweep = 0., all = 0.; for (int k = 0; k < 3; k++) { float a = float(k) * 1.05 + .4; vec2 w = vec2(cos(a) * q.x + sin(a) * q.y, (cos(a) * q.y - sin(a) * q.x) * 6.) * 1.7; float k1 = pow(noise(q * 1.3 + float(k) * 13.), 3.); sweep += fbm(w + float(k) * 9.) * k1; all += k1; } sweep /= all; float tooth = noise(q * 46.) * .6 + noise(q * 97.) * .4; h = sweep * 15. + tooth * 4. + blot * 26.;
      tone = PLASTER * (1. + .42 * (broad - .5) + .26 * (blot - .5) + .16 * (sweep - .5) + .10 * (tooth - .5));
      // Bleached where it was patched, streaked under the edge, damp and dusty at the foot.
      tone = mix(tone, vec3(.46, .10, .075), .20 * smoothstep(.45, .85, fbm(q * vec2(.5, .8) + 31.))); float below = (q.x > (id < 2.5 ? STEP : 100.) ? HIGH : LOW) - .13 - p.y, run = smoothstep(.42, .85, noise(vec2(q.x * 7., p.y * .35))) * smoothstep(2.2, 0., below + 1.2 * noise(vec2(q.x * 3., 1.))); tone *= 1. - .30 * run;
      float foot = p.y + (blot - .5) * .5; tone *= 1. - .22 * smoothstep(.75, .1, foot); tone = mix(tone, vec3(.46, .16, .12), .45 * exp(-p.y / .09) * (.5 + blot)); 
      return h;
    }
    float ground(vec3 p, out vec3 tone) {
      vec2 q = p.xz, g = abs(fract(q / 3. + .5) - .5) * 3.; float broad = fbm(q * .6 + 50.), blot = fbm(q * 3. + 8.), fine = noise(q * 55.) * .5 + noise(q * 120.) * .5, joint = smoothstep(.022, .010, min(g.x, g.y) + (noise(q * 9.) - .5) * .008); 
      float corner = exp(-(p.x + W) / .5) + exp(-(p.z + W) / .5) + .45 * exp(-max(max(abs(q.x), abs(q.y)) - 3., 0.) / .16);
      tone = FLOOR * (1. + .3 * (broad - .5) + .34 * (blot - .5) * .7 + .22 * (fine - .5) + .16 * (hash(floor(q / 3.) + 7.) - .5)); tone = mix(tone, vec3(.45, .19, .14), clamp(corner * (.35 + .9 * blot) * .8 + .10 * smoothstep(.5, .75, broad), 0., .75));
      float grit = pores(q + 3., .07, .03); tone = mix(tone, vec3(.55, .30, .23), .5 * grit); tone *= 1. - .62 * joint; return blot * 9. + fine * 5. - joint * 22. + grit * 9.;
    }
    float close(Hit hit, vec3 p, out vec3 tone) { return hit.is >= 4 ? poured(p, hit.n, float(hit.is), tone) : hit.is == 1 ? ground(p, tone) : render(p, hit.n, float(hit.is), tone); }
    const float D = 120., AIM = 1.62;
    // What the sun and the two lamps would give here if nothing stood in the way.
    float pool(vec2 q) { return smoothstep(4.75, 4.45, length(q - vec2(0, .5))) * (1. - .35 * dot(q, q) / 22.); }
    vec3 lamp(int k, vec3 p, vec3 n) { vec3 from = k == 0 ? vec3(0, AIM, D) : vec3(D, AIM, 0), l = from - p; float z = k == 0 ? l.z : l.x; vec2 q = vec2(k == 0 ? p.x : -p.z, p.y - AIM) * (D + W) / z; float c = dot(n, normalize(l)); return c <= 0. ? vec3(0) : vec3(1., .93, .80) * c * pool(q) * (k == 0 ? 2.5 * lamps.x : 1.95 * lamps.y); }
    vec3 direct(vec3 p, vec3 n, bool shade) {
      vec3 sum = vec3(0), q = p + n * 2e-3;
      if (sunny.r > .001) { vec3 l = normalize(sun + .0085 * (vec3(rnd(), rnd(), rnd()) + vec3(rnd(), rnd(), rnd()) - 1.)); float c = dot(n, l); if (c > 0. && (!shade || meet(q, l, true).is == 0)) sum += sunny * c; }
      for (int k = 0; k < 2; k++) { vec3 e = lamp(k, p, n); if (e.r > .001) { vec3 l = (k == 0 ? vec3(0, AIM, D) : vec3(D, AIM, 0)) + 1.1 * (vec3(rnd(), rnd(), rnd()) - .5) - q; float far = length(l); if (!shade || meet(q, l / far, true).far > far) sum += e; } }
      return sum;
    }
    vec3 around(vec3 n) { float a = rnd() * 2. * PI, z = rnd() * 2. - 1.; return normalize(n + vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z) * .999); }
    // The rays of one point are spread evenly over the open shutter and over the point, not thrown.
    float turn = 0., dice = -1.;
    void ray() {
      if (dice < 0.) dice = rnd(); turn += 1.; vec4 e = fract(dice * vec4(1., 7.3, 3.1, 5.7) + turn * vec4(.6180340, .7548777, .5698403, .3247180));
      float m = e.x * .4; vec3 eye = mix(eye0, eye1, m), ahead = mix(ahead0, ahead1, m), right = mix(right0, right1, m), up = mix(up0, up1, m);
      vec2 s = (at + (e.yz - .5) * 1.35 / vec2(1920, 1080)) * 2. - 1.; s.y = -s.y; vec3 d = normalize(ahead + right * s.x * tan2 * 16. / 9. + up * s.y * tan2);
      Hit hit = meet(eye, d, false); vec3 p = eye + d * hit.far;
      if (top < .5 && hit.is == 1 && (p.x < -W || p.z < -W)) hit.is = 0;
      if (hit.is == 0) { vec2 q = vec2(s.x * .42 - .9 * atan(-ahead.x, -ahead.z), s.y * .72); float wisp = fbm(q * vec2(1.1, 2.4) + fbm(q * 1.7) * 1.3); glow = mix(haze, zenith, .45 + .55 * smoothstep(-.1, 1.1, s.y)); glow = mix(glow, haze * 1.25, .34 * min(1., zenith.b * 2.4) * smoothstep(.5, .85, wisp)); return; }
      far = hit.far; facing = hit.n; float mark = 0.;
      { vec3 t1, a1 = normalize(abs(hit.n.y) > .8 ? vec3(1, 0, 0) : cross(vec3(0, 1, 0), hit.n)), a2 = cross(hit.n, a1); const float E = .006; float h = close(hit, p, paint), hx = close(hit, p + a1 * E, t1), hy = close(hit, p + a2 * E, t1); hit.n = normalize(hit.n - (a1 * (hx - h) + a2 * (hy - h)) * .001 / E * .9); }
      if (hit.is == 2 || hit.is == 3) { vec2 q = vec2(hit.is == 2 ? p.x + 2.70 : 3.12 - p.z, 4.26 - p.y); if (q.x > 0. && q.x < 8. && q.y > 0. && q.y < 2.) { float w = textureLod(signs, vec2(q.x / 8., (q.y + (hit.is == 3 ? 2. : 0.)) / 4.), max(0., log2(tan2 * hit.far * 2. / 1080. * 256.))).r; paint = mix(paint, vec3(.92, .87, .79) * (.55 + .45 * paint.r / PLASTER.r), w *= 1. - .4 * smoothstep(.60, .72, fbm(q * 9.))); mark = w * 3.; } }
      hint = mark + dot(direct(p, hit.n, false), vec3(.33));
      vec3 got = direct(p, hit.n, true), l = around(hit.n); Hit next = meet(p + hit.n * 2e-3, l, false);
      if (next.is > 0) { vec3 q = p + hit.n * 2e-3 + l * next.far; got += min(stuff(next) * (direct(q, next.n, true) + sky(next.n) * .45), 4.); } else got += sky(l);
      light = got;
      if (top > .5 && hit.is == 1) paint = mix(paint, vec3(.92, .87, .79) * (.8 + .2 * paint.r / FLOOR.r), textureLod(slide, at, 0.).r);
      if (thrown > .001 && hit.is == 1) { vec3 v = p - eyeH; float z = dot(v, aheadH); vec2 u = vec2(dot(v, rightH) * 9. / 16., -dot(v, upH)) / (z * tanH) * .5 + .5; if (u == clamp(u, 0., 1.)) glow += textureLod(slide, u, 0.).r * thrown * vec3(.56, .50, .43) * (.8 + .5 * paint.r); }
    }
    vec3 finish(vec3 v) {
      vec2 px = at * vec2(1920, 1080), c = at - .5; v *= (1. - .5 * dot(c, c)) * iris; v = v * (2.51 * v + .03) / (v * (2.43 * v + .59) + .14); v = pow(clamp(v, 0., 1.), vec3(1. / 2.2));
      v = mix(v, v * v * (3. - 2. * v), .30); float g = dot(v, vec3(.3, .6, .1)); v = mix(vec3(g), v, .90); g = hash(px * .73 + seed * 91.7) + hash(floor(px / 2.) + seed * 37.1) - 1.; return .018 + .965 * (v + g * .033 * (.25 + 2. * dot(v, vec3(.33)) * (1. - dot(v, vec3(.33)))));
    }`, { few: 6, many: 20 });
const gl = canvas.getContext("webgl2"), letters = gl.createTexture();
gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, letters); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, FW, FH, 0, gl.RED, gl.FLOAT, field);
for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

// ---------------------------------------------------------------- where one stands

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
const rad = Math.PI / 180;
// turn round the block, climb, how far off, what is looked at, and how much height is seen there
const FRONT = { turn: 0, climb: 1.3, off: 130, to: [-2.1, 2.05, 0], see: 6.4 }, SIDE = { turn: 90, climb: 1.3, off: 130, to: [0, 2.05, -2.1], see: 6.4 };
const CORNER = { turn: 45, climb: 7.5, off: 60, to: [0, 1.5, 0], see: 10.3 }, OVER = { turn: 0, climb: 89.99, off: 60, to: [4.2, 0, -2.5], see: 16 };
const between = (a, b, p) => Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], p)]));
// Nobody stands quite still: how much of the height is seen, a little less the longer one looks.
const NEARER = [[0, 1.05], [GO, 1], [THERE, 1], [BACK, .95], [DUSK, 1], [ABOVE, .94], [ABOVE, 1], [stage.duration, .94]];
const nearer = (t) => { let k = 0; while (k < NEARER.length - 2 && t >= NEARER[k + 1][0]) k++; const [a, x] = NEARER[k], [b, y] = NEARER[k + 1]; return b > a ? mix(x, y, ramp(t, a, b)) : y; };
function place(t) { const c = stand(t); return { ...c, see: c.see * nearer(t) }; }
function stand(t) {
  if (t >= ABOVE) return OVER; if (t >= BACK) return between(SIDE, CORNER, slow(ramp(t, BACK, DUSK)));
  // On the way round one stands a little higher and nearer: that is where the block is not a word.
  const p = slow(ramp(t, GO, THERE)), way = Math.sin(Math.PI * p) ** 2, c = between(FRONT, SIDE, p); c.climb += 7 * way; c.off -= 72 * way; c.see += 1.0 * way; return c;
}
function lens(c) { const a = c.turn * rad, e = c.climb * rad, back = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], ahead = back.map((x) => -x), right = [Math.cos(a), 0, -Math.sin(a)], up = cross(right, ahead); return { eye: back.map((x, i) => c.to[i] + x * c.off), right, up, ahead, tan: c.see / 2 / c.off }; }

// Each group stands in one field of the paving.
const LEGAL = [["Legal has seen it from above", 1104, 597, 58], ["and asks what it is.", 1104, 660, 58]], REPLY = [["Elsewhere sent that", 1104, 765, 58], ["to a small model.", 1104, 828, 58], ["0.3 s, $0.0001", 1104, 891, 58]];
const SLIDE = [
  [["Elsewhere", 120, 860, 92], ["sends each question to the cheapest", 120, 940, 56], ["model that is fast enough.", 120, 1010, 56]],
  [["For example", 120, 880, 44], ["“Translate this menu.”", 120, 950, 48], ["small model", 960, 950, 48], ["0.4 s", 1478, 950, 48, "right"], ["$0.0002", 1580, 950, 48], ["“Find the hole in this proof.”", 120, 1016, 48], ["large model", 960, 1016, 48], ["38 s", 1478, 1016, 48, "right"], ["$0.31", 1580, 1016, 48]],
];
stage.draw((t) => {
  const a = lens(place(t)), b = lens(place(Math.min(t + (t > GO && t < THERE ? 1.8 : 1) / stage.fps, // open longer on the walk round, or the pale letters flicker
     t < ABOVE ? ABOVE - .001 : 99))), h = lens(CORNER);
  const over = t >= ABOVE, set = over ? 0 : ramp(t, BACK, DUSK), high = over ? 24 : mix(36, 1.2, soft(ramp(set, 0, .9))), az = over ? 45 : t < BACK ? mix(60, 30, slow(ramp(t, GO, THERE))) : mix(30, 42, set), glowing = over ? 1 : 1 - soft(ramp(t, DUSK - .75, DUSK));
  const warm = over ? 0 : soft(ramp(set, .3, .85)), night = over ? 0 : soft(ramp(set, .45, 1));
  const sun = [Math.sin(az * rad) * Math.cos(high * rad), Math.sin(high * rad), Math.cos(az * rad) * Math.cos(high * rad)];
  const lit = LAMPS.map((at) => t >= at && !over ? 1 : 0);
  paint(t); show(over ? (t < ANSWER ? LEGAL : [...LEGAL, ...REPLY]) : t < SLIDES[0] ? [] : SLIDE[t < SLIDES[1] ? 0 : 1]);
  film({ letters, signs, slide, body: BODIES.flat(), eye0: a.eye, right0: a.right, up0: a.up, ahead0: a.ahead, eye1: b.eye, right1: b.right, up1: b.up, ahead1: b.ahead, tan2: a.tan, eyeH: h.eye, rightH: h.right, upH: h.up, aheadH: h.ahead, tanH: h.tan,
    sun, sunny: mix([4.3, 3.85, 3.2], [3.2, 1.35, .45], warm).map((x) => x * glowing), zenith: mix([.10, .27, .62], [.026, .060, .175], night), haze: mix([.36, .60, .92], [.11, .155, .30], night), lamps: lit, thrown: t >= SLIDES[0] && !over ? 1.6 : 0, top: over ? 1 : 0, iris: over ? .58 : mix(.70, .8, night), seed: Math.floor(t * stage.fps + .01) % 97 + 1 });
  gl.finish(); if (gl.isContextLost()) throw new Error("the graphics card went away");
  const dot = new Uint8Array(4); gl.readPixels(960, 1070, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (dot[0] + dot[1] + dot[2] < 12) throw new Error("a frame came out black");      // there is always sky or wall up there
});

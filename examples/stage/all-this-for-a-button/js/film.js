// ---- The button. One table: the picture, the labels and the click are all made from it. ----
// Sizes are CSS pixels, colours CSS colours, in the order in which a browser paints them, the lowest first.
// `alpha` is how strong a layer is at rest, apart (when it is held up to be looked at) and down (while the button is
// pressed). `drop`: how far a shadow falls and how much it is blurred, at rest and down. `thick` is the studio's alone.
const W = 160, H = 48, ROUND = 12, REACH = 8, SIZE = 17, RAISED = .5, LABEL = "Continue";
const pc = (a) => `${Math.round(a * 100)} %`;
const LAYERS = [
  { name: "Far shadow",  ink: "#000000", rest: .16, down: .10, drop: [8, 16], sunk: [3, 7], says: (l) => `${l.drop[0]} px down, ${l.drop[1]} px blur, ${pc(l.rest)}` },
  { name: "Near shadow", ink: "#000000", rest: .24, down: .30, drop: [1, 3], sunk: [0, 1], says: (l) => `${l.drop[0]} px down, ${l.drop[1]} px blur, ${pc(l.rest)}` },
  { name: "Focus ring",  ink: "#e3311d", rest: 0, apart: 1, down: 1, z: .05, thick: .9, says: () => "2 px, and 2 px away" },
  { name: "Fill",        ink: "#e3311d", rest: 1, z: .1, thick: 6, says: (l) => l.ink.toUpperCase() },
  { name: "Sheen",       ink: "#ffffff", rest: .14, down: .02, z: 6.12, says: (l) => `white, ${pc(l.rest)} down to none` },
  { name: "Bottom edge",  ink: "#000000", rest: .14, down: .05, z: 6.13, thick: .5, says: (l) => `1 px, black, ${pc(l.rest)}` },
  { name: "Top light",   ink: "#ffffff", rest: .36, down: .0, z: 6.14, thick: .5, says: (l) => `1 px, white, ${pc(l.rest)}` },
  { name: "Hairline",    ink: "#000000", rest: .12, down: .22, z: 5.7, thick: .7, says: (l) => `1 px, black, ${pc(l.rest)}` },
  { name: "Label",       ink: "#ffffff", rest: 1, z: 6.15, thick: .8, says: () => `${SIZE} px, raised by ${RAISED} px` },
  { name: "Pressed",     ink: "#000000", rest: 0, apart: .1, down: .1, z: 7.1, says: (l) => `black, ${pc(l.down)}` },
  { name: "Hit area",    ink: "#000000", rest: 0, apart: .04, down: .0, z: 8, says: () => `${REACH} px past every edge` },
];
const N = LAYERS.length, GAP = 15;                                   // how far apart they float

const FAT = .2;                                                      // Chrome on a Mac prints small type this much bolder, in pixels, than it is drawn
const LEFT = 620;                                                    // the left edge of the button and of all that is said on the white page
// The other part: the same layers on a box of 24, not ticked yet.
const BOX = { size: 24, round: 6, scale: 2.5, x: 1510, y: 757 };

// ---- When ----
const LIFT = 2.7, EACH = .48, RISE = 1, SHUT = 10.5, PAGE = 11.2, REAL = 12.9, CLICK = 15.4, SLOW = 15.9, END = 19.6, TICK = 21.3, AGAIN = 21.6;
const TIP = [W / 2 + 5, 7];                                          // where somebody clicks: 5 px beside the button

const { keys } = stage, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x;
const smooth = (x) => (x = clamp(x), x * x * (3 - 2 * x)), out = (x) => 1 - (1 - clamp(x)) ** 3.2;
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);

// How far layer i (0 is the lowest) has been taken off, 0 to 1. The top one goes first, and is the last to come back.
const off = (i, t) => t > END ? smooth((t - AGAIN - (N - 1 - i) * .07) / .45) : t < SHUT ? smooth(clamp((t - LIFT - (N - 1 - i) * EACH) / RISE) ** .65) : 1 - smooth((t - SHUT - i * .035) / .32);

// ---- The camera: what it looks at, from which side, how high (90 is straight down), film pixels to one CSS pixel ----
const E = "cubic-bezier(.5, 0, .15, 1)";
const camera = (t) => t < SLOW ? keys(t, [
  [0, { at: [-20, 6, 4], yaw: -36, lift: 21, scale: 15.5, far: 300, x: 900, y: 640, focus: [-26, 6, 7], lens: 5 }],
  [LIFT - .6, { at: [-18, 6, 4], yaw: -34, lift: 21.5, scale: 15.2, far: 300, x: 900, y: 640, focus: [-20, 6, 7], lens: 5 }, "linear"],
  [LIFT + 1.4, { at: [0, 0, 86], yaw: -21, lift: 22, scale: 4.95, far: 900, x: 600, y: 556, focus: [0, 10, 130], lens: 6 }, E],
  [SHUT, { at: [0, 0, 95], yaw: 9, lift: 22, scale: 5.35, far: 900, x: 610, y: 590, focus: [0, 10, 90], lens: 4 }, "cubic-bezier(.25, .2, .6, 1)"],
  [PAGE, { at: [0, 0, 20], yaw: 10, lift: 34, scale: 6.4, far: 900, x: 930, y: 570, focus: [0, 0, 6], lens: 4 }, E],
  [REAL, { at: [0, 0, 0], yaw: 0, lift: 90, scale: 1, far: 900, x: LEFT + W / 2, y: 616, focus: [0, 0, 0], lens: 0 }, E],
]) : t < END ? keys(t, [
  [SLOW, { at: [73, 6, 10], yaw: -15, lift: 33, scale: 17, far: 420, x: 860, y: 610, focus: [85, 7, 12], lens: 5 }],
  [END, { at: [73, 6, 10], yaw: -9, lift: 34, scale: 17.8, far: 420, x: 860, y: 610, focus: [85, 7, 12], lens: 5 }, "linear"],
]) : { at: [0, 0, 0], yaw: 0, lift: 90, scale: BOX.scale, far: 900, x: BOX.x, y: BOX.y, focus: [0, 0, 0], lens: 0, aside: [-430, 520] };
const D = Math.PI / 180;
const stand = (c) => {
  const [sy, cy, sl, cl] = [Math.sin(c.yaw * D), Math.cos(c.yaw * D), Math.sin(c.lift * D), Math.cos(c.lift * D)];
  const ahead = [-sy * cl, -cy * cl, -sl], right = [cy, -sy, 0], up = [-sy * sl, -cy * sl, cl];
  // `aside`: from straight above, but standing to one side. The page stays as it is, and whatever rises from it leans away.
  const [ax, ay] = c.aside ?? [0, 0], eye = c.at.map((v, i) => v - ahead[i] * c.far); eye[0] += ax; eye[1] += ay;
  return { ...c, ahead, right, up, eye, x: c.x + ax * c.scale, y: c.y + ay * c.scale };
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const seen = (c, p) => { const d = p.map((v, i) => v - c.eye[i]), k = c.scale * c.far / dot(d, c.ahead); return [c.x + k * dot(d, c.right), c.y - k * dot(d, c.up)]; };

// ---- The label as distances: how far each point is from the edge of a letter, in CSS pixels ----
const film = document.getElementById("film"), gl = film.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false }); gl.getExtension("EXT_color_buffer_float");
const relief = (W, H, K, draw) => {
  const w = W * K, h = H * K, c = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
  c.scale(K, K); draw(c);
  const a = c.getImageData(0, 0, w, h).data, big = 1e9, far = new Float64Array(w * h), near = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) { const v = a[i * 4 + 3] / 255; far[i] = v >= 1 ? 0 : v <= 0 ? big : Math.max(0, .5 - v) ** 2; near[i] = v >= 1 ? big : v <= 0 ? 0 : Math.max(0, v - .5) ** 2; }
  const n = Math.max(w, h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const line = (g, from, step, m) => {
    for (let q = 0; q < m; q++) f[q] = g[from + q * step];
    let k = 0; v[0] = 0; z[0] = -big; z[1] = big;
    for (let q = 1; q < m; q++) { let s; do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1); v[++k] = q; z[k] = s; z[k + 1] = big; }
    for (let q = 0, k = 0; q < m; q++) { while (z[k + 1] < q) k++; g[from + q * step] = f[v[k]] + (q - v[k]) ** 2; }
  };
  for (const g of [far, near]) { for (let x = 0; x < w; x++) line(g, x, w, h); for (let y = 0; y < h; y++) line(g, y * w, 1, w); }
  const t = gl.createTexture(), data = Float32Array.from(far, (d, i) => (Math.sqrt(d) - Math.sqrt(near[i])) / K);
  gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, data);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  return t;
};

const paint = stage.shader(film, `
    const int N = ${N}, RAYS = 8; const float REACH = float(${REACH});
    uniform vec2 HALF; uniform float ROUND, ground, edge, fat;
    uniform vec3 eye, ahead, right, up, focus; uniform vec2 put; uniform float scale, far, lens, studio, frame, moment, sink;
    uniform float base[N + 1], thick[N + 1], alpha[N + 1], body[N + 1]; uniform vec3 ink[N + 1]; uniform vec4 drop; uniform vec2 tip;
    uniform highp sampler2D label;

    float rr(vec2 p, vec2 h, float r) { vec2 q = abs(p) - h + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
    float arrow(vec2 p) {                                              // the cursor, tip at 0
      vec2 v[7] = vec2[7](vec2(0), vec2(0, 16.6), vec2(3.9, 12.9), vec2(6.4, 18.9), vec2(9., 17.8), vec2(6.5, 11.9), vec2(11.8, 11.7));
      float d = dot(p, p), s = 1.;
      for (int i = 0, j = 6; i < 7; j = i, i++) { vec2 e = v[j] - v[i], w = p - v[i], b = w - e * clamp(dot(w, e) / dot(e, e), 0., 1.); d = min(d, dot(b, b)); bvec3 c = bvec3(p.y >= v[i].y, p.y < v[j].y, e.x * w.y > e.y * w.x); if (all(c) || all(not(c))) s = -s; }
      return s * sqrt(d);
    }
    // The outline of every layer, as a distance: this is the button.
    float shape(int i, vec2 p) {
      if (i == N) return arrow(p - tip) - 1.1;
      if (i == 10) return rr(p, HALF + REACH, ROUND + REACH);
      p.y -= sink;
      if (i == 2) return abs(rr(p, HALF + 3., ROUND + 3.)) - 1.;
      if (i == 3 || i == 9) return rr(p, HALF, ROUND);
      if (i == 4) return rr(p, HALF - 1., ROUND - 1.);
      if (i == 5) return max(rr(p, HALF - 1., ROUND - 1.), -rr(p + vec2(0, 1), HALF - 1., ROUND - 1.));
      if (i == 6) return max(rr(p, HALF - 1., ROUND - 1.), -rr(p - vec2(0, 1), HALF - 1., ROUND - 1.));
      if (i == 7) return abs(rr(p, HALF - .5, ROUND - .5)) - .5;
      if (i == 8) return textureLod(label, clamp((p + HALF) / (2. * HALF), 0., 1.), 0.).r + length(max(abs(p) - HALF, 0.)) - fat;
      return 1e3;
    }
    // A blurred box as a browser blurs it: exact across, added up in slices down.
    vec2 erf(vec2 x) { vec2 s = sign(x), a = abs(x); x = 1. + (.278393 + (.230389 + .078108 * (a * a)) * a) * a; x *= x; return s - s / (x * x); }
    float soft(vec2 p, float s) {
      float y0 = clamp(-3. * s, p.y - HALF.y, p.y + HALF.y), y1 = clamp(3. * s, p.y - HALF.y, p.y + HALF.y), h = (y1 - y0) / 8., y = y0 + h * .5, sum = 0.;
      for (int i = 0; i < 8; i++, y += h) { float d = min(HALF.y - ROUND - abs(p.y - y), 0.), c = HALF.x - ROUND + sqrt(max(0., ROUND * ROUND - d * d)); vec2 e = .5 + .5 * erf((p.x + vec2(-c, c)) * (.7071 / s)); sum += (e.y - e.x) * exp(-y * y / (2. * s * s)) * h; }
      return sum / (2.5066 * s);
    }

    // ---- The studio: one large lamp up on the left behind, a pale room around ----
    uint seed; float chance() { seed = seed * 747796405u + 2891336453u; uint w = ((seed >> ((seed >> 28u) + 4u)) ^ seed) * 277803737u; return float((w >> 22u) ^ w) / 4294967296.; }
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    const vec3 LAMP = vec3(-450, -390, 780);
    vec3 room(vec3 d) {
      if (d.z < .02) return vec3(.24, .235, .23);
      vec2 q = d.xy / d.z; q = vec2(q.x * .86 + q.y * .5, q.y * .86 - q.x * .5);  // where it meets a ceiling one away, turned a little
      float box = smoothstep(.04, -.04, abs(q.x + 2.2) - .55) * smoothstep(.05, -.05, abs(q.y + 1.6) - 1.5), strip = smoothstep(.03, -.03, abs(q.x - .22) - .10) * smoothstep(.05, -.05, abs(q.y + 1.6) - 1.5);
      return vec3(.13, .13, .14) + vec3(1.7, 1.65, 1.57) * (box * (.6 + .4 * q.y / -1.6) + strip * 1.2);
    }
    // What a ray from p towards d meets among the layers above: their colour, and how much of the way they shut.
    // A shadow throws no shadow, and light goes through the ghosts.
    vec4 above(vec3 p, vec3 d, int from) {
      vec4 sum = vec4(0);
      if (d.z < .01) return sum;
      for (int i = max(from + 1, 2); i <= N; i++) {
        float z = base[i] + thick[i] * .5; if (z < p.z + .02 || body[i] < .01 || i == 10) continue;
        float a = body[i] * (i == 4 ? .1 : i == 9 ? .35 : 1.) * smoothstep(.05, -.05, shape(i, p.xy + d.xy * (z - p.z) / d.z));
        sum += (1. - sum.a) * a * vec4(pow(ink[i], vec3(2.2)) * .5 + .02, 1);
      }
      return sum;
    }
    vec3 lit(vec3 p, vec3 n, vec3 v, vec3 stuff, float gloss, int i) {
      vec3 l = LAMP + vec3((chance() - .5) * 460., (chance() - .5) * 460., 0) - p; float far2 = dot(l, l); l /= sqrt(far2);
      vec3 light = vec3(1.45, 1.40, 1.32) * max(dot(n, l), 0.) * 1.02e6 / far2 * (1. - above(p, l, i).a);
      float a = 6.2832 * chance(), r = chance(), s = sqrt(r); vec3 h = normalize(n + vec3(s * cos(a), s * sin(a), sqrt(1. - r)));
      vec4 o = above(p, h, i); light += mix(vec3(.42, .43, .45), o.rgb * .8, o.a);
      light += vec3(.30, .29, .28) * max(dot(n, -v), 0.) * (1. - n.z);   // a white card beside the camera, for the sides
      vec3 seen = stuff * light;
      if (gloss > 0.) {
        vec3 m = reflect(v, n); vec4 q = above(p, m, i); float f = .04 + .96 * pow(1. - max(dot(-v, n), 0.), 5.);
        seen = mix(seen, mix(room(m), q.rgb, q.a), min(f * gloss, 1.));
      }
      return seen;
    }

    float solid(int i, vec3 p, float round_) { vec2 w = vec2(shape(i, p.xy), abs(p.z - base[i] - thick[i] * .5) - thick[i] * .5) + round_; return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - round_; }

    // One ray: through every layer from the top to the page. flat_ is what a browser paints, photo what a camera sees.
    void ray(vec3 o, vec3 d, inout vec3 flat_, inout vec3 photo) {
      float clear = 1., open = 1.; vec3 f = vec3(0), c = vec3(0);
      for (int i = N; i >= 0; i--) {
        if (alpha[i] < .001 && body[i] < .001) continue;
        float z = base[i] + thick[i], t = (z - o.z) / d.z; vec3 p = o + d * t, n = vec3(0, 0, 1); vec3 col = ink[i]; float a = 1., b = 1., gloss = 0.;
        vec3 stuff = pow(col, vec3(2.2));
        if (i < 2) {
          vec2 s = i == 0 ? drop.xy : drop.zw; a = soft(p.xy - vec2(0, s.x), max(s.y * .5, .2));
          f += clear * a * alpha[i] * col; clear *= 1. - a * alpha[i]; b = a * body[i]; open *= 1. - b; continue;
        }
        float e = shape(i, p.xy), rim = min(thick[i] * .3, i == 3 ? .95 : .22);
        if (thick[i] > .02 && e > -rim) {                              // it may go in at the side
          float t1 = t + thick[i] / abs(d.z); if (e > (t1 - t) * length(d.xy) + .01) continue;
          float q = 0.; bool hit = false;
          for (int k = 0; k < 28; k++) { p = o + d * t; q = solid(i, p, rim); if (q < .012) { hit = true; break; } t += max(q * .9, .008); if (t > t1) break; }
          if (!hit) continue;
          vec2 h = vec2(.06, -.06); n = normalize(h.xyy * solid(i, p + h.xyy, rim) + h.yyx * solid(i, p + h.yyx, rim) + h.yxy * solid(i, p + h.yxy, rim) + h.xxx * solid(i, p + h.xxx, rim));
          e = shape(i, p.xy);
        } else if (e > 0.) continue;
        if (i == 4) a = b = clamp((HALF.y - 1. - p.y + sink) / (2. * HALF.y - 2.), 0., 1.);
        if (i == N) { float w = arrow(p.xy - tip); col = vec3(step(0., w)); stuff = mix(vec3(.012), vec3(.8), step(0., w)); gloss = .25; }
        if (i == 3) {                                                  // enamel: poured, so never quite flat, with a little dust baked in
          vec2 w = p.xy * .11; float e1 = noise(w * 3.1), e2 = noise(w * 3.1 + vec2(.3, 0)), e3 = noise(w * 3.1 + vec2(0, .3));
          n = normalize(n + vec3(e1 - e2, e1 - e3, 0) * .010 + (vec3(noise(p.xy * 2.2), noise(p.xy * 2.2 + 40.), .5) - .5) * .0035);
          gloss = 1.; stuff *= .93 + .1 * noise(p.xy * .05 + 7.); stuff *= 1. - .35 * smoothstep(.985, 1., noise(p.xy * 5.));
        }
        if (i == 2) gloss = .8;
        if (i == 8) { gloss = .5; stuff *= .90; }
        if (i == 7) { gloss = 2.4; stuff = vec3(.03); }
        if (i == 5) stuff = vec3(.02);
        if (col.b > .9 && col.g > .9) col = mix(col, vec3(.6), edge * smoothstep(-.75, -.35, e));  // white on a white page needs an outline
        f += clear * a * alpha[i] * col; clear *= 1. - a * alpha[i];
        b *= body[i];
        if (i == 9) { b = mix(body[i], 1., smoothstep(.7, .1, -e) * .5 * step(.02, body[i])); stuff = vec3(.02); gloss = .3; }
        if (i == 10) { float line = smoothstep(.62, .5, -e), dash = smoothstep(.42, .38, abs(fract((abs(p.x) > HALF.x + REACH - .7 || abs(p.x) > 74. ? p.y : p.x) / 4. + .25) - .5)); b = body[i] * mix(1., 16., line); stuff = vec3(.02); }
        if (b * open > .004) { c += open * b * lit(p + n * .02, n, d, stuff, gloss, i); if (i == 9) c += open * (1. - b) * .05 * room(reflect(d, n)); open *= 1. - b; }
        if (clear < .004 && open < .004) break;
      }
      vec3 p = o + d * ((ground - o.z) / d.z);
      f += clear;
      if (open > .004) c += open * lit(p, vec3(0, 0, 1), d, vec3(.37, .362, .35) * (.985 + .03 * noise(p.xy * 4.)), 0., -1);
      flat_ += f; photo += c;
    }
    void main() {
      vec2 px = at * vec2(1920, 1080); vec3 flat_ = vec3(0), photo = vec3(0); float k = dot(focus - eye, ahead) / far;
      float s0 = hash(floor(px) + 17.3 * fract(moment * .731) + 3.);
      for (int i = 0; i < RAYS; i++) {
        float n = float(i) + fract(moment) * float(RAYS) * 24.; vec2 j = fract(vec2(.7548776662, .5698402910) * n + vec2(s0, hash(floor(px) + 91.))) - .5;
        vec2 q = px + j - put; float a = 6.2832 * fract(n * .6180339887 + hash(floor(px) + 7.)), r = lens * sqrt(fract(n * .3819660113 * 1.7 + hash(floor(px) + 55.)));
        seed = uint(px.x) * 1973u + uint(px.y) * 9277u * 1920u + uint(n * 16.) * 26699u;
        vec3 o = eye + (right * cos(a) + up * sin(a)) * r, aim = eye + (ahead * far + (right * q.x - up * q.y) / scale) * k;
        ray(o, normalize(aim - o), flat_, photo);
      }
      flat_ /= float(RAYS); photo /= float(RAYS);
      vec2 v = at - .5; photo *= 1. - .55 * dot(v, v);
      photo = photo * (1. + photo * .10) / (1. + photo * .32);         // white is held below one
      photo = mix(vec3(dot(photo, vec3(.21, .72, .07))), photo, .94) * .985 + .006;
      photo = pow(photo, vec3(1. / 2.2));
      vec2 cell = floor(px / 1.5); vec3 g = vec3(hash(cell + frame * 7.13) + hash(floor(px) + frame * 3.7 + 9.) - 1.);
      g += .5 * (vec3(hash(cell + frame * 5.1 + 31.), hash(cell + frame * 2.3 + 57.), hash(cell + frame * 9.7 + 83.)) - .5);
      photo += g * .052 * (1. - photo * .5);
      colour = vec4(mix(flat_, photo, studio) + (studio > 0. && studio < 1. ? (hash(px + frame) - .5) / 200. : 0.), 1);
    }`);

// ---- Words and lines ----
const words = document.getElementById("words"), lines = document.getElementById("lines");
const line = (text, x, y, from, to, cls) => { const p = document.createElement("p"); p.textContent = text; p.style.left = x + "px"; p.style.top = y + "px"; if (cls) p.className = cls; words.append(p); return { p, from, to }; };
const SAYS = [
  line("This is a button.", 130, 96, 0, LIFT),
  line("From Shim, a design system.", 131, 186, .6, LIFT),
  line("You will never notice.", LEFT - 1, 470, REAL + .2, SLOW),
  line("Missed by 5 px.", 1180, 700, SLOW + .3, END),
  line("It counts.", 1180, 790, SLOW + 2.1, END),
  line("Shim", LEFT - 9, 330, END, 99), line("A design system.", LEFT, 540, END, 99),
  line("Please don’t ask about the checkbox.", LEFT, 720, END, 99),
];
Object.assign(SAYS[5].p.style, { fontSize: "210px", lineHeight: "210px", letterSpacing: "-.03em" });
SAYS[1].p.style.fontSize = "42px"; SAYS[1].p.style.letterSpacing = 0; for (const n of [6, 7]) SAYS[n].p.style.fontSize = "52px";
const RIGHT = 1190, VALUE = 1424;
const ROWS = LAYERS.map((l, i) => {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "path"); s.setAttribute("stroke-width", 1.5); lines.append(s);
  return { l, i, s, name: line(l.name, RIGHT, 0, 0, 0, "row"), value: line(l.says(l), VALUE, 0, 0, 0, "row") };
});

// How strong a layer looks when it is held up: a line of 12 % would hardly be seen alone. It settles as it goes home.
const HELD = { "Far shadow": .3, "Near shadow": .42, "Hairline": 1, "Top light": 1, "Bottom edge": .9, "Sheen": .5, "Pressed": .5, "Hit area": .05 };
const gap = document.createElementNS("http://www.w3.org/2000/svg", "path"); gap.setAttribute("stroke-width", 2.5); lines.append(gap);
let label, tick;
stage.draw(async (t) => {
  if (!label) {
    await document.fonts.load("600 17px Inter");
    label = relief(W, H, 20, (c) => { c.font = `600 ${SIZE}px Inter`; c.textAlign = "center"; c.fillText(LABEL, W / 2, H / 2 + 6 - RAISED); });
    tick = relief(BOX.size, BOX.size, 24, (c) => { c.lineWidth = 2.6; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(7, 12.4); c.lineTo(10.6, 16); c.lineTo(17.2, 8.4); c.stroke(); });
  }
  const c = stand(camera(t)), slow = t >= SLOW && t < END, box = t >= END, s = t - SLOW;
  const studio = box ? 0 : slow ? 1 : 1 - smooth((t - PAGE - .3) / (REAL - PAGE - .7));
  const press = slow ? smooth((s - .7) / 1.1) - smooth((s - 3.0) / .6) : box ? 0 : clamp((t - CLICK) / .06) - clamp((t - CLICK - .12) / .08);
  const ticked = box ? clamp((t - TICK) / .1) : 1, apart = LAYERS.map((l, i) => slow ? .16 : off(i, t));
  const now = (l, i) => mix(mix(l.name === "Hairline" ? .5 : 0, l.rest, ticked), l.down ?? l.rest, press), lifted = (i) => slow ? .6 : smooth(apart[i] * 2);
  const held = (l, i) => mix(now(l, i), slow && l.name === "Pressed" ? .2 : slow && l.name === "Sheen" ? .26 : HELD[l.name] ?? l.apart ?? l.rest, l.apart && slow ? press : lifted(i));
  const from = t - (box ? END + .5 : REAL + .9), go = smooth(from / 1.1) , cursor = slow ? 1 : clamp(from / .15);
  const tip = slow ? TIP : box ? [mix(120, 6, go), mix(110, 5, go)] : [mix(560, TIP[0], go), mix(260, TIP[1], go * (2 - go))];
  paint({
    ...Object.fromEntries(["eye", "ahead", "right", "up", "focus", "scale", "far", "lens"].map((k) => [k, c[k]])), put: [c.x, c.y],
    studio, fat: (box ? 0 : FAT) * (1 - studio), edge: box ? clamp((t - AGAIN) / .3) : 0, frame: Math.floor(t * stage.fps + .01), moment: t * stage.fps, sink: press, tip,
    HALF: box ? [BOX.size / 2, BOX.size / 2] : [W / 2, H / 2], ROUND: box ? BOX.round : ROUND, label: box ? tick : label,
    drop: LAYERS.slice(0, 2).flatMap((l) => l.drop.map((v, k) => mix(v, l.sunk[k], press))),
    ground: slow || box ? 0 : -70 * apart[3] * studio,
    base: [...LAYERS.map((l, i) => (l.z ?? .02 + .02 * i) * studio + apart[i] * (i + 1) * GAP * (slow ? 1 - press * .55 : 1)), slow ? 8 + .16 * 165 * (1 - press * .55) + .3 + 9 * (1 - smooth(s / .8)) : 9 * studio + .01],
    thick: [...LAYERS.map((l) => (l.thick ?? 0) * studio), 1.4 * studio],
    alpha: [...LAYERS.map(box ? (l, i) => mix(now(l, i), HELD[l.name] ?? l.apart ?? l.rest, lifted(i)) : now), box && t > AGAIN ? 0 : cursor],
    body: [...LAYERS.map(held), cursor], ink: [...LAYERS.map((l) => rgb(l.ink)), [0, 0, 0]].flat(),
  });
  gl.finish(); if (gl.isContextLost()) throw new Error("the graphics card gave up");
  for (const s of SAYS) s.p.style.display = t + 1e-4 >= s.from && t + 1e-4 < s.to ? "" : "none";
  // The five pixels, measured on the sheet that is really touched: from above the button's edge to the tip.
  gap.style.display = slow && s > .8 ? "" : "none";
  if (slow) { const z = 9.7 + .16 * 165 * (1 - press * .55) + 9 * (1 - smooth(s / .8)), at = (x, y) => seen(c, [x, TIP[1] + y, z]).map((v) => v.toFixed(1)).join(" "); gap.setAttribute("d", `M${at(W / 2, 0)}L${at(TIP[0], 0)}M${at(W / 2, -1.6)}L${at(W / 2, 1.6)}`); }
  for (const r of ROWS) {
    const u = clamp((t - LIFT - (N - 1 - r.i) * EACH - .6) / .4), on = u > 0 && t < SHUT, z = (r.i + 1) * GAP + (r.l.thick ?? 0) / 2;
    const from = seen(c, [W / 2 + (r.i === 10 ? REACH : r.i === 2 ? 4 : r.i === 8 ? -44 : 0), 0, z + (r.l.z ?? 0)]), y = Math.round(from[1]);
    for (const p of [r.name.p, r.value.p]) { p.style.display = on ? "" : "none"; p.style.top = y - 22 + "px"; p.style.opacity = u; }
    r.s.style.display = on ? "" : "none"; r.s.setAttribute("d", `M${from[0] + 10} ${y + .5}H${mix(from[0] + 10, RIGHT - 16, out(u))}`);
  }
});

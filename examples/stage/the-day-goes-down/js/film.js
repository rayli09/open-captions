// One word to a step, and one step to a beat. The last word has to lead to the first.
const WORDS = ["The", "day", "goes", "down", "into", "the", "night,", "and", "the", "night", "goes", "down", "into", "the", "day,", "and"];
const FONT = "Futura", WEIGHT = 700, BEAT = 2 / 3, NOON = -.5;       // the step at which it is noon; half a round later it is midnight
const SIDES = [2, 1, 5, 4];       // steps between the corners: with the four corners, as many as there are words
const WIDE = 1.5, TILT = 40 * Math.PI / 180, SIZE = 138, MIDDLE = [864, 432];       // how wide the stairs are, how steeply we look down, pixels to a step

// ---- The stairs ----
// Each side goes down. A whole round ends lower than it began, and further back by just as much
// as makes up for it from where we stand: with no perspective the two are the same place.
const N = WORDS.length, BACK = SIDES[2] - SIDES[0], DROP = Math.SQRT2 * BACK * Math.tan(TILT) / N, SHIFT = [BACK, BACK, N * DROP];
if (SIDES.reduce((a, b) => a + b, 4) !== N || SIDES[3] - SIDES[1] !== BACK) throw new Error("the stairs do not close");
const STEPS = []; {
  let x = 0, y = 0; const add = (x0, x1, y0, y1, along) => STEPS.push({ box: [x0, x1, y0, y1], along });
  const [a, b, c, d] = SIDES; add(0, WIDE, 0, WIDE, 0);
  for (let i = 0; i < a; i++) add(WIDE + i, WIDE + i + 1, 0, WIDE, 0); x = WIDE + a; add(x, x + WIDE, 0, WIDE, 0);
  for (let i = 0; i < b; i++) add(x, x + WIDE, WIDE + i, WIDE + i + 1, 1); y = WIDE + b; add(x, x + WIDE, y, y + WIDE, 0);
  for (let i = 0; i < c; i++) add(x - i - 1, x - i, y, y + WIDE, 0); x -= c; add(x - WIDE, x, y, y + WIDE, 0);
  for (let i = 0; i < d; i++) add(x - WIDE, x, y - i - 1, y - i, 1);
}
// From the nearest to the furthest, by hand: true depth does not work on stairs that cannot be.
const corner = [0, SIDES[0] + 1, SIDES[0] + SIDES[1] + 2, N - SIDES[3] - 1], ORDER = [corner[2]];
for (let i = corner[2] - 1; i > corner[1]; i--) ORDER.push(i); for (let i = corner[2] + 1; i < corner[3]; i++) ORDER.push(i);
ORDER.push(corner[1], corner[3]); for (let i = corner[1] - 1; i > 0; i--) ORDER.push(i); for (let i = corner[3] + 1; i < N; i++) ORDER.push(i); ORDER.push(0);
const middle = (i) => { const k = ((i % N) + N) % N, turn = Math.floor(i / N), [a, b, c, d] = STEPS[k].box; return [(a + b) / 2 - turn * SHIFT[0], (c + d) / 2 - turn * SHIFT[1], -i * DROP]; };

// ---- The words, as they lie on the steps ----
const CELL = [480, 320], sheet = Object.assign(document.createElement("canvas"), { width: CELL[0] * 4, height: CELL[1] * 4 });
{
  const c = sheet.getContext("2d"); c.fillStyle = "#000"; c.fillRect(0, 0, sheet.width, sheet.height); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "alphabetic";
  WORDS.forEach((word, i) => { c.save(); c.translate((i % 4 + .5) * CELL[0], (Math.floor(i / 4) + .5) * CELL[1]); c.font = `${WEIGHT} 100px ${FONT}`; const size = Math.min(100 * 410 / c.measureText(word).width, 205); c.font = `${WEIGHT} ${size}px ${FONT}`; c.fillText(word, 0, size * .3); c.restore(); });
}

const RAYS = 32;       // to a pixel: more is smoother and slower
const paint = stage.shader(document.getElementById("picture"), `
    const int N = ${N}, RAYS = ${RAYS};
    uniform vec4 box[N]; uniform float top[N], along[N], hot[N], order[N];
    uniform vec4 balls[RAYS]; uniform vec3 shift, sun, sunlight, moon, moonlight, zenith, skyline; uniform float lamp, stars, frame; uniform sampler2D sheet;
    const float R = .29, PI = 3.14159265;
    vec3 ball; float step_; float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    // Two even numbers for sample k of a pixel. Dice leave dots in a soft shadow; these are spread so that any 32
    // of them fill the square evenly, and shuffled for each pixel and each use (Sobol's points, shuffled after Owen).
    uint pixel; uint turned(uint x) { x = (x << 16) | (x >> 16); x = ((x & 0x00ff00ffu) << 8) | ((x & 0xff00ff00u) >> 8); x = ((x & 0x0f0f0f0fu) << 4) | ((x & 0xf0f0f0f0u) >> 4); x = ((x & 0x33333333u) << 2) | ((x & 0xccccccccu) >> 2); return ((x & 0x55555555u) << 1) | ((x & 0xaaaaaaaau) >> 1); }
    uint shuffled(uint x, uint s) { x += s; x ^= x * 0x6c50b47cu; x ^= x * 0xb82f1e52u; x ^= x * 0xc7afe638u; return x ^ (x * 0x8d22f6e6u); }
    vec2 even(int k, int use) { uint s = (pixel + uint(use) * 0x9e3779b9u) * 0x85ebca6bu; s ^= s >> 13; uint n = turned(shuffled(turned(uint(k)), s)), y = 0u; for (uint v = 1u << 31, m = n; m != 0u; m >>= 1, v ^= v >> 1) if ((m & 1u) == 1u) y ^= v; return vec2(turned(shuffled(n, s * 3u + 1u)) >> 8, turned(shuffled(turned(y), s * 7u + 5u)) >> 8) / 16777216.; }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }

    // Grain: whole numbers, as a sine of large ones is not the same from the first frame to the last.
    float speck(vec2 p, uint kind) { ivec2 i = ivec2(floor(p)); vec2 f = smoothstep(0., 1., fract(p)); vec4 h; for (int k = 0; k < 4; k++) { uint x = uint(i.x + (k & 1)) * 1973u + uint(i.y + (k >> 1)) * 9277u * 65537u + (uint(frame) * 4u + kind) * 0x9e3779b9u; x = (x ^ (x >> 15)) * 0x2c1b3c6du; x = (x ^ (x >> 12)) * 0x297a2d39u; h[k] = float((x ^ (x >> 15)) >> 8) / 16777216.; } return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }

    // A step is a block that goes down for ever.
    bool block(int i, vec3 o, vec3 d, vec3 off, out float near, out vec3 n) {
      vec3 lo = vec3(box[i].x, box[i].z, -60.) + off, hi = vec3(box[i].y, box[i].w, top[i]) + off, a = (lo - o) / d, b = (hi - o) / d, s = min(a, b), e = max(a, b);
      near = max(s.x, max(s.y, s.z)); float far = min(e.x, min(e.y, e.z)); n = -sign(d) * step(vec3(near), s); return near < far && far > 0.;
    }
    float sphere(vec3 o, vec3 d, vec3 c) { vec3 q = o - c; float b = dot(q, d), k = b * b - dot(q, q) + R * R; return k < 0. ? 1e9 : -b - sqrt(k) > .001 ? -b - sqrt(k) : 1e9; }
    // Where the ball is for somebody on step i: the nearer way round.
    vec3 ballFrom(int i) { float turns = floor((float(i) - step_) / float(N) + .5); return ball - turns * shift; }
    // What a ray meets that starts on step i. It sees half a round up and half a round down.
    float trace(int i, vec3 o, vec3 d, bool withBall, out int hit, out vec3 n) {
      float best = 1e9; hit = -1; vec3 m; float s;
      for (int k = -N / 2; k < N / 2; k++) { int j = i + k; vec3 off = vec3(0); if (j >= N) { j -= N; off = -shift; } else if (j < 0) { j += N; off = shift; } if (block(j, o, d, off, s, m) && s > .0005 && s < best) { best = s; hit = j; n = m; } }
      if (withBall) { s = sphere(o, d, ballFrom(i)); if (s < best) { best = s; hit = N; n = normalize(o + d * s - ballFrom(i)); } }
      return best;
    }
    vec3 sky(vec3 d) { return mix(skyline, zenith, smoothstep(-.1, .8, d.z)); }
    vec3 somewhere(int k, int use) { vec2 e = even(k, use); float z = e.x * 2. - 1., a = e.y * 2. * PI; return vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z); }
    const vec3 PLASTER = vec3(.74, .67, .585), CORAL = vec3(.90, .20, .09);

    // ---- Plaster: a height, and what wore it. f lies in the wall or the step, in steps ----
    float pits(vec2 f, float many) { vec2 q = f * 11., id = floor(q); float r = hash(id + 3.7); return r > many ? 0. : smoothstep(1., .45, length(fract(q) - .25 - .5 * vec2(hash(id + 9.1), hash(id + 5.3))) / (.06 + .16 * r / many * hash(id + 1.3))); }
    float trowel(vec2 f) { float h = 0.; for (float k = 0.; k < 2.; k++) { vec2 q = f / 1.1 + k * .5, id = floor(q), in_ = q - id - .5; float r = hash(id + k * 31.); vec2 c = in_ + 1.1 * vec2(cos(r * 40.), sin(r * 40.)); vec2 edge = smoothstep(.5, .3, abs(in_)); h += edge.x * edge.y * noise(vec2(length(c) * 24., atan(c.y, c.x) * 3. + r * 90.)); } return h; }
    float inkAt(int i, vec2 q) {
      vec2 mid = vec2(box[i].x + box[i].y, box[i].z + box[i].w) * .5, u = along[i] > .5 ? vec2(mid.x - q.x, q.y - mid.y) : vec2(q.y - mid.y, q.x - mid.x), at_ = u / vec2(1.5, 1.) + .5;
      at_ += (vec2(noise(q * 31.), noise(q * 31. + 77.)) - .5) * .009;       // the brush does not keep to the line
      return any(lessThan(at_, vec2(0))) || any(greaterThan(at_, vec2(1))) ? 0. : smoothstep(.3, .7, textureLod(sheet, (vec2(i % 4, i / 4) + at_) / 4., 0.).r);
    }
    float height(int i, vec2 f, bool flat_) { float h = .030 * noise(f * 2.3) + .0068 * trowel(f) * noise(f * 1.9 + 30.) + .0011 * noise(f * 52.) + .0022 * noise(f * 17.) - .006 * pits(f, .13); return flat_ ? h + .0035 * inkAt(i, f) : h; }
    bool solid(int i, vec3 q) { for (int k = -1; k < 2; k++) { int j = i + k; vec3 off = vec3(0); if (j >= N) { j -= N; off = -shift; } else if (j < 0) { j += N; off = shift; } q -= off; if (q.x > box[j].x && q.x < box[j].y && q.y > box[j].z && q.y < box[j].w && q.z < top[j]) return true; q += off; } return false; }
    // Edges are a little round and catch the light, here and there a chip is gone, and dust lies in the corners.
    void edges(int i, vec3 p, inout vec3 n, out float chip, out float dust) {
      vec3 g = n, lo = vec3(box[i].x, box[i].z, -60.), hi = vec3(box[i].y, box[i].w, top[i]); chip = dust = 0.;
      for (int a = 0; a < 3; a++) for (float s = -1.; s < 2.; s += 2.) {
        if (abs(g[a]) > .5) continue; float d = s > 0. ? hi[a] - p[a] : p[a] - lo[a]; vec3 t = vec3(0); t[a] = s;
        if (d < .16) { vec3 out_ = p + t * (d + .01) - g * .03;
          if (!solid(i, out_)) { float l = dot(p, abs(cross(g, t))) + float(a) * 7.3, big = smoothstep(.74, .84, noise(vec2(l * 5.1, 3.) + float(i))) * noise(vec2(l * 31., 8.)), wide = .013 + .010 * noise(vec2(l * 11., 1.)) + .055 * big, k = smoothstep(wide, wide * .25, d); n += t * k * .85; chip = max(chip, k * smoothstep(.1, .4, big)); }
          else if (solid(i, out_ + g * .06)) dust = max(dust, 1. - d / .16); }
      }
      if (g.z < .5) for (float z = .02; z < .1; z += .02) if (solid(i, p + g * .03 - vec3(0, 0, z))) { dust = max(dust, 1. - z / .1); break; }
      n = normalize(n);
    }

    // ---- Windows: a hole .17 deep with a sill, a frame and a pane. Seen from the wall: along it, down it, into it ----
    const float DEEP = .17; vec3 wall, spot; bool fitted, nook;       // where a ray starts, if a window is near
    bool hole(vec2 w) { return abs(w.x) < .17 && w.y < .5 && (w.y > 0. || length(w) < .17); }
    vec3 local(vec3 d) { return vec3(abs(wall.x) > .5 ? d.y : d.x, -d.z, -dot(d, wall)); }
    vec3 world(vec3 d) { return (abs(wall.x) > .5 ? vec3(0, d.x, 0) : vec3(d.x, 0, 0)) - vec3(0, 0, d.y) - wall * d.z; }
    bool sill(vec3 o, vec3 d, out float near, out vec3 n) { vec3 a = (vec3(-.222, .5, -.065) - o) / d, b = (vec3(.222, .555, .001) - o) / d, s = min(a, b), e = max(a, b); near = max(s.x, max(s.y, s.z)); n = -sign(d) * step(vec3(near), s); return near < min(e.x, min(e.y, e.z)); }
    bool shut(vec3 l) { if (!fitted) return false; vec3 d = local(l), n; float s; if (sill(spot, d, s, n) && s > .0005) return true; return nook && (d.z >= 0. || !hole(spot.xy - d.xy * spot.z / d.z)); }

    // Light straight from the sun, the moon and the ball. n is the bent normal of the plaster.
    vec3 direct(int i, vec3 p, vec3 n, bool isBall, int k, int use) {
      vec3 light = vec3(0), m; int h;
      if (sunlight.r > .001) { vec3 l = normalize(sun + somewhere(k, use) * .035); if (dot(n, l) > 0. && !shut(l) && trace(i, p, l, !isBall, h, m) > 1e8) light += sunlight * dot(n, l); }
      if (moonlight.b > .001) { vec3 l = normalize(moon + somewhere(k, use + 1) * .06); if (dot(n, l) > 0. && !shut(l) && trace(i, p, l, !isBall, h, m) > 1e8) light += moonlight * dot(n, l); }
      if (!isBall && lamp > .001) { vec3 q = ballFrom(i) + somewhere(k, use + 2) * R * .8 - p; float far = length(q); q /= far; if (dot(n, q) > 0. && !shut(q) && trace(i, p, q, false, h, m) > far) light += vec3(1., .47, .14) * lamp * dot(n, q) / (far * far + .06); }
      return light;
    }
    // Colour and bent normal of a step or a wall.
    vec3 surface(int i, vec3 p, inout vec3 n, out vec3 glow) {
      glow = vec3(0); bool flat_ = n.z > .5, side = abs(n.x) > .5; vec2 f = flat_ ? p.xy : side ? p.yz + 17. : p.xz + 41.; vec3 g = n; float chip, dust, e = .005, h = height(i, f, flat_), down = top[i] - p.z;
      vec2 slope = vec2(height(i, f + vec2(e, 0), flat_) - h, height(i, f + vec2(0, e), flat_) - h) / e;
      edges(i, p, n, chip, dust); n = normalize(n - (flat_ ? vec3(slope, 0) : side ? vec3(0, slope) : vec3(slope.x, 0, slope.y)) * (1. + chip * 1.5));
      float cloud = noise(f * 1.3 + 5.) * .6 + noise(f * 3.7) * .4, hollow = pits(f, .13);
      vec3 c = PLASTER * (.95 + .17 * cloud + .07 * noise(f * 43.)) * mix(vec3(1.02, 1., .97), vec3(.97, 1., 1.04), noise(f * 2.1 + 9.));
      if (flat_) {
        if (i % 2 == 1) c *= mix(vec3(.93, .74, .66), vec3(1, .93, .9), chip);       // every other step in rose; a chip shows what is under it
        vec2 foot = p.xy - vec2(box[i].x + box[i].y, box[i].z + box[i].w) * .5; float trod = exp(-dot(foot, foot) * 9.), ink = inkAt(i, p.xy);
        // Paint misses the pits, is thin in places, and thinnest where the ball comes down.
        ink *= (1. - .9 * hollow) * (1. - .7 * smoothstep(.79, .89, noise(f * 44.) * .55 + noise(f * 8.) * .45 + trod * .05)) * (1. - chip);
        c = mix(c, mix(vec3(.012, .015, .046) * (.5 + .7 * noise(f * 6.)), vec3(.84, .07, .015) * (.86 + .2 * noise(f * 6.)), hot[i]), ink); glow = ink * hot[i] * hot[i] * vec3(1., .54, .18) * sqrt(lamp) * 1.4;
      } else c *= 1. - .20 * pow(noise(vec2(f.x * 19., f.y * .7)), 2.) * exp(-down * 1.6) * smoothstep(0., .1, down);       // rain from the edge above
      return c * (1. - .35 * hollow) * (1. + .10 * chip) * (1. - .26 * dust * dust * (.5 + noise(f * 13.)));
    }
    vec3 ground(vec2 p, float stars) { vec3 c = mix(skyline, zenith, smoothstep(-.1, 1.1, 1. - p.y)); vec2 q = p * vec2(160., 90.), id = floor(q); float r = hash(id); vec2 star = fract(q) - .2 - .6 * vec2(hash(id + 4.), hash(id + 8.)); c += stars * step(.98, r) * smoothstep(.17, .02, length(star) * (.8 + 1.1 * hash(id + 2.))) * vec3(.8, .9, 1.) * fract(r * 777.); return c; }
    void main() {
      const vec3 forward = -vec3(${(Math.cos(TILT) / Math.SQRT2).toFixed(7)}, ${(Math.cos(TILT) / Math.SQRT2).toFixed(7)}, ${Math.sin(TILT).toFixed(7)}), right = vec3(-.70710678, .70710678, 0), up = vec3(-${(Math.sin(TILT) / Math.SQRT2).toFixed(7)}, -${(Math.sin(TILT) / Math.SQRT2).toFixed(7)}, ${Math.cos(TILT).toFixed(7)});
      vec3 total = vec3(0); pixel = uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u;
      for (int ray = 0; ray < RAYS; ray++) {
        ball = balls[ray].xyz; step_ = balls[ray].w;       // each ray has its own moment, which blurs the ball as a shutter would
        fitted = nook = false; vec2 e = even(ray, 0), jitter = .5 + .85 * (1. - sqrt(1. - abs(e * 2. - 1.))) * sign(e - .5), px = at * vec2(1920, 1080) + jitter - .5;
        vec3 o = right * (px.x - ${MIDDLE[0].toFixed(1)}) / ${SIZE.toFixed(1)} - up * (px.y - ${MIDDLE[1].toFixed(1)}) / ${SIZE.toFixed(1)} + vec3(${middle(0).map((v, k) => k < 2 ? "2.0" : "0.0").join(", ")}) - forward * 40., p, n, m, c, glow, shine = vec3(0); float s, best = 1e9; int i = -1;
        vec3 behind = ground(px / vec2(1920, 1080), 0.);
        for (int k = 0; k < N; k++) { int j = int(order[k]); if (block(j, o, forward, vec3(0), s, m)) { i = j; best = s; n = m; break; } }
        // The ball is as near as the step it is over.
        int over = int(mod(floor(step_ + .5), float(N))); vec3 b = ballFrom(over); s = sphere(o, forward, b); bool isBall = false;
        if (s < 1e8) { isBall = true; if (i >= 0) { float gap = float(i) - float(over); gap -= float(N) * floor(gap / float(N) + .5); float turns = floor((float(i) - gap - float(over)) / float(N) + .5); int a = -1, z = -1; for (int k = 0; k < N; k++) { if (int(order[k]) == i) a = k; if (int(order[k]) == over) z = k; }
          if (abs(gap) <= 2.) { vec3 off = -shift * floor((float(over) + gap) / float(N)); float there; vec3 u; block(i, o, forward, off, there, u); isBall = s < there; } else isBall = a > z; } }
        if (isBall) { i = over; p = o + forward * s; n = normalize(p - b); float a = step_ * PI * .5, seam = abs(dot(n, vec3(cos(a) * .7, cos(a) * .7, sin(a)))); vec3 r = reflect(forward, n);
          c = CORAL * (.9 + .14 * noise(n.xy * 9. + n.z * 7.)) * (1. - .4 * smoothstep(.05, .02, seam)); n = normalize(n + (vec3(noise(n.yz * 31.), noise(n.zx * 31.), noise(n.xy * 31.)) - .5) * .07);
          shine = sunlight * (.5 * pow(max(0., dot(r, sun)), 90.) + .06 * pow(max(0., dot(r, sun)), 9.)) + sky(r) * .5 * pow(1. + dot(n, forward), 3.); glow = CORAL * vec3(1.1, 1.6, 1.2) * lamp * (.22 + .95 * pow(max(0., -dot(n, forward)), 1.6)); }
        else if (i < 0) { total += ground(px / vec2(1920, 1080), stars); continue; }
        else { p = o + forward * best; wall = n; c = surface(i, p, n, glow); }
        float down = top[i] - p.z; vec3 light = vec3(0); bool pane = false;
        // Windows go down with the stairs: they have to, on a house like this.
        if (!isBall && wall.z < .5) {
          float wide = abs(wall.x) > .5 ? box[i].w - box[i].z : box[i].y - box[i].x, cell = wide > 1.2 ? .75 : 1., u = abs(wall.x) > .5 ? p.y - box[i].z : p.x - box[i].x, row = floor((down - .75) / 1.35);
          float r = hash(vec2(float(i) * 7.3 + floor(u / cell) * 3.7 + wall.x * 5., row * 3.1 + wall.y)), lit = step(.2, r) * smoothstep(0., .12, lamp - .05 - fract(r * 17.) * .5) * (.45 + .4 * fract(r * 7.)); vec3 warm = vec3(1., .46, .14) * lit, f = local(forward);
          if (row >= 0.) { vec3 w = vec3(mod(u, cell) - cell * .5, mod(down - .75, 1.35) - .3, 0), at_ = w; fitted = true;
            if (sill(w, f, s, m) && s <= 0.) { at_ = w + f * s; n = normalize(world(m) + .35 * (n - wall)); c = PLASTER * (1.02 - .2 * noise(p.xy * 21. + p.z * 13.)); glow = warm * .10 * step(.5, -m.y) * smoothstep(.2, .1, abs(at_.x)); }
            else if (hole(w.xy)) { nook = true; float deep = DEEP / f.z, t = min(min((sign(f.x) * .17 - w.x) / f.x, (.5 - w.y) / f.y), deep); m = t < (.5 - w.y) / f.y ? vec3(-sign(f.x), 0, 0) : vec3(0, -1, 0);
              float qa = dot(f.xy, f.xy), qb = dot(w.xy, f.xy), arch = (-qb + sqrt(max(0., qb * qb - qa * (dot(w.xy, w.xy) - .0289)))) / qa; if (arch < t && w.y + f.y * arch < 0.) { t = arch; m = vec3(-(w.xy + f.xy * t) / .17, 0); }
              at_ = w + f * t; if (t < deep) { n = normalize(world(m) + .5 * (n - wall)); c *= .95; glow = warm * .30 * at_.z / DEEP; }
              else { vec2 q = at_.xy; n = wall; at_.z -= .012;
                if (abs(q.x) > .146 || q.y > .474 || (q.y < 0. && length(q) > .146) || abs(q.x) < .010 || abs(q.y - .13) < .010 || abs(q.y) < .008) { c = vec3(.40, .33, .26); glow = warm * .12; }
                else { pane = true; float cloth = step(.05 + .012 * sin(q.y * 30.) + .16 * fract(r * 53.), q.x * (fract(r * 31.) > .5 ? 1. : -1.)); c = mix(vec3(.035, .045, .07), vec3(.17, .15, .13) * (.8 + .2 * sin(q.x * 260.)), cloth); glow = warm * mix(1.5 - 1.3 * smoothstep(-.1, .5, q.y), 1.15, cloth) + skyline * .03; } } }
            else c *= 1. - .30 * smoothstep(.555, .60, w.y) * exp(-(w.y - .555) * 3.6) * smoothstep(.235, .17, abs(w.x)) * noise(vec2(w.x * 46. + r * 90., w.y * 1.7)) * (.6 + 6. * w.x * w.x / .05 * .2);       // rain from the sill
            p += world(at_ - w); spot = at_; }
        }
        p += (isBall ? n : nook ? vec3(0) : wall) * .002; light = direct(i, p, n, isBall, ray, 1);
        // One bounce: a ray in any direction brings the sky, or the light on what it meets.
        for (int k = 0; k < 3; k++) { int at_ = ray + k * RAYS; vec3 d = normalize(n + somewhere(at_, 4) * .999), u; int h; if (shut(d)) { light += sky(wall) * PLASTER * .3 / 3.; continue; } float far = trace(i, p, d, !isBall, h, u); if (far > 1e8) light += sky(d) / 3.; else if (h == N) light += CORAL * (sky(u) * .7 + sunlight * max(0., dot(u, sun)) * .5) / 3.; else if (h >= 0) { bool f = fitted; fitted = false; vec3 q = p + d * far + u * .002; light += PLASTER * (direct(i, q, u, false, at_, 5) + .22 * sky(u)) / 3.; fitted = f; } }
        vec3 got = c * light * (pane ? .6 : 1.) + glow + shine;
        got = mix(got, behind, smoothstep(1.2, 6.5, down) * float(!isBall));
        total += min(got, vec3(6));
      }
      // The camera: the lamp glows a little in the lens, corners are darker, and the film has a fine grain, new in each frame.
      vec2 px = at * vec2(1920, 1080), mid = at - .5; vec3 x = total / float(RAYS), b = ballFrom(int(mod(floor(balls[0].w + .5), float(N)))) - vec3(2, 2, 0); vec2 to = (px - vec2(${MIDDLE.map((v) => v.toFixed(1)).join(", ")})) / ${SIZE.toFixed(1)} - vec2(dot(b, right), -dot(b, up));
      x += vec3(1., .40, .13) * lamp * .0045 / (.09 + dot(to, to) * (.4 + dot(to, to))); x *= 1. - .2 * dot(mid, mid); x = pow(1. - exp(-x * 1.25), vec3(1. / 2.2));
      float grain = speck(px * .62, 0u) + speck(px * .93, 1u) - 1. + .5 * (speck(floor(px), 2u) - .5); x += grain * .028 * (.35 + 2.6 * x.g * (1. - x.g)) * vec3(1., .96, 1.06);
      colour = vec4(x, 1);
    }`);

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
stage.draw((t) => {
  const at = t / BEAT % N, hour = (at - NOON) / N * 2 * Math.PI;       // hour: 0 at noon, half a turn at midnight
  // The ball falls from one step to the next.
  const HOP = .95, fall = (at) => { const i = Math.floor(at + 1e-6), f = Math.max(0, at - i), a = middle(i), b = middle(i + 1), rise = f * (Math.sqrt(HOP) + Math.sqrt(HOP + DROP)) - Math.sqrt(HOP); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + HOP - rise * rise + .29, i + f]; };
  const balls = Array.from({ length: RAYS }, (_, k) => fall(at + (k * .618 % 1) * .5 / stage.fps / BEAT)).flat();
  // Steps give a little under it, and their words stay warm for a while.
  const since = STEPS.map((_, k) => (at - k + N) % N), top = STEPS.map((_, k) => -k * DROP - .07 * Math.exp(-since[k] * 5) * Math.cos(since[k] * 9)), hot = since.map((s) => s < 1 ? 1 : Math.exp(-(s - 1) * 1.1) * soft(s, N - 1, N - 3));
  // The sun goes over from right to left, and the moon after it.
  const way = (h) => unit([-Math.SQRT1_2 * -Math.sin(h) + .62, Math.SQRT1_2 * -Math.sin(h) + .2, Math.cos(h) * .9]), sun = way(hour), moon = way(hour + Math.PI);
  const day = soft(sun[2], -.12, .5), low = Math.exp(-(((sun[2] - .05) / .26) ** 2)), night = 1 - soft(sun[2], -.3, .12);
  paint({
    box: STEPS.flatMap((s) => s.box), top, along: STEPS.map((s) => s.along), hot, order: ORDER, shift: SHIFT, balls, sheet,
    sun, sunlight: blend([1.75, 1.5, 1.15], [2.9, 1.15, .38], low).map((v) => v * soft(sun[2], -.02, .22)), moon, moonlight: [.07, .12, .27].map((v) => v * soft(moon[2], .05, .4)),
    zenith: blend(blend([.010, .018, .07], [.28, .52, .80], day), [.34, .26, .48], low * .7), skyline: blend(blend([.022, .042, .13], [.72, .80, .82], day), [1.0, .46, .30], low * .85), lamp: night * 1.65, stars: night, frame: Math.round(t * stage.fps) % Math.round(N * BEAT * stage.fps),
  });
  stage.says(WORDS[Math.floor(at + 1e-6)]);
});

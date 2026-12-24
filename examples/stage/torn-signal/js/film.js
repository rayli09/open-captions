const W = 1920, H = 1080, TAU = Math.PI * 2;
const SANS = '"Inter Display"', MONO = "Menlo";
const sheet = (width = W, height = H) => new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true });
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, x) => a + (b - a) * x;
const out = (x) => 1 - (1 - clamp(x)) ** 3;
const dice = (n, k = 0) => { let x = Math.imul((n + 1) * 7919 + k * 104729, 0x9e3779b1); x = Math.imul(x ^ (x >>> 15), 0x85ebca6b); x ^= x >>> 13; return (x >>> 0) / 4294967296; };

const pictures = new OffscreenCanvas(W, H);
const develop = stage.shader(pictures, `
    uniform sampler2D photo, flat_, atlas; uniform int kind; uniform float f, seed; uniform vec3 paper, view; uniform vec4 ring; uniform float dither, span;
    uniform vec4 tiles[11]; uniform vec4 poses[11]; uniform int count;
    ${TOOLS}
    const vec2 SIZE = vec2(1920, 1080);

    // The sea: view is the middle and the width of what is seen, in the photo's own pixels.
    vec3 sea(vec2 p) {
      vec2 q = view.xy + (p - SIZE * .5) * view.z / 1920.;
      q += 5. * (vec2(noise(q * .008 + f * .012), noise(q * .008 + 40. - f * .01)) - .5) * smoothstep(1560., 1300., q.y);
      float deep = smoothstep(1600., 1900., q.y); q += deep * vec2(3.5 * sin(q.y * .09 + f * .16 + 3. * noise(q * .02)), 4. * (noise(vec2(q.x * .02 + f * .02, q.y * .05 - f * .07)) - .5));
      vec3 c = textureLod(photo, q / vec2(1620, 2520), 0.).rgb;
      c = pow(c, vec3(.86)) * vec3(.98, 1.03, 1.02); c = mix(c, c * c * (3. - 2. * c), .25);
      float g = noise(p * .55 + f * 91.) + noise(p * .9 + f * 37.) - 1.; c += .034 * g * (.35 + sqrt(max(c.g, 0.)));
      return c * (.4 + .6 * lamp(p));
    }

    // A page on a monitor, photographed close by from the left: sharp where the words are.
    vec3 shot(vec2 p, vec2 eye, float bend, float lean, float reach) {      // flat_ holds a page larger than the frame, shrunk: span
      vec2 o = (p - eye) / 960.; float r2 = dot(o, o); vec2 q = o * (1. + bend * r2); q /= 1. - lean * q.x; q = turn(-.022 + .02 * q.x) * q; q.y -= .03 * q.x * q.x;
      float far = max(length(o * vec2(.8, 1.35)) - reach, 0.), blur = 1.2 + 26. * far * far + 16. * far; vec3 sum = vec3(0); float w = 0., spin = 6.28 * hash(p);
      for (int i = 0; i < 20; i++) { float k = float(i) + .5, a = k * 2.39996 + spin; vec2 s = q * 960. + eye + blur * sqrt(k / 20.) * vec2(cos(a), sin(a));
        vec3 c = textureLod(flat_, s / SIZE / span, max(0., log2(blur * .45 / span))).rgb; float y = 1. + 3. * dot(c, c); sum += c * y; w += y; }
      vec3 c = sum / w; float row = q.y * 960. + 540.;
      return c * (1. + .075 * smoothstep(-.5, .5, cos(row * 6.2832 / 5.2)) - .0375);
    }
    vec3 page(vec2 p) {
      vec2 mid = vec2(960, 534), half_ = vec2(790, 443), d = abs(p - mid) - half_ + 30.; float edge = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - 30.;
      vec3 c = shot(p, vec2(720, 540), -.05, .2, .3) * (.5 + .5 * lamp(p)) * .9;
      return mix(c, vec3(.008, .008, .013), smoothstep(-1., 1., edge));
    }

    // Windows thrown on a table: where, how wide, when they land; how they lie.
    vec3 pile(vec2 p) {
      vec3 c = paper * lamp(p);
      vec4 word = textureLod(flat_, at, 0.); c = mix(c, word.rgb, word.a);
      for (int i = 0; i < count; i++) {
        vec4 tile = tiles[i], pose = poses[i]; float age = f - tile.w; if (age < 0.) continue;
        float come = exp(-age * .75); vec2 q = p - tile.xy - pose.zw * come; q = turn(pose.x + .1 * come * sign(pose.x)) * q / (1. + .22 * come);
        vec2 u = q / tile.z; u /= 1. + pose.y * u.x; u.y += .16 * (u.x * u.x - .1) * (pose.y > 0. ? 1. : -1.); u.x += .1 * u.y * u.y * sign(pose.y);
        vec2 h = abs(u) - vec2(.5, .3125) + .012; float edge = (length(max(h, 0.)) + min(max(h.x, h.y), 0.) - .012) * tile.z;
        vec2 hs = abs(u - vec2(.008, .022)) - vec2(.49, .3); float shade = (length(max(hs, 0.)) + min(max(hs.x, hs.y), 0.)) * tile.z; c *= 1. - .42 * exp(-max(shade, 0.) / 16.) * step(-1., shade + 1e5);
        if (edge < 1.) { vec2 cell = vec2(i % 4, i / 4), v = (clamp(u + vec2(.5, .3125), vec2(.003), vec2(.997, .622)) / vec2(1, .625) + cell) / vec2(4, 3);
          vec2 fringe = vec2(.00035, 0) * u.x; vec3 s = vec3(textureLod(atlas, v + fringe, .6).r, textureLod(atlas, v, .6).g, textureLod(atlas, v - fringe, .6).b);
          s = (s * .84 + .012) * (.82 + .5 * (u.x * sign(pose.y) * .5 + .3 - .45 * u.y)); c = mix(c, s, smoothstep(1., -.6, edge)); }
      }
      return c;
    }

    // The clouds in two inks and a hatching.
    vec3 stripes(vec2 p) {
      vec2 q = p / 1920. + vec2(.004 * f, -.003 * f); float v = .62 * fbm(q * 3.1 + 11.) + .28 * fbm(q * 9. + 3.) + .1 * noise(q * 60.);
      float cut = mix(.66, .36, smoothstep(0., 12., f)), light = v - cut + .12 * (.5 - length((p - vec2(860, 560)) / vec2(1500, 800)));
      float hatch = smoothstep(-.06, .06, sin((p.x + p.y * .62) * 6.2832 / 62.) + .1);
      return paper * lamp(p) * (light > .055 ? 1. : light > -.055 ? hatch : 0.);
    }

    // A band of light: ring holds the inner and the outer half axes.
    vec3 band(vec2 p, vec3 edge, vec3 core) {
      vec2 q = p - vec2(960, 536); vec2 n = normalize(vec2(q.x, q.y * 1.75)); float a = atan(n.y, n.x), wob = 1. + .02 * (noise(n * 3. + 20. + f * .07) - .5) + .012 * (noise(n * 9. + 40. + f * .14) - .5);      // noise read round a circle has no seam
      float i = length(q / ring.xy) * wob - 1., o = 1. - length(q / ring.zw) * wob; float s = i * ring.y / (i * ring.y + o * ring.w); if (i < 0.) s = 0.; if (o < 0.) s = 1.;
      float in_ = smoothstep(-.0, .5, s), up = smoothstep(0., .34, s) * smoothstep(1., .7, s), heart = smoothstep(.2, .5, s) * smoothstep(.92, .58, s);
      float gleam = .72 + .42 * noise(vec2(cos(a + f * .05), sin(a + f * .05)) * 1.9 + 9.) + .2 * (noise(n * (5. + 2. * s) + 60. + f * .07) - .5);
      vec3 c = mix(edge * up, core, heart * .92) * mix(1., gleam, .75) ; c = max(c, edge * edge * .5 * smoothstep(-.12, .05, i) * smoothstep(-.12, .05, o) * .35);
      return hash(floor(p / 4.) + 3.) < dither ? c : vec3(0);
    }

    vec3 iris(vec2 p) {
      vec2 q = (p - vec2(960, 536)) * vec2(1, 1.32); float r = length(q), a = atan(q.y, q.x), big = mix(430., 640., smoothstep(-2., 14., f)), z = r / (1. + f * .012);
      vec2 way = vec2(cos(a), sin(a)); float fibre = 0., k = 1.; for (int i = 0; i < 4; i++) { float n = 5.5 * exp2(float(i)); fibre += k * (1. - abs(2. * noise(vec2(way * n + 30.) + vec2(z * .0021 * k, 0)) - 1.)); k *= .5; }
      fibre /= 1.875; float fine = noise(vec2(way * 90. + 200.) + z * .004), folds = noise(way * 3.2 + z * .0032 + 5.);
      float ragged = r - big - 90. * (noise(way * 9. + 60.) - .5) - 46. * (fine - .5) - 60. * (folds - .5);
      vec3 c = mix(vec3(.3, .06, .03), vec3(.82, .29, .13), smoothstep(.25, .85, fibre * .8 + .3 * folds)); c = mix(c, vec3(.95, .62, .3), .55 * smoothstep(.62, .95, fibre) * smoothstep(700., 80., ragged));
      c *= .86 + .28 * fine; c *= mix(1., .55, smoothstep(500., 1100., r)); float collar = smoothstep(150., 210., ragged) * smoothstep(300., 220., ragged); c *= 1. - .22 * collar;
      c *= smoothstep(-20., 150., ragged); c += vec3(.35, .1, .05) * exp(-pow((ragged - 60.) / 50., 2.)) * .35 * fibre;
      return c * (.35 + .65 * lamp(p));
    }

    // A struck string of light, and the shock of it.
    float bolt(vec2 p, float n) { float x = 1322. + 26. * sin(p.y * .0052 + f * .23) + 12. * sin(p.y * .012 - f * .31), y = p.y / 90.; return abs(p.x - x - (n - 1.) * 14. - 230. * (fbm(vec2(y + n * 31., floor(f * .5) * 3.7 + n)) - .48)); }
    vec3 beam(vec2 p) {
      vec2 hub = vec2(1322, 540); float x = 1322. + 26. * sin(p.y * .0052 + f * .23) + 12. * sin(p.y * .012 - f * .31), d = abs(p.x - x), grown = smoothstep(0., 7., f) * 700., on = smoothstep(grown + 40., grown - 60., abs(p.y - 540.));
      vec3 c = vec3(.008, .005, .035) * lamp(p) + on * (vec3(.3, .14, .72) * .62 * exp(-d / 105.) + vec3(.42, .3, 1.) * .7 * exp(-d / 26.) + vec3(.2, .1, .5) * .5 * exp(-d / 300.));
      float side = clamp((p.x - x) / 16., -1., 1.); c = mix(c, side < 0. ? vec3(.42, .72, 1.) : vec3(1., .5, .92), on * smoothstep(27., 15., d) * .9); c = mix(c, vec3(1.), on * smoothstep(19., 9., d));
      for (int i = 0; i < 3; i++) { float n = float(i), t = bolt(p, n), live = smoothstep(.28, .5, noise(vec2(p.y * .008 + n * 9., floor(f * .5) + n))); c += on * live * vec3(.32, .5, 1.) * (1.25 * exp(-t / 1.7) + .3 * exp(-t / 9.)); }
      float shock = 40. + 1080. * (1. - exp(-f * .125)), s = length(p - hub) - shock, fade = exp(-f * .115); c += vec3(.55, .36, .98) * fade * 1.5 * (exp(-pow(s / 34., 2.)) + .35 * exp(-abs(s) / 60.));
      float flash = exp(-f * 1.1); c += flash * (vec3(1) * exp(-pow(length((p - hub) * vec2(1, 1.25)) / 95., 4.)) * 1.6 + vec3(.55, .5, .75) * (.7 * exp(-length(p - hub) / 420.) + .7 * exp(-abs(p.y - 540.) / 8. - abs(p.x - hub.x) / 260.)));
      for (int i = 0; i < 60; i++) { float n = float(i); vec2 o = vec2(1322. + (hash(vec2(n, 1.)) - .5) * (300. + 34. * f) * 1.7, 1080. * fract(hash(vec2(n, 2.)) - f * .004 * (hash(vec2(n, 3.)) - .3))); float l = length(p - o); c += vec3(.75, .7, 1.) * (.25 + .75 * hash(vec2(n, 4.))) * smoothstep(4.2, 1.2, l) * smoothstep(1., 5., f); }
      return c;
    }

    // The edge of a planet, from low orbit, and something coming down through its air.
    // Heaped clouds are a height map: creases below, round tops. Far away the small ones melt into their mean.
    float heap(vec2 g, float foot) {
      float cover = .55 * noise(g * .16 + 3.) + .3 * noise(g * .43 + 8.) + .15 * noise(g * 1.1 + 2.), v = 0., a = .5; vec2 q = g + 1.2 * vec2(noise(g * .5), noise(g * .5 + 9.));
      for (int i = 0; i < 6; i++) { v += a * mix(.33, abs(2. * noise(q) - 1.), smoothstep(1.1, .4, foot * exp2(float(i)))); q = mat2(1.6, 1.2, -1.2, 1.6) * q + 5.3; a *= .5; }
      return clamp((v - mix(.44, .02, smoothstep(.34, .6, cover))) * 1.55, 0., 1.);
    }
    vec2 ground(vec2 p, float d) { float w = 1. / (d + 64.); return vec2((p.x - 700.) * w * 9., 11000. * w - f * .025); }
    vec3 planet(vec2 p) {
      const float R = 6400.; vec2 hub = vec2(560, 318. + R), q = p - hub; float d = R - length(q); vec3 c = vec3(.012, .014, .022) + .03 * fbm(p * .003) * smoothstep(-320., -60., d);
      c += vec3(.8) * step(.9992, hash(floor(p / 2.))) * hash(floor(p / 2.) + 9.) * smoothstep(-40., -200., d); float air = min(d, 0.); c += vec3(.42, .62, .9) * .62 * exp(air / 7.) + vec3(.12, .27, .54) * .6 * exp(air / 24.) + vec3(.03, .07, .2) * exp(air / 90.);
      if (d > -2.) {
        float e = max(d, 0.), w = 1. / (e + 64.), foot = 11000. * w * w, tall = .042 * (e + 64.), h = 0., t = 0.; vec2 g = ground(p, e);
        // Look along the ground, from the highest tops down, for the first cloud in the way.
        for (int i = 0; i < 22; i++) { t = 1. - float(i) / 22.; vec2 at_ = ground(p, e + t * tall); h = heap(at_, foot); if (h > t) { g = at_; break; } }
        float thin = fbm(g * vec2(.5, .8) + 1.5 * fbm(g * .4) + 20.), body = max(smoothstep(.0, .3, h), .62 * smoothstep(.42, .72, thin)), shade = 0.; vec2 sun = vec2(-.115, -.07); for (int i = 1; i < 5; i++) shade += clamp(heap(g + sun * float(i), foot) - h - .035 * float(i), 0., .5);
        float slope = h - heap(g + sun * .6, foot), lit = clamp(.5 + 1.5 * slope + .42 * h - .8 * shade + .3 * (thin - .5), 0., 1.1);
        vec3 water = mix(vec3(.03, .075, .16), vec3(.07, .16, .29), fbm(g * .6)) * (1. - .5 * clamp(shade * 2., 0., 1.)), cloud = mix(vec3(.3, .37, .49), vec3(.95, .93, .9), lit);
        vec3 land_ = mix(water, cloud, body * .97); land_ = mix(land_, vec3(.8, .86, .93), .9 * exp(-e / 26.) + .42 * exp(-e / 170.)); land_ *= mix(1.03, .8, smoothstep(350., 900., e)) * mix(1.05, .84, p.x / 1920.);
        c = mix(c, land_, smoothstep(-2., 2., d));
      }
      // The trail bends with the wind; it is old and wide at the top, young and burning at its end.
      float come = 1. - exp(-(f + 7.) * .085), tip = mix(-40., 700., come), y = p.y, k = (tip - y) / 760.; float line = 905. - .25 * (y + 40.) - 26. * sin(y * .006 + .6);
      if (y < tip + 40.) {
        float older = clamp(k, 0., 1.), wide = 3.5 + 42. * pow(older, .7), puff = fbm(vec2(p.x * .022, y * .017 + 4.)) - .5, fine = fbm(p * .07 + 30.) - .5, x = p.x - line - 34. * older * puff, s = abs(x) / wide + 1.5 * fine + .9 * puff;
        float body = smoothstep(1.05, .55, s) * smoothstep(0., .02, k), side = clamp(.6 - .42 * x / wide + 1.3 * fine, .15, 1.15); vec3 smoke = mix(vec3(.4, .4, .45), vec3(.98, .95, .9), side);
        float hot = exp(-k * 6.); smoke = mix(smoke, mix(vec3(1., .42, .08), vec3(1., .86, .5), smoothstep(.7, .1, s + fine)), clamp(hot * 1.35, 0., 1.)); c = mix(c, smoke, body * mix(.95, .8, older));
      }
      vec2 head = p - vec2(905. - .25 * (tip + 40.) - 26. * sin(tip * .006 + .6), tip); float l = length(head); c += vec3(1., .72, .36) * (1.1 * exp(-l / 7.) + .3 * exp(-l / 34.)) + vec3(1.) * smoothstep(5., 2.5, l);
      c += vec3(.9, .5, .2) * .3 * exp(-abs(head.y) / 2.5 - abs(head.x) / 90.); c += .045 * (hash(p + f * 17.) - .5);
      return c;
    }

    // One key, very close.
    float slab(vec3 q, vec3 h, float r) { vec3 d = abs(q) - h + r; return length(max(d, 0.)) + min(max(d.x, max(d.y, d.z)), 0.) - r; }
    uniform float press;
    float keys(vec3 q, out float which) {
      float me = slab(q - vec3(0, -press, 0), vec3(2.1, .3 , 1.02), .11) + .02 * smoothstep(1.4, 0., length(q.xz)) ; which = 0.; vec3 s = q; float other = 1e3;
      other = min(other, slab(q - vec3(-3.3, 0, .0), vec3(1., .3, 1.02), .11)); other = min(other, slab(q - vec3(3.85, 0, 0), vec3(1.55, .3, 1.02), .11));
      vec3 b = q - vec3(-.6, 0, -2.24); b.x -= 2.15 * clamp(round(b.x / 2.15), -3., 3.); other = min(other, slab(b, vec3(.98, .3, 1.02), .11)); b = q - vec3(1.5, 0, 2.24); b.x -= 2.15 * clamp(round(b.x / 2.15), -3., 3.); other = min(other, slab(b, vec3(.98, .3, 1.02), .11));
      float floor_ = q.y + .34; float d = min(me, min(other, floor_)); if (d == other) which = 1.; if (d == floor_) which = 2.; return d;
    }
    vec3 button(vec2 p) {
      vec3 sum = vec3(0); vec3 eye = vec3(-2.6, 2.75, 2.9), aim = vec3(-.42, .12, .12); vec3 w = normalize(aim - eye), u = normalize(cross(w, vec3(.12, 1, 0))), v = cross(u, w); float focus = length(vec3(-.55, .3, .25) - eye); const int N = 36;
      for (int i = 0; i < N; i++) {
        float k = float(i) + hash(p + float(i) * 7.), a = k * 2.39996; vec2 lens = .15 * sqrt(k / float(N)) * vec2(cos(a), sin(a)); vec2 s = (p + vec2(hash(p + k), hash(p - k)) - SIZE * .5) / 1080.;
        vec3 dir = normalize(w * 2.05 + u * s.x - v * s.y), at_ = eye + dir * focus / dot(dir, w), from = eye + u * lens.x + v * lens.y; dir = normalize(at_ - from); float t = 1.6, which, d;
        for (int j = 0; j < 46; j++) { d = keys(from + dir * t, which); if (d < .003 || t > 14.) break; t += d; }
        vec3 q = from + dir * t; float n_; vec2 e = vec2(.006, 0); vec3 n = normalize(vec3(keys(q + e.xyy, n_) - keys(q - e.xyy, n_), keys(q + e.yxy, n_) - keys(q - e.yxy, n_), keys(q + e.yyx, n_) - keys(q - e.yyx, n_)));
        vec3 c = which > 1.5 ? vec3(.055, .055, .06) : vec3(.63, .62, .6); if (which < 1.5) c *= .94 + .1 * noise(q.xz * 190.) + .05 * (noise(q.xz * 7.) - .5);
        if (which < .5 && n.y > .7) { vec2 m = (q.xz + vec2(2.1, 1.02)) / vec2(4.2, 2.36); c = mix(c, vec3(.03), textureLod(flat_, m, 1.).a * .93); }
        float open = 1.; for (int j = 1; j < 5; j++) { float h = .07 * float(j) * float(j); open -= max(0., h - keys(q + n * h, n_)) * .9 / float(j * j) * 3.2; } open = clamp(open, .05, 1.);
        vec3 sun = normalize(vec3(-.75, .8, -.55)); float dark = 1.; t = .05; for (int j = 0; j < 14; j++) { d = keys(q + sun * t, n_); dark = min(dark, 7. * d / t); t += clamp(d, .03, .3); if (d < .002) break; } dark = clamp(dark, 0., 1.);
        c *= open * (.26 + .2 * n.y) * vec3(.93, .97, 1.06) + dark * max(dot(n, sun), 0.) * 1.05 * vec3(1.05, 1., .93); c += .16 * pow(max(dot(reflect(dir, n), sun), 0.), 18.) * dark; sum += c;
      }
      vec3 c = sum / float(N); return pow(c, vec3(.8)) * .92 * (.45 + .55 * lamp(p));
    }

    void main() {
      vec2 p = at * SIZE; vec3 c = vec3(0);
      if (kind == 0) c = paper * lamp(p);
      if (kind == 1) c = sea(p);
      if (kind == 2) c = page(p);
      if (kind == 3) c = pile(p);
      if (kind == 4) c = stripes(p);
      if (kind == 5) c = band(p, vec3(.72, .3, .27), vec3(.66, .62, .74));
      if (kind == 6) c = shot(p, vec2(640, 500), .11, .13, .2) * (.5 + .5 * lamp(p)) * .95;
      if (kind == 7) c = iris(p);
      if (kind == 8) c = beam(p);
      if (kind == 9) c = planet(p);
      if (kind == 10) c = button(p);
      if (kind == 11) { c = textureLod(flat_, at, 0.).rgb; vec2 d = abs(p - vec2(1393, 540)) - vec2(352, 310); if (max(d.x, d.y) < 0.) c *= .93 + .1 * sin((p.x + p.y) * .72) * sin((p.x - p.y) * .72); }
      if (kind == 12) c = band(p, vec3(.2, .28, .84), vec3(.6, .69, .96));
      colour = vec4(clamp(c, 0., 1.), 1);
    }`);

// ---------------------------------------------------------------- the screen

// The machine's own characters, one to a cell of 24 px. Red: the lines, green: the signs, blue: a number for the cell.
const grid = sheet();
{
  grid.fillStyle = "#000"; grid.fillRect(0, 0, W * 1.4, H * 1.4); grid.font = `400 24px ${MONO}`; grid.textAlign = "center"; grid.globalCompositeOperation = "lighter";
  for (let y = 0; y < H / 24; y++) for (let x = 0; x < W / 24; x++) {
    const n = y * 80 + x; grid.fillStyle = `rgb(0 0 ${Math.floor(dice(n, 5) * 255)})`; grid.fillRect(x * 24, y * 24, 24, 24);
    grid.save(); grid.beginPath(); grid.rect(x * 24, y * 24, 24, 24); grid.clip(); grid.fillStyle = "#0f0"; grid.fillText("._=<>/<>=/"[Math.floor(dice(n, 6) * 10)], x * 24 + 12, y * 24 + 17); grid.restore();
  }
  grid.fillStyle = "#f00"; for (let x = 0; x < W; x += 24) grid.fillRect(x, 0, 1.6, H); for (let y = 0; y < H; y += 24) grid.fillRect(0, y, W, 1.6);
}

const show = stage.shader(document.getElementById("screen"), `
    uniform sampler2D pic, ink, grid; uniform float tear, seed, scan, under, storm, wires, flip, stark, fade; uniform int cells;
    ${TOOLS}
    const vec2 SIZE = vec2(1920, 1080);
    vec3 both(vec2 p, float lod) {
      vec2 u = p / SIZE; vec3 c = textureLod(pic, u, lod).rgb; vec4 i = textureLod(ink, u, lod);
      if (flip > 0.) { float b = dot(textureLod(pic, u, 4.).rgb, vec3(.3, .6, .1)); i.rgb = i.a * mix(vec3(.93), vec3(.05), smoothstep(.4, .46, b)); }
      return c * (1. - i.a) + i.rgb;
    }
    float stroke(float d) { return smoothstep(2., .9, abs(d)); }
    vec3 look(vec2 p) {
      if (storm * wires > 0. && (p.x < 0. || p.y < 0. || p.x > 1920. || p.y > 1080.)) return vec3(.75, .3, .08);
      p = clamp(p, vec2(.5), SIZE - .5);
      vec3 c;
      if (cells == 0) c = both(p, 0.);
      else {
        // The picture written with a dozen signs. First whole, then only what was bright.
        float size = cells == 1 ? 20. : 28.; vec2 id = floor(p / size), q = p - (id + .5) * size; c = both((id + .5) * size, log2(size) - .6); float b = dot(c, vec3(.3, .6, .1)), h = hash(id + 7.);
        float box = step(max(abs(q.x), abs(q.y)), size * .5 - 1.6), cross_ = max(stroke(q.x - q.y), stroke(q.x + q.y)), slash = stroke(q.x + q.y);
        if (cells == 1) { c = mix(vec3(b), c, .4) * 1.25 + .05; float mark = b > .62 ? (h < .55 ? slash : smoothstep(4.4, 3., length(q - vec2(4, 3)))) : b > .3 ? (h < .5 ? slash : cross_) : cross_; c *= box * (1. - .92 * mark); if (b < .035) c *= .3; }
        else { b = smoothstep(.09, .42, b) * (.6 + .6 * h); vec3 w = vec3(.86, .87, .9); float o = stroke(length(q) - 10.5);
          c = b > .62 ? w * box * (1. - (h < .5 ? cross_ : slash)) : b > .4 ? w * (h < .4 ? o : max(cross_, 1. - step(max(abs(q.x), abs(q.y)), size * .5 - 3.2)) * box) : w * cross_ * box * b * 1.3; }
      }
      vec4 g = textureLod(grid, p / SIZE, 0.); float cell = texelFetch(grid, ivec2(floor(p / 24.) * 24. + 4.), 0).b;
      float cloud = mix(cell * .8 + .1, noise(floor(p / 24.) * .13 + 7.) * .5 + .5 * cell, wires);
      if (storm > 0.) c = vec3(.066, .064, .072) * wires + vec3(.46) * g.r * wires + vec3(.86) * g.g * step(1. - storm, cloud);
      float dim = smoothstep(.16, .0, dot(c, vec3(.33))); vec2 low = p * 24. / 28.; vec4 b = textureLod(grid, low / SIZE, 0.); c += under * dim * (.018 * b.r + .046 * b.g * step(.55, texelFetch(grid, ivec2(floor(low / 24.) * 24. + 4.), 0).b));
      if (stark > 0.) c = vec3(.88) * lamp(p) * (1. - smoothstep(.2, .24, dot(c, vec3(.3, .55, .15)))) ;
      return c * (1. + scan * (mod(floor(p.y), 4.) < 2. ? -1. : 1.));
    }
    void main() {
      vec2 p = at * SIZE; vec3 c;
      if (tear > .01) {
        vec2 bend = vec2(noise(p / vec2(90, 38) + seed * 3.1) - .5, noise(p / vec2(52, 90) + seed * 5.7 + 50.) - .5) * vec2(30, 24) + vec2(4. * (noise(vec2(p.y / 7., seed)) - .5) + 2.5 * (hash(vec2(p.y / 3., seed)) - .5), 5. * (noise(p / vec2(34, 16) + seed) - .5));
        vec2 q = p + tear * bend, s = (cells > 0 || storm > 0. ? .32 : 1.) * vec2(8.5 * tear + .5, .8 * tear);
        c = vec3(look(q - s).r, look(q).g, look(q + s).b);
      } else c = look(p);
      c = c * .985 + .006; c += .018 * (hash(p + seed * 61.) - .5) * fade;
      colour = vec4(clamp(c, 0., 1.) , 1);
    }`);

// ---------------------------------------------------------------- letters and marks

const ink = sheet(), flat = sheet(), atlas = sheet(2560, 1200), small = sheet(96, 54);
const face = (g, size, weight = 600, family = SANS, space = -.022) => { g.font = `${weight} ${size}px ${family}`; g.letterSpacing = `${size * space}px`; };
// A line of which so many letters are typed; the newest is still coming up.
function line(g, text, x, y, { size, weight, family, space, colour = "#f1f1f1", align = "left", typed = Infinity, order }) {
  face(g, size, weight, family, space); g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = colour;
  const wide = g.measureText(text).width + size * (space ?? -.022) * -1; if (align === "center") x -= wide / 2; if (align === "right") x -= wide;
  const alpha = g.globalAlpha;
  stage.says(text, () => {
    if (typed >= text.length + 1 && !order) return g.fillText(text, x, y);
    [...text].forEach((letter, i) => {
      const since = typed - (order ? order[i] : i); if (since <= 0) return;
      g.globalAlpha = alpha * (since < 1 ? .45 : 1); g.fillText(letter, x + g.measureText(text.slice(0, i + 1)).width - g.measureText(letter).width, y);
    });
  });
  g.globalAlpha = alpha; return wide;
}
const fit = (text, wide, weight, space = -.022) => { face(ink, 100, weight, SANS, space); return 100 * wide / ink.measureText(text).width; };
const tag = (g, x, y, tx = x, ty = y - 20) => { g.font = `400 21.5px ${MONO}`; g.letterSpacing = "0px"; g.textAlign = "left"; g.fillStyle = "#e9e9ea"; g.fillText(`x: ${Math.round(x)}  y: ${Math.round(y)}`, tx, ty); };
function dashes(g, x, y, rx, ry, tilt, from, much, colour = "#c9c9cb", wide = 2.2) { g.save(); g.translate(x, y); g.rotate(tilt); g.scale(rx / ry, 1); g.setLineDash([12, 8]); g.strokeStyle = colour; g.lineWidth = wide; g.beginPath(); g.arc(0, 0, ry, from, from + TAU * clamp(much, 0, .9999)); g.stroke(); g.restore(); }      // a circle pressed flat: long thin dashes on top, short thick ones at the sides
// Which cells of a grid a word fills.
function cells(text, size, weight, family, middle, foot, space = 0) {
  small.reset(); face(small, size, weight, family, space); small.textAlign = "center"; small.fillStyle = "#fff"; small.fillText(text, middle, foot); const data = small.getImageData(0, 0, 96, 54).data, list = [];
  for (let y = 0; y < 54; y++) for (let x = 0; x < 96; x++) if (data[(y * 96 + x) * 4 + 3] > 128) list.push([x, y]); return list;
}

function gull(g, x, y, size, flap, bank, colour) {
  g.save(); g.translate(x, y); g.rotate(bank); g.scale(size, size); g.fillStyle = colour; g.filter = "blur(1.1px)";
  const wing = (side, lift, long) => { const s = side; g.beginPath(); g.moveTo(-5 * s - 3, -2); g.bezierCurveTo(8 * s, -10 - 9 * lift, 20 * s * long, -20 - 16 * lift, 30 * s * long, -15 - 17 * lift); g.bezierCurveTo(42 * s * long, -11 - 13 * lift, 56 * s * long, -2 - 6 * lift, 68 * s * long, 6 + 4 * lift);
    g.bezierCurveTo(54 * s * long, 0 - 5 * lift, 42 * s * long, -4 - 10 * lift, 31 * s * long, -6 - 13 * lift); g.bezierCurveTo(20 * s * long, -8 - 9 * lift, 10 * s, 2 - 4 * lift, 5 * s + 4, 4); g.closePath(); g.fill(); };
  wing(-1, flap, .92); wing(1, flap * .85, 1); g.beginPath(); g.ellipse(1, 0, 13, 5, .12, 0, TAU); g.fill(); g.beginPath(); g.ellipse(13, 0, 5, 3.8, .2, 0, TAU); g.fill(); g.beginPath(); g.moveTo(17, -1); g.lineTo(23, 2.2); g.lineTo(16.5, 3); g.fill(); g.beginPath(); g.moveTo(-10, -3); g.lineTo(-24, -4); g.lineTo(-22, 3); g.lineTo(-9, 3); g.fill(); g.restore();
}

// ---------------------------------------------------------------- what is on the pages

const photo = new Image(); photo.src = "assets/pictures/sea.jpg"; const ready = photo.decode();
const round = (g, x, y, w, h, r, fill, stroke, wide = 2) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = wide; g.stroke(); } };
const say = (g, text, x, y, size, colour, weight = 500, family = SANS, align = "left") => { face(g, size, weight, family, family === SANS ? -.018 : 0); g.textAlign = align; g.fillStyle = colour; g.fillText(text, x, y); };
const blend = (g, x0, y0, x1, y1, ...stops) => { const b = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => b.addColorStop(i / (stops.length - 1), c)); return b; };
const glow = (g, x, y, r, colour, clear) => { const b = g.createRadialGradient(x, y, 0, x, y, r); b.addColorStop(0, colour); b.addColorStop(1, clear); g.fillStyle = b; g.fillRect(0, 0, W * 1.4, H * 1.4); };
const TYPED = "Everyone can make a video", AT = [520, 562, 66];
const type = (g, colour, typed, family = SANS, weight = 500) => { if (typed === Infinity) return say(g, TYPED, ...AT, colour, weight, family); line(g, TYPED, AT[0], AT[1], { size: family === SANS ? AT[2] : AT[2] * .84, weight, family, space: family === SANS ? -.012 : -.03, colour, typed }); };

const PAGES = [
  (g, typed) => {                                                        // a script
    g.fillStyle = blend(g, 0, 0, 0, H, "#cfd6d6", "#eef0ee", "#e6e7e4"); g.fillRect(0, 0, W * 1.4, H * 1.4); say(g, "Say it in your own words", 470, 205, 176, "#2b3236", 500); say(g, "Drafts   ·   Scene 4 of 9   ·   last changed a minute ago", 400, 320, 40, "#7c878a", 500);
    round(g, 440, 440, 1700, 330, 26, "#fbfbfa"); type(g, "#111", typed); say(g, "NOT SURE HOW TO START? TRY AN OPENING LINE", 1130, 930, 38, "#8b9698", 600);
  },
  (g, typed) => {                                                        // a timeline
    g.fillStyle = "#1b1b1d"; g.fillRect(0, 0, W * 1.4, H * 1.4); say(g, "Untitled film 12", 860, 300, 92, "#d9d9db", 600); round(g, 430, 440, 1500, 300, 44, "#232326", "#3a3a40", 3); type(g, "#ececee", typed); say(g, "+   Voice     Captions     Music", 530, 680, 38, "#97979d", 500);
    const tint = ["#3c5a8e", "#7a4b86", "#41755c", "#8e6a35"]; for (let row = 0; row < 3; row++) for (let i = 0, x = 430 + row * 50; x < 2000; i++) { const w = 130 + 260 * dice(i, row); round(g, x, 800 + row * 84, w, 68, 12, tint[(i + row) % 4]); x += w + 10; }
    g.fillStyle = "#ff5a48"; g.fillRect(1020, 780, 4, 300);
  },
  (g, typed) => {                                                        // a viewfinder
    g.drawImage(photo, 60, 1230, 1560, 878, 0, 0, W * 1.2, H * 1.2); g.fillStyle = "rgb(120 160 175 / .28)"; g.fillRect(0, 0, W * 1.4, H * 1.4); say(g, "4K  ·  24     ISO 400     1/50", 900, 210, 58, "#f3f6f6", 600); say(g, "00:00:12:08", 1010, 310, 58, "#f3f6f6", 500);
    round(g, 440, 446, 1700, 210, 30, "#f7f7f5"); type(g, "#141414", typed); g.strokeStyle = "#fff"; g.lineWidth = 6; for (const [x, y, a, b] of [[250, 170, 1, 1], [1690, 900, -1, -1], [250, 900, 1, -1]]) { g.beginPath(); g.moveTo(x + 90 * a, y); g.lineTo(x, y); g.lineTo(x, y + 90 * b); g.stroke(); }
    g.fillStyle = "#ff3b30"; g.beginPath(); g.arc(520, 780, 20, 0, TAU); g.fill(); say(g, "REC", 560, 800, 58, "#fff", 700);
  },
  (g, typed) => {                                                        // a prompt over colour
    g.fillStyle = "#4b3fb8"; g.fillRect(0, 0, W * 1.4, H * 1.4); glow(g, 1500, 150, 1200, "#3d5de0", "#3d5de000"); glow(g, 500, 1000, 1150, "#e0457e", "#e0457e00"); glow(g, 1500, 1100, 900, "#f0607a", "#f0607a00"); say(g, "Type it. Then watch it.", 780, 250, 128, "#fff", 700); say(g, "A film from one sentence, while the kettle boils", 860, 340, 46, "#d8d3f5", 500);
    round(g, 440, 440, 1700, 350, 60, "#1d1a20"); type(g, "#f2f0f4", typed); say(g, "+", 530, 725, 56, "#8f8a96", 400);
  },
  (g, typed) => {                                                        // a terminal
    g.fillStyle = "#070809"; g.fillRect(0, 0, W * 1.4, H * 1.4); say(g, "~/films/harbour", 900, 270, 60, "#8b9398", 400, MONO); say(g, "›", 440, 560, 66, "#6fe08a", 700, MONO); type(g, "#e8ecee", typed, MONO, 400);
    ["676 frames drawn", "24 lines set, 0 off screen", "sound: 138.5 beats a minute"].forEach((text, i) => { say(g, "✓", 520, 690 + i * 84, 48, "#6fe08a", 400, MONO); say(g, text, 590, 690 + i * 84, 48, "#7b8388", 400, MONO); });
  },
  (g, typed) => {                                                        // a chat
    g.fillStyle = blend(g, 0, 0, W, H, "#9fc3cf", "#c8d6d2", "#e8c9b4"); g.fillRect(0, 0, W * 1.4, H * 1.4); round(g, 900, 120, 1200, 150, 70, "#ffffffb0"); say(g, "how did you make this??", 980, 218, 64, "#26343a", 500); round(g, 440, 440, 1400, 214, 92, "#fdfdfc"); type(g, "#16191a", typed); say(g, "Seen", 520, 740, 42, "#5d6f74", 500);
    round(g, 1050, 800, 900, 150, 70, "#ffffffb0"); say(g, "no way", 1130, 898, 64, "#26343a", 500);
  },
  (g, typed) => {                                                        // a search
    g.fillStyle = "#141619"; g.fillRect(0, 0, W * 1.4, H * 1.4); glow(g, 1400, -100, 900, "#23303a", "#23303a00"); say(g, "What do you want to say?", 760, 290, 104, "#e6e8ea", 600); round(g, 430, 440, 1700, 210, 105, "#212429", "#343942", 3); type(g, "#eef0f2", typed);
    ["✦  A trailer", "✎  A lesson", "♪  A song", "☀  A holiday"].forEach((text, i) => { round(g, 520 + i * 350, 740, 320, 96, 48, null, "#343942", 3); say(g, text, 560 + i * 350, 803, 42, "#a7adb5", 500); });
  },
];

// Invented channels: a banner, a badge, a name.
const badge = (g, back, draw, circle = true) => { g.save(); g.beginPath(); if (circle) g.arc(560, 520, 268, 0, TAU); else g.roundRect(310, 270, 500, 500, 60); g.fillStyle = back; g.fill(); g.lineWidth = 16; g.strokeStyle = "#060607"; g.stroke(); g.clip(); g.translate(560, 520); draw(g); g.restore(); };
const CHANNELS = [
  ["Night Ferry", "@nightferry", (g) => { g.drawImage(photo, 0, 200, 1620, 680, 0, -60, 2700, 760); }, (g) => badge(g, "#ef7a4d", () => { g.fillStyle = "#fdf3e4"; g.beginPath(); g.arc(0, -40, 92, Math.PI, 0); g.fill(); g.lineWidth = 26; g.strokeStyle = "#fdf3e4"; g.lineCap = "round"; for (let i = 0; i < 3; i++) { g.beginPath(); for (let x = -150; x <= 150; x += 6) g.lineTo(x, 20 + i * 58 + 13 * Math.sin(x / 24 + i)); g.stroke(); } })],
  ["Small Weather", "@smallweather", (g) => { g.fillStyle = blend(g, 0, 0, W, 560, "#f3b8c4", "#f6d9a8", "#a9d6d8"); g.fillRect(0, 0, 2900, 600); g.fillStyle = "#ffffffc0"; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(700 + i * 160, 330 + 60 * Math.sin(i * 2), 120 + 40 * dice(i), 0, TAU); g.fill(); } }, (g) => badge(g, "#2f6bea", () => { g.fillStyle = "#fff"; for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); g.beginPath(); g.roundRect(-17, -195, 34, 120, 17); g.fill(); g.restore(); } g.beginPath(); g.arc(0, 0, 58, 0, TAU); g.fill(); }, false)],
  ["Long Exposure", "@longexposure", (g) => { g.fillStyle = "#08080c"; g.fillRect(0, 0, 2900, 600); g.lineWidth = 5; for (let i = 0; i < 34; i++) { g.strokeStyle = `hsl(${20 + 190 * dice(i, 1)} 80% ${50 + 25 * dice(i, 2)}% / .8)`; g.beginPath(); g.arc(1500, 640, 90 + i * 34, Math.PI * (1 + .3 * dice(i, 3)), Math.PI * (1.3 + .7 * dice(i, 4))); g.stroke(); } }, (g) => badge(g, "#f4f2ec", () => { g.fillStyle = "#111"; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); g.beginPath(); g.moveTo(-26, -196); g.arc(0, 0, 196, -Math.PI / 2 - .13, -Math.PI / 2 + .84); g.lineTo(40, -62); g.closePath(); g.fill(); g.restore(); } })],
  ["Paper Moon", "@papermoon", (g) => { g.fillStyle = "#e8452e"; g.fillRect(0, 0, 2900, 600); g.fillStyle = "#f4ede0"; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(760 + i * 210, 600); g.lineTo(900 + i * 210, 180 + 160 * dice(i, 9)); g.lineTo(1040 + i * 210, 600); g.fill(); } }, (g) => badge(g, "#13203f", () => { g.fillStyle = "#f7e6b0"; g.beginPath(); g.arc(0, 0, 170, 0, TAU); g.fill(); g.fillStyle = "#13203f"; g.beginPath(); g.arc(76, -40, 150, 0, TAU); g.fill(); })],
  ["Field Notes", "@fieldnotes", (g) => { g.fillStyle = blend(g, 0, 0, 0, 600, "#d9e6c4", "#8fb573", "#3f6b3f"); g.fillRect(0, 0, 2900, 600); g.strokeStyle = "#2c5232"; g.lineWidth = 9; for (let i = 0; i < 190; i++) { const x = 300 + i * 14, h = 120 + 280 * dice(i, 7); g.beginPath(); g.moveTo(x, 600); g.quadraticCurveTo(x + 10, 600 - h * .6, x + 60 * (dice(i, 8) - .3), 600 - h); g.stroke(); } }, (g) => badge(g, "#f6f4ee", () => { g.strokeStyle = "#1e4a2f"; g.lineWidth = 24; g.lineCap = "round"; g.beginPath(); g.moveTo(0, 170); g.lineTo(0, -80); g.stroke(); g.fillStyle = "#1e4a2f"; for (const [s, y] of [[1, 60], [-1, 0], [1, -70], [-1, -120]]) { g.beginPath(); g.ellipse(62 * s, y - 30, 78, 32, -.6 * s, 0, TAU); g.fill(); } }, false)],
  ["Slow Radio", "@slowradio", (g) => { g.fillStyle = "#101114"; g.fillRect(0, 0, 2900, 600); for (let i = 0; i < 130; i++) { const h = 40 + 420 * Math.abs(Math.sin(i * .21) * Math.sin(i * .053 + 1)) * (.6 + .4 * dice(i, 3)); g.fillStyle = `hsl(${268 + i * .8} 85% 68%)`; g.fillRect(560 + i * 17, 320 - h / 2, 9, h); } }, (g) => badge(g, "#d6ff4a", () => { g.fillStyle = "#101114"; [70, 170, 280, 200, 110].forEach((h, i) => { g.beginPath(); g.roundRect(-140 + i * 60, -h / 2, 36, h, 18); g.fill(); }); })],
];
function channel(g, n) {
  const [name, handle, banner, mark] = CHANNELS[n]; g.fillStyle = "#020203"; g.fillRect(0, 0, W * 1.4, H * 1.4); g.save(); g.beginPath(); g.rect(230, -200, 2600, 752); g.clip(); banner(g); g.restore();
  g.fillStyle = "#1c1c20"; g.fillRect(226, -200, 5, 1900); mark(g); say(g, name, 330, 900, 84, "#ededf0", 700); say(g, handle, 330, 976, 58, "#7d7d86", 400);
  for (let i = 0; i < 3; i++) { g.strokeStyle = "#4a4a52"; g.lineWidth = 4; g.beginPath(); g.arc(1500 + i * 150, 930, 54, 0, TAU); g.stroke(); }
}

// Twelve little signs for a phone's front page.
const ICONS = [
  ["#0f2f38", (g) => { g.fillStyle = "#ffd27d"; g.beginPath(); g.moveTo(-20, -30); g.lineTo(34, 0); g.lineTo(-20, 30); g.closePath(); g.lineJoin = "round"; g.lineWidth = 8; g.strokeStyle = "#ffd27d"; g.stroke(); g.fill(); }],
  ["#f3f1ec", (g) => { g.lineWidth = 9; g.lineCap = "round"; ["#ff5c7a", "#6a5cff", "#22b8cf"].forEach((c, i) => { g.strokeStyle = c; g.beginPath(); g.arc(0, 20, 14 + i * 15, Math.PI, 0); g.stroke(); }); }],
  ["#2b1808", (g) => { g.fillStyle = "#f0a044"; [18, 44, 62, 36, 50, 22].forEach((h, i) => { g.beginPath(); g.roundRect(-35 + i * 12.4, -h / 2, 7.5, h, 4); g.fill(); }); }],
  ["#d9c3a5", (g) => { g.fillStyle = "#2a211a"; g.beginPath(); g.ellipse(0, 0, 38, 24, 0, 0, TAU); g.fill(); g.fillStyle = "#d9c3a5"; g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.fill(); g.fillStyle = "#2a211a"; g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.fill(); }],
  ["#0b0b0c", (g) => { g.strokeStyle = "#fff"; g.lineWidth = 8; g.beginPath(); g.roundRect(-34, -26, 68, 52, 12); g.stroke(); g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(-18, 8); g.lineTo(-2, 8); g.moveTo(10, 8); g.lineTo(18, 8); g.stroke(); }],
  ["#cdbf9b", (g) => { g.fillStyle = "#28513f"; for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); g.beginPath(); g.ellipse(0, -23, 7.5, 15, 0, 0, TAU); g.fill(); g.restore(); } }],
  ["grad", (g) => { g.fillStyle = "#fff"; g.beginPath(); g.moveTo(0, 32); g.bezierCurveTo(-62, -8, -26, -48, 0, -16); g.bezierCurveTo(26, -48, 62, -8, 0, 32); g.fill(); }],
  ["#fbfbfb", (g) => { g.fillStyle = "#0c0c0d"; for (const [x, y] of [[0, -20], [-20, 14], [20, 14]]) { g.beginPath(); g.arc(x, y, 17, 0, TAU); g.fill(); } }],
  ["#a9d2b8", (g) => { g.strokeStyle = "#123c2c"; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 30, -.9, .9); g.arc(26, 0, 23, 2, 4.2, true); g.stroke(); }],
  ["#b9f53d", (g) => { g.strokeStyle = "#0c0d08"; g.lineWidth = 11; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(-30, 2); g.lineTo(-10, 24); g.lineTo(30, -22); g.stroke(); }],
  ["#0b0b0c", (g) => { g.fillStyle = "#fff"; g.beginPath(); g.roundRect(-34, -8, 68, 40, 6); g.fill(); g.save(); g.translate(-34, -12); g.rotate(-.26); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(i * 18, -14); g.lineTo(i * 18 + 11, -14); g.lineTo(i * 18 + 5, 0); g.lineTo(i * 18 - 6 < 0 ? 0 : i * 18 - 6, 0); g.fill(); } g.restore(); }],
];
// Where each sits, how it leans, and the frame it pops up on.
const SPOTS = [[330, 228, -.2, 3], [1552, 252, .14, 6], [812, 168, -.09, 8], [1234, 226, -.03, 17], [1176, 872, .24, 9], [118, 590, .08, 11], [560, 852, -.16, 14], [1758, 560, .16, 15], [262, 884, .05, 19], [868, 884, -.06, 21], [1590, 878, .04, 18]];
const PLACES = [[150, 330, 760, 0], [560, 170, 840, 0], [1210, 290, 800, 0], [1510, 520, 820, 1], [1790, 800, 760, 6], [1230, 960, 900, 8], [760, 1010, 820, 11], [260, 980, 800, 13], [330, 720, 800, 16], [640, 560, 880, 18], [1180, 640, 900, 21]];
const LIE = [[.1, .1, -400, 0], [.03, -.12, 0, -300], [-.02, -.1, 200, -300], [.015, .14, 500, 0], [-.05, .2, 500, 100], [-.02, .06, 0, 500], [.03, -.08, 0, 500], [.05, .16, -300, 400], [-.03, .12, -500, 0], [-.015, -.06, -300, 200], [.012, -.05, 300, 400]];
let windows = false;
function fillAtlas() {
  if (windows) return; windows = true;
  for (let i = 0; i < 12; i++) {
    const g = atlas, x = (i % 4) * 640, y = Math.floor(i / 4) * 400; g.save(); g.beginPath(); g.rect(x, y, 640, 400); g.clip(); g.translate(x, y); g.fillStyle = "#1a1a1d"; g.fillRect(0, 0, 640, 400); ["#ff6058", "#ffbd2e", "#28c93f"].forEach((c, k) => { g.fillStyle = c; g.globalAlpha = .8; g.beginPath(); g.arc(16 + k * 15, 15, 4.5, 0, TAU); g.fill(); }); g.globalAlpha = 1; round(g, 190, 7, 260, 17, 8, "#2c2c31");
    g.translate(0, 30); g.scale(1 / 3, 370 / 1110); const page = flat; page.reset(); [0, 7, 3, 1, 9, 4, 2, 11, 6, 12, 8].at(i) !== undefined && draw([6, 7, 9, 1, 8, 4, 2, 10, 12, 3, 11, 5][i], page); g.drawImage(page.canvas, 0, 0, W, 1110); g.restore();
  }
  function draw(n, g) { if (n < 7) PAGES[n](g, Infinity); else { const [name, handle, banner, mark] = CHANNELS[n - 7]; g.fillStyle = "#0a0a0c"; g.fillRect(0, 0, W * 1.4, H * 1.4); g.save(); g.translate(-230, 0); banner(g); g.restore(); g.save(); g.translate(20, 180); g.scale(.72, .72); mark(g); g.restore(); say(g, name, 200, 900, 120, "#f0f0f2", 700); say(g, `${handle}   ·   ${3 + n * 7} films`, 200, 985, 52, "#86868f", 400); round(g, 1520, 700, 270, 100, 50, "#f0f0f2"); say(g, "Follow", 1655, 768, 50, "#111", 600, SANS, "center"); } }
}

// Posts: the same corner of the screen, eight captions that all look like themselves.
const POSTS = [
  ["Night Ferry", 0, "The last boat home, in eleven seconds.", (g) => { g.drawImage(photo, 60, 1380, 1100, 620, 0, 0, 560, 316); face(g, 46, 500, "Charter", -.02); g.fillStyle = "#fbf4e2"; g.textAlign = "center"; g.fillText("we missed it", 280, 150); g.font = "italic 500 46px Charter"; g.fillText("on purpose", 280, 200); }],
  ["Slow Radio", 5, "Turn the sound down. Now read.", (g) => { g.fillStyle = "#d6ff4a"; g.fillRect(0, 0, 560, 316); face(g, 104, 900, SANS, -.05); g.fillStyle = "#101114"; g.textAlign = "left"; g.fillText("LOUD", 24, 128); g.fillText("WORDS", 24, 226); g.fillRect(28, 254, 330, 10); }],
  ["Paper Moon", 3, "Cut out with scissors, moved by hand.", (g) => { g.fillStyle = "#efe3cb"; g.fillRect(0, 0, 560, 316); g.fillStyle = "#e8452e"; g.beginPath(); g.arc(400, 170, 108, 0, TAU); g.fill(); ["once", "upon", "a", "tuesday"].forEach((w, i) => { g.save(); g.translate([40, 150, 84, 120][i], [96, 130, 196, 236][i]); g.rotate([-.06, .05, .1, -.04][i]); face(g, 48, 800); const l = g.measureText(w).width; g.fillStyle = "#13203f"; g.fillRect(-10, -42, l + 20, 56); g.fillStyle = "#f7e6b0"; g.textAlign = "left"; g.fillText(w, 0, 0); g.restore(); }); }],
  ["Small Weather", 1, "Forecast: a line at a time.", (g) => { g.fillStyle = blend(g, 0, 0, 560, 316, "#f3b8c4", "#f6d9a8", "#a9d6d8"); g.fillRect(0, 0, 560, 316); g.font = "700 74px Caveat"; g.letterSpacing = "0px"; g.textAlign = "center"; g.fillStyle = "#20324d"; g.fillText("rain, probably", 280, 176); g.lineWidth = 6; g.strokeStyle = "#e8452e"; g.lineCap = "round"; g.beginPath(); g.moveTo(110, 206); g.bezierCurveTo(230, 190, 330, 220, 450, 200); g.stroke(); }],
  ["Long Exposure", 2, "Nine hours of sky. One sentence.", (g) => { g.fillStyle = "#07070b"; g.fillRect(0, 0, 560, 316); for (let i = 0; i < 26; i++) { g.strokeStyle = `hsl(${20 + 190 * dice(i, 1)} 80% 62% / .75)`; g.lineWidth = 2; g.beginPath(); g.arc(280, 330, 26 + i * 13, Math.PI * (1 + .3 * dice(i, 3)), Math.PI * (1.4 + .6 * dice(i, 4))); g.stroke(); } face(g, 34, 600, SANS, .3); g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText("HOLD STILL", 285, 172); }],
  ["Field Notes", 4, "Field guide, page one.", (g) => { g.fillStyle = blend(g, 0, 0, 0, 316, "#d9e6c4", "#6f9a5b"); g.fillRect(0, 0, 560, 316); face(g, 40, 700); g.textAlign = "left"; [["this", 0], ["is", 0], ["the", 0], ["good", 1], ["part", 0]].reduce((x, [w, on]) => { const l = g.measureText(w).width; if (on) round(g, x - 10, 132, l + 18, 54, 12, "#1e4a2f"); g.fillStyle = on ? "#f4ffd8" : "#1e4a2f"; g.fillText(w, x, 173); return x + l + 16; }, 96); }],
];
function post(g, n) {
  const [name, who, words, art] = POSTS[n], X = 1041, Y = 230; round(g, X, Y, 704, 620, 26, "#0c0c10", "#1c1c22", 2); round(g, X + 26, Y + 26, 652, 568, 10, "#050507");
  g.save(); g.translate(X + 48, Y + 46); g.scale(.1, .1); g.translate(-290, -250); CHANNELS[who][3](g); g.restore(); say(g, name, X + 116, Y + 70, 25, "#e4e4e8", 700); const l = g.measureText(name).width; say(g, `${CHANNELS[who][1]} · ${2 + n * 3}h`, X + 126 + l, Y + 70, 23, "#6d6d76", 400); say(g, words, X + 116, Y + 106, 25, "#c9c9cf", 450);
  g.save(); g.translate(X + 116, Y + 134); g.beginPath(); g.roundRect(0, 0, 540, 356, 18); g.clip(); g.scale(540 / 560, 356 / 316); art(g); g.restore();
  [["↺", 212 + n * 97], ["♥", 3120 + n * 811], ["▷", `${11 + n * 7}K`]].forEach(([s, c], i) => { say(g, `${s} ${c}`, X + 116 + i * 170, Y + 540, 22, i === 1 ? "#d8407a" : "#6d6d76", 500); });
}

// ---------------------------------------------------------------- the film

const CARD = [.876, .876, .876], PALE = [.79, .825, .87], g = ink;
let now;
const lens = { kind: 0, paper: CARD, view: [810, 560, 1500], ring: [700, 360, 960, 520], dither: 2, press: 0, span: 1 };
const glass = { tear: 0, scan: .046, under: 0, storm: 0, wires: 0, flip: 0, stark: 0, cells: 0, fade: 1 };
const pic = (kind, more) => Object.assign(now.pic, { kind }, more), on = (more) => Object.assign(now.screen, more);
const START = [810, 900, 1560];

const SHOTS = [
  ["bird", 130, (f) => {
    // The camera goes with the bird, down from the clouds to the surf. The words fly in its wake.
    const k = stage.keys(f, [[0, 0], [130, 1, "cubic-bezier(.45, .02, .55, .98)"]]); pic(1, { view: [START[0] + 26 * k, mix(START[1], 1590, k), mix(START[2], 1500, k)] }); on({ scan: 0, fade: 0 });
    const x = 1200 + 150 * k + 16 * Math.sin(f * .07), y = mix(430, 520, k) + 26 * Math.sin(f * .055 + 1), beat = Math.max(0, Math.sin(f * .045 + .4)) ** .5, flap = beat * Math.sin(f * .52) * .95 + .12;
    const alpha = 1 - clamp((f - 121) / 7); gull(g, x, y, 1.02, flap, .12 + .06 * Math.sin(f * .05), f > 92 ? `color-mix(in srgb, #142c38, #c9d6da ${clamp((f - 92) / 26) * 100}%)` : "#142c38");
    g.globalAlpha = alpha; const right = 1000 + (x - 1130) * .92, foot = 488 + (y - 430) * .92, typed = (f - 3) * 1.75;
    line(g, "most videos are watched", right, foot, { size: 55, colour: "#fdfdfd", align: "right", typed }); line(g, "with the sound off", right, foot + 61, { size: 55, colour: "#fdfdfd", align: "right", typed: typed - 23 }); g.globalAlpha = 1;
  }],
  ["card", 13, (f) => { pic(0); line(g, "On mute", 526, 640, { size: fit("On mute", 880, 500), weight: 500, colour: "#0c0c0c", typed: f * .85 + 1 }); }],
  ["measured", 20, (f) => {
    pic(0, { paper: [.004, .004, .008] }); on({ under: 1 });
    const lean = -.055 * Math.exp(-f * .16) - .004, near = 1 + .05 * Math.exp(-f * .12), size = fit("On mute", 1090, 700); g.save(); g.translate(960, 540); g.rotate(lean); g.scale(near, near); g.translate(-960, -540); line(g, "On mute", 415, 650, { size, weight: 700, colour: "#ededed" }); g.restore();
    const push = f === 19 ? .5 : 0; now.tear = Math.max(now.tear, push);
    // Each box sits on its letter; the numbers are its corner.
    ["O", "m", "e"].forEach((letter, i) => { if (f < [0, 3, 5][i]) return; face(g, size, 700); const before = "On mute".slice(0, [0, 3, 6][i]), x0 = 415 + g.measureText(before).width, w = g.measureText(letter).width, tall = [.76, .58, .58][i] * size, p = new DOMPoint(x0 - 26, 650 - tall).matrixTransform(new DOMMatrix().translate(960, 540).rotate(lean * 57.3).scale(near).translate(-960, -540));
      const x = Math.round(p.x) + i * 14, y = Math.round(p.y) - 6; g.strokeStyle = "#a02a40"; g.lineWidth = 2; g.strokeRect(x, y, w * [.62, .7, 1.12][i], tall + 34); tag(g, x, y, x - 6); g.fillStyle = "#5fe84a"; g.beginPath(); g.arc(x + w * [.62, .7, 1.12][i] / 2, y + tall / 2 + 17, 7.5, 0, TAU); g.fill(); });
    dashes(g, 960, 540, 868, 330, -.15, Math.PI, (f + 1) / 16);
  }],
  ["signs", 6, (f) => { ui(f < 2 ? 3 : 6, 5); on({ cells: f < 2 ? 1 : 2, under: .6 }); if (f < 2) now.tear = .55; }],
  ["pages", 46, (f) => { ui([0, 1, 4, 3, 6, 5, 2, 1, 3, 0, 6, 2][Math.floor(f / 4)] ?? 4, 5 + f * .72); on({ under: .5 }); }],
  ["storm", 13, (f) => { pic(0, { paper: [0, 0, 0] }); on({ storm: stage.keys(f, [[0, .92], [3, .8], [12, .3, "linear"]]), wires: 1 }); if (f < 3 || f === 12) now.tear = [.85, .5, .2][f] ?? .5; }],
  ["thousands", 32, (f) => {
    pic(0, { paper: PALE }); line(g, "Thousands go up every minute.", 960, 566, { size: fit("Thousands go up every minute.", 1290, 500), weight: 500, colour: "#0b0c0e", align: "center", typed: f * 2.2 + 1 });
    SPOTS.forEach(([x, y, lean, at], i) => { const s = f - at; if (s < 0) return; const pop = [.16, .62, 1.13, 1.2, 1.1, 1.02, .985][s] ?? 1, [back, draw] = ICONS[i]; g.save(); g.translate(x, y); g.rotate(lean + (1 - Math.min(1, pop)) * -.9 + (pop > 1 ? (pop - 1) * .6 : 0) + .0016 * s); g.scale(pop * 1.62, pop * 1.62); g.shadowColor = "rgb(20 26 40 / .42)"; g.shadowBlur = 20; g.shadowOffsetY = 9;
      round(g, -56, -56, 112, 112, 27, back === "grad" ? blend(g, -56, -56, 56, 56, "#d9418f", "#f0739a", "#ffb36b") : back); g.shadowColor = "transparent"; draw(g); g.restore(); });
  }],
  ["pile", 26, (f) => {
    const move = f * 1.7; fillAtlas(); flat.reset(); line(flat, "Thousands go up every minute.", 960 - move * .4, 640 + 0, { size: 182, weight: 500, colour: "#0b0c0e", align: "center" });
    const tiles = PLACES.map(([x, y, w, at]) => [x - move * (w / 800), y - 16 + move * .15, w * (1 + f * .0014), at]); pic(3, { paper: PALE, tiles, poses: LIE, count: 11 });
    // Someone keeps count: brackets that hold on to windows, and a line of flight between them.
    const mark = (i, dx, dy, w, since) => { if (f < since) return; const x = tiles[i][0] + dx, y = tiles[i][1] + dy; g.strokeStyle = "#8fd9dc"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y + 26); g.lineTo(x, y); g.lineTo(x + w * .36, y); g.moveTo(x + w * .64, y); g.lineTo(x + w, y); g.lineTo(x + w, y + 26); g.stroke(); g.fillStyle = "#e8f4f4"; g.beginPath(); g.arc(x + w / 2, y, 5, 0, TAU); g.fill(); g.font = `400 25px ${MONO}`; g.letterSpacing = "0px"; g.textAlign = "left"; g.fillText(`x: ${Math.round(x)}  y: ${Math.round(y)}`, x, y - 16); };
    mark(2, -300, -190, 420, 0); mark(4, -330, -90, 250, 6); mark(9, -350, 236, 170, 19); dashes(g, 1190 - move, 660, 520, 360, .5, -1.9, (f - 3) / 24, "#dfe9ea", 2);
    if (f > 5) { const a = -1.9 + TAU * clamp((f - 3) / 24, 0, .999), x = 520 * Math.cos(a), y = 360 * Math.sin(a), c = Math.cos(.5), s = Math.sin(.5), px = 1190 - move + x * c - y * s, py = 660 + x * s + y * c, way = Math.atan2(360 * Math.cos(a) * c - 520 * Math.sin(a) * s, -520 * Math.sin(a) * c - 360 * Math.cos(a) * s); g.save(); g.translate(px, py); g.rotate(way); g.strokeStyle = "#dfe9ea"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-14, -11); g.lineTo(4, 0); g.lineTo(-14, 11); g.stroke(); g.restore(); }
  }],
  ["hatching", 13, (f) => { pic(4); if (f === 12) now.tear = .7; }],
  ["yet", 13, (f) => {
    pic(0, { paper: [0, 0, 0] }); on({ scan: .02 }); const S = 30, word = cells("YET", 25, 900, SANS, 32, 27, .02), heat = (x, y) => clamp((y - 8) / 20 + .75 * (dice(Math.floor(x / 3) * 31 + Math.floor(y / 2), 3) - .5) + .3 * (dice(x * 57 + y, 4) - .5));
    const RAMP = ["#4d0d0a", "#8a1a13", "#b82c1a", "#d2502a", "#e08a3c", "#efc06a", "#f3e2a8"], colour = (h) => RAMP[Math.round(clamp(h) * 6)];
    stage.says("YET", () => { for (const [x, y] of word) {
      const n = x * 64 + y; if (dice(n, 1) > [.3, .62, .88][f] && f < 3) continue; const px = x * S, py = y * S, h = heat(x, y); g.fillStyle = colour(h); g.fillRect(px + 1.6, py + 1.6, S - 3.2, S - 3.2);
      g.strokeStyle = g.fillStyle = "rgb(10 0 0 / .85)"; g.lineWidth = 1.7; const kind = dice(n, 8); g.beginPath(); if (kind < .16) { g.moveTo(px + 3, py + 3); g.lineTo(px + S - 3, py + S - 3); g.moveTo(px + S - 3, py + 3); g.lineTo(px + 3, py + S - 3); g.stroke(); } else if (kind < .27) { g.moveTo(px + 3, py + 3); g.lineTo(px + S - 3, py + S - 3); g.stroke(); } else { g.arc(px + S / 2, py + S / 2, 2.3, 0, TAU); g.fill(); }
      // The top burns upwards: loose tiles off the grid.
      const top = !word.some(([a, b]) => a === x && b < y); if (top && f > 1) { const high = Math.floor(3.2 * dice(x, Math.floor(f / 3) + 20)); for (let k = 1; k <= high + 1; k++) { if (k > high && dice(x * 9 + k, Math.floor(f / 2)) < .6) continue; g.fillStyle = colour(.32 - .1 * k + .3 * dice(x + k * 50, 6)); g.fillRect(px - 12, py - k * S - (k > high ? S : 0) + 14, S - 3.2, S - 3.2); } }
    } });
  }],
  ["ring", 26, (f) => { const k = 1 - f / 26; pic(5, { ring: [640 + 190 * k, 316 + 96 * k, 940 + 190 * k, 482 + 96 * k] }); on({ under: 1 }); const text = "Most lose you in a second.", words = [4, 9, 13, 16, 18, 26], typed = words[Math.min(5, Math.floor(f / 2.6))]; line(g, text, 960, 562, { size: 77, weight: 500, align: "center", typed: typed + 1, order: [...text].map((_, i) => i) }); }],
  ["gone", 20, (f) => {
    pic(0, { paper: [0, 0, 0] }); on({ scan: .03 }); const S = 20, left = Math.min(3, Math.floor(f / 3.2)); const list = cells("gone", 24, 700, MONO, 48, 32.7);
    stage.says("gone", () => { g.fillStyle = "#f0f0f0"; for (const [x, y] of list) { if ((x - 48) / 14.45 + 2 >= left + 1) continue; const dim = left === 3 && f > 16 && dice(x * 54 + y, f) < (f - 16) * .2; if (dim) continue; g.beginPath(); g.arc(x * S + 10, y * S + 10, 7.1, 0, TAU); g.fill(); } });
    if (f > 3) dashes(g, 1000, 545, 370, 235, .1, 3.5, (f - 3) / 15, "#9b9b9d", 2);
  }],
  ["channels", 26, (f) => { flat.scale(.74, .74); channel(flat, [0, 2, 5, 3, 1, 4, 0][Math.floor(f / 4)] ?? 2); flat.setTransform(1, 0, 0, 1, 0, 0); pic(6, { span: 1 / .74 }); on({ flip: 1, scan: .02 }); line(g, "the ones you remember", 905, 668, { size: 82, weight: 600, colour: "#efefef", typed: f * 6 + 4 }); }],
  ["iris", 13, (f) => { pic(7); on({ under: 1 }); const size = 150; g.save(); g.translate(960, 540); g.rotate(-.05 + .0015 * f); const s = 1.02 - f * .003; g.scale(s, s); const wide = line(g, "catch the", 0, 50, { size, weight: 700, align: "center" }); g.restore();
    [[-wide / 2 + 118, -58, 72, 60, 1], [150, -92, 120, 74, 3]].forEach(([dx, dy, w, h, at]) => { if (f < at) return; const x = 960 + dx, y = 540 + dy; g.strokeStyle = "#4356d8"; g.lineWidth = 2; g.strokeRect(x, y, w, h); tag(g, x, y, x - 48, y - 13); }); }],
  ["eye", 6, (f) => { pic(0, { paper: [.1, .1, .1] }); const S = 20, grow = 27 + f * .7, list = cells("eye", grow, 800, SANS, 48, 33 + f * .15, -.01); stage.says("eye", () => { for (const [x, y] of list) { const px = x * S, py = y * S, n = dice(x * 54 + y, 2); g.fillStyle = "#e4e4e4"; g.fillRect(px + 1.4, py + 1.4, S - 2.8, S - 2.8); g.fillStyle = g.strokeStyle = "#111"; g.lineWidth = 1.5; g.beginPath(); if (n < .1) { g.moveTo(px, py); g.lineTo(px + S, py + S); g.moveTo(px + S, py); g.lineTo(px, py + S); g.stroke(); } else if (n < .24) { g.moveTo(px, py); g.lineTo(px + S, py + S); g.stroke(); } else { g.arc(px + 10, py + 10, 1.8, 0, TAU); g.fill(); } } }); }],
  ["rain", 6, (f) => { pic(0, { paper: [0, 0, 0] }); on({ storm: .2 - f * .008, wires: 0 }); if (f < 2) now.tear = [.9, .4][f]; }],
  ["beam", 26, (f) => { pic(8); on({ scan: .034 }); line(g, "Words", 470, 584, { size: 128, weight: 700 }); }],
  ["land", 26, (f) => { pic(9); line(g, "land", 1200, 246, { size: 132, weight: 700, colour: "#e9e9ea", typed: f + 1, order: [3, 0, 4, 1] }); if (f === 9 || f === 17) now.tear = .85; }],
  ["dark", 7, () => { pic(0, { paper: [0, 0, 0] }); on({ scan: 0 }); }],
  ["halo", 39, (f) => {
    const k = f / 39; pic(12, { ring: [640 + 175 * k, 330 + 66 * k, 960 + 190 * k, 512 + 70 * k], dither: f < 9 ? .32 + f * .08 : 2 }); on({ under: f < 9 ? 0 : .8, scan: .04, stark: f >= 13 && f < 18 ? 1 : 0 });
    if (f >= 13 && f < 16) now.tear = [1, .35, .12][f - 13]; if (f === 18) now.tear = .3;
    const text = "and a story people finish"; line(g, text, 960, 566, { size: 90, weight: 600, align: "center", colour: f >= 13 && f < 18 ? "#efefef" : "#f1f1f1", typed: f + 1, order: [...text].map((_, i) => 1 + 8 * dice(i, 33)) });
  }],
  ["key", 19, (f) => { legend(); pic(10, { press: stage.keys(f, [[0, 0], [6, 0], [9, .17, "ease-in"], [13, .15], [18, .02, "ease-out"]]) }); on({ scan: .03 }); line(g, "starts with", 960, 610, { size: 92, weight: 600, colour: "#0c0c0c", typed: f * 1.2 }); }],
  ["caption", 52, (f) => { flat.reset(); flat.fillStyle = "#030305"; flat.fillRect(0, 0, W * 1.4, H * 1.4); post(flat, [0, 1, 2, 3, 4, 5, 1, 0, 3, 2][Math.floor(f / 5.8)] ?? 4); pic(11); on({ under: 1, scan: .035 }); line(g, "a good caption", 200, 570, { size: 92, weight: 600, colour: "#e2e2e4", typed: f * .95 + 1 }); }],
  ["mark", 33, (f) => {
    pic(0, { paper: [0, 0, 0] }); on({ scan: 0, fade: 0 }); g.fillStyle = "#fdfdfd"; stage.says("open-captions", () => sign(g, 960, 540, f)); if (f > 1 && f < 20) { g.strokeStyle = "#a02a40"; g.lineWidth = 2; g.strokeRect(833, 415, 254, 250); tag(g, 833, 415, 833, 399); }
  }],
  ["home", 65, (f) => {
    // Back to the sky of the first frame, so that the film can start again.
    const k = out(f / 60); pic(1, { view: [mix(890, START[0], k), mix(1010, START[1], k), mix(1330, START[2], k)] }); on({ scan: 0, fade: 0 }); const flash = clamp(1 - f / 6) ** 1.5;
    g.fillStyle = `rgb(255 255 255 / ${flash * .97})`; g.fillRect(0, 0, W * 1.4, H * 1.4); g.save(); g.globalAlpha = mix(.92, .62, clamp((f - 3) / 10)); g.fillStyle = f < 6 ? "#4f6d79" : "#f4f6f5"; if (f >= 6) g.globalAlpha = mix(.5, .9, clamp((f - 6) / 12)); sign(g, 960, 540, 33); g.restore();
    const q = f / 65, x = mix(mix(860, 1470, q), mix(1470, 1200, q), q), y = mix(mix(1180, 820, q), mix(820, 452, q), q); gull(g, x, y, mix(.8, 1.02, q), Math.sin(f * .52) * .95 * clamp(1.5 - q * 1.3) + .12, mix(-.3, .12, q), "#142c38");
  }],
];

function ui(n, typed) { flat.reset(); flat.scale(1 / 1.15, 1 / 1.15); PAGES[n](flat, typed); flat.setTransform(1, 0, 0, 1, 0, 0); pic(2, { span: 1.15 }); }
function legend() { flat.reset(); flat.fillStyle = "#000"; flat.beginPath(); flat.moveTo(190, 190); flat.lineTo(190, 370); flat.lineTo(335, 280); flat.closePath(); flat.fill(); face(flat, 236, 600); flat.textAlign = "left"; flat.fillText("Play", 430, 364); }
// A drop of light becomes the box of our mark, and the two letters open in it.
function sign(g, x, y, f) {
  const r = 118 * out(f / 7) * (f < 7 ? 1 : 1), square = clamp((f - 7) / 12), s = square * square * (3 - 2 * square), hole = out((f - 12) / 12); if (f <= 0) { g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); return; }
  g.save(); g.translate(x, y); g.beginPath();
  for (let i = 0; i <= 180; i++) { const a = i / 180 * TAU, c = Math.cos(a), n = Math.sin(a), drop = r * (.66 + .055 * Math.sin(5 * a + f * .25) * (1 - s) + .03 * Math.sin(3 * a - f * .3) * (1 - s)), p = 2 / mix(2, 5.2, s), bx = 120 * Math.sign(c) * Math.abs(c) ** p, by = 86 * Math.sign(n) * Math.abs(n) ** p; g.lineTo(mix(drop * c, bx, s), mix(drop * n, by, s)); }
  if (hole > .02) { const k = 1.86, O = (cx, a, b) => { g.moveTo(cx + a, 0); g.arc(cx, 0, a, 0, TAU, true); g.moveTo(cx + b, 0); g.arc(cx, 0, b, 0, TAU, false); }; g.closePath(); g.save(); g.rect(0, 0, 0, 0);
    // o, half hidden by c; both are cut out of the box.
    const A = 27 * k * hole, B = 14 * k * hole, cx = -24.5 * k, c2 = 27 * k, gap = Math.acos(clamp((c2 - cx) / (2 * A * 1.12), -1, 1)); g.moveTo(cx + A * Math.cos(-gap), A * Math.sin(-gap)); g.arc(cx, 0, A, -gap, gap, true); const bite = A * 1.12, a1 = Math.atan2(A * Math.sin(gap), cx + A * Math.cos(gap) - c2); g.arc(c2, 0, bite, a1, -a1 + (a1 > 0 ? TAU : 0), false); g.closePath(); O(cx, 0, B);
    g.moveTo(c2 + A * Math.cos(-.72), A * Math.sin(-.72)); g.arc(c2, 0, A, -.72, .72, true); g.lineTo(c2 + B * Math.cos(.72), B * Math.sin(.72)); g.arc(c2, 0, B, .72, TAU - .72, false); g.closePath(); g.restore(); }
  g.fill("evenodd"); g.restore();
}

// Cuts that change the picture without a tear, because the shot tears itself or wants to be clean.
const CLEAN = ["bird", "card", "signs", "pages", "storm", "rain", "pile", "dark", "caption", "mark", "home", "key"];
let first = 0;
stage.draw(() => ready);
for (const [name, long, draw] of SHOTS) {
  const from = first / 30; first += long;
  stage.scene(name, from, from + long / 30, (t) => { const f = Math.floor(t * 30 + .01); now = { pic: { ...lens, f }, screen: { ...glass }, tear: CLEAN.includes(name) ? 0 : [1, .42, .12][f] ?? 0 }; ink.reset(); if (name !== "caption") flat.reset(); draw(f); });
}
stage.draw((t) => {
  const frame = Math.floor(t * 30 + .01);
  develop({ photo, flat_: flat.canvas, atlas: atlas.canvas, seed: frame, ...now.pic });
  show({ pic: pictures, ink: ink.canvas, grid: grid.canvas, seed: frame % 97, ...now.screen, tear: now.tear });
});

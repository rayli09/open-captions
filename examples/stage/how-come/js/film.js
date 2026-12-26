// ---------------------------------------------------------------- when everything happens, in seconds

// `BEAT` is one picture of a burst. A burst is a list of pictures, and then one of them is held.
const BEAT = .2;
const T = { draw: .35, drawn: 2.3, ask: 2.75, sent: 4.4, one: 4.6, two: 8.4, three: 12.2, back: 16.8, again: 19.4, what: 21.3, name: 24.0, gull: 26.3, end: 29 };
const BURSTS = [
  { at: T.one, cuts: ["ridge", "knit", "dune", "melon", "whale", "leaf"], hold: "sun", until: T.two },
  { at: T.two, cuts: ["cat", "wave", "coaster", "scoop", "quilt"], hold: "ferry", until: T.three },
  { at: T.three, cuts: ["dune", "whale", "melon", "cat", "ridge", "scoop"], hold: "gull", until: T.back },
];
const SCENES = ["chart", "ridge", "knit", "dune", "melon", "whale", "leaf", "cat", "wave", "coaster", "scoop", "quilt", "sun", "ferry", "gull"];
const HELD = { sun: ["11:40", "The sun came out."], ferry: ["14:15", "The ferry came in."], gull: ["16:40", "A gull."] };
const ASK = ["How come?", "And without the gull?"];
function pictureAt(t) {
  for (const b of BURSTS) if (t >= b.at && t < b.until) { const i = Math.floor((t - b.at) / BEAT + 1e-6); return i < b.cuts.length ? { name: b.cuts[i], since: t - b.at - i * BEAT } : { name: b.hold, since: t - b.at - b.cuts.length * BEAT, held: true, long: b.until - b.at - b.cuts.length * BEAT }; }
  return { name: "chart", since: t };
}

// ---------------------------------------------------------------- small helpers

const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const settle = (x) => x <= 0 ? 0 : 1 - Math.exp(-7 * x) * (1 + 7 * x);
const spring = (x, wild = 11, calm = 6) => x <= 0 ? 0 : 1 - Math.exp(-calm * x) * Math.cos(wild * x);
const step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, hump = (x, at, wide) => Math.exp(-(((x - at) / wide) ** 2));

// ---------------------------------------------------------------- the line

// The whole film hangs on this: cones sold through one Saturday, as a height over x. The shader has the same.
const FLOOR = 818;
const saturday = (u) => 34 + 205 * step(.06, .29, u) - 62 * hump(u, .405, .055) + 318 * step(.42, .605, u) + 26 * hump(u, .665, .05) - 500 * step(.705, .785, u) + 16 * hump(u, .86, .05);
const gullless = (u) => u < .66 ? saturday(u) : saturday(.66) - 330 * step(.66, 1.02, u) + 22 * hump(u, .82, .05);
let without = 0, low = 0; const height = (u) => mix(saturday(u), gullless(u), without), yAt = (x) => FLOOR + 120 * low - height(x / W) * (1 - .48 * low);
const HOUR = (h) => 150 + (h - 10) * 180;                                       // ten in the morning to seven

// How far every point is from the line, worked out once and kept as two colours: near an edge it is a true distance,
// so rind, wool and foam are equally thick on the flat and down the cliff.
function distances() {
  const c = document.createElement("canvas"); c.width = W; c.height = H; const q = c.getContext("2d"), image = q.createImageData(W, H), a = image.data, line = Float32Array.from({ length: W + 800 }, (_, x) => FLOOR - saturday((x - 400) / W));
  for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k += 4) {
    const under = y - line[x + 400], far = Math.min(399, Math.abs(under) + 1); let best = under * under, at = 0;
    for (let j = 3; j <= far && j * j < best; j += 3) for (const o of [-j, j]) { const e = y - line[x + 400 + o], d = e * e + o * o; if (d < best) { best = d; at = o; } }
    for (const o of [at - 2, at - 1, at + 1, at + 2]) { const e = y - line[x + 400 + o], d = e * e + o * o; if (d < best) best = d; }
    const v = Math.round(clamp((Math.sign(under) * Math.sqrt(best) + 1200) * 24, 0, 65535)); a[k] = v >> 8; a[k + 1] = v & 255; a[k + 3] = 255;
  }
  q.putImageData(image, 0, 0); return c;
}

const CODE = `
  uniform sampler2D far_; uniform float scene, since, clock;
  float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p * 8.))) * uvec2(1597334673U, 3812015801U); uint n = (q.x ^ q.y) * 1597334673U; n ^= n >> 15; n *= 2246822519U; n ^= n >> 13; return float(n) / 4294967295.; }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; } return s; }
  float st(float a, float b, float x) { return smoothstep(a, b, x); }
  float hump(float x, float at_, float w) { float q = (x - at_) / w; return exp(-q * q); }
  float line(float u) { return 34. + 205. * st(.06, .29, u) - 62. * hump(u, .405, .055) + 318. * st(.42, .605, u) + 26. * hump(u, .665, .05) - 500. * st(.705, .785, u) + 16. * hump(u, .86, .05); }
  vec3 hex(int c) { return pow(vec3(float((c >> 16) & 255), float((c >> 8) & 255), float(c & 255)) / 255., vec3(2.2)); }
  float cell(vec2 p, out vec2 id) { vec2 i = floor(p); float best = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = i + vec2(x, y); vec2 o = c + .5 + .7 * (vec2(hash(c), hash(c + 31.7)) - .5); float d = length(p - o); if (d < best) { best = d; id = c; } } return best; }
  void main() {
    vec2 p = at * vec2(1920., 1080.); float u = at.x, y = 818. - line(u), slope = (line(u + .001) - line(u - .001)) / 3.84;
    float under = p.y - y, d = dot(texelFetch(far_, ivec2(p), 0).rg, vec2(65280., 255.)) / 24. - 1200.;   // how deep below the line, and how far from it
    float in_ = st(-1., 1., d); vec3 sky = vec3(0), c = vec3(0); float s = since;
    // Two crests run down from the two tops and part the light side from the dark one.
    float w1 = 26. * sin(p.y * .021) + 60. * (fbm(p * .008) - .5), a1 = 1315. - 330. * pow(clamp((p.y - 210.) / 620., 0., 1.6), .85) + w1, b1 = 1510. + (p.y - 770.) * .75 * step(770., p.y) + w1 * .4, a2 = 565. - 150. * pow(clamp((p.y - 580.) / 420., 0., 1.4), .8) + w1 * .7, b2 = 780. - (p.y - 640.) * .15 + w1 * .5;
    float lee = max(st(-5., 5., p.x - a1) * st(6., -6., p.x - b1), st(-5., 5., p.x - a2) * st(8., -30., p.x - b2) * st(1000., 760., p.y));
    if (scene < .5) { sky = c = hex(0xF6C945); in_ = 0.; }
    else if (scene < 1.5) {                                                      // a ridge at dusk
      sky = mix(hex(0x141B4D), hex(0xF08A6B), pow(at.y * 1.1, 2.2)); float star = step(.9985, hash(floor(p / 3.))); sky += star * st(.55, .1, at.y);
      for (int i = 0; i < 2; i++) { float fi = float(i), far = 560. + fi * 90. - 170. * fbm(vec2(u * (3. + fi * 2.) + fi * 9., 1.)); sky = mix(sky, mix(hex(0x5A4A86), hex(0x37336C), fi), st(-1.5, 1.5, p.y - far)); }
      float rock = fbm(vec2(p.x * .012 + d * .006, d * .016)), crag = fbm(vec2(p.x * .03 - d * .02, d * .03)); float lit = clamp(.28 + (rock - .5) * 1.6 + .75 * lee, 0., 1.);
      c = mix(hex(0x1B1C46), hex(0x4B4685), lit * (.5 + .5 * crag)); float snow = st(.02, -.10, d / 520. - .34 + (rock - .5) * .9 + (crag - .5) * .35); c = mix(c, mix(hex(0x8E93D6), hex(0xFFE3D2), lit), snow); c = mix(c, hex(0x3A3570), st(380., 640., under) * .8);
    } else if (scene < 2.5) {                                                    // wool, stitch by stitch
      sky = mix(hex(0xF7B9C4), hex(0xF3A0B1), at.y); vec2 q = vec2(p.x / 46., p.y / 38.); float col = floor(q.x), half_ = fract(q.x) - .5; q.y += abs(half_) * 1.05; float row = floor(q.y); vec2 f = vec2(abs(half_) * 2., fract(q.y));
      float leg = length((f - vec2(.48, .5)) * vec2(1.05, 1.)) ; float yarn = st(.62, .12, leg), twist = .5 + .5 * sin((f.x * 1.2 + f.y) * 26. + row); vec3 wool = hex(0xC8202F); float pat = mod(row, 14.); if (pat > 4.5 && pat < 9.5) { float k = mod(col, 8.); if (abs(k - 3.5) + abs(pat - 7.) < 3.2) wool = hex(0xFFF1DC); } if (pat == 11. ) wool = mod(col, 2.) < 1. ? hex(0xFFF1DC) : wool;
      c = wool * (.22 + .86 * yarn + .10 * twist * yarn) + fbm(p * .25) * .03; c = mix(c, hex(0xFFF1DC) * (.45 + .6 * st(-.6, .6, sin((p.x + p.y) * .17)) * st(46., 18., abs(d - 24.) + 14.)), st(48., 45., d)); in_ = st(-3., 1., d + 5. * noise(p * .11));
    } else if (scene < 3.5) {                                                    // a dune
      sky = mix(hex(0x0F7F8F), hex(0x9FE0D2), at.y); float wind = fbm(vec2(p.x * .004, d * .006)); float rip = sin(d * .105 + wind * 15. + p.x * .012);
      float edge = st(.0, 1., under / 620.); c = mix(hex(0xF49A3F), hex(0xC4561F), edge * .7); c *= .92 + .16 * rip * (1. - lee); c = mix(c, hex(0x8A3322), lee * .85); c += hex(0xFFD08A) * .35 * st(12., 0., d) * (1. - lee); c *= .94 + .12 * hash(floor(p / 2.));
    } else if (scene < 4.5) {                                                    // a slice of melon
      sky = hex(0xFFE9C9); float wob = (fbm(vec2(p.x * .01, 2.)) - .5) * 14.; float r = d + wob; c = mix(hex(0x0F5A33), hex(0x2C8B45), st(.45, .55, noise(vec2(p.x * .028, r * .02)))); c = mix(c, hex(0xD9EBB0), st(30., 38., r)); c = mix(c, hex(0xFFF3E4), st(44., 62., r)); vec3 flesh = mix(hex(0xF2453D), hex(0xE12F35), fbm(p * .012)); flesh *= .9 + .22 * fbm(vec2(p.x * .05, r * .012)); c = mix(c, flesh, st(66., 108., r));
      vec2 id; vec2 q = vec2(p.x / 118., p.y / 104.); cell(q, id); vec2 o = id + .5 + .7 * (vec2(hash(id), hash(id + 31.7)) - .5); vec2 e = (q - o) * vec2(118., 104.); float turn_ = (hash(id + 5.) - .5) * .9; e = mat2(cos(turn_), -sin(turn_), sin(turn_), cos(turn_)) * e; e.x *= 1. + e.y * .018; float seed = length(e * vec2(1.75, 1.)); if (dot(texelFetch(far_, ivec2(clamp(o * vec2(118., 104.), vec2(0.), vec2(1919., 1079.))), 0).rg, vec2(65280., 255.)) / 24. - 1200. > 140.) { c = mix(c, hex(0xB01F2A), st(27., 21., seed) * .7); c = mix(c, hex(0x24120F), st(20., 18., seed)); c += .5 * st(5., 2., length(e - vec2(-4., -7.))); }
    } else if (scene < 5.5) {                                                    // a whale comes up
      sky = mix(hex(0xF4D8C4), hex(0xF1A98F), at.y * 1.2); float sh = st(0., 330., d); c = mix(hex(0x4C6D86), hex(0x14283D), sh); float groove = st(.55, 1., sin(d * .13 + p.x * .004)) * st(170., 330., d); c = mix(c, hex(0x0A1826), groove * .7); c += hex(0xBFD8E0) * .5 * pow(st(60., 0., d) , 2.) * (.5 + fbm(vec2(p.x * .02, d * .05)));
      vec2 id; float bar = cell(p / 34., id); c = mix(c, hex(0xC9D6D2), st(.24, .16, bar) * step(.80, hash(id + 3.)) * st(.35, .6, fbm(p * .006 + 4.)));
      float sea = 740. + 12. * sin(p.x * .012 + clock * 2.) + 7. * sin(p.x * .031 - clock * 3.); float w = st(-2., 2., p.y - sea); vec3 water = mix(hex(0x1D7F8C), hex(0x0B3C55), st(0., 330., p.y - sea)); water += hex(0xFFD9C0) * .45 * st(.62, .8, noise(vec2(p.x * .008, (p.y - sea) * .07 + clock))) ; float foam = st(22., 0., p.y - sea + 14. * fbm(vec2(p.x * .03, clock))) ; water = mix(water, vec3(1.), foam * .85); c = mix(c, water, w); sky = mix(sky, water, w);
    } else if (scene < 6.5) {                                                    // a leaf against the light
      sky = mix(hex(0x0D3B2C), hex(0x10543A), fbm(p * .003)); float v = abs(fract((p.x + p.y * .75 + 14. * sin(p.y * .012)) / 170.) - .5) * 170.; float big = st(6., 2.5, abs(v - 0.) * .8); vec2 id; vec2 q = vec2(p.x + p.y * .75, p.y * 1.1) / 27.; float net = cell(q, id); float lamina = fbm(p * .01); c = mix(hex(0x4C9A2A), hex(0xC9E265), .35 + .55 * lamina - under / 1500.); c = mix(c, hex(0x2E7422), st(.42, .62, net) * .75); c = mix(c, hex(0xF0F7B4), big); c = mix(c, hex(0xE7F2A0), st(9., 6., d));
    } else if (scene < 7.5) {                                                    // the back of a cat
      sky = mix(hex(0x9ED8C3), hex(0x7CC4B4), at.y); vec2 dir = vec2(p.x * .9 - d * .5, d); float fur = fbm(vec2(dir.x * .16, dir.y * .022)) ; float fine = noise(vec2(dir.x * .55, dir.y * .05)); float band = fbm(vec2(p.x * .010 + d * .0035, d * .0015)) + .16 * sin(p.x * .034 + d * .006); float dark = st(.52, .64, band + (fur - .5) * .3) * st(430., 160., under); c = mix(hex(0xF2A04C), hex(0xFFD9A3), st(180., 560., under)); c = mix(c, hex(0xB4521B), dark); c *= .72 + .36 * fur + .20 * fine; c += hex(0xFFE7BE) * .35 * st(26., 0., d); in_ = st(-9., 3., d + 9. * noise(vec2(p.x * .35, 3.)) - 3.);
    } else if (scene < 8.5) {                                                    // a wave
      sky = mix(hex(0xFDE8B8), hex(0xF9B988), at.y * 1.3); float flow = fbm(vec2(p.x * .006 - clock * .9, d * .011 + fbm(p * .005) * 2.)); c = mix(hex(0x22A7A6), hex(0x0A3566), st(0., 520., under)); c = mix(c, hex(0x7FE0C8), st(130., 10., d) * st(.38, .62, u) * .7); c = mix(c, hex(0xE9FBF5), st(.54, .62, flow) * st(420., 60., under) * .75); float froth = st(34. + 46. * fbm(vec2(p.x * .02, clock * 2.)), 4., d); vec2 id; float bub = cell(p / 13., id); c = mix(c, mix(vec3(1.), hex(0xBFE8E6), bub), froth); in_ = st(-10., 4., d + 12. * fbm(vec2(p.x * .05, clock * 3.)) - 4.);
      float spray = step(.94, hash(floor(p / 7.) + floor(clock * 20.))) * st(-70., -8., d) * step(.55, u) * (1. - in_); sky = mix(sky, vec3(1.), spray * .8);
    } else if (scene < 9.5) {                                                    // a roller coaster
      sky = mix(hex(0x2E63D8), hex(0xA7D3FF), at.y); float cloud = fbm(vec2(p.x * .003 + 3., p.y * .007)); sky = mix(sky, vec3(1.), st(.52, .72, cloud) * .85); c = sky; vec2 g = vec2(mod(p.x, 74.) - 37., mod(p.y - 818., 74.) - 37.); float bar = min(abs(g.x) - 3.5, abs(g.y) - 2.5); float diag = min(abs(g.x - g.y), abs(g.x + g.y)) * .7 - 1.8; c = mix(c, hex(0xFFF6E8), st(1.2, -.4, min(bar, diag)) * step(12., d)); c = mix(c, hex(0xE5352B), st(13., 11., d)); c = mix(c, hex(0xFFF6E8), st(20., 21.5, d) * st(27., 25.5, d)); c = mix(c, hex(0x3E9B4F), st(-2., 2., p.y - 930. + 10. * sin(p.x * .02)));
    } else if (scene < 10.5) {                                                   // strawberry ice cream
      sky = hex(0xBFE6F2); float churn = fbm(vec2(p.x * .008, d * .016) + fbm(p * .012) * 1.6), ice = fbm(p * .06); c = mix(hex(0xF49BB0), hex(0xFFD3DA), st(.3, .7, churn)); c *= .82 + .30 * ice; c = mix(c, hex(0xD93A56), st(.67, .72, fbm(p * .013 + 9.))); c += .35 * st(40., 0., d) * hex(0xFFF2F0); c *= mix(1., .72, st(200., 700., under));
      vec2 q = p / 64., id; cell(q, id); vec2 e = (q - id - .5 - .7 * (vec2(hash(id), hash(id + 31.7)) - .5)) * 64.; float a = hash(id + 2.) * 6.283; e = mat2(cos(a), -sin(a), sin(a), cos(a)) * e; float sp = length(vec2(max(abs(e.x) - 11., 0.), e.y)) - 4.6; float k = hash(id + 8.); vec3 col = k < .25 ? hex(0x2F6FE0) : k < .5 ? hex(0xF6C945) : k < .75 ? hex(0x35A566) : hex(0xFFFFFF); float where_ = step(.35, hash(id + 4.)) * st(330., 240., under) * step(12., d); c = mix(c, hex(0xB65B72), st(3., -1., sp - 1. - .0) * where_ * .5 * step(0., e.y)); c = mix(c, col * (1. - .25 * st(-1., 4.6, e.y)), st(1., -.6, sp) * where_); in_ = st(-3., 2., d + 7. * noise(vec2(p.x * .05, 1.)) - 2.);
    } else if (scene < 11.5) {                                                   // somebody asleep under a quilt
      sky = mix(hex(0x1C2147), hex(0x2C3568), at.y); float moon = st(92., 89., length(p - vec2(420., 250.))); sky = mix(sky, hex(0xFFF0C2), moon); sky += hex(0xFFE9B0) * .10 * st(330., 60., length(p - vec2(420., 250.))); vec2 q = vec2((p.x + 24. * sin(p.y * .010 + p.x * .003)) / 128., (p.y + 30. * sin(p.x * .009) - 20.) / 118.), i = floor(q), f = fract(q); float k = hash(i + 3.), j = hash(i + 11.); vec3 a = k < .2 ? hex(0xE4572E) : k < .4 ? hex(0xF3A712) : k < .6 ? hex(0x2E86AB) : k < .8 ? hex(0xF7E7CE) : hex(0x6A994E); vec3 b = a * .55 + .35 * hex(0xFFF3DC); float motif = j < .33 ? step(.5, fract((f.x + f.y) * 3.)) : j < .66 ? step(length(fract(f * 4.) - .5), .24) : step(.5, fract(f.x * 5.)); c = mix(a, b, motif); vec2 e = min(f, 1. - f) * 118.; float seam = min(e.x, e.y); c *= .55 + .45 * st(0., 26., seam) ; c = mix(c, hex(0xFFF3DC), step(abs(seam - 13.), 1.6) * step(.4, fract((e.x > e.y ? f.x : f.y) * 9.))); c *= .62 + .5 * st(300., 0., d); c *= vec3(.80, .85, 1.05);
    } else if (scene < 12.5) {                                                   // the sun comes out
      float up = 1. - exp(-s * 2.2), day = st(0., .7, s); vec2 sun = vec2(752., mix(760., 510., up)); float r = length(p - sun); sky = mix(mix(hex(0x7E97B8), hex(0x4FB3F0), day), mix(hex(0xB9C2CC), hex(0xFFE7B0), day), at.y); float ray = .5 + .5 * sin(atan(p.y - sun.y, p.x - sun.x) * 18. + clock * .35); sky += hex(0xFFE08A) * (.10 + .10 * st(.45, .55, ray)) * day * st(1100., 120., r); sky = mix(sky, hex(0xFFF3B8), st(121., 118., r)); sky = mix(sky, hex(0xFFC928), st(108., 105., r));
      float cl = fbm(vec2(p.x * .0032 + s * .5 * sign(p.x - 752.), p.y * .008)); float gap = st(60., 420., abs(p.x - sun.x) - 260. * up); sky = mix(sky, vec3(.93, .95, .97), st(.46, .62, cl) * gap * st(520., 300., p.y));
      float blade = fbm(vec2(p.x * .20 + d * .05, d * .03)), field = fbm(vec2(p.x * .004, d * .007)); c = mix(hex(0x2F7D3B), hex(0x8CC63F), st(.25, .75, field * .8 + blade * .35 - under / 1500.)); c *= mix(.55, 1.05, day); c += hex(0xFFF08A) * .42 * day * st(70., 0., d) * st(1.2, 0., abs(p.x - sun.x) / 700.); vec2 id; float fl = cell(p / 40., id); float has = step(.86, hash(id + 6.)) * step(24., d); c = mix(c, vec3(1.), st(.17, .13, fl) * has); c = mix(c, hex(0xF6C945), st(.07, .05, fl) * has); in_ = st(-6., 2., d + 9. * noise(vec2(p.x * .28, 2.)) - 2.);
    } else if (scene < 13.5) {                                                   // the sea the ferry comes in on
      sky = mix(hex(0xFF9E80), hex(0xFFE1B5), at.y * 1.15); float far = st(-1.5, 1.5, p.y - 700. - 0.); float isl = 700. - 70. * fbm(vec2(u * 5., 4.)) * st(.0, .12, u) * st(.45, .2, u); sky = mix(sky, hex(0xD9788A), st(-1.5, 1.5, p.y - isl)); sky = mix(sky, hex(0x3AA0B4), far);
      float fl = sin(d * .085 - p.x * .006 + fbm(vec2(p.x * .006 - clock * .25, d * .012)) * 9.); c = mix(hex(0x1C8CA8), hex(0x0B3D66), st(0., 560., under)); c = mix(c, hex(0x5FC9CF), st(.55, .95, fl) * st(480., 40., under) * .65); c = mix(c, hex(0xFFE1B5), st(.90, .99, fl) * st(300., 10., under) * .7); c = mix(c, hex(0xF2FBF6), st(13., 9., d + 3. * sin(p.x * .06 + clock * 3.)));
    } else {                                                                     // the back, the neck and the head of a gull
      sky = mix(hex(0x3F9FE8), hex(0xBDE3FA), at.y); float cl = fbm(vec2(p.x * .0028 + clock * .02, p.y * .008)); sky = mix(sky, vec3(1.), st(.5, .72, cl) * .9); float feather = fbm(vec2(p.x * .05 + d * .02, d * .012)); c = mix(vec3(.98, .97, .95), hex(0xC9D3DE), st(.0, .9, under / 760. + (feather - .5) * .45)); c = mix(c, hex(0xAAB9C9), st(-.15, -.55, -slope) * st(30., 200., d) * .0);
      float wing = p.y - (760. - 190. * st(.02, .24, u) - 60. * st(.24, .5, u) + 330. * st(.36, .60, u)); vec2 q = vec2(p.x + wing * .9, wing) / vec2(92., 54.); q.x += .5 * mod(floor(q.y), 2.); vec2 f = fract(q) - vec2(.5, .0); float scale = length(vec2(f.x * 1.1, f.y - .1)); vec3 grey = mix(hex(0x8C9CB0), hex(0x5E6E84), st(.35, .75, scale)); grey = mix(grey, hex(0xD7DEE6), st(.66, .74, scale) * .6); c = mix(c, grey * (.86 + .3 * feather), st(-3., 3., wing) * st(.60, .54, u)); c *= .93 + .12 * feather; in_ = st(-3., 2., d + 4. * noise(vec2(p.x * .2, 2.)) * step(p.x, 1490.) - 1.); float chest = p.x - (1508. - 150. * pow(clamp((p.y - 786.) / 300., 0., 1.), 1.4)); c *= mix(1., .74, st(-230., 0., chest)); float board = floor((p.y - 780.) / 62.), grain = fbm(vec2(p.x * .006 + board * 7., p.y * .09)); vec3 pier = mix(hex(0x2B8C8A), hex(0x7CC7B8), grain * .8 + .2 * hash(vec2(board, 2.))); pier *= .55 + .45 * st(0., 7., mod(p.y - 780., 62.)); pier *= mix(.55, 1., st(0., 90., chest)); c = mix(c, pier, st(-3., 3., chest) * step(700., p.y));
    }
    vec3 all_ = mix(sky, c, in_); if (scene > .5) { all_ *= 1. - .20 * pow(length((at - .5) * vec2(1.05, 1.)) * 1.35, 2.6); all_ *= 1. + .05 * (hash(vec2(floor(clock * 30.), 3.)) - .5); }
    all_ = pow(max(all_, 0.), vec3(1. / 2.2)); float frame = floor(clock * 24.); float g = hash(p + vec2(frame * 37., frame * 91.)) * .6 + hash(floor(p / 2.) + vec2(frame * 53., frame * 29.)) * .9 - .75; all_ += g * (scene < .5 ? .022 : .085) * (1.05 - .5 * dot(all_, vec3(.33)));
    colour = vec4(all_, 1);
  }`;
const pictures = document.getElementById("pictures"), paint = stage.shader(pictures, CODE);

// ---------------------------------------------------------------- what is drawn over it

const g = document.getElementById("over").getContext("2d"), INK = "#1b1508", RED = "#d8311f", PAPER = "#fff7e0";
const font = (size, weight = 600) => `${weight} ${size}px Say`;
const text = (s, x, y, size, weight = 600, colour = INK, align = "left", track = -.015) => { g.font = font(size, weight); g.letterSpacing = `${size * track}px`; g.textAlign = align; g.fillStyle = colour; g.fillText(s, x, y); };
const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
function trace(from, to, wide, colour) { g.beginPath(); for (let x = from; x <= to; x += 4) g[x === from ? "moveTo" : "lineTo"](x, yAt(x)); g.lineTo(to, yAt(to)); g.strokeStyle = colour; g.lineWidth = wide; g.lineJoin = g.lineCap = "round"; g.stroke(); }
const X0 = 150, X1 = 1770;
const drawnTo = (t) => mix(X0, X1, soft((t - T.draw) / (T.drawn - T.draw)) * .5 + .5 * ramp(t, T.draw, T.drawn));
const START = saturday(X0 / W), sold = (x) => { let s = 0; for (let v = X0; v < x; v += 10) s += saturday(v / W); return s; }, WHOLE = sold(X1);

function hand(x, y, down = 0) { g.save(); g.translate(x, y); g.scale(1.75 - .15 * down, 1.75 - .15 * down); g.beginPath(); for (const [i, [a, b]] of [[0, 0], [0, 25], [6, 19.5], [10.4, 29], [15, 27], [10.8, 17.8], [18.5, 17.8]].entries()) g[i ? "lineTo" : "moveTo"](a, b); g.closePath(); g.shadowColor = "rgba(60,30,0,.35)"; g.shadowBlur = 8; g.shadowOffsetY = 4; g.fillStyle = INK; g.fill(); g.shadowColor = "transparent"; g.lineWidth = 2; g.strokeStyle = "#fff"; g.lineJoin = "round"; g.stroke(); g.restore(); }
function field(t) {
  const second = t >= T.again, from = second ? T.again : T.ask, sent = second ? T.what : T.sent, words = ASK[second ? 1 : 0], long = second ? 1.25 : .85;
  const n = clamp(Math.floor((t - from - .45) / long * words.length + 1), 0, words.length), typed = t < from + .45 ? "" : words.slice(0, n), press = t > sent - .1 ? Math.max(0, 1 - (t - sent + .1) / .3) : 0;
  g.save(); g.translate(150, 916); g.fillStyle = PAPER; g.beginPath(); g.roundRect(0, 0, 760, 96, 48); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  if (typed) text(typed, 44, 63, 44, 600); else text("Ask this chart", 44, 63, 44, 500, "rgba(27,21,8,.45)");
  if (t > from && t < sent && (t * 2 % 1 < .6 || typed)) { g.font = font(44); g.letterSpacing = "-.66px"; const w = typed ? g.measureText(typed).width : 0; g.fillStyle = RED; g.fillRect(48 + w, 26, 4, 46); }
  g.translate(712, 48); g.scale(1 - .16 * press, 1 - .16 * press); disc(0, 0, 36, typed ? RED : "rgba(27,21,8,.25)"); g.strokeStyle = "#fff"; g.lineWidth = 6; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(-13, 0); g.lineTo(13, 0); g.moveTo(2, -11); g.lineTo(13, 0); g.lineTo(2, 11); g.stroke(); g.restore();
}
// The three answers, on the line where they belong.
const POINTS = [{ h: 11.67, at: T.back + .35, label: "Sun", sum: "+64", up: 1, kind: "sun" }, { h: 14.25, at: T.back + .8, label: "Ferry", sum: "+171", up: 1, kind: "ferry" }, { h: 16.67, at: T.back + 1.25, label: "Gull", sum: "−90", up: 0, kind: "gull" }];
function sign(kind, s) {
  g.save(); g.scale(s, s);
  if (kind === "sun") { disc(0, 0, 13, "#f6a800"); g.strokeStyle = "#f6a800"; g.lineWidth = 5; g.lineCap = "round"; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 20, Math.sin(a) * 20); g.lineTo(Math.cos(a) * 26, Math.sin(a) * 26); g.stroke(); } }
  if (kind === "ferry") { g.fillStyle = "#1c6fa8"; g.beginPath(); g.moveTo(-28, 4); g.lineTo(28, 4); g.lineTo(20, 20); g.lineTo(-20, 20); g.fill(); g.fillStyle = INK; g.fillRect(-16, -10, 30, 12); g.fillStyle = RED; g.fillRect(-4, -24, 11, 13); }
  if (kind === "gull") { g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(-28, -4); g.quadraticCurveTo(-14, -22, 0, 3); g.quadraticCurveTo(14, -22, 28, -4); g.stroke(); }
  g.restore();
}
function chart(t) {
  const end = soft((t - T.name) / .5), later = t >= T.back; low = end; without = soft((t - T.what - .1) / 1.1) * (1 - spring((t - T.gull - .42) * 1.3, 12, 5) * (t > T.gull + .42 ? 1 : 0));
  const to = later ? X1 : drawnTo(t); g.save();
  if (end < 1) {
    g.globalAlpha = 1 - end;
    // Hours, and a thin rule for each.
    for (let h = 10; h <= 19; h++) { const x = HOUR(h), is = x <= to + 1; g.fillStyle = "rgba(27,21,8,.13)"; g.fillRect(x - 1.5, is ? yAt(x) : FLOOR, 3, is ? FLOOR + 14 - yAt(x) : 14); text(`${h}`, x, FLOOR + 58, 30, 500, "rgba(27,21,8,.6)", "center"); }
    text("Cones sold, Saturday", 150, 168, 62, 700); const total = later ? Math.round(mix(312, 402, soft((t - T.what - .1) / 1.1))) : Math.round(312 * (sold(to) - 0) / WHOLE); g.save(); g.fontVariantNumeric = "tabular-nums"; text(`${total}`, 146, 330, 176, 800); g.restore();
    field(t);
  }
  g.globalAlpha = 1; const from = mix(X0, -20, end), stop = mix(to, end > 0 ? W + 20 : to, end); trace(from, stop, mix(13, 18, end), INK);
  if (!later && t > T.draw) { const r = 17 * spring((t - T.draw) * 2); disc(to, yAt(to), r + 7, "#f6c945"); disc(to, yAt(to), r, RED); }
  if (later && end < 1) for (const p of POINTS) {
    const s = spring((t - p.at) * 1.5, 9, 6), out = p.kind === "gull" ? soft((t - T.what) / .3) : 0, k = s * (1 - out) * (1 - end); if (k <= .01) continue; const x = HOUR(p.h), y = yAt(x);
    disc(x, y, 24 * k, "#f6c945"); disc(x, y, 17 * k, RED); const wide = p.kind === "ferry" ? 300 : 262, bx = p.kind === "gull" ? x + 50 : x - wide - (p.kind === "ferry" ? 46 : -70), by = p.kind === "gull" ? y - 124 : y - (p.kind === "ferry" ? 66 : 146);
    g.save(); g.translate(x, y); g.scale(k, k); g.translate(-x, -y); g.globalAlpha = clamp(k * 1.5) * (1 - end); g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.roundRect(bx, by, wide, 88, 22); g.fill(); g.stroke(); g.save(); g.translate(bx + 50, by + 45); sign(p.kind, 1); g.restore(); text(p.label, bx + 92, by + 58, 40, 700); text(p.sum, bx + wide - 24, by + 58, 40, 600, p.up ? "#1d7a3e" : RED, "right"); g.restore();
  }
  if (!later && t > T.ask - .7 && t < T.sent + .2) { const p = settle((t - T.ask + .7) * 1.7), q = settle((t - T.sent + .75) * 2.4); hand(mix(mix(1500, 560, p), 872, q), mix(mix(1130, 980, p), 978, q), t > T.sent - .1 ? 1 : 0); }
  if (later && t > T.again - .7 && t < T.name) { const p = settle((t - T.again + .7) * 1.7), q = settle((t - T.what + .75) * 2.4), r = settle((t - T.what - .3) * 1.4); hand(mix(mix(mix(1180, 620, p), 872, q), 1010, r), mix(mix(mix(1130, 980, p), 978, q), 1040, r), Math.abs(t - T.what) < .1 ? 1 : 0); }
  if (end > 0) {
    [..."How come?"].reduce((x, c, i) => { const p = spring((t - T.name - .22 - i * .035) * 1.4, 9, 6.5); g.globalAlpha = clamp(p * 2); text(c, x, 372 + (1 - p) * 90, 236, 800); return x + g.measureText(c).width; }, 146);
    g.globalAlpha = settle((t - T.name - .8) * 3); text("Charts that can answer.", 158, 474, 62, 600); g.globalAlpha = 1;
    if (t > T.gull) { const p = ramp(t, T.gull, T.gull + .45), x = mix(2050, 1640, soft(p)), y = p < 1 ? mix(120, yAt(1640), p * p) : yAt(1640); smallGull(x, y, p < 1 ? 1 : 0, t); }
  }
  g.restore();
}
// The gull once more, small and whole.
function smallGull(x, y, flying, t) {
  g.save(); g.translate(x, y); g.scale(-1, 1); g.lineJoin = g.lineCap = "round"; const flap = Math.sin(t * 26);
  g.strokeStyle = "#f08a1d"; g.lineWidth = 6; if (!flying) for (const s of [-8, 12]) { g.beginPath(); g.moveTo(s, -34); g.lineTo(s, -8); g.lineTo(s + 13, -8); g.stroke(); }
  g.translate(0, flying ? -20 : 0); g.fillStyle = "#fffdf6"; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(-78, -52); g.bezierCurveTo(-40, -92, 6, -84, 26, -96); g.bezierCurveTo(26, -136, 76, -140, 80, -106); g.bezierCurveTo(82, -70, 50, -30, 6, -30); g.bezierCurveTo(-26, -30, -50, -40, -78, -52); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#8c9cb0"; g.beginPath(); if (flying) { g.moveTo(-26, -70); g.lineTo(-58, -70 - 90 * flap); g.lineTo(18, -62); } else { g.moveTo(-84, -50); g.bezierCurveTo(-46, -80, -6, -80, 14, -66); g.bezierCurveTo(0, -46, -36, -44, -84, -50); } g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#f6a01a"; g.beginPath(); g.moveTo(79, -114); g.lineTo(116, -98); g.lineTo(80, -92); g.closePath(); g.fill(); g.stroke(); disc(60, -112, 5.5, INK); g.restore();
}

// Things that sit on the line in the pictures.
function guests(p, t) {
  const s = p.since;
  if (p.name === "coaster") for (let i = 0; i < 4; i++) { const x = 700 + s * 900 + i * 92, a = Math.atan2(yAt(x + 20) - yAt(x - 20), 40); g.save(); g.translate(x, yAt(x)); g.rotate(a); g.fillStyle = "#f6c945"; g.beginPath(); g.roundRect(-38, -46, 76, 40, [8, 20, 8, 8]); g.fill(); disc(-22, -4, 8, INK); disc(22, -4, 8, INK); for (const h of [-14, 14]) { disc(h, -60, 13, ["#7a3f1c", "#f3c9a2", "#c98a5a", "#4a2a18"][(i + (h > 0 ? 1 : 0)) % 4]); g.strokeStyle = "#e5352b"; g.lineWidth = 8; g.lineCap = "round"; g.beginPath(); g.moveTo(h - 5, -48); g.lineTo(h - 16, -88); g.moveTo(h + 5, -48); g.lineTo(h + 12, -90); g.stroke(); } g.restore(); }
  if (p.name === "cat") { for (const x of [1180, 1322]) { const y = yAt(x) + 14; g.fillStyle = "#cf7526"; g.beginPath(); g.moveTo(x - 46, y + 10); g.quadraticCurveTo(x - 12, y - 60, x + (x < 1250 ? -8 : 14), y - 96); g.quadraticCurveTo(x + 40, y - 50, x + 46, y + 14); g.fill(); g.fillStyle = "#f3b0a0"; g.beginPath(); g.moveTo(x - 22, y + 4); g.quadraticCurveTo(x, y - 40, x + (x < 1250 ? -2 : 10), y - 66); g.quadraticCurveTo(x + 22, y - 36, x + 24, y + 6); g.fill(); }
    g.strokeStyle = "#5b2a10"; g.lineCap = "round"; g.lineWidth = 9; for (const x of [1200, 1306]) { g.beginPath(); g.arc(x, 330, 26, .15 * Math.PI, .85 * Math.PI); g.stroke(); } g.fillStyle = "#d9705f"; g.beginPath(); g.moveTo(1238, 384); g.lineTo(1268, 384); g.lineTo(1253, 402); g.fill(); g.lineWidth = 6; g.beginPath(); g.arc(1238, 402, 15, 0, Math.PI * .9); g.moveTo(1283, 402); g.arc(1268, 402, 15, .1 * Math.PI, Math.PI); g.stroke(); g.lineWidth = 4; g.strokeStyle = "rgba(255,248,230,.9)"; for (const [a, b, c, d] of [[1160, 392, 1030, 372], [1160, 408, 1026, 420], [1346, 392, 1470, 366], [1346, 408, 1478, 414]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } }
  if (p.name === "whale") { g.strokeStyle = "rgba(255,255,255,.85)"; g.lineCap = "round"; for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, f = (i + .5) / 26, r = f * (190 + s * 300), wild = Math.sin(i * 12.9) * 16 * f; disc(1240 + side * (r * .62 + wild), yAt(1240) - 8 - r * 1.15 + r * r * .0036 + wild, 7 + 13 * f + 4 * Math.sin(i * 7.7), "rgba(255,255,255,.88)"); } g.strokeStyle = "#0a1826"; g.lineWidth = 7; g.beginPath(); g.moveTo(1448, 606); g.quadraticCurveTo(1360, 618, 1290, 690); g.stroke(); disc(1276, 604, 15, "#0a1826"); disc(1281, 598, 5, "#dfe9ec"); }
  if (p.name === "quilt") { g.fillStyle = "#f3c9a2"; for (const [x, r, k] of [[1236, 30, 0], [1276, 23, 1], [1306, 18, 2]]) { g.beginPath(); g.ellipse(x, yAt(x) - 14 + k * 3, r * .72, r, 0, Math.PI * .92, Math.PI * 2.08); g.fill(); } text("z", 420 + 180, 480, 60, 700, "#fff0c2"); text("z", 650, 430, 84, 700, "#fff0c2"); }
  if (p.name === "sun") van(1610, yAt(1610) + 4, s);
  if (p.name === "ferry") ferry(s, t);
  if (p.name === "gull") bigGull(s, t);
}
// The ice cream van stands at the foot of the line, in all weathers.
function van(x, y, s) {
  g.save(); g.translate(x, y); g.fillStyle = "rgba(10,40,20,.35)"; g.beginPath(); g.ellipse(0, 4, 150, 12, 0, 0, TAU); g.fill(); g.fillStyle = "#fff7e0"; g.beginPath(); g.roundRect(-130, -150, 250, 128, [16, 40, 10, 10]); g.fill(); g.fillStyle = "#f49bb0"; g.fillRect(-130, -66, 250, 26); g.fillStyle = "#27465a"; g.beginPath(); g.roundRect(-96, -128, 112, 54, 6); g.fill(); g.beginPath(); g.moveTo(52, -128); g.lineTo(92, -128); g.quadraticCurveTo(112, -124, 114, -76); g.lineTo(52, -76); g.fill();
  disc(-40, -92, 15, "#c98a5a"); g.fillStyle = "#fff"; g.fillRect(-57, -118, 34, 13); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#fff" : "#e5352b"; g.beginPath(); g.roundRect(-106 + i * 22, -142, 22, 24, [0, 0, 10, 10]); g.fill(); } for (const w of [-74, 70]) { disc(w, -20, 26, "#1b1508"); disc(w, -20, 11, "#d8dfe2"); }
  g.translate(-6, -150); g.fillStyle = "#d99a4e"; g.beginPath(); g.moveTo(-22, -40); g.lineTo(22, -40); g.lineTo(0, 12); g.fill(); disc(0, -52, 27, "#fff3e4"); disc(0, -76, 19, "#fff3e4"); g.restore();
  for (let i = 0; i < 4; i++) { const p = clamp((s - .55 - i * .16) / .7), px = 1775 + i * 45 + (1 - p) * 330; if (px < 1960) { g.save(); g.translate(px * 2, 0); g.scale(-1, 1); person(px, i, 1, p < 1 ? s : 0); g.restore(); } }
}
const COATS = ["#e4572e", "#f3a712", "#2e86ab", "#d64570", "#6a994e", "#7b4fa3", "#fff7e0"];
const WAY = (() => { const a = [0]; for (let x = 1; x < 2100; x++) a[x] = a[x - 1] + Math.hypot(1, yAt(x) - yAt(x - 1)); return a; })();
const along = (from, far) => { let x = from; while (x < 2099 && WAY[x] - WAY[from] < far) x++; return x; };
function person(x, i, size = 1, walk = 0, cone = false) {
  const y = yAt(x) + 3, k = size * (.88 + ((i * 37) % 10) / 42), skin = ["#f3c9a2", "#8a532e", "#c98a5a", "#f0bd95", "#5f3820"][i % 5], swing = Math.sin(walk * 13 + i * 2) * .5; g.save(); g.translate(x, y - Math.abs(swing) * 5); g.scale(k, k); g.lineCap = "round"; g.strokeStyle = "#22304a"; g.lineWidth = 9; g.beginPath(); g.moveTo(-3, -34); g.lineTo(-3 + swing * 22, 0); g.moveTo(3, -34); g.lineTo(3 - swing * 22, 0); g.stroke();
  g.fillStyle = COATS[i % 7]; g.beginPath(); g.roundRect(-14, -76, 28, 46, 12); g.fill(); g.strokeStyle = COATS[i % 7]; g.lineWidth = 8; g.beginPath(); g.moveTo(6, -66); g.lineTo(cone ? 26 : 12 + swing * 12, cone ? -62 : -44); g.stroke(); disc(1, -90, 14, skin); g.fillStyle = ["#3a2413", "#1b1508", "#d9a441", "#7a3f1c"][i % 4]; g.beginPath(); g.arc(1, -93, 15, Math.PI * .95, Math.PI * 2.02); g.fill(); if (i % 3 === 0) { g.fillStyle = COATS[(i + 3) % 7]; g.beginPath(); g.roundRect(-20, -106, 42, 8, 4); g.fill(); } g.restore();
}
function ferry(s, t) {
  const x = mix(1080, 1290, 1 - Math.exp(-2.1 * s)), a = Math.atan2(yAt(x + 90) - yAt(x - 90), 180) * .6 + .02 * Math.sin(t * 2.4); g.save(); g.translate(x, yAt(x) + 24); g.rotate(a); g.scale(.93, .93);
  g.fillStyle = "#fff7e0"; g.beginPath(); g.roundRect(-150, -108, 250, 62, [10, 26, 0, 0]); g.fill(); g.beginPath(); g.roundRect(-104, -150, 158, 46, [8, 22, 0, 0]); g.fill(); g.fillStyle = "#e5352b"; g.beginPath(); g.moveTo(-190, -52); g.lineTo(196, -52); g.quadraticCurveTo(180, 4, 134, 10); g.lineTo(-160, 10); g.closePath(); g.fill(); g.fillStyle = "#fff7e0"; g.fillRect(-184, -40, 370, 6); g.fillStyle = "#17415c"; for (let i = 0; i < 8; i++) { g.beginPath(); g.roundRect(-136 + i * 29, -94, 19, 24, 5); g.fill(); } for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(-88 + i * 34, -140, 24, 22, 4); g.fill(); }
  g.fillStyle = "#1b1508"; g.beginPath(); g.roundRect(-76, -206, 46, 58, 4); g.fill(); g.fillStyle = "#f6c945"; g.fillRect(-76, -190, 46, 16); for (let i = 0; i < 6; i++) { const q = (s * .55 + i / 6) % 1; disc(-54 - q * 150, -216 - q * 84, 12 + q * 30, `rgba(255,250,240,${.75 * (1 - q)})`); }
  for (let i = 0; i < 7; i++) { disc(-128 + i * 33, -118 - (i % 3) * 3, 9, ["#f3c9a2", "#8a532e", "#c98a5a"][i % 3]); } g.restore();
  // Everybody off, and down the line in the direction of the van.
  for (let i = 0; i < 16; i++) { const q = s - .95 - i * .085; if (q > 0) { const px = along(1392, q * 560); if (px < 1940) person(px, i, 1, q); } }
}
function bigGull(s, t) {
  const turn = soft((s - 1.35) / .28), blink = Math.max(hump(s, 1.02, .05), hump(s, 2.6, .05)), x = 1292, y = 372;
  // The beak, with what it came for.
  g.save(); g.translate(1392, 392); g.rotate(.03 * Math.sin(t * 5)); const drop = 0;
  g.save(); g.translate(228, 84); g.rotate(-.42); g.scale(1.22, 1.22); g.fillStyle = "#d99a4e"; g.beginPath(); g.moveTo(-58, 0); g.lineTo(58, 0); g.lineTo(0, 190); g.closePath(); g.fill(); g.save(); g.clip(); g.strokeStyle = "#a9672a"; g.lineWidth = 5; for (let i = -6; i < 8; i++) { g.beginPath(); g.moveTo(-90 + i * 26, 0); g.lineTo(20 + i * 26, 200); g.moveTo(90 - i * 26, 0); g.lineTo(-20 - i * 26, 200); g.stroke(); } g.restore(); disc(0, -42, 68, "#f7a8bb"); disc(-34, -4, 24, "#f7a8bb"); disc(18, 0, 28, "#f7a8bb"); disc(-20, -62, 20, "rgba(255,255,255,.45)"); for (let i = 0; i < 9; i++) { g.save(); g.rotate(i * 2.4); g.fillStyle = ["#2f6fe0", "#f6c945", "#35a566"][i % 3]; g.beginPath(); g.roundRect(20 + (i % 3) * 8, -66 + (i % 4) * 4, 20, 7, 4); g.fill(); g.restore(); } g.restore();
  g.fillStyle = "#e88a12"; g.beginPath(); g.moveTo(-40, 58); g.quadraticCurveTo(110, 96, 262, 76); g.quadraticCurveTo(150, 128, -34, 112); g.fill(); g.fillStyle = "#f9b233"; g.beginPath(); g.moveTo(-52, -44); g.bezierCurveTo(90, -50, 230, -10, 306, 34); g.bezierCurveTo(326, 60, 312, 104, 292, 112); g.bezierCurveTo(286, 84, 250, 74, 200, 74); g.quadraticCurveTo(80, 86, -46, 64); g.closePath(); g.fill(); g.strokeStyle = "rgba(120,55,0,.5)"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(60, -4); g.lineTo(116, 10); g.stroke(); disc(232, 98, 11, "#d8311f"); g.restore();
  // The eye looks ahead, and then at us.
  g.save(); g.translate(x, y); disc(0, 0, 52, "#d8311f"); disc(0, 0, 44, "#fbe27a"); disc(mix(16, -2, turn), mix(0, 3, turn), 22, "#120d05"); disc(mix(24, 6, turn), -8, 7, "#fff"); g.beginPath(); g.arc(0, 0, 54, 0, TAU); g.clip(); g.fillStyle = "#e9ebee"; g.fillRect(-60, -60, 120, 120 * blink); g.fillRect(-60, -64, 120, 34); g.restore(); g.strokeStyle = "#6c7480"; g.lineWidth = 11; g.lineCap = "round"; g.beginPath(); g.moveTo(x - 58, y - 38); g.lineTo(x + 60, y - 22); g.stroke();
}
function caption(p) {
  if (!p.held) return; const [when, what] = HELD[p.name], late = p.name === "ferry" ? .25 : 0, a = spring((p.since - .28 - late) * 1.6, 8, 7), b = spring((p.since - .5 - late) * 1.6, 8, 7), dark = p.name === "ferry" ? INK : "#fff";
  g.save(); g.shadowColor = p.name === "ferry" ? "transparent" : "rgba(10,30,60,.35)"; g.shadowBlur = 26; g.globalAlpha = clamp(a * 2); text(when, 118, 214 + (1 - a) * 40, 78, 600, dark); g.globalAlpha = clamp(b * 2); text(what, 114, 340 + (1 - b) * 50, 122, 800, dark, "left", -.025); g.restore();
}

// ---------------------------------------------------------------- every frame

let ready = false, far_;
stage.draw(async (t) => {
  if (!ready) { await Promise.all([600, 700, 800].map((w) => document.fonts.load(`${w} 90px Say`))); far_ = distances(); ready = true; }
  const p = pictureAt(t); paint({ far_, scene: SCENES.indexOf(p.name), since: p.since, clock: t }); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H);
  if (p.name === "chart") chart(t); else { without = low = 0; guests(p, t); caption(p); }
});

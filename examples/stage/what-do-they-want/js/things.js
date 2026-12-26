// ---------------------------------------------------------------- the things, drawn one by one

// Every thing is a small solid, looked at from straight above and lit by one sun. A quad is laid over each,
// and the shader finds the solid inside it, so a die can roll and a marble can turn. First the sun's own view
// is drawn (what it can see is lit), then the ground, then the things from the lowest to the highest.
const COMMON = `#version 300 es
  precision highp float; precision highp int;
  #define TAU 6.2831853
  const vec3 SUN = normalize(vec3(-.52, -.62, .74));
  const vec3 SU = normalize(vec3(.74, 0., .52)), SV = cross(SUN, SU);
  float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p * 8.))) * uvec2(1597334673U, 3812015801U); uint n = (q.x ^ q.y) * 1597334673U; n ^= n >> 15; n *= 2246822519U; n ^= n >> 13; return float(n) / 4294967295.; }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; } return s; }
  vec3 hex(int c) { return pow(vec3(float((c >> 16) & 255), float((c >> 8) & 255), float(c & 255)) / 255., vec3(2.2)); }
  vec3 show(vec3 c, vec2 at, float clock) { c = c / (1. + .12 * max(max(c.r, c.g), c.b)) * 1.08; c = pow(max(c, 0.), vec3(1. / 2.2)); return c + (hash(at + floor(clock * 24.) * 17.3) - .5) * .035; }
`;
// What each kind looks like: how far a point is from it (1 is about its radius), and its colour there.
const KINDS = {
  dice: { map: `vec3 q = abs(p) - .44; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - .11;`,
    skin: `vec3 a = abs(p); vec2 f; float n; if (a.x > a.y && a.x > a.z) { f = p.yz; n = p.x > 0. ? 1. : 6.; } else if (a.y > a.z) { f = p.xz; n = p.y > 0. ? 2. : 5.; } else { f = p.xy; n = p.z > 0. ? 3. : 4.; }
      float d = 9.; const float e = .27; if (mod(n, 2.) > .5) d = min(d, length(f)); if (n > 1.5) d = min(d, min(length(f - e), length(f + e))); if (n > 3.5) d = min(d, min(length(f - vec2(e, -e)), length(f - vec2(-e, e)))); if (n > 5.5) d = min(d, min(length(f - vec2(e, 0)), length(f + vec2(e, 0))));
      bool red = seed > .74; albedo = red ? hex(0xd8261f) : hex(0xe4d8bb); float pip = smoothstep(.115, .095, d); albedo = mix(albedo, red ? hex(0xfff5e6) : hex(0x1b1a20), pip); gloss = mix(.55, .2, pip); dent = pip * smoothstep(.0, .1, d);` },
  acorns: { map: `float r = length(p.xy), body = (length(vec3(p.xy, (p.z + .12) * .76)) - .47) * .9; body = min(body, max(r * .9 + (p.z + .80) * .32 - .02, abs(p.z + .80) - .12) * .8);
      float cap = length(vec3(p.xy, (p.z - .22) * 1.15)) - .575; cap = max(cap, -(p.z - .20)); float an = atan(p.y, p.x), k = p.z * 13.; cap -= .022 * (sin(an * 11. + k) * sin(an * 11. - k)); float stem = max(length(p.xy - vec2(.05 * (p.z - .6), 0)) - .06, abs(p.z - .78) - .15); return min(body, min(cap * .8, stem));`,
    skin: `bool top = p.z > .17; float an = atan(p.y, p.x); if (top) { float k = p.z * 13., s = sin(an * 11. + k) * sin(an * 11. - k); albedo = mix(hex(0x5b3518), hex(0xb48349), .5 + .5 * s) * (.8 + .4 * seed); gloss = .05; if (p.z > .66) albedo = hex(0x6d4a26); } else { float g = noise(vec2(an * 9., p.z * 1.4 + seed * 40.)); albedo = mix(mix(hex(0xb5651d), hex(0x8a9a2e), step(.82, seed) * .7), hex(0x7a3c10), g * .6); albedo = mix(albedo, hex(0xe0b070), smoothstep(-.5, -.75, p.z) * .6); gloss = .75; }` },
  raspberries: { map: `float z = p.z * .88, e = length(vec3(p.xy, z)) - .74; if (e > .25) return e - .1; vec3 n = normalize(vec3(p.xy, z)); float la = acos(clamp(-n.z, -1., 1.)), row = floor(la / .36 + .5), ring = max(1., floor(TAU * sin(max(row * .36, .001)) / .40 + .5)), a = atan(n.y, n.x) / TAU + .5 + row * .37; vec2 c = vec2((fract(a * ring) - .5) / ring * TAU * sin(max(row * .36, .001)), la - row * .36); if (row < .5) c = vec2(la, 0);
      float bump = sqrt(max(0., 1. - dot(c, c) / .047)) * .17; float d = e - bump; float hole = length(p - vec3(0, 0, .84)) - .36; return max(d * .62, -hole);`,
    skin: `float deep = smoothstep(.72, .92, length(vec3(p.xy, p.z * .88))); albedo = mix(hex(0x7d0725), hex(0xe5214c), deep) * (.8 + .45 * seed); if (length(p - vec3(0, 0, .84)) < .40) albedo = hex(0xf6a6a8); gloss = .5; glow = vec3(.32, .012, .03) * deep;` },
  keys: { map: `vec2 q = p.xy; float ring = abs(length(q - vec2(-.62, 0)) - .235) - .085; if (seed > .5) ring = max(length((q - vec2(-.62, 0)) * vec2(1., .92)) - .32, -(length(q - vec2(-.74, 0)) - .10)); vec2 s = abs(q - vec2(.27, 0)) - vec2(.62, .062); float shaft = length(max(s, 0.)) + min(max(s.x, s.y), 0.) - .012;
      float n = floor(fract(seed * 7.) * 3.); vec2 a = abs(q - vec2(.76, .17)) - vec2(.075, .13), b = abs(q - vec2(.54, .15 - .02 * n)) - vec2(.055, .11 - .02 * n), c = abs(q - vec2(-.30, 0)) - vec2(.035, .12); float bits = min(min(max(a.x, a.y), max(b.x, b.y)), max(c.x, c.y)); float d = min(min(ring, shaft), bits), h = abs(p.z) - .055; vec2 w = vec2(d, h) + .025; return (min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .025) * .9;`,
    skin: `albedo = seed > .5 ? hex(0xf2b63a) : (seed > .25 ? hex(0xe0a65a) : hex(0xd9dce2)); albedo *= .82 + .3 * noise(p.xy * vec2(3., 40.)); gloss = 1.; metal = 1.; if (seed > .5 && length(p.xy - vec2(-.55, 0)) < .15 && length(p.xy - vec2(-.55, 0)) > .12) dent = .6;` },
  marbles: { map: `return length(p) - .97;`,
    skin: `vec3 c[6] = vec3[6](hex(0xe8322d), hex(0x1f63e0), hex(0x14a06a), hex(0xf5a80c), hex(0x8a34d8), hex(0x0fb3c9)); int i = int(seed * 5.99); vec3 one = c[i], two = c[(i + 2) % 6]; vec3 at_ = p, into = refract(ray, normal, .67); float seen = 0.; vec3 inside = vec3(0); for (int k = 0; k < 14; k++) { at_ += into * .115; if (length(at_) > .96) break; float an = atan(at_.y, at_.x) + at_.z * 2.3, r = length(at_.xy), w = cos(an * 3.) * r; float rib = smoothstep(.16, .05, abs(w)) * smoothstep(.72, .5, r) * smoothstep(.9, .7, abs(at_.z)); vec3 col = sin(an * 1.5) > 0. ? one : two; inside += (1. - seen) * rib * col * .75; seen += (1. - seen) * rib * .7; }
      vec3 clear = mix(hex(0xe9f4f1), one, .16); float edge = pow(1. - abs(dot(ray, normal)), 2.); albedo = vec3(0); vec3 leave = normalize(into); float focus = pow(max(dot(leave, -SUN), 0.), 5.); glow = inside * (1.25 + 1.3 * focus) + (1. - seen) * clear * (.46 + .7 * focus - .18 * edge) + one * focus * .28; gloss = 1.3; glass = 1.;` },
  oats: { map: `vec2 q = vec2(length(p.xy) - .62, p.z); float n = noise(p.xy * 5. + vec2(seed * 30., p.z * 5.)) * .5 + noise(p.xy * 13. + seed * 9.) * .3; return (length(q * vec2(1., 1.08)) - .30 - .055 * n) * .85;`,
    skin: `float n = fbm(p.xy * 9. + seed * 50.), s = smoothstep(.8, .9, noise(p.xy * 21. + seed * 90.)); albedo = mix(hex(0xe2a24a), hex(0xb96f22), n) * (.86 + .3 * seed); albedo = mix(albedo, hex(0x8a4c14), s * .6); gloss = .10;` },
  daisies: { map: `float r = length(p.xy), an = atan(p.y, p.x) + seed * 6.; float open = max(more, .02); float n = 17.; float a = (fract(an / TAU * n) - .5) / n * TAU * r, i = floor(an / TAU * n), reach = (.88 + .1 * sin(i * 2.4)) * open; float wide = .125 * smoothstep(.12, .45, r / open) * sqrt(max(0., 1. - pow(max(r / reach - .55, 0.) / .45, 2.))); float petal = max(abs(a) - wide, r - reach); float lift = .10 + .16 * r * r + .03 * sin(i * 3.7) - .5 * a * a / .03 * .06; vec2 w = vec2(petal, abs(p.z - lift) - .018); float d = (min(max(w.x, w.y), 0.) + length(max(w, 0.))) * .55; float eye = (length(vec3(p.xy, (p.z - .08) * 1.35)) - .27) * .8; return min(d, eye);`,
    skin: `float r = length(p.xy); if (r < .285 && p.z > .1) { vec2 c = p.xy * 26.; float b = noise(c); albedo = mix(hex(0xe08a00), hex(0xffd21a), b); gloss = .1; dent = .4 * b; } else { float an = atan(p.y, p.x) + seed * 6., s = sin(an * 17. * 5.); albedo = mix(hex(0xf0efe8), hex(0xcfd4e4), .5 + .5 * s * smoothstep(.2, .9, r)) ; albedo *= mix(.72, 1., smoothstep(.25, .55, r)); gloss = .06; glow = vec3(.10); }` },
  eyes: { map: `float d = length(vec3(p.xy, p.z * 1.9)) - .96; return max(d * .5, -p.z);`,
    skin: `float r = length(p.xy); vec2 gaze = vec2(cos(look.x), sin(look.x)) * .36 * look.y; float pupil = smoothstep(.52, .49, length(p.xy - gaze)); albedo = mix(hex(0xffffff) * mix(1., .8, smoothstep(.5, .95, r)), hex(0x0b0a0d), pupil); albedo = mix(albedo, hex(0xe9e4dc), smoothstep(.90, .93, r)); gloss = 1.; glow = vec3(night) * mix(vec3(.62, .66, .72) * smoothstep(1., .3, r), vec3(0), pupil); float lid = smoothstep(more - .05, more, abs(p.y) / (.97 * sqrt(max(1.02 - p.x * p.x, .02)))); if (night > 0. && lid > .5) cover = 0.;` },
};
const INSIDE = (kind) => `
  float map(vec3 p, float seed, float more) { ${KINDS[kind].map} }
  // Where a straight ray meets the thing: the way along it, or -1; \`near\` is how close it came.
  float meet(vec3 o, vec3 d, float seed, float more, out float near) { near = 9.; float s = 0.; for (int i = 0; i < STEPS; i++) { float h = map(o + d * s, seed, more); near = min(near, h); if (h < .0025) return s; s += h; if (s > 2.7) break; } return -1.; }
`;
const QUAD = `
  layout(location = 0) in vec2 corner; layout(location = 1) in vec4 place; layout(location = 2) in vec4 turn; layout(location = 3) in vec4 extra;
  uniform vec4 view; flat out vec4 vPlace; flat out mat3 vTurn; flat out vec4 vExtra; out vec2 vAt;
  mat3 matrix(vec4 q) { float x = q.x, y = q.y, z = q.z, w = q.w; return mat3(1. - 2. * (y * y + z * z), 2. * (x * y + w * z), 2. * (x * z - w * y), 2. * (x * y - w * z), 1. - 2. * (x * x + z * z), 2. * (y * z + w * x), 2. * (x * z + w * y), 2. * (y * z - w * x), 1. - 2. * (x * x + y * y)); }
`;
const FROM_SUN = [COMMON + QUAD + `
  void main() { vPlace = place; vTurn = matrix(turn); vExtra = extra; vAt = corner * 1.12; vec2 c = vec2(dot(place.xyz, SU), dot(place.xyz, SV)) + vAt * place.w; gl_Position = vec4((c - view.xy) / view.zw, 0, 1); }`,
  (kind) => COMMON + `#define STEPS 26\n` + INSIDE(kind) + `
  flat in vec4 vPlace; flat in mat3 vTurn; flat in vec4 vExtra; in vec2 vAt; out vec4 o;
  void main() { if (dot(vAt, vAt) > 1.25) discard; vec3 from = SU * vAt.x + SV * vAt.y + SUN * 1.3; float near, s = meet(transpose(vTurn) * from, transpose(vTurn) * -SUN, vExtra.x, vExtra.y, near); if (s < 0.) discard; float up = dot(vPlace.xyz, SUN) + (1.3 - s) * vPlace.w; o = vec4(up, 0, 0, 1); gl_FragDepth = clamp(.5 - up / 4000., 0., 1.); }`];
const SHADE = `
  uniform sampler2D lit; uniform vec4 view; uniform float clock, night;
  float sun(vec3 p, float blur) { vec2 c = (vec2(dot(p, SU), dot(p, SV)) - view.xy) / view.zw * .5 + .5; float up = dot(p, SUN), s = 0., turn_ = hash(p.xy * 3.1) * TAU; for (int i = 0; i < 20; i++) { float r = sqrt((float(i) + .5) / 20.), a = float(i) * 2.39996 + turn_; s += step(texture(lit, c + vec2(cos(a), sin(a)) * r * blur / view.zw * .5).r, up + 2.5); } return s / 20.; }
`;
const FROM_ABOVE = [COMMON + QUAD + `
  uniform vec4 lens; void main() { vPlace = place; vTurn = matrix(turn); vExtra = extra; vAt = corner * 1.06; vec2 c = (place.xy + vAt * place.w - lens.xy) * lens.z + vec2(960, 540); gl_Position = vec4(c.x / 960. - 1., 1. - c.y / 540., 0, 1); }`,
  (kind) => COMMON + `#define STEPS 34\n` + INSIDE(kind) + SHADE + `
  uniform vec3 floor_; uniform vec4 lens; flat in vec4 vPlace; flat in mat3 vTurn; flat in vec4 vExtra; in vec2 vAt; out vec4 o;
  vec3 room(vec3 d) { float up = d.z; vec3 c = mix(floor_ * .55, mix(vec3(.72, .80, .95), vec3(1.05, 1.02, .98), smoothstep(-.2, .9, -d.x * .6 - d.y * .7)), smoothstep(-.15, .35, up)); float win = smoothstep(.55, .60, d.x * -.52 + d.y * -.62 + d.z * .3) ; return c + win * .9; }
  void main() {
    if (dot(vAt, vAt) > 1.13) discard; mat3 back = transpose(vTurn); vec3 from = back * vec3(vAt, 1.3), ray = back * vec3(0, 0, -1); float seed = vExtra.x, more = vExtra.y, near, s = meet(from, ray, seed, more, near); vec2 look = vExtra.zw;
    float cover = 1.; float pixel = 1.3 / vPlace.w; if (s < 0.) { cover = 1. - smoothstep(0., pixel, near); if (cover <= .01) discard; s = 1.3; float h = 0.; for (int i = 0; i < 12; i++) { h = map(from + ray * s, seed, more); } float best = 9., at_ = 0.; for (int i = 0; i < 16; i++) { float k = .3 + float(i) * .12, d = map(from + ray * k, seed, more); if (d < best) { best = d; at_ = k; } } s = at_; }
    vec3 p = from + ray * s; const vec2 e = vec2(1, -1) * .004; vec3 normal = normalize(e.xyy * map(p + e.xyy, seed, more) + e.yyx * map(p + e.yyx, seed, more) + e.yxy * map(p + e.yxy, seed, more) + e.xxx * map(p + e.xxx, seed, more));
    vec3 albedo = vec3(.8), glow = vec3(0); float gloss = .3, dent = 0., metal = 0., glass = 0.;
    { ${KINDS[kind].skin} }
    if (cover <= .01) discard; vec3 n = vTurn * normal, w = vPlace.xyz + vTurn * p * vPlace.w; if (w.z < -.5) discard; float direct = max(dot(n, SUN), 0.); direct *= sun(w + n * 2.5, 3.5) * (1. - dent * .75);
    float sky = .5 + .5 * n.z, low = clamp(w.z / (vPlace.w * 1.1), 0., 1.), shut = mix(.45, 1., low); vec3 flat_ = albedo * (vec3(1.85, 1.72, 1.52) * direct + (vec3(.42, .50, .62) * sky + floor_ * .30 * (1. - sky)) * shut) * (1. - .85 * metal);
    vec3 half_ = normalize(SUN + vec3(0, 0, 1)), r = reflect(vec3(0, 0, -1), n); if (metal > 0.) r = normalize(r + vec3((w.xy - vec2(960, 480)) / 900., 0.)); float fres = .04 + .96 * pow(1. - max(n.z, 0.), 5.), spec = pow(max(dot(n, half_), 0.), mix(18., 260., gloss)) * gloss * (direct > 0. ? 1. : .0) * mix(1., 5., gloss);
    vec3 c = flat_ + glow * (metal > 0. ? 1. : mix(.55, 1., max(direct, glass))) + spec * vec3(1.2, 1.12, 1.) * .55 + room(r) * mix(fres * gloss * .8, 1., metal) * mix(vec3(1), albedo * 1.25, metal) * shut;
    c *= 1. - night; c += night * glow; o = vec4(show(c, gl_FragCoord.xy, clock), 1.) * cover;
  }`];
const BLOB = [COMMON + QUAD + `
  uniform vec4 lens; void main() { vPlace = place; vExtra = extra; vTurn = mat3(1.); vAt = corner; vec2 c = (place.xy + corner * place.w * 1.7 - lens.xy) * lens.z + vec2(960, 540); gl_Position = vec4(c.x / 960. - 1., 1. - c.y / 540., 0, 1); }`,
  () => COMMON + `flat in vec4 vPlace; in vec2 vAt; uniform float firm; out vec4 o; void main() { float d = length(vAt) * 1.7; o = vec4(vec3(1. - firm * exp(-d * d * 1.25) / (1. + max(vPlace.z - vPlace.w, 0.) * .04)), 1); }`];
const GROUNDS = {
  dice: `vec2 q = p * .35; float f = noise(q * 2.6) * .5 + noise(vec2(q.x * .9 + q.y * 2.6, q.y * .8 - q.x * 2.2)) * .5; c = hex(0x0f9a86) * (.80 + .36 * f); c *= .92 + .16 * fbm(p * .004);`,
  acorns: `float f = fbm(p * .012), g = noise(p * .55); c = mix(hex(0xf6b9a6), hex(0xf0a48f), f) * (.93 + .11 * g); vec2 e = vec2(2., 0); float h = fbm(p * .02), hx = fbm((p + e) * .02), hy = fbm((p + e.yx) * .02); c *= 1. + (h - hx + h - hy) * 2.2;`,
  raspberries: `float d = min(abs(fract(p.x / 180. + .5) - .5), abs(fract(p.y / 180. + .5) - .5)) * 180.; float grout = smoothstep(4.5, 2.5, d); vec2 id = floor(p / 180. + .5); float bevel = smoothstep(10., 4., d); c = hex(0xbfe6d4) * (.96 + .08 * hash(id + .5)); c = mix(c, hex(0x86bfa8), grout); shine = (1. - grout) * .10 * (.4 + 1.2 * smoothstep(.35, .75, fbm(p * .0032 + id * .13))) + bevel * (1. - grout) * .05;`,
  keys: `float f = noise(p * .8), l = noise(vec2(p.x * .015, p.y * .6)); c = hex(0x1c44d6) * (.88 + .12 * f + .1 * l);`,
  marbles: `float f = noise(p * .7), l = fbm(p * .006); c = mix(hex(0xf6f0e6), hex(0xe8dfd2), l) * (.96 + .06 * f);`,
  oats: `vec2 q = p * .006 + vec2(0, clock * .06); float a = fbm(q), b = fbm(q + vec2(.03, 0)), d = fbm(q + vec2(0, .03)); c = hex(0xf1ece0); c *= 1. + ((a - b) + (a - d)) * 1.5; float ring = texture(near, gl_FragCoord.xy / vec2(1920, 1080)).r; c *= mix(vec3(.80, .74, .70), vec3(1), smoothstep(.35, .95, ring)); shine = .03 * smoothstep(.5, .72, a);`,
  daisies: `c = vec3(0); float hi = 0.; vec3 deep = hex(0x1d5a1c); c = deep; for (int k = 0; k < 4; k++) { float an = .5 + float(k) * .83 + float(k * k) * .4; vec2 q = mat2(cos(an), sin(an), -sin(an), cos(an)) * p / vec2(12., 74.) + float(k) * 13.7; q.y += hash(vec2(floor(q.x), 3.)) * 5.; vec2 id = floor(q), f = fract(q) - .5; float w = .40 * (1. - pow(abs(f.y) * 2., 2.)); float bend = f.x - .22 * sin(f.y * 3. + hash(id) * 6.); float blade = smoothstep(w, w - .10, abs(bend)) ; vec3 col = mix(hex(0x2f8f2a), hex(0x8fd04a), hash(id + .5) * .55 + float(k) * .13) * (.80 + .5 * smoothstep(-.3, .3, -bend)); c = mix(c, col, blade); }`,
  eyes: `float f = noise(p * .6), g = noise(p * 1.7); c = hex(0xff5b35) * (.92 + .08 * f + .06 * g);`,
};
const GROUND = [COMMON + `layout(location = 0) in vec2 corner; uniform vec4 lens; out vec2 vAt; void main() { gl_Position = vec4(corner, 0, 1); vAt = (vec2(corner.x + 1., 1. - corner.y) * vec2(960, 540) - vec2(960, 540)) / lens.z + lens.xy; }`,
  (kind) => COMMON + SHADE + `uniform sampler2D near; in vec2 vAt; out vec4 o; void main() { vec2 p = vAt; vec3 c; float shine = 0.; { ${GROUNDS[kind]} }
    float s = ${kind === "oats" ? "mix(.72, 1., sun(vec3(p, 0.), 16.))" : "sun(vec3(p, 0.), 6.)"}, a = texture(near, gl_FragCoord.xy / vec2(1920, 1080)).r; vec3 light = vec3(1.42, 1.32, 1.17) * s + vec3(.32, .38, .48) * a; ${kind === "marbles" ? "light += FOCUS;" : ""} c = c * light * .80 + shine * s; vec2 v = gl_FragCoord.xy / vec2(960, 540) - 1.; c *= 1. - .10 * dot(v, v); c *= 1. - night; o = vec4(show(c, gl_FragCoord.xy, clock), 1); }`];
// Marbles gather the sun behind them: a coloured spot in the middle of each shadow.
const SPOT = [COMMON + QUAD + `uniform vec4 lens; void main() { vPlace = place; vExtra = extra; vTurn = mat3(1.); vAt = corner; vec2 far_ = place.xy - SUN.xy / SUN.z * place.z * 1.05; vec2 c = (far_ + corner * place.w * .95 - lens.xy) * lens.z + vec2(960, 540); gl_Position = vec4(c.x / 960. - 1., 1. - c.y / 540., 0, 1); }`,
  () => COMMON + `flat in vec4 vPlace; flat in vec4 vExtra; in vec2 vAt; out vec4 o; void main() { vec3 c[6] = vec3[6](hex(0xff6a5f), hex(0x6fa4ff), hex(0x63dba8), hex(0xffce5a), hex(0xc78bff), hex(0x6fe6f2)); vec2 a = normalize(SUN.xy), q = vec2(dot(vAt, a) * .72, dot(vAt, vec2(-a.y, a.x))); float d = length(q), f = exp(-d * d * 14.) * .85 + exp(-d * d * 3.8) * .33; f *= smoothstep(1., .7, length(vAt)); o = vec4(c[int(vExtra.x * 5.99)] * f, 0); }`];

const heap = document.getElementById("heap"), gl = heap.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true });
gl.getExtension("EXT_color_buffer_float");
const made = {};
function program(name, [v, f], kind) {
  const id = name + kind; if (made[id]) return made[id]; const p = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f(kind).replace("light += FOCUS;", "")]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`${id}: ${gl.getShaderInfoLog(s)}`); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${id}: ${gl.getProgramInfoLog(p)}`);
  const at = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const u = gl.getActiveUniform(p, i); at[u.name] = gl.getUniformLocation(p, u.name); } return made[id] = { p, at };
}
function sheet(w, h, inner, format, type, deep) {
  const tex = gl.createTexture(), box = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, null); const how = inner === gl.R32F ? gl.NEAREST : gl.LINEAR; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, how], [gl.TEXTURE_MAG_FILTER, how], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, box); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); if (deep) { const d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); } return { tex, box, w, h };
}
const sunSees = sheet(1800, 1100, gl.R32F, gl.RED, gl.FLOAT, true), nearby = sheet(480, 270, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE);
const corners = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const each = gl.createBuffer();
const FLOORS = { dice: [.0, .32, .24], acorns: [.92, .45, .34], raspberries: [.52, .79, .66], keys: [.01, .06, .66], marbles: [.9, .86, .78], oats: [.95, .92, .85], daisies: [.06, .27, .04], eyes: [1, .10, .035] };
// `things` is a list of { x, y, z, r, q: [x, y, z, w], seed, more, look: [angle, far] } in pixels, z upwards.
function drawHeap(kind, things, { clock, zoom = 1, night = 0, at = [960, 540], bare = false }) {
  things = things.slice().sort((a, b) => a.z - b.z); const data = new Float32Array(things.length * 12); things.forEach((o, i) => data.set([o.x, o.y, o.z, o.r, ...o.q, o.seed, o.more ?? 1, ...(o.look ?? [0, 0])], i * 12));
  gl.bindBuffer(gl.ARRAY_BUFFER, each); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); for (const i of [1, 2, 3]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); }
  const view = [785, 134, 870, 840], lens = [...at, zoom, 0];
  const use = (name, pair, k = kind) => { const { p, at: u } = program(name, pair, k); gl.useProgram(p); gl.uniform4fv(u.view ?? null, view); gl.uniform4fv(u.lens ?? null, lens); gl.uniform1f(u.clock ?? null, clock); gl.uniform1f(u.night ?? null, night); gl.uniform1f(u.firm ?? null, kind === "oats" ? .7 : kind === "marbles" ? .5 : .8); gl.uniform3fv(u.floor_ ?? null, FLOORS[kind]); gl.uniform1i(u.lit ?? null, 0); gl.uniform1i(u.near ?? null, 1); };
  gl.disable(gl.BLEND); const n = things.length;
  gl.bindFramebuffer(gl.FRAMEBUFFER, sunSees.box); gl.viewport(0, 0, sunSees.w, sunSees.h); gl.clearColor(-9999, 0, 0, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (!bare) { gl.enable(gl.DEPTH_TEST); use("sun", FROM_SUN); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } gl.disable(gl.DEPTH_TEST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, nearby.box); gl.viewport(0, 0, nearby.w, nearby.h); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO); use("near", BLOB, ""); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, 1920, 1080); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, nearby.tex); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sunSees.tex);
  if (night < 1) { use("ground", GROUND); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } else { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); } gl.enable(gl.BLEND);
  if (kind === "marbles") { gl.blendFunc(gl.DST_COLOR, gl.ONE); use("spot", SPOT, ""); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use("things", FROM_ABOVE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
}

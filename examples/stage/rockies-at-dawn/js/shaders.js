const LIGHT = `
uniform sampler2D plate, subject, george, letters;
uniform float time, frame, zoom, rise, wall, sun, day, far, two, still;
uniform vec4 him;      // where his footage lies: left, top, scale, and how much of it is lit by the hall
uniform vec3 his;      // George: left, top, scale
const vec2 SIZE = vec2(1920, 1080);
float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p)) + 65536) * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return float(q.x ^ (q.x >> 16u)) / 4294967295.; }
float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.; a *= .5; } return v; }
float crag(vec2 p) { float v = 0., a = .55; for (int i = 0; i < 5; i++) { v += a * (1. - abs(2. * noise(p) - 1.)); p = mat2(1.7, 1.1, -1.1, 1.7) * p + 3.; a *= .48; } return v; }
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
float grey(vec4 c) { return dot(lin(c.rgb / max(c.a, .001)), vec3(.3, .6, .1)); }

const vec2 SUN = vec2(-160, 120);     // out of the picture, up on the left
// The mask, hewn: the top of each letter breaks into peaks, the rest only a little.
float stone(vec2 p, float lod) {
  float up = smoothstep(620., 130., p.y);
  p.y -= (noise(vec2(p.x * .011, 3.)) * 74. + noise(vec2(p.x * .037, 9.)) * 34. - 34.) * up;
  p += (vec2(noise(p * .03), noise(p * .03 + 50.)) - .5) * 13.;
  return textureLod(letters, p / SIZE, lod).a;
}
float relief(vec2 p) { return crag(p * vec2(.0085, .0055)) + .34 * crag(p * .031) + .8 * (textureLod(letters, p / SIZE, 5.).a); }

vec3 heaven(vec2 p) {
  float h = clamp(p.y / 860., 0., 1.);
  vec3 night = mix(vec3(.006, .012, .04), vec3(.05, .055, .13), h), dawn = mix(vec3(.05, .1, .27), vec3(.85, .36, .2), pow(h, 1.5)), noon = mix(vec3(.11, .27, .6), vec3(.66, .66, .62), h);
  vec3 c = mix(night, dawn, sun); c = mix(c, noon, day * .75);
  vec2 cell = floor(p / 6.); float star = step(.9965, hash(cell)) * hash(cell + 9.);
  c += star * smoothstep(1.4, 0., length(fract(p / 6.) * 6. - 3.)) * (1. - sun) * smoothstep(700., 100., p.y) * .9;
  float cloud = smoothstep(.5, .86, fbm(vec2(p.x * .0016 + time * .008, p.y * .0062)));
  c = mix(c, mix(vec3(.03, .035, .08), vec3(1.05, .5, .34), sun), cloud * .55 * smoothstep(760., 200., p.y));
  c += vec3(1., .55, .25) * exp(-length((p - SUN) * vec2(.8, 1.)) / 620.) * sun * .9;
  return c;
}
// Ranges behind the word, each paler than the one before it.
vec3 ranges(vec3 c, vec2 p) {
  for (int i = 0; i < 3; i++) {
    float k = float(i), top = 660. - 200. * (crag(vec2(p.x * (.0021 + .0012 * k) + 31. * k, 4. * k)) - .55) + 62. * k;
    float in_ = smoothstep(top - 1.5, top + 1.5, p.y), lit = smoothstep(.45, .7, crag(p * vec2(.012, .008) + k * 9.));
    vec3 rock = mix(vec3(.045, .055, .12), vec3(.55, .27, .24), sun * (.35 + .65 * lit)); rock = mix(rock, vec3(.3, .36, .46), day * .5);
    c = mix(c, mix(heaven(vec2(p.x, 800.)), rock, .35 + .22 * k), in_);
  }
  return c;
}
void main() {
  vec2 eye = vec2(960, 560), px = eye + (at * SIZE - eye) / zoom;
  // ---- the mountains, and the word that is one of them
  vec2 q = eye + (px - eye) * far + vec2(210., 90.) * (far - 1.);
  vec3 seen = ranges(heaven(q), q);
  vec2 p = q - vec2(0, rise);
  float body = stone(p, .7), side = 0., reach = 0.;
  for (int i = 1; i <= 12; i++) { float k = float(i) / 12., a = stone(p - vec2(-46., 15.) * k, 1.); if (a > side) { side = a; reach = k; } }
  float shade = .55 * stone(p - vec2(-120., 40.), 5.5);
  seen *= 1. - .55 * shade;
  float r = relief(p); vec2 slope = vec2(relief(p + vec2(3, 0)) - r, relief(p + vec2(0, 3)) - r) * 5.4;
  vec3 n = normalize(vec3(-slope, .62));
  float above = stone(p - vec2(0, 62), 2.6), ledge = stone(p - vec2(0, 15), 1.4);
  float snow = smoothstep(.62, .2, above + .75 * (crag(p * .013) - .52)) + .85 * smoothstep(.52, .74, crag(p * vec2(.011, .017) + 5.) + .55 * n.y * -1. - .1);
  snow = clamp(snow, 0., 1.);
  // The sun comes down the face from the peaks, and never as a straight line.
  float line = mix(20., 1060., sun) + 150. * (fbm(p * vec2(.006, .004)) - .5);
  float lit = smoothstep(line + 60., line - 60., p.y) * smoothstep(0., .08, sun);
  float key = clamp(dot(n, normalize(vec3(-.72, -.42, .56))), 0., 1.);
  vec3 stone_ = mix(vec3(.17, .15, .17), vec3(.36, .27, .22), noise(p * vec2(.01, .05))) * (.75 + .5 * noise(p * .09)), white = vec3(.86, .9, .97);
  vec3 stuff = mix(stone_, white, snow);
  vec3 dark = mix(vec3(.1, .14, .32), vec3(.24, .33, .56), day), warm = mix(vec3(2.3, 1.02, .5), vec3(1.9, 1.62, 1.3), day);
  vec3 face = stuff * (dark * (.65 + .8 * clamp(n.z, 0., 1.)) + warm * key * lit);
  vec3 flank = mix(stone_ * .55, white * .5, .3 * snow) * (dark * 1.1 + warm * .05 * lit) * (1.15 - .5 * reach);
  seen = mix(seen, flank, side); seen = mix(seen, face, body);
  // Five fingers of light, feeling their way over the rock.
  vec2 d = px - SUN; float turn = atan(d.y, d.x), fan = 0.;
  for (int i = 0; i < 5; i++) { float k = float(i), a = .1 + .165 * k + .035 * sin(time * .9 + k * 1.7), on = smoothstep(0., .5, sun * 2.6 - k * .22); fan += on * smoothstep(.052, .0, abs(turn - a)) * (.75 + .25 * noise(vec2(length(d) * .004 - time * .4, k * 7.))); }
  seen += vec3(1., .56, .26) * fan * exp(-length(d) / 1500.) * .42 * (1. - .8 * day) * smoothstep(0., .1, sun);
  // Mist at the foot, in front of the word.
  float fog = smoothstep(640., 1010., q.y + 230. * (fbm(vec2(q.x * .0024 - time * .05, q.y * .006 + time * .02)) - .5));
  vec3 air = mix(vec3(.07, .085, .17), vec3(.95, .55, .4), sun * .85); air = mix(air, vec3(.78, .8, .84), day * .7);
  seen = mix(seen, air * (.55 + .6 * fbm(q * .004 + time * .03)), fog * .93);

  // ---- the hall he really stood in, until the mountains take its place
  vec2 h = (px - him.xy) / him.z;
  vec3 hall = vec3(grey(vec4(textureLod(plate, h / SIZE, .0).rgb, 1.)));
  float inside = step(0., h.x) * step(h.x, 1920.) * step(0., h.y) * step(h.y, 1080.);
  seen = mix(seen, hall * inside, wall);

  // ---- the two of them, in the light of the morning
  vec3 cool = vec3(.62, .74, 1.12), gold = vec3(1.34, .98, .68), plain = vec3(1.08, 1., .9);
  vec3 tint = mix(vec3(1), mix(mix(cool, gold, sun), plain, day * .7), 1. - wall);
  if (two > .001) {
    vec2 g = (px - his.xy) / his.z; float ok = step(0., g.x) * step(g.x, 1920.) * step(0., g.y) * step(g.y, 1078.);
    vec4 c = texture(george, g / SIZE) * ok; float rim = 1. - textureLod(george, g / SIZE, 4.).a;
    seen *= 1. - .3 * textureLod(george, (g - vec2(18, 6)) / SIZE, 5.).a * ok;
    seen = mix(seen, grey(c) * .92 * tint + vec3(1., .62, .34) * rim * sun * .5, c.a);
  }
  vec4 man = texture(subject, h / SIZE) * inside;
  float rim = (1. - textureLod(subject, h / SIZE, 4.).a) * smoothstep(40., -60., (h.x - 1130.) * .3);
  float seen_ = grey(vec4(texture(plate, h / SIZE).rgb, 1.));
  vec3 lit_ = seen_ * mix(1., mix(.8, 1.1, sun), 1. - wall) * tint + vec3(1., .6, .32) * rim * sun * (1. - wall) * .55;
  seen = mix(seen, lit_, man.a);

  // ---- one print of it all
  vec3 c = pow(clamp(seen / (1. + .22 * seen), 0., 1.), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .3);
  vec2 v = at - .5; c *= 1. - .42 * dot(v, v);
  float g = hash(at * SIZE * .7 + frame * 91.) + hash(at * SIZE * .7 + 1. + frame * 57.) - 1.;
  c += g * .034;
  colour = vec4(c, 1);
}
`;

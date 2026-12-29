const THEATRE = `
uniform sampler2D plate, subject, suit, sign, front;
uniform float leave, frame, zoom, open, show, lit;
uniform vec2 eye, spot;
const vec2 SIZE = vec2(1920, 1080);
float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p)) + 65536) * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return float(q.x ^ (q.x >> 16u)) / 4294967295.; }
float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
float fold(float x, float y) { return noise(vec2(x / 74., y / 1500.)) * .6 + noise(vec2(x / 31. + 9., y / 900.)) * .4 + .05 * sin(x / 9.); }
void main() {
  vec2 px = at * SIZE, p = eye + (px - vec2(960, 540)) / zoom, b = vec2(960, 540) + (p - vec2(960, 540)) * .8 + (px - vec2(960, 540)) * .2;
  // Behind the curtain: the name, in lamps.
  vec4 s = texture(sign, at); vec3 seen = vec3(.004, .005, .018) + vec3(.05, .02, .012) * lit * exp(-length((at - vec2(.5, .22)) * vec2(1.5, 2.2)) * 2.2); seen += lin(s.rgb);
  // The curtain, in two halves that are pulled apart and bunch up as they go.
  float side = b.x < 960. ? -1. : 1., d = abs(b.x - 960.), gap = open * 1080. * (1. - .10 * at.y * (1. - open)), wide = 1150. - gap;
  if (d > gap) {
    float u = (d - gap) / max(wide, 60.) * 1150., e = 3.; float f0 = fold(side * u + 3000., b.y), f1 = fold(side * (u + e) + 3000., b.y);
    float slope = clamp((f1 - f0) * 46. * side, -1., 1.), deep = smoothstep(.2, .75, f0);
    vec3 red = mix(vec3(.05, .002, .008), vec3(.52, .018, .035), deep) * (.72 + .5 * slope) + vec3(.5, .10, .08) * pow(max(0., slope), 3.) * .3;
    float hem = smoothstep(26., 0., d - gap) * step(.001, open); red *= 1. - .5 * hem;
    float l = 1. - smoothstep(.55, 1.1, length((b - spot) / vec2(560, 620))); red *= mix(.30, 1.55, l); seen = red;
  }
  vec2 stay = p; if (leave > 0. && p.x < 1105.) { p.x += leave; if (p.x > 1100.) p.x = -9.; }
  float inside = step(0., p.x) * step(p.x, 1919.) * step(p.y, 1079.) * step(0., p.y);
  float shade = textureLod(subject, (p - vec2(-34, 26)) / SIZE, 5.4).a * inside * step(gap, d); seen *= 1. - .55 * shade;
  // Two men in black and white. What the first one says runs over his suit.
  float a = smoothstep(.45, .95, texture(subject, p / SIZE).a) * inside, rim = 1. - textureLod(subject, p / SIZE, 4.3).a;
  float v = dot(texture(plate, p / SIZE).rgb, vec3(.33)), soft = dot(textureLod(plate, p / SIZE, 3.).rgb, vec3(.33));
  v = v < .6 ? v : .6 + .27 * (1. - exp(-(v - .6) / .27)); vec3 man = lin(vec3(v)) * vec3(1.10, 1., .88) * 1.28 + vec3(.012, .009, .010);
  vec2 cloth = vec2(noise(p / 60.) - .5, noise(p / 74. + 30.) - .5) * 16. + (soft - .1) * 40.;
  vec4 w = texture(suit, (p + cloth) / SIZE); float dark = 1. - smoothstep(p.x > 1105. ? .42 : .20, p.x > 1105. ? .60 : .40, soft);
  man = mix(man, lin(w.rgb / max(w.a, .001)) * (.78 + 1.1 * soft + .22 * noise(p / 40.)), w.a * dark);
  man += mix(vec3(.8, .22, .16), vec3(1., .72, .35), lit) * rim * (.10 + .5 * lit);
  float own = 1. - smoothstep(.55, 1.15, length((stay - spot) / vec2(620, 800))); man *= mix(.42, 1.08, own);
  seen = mix(seen, man, a);
  vec4 over = texture(front, at); seen = seen * (1. - over.a) + lin(over.rgb / max(over.a, .001)) * over.a;
  vec3 c = pow(clamp(seen, 0., 1.), vec3(1. / 2.2)); vec2 q = at - .5; c *= 1. - .5 * dot(q, q);
  c += (hash(px * .7 + frame * 91.) + hash(px * .7 + frame * 57.) - 1.) * .035;
  colour = vec4(c, 1);
}
`;

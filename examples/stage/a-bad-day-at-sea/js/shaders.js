const POSTER = `
uniform sampler2D plate, subject, back, mid, front;
uniform float seed, size, roll, green, here, fists;
uniform vec2 off;
const vec2 SIZE = vec2(1920, 1080);
float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p)) + 65536) * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return float(q.x ^ (q.x >> 16u)) / 4294967295.; }
float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
void main() {
  vec2 px = at * SIZE, rough = 2.4 * (vec2(noise(px / 5.), noise(px / 5. + 70.)) - .5);
  vec3 seen = texture(back, (px + rough) / SIZE).rgb;
  vec2 foot = vec2(960, 1180), h = px + rough - foot - off; h = mat2(cos(roll), -sin(roll), sin(roll), cos(roll)) * h / size + foot;
  float inside = step(0., h.x) * step(h.x, 1919.) * step(0., h.y) * here;
  float a = texture(subject, min(h, vec2(1919, 1078)) / SIZE).a * inside;
  // The man in four inks.
  float v = dot(textureLod(plate, min(h, vec2(1919, 1078)) / SIZE, 1.3).rgb, vec3(.33)), g = (noise(px / 1.7 + seed) - .5) * .10; v = clamp((v - .05) / .58 + g, 0., .999); v = floor(v * 5.) / 4.;
  vec3 cream = vec3(.965, .91, .80), ink = vec3(.075, .135, .21);
  float face = green * (1. - smoothstep(480., 560., h.y)); vec3 light = mix(cream, vec3(.66, .80, .36), face), low = mix(ink, vec3(.09, .22, .13), face);
  vec3 man = mix(low, light, v);
  seen = mix(seen, man, a);
  vec4 w = texture(mid, (px + rough) / SIZE); seen = seen * (1. - w.a) + w.rgb;
  float fist = fists * a * step(780., h.y) * (step(h.x, 430.) + step(1490., h.x)); seen = mix(seen, man, fist);
  vec4 f = texture(front, (px + rough) / SIZE); seen = seen * (1. - f.a) + f.rgb;
  // Printed on rough paper: the ink misses some of it.
  float grain = noise(px / 1.6) * .6 + noise(px / 7.) * .4, miss = smoothstep(.80, .90, grain); seen = mix(seen, seen * .86 + vec3(.13, .12, .10), miss * .55); seen *= .95 + .09 * noise(px / 2.3 + seed * 7.);
  vec2 e = at - .5; seen *= 1. - .22 * dot(e, e); colour = vec4(clamp(seen, 0., 1.), 1);
}
`;

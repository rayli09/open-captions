const LIGHT = `
uniform sampler2D plate, subject, back, front;
uniform float frame, zoom, hush;
uniform vec2 eye, off, jolt;
const vec2 SIZE = vec2(1920, 1080);
float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p)) + 65536) * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return float(q.x ^ (q.x >> 16u)) / 4294967295.; }
float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
void main() {
  vec2 px = eye + (at * SIZE - eye) / zoom + jolt, far = eye + (at * SIZE - eye) / (1. + (zoom - 1.) * .6) + jolt * .6;
  vec3 seen = lin(texture(back, far / SIZE).rgb);
  vec2 lamp = (px - vec2(1050, 330)) / vec2(1250, 900);
  seen *= mix(vec3(1.18, 1.05, .86) * (1.12 - .75 * dot(lamp, lamp)), vec3(1), hush);
  vec2 h = px - off; float inside = step(0., h.x) * step(h.x, 1919.) * step(h.y, 1080.) * (1. - hush);
  float thrown = textureLod(subject, (h - vec2(46, 22)) / SIZE, 5.2).a * inside;
  seen *= 1. - .5 * thrown;
  float a = texture(subject, h / SIZE).a * inside, rim = 1. - textureLod(subject, h / SIZE, 4.).a;
  float v = dot(lin(texture(plate, h / SIZE).rgb), vec3(.33));
  seen = mix(seen, v * vec3(1.16, 1., .84) * 1.15 + vec3(1., .85, .6) * rim * .16, a);
  vec4 over = texture(front, at); seen = seen * (1. - over.a) + lin(over.rgb / max(over.a, .001)) * over.a;
  vec3 c = pow(clamp(seen, 0., 1.), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .25);
  vec2 e = at - .5; c *= 1. - .5 * dot(e, e);
  c += (hash(at * SIZE * .7 + frame * 91.) + hash(at * SIZE * .7 + frame * 57.) - 1.) * .03;
  colour = vec4(c, 1);
}
`;

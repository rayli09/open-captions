const PRESS = `
uniform sampler2D plate, subject, back, front;
uniform float beat, size, seed;
uniform vec2 off;
const vec2 SIZE = vec2(1920, 1080);
float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p)) + 65536) * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return float(q.x ^ (q.x >> 16u)) / 4294967295.; }
float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float man(vec2 h, float lod) { return h.x < 0. || h.x > 1919. || h.y < 0. ? 0. : textureLod(subject, h / SIZE, lod).a; }
void main() {
  vec2 px = at * SIZE, h = (px - vec2(960, 1080)) / size + vec2(960, 1080) - off;
  vec2 cut = h + 7. * (vec2(noise(h / 26. + seed), noise(h / 26. + 40. + seed)) - .5);
  vec4 ground = texture(back, at); vec3 seen = ground.rgb;
  seen *= 1. - .42 * smoothstep(.1, .9, man(h - vec2(20, 24), 4.6));
  float edge = smoothstep(.10, .16, man(cut, 4.));
  float a = smoothstep(.4, .6, man(h, 0.));
  // The man is printed: dots on a turned grid, big where he is dark.
  float cell = 8.6; mat2 turn = mat2(.707, .707, -.707, .707); vec2 g = turn * h / cell, c = (floor(g) + .5), mid = transpose(turn) * c * cell;
  float v = pow(dot(textureLod(plate, mid / SIZE, 1.6).rgb, vec3(.33)), 1.0); v = smoothstep(.07, .80, v);
  float fine = dot(texture(plate, h / SIZE).rgb, vec3(.33)); float dot_ = length(g - c);
  float ink = smoothstep(-.10, .10, sqrt(1. - v) * .80 - dot_); ink = mix(ink, 1. - smoothstep(.12, .5, fine), .42);
  vec3 paper = vec3(.965, .935, .86); vec3 print = mix(paper, vec3(.075, .075, .115), ink);
  seen = mix(seen, mix(paper, print, a), edge);
  vec4 over = texture(front, at); seen = seen * (1. - over.a) + over.rgb;
  float grain = noise(px / 2.1 + seed * 9.) * .5 + noise(px / 9. + seed * 5.) * .3 + noise(vec2(px.x / 60., px.y / 1.8)) * .2;
  seen *= .93 + .13 * grain; vec2 e = at - .5; seen *= 1. - .32 * dot(e, e);
  colour = vec4(clamp(seen, 0., 1.), 1);
}
`;

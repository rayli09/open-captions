const TALL = innerHeight > innerWidth, X = TALL ? 1080 : 1920, Y = TALL ? 1920 : 1080;   // both shapes see the same middle; the tall one sees more above and below
// The switch: a plate, two screws and a lever, lit by up to four soft boxes. Everything the light does on its edges is worked out here, in the picture itself.
const HEAD = `#version 300 es
precision highp float; precision highp int; out vec4 o; uniform vec2 R; uniform float seed, flip, spp; uniform vec3 eye, at; uniform vec4 lens; // fov, roll, focus, aperture
uint mixed(uvec2 q){ q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
float h1(vec2 p){ return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float rbox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float smax(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return max(a, b) + h * h * k * .25; }
float smin(float a, float b, float k){ return -smax(-a, -b, k); }
vec2 thing(vec3 p){ vec2 d = vec2(9., 0.);
  float inplane = length(max(abs(p.xy) - vec2(.35, .575) + .05, 0.)) - .05;                   // the plate: a pillow with a round rim
  float dome = .034 - .010 * smoothstep(.0, .62, length(p.xy * vec2(1.35, .95)));
  float pl = smax(inplane, p.z - dome, .036);
  pl = smax(pl, -rbox(p - vec3(0, 0, .03), vec3(.058, .125, .03), .012), .012);                // the slot
  for (float s = -1.; s < 2.; s += 2.) {                                                      // two screws in two dips
    vec3 q = p - vec3(0, .335 * s, .026); pl = smax(pl, -(length(q - vec3(0, 0, .035)) - .044), .008);
    float sc = max(length(q - vec3(0, 0, -.028)) - .042, length(q.xy) - .031); q.xy = rot(.5 + s * .35) * q.xy; sc = max(sc, -rbox(q - vec3(0, 0, .014), vec3(.05, .0045, .008), .001));
    if (sc < d.x) d = vec2(sc, 2.);
  }
  if (pl < d.x) d = vec2(pl, 1.);
  vec3 q = p - vec3(0, 0, .012); q.yz = rot(flip) * q.yz; float w = mix(.036, .047, clamp(q.z / .2, 0., 1.));      // the lever
  float lv = smin(rbox(q - vec3(0, 0, .1), vec3(w, .034 + q.z * .07, .1), .02), length(q * vec3(1.25, .8, 1.)) - .058, .02);
  if (lv < d.x) d = vec2(lv * .9, 3.);
  return d; }
`;
const SWITCH = HEAD + `
uniform vec3 Lp[4], Lu[4], Lv[4], Lc[4]; uniform vec3 plate, wall, sky; uniform float paper, amb, gloss, tagged, coat; uniform sampler2D tag;
vec2 map(vec3 p){ vec2 d = thing(p), back = vec2(p.z - .004 * smoothstep(.13, .12, max(abs(p.x) * 2., abs(p.y))) * 0., 0.); if (max(abs(p.x) * 2.1, abs(p.y)) < .13) back.y = 4.; return d.x < back.x ? d : back; }
vec3 nor(vec3 p){ vec2 e = vec2(.0006, 0); return normalize(vec3(map(p + e.xyy).x - map(p - e.xyy).x, map(p + e.yxy).x - map(p - e.yxy).x, map(p + e.yyx).x - map(p - e.yyx).x)); }
float shade(vec3 p, vec3 l, float far, float k){ float t = .012, s = 1.; for (int i = 0; i < 28; i++) { float h = map(p + l * t).x; s = min(s, .5 + .5 * h * k / t); if (s < .0 || t > far || t > 1.6) break; t += clamp(h, .008, .12); } s = max(s, 0.); return s * s * (3. - 2. * s); }
vec3 paperOf(vec2 p){ if (paper < .5) return wall; vec2 q = p * 4.; float st = smoothstep(.46, .5, abs(fract(q.x) - .5)); vec2 c = vec2(fract(q.x) - .5, fract(q.y * .8 + .5 * floor(mod(q.x, 2.))) - .5);
  float lf = min(length(vec2(abs(c.x) - .085, c.y * .75 - c.x * c.x * 2.)) - .085, abs(c.x) + abs(c.y + .16) * .16 - .032); return wall * (1. - .10 * st) * mix(.80, 1., smoothstep(-.008, .008, lf)); }
vec3 boxes(vec3 p, vec3 r, float a){ vec3 c = vec3(0); // what a shiny surface sees of the soft boxes
  for (int i = 0; i < 4; i++) { vec3 n = cross(Lu[i], Lv[i]); float A = length(n); if (A < 1e-6) continue; n /= A; float d = dot(r, n); if (abs(d) < 1e-4) continue; float t = dot(Lp[i] - p, n) / d; if (t <= 0.) continue;
    vec3 q = p + r * t - Lp[i]; float u = abs(dot(q, Lu[i]) / dot(Lu[i], Lu[i])), v = abs(dot(q, Lv[i]) / dot(Lv[i], Lv[i])); float e = a * t; float eu = e / length(Lu[i]), ev = e / length(Lv[i]);
    c += Lc[i] * smoothstep(1. + eu, 1. - eu, u) * smoothstep(1. + ev, 1. - ev, v) / (1. + 2. * eu) / (1. + 2. * ev); }
  return c; }
void main(){ vec3 sum = vec3(0); float fl = 1. / tan(lens.x * .5); vec3 f = normalize(at - eye), r = normalize(cross(f, vec3(0, 1, 0))), u = cross(r, f); mat2 ro = rot(lens.y); int N = int(spp);
  for (int s = 0; s < N; s++) { float a = h1(gl_FragCoord.xy + floor(seed) * 173. + float(s) * 771.), b = h1(gl_FragCoord.yx + floor(seed) * 911. + float(s) * 317. + 40.);
    vec2 j = fract(vec2(.5 + float(s) * .7549, .5 + float(s) * .5698) + vec2(a, b) * .4) - .5, uv = (gl_FragCoord.xy + j - .5 * R) / min(R.x, R.y) * 2.; uv = ro * uv; vec3 d = normalize(f * fl + r * uv.x + u * uv.y);
    float th = 6.2832 * (float(s) + a) / float(N), rr = sqrt((float(s) + b) / float(N)) * lens.w; vec3 P = eye + d * lens.z / dot(d, f), O = eye + (r * cos(th) + u * sin(th)) * rr; d = normalize(P - O);
    float t = 0.; vec2 m = vec2(1, 0); float bound = O.z > .3 ? (.3 - O.z) / d.z : 0.; t = max(bound, 0.); bool hit = false; if (d.z < 0. || O.z < .3) for (int i = 0; i < 90; i++) { m = map(O + d * t); if (m.x < .0004) { hit = true; break; } t += m.x * .9; if (t > 9.) break; }
    if (!hit) { sum += sky; continue; }
    vec3 p = O + d * t, n = m.y < .5 ? vec3(0, 0, 1) : nor(p), v = -d; if (m.y > 3.5) { sum += vec3(amb * .02); continue; } vec3 alb = m.y < .5 ? paperOf(p.xy) : m.y < 1.5 ? plate : m.y < 2.5 ? vec3(.5) : plate; if (tagged > .5 && m.y > .5 && m.y < 1.5 && p.z > .02) { vec2 g = (rot(.035) * (p.xy - vec2(.004, -.222))) / vec2(.26, .078) + .5; if (all(lessThan(abs(g - .5), vec2(.5)))) { alb = pow(textureLod(tag, vec2(g.x, 1. - g.y), 0.).rgb, vec3(2.2)); } } float ro2 = m.y < .5 ? .6 : m.y < 2.5 && m.y > 1.5 ? .12 : gloss;
    if (m.y < .5) n = normalize(n + .012 * (vec3(h1(floor(p.xy * 900.)), h1(floor(p.yx * 900.) + 7.), .5) - .5));
    if (m.y > 1.5 && m.y < 2.5) n = normalize(n + .004 * vec3(0, sin(length(p.xy - vec2(0, sign(p.y) * .335)) * 1500.), 0));
    float ao = 1.; for (float k = 1.; k < 5.; k++) ao -= (k * .014 - map(p + n * k * .014).x) * (3.2 / k); ao = clamp(ao, 0., 1.);
    vec3 c = alb * amb * ao; for (int i = 0; i < 4; i++) { if (dot(Lc[i], Lc[i]) < 1e-8) continue; vec3 q = Lp[i] + Lu[i] * (a * 1.6 - .8) + Lv[i] * (b * 1.6 - .8) - p; float dist = length(q); q /= dist; vec3 ln = cross(Lu[i], Lv[i]); float area = length(ln) * 4.; float nl = max(dot(n, q), 0.), cs = abs(dot(q, ln / (area * .25)));
      if (nl * cs < 1e-4) continue; c += (m.y > 1.5 && m.y < 2.5 ? .15 : 1.) * alb / 3.1416 * Lc[i] * area * nl * cs / (dist * dist + area * .1) * shade(p + n * .002, q, dist, 14.) ; }
    vec3 rf = reflect(d, n); float fr = m.y > 1.5 && m.y < 2.5 ? .75 : (m.y < .5 ? .015 : coat) + .96 * pow(1. - max(dot(n, v), 0.), 5.) * (m.y < .5 ? .12 : .9); c += boxes(p, rf, ro2) * fr * mix(.25, 1., ao) * (m.y < .5 ? 1. : smoothstep(-.02, .06, map(p + n * .003 + rf * .05).x + .005));
    sum += c; }
  sum /= float(N); o = vec4(sum, 1); }`;

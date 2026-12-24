const NOISE = `
    float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
    float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float n1(float x) { float i = floor(x), f = x - i; f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
    float n2(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
    float f2(vec2 p) { return n2(p) * .5 + n2(p * 2.03 + 7.) * .25 + n2(p * 4.1 + 3.) * .125 + n2(p * 8.3) * .0625; }`;

// What every solid thing goes through: its own bending, then its place, then the lens.
const BEND = `
    layout(location=0) in vec3 a_p; layout(location=1) in vec3 a_n; layout(location=2) in vec4 a_x;
    uniform int kind; uniform vec3 at; uniform mat3 turn; uniform vec2 ends; uniform float now, flip;
    uniform vec3 root[4], way[4], veer[4]; uniform float long_[4], keep[4]; uniform vec4 neck;      // neck: turn, lift, stretch, tail
    vec3 spin(vec3 p, vec3 a) { float l = length(a); if (l < 1e-5) return p; a /= l; return p * cos(l) + cross(a, p) * sin(l) + a * dot(a, p) * (1. - cos(l)); }
    vec3 bend(vec3 p) {
      int w = int(floor(a_x.y + .01)) - 1; float hold = clamp(fract(a_x.y + .01) / .4 - .025, 0., 1.);
      if (w >= 0) {                                                                       // a feeler: draws in along itself, its tip keeps its shape, and it leans more the further out
        float s = dot(p - root[w], way[w]), L = long_[w], e = .22 * L, m = L - e; vec3 r = p - root[w] - way[w] * s;
        float cut = L * (1. - keep[w]), u = clamp(s / m, 0., 1.), s1 = s - cut * u; r *= 1. + .22 * (1. - keep[w]) * smoothstep(0., .3, u);
        const int N = 6; vec3 c = root[w], q = way[w]; float d = max(s1, 0.) / float(N);
        for (int i = 0; i < N; i++) { q = spin(way[w], veer[w] * (float(i) + .5) / float(N) * clamp(s1 / (L * .5), 0., 1.)); c += q * d; }
        p = mix(p, c + spin(r, veer[w] * clamp(s1 / (L * .5), 0., 1.)) + way[w] * min(s1, 0.), hold);
      }
      p.x += neck.z * smoothstep(.4, 2.6, p.x) + neck.w * (1. - smoothstep(-3.2, -.8, p.x));
      float from = .75, run = 1.75, s = p.x - from;                                       // the neck: part of a circle, sideways and up
      if (s > 0.) {
        float up = smoothstep(.05, .7, p.y), a = neck.x * mix(.55, 1., up), k = a / run, c = min(s, run), b = k * c; vec2 o = abs(k) < 1e-4 ? vec2(c, 0) : vec2(sin(b), 1. - cos(b)) / k;
        o += vec2(cos(b), sin(b)) * max(s - run, 0.); p.x = from + o.x + p.z * sin(b) ; p.z = -o.y + p.z * cos(b);
        p.y += neck.y * up * smoothstep(0., 1.9, s) ;
      }
      return p;
    }
    vec3 put(out vec3 n) {
      vec3 p = a_p; n = a_n;
      if (kind == 1) { vec3 t = normalize(abs(n.y) < .9 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(1, 0, 0))), b = cross(n, t); vec3 q = bend(p); n = normalize(cross(bend(p + t * .004) - q, bend(p + b * .004) - q)); p = q;
        p.y += .012 * sin(a_p.x * 9. - now * 3.) * smoothstep(.45, .8, abs(a_p.z)) * smoothstep(.25, .05, a_p.y) * step(.01, a_p.y); }
      if (kind == 4) { p.x += mix(ends.x, ends.y, a_x.x); return p; }
      p = turn * p + at; n = normalize(turn * n); return p;
    }`;

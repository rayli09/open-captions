// --- What the pictures are made of ----------------------------------------------------
const TOOLS = `
    uniform float which; uniform vec2 corner; uniform sampler2D mark;
    const float PI = 3.14159265;
    uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
    float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
    vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 171.)); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6. - 15.) + 10.);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), u.x), u.y);
    }
    float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 6; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return v; }
    vec2 bend(vec2 p, float much) { return p + much * (vec2(fbm(p * .9 + 4.), fbm(p * .9 + 31.)) - .5); }
    // How far to the nearest of scattered points, how far to the edge between two, and which one.
    vec3 cells(vec2 p) {
      vec2 i = floor(p), f = p - i, o, best; float far = 9., edge = 9., id = 0.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), r = g + .08 + .84 * hash2(i + g) - f; float l = dot(r, r); if (l < far) { far = l; best = r; o = g; id = hash(i + g + 7.); } }
      for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = o + vec2(x, y), r = g + .08 + .84 * hash2(i + g) - f; if (dot(best - r, best - r) > 1e-4) edge = min(edge, dot(.5 * (best + r), normalize(r - best))); }
      return vec3(sqrt(far), edge, id);
    }
    float line(float x, float wide) { return 1. - smoothstep(wide * .5 - .5, wide * .5 + .5, abs(x)); }
    float every(float x, float step_) { return (fract(x / step_ + .5) - .5) * step_; }
    // A line as a pen draws it: it wobbles, swells, and skips where the paper is low.
    float drawn(float x, float wide, vec2 p) {
      x += 1.3 * (noise(p * .04) - .5) + .9 * (noise(p * .3) - .5); wide *= .7 + .6 * noise(p * .07 + 9.);
      return line(x, wide) * smoothstep(.1, .34, fbm(p * .4 + 40.));
    }
    float fibres(vec2 p) { return .5 * fbm(p * .7) + .3 * fbm(vec2(p.x * .05 + p.y * .16, p.y * .8 - p.x * .06)) + .2 * fbm(p * .04); }
    float grit(vec2 p, float step_, float much) { vec2 c = floor(p / step_), o = (fract(p / step_) - .25 - .5 * hash2(c)) * step_; return step(1. - much, hash(c + 3.)) * smoothstep(0., -1., length(o) - step_ * .22 * hash(c + 5.) - .4) * (.4 + .6 * hash(c + 8.)); }
    // Paper: fibres, and now and then a dark thread in it.
    vec3 card(vec2 p, vec3 tint) { float f = fibres(p); vec2 c = floor(p / 40.), o = p - (c + .2 + .6 * hash2(c)) * 40.; float a = 6.3 * hash(c + 3.); float long_ = 1.5 + 7. * hash(c + 11.); o = mat2(cos(a), sin(a), -sin(a), cos(a)) * o; o.y += .11 * (hash(c + 13.) - .4) * o.x * o.x;
      return tint * (.87 + .26 * f) * (1. - .3 * step(.86, hash(c + 5.)) * smoothstep(1.2, .2, abs(o.y)) * smoothstep(long_, long_ * .4, abs(o.x)) * hash(c + 17.) * 1.6); }
    float sq(float x) { return x * x; }
    vec2 turned(vec2 p, float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)) * p; }
  `;

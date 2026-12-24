const TOOLS = `
    uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
    float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
    vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 171.)); }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i, u = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), u.x), u.y); }
    float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 6; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return v; }
    vec2 bend(vec2 p, float much) { return p + much * (vec2(fbm(p * .9 + 4.), fbm(p * .9 + 31.)) - .5); }
    // How far to the edge between scattered points: cracks.
    float crack(vec2 p) {
      vec2 i = floor(p), f = p - i, o, best; float far = 9., edge = 9.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), r = g + hash2(i + g) - f; if (dot(r, r) < far) { far = dot(r, r); best = r; o = g; } }
      for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = o + vec2(x, y), r = g + hash2(i + g) - f; if (dot(best - r, best - r) > 1e-4) edge = min(edge, dot(.5 * (best + r), normalize(r - best))); }
      return edge;
    }
    float round_(vec2 p, vec2 half_, float r) { p = abs(p) - half_ + r; return length(max(p, 0.)) + min(max(p.x, p.y), 0.) - r; }
    // Hairline scratches of all lengths, a share "much" of the places filled.
    float scratch(vec2 p, float step_, float much) {
      float v = 0.; for (int i = 0; i < 3; i++) { p = mat2(.8, .6, -.6, .8) * p + 41.; vec2 c = floor(p / step_), o = p - (c + .5) * step_; float a = 6.3 * hash(c + 3.); o = mat2(cos(a), sin(a), -sin(a), cos(a)) * o; o.y += .004 * o.x * o.x * (hash(c + 6.) - .5);
        v = max(v, step(1. - much, hash(c + 5.)) * smoothstep(.7, .1, abs(o.y)) * smoothstep(.5, .2, abs(o.x) / step_) * (.3 + .7 * hash(c + 8.))); } return v; }
  `;

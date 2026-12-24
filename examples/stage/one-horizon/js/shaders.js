const TOOLS = `
    uniform float time, since, day; uniform sampler2D page;
    const float PI = 3.14159265;
    uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
    float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
    vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 171.)); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6. - 15.) + 10.);
      float a = hash(i), b = hash(i + vec2(1, 0)), c = hash(i + vec2(0, 1)), e = hash(i + 1.);
      return mix(mix(a, b, u.x), mix(c, e, u.x), u.y);
    }
    float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 7; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return v; }
    float ridge(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 6; i++) { v += a * (1. - abs(2. * noise(p) - 1.)); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 5.7; a *= .5; } return v; }
    vec2 bend(vec2 p, float much) { return p + much * (vec2(fbm(p * .9 + 4.), fbm(p * .9 + 31.)) - .5); }
    float line(float x, float wide) { return 1. - smoothstep(wide * .5 - .8, wide * .5 + .8, abs(x)); }
    float every(float x, float step) { return (fract(x / step + .5) - .5) * step; }
    float dome(float in_, float r) { float x = 1. - clamp(in_ / r, 0., 1.); return in_ < 0. ? 0. : sqrt(1. - x * x); }
    float fibres(vec2 p) { return .5 * fbm(p * .5) + .3 * fbm(vec2(p.x * .03 + p.y * .1, p.y * .5 - p.x * .04)) + .2 * fbm(p * .025); }
    // Ground seen across: small at the crest, large at our feet.
    vec2 ground(float s, float d, float eye) { float near = eye / (eye + d); return vec2(s * near, -1.9 * eye * log(near)); }
    vec3 card(vec2 p, vec3 tint) { p += SEED; float f = fibres(p); vec2 c = floor(p / 64.), o = p - (c + .2 + .6 * hash2(c)) * 64.; float a = 6.3 * hash(c + 3.); o = mat2(cos(a), sin(a), -sin(a), cos(a)) * o; o.y += .03 * o.x * o.x;
      return tint * (.88 + .24 * f) * (1. - .34 * step(.82, hash(c + 5.)) * smoothstep(2.2, .4, abs(o.y)) * smoothstep(12., 5., abs(o.x))); }
    // Air seen from the side, over the edge of the night.
    vec3 air(float h, float s) {
      h += 16. * (fbm(vec2(s * .0012 + 3., h * .006)) - .5) + 9. * (fbm(vec2(s * .0022, h * .035)) - .5) * smoothstep(0., 90., h);
      const float at_[9] = float[9](-60., -4., 14., 44., 92., 160., 260., 400., 640.);
      const vec3 c[9] = vec3[9](vec3(.075, .07, .072), vec3(.15, .085, .075), vec3(.46, .17, .1), vec3(.8, .37, .16), vec3(.86, .6, .38), vec3(.65, .59, .53), vec3(.42, .52, .55), vec3(.2, .31, .39), vec3(.05, .075, .1));
      vec3 sky = c[0]; for (int i = 1; i < 9; i++) { float x = clamp((h - at_[i - 1]) / (at_[i] - at_[i - 1]), 0., 1.); sky = mix(sky, c[i], mix(x, x * x * (3. - 2. * x), .35)); }
      return sky;
    }
    // Leaves and light far out of focus: soft rounds and nothing else, since the squares of a noise show when it is this large.
    vec3 garden(vec2 p, vec3 far_, vec3 leaf, vec3 sun_) {
      vec3 c = far_; for (int i = 0; i < 22; i++) { float n = float(i), r = mix(120., 400., hash(vec2(n, 62.))); vec2 o = p - (hash2(vec2(n, 61.)) - .5) * vec2(2600., 1500.); o.x *= 1. + .8 * hash(vec2(n, 63.)); c = mix(c, hash(vec2(n, 64.)) > .6 ? sun_ : leaf * (.5 + .9 * hash(vec2(n, 65.))), .72 * exp(-dot(o, o) / (r * r))); }
      return c;
    }
    // What each world sets.
    vec3 base = vec3(0); float high = 0., gloss = 0., glow_ = 0.;
  `;

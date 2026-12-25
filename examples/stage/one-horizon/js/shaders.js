const TOOLS = `
    uniform float time, since, day; uniform sampler2D page, picture;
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
    float every(float x, float step) { return (fract(x / step + .5) - .5) * step; }
    // The picture at a point of the frame, and the point so far along the curve and so deep under it.
    vec3 photo(vec2 p) { return textureLod(picture, p / SIZE + .5, 0.).rgb; }
    vec3 rich(vec3 c, float much) { return max(mix(vec3(dot(c, vec3(.3, .55, .15))), c, much), 0.); }
    vec2 bent(float s, float d) { return MID + (RADIUS - d) * vec2(sin(s / RADIUS), -cos(s / RADIUS)); }
    // One round thing off a black plate, turned about itself: from where, how large there, to where, how large here.
    vec3 plate(vec2 q, float lod) { return textureLod(picture, q / vec2(1536, 1064), lod).rgb; }
    vec3 one(vec2 from, float big, vec2 to, float size, float lod, float turn, vec2 p) {
      vec2 o = (p - to - since * vec2(8. * turn * 10., -6.)) / size; float a = turn * since * 1.6 + turn * 20., l = length(o); if (l > 1.1) return vec3(0); return plate(from + mat2(cos(a), sin(a), -sin(a), cos(a)) * o * big, lod) * smoothstep(1.09, 1.03, l);
    }
  `;

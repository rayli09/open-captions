// The camera: which circles, how they meet, and the film they are shot on. `P` is the pupil.
const FILM = `
    uniform sampler2D sheet, ink, loud; uniform int mode, kind, kindBefore, ways, kinds[6]; uniform float wipe, turn, turnBefore, push, frame, flash, expose, rims[16], sizes[6], cell, tint, far, eye, red;
    const float P = .27, HALF = 1024. / 550.;
    uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
    float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    mat2 spin(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
    vec3 lamp(vec3 c) { return pow(c, vec3(2.2)); }
    vec3 tex(int k, vec2 p, float lod) { lod = max(lod, 0.); float m = exp2(lod) * .6 / 2048.; vec2 q = clamp(p / HALF * .5 + .5, m, 1. - m); return lamp(textureLod(sheet, (vec2(k % 4, k / 4) + q) / 4., lod).rgb); }
    float edge(float r, float at_, float px) { return smoothstep(at_ - px, at_ + px, r); }
    // The pupil holds still: only what lies outside it swells or turns.
    vec3 one(int k, vec2 p, float turn, float push, float lod) { float r = max(length(p), .0001), out_ = P + max(0., r - P) / push + min(0., r - P); return tex(k, spin(turn) * p * out_ / r, lod); }
    vec3 pair(vec2 p, float lod) {
      vec3 c = one(kind, p, turn, push, lod); if (ways == 0) return c;
      float r = length(p), soft = .004 + .01 * lod, at_ = ways == 1 ? mix(1.45, P * .98, wipe) : mix(P * .98, 1.6, wipe), m = edge(r, at_, soft); if (ways == 2) m = 1. - m;
      return mix(one(kindBefore, p, turnBefore, 1., lod), c, m);
    }
    // Every circle stands in the pupil of the next.
    vec3 nest(vec2 p, float lod) { vec3 c = vec3(0); for (int i = 0; i < 6; i++) { float z = sizes[i], r = length(p) / z; if (r > rims[kinds[i]] * 1.0) break; float k = max(0., -log2(z * 1.08)) + lod; vec3 now = tex(kinds[i], spin(frame * .01 * (kinds[i] % 2 == 0 ? 1. : -1.) + float(kinds[i])) * p / z, k); c = i == 0 ? now : mix(now, c, smoothstep(rims[kinds[i]] - .012, rims[kinds[i]], r)); } return c; }
    vec3 tiles(vec2 p, float lod) {
      vec2 id = floor(p / cell + .5), mid = id * cell, o = p / cell - id; vec3 want = lamp(textureLod(sheet, (clamp(mid / eye / HALF * .5 + .5, .01, .99)) / 4., 4.).rgb); int best = 0; float near = 1e9; vec3 mean = vec3(0);
      for (int i = 0; i < 5; i++) { int k = int(hash(id + float(i) * 37.) * 15.99); vec3 m = lamp(texelFetch(sheet, ivec2(k % 4, k / 4), 11).rgb); float d = length(normalize(m + .001) - normalize(want + .001)) * tint + hash(id + float(i)) * .3; if (d < near) { near = d; best = k; mean = m; } }
      vec3 c = tex(best, o * 2.06 * max(1., rims[best] / 1.03), log2(1130. / (cell * 540.)) + lod); vec3 painted = c * .5 * want / max(mean, vec3(.02)) + want * .5; c = mix(c, painted, tint); return c * (1. - .6 * smoothstep(.46, .5, max(abs(o.x), abs(o.y))) * smoothstep(.02, .08, cell));
    }
    vec3 seen(vec2 p, float lod) {
      if (mode == 0) return pair(p, lod); if (mode == 1 || mode == 2) return nest(p, lod);
      return mix(tiles(p, lod), tex(0, p / eye, lod), far);
    }
    vec3 soft(vec3 c) { return 1. - exp(-c * 1.35); }
    void main() {
      vec2 px = at * vec2(1920, 1080), p = (px - vec2(960, 540) + .7 * vec2(noise(vec2(frame * .37, 1.)) - .5, noise(vec2(frame * .31, 9.)) - .5)) / 540.; float r = length(p / vec2(1.35, 1.)); 
      float split = .0009 + .006 * smoothstep(.5, 1.3, r) + .02 * flash; vec3 c = vec3(seen(p * (1. + split), .0).r, seen(p, 0.).g, seen(p * (1. - split), 0.).b); 
      vec3 bloom = seen(p, 4.5) * .5 + seen(p, 6.) * .5; c = c * 1.25 + bloom * vec3(.34, .24, .25); 
      if (mode == 2) { float m = textureLod(loud, at, 0.).a; vec3 spill = bloom * textureLod(loud, at, 6.).a * .28; c = c * 1.15 * m + spill * (1. - m); } else c *= mix(1., smoothstep(P - .004, P + .02, length(p)), mode == 0 ? 1. : 0.);
      c += vec3(1., .02, .01) * red * (exp(-dot(p, p) / .0011) * 1.4 + exp(-length(p) * 16.) * .1);
      c *= expose * (1. - .45 * smoothstep(.75, 1.45, r)); c = c * (1. + 3. * flash) + flash * flash * 2.6; c = pow(soft(c), vec3(1. / 2.2)); 
      float g = dot(c, vec3(.3, .55, .15)); c = mix(c, c * c * (3. - 2. * c), .4);
      vec4 w = textureLod(ink, at, 0.) * .7 + textureLod(ink, at, 1.) * .3; float shade = textureLod(ink, at + vec2(0, .0015), 2.).b * .9 + textureLod(ink, at, 4.).b * 1.5 + textureLod(ink, at, 5.5).b * 1.1; shade *= 1. - flash; w *= 1. - flash; c *= 1. - min(.88, shade); c = c * (1. - w.a) + w.rgb * vec3(.975, .96, .925); 
      float grain = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) grain += (hash(px + vec2(x, y) + frame * 131.) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22); g = clamp(dot(c, vec3(.3, .55, .15)), 0., 1.);
      c += (.016 + .1 * sqrt(g) * (1.1 - g)) * (grain + .35 * (vec3(hash(px + frame * 17.), hash(px + frame * 19. + 300.), hash(px + frame * 23. + 600.)) - .5));
      colour = vec4(clamp(c, 0., 1.), 1);
    }`;

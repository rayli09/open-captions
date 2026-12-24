// ---------------------------------------------------------------- the world, in bowls: the bowl is 1 from its middle to its glass

const WORLD = `
    const float R1 = 1., R2 = .957, TOP = .70, LEVEL = .40, BED = -.60, SILL = -.9, PANE = 1.75, BACK = -3.2, ROOM = -1.95, LEN = .46;
    const vec3 SUN = normalize(vec3(.72, .66, -.42)), SUNLIGHT = vec3(5.2, 4.45, 3.4), SKY = vec3(.80, .95, 1.12);
    uniform vec3 fp; uniform mat3 fm; uniform vec4 fw; uniform float ff, now; uniform vec4 keep, bubble[6];      // the fish; the castle: where it stands and how it is turned
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .25 + noise(p * 4.3 + 3.) * .15 + noise(p * 8.7) * .1; }
    float cube(vec3 p, vec3 b) { p = abs(p) - b; return length(max(p, 0.)) + min(max(p.x, max(p.y, p.z)), 0.); }
    float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }

    // ---- The fish. s runs from the nose, 0, to the root of the tail, 1; v is up, z to its right. Lengths in fishes.
    float sway(float s) { float a = s - .35; return .5 * fw.x * a * a + fw.y * ((.018 + .15 * s * s) * sin(5.4 * s - fw.z) - .018 * sin(-fw.z)); }
    vec3 along(vec3 p) { vec3 q = (p - fp) * fm / LEN; float s = .35 - q.x; return vec3(s, q.y, q.z - sway(s)); }
    float swell(float s, float n, float e) { float x = clamp(s / .42, 0., 1.); return pow(max(1. - pow(1. - x, n), 0.), e); }
    float back(float s) { float y = smoothstep(.36, 1.04, s); return mix(.205 * swell(s, 2.0, .66), .052, y); }
    float belly(float s) { float y = smoothstep(.42, .98, s); return mix(.215 * swell(s, 2.2, .62), .050, y); }
    float girth(float s) { float y = smoothstep(.36, 1.06, s); return mix(.132 * swell(s, 2.5, .60), .017, pow(y, .85)); }
    float axis(float s) { float x = clamp(1. - s / .42, 0., 1.); return -.022 * x * x; }
    float fan(float r, float a, float R, float open) { return max((r - R) * .8, (abs(a) - open) * max(r, .02)); }
    // The pair of fins behind the gills, and the pair under the belly: a fan each, turned out of the body.
    vec3 paddle(vec3 q, vec3 root, vec3 out_, vec3 wide) { vec3 e = q - root, n = normalize(cross(out_, wide)); vec3 w = cross(n, out_); return vec3(dot(e, out_), dot(e, w), dot(e, n)); }
    vec3 pect(vec3 q) { float f = .35 * ff; return paddle(vec3(q.x, q.y, abs(q.z)), vec3(.305, -.085, .105), normalize(vec3(.62, -.38 + f * .5, .62 - f * .4)), vec3(.35, .9, .1)); }
    vec3 pelv(vec3 q) { return paddle(vec3(q.x, q.y, abs(q.z)), vec3(.52, -.185, .045), normalize(vec3(.62, -.72, .30 + .1 * ff)), vec3(.9, .45, .0)); }
    float dorsal(float s) { return .185 * smoothstep(.31, .40, s) * (1. - .62 * smoothstep(.40, .84, s)) * smoothstep(.86, .80, s); }
    vec3 tail(vec3 q) {         // how far out from its root, the angle, and how far off the skin of the fin
      float u = q.x - .955, v = q.y, r = length(vec2(u, v)), a = atan(v, max(u, .001));
      float open = .34 * u * smoothstep(.22, -.22, v), wave = .055 * smoothstep(.05, .6, r) * sin(8. * r - fw.z + 1.6 * a) + .035 * r * sin(5. * a + .6 * fw.z * .5);
      return vec3(r, a, abs(q.z - wave) - open - .006 * sin(a * 44.) * smoothstep(.1, .4, r));
    }
    float tailEdge(float a) { return .33 + .30 * smoothstep(.0, .62, abs(a)) + .012 * sin(a * 31.) - .5 * smoothstep(.70, 1.0, abs(a)) * .3; }
    int which; 
    float fish(vec3 p) {
      vec3 q = along(p); float s = q.x, sc = clamp(s, .003, 1.0), v = q.y - axis(sc), h = v > 0. ? back(sc) : belly(sc), w = girth(sc);
      vec2 e = vec2(q.z / w, v / h); float k0 = length(e), k1 = length(e / vec2(w, h)), d = k0 < 1e-3 ? -min(w, h) : k0 * (k0 - 1.) / k1;
      if (s != sc) d = length(vec2(s - sc, max(d, 0.)));
      // Lips, a mouth, the lid of the gills, eyes.
      if (s < .42) {
        vec3 m = vec3(s - .004, q.y + .030, q.z); float open = .004 + .013 * fw.w, ring = length(vec2(length(vec2(m.z, m.y * 1.1 - 6. * m.z * m.z)) - .013 - open * .6, m.x + .002)) - .0075; d = smin(d, ring, .024); d += .006 * exp(-dot(vec3(s - .062, q.y - .022, abs(q.z) - .046), vec3(s - .062, q.y - .022, abs(q.z) - .046)) / .00005);
        d = max(d, -(length(vec3(m.x * .5, m.y * .85, m.z)) - open));
        float g = s - .285 - .05 * cos((v + .02) * 9.) + .05; d -= .007 * smoothstep(.15, .07, v) * smoothstep(-.09, -.004, g) * smoothstep(.014, -.004, g);
        which = 1; float eye = length(vec3(s - .128, q.y - .040, abs(q.z) - girth(.128) * .93)) - .036; d = smin(d, eye + .004, .012); if (eye < d + .001) { d = min(d, eye); which = 2; }
      } else which = 1;
      if (d > .35) return d * LEN * .7;
      vec3 f = tail(q); float x = max(abs(f.z) - .0022, fan(f.x, f.y, tailEdge(f.y), .92)); x = max(x, .955 - s); if (x < d) { d = x; which = 3; }
      float top = axis(sc) + back(sc), up = q.y - top, lean = s - up * .55; float rip = .02 * up / .15 * sin(9. * s - fw.z);
      x = max(max(abs(q.z - rip) - .0022, up - dorsal(lean) - .006 * sin(lean * 95.) * smoothstep(.04, .1, up)), -up - .03); x = max(x, max(.32 - lean, lean - .87)); if (x < d) { d = x; which = 4; }
      float dn = -(q.y - axis(sc) + belly(sc)), l2 = s - dn * .8; x = max(max(abs(abs(q.z) - .004 - dn * .14) - .002, dn - .12 * smoothstep(.70, .78, l2) * (1. - .5 * smoothstep(.78, .90, l2))), max(-dn - .02, max(.69 - l2, l2 - .91))); if (x < d) { d = x; which = 5; }
      f = pect(q); { float r = length(f.xy), a = atan(f.y, f.x); x = max(abs(f.z - .10 * r * r * 4. * ff * .4) - .002, fan(r, a, .215 + .0035 * sin(a * 46.), .52)); if (x < d) { d = x; which = 6; } }
      f = pelv(q); { float r = length(f.xy), a = atan(f.y, f.x); x = max(abs(f.z) - .002, fan(r, a, .185, .46)); if (x < d) { d = x; which = 7; } }
      return d * LEN * .62;
    }

    // ---- The castle: poured plaster, about as good as such castles are.
    vec3 home(vec3 p) { p -= vec3(keep.x, BED, keep.y); float c = cos(keep.z), s = sin(keep.z); return vec3(c * p.x - s * p.z, p.y - .0, s * p.x + c * p.z); }
    float tower(vec3 p, float r, float h) {
      float l = length(p.xz), d = max(l - r - .010 * smoothstep(.12, .0, p.y), p.y - h + .02);
      float ring = max(abs(l - r - .004) - .020, abs(p.y - h + .005) - .040), a = atan(p.z, p.x); a = (fract(a / 6.2831853 * 8. + .5) - .5) * 6.2831853 / 8. * r;
      ring = max(ring, -max(abs(a) - r * .20, h - p.y)); return min(d, ring - .004);
    }
    float castle(vec3 p) {
      vec3 q = home(p); float far = length(q - vec3(.0, .22, 0)) - .36; if (far > .12) return far;
      float d = tower(q - vec3(-.115, 0, 0), .105, .43);
      vec3 b = q - vec3(.155, 0, -.015); float l = length(b.xz); d = min(d, max(l - .080 - .008 * smoothstep(.1, .0, b.y), b.y - .30)); d = min(d, max((l - .115 * (1. - (b.y - .285) / .20)) * .86, .285 - b.y) - .004);
      vec3 w = q - vec3(.03, .10, .03); float wall = cube(w, vec3(.14, .11, .04)) - .004; float n = (fract(w.x / .052) - .5) * .052; wall = max(wall, -max(abs(n) - .012, .085 - w.y));
      vec3 g = q - vec3(.03, .0, .03); float arch = max(max(abs(g.x) - .040, g.y - .09), -.2 - g.y); arch = min(arch, length(g.xy - vec2(0, .09)) - .040); wall = min(wall, max(arch - .016, abs(g.z - .042) - .008)); wall = max(wall, -max(arch, -g.z - .01)); d = min(d, wall);
      // Windows, and the lump it all stands on.
      vec3 a = q - vec3(-.105, .27, .1); d = max(d, -(max(max(abs(a.x) - .014, abs(a.y) - .026), -a.z - .06))); a = q - vec3(.165, .20, .08); d = max(d, -(max(max(abs(a.x) - .012, abs(a.y) - .022), -a.z - .05)));
      float lump = (length((q - vec3(.02, -.02, .01)) / vec3(.27, .045, .13)) - 1.) * .042 + .005 * sin(q.x * 40.) * sin(q.z * 37.); return smin(d, max(lump, -max(arch, -g.z)), .02) ;
    }

    // ---- The gravel: x how high, y which pebble.
    vec2 gravel(vec2 p) {
      vec2 best = vec2(-.02, 0); const float C = .052; vec2 g = floor(p / C);
      for (int i = 0; i < 9; i++) { vec2 c = g + vec2(i % 3 - 1, i / 3 - 1); float k = hash(c + 3.), m = hash(c + 57.), a = m * 6.28; vec2 e = p - (c + .5 + .55 * (vec2(k, m) - .5)) * C; e = vec2(cos(a) * e.x + sin(a) * e.y, cos(a) * e.y - sin(a) * e.x) * vec2(1., 1.25 + .4 * k); float r = C * (.50 + .20 * hash(c + 11.)), q = 1. - dot(e, e) / (r * r); if (q > 0.) { float h = sqrt(q) * r * .72 + (m - .5) * .014 - .012; if (h > best.x) best = vec2(h, k + 7. * m); } }
      return best;
    }

    // ---- The glass and the water: what light meets next. Media: 0 air, 1 glass, 2 water.
    float ball(vec3 o, vec3 d, float r) {       // the next point of a sphere that is open at the top
      float b = dot(o, d), c = dot(o, o) - r * r, e = b * b - c; if (e < 0.) return 1e4; e = sqrt(e); float t = -b - e; if (t > 1e-4 && o.y + d.y * t < TOP) return t; t = -b + e; return t > 1e-4 && o.y + d.y * t < TOP ? t : 1e4;
    }
    vec3 ripple(vec3 p) {      // which way the water faces: small waves, and it climbs up the glass
      float r = length(p.xz), edge = sqrt(R2 * R2 - LEVEL * LEVEL) - r, up = 1.5 * exp(-max(edge, 0.) / .022); vec2 q = p.xz * 5. + vec2(now * .35, -now * .22); const float E = .08;
      vec2 s = vec2(noise(q + vec2(E, 0)) - noise(q - vec2(E, 0)), noise(q + vec2(0, E)) - noise(q - vec2(0, E))) / E * .030; q = p.xz * 13. - vec2(now * .8, now * .5); s += vec2(noise(q + vec2(E, 0)) - noise(q - vec2(E, 0)), noise(q + vec2(0, E)) - noise(q - vec2(0, E))) / E * .010;
      return normalize(vec3(-s.x, 1, -s.y) - vec3(p.x, 0, p.z) / max(r, .01) * up);
    }
    // 1 outer glass, 2 inner glass, 3 water, 0 nothing
    int next(vec3 p, vec3 d, out float t) {
      float a = ball(p, d, R1), b = ball(p, d, R2), w = (LEVEL - p.y) / d.y; vec3 q = p + d * w; if (w < 1e-4 || dot(q.xz, q.xz) > R2 * R2 - LEVEL * LEVEL) w = 1e4; t = min(a, min(b, w)); return t > 9e3 ? 0 : t == a ? 1 : t == b ? 2 : 3;
    }
    const float N[3] = float[3](1., 1.5, 1.333);
    // Through a surface, or back from it if the angle is too flat.
    bool cross_(vec3 p, inout vec3 d, int what, inout int medium, out vec3 n) {
      n = what == 3 ? ripple(p) : normalize(p); int other = what == 1 ? (medium == 1 ? 0 : 1) : what == 2 ? (medium == 1 ? (p.y < LEVEL ? 2 : 0) : 1) : (medium == 2 ? 0 : 2);
      if (dot(n, d) > 0.) n = -n; vec3 r = refract(d, n, N[medium] / N[other]); if (dot(r, r) < .5) { d = reflect(d, n); return false; } d = r; medium = other; return true;
    }
    // The window: its bars, seen from p along d, w is how soft.
    float panes(float z, float y, float w) { float m = abs(fract((z - .35) / 2.7 + .5) - .5) * 2.7, k = abs(fract((y - 3.0) / 3.75 + .5) - .5) * 3.75; return smoothstep(.10 - w, .10 + w, m) * smoothstep(.10 - w, .10 + w, k) * smoothstep(BACK + .30 - w, BACK + .30 + w, z) * smoothstep(2.95 + w, 2.95 - w, z) * smoothstep(-.62 - w, -.62 + w, y); }
    float sunlit(vec3 p) { float t = (PANE - p.x) / SUN.x; vec3 q = p + SUN * t; return t < 0. ? 0. : panes(q.z, q.y, .015 + .018 * t); }`;

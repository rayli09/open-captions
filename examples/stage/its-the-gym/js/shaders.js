// The tube: three mirrors, the words between mirrors of their own, the lens and the film.
const LOOK = `
    uniform sampler2D before, now, words, guest; uniform vec4 bug; uniform float side, turn, half_, wasHalf, beat, frame, pane, tilt, ink, broken, iris, hollow, lit, wide, slip; uniform vec2 slide, was, reach, way; uniform float behind, edge;
    uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
    float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
    vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 171.)); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return v; }
    mat2 spin(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
    vec3 light(vec3 c) { return pow(c, vec3(2.2)); }
    // Three mirrors in a triangle: what is outside is what you see inside, turned over. Also how far
    // the nearest mirror is, and how many times light was turned. "slack" is how far each stands out of line.
    vec4 fold(vec2 p, float side, float slack) {
      float wall = side * .288675, turns = 0.; vec2 a = vec2(0, 1), b = vec2(.8660254, -.5), c = vec2(-.8660254, -.5);
      for (int i = 0; i < 12; i++) {
        float x = dot(p, a) - wall; if (x > 0.) { p -= 2. * x * a; p.x += slack; turns++; }
        float y = dot(p, b) - wall; if (y > 0.) { p -= 2. * y * b; p += slack * vec2(.4, .7); turns++; }
        float z = dot(p, c) - wall; if (z > 0.) { p -= 2. * z * c; p -= slack * vec2(.6, -.5); turns++; }
      }
      return vec4(p, wall - max(dot(p, a), max(dot(p, b), dot(p, c))), turns);
    }
    // Half a thing lies with its middle along a mirror; "beat" closes its wings a little.
    vec2 lie(vec2 p, float half_) { return half_ > .5 ? vec2((side * .288675 - p.y) / beat, -p.x) : p; }
    vec3 through(vec2 p, float lod) {
      vec2 at_ = p - way * wide * behind, q = lie(at_, half_) + slide;
      if (wide > 0.) {                                                               // two pieces lie end to end on one strip, and the strip is pushed
        float seam = dot(at_, way) + wide * .5 + 9. * (noise(q * .03) - .5);
        if (edge > 0.) return mix(light(textureLod(before, (lie(at_ + way * wide, wasHalf) + was) / reach.x * .5 + .5, lod).rgb), light(textureLod(now, q / reach.y * .5 + .5, lod).rgb), smoothstep(-edge, edge, seam + 2.2 * edge * (fbm(q * .006) - .5)));   // two waters mix
        if (seam < 0.) return light(textureLod(before, (lie(at_ + way * wide, wasHalf) + was) / reach.x * .5 + .5, lod).rgb) * (1. - .55 * exp(seam * .09));
        return light(textureLod(now, q / reach.y * .5 + .5, lod).rgb) * (1. - .4 * exp(-seam * .12));
      }
      vec3 c = light(textureLod(now, q / reach.y * .5 + .5, lod).rgb);
      if (bug.w > 0.) {                                                              // a beetle walks over it, and so all its pictures walk
        vec2 o = spin(-bug.z) * (q - bug.xy) / bug.w; if (max(abs(o.x), abs(o.y)) < 1.2) { c *= 1. - .6 * textureLod(guest, (o - spin(-bug.z) * vec2(.1, .14)) * .5 + .5, 4.2).a; vec4 b = textureLod(guest, o * .5 + .5, max(lod, 1.)); c = mix(c, light(b.rgb / max(b.a, .02)), b.a); }
      }
      return c;
    }
    vec3 seen(vec2 p, float lod) {
      vec4 f = fold(p, side, 1.1); vec3 c = through(f.xy, lod);
      if (f.w > 0.) c = mix(c, through(f.xy + vec2(4., -3.), lod + 1.4), .16);          // silver lies behind glass, and the glass has a face too
      return c * pow(vec3(.95, .965, .955), vec3(min(f.w, 5.))) * mix(.8, 1., smoothstep(0., 2.5 + 2. * noise(f.xy * .1), f.z));
    }
    float read_(vec2 w) { return textureLod(words, w / vec2(1920, 1080) + .5, .4).a; }

    void main() {
      vec2 weave = .8 * vec2(noise(vec2(frame * .37, 1.)) - .5, noise(vec2(frame * .31, 9.)) - .5), px = at * vec2(1920, 1080), p = px - vec2(960, 540) + weave; float far = length(p / vec2(1.3, 1.)), rim = smoothstep(240., 780., far + 60. * dot(normalize(p + 1e-3), vec2(.8, -.5)));
      mat2 tube = spin(turn); vec2 mid = vec2(0, slip);
      // Sharp in the middle; toward the rim the lens goes soft and splits colours.
      float r = 1. + 7.5 * rim * rim, turned = 6.28 * hash(px); vec2 off = p * (.003 + .01 * rim) * rim * .5; vec3 c = vec3(0);
      for (int i = 0; i < 16; i++) { float k = (float(i) + .5) / 16., a = float(i) * 2.39996 + turned; vec2 o = r * sqrt(k) * vec2(cos(a), sin(a)); float split = float(i % 3) - 1.; c += seen(tube * (p + o - off * split) + mid, log2(max(r * .55, 1.)) + .3) * (split < 0. ? vec3(2.6667, 0, 0) : split > 0. ? vec3(0, 0, 3.2) : vec3(0, 3.2, 0)); }
      c /= 16.;
      vec4 f = fold(tube * p + mid, side, 0.); c += (through(f.xy, 5.) + through(f.xy, 6.6)) * vec3(.05, .034, .028);        // bright light spreads in the glass
      c = pow(c * lit, vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .28) * (1.05 - .3 * rim);
      c *= mix(1., smoothstep(170., 560., length(p * vec2(.6, 1.1))), hollow);
      // The words go through mirrors of their own, or through loose facets that turn until they lie flat.
      vec2 w = fold(spin(tilt) * (p - vec2(0, -pane * .12)), pane, 0.).xy + vec2(0, -pane * .12); vec3 t;
      if (broken > 0.) { vec2 g = mat2(1., 0., -.57735, 1.1547) * (p + vec2(40., 25.)) / 175.; vec2 id = floor(g); id = id * 2. + vec2(step(1., fract(g.x) + fract(g.y)), 0.); vec2 to = (hash2(id + 31.) - .5) * vec2(230., 96.) * broken; t = vec3(read_(w + to), read_(w + to * 1.09), read_(w + to * 1.18)); }
      else { vec2 rag = .7 * vec2(noise(px * .4) - .5, noise(px * .4 + 50.) - .5); t = vec3(.25 * (read_(w + rag + vec2(.5)) + read_(w + rag - vec2(.5)) + read_(w + rag + vec2(.5, -.5)) + read_(w + rag + vec2(-.5, .5)))); }
      c *= 1. - .74 * min(1., 2.2 * textureLod(words, w / vec2(1920, 1080) + .5, 5.2).a) * ink; c = mix(c, vec3(.985, .98, .965), t * ink);
      c *= smoothstep(iris, iris - 260., far + 5. * noise(p * .02)); c = c * vec3(.965, .96, .95) + vec3(.016, .015, .018);
      float bright = dot(c, vec3(.3, .55, .15)), g = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) g += (hash(px + vec2(x, y) + frame * 131.) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22);
      c += (.01 + .06 * sqrt(clamp(bright, 0., 1.)) * (1.12 - bright)) * g; colour = vec4(clamp(c, 0., 1.), 1);
    }`;

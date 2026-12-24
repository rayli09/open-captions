const HASH = `float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.03 + 7.) * .27 + noise(p * 4.1 + 3.) * .15 + noise(p * 8.3 + 1.) * .08; }`;
const RELIEF = `#version 300 es
    precision highp float; layout(location = 0) out vec4 colour; layout(location = 1) out vec4 high; uniform vec2 size; uniform float fine; uniform int plate; ${HASH}
    const float PI = 3.14159265;
    // A husk: a bent strip from a to c, broad in the middle. Gives how far across (-1 to 1), how far along, and how wide it is there.
    vec3 strip(vec2 p, vec2 a, vec2 b, vec2 c, float w) {
      float best = 1e9, at_ = 0.; vec2 last = a; for (int i = 1; i <= 18; i++) { float t = float(i) / 18.; vec2 q = mix(mix(a, b, t), mix(b, c, t), t), e = q - last, d = p - last; float k = clamp(dot(d, e) / dot(e, e), 0., 1.); float m = length(d - e * k); if (m < best) { best = m; at_ = (float(i) - 1. + k) / 18.; } last = q; }
      vec2 tan_ = normalize(mix(b - a, c - b, at_)), q = mix(mix(a, b, at_), mix(b, c, at_), at_); float wide = w * pow(sin(PI * mix(.16, 1., at_)), .62) * (1. - .25 * at_); return vec3(dot(p - q, vec2(-tan_.y, tan_.x)) / max(wide, .01), at_, wide);
    }
    void husk(vec2 p, vec2 a, vec2 b, vec2 c, float w, float lift, float curl, float green, float id, inout float h, inout vec3 paint, inout float gloss) {
      vec3 s = strip(p, a, b, c, w); float ragged = .05 * (noise(vec2(s.y * 34., id)) - .5); if (abs(s.x) > 1. + ragged || s.y >= .999) return;
      float veins = sin(s.x * 26. + 1.4 * noise(vec2(s.x * 3., s.y * 5. + id))) , big = pow(abs(cos(s.x * 7.4)), 14.);
      h = lift + curl * (s.x * s.x - .35) * s.z * .42 + 13. * sin(s.y * 2.6) + .42 * veins + .9 * big + 3.2 * (noise(vec2(s.x * 2.2 + id, s.y * 7.)) - .5);
      float streak = fbm(vec2(s.x * 9. + id * 5., s.y * 4.)); vec3 straw = mix(vec3(.86, .74, .42), vec3(.95, .88, .64), streak), leaf = mix(vec3(.42, .52, .20), vec3(.68, .72, .34), streak);
      paint = mix(straw, leaf, clamp(green * (1.15 - s.y) + .3 * (streak - .5), 0., 1.)); paint = mix(paint, vec3(.60, .40, .20), smoothstep(.86, 1.02, s.y + .16 * noise(vec2(s.x * 7., id))) * .75); paint *= .93 + .07 * veins; gloss = .10;
    }
    void cob(vec2 p, inout float h, inout vec3 paint, inout float gloss) {
      vec2 a = vec2(150, 590), b = vec2(181, 92), d = b - a; float len = length(d); d /= len; vec2 q = p - a; float s = dot(q, d) / len, R = 66. * (s < .5 ? mix(.93, 1., smoothstep(0., .5, s)) : sqrt(max(0., 1. - pow((s - .5) / .505, 2.6)))), side = dot(q, vec2(-d.y, d.x));
      side += 3. * sin(s * 5.); float u = side / max(R, .01); if (abs(u) >= 1. || s < -.1 || s > 1.) return;
      float turn_ = asin(u) + .32 * s, step_ = 2. * PI / 16., row = floor(turn_ / step_), v = (s + .0014 * sin(row * 2.7)) * 30. * (1. + .12 * s) + .5 * mod(row, 2.) + .45 * hash(vec2(row, 3.)), k = floor(v); vec2 e = vec2(fract(turn_ / step_), fract(v)) * 2. - 1.;
      float who = hash(vec2(row * 7.3, k * 3.1)), who2 = hash(vec2(k * 5.7, row * 1.9)); e.y += .16 * (who - .5); e *= 1. + .10 * who2; float edge = pow(abs(e.x), 3.4) + pow(abs(e.y), 3.4), dome = pow(max(0., 1. - edge), .42);
      h = 60. + R * sqrt(1. - u * u) * .92 + dome * 8.5 * mix(.6, 1., sqrt(1. - u * u)) - 1.6 * exp(-dot(e, e) * 5.) * step(.55, who2);
      vec3 c = who < .22 ? vec3(.95, .80, .40) : who < .40 ? vec3(.93, .60, .16) : who < .54 ? vec3(.80, .22, .12) : who < .66 ? vec3(.42, .08, .10) : who < .78 ? vec3(.98, .92, .74) : who < .89 ? vec3(.36, .22, .42) : vec3(.24, .30, .46);
      c = mix(c, vec3(.96, .86, .56), .42 * smoothstep(.1, -.95, e.y) * who2); c *= .86 + .22 * noise(e * 2.6 + vec2(row, k) * 3.); paint = mix(vec3(.30, .16, .07), c, smoothstep(0., .22, dome)); gloss = .9 * smoothstep(.3, .8, dome);
    }
    mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
    float egg(vec2 q, float a, float b) { return sqrt(max(0., 1. - q.x * q.x / a / a - q.y * q.y / b / b)); }
    void seed(vec2 p, inout float h, inout vec3 paint, inout float gloss) {
      vec2 cell = vec2(110, 106), at_ = floor(p / cell), q = p - (at_ + vec2(.5, .43)) * cell; int kind = int(at_.x + at_.y * 3. + .5); if (kind > 11 || p.x < 0. || p.y < 0. || at_.x > 2.) return; q = rot(float[12](.5, 0., .6, -.45, .16, .3, 0., .25, .2, -.3, .5, -.25)[kind]) * q; float e = 0., up = 1.; vec3 c = vec3(.8); float shine = .3, n = fbm(q * .16 + float(kind) * 9.);
      if (kind == 0) { q.y += 5. - .013 * q.x * q.x; e = egg(q, 33., 18.5); up = 21.; float m = fbm(q * .13 + 4.) + .22 * noise(q * .7); c = mix(vec3(.72, .38, .48), vec3(.09, .05, .09), smoothstep(.50, .60, m)); c = mix(c, vec3(.95, .92, .84), smoothstep(1., .6, length((q - vec2(0, 16.5)) / vec2(6.5, 2.8)))); shine = 1.; }
      else if (kind == 1) { n = fbm(q * .11 + 31.); float r = 22. + 1.4 * sin(atan(q.y, q.x) * 5.); e = egg(q, r, r); up = 20. * (1. - .22 * pow(1. - abs(noise(q * .13 + 21.4) * 2. - 1.), 5.)); c = mix(vec3(.80, .74, .42), vec3(.55, .62, .30), n); shine = .25; }
      else if (kind == 2) { float a = 19. - .24 * q.y; e = egg(q * vec2(1., q.y < 0. ? .82 : 1.), a, 29.); float rim = smoothstep(.0, .42, e) * smoothstep(.68, .42, e); up = 7. + 3. * rim; c = mix(vec3(.96, .90, .74), vec3(.90, .78, .54), rim); shine = .35; }
      else if (kind == 3) { float a = 14.5 + .16 * q.y; e = egg(q * vec2(1., q.y < 0. ? .84 : 1.1), a, 31.); up = 11.; float s = q.x / a; c = mix(vec3(.10, .09, .10), vec3(.94, .92, .86), smoothstep(.16, .30, abs(fract(s * 2.3 + .08 * noise(q * .2)) - .5) * (.7 + .6 * noise(vec2(q.x * .8, q.y * .06))))); up += .5 * sin(s * 30.); shine = .3; }
      else if (kind == 4) { float a = 20. - .26 * q.y; q.y += 2.; float f = pow(abs(q.x) / a, 3.) + pow(abs(q.y) / 27., 3.); e = sqrt(max(0., 1. - f)); up = 14. - 5. * exp(-dot(q - vec2(0, -15), q - vec2(0, -15)) / 70.); c = mix(vec3(.97, .78, .30), vec3(.93, .56, .12), smoothstep(16., -12., q.y)); c = mix(c, vec3(.97, .93, .80), smoothstep(12., 24., q.y)); shine = .9; }
      else if (kind == 5) { float best = 0.; for (int i = 0; i < 7; i++) { float a = float(i) * 2.399, r = 4. + 3.1 * sqrt(float(i)) * 1.7; vec2 o = vec2(cos(a), sin(a)) * (i == 0 ? 0. : r); best = max(best, sqrt(max(0., 1. - dot(q - o, q - o) / (i == 0 ? 190. : 84.))) * (i == 0 ? 1. : .8)); } e = best; up = 17. * (.8 + .4 * noise(q * .5)); c = mix(vec3(.50, .33, .18), vec3(.70, .52, .32), n); shine = .08; }
      else if (kind == 6) { e = egg(q, 23., 21.); float w = 1. - abs(noise(q * .20) * 2. - 1.); up = 19. * (1. - .34 * w * w * w - .12 * pow(1. - abs(noise(q * .42 + 5.) * 2. - 1.), 3.)); c = mix(vec3(.82, .70, .48), vec3(.58, .42, .24), w * w); shine = .1; }
      else if (kind == 7) { e = egg(q, 20.5, 21.5); float a = asin(clamp(q.x / max(.1, sqrt(max(.1, 440. - q.y * q.y))), -1., 1.)); up = 19. * (1. + .09 * cos(a * 14.) + .02 * sin(a * 28. + q.y * .6)); c = mix(vec3(.74, .56, .32), vec3(.90, .77, .52), .5 + .5 * cos(a * 14.)); if (q.y < -18.) c *= .7; shine = .15; }
      else if (kind == 8) { vec2 o = q - vec2(0, 12); float r = length(o), a = atan(o.x, -o.y), w = 9.5 * sqrt(max(0., 1. - a * a / 3.1)); e = a * a < 3.1 ? sqrt(max(0., 1. - pow((r - 22.) / max(w, .1), 2.))) : 0.; up = 10. * (1. + .26 * pow(abs(sin(a * 9.)), 3.) * step(22., r)); c = mix(vec3(.76, .62, .40), vec3(.52, .38, .20), .5 + .5 * cos(a * 18.)); shine = .1; }
      else if (kind == 9) { q.x += .012 * q.y * q.y - 2.; e = egg(q, 17., 22.); vec2 g = q * .20, i = floor(g), f = g - i; float d1 = 9., d2 = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 o = vec2(x, y), r = o + .5 + .34 * vec2(hash(i + o) - .5, hash(i + o + 40.) - .5) * 2. - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; } else d2 = min(d2, d); } float net = smoothstep(.0, .22, sqrt(d2) - sqrt(d1)); up = 16. * (1. - .15 * net); c = mix(vec3(.66, .70, .76), vec3(.32, .36, .44), net); shine = .15; }
      else if (kind == 10) { float a = 14. - .08 * q.y; e = egg(q, a, 26.); up = 14. + 1.4 * pow(abs(sin(q.x * .85 + .5 * noise(q * .2))), 6.); c = mix(vec3(.13, .10, .09), vec3(.33, .25, .18), n); if (q.y > 17.) { c = vec3(.92, .87, .74); up += 1.5; } shine = .35; }
      else { q.x *= 1. + .006 * q.y; e = pow(egg(q, 34., 26.), .72); up = 13. - 4.5 * exp(-dot(q, q) / 190.); c = mix(vec3(.80, .68, .44), vec3(.62, .54, .30), n); c = mix(c, vec3(.08, .06, .05), smoothstep(1., .72, length((q - vec2(0, -24.)) / vec2(13., 3.4)))); shine = .5; }
      if (e <= 0.) return; h = 1. + e * up; paint = c * (.9 + .2 * n); gloss = shine;
    }
    float relief(vec2 p, out vec3 paint, out float gloss) {
      float h = 0.; gloss = 0.;
      if (plate == 1) { paint = vec3(.945, .905, .80); seed(p, h, paint, gloss); return h; }
      paint = mix(vec3(.50, .66, .66), vec3(.80, .85, .74), smoothstep(0., 640., p.y + 60. * noise(p * .008))); vec2 o = vec2(152, 604);
      husk(p, o + vec2(-6, 4), vec2(40, 520), vec2(-34, 250), 36., 12., 1., .95, 1., h, paint, gloss); husk(p, o + vec2(8, 2), vec2(270, 540), vec2(352, 330), 40., 14., 1., .8, 2., h, paint, gloss);
      husk(p, o + vec2(2, 0), vec2(66, 420), vec2(96, 60), 34., 22., 1., .55, 3., h, paint, gloss); husk(p, o + vec2(6, 0), vec2(262, 430), vec2(268, 128), 36., 24., 1., .5, 4., h, paint, gloss);
      cob(p, h, paint, gloss);
      { vec2 a = o, d = normalize(vec2(-16, 100)); float s = dot(p - a, d), u = dot(p - a, vec2(-d.y, d.x)) / (17. - .02 * s); if (s > 0. && abs(u) < 1.) { h = 70. + 16. * sqrt(1. - u * u) + 2.5 * smoothstep(4., 0., abs(s - 44.)); paint = mix(vec3(.50, .58, .24), vec3(.70, .72, .38), fbm(vec2(u * 6., s * .02))); gloss = .2; } }
      husk(p, o + vec2(-10, 26), vec2(66, 610), vec2(84, 404), 38., 92., -1., 1.05, 5., h, paint, gloss); husk(p, o + vec2(12, 28), vec2(246, 616), vec2(222, 424), 40., 96., -1., 1., 6., h, paint, gloss); husk(p, o + vec2(-4, 36), vec2(128, 600), vec2(-44, 556), 25., 100., 1., 1.2, 7., h, paint, gloss);
      return h;
    }
    void main() { vec3 paint; float gloss, h = relief(gl_FragCoord.xy / fine, paint, gloss); colour = vec4(paint, gloss); high = vec4(h, 0, 0, 1); }`;
const LAMP = `#version 300 es
    precision highp float; out vec4 colour; uniform sampler2D seen, heights; uniform vec2 size; uniform float fine; ${HASH}
    float at(vec2 p) { return texelFetch(heights, ivec2(clamp(p * fine, vec2(0), size - 1.)), 0).r; }
    void main() {
      vec2 p = gl_FragCoord.xy / fine; vec4 s = texture(seen, gl_FragCoord.xy / size); float gloss = s.a, e = ceil(.55 * fine) / fine, h = at(p), hx = at(p + vec2(e, 0)), hy = at(p + vec2(0, e)), chance = hash(gl_FragCoord.xy);
      vec3 n = normalize(vec3(clamp(h - hx, -4., 4.), clamp(h - hy, -4., 4.), e)), l = normalize(vec3(-.62, -.58, .62)); float shade = max(0., dot(n, l)), cast_ = 1., hollow = 1.;
      for (int i = 0; i < 22; i++) { float k = float(i) + chance, d = .4 + k * k * .30; cast_ = min(cast_, 1. - .85 * smoothstep(0., 5., at(p + l.xy / length(l.xy) * d) - h - d * .72)); }
      for (int i = 0; i < 10; i++) { float a = float(i) * .628 + chance * .6; hollow -= .068 * smoothstep(1., 9., at(p + (3.5 + 3. * chance) * vec2(cos(a), sin(a))) - h); }
      vec3 light = vec3(1.02, .97, .87) * shade * cast_ * 1.02 + vec3(.30, .34, .40) * (.55 + .45 * n.z) * hollow, c = pow(s.rgb, vec3(1.9)) * light * 1.18;
      float spark = pow(max(0., dot(n, normalize(l + vec3(0, 0, 1)))), 46.) * gloss * cast_; c = mix(c, vec3(1.0, .97, .88), clamp(spark * 1.1, 0., .92)); c = pow(c, vec3(1. / 1.9)); colour = vec4(c + (hash(gl_FragCoord.xy + 91.) - .5) * .045, 1);
    }`;
const PRINT = `#version 300 es
    precision highp float; out vec4 colour; uniform sampler2D seen; uniform vec2 size; uniform float fine; ${HASH}
    // Crayon on a grained stone: a coarse tooth and a fine one, on every stone at an angle of its own; evened out so that as much ink comes as is asked for.
    float stone(vec2 p, float k) { float a = k * .5; p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p + k * 37.7; float v = .5 * noise(p * 1.4) + .5 * noise(p * vec2(2.1, 2.3) + 3.); return smoothstep(.12, .88, v); }
    // What all three colours would share is left to the black stone, so that a grey is grey and not three kinds of speck. The coloured
    // stones lie almost flat, as tints; it is the black one that shows the crayon.
    float ink(vec2 p, int i, vec2 off, float k, float hard) { vec3 c = texture(seen, (p + off) * fine / size).rgb, need = clamp(1. - c / vec3(.965, .925, .83), 0., 1.); float low = min(need.r, min(need.g, need.b)), v = i == 3 ? smoothstep(.16, .95, low) * .95 : need[i] - low * .60; v = clamp(v * 1.14 - .02, 0., 1.); float s = stone(p, k); return mix(v, smoothstep(s - hard, s + hard, v), i == 3 ? .72 : .26) * smoothstep(0., .05, v) * (.93 + .07 * noise(p * .25 + k)); }
    void main() {
      vec2 p = gl_FragCoord.xy / fine; vec3 paper = vec3(.957, .925, .842) * (.985 + .025 * fbm(p * .5)) - .02 * smoothstep(.72, .9, noise(p * vec2(.5, 2.4)));
      vec3 c = paper; c *= mix(vec3(1), vec3(.985, .845, .30), ink(p, 2, vec2(.35, -.2), 1., .42)); c *= mix(vec3(1), vec3(.86, .36, .31), ink(p, 1, vec2(-.42, .25), 2., .34)); c *= mix(vec3(1), vec3(.33, .57, .70), ink(p, 0, vec2(.25, .5), 3., .34)); c *= mix(vec3(1), vec3(.23, .19, .17), ink(p, 3, vec2(0), 4., .2)); colour = vec4(c, 1);
    }`;

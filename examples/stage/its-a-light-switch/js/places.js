// ---------------------------------------------------------------- screens in a dark room: what is on the sheet `G` shines, on the floor too
const SCREENS = `#version 300 es
precision highp float; precision highp int; out vec4 o; uniform vec2 R; uniform vec3 eye, at; uniform vec4 lens; uniform float on, seed; uniform sampler2D sheet;
uint mixed(uvec2 q){ q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
float h1(vec2 p){ return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
vec3 look(vec2 p, float l){ vec2 u = vec2(p.x / ${TALL ? "2.0" : "3.2"} + .5, 1. - p.y / ${TALL ? "3.55" : "1.8"}); vec2 e = max(abs(u - .5) - .5, 0.); u = clamp(u, .002, .998); vec3 c = textureLod(sheet, u, l).rgb; if (l > .5) { vec2 g = exp2(l) / vec2(${X}, ${Y}); c *= 4.; for (float x = -1.; x < 2.; x += 2.) { c += 2. * textureLod(sheet, u + g * vec2(x, 0), l).rgb + 2. * textureLod(sheet, u + g * vec2(0, x), l).rgb; for (float y = -1.; y < 2.; y += 2.) c += textureLod(sheet, u + g * vec2(x, y), l).rgb; } c /= 16.; } c = pow(c, vec3(2.2)); return c * exp(-dot(e, e) * 60.) * (l < .5 && max(e.x, e.y) > 0. ? 0. : 1.); }
void main(){ vec3 f = normalize(at - eye), r = normalize(cross(f, vec3(0, 1, 0))), u = cross(r, f); vec3 sum = vec3(0); float fl = 1. / tan(lens.x * .5);
  for (int s = 0; s < 4; s++) { vec2 j = vec2(s & 1, s >> 1) * .5 - .25, uv = (gl_FragCoord.xy + j - .5 * R) / min(R.x, R.y) * 2.; float c0 = cos(lens.y), s0 = sin(lens.y); uv = mat2(c0, -s0, s0, c0) * uv; vec3 d = normalize(f * fl + r * uv.x + u * uv.y);
    float t = -eye.z / d.z; vec3 p = eye + d * t; vec3 c = vec3(0);
    if (t > 0. && p.y > 0.) { c = look(p.xy, 0.) * 1.7; for (float l = 5.; l < 9.; l++) c += look(p.xy, l) * .035; }
    else if (d.y < 0.) { float tf = -eye.y / d.y; vec3 q = eye + d * tf; float rough = h1(q.xz * 260.) - .5; vec3 e = reflect(d, normalize(vec3(rough * .012, 1, rough * .02))); float tb = -q.z / e.z; if (tb > 0.) { vec3 b = q + e * tb; float l = clamp(1.6 + log2(1. + q.z * 5.), 0., 6.); c = look(b.xy, l) * (.10 + .55 * pow(1. - max(-d.y, 0.), 4.)); }
      c += look(vec2(q.x, .3), 7.) * .05 / (1. + q.z * q.z); }
    sum += c; }
  o = vec4(sum / 4. * on, 1); }`;
// ---------------------------------------------------------------- a town at night: blocks, windows, and who is still in
const TOWN = `#version 300 es
precision highp float; precision highp int; out vec4 o; uniform vec2 R; uniform vec3 eye, at; uniform vec4 lens; uniform float seed, late, dave, stars, dusk; uniform vec4 wave; // late: how many work; wave: 0 floors from the top, 1 a ring from the middle; how far
uint mixed(uvec2 q){ q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
float h1(vec2 p){ return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
float noise(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
float tall(vec2 c){ if (c == vec2(0)) return 11.; float m = exp(-dot(c, c) * .012); return 1.2 + h1(c + 3.) * (2.2 + 6.5 * m * h1(c + 9.)); }
float starry = 1.;
vec3 heaven(vec3 d){ vec3 c = mix(vec3(.007, .011, .026), vec3(.001, .002, .008), clamp(d.y * 2., 0., 1.)); c = mix(c, mix(vec3(.30, .12, .10), vec3(.012, .026, .085), pow(clamp(d.y * 4.5, 0., 1.), .5)), dusk);
  if (stars * starry > 0.) { vec2 q = vec2(atan(d.x, -d.z), asin(d.y)) * 90.; vec2 i = floor(q); float k = h1(i); vec2 w = fract(q) - .2 - .6 * vec2(h1(i + 5.), h1(i + 8.)); c += stars * step(.80, k) * smoothstep(.10, .0, length(w)) * pow(h1(i + 2.), 3.) * vec3(.9, .95, 1.1) * 3.;
    float mw = exp(-pow((d.y - .35 - d.x * .45) * 4., 2.)); c += stars * mw * pow(noise(q * .06 + 7.) * .5 + noise(q * .17) * .3 + noise(q * .45) * .2, 2.) * vec3(.09, .085, .13); }
  return c; }
vec3 haze(vec3 d){ starry = 0.; vec3 c = heaven(vec3(d.x, .03, d.z)); starry = 1.; return c; }
vec3 gleam(vec3 d){ starry = 0.; vec3 c = heaven(d); starry = 1.; return c; }
vec4 windows(vec3 p, vec3 n, vec2 cell){ vec2 q = abs(n.x) > .5 ? vec2(p.z, p.y) : vec2(p.x, p.y); q *= vec2(7., 5.); vec2 i = floor(q), f = fract(q); float face = n.x * 3. + n.z; float w = smoothstep(.10, .15, f.x) * smoothstep(.90, .85, f.x) * smoothstep(.16, .22, f.y) * smoothstep(.86, .80, f.y);
  float k = h1(i + cell * 17. + face), top = tall(cell); float on = step(k, late);
  if (wave.x < .5) on *= step(p.y, top * (1. - wave.y / 12.)); else on *= step(0., length(cell) - wave.y + h1(cell) * 1.5) * mix(1., .55, smoothstep(6., 30., length(cell)));
  bool his = dave > 0. && cell == vec2(0) && n.z > .5 && i == vec2(1., 42.); if (his) on = dave;
  vec3 c = mix(vec3(1.0, .62, .28), mix(vec3(1.0, .80, .52), vec3(.72, .86, 1.0), step(.8, h1(i + 71.))), h1(i * 3. + cell)); float b = .5 + .9 * h1(i + 31. + cell);
  c *= .62 + .5 * f.y; if (his) { c = vec3(1., .66, .32) * (.22 + .42 * smoothstep(1.1, .1, length(f - vec2(.62, .95)))); b = 1.3; vec2 g = (f - vec2(.42, .16)) * vec2(1., 1.4); float me = min(length((g - vec2(0, .43)) * vec2(1.12, 1.)) - .075, length(max(abs(g - vec2(0, .16)) - vec2(.07, .10), 0.)) - .06); me = min(me, max(abs(g.y - .17) - .02, abs(g.x - .1) - .42)); me = min(me, max(abs(g.x - .27) - .012, abs(g.y - .30) - .14)); c *= mix(.05, 1., smoothstep(-.006, .006, me)); c += vec3(.4, .7, 1.) * .35 * smoothstep(.05, .0, abs(g.x - .245)) * step(abs(g.y - .3), .12); }
  return vec4(c * b * on, w); }
void main(){ vec3 f = normalize(at - eye), r = normalize(cross(f, vec3(0, 1, 0))), u = cross(r, f); vec3 sum = vec3(0); float fl = 1. / tan(lens.x * .5);
  for (int s = 0; s < 4; s++) { vec2 j = vec2(s & 1, s >> 1) * .5 - .25, uv = (gl_FragCoord.xy + j - .5 * R) / min(R.x, R.y) * 2.; vec3 d = normalize(f * fl + r * uv.x + u * uv.y);
    // walk from block to block; each stands in the middle of a square of 1.9
    float S = 1.9; vec3 p = eye; vec2 c = floor(p.xz / S + .5), st = sign(d.xz), inv = 1. / max(abs(d.xz), 1e-5); vec2 tm = ((c + st * .5) * S - p.xz) / d.xz; float t = 0.; vec3 col = vec3(0); bool hit = false; vec3 n = vec3(0);
    for (int i = 0; i < 70; i++) { float H = tall(c), hw = .5 + .22 * step(.4, h1(c + 1.)); if (c == vec2(0)) hw = .72; vec3 b = vec3(hw, H, hw), ro = eye - vec3(c.x * S, 0, c.y * S), m = 1. / d, k = abs(m) * b, t1 = -m * ro - k, t2 = -m * ro + k; float a = max(max(t1.x, t1.y), t1.z), z = min(min(t2.x, t2.y), t2.z);
      if (a < z && a > 0.) { t = a; n = -sign(d) * step(t1.yzx, t1.xyz) * step(t1.zxy, t1.xyz); hit = true; break; }
      if (tm.x < tm.y) { t = tm.x; c.x += st.x; tm.x += S * inv.x; } else { t = tm.y; c.y += st.y; tm.y += S * inv.y; } if (eye.y + d.y * t > 13. && d.y > 0.) break; }
    float g = d.y < 0. ? -eye.y / d.y : 1e9; vec3 sk = heaven(d);
    if (hit && t < g) { vec3 q = eye + d * t, lp = q - vec3(c.x * S, 0, c.y * S); vec3 base = vec3(.012, .014, .022) * (.6 + .4 * h1(c)) + dusk * vec3(.022, .024, .040) * (.4 + max(n.x, 0.)); if (n.y > .5) col = base * .8; else { vec4 w = windows(lp + vec3(n.x == 0. ? 0. : 0., 0, 0), n, c); vec3 gl = base * .5 + gleam(reflect(d, n)) * (.10 + .6 * pow(1. - max(-dot(d, n), 0.), 5.)); col = mix(base, gl + w.rgb * 1.5, w.a); } col = mix(col, haze(d), 1. - exp(-t * .011)); }
    else if (g < 200.) { vec3 q = eye + d * g; vec2 e = abs(fract(q.xz / S) - .5); float road = smoothstep(.10, .0, .5 - max(.5 - e.x, .5 - e.y) - .0); float str = 1.; if (wave.x > .5) str = smoothstep(0., .4, length(q.xz / S) - wave.y); else str = 1. - step(.01, dave) * .9; str *= (1. - stars) * step(dave, .01); col = vec3(.006, .007, .011) + str * vec3(1., .5, .16) * .10 * (.5 + noise(q.xz * 9.)); col = mix(col, haze(d), 1. - exp(-g * .011)); }
    else col = sk;
    sum += min(col, vec3(4)); }
  o = vec4(sum / 4., 1); }`;
// ---------------------------------------------------------------- mountains, a lake and the sea, with the switch standing in them, as tall as a house
const LAND = HEAD + `
uniform float day, sea, size, now; uniform vec3 foot, sun;
float noise(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
float ground(vec2 p, int n){ if (sea > .5) return -1. + .0 * p.x; float a = 0., b = 1., s = 0.; vec2 q = p * .055 + 3.7; for (int i = 0; i < n; i++) { float k = 1. - abs(noise(q) * 2. - 1.); a += b * k * k * (i > 0 ? .4 + .6 * s : 1.); s = k; b *= .47; q = mat2(1.6, 1.2, -1.2, 1.6) * q + 1.3; } float far = smoothstep(9., 46., length(p - vec2(0, 4.))); return a * (far * 11.5 + .35) - .75 - .5 * (1. - far); }
vec2 stand(vec3 p){ vec3 q = (p - foot) / size; q.y -= .5; q.z += .02; float b = length(max(abs(q) - vec3(.5, .8, .3), 0.)); if (b > .2) return vec2(b * size, 1.); vec2 d = thing(q); d.x = max(d.x, -q.z - .03); return vec2(d.x * size, d.y); }
float starry = 1.;
vec3 heaven(vec3 d){ float y = max(d.y, 0.); vec3 c = mix(sea > .5 ? vec3(1.15, .62, .34) : vec3(.62, .74, .86), sea > .5 ? vec3(.20, .30, .52) : vec3(.10, .24, .52), pow(clamp(y * (sea > .5 ? 2.1 : 1.8), 0., 1.), .6)); float sd = max(dot(d, sun), 0.);
  c += vec3(1., .72, .42) * (pow(sd, 6.) * .28 + pow(sd, 90.) * .7) + vec3(1., .85, .6) * smoothstep(.9994, .9997, sd) * 9.; vec2 cl = d.xz / (d.y + .12); float k = smoothstep(.52, .86, noise(cl * 1.3 + 4.) * .6 + noise(cl * 3.1) * .28 + noise(cl * 7.) * .14); c = mix(c, sea > .5 ? vec3(1.3, .62, .42) : vec3(1.), k * .6 * smoothstep(.0, .12, d.y));
  vec3 z = mix(vec3(.020, .034, .072), vec3(.002, .004, .014), pow(clamp(y * 1.8, 0., 1.), .6)); vec2 q = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1., 1.))) * 85.; vec2 i = floor(q); vec2 w = fract(q) - .2 - .6 * vec2(h1(i + 5.), h1(i + 8.)); z += starry * step(.72, h1(i)) * smoothstep(.11, .0, length(w)) * pow(h1(i + 2.), 3.) * vec3(.9, .95, 1.1) * 4.;
  q *= .6; float mw = exp(-pow((d.y - .30 + d.x * .5) * 4.2, 2.)); z += starry * mw * pow(noise(q * .10 + 7.) * .5 + noise(q * .27) * .3 + noise(q * .7) * .2, 2.) * vec3(.13, .12, .19); 
  return mix(z, c, day); }
vec3 surface(vec3 p, vec3 d, float t, vec3 L){ vec2 e = vec2(.012 + t * .0016, 0); vec3 n = normalize(vec3(ground(p.xz - e.xy, 8) - ground(p.xz + e.xy, 8), 2. * e.x, ground(p.xz - e.yx, 8) - ground(p.xz + e.yx, 8))); float k = noise(p.xz * 2.3) * .5 + noise(p.xz * 9.) * .5;
  vec3 rock = mix(vec3(.20, .17, .15), vec3(.34, .30, .27), k), grass = mix(vec3(.07, .11, .03), vec3(.17, .19, .06), k); float snow = smoothstep(4.6, 7., p.y + k * 2.) * smoothstep(.45, .75, n.y); vec3 a = mix(rock, grass, smoothstep(.72, .90, n.y) * smoothstep(4.5, 1.5, p.y)); a = mix(a, vec3(.88), snow);
  float s = 1.; if (dot(n, L) > 0.) { float q = .3; for (int i = 0; i < 14; i++) { vec3 z = p + L * q; float h = z.y - ground(z.xz, 4); s = min(s, .5 + 3. * h / q); if (s < 0.) break; q += .25 + q * .30; } s = clamp(s, 0., 1.); }
  vec3 lit = vec3(3.3, 2.8, 2.2) * max(dot(n, L), 0.) * s + vec3(.34, .46, .66) * (.55 + .45 * n.y), dark = vec3(.050, .068, .115) * (.35 + max(dot(n, normalize(vec3(-.4, .7, .5))), 0.)); return a * mix(dark, lit, day); }
vec3 gleam(vec3 d){ starry = 0.; vec3 c = heaven(d); starry = 1.; return c; }
vec3 far(vec3 c, vec3 d, float t){ return mix(c, gleam(normalize(vec3(d.x, .015, d.z))) * mix(.8, .95, day), 1. - exp(-t * (sea > .5 ? .012 : .0085))); }
vec3 world(vec3 O, vec3 d, int steps, bool mirror){ // land and sky
  float t = .05; bool hit = false; if (sea < .5) for (int i = 0; i < steps; i++) { vec3 p = O + d * t; float h = p.y - ground(p.xz, t > 40. ? 5 : 6); if (h < .002 * t) { hit = true; break; } t += h * .42 + .002 * t; if (t > 130. || p.y > 13.) break; }
  return hit ? far(surface(O + d * t, d, t, sun), d, t) : heaven(d); }
vec2 find(vec3 O, vec3 d, float far){ float t = 0.; vec2 m = vec2(1, 0); for (int i = 0; i < 70; i++) { m = stand(O + d * t); if (m.x < .0006 * (1. + t)) return vec2(t, m.y); t += m.x * .92; if (t > far) break; } return vec2(1e9, 0); }
vec3 lacquer(vec3 p, vec3 d, float id){ vec2 e = vec2(.0012 * size, 0); vec3 n = normalize(vec3(stand(p + e.xyy).x - stand(p - e.xyy).x, stand(p + e.yxy).x - stand(p - e.yxy).x, stand(p + e.yyx).x - stand(p - e.yyx).x)); float s = 1., q = .02 * size; for (int i = 0; i < 26; i++) { float h = stand(p + n * .004 * size + sun * q).x; s = min(s, .5 + 7. * h / q); if (s < 0. || q > 2. * size) break; q += clamp(h, .01 * size, .2 * size); } s = clamp(s, 0., 1.);
  vec3 a = id > 1.5 && id < 2.5 ? vec3(.3) : vec3(.82, .80, .76); float ao = clamp(.4 + .6 * stand(p + n * .08 * size).x / (.08 * size), 0., 1.); vec3 lit = vec3(3.0, 2.5, 1.95) * max(dot(n, sun), 0.) * s + vec3(.36, .46, .62) * (.6 + .4 * n.y) * ao, dark = vec3(.055, .075, .125) * (.35 + max(dot(n, normalize(vec3(-.4, .7, .5))), 0.)) * ao; float fr = .04 + .7 * pow(1. - max(dot(n, -d), 0.), 5.); return a * mix(dark, lit, day) * .8 + gleam(normalize(abs(reflect(d, n)) * vec3(1) * vec3(sign(reflect(d, n).x), 1, sign(reflect(d, n).z)))) * fr * ao; }
void main(){ vec3 sum = vec3(0); float fl = 1. / tan(lens.x * .5); vec3 f = normalize(at - eye), r = normalize(cross(f, vec3(0, 1, 0))), u = cross(r, f); int N = int(spp);
  for (int s = 0; s < N; s++) { vec2 j = fract(vec2(.5 + float(s) * .7549, .5 + float(s) * .5698)) - .5, uv = (gl_FragCoord.xy + j - .5 * R) / min(R.x, R.y) * 2.; vec3 d = normalize(f * fl + r * uv.x + u * uv.y); vec3 c;
    float level = sea > .5 ? 0. : -.35, tw = d.y < 0. ? (level - eye.y) / d.y : 1e9; vec2 b = find(eye, d, min(tw, 60.)); vec3 q = eye + d * tw;
    if (b.x < tw && (sea > .5 || eye.y + d.y * b.x > ground((eye + d * b.x).xz, 6))) c = far(lacquer(eye + d * b.x, d, b.y), d, b.x);
    else if (tw < 400. && (sea > .5 || ground(q.xz, 6) < level)) { float a = sea > .5 ? .055 : .010, k = 1. / (1. + tw * .05); vec2 w = q.xz * (sea > .5 ? vec2(.9, 2.4) : vec2(2., 5.)); float g = now; vec2 g1 = vec2(noise(w + g) - noise(w + vec2(.4, 0) + g), noise(w + g) - noise(w + vec2(0, .4) + g)) + .6 * vec2(noise(w * 2.7 - g) - noise(w * 2.7 + vec2(.4, 0) - g), noise(w * 2.7 - g) - noise(w * 2.7 + vec2(0, .4) - g)) + .4 * vec2(noise(w * 7. + g * 2.) - .5, noise(w * 7. + 9. - g * 2.) - .5);
      vec3 n = normalize(vec3(g1.x * a * 2., mix(.35, 1., k) , g1.y * a * 3.)), e = reflect(d, n); e.y = abs(e.y); vec2 z = find(q, e, 12.); vec3 m = z.x < 1e8 ? lacquer(q + e * z.x, e, z.y) : world(q, e, 60, true); float fr = .04 + .96 * pow(1. - max(dot(n, -d), 0.), 5.); c = mix(mix(vec3(.004, .010, .018), vec3(.02, .07, .09), day), m, clamp(fr * 1.05 + .12, 0., 1.)); c = far(c, d, sea > .5 ? tw * .5 : tw * .3); }
    else c = world(eye, d, 130, false);
    sum += min(c, vec3(6)); }
  o = vec4(sum / float(N), 1); }`;

// The engraved world: a hall of columns with a statue (any picture from assets/reliefs) on a pedestal, first as light and form, then cut into lines of blue ink.
const HALL = program(`
uniform sampler2D thing; uniform vec3 eye, right, up, look, sun; uniform float zoom, tall, turn, hasPed, wide; uniform vec4 stat; out vec4 o;
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float id;
float map(vec3 p) {
  float d = p.y; id = 0.; vec3 q = p; q.x = abs(q.x) - 2.5; float k = clamp(floor((q.z + 1.3) / 2.6), -5., 2.); q.z -= k * 2.6; float x2 = q.x; if (wide > .5) { float m = clamp(floor((q.x + 1.3) / 2.6), 0., 3.); q.x -= m * 2.6; }
  float a = atan(q.z, q.x), r = length(q.xz), R = .43 - .06 * smoothstep(.5, 5.2, p.y), flute = .028 * abs(sin(a * 10.)); float c = max(r - R + flute * smoothstep(.5, .7, p.y) * smoothstep(5.05, 4.9, p.y), p.y - 5.2); 
  c = min(c, max(length(vec2(r - .43, p.y - .42)) - .10, 0.) ); c = min(c, box(q - vec3(0, .16, 0), vec3(.62, .17, .62), .02)); c = min(c, length(vec2(r - .36, p.y - 5.08)) - .09); c = min(c, box(q - vec3(0, 5.34, 0), vec3(.6, .14, .6), .02)); if (c < d) { d = c; id = 1.; }
  float b = box(vec3(q.x, p.y - 5.86, p.z + 5.), vec3(.55, .38, 12.), .02); b = min(b, box(vec3(q.x, p.y - 6.3, p.z + 5.), vec3(.75, .10, 12.), .02)); if (b < d) { d = b; id = 2.; }
  if (hasPed > .5) { vec3 e = p - vec3(stat.x, 0, stat.z); float g = box(e - vec3(0, .10, 0), vec3(1.0, .11, .8), .01); g = min(g, box(e - vec3(0, .26, 0), vec3(.86, .07, .68), .02)); g = min(g, box(e - vec3(0, .78, 0), vec3(.70, .50, .54), .01)); g = max(g, -box(e - vec3(0, .78, .56), vec3(.54, .34, .05), .01)); g = min(g, box(e - vec3(0, 1.33, 0), vec3(.84, .07, .66), .02)); if (g < d) { d = g; id = 3.; } }
  float w = p.z + 13.5; if (w < d) { d = w; id = 4.; } return d; }
vec3 nor(vec3 p) { vec2 e = vec2(.002, 0); float d = map(p); return normalize(vec3(map(p + e.xyy) - d, map(p + e.yxy) - d, map(p + e.yyx) - d)); }
void main() {
  vec2 s = (gl_FragCoord.xy - vec2(${X / 2}., ${Y / 2}.)) / ${S}.; vec3 rd = normalize(look * zoom + right * s.x + up * s.y), ro = eye; float t = .05; bool hit = false; for (int i = 0; i < 110; i++) { float d = map(ro + rd * t); if (d < .001 * t) { hit = true; break; } t += d * .85; if (t > 34.) break; }
  float lum = 1., bulge = 0., deep = 1., kind = 0.; if (hit) { vec3 p = ro + rd * t; map(p); float me = id; vec3 n = nor(p); vec3 l = normalize(sun); float sh = 1., u = .06; for (int i = 0; i < 26; i++) { float d = map(p + n * .01 + l * u); sh = min(sh, 7. * d / u); u += clamp(d, .05, .5); if (sh < .01 || u > 9.) break; } sh = clamp(sh, 0., 1.);
    float ao = clamp(.35 + .65 * map(p + n * .35) / .35, 0., 1.); lum = (.16 + .84 * max(0., dot(n, l)) * sh + .16 * max(0., dot(n, normalize(vec3(.8, .3, .6))))) * ao; if (me == 0.) { vec2 g = abs(fract(p.xz / 1.3) - .5); lum *= .97 - .45 * smoothstep(.485, .498, max(g.x, g.y)); } if (me == 4.) lum = .92; 
    bulge = me == 1. ? n.z * .30 : me == 0. ? p.z * .4 : n.x * .3 + n.y * .2; deep = t; kind = me + 1.; lum = mix(lum, .97, smoothstep(5., 17., t)); }
  // the statue is a flat picture that knows its form
  if (stat.w > 0.) { float ts = (stat.z - ro.z) / rd.z; vec3 p = ro + rd * ts; vec2 q = (p.xy - vec2(stat.x, 1.40)) / stat.w; q.x = q.x / turn + .5; q.y = (q.y + .02) / 1.; if (ts > 0. && (!hit || ts < t + .6) && all(greaterThan(q, vec2(0))) && all(lessThan(q, vec2(1)))) { vec4 a = textureLod(thing, q, .4); if (a.a > .5) { vec3 n = vec3(a.xy * 2. - 1., 0); n.z = sqrt(max(0., 1. - dot(n.xy, n.xy))); n.x *= sign(turn); vec3 l = normalize(sun); float h = textureLod(thing, q, 4.).b / max(.1, textureLod(thing, q, 4.).a); lum = .10 + .82 * max(0., dot(n, l)) + .10 * max(0., dot(n, normalize(vec3(.9, .1, .3)))); lum *= 1. - clamp((h - a.b) * 1.6, 0., .6); bulge = a.b * .34 + n.y * .10; deep = ts; kind = 9.; } } }
  o = vec4(lum, bulge, deep, kind); }`);
const CUT = program(`
uniform sampler2D form; uniform float seed, fine, draw, ground; uniform vec3 ink, sheet; out vec4 o;
vec4 at(vec2 p) { return textureLod(form, p / vec2(${X}., ${Y}.), 0.); }
float cut(float phase, float w) { float d = abs(fract(phase) - .5), a = fwidth(phase); a = min(a, .5); return 1. - smoothstep(w * .5 - a * .7, w * .5 + a * .7, d); }
void main() {
  vec2 p = gl_FragCoord.xy; vec2 wob = (vec2(noise(p * .012), noise(p * .012 + 9.)) - .5) * 3.; vec4 g = at(p + wob * .4); float dark = 1. - clamp(g.r, 0., 1.); 
  float f = fine, ph = (p.y + wob.y) * f + g.g * 9.; float a = 0.; if (fwidth(ph) > .9) ph = p.y * f; a = cut(ph, smoothstep(.10, .85, dark) * .80); vec2 r = mat2(.5, .866, -.866, .5) * p; a = max(a, cut(r.y * f * 1.05 + g.g * 5., smoothstep(.50, 1., dark) * .72)); r = mat2(.6, -.8, .8, .6) * p; a = max(a, cut(r.y * f * 1.02, smoothstep(.72, 1.1, dark) * .6)); a *= mix(.55, 1., smoothstep(14., 4., g.b)) + (g.a == 9. ? .3 : 0.);
  float e = 0.; for (int i = 0; i < 4; i++) { vec2 d = vec2(i == 0 ? 1.5 : i == 1 ? -1.5 : 0., i == 2 ? 1.5 : i == 3 ? -1.5 : 0.); vec4 q = at(p + d); e = max(e, max(abs(q.b - g.b) > .10 + g.b * .05 ? 1. : 0., q.a != g.a ? 1. : 0.)); } a = max(a, e * mix(.45, .95, smoothstep(12., 3., g.b)));
  a *= .82 + .3 * noise(p * .35); float edge = draw; vec2 c = p / vec2(${X}., ${Y}.) - .5; float grow = length(c * vec2(1.5, 1.)) + .25 * (fbm(p * .006) - .5); a *= 1. - smoothstep(draw - .06, draw + .02, grow);
  float fib = fbm(p * vec2(.02, .05)) * .5 + fbm(p * .5) * .5; vec3 col = sheet * (.965 + .07 * (fib - .5)); col *= 1. - .22 * dot(c, c) * 1.4; col = mix(col, ink, clamp(a, 0., 1.) * .94); col += (hash(p + seed * 31.) - .5) * .012; o = vec4(col, 1); }`);
const FORM = texture(3, X, Y, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, false), FORM_F = target(FORM), STATUE = {}; let unit = 4;
gl.activeTexture(gl.TEXTURE3); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
const tone = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const statue = (n) => { if (STATUE[n] === undefined) { STATUE[n] = unit++; texture(STATUE[n], 1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE); picture(STATUE[n], RELIEF[n]); } return STATUE[n]; };
function temple({ of = "chair", eye, at, fov = 40, roll = 0, size = 2, x = 0, z = 0, turn = 1, sun = [-.6, .75, .7], fine = .16, draw = 3, wide = 1, seed = 0, pedestal = 1 }) {
  use(HALL, { thing: { tex: statue(of) }, ...aim(eye, at, roll), zoom: 1 / Math.tan(rad(fov) / 2), sun, stat: [x, 0, z, size], turn, hasPed: pedestal, wide }, X, Y, FORM_F); paint();
  use(CUT, { form: { tex: 3 }, seed, fine, draw, ink: tone(INK), sheet: tone(SHEET) }); paint();
}

// ---------------------------------------------------------------- the lump, and everything it can be

// Every thing is a formula that says how far a point is from it, and what colour it is there. Two of them mixed are
// something in between, which is all the magic there is: no models, no footage.
const lumpCanvas = document.getElementById("lump"), gl = lumpCanvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
const VERTEX = `#version 300 es
in vec2 corner; uniform vec4 frame; out vec2 at; void main() { at = corner; vec2 p = frame.xy + corner * frame.zw; gl_Position = vec4(p.x / 960. - 1., 1. - p.y / 540., 0, 1); }`;
const FRAGMENT = `#version 300 es
precision highp float; in vec2 at; out vec4 color;
uniform int A, B; uniform float mixAB, puff, yaw, twist, squash, roll, hover, px, flatShade, lids, wag; uniform vec3 shadeColor;
const vec3 CREAM = vec3(.97, .93, .86), INKY = vec3(.075, .07, .11);
mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, s, -s, c); }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float rod(vec3 p, float h, float r, float e) { vec2 d = vec2(length(p.xz) - r + e, abs(p.y) - h + e); return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - e; }
float cap(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, e = b - a; return length(q - e * clamp(dot(q, e) / dot(e, e), 0., 1.)) - r; }
float taper(vec3 p, vec3 a, vec3 b, float r, float s) { vec3 q = p - a, e = b - a; float h = clamp(dot(q, e) / dot(e, e), 0., 1.); return length(q - e * h) - mix(r, s, h); }
float ring(vec3 p, float R, float r) { return length(vec2(length(p.xy) - R, p.z)) - r; }
float egg(vec3 p, vec3 r) { float k = length(p / r), l = length(p / (r * r)); return k * (k - 1.) / max(l, .001); }
// o: distance, colour. A part is added with a soft seam as wide as k.
void put(inout vec4 o, float d, vec3 c, float k) { float h = clamp(.5 + .5 * (o.x - d) / k, 0., 1.); o = vec4(mix(o.x, d, h) - k * h * (1. - h), mix(o.yzw, c, h)); }
void dye(inout vec4 o, float d, vec3 c) { o.yzw = mix(o.yzw, c, smoothstep(.008, -.008, d)); }

vec4 bubble(vec3 p) { vec4 o = vec4(box(p - vec3(0, 1.12, 0), vec3(1.62, .56, .2), .19), CREAM); put(o, taper(p, vec3(-.95, .72, 0), vec3(-1.28, .13, 0), .2, .05), CREAM, .16); return o; }
vec4 van(vec3 p) {
  vec3 Y = vec3(1., .74, .13), D = vec3(.12, .13, .2); vec3 q = p - vec3(-.32, 1.02, 0); vec4 o = vec4(box(q, vec3(.95, .68, .56), .12), CREAM); dye(o, abs(p.y - .78) - .13, Y);
  vec3 c = p - vec3(.93, .74, 0); float cab = box(c, vec3(.42, .46, .54), .13); cab = max(cab, dot(c - vec3(.34, .24, 0), normalize(vec3(.86, .5, 0)))) ; put(o, cab, Y, .02);
  dye(o, max(box(p - vec3(1.05, .98, 0), vec3(.17, .15, 1.), .05), .5 - abs(p.z)), D); dye(o, max(box(p - vec3(1.35, .99, 0), vec3(.26, .15, .42), .05), 1.1 - p.x), D);
  put(o, box(p - vec3(1.33, .36, 0), vec3(.08, .07, .5), .05), D, .02); put(o, length(vec3(p.x - 1.33, p.y - .58, abs(p.z) - .38)) - .085, vec3(1., .96, .8), .015);
  vec3 w = vec3(abs(p.x - .22) - .73, p.y - .31, abs(p.z) - .47); float t = rod(w.xzy, .13, .31, .06); o.x = max(o.x, -(length(w.xy) - .36)); put(o, t, D, .01); put(o, rod(w.xzy - vec3(0, .1, 0), .06, .14, .03), CREAM, .01); return o; }
vec4 carton(vec3 p) {
  vec3 K = vec3(.80, .56, .33), L = vec3(.87, .65, .42); vec3 q = p - vec3(0, .62, 0); float d = box(q, vec3(.86, .6, .66), .035); d = max(d, -box(q - vec3(0, .3, 0), vec3(.8, .7, .6), .02)); vec4 o = vec4(d, K);
  vec3 f = p - vec3(0, 1.2, 0); f.x = abs(f.x) - .84; f.xy = rot(-.62) * f.xy; put(o, box(f - vec3(.27, 0, 0), vec3(.28, .025, .62), .02), L, .02); f = p - vec3(0, 1.2, 0); f.z = abs(f.z) - .64; f.zy = rot(-.95) * f.zy; put(o, box(f - vec3(0, 0, .22), vec3(.8, .025, .24), .02), L, .02);
  dye(o, max(abs(p.x) - .13, p.z < .6 ? 1. : p.y > .5 ? -1. : .5 - p.y), vec3(.93, .80, .60)); put(o, egg(p - vec3(-.32, 1.18, -.1), vec3(.3, .36, .3)), vec3(.95, .42, .36), .02); put(o, cap(p, vec3(.38, .9, .08), vec3(.52, 1.62, .02), .055), vec3(.35, .5, .9), .02); vec3 u = p - vec3(.535, 1.68, .02); u.xy = rot(.12) * u.xy; put(o, max((length(u.xz) - mix(.36, .19, clamp((u.y + .2) / .4, 0., 1.))) * .9, abs(u.y) - .2) - .02, vec3(1., .80, .25), .02); return o; }
vec4 key(vec3 p) {
  vec3 G = vec3(1., .72, .2); p.y -= .1; p.xy = rot(-.32) * (p.xy - vec2(0, .85)) + vec2(0, .85); vec4 o = vec4(ring(p - vec3(0, 1.45, 0), .34, .135), G); put(o, cap(p, vec3(0, 1.05, 0), vec3(0, .02, 0), .105), G, .1); put(o, box(p - vec3(.2, .1, 0), vec3(.2, .09, .075), .05), G, .04); put(o, box(p - vec3(.17, .4, 0), vec3(.17, .08, .075), .05), G, .04);
  vec3 q = p - vec3(-.52, 1.18, .02); put(o, ring(p - vec3(-.36, 1.5, 0), .17, .035), vec3(.8, .82, .88), .01); q.xy = rot(-.5) * q.xy; put(o, box(q - vec3(-.05, -.32, 0), vec3(.21, .34, .06), .06), vec3(.94, .27, .27), .02); return o; }
vec4 plug(vec3 p) {
  vec3 C = CREAM, M = vec3(.78, .8, .86); vec3 q = p; q.y -= 1.0; vec4 o = vec4(box(q, vec3(.5, .4, .34), .17), C); put(o, taper(p, vec3(0, .75, 0), vec3(0, .3, 0), .3, .13), C, .15); vec3 r = q - vec3(0, .58, 0); r.x = abs(r.x) - .22; put(o, box(r, vec3(.075, .3, .04), .035), M, .015);
  put(o, cap(p, vec3(0, .32, 0), vec3(0, .2, 0), .075), INKY, .04); float a = clamp(atan(-(p.z), p.x - .55) , -3.14159, 0.); vec3 g = vec3(.55 + .55 * cos(a), .085, .0 - .55 * sin(a)); put(o, length(p - g) - .075, INKY, .06); put(o, cap(p, vec3(1.1, .085, 0), vec3(1.25, .085, -.5), .075), INKY, .02); vec3 z = p - vec3(.02, 1., .345); z.xy = rot(-.35) * z.xy; float bolt = min(box(z - vec3(.05, .1, 0), vec3(.055, .15, .02), .01), box(z - vec3(-.05, -.1, 0), vec3(.055, .15, .02), .01)); put(o, min(bolt, box(z, vec3(.1, .035, .02), .01)), vec3(1., .72, .12), .015); return o; }
vec4 letterThing(vec3 p) {
  p.y -= .1; p.yz = rot(-.12) * p.yz; vec3 q = p - vec3(0, .78, 0); vec4 o = vec4(box(q, vec3(1.12, .74, .08), .07), CREAM); float v = q.y - (abs(q.x) * .74 - .22); float line = max(abs(v) - .018, .05 - q.z); o.x = max(o.x, -line * .8); dye(o, max(-v, .0 - q.z), vec3(1., .88, .74)); vec2 s = q.xy - vec2(0, -.1); float a = atan(s.y, s.x); put(o, max(length(s) - .22 - .012 * sin(a * 9.), abs(q.z - .1) - .045), vec3(.90, .20, .23), .012); put(o, max(length(s) - .13, abs(q.z - .14) - .02), vec3(.98, .36, .36), .02); return o; }
vec4 cat(vec3 p) {
  vec3 F = vec3(.20, .19, .25), W = vec3(.97, .93, .88), P = vec3(.98, .62, .60); vec4 o = vec4(egg(p - vec3(0, .55, -.05), vec3(.56, .62, .52)), F); put(o, egg(p - vec3(0, .92, .02), vec3(.36, .42, .34)), F, .2); put(o, egg(p - vec3(0, .72, .33), vec3(.24, .36, .2)), W, .06);
  vec3 h = p - vec3(0, 1.42, .1); h.xy = rot(wag * .10) * h.xy; put(o, egg(h, vec3(.50, .41, .43)), F, .08); vec3 m = h; m.x = abs(m.x); vec3 e = m - vec3(.30, .34, -.02); e.xy = rot(-.32) * e.xy; float ear = max(taper(e, vec3(0, -.08, 0), vec3(.02, .24, 0), .20, .035), -(e.z + .16)); put(o, ear, F, .05); dye(o, max(taper(e, vec3(0, -.04, .16), vec3(.02, .16, .1), .12, .02), .02 - e.z), P);
  put(o, egg(m - vec3(.09, -.13, .37), vec3(.13, .10, .10)), W, .05); put(o, egg(h - vec3(0, -.06, .465), vec3(.05, .035, .03)), P, .02); vec3 y = m - vec3(.195, .05, .375); float big = 1. + max(lids - 1., 0.) * .45; float ey = egg(y, vec3(.105, .105 * clamp(lids, .08, 1.) , .06) * big); put(o, ey, vec3(.98, .84, .28), .008); put(o, egg(y - vec3(-.012, 0, .042 * big), vec3(mix(.028, .074, clamp(lids - 1., 0., 1.)), .08 * clamp(lids, .05, 1.), .03) * big), INKY, .006); put(o, length(y - vec3(.02, .035, .07) * big) - .015, vec3(1), .004);
  put(o, taper(vec3(abs(p.x), p.yz), vec3(.15, .5, .36), vec3(.16, .1, .46), .11, .125), F, .06); put(o, egg(vec3(abs(p.x), p.yz) - vec3(.165, .09, .52), vec3(.125, .09, .14)), W, .04); put(o, egg(vec3(abs(p.x), p.yz) - vec3(.42, .2, .1), vec3(.22, .22, .34)), F, .08);
  float a = clamp(atan(p.z - .02, p.x - .05), -1.2, 1.15); vec3 g = vec3(.05 + .72 * cos(a), .11 + .05 * a * a + max(0., a - .7) * wag * .8, .02 + .66 * sin(a)); put(o, length(p - g) - .1, mix(F, W, smoothstep(.8, .95, a)), .05); return o; }
vec4 router(vec3 p) {
  vec3 B = vec3(.95, .95, .98); vec4 o = vec4(box(p - vec3(0, .22, 0), vec3(.92, .2, .56), .14), B); vec3 a = p; a.x = abs(a.x) - .68; put(o, cap(a, vec3(0, .3, -.36), vec3(.13, 1.18, -.4), .065), vec3(.22, .23, .32), .02); vec3 l = p - vec3(0, .2, .56); l.x = abs(abs(l.x) - .22) - .11; put(o, length(l) - .034, vec3(.25, .9, .55), .01);
  vec3 q = p - vec3(0, .62, 0); vec3 G = vec3(.16, .78, .52); float t = clamp(atan(q.x, q.y), -.78, .78); put(o, length(q) - .1, G, .01); for (float i = 1.; i < 4.; i++) { float R = i * .29; put(o, length(q - vec3(sin(t) * R, cos(t) * R, 0)) - .078, G, .01); } return o; }
vec4 cone(vec3 p) {
  vec3 R = vec3(1., .38, .12); vec4 o = vec4(box(p - vec3(0, .08, 0), vec3(.76, .08, .76), .06), R); float r = mix(.52, .1, clamp((p.y - .1) / 1.6, 0., 1.)); float d = max((length(p.xz) - r) * .96, abs(p.y - .9) - .8); d = d - .03; vec3 c = p.y > .58 && p.y < .86 || p.y > 1.14 && p.y < 1.38 ? CREAM : R; put(o, d, c, .05); o.x = max(o.x, -(length(p - vec3(0, 1.74, 0)) - .075)); return o; }
vec4 mug(vec3 p) {
  vec3 C = vec3(.27, .52, .95); vec3 q = p - vec3(-.12, .66, 0); float d = rod(q, .62, .6, .1); d = max(d, -rod(q - vec3(0, .26, 0), .7, .51, .08)); vec4 o = vec4(d, C); vec3 h = q - vec3(.62, .0, 0); float k = ring(h, .32, .095); k = max(k, .52 - length(q.xz)); put(o, k, C, .05); put(o, rod(q - vec3(0, .3, 0), .02, .53, .01), vec3(.36, .2, .13), .01);
  vec2 s = q.xy - vec2(0, .0); s.x = abs(s.x); float a = atan(s.x, s.y + .1) / 3.1416, l = length(s + vec2(0, .1)); float heart = l - .24 * (13. * a - 22. * a * a + 10. * a * a * a) / (6. - 5. * a) * 1.9; dye(o, max(heart, .2 - q.z), CREAM); return o; }
vec4 cactus(vec3 p) {
  vec3 G = vec3(.20, .62, .40), T = vec3(.90, .44, .28); float r = mix(.42, .56, clamp(p.y / .62, 0., 1.)); vec4 o = vec4(max(length(p.xz) - r, abs(p.y - .32) - .3) * .95 - .02, T); put(o, rod(p - vec3(0, .62, 0), .08, .62, .04), T * 1.06, .02); put(o, rod(p - vec3(0, .7, 0), .02, .5, .01), vec3(.32, .2, .16), .01);
  float a = atan(p.x, p.z), n = .012 * cos(a * 12.); put(o, cap(p, vec3(0, .7, 0), vec3(0, 1.58, 0), .30) + n, G, .02); put(o, cap(p, vec3(.2, 1.12, 0), vec3(.52, 1.14, 0), .125), G, .05); put(o, cap(p, vec3(.53, 1.14, 0), vec3(.55, 1.5, 0), .13), G, .05); put(o, cap(p, vec3(-.2, .98, 0), vec3(-.48, 1.0, 0), .11), G, .05); put(o, cap(p, vec3(-.49, 1., 0), vec3(-.51, 1.27, 0), .115), G, .05);
  vec3 f = p - vec3(.02, 1.9, .06); float b = atan(f.x, f.z); put(o, egg(f, vec3(.17 + .04 * cos(b * 5.), .09, .17 + .04 * cos(b * 5.))), vec3(1., .45, .62), .02); put(o, length(f - vec3(0, .07, 0)) - .06, vec3(1., .85, .3), .01); return o; }
vec4 pizza(vec3 p) {
  p.y -= .08; p.yz = rot(-.30) * p.yz; p.xy = rot(-.12) * p.xy; vec3 q = p - vec3(0, .1, 0); vec2 s = vec2(abs(q.x), q.y); float side = dot(s - vec2(0, 0), normalize(vec2(1., -.46))); float d = max(max(side, q.y - 1.55 + q.x * q.x * .25), abs(q.z) - .035) - .06; vec4 o = vec4(d, vec3(.93, .66, .34)); vec3 z = q - vec3(0, 0, .06); float c = max(max(side + .06, q.y - 1.42 + q.x * q.x * .25), abs(z.z) - .03) - .045; put(o, c, vec3(1., .87, .46), .03);
  put(o, length(vec3(q.x - clamp(q.x, -.70, .70), q.y - 1.62 + pow(clamp(q.x, -.70, .70), 2.) * .25, q.z)) - .14, vec3(.86, .56, .27), .05); vec3 R = vec3(.86, .22, .16); for (int i = 0; i < 4; i++) { vec2 e = i == 0 ? vec2(-.3, 1.2) : i == 1 ? vec2(.27, 1.1) : i == 2 ? vec2(-.05, .78) : vec2(.03, .40); float r = i == 3 ? .1 : .165; put(o, max(length(q.xy - e) - r, abs(q.z - .13) - .015) - .02, R, .012); }
  put(o, cap(q, vec3(.34, .86, .07), vec3(.40, .56, .07), .05), vec3(1., .87, .46), .06); return o; }
vec4 house(vec3 p) {
  vec3 R = vec3(.93, .30, .24); vec4 o = vec4(box(p - vec3(0, .55, 0), vec3(.86, .55, .62), .05), CREAM); vec3 q = p - vec3(0, 1.02, 0); float roof = max(dot(vec2(abs(q.x), q.y), normalize(vec2(.72, 1.))) - .60, -q.y); roof = max(roof, abs(q.z) - .74) - .035; float gable = max(max(dot(vec2(abs(q.x), q.y), normalize(vec2(.72, 1.))) - .54, -q.y - .1), abs(q.z) - .6); put(o, box(p - vec3(.45, 1.62, -.15), vec3(.12, .28, .13), .03), vec3(.80, .48, .38), .01); put(o, roof, R, .02); dye(o, max(gable, .6 - 1. ) + (abs(q.z) > .76 ? -1. : 1.), CREAM);
  vec3 D = vec3(.17, .42, .52); put(o, max(box(p - vec3(-.3, .36, .62), vec3(.17, .35, .035), .02), -1.), D, .008); put(o, length(p - vec3(-.19, .36, .67)) - .028, vec3(1., .8, .3), .004); vec3 w = p - vec3(.34, .60, .62); put(o, box(w, vec3(.24, .24, .04), .02), vec3(.99, .97, .93), .008); dye(o, max(max(abs(abs(w.x) - .1) - .078, abs(abs(w.y) - .1) - .078), .02 - w.z), vec3(1., .80, .32)); put(o, max(length(q.xy - vec2(0, .26)) - .14, abs(q.z - .755) - .03), vec3(1., .80, .32), .01); return o; }

vec4 thing(int k, vec3 p) { switch (k) { case 0: return bubble(p); case 1: return van(p); case 2: return carton(p); case 3: return key(p); case 4: return plug(p); case 5: return letterThing(p); case 6: return cat(p); case 7: return router(p); case 8: return cone(p); case 10: return mug(p); case 11: return cactus(p); case 12: return pizza(p); default: return house(p); } }
vec4 map(vec3 p) {
  p.y -= hover; p.xy = rot(roll) * (p.xy - vec2(0, .9)) + vec2(0, .9); float w = 1. + squash * .5; p.y /= 1. - squash; p.xz /= w; p.xz = rot(yaw + twist * (p.y - .9)) * p.xz;
  vec4 o, b; for (int i = 0; i < 2; i++) { if (i == 1 && mixAB <= .001) break; vec4 v = thing(i == 0 ? A : B, p); if (i == 0) o = v; else b = v; }
  if (mixAB > .001) { float m = mixAB; o = vec4(mix(o.x, b.x, m), mix(o.yzw, b.yzw, smoothstep(.3, .7, m))); if (puff > .001) { float s = length(p - vec3(0, .92, 0)) - .80; o.x = mix(o.x, s, puff); } }
  o.x *= (1. - abs(squash)) * mix(.92, .74, clamp(abs(twist) * .6 + puff, 0., 1.)); return o; }
float softShade(vec3 p, vec3 l) { vec3 k = p - vec3(0, .95 + hover, 0); float b = dot(k, l), e = b * b - dot(k, k) + 3.3; if (e < 0. || -b + sqrt(e) < 0.) return 1.; float s = 1., t = max(.06, -b - sqrt(e)); for (int i = 0; i < 14; i++) { float h = map(p + l * t).x; s = min(s, 7. * h / t); t += clamp(h, .05, .22); if (s < .01 || t > 4.2) break; } return clamp(s, 0., 1.); }
vec4 shot(vec2 at, out float close, out float far) { close = 0.; far = 20.;
  // The camera looks down a little. One unit is one unit at the middle of the stage.
  float pitch = .20; vec3 ro = vec3(0, .92 + sin(pitch) * 9., cos(pitch) * 9.), f = normalize(vec3(0, .92, 0) - ro), r = vec3(1, 0, 0), u = cross(r, f); vec2 s = vec2(at.x, -at.y) * 2.06; vec3 rd = normalize(f * 9. + r * s.x + u * s.y);
  float ground = -ro.y / rd.y; vec3 oc = ro - vec3(0, .95 + hover, 0); float hb = dot(oc, rd), disc = hb * hb - dot(oc, oc) + 3.45; float t = disc > 0. ? max(0., -hb - sqrt(disc)) : 99.; bool hit = false; vec4 o; float last = disc > 0. ? -hb + sqrt(disc) : 0.; o = vec4(1); float px_ = px * 9.;
  float edge = 1., was = 9.; for (int i = 0; i < 64; i++) { if (t > last) break; o = map(ro + rd * t); if (o.x < .0012) { hit = true; break; } if (o.x > was) edge = min(edge, was); was = o.x; t += o.x; } if (!hit) edge = min(edge, was); if (edge < px_ * 1.6) close = 1.;
  vec3 L = normalize(vec3(-.55, .92, .84));
  // What lies on the ground: a shadow, soft where the thing is far.
  vec3 g = ro + rd * ground; float dark = 0.; if (g.z > -3.5 && length(g.xz) < 3.4) { float s1 = softShade(g + vec3(0, .01, 0), L), ao = 1.; for (int i = 1; i < 5; i++) { float h = float(i) * .13; ao -= (length(g.xz) > 1.9 ? 0. : h - min(h, map(g + vec3(0, h, 0)).x)) * (1.5 / float(i)); } dark = 1. - (.62 + .38 * s1) * mix(.42, 1., clamp(ao, 0., 1.)); dark *= smoothstep(3.4, 2., length(g.xz)) * smoothstep(1., .8, abs(at.x)) * smoothstep(1., .9, at.y); } dark *= flatShade;
  vec4 back = vec4(shadeColor * dark, dark);
  if (!hit) return back;
  far = t; vec3 p = ro + rd * t; vec2 e = vec2(.0022, 0); vec3 n = vec3(0); for (int i = 0; i < 6; i++) { vec3 d = (i & 1) == 0 ? vec3(1) : vec3(-1); d *= i < 2 ? vec3(1, 0, 0) : i < 4 ? vec3(0, 1, 0) : vec3(0, 0, 1); n += d * map(p + d * e.x).x; } n = normalize(n); o = map(p); if (dot(-rd, n) < .30) close = 1.; vec3 base = o.yzw * o.yzw;
  float lit = max(dot(n, L), 0.), sh = lit > 0. ? softShade(p + n * .012, L) : 0., ao = 1.; for (int i = 1; i < 5; i++) { float h = float(i) * .085; ao -= (h - map(p + n * h).x) * (1.35 / float(i)); } ao = clamp(ao, 0., 1.);
  vec3 bounce = shadeColor * shadeColor; float sky = .5 + .5 * n.y; vec3 c = base * (vec3(1.62, 1.52, 1.40) * lit * sh + vec3(.60, .62, .70) * sky * ao + (bounce * 2.2 + .10) * (1. - sky) * ao * .9);
  float rimLight = pow(clamp(1. + dot(rd, n), 0., 1.), 4.); c += rimLight * .22 * ao * vec3(.9, .95, 1.);
  // One large window is what makes it look like vinyl.
  vec3 h = reflect(rd, n); vec3 wx = normalize(cross(vec3(0, 1, 0), L)), wy = cross(L, wx); float facing = dot(h, L); vec2 q = vec2(dot(h, wx), dot(h, wy)) / max(facing, .01); float window = facing > 0. ? smoothstep(.34, .24, abs(q.x)) * smoothstep(.46, .36, abs(q.y)) : 0.; float fres = .045 + .35 * pow(1. - max(dot(-rd, n), 0.), 5.); c += window * fres * 7. * mix(.3, 1., sh); c += (.35 + .65 * max(h.y, 0.)) * fres * .45 * ao;
  c = c / (1. + c * .20); c = sqrt(max(c, 0.)); return vec4(c, 1);
}
// Only where something ends is a point looked at four times; everywhere else once is enough.
void main() { float close, far, s = px * 9. / 2.06; vec4 c = vec4(0);
  // One call in a loop, not five in a row: a graphics card's compiler copies the whole scene for each call it sees.
  for (int i = 0; i < 5; i++) { vec2 o = i == 0 ? vec2(0) : i == 1 ? vec2(.375, .125) : i == 2 ? vec2(-.125, .375) : i == 3 ? vec2(-.375, -.125) : vec2(.125, -.375); float a, b; vec4 v = shot(at + o * s, a, b);
    if (i == 0) { close = a; far = b; vec4 w = fwidth(v); if (close <= .5 && fwidth(far) <= .06 && max(w.r, max(w.g, w.b)) <= .10) { c = v; break; } } else c += .25 * v; }
  color = c; }`;
const program = (() => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; })();
gl.useProgram(program); { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); const a = gl.getAttribLocation(program, "corner"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); }
const uni = Object.fromEntries(["frame", "A", "B", "mixAB", "puff", "yaw", "twist", "squash", "roll", "hover", "px", "flatShade", "shadeColor", "lids", "wag"].map((n) => [n, gl.getUniformLocation(program, n)]));
gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
const wipe = () => { gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, 1920, 1080); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
// x, y: the middle of the stage on the page; half: how many pixels the stage reaches from there (2.06 units).
function lump({ x, y, half, a, b = a, m = 0, puff = 0, yaw = 0, twist = 0, squash = 0, roll = 0, hover = 0, shade = [0, 0, 0], ground = 1, lids = 1, wag = 0 }) {
  gl.uniform4f(uni.frame, x, y, half, half); gl.uniform1i(uni.A, a); gl.uniform1i(uni.B, b); for (const [k, v] of Object.entries({ mixAB: m, puff, yaw, twist, squash, roll, hover, px: 2.06 / half / 9, flatShade: ground, lids, wag })) gl.uniform1f(uni[k], v); gl.uniform3f(uni.shadeColor, ...shade); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

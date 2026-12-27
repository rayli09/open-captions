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
vec4 bug(vec3 p) {
  vec3 R = vec3(.93, .27, .18); p.yz = rot(-.34) * (p.yz - vec2(.6, 0)) + vec2(.6, 0); vec3 q = p - vec3(0, .78, -.05); vec4 o = vec4(max(egg(q, vec3(.80, .66, .92)), -q.y - .34), R); vec3 m = vec3(abs(q.x), q.yz); dye(o, abs(q.x) - .035 - .10 * max(q.z, 0.), INKY);
  dye(o, length(m - vec3(.44, .42, .38)) - .17, INKY); dye(o, length(m - vec3(.36, .55, -.18)) - .15, INKY); dye(o, length(m - vec3(.70, .14, .05)) - .14, INKY);
  put(o, egg(p - vec3(0, .60, .74), vec3(.42, .36, .32)), INKY, .03); vec3 e = vec3(abs(p.x), p.yz) - vec3(.19, .72, .98); put(o, length(e) - .125, vec3(.98, .96, .92), .006); put(o, length(e - vec3(-.02, .01, .075)) - .072, INKY, .004); put(o, length(e - vec3(.005, .045, .135)) - .02, vec3(1), .004);
  vec3 a = vec3(abs(p.x), p.yz); put(o, cap(a, vec3(.16, .86, .80), vec3(.36, 1.26, .98), .034), INKY, .03); put(o, length(a - vec3(.38, 1.30, 1.0)) - .075, R, .02);
  for (int i = 0; i < 3; i++) { float z = float(i) * .46 - .44; put(o, cap(a, vec3(.52, .50, z), vec3(.98, .34, z * 1.35), .06), INKY, .04); put(o, cap(a, vec3(.98, .34, z * 1.35), vec3(1.10, .02, z * 1.5), .06), INKY, .02); } return o; }
vec4 card(vec3 p) {
  vec3 V = vec3(.42, .30, .93); p.y -= .12; p.yz = rot(-.16) * p.yz; p.xy = rot(-.13) * (p.xy - vec2(0, .8)); vec4 o = vec4(box(p, vec3(1.22, .77, .065), .06), V); vec2 b = p.xy - vec2(.75, -.42); dye(o, max(dot(p.xy, normalize(vec2(.55, 1.))) - .02, -dot(p.xy, normalize(vec2(.55, 1.))) - .34), V * 1.22);
  put(o, box(p - vec3(-.74, .20, .06), vec3(.21, .16, .035), .05), vec3(1., .78, .28), .01); dye(o, max(min(abs(p.x + .74) - .012, abs(p.y - .20) - .012), .09 - p.z), vec3(.72, .46, .1)); put(o, max(abs(length(b) - .15) - .055, abs(p.z - .07) - .02), CREAM, .01);
  for (int i = 0; i < 3; i++) put(o, cap(p, vec3(-.90 + float(i) * .42, -.42, .065), vec3(-.66 + float(i) * .42, -.42, .065), .038), CREAM, .008); return o; }
vec4 lockThing(vec3 p) {
  vec3 G = vec3(1., .73, .20), M = vec3(.80, .83, .90); vec4 o = vec4(box(p - vec3(0, .60, 0), vec3(.72, .58, .32), .17), G); vec3 q = p - vec3(0, 1.22, 0); float a = length(vec2(length(q.xy) - .42, q.z)) - .115; a = max(a, -q.y); vec3 l = vec3(abs(q.x) - .42, q.y + .12, q.z); a = min(a, rod(l, .15, .115, .02)); put(o, a, M, .015);
  put(o, max(length(p.xy - vec2(0, .70)) - .15, abs(p.z - .30) - .05), INKY, .01); put(o, box(p - vec3(0, .50, .30), vec3(.06, .16, .05), .03), INKY, .02); return o; }
vec4 plug(vec3 p) {
  vec3 C = CREAM, M = vec3(.78, .8, .86); vec3 q = p; q.y -= 1.0; vec4 o = vec4(box(q, vec3(.5, .4, .34), .17), C); put(o, taper(p, vec3(0, .75, 0), vec3(0, .3, 0), .3, .13), C, .15); vec3 r = q - vec3(0, .58, 0); r.x = abs(r.x) - .22; put(o, box(r, vec3(.075, .3, .04), .035), M, .015);
  put(o, cap(p, vec3(0, .32, 0), vec3(0, .2, 0), .075), INKY, .04); float a = clamp(atan(-(p.z), p.x - .55) , -3.14159, 0.); vec3 g = vec3(.55 + .55 * cos(a), .085, .0 - .55 * sin(a)); put(o, length(p - g) - .075, INKY, .06); put(o, cap(p, vec3(1.1, .085, 0), vec3(1.25, .085, -.5), .075), INKY, .02); vec3 z = p - vec3(.02, 1., .345); z.xy = rot(-.35) * z.xy; float bolt = min(box(z - vec3(.05, .1, 0), vec3(.055, .15, .02), .01), box(z - vec3(-.05, -.1, 0), vec3(.055, .15, .02), .01)); put(o, min(bolt, box(z, vec3(.1, .035, .02), .01)), vec3(1., .72, .12), .015); return o; }
vec4 letterThing(vec3 p) {
  p.y -= .1; p.yz = rot(-.12) * p.yz; vec3 q = p - vec3(0, .78, 0); vec4 o = vec4(box(q, vec3(1.12, .74, .08), .07), CREAM); float v = q.y - (abs(q.x) * .74 - .22); float line = max(abs(v) - .018, .05 - q.z); o.x = max(o.x, -line * .8); dye(o, max(-v, .0 - q.z), vec3(1., .88, .74)); vec2 s = q.xy - vec2(0, -.1); float a = atan(s.y, s.x); put(o, max(length(s) - .22 - .012 * sin(a * 9.), abs(q.z - .1) - .045), vec3(.90, .20, .23), .012); put(o, max(length(s) - .13, abs(q.z - .14) - .02), vec3(.98, .36, .36), .02); return o; }
vec4 duck(vec3 p) {
  vec3 Yl = vec3(1., .80, .12), O = vec3(1., .46, .10); vec4 o = vec4(egg(p - vec3(0, .50, -.10), vec3(.74, .50, .80)), Yl); put(o, taper(p, vec3(0, .62, -.62), vec3(0, 1.02, -1.02), .28, .07), Yl, .16); vec3 a = vec3(abs(p.x), p.yz); put(o, egg(a - vec3(.68, .60, -.18), vec3(.17, .30, .46)), Yl * vec3(1., .94, .8), .05);
  vec3 h = p - vec3(0, 1.26, .20); h.xy = rot(wag * .14) * h.xy; put(o, length(h) - .50, Yl, .12); vec3 m = vec3(abs(h.x), h.yz); put(o, egg(h - vec3(0, .50, -.05), vec3(.07, .15, .09)), Yl, .07);
  float open = max(lids - 1., 0.); put(o, egg(h - vec3(0, -.08, .56), vec3(.27, .075, .25)), O, .015); put(o, egg(h - vec3(0, -.17 - open * .07, .50), vec3(.20, .06, .20)), O * .86, .01);
  float big = 1. + open * .42; vec3 y = m - vec3(.215, .14, .40); put(o, egg(y, vec3(.125, .15 * clamp(lids, .08, 1.), .07) * big), vec3(.99, .98, .95), .006); put(o, egg(y - vec3(-.02, 0, .045 * big), vec3(mix(.066, .045, open), .085 * clamp(lids, .05, 1.), .035) * big), INKY, .004); put(o, length(y - vec3(.005, .04, .085) * big) - .018, vec3(1), .003); return o; }
vec4 camera(vec3 p) {
  vec3 N = vec3(.20, .27, .55), T = vec3(.16, .75, .72); vec4 o = vec4(box(p - vec3(0, .58, 0), vec3(.82, .46, .42), .12), N); for (int i = 0; i < 2; i++) { vec3 q = p - (i == 0 ? vec3(-.40, 1.38, 0) : vec3(.42, 1.30, 0)); float r = i == 0 ? .42 : .34; put(o, rod(q.xzy, .15, r, .05), T, .02); float a = atan(q.y, q.x), k = length(q.xy); vec2 s = vec2(k - r * .58, (fract(a / 1.2566 + .5) - .5) * 1.2566 * k); dye(o, max(length(s) - r * .20, .13 - q.z), INKY); put(o, rod((q - vec3(0, 0, .15)).xzy, .05, .06, .02), CREAM, .01); }
  put(o, rod((p - vec3(-.08, .56, .52)).xzy, .20, .34, .05), INKY, .02); put(o, rod((p - vec3(-.08, .56, .70)).xzy, .04, .29, .02), vec3(.42, .66, .98), .01); put(o, length(p - vec3(.55, .80, .43)) - .07, vec3(1., .22, .20), .01); put(o, box(p - vec3(.52, .42, .43), vec3(.17, .035, .02), .015), CREAM, .008); return o; }
vec4 watch(vec3 p) {
  vec3 R = vec3(.96, .32, .30); vec3 q = p - vec3(0, .82, 0); vec4 o = vec4(rod(q.xzy, .20, .78, .10), R); put(o, rod((q - vec3(0, 0, .17)).xzy, .06, .65, .02), CREAM, .01); put(o, rod(q - vec3(0, .90, 0), .13, .13, .04), vec3(.80, .83, .90), .02); vec3 k = q; k.xy = rot(.72) * k.xy; put(o, rod(k - vec3(0, .86, 0), .08, .10, .03), R, .02);
  float a = atan(q.x, q.y), l = length(q.xy), s = (fract(a / .5236 + .5) - .5) * .5236 * l; dye(o, max(max(abs(l - .54) - .055, abs(s) - .022), .15 - q.z), INKY); dye(o, max(max(max(l - .60, .0 - q.x), dot(q.xy, vec2(-.42, .91)) * -1. ), .15 - q.z), vec3(.98, .78, .74)); put(o, cap(q, vec3(0, 0, .25), vec3(.42, .19, .25), .035), INKY, .01); put(o, length(q - vec3(0, 0, .25)) - .07, R, .01); return o; }
vec4 globe(vec3 p) {
  vec3 q = p - vec3(0, 1.02, 0); q.xy = rot(.38) * q.xy; float l = length(q); vec3 n = q / max(l, .01); vec4 o = vec4(l - .66, vec3(.20, .52, .95)); float land = sin(n.x * 3.1 + 1.3) * sin(n.y * 3.7 + .4) + sin(n.z * 3.9 + n.x * 2.3) * .7 + sin(n.y * 6.1 - n.z * 4.3) * .28; dye(o, (.42 - land) * .16, vec3(.30, .78, .42)); dye(o, .60 - abs(n.y) * .66, CREAM);
  put(o, max(ring(q, .80, .05), -q.x - .10), vec3(1., .73, .20), .01); put(o, cap(q, vec3(0, -.84, 0), vec3(0, .84, 0), .04), vec3(1., .73, .20), .01); put(o, cap(p, vec3(.30, .28, 0), vec3(.0, .10, 0), .07), vec3(1., .73, .20), .04); put(o, rod(p - vec3(0, .07, 0), .07, .46, .05), vec3(.55, .30, .20), .03); return o; }
vec4 horn(vec3 p) {
  vec3 R = vec3(.95, .33, .27); p.y -= .90; p.xy = rot(-.24) * p.xy; float x = clamp((p.x + .75) / 1.75, 0., 1.), r = mix(.20, .74, x * x * .75 + x * .25), l = length(p.yz); vec4 o = vec4(max((l - r) * .84, abs(p.x - .125) - .86) - .03, CREAM); o.x = max(o.x, -max((l - r + .09) * .84, .35 - p.x)); dye(o, abs(p.x - .93) - .10, R); put(o, rod((p - vec3(-.86, 0, 0)).yxz, .20, .25, .07), R, .03);
  put(o, length(p - vec3(.42, 0, 0)) - .17, vec3(1., .78, .25), .03); put(o, cap(p, vec3(-.42, -.20, 0), vec3(-.52, -.78, .0), .10), INKY, .05); return o; }
vec4 cake(vec3 p) {
  vec3 S = vec3(.96, .80, .52), P = vec3(.99, .52, .60); p.xz = rot(.55) * p.xz; vec3 q = p - vec3(0, .55, -.05); float w = max(dot(vec2(abs(q.x), q.z), normalize(vec2(1., .47))) - .36, -q.z - .72); vec4 o = vec4(max(w, abs(q.y) - .45) - .05, S); dye(o, abs(q.y + .02) - .075, CREAM); dye(o, .25 - q.y, P); dye(o, q.z + .66, P);
  for (int i = 0; i < 3; i++) put(o, length(vec3(q.x - float(i - 1) * .40, q.y - .50, q.z + .52)) - .17, CREAM, .05); put(o, length(q - vec3(0, .74, -.42)) - .19, vec3(.90, .10, .16), .01); put(o, cap(q, vec3(0, .88, -.42), vec3(.12, 1.18, -.46), .025), vec3(.30, .52, .2), .02); return o; }
vec4 rocket(vec3 p) {
  vec3 R = vec3(.95, .30, .26); p.y -= .22; vec3 q = p - vec3(0, .92, 0); float y = clamp(q.y / .98, -1., 1.), r = .44 * sqrt(max(1. - pow(max(y + .15, 0.), 2.4) * .845, .0)) * mix(.80, 1., smoothstep(-1., -.2, y)); vec4 o = vec4(max((length(q.xz) - r) * .8, abs(q.y) - .84) - .05, CREAM); dye(o, .50 - q.y, R); dye(o, abs(q.y + .66) - .06, R);
  put(o, rod((q - vec3(0, .12, .43)).xzy, .06, .22, .04), vec3(.80, .83, .90), .02); put(o, rod((q - vec3(0, .12, .47)).xzy, .06, .155, .03), vec3(.30, .62, .98), .01);
  float a = atan(q.x, q.z), k = 2.0944; a = mod(a + 1.0472 + k * .5, k) - k * .5; vec3 f = vec3(sin(a) * length(q.xz), q.y, cos(a) * length(q.xz)); float fin = max(max(abs(f.x) - .045, f.z - .86 - q.y * .10), dot(f.zy - vec2(.40, -.18), normalize(vec2(.62, .60)))); fin = max(fin, -dot(f.zy - vec2(.42, -.80), normalize(vec2(.40, 1.)))); put(o, fin - .02, R, .03); put(o, rod(q - vec3(0, -1.0, 0), .08, .24, .04), INKY, .02);
  float w = .5 + .5 * wag; put(o, egg(q - vec3(0, -1.20 - .06 * w, 0), vec3(.19, .30 + .10 * w, .19)), vec3(1., .86, .30) * 1.35, .02); return o; }

vec4 thing(int k, vec3 p) { switch (k) { case 0: return bubble(p); case 1: return bug(p); case 2: return card(p); case 3: return lockThing(p); case 4: return plug(p); case 5: return letterThing(p); case 6: return duck(p); case 7: return camera(p); case 8: return watch(p); case 9: return globe(p); case 10: return horn(p); case 11: return cake(p); default: return rocket(p); } }
vec4 map(vec3 p) {
  p.y -= hover; p.xy = rot(roll) * (p.xy - vec2(0, .9)) + vec2(0, .9); float w = 1. + squash * .5; p.y /= 1. - squash; p.xz /= w; p.xz = rot(yaw + twist * (p.y - .9)) * p.xz;
  vec4 o, b; for (int i = 0; i < 2; i++) { if (i == 1 && mixAB <= .001) break; vec4 v = thing(i == 0 ? A : B, p); if (i == 0) o = v; else b = v; }
  if (mixAB > .001) { float m = mixAB; o = vec4(mix(o.x, b.x, m), mix(o.yzw, b.yzw, smoothstep(.3, .7, m))); if (puff > .001) { float s = length(p - vec3(0, .92, 0)) - .80; o.x = mix(o.x, s, puff); } }
  o.x *= (1. - abs(squash)) * mix(.92, .74, clamp(abs(twist) * .6 + puff, 0., 1.)); return o; }
float softShade(vec3 p, vec3 l) { vec3 k = p - vec3(0, .95 + hover, 0); float b = dot(k, l), e = b * b - dot(k, k) + 3.3; if (e < 0. || -b + sqrt(e) < 0.) return 1.; float s = 1., t = max(.06, -b - sqrt(e)); for (int i = 0; i < 22; i++) { float h = map(p + l * t).x; s = min(s, 7. * h / t); t += clamp(h, .05, .22); if (s < .01 || t > 4.2) break; } return clamp(s, 0., 1.); }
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

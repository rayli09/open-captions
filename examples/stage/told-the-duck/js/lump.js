// ---------------------------------------------------------------- the lump, and how it is lit

// Every thing is a formula that says how far a point is from it, and what colour it is there. Two of them mixed are
// something in between, which is all the magic there is: no models, no footage.
const Z = Math.min(1, innerWidth / SW); // a small draft is drawn small, which is much faster
const lumpCanvas = Object.assign(document.getElementById("lump"), { width: Math.round(SW * Z), height: Math.round(SH * Z) }), gl = lumpCanvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
const VERTEX = `#version 300 es
in vec2 corner; uniform vec4 frame; out vec2 at; void main() { at = corner; vec2 p = frame.xy + corner * frame.zw; gl_Position = vec4(p.x / ${SW / 2}. - 1., 1. - p.y / ${SH / 2}., 0, 1); }`;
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

${USED.map((n) => SHELF[n]).join("\n")}
vec4 thing(int k, vec3 p) { switch (k) { ${USED.slice(1).map((n, i) => `case ${i + 1}: return ${n}(p);`).join(" ")} default: return bubble(p); } }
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
const wipe = () => { gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, lumpCanvas.width, lumpCanvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
// x, y: the middle of the stage on the page; half: how many pixels the stage reaches from there (2.06 units).
function lump({ x, y, half, a, b = a, m = 0, puff = 0, yaw = 0, twist = 0, squash = 0, roll = 0, hover = 0, shade = [0, 0, 0], ground = 1, lids = 1, wag = 0 }) {
  gl.uniform4f(uni.frame, x, y, half, half); gl.uniform1i(uni.A, a); gl.uniform1i(uni.B, b); for (const [k, v] of Object.entries({ mixAB: m, puff, yaw, twist, squash, roll, hover, px: 2.06 / half / 9 / Z, flatShade: ground, lids, wag })) gl.uniform1f(uni[k], v); gl.uniform3f(uni.shadeColor, ...shade); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

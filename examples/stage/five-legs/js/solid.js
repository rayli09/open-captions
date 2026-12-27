// ---------------------------------------------------------------- the real thing

// Every part is a formula for how far a point is from it. A ray walks until it meets one; paint, shadow and gloss follow.
const solidCanvas = document.getElementById("solid"), gl = solidCanvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true });
const FRAGMENT = `#version 300 es
precision highp float; out vec4 color; const int MOST = 24;
uniform vec4 A[MOST], B[MOST], C[MOST]; uniform int count; uniform float blend, on, seed, ball; uniform vec3 eye, fwd, right, up, mid, ground, bulb, aim; uniform vec3 lens, skip; uniform float below;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float cone(vec3 p, vec3 a, vec3 b, float ra, float rb) { float rba = rb - ra, baba = dot(b - a, b - a), papa = dot(p - a, p - a), paba = dot(p - a, b - a) / baba; float x = sqrt(max(papa - paba * paba * baba, 0.)); float cax = max(0., x - ((paba < .5) ? ra : rb)), cay = abs(paba - .5) - .5; float k = rba * rba + baba, f = clamp((rba * (x - ra) + paba * baba) / k, 0., 1.); float cbx = x - ra - f * rba, cby = paba - f; float s = (cbx < 0. && cay < 0.) ? -1. : 1.; return s * sqrt(min(cax * cax + cay * cay * baba, cbx * cbx + cby * cby * baba)); }
float piece(int i, vec3 p) {
  int k = int(C[i].w); vec3 a = A[i].xyz, b = B[i].xyz;
  if (k == 1) { vec3 q = abs(p - a) - b + A[i].w; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - A[i].w; }
  if (k == 2) return cone(p, a, b, A[i].w - .03, B[i].w - .03) - .03;
  if (k == 3) { vec3 d = normalize(b - a); return max(cone(p, a, b, A[i].w, B[i].w) - .02, -cone(p, a + d * .05, b + d * .2, A[i].w - .02, B[i].w + .07)); }
  vec3 q = p - a, e = b - a; float h = clamp(dot(q, e) / dot(e, e), 0., 1.); return length(q - e * h) - mix(A[i].w, B[i].w, h);
}
float far(vec3 p) { float d = 9.; for (int i = 0; i < count; i++) { float e = piece(i, p); if (blend > 0. && C[i].x > .9 && C[i].y > .9) { float h = max(blend - abs(d - e), 0.) / blend; d = min(d, e) - h * h * blend * .25; } else d = min(d, e); } return d; }
vec4 paint(vec3 p) { float n = 9.; vec4 c = vec4(0); for (int i = 0; i < count; i++) { float e = piece(i, p); if (e < n) { n = e; c = C[i]; if (int(c.w) == 1 && c.x < .95 && c.y < .3) c.rgb = mix(c.rgb, vec3(.96, .93, .86), step(abs(p.y - A[i].y), B[i].y - .035) * step(-A[i].x - B[i].x + .02, -p.x + .0) * step(.0, 1.)); } } return c; }
// what the ball around the thing lets a ray skip
vec2 near(vec3 o, vec3 d) { vec3 q = o - mid; float b = dot(q, d), c = dot(q, q) - ball * ball, h = b * b - c; if (h < 0.) return vec2(1., -1.); h = sqrt(h); return vec2(max(-b - h, 0.), -b + h); }
float shade(vec3 o, vec3 l, float k) { vec2 r = near(o, l); if (r.y < r.x) return 1.; float s = 1., t = max(r.x, .03); for (int i = 0; i < 26; i++) { float h = far(o + l * t); s = min(s, .5 + .5 * h * k / t); if (s < .0 || t > r.y) break; t += clamp(h, .035, .3); } s = max(s, 0.); return s * s * (3. - 2. * s); }
// a studio: a big soft window on the left, a strip on the right, a pale ceiling
vec3 studio(vec3 d, vec3 g) { vec3 c = mix(g * .55, vec3(.95, .97, 1.) * .75, smoothstep(-.1, .9, d.y)); c += vec3(1.25) * smoothstep(.10, .0, max(abs(d.x + .62) - .25, abs(d.y - .55) - .28)); c += vec3(.55) * smoothstep(.06, .0, max(abs(d.x - .80) - .05, abs(d.y - .35) - .5)); return c; }
void main() {
  vec2 at = vec2(gl_FragCoord.x, 1080. - gl_FragCoord.y); if (at.y < below || length(at - skip.xy) < skip.z) { color = vec4(0); return; }
  vec3 d = normalize(fwd + right * (at.x - lens.x) / lens.z + up * (lens.y - at.y) / lens.z), key = normalize(vec3(-.52, .80, .46)); float px = 1.1 / lens.z;
  // the floor bends up into the wall, so it is only light on one colour
  vec3 col; float dark = 1. - .74 * step(.0, .1 - ground.r); vec2 mids = (at - vec2(960., 470.)) / vec2(1250., 800.); vec3 wall = ground * mix(1.10, .74, smoothstep(.1, 1.25, length(mids + vec2(.25, .12)))); col = wall; float t0 = d.y < -.001 ? -eye.y / d.y : 1e5; float night = step(ground.r, .1);
  if (t0 < 60.) { vec3 p = eye + d * t0; float s = shade(p + vec3(0, .004, 0), key, 5.); float touch = clamp(far(p) / .22, 0., 1.); float m = mix(.50, 1., s) * mix(.62, 1., touch); vec3 tint = mix(ground * vec3(.62, .55, .78), vec3(1), m); col = wall * mix(tint / max(max(tint.r, tint.g), tint.b), vec3(1), .5) * m;
    if (night > .5) { vec3 l = p - bulb; float r = length(l), c = dot(l / r, aim); float pool = smoothstep(.70, .93, c) / (1. + r * r * .22); float s2 = pool > .01 ? mix(.55, 1., shade(p + vec3(0, .004, 0), -l / r, 8.)) : 1.; col += on * vec3(1., .74, .34) * pool * 1.9 * s2; } }
  vec2 r = near(eye, d); float t = r.x, close = 1e5, hit = 0., tc = r.x;
  if (r.y > r.x) { for (int i = 0; i < 72; i++) { float h = far(eye + d * t); float w = h / (t * px); if (w < close) { close = w; tc = t; } if (h < .0008 * t * .3) { hit = 1.; tc = t; break; } t += h * .94; if (t > min(r.y, t0 + .2)) break; } }
  float cover = hit > .5 ? 1. : clamp(1. - close, 0., 1.);
  if (cover > 0.) {
    vec3 p = eye + d * tc; vec2 e = vec2(.0016, -.0016); vec3 n = normalize(e.xyy * far(p + e.xyy) + e.yyx * far(p + e.yyx) + e.yxy * far(p + e.yxy) + e.xxx * far(p + e.xxx)); vec4 c = paint(p);
    vec3 look; if (int(c.w) == 4) { float rim = pow(clamp(dot(n, -d), 0., 1.), .7); look = mix(c.rgb * mix(.42, .9, clamp(n.y * .5 + .5, 0., 1.)), c.rgb * 1.15 + vec3(.22, .2, .12) * rim, on); }
    else { float s = shade(p + n * .012, key, 7.), l = clamp(dot(n, key), 0., 1.), sky = .5 + .5 * n.y, ao = 0.; for (int i = 1; i < 5; i++) { float h = .07 * float(i); ao += (h - far(p + n * h)) * 1.5 / float(i); } ao = clamp(1. - ao, 0., 1.);
      vec3 bounce = ground * (.5 - .5 * n.y) * .42; look = c.rgb * (mix(1.12, .62, night) * l * s + (mix(.50, .34, night) * sky + bounce) * ao); float f = .035 + .5 * pow(1. - clamp(dot(n, -d), 0., 1.), 5.); float gloss = c.x > .9 && c.y > .9 ? .35 : 1.; look += studio(reflect(d, n), ground) * f * gloss * mix(.35, 1., ao) * mix(1., .55, night);
      if (night > .5) { vec3 v = bulb - p; float q = length(v); float inside = smoothstep(.62, .80, dot(-v / q, aim)); look += on * c.rgb * vec3(1., .78, .42) * inside * (clamp(dot(n, v / q), 0., 1.) * 1.5 + .12) / (1. + q * q * .5); } }
    col = mix(col, look, cover);
  }
  if (night > .5) { vec3 v = bulb - eye; float z = dot(v, fwd); vec2 s = vec2(lens.x + dot(v, right) / z * lens.z, lens.y - dot(v, up) / z * lens.z); col += on * vec3(1., .72, .32) * .30 * exp(-length(at - s) / (lens.z / z * .62)); }
  col = col / (1. + max(col - .8, 0.) * .55); float grain = hash(at + seed * 71.) + hash(at * 1.7 + seed * 31.) - 1.; col += grain * .034 * (1.15 - dot(col, vec3(.33)));
  color = vec4(clamp(col, 0., 1.), 1.);
}`;
const program = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, "#version 300 es\nin vec2 p; void main() { gl_Position = vec4(p, 0, 1); }"], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(program, s); }
gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program)); gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
const spot = {}, u = (n) => spot[n] ??= gl.getUniformLocation(program, n);

function solid(thing, parts, cam, { on = 0, seed = 0, below = 0, skip = [0, 0, 0] } = {}) {
  const A = [], B = [], C = []; for (const p of parts) { A.push(...p.a, p.r); B.push(...p.b, p.s); C.push(...p.ink, p.kind); }
  gl.uniform4fv(u("A"), A); gl.uniform4fv(u("B"), B); gl.uniform4fv(u("C"), C); gl.uniform1i(u("count"), parts.length);
  for (const [n, v] of Object.entries({ skip, eye: cam.eye, fwd: cam.fwd, right: cam.right, up: cam.up, mid: thing.mid, ground: thing.ground, lens: [cam.x, cam.y, cam.lens], bulb: thing.hood ? add(thing.hood.at, thing.hood.ax, -.22) : [0, 0, 0], aim: thing.hood ? thing.hood.ax : [0, -1, 0] })) gl.uniform3fv(u(n), v);
  for (const [n, v] of Object.entries({ blend: thing.blend, on, seed: seed % 97, ball: thing.r, below })) gl.uniform1f(u(n), v);
  gl.drawArrays(gl.TRIANGLES, 0, 3); return solidCanvas;
}

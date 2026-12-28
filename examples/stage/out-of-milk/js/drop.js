// The liquid: up to 22 stretched balls and a block that melt together, looked at from the front, with a window in their shine. Eyes lie on top.
const GLSL = `precision highp float; const int N = 22; uniform vec4 A[N], B[N]; uniform vec3 boxAt, boxHalf; uniform vec4 E[2]; uniform vec4 look; uniform vec3 paper, paper0, ink; uniform vec2 size, jit, at; uniform float k, scale, wipe, turn, lift, lid; uniform vec2 from;
float smin(float a, float b, float q) { float h = max(q - abs(a - b), 0.) / q; return min(a, b) - h * h * q * .25; }
float stretched(vec3 p, vec4 u, vec4 v) { vec3 ba = v.xyz - u.xyz, pa = p - u.xyz; float l2 = dot(ba, ba), rr = u.w - v.w, a2 = l2 - rr * rr; if (a2 < 1e-5) return rr > 0. ? length(pa) - u.w : length(p - v.xyz) - v.w;
  float il = 1. / l2, y = dot(pa, ba), z = y - l2; vec3 q = pa * l2 - ba * y; float x2 = dot(q, q), y2 = y * y * l2, z2 = z * z * l2, m = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > m) return sqrt(x2 + z2) * il - v.w; if (sign(y) * a2 * y2 < m) return sqrt(x2 + y2) * il - u.w; return (sqrt(x2 * a2 * il) + y * rr) * il - u.w; }
float body(vec3 p) { float d = 9.; for (int i = 0; i < N; i++) d = smin(d, stretched(p, A[i], B[i]), k);
  if (boxHalf.x > .01) { vec3 q = abs(p - boxAt) - boxHalf + .14; d = smin(d, length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - .14, k); } return d; }
vec3 room(vec3 d) { float up = d.y * .5 + .5; vec3 c = mix(paper * .42, mix(vec3(1.), paper, .55), smoothstep(.1, .95, up)); vec2 w = d.xy / max(.25, d.z + .35) - vec2(-.72, .78);
  float win = smoothstep(.37, .33, abs(w.x)) * smoothstep(.37, .33, abs(w.y)); win *= 1. - .85 * smoothstep(.035, .02, min(abs(w.x), abs(w.y))); vec2 s = d.xy / max(.25, d.z + .35) - vec2(1.25, -.1); return c + win * 2.6 + .9 * smoothstep(.2, .1, abs(s.x)) * smoothstep(.95, .7, abs(s.y)); }
void main() {
  vec2 uv = (gl_FragCoord.xy + jit - size * .5) / size.y * 2.; float ring = length(uv - from) - wipe * 4.2 + .05 * min(1., wipe * 6.) * sin(atan(uv.y - from.y, uv.x - from.x) * 7. + wipe * 5.); vec3 bg = mix(paper, paper0, smoothstep(-.004, .004, ring));
  bg *= 1.03 - .07 * length(uv * vec2(.5, .8)); vec2 q = (uv - at) / scale; float c = cos(turn), s = sin(turn); mat2 R = mat2(c, -s, s, c); q = R * q;
  float sh = body(vec3(R * ((uv - at - vec2(.09, -.13)) / scale), 0.)); bg *= 1. - .3 * smoothstep(.2, -.16, sh) - .12 * smoothstep(.55, -.1, sh);
  vec3 col = bg; float flat0 = body(vec3(q, 0.));
  if (flat0 < .5) { vec3 p = vec3(q, 1.15); float d = 1., t = 0.; for (int i = 0; i < 60; i++) { d = body(p); if (d < .002 || p.z < -.8) break; p.z -= d * .92; }
    if (d < .006) { vec2 e = vec2(.004, -.004); vec3 n = normalize(e.xyy * body(p + e.xyy) + e.yyx * body(p + e.yyx) + e.yxy * body(p + e.yxy) + e.xxx * body(p + e.xxx)); vec3 w = vec3(n.xy * R, n.z);
      float f = pow(1. - max(w.z, 0.), 3.), dif = max(dot(w, normalize(vec3(-.45, .75, .7))), 0.), under = max(-w.y, 0.); vec3 deep = ink * ink * .75 + ink * .12;
      col = mix(deep, ink, .35 + .65 * dif) + ink * .16 * dif; col += paper * ink * .3 * under; col = mix(col, room(reflect(vec3(0., 0., -1.), w)), .07 + .5 * f); col += .55 * pow(max(dot(reflect(vec3(0., 0., -1.), w), normalize(vec3(-.5, .62, .62))), 0.), 90.); } }
  for (int i = 0; i < 2; i++) { vec4 o = E[i]; if (o.w < .015) continue; vec2 v = (q - o.xy) / o.w; float r = length(v * vec2(1., 1.)); float edge = .012 / o.w; float open = 1. - lid * 2.; float shut = smoothstep(open - edge, open + edge, v.y + .12 * v.x * (i == 0 ? 1. : -1.));
    col *= 1. - .28 * smoothstep(1.3, .85, length(v - vec2(.06, -.12))) * step(1., r); vec3 white = vec3(1.) - .16 * smoothstep(.2, 1.1, length(v - vec2(-.25, .35))); vec2 pv = v - look.xy * .42; float pu = smoothstep(.55 + edge, .55 - edge, length(pv)); vec3 ey = mix(white, vec3(.09, .06, .14), pu);
    ey = mix(ey, vec3(1.), smoothstep(.17 + edge, .17 - edge, length(pv - vec2(-.2, .22)))); ey = mix(ey, ink * .82, shut); ey = mix(ey, ink * .35, shut * smoothstep(edge * 2.4, 0., abs(v.y + .12 * v.x * (i == 0 ? 1. : -1.) - open))); col = mix(col, ey, smoothstep(1. + edge, 1. - edge, r)); }
  gl_FragColor = vec4(pow(clamp(col, 0., 1.), vec3(1.)), 1.);
}`;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
function liquid(canvas) {
  const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true, antialias: false }), prog = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, "attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }"], [gl.FRAGMENT_SHADER, GLSL]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(prog, s); }
  gl.linkProgram(prog); gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const slot = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, 2, gl.FLOAT, false, 0, 0);
  gl.viewport(0, 0, canvas.width, canvas.height); const u = (n) => gl.getUniformLocation(prog, n), at = Object.fromEntries(["A", "B", "boxAt", "boxHalf", "E", "look", "paper", "paper0", "ink", "size", "jit", "at", "k", "scale", "wipe", "turn", "lid", "from"].map((n) => [n, u(n)]));
  return (f, jit) => {
    gl.uniform4fv(at.A, f.A); gl.uniform4fv(at.B, f.B); gl.uniform4fv(at.E, f.E); gl.uniform4f(at.look, ...f.look, 0, 0); gl.uniform3f(at.boxAt, f.box[0], f.box[1], 0); gl.uniform3f(at.boxHalf, f.box[2], f.box[3], f.box[4]);
    gl.uniform3f(at.paper, ...f.paper); gl.uniform3f(at.paper0, ...f.paper0); gl.uniform3f(at.ink, ...f.ink); gl.uniform2f(at.size, canvas.width, canvas.height); gl.uniform2f(at.jit, ...jit); gl.uniform2f(at.at, ...f.at); gl.uniform2f(at.from, ...f.from);
    for (const n of ["k", "scale", "wipe", "turn", "lid"]) gl.uniform1f(at[n], f[n]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

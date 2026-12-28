// ---------------------------------------------------------------- the room
// Boxes and sheets of paper that bend, in plain WebGL2 with one lamp and its shadow. Everything is one shape, put many times.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ease = (p) => (p = clamp(p), p * p * (3 - 2 * p)), out = (p) => 1 - (1 - clamp(p)) ** 3;
const back = (p) => { p = clamp(p) - 1; return 1 + 2.7 * p * p * p + 1.7 * p * p; };
const hash = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
const rgb = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const sub = (a, b) => a.map((v, i) => v - b[i]), dotp = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const lookAt = (e, c, up = [0, 1, 0]) => { const z = unit(sub(e, c)), x = unit(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dotp(x, e), -dotp(y, e), -dotp(z, e), 1]); };
const lens = (deg, w, n, f) => { const t = 1 / Math.tan(deg * Math.PI / 360); return new Float32Array([t / w, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
const flat = (s, n, f) => new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
// Turns as quaternions: `turn(axis, angle)`, `then(a, b)` does b first.
const turn = (a, r) => { const s = Math.sin(r / 2), u = unit(a); return [u[0] * s, u[1] * s, u[2] * s, Math.cos(r / 2)]; }, then = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const spin = (q, v) => { const u = q.slice(0, 3), a = cross(u, v).map((x, i) => x + q[3] * v[i]), b = cross(u, a); return v.map((x, i) => x + 2 * b[i]); }, blend = (a, b, p) => { const s = a.reduce((n, v, i) => n + v * b[i], 0) < 0 ? -1 : 1, q = a.map((v, i) => mix(v, s * b[i], p)), l = Math.hypot(...q); return q.map((v) => v / l); };
const STILL = [0, 0, 0, 1], PLAIN = 0, SHEET = 1, READ = 2, BRASS = 3, TILES = 4, GLOW = 5;

function room(canvas, page) { // `page` is a canvas: the print of a thing of kind READ
  const gl = canvas.getContext("webgl2", { antialias: true, preserveDrawingBuffer: true }), MAP = 2048, MANY = 16;
  const program = (v, f) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(k); gl.shaderSource(o, "#version 300 es\nprecision highp float;\nprecision highp sampler2DShadow;\n" + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const VERT = `layout(location=0) in vec3 at; layout(location=1) in vec3 up; layout(location=2) in vec4 place; layout(location=3) in vec4 q; layout(location=4) in vec4 size; layout(location=5) in vec4 paint; uniform mat4 view, sun; out vec3 P, N, Q, M; out vec4 C, S; flat out float K;
    vec3 spin(vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
    void main() { vec3 p = at * size.xyz, n = normalize(up / size.xyz); float b = place.w; if (abs(b) > .001) { float a = p.z * b; float r = 1. / b - p.y; n = vec3(n.x, n.y * cos(a) - n.z * sin(a), n.y * sin(a) * 1. + n.z * cos(a)); p = vec3(p.x, 1. / b - r * cos(a), r * sin(a)); n.yz = vec2(n.y, n.z); } P = place.xyz + spin(p); N = spin(n); Q = at; M = up; K = size.w; C = paint; S = sun * vec4(P, 1.); gl_Position = view * vec4(P, 1.); }`;
  const draw = program(VERT, `in vec3 P, N, Q, M; in vec4 C, S; flat in float K; uniform sampler2DShadow dark; uniform sampler2D print; uniform vec3 eye, light; out vec4 o;
    float seen(vec3 n) { vec3 s = S.xyz * .5 + .5; if (any(lessThan(s.xy, vec2(.002))) || any(greaterThan(s.xy, vec2(.998)))) return 1.; float v = 0.; for (int i = 0; i < 25; i++) v += texture(dark, vec3(s.xy + (vec2(i % 5, i / 5) - 2.) * 1.5 / ${MAP}., s.z - .0011)); return v / 25.; }
    void main() { vec3 v = normalize(eye - P), n = normalize(N), c = C.rgb; if (dot(n, v) < 0.) n = -n; float shine = .05, hard = 20.;
      if (K > .5 && K < 1.5) { vec2 u = Q.xz + .5; if (abs(M.y) > .5) { float seed = C.a * 91.; float row = floor(u.y * 26.), l = fract(sin(row * 12.9 + seed) * 4375.5); if (row > 2. && row < 24.) { float e = .1 + (l < .16 ? 0. : l < .3 ? .4 : .78 - .12 * l); float a = step(.1, u.x) * step(u.x, e) * step(.3, fract(u.y * 26.)) * step(fract(u.y * 26.), .62); c = mix(c, c * vec3(.62, .66, .7), a * smoothstep(9., 4., length(eye - P))); } } else c *= .9; }
      if (K > 1.5 && K < 2.5 && abs(M.y) > .5) c = pow(texture(print, vec2(Q.x + .5, Q.z + .5)).rgb, vec3(2.2));
      if (K > 2.5 && K < 3.5) { shine = 1.; hard = 46.; }
      if (K > 3.5 && K < 4.5) { vec2 t = floor(P.xz / .62); c = mix(c, C.a > 1.5 ? c : vec3(${rgb(LOOK.tile)}), mod(t.x + t.y, 2.)); shine = .1; }
      if (K > 4.5) { o = vec4(C.rgb, 1.); return; }
      float l = max(0., dot(n, light)); if (K > .5 && K < 1.5) l = mix(.66, l, .5) * mix(1., seen(n), .5); else l *= mix(1., seen(n), .85); vec3 h = normalize(v + light); float floorNear = .72 + .28 * smoothstep(0., .5, P.y);
      vec3 col = c * (l * vec3(1.75, 1.6, 1.38) + mix(vec3(.42, .30, .27), vec3(.50, .52, .56), (K > .5 && K < 1.5 ? .7 : n.y * .5 + .5)) * floorNear);
      col += shine * (pow(max(0., dot(n, h)), hard) * l * vec3(1.5, 1.3, 1.) + (K > 2.5 && K < 3.5 ? c * .8 * smoothstep(.1, .9, reflect(-v, n).y * .5 + .5) : vec3(0.)));
      col *= .74; col = col * (2.51 * col + .03) / (col * (2.43 * col + .59) + .14); o = vec4(pow(col, vec3(1. / 2.2)), 1.); }`);
  const cast = program(VERT, "void main() {}");
  const v = [], quad = (n, a, b, c, d) => { for (const p of [a, b, c, a, c, d]) v.push(...p, ...n); }, h = .5; // a box from -.5 to .5, cut across so that it can bend
  for (let i = 0; i < 12; i++) { const a = i / 12 - h, b = (i + 1) / 12 - h; quad([0, 1, 0], [-h, h, b], [h, h, b], [h, h, a], [-h, h, a]); quad([0, -1, 0], [-h, -h, a], [h, -h, a], [h, -h, b], [-h, -h, b]); quad([1, 0, 0], [h, -h, b], [h, -h, a], [h, h, a], [h, h, b]); quad([-1, 0, 0], [-h, -h, a], [-h, -h, b], [-h, h, b], [-h, h, a]); }
  quad([0, 0, 1], [-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h]); quad([0, 0, -1], [h, -h, -h], [-h, -h, -h], [-h, h, -h], [h, h, -h]);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
  const many = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, many); for (let i = 2; i < 6; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, MANY * 4, (i - 2) * 16); gl.vertexAttribDivisor(i, 1); }
  const map = gl.createTexture(), frame = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, MAP, MAP); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0); gl.drawBuffers([gl.NONE]); gl.enable(gl.DEPTH_TEST);
  const print = gl.createTexture(), light = unit([-.5, .78, .62]);
  // `things`: [{at, turn, size, kind, paint, a, bend}]. Gives back how to find a point of the room on the picture.
  return (cam, things) => { const list = new Float32Array(things.length * MANY); things.forEach((q, i) => list.set([...q.at, q.bend || 0, ...(q.turn || STILL), ...q.size, q.kind || 0, ...q.paint, q.a || 1], i * MANY)); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, many); gl.bufferData(gl.ARRAY_BUFFER, list, gl.DYNAMIC_DRAW);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, print); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, page); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const w = canvas.width, hh = canvas.height, view = mul(lens(cam.fov, w / hh, .1, 60), lookAt(cam.eye, cam.at)), sun = mul(flat(cam.reach || 4.5, 1, 40), lookAt(cam.at.map((x, i) => x + light[i] * 16), cam.at)), all = () => gl.drawArraysInstanced(gl.TRIANGLES, 0, v.length / 6, things.length);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, MAP, MAP); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(cast.p); gl.uniformMatrix4fv(cast.u.view, false, sun); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); all(); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, hh); gl.clearColor(...rgb(LOOK.wall), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(draw.p); gl.uniform1i(draw.u.dark, 0); gl.uniform1i(draw.u.print, 1); gl.uniformMatrix4fv(draw.u.view, false, view); gl.uniformMatrix4fv(draw.u.sun, false, sun); gl.uniform3fv(draw.u.eye, cam.eye); gl.uniform3fv(draw.u.light, light); all();
    return (x, y, z) => { const c = [0, 1, 3].map((r) => view[r] * x + view[4 + r] * y + view[8 + r] * z + view[12 + r]); return c[2] > .1 ? [(c[0] / c[2] * .5 + .5) * w, (.5 - c[1] / c[2] * .5) * hh] : null; }; };
}

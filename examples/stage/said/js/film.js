// ---- The word, and what is said about it. ----
const WORD = "SAID", FONT = '400 100px "Optima-ExtraBlack"', SMALL = '500 44px "Optima"';
const SAYS = [[2, 5.5, "It is out before you know it."], [13, 16.5, "You cannot take it back."], [23.5, 99, "Only a film can."]];
// Seconds of film against seconds in the water: it runs, lingers where the word is, runs on, stops, and goes backwards.
const CLOCK = [[0, .22], [4.9, 4.9], [6, 5.86], [7.9, 6.05], [9.2, 6.9], [16, 14.5, "ease-out"], [17, 14.5], [19.6, 6.8, "ease-in"], [20.2, 6.10, "ease-out"], [21, 5.94], [21.7, 5.0, "ease-in"], [23.4, .22]];
const T = 6;                                                          // when, in the water's own time, the ink is the word

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x, { keys, fps } = stage;
const hash = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");

// ---- WebGL with float pictures, so that light can be added up before it is developed. ----
const gl = document.getElementById("film").getContext("webgl2", { preserveDrawingBuffer: true });
gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear"); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
const picture = (w, h, inside, format, type, data = null) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, format, type, data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
const target = (w, h) => { const t = picture(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { w, h, f, t }; };
const drawn = (ctx) => { const t = picture(1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE); return () => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ctx.canvas); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return t; }; };
function pass(code) {
  const p = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, `#version 300 es
      out vec2 at; void main() { vec2 p = vec2(gl_VertexID == 1 ? 2 : 0, gl_VertexID == 2 ? 2 : 0); at = p; gl_Position = vec4(p * 2. - 1., 0, 1); }`], [gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; precision highp int; in vec2 at; out vec4 colour;\n#line 1\n` + code]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const all = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name, type } = gl.getActiveUniform(p, i); all[name.replace("[0]", "")] = [gl.getUniformLocation(p, name), { [gl.FLOAT]: "1f", [gl.FLOAT_VEC2]: "2f", [gl.FLOAT_VEC3]: "3f", [gl.FLOAT_VEC4]: "4f", [gl.INT]: "1i" }[type]]; }
  return (to, values, add = 0) => { gl.useProgram(p); let unit = 0; for (const [name, v] of Object.entries(values)) { const u = all[name]; if (!u) continue; if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u[0], unit++); } else gl[`uniform${u[1]}v`](u[0], [v].flat(2).map(Number)); }
    gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, to?.f ?? null); gl.viewport(0, 0, to?.w ?? 1920, to?.h ?? 1080); if (add) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, add); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE); } else gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, 3); };
}


// ---- Water that turns: a flow that neither gathers nor thins (the curl of a few waves), in a block that repeats. ----
const FLOW = (() => { const N = 48, out = new Float32Array(N ** 3 * 4), waves = []; let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; const g = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd());
  for (let i = 0; i < 46; i++) { const k = [0, 0, 0].map(() => Math.round(rnd() * 6 - 3)), l = Math.hypot(...k); if (l < 1 || l > 3.4) { i--; continue; } const a = [g(), g(), g()].map((x) => x / l ** 1.5); waves.push([k, rnd() * 6.2832, [k[1] * a[2] - k[2] * a[1], k[2] * a[0] - k[0] * a[2], k[0] * a[1] - k[1] * a[0]]]); }
  for (const [k, ph, c] of waves) { const w = k.map((q) => Array.from({ length: N }, (_, i) => 6.2832 * q * i / N)); for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o += 4) { const v = Math.cos(w[0][x] + w[1][y] + w[2][z] + ph); out[o] += c[0] * v; out[o + 1] += c[1] * v; out[o + 2] += c[2] * v; } }
  let sum = 0; for (let i = 0; i < out.length; i++) sum += out[i] ** 2; const m = Math.sqrt(sum / N ** 3 / 3); for (let i = 0; i < out.length; i++) out[i] /= m;
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA32F, N, N, N, 0, gl.RGBA, gl.FLOAT, out); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR); return t; })();
// Places inside the letters; two of three lie on their edges, where ink is always darkest.
const SPOTS = 1024, PLACES = (() => { const g = sheet(2048, 700); g.font = FONT.replace("100px", "560px"); g.textAlign = "center"; g.letterSpacing = "26px"; g.fillText(WORD, 1037, 540); const a = g.getImageData(0, 0, 2048, 700).data, on = (x, y) => a[(y * 2048 + x) * 4 + 3] > 127, inn = [], rim = []; for (let y = 2; y < 698; y++) for (let x = 2; x < 2046; x++) if (on(x, y)) { inn.push([x, y]); if (!on(x + 2, y) || !on(x - 2, y) || !on(x, y + 2) || !on(x, y - 2)) rim.push([x, y]); }
  const d = new Float32Array(SPOTS * SPOTS * 4); for (let i = 0; i < SPOTS * SPOTS; i++) { const edge = hash(i * .37) < .22, l = edge ? rim : inn, p = l[Math.floor(hash(i * .61 + 5) * l.length)]; d[i * 4] = (p[0] + hash(i + .5) - 1024.5) / 380; d[i * 4 + 1] = (345 - p[1] - hash(i + .25)) / 380; d[i * 4 + 2] = edge ? hash(i * .7) * 2 - 1 : (i % 2 ? 1 : -1) * (1 - hash(i * .9) ** 3 * .5); d[i * 4 + 3] = hash(i * 1.3 + 2); }
  const t = picture(SPOTS, SPOTS, gl.RGBA32F, gl.RGBA, gl.FLOAT, d); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); return t; })();

// ---- Three million grains of ink. Where each one is follows from the time alone. ----
const GRAINS = 3e6, STEPS = 26;
const ink = (() => { const p = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, `#version 300 es
      precision highp float; precision highp int; precision highp sampler3D; uniform sampler2D places; uniform sampler3D flow; uniform float time; uniform vec4 camera; out float weight;
      float h1(float n) { return fract(sin(n * 91.345) * 47453.5453); }
      vec3 water(vec3 p, float t) { p += vec3(.021 * t, .3, -.017 * t); return texture(flow, p * .23 + t * .006).xyz * .52 + texture(flow, p.yzx * .53 + .37 - t * .011).zxy * .34 + texture(flow, p.zxy * 1.27 + .71 + t * .017).yzx * .16; }
      // Three drops. Each falls inside the ring it stirs up: down in the middle, up outside, so its skin is rolled in and drawn out behind.
      vec3 drop(int k) { return k == 0 ? vec3(-.62, 0., .10) : k == 1 ? vec3(.10, .34, -.12) : vec3(.74, .75, .06); }
      vec3 centre(int k, float t) { vec3 d = drop(k); float late = max(0., t - d.y); return vec3(d.x * (1. + .16 * late), 2.72 - 1.45 * (1. - exp(-late * .62)) * (k == 1 ? 1.35 : 1.1) , d.z); }
      vec3 falling(vec4 s, float t) {
        int k = s.x < -.75 ? 0 : s.x < .45 ? 1 : 2; float a = s.x * 5.2, c = clamp(s.y / .62, -1., 1.), shell = (s.z > 0. ? 1. : .72) * (k == 1 ? .37 : .29) * (1. - .25 * s.w * s.w * s.w); vec3 p = centre(k, 0.) + vec3(cos(a) * sqrt(1. - c * c), c, sin(a) * sqrt(1. - c * c)) * shell; float dt = t / 40.;
        for (int i = 0; i < 40; i++) { float now = (float(i) + .5) * dt; vec3 v = water(p * 1.25 + vec3(5, 0, 2), now * 2.) * .52 * smoothstep(.2, 2.4, now); for (int j = 0; j < 3; j++) { float late = max(0., now - drop(j).y), R = .40 + .13 * late, V = 1.95 * exp(-late * .52) * (j == 1 ? 1.3 : 1.); vec3 q = p - centre(j, now); float e = exp(-dot(q, q) / (R * R)) * step(drop(j).y, now); v += vec3(-V * q.x * q.y / (R * R), -V * (1. - dot(q.xz, q.xz) / (R * R)), -V * q.z * q.y / (R * R)) * e; } p += v * dt; } return p; }
      // Away from the word, before it or after it.
      vec3 adrift(vec4 s, float t) { vec3 p = vec3(s.xy, s.z * .11); float T0 = ${T}. - (s.w > .86 ? 1.9 * abs(sin(s.x * 5. + s.y * 3.7)) : 0.), dt = (t - T0) / float(${STEPS}), side = sign(dt); for (int i = 0; i < ${STEPS}; i++) { float gone = abs(dt) * float(i); vec3 v = water(p + (side < 0. ? vec3(0, 3.7, 1.) : vec3(0)), T0 + gone * side); float go = smoothstep(0., 2.4, gone); p += dt * (v * (.05 + .62 * go) + vec3(0, side > 0. ? .02 * go : -.22 * go, 0)); } return p; }
      void main() {
        int i = gl_VertexID; vec4 s = texelFetch(places, ivec2(i % ${SPOTS}, (i / ${SPOTS}) % ${SPOTS}), 0); float lap = float(i / ${SPOTS * SPOTS}); s.xy += (vec2(h1(float(i % 7919) + lap), h1(float(i % 6151) + lap * 3.)) - .5) * .004; s.w = fract(s.w + lap * .381);
        float there = 1.; vec3 p; if (time >= ${T}.) p = adrift(s, time); else { float w = smoothstep(2.6, 5.1, time + .25 * sin(s.x * 3. + s.y * 4.)); if (w <= 0.) p = falling(s, time); else if (w >= 1.) p = adrift(s, time); else p = mix(falling(s, time), adrift(s, max(time, 2.8)), w); }
        // What has been in the water for long is thinner, and finer than any thread: it goes over into a stain.
        float old = max(0., time - ${T}. - 1.2); float a = h1(float(i % 9973)) * 6.2832, z0 = h1(float(i % 8837) + .3) * 2. - 1., far = pow(h1(float(i % 7727) + .6), 1.5); vec3 r = vec3(cos(a) * sqrt(1. - z0 * z0), sin(a) * sqrt(1. - z0 * z0), z0) * far; p += r * (.010 + .035 * old + .006 * old * old);
        vec3 q = p - vec3(camera.xy, 0); float z = camera.z - q.z; vec2 c = q.xy * camera.w / z; float blur = abs(1. / z - 1. / camera.z) * 30. ; float size = 1.7 + blur * 10.; gl_Position = there > 0. ? vec4(c.x / 1.77778, c.y, 0, 1) : vec4(3); gl_PointSize = size; weight = there / (size * size) ; }`], [gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; in float weight; out vec4 colour; void main() { vec2 q = gl_PointCoord * 2. - 1.; float d = dot(q, q); colour = vec4(weight * max(0., 1. - d) * 2.); }`]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = (n) => gl.getUniformLocation(p, n), places = u("places"), flow = u("flow"), time = u("time"), camera = u("camera"), none = gl.createVertexArray();
  return (to, t, cam) => { gl.useProgram(p); gl.bindVertexArray(none); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, FLOW); gl.uniform1i(flow, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, PLACES); gl.uniform1i(places, 0); gl.uniform1f(time, t); gl.uniform4fv(camera, cam); gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); if (t > 0) for (let i = 0; i < GRAINS; i += 150000) { gl.drawArrays(gl.POINTS, i, Math.min(150000, GRAINS - i)); gl.finish(); } /* in small lots: one long drawing makes the graphics card give up */ gl.disable(gl.BLEND); gl.bindVertexArray(null); }; })();
const wide = pass(`uniform sampler2D from; uniform vec2 dir; void main() { float c = 0., w = 0.; for (int i = -8; i <= 8; i++) { float g = exp(-float(i * i) / 24.); c += min(texture(from, at + dir * float(i)).r, 8.) * g; w += g; } colour = vec4(c / w); }`);
const develop = pass(NOISE + `uniform sampler2D ink, soft, words; uniform float frame, thick, white;
    void main() { vec2 px = 1. / vec2(1920, 1080), q = at - .5; float d = 0., w = 0., around = texture(soft, at).r; float s = mix(1.9, .75, smoothstep(.0, 1.5, around * thick)); for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { float g = exp(-float(x * x + y * y) / (2. * s * s)); d += texture(ink, at + vec2(x, y) * px).r * g; w += g; } d = d / w * thick;
      // A lamp behind the glass, and ink that lets blue through longest.
      vec3 lamp = vec3(.955, .965, .955) * (1.02 - .55 * dot(q * vec2(1.05, 1.15) - vec2(.02, .06), q * vec2(1.05, 1.15) - vec2(.02, .06))); vec3 c = lamp * exp(-d * vec3(1.22, 1.02, .80)); c += lamp * vec3(.012, .016, .030) * (1. - exp(-d * 2.)) ; c *= exp(-around * thick * vec3(.10, .08, .06));
      float l = texture(words, vec2(at.x, 1. - at.y)).a; c = pow(max(c, 0.), vec3(1. / 1.9)); c = mix(c, c * c * (3. - 2. * c), .45); c = mix(c, mix(vec3(.10, .11, .15), vec3(.96), white), l);
      float g = n2(at / px * .8 + frame * 31.) + n2(at / px * 1.1 + frame * 17.) - 1.; c += g * (.010 + .03 * c.g * (1. - c.g)); colour = vec4(clamp(c, 0., 1.), 1); }`);
const single = (w, h) => target(w, h), INK = single(1920, 1080), HALF = single(480, 270), SOFT = single(480, 270), words = sheet(1920, 1080), wordsPicture = drawn(words);

const waterAt = (t) => keys(t, CLOCK);
stage.draw((time) => {
  const frame = Math.floor(time * fps + .01), t = frame / fps, now = waterAt(t), near = keys(t, [[0, 0], [16, 1, "ease-in-out"], [17, 1], [27, .25, "ease-in-out"]]);
  ink(INK, now, [0, 0, mix(8.6, 7.7, near), 4.1]); wide(HALF, { from: INK.t, dir: [3 / 480, 0] }); wide(SOFT, { from: HALF.t, dir: [0, 3 / 270] });
  const w = words; w.clearRect(0, 0, 1920, 1080); w.font = SMALL; w.fillStyle = "#000"; const say = SAYS.find(([a, b]) => t >= a - 1e-6 && t < b - 1e-6); if (say) stage.says(say[2], () => w.fillText(say[2], 118, 976));
  develop(null, { ink: INK.t, soft: SOFT.t, words: wordsPicture(), frame: t >= 16 && t < 17 ? 383 : frame, thick: 1.9e6 / GRAINS, white: 0 });
});

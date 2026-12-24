// ---- Two magnets cut out as words, what is said, and when. ----
const ONE_WORD = "ME", OTHER = "YOU", FONT = '700 100px "Futura"', SMALL = '700 44px "Futura"';
const AT = { on: 4, near: 8, wide: 11, flip: 12, over: 13.5, join: 14.5, pull: 17, meet: 20, end: 26 };                       // 120 beats a minute: a beat is 12 frames
const SAYS = [[5, 8, "This is what ME does to you."], [11.5, 14.5, "Turn it over."]];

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
const solid = (vertex, fragment) => { const p = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, `#version 300 es\nprecision highp float;\n#line 1\n` + LENS + vertex], [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float; precision highp int; out vec4 colour;\n#line 1\n` + SHADE + fragment]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const all = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name, type } = gl.getActiveUniform(p, i); all[name.replace("[0]", "")] = [gl.getUniformLocation(p, name), { [gl.FLOAT]: "1f", [gl.FLOAT_VEC2]: "2f", [gl.FLOAT_VEC3]: "3f", [gl.FLOAT_VEC4]: "4f", [gl.INT]: "1i" }[type]]; }
  return { p, set(values) { gl.useProgram(p); let unit = 0; for (const [name, v] of Object.entries(values)) { const u = all[name]; if (!u) continue; if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u[0], unit++); } else gl[`uniform${u[1]}v`](u[0], [v].flat(2).map(Number)); } gl.activeTexture(gl.TEXTURE0); } }; };
// A list of things, `size` numbers each, read four by four as in0, in1, ...
const list = (program, size) => { const vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let i = 0; i * 4 < size; i++) { const at = gl.getAttribLocation(program.p, "in" + i); if (at < 0) continue; gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, size * 4, i * 16); gl.vertexAttribDivisor(at, 1); } gl.bindVertexArray(null); let n = 0; return { fill(rows) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, rows instanceof Float32Array ? rows : new Float32Array(rows.flat()), gl.DYNAMIC_DRAW); n = (rows instanceof Float32Array ? rows.length / size : rows.length); }, draw(points) { if (!n) return; gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, points, n); gl.bindVertexArray(null); } }; };
const DARKNESS = (() => { const n = 3072, t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT32F, n, n, 0, gl.DEPTH_COMPONENT, gl.FLOAT, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); return { w: n, h: n, f, t }; })();
const ONE = target(1920, 1080); { const d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT32F, 1920, 1080); gl.bindFramebuffer(gl.FRAMEBUFFER, ONE.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); }
const V = { add: (a, b, k = 1) => a.map((x, i) => x + b[i] * k), dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit: (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, mix: (a, b, k) => a.map((x, i) => x + (b[i] - x) * k) };
// Where the camera and the lamp are, for one pass out of many: each has its own place on the lens and on the lamp.
const placed = ({ eye, look, zoom = 1.5, lens = .05, focus, sun, soft = .06, about = look, reach = 6, roll = 0 }, i, n, seed) => { const a = i * 2.39996 + seed, r = Math.sqrt((i + .5) / n), ahead = V.unit(V.add(look, eye, -1)), up0 = [Math.sin(roll), Math.cos(roll), 0], right = V.unit(V.cross(ahead, up0)), up_ = V.cross(right, ahead), z = V.unit(sun), X0 = V.unit(V.cross([0, 1, .01], z)), Y0 = V.cross(z, X0), b = i * 2.39996 * 1.7 + seed * 2, lampZ = V.unit(V.add(V.add(z, X0, Math.cos(b) * r * soft), Y0, Math.sin(b) * r * soft)), lampX = V.unit(V.cross([0, 1, .01], lampZ)), lampY = V.cross(lampZ, lampX), j = (k) => ((i * k + .5 + seed * .13) % 1 - .5) * 1.5;
  return { eye, right, up_, ahead, zoom, lens: [Math.cos(a) * r * lens, Math.sin(a) * r * lens, focus ?? Math.hypot(...V.add(look, eye, -1)), 0], jitter: [j(.75488) / 960, j(.56984) / 540], lampX, lampY, lampZ, lampAt: about, reach, shadow: DARKNESS.t, seed: i + seed * 31 }; };
const under = (draw, uniforms) => { gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, DARKNESS.f); gl.viewport(0, 0, DARKNESS.w, DARKNESS.h); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); draw({ ...uniforms, shadow: NOTHING, fromLamp: 1 }); };
const NOTHING = picture(1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
const through = (draw, uniforms, behind) => { gl.disable(gl.DEPTH_TEST); behind(ONE); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, ONE.f); gl.viewport(0, 0, 1920, 1080); gl.clear(gl.DEPTH_BUFFER_BIT); draw({ ...uniforms, fromLamp: 0 }); gl.disable(gl.DEPTH_TEST); };
const copy = pass(`uniform sampler2D from; void main() { colour = min(texture(from, at), vec4(40)); }`);

// ---- The two words as places: a cloud of points inside each, and how far it is to the edge. One unit is the height of a letter. ----
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const shape = (word) => { const U = 300, g = sheet(1400, 440); g.font = FONT; const cap = g.measureText("E").actualBoundingBoxAscent; g.font = FONT.replace("100px", `${100 * U / cap}px`); g.letterSpacing = "24px"; const w = g.measureText(word).width; g.fillText(word, 700 - w / 2, 370); const a = g.getImageData(0, 0, 1400, 440).data, on = (x, y) => a[(y * 1400 + x) * 4 + 3] > 127, inn = []; for (let y = 0; y < 440; y += 2) for (let x = 0; x < 1400; x += 2) if (on(x, y)) inn.push([(x - 700) / U, (220 - y) / U]); return { inn, wide: w / U, pick: () => { const p = inn[Math.floor(rnd() * inn.length)]; return [p[0] + (rnd() - .5) / 150, p[1] + (rnd() - .5) / 150]; } }; };
const A = shape(ONE_WORD), B = shape(OTHER), POLES = 150, polesA = Array.from({ length: POLES }, A.pick), polesB = Array.from({ length: POLES }, B.pick);

// ---- Where the magnets are. turn: how far the first has been turned over; q: how strongly each pulls. ----
const APART = 2.05, JOLT = (t, at, n = 1) => { const u = t - at; return u < 0 ? 0 : Math.exp(-u * 5) * Math.sin(u * 34) * n; };
function magnets(t) { const on = keys(t, [[AT.on - .12, 0], [AT.on + .12, 1, "ease-out"]]), turn = Math.PI * keys(t, [[AT.flip, 0], [AT.over, 1, "cubic-bezier(.6, 0, .25, 1)"]]) + JOLT(t, AT.over, .06);
  const pushed = .62 * keys(t, [[5, 0], [5.25, .5, "ease-out"], [6, .55], [6.25, 1, "ease-out"]]) - .10 * keys(t, [[AT.flip + .8, 0], [AT.over, 1]]), drawn_ = keys(t, [[AT.pull, 0], [AT.pull + 1, .05, "ease-in"], [AT.meet, 1, "cubic-bezier(.7, 0, 1, .6)"]]), x = mix(APART - .38 + pushed, -.2, drawn_), melt = keys(t, [[AT.meet - .9, 0], [AT.meet + .25, 1, "ease-in"]]);
  return { on, turn, a: [-APART + .1 * 0, 0], b: [x, 0], melt, big: 1 + .16 * keys(t, [[AT.meet - .1, 0], [AT.meet + .15, 1.15, "ease-out"], [AT.meet + .4, 1]]) }; }
// ---- The field over the card, 16 by 9 units: which way iron would lie at each place, and the lines it gathers in. ----
const FIELD = target(480, 270), LINES = target(1600, 900);
const field = pass(`uniform vec2 pa[${POLES}], pb[${POLES}]; uniform vec4 a, b; uniform float turn, big; // a, b: place, strength
    void main() { vec2 p = (at - .5) * vec2(16, 9), f = vec2(0); float s = cos(turn); for (int i = 0; i < ${POLES}; i++) { vec2 d = p - a.xy - pa[i] * vec2(1, s) * big; f += d / (dot(d, d) + .012) * a.z * s; d = p - b.xy - pb[i] * b.w; f += d / (dot(d, d) + .012) * b.z; } f /= ${POLES}.; colour = vec4(f, length(f), 1); }`);
const lines = pass(NOISE + `uniform sampler2D field; void main() { vec2 S = vec2(16, 9); float sum = 0., w = 0.; for (int side = -1; side < 2; side += 2) { vec2 p = at; for (int i = 0; i < 24; i++) { vec2 f = texture(field, p).xy; vec2 d = normalize(f + 1e-6); p += d * float(side) * .016 / S; float g = 1. - float(i) / 26.; vec2 c = p * S * 16.; sum += (n2(c) * .7 + h1(floor(c * 1.7)) * .3) * g; w += g; } } float v = sum / w; colour = vec4(smoothstep(.42, .60, v), v, 0, 1); }`);

// ---- The iron. Every filing has a place in the dust and a place in a word, and goes from one to the other as the magnet tells it. ----
const DUST = 120000, SPIKES = 2100, EACH = 58;
const rows = new Float32Array((DUST + SPIKES * EACH) * 16); let o = 0; const put = (...v) => { rows.set(v, o); o += 16; };
// shaken out by hand: thick in the middle, thinner outward, in drifts
const spread = () => { for (;;) { const x = (rnd() - .5) * 15.6, y = (rnd() - .5) * 8.6, far = Math.hypot(x / 7.2, y / 4.0), drift = Math.sin(x * 1.3 + 1.7 * Math.sin(y * 1.1)) * Math.sin(y * 1.9 + x * .4) * .22; if (rnd() < 1.12 + drift - far ** 1.6) return [x, y]; } };
for (let i = 0; i < DUST; i++) { const [x, y] = spread(); put(x, y, rnd(), rnd(), 0, 0, 0, 0, rnd(), rnd(), rnd(), .55 + .9 * rnd() ** 2, 0, 0, 0, 0); }
// A spike: some fifty filings standing on each other, wide at the foot, one at the tip.
for (let k = 0; k < SPIKES; k++) { const own = k < SPIKES * .44, [x, y] = (own ? A : B).pick(), [x2, y2] = A.pick(), tall = .55 + .75 * rnd(); for (let i = 0; i < EACH; i++) { const h = (i + rnd()) / EACH, r = .030 * (1 - h) ** .8 + .004, a = rnd() * 6.283; put(...spread(), rnd(), rnd(), x + Math.cos(a) * r, y + Math.sin(a) * r, own ? 1 : 2, h * tall, rnd(), rnd(), rnd(), .7 + .7 * rnd(), x2 + Math.cos(a) * r, y2 + Math.sin(a) * r, k / SPIKES, h); } }

const iron = solid(`
    in vec4 in0, in1, in2, in3; uniform sampler2D field, lines; uniform vec4 a, b; uniform float turn, on, melt, big, time, fall, jump; out vec3 place, normal; out vec4 kind;
    vec2 card(vec2 p) { return p / vec2(16, 9) + .5; }
    void main() {
      vec2 home = in0.xy; float s = cos(turn), late = in0.z * .10, m = clamp((time - ${4 - .06} - late) / .22, 0., 1.); m = m * m * (3. - 2. * m); float hop = sin(m * 3.1416) * .30 * in0.w * step(.001, m); vec3 p, d; float flat_ = in2.x * 6.2832; vec3 lying = vec3(cos(flat_), sin(flat_), (in2.y - .5) * .35);
      if (in1.z < .5) { // dust: it lies along the field, and creeps together into lines
        p = vec3(home, .008 + .012 * in2.z); vec4 f = texture(field, card(p.xy)); float str = clamp(f.z * 1.6, 0., 1.) * m; vec2 dir = normalize(f.xy + 1e-5), e = vec2(1. / 1600., 0.) * 2.2; float side = dot(lying.xy, dir) < 0. ? -1. : 1.;
        for (int i = 0; i < 3; i++) { vec2 c = card(p.xy); vec2 g = vec2(texture(lines, c + e.xy).y - texture(lines, c - e.xy).y, texture(lines, c + e.yx).y - texture(lines, c - e.yx).y); p.xy += clamp(g * .55, -.03, .03) * str; } float thick = texture(lines, card(p.xy)).x;
        d = normalize(mix(lying, vec3(dir * side + (in2.xy - .5) * .35, (in2.z - .3) * .5 + .7 * smoothstep(.7, 2.2, f.z)), smoothstep(0., .5, str))); p.z += thick * str * .05 * in2.z + hop * .4 + jump * in2.y * .10; }
      else { bool first = in1.z < 1.5; float gone = first ? 0. : melt; gone = smoothstep(0., 1., clamp(gone * 1.9 - in0.z * .9, 0., 1.)); vec2 la = (first ? in1.xy : in3.xy) * vec2(1, s) * big + a.xy, lb = in1.xy * b.w + b.xy, base = first ? la : mix(lb, la, gone); float power = first ? abs(s) : mix(1., abs(s), gone); if (!first) base.y += sin(gone * 3.14) * (in0.w - .5) * .9;
        vec4 f = texture(field, card(base)); vec2 out_ = f.xy * sign(first ? s : (gone > .5 ? s : b.z)); float len = length(out_); out_ = out_ / max(len, .001) * min(len, 2.4); vec3 way = normalize(vec3(out_ * .30 + (vec2(h(in3.z), h(in3.z + 7.)) - .5) * .34, 1.)); float tall = in1.w * (.150 + .06 * sin(time * 1.7 + in3.z * 40.) * .1) * (.25 + .75 * power * power) * mix(1., .55, sin(gone * 3.1416)) * mix(1., .78, melt); vec3 stand = vec3(base, .01) + way * tall;
        p = mix(vec3(home, .01), stand, m); p.z += hop + jump * (.05 + .16 * in1.w) * in2.y; d = normalize(mix(lying, way + (in2.xyz - .5) * vec3(.9, .9, .3), m)); if (gone > 0. && gone < 1.) d = normalize(d + vec3(-1.2, 0, 0) * sin(gone * 3.14)); }
      // The first seconds: it is still being sprinkled.
      float lands = pow(in2.z, .62) * 3.15 + .05, up = fall * max(0., lands - time); p.z += up * 3.2; if (up > 0.) { float w = time * 19. + in2.x * 40.; d = normalize(vec3(cos(w), sin(w * .7), sin(w))); }
      int f_ = gl_VertexID / 6, k = gl_VertexID % 6; vec2 q = k == 0 ? vec2(-1, -1) : k == 1 || k == 3 ? vec2(1, -1) : k == 4 ? vec2(1, 1) : vec2(-1, 1); vec3 x = d, y = normalize(cross(d, abs(d.z) > .8 ? vec3(1, 0, 0) : vec3(0, 0, 1))), z = cross(x, y); float L = .0165 * in2.w * (.8 + in2.y), W = .0050 * (.7 + .7 * in2.z);
      vec3 n = f_ == 0 ? z : f_ == 1 ? -z : f_ == 2 ? y : -y, t = f_ < 2 ? y : z; p += x * q.x * L * (1. - .0) + t * q.y * W * (1. - .45 * step(0., q.x) * in2.x) + n * W; place = p; normal = normalize(n + t * q.y * .5); kind = vec4(in2.xyz, in1.z > .5 ? in3.w : 1.); gl_Position = seen(p); }`.replace("vec2 card(", "float h(float n) { return fract(sin(n * 917.31) * 43758.5453); }\n    vec2 card("), `
    in vec3 place, normal; in vec4 kind;
    void main() { vec3 n = normalize(normal), v = normalize(eye - place), l = lampZ, h = normalize(l + v); float s = lit(place, n), d = max(0., dot(n, l)); vec3 base = mix(vec3(.055, .055, .060), vec3(.20, .19, .185), kind.y * kind.y); float open = mix(.22, 1., clamp(place.z / .16, 0., 1.)); float spec = pow(max(0., dot(n, h)), 26.) * (.25 + 1.6 * kind.x * kind.x);
      colour = vec4(base * (vec3(1., .95, .88) * 3.4 * d * s + vec3(.34, .22, .22) * open) + vec3(1., .95, .9) * spec * s * 1.1, 1); }`);
const card = solid(`out vec3 place; void main() { int k = gl_VertexID; vec2 q = k == 0 ? vec2(-1, -1) : k == 1 || k == 3 ? vec2(1, -1) : k == 4 ? vec2(1, 1) : vec2(-1, 1); place = vec3(q * vec2(30, 20), 0); gl_Position = seen(place); }`, NOISE + `
    in vec3 place; void main() { vec3 v = normalize(eye - place), l = lampZ; vec2 p = place.xy; float fine = 1. - smoothstep(.3, 1.2, length(fwidth(p)) * 60.); float a = n2(p * 46.), b = n2(p * 46. + vec2(.35, 0)), c = n2(p * 46. + vec2(0, .35)); vec3 n = normalize(vec3((a - b) * .16 * fine, (a - c) * .16 * fine, 1)); vec3 h = normalize(l + v);
      vec3 base = vec3(.62, .030, .022) * (.92 + .10 * n2(p * .9) + .10 * (n2(p * 160.) - .5) * fine); float s = lit(place, vec3(0, 0, 1)); float pool = exp(-dot(p - vec2(-1.5, .8), p - vec2(-1.5, .8)) * .018); colour = vec4(base * (vec3(1., .95, .88) * 3.4 * max(0., dot(n, l)) * s * pool + vec3(.34, .22, .22) * .8) + pow(max(0., dot(n, h)), 14.) * .035 * s, 1); }`);
const IRON = list(iron, 16), CARD = list(card, 4); IRON.fill(rows); CARD.fill([[0, 0, 0, 0]]);

// ---- The camera. ----
const S = "cubic-bezier(.45, 0, .2, 1)";
function shot(t) {
  const plain = { sun: [-.70, .42, .50], zoom: 1.7, soft: .05, lens: .05, reach: 5.6, about: [0, 0, 0] };
  if (t < 2.5) { const k = t / 2.5; return { ...plain, look: [mix(-.5, -.2, k), .1, .10], eye: [mix(-.6, -.25, k), -2.0, mix(.85, 1.0, k)], lens: .018, reach: 2.4, about: [-.3, .5, 0] }; }
  if (t < AT.near) { const k = keys(t, [[2.5, 0], [AT.near, 1, "ease-out"]]); return { ...plain, look: [mix(.1, .22, k), -.02, 0], eye: [mix(.1, .22, k), mix(-5.4, -5.1, k), mix(8.2, 7.8, k)] }; }
  if (t < AT.wide) { const k = keys(t, [[AT.near, 0], [AT.wide, 1, "ease-in-out"]]), x = mix(-.30, .12, k); return { ...plain, look: [x, .0, .1], eye: [x - .15, mix(-2.75, -2.35, k), mix(1.75, 1.45, k)], lens: .024, reach: 2.7, about: [x, .3, 0] }; }
  if (t < AT.join) { const k = keys(t, [[AT.wide, 0], [AT.join, 1, "ease-out"]]); return { ...plain, look: [mix(-.5, -.2, k), -.02, 0], eye: [mix(-.5, -.2, k), mix(-5.3, -4.9, k), mix(7.3, 7.0, k)] }; }
  if (t < AT.pull) { const k = keys(t, [[AT.join, 0], [AT.pull, 1, "ease-in-out"]]), x = mix(1.7, -.3, k); return { ...plain, look: [x, .0, .1], eye: [x + .2, -2.5, 1.45], lens: .024, reach: 2.7, about: [x, .3, 0] }; }
  const k = keys(t, [[AT.pull, 0], [AT.meet + .3, 1, S]]), e = keys(t, [[AT.meet, 0], [AT.end, 1, "cubic-bezier(.2, 0, .4, 1)"]]), hit = JOLT(t, AT.meet, .035); return { ...plain, look: [mix(.25, -APART, k), mix(-.02, .02, k) + hit, mix(0, .06, k)], eye: [mix(.25, -APART - mix(.25, -.15, e), k), mix(-5.1, mix(-3.0, -2.5, e), k) + hit, mix(7.8, mix(4.2, 3.4, e), k)], reach: mix(5.6, 3.1, k), about: [mix(0, -APART, k), .2 * k, 0], lens: .055 };
}

const small = pass(`uniform sampler2D from; uniform vec2 dir; void main() { vec3 c = vec3(0); float w = 0.; for (int i = -8; i <= 8; i++) { float g = exp(-float(i * i) / 24.); c += min(texture(from, at + dir * float(i)).rgb, vec3(6)) * g; w += g; } colour = vec4(c / w, 1); }`);
const develop = pass(NOISE + `uniform sampler2D light, glow, words; uniform float frame;
    void main() { vec2 px = gl_FragCoord.xy; vec3 c = texture(light, at).rgb * .93 + texture(glow, at).rgb * .08; c *= 1. - .40 * pow(length((at - .5) * vec2(1.2, 1.)) * 1.25, 2.6);
      float w = texture(words, vec2(at.x, 1. - at.y)).a; c = c * .95; c = c * (1. + c * .10) / (1. + c * .55); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .45); c = mix(c, vec3(.99, .96, .92), w); float l = dot(c, vec3(.3, .59, .11));
      c += (n2(px * .8 + frame * 31.) + n2(px * 1.1 + frame * 17.) - 1.) * (.012 + .05 * l * (1. - l)); colour = vec4(clamp(c, 0., 1.), 1); }`);
const LIGHT = target(1920, 1080), HALF = target(480, 270), GLOW = target(480, 270), words = sheet(1920, 1080), wordsPicture = drawn(words);
const wall = pass(`void main() { colour = vec4(.05, .003, .002, 1); }`);

const PASSES = 14;
stage.draw((time) => {
  const frame = Math.floor(time * fps + .01), t0 = frame / fps;
  gl.bindFramebuffer(gl.FRAMEBUFFER, LIGHT.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  for (let i = 0; i < PASSES; i++) { const t = t0 + (i + .5) / PASSES * .5 / fps, m = magnets(t), both = { a: [...m.a, m.on, 1], b: [...m.b, m.on * (1 - .9 * m.melt), 1 - .45 * m.melt], turn: m.turn, big: m.big };
    field(FIELD, { pa: polesA, pb: polesB, ...both }); lines(LINES, { field: FIELD.t });
    const jump = [AT.on + .1, 5, 6, AT.over, AT.meet].reduce((s, at) => s + (t > at ? Math.exp(-(t - at) * 7) * Math.sin(Math.min(Math.PI, (t - at) * 13)) : 0), 0), u = { ...placed(shot(t), i, PASSES, frame % 7), ...both, field: FIELD.t, lines: LINES.t, on: m.on, melt: m.melt, time: t, fall: t < 3.4 ? 1 : 0, jump };
    const draw = (u) => { card.set(u); CARD.draw(6); iron.set(u); IRON.draw(24); }; under(draw, u); through(draw, u, (to) => wall(to, {})); copy(LIGHT, { from: ONE.t }, 1 / PASSES); gl.finish(); }
  small(HALF, { from: LIGHT.t, dir: [1 / 480, 0] }); small(GLOW, { from: HALF.t, dir: [0, 1 / 270] });
  const w = words; w.clearRect(0, 0, 1920, 1080); w.font = SMALL; w.fillStyle = "#fff"; const say = SAYS.find(([a, b]) => t0 >= a - 1e-6 && t0 < b - 1e-6); if (say) stage.says(say[2], () => w.fillText(say[2], 118, 976));
  develop(null, { light: LIGHT.t, glow: GLOW.t, words: wordsPicture(), frame: frame % 997 });
});

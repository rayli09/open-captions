// ---- What is set, and when. ----
const LINES = ["WE ARE", "NOWHERE"], GAP = 3;                       // the space goes in front of letter GAP of the second line
const FONT = '700 100px "Superclarendon"', SMALL = '400 43px "Superclarendon"';
const AT = { set: 0, ink: 5, lay: 7.5, peel: 8, proof: 11.5, mark: 12.5, open: 16, slide: 16.5, drop: 18, again: 22, press: 23, lift: 23.5, right: 27, end: 33 };
const SAYS = [
  [.5, 5, ["Type is set backwards,", .5], ["so that it comes out right.", 2.5]],
  [14.5, 16, ["One piece is missing.", 14.5]],
  [18.5, 22, ["A space is metal too,", 18.5], ["only lower. It never meets the paper.", 20]],
  [29, 34, ["It is the one piece", 29], ["that leaves no mark.", 30]],
];
const DARK = [14.5, 29];                                             // captions that stand on paper, by their start

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x, { keys, fps } = stage;
const hash = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");
const EASE = "cubic-bezier(.45, 0, .2, 1)";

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

// ---- The letters: how far every point is from the edge of each, in units of the height of a sort. ----
const LETTERS = [...new Set(LINES.join("").replace(/ /g, ""))], CELL = [768, 640], UNIT = 480, WIDE = {};
const atlas = (() => {
  const c = sheet(...CELL), all = new Float32Array(CELL[0] * CELL[1] * LETTERS.length); c.font = FONT; const cap = c.measureText("H").actualBoundingBoxAscent, size = 100 * .74 * UNIT / cap; c.canvas.width = CELL[0]; const font = FONT.replace("100px", `${size}px`);
  // Exact distances, first down the columns and then along the rows.
  const far = (f, n, step, from, out) => { const v = new Int32Array(n), z = new Float64Array(n + 1), g = (i) => f[from + i * step]; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < n; q++) { let s; do { s = (g(q) + q * q - g(v[k]) - v[k] * v[k]) / (2 * q - 2 * v[k]); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; const line = new Float64Array(n); for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; line[q] = (q - v[k]) ** 2 + g(v[k]); } for (let q = 0; q < n; q++) out[from + q * step] = line[q]; };
  LETTERS.forEach((letter, n) => {
    const [w, h] = CELL; c.clearRect(0, 0, w, h); c.font = font; c.textAlign = "center"; c.fillStyle = "#000"; const m = c.measureText(letter); WIDE[letter] = m.width / UNIT + .03; c.fillText(letter, w / 2, h / 2 + .37 * UNIT);
    const a = c.getImageData(0, 0, w, h).data, field = (inside) => { const f = new Float64Array(w * h); for (let i = 0; i < w * h; i++) { const v = a[i * 4 + 3] / 255, on = inside ? v : 1 - v; f[i] = on > .99 ? 1e9 : on <= .01 ? 0 : Math.max(0, on - .5) ** 2; } for (let x = 0; x < w; x++) far(f, h, w, x, f); for (let y = 0; y < h; y++) far(f, w, 1, y * w, f); return f; };
    const out = field(false), inn = field(true); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) all[(LETTERS.length * y + n) * w + x] = (Math.sqrt(out[y * w + x]) - Math.sqrt(inn[y * w + x])) / UNIT;
  });
  return picture(CELL[0] * LETTERS.length, CELL[1], gl.R32F, gl.RED, gl.FLOAT, all);
})();

// ---- The type in its bed. Along the line, `u` counts as one reads; the metal lies the other way round. ----
const FULL = 7.35, SPACE = .36, THIN = .012;
// Every piece: [letter or null, line, from u, width]. `open` is how far the gap stands open, `at` moves single pieces.
function pieces(open, at = {}) {
  const all = []; LINES.forEach((line, row) => { let u = 0; [...line].forEach((l, i) => { if (row === 1 && i === GAP) u += open * SPACE; const w = l === " " ? SPACE : WIDE[l]; all.push({ l: l === " " ? null : l, row, u: u + (row === 1 ? at[i] ?? 0 : 0), w, id: row * 10 + i }); u += w; }); const rest = FULL - u, moved = row === 1 && Object.keys(at).length; if (rest > .02 && !moved) { const cut = Math.max(.3, rest * .55); all.push({ l: null, row, u, w: rest - cut > .2 ? cut : rest, id: row * 10 + 8 }); if (rest - cut > .2) all.push({ l: null, row, u: u + cut, w: rest - cut, id: row * 10 + 9 }); } }); return all; }

const bake = pass(`
    uniform sampler2D atlas; uniform vec4 window, sorts[20], more[20]; uniform int count; uniform float mirror;
    void main() {
      vec2 p = window.xy + (at - .5) * window.zw; float glyph = .3, top = -9., edge = -1., own = 0.;
      for (int i = 0; i < count; i++) { vec2 q = p - sorts[i].xy, b = vec2(more[i].x, .5) - abs(q); float e = min(b.x, b.y); if (e > edge) { edge = e; if (e > 0.) { top = sorts[i].z; own = more[i].y;
        if (sorts[i].w >= 0.) { vec2 c = vec2(q.x * mirror, -q.y) * ${UNIT}. + vec2(${CELL[0] / 2}, ${CELL[1] / 2}); c = clamp(c, vec2(1), vec2(${CELL[0] - 1}, ${CELL[1] - 1})); glyph = texture(atlas, (c + vec2(sorts[i].w * ${CELL[0]}., 0)) / vec2(${CELL[0] * LETTERS.length}, ${CELL[1]})).r; } } } }
      colour = vec4(glyph, top, edge, own);
    }`);

// ---- One look through a real lens: type, roller, sheet, or the print on the table. ----
const shoot = pass(NOISE + `
    uniform sampler2D map, marks; uniform vec4 window, sheet, peel, roll, tip; uniform vec3 eye, look, sun, lean; uniform vec2 inked; uniform float zoom, lens, seed, twist, scene, key, high_, hasMarks;
    vec4 bed(vec2 p) { return textureLod(map, (p - window.xy) / window.zw + .5, 0.); }

    // ---- The bed: every face at height 0, all else lower. ----
    float wood(vec2 p) { return n2(p * vec2(1.3, 30.)) * .5 + n2(p * vec2(4., 90.)) * .5; }
    float high(vec2 p, vec4 m) {
      if (m.y < -5.) { // round the type: strips of wood, then the iron frame
        vec2 q = p - vec2(${(-FULL / 2).toFixed(3)}, 0); float y = abs(q.y) - 1.07, x = abs(q.x) - ${(FULL / 2 + .01).toFixed(3)}; if (y < 0. && x < 0.) return -.24 - .3 * smoothstep(.052, .062, abs(q.y));
        float d = max(x, y), k = d / .52, f = fract(k); if (k < 3.) return -.17 - .02 * floor(k) - .25 * smoothstep(.47, .5, abs(f - .5)) - .004 * wood(x > y ? p.yx : p); return d < 2.9 ? -.06 : -1.;
      }
      float e = m.z, rim = -.02 * smoothstep(.014, 0., e) - .5 * smoothstep(.004, .001, e);
      if (m.x > .29) return m.y - .23 + rim;                          // a space: no letter on it, and lower
      float d = m.x; return m.y - .006 * smoothstep(-.012, .002, d) - .115 * smoothstep(.0, .05, d) * (.9 + .1 * smoothstep(.05, .2, d)) + (d > .03 ? rim : 0.);
    }
    float fine(vec2 p, vec4 m) { // casting, wear, scratches
      if (m.y < -5.) return 0.; vec2 q = p + m.w * 31.; if (m.x > .02) return .0045 * fbm(q * 34.) + .0022 * n2(q * vec2(9, 170));
      return .0011 * n2(turn(.5) * q * vec2(14, 260)) + .0010 * n2(turn(-.9) * q * vec2(240, 9)) - .008 * smoothstep(.86, .93, n2(q * 27.));
    }
    float field(vec2 p) { return high(p, bed(p)); }

    float wear(vec2 p) { return fbm(p * 5.); }
    // Which of the ink the roller has left behind.
    float ink(vec2 p, vec4 m) { return smoothstep(.006, -.002, m.x + .006 * (n2(p * 60.) - .5)) * step(m.y, .01) * step(inked.x, p.x) * step(p.x, inked.y); }

    // ---- The sheet: flat on the type, round a curl, and away over the top. peel = where it lifts, radius, angle it turns, height. ----
    float page(vec3 o, vec3 r, out float s, out vec3 n, out float side) {
      float best = 1e9, c = peel.x, R = peel.y, a = peel.z, z = peel.w; side = 0.;
      float t = (z - o.z) / r.z; vec3 p = o + r * t; if (t > .001 && p.x > c && p.x < sheet.y && p.y > sheet.z && p.y < sheet.w) { best = t; s = p.x; n = vec3(0, 0, 1); side = 1.; }
      if (c <= sheet.x) return best;
      vec2 m = vec2(c, z + R), q = o.xz - m; float A = dot(r.xz, r.xz), B = dot(q, r.xz), C = dot(q, q) - R * R, D = B * B - A * C;
      if (D > 0.) for (int i = 0; i < 2; i++) { t = (-B + (i == 0 ? -1. : 1.) * sqrt(D)) / A; p = o + r * t; vec2 v = (p.xz - m) / R; float w = atan(-v.x, -v.y); if (t > .001 && t < best && w > 0. && w < a && p.y > sheet.z && p.y < sheet.w && c - R * w > sheet.x && c - R * w < sheet.y) { best = t; s = c - R * w; n = vec3(-v.x, 0, -v.y); side = 1.; } }
      vec2 e = m + R * vec2(-sin(a), -cos(a)), g = vec2(-cos(a), sin(a)), k = vec2(-g.y, g.x); float d = dot(r.xz, k); t = dot(e - o.xz, k) / d; p = o + r * t; float far = dot(p.xz - e, g);
      if (t > .001 && t < best && far > 0. && p.y > sheet.z && p.y < sheet.w && c - R * a - far > sheet.x && c - R * a - far < sheet.y) { best = t; s = c - R * a - far; n = vec3(-k.x, 0, -k.y); side = 1.; }
      return best;
    }

    // ---- The blue pencil, tip at the origin. ----
    float pencil(vec3 p) { vec3 w = normalize(lean), u = normalize(cross(vec3(0, 1, .01), w)); p = (p - tip.xyz) * mat3(u, cross(w, u), w); float a = atan(p.y, p.x), hex = cos(mod(a + PI / 6., PI / 3.) - PI / 6.) * length(p.xy); return max(max(length(p.xy) - .014 - p.z * .16, hex - .17), -p.z) * .9; }

    // ---- The room: one tall window behind, one far to the right, brown shelves. ----
    vec3 room(vec3 r) {
      float a = atan(r.x, r.y), e = asin(clamp(r.z, -1., 1.)); vec3 c = mix(vec3(.05, .038, .028), vec3(.13, .12, .11), smoothstep(-.1, 1.4, e));
      c += vec3(.20, .11, .05) * smoothstep(.35, .0, abs(e - .12)) * (.4 + .6 * step(.5, fract(a * 3.)));
      float w = smoothstep(-.95, -.90, a) * smoothstep(.04, -.01, a) * smoothstep(.24, .29, e) * smoothstep(1.08, 1.0, e); w *= smoothstep(.012, .03, abs(fract(a * 2.6 + .3) - .5) / 2.6) * smoothstep(.010, .025, abs(e - .66)); c += w * vec3(1.9, 2.15, 2.45) * (.75 + .4 * smoothstep(.2, 1., e));
      w = smoothstep(.85, .9, a) * smoothstep(1.5, 1.45, a) * smoothstep(.1, .16, e) * smoothstep(.9, .82, e); return c + w * vec3(.9, .95, 1.);
    }

    float shade(vec3 p, vec3 l) {
      if (scene < 1.5) {
        if (roll.w > 0.) { vec2 q = p.xz - roll.xy, d = l.xz; float b = dot(q, d), c = dot(q, q) - roll.z * roll.z; if (b < 0. && b * b > dot(d, d) * c) return 0.; }
        if (sheet.x < sheet.y) { float s, side; vec3 n; if (page(p + l * .02, l, s, n, side) < 50.) return 0.; }
        float t = .006; float grow = high_ > .1 ? .09 : .28; for (int i = 0; i < 34; i++) { vec3 q = p + l * t; if (q.z > high_) break; if (field(q.xy) > q.z + .002) return 0.; t += .006 + t * grow * (.8 + .4 * fract(p.x * 917. + p.y * 331.)); }
      } else if (tip.w > 0.) { float t = .02; for (int i = 0; i < 22; i++) { float d = pencil(p + l * t); if (d < .003) return 0.; t += max(d, .015); if (t > 5.) break; } }
      return 1.;
    }

    const vec3 DAY = vec3(1., 1.03, 1.08) * 2.4; vec3 RED = vec3(.50, .012, .008);
    vec3 ramp(vec3 c, float f) { return c + (1. - c) * pow(1. - f, 5.); }

    // A side of paper: tooth, print pressed into it, and the squeeze of ink at the edge of a letter.
    vec3 paper(vec2 p, vec3 n0, vec3 r, vec3 l, float lit, float front, vec3 tan) {
      vec4 m = bed(p); vec2 q = p + (vec2(n2(p * 70.), n2(p * 70. + 9.)) - .5) * .007; float d = bed(q).x, sideways = front > .5 ? 1. : -1.;
      vec2 e = vec2(.006, 0);
      #define DENT(v) (smoothstep(.018, -.014, bed(v).x))
      #define TOOTH(v) (.0050 * fbm((v) * 26.) + .0026 * n2(turn(.6) * (v) * vec2(18, 120)) + .0022 * n2(turn(-.7) * (v) * vec2(130, 16)))
      float h = -.020 * DENT(p) * sideways + TOOTH(p); vec2 g = vec2(-.020 * DENT(p + e.xy) * sideways + TOOTH(p + e.xy) - h, -.020 * DENT(p + e.yx) * sideways + TOOTH(p + e.yx) - h) / e.x;
      vec3 n = normalize(n0 - tan * g.x - vec3(0, 1, 0) * g.y);
      vec3 base = vec3(.80, .765, .685) * (.93 + .1 * fbm(p * 3.) - .10 * smoothstep(.74, .9, n2(turn(1.) * p * vec2(60, 9))) * n2(p * 14.));
      float wet = 0.; if (front > .5) { float miss = smoothstep(.66, .84, fbm(p * 26.) * .62 + fbm(p * 3.) * .42), rim = smoothstep(-.020, -.004, d); float a = smoothstep(.004, -.004, d) * (1. - .55 * miss * (1. - rim)); vec3 film = mix(RED, RED * .58, rim * .8 + .25 * n2(p * 9.)); base = mix(base, film, a); wet = a; }
      if (hasMarks > 0. && front > .5) { float w = texture(marks, (p - window.xy) / vec2(window.z, -window.w) + .5).a; float g = fbm(p * 26.) * .75 + n2(p * 120.) * .25; base = mix(base, base * vec3(.10, .20, .72), w * smoothstep(.74, .44, g * (1.3 - .35 * w) - .06)); }
      float day = max(0., dot(n, l)); vec3 c = base * (DAY * key * day * lit + vec3(.17, .16, .15) * (.6 + .4 * n.z));
      vec3 v = reflect(r, normalize(n + wet * .1 * (vec3(h1(p * 911.), h1(p * 733.), .5) - .5))); return c + wet * .012 * room(v) * (.4 + .6 * lit);
    }

    vec3 trace(vec3 o, vec3 r, vec2 k) {
      vec3 l = normalize(sun + vec3(k - .5, 0) * .22);
      if (scene > 1.5) { // the print on the table
        float t = -o.z / r.z, s = 0.; bool hit = false; if (tip.w > 0.) { for (int i = 0; i < 80; i++) { float d = pencil(o + r * s); if (d < .002) { hit = true; break; } s += d; if (s > t) break; } }
        if (hit) { vec3 p = o + r * s; vec2 e = vec2(.003, 0); float d = pencil(p); vec3 n = normalize(vec3(pencil(p + e.xyy), pencil(p + e.yxy), pencil(p + e.yyx)) - d), w = normalize(lean); float z = dot(p - tip.xyz, w), out_ = length(p - tip.xyz - w * z); vec3 c = z < .22 ? vec3(.02, .06, .25) : out_ > .160 ? vec3(.012, .036, .13) : vec3(.42, .27, .15) * (.8 + .3 * n2(vec2(z * 3., out_ * 90.))); float f = z < .22 || out_ < .160 ? .06 : .9; return c * (DAY * key * max(0., dot(n, l)) + .16) + f * ramp(vec3(.05), abs(dot(n, r))) * room(reflect(r, n)); }
        vec3 p = o + r * t; if (p.x > sheet.x && p.x < sheet.y && p.y > sheet.z && p.y < sheet.w) return paper(p.xy, vec3(0, 0, 1), r, l, shade(p, l), 1., vec3(1, 0, 0));
        t = (-.05 - o.z) / r.z; p = o + r * t; vec2 q = p.xy + l.xy / l.z * .05 * (.6 + .8 * k.y); float lit = q.x > sheet.x && q.x < sheet.y && q.y > sheet.z && q.y < sheet.w ? 0. : 1.; float g = fbm(p.xy * 9.), stain = fbm(p.xy * .7 + 3.); vec3 base = vec3(.040, .042, .045) * (.7 + .5 * g + .5 * stain); return base * (DAY * key * l.z * lit * shade(p, l) + .25) + .035 * (.4 + .9 * stain) * room(reflect(r, normalize(vec3((k - .5) * .16, 1)))) * mix(.35, 1., lit);
      }
      float best = 1e9; int what = 0; vec3 n = vec3(0, 0, 1), p; float s, side;
      if (roll.w > 0.) { vec2 q = o.xz - roll.xy; float A = dot(r.xz, r.xz), B = dot(q, r.xz), C = dot(q, q) - roll.z * roll.z, D = B * B - A * C; if (D > 0.) { float t = (-B - sqrt(D)) / A; if (t > 0.) { best = t; what = 1; } } }
      if (sheet.x < sheet.y) { vec3 m; float ss, sd, t = page(o, r, ss, m, sd); if (t < best) { best = t; what = 2; s = ss; n = m; } }
      // Into the type: long steps while high above it, and back to the exact place once below it.
      float t = max(0., (high_ - o.z) / r.z), was = t; bool in_ = false; for (int i = 0; i < 46; i++) { p = o + r * t; if (t > best) break; float h = field(p.xy); if (p.z < h) { in_ = true; break; } if (p.z < -1.02) { in_ = true; break; } was = t; t += clamp((p.z - h) * .55, .006, .045 + max(0., high_ - .1) * .05); }
      if (in_) { float a = was, b = t; for (int i = 0; i < 6; i++) { float m = (a + b) * .5; vec3 q = o + r * m; if (q.z < field(q.xy)) b = m; else a = m; } if (b < best) { best = b; what = 3; } }
      if (what == 0) return vec3(.02);
      p = o + r * best;
      if (what == 1) { // the roller: rubber, and red ink that shines like lacquer
        n = normalize(vec3(p.x - roll.x, 0, p.z - roll.y)); float a = atan(n.x, n.z) * roll.z - roll.x; vec2 q = vec2(a, p.y); vec3 m = normalize(n + vec3(1, 1, 1) * .05 * (vec3(n2(q * vec2(34, 26)), n2(q * vec2(30, 36) + 9.), .5) - .5) + .012 * (vec3(h1(q * 331.), h1(q * 917.), .5) - .5)); float day = max(0., dot(m, l)); return RED * .62 * (DAY * key * day * .8 + .08) + ramp(vec3(.045), abs(dot(m, r))) * room(reflect(r, m)) * .85; }
      if (what == 2) { vec3 tan = vec3(n.z, 0, -n.x); float front = 0.; bool turned = s < peel.x - .0001; if (dot(n, r) > 0.) n = -n; if (turned) { front = dot(p.xz - vec2(peel.x, peel.w + peel.y), n.xz) > 0. ? 1. : 0.; if (s < peel.x - peel.y * peel.z) front = n.z > 0. ? 1. : 0.; } tan = vec3(n.z, 0, -n.x) * (front > .5 ? -1. : 1.); return paper(vec2(s, p.y), n, r, l, shade(p + n * .02, l), front, tan); }
      vec4 m = bed(p.xy); vec2 e = vec2(.0022, 0); float h = high(p.xy, m) + fine(p.xy, m); vec4 mx = bed(p.xy + e.xy), my = bed(p.xy + e.yx); n = normalize(vec3(h - high(p.xy + e.xy, mx) - fine(p.xy + e.xy, mx), h - high(p.xy + e.yx, my) - fine(p.xy + e.yx, my), e.x));
      float lit = shade(p + n * .004 + vec3(0, 0, .002), l), day = max(0., dot(n, l)), deep = m.y < -5. ? 0. : m.x > .29 ? -.23 : 0.;
      float open = 0.; for (int i = 0; i < 5; i++) { float w = (float(i) + k.x) * 1.2566, d = .05 + .11 * k.y; open += clamp((field(p.xy + vec2(cos(w), sin(w)) * d) - p.z) / d, 0., 1.2); } open = 1. - .72 * clamp(open / 5., 0., 1.2);
      if (m.y < -5.) { vec2 q = p.xy - vec2(${(-FULL / 2).toFixed(3)}, 0); float d = max(abs(q.x) - ${(FULL / 2).toFixed(3)}, abs(q.y) - 1.07);
        if (d < 0.) return vec3(.16, .155, .15) * (DAY * key * day * lit + .1 * open);
        if (d < 1.56) { float g = wood(abs(q.x) - ${(FULL / 2).toFixed(3)} > abs(q.y) - 1.07 ? p.yx : p.xy); vec3 c = mix(vec3(.23, .125, .062), vec3(.115, .055, .026), g) * (1. - .45 * smoothstep(.45, .8, fbm(p.xy * 1.7))); return c * (DAY * key * day * lit * .9 + .15 * open) + .03 * room(reflect(r, n)) * open; }
        return vec3(.03, .032, .034) * (DAY * key * day * lit + .2) + .10 * room(reflect(r, normalize(n + .1 * (vec3(k, .5) - .5)))); }
      // Type metal: bright where it is worn, grey and dirty where nothing touches it.
      float own = fract(m.w * 7.31), worn = smoothstep(.012, -.004, m.x), grime = smoothstep(.30, .78, fbm(p.xy * 6. + m.w * 9.)); float red = ink(p.xy, m) * step(-.05, p.z);
      vec3 metal = mix(vec3(.34, .345, .35), vec3(.66, .665, .67), worn) * (.86 + .22 * own); if (m.x > .29) metal = vec3(.60, .60, .58) * (.85 + .2 * own);
      float rough = mix(.34, .16, worn); vec3 v = reflect(r, normalize(n + rough * (vec3(k, fract(k.x * 7. + k.y)) - .5))); if (dot(v, n) < 0.) v = reflect(v, n);
      float dirty = (1. - worn) * mix(.35, .92, grime) * (m.x > .29 ? .55 : 1.); vec3 c = metal * room(v) * open * (.35 + .65 * lit) * 1.05 + metal * .17 * DAY * key * day * lit; c = mix(c, vec3(.030, .026, .024) * (DAY * key * day * lit + .25 * open) + .015 * room(v), dirty * .72);
      // a little old ink that nobody got out of the corners
      c = mix(c, RED * .30 * (DAY * key * day * lit + .12), (1. - worn) * smoothstep(.10, .02, m.x) * smoothstep(.5, .75, fbm(p.xy * 5. + 4.)) * .4);
      if (red > 0.) { vec2 q = p.xy; vec3 b = normalize(n + .22 * (vec3(n2(q * 62.), n2(q * 62. + 9.), .5) - .5) + .10 * (vec3(n2(q * 150.), n2(q * 150. + 9.), .5) - .5)); vec3 w = RED * .85 * (DAY * key * max(0., dot(b, l)) * lit + .10) + ramp(vec3(.05), abs(dot(b, r))) * room(reflect(r, b)) * .8; c = mix(c, w, red); }
      return c;
    }

    void main() {
      vec2 px = gl_FragCoord.xy, q = (at - .5) * vec2(16. / 9., 1.); q = turn(twist) * q;
      vec3 f = normalize(look - eye), u = normalize(cross(f, vec3(0, 1, .0001))), v = cross(u, f), sum = vec3(0); float far = length(look - eye);
      vec3 rd = normalize(f * zoom + u * q.x + v * q.y);
      for (int i = 0; i < 4; i++) {
        vec2 a = vec2(h1(px + seed * 17.3 + float(i) * 71.), h1(px.yx + seed * 5.1 + 40. + float(i) * 37.)), b = vec2(h1(px + seed * 11.7 + 300. + float(i) * 13.), h1(px.yx + seed * 3.3 + 700. + float(i) * 29.));
        vec2 j = (b - .5) * 1.1 / 1080.; vec3 way = normalize(f * zoom + u * (q.x + j.x) + v * (q.y + j.y)), aim = eye + way * far / dot(way, f);
        vec2 c = sqrt(a.x) * vec2(cos(a.y * 2. * PI), sin(a.y * 2. * PI)) * lens; vec3 from = eye + u * c.x + v * c.y;
        sum += min(trace(from, normalize(aim - from), vec2(b.y, a.x)), vec3(6));
      }
      colour = vec4(sum / 4., 1);
    }`);

// ---- The film: glow, tone, words, grain. ----
const small = pass(`uniform sampler2D from; uniform vec2 dir; void main() { vec3 c = vec3(0); float w = 0.; for (int i = -8; i <= 8; i++) { float g = exp(-float(i * i) / 24.); c += min(texture(from, at + dir * float(i)).rgb, vec3(5)) * g; w += g; } colour = vec4(c / w, 1); }`);
const develop = pass(NOISE + `
    uniform sampler2D light, glow, words; uniform float frame, gain, dark;
    void main() {
      vec2 px = gl_FragCoord.xy; vec3 c = texture(light, at).rgb, g = texture(glow, at).rgb; c = c * .93 + g * vec3(.10, .085, .08);
      c *= gain * (1. - .42 * pow(length((at - .5) * vec2(1.2, 1.)) * 1.25, 2.6));
      float m = max(c.r, max(c.g, c.b)), s = m * (1. + m * .10) / (1. + m * .72); c *= s / max(m, 1e-4); c = mix(c, vec3(s), .10 * smoothstep(.75, 1.2, s)); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .55); float l = dot(c, vec3(.3, .59, .11));
      c = mix(vec3(l), c, .93); c = c * vec3(1.015, 1., .985) + vec3(-.004, .004, .012) * (1. - l);
      float w = texture(words, vec2(at.x, 1. - at.y)).a * (.93 + .07 * n2(px * .7)); c = mix(c, dark > .5 ? vec3(.115, .10, .095) : vec3(.95, .93, .87), w);
      float gr = n2(px * .62 + frame * 31.) + n2(px * .93 + frame * 17.) - 1.; c += gr * (.018 + .085 * l * (1. - l)); colour = vec4(clamp(c, 0., 1.) * .985 + .008, 1);
    }`);

const MAP = target(4096, 2048), LIGHT = target(1920, 1080), HALF = target(480, 270), GLOW = target(480, 270);
const words = sheet(1920, 1080), marks = sheet(4096, 2048), wordsPicture = drawn(words), marksPicture = drawn(marks);
let baked = "";
function setBed(list, window, mirror) {
  const what = JSON.stringify([list, window, mirror]); if (what === baked) return; baked = what; const sorts = [], more = [];
  for (const p of list) { sorts.push(mirror * (p.u + p.w / 2) , p.row ? -.56 : .56, p.up ?? 0, p.l ? LETTERS.indexOf(p.l) : -1); more.push(p.w / 2 - THIN / 4, .1 + hash(p.id + 3) * .8, 0, 0); }
  while (sorts.length < 80) { sorts.push(0, 99, 0, -1); more.push(0, 0, 0, 0); } bake(MAP, { atlas, window, sorts, more, count: list.length, mirror });
}

// ---- The proofreader's sign: a stroke between two letters, and # for "space". ----
const gapU = () => [...LINES[1]].slice(0, GAP).reduce((u, l) => u + WIDE[l], 0);
const wob = (n, k) => (hash(n * 3.7 + k) - .5) * .03, U0 = gapU();
const SIGN = [[[U0 + .02, .02], [U0 - .01, -.5], [U0 - .03, -1.22]], [[U0 - .20, -1.36], [U0 - .29, -1.92]], [[U0 - .04, -1.92], [U0 + .06, -1.34]], [[U0 - .42, -1.53], [U0 + .22, -1.47]], [[U0 + .19, -1.71], [U0 - .46, -1.76]]];
const SIGNS = [[AT.mark, .42], [AT.mark + .56, .20], [AT.mark + .94, .20], [AT.mark + 1.32, .20], [AT.mark + 1.70, .20]];
const along = (n, p) => { const s = SIGN[n], k = clamp(p) * (s.length - 1), i = Math.min(s.length - 2, Math.floor(k)), f = k - i; return [mix(s[i][0], s[i + 1][0], f) + wob(n, Math.floor(p * 9)) * .15, mix(s[i][1], s[i + 1][1], f)]; };
const pencilAt = (t) => { // on the paper while it draws, in the air between
  const all = SIGNS.flatMap(([at, long], n) => [[at, [...along(n, 0), 0]], [at + long, [...along(n, 1), 0]]]); if (t < all[0][0]) return [...along(0, 0), 0].map((v, i) => v + [.5, .4, 1.6][i] * (1 - keys(t, [[AT.mark - .5, 0], [AT.mark, 1, "ease-in"]]))); const last = all.at(-1); if (t > last[0]) { const k = keys(t, [[last[0], 0], [last[0] + .5, 1, "ease-in"]]); return last[1].map((v, i) => v + [1.6, -1.2, 3][i] * k); }
  const n = all.findLastIndex(([at]) => at <= t + 1e-9), [a, p] = all[n], [b, q] = all[Math.min(n + 1, all.length - 1)], k = b > a ? clamp((t - a) / (b - a)) : 0; if (n % 2) return p.map((v, i) => mix(v, q[i], k * k * (3 - 2 * k)) + (i === 2 ? .16 * Math.sin(Math.PI * k) : 0)); return [...along(n / 2, k), 0]; };
function drawMarks(t, window) {
  const g = marks, X = (u) => (u - window[0]) / window[2] * 4096 + 2048, Y = (y) => (window[1] - y) / window[3] * 2048 + 1024; g.clearRect(0, 0, 4096, 2048); g.lineCap = "round"; g.strokeStyle = "#000";
  SIGNS.forEach(([at, long], n) => { const p = clamp((t - at) / long); if (p <= 0) return; for (let i = 0; i < 60 * p; i++) { const a = along(n, i / 60), b = along(n, Math.min(p, (i + 1) / 60)); g.lineWidth = (.050 + .016 * Math.sin(i * .11 + n * 2)) * 4096 / window[2]; g.globalAlpha = .55 + .3 * Math.sin(Math.min(1, i / 50) * 2.6); g.beginPath(); g.moveTo(X(a[0]), Y(a[1])); g.lineTo(X(b[0]), Y(b[1])); g.stroke(); } }); g.globalAlpha = 1; }

// ---- The shots. Each says where the eye is, what lies there and how it moves, at any moment. ----
const ALL = [-FULL / 2, 0, 9.6, 4.8], NONE = [1, -1, 0, 0], SHEET = [-FULL - 1.05, 1.05, -2.35, 2.35], PRINT = [-1.05, FULL + 1.05, -4.1, 2.1];
const plain = { sun: [-.62, .55, .62], key: 1, gain: 1, twist: 0, lens: .12, zoom: 2, scene: 1, sheet: NONE, peel: [-99, 1, 2.6, .003], roll: [0, 0, 1, 0], tip: [0, 0, 0, 0], lean: [0, 0, 1], inked: [9, 9], high_: .01, hasMarks: 0, open: 0, window: ALL };
const hit = (t, at, long = .16) => clamp((t - at + long) / long) ** 1.6;                       // arrives at `at`, still fast
const inking = (t, from, long) => { const x = keys(t, [[from, 1.6], [from + long, -FULL - 2, "cubic-bezier(.35, .1, .6, .95)"]]); return { roll: [x, .95, .95, 1], inked: [x, 9] }; };
// The sheet lets go letter by letter: it waits for each word that turns up in it.
const peeling = (t, from, stops, space) => { const c = keys(t, [[from, SHEET[0]], ...stops]); return { peel: [c, .56, 2.95, .003 + 1.1 * (1 - keys(t, [[from - .5, 0], [from - .37, 1, "ease-in"]]))], sheet: SHEET, inked: [-99, 9], open: space }; };
function shot(t) {
  if (t < AT.ink) { const n = [...LINES[1]], at = {}; n.forEach((_, i) => { at[i] = (1 - hit(t, .5 + i * .5, .2)) * 7 + (t < .5 + i * .5 - .2 ? 9 : 0); });
    const x = keys(t, [[0, -.4], [4.4, -4.3, "cubic-bezier(.3, .1, .5, 1)"], [5, -4.45]]); return { ...plain, at, eye: [x - .7, -3.9, 2.35], look: [x - .25, -.42, -.03], twist: .05, lens: .095, zoom: 2.0, window: [x - .6, 0, 7.2, 3.6] }; }
  if (t < AT.lay) return { ...plain, ...inking(t, AT.ink, 2.3), eye: [-1.5, -5.6, 3.7], look: [-3.35, -.1, .15], twist: .04, zoom: 1.5, lens: .14 };
  if (t < AT.proof) { const x = keys(t, [[AT.lay, -3.3], [AT.peel, -3.2], [AT.peel + 1.15, .3, EASE], [AT.peel + 1.5, .4], [AT.peel + 2.7, 4.7, EASE], [AT.proof, 4.95]]); return { ...plain, ...peeling(t, AT.peel, [[AT.peel + 1.1, -.95, EASE], [AT.peel + 1.5, -.9], [AT.peel + 2.6, 1.95, EASE], [AT.proof, 2.1]], 0), eye: [x + .1, -4.6, 8.2], look: [x, -.02, .9], zoom: 1.5, lens: .14, twist: .02 }; }
  if (t < AT.open) { const e = keys(t, [[AT.proof, 0], [AT.open, 1, "ease-out"]]), p = pencilAt(t); return { ...plain, scene: 2, sheet: PRINT, window: [FULL / 2, 0, 9.6, 4.8], tip: [...p, t < AT.mark + 2.45 ? 1 : 0], lean: [.62, -.42, .9], hasMarks: 1, eye: [mix(3.0, 3.1, e), mix(-4.6, -4.1, e), mix(7.6, 6.9, e)], look: [mix(3.3, 3.15, e), mix(-.45, -.75, e), 0], zoom: 1.5, lens: .10, twist: -.03, sun: [-.75, .5, .5] }; }
  if (t < AT.again) { const o = keys(t, [[AT.slide, 0], [AT.slide + .5, 1.06, "cubic-bezier(.5, 0, .3, 1)"], [AT.drop, 1.06], [AT.drop + .1, 1, "ease-out"]]), up = keys(t, [[AT.drop - .17, .95], [AT.drop, .06, "ease-in"], [AT.drop + .08, .10], [AT.drop + .2, 0, "ease-in"]]), e = keys(t, [[AT.open, 0], [AT.drop, .35, "ease-in-out"], [AT.again, 1, "ease-out"]]), x = -U0 - .2;
    return { ...plain, open: o, drop: t >= AT.drop - .17 ? up : null, inked: [-99, 9], high_: t >= AT.drop - .17 && up > .005 ? .75 : .01, eye: [x - mix(1.1, .55, e), mix(-3.9, -2.55, e), mix(2.5, 2.05, e)], look: [x + mix(-.2, .02, e), mix(-.45, -.55, e), mix(-.05, -.16, e)], zoom: 1.95, lens: mix(.12, .085, e), twist: .06, window: [x, 0, 6, 3] }; }
  if (t < AT.press) return { ...plain, ...inking(t, AT.again - .2, 1.35), inked: [-99, 9], open: 1, drop: 0, eye: [-1.5, -5.6, 3.7], look: [-3.35, -.1, .15], twist: .04, zoom: 1.5, lens: .14 };
  if (t < AT.right) { const x = keys(t, [[AT.press, -3.3], [AT.lift, -3.2], [AT.lift + 1.05, .2, EASE], [AT.lift + 1.5, .3], [AT.lift + 2.6, 4.9, EASE], [AT.right, 5.15]]); return { ...plain, ...peeling(t, AT.lift, [[AT.lift + 1.0, -1.3, EASE], [AT.lift + 1.5, -1.25], [AT.lift + 2.5, 1.95, EASE], [AT.right, 2.1]], 1), drop: 0, eye: [x + .1, -4.6, 8.2], look: [x, -.02, .9], zoom: 1.5, lens: .14, twist: .02 }; }
  const e = keys(t, [[AT.right, 0], [AT.end, 1, "ease-in-out"]]); return { ...plain, scene: 2, sheet: PRINT, open: 1, drop: 0, window: [FULL / 2, 0, 9.6, 4.8], eye: [mix(3.3, 3.1, e), mix(-4.9, -4.3, e), mix(6.6, 5.9, e)], look: [mix(3.45, 3.2, e), mix(-.75, -.85, e), 0], zoom: 1.5, lens: .12, twist: .03, sun: [keys(t, [[AT.right, -1.05], [AT.end, -.55]]), .62, .34], key: 1.15 };
}

const PASSES = 12;
stage.draw((time) => {
  const frame = Math.floor(time * fps + .01), t0 = frame / fps, now = shot(t0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, LIGHT.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (now.hasMarks) drawMarks(t0, now.window); const ink = marksPicture();
  // The shutter is open for half a frame; each pass is a moment in it, and a new place on the lens.
  for (let i = 0; i < PASSES; i++) { const s = shot(t0 + (i + .5) / PASSES * .5 / fps), list = pieces(s.open, s.at); if (s.drop !== undefined && s.drop !== null) list.push({ l: null, row: 1, u: U0 + .0, w: SPACE, up: s.drop, id: 47 }); setBed(list, s.window, s.scene > 1.5 ? 1 : -1);
    shoot(LIGHT, { ...s, map: MAP.t, marks: ink, seed: (frame % 97) * 8 + i }, 1 / PASSES); }
  small(HALF, { from: LIGHT.t, dir: [1 / 480, 0] }); small(GLOW, { from: HALF.t, dir: [0, 1 / 270] });
  const w = words; w.clearRect(0, 0, 1920, 1080); w.font = SMALL; w.fillStyle = "#fff"; const say = SAYS.find(([a, b]) => t0 >= a - 1e-6 && t0 < b - 1e-6), said = say ? say.slice(2).filter(([, at]) => t0 >= at - 1e-6) : [];
  if (said.length) stage.says(said.map(([text]) => text).join(" "), () => said.forEach(([text], i) => w.fillText(text, 116, 930 + i * 62)));
  develop(null, { light: LIGHT.t, glow: GLOW.t, words: wordsPicture(), frame: frame % 997, gain: now.gain, dark: say && DARK.includes(say[0]) ? 1 : 0 });
});

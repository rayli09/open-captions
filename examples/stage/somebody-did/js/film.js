const W = 1920, H = 1080, { min, max, floor, exp, sin, cos, PI, round, abs, hypot, sign } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => a + (b - a) * p,
  ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => p * p * (3 - 2 * p), out = (p, n = 3) => 1 - (1 - p) ** n, into = (p, n = 3) => p ** n;

// ---------------------------------------------------------------- the bench: every picture is a photograph, and a few lines of code move what moves in it
// `PICTURES`: `code` sets `base`, the light at a point p, p.y from -1 to 1; `photo(p)` reads the picture of that name, `other(p)` a second one (`more`), T is the seconds since the cut,
// in the run `now`, from the middle of the picture's moment, about -.3 to .3 s. `by`: how much light. Without `code` the photograph is shown as it is, and the camera moves.
const GL = document.getElementById("film").getContext("webgl2", { antialias: false, preserveDrawingBuffer: true });
for (const e of ["EXT_color_buffer_float", "EXT_color_buffer_half_float", "OES_texture_float_linear"]) GL.getExtension(e);
const VERT = `#version 300 es
    void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(p * 4. - 1., 0., 1.); }`;
const STILL = (code, mid) => `#version 300 es
    precision highp float; precision highp int; precision highp sampler2D;
    uniform sampler2D one, two; uniform float T, by; out vec4 colour; ${NOISE}
    #define now (T - ${mid.toFixed(3)})
    vec3 light(vec3 c) { return pow(c, vec3(.92)) * 1.55; }      // a photograph has been printed once already: some of that is taken back before \`FILM\` prints it again
    vec2 on(vec2 p) { return p * vec2(.28125, .5) + .5; }
    vec3 photo(vec2 p) { return light(texture(one, on(p)).rgb); }
    vec3 photo(vec2 p, float lod) { return light(textureLod(one, on(p), lod).rgb); }
    vec3 other(vec2 p) { return light(texture(two, on(p)).rgb); }
    vec3 other(vec2 p, float lod) { return light(textureLod(two, on(p), lod).rgb); }
    vec2 stir(vec2 p, float n) { return vec2(fbm(p * n, 3), fbm(p * n + vec2(5.2, 1.3), 3)) - .5; }
    void main() { vec2 p = (gl_FragCoord.xy - vec2(960., 540.)) / 540.; vec3 base; ${code} colour = vec4(max(base, 0.) * by, 1.); }`;

const shaded = (code) => { const P = GL.createProgram(); for (const [k, s] of [[GL.VERTEX_SHADER, VERT], [GL.FRAGMENT_SHADER, code]]) { const o = GL.createShader(k); GL.shaderSource(o, s); GL.compileShader(o); if (!GL.getShaderParameter(o, GL.COMPILE_STATUS)) { const e = GL.getShaderInfoLog(o), n = +(/0:(\d+)/.exec(e) || [0, 1])[1]; throw Error(e + "\n" + s.split("\n").slice(max(0, n - 2), n + 1).join("\n")); } GL.attachShader(P, o); }
  GL.linkProgram(P); if (!GL.getProgramParameter(P, GL.LINK_STATUS)) throw Error(GL.getProgramInfoLog(P)); const at = {}; return { P, at: (n) => at[n] ??= GL.getUniformLocation(P, n) }; };
const cloth = (kind, levels = 1, w = W, h = H) => { const tex = GL.createTexture(); GL.bindTexture(GL.TEXTURE_2D, tex); GL.texStorage2D(GL.TEXTURE_2D, levels, kind, w, h); for (const [k, v] of [[GL.TEXTURE_MIN_FILTER, levels > 1 ? GL.LINEAR_MIPMAP_LINEAR : GL.LINEAR], [GL.TEXTURE_MAG_FILTER, GL.LINEAR], [GL.TEXTURE_WRAP_S, GL.MIRRORED_REPEAT], [GL.TEXTURE_WRAP_T, GL.MIRRORED_REPEAT]]) GL.texParameteri(GL.TEXTURE_2D, k, v); return tex; };
const board = (tex) => { const fb = GL.createFramebuffer(); GL.bindFramebuffer(GL.FRAMEBUFFER, fb); GL.framebufferTexture2D(GL.FRAMEBUFFER, GL.COLOR_ATTACHMENT0, GL.TEXTURE_2D, tex, 0); return { tex, fb }; };
const use = (S, fb, tex, set) => { GL.useProgram(S.P); GL.bindFramebuffer(GL.FRAMEBUFFER, fb); GL.viewport(0, 0, W, H); tex.forEach(([n, x], i) => { GL.activeTexture(GL.TEXTURE0 + i); GL.bindTexture(GL.TEXTURE_2D, x); GL.uniform1i(S.at(n), i); }); for (const [n, v] of Object.entries(set)) v.length ? GL["uniform" + v.length + "fv"](S.at(n), v) : GL.uniform1f(S.at(n), v); GL.drawArrays(GL.TRIANGLES, 0, 3); };

// ---------------------------------------------------------------- the pictures
const PICTURES = {
  tapdry: { photo: "tap", by: 1.3 },
  // whose turn it is: the light goes from pawn to pawn; T is where it stands
  lit: { photo: "four", code: `base = photo(p) * (.16 + 1.75 * exp(-pow((p.x - T) * 3.4, 2.)));` },
  // the drop is drawn: it swells, gets a waist and lets go at 1.8 s, and has the room in it upside down
  tap: { by: 1.3, code: `base = photo(p); float t = min(T, 1.8), late = max(T - 1.8, 0.), r = .050 + .052 * S(-.3, 1.7, t), y0 = .275 - r * (.10 + 1.15 * S(.3, 1.8, t)) - 6.2 * late * late, v = 1. + 5. * late;
      vec2 d = p - vec2(.0 + .003 * sin(T * 9.) * step(late, 0.), y0); float up = max(d.y, 0.) / r; vec2 n = vec2(d.x * (1. + .5 * pow(min(up, 1.7), 1.7) * step(late, 0.)), d.y / v * (d.y > 0. ? mix(.58, .90, S(.0, .05, late)) : 1.)) / r; float l = length(n);
      if (l < 1.) { float z = sqrt(1. - l * l); vec3 in_ = photo(vec2(.55, .0) - n * vec2(1.5, 1.1) * (1.4 - .6 * z), 3.) * 1.25 * S(1., .72, l) + .02; in_ += vec3(1.5, 1.6, 1.5) * S(.16, .05, length((n - vec2(-.40, .38)) * vec2(1., .75))) + vec3(.5, .55, .5) * S(.10, .0, abs(l - .84)) * S(.1, -.9, n.y) * .6; base = mix(base, in_, S(1., .95, l)); }` },
  stain: { by: .55 },
  sink: { by: .75, code: `vec2 q = (p - vec2(.0, -.06)) * vec2(1., 2.1); float l = length(q); base = photo(p + normalize(q) * .006 * sin(l * 34. - T * 26.) * S(.12, .4, l) * exp(-l * .5));` },
  simmer: { by: .55, code: `base = photo(p + .010 * S(1.1, .2, length(p - vec2(-.1, .0))) * stir(p + T * vec2(.1, .35), 3.5)); base += vec3(.16, .17, .17) * S(.45, .85, fbm(vec2(p.x * 1.3, p.y - T * .7) + .8 * fbm(p * 1.5 - vec2(0., T * .5), 3), 4));` },
  // two photographs, before and after: the second comes down over the first behind a front, the middle first. `headAt` knows where it is
  boiling: { photo: "rim", more: "over", code: `float l = max(0., T - 1.12), head = .198 - l * (.30 + .62 * l), up = S(.1, 1.3, T), side = S(.16, .55, abs(p.x));
      float front = head + 2.2 * min(p.x * p.x, .03) + side * (.22 + .10 * noise(vec2(p.x * 5., 2.))) + .012 * (noise(vec2(p.x * 24., 7.)) - .5), wall = S(.21, .15, p.y);
      vec2 rise = vec2(0., .11 * (1. - up) * S(.14, .22, p.y) * S(.62, .40, p.y)); vec3 before = photo(p + .006 * stir(p + vec2(0., T * .4), 4.)), after = other(p + rise + .005 * stir(p - vec2(0., T * .5), 4.) * (1. - wall));
      float k = mix(1., S(-.012, .012, p.y - front), wall); base = mix(before, after, k); float wet = S(.12, .5, dot(after, vec3(.33))); base *= 1. - .55 * wall * wet * S(-.05, .0, p.y - front) * (1. - k); base += .30 * after * wall * wet * S(.035, .0, abs(p.y - front - .02)) * k;
      base += vec3(.20, .22, .23) * S(.42, .85, fbm(vec2(p.x * 1.3 + .4 * sin(p.y * 2.6 + T), p.y - T * .9) + .9 * fbm(p * 1.5 - vec2(0., T * .6), 3), 5)) * S(.25, .7, p.y) * exp(-pow(p.x - .3, 2.) * .8);` },
  near: {}, four: {}, 
  nose: { by: .9, code: `base = photo(p * (1. + .010 * sin(now * 9.) * S(.9, .2, length(p))));` }, peephole: { by: 1.3 },
  egg: { code: `base = photo(p + vec2(.007 * sin(now * 14. + p.y * 3.), 0.) * S(-1., .5, p.y));` },
  burner: { by: 1.05, code: `vec3 c = photo(p); float a = atan(p.y * 1.7, p.x), f = noise(vec2(a * 9., T * 13.)) - .5, l = length(p * vec2(1., 1.7)), out_ = S(.75, 1.0, l) * S(1.5, 1.2, l); c = photo(p * (1. + .035 * f * out_)); base = c * (1. + S(.02, .25, c.b - c.r) * (.35 + .7 * f));` },
  moon: { code: `base = photo(p + vec2(.03 * now, 0.)).rrr * vec3(1.02, 1., .96);` },
  drum: { by: .9, code: `base = photo(p + .20 * now * stir(p - vec2(0., .2 * now), 2.4) + vec2(0., .04 * now));` },
  coin: { by: .8 },
  manhole: { by: 1.7, code: `base = photo(p + .004 * stir(p + T, 9.));` },
};
const load = (n) => { const p = new Image(); p.src = `assets/pictures/${n}.jpg`; return p.decode().then(() => { GL.activeTexture(GL.TEXTURE0); const x = cloth(GL.SRGB8_ALPHA8, 8, p.naturalWidth, p.naturalHeight); GL.pixelStorei(GL.UNPACK_FLIP_Y_WEBGL, true); GL.texSubImage2D(GL.TEXTURE_2D, 0, 0, 0, GL.RGBA, GL.UNSIGNED_BYTE, p); GL.pixelStorei(GL.UNPACK_FLIP_Y_WEBGL, false); GL.generateMipmap(GL.TEXTURE_2D); for (const k of [GL.TEXTURE_WRAP_S, GL.TEXTURE_WRAP_T]) GL.texParameteri(GL.TEXTURE_2D, k, GL.CLAMP_TO_EDGE); photos[n] = x; }); };
const photos = {}, programs = {}, boards = [0, 1].map(() => board(cloth(GL.RGBA16F, 8))), ready = Promise.all(["500 80px Soft", "600 80px Soft", "700 80px Soft", "700 30px Mono"].map((x) => document.fonts.load(x)).concat([...new Set(Object.entries(PICTURES).flatMap(([n, o]) => [o.photo || n, o.more || []].flat()))].map(load)));
// two boards, as many pictures as ever show at once. In the run a picture's `now` counts from the middle of its moment
function picture(name, T, k) { const o = PICTURES[name], S = programs[name] ??= shaded(STILL(o.code || "base = photo(p);", 0)); use(S, boards[k].fb, [["one", photos[o.photo || name]], ["two", photos[o.more] || null]], { T, by: o.by || 1 }); GL.activeTexture(GL.TEXTURE0); GL.bindTexture(GL.TEXTURE_2D, boards[k].tex); GL.generateMipmap(GL.TEXTURE_2D); return boards[k].tex; }

// ---------------------------------------------------------------- a screen, filmed: a sheet the apps are drawn on (js/apps.js) stands in front of a picture, leans, falls out of focus and throws its shadow
const UI = new OffscreenCanvas(W, H), ui = UI.getContext("2d"), uiTex = cloth(GL.SRGB8_ALPHA8, 8, W, H); for (const k of [GL.TEXTURE_WRAP_S, GL.TEXTURE_WRAP_T]) GL.texParameteri(GL.TEXTURE_2D, k, GL.CLAMP_TO_EDGE);
const SCREEN = shaded(`#version 300 es
    precision highp float; uniform sampler2D one, two; uniform vec4 lean, at_; uniform vec3 crop; uniform float back, turn; out vec4 colour; ${NOISE}
    void main() { vec2 p = (gl_FragCoord.xy - vec2(960., 540.)) / 540., P = vec2(p.x, -p.y) * 540.; vec2 b = (p + crop.xy) / crop.z; vec3 base = textureLod(one, b * vec2(.28125, .5) + .5, back).rgb;
      vec2 q = rot(turn) * (P - at_.yz); q /= 1. + dot(q, lean.xy) / 1000.; q /= at_.x; vec2 uv = q / vec2(1920., 1080.) + .5; float off = lean.z + abs(dot(q, lean.xy)) * .012;
      float dark = textureLod(two, uv + vec2(-.010, -.030), 6.).a * .55 + textureLod(two, uv + vec2(-.004, -.012), 4.).a * .30; base *= 1. - .9 * dark;
      vec4 s = textureLod(two, uv, off); vec3 c = s.a > .003 ? s.rgb / s.a : vec3(0); c = pow(c, vec3(.96)) * 1.56;
      vec2 g = fract(q * at_.x / at_.w); float dots = clamp((at_.x - 1.35) * 1.6, 0., .55); c *= mix(1., (.55 + .9 * S(.5, .1, abs(g.x - .5))) * (.6 + .6 * S(.5, .25, abs(g.y - .5))), dots);
      vec4 halo = textureLod(two, uv, 5.); c += halo.rgb * .012; c += .035 * S(.35, .0, abs(uv.x - .5 + (uv.y - .5) * .35 - .06)) * s.a;      // a little of the room in its glass
      colour = vec4(mix(base, c, clamp(s.a, 0., 1.)) + halo.rgb * .06 * (1. - s.a), 1.); }`);
// pic: the picture behind, T: its clock, crop: how it is moved and enlarged
function filmed(pic, T, { crop = [0, 0, 1], lean = [0, 0, 0], at = [1, 0, 0], back = 0, turn = 0 }) { const behind = picture(pic, T, 1); GL.activeTexture(GL.TEXTURE1); GL.bindTexture(GL.TEXTURE_2D, uiTex); GL.pixelStorei(GL.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); GL.texSubImage2D(GL.TEXTURE_2D, 0, 0, 0, W, H, GL.RGBA, GL.UNSIGNED_BYTE, UI); GL.pixelStorei(GL.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); GL.generateMipmap(GL.TEXTURE_2D);
  use(SCREEN, boards[0].fb, [["one", behind], ["two", uiTex]], { crop, lean: [...lean, 0], at_: [...at, 5], back, turn }); GL.activeTexture(GL.TEXTURE0); GL.bindTexture(GL.TEXTURE_2D, boards[0].tex); GL.generateMipmap(GL.TEXTURE_2D); return boards[0].tex; }
// ---------------------------------------------------------------- the film: one lens, one negative, one print over everything, words too
const FILM = shaded(`#version 300 es
    precision highp float; precision highp int; precision highp sampler2D;
    uniform sampler2D A, B, words, fog; uniform vec4 ma, mb, hole, ball; uniform float said, shine, melt, rush, paper, bend, seed, shade, pale, blank, over; out vec4 colour;
    ${NOISE}
    const vec2 R = vec2(1920., 1080.), C = R * .5; const float STOP = .74;
    vec3 pic(sampler2D s, vec2 p, vec4 m, float lod) { p = rot(m.y) * (p - C - m.zw) / m.x + C; return textureLod(s, vec2(p.x, 1080. - p.y) / R, lod).rgb; }
    vec3 see(vec2 p, float lod) { vec3 a = pic(A, p, ma, lod); if (melt > 0.) { vec3 b = pic(B, p, mb, lod); a = mix(a, b, melt) + melt * (1. - melt) * 1.2 * max(a, b); } return a; }
    float type_(vec2 p) { float w = texture(words, p / R).a; for (int i = 0; i < 5; i++) { float a = float(i) * 1.2566; w += texture(words, (p + 1.35 * vec2(cos(a), sin(a))) / R).a; } return w / 6.; }      // letters as the negative has them: a little soft
    // paper: nearly no colour, lighter in the middle, with stains and fibres one barely sees
    vec3 ground(vec2 p) { vec2 d = (p - C - vec2(-60., -30.)) / C; float f = fbm(p * vec2(.0035, .0046), 4), g = fbm(p * .11, 3), h = fbm(rot(.4) * p * vec2(.60, .045) + 9., 2), s = S(.60, .72, fbm(p * .0061 + 20., 4)); return vec3(1.14, 1.23, 1.36) * (1.03 - .17 * dot(d, d) * (.6 + .4 * f) + .07 * (f - .5) + .045 * (g - .5) + .035 * (h - .5)) * mix(vec3(1), vec3(.975, .960, .93), s * .5); }
    void main() {
      // the gate is not quite still, and no two frames get quite the same light
      vec2 weave = 1.5 * (vec2(noise(vec2(seed * .31, 3.)), noise(vec2(seed * .23, 8.))) - .5) + .5 * (vec2(h1(vec2(seed, 5.)), h1(vec2(seed, 6.))) - .5); float flick = 1. + .022 * (h1(vec2(seed, 7.)) - .5) + .03 * (noise(vec2(seed * .13, 1.)) - .5);
      vec2 p = vec2(gl_FragCoord.x, 1080. - gl_FragCoord.y) + weave, d = p - C; float r2 = dot(d, d) / dot(C, C), j = h1(p + seed); vec3 c = vec3(0);
      // the lens: never quite sharp, softer towards its edge, where the colours part a little. Or a rush towards its middle
      if (rush > 0.) { for (float i = 0.; i < 20.; i++) c += see(C + d * (1. - rush * (i + j) / 20.), 1.); c /= 20.; }
      else { float wide = 1.1 + 8.5 * S(.30, 1.15, r2), lod = max(0., log2(wide * .6)); for (int i = 0; i < 9; i++) { float a = float(i) * 2.4 + j * 6.28; vec2 o = vec2(cos(a), sin(a)) * sqrt(float(i) / 8.) * wide; c += vec3(see(p + o + d * .0011 * r2, lod).r, see(p + o, lod).g, see(p + o - d * .0011 * r2, lod).b); } c /= 9.; }
      // what is bright shines into the film's back and comes out round itself, reddish; what is around fogs the rest
      vec3 near_ = vec3(0), wide_ = vec3(0); for (int i = 0; i < 6; i++) { float a = float(i) * 1.047 + .3 + j; vec2 o = vec2(cos(a), sin(a)); near_ += max(see(p + 13. * o, 3.) - .55, 0.) + max(see(p + 34. * o, 4.) - .50, 0.); wide_ += see(p + 120. * o, 6.); } near_ /= 12.; wide_ /= 6.; c = mix(c, wide_, .055) + shine * min(near_, 1.6) * vec3(.42, .17, .07);
      c *= STOP * flick;
      // the word lies in the picture as light does: the picture is held back round it as far as it is bright there, and gets some of its shine
      float in_ = paper <= 0. ? 1. : over * S(.92, .62, length(p - hole.xy) / max(hole.z, 1.)); if (in_ > 0. && said > 0.) { float w = type_(p), pool = 0., halo = 0.; for (int i = 0; i < 6; i++) { float a = float(i) * 1.047 + j; vec2 o = vec2(cos(a), sin(a)); pool += texture(fog, (p + 40. * o * vec2(1.35, .8)) / R).a; halo += texture(words, (p + 11. * o) / R).a; } pool = 1. - exp(-pool * 1.7 * shade); halo /= 6.;
        float l = dot(wide_ * .5 + see(p, 5.) * .5, vec3(.3, .6, .1)) * STOP; c *= 1. - in_ * pool * clamp(1. - .085 / max(l, .001), 0., .86); c = mix(c, vec3(1.75, 1.66, 1.50), clamp(w, 0., 1.) * min(in_ * 3., 1.) * .97) + halo * in_ * vec3(.050, .042, .032); }
      // paper, with a round window in it whose edges bend and blur as it comes
      if (paper > 0.) { float cover = 0., n = bend > 0. ? 16. : 1.; float ink = 0.; for (float i = 0.; i < n; i++) { vec2 q = p - hole.xy; float z = 1. - bend * .30 * (i + j) / n * step(1.5, n); q *= z * (1. + bend * .55 * dot(q, q) / dot(C, C) * (q.x * q.x / dot(q, q) - .35)); float h = hole.z > 0. ? S(-1.6, 1.6, length(q) - hole.z) : 1.; cover += h; ink += type_(q + hole.xy) * h; } cover /= n; ink /= n;
        vec3 g = ground(p); g = mix(g, vec3(.020, .024, .022), clamp(ink / max(cover, .001), 0., 1.) * (.985 + .015 * noise(p * .5)));
        if (ball.z > 0.) { vec2 q = p - ball.xy; float l = length(q) / ball.z; vec2 k = (p - ball.xy - vec2(.55, .75) * ball.z) / ball.z; g *= 1. - .55 * exp(-dot(k * vec2(.8, 1.1), k * vec2(.8, 1.1)) * 1.3); if (l < 1.) { vec3 n = vec3(q / ball.z, sqrt(1. - l * l)); float s = max(dot(n, normalize(vec3(-.5, -.65, .6))), 0.); vec3 o = n; o.xz = rot(ball.w) * o.xz; vec3 a = mix(vec3(.10, .20, .025), vec3(.20, .33, .045), fbm(o.xy * 2.5 + o.z * 1.7, 3)); g = mix(g, a * (.16 + 1.15 * s) + .35 * pow(s, 40.), S(1., 1. - 2.5 / ball.z, l)); } }
        c = mix(c, g * flick, cover * max(paper, clamp(ink, 0., 1.) * min(1., paper * 9.))); } // the ink is there before the paper
      if (blank > 0.) c = mix(c, ground(p) * flick, blank); c = mix(c, vec3(.86, .76, .60), pale);
      float flat_ = max(paper, blank); c *= 1. - mix(.62, .10, flat_) * pow(r2, 1.35);
      // the negative: neighbouring dyes see a little of each other's light, so nothing is quite pure; the colour stays deep in the middle tones and goes only in the brightest and the darkest
      c = mat3(.955, .022, .004, .040, .960, .026, .005, .018, .970) * c; float l = dot(c, vec3(.27, .62, .11));
      // the print: a long shoulder, a cold lifted black, warm lights that stop before white
      c = c * (1. + c / 5.) / (1. + c * .92); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .62); l = dot(c, vec3(.27, .62, .11)); c = max(mix(vec3(l), c, mix(.62 + .52 * S(.02, .20, l) - .60 * S(.58, .95, l), 1., flat_)), 0.); vec3 cold = vec3(.030, .047, .055), warm = vec3(.985, .950, .875); c = cold + c * (mix(vec3(.93, .985, 1.02), warm, S(.12, .85, l)) - cold);
      // the grain: clumps in three sizes, most in the middle tones, over letters as over everything
      vec2 k = p + 37. * vec2(h1(vec2(seed, 1.)), h1(vec2(seed, 2.))); float g = noise(k * .43) * .36 + noise(k * .83 + 40.) * .40 + h1(k) * .24 - .5; vec3 tint = vec3(noise(k * .5 + 90.), noise(k * .5 + 190.), noise(k * .5 + 290.)) - .5; c += (g * .125 + tint * .034) * (.42 + 1.5 * l * (1. - l)) * mix(1., .55, flat_);
      // one frame in thirty has a speck on it
      if (h1(vec2(seed, 11.)) > .967) { vec2 s = R * h2(vec2(seed, 12.)), q = rot(6. * h1(vec2(seed, 13.))) * (p - s); c = mix(c, vec3(.80, .77, .70), .55 * S(2.6, .8, length(q * vec2(.32, 1.) + vec2(0., 2.5 * sin(q.x * .12))) * S(26., 10., abs(q.x)) + 4. * S(10., 26., abs(q.x)))); }
      colour = vec4(clamp(c, 0., 1.), 1);
    }`);


// ---------------------------------------------------------------- the words
const F = 30, INK = "#141714", FACE = "Soft", type = new OffscreenCanvas(W, H), ty = type.getContext("2d"), typeTex = cloth(GL.RGBA8, 1, W, H), fog = new OffscreenCanvas(240, 135), fogs = Object.assign(fog.getContext("2d"), { filter: "blur(6px)" }), fogTex = cloth(GL.RGBA8, 1, 240, 135);
const MID = [W / 2, 572], SIZE = 86;
function put(s, { x = MID[0], y = MID[1], size = SIZE, sx = 1, sy = 1, turn = 0, a = 1, fill = "#fff", font = "", face = FACE, align = "center", blur = 0 } = {}) { ty.save(); ty.translate(x, y); ty.rotate(turn); ty.scale(sx, sy); ty.globalAlpha = a; ty.font = `${font || 500} ${size}px "${face}"`; ty.textAlign = align; ty.fillStyle = fill; if (blur) ty.filter = `blur(${blur}px)`; ty.fillText(s, 0, 0); ty.strokeStyle = fill; ty.lineJoin = "round"; ty.lineWidth = size * (fill == INK ? .042 : .026); ty.strokeText(s, 0, 0); ty.restore(); }
const wide = (s, size = SIZE, font = "", face = FACE) => { ty.font = `${font || 500} ${size}px "${face}"`; return ty.measureText(s).width; };
// What the last words do. f: frames since the word came
function drips(f) { const T = (f + 45) / F - 1.8, gone = max(0, T - .2), y = 540 * 6.2 * gone * (gone + .32), sag = soft(ramp(f, 0, 14)); if (y < 640) put("drip?", { y: MID[1] + y + 5 * sag, sy: 1 + .10 * sag + min(1.1, y / 190), sx: 1 - min(.35, y / 900) }); }
// the run of milk comes down on the word and takes it along, the middle first
const headAt = (t) => { const l = max(0, t - 1.12); return .168 + .03 - l * (.30 + .62 * l); };      // the same as in the picture
function runsOver(f) { const t = (f + 27) / F, S = [..."over?"], w = S.map((c) => wide(c)), all = w.reduce((a, b) => a + b); let x = -all / 2; S.forEach((c, i) => { const xx = x + w[i] / 2; x += w[i]; const y = H / 2 - headAt(t - .0016 * abs(xx)) * 540 + 104, d = max(0, y - MID[1]), p = min(1, d / 260); put(c, { x: W / 2 + xx * (1 - .10 * soft(p)), y: MID[1] + d, turn: -sign(xx) * .75 * p * min(1, abs(xx) / 90), sy: 1 + .12 * p }); }); }
const HEADS = [[215, 150, 1.16], [812, 226, 1.0], [1196, 396, .90], [1466, 480, .84]];      // over each head of the photograph `four`: where, and how near; on the first, whose crown is out of the frame
function passed(f) { const at = [0, 1, 2, 3, 2, 1], n = floor(f / 9), p = f / 9 - n, [x1, y1, s1] = HEADS[at[min(5, n)]], [x0, y0, s0] = n ? HEADS[at[min(5, n - 1)]] : [x1, y1, s1], hop = n ? out(ramp(p, 0, .62), 2) : 1, land = n && p > .62 ? .10 * sin(PI * ramp(p, .62, 1)) : 0, s = mix(s0, s1, hop); put("is?", { x: mix(x0, x1, hop), y: mix(y0, y1, hop) - (n ? 64 * sin(PI * hop) : 0), turn: n ? .10 * sin(PI * hop) * (at[n] > at[n - 1] ? 1 : -1) : 0, sy: s * (1 - land), sx: s * (1 + land) }); }
// ---------------------------------------------------------------- the name, written by its own o
const NAME = "Somebody", BIG = 178, NY = 580, LINE = "Describe a small app. Then use it.";
const spots = (size, x = W / 2) => { const all = wide(NAME, size); let at = x - all / 2; return [...NAME].map((c, i) => { const next = x - all / 2 + wide(NAME.slice(0, i + 1), size), m = (at + next) / 2; at = next; return m; }); };
function ring(x, y, r, a, b) { ty.arc(x, y, r, 0, 2 * PI); ty.closePath(); ty.moveTo(x + a * cos(-.16), y + a * sin(-.16)); ty.ellipse(x, y, a, b, -.16, 0, 2 * PI, true); ty.closePath(); }
// the o: round outside, narrower inside and leaning, so one sees it roll
function o(x, y, r, turn = 0, sx = 1, sy = 1, fill = INK) { ty.save(); ty.translate(x, y); ty.scale(sx, sy); ty.rotate(turn); ty.fillStyle = fill; ty.beginPath(); ring(0, 0, r * 1.015, r * .56, r * .75); ty.fill("evenodd"); ty.restore(); }

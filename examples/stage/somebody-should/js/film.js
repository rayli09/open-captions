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

// ---------------------------------------------------------------- what is asked about, and what came of it. The middle of each is quiet enough for one word
const PICTURES = {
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
  near: {}, four: {}, pearl: { by: 1.15 }, carpet: { by: 1.5 }, letter: { by: .7 }, skin: {}, ripe: {}, dry: {}, soil: { by: .7 },
  sign: { code: `base = photo(p) * (1. + .03 * sin(T * 47.) * step(.6, noise(vec2(T * 9., 1.))));` },
  // the bus is a second photograph, on black: far for a long time, then all at once. It lies behind the drops, and its light on the road
  street: { more: "bus", code: `base = photo(p); float dist = max(2.52 - T, .02) * 5.2 + .16, s = .95 / dist; vec2 b = (p - vec2(.34 - .42 * S(4., .3, dist), .0 + .10 * s)) / s; float blur_ = clamp(2.4 - log2(max(s, .1)), 0., 4.);
      vec2 q = b * 1.05; float in_ = S(1.7, 1.2, abs(q.x)) * S(1., .8, abs(q.y)), body = S(1.04, .95, max(abs(b.x + .027) / .80, abs(b.y) / .86)); base = mix(base, min(base * .3, .05), body * S(.2, .5, T)) + other(q, blur_) * in_ * (1. + .5 * s) * S(.2, .5, T);
      vec3 fl = vec3(0); for (float i = -1.; i < 2.; i += 2.) { vec2 h = b - vec2(i * .563 - .027, -.37); float d = length(h); fl += vec3(1.35, 1.22, .95) * (.030 / (d * d * 6. + .035) * .5 + .08 * exp(-abs(h.y) * 26.) / (1. + 2.5 * abs(h.x))); if (p.y < -.05) fl += vec3(1.35, 1.1, .7) * .16 * exp(-pow(h.x * 5.5, 2.)) * exp(-abs(h.y + .6) * .8) * (.4 + .9 * noise(vec2(p.x * 9., p.y * 80.))); }
      base += fl * min(1., .35 + .25 * s) * S(.2, .5, T); base = mix(base, vec3(1.02, .94, .74), S(.62, .19, dist));` },
  // a planet, until the refrigerator opens: the same photograph by night and by day; near the end of the dive a nearer one takes over
  pea: { photo: "floor", more: "pea", code: `float zo = exp(3.9 * pow(clamp((T - 4.) / .8, 0., 1.), 2.4)), R = .062; vec2 a = p / zo, c = vec2(.0074, .0074); float day = S(-.22, .30, 2.35 * S(2.40, 3.75, T) * (1.1 - .15 * a.y) - (a.x + 1.8) * .5 - .26);
      vec3 floor_ = mix(photo(a), other((a - c) / R * .46), S(2.2, 4.5, zo)); vec2 n = (a - c) / R; float in_ = S(1.06, .92, length(n)), left = S(.7, -.8, dot(n, vec2(.85, -.35)));
      vec3 night = vec3(.0022, .0036, .0078) * (1. + fbm(a * 1.3, 4)) + floor_ * vec3(.0016, .0022, .0036); for (float s = 0.; s < 3.; s++) { float m = 7. + s * 13.; vec4 d = cells(a * m + s * 17.); if (h1(d.zw) > .35) night += vec3(.75, .70, .62) * .7 * pow(h1(d.zw + 8.), 4.) * S(.026 + .022 * s, .008, d.x); }
      night = mix(night, floor_ * (.04 + .95 * left), in_); base = mix(night, floor_ * 1.15, day);` },
  cactus: { code: `base = photo(p + vec2(.03 * now, 0.)) * (1. + .10 * S(.4, 1.6, p.x) * sin(now * 5.));` },
  avocado: {}, cookie: { by: .75 }, nose: { by: .9, code: `base = photo(p * (1. + .010 * sin(now * 9.) * S(.9, .2, length(p))));` }, button: { by: 1.35 }, pawns: {}, tin: {}, peephole: { by: 1.3 }, onion: { by: .8, code: `base = photo(p + vec2(.03, -.015) * now);` },
  orange: { by: .72, code: `base = photo(p) * (.92 + .5 * S(.9, .1, length(p - vec2(1.4 * now, .2))));` },
  egg: { code: `base = photo(p + vec2(.007 * sin(now * 14. + p.y * 3.), 0.) * S(-1., .5, p.y));` },
  milk: { by: .9, code: `base = photo(p + .012 * now * stir(p, 3.) * 4.);` },
  pill: { by: .62, code: `float up = S(.15, .5, p.y); base = photo(p - vec2(.02 * sin(p.y * 9. + now * 6.), .16 * now) * up);` },
  coffee: { code: `base = photo(p + .22 * now * stir(p + .1 * now, 2.2) * S(1.1, .5, length(p)));` },
  record: { code: `vec2 c = vec2(1.6, 1.5); base = photo(rot(.05 * now) * (p - c) + c); base *= .85 + .5 * exp(-pow((p.x * .8 + p.y * .6 - 1.3 * now) * 1.6, 2.));` },
  route: { by: 1.5, code: `base = photo(p + vec2(0., .06 * now));` },
  // every flame by itself, and none of the iron
  burner: { by: 1.05, code: `vec3 c = photo(p); float a = atan(p.y * 1.7, p.x), f = noise(vec2(a * 9., T * 13.)) - .5, l = length(p * vec2(1., 1.7)), out_ = S(.75, 1.0, l) * S(1.5, 1.2, l); c = photo(p * (1. + .035 * f * out_)); base = c * (1. + S(.02, .25, c.b - c.r) * (.35 + .7 * f));` },
  moon: { code: `base = photo(p + vec2(.03 * now, 0.)).rrr * vec3(1.02, 1., .96);` },
  drum: { by: .9, code: `base = photo(p + .20 * now * stir(p - vec2(0., .2 * now), 2.4) + vec2(0., .04 * now));` },
  jam: { code: `base = photo(p + .05 * now * stir(p, 2.)) * (.85 + .5 * S(1.1, .1, length(p - vec2(1.2 * now, 0.))));` },
  drain: { by: 1.2, code: `vec2 q = p * vec2(1., 1.15); float l = length(q); q = rot(-now * 2.0 * exp(-l * 1.3)) * q; base = photo(q / vec2(1., 1.15));` },
  bell: { code: `vec3 c = photo(p); base = c * (1. + .35 * sin(now * 7.) * S(.5, 1.2, dot(c, vec3(.33))));` },
  coin: { by: .8 },
  manhole: { by: 1.7, code: `base = photo(p + .004 * stir(p + T, 9.));` },
};
const load = (n) => { const p = new Image(); p.src = `assets/pictures/${n}.jpg`; return p.decode().then(() => { GL.activeTexture(GL.TEXTURE0); const x = cloth(GL.SRGB8_ALPHA8, 8, p.naturalWidth, p.naturalHeight); GL.pixelStorei(GL.UNPACK_FLIP_Y_WEBGL, true); GL.texSubImage2D(GL.TEXTURE_2D, 0, 0, 0, GL.RGBA, GL.UNSIGNED_BYTE, p); GL.pixelStorei(GL.UNPACK_FLIP_Y_WEBGL, false); GL.generateMipmap(GL.TEXTURE_2D); for (const k of [GL.TEXTURE_WRAP_S, GL.TEXTURE_WRAP_T]) GL.texParameteri(GL.TEXTURE_2D, k, GL.CLAMP_TO_EDGE); photos[n] = x; }); };
const photos = {}, programs = {}, boards = [0, 1].map(() => board(cloth(GL.RGBA16F, 8))), ready = Promise.all([...new Set(Object.entries(PICTURES).flatMap(([n, o]) => [o.photo || n, o.more || []].flat()))].map(load));
// two boards, as many pictures as ever show at once
function picture(name, T, k) { const o = PICTURES[name], i = ROUNDS.findIndex((r) => r[0] == name), S = programs[name] ??= shaded(STILL(o.code || "base = photo(p);", i < 0 ? 0 : (i + .5) * EACH / F)); use(S, boards[k].fb, [["one", photos[o.photo || name]], ["two", photos[o.more] || null]], { T, by: o.by || 1 }); GL.activeTexture(GL.TEXTURE0); GL.bindTexture(GL.TEXTURE_2D, boards[k].tex); GL.generateMipmap(GL.TEXTURE_2D); return boards[k].tex; }

// ---------------------------------------------------------------- the film: one lens, one negative, one print over everything, words too
const FILM = shaded(`#version 300 es
    precision highp float; precision highp int; precision highp sampler2D;
    uniform sampler2D A, B, words, fog; uniform vec4 ma, mb, hole, ball; uniform float melt, rush, paper, bend, seed, shade, pale, blank, over; out vec4 colour;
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
      vec3 near_ = vec3(0), wide_ = vec3(0); for (int i = 0; i < 6; i++) { float a = float(i) * 1.047 + .3 + j; vec2 o = vec2(cos(a), sin(a)); near_ += max(see(p + 13. * o, 3.) - .55, 0.) + max(see(p + 34. * o, 4.) - .50, 0.); wide_ += see(p + 120. * o, 6.); } near_ /= 12.; wide_ /= 6.; c = mix(c, wide_, .055) + min(near_, 1.6) * vec3(.42, .17, .07);
      c *= STOP * flick;
      // the word lies in the picture as light does: the picture is held back round it as far as it is bright there, and gets some of its shine
      float in_ = paper <= 0. ? 1. : over * S(.92, .62, length(p - hole.xy) / max(hole.z, 1.)); if (in_ > 0.) { float w = type_(p), pool = 0., halo = 0.; for (int i = 0; i < 6; i++) { float a = float(i) * 1.047 + j; vec2 o = vec2(cos(a), sin(a)); pool += texture(fog, (p + 40. * o * vec2(1.35, .8)) / R).a; halo += texture(words, (p + 11. * o) / R).a; } pool = 1. - exp(-pool * 1.7 * shade); halo /= 6.;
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

// ---------------------------------------------------------------- the clock: 30 frames a second, and everything sits on nines. Words and pictures change on different ones
const F = 30, WAY = 138, ASK = WAY + 24, INK = "#141714", FACE = "Optima", type = new OffscreenCanvas(W, H), ty = type.getContext("2d"), typeTex = cloth(GL.RGBA8, 1, W, H), fog = new OffscreenCanvas(240, 135), fogs = Object.assign(fog.getContext("2d"), { filter: "blur(6px)" }), fogTex = cloth(GL.RGBA8, 1, 240, 135);
// One word a beat, nearly always in the same place. `say`: word, first frame, and if it has a place of its own there, it stays. `shots`: picture, first frame, zoom, where it is looked at, seconds already gone. `last`: what the last word does. `held`: how far the picture is held back round the words.
const ASKED = [
  { long: 99, held: 5, say: [["Could", 0], ["somebody", 18], ["stop", 36], ["the", 45], ["drip?", 54]], shots: [["tap", 0, 1.02, 0, 0, -.3], ["stain", 27], ["tap", 63, 1.02, 0, 0, 1.8], ["sink", 81]], last: drips },
  { long: 99, say: [["Keep", 0], ["the", 9], ["milk", 18], ["from", 36], ["boiling", 45], ["over?", 54]], shots: [["simmer", 0], ["boiling", 27]], last: runsOver },
  { long: 90, say: [["Know", 0], ["whose", 9], ["turn", 27], ["it", 36], ["is?", 45]], shots: [["near", 0], ["four", 18]], last: passed },
  { long: 81, say: [["Find", 0, 1130, 236], ["the", 9, 1560, 420], ["other", 18, 960, 896], ["one?", 36]], shots: [["pearl", 0], ["carpet", 27]], last: twoHalves },
  { long: 81, say: [["Read", 0], ["what", 9], ["Grandma", 18], ["wrote?", 36]], shots: [["letter", 0], ["letter", 27, 1.5, 180, 90]], last: madeOut },
  { long: 81, say: [["Tell", 0], ["which", 9], ["is", 27], ["ripe?", 36]], shots: [["skin", 0], ["ripe", 18]], last: ripens },
  { long: 90, say: [["Remember", 0], ["to", 18], ["water", 27], ["the", 36]], shots: [["dry", 0, 1.9, -260, 200], ["dry", 9], ["soil", 54]], last: forgotten },
  { long: 81, say: [["Hear", 0], ["the", 9], ["bus", 18], ["before", 27], ["it", 45], ["comes?", 54]], shots: [["sign", 0], ["street", 36, 1.02, 0, 0, 1.2]], last: tornPast },
]; { let f = ASK; for (const q of ASKED) { q.from = f; f += q.long; } }
const BREATH = ASK + ASKED.reduce((s, q) => s + q.long, 0), RUN = BREATH + 144, EACH = 18;
// What came of it. The third: how it goes over into the next one, if not by a cut.
const ROUNDS = [["cactus", "not-the-cactus"], ["avocado", "ripe-by-thursday", "turn"], ["orange", "pips-or-no-pips"], ["egg", "runny-yet", "melt"], ["milk", "milk-watcher"], ["pill", "dad-pill-box"], ["button", "which-coat", "zoom"], ["cookie", "one-each-i-counted"], ["nose", "he-has-been-fed"], ["coffee", "decaf-after-three", "turn"], ["record", "songs-mum-hums", "turn"], ["route", "bus-but-only-mine"], ["burner", "did-i-turn-it-off", "melt"], ["moon", "she-slept-till-six"], ["drum", "whose-red-sock"], ["peephole", "parcel-at-9", "zoom"], ["jam", "jam-which-summer"], ["drain", "drip-counter", "turn"], ["tin", "eat-this-tin-first"], ["bell", "quiet-doorbell", "melt"], ["coin", "who-had-the-wine", "turn"], ["pawns", "whose-turn"], ["manhole", "which-bin-tonight"], ["onion", "soup-for-one-and-a-bit"]];
const END = RUN + ROUNDS.length * EACH + EACH;      // the last one stands twice as long

// ---------------------------------------------------------------- type
const MID = [W / 2, 572], SIZE = 86;
function put(s, { x = MID[0], y = MID[1], size = SIZE, sx = 1, sy = 1, turn = 0, a = 1, fill = "#fff", font = "", face = FACE, align = "center", blur = 0 } = {}) { ty.save(); ty.translate(x, y); ty.rotate(turn); ty.scale(sx, sy); ty.globalAlpha = a; ty.font = `${font} ${size}px "${face}"`; ty.textAlign = align; ty.fillStyle = fill; if (blur) ty.filter = `blur(${blur}px)`; ty.fillText(s, 0, 0); ty.strokeStyle = fill; ty.lineJoin = "round"; ty.lineWidth = size * (fill == INK ? .042 : .026); ty.strokeText(s, 0, 0); ty.restore(); }
const wide = (s, size = SIZE, font = "", face = FACE) => { ty.font = `${font} ${size}px "${face}"`; return ty.measureText(s).width; };
// A word as a field of distances to its edge: between two of them lies every shape on the way, and added to it is weight
const FW = 640, FH = 230, fields = {};
function field(key, draw) { if (fields[key]) return fields[key]; const c = new OffscreenCanvas(FW, FH), g = c.getContext("2d"); g.translate(FW / 2, 140); g.fillStyle = g.strokeStyle = "#fff"; g.textAlign = "center"; draw(g); const px = g.getImageData(0, 0, FW, FH).data, far = (inside) => { const d = new Float32Array(FW * FH), f = new Float32Array(700), z = new Float32Array(701), v = new Int32Array(700);
    for (let i = 0; i < d.length; i++) d[i] = (px[i * 4 + 3] > 127) == inside ? 0 : 1e6; const line = (n, at) => { for (let i = 0; i < n; i++) f[i] = d[at(i)]; let k = 0; v[0] = 0; z[0] = -1e9; z[1] = 1e9; for (let q = 1; q < n; q++) { let s; while ((s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k])) <= z[k]) k--; v[++k] = q; z[k] = s; z[k + 1] = 1e9; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[at(q)] = (q - v[k]) ** 2 + f[v[k]]; } };
    for (let x = 0; x < FW; x++) line(FH, (i) => i * FW + x); for (let y = 0; y < FH; y++) line(FW, (i) => y * FW + i); return d.map(Math.sqrt); }; const to = far(true), from = far(false); return fields[key] = to.map((d, i) => d - from[i]); }
const cut = new OffscreenCanvas(FW, FH), cg = cut.getContext("2d");
function poured(shape, [r, g, b], y = MID[1]) { const im = cg.createImageData(FW, FH), d = im.data; for (let i = 0, y = 0; y < FH; y++) for (let x = 0; x < FW; x++, i++) { d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255 * clamp(.5 - shape(i, x, y) * .8); } cg.putImageData(im, 0, 0); ty.drawImage(cut, W / 2 - FW / 2, y - 140); }

// What the last words do. f: frames since the word came
function drips(f) { const T = (f + 45) / F - 1.8, gone = max(0, T - .2), y = 540 * 6.2 * gone * (gone + .32), sag = soft(ramp(f, 0, 14)); if (y < 640) put("drip?", { y: MID[1] + y + 5 * sag, sy: 1 + .10 * sag + min(1.1, y / 190), sx: 1 - min(.35, y / 900) }); }
// the run of milk comes down on the word and takes it along, the middle first
const headAt = (t) => { const l = max(0, t - 1.12); return .168 + .03 - l * (.30 + .62 * l); };      // the same as in the picture
function runsOver(f) { const t = (f + 27) / F, S = [..."over?"], w = S.map((c) => wide(c)), all = w.reduce((a, b) => a + b); let x = -all / 2; S.forEach((c, i) => { const xx = x + w[i] / 2; x += w[i]; const y = H / 2 - headAt(t - .0016 * abs(xx)) * 540 + 104, d = max(0, y - MID[1]), p = min(1, d / 260); put(c, { x: W / 2 + xx * (1 - .10 * soft(p)), y: MID[1] + d, turn: -sign(xx) * .75 * p * min(1, abs(xx) / 90), sy: 1 + .12 * p }); }); }
const HEADS = [[215, 150, 1.16], [812, 226, 1.0], [1196, 396, .90], [1466, 480, .84]];      // over each head of the photograph `four`: where, and how near; on the first, whose crown is out of the frame
function passed(f) { const at = [0, 1, 2, 3, 2, 1], n = floor(f / 9), p = f / 9 - n, [x1, y1, s1] = HEADS[at[min(5, n)]], [x0, y0, s0] = n ? HEADS[at[min(5, n - 1)]] : [x1, y1, s1], hop = n ? out(ramp(p, 0, .62), 2) : 1, land = n && p > .62 ? .10 * sin(PI * ramp(p, .62, 1)) : 0, s = mix(s0, s1, hop); put("is?", { x: mix(x0, x1, hop), y: mix(y0, y1, hop) - (n ? 64 * sin(PI * hop) : 0), turn: n ? .10 * sin(PI * hop) * (at[n] > at[n - 1] ? 1 : -1) : 0, sy: s * (1 - land), sx: s * (1 + land) }); }
function twoHalves(f) { const p = 1 - out(ramp(f, 0, 17), 3), hit = f > 16 ? .02 * exp(-(f - 16) * .5) : 0; for (const m of [-1, 1]) { ty.save(); ty.beginPath(); ty.rect(0, m < 0 ? 0 : 546, W, m < 0 ? 546 : H); ty.clip(); put("one?", { x: MID[0] + m * p * 860, y: MID[1], turn: 0, sx: 1 + hit }); ty.restore(); } }
function madeOut(f) { const A = field("hand", (g) => { g.scale(.74, .74); g.lineWidth = 6.5; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(-190, -6); let x = -190; for (const [h, l, w] of [[58, 0, 46], [30, 0, 38], [40, 0, 44], [22, 0, 40], [96, 0, 44], [30, 0, 46], [26, 0, 40], [74, 44, 50]]) { g.bezierCurveTo(x + w * .95, -h * 1.25, x + w * .2, -h * 1.5, x + w * .32, -h * .3 + l); g.bezierCurveTo(x + w * .4, 10 + l, x + w * .8, 6, x + w * 1.05, -14); x += w * 1.05; } g.stroke(); }), B = field("type", (g) => { g.font = `${SIZE}px ${FACE}`; g.fillText("wrote?", 0, 0); }); const t = ramp(f, 9, 27); poured((i, x) => { const p = soft(clamp(t * 1.7 - (x - 140) / 360 * .7)); return A[i] * (1 - p) + B[i] * p - 7 * p * (1 - p); }, [255, 255, 255]); }
function ripens(f) { const A = field("ripe", (g) => { g.font = `${SIZE + 4}px ${FACE}`; g.letterSpacing = "7px"; g.fillText("ripe?", 0, 0); }), p = soft(ramp(f, 6, 34)), a = [205, 240, 120], b = [255, 246, 225]; poured((i, x, y) => A[i] - mix(-1.2, 5.2, p) - (p * 2.2 * sin((x + y) * .03 + f * .2)), a.map((v, i) => mix(v, b[i], p)), MID[1] + 3 * p); }
function forgotten(f) { if (f < 13) put("the"); else { const on = floor((f - 13) / 7) % 2 == 0; if (on && f < 34) { ty.fillStyle = "#fff"; ty.fillRect(W / 2 - 4, 496, 8, 94); } if (f >= 36) put("?"); } }
function tornPast(f) { const T = (f + 54) / F, d = max(2.52 - T, .02) * 5.2 + .16, s = clamp(.98 / d, .62, 9), tear = max(0, s - 1.25) + 36 * max(0, T - 2.5); put("comes?", { sx: s * (1 + tear * .9), sy: min(s, 2.4), a: clamp(1.25 - tear * .28), x: MID[0] - tear * 120, y: 545 + 27 * min(s, 2.4), blur: min(24, tear * 9) }); }

// ( name ): an o pulled open, with what somebody made inside
function brackets(half, y, k = 1) { ty.lineWidth = 3.6 * k; for (const m of [-1, 1]) { ty.beginPath(); ty.arc(W / 2 + m * (half - 28 * k), y, 30 * k, m > 0 ? -.8 : PI - .8, m > 0 ? .8 : PI + .8); ty.stroke(); } }
function label(s, f = 9) { const size = 38, y = H / 2, full = wide(s, size, "bold", "Menlo") / 2 + 36, half = mix(28, full, out(ramp(f, 0, 3), 3)); ty.save(); ty.strokeStyle = "#fff"; brackets(half, y); ty.beginPath(); ty.rect(W / 2 - half + 8, 0, 2 * half - 16, H); ty.clip(); put(s, { y: y + 12, size, font: "bold", face: "Menlo" }); ty.restore(); }

// ---------------------------------------------------------------- the name, written by its own o
const NAME = "Somebody", BIG = 178, NY = 580, LINE = "Describe a small app. Then use it.";
const spots = (size, x = W / 2) => { const all = wide(NAME, size); let at = x - all / 2; return [...NAME].map((c, i) => { const next = x - all / 2 + wide(NAME.slice(0, i + 1), size), m = (at + next) / 2; at = next; return m; }); };
function ring(x, y, r, a, b) { ty.arc(x, y, r, 0, 2 * PI); ty.closePath(); ty.moveTo(x + a * cos(-.16), y + a * sin(-.16)); ty.ellipse(x, y, a, b, -.16, 0, 2 * PI, true); ty.closePath(); }
// the o: round outside, narrower inside and leaning, so one sees it roll
function o(x, y, r, turn = 0, sx = 1, sy = 1, fill = INK) { ty.save(); ty.translate(x, y); ty.scale(sx, sy); ty.rotate(turn); ty.fillStyle = fill; ty.beginPath(); ring(0, 0, r * 1.015, r * .56, r * .75); ty.fill("evenodd"); ty.restore(); }
const ICONS = { // what a letter is for some frames before it is itself: small round and odd things, 100 high, standing on the line
  button: (g) => { g.arc(0, -46, 46, 0, 7); for (const [x, y] of [[-15, -61], [15, -61], [-15, -31], [15, -31]]) { g.moveTo(x + 8, y); g.arc(x, y, 8, 0, 7); } }, egg: (g) => { g.ellipse(0, -44, 40, 52, 0, 0, 7); g.moveTo(17, -34); g.arc(0, -34, 17, 0, 7); },
  key: (g) => { g.arc(-26, -46, 30, 0, 7); g.moveTo(-14, -46); g.arc(-26, -46, 12, 0, 7); g.rect(2, -53, 58, 14); g.rect(34, -40, 9, 18); g.rect(49, -40, 9, 14); }, cookie: (g) => { g.arc(0, -46, 46, -.1, 5.2); g.arc(30, -84, 20, 2.6, .9, true); g.closePath(); for (const [x, y] of [[-20, -56], [6, -30], [-8, -78], [22, -48]]) { g.moveTo(x + 7, y); g.arc(x, y, 7, 0, 7); } },
  mug: (g) => { g.roundRect(-38, -78, 62, 78, 10); g.moveTo(60, -40); g.arc(26, -40, 26, 0, 7); g.moveTo(40, -40); g.arc(26, -40, 13, 0, 7); }, bell: (g) => { g.moveTo(-46, -18); g.bezierCurveTo(-26, -34, -42, -92, 0, -92); g.bezierCurveTo(42, -92, 26, -34, 46, -18); g.closePath(); g.moveTo(13, -9); g.arc(0, -9, 11, 0, 7); }, sprout: (g) => { g.rect(-5, -50, 10, 50); g.moveTo(0, -46); g.bezierCurveTo(-10, -84, -36, -88, -52, -84); g.bezierCurveTo(-48, -58, -28, -44, 0, -46); g.moveTo(0, -56); g.bezierCurveTo(6, -92, 30, -100, 50, -96); g.bezierCurveTo(48, -70, 28, -54, 0, -56); },
  sock: (g) => { g.moveTo(-26, -112); g.lineTo(16, -112); g.lineTo(16, -52); g.bezierCurveTo(22, -40, 54, -34, 52, -12); g.bezierCurveTo(50, 4, 16, 4, 0, -4); g.bezierCurveTo(-24, -16, -26, -34, -26, -52); g.closePath(); }, record: (g) => { g.arc(0, -46, 46, 0, 7); g.moveTo(17, -46); g.arc(0, -46, 17, 0, 7); g.moveTo(6, -46); g.arc(0, -46, 6, 0, 7); }, comb: (g) => { g.rect(-52, -86, 104, 26); for (let i = 0; i < 7; i++) g.rect(-52 + i * 15.6, -62, 8.5, 62); } };
const FIRST = { 1: ["record", "button"], 2: ["comb", "button"], 3: ["egg", "cookie"], 4: ["key", "sprout"], 6: ["mug", "bell"], 7: ["sprout", "sock"] };
const icon = (n, x, y, k) => { ty.save(); ty.translate(x, y); ty.scale(k, k); ty.fillStyle = INK; ty.beginPath(); ICONS[n](ty); ty.fill("evenodd"); ty.restore(); };
const rolled = (f) => soft(ramp(f, 5, 41)) * .8 + .2 * ramp(f, 5, 41), BORN = [...NAME].map((c, i, all, at = spots(BIG)) => { let f = 0; while (i && f < 60 && mix(at[1], at[7] + BIG * .48, rolled(f)) <= at[i] + BIG * .30) f++; return f; });      // when the o has passed each letter
function named(f) { // f: frames since the first
  const at = spots(BIG), r = BIG * .252, my = NY - r * .97, end = at[7] + BIG * .48, pen = mix(at[1], end, rolled(f)), back = ramp(f, 44, 56);
  [...NAME].forEach((c, i) => { if (i == 5) return; const n = f - BORN[i]; if (n < 0) return; if (i && n < 7) icon(FIRST[i][n < 4 ? 0 : 1], at[i], NY, BIG / 200); else if (c == "o") o(at[i], my, r); else put(c, { x: at[i], y: NY, size: BIG, fill: INK }); });
  if (f < 5) o(at[1], my, r); else if (back <= 0) o(pen, my, r, (pen - at[1]) / r); else { const q = back < 1 ? back : 1, X = mix(end, at[5], soft(q)), land = f > 56 ? .16 * exp(-(f - 56) * .35) * cos((f - 56) * .9) : 0; o(X, my - BIG * 1.05 * sin(PI * q) + r * land, r, ((end - at[1]) / r) * (1 - soft(q)), 1 + land, 1 - land); } }

// ---------------------------------------------------------------- the end: one word is somebody, then many, then it did it, then it is the name
// who it is, in which hand, for how many frames: slow, fast, slow again
const HANDS = [["Imre", "Bradley Hand", 10], ["the twins", "Noteworthy", 7], ["Table 4", "American Typewriter", 5], ["my neighbour", "Snell Roundhand", 4], ["Oma", "Savoye LET", 3], ["Flat 3B", "Phosphate", 3], ["the choir", "Apple Chancery", 3], ["Bea (9)", "Chalkboard SE", 3], ["Dilek", "Brush Script MT", 4], ["the goalkeeper", "SignPainter", 5], ["the night shift", "Trattatello", 7], ["whoever is up", "Marker Felt", 10]];
const HAND_AT = 54, WHEN = HANDS.map((_, i) => HAND_AT + HANDS.slice(0, i).reduce((s, h) => s + h[2], 0)), SAID = HAND_AT + 64, DID = 153, STOP = 174, TURN = 207, TYPED = 240, TOOL = "where-did-the-pea-go", L1 = 540, L2 = 640, SAY = 80;
function ending(f, ball) { const REST = " should fix that.", w0 = wide(NAME, SAY), w1 = wide(REST, SAY), gap = 150 * (soft(ramp(f, 42, 54)) - soft(ramp(f, SAID + 6, SAID + 15))), left = W / 2 - (w0 + w1 + gap) / 2;
  if (f < TURN) { const y1 = L1; stage.says("Somebody should fix that.", () => { put("should fix that.", { x: left + w0 + gap + wide(" ", SAY), y: y1, size: SAY, align: "left", fill: INK }); if (f < HAND_AT || f >= SAID) put(NAME, { x: left + w0 / 2 + (f < SAID ? 0 : gap), y: y1, size: SAY, fill: INK }); });
    const n = f < SAID ? WHEN.findLastIndex((a) => f >= a) : -1; if (n >= 0) { const [s, face] = HANDS[n], k = min(92, 92 * (w0 + gap) / wide(s, 92, "", face)); stage.says(s, () => put(s, { x: left + w0 + gap, y: y1, align: "right", size: k, font: "", face, fill: INK })); }
    if (f >= DID) { const L = left, wd = wide(NAME + " did", SAY); stage.says("Somebody did.", () => put(NAME + " did", { x: L, y: L2, size: SAY, align: "left", fill: INK })); const X = L + wd + 17, p = out(ramp(f, DID + 3, STOP), 2.4); ball.splice(0, 4, mix(W + 60, X, p), L2 - 9, 11, -(1 - p) * 30); } }
  else { const p = soft(ramp(f, TURN, TURN + 21)), L = W / 2 - (w0 + w1) / 2, size = mix(SAY, BIG, p), x = mix(L + w0 / 2, W / 2, p), y = mix(L2, NY - 40, p); stage.says(NAME, () => { const at = spots(size, x); [...NAME].forEach((c, i) => c == "o" && p > .0 ? o(at[i], y - size * .252 * .97, size * .252) : put(c, { x: at[i], y, size, fill: INK })); }); const going = 1 - ramp(f, TURN, TURN + 5); if (going) { put(" did", { x: L + w0, y: L2, size: SAY, align: "left", fill: INK, a: going }); put(NAME + REST, { x: L, y: L1, size: SAY, align: "left", fill: INK, a: going }); }
    const roll = into(ramp(f, TURN + 2, TURN + 26), 2), X0 = L + wide(NAME + " did", SAY) + 17, cw = 40 * .602, half = TOOL.length * cw / 2 + 42, yy = 800, X1 = W / 2 + half + 40; if (roll < 1) ball.splice(0, 4, mix(X0, W + 80, roll), L2 - 9, 11, roll * 30); else { const q = out(ramp(f, 280, 310), 2.2); ball.splice(0, 4, mix(W + 60, X1, q), yy + 8, 13, -(1 - q) * 24); }
    const s = ramp(f, TURN + 20, TURN + 27); if (s) stage.says(LINE, () => put(LINE, { y: 652, size: 50, fill: INK, a: s })); if (f >= TYPED - 8) { const n = floor(clamp((f - TYPED) / 1.8, 0, TOOL.length)), blink = n < TOOL.length || floor((f - TYPED) / 9) % 2 == 0; ty.save(); ty.fillStyle = ty.strokeStyle = INK; brackets(half, yy, .95); stage.says(TOOL, () => { put(TOOL.slice(0, n), { x: W / 2 - half + 42, y: yy + 13, size: 40, face: "Menlo", align: "left", fill: INK }); }); if (blink) ty.fillRect(W / 2 - half + 44 + n * cw, yy - 20, 4, 41); ty.restore(); } } }

// ---------------------------------------------------------------- one frame: which pictures, how they are looked at, which words
function plan(f) {
  const u = { a: null, T: 0, ma: [1.02, 0, 0, 0], b: null, Tb: 0, mb: [1.02, 0, 0, 0], melt: 0, rush: 0, paper: 0, bend: 0, hole: [0, 0, 0, 0], ball: [0, 0, 0, 0], shade: 1.8 }, shot = ([n, s, z = 1.02, x = 0, y = 0, T0 = 0], g, long) => [n, max(0, g - s) / F + T0, [z * (1 + .045 * clamp((g - s) / long)), 0, x, y]];
  if (f >= ASK - 24 && f < BREATH) { const q = ASKED.findLast((q) => f >= q.from) || ASKED[0], g = f - q.from, k = max(0, q.shots.findLastIndex((s) => g >= s[1])), end = q.shots[k + 1]?.[1] ?? q.long; [u.a, u.T, u.ma] = shot(q.shots[k], g, end - q.shots[k][1]); const n = max(0, q.say.findLastIndex((w) => g >= w[1])), [w, from] = q.say[n];  const last = n == q.say.length - 1, sinceLast = g - from; u.shade = q.held || 1.2; if (f >= ASK + 9) stage.says(last && q.last == forgotten && sinceLast >= 13 ? (sinceLast < 36 ? "" : "?") : w, () => last ? q.last(sinceLast) : q.say.slice(0, n + 1).forEach(([s, , x, y], i) => { if (x || i == n) put(s, x ? { x, y } : {}); })); }
  if (f < ASK + 9) { // the paper, and the way in through the second o
    const open = soft(ramp(f, WAY, WAY + 13)), fly = into(ramp(f, WAY + 9, WAY + 32), 2.1); ty.clearRect(0, 0, W, H); const at = spots(BIG), r = BIG * .252, X = at[5], Y = NY - r * .97, z = exp(4.3 * fly), cx = mix(X, W / 2, soft(ramp(f, WAY + 9, WAY + 28))), cy = mix(Y, H / 2, soft(ramp(f, WAY + 9, WAY + 28))), hr = r * .80 * open * (1 + .55 * open);
    ty.save(); ty.translate(cx, cy); ty.scale(z, z); ty.translate(-X, -Y); if (f < WAY) { stage.says(NAME, () => named(f)); const a = soft(ramp(f, 36, 46)) * (1 - soft(ramp(f, WAY - 9, WAY - 1))); if (a) stage.says(LINE, () => put(LINE, { y: 692, size: 50, fill: INK, a })); } else { const push = r * .62 * open; stage.says(NAME, () => [...NAME].forEach((c, i) => { const x = at[i] + (i < 5 ? -push : i > 5 ? push : 0); if (i == 5) { ty.fillStyle = INK; ty.beginPath(); ring(X, Y, r * (1 + .55 * open), max(mix(r * .56, hr, open), hr), max(mix(r * .75, hr, open), hr)); ty.fill("evenodd"); } else if (c == "o") o(x, Y, r); else put(c, { x, y: NY, size: BIG, fill: INK }); })); }
    ty.restore(); if (f >= ASK) { stage.says("Could", () => put("Could")); u.over = 1; } u.paper = 1; u.hole = [cx, cy, hr * z, 0]; u.bend = fly > 0 ? min(1, fly * 2.2) : 0; if (hr * z < 1) u.hole[2] = 0; }
  else if (f >= BREATH && f < RUN) { const g = f - BREATH; u.a = "pea"; u.T = g / F; u.ma = [1, 0, 0, 0]; u.shade = 0; const dive = ramp(g, 122, 144); u.rush = .75 * into(dive, 1.5); u.pale = max(1 - soft(ramp(g, 0, 16)), 0); u.blank = soft(ramp(g, 136, 144)); }
  else if (f >= RUN && f < END) { const k = min(ROUNDS.length - 1, floor((f - RUN) / EACH)), g = f - RUN - k * EACH, [n, s] = ROUNDS[k], prev = ROUNDS[k - 1], next = ROUNDS[k + 1], from = prev && prev[2], to = ROUNDS[k][2], J = 4; u.a = n; u.T = (f - RUN) / F; u.ma = [1.02 + .05 * g / EACH, 0, 0, 0]; u.shade = 2.4; stage.says(s, () => label(s, g)); if (k == 0) u.blank = 1 - soft(ramp(g, 0, 5));
    const out_ = to && next ? into(ramp(g, EACH - J, EACH), 2) : 0, in_ = from ? into(1 - ramp(g, 0, J), 2) : 0; if (to == "turn") u.ma[1] += .42 * out_; if (from == "turn") u.ma[1] -= .42 * in_; { const a = abs(u.ma[1]); u.ma[0] *= cos(a) + W / H * sin(a); } // as near as it must be for no corner to show
    if (n == "peephole") u.ma[2] -= 808 * out_;      // into the hole, which is not in the middle
    if (to == "zoom") { u.ma[0] *= 1 + 1.1 * out_; u.rush = .35 * out_; } if (from == "zoom") { u.ma[0] *= 1 + .5 * in_; u.rush = max(u.rush, .3 * in_); }
    if (out_ && to == "melt" || from == "melt" && in_) { const other = out_ && to == "melt" ? next : prev; u.b = other[0]; u.Tb = u.T; u.mb = [1.03, 0, 0, 0]; u.melt = .5 * (out_ && to == "melt" ? out_ : in_); } }
  else if (f >= END) { const g = f - END; ending(g, u.ball); u.paper = soft(ramp(g, -1.5, 11)); if (u.paper < 1) { const l = ROUNDS.at(-1); u.a = l[0]; u.T = (f - RUN) / F; u.ma = [1.12 + .05 * g / EACH, 0, 0, 0]; } }
  return u;
}
const px = new Uint8Array(4);
function show(f, u) { const A = u.a ? picture(u.a, u.T, 0) : null, B = u.b ? picture(u.b, u.Tb, 1) : A;
  GL.activeTexture(GL.TEXTURE2); GL.bindTexture(GL.TEXTURE_2D, typeTex); GL.pixelStorei(GL.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); GL.texSubImage2D(GL.TEXTURE_2D, 0, 0, 0, W, H, GL.RGBA, GL.UNSIGNED_BYTE, type); fogs.clearRect(0, 0, 240, 135); fogs.drawImage(type, 0, 0, 240, 135); GL.bindTexture(GL.TEXTURE_2D, fogTex); GL.texSubImage2D(GL.TEXTURE_2D, 0, 0, 0, 240, 135, GL.RGBA, GL.UNSIGNED_BYTE, fog); GL.pixelStorei(GL.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  use(FILM, null, [["A", A], ["B", B], ["words", typeTex], ["fog", fogTex]], { ma: u.ma, mb: u.mb, hole: u.hole, ball: u.ball, melt: u.melt, rush: u.rush, paper: u.paper, bend: u.bend, seed: f % 977, shade: u.shade, pale: u.pale || 0, blank: u.blank || 0, over: u.over ? 1 : 0 });
  GL.readPixels(W / 2, H / 2, 1, 1, GL.RGBA, GL.UNSIGNED_BYTE, px); if (!px[3]) throw Error("the graphics card is gone"); }
stage.draw(async (t) => { await ready; const f = round(t * F); ty.clearRect(0, 0, W, H); show(f, plan(f)); });

// ---------------------------------------------------------------- the ostrich, as each system sees it

// One run in 16 steps, photographed three ways (assets/*.webp, 4 by 4): in colour, by which way its surface faces, and
// folded / as a grid / as bones. Every look is made from these by one shader, so a new system is one more `if`.
const LOOK = { shop: 0, sheet: 1, other: 2, pdf: 3, fax: 4, old: 5, gary: 6, stock: 7, label: 8, scan: 9, plan: 10, xray: 11, chrome: 12, paper: 13 };
const FRAGMENT = `precision highp float;
uniform sampler2D real, facing, more, signs; uniform float look, at, t, size; uniform vec2 where, full; uniform float coarse;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .25 + noise(p * 4.3 + 3.) * .15 + noise(p * 8.7) * .1; }
vec4 pick(sampler2D s, vec2 p) { vec2 q = (p - where) / size / vec2(720., 648.) + .5; if (q.x < .004 || q.y < .004 || q.x > .996 || q.y > .996) return vec4(0.); float k = mod(at, 16.); return texture2D(s, (vec2(mod(k, 4.), floor(k / 4.)) + q) / 4.); }
float shape(vec2 p) { return pick(real, p).a; }
vec3 face(vec2 p) { vec3 n = pick(facing, p).rgb * 2. - 1.; n.z = abs(n.z); return normalize(n + vec3(0, 0, .001)); }
float tone(vec2 p) { vec4 c = pick(real, p); return dot(c.rgb, vec3(.3, .55, .15)); }
float soft(vec2 p, float r) { float s = 0.; for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996, d = sqrt((float(i) + .5) / 12.) * r; s += shape(p + d * vec2(cos(a), sin(a))); } return s / 12.; }
vec3 heat(float v) { return clamp(vec3(smoothstep(.35, .7, v), smoothstep(.12, .42, v) - smoothstep(.62, .9, v) * .8 + smoothstep(.9, 1., v), smoothstep(0., .25, v) - smoothstep(.3, .55, v) + smoothstep(.88, 1., v)), 0., 1.); }
float line(float v, float w) { return 1. - smoothstep(w * .5 - .6, w * .5 + .6, abs(v)); }
void main() {
  vec2 p = vec2(gl_FragCoord.x * coarse, full.y - gl_FragCoord.y * coarse); vec3 c; float a = shape(p); vec3 n = face(p); vec2 q = p - full * .5; float ground = where.y + size * 296.;
  if (look < .5) { // the shop: a studio photograph
    float d = length(q / vec2(1100., 900.)); c = mix(vec3(1., .56, .47), vec3(.94, .36, .33), d * d); float sh = smoothstep(1., 0., length((p - vec2(where.x + 20., ground)) / vec2(size * 270., size * 20.))); c *= 1. - .34 * sh;
    vec4 r = pick(real, p); c = mix(c, r.rgb * 1.04, r.a);
  } else if (look < 2.5) { // two spreadsheets
    bool one = look < 1.5; vec2 cell = one ? vec2(30., 18.) : vec2(48., 30.), o = one ? vec2(0.) : vec2(19., 11.), i = floor((p + o) / cell), m = (i + .5) * cell - o, f = p + o - i * cell; float s = soft(m, one ? 8. : 13.), g = tone(m);
    c = vec3(1.); vec3 lo = one ? vec3(.02, .36, .19) : vec3(.36, .13, .62), hi = one ? vec3(.62, .90, .70) : vec3(1., .72, .30); float v = floor(clamp(g * 1.5 + (hash(i) - .5) * .16, 0., .99) * 6.) / 5.;
    float edge = one ? .40 : .20; if (s > edge) c = mix(lo, hi, v); float ln = max(line(f.x, 1.6), line(f.y, 1.6)); c = mix(c, s > edge ? c * .86 : vec3(.86, .88, .87), ln);
  } else if (look < 3.5) { // a PDF: flat print, on a page, in a grey window
    vec2 pg = abs(q - vec2(0., 0.)); c = vec3(.29, .30, .33); float sh = smoothstep(70., 0., max(pg.x - 910., pg.y - 1400.)); c *= 1. - .35 * sh; if (pg.x < 910.) c = vec3(.985, .98, .97);
    if (pg.x < 910.) { float l = clamp(dot(n, vec3(-.4, .6, .65)), 0., 1.) * .55 + tone(p) * .75; vec3 ink = l > .82 ? vec3(1., .80, .76) : l > .55 ? vec3(.96, .42, .38) : l > .32 ? vec3(.80, .10, .12) : vec3(.36, .02, .07); c = mix(c, ink, step(.5, a)); float e = soft(p, 5.); c = mix(c, vec3(.30, .01, .05), smoothstep(.08, .3, e) * (1. - smoothstep(.55, .8, e)) * .9); }
  } else if (look < 4.5) { // the fax
    vec2 i = floor(p / 5.), m = (i + .5) * 5.; float slip = step(.965, hash(vec2(floor(i.y / 3.), 3.))) * 46. * (hash(vec2(floor(i.y / 3.), 8.)) - .3); m.x += slip; float s = shape(m), g = tone(m) * .9 + clamp(dot(face(m), vec3(-.3, .7, .5)), 0., 1.) * .3; vec2 b = mod(i, 4.);
    float th = (mod(b.x * 2. + b.y * 3. + floor(b.y / 2.) * 1., 4.) * 4. + mod(b.x + b.y * 2., 4.) + .5) / 16.; float on = s > .5 ? step(g * 1.25, th * .9 + .08) : step(.9925, hash(i + 3.)); float streak = step(.988, hash(vec2(i.x, 1.))) * .3; float gap = step(.985, hash(vec2(i.y, 5.)));
    c = mix(vec3(.90, .885, .85) + (fbm(p / 90.) - .5) * .06, vec3(.13, .13, .16), max(on * (1. - gap), streak));
  } else if (look < 5.5) { // 1994: letters
    vec2 cell = vec2(18., 28.), i = floor(p / cell), m = (i + .5) * cell, f = (p - i * cell) / cell; float s = soft(m, 8.), g = tone(m) * 1.1 + clamp(dot(face(m), vec3(-.4, .7, .5)), 0., 1.) * .35; float ch = mod(i.x + i.y * 3., 7.);
    if (s < .26) { ch = 7.; g = .16; } float ink = texture2D(signs, vec2((ch + .06 + f.x * .88) / 8., f.y)).r; c = vec3(.035, .022, .008) + vec3(1., .62, .12) * ink * (s < .26 ? .13 : .50 + g * 1.15); c += vec3(1., .5, .1) * soft(p, 60.) * .11; c *= .90 + .10 * sin(p.y * 1.5708);
  } else if (look < 6.5) { // Gary: sticky notes on cork
    float cork = fbm(p / 13.) * .6 + noise(p / 3.) * .4; c = mix(vec3(.50, .32, .17), vec3(.76, .55, .34), cork) * (1. - .25 * length(q) / 1300.); float C = 46.;
    for (int k = 0; k < 9; k++) { vec2 o = vec2(mod(float(k), 3.) - 1., floor(float(k) / 3.) - 1.), i = floor(p / C) + o, m = (i + .5) * C; float s = soft(m, 20.); if (s < .33) continue; float r = hash(i), w = (r - .5) * .22; vec2 d = p - m - (vec2(hash(i + 4.), hash(i + 9.)) - .5) * 7.; d = mat2(cos(w), -sin(w), sin(w), cos(w)) * d;
      float g = tone(m); vec3 paper = g < .16 ? mix(vec3(.10, .34, .62), vec3(.05, .24, .50), hash(i + 2.)) : g < .52 ? mix(vec3(1., .42, .56), vec3(1., .53, .48), hash(i + 2.)) : mix(vec3(1., .90, .35), vec3(1., .96, .58), hash(i + 2.));
      vec2 e = abs(d - vec2(2., 6.)); c *= 1. - .42 * smoothstep(32., 20., max(e.x, e.y)) * step(0., 100.); e = abs(d); float in_ = 1. - smoothstep(24., 25.4, max(e.x, e.y)); paper *= .93 + .12 * smoothstep(25., -16., d.y) - .10 * smoothstep(9., 25., d.y); float pen = line(mod(d.y + 21. + sin(d.x * .5 + r * 9.) * 1.1, 10.) - 5., 1.8) * step(e.x, 17. * (.5 + .5 * hash(vec2(floor((d.y + 21.) / 10.), r)))) * step(e.y, 17.); c = mix(c, mix(paper, paper * .32, pen * .75), in_); }
  } else if (look < 7.5) { // stock levels: a heat map
    float v = clamp(n.z * .78 + tone(p) * .16 + soft(p, 26.) * .16 + (fbm(p / 60. + t * .5) - .5) * .16, 0., 1.); v = floor(v * 14.) / 14.; float glow = soft(p, 70.); c = mix(vec3(.02, .02, .10), vec3(.10, .04, .36), glow) ; c = mix(c, heat(v), smoothstep(.4, .6, a)); 
  } else if (look < 8.5) { // the label printer: a barcode
    float x = floor(p.x / 4.), r = 0., s = 0.; float k = floor(p.x / 24.), f = mod(p.x, 24.); float w = 2. + 6. * hash(vec2(k, 2.)); float g = soft(p, 6.); float full_ = 11. + 7. * hash(vec2(k, 7.)); w = mix(w * .55, full_, smoothstep(.35, .65, g) * (1. - .45 * smoothstep(.5, .75, tone(p)))); c = mix(vec3(.985), vec3(.04), 1. - smoothstep(w * .5 - .7, w * .5 + .7, abs(f - 12.)));
  } else if (look < 9.5) { // the hand scanner: large points in four greens
    vec2 i = floor(p / 15.), m = (i + .5) * 15., f = p - i * 15.; float s = shape(m), g = tone(m) * .9 + clamp(dot(face(m), vec3(-.4, .7, .4)), 0., 1.) * .45; g += (mod(i.x + i.y, 2.) - .5) * .13; vec3 A = vec3(.06, .20, .10), B = vec3(.17, .40, .17), C = vec3(.52, .70, .12), D = vec3(.80, .93, .35);
    c = A * (.95 + .1 * mod(floor(p.y / 60.), 2.)); if (s > .5) c = g < .22 ? B * .72 : g < .45 ? B * 1.15 : g < .75 ? C : D; if (p.y > ground && p.y < ground + 15.) c = B; c *= 1. - .16 * max(line(f.x, 2.), line(f.y, 2.));
  } else if (look < 10.5) { // the drawing office
    c = vec3(.03, .21, .52) * (1. + .10 * (fbm(p / 200.) - .5)); vec2 g = mod(p, 60.), h = mod(p, 300.); c += .05 * max(line(g.x, 1.5), line(g.y, 1.5)) + .08 * max(line(h.x, 2.), line(h.y, 2.)); vec4 w = pick(more, p); float in_ = shape(p); c = mix(c, vec3(.05, .29, .64), in_ * .8); c = mix(c, vec3(.94, .98, 1.), smoothstep(.25, .6, w.g));
  } else if (look < 11.5) { // customs
    float g = soft(p, 10.) * .5 + a * .5, b = pick(more, p).b; c = mix(vec3(.0, .035, .05), vec3(.04, .26, .32), g * (.55 + .45 * (1. - n.z))); c = mix(c, vec3(.80, 1., .97), smoothstep(.04, .5, b)); 
  } else if (look < 12.5) { // marketing
    float y = q.y / 1000. + .5; c = mix(vec3(.35, .20, .85), vec3(.98, .52, .75), y); c = mix(c, vec3(1., .85, .55), smoothstep(.55, 1.05, y)); for (int k = 1; k <= 14; k++) { float s = shape(p - vec2(-1., 1.) * float(k) * 2.6); if (s > .5) c = mix(vec3(.20, .04, .45), vec3(.42, .07, .60), float(k) / 14.); }
    float r = n.y * .9 + n.x * .25; vec3 sky = mix(vec3(.75, .92, 1.), vec3(.10, .32, .86), smoothstep(0., .9, r)); vec3 earth = mix(vec3(.12, .06, .22), vec3(1., .66, .35), smoothstep(0., -.85, r)); vec3 m = r > 0. ? sky : earth; m += smoothstep(.04, .0, abs(r)) * .9 + pow(max(0., dot(n, normalize(vec3(-.5, .7, .55)))), 40.) * .9; c = mix(c, m, smoothstep(.4, .6, a));
  } else { // folded paper
    float l = pick(more, p).r; c = vec3(.80, .76, .93) - .12 * length(q / vec2(1200., 900.)); float sh = soft(p - vec2(-26., 34.), 20.); c *= 1. - .30 * sh; vec4 r = pick(real, p); vec3 tint = r.r - r.b > .08 ? vec3(1., .60, .45) : r.r > .45 ? vec3(1., .97, .90) : vec3(.36, .27, .80); c = mix(c, tint * (.42 + .8 * l), smoothstep(.4, .6, a));
  }
  gl_FragColor = vec4(c, 1.);
}`;
const looks = document.createElement("canvas"); looks.width = 1920; looks.height = 1440;
const gl = looks.getContext("webgl", { preserveDrawingBuffer: true, antialias: false }), told = {};
async function readyLooks() {
  const make = (kind, code) => { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, "attribute vec2 v; void main() { gl_Position = vec4(v, 0., 1.); }")); gl.attachShader(p, make(gl.FRAGMENT_SHADER, FRAGMENT)); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, "v"); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  for (const n of ["look", "at", "t", "size", "where", "full", "coarse"]) told[n] = gl.getUniformLocation(p, n);
  const letters = document.createElement("canvas"); letters.width = 256; letters.height = 48; const k = letters.getContext("2d"); k.fillStyle = "#000"; k.fillRect(0, 0, 256, 48); k.fillStyle = "#fff"; k.font = "50px Terminal"; k.textAlign = "center"; [..."OSTRICH."].forEach((c, i) => { k.fillText(c, i * 32 + 16, 38); k.lineWidth = c === "." ? .1 : 2.6; k.strokeStyle = "#fff"; k.strokeText(c, i * 32 + 16, 38); });
  const all = [await picture("assets/real.webp"), await picture("assets/normal.webp"), await picture("assets/more.webp"), letters];
  all.forEach((im, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.uniform1i(gl.getUniformLocation(p, ["real", "facing", "more", "signs"][i]), i); });
}
/** draws one look, W by H, the bird's middle at x, y; with coarse 2 at half the size. It lands in the lower left corner of `looks`. */
function drawLook(look, step, t, x, y, size, coarse = 1, W = 1920, H = 1440) {
  gl.viewport(0, 0, W / coarse, H / coarse); gl.uniform1f(told.coarse, coarse); gl.uniform1f(told.look, look); gl.uniform1f(told.at, ((Math.floor(step) % 16) + 16) % 16); gl.uniform1f(told.t, t); gl.uniform1f(told.size, size); gl.uniform2f(told.where, x, y); gl.uniform2f(told.full, W, H);
  gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, W / coarse, H / coarse); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// ---------------------------------------------------------------- the typeface: this is the whole of it
// 1000 units from the baseline (y = 1000) up to the top of the flat figures (y = 0); every figure is 680 wide. Fill with the nonzero rule.
const WIDE = 680, FIGURES = {
  0: "M340 -14C518 -14 642 156 642 500C642 844 518 1014 340 1014C162 1014 38 844 38 500C38 156 162 -14 340 -14ZM340 136C282 136 246 245 246 500C246 755 282 864 340 864C398 864 434 755 434 500C434 245 398 136 340 136Z",
  1: "M254 0L456 0L456 858L630 858L630 1000L66 1000L66 858L254 858L254 268C204 304 136 326 66 332L66 186C150 174 226 110 254 0Z",
  2: "M56 330C56 120 166 -14 342 -14C512 -14 626 92 626 262C626 388 570 476 470 572L292 744C262 774 240 808 228 858L632 858L632 1000L44 1000C44 816 92 716 206 606L352 466C400 420 424 366 424 276C424 190 396 136 342 136C282 136 252 196 252 330Z",
  3: "M66 0L606 0L606 134L414 366C552 384 638 494 638 674C638 888 518 1014 334 1014C152 1014 44 900 40 706L236 706C238 810 270 866 334 866C400 866 434 804 434 682C434 560 392 498 300 498L208 498L208 384L396 146L66 146Z",
  4: "M336 0L564 0L564 652L660 652L660 794L564 794L564 1000L370 1000L370 794L22 794L22 640ZM370 652L370 214L186 652Z",
  5: "M100 0L604 0L604 148L270 148L260 352C296 322 340 308 390 308C546 308 640 430 640 652C640 882 520 1014 332 1014C156 1014 46 908 40 724L236 724C238 816 270 866 332 866C400 866 436 796 436 656C436 520 406 452 346 452C302 452 270 478 254 528L72 528Z",
  6: "M622 290C612 98 504 -14 346 -14C150 -14 38 170 38 520C38 838 146 1014 344 1014C530 1014 642 884 642 674C642 474 546 352 398 352C332 352 280 376 242 424C248 224 278 134 346 134C398 134 424 184 428 290ZM340 490C396 490 434 567 434 682C434 794 396 868 340 868C284 868 246 794 246 682C246 567 284 490 340 490Z",
  7: "M44 0L640 0L640 142C500 356 428 600 418 1000L208 1000C222 628 300 372 432 150L44 150Z",
  8: "M340 -14C501 -14 618 97 618 250C618 402 501 512 340 512C179 512 62 402 62 250C62 97 179 -14 340 -14ZM340 440C515 440 642 562 642 730C642 895 515 1014 340 1014C165 1014 38 895 38 730C38 562 165 440 340 440ZM340 128C288 128 254 189 254 274C254 359 288 420 340 420C392 420 426 359 426 274C426 189 392 128 340 128ZM340 554C282 554 244 621 244 713C244 805 282 872 340 872C398 872 436 805 436 713C436 621 398 554 340 554Z",
  9: "M58 710C68 902 176 1014 334 1014C530 1014 642 830 642 480C642 162 534 -14 336 -14C150 -14 38 116 38 326C38 526 134 648 282 648C348 648 400 624 438 576C432 776 402 866 334 866C282 866 256 816 252 710ZM340 510C284 510 246 433 246 318C246 206 284 132 340 132C396 132 434 206 434 318C434 433 396 510 340 510Z",
};

const W = 1080, H = 1920, { min, max, floor, exp, sin, cos, PI, round, abs } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => p * p * (3 - 2 * p);
// Where every figure stands, in every shot: 1250 high, its box in the middle of the frame. Nothing may move it.
const SIZE = 1.25, LEFT = (W - WIDE * SIZE) / 2, TOP = 335;

const FLIP = 5.2;       // when the discs turn over, in 7

// ---------------------------------------------------------------- the ten places. `from` is the cut; `say` is the line below, [from, text]
const SHARED = `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform sampler2D figure, second; uniform vec4 view; uniform float T, time, many, tile, state, lit_; out vec4 colour;
  // figure: how far it is to the edge, in pixels, less than nothing inside. view: world = view.xy + pixel * view.z. T: seconds in this place.
  #define sat(x) clamp(x, 0., 1.)
  #define S smoothstep
  mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec2 h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
  float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
  float fbm(vec2 p, int n) { float s = 0., a = .5; for (int i = 0; i < n; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
  float far(sampler2D m, vec2 p) { vec2 q = clamp(p, vec2(${LEFT - 40}., ${TOP - 100}.), vec2(${W - LEFT + 40}., ${TOP + 1350}.)); return texture(m, (q - vec2(0, 200)) / vec2(1080, 1500)).r + length(p - q); }
  float D(vec2 p) { return far(figure, p); }
  vec2 slope(vec2 p) { return vec2(D(p + vec2(2, 0)) - D(p - vec2(2, 0)), D(p + vec2(0, 2)) - D(p - vec2(0, 2))) / 4.; }
  vec2 broad(vec2 p) { return vec2(D(p + vec2(9, 0)) - D(p - vec2(9, 0)), D(p + vec2(0, 9)) - D(p - vec2(0, 9))) / 18.; }
  // Stones: how far to the nearest middle, to the edge between two, and the stone's own number.
  vec4 cells(vec2 p) { vec2 i = floor(p), f = p - i, best, id; float a = 9., b = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), r = g + .1 + .8 * h2(i + g) - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = i + g; best = r; } else b = min(b, d); } return vec4(sqrt(a), sqrt(b) - sqrt(a), id); }
  // Leaves, one in every square of a net and turned its own way; blur softens them.
  vec4 leaves(vec2 p, float g, float seed, float blur) { vec4 o = vec4(0); vec2 q = p / g, i = floor(q); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 k = i + vec2(x, y), r = h2(k + seed), z = h2(k + seed + 50.); if (z.y > .82) continue;
          float a = -1.1 + 1.6 * r.x + .15 * sin(T * 2.1 + r.y * 6. + p.x * .002); vec2 v = turn(-a) * (q - k - r); v.x /= .82; float half_ = .27 * (1. - v.x * v.x) * (1.15 - .4 * v.x), l = abs(v.y) - half_, in_ = S(blur, -blur, l) * S(1. + blur, 1. - blur, abs(v.x)); if (in_ < .003) continue;
          float vein = S(.02 + blur, .0, abs(v.y)) * .5 + .22 * S(.14, .0, abs(fract(v.x * 5. - abs(v.y) * 4.5) - .5)) * (1. - S(0., .2, blur)); vec3 c = mix(vec3(.012, .075, .035), vec3(.10, .29, .045), z.x) * (.55 + .9 * step(0., v.y) * z.x + .35) + vec3(.13, .17, .03) * vein; o = mix(o, vec4(c, 1), in_); } return o; }
  // Light that moving water gathers into a net.
  float net(vec2 p, float t) { p = mod(p, 6.2832) - 250.; vec2 i = p; float c = 1.; for (int n = 0; n < 4; n++) { float a = t * (1. - 3.5 / float(n + 1)); i = p + vec2(cos(a - i.x) + sin(a + i.y), sin(a - i.y) + cos(a + i.x)); c += 1. / length(vec2(p.x / (sin(i.x + a) / .005), p.y / (cos(i.y + a) / .005))); } c = 1.17 - pow(c / 4., 1.4); return pow(abs(c), 8.); }
  `, ENDING = `
  void main() {
    vec3 sum = vec3(0); vec2 px = vec2(gl_FragCoord.x, ${H}. - gl_FragCoord.y);
    for (float y = 0.; y < many; y++) for (float x = 0.; x < many; x++) { vec2 p = view.xy + (px - .5 + (vec2(x, y) + .5) / many) * view.z; sum += min(place(p), 6.); }
    vec3 c = sum / (many * many) * lit_; vec2 p = view.xy + px * view.z;
    c *= mix(1. - .5 * dot((p - vec2(540, 960)) / 1300., (p - vec2(540, 960)) / 1300.), 1., tile);                // the lens is darker in the corners
    c = mix(c, .72 + .28 * (1. - exp(-(c - .72) / .28)), step(.72, c));                                         // nothing burns out at once
    float grey = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(grey), c, .93), 0.);
    c = mix(12.92 * c, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); c = .018 + .975 * c;
    vec2 g = px + floor(time * 30. + .5) * vec2(37., 71.); float n = noise(g * .62) + noise(g * .62 + 91.) - 1.;
    colour = vec4(c + n * .05 * (1. - .6 * abs(2. * grey - 1.)), 1);
  }`;

const PLACES = {
  9: { from: 0, ink: "#fff3df", say: [[.0, "Nought is a typeface."]], code: `      // a runner's shirt in the wind
      float folds(vec2 p) { vec2 q = p / 1080.; float t = T + 3., w = fbm(q * 1.5 + vec2(-t * .8, t * .1), 3), v = fbm(q * vec2(2.2, 3.) + vec2(-t * 1.3, 4.), 3);
        float a = sin(dot(q, vec2(5.2, 3.1)) - t * 4.2 + 5. * w), b = sin(dot(q, vec2(9.5, -4.)) - t * 6.4 + 6. * v), c = sin(dot(q, vec2(3.1, 14.)) - t * 3. + 9. * w);
        return 46. * a + 9. * (1. - abs(a)) * b * 2. + 15. * b * (.4 + v) + 9. * c * v + 30. * (1. - pow(.012 + pow(sin(dot(q, vec2(2.7, 1.6)) - t * 2.1 + 2.6 * w), 2.), .32)); }
      vec3 place(vec2 p) {
        const float e = 4.; float h = folds(p); vec2 s = vec2(folds(p + vec2(e, 0)) - h, folds(p + vec2(0, e)) - h) / e; vec3 sun = normalize(vec3(-.62, -.5, .42));
        float dark = 0.; for (float i = 1.; i < 9.; i++) { vec2 q = p + sun.xy * i * 13.; dark = max(dark, (folds(q) - h - i * 13. * sun.z / length(sun.xy)) / (12. + i * 5.)); }
        vec2 q = p + s * 13.; float d = D(q) + .8 * (noise(q * .4) - .5), print = S(.9, -.9, d);
        vec2 k = q / vec2(9., 8.); float u = abs(fract(k.x) - .5), v = fract(k.y + u * 1.3), stitch = sin(3.1416 * v) * (1. - 1.1 * u); vec2 hole = q / 36.; hole.x += .5 * mod(floor(hole.y), 2.); float eye = S(.13, .07, length(fract(hole) - .5));
        vec3 n = normalize(vec3(-s * .95 - vec2(cos(3.1416 * v) * .25, sign(fract(k.x) - .5) * -.12) * (1. - .72 * print) + slope(q) * -.5 * S(5., 0., abs(d + 2.)), 1.));
        float lit = max(dot(n, sun), 0.) * (1. - .8 * sat(dark)), through = sat(.55 - .8 * dot(normalize(vec3(s, 1.)), -sun.xyy * vec3(1, 1, 0)));
        vec3 red = mix(vec3(.90, .085, .022), vec3(1., .16, .03), stitch * .5) * (.72 + .4 * stitch); red *= 1. - .8 * eye * (1. - print);
        vec3 white = vec3(.93, .86, .72) * (.95 + .07 * stitch - .1 * eye) * (.95 + .08 * fbm(q * .02, 3)), base = mix(red * (1. - .25 * S(14., 0., d) * step(0., d)), white, print);
        vec3 c = base * (vec3(1.55, 1.42, 1.2) * lit + vec3(.17, .19, .27) * (.6 + .4 * n.z) + vec3(.34, .13, .08) * through * .5);
        vec3 half_ = normalize(sun + vec3(0, 0, 1)); return c + print * .22 * pow(max(dot(n, half_), 0.), 24.) * (1. - sat(dark));
      }` },
  8: { from: 2, ink: "#f4fbff", say: [[2, "It has ten figures."]], code: `      // skate lines in black ice
      vec3 place(vec2 p) {
        float deep = fbm(p * .0022 + 3., 5), d = D(p); vec3 c = mix(vec3(.002, .018, .060), vec3(.006, .115, .20), S(.28, .72, deep));
        // cracks below: walls of white that lean away, and bubbles that froze on their way up
        for (int i = 0; i < 3; i++) { float z = float(i); vec2 q = (p + vec2(40., 25.) * z) * (.0021 + .0009 * z) + .13 * (vec2(fbm(p * .004 + z, 3), fbm(p * .004 + 9. + z, 3)) - .5) + z * 5.; vec4 v = cells(q); float a = v.y * 420., wall = exp(-a * .017) * step(.5, h1(v.zw + z)) * fbm(p * vec2(.03, .006) + z * 3., 4); c += (vec3(.30, .55, .62) * wall * .75 + vec3(.7, .9, 1.) * S(5., 0., a) * .55) * (.75 - .2 * z) * S(.32, .62, fbm(p * .0016 + z * 7., 2)); }
        for (int i = 0; i < 2; i++) { float z = float(i), g = 74. - 26. * z; vec2 q = p / g + z * 3.7, id = floor(q), r = h2(id + z * 17.); float R = .04 + .22 * r.x * r.x * r.x, l = length(q - id - .3 - .4 * h2(id + 4.)); if (r.y > .72 && fbm(id * g * .003 + 30., 2) > .42) c += vec3(.4, .65, .72) * (S(.05, .0, abs(l - R)) * .5 + .14 * S(R, R * .3, l)) * (.8 - .3 * z); }
        // old lines of other people
        for (float i = 0.; i < 13.; i++) { vec2 r = h2(vec2(i, 3.)), m = (r - .5) * vec2(5200., 6200.) + 540.; float R = length(m - vec2(200. + 700. * h1(vec2(i, 8.)), 300. + 1300. * r.y)), l = length(p - m) - R; c += vec3(.55, .75, .82) * S(1.6, .2, abs(l)) * .38 * (.3 + noise(p * .03 + i)) + .045 * S(9., 0., abs(l - 3.)); }
        // the figure: a dozen rounds, each beside the last, and the snow they throw up
        float snow = 0., cut = 0., edge = 0.; vec2 light = normalize(vec2(.7, -.7)), n = slope(p);
        for (float i = 0.; i < 11.; i++) { float at = -7. - i * 12.4 - 9. * (fbm(p * .0045 + i * 5.1, 3) - .5) * (1. + .16 * i), l = d - at + 1.4 * (noise(p * .09 + i) - .5), on = S(.16, .3, noise(p * .0065 + i * 11.)); if (d > 3.) break;
          cut = max(cut, S(2.6, .8, abs(l)) * on); edge += on * (S(5.5, 2.2, abs(l - 2.8)) * (.45 + .9 * sat(dot(n, light))) + S(5.5, 2.2, abs(l + 2.8)) * (.45 + .9 * sat(-dot(n, light)))); snow += on * exp(-abs(l) * .16) * .28; }
        float dust = noise(p * .35) * .5 + noise(p * .8) * .5, in_ = S(3., -3., d + 5. * (noise(p * .11) - .5)), spray = exp(-max(d, 0.) * .085) * step(.56 + .012 * max(d, 0.), noise(p * .42)) * step(0., d);
        float white = in_ * (.50 + .28 * snow + .32 * edge) * (.62 + .62 * dust) + spray * .5; c = mix(c, vec3(.80, .92, .98) * (1. + .14 * dot(n, light)), sat(white)); c *= 1. - .55 * cut * in_;
        // the low sun on it, and snow that the wind takes across
        vec2 w = vec2(fbm(p * .006, 3), fbm(p * .006 + 20., 3)) - .5; float glow = exp(-pow((p.x + p.y * .55 - 1500. + 120. * sin(T * .9) + w.x * 900.) / 260., 2.)); c += vec3(1., .56, .42) * glow * .22 * (.4 + 1.2 * fbm(p * vec2(.02, .004), 3));
        float drift = fbm(vec2(p.x * .0016 - T * 1.9, p.y * .022 + .5 * sin(p.x * .003 - T * 2.) - T * .25) + .5 * fbm(p * .002 - T * .6, 2), 5); c = mix(c, vec3(.80, .88, .96), .42 * S(.52, .86, drift) * (1. - .7 * S(1690., 1760., p.y))); float flake = step(.985, h1(floor(vec2(p.x - T * 1900., p.y + 60. * sin(p.x * .004)) / vec2(26., 3.)))) * S(.45, .7, drift); return c + flake * .3;
      }` },
  7: { from: 4, ink: "#f6f2d8", say: [[4, "It has no letters."]], code: `      // the front of a bus: discs that turn over
      vec3 place(vec2 p) {
        const float P = 27.; vec2 id = floor(p / P), m = (id + .5) * P, q = p - m; float a = step(far(figure, m), 0.), b = step(far(second, m), 0.), way = sat((T - ${(FLIP - 4).toFixed(2)} - (m.x / 1080. * .22 + .1 * h1(id))) / .16) * state, turned = 3.1416 * way;
        if (a == b) turned = 0.; float face = cos(turned), on = face > 0. ? a : b; float w = max(abs(face), .05);
        vec3 c = vec3(.0065, .007, .0085) * (1. + noise(p * .2)); c *= mix(1., .3, S(1.4, .4, min(abs(mod(p.x, P * 7.)), abs(mod(p.y, P * 7.)))));
        vec2 sh = q - vec2(3.2, 4.6), r = turn(.785) * q, rs = turn(.785) * sh; c *= 1. - .75 * S(13., 9., length(vec2(rs.x / w, rs.y))); c += vec3(.02, .022, .027) * S(1.3, .3, abs(length(q) - 12.7)) * sat(.5 - dot(q, vec2(.03, .05)));
        float disc = length(vec2(r.x / w, r.y)), in_ = S(11.9, 10.9, disc); vec2 pin = q - vec2(9.2, 9.2); in_ *= S(3., 4., length(pin));
        float tilt = (h1(id + 7.) - .5) * .13 + sin(turned) * .8; vec3 yellow = vec3(1.05, .80, .004) * (.86 + .2 * h1(id)) * (1. - .28 * S(3., 11., disc) * sat(.5 + dot(q, vec2(.05))));  yellow *= 1. - .4 * S(.6, .85, fbm(p * .012 + h1(id), 4)) * h1(id + 3.);
        vec3 black = vec3(.017, .018, .021) * (1. + 1.2 * h1(id + 1.)) + vec3(.05, .055, .07) * S(6., 11.5, disc) * sat(-.2 - dot(q, vec2(.05, .07)));
        float light = (.78 + .5 * tilt) * (.72 + .5 * S(1700., 100., p.y + .3 * p.x)); c = mix(c, on > .5 ? yellow * light * 1.12 : black * (.8 + 2. * abs(tilt)), in_);
        // the glass in front: evening, houses going past, dust, a few drops
        float x = p.x + p.y * .22 + T * 210., roof = 900. + 230. * h1(vec2(floor(x / 330.), 2.)) + 90. * h1(vec2(floor(x / 110.), 5.)); vec3 sky = mix(vec3(.28, .10, .26), vec3(.05, .07, .22), S(1000., 100., p.y)); sky = mix(sky, vec3(1., .36, .10), .8 * exp(-pow((p.y - 980.) / 170., 2.)));
        float house = S(-40., 40., p.y - roof), lamps = exp(-pow((mod(p.x + p.y * .22 + T * 900., 1500.) - 750.) / 60., 2.)); c += mix(sky, vec3(.006, .007, .014), house) * .055 + vec3(1., .5, .2) * lamps * .035;
        c += vec3(.05, .045, .05) * S(.52, .9, fbm(p * .004 + 5., 5)) * .15; for (int i = 0; i < 2; i++) { float g = 150. - 60. * float(i); vec2 o = p / g + float(i) * 5.3, k = floor(o), z = h2(k + 31.); if (z.x < .75) continue; vec2 v = (o - k - .3 - .4 * z.yx) * g; float R = 5. + 9. * z.y, l = length(v * vec2(1., .86)); c = mix(c, c * .55 + vec3(.5, .42, .5) * (S(R * .1, R, v.y) * .28 + S(R * .4, 0., length(v + R * .4)) * .9), S(R, R - 1.6, l)); }
        return c;
      }` },
  6: { from: 6, ink: "#3b0f16", say: [[6, "That is all of it."]], code: `      // a garden behind a door of ribbed glass, clear where the figure is
      vec3 garden(vec2 p, float blur) {
        vec3 c = mix(vec3(1.05, .46, .30), vec3(.95, .25, .27), S(100., 1800., p.y)); c += vec3(1., .72, .34) * exp(-length(p - vec2(760., 520.)) / 330.) * 1.0; vec2 s = vec2(sin(T * 1.3), cos(T * .9)) * 15.;
        vec4 l = leaves(p + s * .4 + 90., 250., 3., .05 + blur * 1.0); c = mix(c, l.rgb * 1.5 + vec3(.22, .10, .05), l.a * .85); float thin = blur > .2 ? .55 : 1.; l = leaves(p + s, 330., 11., .02 + blur); c = mix(c, l.rgb * 1.25, l.a * .96 * thin); l = leaves(p + s * 1.7 + 40., 470., 29., .012 + blur * .8); if (blur < .2) c *= 1. - .5 * leaves(p + s * 1.7 + vec2(22., 6.), 470., 29., .10).a; c = mix(c, l.rgb * .9, l.a * thin); return c * (blur > .2 ? 1. : .80 + .45 * fbm(p * .012, 4) + .12 * (noise(p * .35) - .5));
      }
      vec3 place(vec2 p) {
        float d = D(p), rib = 45., u = fract(p.x / rib) * 2. - 1., arch = sqrt(max(1. - u * u, 0.)); vec3 c;
        if (d > 0.) { vec2 grit = vec2(noise(p * .5), noise(p * .5 + 40.)) - .5; vec2 q = p + vec2(u * 150. + grit.x * 34., grit.y * 60.); c = (garden(q, .34) + garden(q + vec2(26., 30.), .4) + garden(q - vec2(20., 34.), .4)) / 3.; c = mix(c, vec3(1.12, .40, .30), .55) * vec3(1.12, .98, .95); c *= .80 + .24 * arch; c += vec3(1., .82, .66) * (.34 * S(.16, .0, abs(u + .52)) + .10 * S(.1, 0., abs(u - .74))); c *= 1. - .42 * S(.86, 1., abs(u)); c *= .97 + .06 * noise(p * .9); }
        else { c = garden(540. + (p - 540.) * .96 + broad(p) * 34. * S(-22., 0., d), .0) * 1.02; }
        // the edge is ground to a slope and catches the light on one side
        vec2 n = broad(p); float bevel = S(-15., -12., d) * S(1.2, -.6, d), k = dot(n, normalize(vec2(.55, -.83))); c = mix(c, c * .55 + vec3(1.2, .8, .62) * pow(sat(k), 1.6) + vec3(.25, .06, .10) * sat(-k), bevel * .85); c += vec3(1.1, .9, .75) * S(1.7, .2, abs(d + 13.)) * (.25 + .6 * sat(-k)); c *= 1. - .35 * S(7., 0., d) * step(0., d);
        return c * .92;
      }` },
  5: { from: 7.5, ink: "#fff4ea", say: [[7.5, "For people who number things."]], code: `      // a wet road at night, and the lamp turns green
      vec3 place(vec2 p) {
        float go = S(.97, 1.03, T), d = D(p) + 3.2 * (noise(p * .10) - .5) + 1.8 * (noise(p * .33) - .5); vec3 lamp = mix(vec3(1.5, .035, .02), vec3(.02, 1.05, .42), go);
        vec4 big = cells(p / 15. + .5 * vec2(noise(p * .05), noise(p * .05 + 9.))), small = cells(p / 6.5 + 40.); float wear = fbm(p * .004 + 2., 4), paint = S(1., -1., d) * (1. - S(.0, .06, .19 - fbm(p * .021 + 8., 5)) ), pool = S(.50, .60, fbm(p * vec2(.0026, .0034) + 11., 4)) * (1. - paint);
        float e = 1.3; vec2 g = vec2(0); { float a = big.x, b = small.x; vec4 bx = cells((p + vec2(e, 0)) / 15.), by = cells((p + vec2(0, e)) / 15.), sx = cells((p + vec2(e, 0)) / 6.5 + 40.), sy = cells((p + vec2(0, e)) / 6.5 + 40.); g = vec2(bx.x - a, by.x - a) * 2.6 + vec2(sx.x - b, sy.x - b) * 1.5; }
        vec2 thick = slope(p) * S(9., 0., abs(d)) * 1.0, grain = vec2(noise(p * .55) - .5, noise(p * .55 + 30.) - .5); vec2 n = mix(g * (1. - .93 * pool), grain * .55 + thick, paint);
        // rain: rings that widen where it hits
        for (int i = 0; i < 3; i++) { float z = float(i), cell = 210. - 40. * z; vec2 q = p / cell + z * 3.3, id = floor(q); float beat = T * 1.5 + h1(id + z * 9.), k = floor(beat), f = beat - k; vec2 m = .3 + .4 * h2(id + k * 7. + z), v = (q - id - m) * cell; float l = length(v), R = f * 62., w = sin((l - R) * .42) * exp(-pow((l - R) / 11., 2.)) * (1. - f) * (1. - f); n += v / max(l, 1.) * w * (.16 + .75 * pool); }
        vec3 stone = mix(vec3(.030, .031, .036), vec3(.21, .19, .18), pow(h1(big.zw), 3.5)) * (.55 + .7 * h1(small.zw)) * (.35 + .65 * S(.0, .16, big.y)); vec3 white = vec3(.78, .76, .70) * (.70 + .3 * noise(p * .8)) * (.82 + .3 * wear); white *= 1. - .35 * S(.5, .75, fbm(vec2(p.x * .018, p.y * .0035) + 3., 4)); white = mix(white, vec3(.10), .55 * S(1.6, .3, abs(fbm(p * .0032 + 30., 5) - .5) * 160.));
        vec3 base = mix(stone, white, paint);
        // the lamp hangs beyond the upper edge, a shop window to the left: both long and broken in the wet
        vec2 a = p + n * vec2(430., 900.); float beam = exp(-pow((a.x - 760.) / 150., 2.)) * (.35 + .65 * S(2300., 100., a.y)) + .4 * exp(-pow((a.x - 760.) / 420., 2.)) * S(1700., 0., a.y); float shop = exp(-pow((a.x - 90.) / 120., 2.)) * S(500., 1900., a.y);
        float wet = mix(.20 + .8 * pool, .13, paint) * (1. - .5 * S(.3, .5, big.x) * (1. - pool)); float fall = 1.15 * exp(-pow((p.x - 700.) / 640., 2.)) * (.55 + .45 * S(1900., 0., p.y)), relief = 1. + .8 * dot(n, vec2(.3, -.9)) * (1. - .4 * paint);
        vec3 c = base * (mix(lamp, vec3(dot(lamp, vec3(.5))), .30 * paint) * 1.15 * fall + vec3(.13, .17, .32) * .9 + vec3(1., .52, .16) * .34 * exp(-p.x / 330.) * S(-300., 1700., p.y)) * max(relief, .1); c += (lamp * beam * 1.15 + vec3(1.2, .56, .16) * shop * .8 + vec3(.05, .08, .17) * (.5 + n.y)) * wet;
        c *= 1. - .6 * S(12., 0., d) * step(0., d) * (1. - paint); c += paint * step(.988, h1(floor(p / 2.3))) * lamp * 1.1 * fall; return c;
      }` },
  4: { from: 9.5, ink: "#ffffff", say: [[9.5, "All ten are equally wide."]], code: `      // a house number in enamel
      vec3 outside(vec2 r) { vec3 c = mix(vec3(.75, .95, 1.25), vec3(.10, .26, .80), S(.1, -1.0, r.y)); return mix(c, vec3(1.8, 1.7, 1.55), S(.44, .70, fbm(r * vec2(1.6, 3.4) + vec2(T * .08, 3.), 3)) * S(.2, -.3, r.y)); }
      vec3 place(vec2 p) {
        float d = D(p) + 1.1 * (noise(p * .045) - .5); vec2 o = vec2(540., 168.), n = (p - vec2(540, 960)) / vec2(1500., 1700.); n += (vec2(noise(p * .012), noise(p * .012 + 9.)) - .5) * .05 + (vec2(noise(p * .05 + 3.), noise(p * .05 + 19.)) - .5) * .012; vec2 s = slope(p); n += s * .42 * S(9., 0., abs(d + 2.));
        float white = S(.8, -.8, d); vec3 blue = vec3(.003, .045, .46) * (.82 + .35 * fbm(p * .003, 3)); blue = mix(blue, vec3(.001, .008, .12), .5 * S(16., 0., d)); vec3 base = mix(blue, vec3(.83, .84, .80) * (.95 + .06 * fbm(p * .006, 3)), white);
        // the hole is where it began to go: white below the blue, iron below the white
        vec2 v = p - o, v2 = p - vec2(48., 1640.); float R = length(v), R2 = length(v2 * vec2(1., .6)); vec2 a = v / R, b = v2 / length(v2);
        float chip = min(R - 56. - 30. * noise(a * 1.9 + 9.) - 15. * noise(a * 6.) - 30. * pow(sat(dot(a, vec2(.5, .87))), 6.), R2 - 34. - 34. * noise(b * 2.1 + 4.) - 12. * noise(b * 7.)) + 5. * (noise(p * .12) - .5);
        float ground = S(1.2, -1.2, chip), iron = S(2.5, -2.5, chip + 7. + 17. * noise(p * .035 + 5.)); float rust = fbm(p * .035, 5); base = mix(base, vec3(.60, .60, .55), ground); base = mix(base, mix(vec3(.05, .017, .008), vec3(.34, .10, .022), S(.3, .7, rust)), iron);
        float run = S(24. + 12. * noise(vec2(p.y * .01, 2.)), 0., abs(v.x + 9. * (noise(vec2(p.y * .008, 5.)) - .5) - 8.)) * S(40., 90., v.y) * exp(-max(v.y - 60., 0.) / 190.); base = mix(base, vec3(.30, .10, .03), .7 * run * (.4 + rust)); 
        // sun through a tree that moves
        vec2 w = vec2(sin(T * 1.7), cos(T * 1.2)) * 16. + vec2(T * 14., 0.); float sun = (1. - .92 * leaves((p + w).yx * vec2(1., -1.) + 900., 330., 5., .05).a) * (1. - .8 * leaves(p - w * .7 + 300., 260., 41., .10).a); sun = mix(sun, 1., S(300., -500., p.x - p.y * .55 + 500.));
        float gloss = 1. - .93 * iron - .6 * ground * (1. - iron); vec3 light = vec3(1.75, 1.6, 1.32) * sun * (.92 + .5 * dot(n, vec2(-.5, -.6))) + vec3(.20, .26, .38); vec3 c = base * light;
        vec2 r = vec2(n.x * 1.7, n.y * 2.0 - .22); c = mix(c, outside(r), gloss * (.012 + .13 * pow(min(length(n) * 1.05, 1.), 3.))); c += gloss * .55 * S(3., .5, abs(d + 3.)) * sat(dot(s, vec2(-.6, -.75))) * (.3 + sun); c *= 1. - .3 * S(5., 0., d) * step(0., d) * sat(dot(s, vec2(.6, .75)));
        // the screw
        c *= 1. - .6 * S(62., 38., length(v - vec2(8., 12.))) * step(R, 90.); if (R < 41.) { vec2 k = turn(.5) * v; float slot = S(5.5, 4., abs(k.x)); vec2 m = v / 41. * .9; vec3 q = vec3(m, sqrt(max(1. - dot(m, m), .01))); float b = max(dot(q, normalize(vec3(-.5, -.65, .55))), 0.); vec3 brass = vec3(.62, .36, .10) * (.18 + .9 * b) + vec3(1.4, 1.1, .7) * pow(b, 22.) + vec3(.10, .15, .22) * sat(-q.y); brass *= .8 + .35 * noise(vec2(atan(v.y, v.x) * 2., R * .7)); brass *= mix(1., .13, slot); c = mix(c, brass, S(41., 39.5, R)); }
        return c;
      }` },
  3: { from: 11, ink: "#3d0606", low: "#ffffff", say: [[11, "So sums stay straight."]], code: `      // the bow of a boat
      const vec3 HULL = vec3(.93, .53, .012), DEEP = vec3(.20, .012, .012);
      float lap(float x, float k) { return k * 236. - 190. + (x - 1250.) * (x - 1250.) * .000105 * (1.3 - .12 * k); }
      vec3 hull(vec2 p, out float up) {
        float k = 0., y0 = -1e3, y1 = 0.; for (float i = 0.; i < 10.; i++) { float y = lap(p.x, i); if (p.y >= y) { k = i + 1.; y0 = y; y1 = lap(p.x, i + 1.); } } float v = p.y - y0, below = y1 - p.y; vec2 q = vec2(p.x, p.y) ; float d = D(p) + 2.2 * (noise(p * vec2(.02, .07)) - .5) + S(10., 0., v) * 4.;
        float strokes = fbm(vec2(p.x * .006, p.y * .16) + k * 9., 4) - .5, fine = noise(vec2(p.x * .03, p.y * .7)) - .5; vec3 c = HULL * (1. + .22 * strokes + .06 * fine + .16 * (h1(vec2(k, 4.)) - .5)); float mark = S(1., -1., d); c = mix(c, DEEP * (1. + .9 * strokes + .3 * fine), mark * (1. - .6 * S(.05, .0, fbm(p * vec2(.018, .10), 5) - .17 - .10 * exp(-v / 22.) - .12 * exp(-below / 16.) - .10 * S(1250., 1600., p.y))));
        c *= mix(.78, 1.12, sat(v / 210.)); up = strokes * .03 + fine * .02; c *= 1. - .86 * exp(-v / 7.) - .42 * exp(-v / 34.); c += (mark > .5 ? vec3(.25, .12, .09) : vec3(.55, .42, .16)) * S(9., 2., below) * .55;                                      // each plank lies over the next
        float nx = (fract(p.x / 216. + .3 * h1(vec2(k, 1.))) - .5) * 216.; vec2 nail = vec2(nx, below - 30.); c *= 1. - .3 * S(9., 5., length(nail)); c += .14 * S(4., 0., length(nail + vec2(2., -3.))); float weep = S(9., 0., abs(nx + 4. * (noise(vec2(p.y * .05, k)) - .5))) * S(-30., -20., -below + 0.) * step(below, 30.) ; vec2 under = vec2(nx, v); c = mix(c, vec3(.32, .09, .015), .5 * S(8., 0., abs(nx + 6. * (noise(vec2(p.y * .04, k)) - .5))) * exp(-v / 60.) * step(.45, h1(vec2(floor(p.x / 216.), k))));
        return c;
      }
      vec3 place(vec2 p) {
        float line = 1648. + 11. * sin(T * 2.6 + .5) + 8. * sin(p.x * .008 + T * 3.1) + 4. * sin(p.x * .021 - T * 4.3), up; vec3 sun = vec3(1.62, 1.45, 1.16);
        if (p.y < line) { vec3 c = hull(p, up); float wet = S(70., 0., line - p.y + 26. * (fbm(vec2(p.x * .01, 3.), 3) - .5)); c = mix(c, c * c * .8 + c * .22, wet); c = mix(c, vec3(.03, .085, .025), .8 * S(40., 0., line - p.y + 22. * (noise(vec2(p.x * .09, 1.)) - .5)) * (.5 + .7 * noise(p * .25))); float shade = S(-.2, .5, (p.x + p.y * .16) / 900.);
          float w = net(vec2(p.x * .0075, p.y * .0052 + T * .12) + .12 * fbm(p * .004, 2), T * 1.15 + 4.); float near = mix(.24, 1.35, exp(-(line - p.y) / 640.)); c *= sun * (.42 + .35 * shade) + vec3(.03, .08, .10) + vec3(1.35, 1.38, 1.1) * w * near; c += wet * .16 * vec3(.5, .8, .8) * S(.55, .75, noise(vec2(p.x * .02 + T, p.y * .1))); return c; }
        // the water: far strokes of whatever stands above it
        float v = p.y - line, z = 1. + v / 170.; vec2 q = vec2(p.x / z, v / z); float a = fbm(vec2(p.x * .006 / sqrt(z), v * .05 / z - T * 1.1), 4) - .5, b = fbm(vec2(p.x * .013 / sqrt(z) + 4., v * .11 / z - T * 1.9), 3) - .5; float bend = a * 1.4 + b * .7; vec2 m = vec2(p.x + bend * 150. * z, line - v * 1.5 - 30. + bend * 320. * z); float seen = S(-.22, .16, bend + .20 - v / 420.);
        m.y = clamp(m.y, 500., line); vec3 r = mix(HULL, DEEP, S(26., -26., D(m))) * (.62 + .3 * S(-.3, .3, b)), w = mix(vec3(.004, .085, .10), vec3(.015, .20, .19), S(-.3, .3, a)); w = mix(w, r, .74 * seen); w += vec3(1.1, 1.2, 1.15) * S(.23, .34, bend) * .75 * S(170., 60., v); return mix(w, vec3(.8, .9, .85), .7 * S(5., 0., v) * noise(vec2(p.x * .03 + T, 1.)));
      }` },
  2: { from: 12.5, ink: "#04123c", say: [], code: `      // the floor of a pool
      vec2 swell(vec2 p) { vec2 q = p * .0042; float t = T * 1.5 + 2.; vec2 g = vec2(0); for (float i = 0.; i < 5.; i++) { float a = i * 2.4 + .6, f = 1. + .55 * i; vec2 k = vec2(cos(a), sin(a)) * f; g += k * cos(dot(q, k) + t * sqrt(f) * 1.4 + 1.8 * sin(dot(q.yx, k) * .6 + i)) / (f * f); } return g; }
      vec3 place(vec2 p) {
        vec2 g = swell(p), q = p + g * 11.; const float P = 38.; vec2 id = floor(q / P), m = (id + .5) * P, v = abs(q - m); float d = D(q), in_ = step(d, 0.), r = h1(id + 100. * in_), joint = max(v.x, v.y) - P * .5 + 2.2 + .7 * noise(q * .2); joint = max(joint, 2.0 - abs(d));       // tiles are cut along the figure
        vec3 light = mix(vec3(.030, .50, .52), vec3(.10, .70, .66), r); if (r > .86) light = vec3(.012, .36, .46); if (r < .07) light = vec3(.30, .78, .72); vec3 dark = mix(vec3(.004, .020, .15), vec3(.010, .055, .27), r); vec3 c = mix(light, dark, in_); float tilt = h1(id + 9.) - .5; c *= 1. + .35 * tilt * (q.x - m.x) / P; c = mix(c, vec3(.42, .58, .55) * (.75 + .3 * noise(q * .1)), S(-.9, .7, joint)); c *= 1. - .25 * S(1.5, -3., joint) * S(-7., -2., joint);
        float a = net(p * .0068 + g * .16, T * .95 + 9.), b = net(p * .0068 + g * .16 + vec2(.018, .010), T * .95 + 9.), e = net(p * .013 + 2. - g * .1, T * 1.2); vec3 sun = vec3(a, (a + b) * .5, b) * 1.35 + e * .30; float shade = S(-.4, 1., (p.y + p.x * .4) / 2300.);
        c *= vec3(.60, .74, .76) * (1. - .35 * shade) + sun * vec3(1.35, 1.5, 1.4); c = mix(c, vec3(.03, .42, .47), .13);                    // water between us and the floor
        vec3 n = normalize(vec3(-g * .16, 1.)); float sky = pow(sat(dot(n, normalize(vec3(-.16, -.22, 1.)))), 260.); c += vec3(.75, .9, 1.) * sky * .20 + vec3(1.4) * S(.9, .985, sky) * .35 * S(.5, .8, noise(p * .02 + T)); return c;
      }` },
  1: { from: 14, ink: "#ffffff", say: [[14, "The 1 has a foot to stand on."]], code: `      // a pitch, freshly marked
      vec3 place(vec2 p) {
        float t = T; vec3 c = vec3(.004, .014, .003); float top = -1.; vec2 gust = vec2(fbm(p * .0022 - vec2(t * 1.5, t * .2), 3), fbm(p * .0022 + 5. - vec2(t * 1.5, 0.), 3)) - .5; float dew = 0.;
        for (float i = 0.; i < 7.; i++) { float g = 25. - i * .8, h = i / 6.; vec2 q = p / g + i * 7.31, k = floor(q); for (int y = -1; y <= 2; y++) for (int x = -1; x <= 1; x++) { vec2 cell = k + vec2(x, y), r = h2(cell + i * 13.), root = (cell + r - i * 7.31) * g, z = h2(cell + 40. + i); float lean = (z.x - .5) * 1.9 + gust.x * 3.2 + .10 * sin(t * 9. + r.x * 6.); vec2 v = (p - root) / g; float long_ = 1.25 + .75 * z.y, s = (.95 - v.y) / (.95 + long_); if (s < 0. || s > 1.) continue;
            float mid = lean * .55 * s * s - .1 * lean, l = abs(v.x - mid) - .15 * (1. - s * s) - .012; float in_ = S(.05, -.03, l); if (in_ < .02) continue; float fresh = z.x * .5 + h * .5; vec3 green = mix(vec3(.018, .115, .006), vec3(.16, .43, .022), fresh) * (.22 + .95 * s) * (.8 + .5 * h); green += vec3(.30, .40, .05) * pow(sat(1. - abs(v.x - mid - .05) * 14.), 2.) * s * .35 * h; float d = D(root) + 13. * (z.x - .5); float paint = S(5., -5., d) * S(.02, .42, s + .22 * z.y) * (.80 + .2 * h); vec3 w = vec3(.83, .85, .80) * (.42 + .66 * s) * (.72 + .3 * h); c = mix(c * (1. - .32 * in_), mix(green, w, paint), in_); dew = max(dew, step(.965, z.y) * S(.10, .03, length(v - vec2(mid, -long_ * .35))) * h); } }
        float mow = .5 + .5 * sin(p.x * 6.2832 / 1080. * 1.5 + .9); c *= (.80 + .32 * S(.3, .7, mow)) * (1. - .30 * max(S(1660., 1790., p.y), S(190., 60., p.y))); c *= vec3(1.50, 1.42, 1.12) * (1. + 1.5 * gust.y); c += dew * vec3(1.2, 1.3, 1.1);
        // three daisies that the mower missed
        for (int i = 0; i < 3; i++) { vec2 m = i == 0 ? vec2(905., 590.) : i == 1 ? vec2(805., 760.) : vec2(150., 1180.); float R = i == 1 ? 40. : 52.; m += vec2(gust.x * 90. + 5. * sin(t * 4. + float(i)), 4. * sin(t * 3.)); vec2 v = p - m; c *= 1. - .55 * S(R * 1.2, R * .5, length(v - vec2(12., 20.))); float a = atan(v.y, v.x) + float(i), l = length(v) / R, n = 17., f = abs(fract(a / 6.2832 * n) - .5) * 2.; float id = floor(a / 6.2832 * n), petal = S(.06, -.06, l - (.92 + .12 * h1(vec2(id, float(i))) - .34 * f * f * f)) * S(.0, .16, 1.04 - f * mix(1.5, .85, l)); c = mix(c, vec3(.90, .90, .86) * (.62 + .45 * l) * (1. - .25 * f) * 1.12, petal * step(.2, l)); float eye = S(.30, .27, l); c = mix(c, vec3(.95, .55, .015) * (.65 + .6 * noise(v * .7)) * (1.15 - .012 * dot(v, vec2(.6, .8)) * 2.), eye); }
        return c;
      }` },
  0: { from: 16, ink: "#ffe9d2", say: [[17, "She is 0 today."]], code: `      // a candle
      vec3 place(vec2 p) {
        float on = S(.62, 1.1, T) * (1. - .30 * exp(-pow((T - 1.05) / .16, 2.))), flick = on * (1. + .035 * sin(T * 11.) + .03 * sin(T * 17.3 + 1.)), sway = 5. * sin(T * 2.9) + 3. * sin(T * 5.3); vec2 wick = vec2(540., 322.), hot = wick + vec2(sway * .5, -92.); vec3 fire = vec3(1.55, .72, .26);
        float d = D(p), far_ = length(p - hot); 
        // the wall behind it
        vec3 wall = vec3(.012, .125, .135); vec3 c = wall * (vec3(.10, .16, .30) * (1.2 - p.y / 2600.) + fire * flick * (2.6 * exp(-far_ / 420.) + .55 * exp(-far_ / 1150.))) * (.92 + .16 * fbm(p * .004, 4)); 
        // the cake: icing, seen a little from above, soft at the back
        float back = 1530. + .000085 * (p.x - 540.) * (p.x - 540.) ; if (p.y > back - 6.) { float v = p.y - back, front = 1704. - .00016 * (p.x - 540.) * (p.x - 540.); vec3 ice = vec3(.90, .52, .50); float smooth_ = fbm(vec2(p.x * .004, v * .02) + 3., 4) - .5; float l = length(vec2(p.x - 540., (p.y - 1588.) * 2.6)); vec3 light = vec3(.05, .07, .14) + fire * flick * (.10 + .55 * exp(-l / 420.)) * (1. + 1.2 * smooth_); light *= 1. - .72 * exp(-pow(max(l - 120., 0.) / 190., 2.)) * .7; vec3 k = ice * light;
          vec2 sp = vec2(p.x, v * 2.2) / 47., id = floor(sp), r = h2(id + 5.); vec2 w = turn(r.x * 6.) * (sp - id - .3 - .4 * r); float bit = S(.09, .05, length(vec2(max(abs(w.x) - .15, 0.), w.y))); vec3 tint = r.y < .33 ? vec3(.95, .75, .15) : r.y < .66 ? vec3(.12, .55, .60) : vec3(.95, .92, .85); if (r.x > .45 && p.y < front - 20. && v > 14.) { k *= 1. - .4 * S(.16, .05, length(vec2(max(abs(w.x) - .15, 0.), w.y - .06))); k = mix(k, tint * light * 1.25, bit); }
          if (p.y > front - 70.) { float x = p.x / 118., i = floor(x), f = (x - i - .5) * 118.; vec2 o = vec2(f, p.y - front - 14.); float R = 60., rr = length(o); float a = atan(o.y, o.x) + rr * .045 + i; float ridge = abs(sin(a * 3.5)); if (rr < R * (.92 + .1 * ridge)) { float z = sqrt(max(1. - rr * rr / (R * R), 0.)); vec3 n = normalize(vec3(o / R + vec2(cos(a), sin(a)) * .28 * (ridge - .5), z + .25)); vec3 dir = normalize(vec3((hot - vec2(p.x, p.y)) * vec2(1., .55), 330.)); float lit = max(dot(n, dir), 0.); k = vec3(.95, .80, .70) * (vec3(.04, .055, .11) * (.5 + .5 * n.z) + fire * flick * lit * 1.05 * exp(-max(abs(p.x - 540.) - 100., 0.) / 520.)) * (.55 + .5 * ridge); } else if (p.y > front) k *= .22; }
          c = mix(c, k, S(-5., 4., v)); }
        // the figure in wax: round at the edges, lit through from the top, and the red goes deepest
        float foot = 1.; if (d < 2.) { vec2 s = broad(p); float R = 78., b = sat((d + R) / R), z = sqrt(max(1. - b * b, 0.)); vec3 n = normalize(vec3(s * b + (vec2(noise(p * .018), noise(p * .018 + 9.)) - .5) * .11, z + .06)); vec3 wax = vec3(.93, .40, .36);
          vec3 dir = normalize(vec3(hot - p, 130.)); float lit = max(dot(n, dir), 0.) * 190. / (190. + far_ * .55); vec3 moon = vec3(.16, .26, .50) * (.25 + .75 * sat(dot(n, normalize(vec3(-.8, -.1, .5))))); float deep = length((p - wick) * vec2(1., .92)); vec3 inside = vec3(1.5, .50, .20) * flick * (vec3(1.5) * exp(-deep / vec3(300., 120., 70.)) + vec3(.62, .30, .20) * exp(-deep / vec3(900., 520., 330.)));
          vec3 k = wax * (moon * .42 + fire * flick * lit * .75) + inside * (.75 + .25 * z) * (.9 + .2 * fbm(p * .01, 3)); vec3 half_ = normalize(dir + vec3(0, 0, 1)); k += fire * flick * .5 * pow(max(dot(n, half_), 0.), 60.) * exp(-far_ / 700.) + vec3(.2, .28, .45) * .35 * pow(max(dot(n, normalize(vec3(-.62, -.1, .8))), 0.), 40.);
          k *= mix(1., .55, S(1440., 1600., p.y)); k += vec3(.30, .12, .09) * flick * .22 * S(1420., 1600., p.y); c = mix(c, k, S(1.2, -1.2, d)); }
        // icing pushed up round its foot
        { vec2 q = (p - vec2(540., 1588. + 4. * noise(vec2(p.x * .03, 1.)))) / vec2(186., 27.); float l = length(q), ring = exp(-pow((l - 1.) / .16, 2.)) * S(-.35, .1, q.y); c = mix(c, vec3(.92, .55, .52) * (vec3(.05, .07, .13) + fire * flick * (.16 + .34 * S(1.15, .85, l)) * (1. - .35 * abs(q.x))), sat(ring * 1.2)); }
        // wick and flame
        float wx = 540. + 5. * S(322., 282., p.y) * on; c = mix(c, vec3(.03, .02, .02) + vec3(2., .5, .06) * on * S(300., 278., p.y), S(5.5, 3.5, abs(p.x - wx)) * S(276., 279., p.y) * S(330., 322., p.y));
        float grow = S(.62, 1.0, T) * (.93 + .07 * sin(T * 7.3)); if (grow > .01) { float h = 205. * grow; vec2 q = p - vec2(540., 304.); q.y = -q.y; float v = q.y / h; q.x -= sway * v * v * 2.4; float wide = 37. * grow * pow(sat(v + .06), .55) * pow(sat(1.02 - v), .82) * 1.75; float e = abs(q.x) / max(wide, .5); float body = S(1.05, .55, e) * step(-.06, v) * step(v, 1.02); vec3 k = mix(vec3(2.6, 1.05, .22), vec3(3.2, 2.35, 1.15), S(.95, .2, e)); k = mix(k, vec3(.10, .20, .75), S(.16, -.05, v) * .85); float hollow = S(.34, .06, length(vec2(q.x / 26., (v - .13) * 2.6))) * .55; c = mix(c, k * (1. - hollow), body * (.35 + .65 * S(-.05, .3, v))); }
        c += vec3(1.3, .55, .16) * flick * (.30 * exp(-far_ / 90.) + .10 * exp(-far_ / 330.)); return c;
      }` },
};
// When it is over, the ten are put together. Three across, four down; two places are left for the units.
const LIT = 16.62, TOGETHER = 18.6, WHERE = { 2: [0, 0], 6: [1, 0], 8: [2, 0], 7: [0, 1], 0: [1, 1], 5: [2, 1], 3: [0, 2], 1: [1, 2], 4: [0, 3], 9: [1, 3] }, ORDER = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
const READ = { 2: 19.6, 6: 19.78, 8: 19.96, 7: 20.26, 0: 20.44, 5: 20.62, 3: 20.92, 1: 21.1, 4: 21.32, 9: 21.5 };       // the number is read out, note by note, and each figure is lighter as it sounds
const UNITS = [{ at: [2, 2], unit: "kg", paper: "#ef8f86", say: [21.6, ["Nought", "cannot spell", "its own name."]] }, { at: [2, 3], unit: "cm", paper: "#f3c9b4", say: [22.7, ["Neither", "can she."]] }];
for (const n of ORDER) if (WHERE[n].length !== 2) throw new Error("a figure is missing");

// ---------------------------------------------------------------- the graphics card
const gl = document.querySelector("#film").getContext("webgl2", { antialias: false, preserveDrawingBuffer: true, alpha: false }), g = document.querySelector("#type").getContext("2d");
gl.getExtension("OES_texture_float_linear"); gl.enable(gl.SCISSOR_TEST);
const once = (make) => { const kept = {}; return (n) => kept[n] ??= make(n); };
// How far every point is from the edge of a figure: worked out exactly, column by column, then row by row, from an edge that knows its grey.
const distances = once((n) => {
  const w = W, h = 1500, c = new OffscreenCanvas(w, h), k = c.getContext("2d", { willReadFrequently: true }); k.translate(LEFT, TOP - 200); k.scale(SIZE, SIZE); k.fill(new Path2D(FIGURES[n])); const grey = k.getImageData(0, 0, w, h).data, BIG = 1e12;
  const sweep = (f, at, step, n, line, v, z) => { for (let i = 0; i < n; i++) line[i] = f[at + i * step]; let k = 0; v[0] = 0; z[0] = -BIG; z[1] = BIG; for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (line[q] - line[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = BIG; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; f[at + q * step] = line[r] + (q - r) * (q - r); } };
  const out = new Float64Array(w * h), into = new Float64Array(w * h), line = new Float64Array(h), v = new Uint16Array(h), z = new Float64Array(h + 1);
  for (let i = 0; i < w * h; i++) { const a = grey[i * 4 + 3] / 255; out[i] = a === 1 ? 0 : a === 0 ? BIG : max(0, .5 - a) ** 2; into[i] = a === 1 ? BIG : a === 0 ? 0 : max(0, a - .5) ** 2; }
  for (const f of [out, into]) { for (let x = 0; x < w; x++) sweep(f, x, w, h, line, v, z); for (let y = 0; y < h; y++) sweep(f, y * w, 1, w, line, v, z); }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, w, h, 0, gl.RED, gl.FLOAT, Float32Array.from(out, (o, i) => Math.sqrt(o) - Math.sqrt(into[i])));
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t;
});
const program = once((n) => {
  const p = gl.createProgram(); for (const [kind, code] of [[gl.VERTEX_SHADER, `#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID % 2, gl_VertexID / 2) * 4. - 1., 0, 1); }`], [gl.FRAGMENT_SHADER, SHARED + PLACES[n].code + ENDING]]) { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(n + ": " + gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); const u = {}; for (const name of ["figure", "second", "view", "T", "time", "many", "tile", "state", "lit_"]) u[name] = gl.getUniformLocation(p, name); return { p, u };
});
// One place in one rectangle of the frame, [x, y, wide, high], so far away that `zoom` of its pixels make one of ours. In strips, and a dot is read back after each.
const dot = new Uint8Array(4);
function show(n, t, [x, y, w, h], zoom, tile) {
  const { p, u } = program(n), many = tile ? clamp(Math.ceil(zoom * .9), 1, 3) : 2; gl.useProgram(p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, distances(n)); gl.uniform1i(u.figure, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, distances(+n === 7 ? 6 : n)); gl.uniform1i(u.second, 1);
  gl.uniform4f(u.view, 540 - (x + w / 2) * zoom, 955 - (y + h / 2) * zoom, zoom, 0); gl.uniform1f(u.T, t - PLACES[n].from); gl.uniform1f(u.time, t); gl.uniform1f(u.many, many); gl.uniform1f(u.tile, tile ? grid(t).q : 0); gl.uniform1f(u.state, tile ? 0 : 1); const ago = t - READ[n]; gl.uniform1f(u.lit_, (tile && +n ? dawn(t) : 1) * (tile && ago >= 0 ? 1 + .32 * exp(-ago * 4.5) * min(1, ago * 15) : 1));
  const x0 = max(0, x), x1 = min(W, x + w), y0 = max(0, y), y1 = min(H, y + h); if (x1 <= x0 || y1 <= y0) return;
  for (let a = y0; a < y1; a += 192) { const b = min(y1, a + 192); gl.scissor(x0, H - b, x1 - x0, b - a); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(x0, H - b, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (gl.isContextLost() || dot[0] + dot[1] + dot[2] === 0) throw new Error("the graphics card has gone"); }
}

// ---------------------------------------------------------------- words. A figure in a line of words is one of ours, too.
const NAME = "Helvetica Neue"; g.textBaseline = "alphabetic";
function words(text, x, y, size, ink, right = false) {
  g.font = `500 ${size}px "${NAME}"`; g.letterSpacing = `${-.012 * size}px`; g.fillStyle = ink; const tall = size * .714, parts = text.split(/(\d)/), wide = (s) => /^\d$/.test(s) ? WIDE / 1000 * tall : g.measureText(s).width; if (right) x -= parts.reduce((s, q) => s + wide(q), 0);
  for (const s of parts) { if (/^\d$/.test(s)) { g.save(); g.translate(x, y - tall); g.scale(tall / 1000, tall / 1000); g.fill(new Path2D(FIGURES[s])); g.restore(); } else g.fillText(s, x, y); x += wide(s); }
}
// The others come out of the dark, as if the candle had to reach them first. (In full light the rows that rush past would flash.)
const dawn = (t) => mix(.2, 1, soft(ramp(t, TOGETHER + .75, TOGETHER + 1.45)));
const grid = (t) => { const q = soft(ramp(t, TOGETHER, TOGETHER + 1.35)), w = 1130 * (360 / 1130) ** q, h = 2010 * (480 / 2010) ** q, cx = 540, cy = mix(955, 720, q), X = (i) => round(cx + (i - 1.5) * w), Y = (j) => round(cy + (j - 1.5) * h); return { q, zoom: (1 / .305) ** q, box: ([i, j]) => [X(i), Y(j), X(i + 1) - X(i), Y(j + 1) - Y(j)] }; };

stage.draw((t) => {
  g.clearRect(0, 0, W, H);
  if (t < TOGETHER) {
    const n = ORDER.findLast((n) => t >= PLACES[n].from - 1e-6), { ink, low = ink, say } = PLACES[n], left = t >= FLIP + .2 && +n === 7 ? 6 : n; show(n, t, [0, 0, W, H], 1, 0);
    const line = say.findLast(([from]) => t >= from - 1e-6);
    stage.says("Nought " + left + " to go", () => { words("Nought", 66, 122, 52, ink); words(left + " to go", W - 66, 122, 52, ink, true); });
    if (line) stage.says(line.slice(1).join(" "), () => line.slice(1).forEach((s, i, all) => words(s, 66, 1828 - (all.length - 1 - i) * 70, 62, low)));
    return;
  }
  const { q, zoom, box } = grid(t); for (const n of ORDER) show(n, t, box(WHERE[n]), zoom, 1);
  for (const { at, unit, paper, say } of UNITS) { const [x, y, w, h] = box(at), k = w / 360, ink = "#3b0f16"; g.fillStyle = paper; g.fillRect(x, y, w, h); g.fillStyle = `rgba(20,10,16,${.62 * (1 - dawn(t)) / .8})`; g.fillRect(x, y, w, h); stage.says(unit, () => words(unit, x + 34 * k, y + h * .5 + 191 * k, 92 * k, ink)); if (t >= say[0]) stage.says(say[1].join(" "), () => say[1].forEach((s, i) => words(s, x + 34, y + 74 + i * 53, 46, ink))); }
  // the points between them, as large as the stem is wide
  g.fillStyle = `rgba(255,246,234,${(dawn(t) - .2) / .8})`; const point = (i, j, up) => { const [x, y, , h] = box([i, j]), k = 1 / .305 / zoom; g.beginPath(); g.arc(x, y + h * .5 + (167 - up) * k, 24 * k, 0, 7); g.fill(); }; { point(2, 0, 0); point(1, 1, 60); point(1, 1, 220); point(1, 2, 0); }
});

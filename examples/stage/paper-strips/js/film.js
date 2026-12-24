const words = stage.words, W = 1920, H = 1080;
const on = (n) => Math.round(words[n].start * stage.fps) / stage.fps;
const clamp = (x) => Math.min(1, Math.max(0, x)), soft = (x) => (x = clamp(x), x * x * (3 - 2 * x)), out = (x) => 1 - (1 - clamp(x)) ** 4;
const chance = (n) => { const s = Math.sin(n * 127.1 + 3.3) * 43758.5453; return s - Math.floor(s); };
const say = (from, to) => words.slice(Math.max(0, from), to + 1).map((w) => w.text).join(" ");

// From and to which word, then the left edge and the line of each strip.
const quotes = [
  { from: 1, until: 14, chip: [250, 686], strips: [[1, 5, 250, 792], [6, 12, 372, 897], [13, 13, 372, 1002]] },
  { from: 19, until: 26, chip: [250, 686], strips: [[19, 20, 310, 792], [21, 21, 560, 897], [22, 25, 310, 1002]] },
];
// From when, and what: a crop of the clip (left, top, width), or one of the pictures. "whip": the camera is thrown there.
const SHOTS = [
  { at: 0, crop: [0, 108, 1728] }, { at: on(6), crop: [650, 150, 1040] }, { at: on(11), crop: [0, 180, 1280] },
  { at: on(14) },
  { at: on(19), picture: "lens" }, { at: on(21) - .1, picture: "microphone", whip: true }, { at: on(23), picture: "strips" }, { at: on(25), crop: [0, 108, 1728] },
  { at: on(26) },
];
// "You can" stays; these follow it: from and to which word. A second strip goes under the first, so that each claim is a sentence.
const claims = [[[28, 30]], [[31, 35], [36, 37]], [[41, 46], [47, 51]]];
// The printed pages: which word is in the middle, how many frames after it is said, and which of `pages`. They come faster and faster.
const NAMED = [[14, 0, 0], [16, 0, 1], [16, 7, 2], [17, 0, 3], [17, 5, 4], [18, 0, 5], [18, 4, 6], [18, 8, 7], [18, 12, 8], [18, 16, 11]], LAST = [[52, 0, 3], [52, 6, 10], [53, 0, 2], [54, 0, 9]];
// What people might ask, on small cards between the pictures.
const asks = [["Cut the pause", "at 0:12"], ["Which take sounds", "more awake?"], ["Try it without", "the music"], ["Make the title", "smaller"]];
const NAMING = [on(14), on(19)], PILE = on(25) + .06, FLOOD = [on(34), on(39)], ENDING = on(52);

const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });

// How the clip may be cropped (left, top, width), and moments of it, for the frames on the light table.
const PLATES = [[0, 0, 1920], [600, 150, 1040], [0, 180, 1280], [300, 0, 1620]], crop = ([x, y, wide]) => [x, y, wide, wide * .5625]; let moments;

// Pictures of things. Each is lit in light, not in sRGB: "c"; "blur" is how far out of focus it is there, in pixels.
const PICTURES = {
  // The front of a lens, near: rubber, steel, an engraved ring, and dark glass with a window in it.
  lens: { draw(g) {
    g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "600 27px 'Helvetica Neue'"; g.translate(1190, 590); g.scale(1.2, 1.2);
    [..."OPEN CAPTIONS   50mm   1:1.4   Ø 58   MADE BY HAND   No 2026077   OPEN CAPTIONS   50mm   1:1.4"].forEach((sign, i) => { g.save(); g.rotate(-2.5 + i * .0605); g.fillText(sign, 0, -462); g.restore(); });
  }, code: `
      vec2 o = (p - vec2(1190, 590)) / 1.2; float r = length(o), a = atan(o.y, o.x); vec2 n = o / max(r, 1.);
      float wood = fbm(vec2(p.x * .004, p.y * .05 + 3. * fbm(p * .003))); c = mix(vec3(.05, .026, .014), vec3(.17, .09, .045), wood) * (.35 + .9 * smoothstep(1500., 0., length(p - vec2(150, 100)))); { vec2 m = p - vec2(236, 214); float R = length(m) + 14. * noise(p * .02), cup = .7 * smoothstep(20., 0., abs(R - 176.)) * smoothstep(.2, .7, noise(vec2(atan(m.y, m.x) * 2., 3.))); c *= 1. - .62 * cup; c += vec3(.09, .06, .04) * smoothstep(2.4, .4, abs(p.y - 905. + .21 * p.x + 14. * noise(p * .004))) * smoothstep(420., 60., p.x); } blur = 6.; c *= 1. - .85 * smoothstep(840., 640., length(o - vec2(30, 46)));
      float lampA = max(dot(n, normalize(vec2(-.62, -.78))), 0.), lampB = max(dot(n, normalize(vec2(.8, .6))), 0.);
      if (r < 668.) { float rib = sin(a * 150.), cut = smoothstep(-.5, .2, rib); c = vec3(.012) + vec3(.09, .088, .085) * cut * (pow(lampA, 3.) + .12) * (.6 + .4 * cos(a * 150. + 1.)) + .05 * pow(lampA, 20.) * cut; c *= smoothstep(668., 650., r) * .7 + .3; c += vec3(.03) * fbm(p * .3) * lampA; blur = 4.5; }
      if (r < 600.) { float brush = .8 + .3 * noise(vec2(r * 1.7, a * 3.)); float shine = pow(lampA, 6.) + .5 * pow(lampB, 9.) + .3 * pow(max(dot(n, vec2(.35, -.94)), 0.), 60.) + .04; c = vec3(.62, .6, .57) * shine * brush * (r > 588. ? .5 : 1.) + .008; blur = 3.; }
      if (r < 548.) { float slope = (r - 412.) / 136.; c = vec3(.011, .0115, .013) * (1. + 1.4 * fbm(p * .5)) + vec3(.05, .052, .055) * pow(lampB, 2.) * slope + vec3(.03) * pow(lampA, 8.); float sign = textureLod(drawn, vec2(p) / vec2(1920, 1080), 0.).a; c = mix(c, vec3(.62, .6, .55) * (.5 + .7 * lampA + .3 * lampB) * (.8 + .3 * noise(p * .7)), sign * .9); c *= mix(.4, 1., smoothstep(548., 540., r)); blur = 1.2; }
      if (r < 426.) { float thread = .5 + .5 * sin(r * 1.15); c = vec3(.006) + vec3(.13, .13, .125) * thread * (pow(lampB, 4.) + .5 * pow(lampA, 14.)); blur = .5; }
      if (r < 372.) {                                                                  // glass: rings of the barrel behind it, the iris, and what the coating gives back
        vec2 q = o / 372.; float d = length(q); c = vec3(.004, .0045, .007);
        for (int i = 0; i < 4; i++) { float k = float(i), R = .9 - .17 * k; vec2 m = o + vec2(5., 7.) * k; float e = length(m) / 372.; c += vec3(.035, .036, .045) * (.7 - .12 * k) * smoothstep(.012, .0, abs(e - R)) * (.3 + pow(max(dot(normalize(m), vec2(.8, .6)), 0.), 3.)); c *= mix(1., .82, smoothstep(R, R - .02, e)); }
        vec2 m = o + vec2(18., 26.); float side = 1e3; for (int i = 0; i < 8; i++) { float w = 6.2832 * (float(i) + .35) / 8.; side = min(side, 108. - dot(m, vec2(cos(w), sin(w)))); } c = mix(c, vec3(.03, .034, .045) * (.7 + .5 * lampB), smoothstep(-34., 0., side) * smoothstep(1., -1., side)); c = mix(c, vec3(.0015, .002, .004), smoothstep(-1., 1., side));
        vec2 way = normalize(vec2(-.62, -.78)); float along = dot(q, way);
        c += vec3(.22, .03, .3) * pow(smoothstep(.62, .0, length(q - way * .36)), 2.) * .55 + vec3(.02, .2, .13) * pow(smoothstep(.4, .0, length(q + way * .42)), 2.) * .7 + vec3(.4, .2, .03) * pow(smoothstep(.22, .0, length(q + way * .66)), 2.) * .5 + vec3(.04, .055, .13) * smoothstep(.66, 1., d) * smoothstep(1.02, .93, d) * (.03 + .9 * lampA * lampA + .3 * lampB) * (.6 + .8 * fbm(p * .006));
        vec2 w = spin(.2) * (q - way * .47) * (1. + 1.5 * dot(q, q)); w.x += .5 * w.y * w.y; float pane = bar(w.x, .24, .02) * bar(w.y, .15, .02) * (1. - .9 * bar(abs(w.x) - .083, .006, .008)) * (1. - .8 * bar(w.y - .03, .004, .008)); c += pane * vec3(.72, .84, 1.) * mix(.16, .8, smoothstep(.16, -.2, w.x + .5 * w.y)) * (.45 + 1. * fbm(p * .011));   // a long window, a curtain on one side
        w = spin(.2) * (q + way * .57) * (1. + .3 * dot(q, q)); pane = bar(w.x, .08, .018) * bar(w.y, .05, .018); c += pane * vec3(.5, .3, .62) * mix(.4, .1, smoothstep(-.05, .06, w.x));
        c += vec3(.012, .013, .016) * smoothstep(.45, .8, fbm(spin(.7) * p * vec2(.004, .02))) * (.4 + along + .5); c += vec3(.35) * dirt(p) * (.12 + .3 * lampA); blur = 0.;
      }` },
  // A microphone from so near that the wires of its basket can be counted.
  microphone: { code: `
      float glow = fbm(p * .0016 + 4.); c = mix(vec3(.004, .011, .012), vec3(.016, .045, .042), glow); blur = 0.;
      for (int i = 0; i < 9; i++) { float n = float(i); vec2 m = vec2(hash(vec2(n, 2.)) * 2100. - 90., hash(vec2(n, 6.)) * 620. - 60.); float R = 34. + 46. * hash(vec2(n, 8.)), d = length((p - m) * vec2(1. + .1 * hash(vec2(n, 3.)), 1.)); c += (n < 6. ? vec3(1., .55, .2) : vec3(.35, .8, .75)) * (.05 + .16 * hash(vec2(n, 4.))) * smoothstep(R, R - 7., d) * (.75 + .35 * smoothstep(R - 16., R - 4., d)); }
      vec2 q = (p - vec2(1130, 700)) / 830.; float d = length(q);
      if (d < 1.) {
        float z = sqrt(1. - d * d); vec3 n0 = vec3(q, z); vec2 s = spin(.62) * vec2(asin(q.x / sqrt(max(1. - q.y * q.y, 1e-4))), asin(q.y)); s += .012 * (vec2(noise(s * 4.), noise(s * 4. + 9.)) - .5); vec2 g = s * 27., cell = floor(g), f = fract(g) - .5; float odd = mod(cell.x + cell.y, 2.) * 2. - 1.;
        float x = f.x / .27, y = f.y / .27, hx = abs(x) < 1. ? sqrt(1. - x * x) * .9 + odd * .85 * cos(f.y * PI) : -9., hy = abs(y) < 1. ? sqrt(1. - y * y) * .9 - odd * .85 * cos(f.x * PI) : -9.; bool up = hx > hy; float h = max(hx, hy);
        vec3 inside = vec3(.006, .005, .004) + vec3(.05, .036, .02) * pow(max(dot(n0, normalize(vec3(-.4, -.7, .5))), 0.), 2.) * smoothstep(.3, .7, fbm(s * 40.)); c = inside; blur = 1.;
        if (h > -5.) {
          vec3 t = up ? normalize(vec3(x, odd * .85 * sin(f.y * PI) * .8, sqrt(max(1. - x * x, .02)))) : normalize(vec3(-odd * .85 * sin(f.x * PI) * .8, y, sqrt(max(1. - y * y, .02)))); t.xy = t.xy * spin(.62); vec3 u = normalize(vec3(n0.z, 0, -n0.x)), v = cross(u, n0); vec3 n = normalize(u * t.x + v * t.y + n0 * t.z * 1.1);
          vec3 l = normalize(vec3(-.52, -.7, .5)), l2 = normalize(vec3(.95, -.1, .15)); float shine = max(dot(n, normalize(l + vec3(0, 0, 1))), 0.), worn = fbm(s * 9. + 3.), spot = noise(s * 70.);
          vec3 brass = mix(vec3(.72, .5, .23), vec3(.4, .24, .12), smoothstep(.45, .75, worn)); c = brass * (.03 + .42 * max(dot(n, l), 0.)) + brass * pow(shine, 14.) * .8 + vec3(1., .93, .8) * pow(shine, 90.) * 2.2 * (.5 + .6 * spot) + vec3(.2, .5, .5) * pow(max(dot(n, l2), 0.), 3.) * .35;
          c *= mix(.35, 1., smoothstep(-1.2, .9, h)); c *= 1. - .5 * smoothstep(.62, .8, spot) * smoothstep(.4, .7, worn);
        }
        c *= .25 + .9 * smoothstep(-.15, .8, dot(n0, normalize(vec3(-.35, -.6, .7)))); float off = length(q - vec2(-.32, -.33)); blur = 26. * pow(max(off - .22, 0.), 1.5) + .4;
        c = mix(c * .6, c, smoothstep(1., .985, d)); c += vec3(.05, .13, .12) * smoothstep(.93, 1., d) * .5;
      }
      float ring = q.y - .43 - .1 * q.x * q.x; if (d < 1.03 && ring > 0.) { float w = ring / .16; vec3 steel = vec3(.5, .48, .44) * (.06 + 1.3 * exp(-pow((w - .28) * 7., 2.)) + .3 * exp(-pow((w - .75) * 5., 2.))) * (.5 + .8 * smoothstep(1., -.6, q.x)); if (w < 1.) c = steel * (.85 + .3 * noise(vec2(p.x * .01, p.y * 1.5))); else c = vec3(.012, .012, .013) + vec3(.05) * exp(-pow((q.x + .45) * 4., 2.)) * (.8 + .4 * noise(p * .8)); blur = 7. + 5. * abs(q.x); c *= smoothstep(1.03, 1.0, d) * .9 + .1; }` },
  // Film on a light table; the clip is in its frames. Marked by hand.
  strips: { draw(g) {
    [[-60, 26, -.035, 1], [-210, 388, -.012, 4], [20, 748, -.05, 9]].forEach(([x, y, turn, first], row) => {
      g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = "#2a120a"; g.fillRect(0, 0, 2400, 338);
      for (let i = 0; i < 6; i++) { g.drawImage(moments[row * 6 + i], ...crop(PLATES[(i + row * 2) % 4]), 26 + i * 408, 52, 392, 234); }
      g.fillStyle = "#e08a3c"; g.font = "600 17px 'Helvetica Neue'"; g.letterSpacing = "2px";
      for (let i = 0; i < 6; i++) { g.fillText(`${first + i}`, 60 + i * 408, 333); g.fillText(`▸ ${first + i}A`, 262 + i * 408, 333); if (i % 2) g.fillText("OC SAFETY FILM  5077", 40 + i * 408, 15); }
      g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 48; i++) for (const y of [21, 296]) { g.beginPath(); g.roundRect(9 + i * 51, y, 29, 21, 6); g.fill(); }
      g.restore();
    });
  }, code: `
      float table = .95 - .3 * smoothstep(300., 1300., length((p - vec2(1050, 420)) * vec2(.8, 1.))); vec3 lamp = vec3(1., .985, .95) * table; vec4 f = textureLod(drawn, at, 0.); vec3 base = pow(f.rgb / max(f.a, .02), vec3(2.2)); float edge = textureLod(drawn, at + vec2(-3., -5.) / vec2(1920, 1080), 3.).a;
      float curl = .5 + .5 * sin(p.x * .0021 + 1.7 + .9 * floor((p.y + 40.) / 362.)), dust = dirt(p), scratch = smoothstep(.55, .0, abs(p.y + .03 * p.x - 362. * floor(p.y / 362.) - 170. - 60. * noise(vec2(p.x * .0008, floor(p.y / 362.) * 7.)))) * smoothstep(.4, .7, noise(vec2(p.x * .01, 3.)));
      c = lamp * mix(1., .72, edge * (1. - f.a)); vec3 through = pow(base, vec3(.92)) * vec3(1.12, 1.03, .9) * lamp * 1.12 + vec3(.012, .006, .003); through += vec3(.05, .055, .06) * pow(curl, 14.) * (.6 + .6 * fbm(p * .01)); through += .3 * scratch; c = mix(c, through, f.a); c *= 1. - .75 * dust * (1. - .5 * f.a);
      vec2 o = spin(-.04) * (p - vec2(1168, 566)); o += 9. * (vec2(noise(p * .008), noise(p * .008 + 40.)) - .5); float a = atan(o.y, o.x), ring = abs(length(o / vec2(1., .62)) - 236. - 9. * a), wax = smoothstep(7.5, 4., ring) * smoothstep(.3, .52, noise(p * .55) * .55 + noise(p * vec2(.05, .3)) * .5); c = mix(c, vec3(.72, .02, .03) * (.6 + .4 * lamp), .92 * wax);   // wax pencil: this one
      blur = .7 + 5. * smoothstep(420., 1000., length(p - vec2(1168, 566)));` },
};
const sharp = canvas(W, H), pictures = {};
function picture(kind) {
  if (kind.startsWith("page")) return pictures[kind] ??= (() => { const it = canvas(W, H); it.getContext("2d").drawImage(page(17, Number(kind.slice(5))), 0, 0); held = ""; return it; })();
  const it = pictures[kind] ??= (() => {
    const drawn = canvas(W, H), ready = canvas(W, H);
    return { drawn, ready, make: stage.shader(sharp, `
        uniform sampler2D drawn; const float PI = 3.14159265; ${TOOLS}
        void main() { vec2 p = at * vec2(1920, 1080); vec3 c = vec3(0); float blur = 0.; ${PICTURES[kind].code} colour = vec4(pow(clamp(c / (1. + .12 * c), 0., 1.), vec3(1. / 2.2)), 1. - clamp(blur, 0., 25.) / 50.); colour.rgb *= colour.a; }`), focus: stage.shader(ready, `
        uniform sampler2D sharp; ${TOOLS}
        vec4 get(vec2 q) { vec4 v = textureLod(sharp, q / vec2(1920, 1080), 0.); return vec4(pow(v.rgb / v.a, vec3(2.2)), (1. - v.a) * 50.); }
        void main() { vec2 p = at * vec2(1920, 1080); float r = get(p).a, turned = 6.28 * hash(p), all = 0.; vec3 c = vec3(0); for (int i = 0; i < 28; i++) { float a = float(i) * 2.39996 + turned; vec4 s = get(p + max(r, .3) * sqrt((float(i) + .5) / 28.) * vec2(cos(a), sin(a))); float w = (1. + 2.5 * dot(s.rgb, s.rgb)) * (s.a > r * .4 ? 1. : .15); c += s.rgb * w; all += w; } colour = vec4(pow(c / all, vec3(1. / 2.2)), 1); }`) };
  })();
  if (!it.done) { const g = it.drawn.getContext("2d"); PICTURES[kind].draw?.(g); it.make({ drawn: it.drawn }); it.focus({ sharp }); it.done = true; }      // once: they depend on nothing but themselves
  return it.ready;
}

// Printed pages. "word" is where the word in the middle begins; what stands around it is what is said around it.
const SANS = "'Helvetica Neue'", pages = [
  { font: `700 212px ${SANS}`, stock: "#f1f1f0", ink: "#26262c", begin: -512, more(g, n) { column(g, n, -960, -540, 390, 30, "#e9e9e8"); small(g, "TOOLS", -506, -330, `600 46px ${SANS}`, "#77777c"); second(g, n, 288, -512); } },
  { font: "700 206px 'Bodoni 72'", stock: "#e3e6e4", ink: "#3c3a3c", wear: .5, more(g, n) { small(g, "VIDEO   |   EDITING", -430, -190, `700 50px ${SANS}`, "#4a86b8"); second(g, n, 284); } },
  { font: "400 196px Impact", stock: "#ebe6e1", ink: "#2c2025", more(g, n) { body(g, n, -410, -400, 36, 3); body(g, n, -410, 190, 36, 6); } },
  { font: `500 200px 'Avenir Next Condensed'`, stock: "#e6e6e5", ink: "#141414", wear: .6, more(g, n) { g.fillStyle = "#141414"; g.fillRect(-420, -178, 1500, 5); g.fillRect(-420, 158, 1500, 5); g.beginPath(); g.roundRect(-420, -340, 190, 76, 38); g.fill(); small(g, "0:49", -372, -286, `600 40px ${SANS}`, "#e8e8e8"); body(g, n, -420, 270, 62, 3); } },
  { font: `300 206px ${SANS}`, stock: "#f1f0ec", ink: "#1a1a18", more(g, n, wide) { g.globalCompositeOperation = "destination-over"; g.fillStyle = "#d3dfc4"; g.beginPath(); g.roundRect(-1300, -170, 1300 + wide / 2 + 120, 340, 170); g.fill(); g.globalCompositeOperation = "source-over"; body(g, n, 420, 430, 17, 3); } },
  { font: "italic 400 220px Baskerville", stock: "#e6e2dc", ink: "#4b4440", wear: 1, more(g, n) { body(g, n, -900, 330, 19, 6); g.fillStyle = "#6a615a"; g.fillRect(-260, 300, 700, 2); } },
  { font: "400 224px Impact", stock: "#eceae2", ink: "#0f0f0f", more(g, n) { dots(g, -960, -540, 1920, 330); second(g, n, 302); } },
  { font: "700 196px 'Bodoni 72'", stock: "#e0e0df", ink: "#1f1d20", wear: .9, more(g, n) { small(g, "Follow", -40, -290, `500 48px ${SANS}`, "#4a86b8"); g.strokeStyle = "#4a86b8"; g.lineWidth = 4; g.beginPath(); g.roundRect(-70, -346, 230, 80, 14); g.stroke(); second(g, n, 276); } },
  { font: "700 200px 'American Typewriter'", stock: "#dedcd6", ink: "#2b2727", wear: .6, more(g, n, wide) { g.globalCompositeOperation = "destination-over"; g.fillStyle = "#b4b2cf"; g.fillRect(-wide / 2 - 22, -130, wide + 44, 262); g.globalCompositeOperation = "source-over"; body(g, n, -400, -300, 34, 2); body(g, n, -400, 260, 34, 4); } },
  { font: "400 208px Didot", stock: "#f0ecee", ink: "#201c22", alone: true, more(g, n) { body(g, n, -300, 330, 31, 2); } },
  { font: `800 200px 'Gill Sans'`, stock: "#f3f2f0", ink: "#1c1b1c", more(g, n) { second(g, n, 284); body(g, n, -700, -420, 30, 3); } },
  { font: "400 190px Charter", stock: "#e7e3da", ink: "#26211d", wear: .4, more(g, n) { dots(g, 480, -200, 700, 900); body(g, n, -620, 230, 34, 6); body(g, n, -620, -340, 34, 3); } },
];
let tone = "#222", main = "";
const small = (g, text, x, y, font, colour) => { g.font = font; g.fillStyle = colour; g.textAlign = "left"; g.fillText(text, x, y); };
const body = (g, n, x, y, size, lines) => { g.font = `${size}px 'Helvetica Neue'`; g.textAlign = "left"; g.fillStyle = tone; for (let i = 0; i < lines; i++) { const from = (n * 3 + i * 9) % 44; g.fillText(say(from, from + 9), x, y + i * size * 1.42); } };
const second = (g, n, down, x = -430 - 60 * (n % 3)) => { g.textAlign = "left"; g.fillStyle = tone; g.font = main; g.fillText(say(n + 3, n + 8), x, down); };
function column(g, n, x, y, wide, size, stock) { g.save(); g.fillStyle = "#0003"; g.fillRect(x, y, wide + 3, 1080); g.fillStyle = stock; g.fillRect(x, y, wide, 1080); g.beginPath(); g.rect(x, y, wide, 1080); g.clip(); for (let i = 0; i < 5; i++) body(g, n + i * 4, x - 120, y + 50 + i * 240, size, 4); g.restore(); }
// A picture so near that only its dots are left.
function dots(g, x, y, wide, high) { g.save(); g.beginPath(); g.rect(x, y, wide, high); g.clip(); g.fillStyle = "#f4f1ea"; g.fillRect(x, y, wide, high); for (let j = 0; j < high / 11; j++) for (let i = 0; i < wide / 11; i++) { const px = x + (i + (j % 2) / 2) * 11, py = y + j * 11, v = .5 + .5 * Math.sin(px * .006 + Math.sin(py * .009) * 2.2) * Math.cos(py * .008 - px * .002); g.fillStyle = v > .62 ? "#201a1c" : "#7a4a46"; g.beginPath(); g.arc(px, py, 1.2 + 6.4 * v, 0, 7); g.fill(); } g.restore(); }

const setting = canvas(W, H), printed = canvas(W, H), type = setting.getContext("2d");
const print = stage.shader(printed, `
    uniform sampler2D setting; uniform vec3 stock; uniform float seed, wear; ${TOOLS}
    vec4 set(vec2 p, float lod) { return textureLod(setting, p / vec2(1920, 1080), lod); }
    void main() {
      vec2 p = at * vec2(1920, 1080), s = p + seed * 311.; float felt = fbm(s / 2.6), cloud = fbm(s / 170.), fibre = fbm(spin(.6) * s / vec2(26., 2.4)), blot = smoothstep(.4, .95, fbm(s / 95.));
      vec3 c = pow(stock, vec3(2.2)) * (1. + .13 * (felt - .5) + .1 * (cloud - .5) + .08 * (fibre - .5) - wear * .06 * blot); vec2 g = vec2(fbm((s + vec2(2., 0.)) / 5.) - fbm(s / 5.), fbm((s + vec2(0., 2.)) / 5.) - fbm(s / 5.)); c *= 1. - .1 * dot(g, vec2(.7, .7));
      c *= 1. - .05 * set(vec2(1920. - p.x + 40., p.y + 26.), 3.).a;                       // the back of the page shows through
      float fold_ = p.x - 1330. - .06 * p.y - seed * 37.; c *= 1. - .1 * wear * exp(-abs(fold_) / 14.) + .06 * wear * exp(-abs(fold_ - 5.) / 3.);
      // Ink creeps along the fibres, and leaves the high ones dry.
      vec2 creep = (1.1 + 2.6 * wear) * (vec2(noise(s / 5.), noise(s / 5. + 70.)) - .5) + .8 * (vec2(noise(s / 1.7), noise(s / 1.7 + 30.)) - .5); vec4 ink = set(p + creep, .6); vec3 tint = pow(ink.rgb / max(ink.a, .02), vec3(2.2));
      float dry = smoothstep(.72 - .2 * wear, .9, noise(s / 1.9) * .6 + felt * .4) * (.8 * wear) * smoothstep(.1, .5, wear), thin = .97 + .03 * cloud; c = mix(c, tint * (1. + .3 * felt) + .004, smoothstep(.25, .75, ink.a) * thin * (1. - dry));
      c *= 1. - .6 * step(.9991 - .0009 * wear, hash(floor(s / 2.2))); c = mix(c, vec3(.05), .5 * wear * dirt(s) * step(.6, hash(floor(s / 150.) + 77.)));
      colour = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1);
    }`);
const reads = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
let held = "";
function page(n, turn) {
  const it = pages[turn % pages.length], key = `${n}/${turn}`, word = words[n].text.replace(",", "");
  if (held !== key) {
    held = key; type.reset(); type.translate(W / 2, H / 2); type.textBaseline = "alphabetic"; type.fillStyle = it.ink; type.font = it.font; type.letterSpacing = "-3px"; const wide = type.measureText(word).width;
    if (it.begin) { type.textAlign = "left"; type.fillText(say(n, n + 5), it.begin, 70); } else { type.textAlign = "center"; type.fillText(word, 0, 70); }
    if (!it.alone && !it.begin) { type.textAlign = "right"; type.fillText(say(n - 4, n - 1), -wide / 2 - 48, 70); type.textAlign = "left"; type.fillText(say(n + 1, n + 5), wide / 2 + 48, 70); }
    type.letterSpacing = "-1px"; tone = it.ink; main = it.font; type.save(); it.more(type, n, wide); type.restore();
    print({ setting, stock: reads(it.stock), seed: turn, wear: it.wear ?? .15 });
  }
  return printed;
}

// Everything under the paper is put together here; what is on paper lies on two sheets of its own.
const scene = canvas(W, H), g = scene.getContext("2d"), paper = canvas(W, H), pg = paper.getContext("2d"), ink = canvas(W, H), ig = ink.getContext("2d");
const cover = (it, x, y, wide, high, from) => {
  g.save(); g.translate(x, y); const place = [-wide / 2, -high / 2, wide, high];
  Object.assign(g, { shadowColor: "rgb(30 25 20 / .2)", shadowBlur: 16, shadowOffsetY: 5 }); g.fillStyle = "#ddd"; g.fillRect(...place); g.shadowColor = "transparent"; g.drawImage(it, ...from, ...place); g.restore();
};
let cuts = 0;
// A strip, cut by hand: no corner is quite square.
function strip(text, x, y, { size = 47, high = 104, pad = 25, weight = 500, white = "#f3f3f4", more } = {}) {
  if (!text) return; const n = ++cuts * 17 + Math.round(x), off = (i) => (chance(n + i) - .5) * 3.4; ig.font = `${weight} ${size}px 'Helvetica Neue'`; ig.letterSpacing = `${-size * .021}px`; const start = x + (more ? more.wide : pad), wide = (more ? more.wide : pad) + ig.measureText(text).width + pad;
  pg.fillStyle = white; pg.beginPath(); pg.moveTo(x + off(1), y - high / 2 + off(2)); pg.lineTo(x + wide * .4, y - high / 2 + off(3) * .5); pg.lineTo(x + wide + off(4), y - high / 2 + off(5)); pg.lineTo(x + wide + off(6), y + high / 2 + off(7)); pg.lineTo(x + wide * .6, y + high / 2 + off(8) * .5); pg.lineTo(x + off(9), y + high / 2 + off(0)); pg.fill();
  ig.fillStyle = "#141416"; ig.textAlign = "left"; ig.textBaseline = "alphabetic"; stage.says(text, () => ig.fillText(text, start, y + size * .345)); more?.draw(x, y);
}

const look = stage.shader(document.getElementById("film"), `
    uniform sampler2D scene, paper, ink; uniform float frame, seed, whip, go, leak, bare; ${TOOLS}
    vec3 light(vec3 c) { return pow(c, vec3(2.2)); }
    vec3 under(vec2 p) { return light(textureLod(scene, p / vec2(1920, 1080), 0.).rgb); }
    // How paper that was once crumpled stands: broad bends, and a few creases with a sharp side.
    float bent(vec2 p) { float n = noise(spin(.22) * p / vec2(150., 620.)), m = noise(spin(-.5) * p / vec2(120., 520.) + 40.); return 24. * noise(p / vec2(130., 520.)) + 8. * fbm(p / 210.) + 7. * abs(n - .5) + 8. * abs(m - .5) + .5 * fbm(p / 3.); }
    void main() {
      vec2 p = at * vec2(1920, 1080); vec3 c = vec3(0);
      if (whip > 0.) {                                                                 // thrown sideways, and light gets in at the edge of the gate
        for (int i = 0; i < 40; i++) { float k = (float(i) + hash(p + frame)) / 40. - .5; c += under(vec2(1920. * abs(fract((p.x / 1920. + go + k * 1.1 * whip) * .5 + .5) * 2. - 1.), p.y + 26. * k * whip)); } c /= 40.;
        float x = (p.x + p.y * .62) / 1920. - leak, streak = .8 + .4 * noise(vec2(p.x * .0012 + 9., p.y * .05)); c = mix(c, c * .36, whip) * mix(1., streak, whip) + whip * .05 * smoothstep(.7, 1., noise(vec2(p.x * .0016, p.y * .07))) * (1. - exp(-pow(x * 4., 2.))) + whip * (vec3(.62, .58, .52) * exp(-pow(x * 6.5, 2.)) + vec3(.7, .4, .1) * .7 * exp(-pow((x - .17) * 11., 2.)));
      } else c = under(p);
      // The white table: hardly there, but not a blank screen.
      if (bare > 0.) { vec3 table = vec3(.985, .984, .98) * (1. - .05 * smoothstep(300., 1400., length(p - vec2(860, 420)))) * (1. + .02 * (fbm(p / 2.4) - .5) + .012 * (fbm(p / 160.) - .5)); c = mix(c, c * table, bare); }
      // Paper on top: its shade first, tight and thin, then the sheet itself.
      vec4 sheet = textureLod(paper, at, .4); float shade = textureLod(paper, at - vec2(1., 5.) / vec2(1920, 1080), 2.6).a, wide = textureLod(paper, at - vec2(3., 12.) / vec2(1920, 1080), 4.6).a; c *= 1. - (.2 * shade + .1 * wide) * (1. - sheet.a) * mix(1., .55, bare);
      if (sheet.a > .004) {
        vec2 s = p + seed * vec2(613., 271.); float h = bent(s), dx = bent(s + vec2(2.5, 0.)) - h, dy = bent(s + vec2(0., 2.5)) - h, lit = 1. - .15 * clamp(dx * .7 + dy, -1.4, 2.4); vec3 stock = light(sheet.rgb / sheet.a) * vec3(1., .998, .994) * min(lit, 1.12) * (1. + .035 * (fbm(s / 2.2) - .5));
        float rim = sheet.a - textureLod(paper, at + vec2(0., 2.4) / vec2(1920, 1080), .8).a; stock *= 1. - .16 * clamp(rim, 0., 1.);                                       // the cut edge
        vec2 creep = .7 * (vec2(noise(s / 1.9), noise(s / 1.9 + 30.)) - .5); vec4 t = textureLod(ink, (p + creep) / vec2(1920, 1080), .35); stock = mix(stock, light(t.rgb / max(t.a, .02)) * (.9 + .2 * lit), t.a * (.99 - .05 * smoothstep(.62, .85, noise(s / 1.5)))); c = mix(c, stock, sheet.a);
      }
      vec4 t = textureLod(ink, at, .4) * (1. - step(.004, sheet.a)); c = mix(c, light(t.rgb / max(t.a, .02)) * (1. + .3 * noise(p / 1.8)), t.a * .995);
      c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); c = c * .982 + .012; float bright = dot(c, vec3(.3, .55, .15)), g = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) g += (hash(floor(p) + vec2(x, y) + mod(frame, 40.) * 131.) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22);
      colour = vec4(c + (.008 + .05 * sqrt(clamp(bright, 0., 1.)) * (1.08 - bright)) * g, 1);
    }`);

// The pile: one picture every two frames; where, how big, and what it is. A number is a crop of the clip.
const heap = ["lens", 1, "page 6", "strips", 2, "microphone", "page 3", 3, "page 8"].map((what, i, all) => ({ at: PILE + i * 2 / stage.fps, what, x: 960 + (chance(i) - .5) * 1250 * (1 - i / all.length), y: 540 + (chance(i + 40) - .5) * 680 * (1 - i / all.length), wide: 900 - i * 46, tall: i % 4 === 2 }));
// Around the claim: pictures near and far, with air between them, that drift outward and leave. The nearer, the larger.
const around = [
  { x: 262, y: 186, wide: 430, what: "microphone", ask: ["Cut the pause", "at 0:12"] }, { x: 640, y: 120, wide: 250, what: "page 4" }, { x: 1090, y: 176, wide: 400, what: 0 }, { x: 1590, y: 116, wide: 300, what: "strips", ask: ["Make the title", "smaller"] },
  { x: 1800, y: 420, wide: 380, what: "page 1", tall: true }, { x: 84, y: 590, wide: 300, what: "lens", tall: true }, { x: 330, y: 890, wide: 330, what: "page 8" }, { x: 760, y: 962, wide: 240, what: "strips", tall: true },
  { x: 1150, y: 930, wide: 400, what: 1 }, { x: 1690, y: 850, wide: 620, what: "lens", ask: ["Which take sounds", "more awake?"] },
].map((item) => ({ ...item, far: .45 + item.wide / 700 }));
function put({ what, tall }, x, y, wide) { const it = typeof what === "string" ? picture(what) : stage.image("plate"), from = typeof what === "string" ? [0, 0, W, H] : crop(PLATES[what]); if (tall) { const w = from[3] * .74; cover(it, x, y, wide * .6, wide * .6 / .74, [typeof what === "string" ? 700 : from[0] + from[2] * .5, from[1], w, from[3]]); } else cover(it, x, y, wide, wide * .5625, from); }

stage.draw(async (t) => {
  moments ??= await Promise.all(Array.from({ length: 18 }, (_, i) => stage.still("plate", .3 + i * .82)));
  t += 1e-6; cuts = 0;
  const n = SHOTS.findLastIndex(({ at }) => at <= t), shot = SHOTS[n], next = SHOTS[n + 1], bare = !shot.crop && !shot.picture, since = t - shot.at;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); pg.clearRect(0, 0, W, H); ig.clearRect(0, 0, W, H);
  if (shot.crop) { const [x, y, wide] = shot.crop, close = 1 + .03 * since, w = wide / close, d = (wide - w) / 2; g.drawImage(stage.image("plate"), x + d, y + d * .5625, w, w * .5625, 0, 0, W, H); }
  if (shot.picture) { const close = 1.02 + .045 * since; g.drawImage(picture(shot.picture), W / 2 * (1 - close) - 14 * since, H / 2 * (1 - close), W * close, H * close); }
  const whip = next?.whip && next.at - t < .1 ? soft(1 - (next.at - t) / .1) : shot.whip ? 1 - soft(since / .2) : 0;

  for (const quote of quotes) if (t >= on(quote.from) && t < on(quote.until)) {
    const [x, y] = quote.chip;
    strip("Kitchen-table demo", x, y, { size: 29, high: 108, weight: 700, more: { wide: 118, draw: (x, y) => {
      ig.save(); ig.beginPath(); ig.arc(x + 64, y, 37, 0, 7); ig.clip(); ig.drawImage(stage.image("plate"), 1070, 330, 300, 300, x + 27, y - 37, 74, 74); ig.restore(); ig.strokeStyle = "#0002"; ig.lineWidth = 1.5; ig.beginPath(); ig.arc(x + 64, y, 37, 0, 7); ig.stroke();
    } } });
    quote.strips.forEach(([from, to, x, y]) => { const last = words.findLastIndex((_, i) => i <= to && on(i) <= t); if (last >= from) strip(say(from, last), x, y); });
  }

  // The thing itself, in print; the page gets smaller, the word keeps its place.
  const naming = t >= NAMING[0] && t < NAMING[1], ending = t >= ENDING;
  if (naming || ending) {
    const [word, , turn] = (naming ? NAMED : LAST).findLast(([word, after]) => on(word) + (after - .01) / stage.fps <= t), from = naming ? NAMING[0] : ENDING, sheet = page(word, turn);
    const p = naming ? clamp((t - from - .37) / (NAMING[1] - from - .37)) : 1 - soft((t - from) / .6), wide = 1920 - (naming ? 1240 : 1040) * p, high = 1080 - 660 * p;
    stage.says(words[word].text, () => p > 0 ? cover(sheet, 960, 540, wide, high, [960 - wide / 2, 540 - high / 2, wide, high]) : g.drawImage(sheet, 0, 0));
  }

  const gone = on(26), left = clamp((t - gone + .06) / .24);
  if (t >= heap[0].at && left < 1) for (const item of heap) if (t >= item.at) { const k = (1 - left ** 2) * (1.03 - .03 * out((t - item.at) / .12)); if (k > .02) put(item, 960 + (item.x - 960) * k, 540 + (item.y - 540) * k, item.wide * k); }
  if (t >= FLOOD[0] && t < FLOOD[1]) {
    const come = out((t - FLOOD[0]) / .7), go = clamp((t - FLOOD[1] + .3) / .3) ** 2, laid = around.map((item) => { const push = 1.5 - .5 * come + (t - FLOOD[0]) * .035 * item.far + go * 1.4 * item.far; return { item, x: 960 + (item.x - 960) * push, y: 540 + (item.y - 540) * push, wide: item.wide * (1 + go * .4) }; });
    for (const { item, x, y, wide } of laid) put(item, x, y, wide);
    for (const { item, x, y, wide } of laid) if (item.ask) {
      const s = 30 * item.far; g.font = `500 ${s}px 'Helvetica Neue'`; const w = Math.max(...item.ask.map((line) => g.measureText(line).width)), bx = x - w * .72, by = y + wide * .1;
      g.save(); Object.assign(g, { shadowColor: "rgb(30 25 20 / .16)", shadowBlur: 14, shadowOffsetY: 4 }); g.fillStyle = "#f0eee7"; g.beginPath(); g.roundRect(bx - s * .7, by - s * 1.35, w + s * 1.4, s * 3.5, s * .55); g.fill(); g.restore(); g.fillStyle = "#26231f"; item.ask.forEach((line, i) => g.fillText(line, bx, by + i * s * 1.28));
    }
  }

  if (t >= gone && !ending) {
    ig.fillStyle = "#151417"; ig.textAlign = "left"; ig.textBaseline = "alphabetic"; ig.font = "126px Charter"; ig.letterSpacing = "-3.4px"; const line = t >= on(27) ? "You can" : "You"; stage.says(line, () => ig.fillText(line, 262, 580)); const at = 262 + ig.measureText("You can").width + 18, now = claims.findLastIndex(([[from]]) => on(from) <= t);
    if (now >= 0 && !(t >= on(38) && now === 1)) claims[now].forEach(([from, to], row) => { const last = words.findLastIndex((_, i) => i <= to && on(i) <= t); if (last >= from) strip(say(from, last), at + 60 * row, 540 + 128 * row + (chance(now) - .5) * 8, { size: 50, high: 134, pad: 40, white: "#fbfbfc" }); });
  }
  const seed = quotes.findIndex((q) => t < on(q.until)) >= 0 && t < on(26) ? (t < on(19) ? 1 : 2) : 3 + claims.findLastIndex(([[from]]) => on(from) <= t);
  look({ scene, paper, ink, frame: Math.floor(t * stage.fps + .01), seed, whip, go: next?.whip ? .9 * whip * whip : -.9 * whip * whip, leak: 1.5 - 1.5 * (next?.whip ? (t - next.at + .1) : .1 + since) / .3, bare: bare ? 1 : 0 });
});

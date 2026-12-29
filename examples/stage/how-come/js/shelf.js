// ---------------------------------------------------------------- the shelf: everything the line can be the edge of

// `picture` is GLSL. It paints two things: `sky`, above the line, and `c`, below it. It has `d` (how deep below the line, in pixels, true distance), `under`
// (the same straight down), `p` (the place in pixels), `u` (0 to 1 across), `s` (seconds since the cut), `clock`, `lee` (1 on the dark side of a hill) and the helpers
// noise, fbm, hash, cell, st (smoothstep), hump, hex. `in_` is where below begins, for a soft or ragged edge. The line itself never moves.
// `over` is drawn on top with a plain canvas `g`: things that stand on the line, at `yAt(x)`. Only the pictures a film uses are compiled.
// The ones that can be held have more: `sign`, a small drawing about 50 across for the answer on the chart; `ink: "dark"` if the words need it;
// `small`, itself sitting on the line at the end. Without `small`, its sign in a round badge sits there.
// What stands in `over` keeps right of x = 1100, the words are left of it. Nothing may flicker: `oc check` fails the film.
const SHELF = {
  // ---- for one beat: known at a glance, the line plainly the edge of it
  ridge: { // a ridge at dusk
    picture: `
      sky = mix(hex(0x141B4D), hex(0xF08A6B), pow(at.y * 1.1, 2.2)); float star = step(.9985, hash(floor(p / 3.))); sky += star * st(.55, .1, at.y);
      for (int i = 0; i < 2; i++) { float fi = float(i), far = 560. + fi * 90. - 170. * fbm(vec2(u * (3. + fi * 2.) + fi * 9., 1.)); sky = mix(sky, mix(hex(0x5A4A86), hex(0x37336C), fi), st(-1.5, 1.5, p.y - far)); }
      float rock = fbm(vec2(p.x * .012 + d * .006, d * .016)), crag = fbm(vec2(p.x * .03 - d * .02, d * .03)); float lit = clamp(.28 + (rock - .5) * 1.6 + .75 * lee, 0., 1.);
      c = mix(hex(0x1B1C46), hex(0x4B4685), lit * (.5 + .5 * crag)); float snow = st(.02, -.10, d / 520. - .34 + (rock - .5) * .9 + (crag - .5) * .35); c = mix(c, mix(hex(0x8E93D6), hex(0xFFE3D2), lit), snow); c = mix(c, hex(0x3A3570), st(380., 640., under) * .8);`,
  },
  knit: { // wool, stitch by stitch
    picture: `
      sky = mix(hex(0xF7B9C4), hex(0xF3A0B1), at.y); vec2 q = vec2(p.x / 46., p.y / 38.); float col = floor(q.x), half_ = fract(q.x) - .5; q.y += abs(half_) * 1.05; float row = floor(q.y); vec2 f = vec2(abs(half_) * 2., fract(q.y));
      float leg = length((f - vec2(.48, .5)) * vec2(1.05, 1.)) ; float yarn = st(.62, .12, leg), twist = .5 + .5 * sin((f.x * 1.2 + f.y) * 26. + row); vec3 wool = hex(0xC8202F); float pat = mod(row, 14.); if (pat > 4.5 && pat < 9.5) { float k = mod(col, 8.); if (abs(k - 3.5) + abs(pat - 7.) < 3.2) wool = hex(0xFFF1DC); } if (pat == 11. ) wool = mod(col, 2.) < 1. ? hex(0xFFF1DC) : wool;
      c = wool * (.22 + .86 * yarn + .10 * twist * yarn) + fbm(p * .25) * .03; c = mix(c, hex(0xFFF1DC) * (.45 + .6 * st(-.6, .6, sin((p.x + p.y) * .17)) * st(46., 18., abs(d - 24.) + 14.)), st(48., 45., d)); in_ = st(-3., 1., d + 5. * noise(p * .11));`,
  },
  dune: { // a dune
    picture: `
      sky = mix(hex(0x0F7F8F), hex(0x9FE0D2), at.y); float wind = fbm(vec2(p.x * .004, d * .006)); float rip = sin(d * .105 + wind * 15. + p.x * .012);
      float edge = st(.0, 1., under / 620.); c = mix(hex(0xF49A3F), hex(0xC4561F), edge * .7); c *= .92 + .16 * rip * (1. - lee); c = mix(c, hex(0x8A3322), lee * .85); c += hex(0xFFD08A) * .35 * st(12., 0., d) * (1. - lee); c *= .94 + .12 * hash(floor(p / 2.));`,
  },
  melon: { // a slice of melon
    picture: `
      sky = hex(0xFFE9C9); float wob = (fbm(vec2(p.x * .01, 2.)) - .5) * 14.; float r = d + wob; c = mix(hex(0x0F5A33), hex(0x2C8B45), st(.45, .55, noise(vec2(p.x * .028, r * .02)))); c = mix(c, hex(0xD9EBB0), st(30., 38., r)); c = mix(c, hex(0xFFF3E4), st(44., 62., r)); vec3 flesh = mix(hex(0xF2453D), hex(0xE12F35), fbm(p * .012)); flesh *= .9 + .22 * fbm(vec2(p.x * .05, r * .012)); c = mix(c, flesh, st(66., 108., r));
      vec2 id; vec2 q = vec2(p.x / 118., p.y / 104.); cell(q, id); vec2 o = id + .5 + .7 * (vec2(hash(id), hash(id + 31.7)) - .5); vec2 e = (q - o) * vec2(118., 104.); float turn_ = (hash(id + 5.) - .5) * .9; e = mat2(cos(turn_), -sin(turn_), sin(turn_), cos(turn_)) * e; e.x *= 1. + e.y * .018; float seed = length(e * vec2(1.75, 1.)); if (dot(texelFetch(far_, ivec2(clamp(o * vec2(118., 104.) - vec2(0., TOP), vec2(0.), vec2(1919., ROWS - 1.))), 0).rg, vec2(65280., 255.)) / 24. - 1200. > 140.) { c = mix(c, hex(0xB01F2A), st(27., 21., seed) * .7); c = mix(c, hex(0x24120F), st(20., 18., seed)); c += .5 * st(5., 2., length(e - vec2(-4., -7.))); }`,
  },
  whale: { // a whale comes up
    picture: `
      sky = mix(hex(0xF4D8C4), hex(0xF1A98F), at.y * 1.2); float sh = st(0., 330., d); c = mix(hex(0x4C6D86), hex(0x14283D), sh); float groove = st(.55, 1., sin(d * .13 + p.x * .004)) * st(170., 330., d); c = mix(c, hex(0x0A1826), groove * .7); c += hex(0xBFD8E0) * .5 * pow(st(60., 0., d) , 2.) * (.5 + fbm(vec2(p.x * .02, d * .05)));
      vec2 id; float bar = cell(p / 34., id); c = mix(c, hex(0xC9D6D2), st(.24, .16, bar) * step(.80, hash(id + 3.)) * st(.35, .6, fbm(p * .006 + 4.)));
      float sea = 740. + 12. * sin(p.x * .012 + clock * 2.) + 7. * sin(p.x * .031 - clock * 3.); float w = st(-2., 2., p.y - sea); vec3 water = mix(hex(0x1D7F8C), hex(0x0B3C55), st(0., 330., p.y - sea)); water += hex(0xFFD9C0) * .45 * st(.62, .8, noise(vec2(p.x * .008, (p.y - sea) * .07 + clock))) ; float foam = st(22., 0., p.y - sea + 14. * fbm(vec2(p.x * .03, clock))) ; water = mix(water, vec3(1.), foam * .85); c = mix(c, water, w); sky = mix(sky, water, w);`,
    over(s, t) { g.strokeStyle = "rgba(255,255,255,.85)"; g.lineCap = "round"; for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, f = (i + .5) / 26, r = f * (190 + s * 300), wild = Math.sin(i * 12.9) * 16 * f; disc(1240 + side * (r * .62 + wild), yAt(1240) - 8 - r * 1.15 + r * r * .0036 + wild, 7 + 13 * f + 4 * Math.sin(i * 7.7), "rgba(255,255,255,.88)"); } g.strokeStyle = "#0a1826"; g.lineWidth = 7; g.beginPath(); g.moveTo(1448, 606); g.quadraticCurveTo(1360, 618, 1290, 690); g.stroke(); disc(1276, 604, 15, "#0a1826"); disc(1281, 598, 5, "#dfe9ec"); },
  },
  leaf: { // a leaf against the light
    picture: `
      sky = mix(hex(0x0D3B2C), hex(0x10543A), fbm(p * .003)); float v = abs(fract((p.x + p.y * .75 + 14. * sin(p.y * .012)) / 170.) - .5) * 170.; float big = st(6., 2.5, abs(v - 0.) * .8); vec2 id; vec2 q = vec2(p.x + p.y * .75, p.y * 1.1) / 27.; float net = cell(q, id); float lamina = fbm(p * .01); c = mix(hex(0x4C9A2A), hex(0xC9E265), .35 + .55 * lamina - under / 1500.); c = mix(c, hex(0x2E7422), st(.42, .62, net) * .75); c = mix(c, hex(0xF0F7B4), big); c = mix(c, hex(0xE7F2A0), st(9., 6., d));`,
  },
  cat: { // the back of a cat
    picture: `
      sky = mix(hex(0x9ED8C3), hex(0x7CC4B4), at.y); vec2 dir = vec2(p.x * .9 - d * .5, d); float fur = fbm(vec2(dir.x * .16, dir.y * .022)) ; float fine = noise(vec2(dir.x * .55, dir.y * .05)); float band = fbm(vec2(p.x * .010 + d * .0035, d * .0015)) + .16 * sin(p.x * .034 + d * .006); float dark = st(.52, .64, band + (fur - .5) * .3) * st(430., 160., under); c = mix(hex(0xF2A04C), hex(0xFFD9A3), st(180., 560., under)); c = mix(c, hex(0xB4521B), dark); c *= .72 + .36 * fur + .20 * fine; c += hex(0xFFE7BE) * .35 * st(26., 0., d); in_ = st(-9., 3., d + 9. * noise(vec2(p.x * .35, 3.)) - 3.);`,
    over(s, t) { for (const x of [1180, 1322]) { const y = yAt(x) + 14; g.fillStyle = "#cf7526"; g.beginPath(); g.moveTo(x - 46, y + 10); g.quadraticCurveTo(x - 12, y - 60, x + (x < 1250 ? -8 : 14), y - 96); g.quadraticCurveTo(x + 40, y - 50, x + 46, y + 14); g.fill(); g.fillStyle = "#f3b0a0"; g.beginPath(); g.moveTo(x - 22, y + 4); g.quadraticCurveTo(x, y - 40, x + (x < 1250 ? -2 : 10), y - 66); g.quadraticCurveTo(x + 22, y - 36, x + 24, y + 6); g.fill(); }
    g.strokeStyle = "#5b2a10"; g.lineCap = "round"; g.lineWidth = 9; for (const x of [1200, 1306]) { g.beginPath(); g.arc(x, 330, 26, .15 * Math.PI, .85 * Math.PI); g.stroke(); } g.fillStyle = "#d9705f"; g.beginPath(); g.moveTo(1238, 384); g.lineTo(1268, 384); g.lineTo(1253, 402); g.fill(); g.lineWidth = 6; g.beginPath(); g.arc(1238, 402, 15, 0, Math.PI * .9); g.moveTo(1283, 402); g.arc(1268, 402, 15, .1 * Math.PI, Math.PI); g.stroke(); g.lineWidth = 4; g.strokeStyle = "rgba(255,248,230,.9)"; for (const [a, b, c, d] of [[1160, 392, 1030, 372], [1160, 408, 1026, 420], [1346, 392, 1470, 366], [1346, 408, 1478, 414]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } },
  },
  wave: { // a wave
    picture: `
      sky = mix(hex(0xFDE8B8), hex(0xF9B988), at.y * 1.3); float flow = fbm(vec2(p.x * .006 - clock * .9, d * .011 + fbm(p * .005) * 2.)); c = mix(hex(0x22A7A6), hex(0x0A3566), st(0., 520., under)); c = mix(c, hex(0x7FE0C8), st(130., 10., d) * st(.38, .62, u) * .7); c = mix(c, hex(0xE9FBF5), st(.54, .62, flow) * st(420., 60., under) * .75); float froth = st(34. + 46. * fbm(vec2(p.x * .02, clock * 2.)), 4., d); vec2 id; float bub = cell(p / 13., id); c = mix(c, mix(vec3(1.), hex(0xBFE8E6), bub), froth); in_ = st(-10., 4., d + 12. * fbm(vec2(p.x * .05, clock * 3.)) - 4.);
      float spray = step(.94, hash(floor(p / 7.) + floor(clock * 20.))) * st(-70., -8., d) * step(.55, u) * (1. - in_); sky = mix(sky, vec3(1.), spray * .8);`,
  },
  coaster: { // a roller coaster
    picture: `
      sky = mix(hex(0x2E63D8), hex(0xA7D3FF), at.y); float cloud = fbm(vec2(p.x * .003 + 3., p.y * .007)); sky = mix(sky, vec3(1.), st(.52, .72, cloud) * .85); c = sky; vec2 g = vec2(mod(p.x, 74.) - 37., mod(p.y - 818., 74.) - 37.); float bar = min(abs(g.x) - 3.5, abs(g.y) - 2.5); float diag = min(abs(g.x - g.y), abs(g.x + g.y)) * .7 - 1.8; c = mix(c, hex(0xFFF6E8), st(1.2, -.4, min(bar, diag)) * step(12., d)); c = mix(c, hex(0xE5352B), st(13., 11., d)); c = mix(c, hex(0xFFF6E8), st(20., 21.5, d) * st(27., 25.5, d)); c = mix(c, hex(0x3E9B4F), st(-2., 2., p.y - 930. + 10. * sin(p.x * .02)));`,
    over(s, t) { for (let i = 0; i < 4; i++) { const x = 700 + s * 900 + i * 92, a = Math.atan2(yAt(x + 20) - yAt(x - 20), 40); g.save(); g.translate(x, yAt(x)); g.rotate(a); g.fillStyle = "#f6c945"; g.beginPath(); g.roundRect(-38, -46, 76, 40, [8, 20, 8, 8]); g.fill(); disc(-22, -4, 8, INK); disc(22, -4, 8, INK); for (const h of [-14, 14]) { disc(h, -60, 13, ["#7a3f1c", "#f3c9a2", "#c98a5a", "#4a2a18"][(i + (h > 0 ? 1 : 0)) % 4]); g.strokeStyle = "#e5352b"; g.lineWidth = 8; g.lineCap = "round"; g.beginPath(); g.moveTo(h - 5, -48); g.lineTo(h - 16, -88); g.moveTo(h + 5, -48); g.lineTo(h + 12, -90); g.stroke(); } g.restore(); } },
  },
  scoop: { // strawberry ice cream
    picture: `
      sky = hex(0xBFE6F2); float churn = fbm(vec2(p.x * .008, d * .016) + fbm(p * .012) * 1.6), ice = fbm(p * .06); c = mix(hex(0xF49BB0), hex(0xFFD3DA), st(.3, .7, churn)); c *= .82 + .30 * ice; c = mix(c, hex(0xD93A56), st(.67, .72, fbm(p * .013 + 9.))); c += .35 * st(40., 0., d) * hex(0xFFF2F0); c *= mix(1., .72, st(200., 700., under));
      vec2 q = p / 64., id; cell(q, id); vec2 e = (q - id - .5 - .7 * (vec2(hash(id), hash(id + 31.7)) - .5)) * 64.; float a = hash(id + 2.) * 6.283; e = mat2(cos(a), -sin(a), sin(a), cos(a)) * e; float sp = length(vec2(max(abs(e.x) - 11., 0.), e.y)) - 4.6; float k = hash(id + 8.); vec3 col = k < .25 ? hex(0x2F6FE0) : k < .5 ? hex(0xF6C945) : k < .75 ? hex(0x35A566) : hex(0xFFFFFF); float where_ = step(.35, hash(id + 4.)) * st(330., 240., under) * step(12., d); c = mix(c, hex(0xB65B72), st(3., -1., sp - 1. - .0) * where_ * .5 * step(0., e.y)); c = mix(c, col * (1. - .25 * st(-1., 4.6, e.y)), st(1., -.6, sp) * where_); in_ = st(-3., 2., d + 7. * noise(vec2(p.x * .05, 1.)) - 2.);`,
  },
  quilt: { // somebody asleep under a quilt
    picture: `
      sky = mix(hex(0x1C2147), hex(0x2C3568), at.y); float moon = st(92., 89., length(p - vec2(420., 250.))); sky = mix(sky, hex(0xFFF0C2), moon); sky += hex(0xFFE9B0) * .10 * st(330., 60., length(p - vec2(420., 250.))); vec2 q = vec2((p.x + 24. * sin(p.y * .010 + p.x * .003)) / 128., (p.y + 30. * sin(p.x * .009) - 20.) / 118.), i = floor(q), f = fract(q); float k = hash(i + 3.), j = hash(i + 11.); vec3 a = k < .2 ? hex(0xE4572E) : k < .4 ? hex(0xF3A712) : k < .6 ? hex(0x2E86AB) : k < .8 ? hex(0xF7E7CE) : hex(0x6A994E); vec3 b = a * .55 + .35 * hex(0xFFF3DC); float motif = j < .33 ? step(.5, fract((f.x + f.y) * 3.)) : j < .66 ? step(length(fract(f * 4.) - .5), .24) : step(.5, fract(f.x * 5.)); c = mix(a, b, motif); vec2 e = min(f, 1. - f) * 118.; float seam = min(e.x, e.y); c *= .55 + .45 * st(0., 26., seam) ; c = mix(c, hex(0xFFF3DC), step(abs(seam - 13.), 1.6) * step(.4, fract((e.x > e.y ? f.x : f.y) * 9.))); c *= .62 + .5 * st(300., 0., d); c *= vec3(.80, .85, 1.05);`,
    over(s, t) { g.fillStyle = "#f3c9a2"; for (const [x, r, k] of [[1236, 30, 0], [1276, 23, 1], [1306, 18, 2]]) { g.beginPath(); g.ellipse(x, yAt(x) - 14 + k * 3, r * .72, r, 0, Math.PI * .92, Math.PI * 2.08); g.fill(); } text("z", 420 + 180, 480, 60, 700, "#fff0c2"); text("z", 650, 430, 84, 700, "#fff0c2"); },
  },
  // ---- to be held: a reason why the line rose or fell
  sun: { // the sun comes out
    picture: `
      float up = 1. - exp(-s * 2.2), day = st(0., .7, s); vec2 sun = vec2(752., mix(760., 510., up)); float r = length(p - sun); sky = mix(mix(hex(0x7E97B8), hex(0x4FB3F0), day), mix(hex(0xB9C2CC), hex(0xFFE7B0), day), at.y); float ray = .5 + .5 * sin(atan(p.y - sun.y, p.x - sun.x) * 18. + clock * .35); sky += hex(0xFFE08A) * (.10 + .10 * st(.45, .55, ray)) * day * st(1100., 120., r); sky = mix(sky, hex(0xFFF3B8), st(121., 118., r)); sky = mix(sky, hex(0xFFC928), st(108., 105., r));
      float cl = fbm(vec2(p.x * .0032 + s * .5 * sign(p.x - 752.), p.y * .008)); float gap = st(60., 420., abs(p.x - sun.x) - 260. * up); sky = mix(sky, vec3(.93, .95, .97), st(.46, .62, cl) * gap * st(520., 300., p.y));
      float blade = fbm(vec2(p.x * .20 + d * .05, d * .03)), field = fbm(vec2(p.x * .004, d * .007)); c = mix(hex(0x2F7D3B), hex(0x8CC63F), st(.25, .75, field * .8 + blade * .35 - under / 1500.)); c *= mix(.55, 1.05, day); c += hex(0xFFF08A) * .42 * day * st(70., 0., d) * st(1.2, 0., abs(p.x - sun.x) / 700.); vec2 id; float fl = cell(p / 40., id); float has = step(.86, hash(id + 6.)) * step(24., d); c = mix(c, vec3(1.), st(.17, .13, fl) * has); c = mix(c, hex(0xF6C945), st(.07, .05, fl) * has); in_ = st(-6., 2., d + 9. * noise(vec2(p.x * .28, 2.)) - 2.);`,
    over(s, t) { van(1610, yAt(1610) + 4, s); },
    sign() { disc(0, 0, 13, "#f6a800"); g.strokeStyle = "#f6a800"; g.lineWidth = 5; g.lineCap = "round"; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 20, Math.sin(a) * 20); g.lineTo(Math.cos(a) * 26, Math.sin(a) * 26); g.stroke(); } },
  },
  ferry: { // the sea the ferry comes in on
    picture: `
      sky = mix(hex(0xFF9E80), hex(0xFFE1B5), at.y * 1.15); float far = st(-1.5, 1.5, p.y - 700. - 0.); float isl = 700. - 70. * fbm(vec2(u * 5., 4.)) * st(.0, .12, u) * st(.45, .2, u); sky = mix(sky, hex(0xD9788A), st(-1.5, 1.5, p.y - isl)); sky = mix(sky, hex(0x3AA0B4), far);
      float fl = sin(d * .085 - p.x * .006 + fbm(vec2(p.x * .006 - clock * .25, d * .012)) * 9.); c = mix(hex(0x1C8CA8), hex(0x0B3D66), st(0., 560., under)); c = mix(c, hex(0x5FC9CF), st(.55, .95, fl) * st(480., 40., under) * .65); c = mix(c, hex(0xFFE1B5), st(.90, .99, fl) * st(300., 10., under) * .7); c = mix(c, hex(0xF2FBF6), st(13., 9., d + 3. * sin(p.x * .06 + clock * 3.)));`,
    over(s, t) { ferry(s, t); },
    sign() { g.fillStyle = "#1c6fa8"; g.beginPath(); g.moveTo(-28, 4); g.lineTo(28, 4); g.lineTo(20, 20); g.lineTo(-20, 20); g.fill(); g.fillStyle = INK; g.fillRect(-16, -10, 30, 12); g.fillStyle = RED; g.fillRect(-4, -24, 11, 13); },
    ink: "dark", late: .25,
  },
  gull: { // the back, the neck and the head of a gull
    picture: `
      sky = mix(hex(0x3F9FE8), hex(0xBDE3FA), at.y); float cl = fbm(vec2(p.x * .0028 + clock * .02, p.y * .008)); sky = mix(sky, vec3(1.), st(.5, .72, cl) * .9); float feather = fbm(vec2(p.x * .05 + d * .02, d * .012)); c = mix(vec3(.98, .97, .95), hex(0xC9D3DE), st(.0, .9, under / 760. + (feather - .5) * .45)); c = mix(c, hex(0xAAB9C9), st(-.15, -.55, -slope) * st(30., 200., d) * .0);
      float wing = p.y - (760. - 190. * st(.02, .24, u) - 60. * st(.24, .5, u) + 330. * st(.36, .60, u)); vec2 q = vec2(p.x + wing * .9, wing) / vec2(92., 54.); q.x += .5 * mod(floor(q.y), 2.); vec2 f = fract(q) - vec2(.5, .0); float scale = length(vec2(f.x * 1.1, f.y - .1)); vec3 grey = mix(hex(0x8C9CB0), hex(0x5E6E84), st(.35, .75, scale)); grey = mix(grey, hex(0xD7DEE6), st(.66, .74, scale) * .6); c = mix(c, grey * (.86 + .3 * feather), st(-3., 3., wing) * st(.60, .54, u)); c *= .93 + .12 * feather; in_ = st(-3., 2., d + 4. * noise(vec2(p.x * .2, 2.)) * step(p.x, 1490.) - 1.); float chest = p.x - (1508. - 150. * pow(clamp((p.y - 786.) / 300., 0., 1.), 1.4)); c *= mix(1., .74, st(-230., 0., chest)); float board = floor((p.y - 780.) / 62.), grain = fbm(vec2(p.x * .006 + board * 7., p.y * .09)); vec3 pier = mix(hex(0x2B8C8A), hex(0x7CC7B8), grain * .8 + .2 * hash(vec2(board, 2.))); pier *= .55 + .45 * st(0., 7., mod(p.y - 780., 62.)); pier *= mix(.55, 1., st(0., 90., chest)); c = mix(c, pier, st(-3., 3., chest) * step(700., p.y));`,
    over(s, t) { bigGull(s, t); },
    sign() { g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(-28, -4); g.quadraticCurveTo(-14, -22, 0, 3); g.quadraticCurveTo(14, -22, 28, -4); g.stroke(); },
    small: (...a) => smallGull(...a),
  },
  mail: { // a bright morning, the newsletter goes out
    picture: `
      float up = 1. - exp(-s * 2.2), day = st(0., .7, s); vec2 sun = vec2(752., mix(560., 500., up)); float r = length(p - sun); sky = mix(mix(hex(0x7E97B8), hex(0x4FB3F0), day), mix(hex(0xB9C2CC), hex(0xFFE7B0), day), at.y); float ray = .5 + .5 * sin(atan(p.y - sun.y, p.x - sun.x) * 18. + clock * .35); sky += hex(0xFFE08A) * (.10 + .10 * st(.45, .55, ray)) * day * st(1100., 120., r);
      float cl = fbm(vec2(p.x * .0032 + s * .5 * sign(p.x - 752.), p.y * .008)); float gap = st(60., 420., abs(p.x - sun.x) - 260. * up); sky = mix(sky, vec3(.93, .95, .97), st(.46, .62, cl) * gap * st(520., 300., p.y));
      float blade = fbm(vec2(p.x * .20 + d * .05, d * .03)), field = fbm(vec2(p.x * .004, d * .007)); c = mix(hex(0x2F7D3B), hex(0x8CC63F), st(.25, .75, field * .8 + blade * .35 - under / 1500.)); c *= mix(.55, 1.05, day); c += hex(0xFFF08A) * .42 * day * st(70., 0., d) * st(1.2, 0., abs(p.x - sun.x) / 700.); vec2 id; float fl = cell(p / 40., id); float has = step(.86, hash(id + 6.)) * step(24., d); c = mix(c, vec3(1.), st(.17, .13, fl) * has); c = mix(c, hex(0xF6C945), st(.07, .05, fl) * has); in_ = st(-6., 2., d + 9. * noise(vec2(p.x * .28, 2.)) - 2.);`,
    over(s, t) { envelope(752, mix(560, 470, 1 - Math.exp(-2.2 * s)), 1.5, -.08 + .03 * Math.sin(t * 3)); mailbox(1610, yAt(1610) + 4, s); },
    sign() { g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(-24, -16, 48, 32); g.beginPath(); g.moveTo(-24, -16); g.lineTo(0, 4); g.lineTo(24, -16); g.stroke(); },
  },
  chat: { // an answer being written, line by line
    picture: `
      sky = mix(hex(0xE9E4FF), hex(0xFFE9D6), at.y * 1.15); vec2 dots = mod(p, 48.) - 24.; sky = mix(sky, hex(0xB9AEE8), st(4., 2.5, length(dots)) * .5);
      c = mix(hex(0x1F8A70), hex(0x0B3D3A), st(0., 620., under)); float row = floor(d / 46.), x_ = p.x + hash(vec2(row, 5.)) * 400., word = floor(x_ / 150.), wide = 60. + 70. * hash(vec2(word, row)); vec2 e = vec2(mod(x_, 150.) - wide * .5 - 6., mod(d, 46.) - 23.); float pill = length(vec2(max(abs(e.x) - wide * .5 + 8., 0.), e.y)) - 8.; float typed = st(0., 40., since * 2600. - p.x - row * 90. + 500.); c = mix(c, mix(hex(0xBDF2DF), hex(0x5FC9A8), hash(vec2(word, row + 9.))), st(1., -1., pill) * step(1., row) * typed); c = mix(c, hex(0xF2FBF6), st(13., 9., d));`,
    over(s, t) { answer(s, t); },
    sign() { g.fillStyle = "#1f8a70"; g.beginPath(); g.roundRect(-26, -20, 52, 34, 13); g.fill(); g.beginPath(); g.moveTo(-14, 10); g.lineTo(-18, 24); g.lineTo(2, 12); g.fill(); for (const x of [-12, 0, 12]) disc(x, -3, 4, "#fff"); },
    ink: "dark", late: .25,
  },
  bots: { // a bot in a data centre
    picture: `
      sky = mix(hex(0x0C1430), hex(0x1B2A55), at.y); vec2 rk = vec2(mod(p.x, 190.), mod(p.y, 46.)); float cab = st(12., 16., rk.x) * st(176., 172., rk.x); sky = mix(sky, hex(0x26365F), cab * st(5., 8., rk.y) * st(42., 39., rk.y)); vec2 led = vec2(mod(rk.x - 30., 18.) - 9., rk.y - 23.); float which = hash(vec2(floor((p.x - 30.) / 18.), floor(p.y / 46.))); float on = step(.55, hash(vec2(which * 100., floor(clock * 6.)))); sky = mix(sky, which > .8 ? hex(0xFF5A4A) : hex(0x5BF0A0), st(4.5, 3., length(led)) * step(30., rk.x) * step(rk.x, 100.) * on * step(.4, which));
      float brush = fbm(vec2(p.x * .006, p.y * .12)); c = mix(hex(0xC9D3DE), hex(0x6B7A92), st(0., 560., under)); c *= .9 + .2 * brush; vec2 q = vec2(p.x / 170., d / 110.); vec2 f = fract(q); vec2 e = min(f, 1. - f) * vec2(170., 110.); float seam = min(e.x, e.y); c *= mix(1., .55, st(3.5, 1.5, seam) * step(30., d)); c += .12 * st(9., 4., seam) * step(3.5, seam) * step(30., d); float riv = length(e - vec2(16.)); c = mix(c, hex(0x3E4A60), st(7., 5., riv) * step(30., d)); c = mix(c, hex(0xEEF3F8), st(14., 9., d));`,
    over(s, t) { bigBot(s, t); },
    sign() { g.fillStyle = INK; g.beginPath(); g.roundRect(-24, -14, 48, 34, 10); g.fill(); g.fillRect(-2, -26, 4, 14); disc(0, -26, 5, RED); for (const x of [-10, 10]) disc(x, 2, 5, "#5bf0ff"); },
    small: (...a) => smallBot(...a),
  },
};

// ---------------------------------------------------------------- what stands in them

// The ice cream van stands at the foot of the line, in all weathers.
function van(x, y, s) {
  g.save(); g.translate(x, y); g.fillStyle = "rgba(10,40,20,.35)"; g.beginPath(); g.ellipse(0, 4, 150, 12, 0, 0, TAU); g.fill(); g.fillStyle = "#fff7e0"; g.beginPath(); g.roundRect(-130, -150, 250, 128, [16, 40, 10, 10]); g.fill(); g.fillStyle = "#f49bb0"; g.fillRect(-130, -66, 250, 26); g.fillStyle = "#27465a"; g.beginPath(); g.roundRect(-96, -128, 112, 54, 6); g.fill(); g.beginPath(); g.moveTo(52, -128); g.lineTo(92, -128); g.quadraticCurveTo(112, -124, 114, -76); g.lineTo(52, -76); g.fill();
  disc(-40, -92, 15, "#c98a5a"); g.fillStyle = "#fff"; g.fillRect(-57, -118, 34, 13); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#fff" : "#e5352b"; g.beginPath(); g.roundRect(-106 + i * 22, -142, 22, 24, [0, 0, 10, 10]); g.fill(); } for (const w of [-74, 70]) { disc(w, -20, 26, "#1b1508"); disc(w, -20, 11, "#d8dfe2"); }
  g.translate(-6, -150); g.fillStyle = "#d99a4e"; g.beginPath(); g.moveTo(-22, -40); g.lineTo(22, -40); g.lineTo(0, 12); g.fill(); disc(0, -52, 27, "#fff3e4"); disc(0, -76, 19, "#fff3e4"); g.restore();
  for (let i = 0; i < 4; i++) { const p = clamp((s - .55 - i * .16) / .7), px = 1775 + i * 45 + (1 - p) * 330; if (px < 1960) { g.save(); g.translate(px * 2, 0); g.scale(-1, 1); person(px, i, 1, p < 1 ? s : 0); g.restore(); } }
}
const COATS = ["#e4572e", "#f3a712", "#2e86ab", "#d64570", "#6a994e", "#7b4fa3", "#fff7e0"];
function person(x, i, size = 1, walk = 0, cone = false) {
  const y = yAt(x) + 3, k = size * (.88 + ((i * 37) % 10) / 42), skin = ["#f3c9a2", "#8a532e", "#c98a5a", "#f0bd95", "#5f3820"][i % 5], swing = Math.sin(walk * 13 + i * 2) * .5; g.save(); g.translate(x, y - Math.abs(swing) * 5); g.scale(k, k); g.lineCap = "round"; g.strokeStyle = "#22304a"; g.lineWidth = 9; g.beginPath(); g.moveTo(-3, -34); g.lineTo(-3 + swing * 22, 0); g.moveTo(3, -34); g.lineTo(3 - swing * 22, 0); g.stroke();
  g.fillStyle = COATS[i % 7]; g.beginPath(); g.roundRect(-14, -76, 28, 46, 12); g.fill(); g.strokeStyle = COATS[i % 7]; g.lineWidth = 8; g.beginPath(); g.moveTo(6, -66); g.lineTo(cone ? 26 : 12 + swing * 12, cone ? -62 : -44); g.stroke(); disc(1, -90, 14, skin); g.fillStyle = ["#3a2413", "#1b1508", "#d9a441", "#7a3f1c"][i % 4]; g.beginPath(); g.arc(1, -93, 15, Math.PI * .95, Math.PI * 2.02); g.fill(); if (i % 3 === 0) { g.fillStyle = COATS[(i + 3) % 7]; g.beginPath(); g.roundRect(-20, -106, 42, 8, 4); g.fill(); } g.restore();
}
function ferry(s, t) {
  const x = mix(1080, 1290, 1 - Math.exp(-2.1 * s)), a = Math.atan2(yAt(x + 90) - yAt(x - 90), 180) * .6 + .02 * Math.sin(t * 2.4); g.save(); g.translate(x, yAt(x) + 24); g.rotate(a); g.scale(.93, .93);
  g.fillStyle = "#fff7e0"; g.beginPath(); g.roundRect(-150, -108, 250, 62, [10, 26, 0, 0]); g.fill(); g.beginPath(); g.roundRect(-104, -150, 158, 46, [8, 22, 0, 0]); g.fill(); g.fillStyle = "#e5352b"; g.beginPath(); g.moveTo(-190, -52); g.lineTo(196, -52); g.quadraticCurveTo(180, 4, 134, 10); g.lineTo(-160, 10); g.closePath(); g.fill(); g.fillStyle = "#fff7e0"; g.fillRect(-184, -40, 370, 6); g.fillStyle = "#17415c"; for (let i = 0; i < 8; i++) { g.beginPath(); g.roundRect(-136 + i * 29, -94, 19, 24, 5); g.fill(); } for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(-88 + i * 34, -140, 24, 22, 4); g.fill(); }
  g.fillStyle = "#1b1508"; g.beginPath(); g.roundRect(-76, -206, 46, 58, 4); g.fill(); g.fillStyle = "#f6c945"; g.fillRect(-76, -190, 46, 16); for (let i = 0; i < 6; i++) { const q = (s * .55 + i / 6) % 1; disc(-54 - q * 150, -216 - q * 84, 12 + q * 30, `rgba(255,250,240,${.75 * (1 - q)})`); }
  for (let i = 0; i < 7; i++) { disc(-128 + i * 33, -118 - (i % 3) * 3, 9, ["#f3c9a2", "#8a532e", "#c98a5a"][i % 3]); } g.restore();
  // Everybody off, and down the line in the direction of the van.
  for (let i = 0; i < 16; i++) { const q = s - .95 - i * .085; if (q > 0) { const px = along(1392, q * 560); if (px < 1940) person(px, i, 1, q); } }
}
function bigGull(s, t) {
  const turn = soft((s - 1.35) / .28), blink = Math.max(hump(s, 1.02, .05), hump(s, 2.6, .05)), x = 1292, y = 372;
  // The beak, with what it came for.
  g.save(); g.translate(1392, 392); g.rotate(.03 * Math.sin(t * 5)); const drop = 0;
  g.save(); g.translate(228, 84); g.rotate(-.42); g.scale(1.22, 1.22); g.fillStyle = "#d99a4e"; g.beginPath(); g.moveTo(-58, 0); g.lineTo(58, 0); g.lineTo(0, 190); g.closePath(); g.fill(); g.save(); g.clip(); g.strokeStyle = "#a9672a"; g.lineWidth = 5; for (let i = -6; i < 8; i++) { g.beginPath(); g.moveTo(-90 + i * 26, 0); g.lineTo(20 + i * 26, 200); g.moveTo(90 - i * 26, 0); g.lineTo(-20 - i * 26, 200); g.stroke(); } g.restore(); disc(0, -42, 68, "#f7a8bb"); disc(-34, -4, 24, "#f7a8bb"); disc(18, 0, 28, "#f7a8bb"); disc(-20, -62, 20, "rgba(255,255,255,.45)"); for (let i = 0; i < 9; i++) { g.save(); g.rotate(i * 2.4); g.fillStyle = ["#2f6fe0", "#f6c945", "#35a566"][i % 3]; g.beginPath(); g.roundRect(20 + (i % 3) * 8, -66 + (i % 4) * 4, 20, 7, 4); g.fill(); g.restore(); } g.restore();
  g.fillStyle = "#e88a12"; g.beginPath(); g.moveTo(-40, 58); g.quadraticCurveTo(110, 96, 262, 76); g.quadraticCurveTo(150, 128, -34, 112); g.fill(); g.fillStyle = "#f9b233"; g.beginPath(); g.moveTo(-52, -44); g.bezierCurveTo(90, -50, 230, -10, 306, 34); g.bezierCurveTo(326, 60, 312, 104, 292, 112); g.bezierCurveTo(286, 84, 250, 74, 200, 74); g.quadraticCurveTo(80, 86, -46, 64); g.closePath(); g.fill(); g.strokeStyle = "rgba(120,55,0,.5)"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(60, -4); g.lineTo(116, 10); g.stroke(); disc(232, 98, 11, "#d8311f"); g.restore();
  // The eye looks ahead, and then at us.
  g.save(); g.translate(x, y); disc(0, 0, 52, "#d8311f"); disc(0, 0, 44, "#fbe27a"); disc(mix(16, -2, turn), mix(0, 3, turn), 22, "#120d05"); disc(mix(24, 6, turn), -8, 7, "#fff"); g.beginPath(); g.arc(0, 0, 54, 0, TAU); g.clip(); g.fillStyle = "#e9ebee"; g.fillRect(-60, -60, 120, 120 * blink); g.fillRect(-60, -64, 120, 34); g.restore(); g.strokeStyle = "#6c7480"; g.lineWidth = 11; g.lineCap = "round"; g.beginPath(); g.moveTo(x - 58, y - 38); g.lineTo(x + 60, y - 22); g.stroke();
}
// The gull once more, small and whole.
function smallGull(x, y, flying, t) {
  g.save(); g.translate(x, y); g.scale(-1, 1); g.lineJoin = g.lineCap = "round"; const flap = Math.sin(t * 26);
  g.strokeStyle = "#f08a1d"; g.lineWidth = 6; if (!flying) for (const s of [-8, 12]) { g.beginPath(); g.moveTo(s, -34); g.lineTo(s, -8); g.lineTo(s + 13, -8); g.stroke(); }
  g.translate(0, flying ? -20 : 0); g.fillStyle = "#fffdf6"; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(-78, -52); g.bezierCurveTo(-40, -92, 6, -84, 26, -96); g.bezierCurveTo(26, -136, 76, -140, 80, -106); g.bezierCurveTo(82, -70, 50, -30, 6, -30); g.bezierCurveTo(-26, -30, -50, -40, -78, -52); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#8c9cb0"; g.beginPath(); if (flying) { g.moveTo(-26, -70); g.lineTo(-58, -70 - 90 * flap); g.lineTo(18, -62); } else { g.moveTo(-84, -50); g.bezierCurveTo(-46, -80, -6, -80, 14, -66); g.bezierCurveTo(0, -46, -36, -44, -84, -50); } g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#f6a01a"; g.beginPath(); g.moveTo(79, -114); g.lineTo(116, -98); g.lineTo(80, -92); g.closePath(); g.fill(); g.stroke(); disc(60, -112, 5.5, INK); g.restore();
}
// An envelope, and the post box at the foot of the line.
function envelope(x, y, k, turn) {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(k, k); g.lineJoin = g.lineCap = "round"; g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(-80, -54, 160, 108, 10); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-76, -48); g.lineTo(0, 12); g.lineTo(76, -48); g.stroke(); disc(0, 12, 13, RED); g.restore();
}
function mailbox(x, y, s) {
  g.save(); g.translate(x, y); g.fillStyle = "rgba(10,40,20,.35)"; g.beginPath(); g.ellipse(0, 4, 90, 12, 0, 0, TAU); g.fill(); g.fillStyle = "#22304a"; g.fillRect(-10, -70, 20, 72); g.fillStyle = "#d8311f"; g.beginPath(); g.roundRect(-70, -170, 140, 104, [56, 56, 8, 8]); g.fill(); g.fillStyle = INK; g.beginPath(); g.roundRect(-40, -134, 80, 12, 6); g.fill(); g.restore();
  for (let i = 0; i < 3; i++) { const q = (s * .9 + i / 3) % 1; envelope(x - 30 - q * 260, y - 180 - Math.sin(q * Math.PI) * 110, .42, -.5 + q); }
  for (let i = 0; i < 4; i++) { const p = clamp((s - .55 - i * .16) / .7), px = 1775 + i * 45 + (1 - p) * 330; if (px < 1960) { g.save(); g.translate(px * 2, 0); g.scale(-1, 1); person(px, i, 1, p < 1 ? s : 0); g.restore(); } }
}
function answer(s, t) {
  const k = spring(s * 1.8, 9, 7), x = 1280, y = yAt(x) - 6;
  g.save(); g.translate(x, y); g.scale(k, k); g.rotate(.015 * Math.sin(t * 2.4)); g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = "round"; g.beginPath(); g.moveTo(-190, -172); g.arcTo(190, -172, 190, -36, 34); g.arcTo(190, -36, 60, -36, 34); g.lineTo(54, -36); g.lineTo(10, 0); g.lineTo(0, -36); g.arcTo(-190, -36, -190, -172, 34); g.arcTo(-190, -172, 190, -172, 34); g.closePath(); g.fill(); g.stroke();
  text("Try this one:", -160, -119, 40, 600); text(FILM.chat, -160, -66, 46, 800, "#2457c5"); g.fillStyle = "#2457c5"; g.fillRect(-160, -55, Math.min(320, g.measureText(FILM.chat).width), 4); g.restore();
  // Everybody off, and down the line to the foot of it.
  for (let i = 0; i < 16; i++) { const q = s - .95 - i * .085; if (q > 0) { const px = along(1392, q * 560); if (px < 1940) person(px, i, 1, q); } }
}
function bigBot(s, t) {
  const turn = soft((s - 1.35) / .28), blink = Math.max(hump(s, 1.02, .05), hump(s, 2.6, .05)), x = 1290, y = 386;
  g.save(); g.lineCap = g.lineJoin = "round";
  const top = yAt(x); g.strokeStyle = "#c9d3de"; g.lineWidth = 10; g.beginPath(); g.moveTo(x, top + 4); g.lineTo(x, top - 70); g.stroke(); disc(x, top - 82, 20, (t * 3 % 1) < .5 ? "#ff5a4a" : "#8a2a22");
  g.fillStyle = "#111a2e"; g.strokeStyle = "#eef3f8"; g.lineWidth = 8; g.beginPath(); g.roundRect(x - 135, y - 70, 270, 140, 56); g.fill(); g.stroke();
  for (const dx of [-58, 58]) { g.fillStyle = "#5bf0ff"; g.shadowColor = "#5bf0ff"; g.shadowBlur = 26; g.beginPath(); g.roundRect(x + dx - 27 + mix(22, 0, turn), y - 30 * (1 - blink), 54, 60 * (1 - blink) + 4, 18); g.fill(); g.shadowBlur = 0; }
  g.fillStyle = "#3e4a60"; g.beginPath(); g.roundRect(x - 80, y + 100, 160, 54, 16); g.fill(); g.strokeStyle = "#c9d3de"; g.lineWidth = 7; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x - 52 + i * 26, y + 112); g.lineTo(x - 52 + i * 26, y + 142); g.stroke(); }
  // What it is busy with: one visit after another.
  for (let i = 0; i < 6; i++) { const q = (s * .7 + i / 6) % 1; g.save(); g.globalAlpha = clamp((1 - q) * 2.5) * clamp(q * 8); g.translate(1500 + q * 250, 420 - q * 260 + Math.sin(i * 2.3) * 50); g.rotate(Math.sin(i * 5) * .2); g.fillStyle = PAPER; g.beginPath(); g.roundRect(-44, -30, 88, 60, 18); g.fill(); text("+1", 0, 16, 46, 800, RED, "center"); g.restore(); }
  g.restore();
}
// A bot once more, small and whole.
function smallBot(x, y, flying, t) {
  g.save(); g.translate(x, y); g.lineJoin = g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 6;
  if (!flying) for (const s of [-20, 20]) { g.beginPath(); g.moveTo(s, -30); g.lineTo(s, -8); g.lineTo(s + 12, -8); g.stroke(); }
  else for (const s of [-20, 20]) disc(s, -12, 9 + 5 * Math.sin(t * 40 + s), "#f08a1d");
  g.fillStyle = "#c9d3de"; g.beginPath(); g.roundRect(-52, -108, 104, 80, 22); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, -108); g.lineTo(0, -134); g.stroke(); disc(0, -140, 10, RED);
  g.fillStyle = INK; g.beginPath(); g.roundRect(-38, -94, 76, 38, 16); g.fill(); for (const e of [-17, 17]) disc(e, -75, 8, "#5bf0ff"); g.restore();
}

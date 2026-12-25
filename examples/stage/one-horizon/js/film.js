// When each world starts. The first and the last are one place, by day and by night.
const CUTS = [
  [0, "dawn"], [2.6, "snow"], [4.5, "eclipse"], [6, "iris"], [6.9, "scan"], [7.6, "ember"], [8.3, "pond"], [9.1, "gills"], [9.9, "record"],
  [10.6, "pencil"], [11.5, "moon"], [12.2, "bubble"], [12.9, "dial"], [13.6, "city"], [14.4, "dawn"],
];
// Words, from and to when. They stand still, in one place, only once we are home.
const HOME = CUTS.at(-1)[0], lines = [["Words can be\nanything", HOME, HOME + 2.2], ["open captions", HOME + 2.2, HOME + 4.4]], FADE = .35, DAY = [HOME + 3.9, HOME + 5];
const APEX = 548, RADIUS = 3100;

// Every world is a picture whose edge was laid on the curve before it came here (see the top of index.html); what moves in it is code.
// A world's code is given `p`, a point in pixels from the middle of the frame, `d`, how deep under the curve it lies, `s`, how far along, and
// `since`, the seconds since the cut; `photo(p)` reads its picture, `bent(s, d)` finds the point there again. It sets `base`, a colour.
const WORLDS = {
  dawn: { picture: "dawn.jpg", soft: [0, 0], grain: 1.1, life: train, code: `
      // By night the same sky lies closer over the hills. The nearer the hills, the faster they go by.
      float up = -d / mix(.22, 1., day); base = d < 0. ? photo(bent(s, -min(up, 590.))) * mix(vec3(1), vec3(.10, .15, .24), smoothstep(170., 1050., up)) : photo(bent(s + since * (1. + .022 * d) - 6., d));
      base = pow(rich(base, 1.45) * mix(.86, 1., day), vec3(mix(1.45, 1.32, day))) * mix(1., mix(1.05, 1.55, day), smoothstep(4., 90., d));
      float star = hash(floor(p / 2.)); base += .6 * hash(floor(p / 2.) + 40.) * vec3(.8, .8, .75) * step(mix(.9997, .99996, day), star) * step(200., -d);` },
  snow: { picture: "snow.jpg", soft: [2, 1], grain: 1, life: fox, code: `base = rich(photo(p), 1.35) * .95;` },
  eclipse: { picture: "eclipse.jpg", soft: [1, 1], grain: 1.5, code: `
      // The planet and its glowing air are a photograph, taken by night; the sun comes up in code, and lights them from behind.
      float e = d - 6., v = pow(photo(p).r, 1.6); vec2 sun = vec2(s + 500. - since * 60., d - 4.); float near = exp(-abs(sun.x) / 420.), l = length(sun), a = atan(sun.y, sun.x);
      base = vec3(.004) + (.45 + 1.1 * v) * (vec3(.1, .13, .75) * exp(-pow((e + 19.) / 18., 2.)) * (.45 + .8 * near) + vec3(.72, .78, 1.) * exp(-pow((e + 1.) / 13., 2.)) * (.55 + near) + vec3(.7, .22, .06) * exp(-pow((e - 17.) / 9., 2.)) * (.3 + near)) + vec3(.05, .06, .2) * exp(-max(-e, 0.) / 60.) * step(e, 0.) * near;
      base += v * smoothstep(20., 60., d) * (vec3(.10, .15, .34) * .5 * exp(-d / 170.) + vec3(1.5, .62, .26) * exp(-l / 210.));
      float spokes = pow(.5 + .5 * cos(a * 8. + .5), 7.) * .8 + .5 * pow(.5 + .5 * cos(a * 13. + 1.7), 9.) + .35 * noise(vec2(a * 9., 2. + since)); base += (1. + .25 * since) * (vec3(1., .5, .26) * (spokes * exp(-pow(l / (46. + 78. * noise(vec2(cos(a), sin(a)) * 2.6 + 5.)), 1.5)) * 1.3 + 1. * exp(-l / 44.)) + vec3(1., .95, .88) * 2.4 * exp(-pow(l / 26., 2.)) + vec3(.5, .1, .03) * exp(-l / 150.) * .55);
      vec2 ghost = p + .7 * vec2(-500. + since * 60., 60.) ; base += vec3(.1, .035, .02) * smoothstep(60., 50., length(ghost)) * .5; base += .8 * step(.99994, hash(floor(p / 2.))) * step(d, -60.);` },
  iris: { picture: "iris.jpg", soft: [3, 0], grain: 1, code: `
      // It has just been dark: the pupil closes, and the room stands on it.
      float wide = 60. * exp(-since * 4.5) + 3. * sin(since * 7.) - 6., u = (-d - wide) * 900. / (900. - wide); base = photo(bent(s, -u)) * mix(.30, 1.12, smoothstep(-34., 4., u));
      for (int i = 0; i < 2; i++) {
        vec2 w = p - (i == 0 ? vec2(330., 150.) : vec2(-560., 260.)); w.x += (i == 0 ? .1 : -.16) * w.y + .0005 * w.y * w.y; w.x /= 1. - .0007 * w.y; vec2 half_ = i == 0 ? vec2(112., 236.) : vec2(62., 210.); w.y -= .0011 * w.x * w.x;
        float pane = smoothstep(32., -30., max(abs(w.x) - half_.x, abs(w.y) - half_.y) + 5. * noise(w * .06)) * smoothstep(-6., 20., abs(w.x)) * smoothstep(-6., 20., abs(every(w.y + half_.y / 3., half_.y / 1.5) )), roof = half_.y * (.17 + .3 * (fbm(vec2(w.x * .02, 3.)) - .5)); vec3 day_ = mix(vec3(1., .96, .88), vec3(.72, .82, .92), smoothstep(half_.y * .3, -half_.y, w.y)); day_ = mix(day_, vec3(.2, .19, .17), smoothstep(roof - 7., roof + 7., w.y) * .85); day_ *= .82 + .3 * fbm(w * .02);
        float much = pane * (i == 0 ? .5 : .08) * (.65 + .5 * fbm(p * .006)); base = mix(base, day_, much);
      }` },
  scan: { soft: [1, 2], grain: 1.2, life: readings, code: `
      base = vec3(.012, .014, .016); float in_ = d + 3. * (noise(vec2(s * .01, 2.)) - .5);
      if (in_ > 0.) {
        float beat = fract(time * 1.35), squeeze = exp(-pow((beat - .22) / .13, 2.)), deep = in_ / 620.; vec2 q = vec2(s * (1. - .12 * deep), in_), m = q; m += 80. * (vec2(fbm(q * .0045 + .1 * since), fbm(q * .0045 + 9.)) - .5) + 12. * (vec2(noise(q * .03), noise(q * .03 + 5.)) - .5);
        float wet = .5 * noise(vec2(q.x * .05, q.y * .24 + time * .7)) + .32 * noise(vec2(q.x * .11, q.y * .4 - time * .5)) + .18 * noise(vec2(q.x * .021 + 3., q.y * .16)); wet = pow(wet, 1.8) * 2.4;
        float flesh = .1 + .46 * fbm(m * vec2(.004, .024)) + .3 * fbm(m * .013), sheet_ = 0.; for (int i = 0; i < 6; i++) { float n = float(i); sheet_ += (.95 - .1 * n) * exp(-pow((m.y - 20. - 31. * n - 44. * fbm(vec2(m.x * .0032, n * 5.)) - 2. * squeeze * n) / (2.5 + 4. * hash(vec2(n, 2.))), 2.)) * smoothstep(.25, .75, noise(vec2(m.x * .0085 + n * 4., n * 3.))); }
        // Two rooms of a heart, thick walls round them, and the door between.
        vec2 a = m - vec2(-250., 418.), b = m - vec2(250., 392.); a = mat2(.94, .34, -.34, .94) * a; b = mat2(.9, -.43, .43, .9) * b; vec2 ae = a / (vec2(345., 132.) * (1. - .2 * squeeze)), be = b / (vec2(205., 112.) * (1. + .13 * squeeze)); float left = length(ae) - 1. + .5 * (fbm(a * .008) - .5), right = length(be) - 1. + .5 * (fbm(b * .01 + 4.) - .5), room = min(left, right), level = abs(normalize(left < right ? ae : be).y);
        float muscle = smoothstep(.55, .3, room), hollow_ = smoothstep(.07, -.12, room + .16 * (wet - .5)), skin = exp(-pow((room - .03) / .07, 2.)) * mix(.12, .8, level * level) * smoothstep(.25, .6, noise(m * .018)); float grey = mix(flesh * .75 + 1.05 * sheet_ * smoothstep(230., 150., in_), .34 + .26 * fbm(m * vec2(.02, .05)), muscle * .8); grey = mix(grey, .035 + .13 * fbm(m * .012 + since) * smoothstep(.0, -.5, room) + .12 * smoothstep(330., 260., in_), hollow_) + .6 * skin + .8 * exp(-pow((left - .62) / .05, 2.)) * step(0., a.y) * level;
        float open_ = mix(-.5, .75, smoothstep(.36, .6, beat) * smoothstep(1.05, .8, beat)); for (int i = 0; i < 2; i++) { float up = i == 0 ? 1. : -1.; vec2 v = m - vec2(44., 398. - up * 78.); float t_ = clamp(v.y * up / 84., 0., 1.); v.x -= -62. * open_ * t_ * t_ - 16. * t_; grey += .8 * exp(-pow(v.x / (9. - 4. * t_), 2.)) * smoothstep(-10., 6., v.y * up) * smoothstep(90., 78., v.y * up); }
        grey *= .36 + 1.05 * wet; grey *= mix(1., .35 + .95 * smoothstep(.2, .7, noise(vec2(s * .009, 3.))), smoothstep(60., 260., in_)); grey *= 1.3 - .8 * deep; grey += .75 * exp(-in_ / 6.) + .25 * exp(-in_ / 26.) * wet; base += vec3(.93, .97, 1.) * clamp(grey, 0., 1.);
      }
      base *= .84 + .22 * sin(p.y * PI / 2.6);` },
  ember: { picture: "ember.jpg", soft: [1, 3], grain: 1.1, life: sparks, code: `
      // The fire eats its way up. It breathes, and the letter is typed on what is left.
      vec3 c = photo(bent(s, d + 26. * (since - .3))); float heat = smoothstep(.42, .85, c.r - c.b), paper_ = smoothstep(.10, .34, c.b) * smoothstep(20., -30., d);
      base = mix(c, c * vec3(.2, .19, .23), .9 * texture(page, uv).a * paper_ * smoothstep(.16, .42, fbm(p * .2) + .06)); base += heat * vec3(1., .42, .08) * (1.5 * noise(vec2(s * .02, since * 9.)) - .35) + vec3(.9, .30, .05) * .13 * exp(-abs(d) / 60.) * (.6 + .8 * noise(vec2(s * .008, since * 6.)));` },
  pond: { picture: "pond.jpg", soft: [3, 2], grain: .9, code: `
      // Lit from the side, as for jewels. The rim of the drop, and dry glass above it.
      float e = d + 9. * (fbm(vec2(s * .004, 2.)) - .5) + 2. * noise(vec2(s * .05, 1.)); base = vec3(.010, .017, .020) + vec3(.1, .2, .2) * exp(-abs(e) / 70.) * .4;
      base += vec3(.62, .74, .66) * (.35 + .8 * noise(vec2(s * .006, 3.))) * (.55 * smoothstep(5., 1., abs(e - 9. - 3. * noise(vec2(s * .02, 5.)))) + .34 * smoothstep(6., 1., abs(e - 31.)) + .16 * smoothstep(9., 0., abs(e - 47.)) + .25 * smoothstep(8., 1., abs(e + 17.)));
      // One plate holds five colonies and a swimmer, on black, so each can be added anywhere: from where on the plate, how large there, to where, how large here, how far out of focus.
      if (d > -20.) {
        base += one(vec2(1171, 413), 288., vec2(430, 392), 285., 0., .16, p) + one(vec2(203, 353), 160., vec2(-742, 396), 176., 2.6, -.2, p) * .8 + one(vec2(604, 186), 143., vec2(846, 250), 118., 3.2, .3, p) * .8 + one(vec2(441, 605), 172., vec2(-250, 560), 205., 3.6, .2, p) * .7 + one(vec2(837, 713), 104., vec2(86, 96), 58., 1.2, -.4, p) + one(vec2(604, 186), 143., vec2(-540, 170), 84., 2.4, -.3, p) * .7;
        // It rolls as it swims, bends, and its hair shimmers.
        vec2 me = p - vec2(-330. + 330. * since, 170. - 40. * since + 14. * sin(since * 5.)); float a = -.2 + .12 * sin(since * 4.); me = mat2(cos(a), sin(a), -sin(a), cos(a)) * me; me.y += .0009 * me.x * me.x * sin(since * 3.); vec2 q = vec2(me.x, me.y / (.88 + .12 * cos(since * 5.))) * 1.75;
        if (abs(q.x) < 230. && abs(q.y) < 90.) base += plate(vec2(243, 963) + q, 0.) * (.9 + .5 * noise(vec2(atan(q.y, q.x) * 14. - since * 40., 2.)) * smoothstep(.7, 1., length(q / vec2(190., 66.))));
      }
      for (int i = 0; i < 3; i++) { float n = float(i), size = 34. + 60. * n; vec2 g_ = p / size + n * 9. + since * vec2(.12, .05) * (n + .5), c = floor(g_), o = (fract(g_) - .25 - .5 * hash2(c)) * size; float r = .7 + (4. + 9. * n) * pow(hash(c + 2.), 5.), soft_ = 1. + 5. * hash(c + 8.) * step(.6, hash(c + 9.)); if (hash(c + 6.) > .5 && d > 0.) base += mix(vec3(.75, .6, .35), vec3(.8, .95, .9), hash(c + 3.)) * .5 * smoothstep(r + soft_, r - soft_, length(o * vec2(1., 1. + hash(c + 12.))) + 3. * (noise(o * .5 + c) - .5)) / soft_; }` },
  gills: { picture: "gills.jpg", soft: [0, 2, 3], grain: 1, life: ant, code: `base = photo(p);` },
  record: { picture: "record.jpg", soft: [0, 1], grain: 1.1, code: `
      // It turns under a light that stays: what runs is only the wear in the grooves, dust, and a disc that is not quite flat. The needle rides on all of it.
      float turn = s + 210. * since, arm = smoothstep(290., 330., p.x) * smoothstep(245., 205., p.y); base = photo(bent(s, d + 2.2 * sin(turn * .003) * step(0., d)) - vec2(0, arm * (1.6 * sin(since * 21.) + 2. * sin(since * 5.))));
      if (d > 4.) { float shine = dot(base, vec3(.33)) * (1. - arm); base *= 1. + (1. - arm) * (.75 * noise(vec2(turn * .007, d * .42)) + .4 * noise(vec2(turn * .02, d * .9)) - .56);
        vec2 g_ = vec2(turn, d) / 46., c = floor(g_), o = (fract(g_) - .2 - .6 * hash2(c)) * 46.; float bit = hash(c + 5.), an = 6.3 * hash(c + 8.); o = mat2(cos(an), sin(an), -sin(an), cos(an)) * o; o.y += .02 * o.x * o.x; base += vec3(.9, .85, .8) * (bit > .93 ? smoothstep(1.7, .5, abs(o.y)) * smoothstep(16., 9., abs(o.x)) : bit > .7 ? smoothstep(2.4, .7, length(o)) : 0.) * shine * .9; }` },
  pencil: { picture: "paper.jpg", soft: [1, 1], grain: .9, life: pencil, code: `
      base = photo(p) * vec3(1.03, 1.05, 1.12);
      // Lead stays only on the tops of the paper, more of it where the hand presses.
      float tooth = .5 + 5. * dot(photo(p) - textureLod(picture, p / SIZE + .5, 4.).rgb, vec3(.33)) + .5 * (noise(p * .42) - .5);
      float tip = -300. + 560. * since, press = .25 + .75 * noise(vec2(s * .0095, 1.)) , grip = smoothstep(.62 - .34 * press, .94 - .3 * press, tooth), wide = 5.2 + 5. * press + 2.4 * (noise(vec2(s * .09, 3.)) - .5);
      float mark = smoothstep(wide, wide - 5., abs(d + 1.6 * sin(s * .013)) + 3. * noise(p * .3)) * step(s, tip); base = mix(base, vec3(.2, .2, .215), clamp(mark * (.16 + .85 * grip) * (.55 + .5 * press), 0., .92));
      float ghost = smoothstep(5., 1., abs(d - 118. + 7. * noise(vec2(s * .004, 7.)))) + .7 * smoothstep(4., 1., abs(d - 131. + 11. * noise(vec2(s * .006, 9.)))); base = mix(base, vec3(.34, .34, .36), .4 * min(ghost, 1.) * grip); base = mix(base, vec3(.3, .3, .32), .5 * smoothstep(4., 1., min(abs(s + 330. + d * .02), abs(s - 210.))) * grip * step(abs(d), 46.));
      base = mix(base, vec3(.42, .42, .44), .2 * smoothstep(80., 0., abs(d - 36.)) * step(s, tip - 30.) * fbm(p * vec2(.006, .03))); vec2 c = floor(p / 46.); base = mix(base, vec3(.17), .85 * step(.55, hash(c + 3.)) * smoothstep(.6 + 2.4 * pow(hash(c + 9.), 3.), 0., length((fract(p / 46.) - .15 - .7 * hash2(c)) * 46.) - .5) * smoothstep(90., 10., abs(d - 16.)) * step(s, tip));` },
  moon: { picture: "moon.jpg", soft: [0, 0], grain: 1.2, life: craft, code: `base = photo(bent(s + since * 9., d)).rrr * vec3(1.02, 1., .97);` },
  bubble: { picture: "bubble.jpg", soft: [0, 0, 2], grain: .9, code: `
      // Its skin runs, thickest below.
      vec2 q = vec2(s, d) * vec2(.0042, .0075) + vec2(since * .5, -since * .2); base = photo(p + (vec2(noise(q), noise(q + 31.)) - .5) * vec2(74., 46.) * smoothstep(20., 200., d)); base = rich(base, 1.4) * .96;` },
  dial: { picture: "dial.jpg", soft: [2, 1], grain: 1.2, life: stations, code: `base = photo(p) * (.97 + .05 * noise(vec2(time * 24., 1.)));` },
  city: { picture: "city.jpg", soft: [0, 0], grain: 1.3, code: `
      base = photo(bent(s + since * 26. - 9., d)) * 1.08;
      // A storm far down, three times.
      vec2 o = p - vec2(102. - since * 26., 436.); float bolt = 0.; for (int i = 0; i < 3; i++) { float when = since - .1 - .27 * float(i); if (when > 0.) bolt += exp(-when * 6.) * (.65 + .35 * sin(when * 60.)); } base += vec3(.55, .62, 1.) * bolt * (.06 + .9 * smoothstep(.35, .75, fbm(o * .016 + 3.))) * exp(-dot(o, o) / 12000.);` },
};
const load = (name) => { const p = new Image(); p.src = `assets/pictures/${name}`; return p; }, pictures = Object.fromEntries([...Object.values(WORLDS).flatMap((w) => w.picture ?? []), "pencil.webp"].map((n) => [n, load(n)])), ready = Promise.all(Object.values(pictures).map((p) => p.decode()));

// What moves of its own accord is drawn over the picture before the lens and the film, so it is as soft and as grainy.
const WIDE = 2112, TALL = 1188, OVER = 1.1;
const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });
const clamp = (x) => Math.min(1, Math.max(0, x)), chance = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const alive = canvas(1920 * OVER, 1080 * OVER), L = alive.getContext("2d");
// At s along the curve and so far above it, turned to it.
function put(s, up, draw) { L.save(); L.translate(0, APEX - 540 + RADIUS); L.rotate(s / RADIUS); L.translate(0, -RADIUS - up); draw(); L.restore(); }
function shape(fill, ...points) { L.fillStyle = fill; L.beginPath(); points.forEach((p, i) => p.length === 2 ? L[i ? "lineTo" : "moveTo"](...p) : p.length === 4 ? L.quadraticCurveTo(...p) : L.bezierCurveTo(...p)); L.closePath(); L.fill(); }
function stroke(colour, width, ...points) { Object.assign(L, { strokeStyle: colour, lineWidth: width, lineCap: "round", lineJoin: "round" }); L.beginPath(); points.forEach((p, i) => p.length === 2 ? L[i ? "lineTo" : "moveTo"](...p) : L.quadraticCurveTo(...p)); L.stroke(); }
function blend(x, y, x2, y2, ...colours) { const g = L.createLinearGradient(x, y, x2, y2); colours.forEach((c, i) => g.addColorStop(i / (colours.length - 1), c)); return g; }
function halo(x, y, r, colour) { const g = L.createRadialGradient(x, y, 0, x, y, r); for (let i = 0; i <= 24; i++) { const f = i / 24; g.addColorStop(f, `rgb(${colour} / ${.95 * Math.exp(-((f / .13) ** 2)) + .035 * (1 - f) ** 5})`); } L.fillStyle = g; L.fillRect(x - r, y - r, 2 * r, 2 * r); }

function train(since, t) {
  const nose = t < HOME ? -1010 + 205 * t : 860 + 240 * (t - HOME);
  for (let i = 0; i < 8; i++) put(nose - 40 - i * 77, 0, () => {
    L.scale(1.35, 1.35);
    shape("#0b090b", [-27, 0], [-27, -12], ...(i ? [[27, -12], [27, 0]] : [[12, -12.5], [25, -11, 30, 0]]));
    for (let w = 0; w < 6; w++) if (chance(i * 9 + w) > .2 && (i || w < 4)) { L.fillStyle = chance(i * 5 + w * 3) > .3 ? "#ffd694" : "#e39a4c"; L.fillRect(-23.5 + w * 8, -9, 5.4, 4); }
    if (!i) { halo(29, -4, 60, "255 226 170"); L.fillStyle = "#fff3d8"; L.fillRect(26, -5.5, 4, 3.5); }
  });
}

// Where a foot is, seen from the body: it stays where it stands while the body passes over it, then it is thrown forward.
function gait(gone, stride, late) { const x = ((gone / stride + late) % 1 + 1) % 1, u = (x - .6) / .4; return x < .6 ? [stride * (.3 - x), 0] : [stride * (.6 * u * u * (3 - 2 * u) - .3), Math.sin(u * Math.PI)]; }

function fox(since) {
  const gone = 118 * since, bob = 1.4 * Math.abs(Math.sin(gone / 25 * Math.PI)), low = -22;
  const legs = (colour) => [[-19, .5, -1, .8], [15, 0, 1, .8], [-16, 0, -1, 1], [18, .5, 1, 1]].forEach(([x, late, way, near]) => { const [dx, up] = gait(gone, 50, late), foot = [x + dx * .8, -up * 6]; const knee = [x + dx * .3 + way * (way < 0 ? -1.5 : .5), low + 9]; shape(colour, [x - 4.5, low - 3], [x + 4.5, low - 3], [knee[0] + 1.6, knee[1]], [knee[0] - 1.6, knee[1]]); stroke(colour, 2.5 * near, knee, [x + dx * .5 - (way < 0 ? 5 : 0), -7 - up * 5, ...foot]); stroke(colour, 2, foot, [foot[0] + 2.6, foot[1]]); });
  const body = (fill, dy = 0) => shape(fill, [-22, -30 + dy], [-34, -33 + dy, -44, -27 + dy, -58, -19 + dy], [-68, -13, -74, -11], [-66, -8, -52, -9], [-38, -12, -25, -22], [-10, -19, 4, -20], [14, -17, 21, -21], [27, -26, 31, -29], [37, -28, 47, -29], [48, -30.5, 45, -32 + dy], [40, -36 + dy, 36, -37 + dy], [35.5, -44 + dy], [31.5, -38.5 + dy], [28, -44.5 + dy], [27, -36 + dy], [21, -33 + dy, 12, -32.5 + dy], [-6, -31 + dy, -22, -30 + dy]);
  const post = (i) => (wood) => { const lean = (chance(i) - .5) * 9; shape(wood, [-4, 6], [-4 + lean, -66 - 12 * chance(i + 4)], [4 + lean, -67 - 12 * chance(i + 4)], [5, 6]); };
  const BLUE = "rgb(66 88 138 / .6)", cast = (draw) => { L.save(); L.transform(1, 0, -2.3, -.42, 0, 0); draw(BLUE); L.restore(); };
  const posts = [-905, -742, -590, -432, -291, -128, 470, 640, 788, 961], at = 40 + gone;
  posts.forEach((s, i) => put(s, 0, () => cast(post(i)))); put(at, 0, () => { L.scale(1.15, 1.15); cast((blue) => { body(blue); legs(blue); }); });
  for (const y of [54, 30]) for (let i = 0; i < posts.length - 1; i++) if (i !== 5) { L.save(); L.translate(0, APEX - 540 + RADIUS); const on = (s, up) => [Math.sin(s / RADIUS) * (RADIUS + up), -Math.cos(s / RADIUS) * (RADIUS + up)]; stroke("rgb(60 52 60 / .7)", 1.4, on(posts[i], y), [...on((posts[i] + posts[i + 1]) / 2, y - 13 * chance(i + y)), ...on(posts[i + 1], y)]); L.restore(); }
  posts.forEach((s, i) => put(s, 0, () => { post(i)(blend(-5, 0, 6, 0, "#c08a68", "#4a3836", "#261f23")); const lean = (chance(i) - .5) * 9, top = -67 - 12 * chance(i + 4); shape("#eef0f6", [-6 + lean, top + 2], [-5 + lean, top - 7, 5 + lean, top - 7, 6 + lean, top + 2]); }));
  // Against the light: nearly black, a bright edge along the back, and fur that breaks it.
  put(at, bob, () => {
    L.scale(1.15, 1.15); legs("#1c110e"); body("#ffcb96", -1.3); body(blend(0, -44, 0, -10, "#5a2c17", "#2c1711", "#190f0d")); shape("rgb(214 196 184 / .55)", [-74, -11], [-70, -14, -64, -15], [-62, -11, -64, -8.5], [-70, -9, -74, -11]);
    const back = [[-72, -12], [-58, -19.5], [-42, -28], [-22, -30.5], [-5, -31.5], [12, -33], [26, -36]], belly = [[-70, -9], [-52, -9], [-38, -12.5], [-25, -21.5]];
    for (const [line, n, colours, side] of [[back, 210, ["rgb(255 203 150 / .8)", "#4a2414"], -1], [belly, 70, ["#190f0d", "#2c1711"], 1]]) for (let i = 0; i < n; i++) { const x = chance(i + 300 * side) * (line.length - 1), k = Math.floor(x), f = x - k, [a, b] = [line[k], line[k + 1]], px = a[0] + (b[0] - a[0]) * f, py = a[1] + (b[1] - a[1]) * f, long = (k < 2 ? .22 : .13) * (.5 + chance(i + 500)), wild = 1.3 * chance(i + 700); stroke(colours[i % 2], .5, [px, py], [px - (b[0] - a[0]) * long, py - (b[1] - a[1]) * long + side * wild]); }
  });
  for (let i = 0; i < 9; i++) put(-1000 + ((chance(i) * 2000 + since * (260 + 120 * chance(i + 3))) % 2000), 3 + 10 * chance(i + 7), () => { L.scale(1, .05); L.globalAlpha = .45; halo(0, 0, 130 + 90 * chance(i + 5), "255 240 236"); L.globalAlpha = 1; });
}

// A photograph of a pencil, cut out, its point at the left. Whoever holds it is out of the picture.
const shade = canvas(1336, 250); ready.then(() => { const g = shade.getContext("2d"); g.drawImage(pictures["pencil.webp"], 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "rgb(52 44 48)"; g.fillRect(0, 0, 1336, 250); });
function pencil(since) {
  const tip = -300 + 560 * since, wood = pictures["pencil.webp"], draw = (what) => L.drawImage(what, -4, -98, 1122, 210);
  put(tip, 0, () => {
    L.save(); L.rotate(-.36); L.filter = "blur(15px)"; L.globalAlpha = .5; draw(shade); L.restore();
    L.save(); L.rotate(-.92 + .02 * Math.sin(since * 9)); draw(wood);
    // Printed in gilt once, and rubbed by a hand ever since.
    Object.assign(L, { fillStyle: "rgb(206 184 126 / .72)", font: "500 38px Futura", letterSpacing: "7px", textBaseline: "middle", textAlign: "left", globalCompositeOperation: "lighten" }); L.fillText("LONG WAY ROUND  2B", 470, -8); L.restore();
  });
}

function stations(since) {
  const names = [[540, -1010], [600, -742], [700, -446], [850, -118], [1000, 178], [1200, 520], [1400, 806], [1600, 1040]];
  for (let i = 0; i < names.length - 1; i++) for (let k = 0; k < 10; k++) put(names[i][1] + (names[i + 1][1] - names[i][1]) * k / 10, 0, () => { L.fillStyle = "#1d0d05"; L.fillRect(k ? -1.5 : -3.5, 32, k ? 3 : 6, k ? (k === 5 ? 27 : 16) : 42); });
  for (const [n, s] of names) put(s, 0, () => { Object.assign(L, { fillStyle: "#1d0d05", font: "500 96px Futura", textAlign: "center", letterSpacing: "-3px" }); L.fillText(n, 0, 172); });
  Object.assign(L, { letterSpacing: "3px" }); for (const [name, s] of [["Harbour", -590], ["North", -270], ["Ida", 40], ["Lower town", 360], ["Night mail", 690]]) put(s, 0, () => { Object.assign(L, { fillStyle: "rgb(130 28 14)", font: "500 34px Futura", textAlign: "center" }); L.fillText(name, 0, 262); }); L.letterSpacing = "0px";
  const at = 40 - 330 * Math.exp(-since * 5.5) * Math.cos(since * 7); put(at, 0, () => { L.save(); L.filter = "blur(9px)"; L.fillStyle = "rgb(40 10 0 / .5)"; L.fillRect(9, -44, 12, 760); L.restore(); L.fillStyle = blend(-5, 0, 5, 0, "#6e1208", "#f2522a", "#ff9a62", "#c22d14"); L.fillRect(-4.5, -52, 9, 760); });
}

function sparks(since) {
  for (let i = 0; i < 22; i++) { const age = (since * (.9 + chance(i)) + chance(i + 30)) % 1, s = -950 + 1900 * chance(i + 60) + 46 * Math.sin(age * 5 + i) + age * 60, up = 8 + age * (130 + 260 * chance(i + 90)), left = 1 - age; put(s, up, () => { L.globalAlpha = left; halo(0, 0, 13, "255 120 30"); stroke("#ffd9a0", 2.6 * left + .8, [0, 0], [(chance(i + 7) - .5) * 9, 9 + 6 * chance(i)]); L.globalAlpha = 1; }); }
}

function readings(since) {
  Object.assign(L, { fillStyle: "rgb(214 224 230 / .85)", font: "500 25px 'Helvetica Neue'", textAlign: "left" });
  stage.says("Depth 14 cm Rate 81", () => { L.fillText("Depth  14 cm", -880, -432); L.fillText("Rate  81", -880, -396); L.fillStyle = "rgb(240 190 90 / .9)"; L.fillText("Gain  52", -880, -360); });
  for (let i = 0; i < 22; i++) { L.fillStyle = "rgb(214 224 230 / .75)"; L.fillRect(884 - (i % 5 ? 0 : 12), -420 + i * 42, i % 5 ? 9 : 21, 2.4); }
  // Somebody is measuring a wall.
  const k = Math.min(1, since * 2.4), x = 238 + 14 * k, y = 214 + 92 * k, cross = (x, y) => { stroke("#f1d35c", 2.6, [x - 11, y], [x + 11, y]); stroke("#f1d35c", 2.6, [x, y - 11], [x, y + 11]); }; cross(238, 214); cross(x, y); L.setLineDash([3, 9]); stroke("#f1d35c", 2.4, [238, 214], [x, y]); L.setLineDash([]);
}

function ant(since) {
  const gone = 128 * since, s = -330 + gone;
  put(s, 0, () => {
    const breath = 1.2 * Math.sin(since * 9);
    const leg = (root, reach, late, near) => {
      const [dx, lift] = gait(gone, 104, late), x = reach + dx, y = -24 * lift, hip = [root, -46 + breath], knee = [root + (x - root) * .5 + Math.sign(reach - root) * 8, -98 - 10 * lift], ankle = [x - Math.sign(reach - root) * 15, y - 15], colour = near ? "#170b07" : "#3d291c";
      stroke(colour, near ? 7 : 5.5, hip, [(hip[0] + knee[0]) / 2 - 3, (hip[1] + knee[1]) / 2 - 5, ...knee]); stroke(colour, near ? 4.6 : 3.8, knee, ankle); stroke(colour, 2.8, ankle, [x, y]); stroke(colour, 2.4, [x, y], [x + 7, y - 1]); L.fillStyle = colour; L.beginPath(); L.arc(...knee, near ? 3.7 : 3, 0, 7); L.fill();
      if (near) { stroke("rgb(236 176 112 / .5)", 1.1, [hip[0] + (knee[0] - hip[0]) * .35 - 3, hip[1] + (knee[1] - hip[1]) * .35 - 2], [knee[0] - 4, knee[1] - 1]); for (let i = 0; i < 7; i++) { const f = i / 7, px = knee[0] + (ankle[0] - knee[0]) * f, py = knee[1] + (ankle[1] - knee[1]) * f; stroke("rgb(40 20 12 / .8)", 1, [px, py], [px + 7, py + 5]); } }
    };
    const reach = [[4, -74, 0], [20, 16, .5], [36, 104, 0]]; L.save(); L.scale(1, -.16); L.globalAlpha = .5; halo(-20, 0, 170, "40 16 10"); L.restore();
    L.filter = "blur(1.8px)"; for (const [root, far, late] of reach) leg(root, far + 12, late + .5, false); L.filter = "none";
    L.save(); L.translate(0, breath);
    // Light comes from behind: dark in the middle, amber where the shell is thin, one hard glint.
    const lit_ = (x, y, w, h, a, tail = 0) => {
      L.save(); L.translate(x, y); L.rotate(a); L.scale(w, h); const c = L.createRadialGradient(.08, .42, .3, .02, .1, 1.12); [[0, "#0a0403"], [.5, "#180b06"], [.76, "#38190c"], [.89, "#7d3f1a"], [.96, "#c98242"], [1, "#f6c48c"]].forEach(([k, v]) => c.addColorStop(k, v)); L.fillStyle = c;
      L.beginPath(); L.moveTo(1, .05); L.bezierCurveTo(.95, -.75, .4, -1.02, -.05, -1); L.bezierCurveTo(-.6, -.98, -.92 - tail * .3, -.5, -1 - tail, .12 + tail); L.bezierCurveTo(-.8, .75, -.4, .98, .05, .96); L.bezierCurveTo(.6, .92, 1, .6, 1, .05); L.fill(); L.restore();
    };
    const hair = (x, y, w, h, n, long) => { for (let i = 0; i < n; i++) { const a = -Math.PI * (.06 + .9 * chance(i + x)), px = x + w * Math.cos(a), py = y + h * Math.sin(a), far = long * (.4 + .9 * chance(i + 8)); stroke(`rgb(120 74 40 / ${.35 + .4 * chance(i)})`, .8, [px, py], [px + Math.cos(a) * far - 3, py + Math.sin(a) * far]); } };
    hair(-88, -60, 62, 36, 60, 9); lit_(-88, -60, 64, 37, .1, .1); for (const [x, k] of [[-117, .8], [-85, .95], [-56, .75]]) { const g_ = L.createLinearGradient(0, -98, 0, -34); g_.addColorStop(0, "rgb(236 176 112 / .75)"); g_.addColorStop(.5, "rgb(120 66 32 / .3)"); g_.addColorStop(1, "rgb(0 0 0 / 0)"); stroke(g_, 1.7, [x, -60 - 36 * k], [x + 15, -62, x + 2, -60 + 34 * k]); }
    lit_(-19, -52, 8, 13, -.25); lit_(-2, -50, 9, 9, 0); lit_(20, -54, 28, 15, .16); lit_(48, -62, 20, 16, -.3); hair(36, -60, 34, 15, 24, 6);
    shape("#120805", [98, -64], [116, -58, 122, -44], [112, -48, 98, -50]); lit_(86, -70, 33, 22, .5); hair(86, -70, 28, 21, 18, 5); L.save(); L.translate(92, -77); L.rotate(.5); L.fillStyle = blend(0, -8, 0, 8, "#6a4a38", "#070403"); L.beginPath(); L.ellipse(0, 0, 6.5, 4.6, 0, 0, 7); L.fill(); L.restore();
    for (const [x, y, w, a] of [[-104, -88, 19, -.2], [30, -68, 9, .1], [80, -86, 9, .3]]) { L.save(); L.translate(x, y); L.rotate(a); L.scale(1, .28); halo(0, 0, w * 2.4, "255 246 224"); L.restore(); }
    for (const k of [1, 0]) { const w = 9 * Math.sin(since * 13 + k * 2), colour = k ? "#4a3323" : "#1a0c07", elbow = [130 + k * 9, -128 + w * .4]; stroke(colour, 3.4, [102, -82], [118, -104, ...elbow]); for (let i = 0; i < 9; i++) stroke(colour, 2.4 + .16 * i, [elbow[0] + 5.4 * i, elbow[1] + .42 * i * i + w * .06 * i], [elbow[0] + 5.4 * i + 3.6, elbow[1] + .42 * (i + .7) ** 2 + w * .06 * i]); }
    L.restore(); for (const [root, far, late] of reach) leg(root, far, late, true);
  });
}

function craft(since) {
  L.save(); L.translate(300 + 46 * since, -206 - 7 * since); L.rotate(.1 + .05 * since); L.scale(.5, .5);
  for (const side of [-1, 1]) { shape(blend(0, -9, 0, 9, "#8a93a8", "#2d3448"), [side * 13, -8], [side * 48, -8], [side * 48, 8], [side * 13, 8]); for (let i = 1; i < 4; i++) stroke("#c7cede", 1, [side * (13 + i * 9), -8], [side * (13 + i * 9), 8]); }
  shape(blend(-10, 0, 10, 0, "#fff6e2", "#b98f4d", "#3a2a18"), [-10, -12], [10, -12], [10, 13], [-10, 13]); stroke("#d9d9dd", 2, [0, 13], [0, 24]); shape("#e9e9ee", [-11, 30], [0, 20, 11, 30]); L.restore();
  if (since > .3) { L.save(); L.translate(300 + 46 * since - 34, -210 - 7 * since); halo(0, 0, 44 * Math.max(0, 1 - Math.abs(since - .46) / .16), "255 250 240"); L.restore(); }
}

// A letter for the fire.
const page = canvas(alive.width, alive.height), P = page.getContext("2d"); P.translate(page.width / 2, page.height / 2); P.rotate(-.05); P.font = "29px 'American Typewriter'";
["had meant to say it at the station, and then the train was early, for once,", "and I stood there with my hat in my hand like a man selling hats.", "So here it is on paper, where I can cross things out.", "", "I have looked at the word for a week now. It is a small word. My sister", "says it fits in any sentence. I have tried it in several, and it falls out", "of all of them, or it stays in and the rest of the sentence leaves.", "You would laugh. You would say, then use another one, there are plenty,", "they cost nothing. But they do, Ida, and I have been careless with them,", "and now that I need one there is only this one left, and the post goes", "at six. I will put it at the end, where you cannot miss it, and then I", "will burn this and simply come."].forEach((row, i) => P.fillText(row, -640, -520 + i * 46));

// 1. The world itself, a tenth larger than the frame, as its pictures are.
let made = null;
function make(kind, values) {
  if (made?.kind !== kind) {
    // A browser keeps only a few of these alive, so hand the last one back.
    made?.print.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext();
    const print = canvas(WIDE, TALL), { picture, code } = WORLDS[kind];
    made = { kind, print, draw: stage.shader(print, `
        const float RADIUS = ${RADIUS}.; const vec2 SIZE = vec2(${WIDE}, ${TALL}), MID = vec2(0, ${APEX - 540 + RADIUS});
        ${TOOLS}
        void main() {
          vec2 uv = at, p = (uv - .5) * SIZE, v = p - MID; float s = atan(v.x, -v.y) * RADIUS, d = RADIUS - length(v); vec3 base = vec3(0);
          { ${code} }
          colour = vec4(clamp(base, 0., 1.), 1);
        }`), picture: picture ? { picture: pictures[picture] } : {} };
  }
  made.draw({ ...values, ...made.picture });
}

// 2. The camera: a shallow lens, light that bleeds in the film, worn letters, grain and dust.
const film = stage.shader(document.getElementById("world"), `
    uniform sampler2D lit, words, alive; uniform float frame, cut, near, grain, living; uniform vec3 soft;
    uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
    float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float clump(vec2 p, float seed) { float v = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) v += (hash(p + vec2(x, y) + seed) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22); return v; }
    vec3 light(vec3 c) { return pow(c, vec3(2.2)); }
    vec2 on(vec2 p) { return p / vec2(${1920 * OVER}, ${1080 * OVER}) + .5; }
    void main() {
      vec2 px = at * vec2(1920, 1080), weave = .9 * vec2(noise(vec2(frame * .37, 1.)) - .5, noise(vec2(frame * .31, 9.)) - .5), p = px - vec2(960, 540) + weave, apex = vec2(0, ${APEX - 540});
      vec2 q = apex + (p - apex) / near; float d = ${RADIUS}. - length(p - apex - vec2(0, ${RADIUS}));
      float r = d < 0. ? soft.x * smoothstep(30., 520., -d) : soft.y * smoothstep(70., 560., d); r += soft.z * smoothstep(260., 1000., abs(p.x)); r += .75 + 1.6 * pow(length(p) / 1100., 3.);
      vec3 seen = vec3(0); float turn = 6.28 * hash(px); vec2 split = p * .00055 * (length(p) / 1100.);
      for (int i = 0; i < 22; i++) {
        float k = float(i) + .5, a = k * 2.39996 + turn; vec2 o = r * sqrt(k / 22.) * vec2(cos(a), sin(a)); float lod = max(0., log2(r * .5)); vec3 one = vec3(light(textureLod(lit, on(q + o + split), lod).rgb).r, light(textureLod(lit, on(q + o), lod).rgb).g, light(textureLod(lit, on(q + o - split), lod).rgb).b);
        vec4 over = living > .5 ? textureLod(alive, on(q + o), max(0., lod - .3)) : vec4(0); seen += over.a > .003 ? one * (1. - over.a) + light(over.rgb / over.a) * over.a : one;   // canvases arrive with their colour already multiplied
      }
      seen /= 22.;
      // The letters were printed with the picture: soft, a little eaten at the edges.
      vec2 rag = .8 * vec2(noise(px * .33 + cut * 9.) - .5, noise(px * .33 + cut * 9. + 50.) - .5); float ink = 0.; for (int i = 0; i < 5; i++) ink += texture(words, (px + weave + rag + .8 * vec2(i == 1 ? 1 : i == 2 ? -1 : 0, i == 3 ? 1 : i == 4 ? -1 : 0)) / vec2(1920, 1080)).a / 5.;
      ink *= .97 + .03 * noise(px * .5 + cut); seen = mix(seen, vec3(.93, .9, .83), ink * .99);
      // Bright light passes through the film and comes back red.
      vec3 bleed = vec3(0); for (int i = 3; i < 7; i++) bleed += pow(light(textureLod(lit, on(q), float(i)).rgb), vec3(1.6)) * .25; float spill = .5 * textureLod(words, at, 4.).a + .5 * textureLod(words, at, 5.5).a;
      seen += bleed * vec3(.12, .045, .022) + spill * vec3(.075, .04, .022);
      seen *= 1. - .34 * pow(length(p / vec2(1180, 860)), 2.6); seen *= 1. + .022 * (hash(vec2(frame, 3.)) - .5);
      // Paper white is never white, and black is never quite black.
      seen = mix(vec3(dot(seen, vec3(.28, .6, .12))), seen, .8); vec3 c = pow(max(seen, 0.), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .3); c = c * vec3(.957, .95, .93) + vec3(.02, .021, .024);
      float bright = dot(c, vec3(.3, .55, .15)), much = .6 * grain * (.024 + .115 * sqrt(clamp(bright, 0., 1.)) * (1.15 - bright));
      float g = .62 * clump(px, frame * 131.) + .5 * clump(px * .52, frame * 71. + 900.); vec3 tint = vec3(clump(px * .7, frame * 37.), clump(px * .7, frame * 41. + 300.), clump(px * .7, frame * 43. + 600.));
      c += much * (g + .3 * tint);
      // A speck or a hair now and then, on one frame only.
      for (int i = 0; i < 3; i++) { float n = float(i) + frame * 7.; if (hash(vec2(n, 21.)) < .8) continue; vec2 o = px - vec2(1920. * hash(vec2(n, 22.)), 1080. * hash(vec2(n, 23.))); o += 5. * (vec2(noise(o * .12 + n), noise(o * .12 + n + 30.)) - .5); c = mix(c, vec3(.88, .87, .82), .6 * smoothstep(1., -1., length(o * vec2(1., .6)) - 1.5 - 2.6 * hash(vec2(n, 24.)))); }
      colour = vec4(clamp(c, 0., 1.), 1);
    }`);

const sheet = canvas(1920, 1080), g = sheet.getContext("2d");

// The words stand still on straight lines, over the glow and not in it: on pale sky nobody could read them. The dawn waits until they go.
function written(text) {
  Object.assign(g, { fillStyle: "#fff", textAlign: "center", textBaseline: "alphabetic", font: "78px Charter", letterSpacing: "0px" });
  text.split("\n").forEach((row, i, rows) => g.fillText(row, 960, APEX - 104 - 86 * (rows.length - 1 - i)));
}

stage.draw(async (t) => {
  await ready;
  const n = CUTS.findLastIndex(([start]) => start <= t + 1e-6), [start, kind] = CUTS[n], world = WORLDS[kind], since = t - start, home = t >= HOME;
  // At home it is night, and at the very end the first dawn comes up again.
  const p = clamp((t - DAY[0]) / (DAY[1] - DAY[0])), day = home ? p * p * (3 - 2 * p) : 1;
  make(kind, { time: t, since, day, page });
  L.reset(); L.translate(alive.width / 2, alive.height / 2); world.life?.(since, t);

  g.clearRect(0, 0, 1920, 1080);
  const said = lines.find(([, from, to]) => t >= from && t < to);
  if (said) { g.globalAlpha = said === lines.at(-1) ? clamp((said[2] - t) / FADE) : 1; stage.says(said[0], () => written(said[0])); g.globalAlpha = 1; }
  film({
    lit: made.print, words: sheet, alive, living: world.life ? 1 : 0, frame: Math.floor(t * stage.fps + .01), cut: n, grain: world.grain, soft: [...world.soft, 0].slice(0, 3),
    // Every world but the first comes a little closer.
    near: kind === "dawn" ? 1 : 1.01 + .012 * since,
  });
});

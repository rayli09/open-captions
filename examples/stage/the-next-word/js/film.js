// ---- The film: [from, to, shot]. Between them it is black. ----
const SHOTS = [
  [.5, 3.5, "page"], [4, 6.5, "blade"], [7.75, 10.25, "pieces"], [10.25, 12.75, "hole"],
  [13, 17, "guess"], [17.5, 20, "rule"], [20.25, 22.75, "edges"], [24.5, 29.4, "word"],
];
// The credits: job, name, from, to, place of the job, place of the name, the moment it burns, the slip of the film (0: none).
const CREDITS = [
  ["WRITTEN BY", "people", 1.5, 3.9, [1130, 770], [1316, 850], 1.5, 0],
  ["CUT TO PIECES BY", "a tokenizer", 6.5, 9, [240, 122], [390, 212], 6.75, 7.25],
  ["HIDDEN", "one word", 10.75, 13, [1180, 236], [1290, 322], 10.75, 0],
  ["GUESSED BY", "a machine", 15, 17.4, [300, 800], [440, 890], 15, 17.1],
  ["CORRECTED BY", "a very small number", 18, 20.2, [230, 250], [330, 338], 18, 0],
  ["REPEATED", "billions of times", 20.75, 23, [1010, 250], [1090, 344], 20.75, 22.85],
];
const LEADER = [[7, "0.7"], [13 - 1 / 12, "0.03"], [17.25, "wrong"], [23.75, "again"]];   // two frames each of scratched film
const TITLE = 23.25, BIG = 24.25, DROP = 25.5, OUT = 28.6;
const GUESSES = [["end", 13.2, 14.1], ["sea", 14.6, 15.4], ["light", 15.8, 16.65]];   // written from, struck out at
const TEXT = ["In the beginning was the Word,", "and the Word was with God,", "and the Word was God. The same", "was in the beginning with God.", "All things were made by him;", "and without him was not any"];

// ---- Tools ----
const { keys, fps } = stage, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const hash = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const paper = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
const MOVE = "cubic-bezier(.45, 0, .3, 1)";

// ---- The hand: every letter is a few strokes, points on a line one high. Nobody's font. ----
const HAND = {
  a: [.5, "44,40 30,50 10,38 6,16 18,2 34,12 45,42", "46,48 42,14 52,0"], b: [.46, "8,100 6,50 8,4", "7,30 24,48 40,34 36,10 18,-2 7,8"],
  c: [.42, "38,42 24,50 8,34 8,12 24,0 40,10"], d: [.5, "42,42 24,48 8,30 10,8 26,0 42,16", "46,102 42,50 46,0"],
  e: [.44, "8,24 36,30 32,46 18,50 6,30 10,6 26,-1 42,10"], f: [.34, "38,92 24,100 16,80 14,0", "2,50 32,54"],
  g: [.48, "42,44 24,50 8,34 14,12 30,12 43,40", "44,48 42,-10 30,-34 8,-26"], h: [.48, "8,104 7,50 6,0", "7,28 24,48 38,38 38,0"],
  i: [.2, "10,48 9,20 11,0", "10,70 12,74"], k: [.44, "8,102 7,50 6,0", "38,50 8,22", "14,28 42,0"], l: [.2, "10,104 8,50 10,0"],
  m: [.72, "8,48 7,20 6,0", "7,30 22,50 34,38 34,0", "34,30 50,50 62,38 63,0"], n: [.48, "8,50 7,20 6,0", "7,30 24,50 38,40 40,0"],
  o: [.46, "24,50 8,38 6,14 22,0 38,10 40,34 26,50 18,47"], p: [.48, "8,50 7,0 6,-38", "7,34 24,50 41,36 36,8 18,0 7,10"],
  r: [.36, "8,50 8,24 6,0", "8,28 20,46 34,46"], s: [.38, "34,44 18,50 8,38 20,26 32,14 18,0 4,6"], t: [.36, "17,84 14,30 18,2 32,4", "0,52 34,56"],
  u: [.48, "8,50 6,18 18,0 34,10 41,48", "42,50 40,16 48,0"], v: [.42, "4,50 20,0 40,54"], w: [.64, "4,50 16,0 31,40 44,0 60,54"],
  y: [.44, "5,50 20,12", "42,52 22,8 6,-34"], z: [.44, "6,48 38,50 6,2 42,2", "10,24 34,28"], "0": [.5, "26,92 8,70 8,24 24,0 42,22 42,70 24,92"],
  "1": [.3, "4,70 18,92 16,0"], "3": [.46, "6,82 24,92 38,74 18,50 40,30 26,0 4,10"], "7": [.44, "4,90 42,92 16,0", "12,46 34,50"], ".": [.2, "8,4 12,0 9,3"], " ": [.34],
};
// A word as strokes of points, `size` high, each one shaken a little by `seed`.
const write = (word, x, y, size, seed) => {
  const out = [];
  [...word].forEach((letter, n) => {
    const [wide, ...strokes] = HAND[letter], s = size * (.93 + hash(seed + n) * .16), up = (hash(seed + n * 3.1) - .5) * size * .1, lean = .1 + (hash(seed + n * 7) - .5) * .14;
    strokes.forEach((stroke, k) => {
      const p = stroke.split(" ").map((q, i) => { const [a, b] = q.split(",").map((v) => v / 100); return [a + (hash(seed + n * 13 + k * 5 + i) - .5) * .09, b + (hash(seed + n * 17 + k * 3 + i) - .5) * .09]; }), line = [];
      for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < 12; j++) {
        const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]], u = j / 12;
        const at = (m) => .5 * (2 * b[m] + (c[m] - a[m]) * u + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * u * u + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * u ** 3);
        line.push([x + (at(0) + at(1) * lean) * s, y + up - at(1) * s]);
      }
      out.push(line);
    });
    x += (wide + .075) * s;
  });
  return Object.assign(out, { end: x });
};
// Scratches them: a needle goes over each stroke a few times and never quite hits it again.
const scratch = (g, strokes, width, seed, times = 3) => {
  g.lineCap = "round";
  strokes.forEach((line, n) => { for (let k = 0; k < times; k++) for (let i = 1; i < line.length; i++) {
    const j = seed + n * 31 + k * 7, off = (m) => (hash(j + Math.floor(i / 4) * 1.7 + m) - .5) * width * (k ? 1.1 : .3);
    if (k && hash(j + Math.floor(i / 5) * 9.1) < .42) continue;
    g.lineWidth = width * (k ? .34 : .5 + .5 * Math.abs(Math.sin(i * .21 + n * 2 + seed))); g.beginPath(); g.moveTo(line[i - 1][0] + off(0), line[i - 1][1] + off(1)); g.lineTo(line[i][0] + off(0), line[i][1] + off(1)); g.stroke();
  } });
};

// ---- What lies on the table, 256 pixels to the height of a letter ----
const EM = 256, SIZE = [16, 10];
const sheet = () => { const [c, g] = paper(SIZE[0] * EM, SIZE[1] * EM); g.textBaseline = "alphabetic"; g.font = `${EM}px Baskerville`; return [c, g]; };
const [page, ink] = sheet(); ink.fillStyle = "#fff"; ink.fillRect(0, 0, page.width, page.height); ink.fillStyle = "#000";
const line = (n) => (1.6 + n * 1.5) * EM;
TEXT.forEach((text, n) => ink.fillText(text, .7 * EM, line(n)));
const before = .7 + ink.measureText("In the beginning was the ").width / EM, wide = ink.measureText("Word").width / EM;
const HOLE = [before - .1, -1.92, before + wide + .06, -.66];   // left, bottom, right, top
const [holed, cutter] = sheet(); cutter.drawImage(page, 0, 0); cutter.clearRect(HOLE[0] * EM, -HOLE[3] * EM, (HOLE[2] - HOLE[0]) * EM, (HOLE[3] - HOLE[1]) * EM);

// The words, cut apart and laid out again.
const [scraps, lay] = sheet(), WORDS = TEXT.join(" ").split(" "), PINS = [];
{ let x = .5, y = 1.5, n = 0;
  for (const word of WORDS) {
    const w = lay.measureText(word).width / EM + .34; if (x + w > 15.6) { x = .35 + hash(n) * .5; y += 2; } if (y > 9.6) break;
    lay.save(); lay.translate((x + w / 2) * EM, (y + (hash(n * 3) - .5) * .24) * EM); lay.rotate((hash(n * 7 + 2) - .5) * .13);
    lay.fillStyle = "#fff"; lay.beginPath(); const e = (k) => (hash(n * 11 + k) - .5) * .1 * EM; lay.moveTo(-w / 2 * EM + e(1), -.98 * EM + e(2)); lay.lineTo(w / 2 * EM + e(3), -.98 * EM + e(4)); lay.lineTo(w / 2 * EM + e(5), .42 * EM + e(6)); lay.lineTo(-w / 2 * EM + e(7), .42 * EM + e(8)); lay.fill();
    lay.fillStyle = "#000"; lay.fillText(word, (-w / 2 + .17) * EM, 0); lay.restore();
    PINS.push([x + w * .5, -(y - .84)]); x += w + .22 + hash(n * 5) * .2; n++;
  } }

// The one that was cut out.
const [scrap, single] = sheet(); single.save(); single.translate(8 * EM, 5 * EM); single.fillStyle = "#fff"; const [HW, HH] = [(HOLE[2] - HOLE[0]) / 2, .63];
single.fillRect(-HW * EM, -HH * EM, 2 * HW * EM, 2 * HH * EM); single.fillStyle = "#000"; single.fillText("Word", (-HW + .1) * EM, (HH - .32) * EM); single.restore();

// A steel rule.
const [rule, mark] = sheet(); mark.fillStyle = "#fff"; mark.fillRect(0, 2.2 * EM, rule.width, 5.2 * EM); mark.fillStyle = "#000";
for (let i = 0; i < 160; i++) { const long = i % 10 ? i % 5 ? .62 : .95 : 1.4; mark.fillRect((.4 + i * .1) * EM - 2.5, 2.2 * EM, 5, long * EM); }
mark.font = `500 ${.66 * EM}px "Helvetica Neue"`; for (let i = 0; i < 16; i++) mark.fillText(i, (.4 + i) * EM + 14, 4.22 * EM);

// What shows through the hole: the sheet under it, written on in pencil.
const [below, lead] = paper(1024, 512), NONE = paper(4, 4)[0];

// ---- The shot: paper as a surface with height, one steel or wooden thing, one lamp, one real lens ----
const shot = Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 });
const shoot = stage.shader(shot, `
    uniform sampler2D top, under; uniform vec3 eye, look, lamp, tip, dir, warm; uniform float roll, zoom, lens, focus, bend, depth, seed, glow, cutTo, slide, power; uniform int stuff, floor_, tool; uniform vec4 hole; uniform vec2 pins[6];
    const float PI = 3.14159265;
    float h1(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
    float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { return n2(p) * .53 + n2(p * 2.13 + 7.) * .27 + n2(p * 4.37 + 3.) * .2; }
    mat2 turn(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }

    vec4 print(vec2 p) { vec2 uv = vec2(p.x / 16., -p.y / 10.); if (any(lessThan(uv, vec2(0))) || any(greaterThan(uv, vec2(1)))) return stuff == 0 && depth < .9 ? vec4(1) : vec4(0); return textureLod(top, uv, 0.); }
    float seg(vec2 p, vec2 a, vec2 b) { p -= a; b -= a; return length(p - b * clamp(dot(p, b) / dot(b, b), 0., 1.)); }
    float slit(vec2 p) { if (cutTo <= 0.) return 9.; float d = min(seg(p, hole.xw, hole.xy), seg(p, hole.xw, hole.zw)); return min(d, seg(p, hole.xy, vec2(max(hole.x + .001, cutTo), hole.y))); }
    float page(float y, float x) { return y * 9. + .5 * n2(vec2(x * .3, y * .7)) + .12 * n2(vec2(x * 2., y * 3.)); }
    float high(vec2 p) {
      if (stuff == 1) return 0.;
      if (stuff == 2) { float k = page(p.y, p.x), id = floor(k), f = fract(k); return h1(vec2(id, 3.)) * .22 + .1 * n2(vec2(p.x * .5, id * 7.)) - .3 * pow(abs(f - .5) * 2., 6.); }
      float h = bend * (n2(p * .23 + 4.) - .5) + bend * .16 * (n2(p * .9 + 1.) - .5);
      if (cutTo > 0.) h += .1 * exp(-slit(p) * 5.);
      return h;
    }
    float fine(vec2 p) { return stuff == 1 ? .0016 * n2(vec2(p.x * 2., p.y * 150.)) : stuff == 2 ? .012 * fbm(vec2(p.x * 9., p.y * 60.)) : .0075 * fbm(p * 13.) + .004 * n2(turn(.7) * p * vec2(20, 110)) + .0035 * n2(turn(-.5) * p * vec2(120, 18)); }
    vec3 bump(vec2 p) { vec2 e = vec2(.012, 0); float c = high(p) + fine(p); return normalize(vec3(c - high(p + e.xy) - fine(p + e.xy), c - high(p + e.yx) - fine(p + e.yx), e.x)); }

    // The tools stand with their tip at the origin and their length along z.
    mat3 stand() { vec3 w = normalize(dir), u = normalize(cross(vec3(0, 1, .01), w)); return mat3(u, cross(w, u), w); }
    float blade(vec3 p) { // a flat blade, one straight back and one long bevel to the edge
      float body = max(max(-p.x - .0, p.x - .74), max(-p.z + p.x * 1.55, p.z - 7.)); float thick = .035 * smoothstep(0., .2, min(p.x + .012, (p.z - p.x * 1.55) * .54 + .004)) + .001;
      float d = max(body * .54, abs(p.y) - thick), back = max(max(abs(p.x - .37) - .5, abs(p.y) - .16), 4.4 - p.z); return min(d * .8, back);
    }
    float needle(vec3 p) { float r = .066 * smoothstep(-.02, 2.2, p.z) + .003; return max(length(p.xy) - r, -p.z) * .8; }
    float pencil(vec3 p) { float a = atan(p.y, p.x), hex = cos(mod(a + PI / 6., PI / 3.) - PI / 6.) * length(p.xy); return max(max(length(p.xy) - .03 - p.z * .235, hex - .52), -p.z) * .9; }
    float pin(vec3 p) { float d = 9.; for (int i = 0; i < 6; i++) { vec3 q = p - vec3(pins[i], 0); q.xy -= q.z * vec2(.22, .1) * (h1(pins[i]) - .2); d = min(d, max(length(q.xy) - .026, q.z - 1.5)); d = min(d, length(q - vec3(0, 0, 1.5)) - .15); } return d * .9; }
    float thing(vec3 p) { if (tool == 4) return pin(p); vec3 q = (p - tip) * stand(); return tool == 1 ? blade(q) : tool == 2 ? needle(q) : pencil(q); }
    vec3 facing(vec3 p) { vec2 e = vec2(.002, 0); float d = thing(p); return normalize(vec3(thing(p + e.xyy), thing(p + e.yxy), thing(p + e.yyx)) - d); }

    // What polished steel sees: a dark room, a pale wall, a long lamp and its little brother.
    vec3 room(vec3 r) { vec3 l = normalize(lamp); float a = smoothstep(.72, .97, dot(r, l)), b = smoothstep(.06, .0, abs(r.x + .35)) * smoothstep(.1, .6, r.z); return vec3(.012, .014, .015) + vec3(.3, .32, .3) * smoothstep(-.75, .1, r.y) * smoothstep(.95, .1, r.y) * smoothstep(-.9, .3, r.x) + warm * (a * 1.9 + b * .5) + vec3(.05, .06, .06) * smoothstep(-.1, .9, r.z); }

    float shade(vec3 p, vec3 l, float own) {
      vec2 away = p.xy - look.xy; float s = mix(.16, 1., exp(-dot(away, away) * .16));
      if (own > .5) { for (int i = 1; i <= 5; i++) { vec3 q = p + l * (float(i) * .11); s *= 1. - .6 * smoothstep(.0, .05, high(q.xy) - q.z - .004); } }
      else { float k = (high(p.xy) - p.z) / l.z; vec2 q = p.xy + l.xy * k; float m = print(q).a; if (stuff == 0) m *= step(.02, slit(q)); s *= 1. - m; }
      if (tool > 0) { float t = .03; for (int i = 0; i < 18; i++) { float d = thing(p + l * t); if (d < .004) { s = 0.; break; } t += max(d, .02); if (t > 5.) break; } }
      return s;
    }

    vec3 trace(vec3 ro, vec3 rd, vec2 r) {
      // the sheet
      float t = -ro.z / rd.z; for (int i = 0; i < 5; i++) t = mix(t, (high(ro.xy + rd.xy * t) - ro.z) / rd.z, .85);
      vec3 p = ro + rd * t; vec4 m = print(p.xy + (stuff == 0 ? (vec2(n2(p.xy * 90.), n2(p.xy * 90. + 9.)) - .5) * .006 : vec2(0))); float open = slit(p.xy);
      bool on = m.a > .5 && open > .014; float at_ = on ? t : (-depth - ro.z) / rd.z;
      // the thing on it
      bool hit = false; float s = 0.;
      if (tool > 0) { s = tool == 4 ? max(0., (1.8 - ro.z) / rd.z) : max(0., (tip.z + 5.5 - ro.z) / rd.z); for (int i = 0; i < 56; i++) { float d = thing(ro + rd * s); if (d < .0016) { hit = true; break; } s += d; if (s > at_) break; } }
      vec3 to = lamp + vec3(r - .5, 0) * vec2(2.4, 0).xxy, c;
      if (hit) {
        p = ro + rd * s; vec3 n = facing(p), q = tool == 4 ? p : (p - tip) * stand(), l = normalize(to - p); float d = max(0., dot(n, l));
        bool wood = tool == 3 && q.z > .62, paint = tool == 3 && length(q.xy) > .46 && q.z > 1.6;
        if (wood) { float g = fbm(vec2(atan(q.y, q.x) * 6., q.z * 1.4)); c = (paint ? vec3(.045, .04, .035) : vec3(.42, .29, .17) * (.55 + .7 * g)) * (d * power * warm + .02) + (paint ? room(reflect(rd, n)) * .25 : vec3(0)); }
        else if (tool == 4 && p.z > 1.33) { c = vec3(.5, .02, .015) * (d * power * warm + .02) + room(reflect(rd, n)) * .35; }
        else { n = normalize(n + .05 * (vec3(n2(q.xz * vec2(30, 300)), n2(q.zx * vec2(260, 20)), .5) - .5)); float dirt = fbm(q.xz * vec2(9, 5)); c = room(reflect(rd, n)) * (tool == 3 ? .22 : mix(1., .35, smoothstep(.5, .75, dirt))) * (tool == 3 ? vec3(.8, .85, .95) : vec3(1, .97, .9)); c += vec3(.05, .025, .01) * smoothstep(.6, .8, dirt) * d * power; }
        return c;
      }
      if (on) {
        vec3 n = bump(p.xy), l = normalize(to - p); float d = max(0., dot(n, l)) * shade(p + n * .012, l, 1.), dark = 1. - m.r / max(m.a, .01); if (stuff == 0) { vec4 k = print(p.xy + (vec2(n2(p.xy * 38.), n2(p.xy * 38. + 9.)) - .5) * .015); if (k.a > .9) dark = 1. - k.r / k.a; }
        if (stuff == 1) { n = normalize(vec3(.05 * (n2(p.xy * vec2(3, 190.)) - .5), .16 * (n2(p.xy * vec2(1.3, 230.)) - .5), 1)); float rust = smoothstep(.56, .74, fbm(p.xy * vec2(.9, 1.5) + 3.)) , wear = fbm(p.xy * 7.); c = room(reflect(rd, n)) * vec3(.9, .92, .9) + vec3(.2, .2, .185) * d * power * .7; c = mix(c, vec3(.09, .05, .025) * d * power, rust * (.4 + .5 * wear)); c *= mix(1., .06, dark * smoothstep(.2, .4, wear)); float e = 1. - print(p.xy + vec2(0, .05)).a; return c * (.4 + .6 * shade(p + vec3(0, 0, .01), l, 1.)) + e * warm * .35; }
        if (stuff == 2) { float k = page(p.y, p.x), id = floor(k), f = abs(fract(k) - .5) * 2.; vec3 base = mix(vec3(.6, .53, .4), vec3(.8, .75, .62), h1(vec2(id, 8.))) * (.72 + .5 * fbm(vec2(p.x * 3., id * 5.))); c = base * (d * power * warm + .012) * (1. - smoothstep(.55, 1., f) * .97); float stain = smoothstep(.55, .7, fbm(p.xy * .5 + 8.)); return c * mix(vec3(1), vec3(.55, .4, .28), stain); }
        float fibre = n2(turn(.7) * p.xy * vec2(9, 60)) * n2(turn(-.4) * p.xy * vec2(50, 8)), age = fbm(p.xy * .42 + 2.);
        vec3 base = mix(vec3(.8, .77, .68), vec3(.6, .53, .41), smoothstep(.35, .8, age)) * (.82 + .26 * fibre) * (1. - .22 * smoothstep(.62, .8, fbm(p.xy * 2.6 + 5.)));
        float bite = .82 + .3 * n2(p.xy * 30.); base = mix(base, vec3(.035, .032, .03), smoothstep(.3, .62, dark * bite));
        // a cut edge is pale: the inside of the paper
        vec2 e = vec2(.028, 0); float rim = 1. - min(min(print(p.xy + e.xy).a, print(p.xy - e.xy).a), min(print(p.xy + e.yx).a, print(p.xy - e.yx).a)); rim = max(rim, smoothstep(.05, .016, open));
        base = mix(base, vec3(.95, .93, .86), rim * .75);
        c = base * (d * power * warm + .012 * vec3(.8, 1, 1));
        c += base * glow * vec3(1, .74, .42) * (.05 + .5 * exp(-3.2 * length(max(abs(p.xy - (hole.xy + hole.zw) / 2.) - (hole.zw - hole.xy) / 2., 0.)))) * (.6 + .8 * fibre) * (1. - dark * .8);
        return c;
      }
      p = ro + rd * at_; vec3 l = normalize(to - p);
      if (floor_ == 1) { float g = .82 + .25 * fbm(p.xy * 1.4 + seed); return vec3(1.25, .9, .5) * glow * g; }
      float lit = shade(p, l, 0.);
      if (floor_ == 2) { vec2 q = (p.xy - hole.xy) / (hole.zw - hole.xy); vec4 w = texture(under, vec2(q.x, 1. - q.y + slide)); float g = n2(p.xy * 60.) * .6 + n2(p.xy * 130.) * .4; float a = w.a * smoothstep(.2, .62, g + w.a * .42); vec3 base = vec3(.78, .75, .67) * (.86 + .22 * fbm(p.xy * 12.)); return mix(base, vec3(.06, .062, .07), a) * (l.z * .9 * lit * power * warm + .03); }
      float g = fbm(p.xy * 6.); vec3 n = normalize(vec3(.5 * (n2(p.xy * 22.) - .5), .5 * (n2(p.xy * 22. + 5.) - .5), 1)); return vec3(.03, .031, .029) * (.5 + g) * (max(0., dot(n, l)) * lit * power * warm + .01);
    }

    void main() {
      vec2 q = (at - .5) * vec2(16. / 9., -1); q = turn(roll) * q;
      vec3 f = normalize(look - eye), u = normalize(cross(f, vec3(0, 1, .0001))), v = cross(u, f), sum = vec3(0); float far = focus > 0. ? focus : length(look - eye);
      vec3 rd = normalize(f * zoom + u * q.x + v * q.y); vec3 aim = eye + rd * far / dot(rd, f);
      float r0 = h1(gl_FragCoord.xy + seed * 17.3), r1 = h1(gl_FragCoord.yx + seed * 5.1 + 40.);
      for (int i = 0; i < 22; i++) {
        float k = (float(i) + r0) / 22., a = float(i) * 2.399963 + r1 * 6.2832; vec2 o = sqrt(k) * vec2(cos(a), sin(a)) * lens;
        vec3 from = eye + u * o.x + v * o.y; sum += min(trace(from, normalize(aim - from), vec2(fract(r1 + float(i) * .618), fract(r0 + float(i) * .7548))), vec3(3));
      }
      sum /= 22.; colour = vec4(pow(clamp(1. - exp(-sum * 1.25), 0., 1.), vec3(1. / 2.2)), 1);
    }`);

// ---- The film it was shot on ----
const [titles, g] = paper(1920, 1080), [haze, soft] = paper(480, 270), [dark, shadow] = paper(240, 135);
const develop = stage.shader(film, `
    uniform sampler2D shot, titles, haze, dark; uniform float frame, light, red; uniform vec2 weave; uniform vec4 slip;
    float h1(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
    float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      vec2 px = at * vec2(1920, 1080), uv = at + weave / vec2(1920, 1080);
      vec3 c = texture(shot, uv).rgb; vec3 bloom = vec3(0); for (int i = 0; i < 14; i++) { float a = float(i) * 2.4, r = 9. + 5. * float(i); vec3 b = texture(shot, uv + vec2(cos(a), sin(a)) * r / vec2(1920, 1080)).rgb; bloom += max(b - .55, 0.) * vec3(1, .62, .4); } c = c * light + bloom / 14. * .75 * light;
      c = pow(clamp(c, 0., 1.), vec3(1.42)) * 1.16; c *= 1. - .62 * smoothstep(.0, .4, texture(dark, uv).a);
      // bone and green-grey, most of the colour gone
      float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, .56); c = mix(c, c * vec3(.93, 1.02, .94), 1. - l); c = mix(c, vec3(l * 1.02 + .02 * light, l * l * .34, l * l * .24), red);
      c *= 1. - .62 * pow(length((at - .5) * vec2(1.15, 1)), 2.4) * 1.5;
      // a slip of the film: the name is dragged into upright scratches
      vec2 w = uv; float in_ = smoothstep(slip.x - 12., slip.x, px.x) * smoothstep(slip.y + 12., slip.y, px.x) * slip.z;
      w += (vec2(n2(px * .23 + floor(frame / 2.)), n2(px * .23 + 50.)) - .5) * vec2(5, 5) / vec2(1920, 1080) * step(.45, n2(px * .035 + 7.)); float t = texture(titles, w).a * (1. - .55 * smoothstep(.66, .74, n2(vec2(px.x * .05 + px.y * .03, px.y * .3 - px.x * .11) + floor(frame / 2.) * 3.) * .8 + n2(px * .4) * .25)), near = texture(haze, w).a;
      if (slip.z > 0.) { float col = 0.; for (int i = 0; i < 16; i++) col = max(col, texture(titles, vec2(w.x, slip.w + (float(i) - 8.) * .006)).a); float strip = smoothstep(.72, .97, n2(vec2(px.x * .47, 3.))) * step(px.y, slip.w * 1080. + 40.); c += in_ * (strip * .42 + col * .15 * step(px.y, slip.w * 1080. + 40.) * (.5 + .5 * n2(vec2(px.x, px.y * .01 + frame)))); }
      vec3 word = vec3(.96, .97, .92) * t + vec3(.62, .68, .6) * near * .6; c = 1. - (1. - clamp(c, 0., 1.)) * (1. - clamp(word, 0., 1.));
      // dust, a hair of a scratch, and grain
      vec2 cell = floor(px / 160.), o = vec2(h1(cell + frame * 3.1), h1(cell + frame * 7.7)); float d = length((fract(px / 160.) - .15 - .7 * o) * 160.); c += step(.988, h1(cell * 1.7 + frame * 1.3)) * smoothstep(2.4, .8, d) * .5;
      float sx = h1(vec2(floor(frame / 5.), 9.)) * 1920.; c += smoothstep(1.3, .2, abs(px.x - sx - 3. * n2(vec2(px.y * .01, frame)))) * .1 * step(.55, h1(vec2(floor(frame / 5.), 2.))) * step(.35, n2(vec2(px.y * .02, frame)));
      float gr = n2(px * .62 + frame * 31.) + n2(px * .9 + frame * 17.) - 1.; float m = dot(c, vec3(.33)); c += gr * (.028 + .16 * m * (1. - m));
      colour = vec4(clamp(c, 0., 1.) * .97 + .006, 1);
    }`);

// ---- Type: jobs in capitals printed twice and slipped, names scratched ----
const caps = (text, x, y, size, seed, slip = 1) => {
  g.save(); g.font = `600 ${size}px "Helvetica Neue"`;
  for (let k = 0; k < 2; k++) { let u = x + (k ? 3.4 * slip * (hash(seed) + .4) : 0); g.globalAlpha = k ? .5 : .95;
    [...text].forEach((letter, n) => { const wide = g.measureText(letter).width * 1.12; g.save(); g.translate(u, y + (hash(seed + n * 1.9) - .5) * size * .1 + (k ? -2.6 * slip : 0)); g.rotate((hash(seed + n * 5.3) - .5) * .05); g.scale(1.12, 1); g.fillText(letter, 0, 0); g.restore(); u += wide + size * .13 + (n % 4 === 3 ? size * .07 * hash(seed + n) : 0); }); }
  // the needle also slips over them
  g.globalCompositeOperation = "destination-out"; g.globalAlpha = .9; g.lineWidth = size * .035; const long = text.length * size * .85;
  for (let i = 0; i < (size < 50 ? 4 : 11); i++) { g.lineWidth = size * (.012 + .05 * hash(seed + i * 4)); const a = x + hash(seed + i * 3) * long, b = y - size * hash(seed + i * 8); g.beginPath(); g.moveTo(a, b); g.lineTo(a + size * (1.2 + hash(i) * 2), b + size * (hash(seed + i) - .5) * .5); g.stroke(); }
  g.restore();
};

// ---- The camera, shot by shot ----
const plain = { top: page, under: NONE, roll: 0, zoom: 2, lens: .16, focus: 0, bend: .6, depth: .3, glow: 0, cutTo: 0, slide: 0, power: 1.35, stuff: 0, floor_: 0, tool: 0, hole: HOLE, tip: [0, 0, 0], dir: [0, 0, 1], warm: [1, .93, .8], lamp: [-3, 5, 2.4], pins: PINS.slice(0, 6).flat() };
const middle = (HOLE[0] + HOLE[2]) / 2;
const shots = {
  page: (t) => { const x = keys(t, [[0, 2.2], [3, 7.6]]); return { eye: [x - .9, -5.4, 3.1], look: [x + .5, keys(t, [[0, -2.6], [1.4, -1.45, MOVE]]), .1], roll: -.1, zoom: 1.75, lens: .19, lamp: [x - 4.2, 2.6, 1.7], power: 1.75, bend: .75 }; },
  blade: (t) => { const x = keys(t, [[0, HOLE[0]], [.35, HOLE[0]], [1.95, HOLE[2] - .15, "cubic-bezier(.5, .1, .4, 1)"]]) + .015 * Math.sin(t * 31); return { eye: [x + .6, -5.2, 2.5], look: [x + .25, -1.55, .15], roll: .1, zoom: 2.1, lens: .15, cutTo: x, tool: 1, tip: [x, HOLE[1], -.06], dir: [.55, -.3, .95], lamp: [x - 4, 2.6, 2.6], power: 1.45, bend: .5 }; },
  pieces: (t) => ({ top: scraps, eye: [keys(t, [[0, 6.2], [2.5, 7.4]]), -7.6, 3.4], look: [keys(t, [[0, 5.4], [2.5, 6.5]]), -2.7, .1], roll: .16, zoom: 1.7, lens: .19, bend: .5, depth: .95, tool: 4, pins: [PINS[1], PINS[2], PINS[4], PINS[6], PINS[7], PINS[9]].flat(), lamp: [1.2, 1.5, 3.2], power: 1.9 }),
  hole: (t) => ({ top: holed, eye: [middle - .5, keys(t, [[0, -4.7], [2.5, -4.2]]), 3], look: [middle - .6, -1.35, 0], roll: -.07, zoom: 1.7, lens: .12, floor_: 1, depth: .6, glow: keys(t, [[0, .16], [.4, .95, "ease-out"]]) * (1 + .05 * Math.sin(t * 9)), lamp: [middle - 6, 4, 1.4], power: .22 }),
  guess: (t) => {
    const now = t + 13, n = GUESSES.findLastIndex(([, from]) => now >= from - .5), [word, from, struck] = GUESSES[Math.max(0, n)], W = HOLE[2] - HOLE[0], H = HOLE[3] - HOLE[1], unit = 1024 / W;
    const s = write(word, 0, 0, .72 * unit, n + 5), x0 = (1024 - s.end) / 2, y0 = 372, lines = s.map((l) => l.map(([a, b]) => [a + x0, b + y0]));
    const cross = [Array.from({ length: 24 }, (_, i) => [x0 + s.end + 40 - (s.end + 70) * i / 23, y0 - 130 + 40 * Math.sin(i * .5) - i * 3])];
    const all = lines.flat(), done = clamp((now - from) / (struck - from - .22)), k = clamp((now - struck) / .3), upto = done * all.length; lead.clearRect(0, 0, 1024, 512); lead.strokeStyle = "#000";
    let left = upto; for (const l of lines) { if (left > 1) scratch(lead, [l.slice(0, Math.ceil(left))], 17, 3 + n, 2); left -= l.length; }
    const out = cross.flat(); let more = k * out.length; for (const l of cross) { if (more > 1) scratch(lead, [l.slice(0, Math.ceil(more))], 22, 9 + n, 3); more -= l.length; }
    const at = k > 0 ? out[Math.min(out.length - 1, Math.floor(k * out.length))] : all[Math.min(all.length - 1, Math.floor(upto))], away = keys(now, [[from - .14, 1], [from, 0, "ease-in"], [struck + .3, 0], [struck + .42, 1, "ease-out"]]);
    // The fingers write: the tip runs along the strokes, the far end only drifts with the line.
    const tip = [HOLE[0] + at[0] / unit + away * .25, HOLE[3] - at[1] / 512 * H - away * .1, -.08 + away * .45], over = keys(now, [[13, .35], [GUESSES[0][2], .62], [14.5, .4], [GUESSES[1][2], .6], [15.7, .38], [GUESSES[2][2], .66]]), hand = [HOLE[0] + W * over + 2.6, -1.35 - 1.75, 3.3];
    return { top: holed, under: below, floor_: 2, depth: .1, slide: keys(now, [[from - .4, -1], [from - .16, 0, "ease-out"]]), tool: 3, tip, dir: tip.map((v, i) => hand[i] - v),
      eye: [middle + .35, -4.9, 3.3], look: [middle - .05, -1.32, 0], roll: .06, zoom: 1.95, lens: .13, lamp: [middle - 4.6, 2.2, 3], power: 1.22, bend: .35 };
  },
  rule: (t) => { const x = 7.4 + keys(t, [[0, 0], [.9, 0], [1.02, .1, "ease-out"], [1.5, .1], [1.62, .05, "ease-out"], [1.95, .05], [2.05, .07, "ease-out"]]); return { top: rule, stuff: 1, depth: .35, eye: [7.7, -6.6, 2.5], look: [7.6, -2.95, .1], roll: -.09, zoom: 2.2, lens: .13, tool: 2, tip: [x, -3.28, .02], dir: [.75, -.42, .75], lamp: [4.2, 1.6, 2.8], power: 1.3 }; },
  edges: (t) => { const y = keys(t, [[0, 0], [2.5, 5.2, "cubic-bezier(.3, 0, .7, 1)"]]) - 9; return { stuff: 2, depth: .5, eye: [4.4, y - 1.4, 3], look: [6, y, 0], roll: .22, zoom: 1.7, lens: .17, lamp: [.5, y + 2.5, 1.5], power: 2.1 }; },
  word: (t) => { const f = t + 24.5 - DROP, up = f < 0 ? 9 : keys(f, [[0, 2.6], [.17, 0, "ease-in"], [.25, .16, "ease-out"], [.34, 0, "ease-in"]]); return { top: scrap, depth: .1 + up * .8, eye: [6.3 + (f < 0 ? 40 : 0), -6.4, 9.6 + up], look: [6.26 + (f < 0 ? 40 : 0), -4.95, up], roll: .02 + up * .06, zoom: 1.95, lens: .16, focus: 0, bend: .3, lamp: [5.6, -2.2, 2.8], power: keys(t + 24.5, [[24, 1.5], [OUT, 1.5], [OUT + .5, 0, "ease-in"]]) }; },
};

stage.draw((time) => {
  const frame = Math.floor(time * fps + .01), t = frame / fps, two = Math.floor(frame / 2), shake = (n, m) => (hash(two * 3.7 + n) - .5) * m;
  g.clearRect(0, 0, 1920, 1080); g.fillStyle = g.strokeStyle = "#fff"; let slip = [0, 0, 0, 0];

  // The credits: dim and still, burnt out for two frames, bright, and slowly going.
  for (const [n, [job, name, from, to, [x, y], [u, v], burn, pull]] of CREDITS.entries()) {
    if (t < from || t >= to) continue;
    const since = t - burn, hot = since >= 0 && since < 2 / fps, seed = n * 10 + (hot ? 40 : since > .1 && since < .35 ? two % 3 : 0), jump = since >= .08 && since < .3;
    g.globalAlpha = since < 0 ? .38 : hot ? 1 : keys(since, [[.1, 1], [1.2, .8]]) * (t > to - .17 ? .45 : 1);
    const s = write(name, 0, 0, 74, n * 9 + 2 + (jump ? two % 2 : 0));
    stage.says(`${job} ${name}`, () => {
    g.save(); g.translate(jump ? shake(1, 14) : shake(1, 1.6), jump ? shake(2, 9) : shake(2, 1.6)); caps(job, x, y, 35, seed, hot ? 3 : 1); g.restore();
    g.save(); g.translate(u + shake(3, jump ? 10 : 1.4), v + shake(4, jump ? 12 : 1.4)); g.rotate(-.035 + n % 2 * .06); scratch(g, s, hot ? 15 : 4.6, n * 3 + two % 4, hot ? 5 : 3); if (hot) for (let i = 0; i < 16; i++) { const a = hash(i + n) * s.end; g.lineWidth = 3 + 4 * hash(i * 3); g.beginPath(); g.moveTo(a, -20); g.lineTo(a, 10 + 46 * hash(i * 7)); g.stroke(); } g.restore(); });
    if (pull && t >= pull && t < pull + 3 / fps - 1e-4) slip = [u - 20, u + s.end + 20, 1, (v - 18) / 1080];
  }

  // The title. The word it needs is a thing, and comes last.
  if (t >= TITLE && t < OUT + .5) {
    const big = t >= BIG && t < BIG + 4 / fps - 1e-4, first = t - TITLE, hot = first < 2 / fps || (t >= DROP + .17 && t < DROP + .17 + 2 / fps), after = t >= BIG;
    g.globalAlpha = keys(t, [[TITLE, 1], [TITLE + .8, .62], [BIG, 1, "steps(1)"], [DROP, .8], [DROP + .17, 1, "steps(1)"], [OUT, .92], [OUT + .4, 0]]);
    stage.says("THE NEXT", () => { g.save(); if (big) { g.translate(-900 + shake(5, 40), -1330); g.scale(3.1, 3.1); } else g.translate(shake(1, first < .3 ? 16 : 1.8), shake(2, first < .3 ? 10 : 1.8));
    caps("THE NEXT", 276, 590, 104, after ? 7 : 7 + two % 2, hot ? 3.4 : 1.6); g.restore(); });
  }

  // Two frames of scratched leader, dark enough not to flash.
  const lead_ = LEADER.find(([from]) => t >= from - 1e-4 && t < from + 2 / fps - 1e-4);
  if (lead_) { g.clearRect(0, 0, 1920, 1080); g.globalAlpha = .55; const s = write(lead_[1], 0, 0, 420, frame); g.save(); g.translate(960 - s.end / 2 + shake(8, 90), 700); g.rotate(.05); scratch(g, s, 11, frame, 5); g.restore(); g.globalAlpha = .3; for (let i = 0; i < 9; i++) { g.lineWidth = 1 + 3 * hash(frame + i); g.beginPath(); g.moveTo(hash(frame * 3 + i) * 1920, hash(i) * 1080); g.lineTo(hash(frame * 5 + i) * 1920, hash(i * 2 + 1) * 1080); g.stroke(); } }
  g.globalAlpha = 1;
  soft.clearRect(0, 0, 480, 270); soft.filter = "blur(5px)"; soft.drawImage(titles, 0, 0, 480, 270); soft.filter = "none"; shadow.clearRect(0, 0, 240, 135); shadow.filter = "blur(13px)"; for (let i = 0; i < 4; i++) shadow.drawImage(titles, 0, 0, 240, 135); shadow.filter = "none";

  const now = SHOTS.find(([from, to]) => t >= from - 1e-4 && t < to - 1e-4);
  if (now) shoot({ ...plain, ...shots[now[2]](t - now[0]), seed: frame % 211 });
  develop({ shot: now ? shot : NONE, titles, haze, dark, frame: frame % 997, light: now ? 1 : 0, red: now?.[2] === "edges" ? keys(t, [[21.75, 0], [21.75, .66]]) : 0, weave: [shake(6, 1.8), shake(7, 2.4)], slip });
});

// ---------------------------------------------------------------- what is said, and when

const IN = 8.0, OUT = 17.7;                    // the train goes in, the train comes out
const ASKED = "What do I say to Ada?";
// Each part of the answer: when it starts, seconds from word to word, its lines on the phone.
const ANSWER = [
  [4.7, .24, ["Say her name first."]],
  [6.5, .25, ["Then something small", "and true. The coat.", "The hair."]],
  [9.7, .27, ["Leave the eleven", "years for when you’re", "both sitting down."]],
  [14.6, .25, ["And if she opens", "her arms, stop", "talking."]],
];
const WAIT = { "stop": .45, "talking.": .66 };  // a breath before these
const BARS = [[0, 4], [8.5, 3], [9.1, 2], [9.8, 1], [10.6, 0], [18.5, 1], [18.75, 2], [19.0, 3]];
const MESSAGE = { at: 19.1, from: "Ada", text: "Platform 2. Same coat." };
const TYPE = [
  { from: -1, to: 3.6, x: 306, y: 176, size: 72, lines: ["Next stop, someone you", "haven’t seen in eleven years."] },
  { from: 22.3, to: 99, x: 306, y: 176, size: 72, lines: ["Stowaway"], bold: true },
  { from: 22.8, to: 99, x: 306, y: 254, size: 50, lines: ["An assistant that lives in your phone.", "The signal is for people."] },
];

// ---------------------------------------------------------------- small tools

const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * p) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => { p = clamp(p); return p * p * p * (p * (6 * p - 15) + 10); };
const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

// ---------------------------------------------------------------- the ride: how fast, how far

const SPEED = [[0, 25], [5, 21], [8, 13], [10, 9.5], [17, 9.5], [26, 5.5]];
const speed = (t) => { const n = Math.max(0, SPEED.findLastIndex(([at]) => t >= at)), [a, v] = SPEED[n], [b, w] = SPEED[Math.min(n + 1, SPEED.length - 1)]; return mix(v, w, b > a ? soft((t - a) / (b - a)) : 0); };
const WAY = [0]; for (let i = 0; i < 6000; i++) WAY.push(WAY[i] + speed((i + .5) / 200) / 200);
const way = (t) => { const x = Math.max(0, t) * 200, i = Math.min(5998, Math.floor(x)); return mix(WAY[i], WAY[i + 1], x - i); };
const MOUTH = way(IN), END = way(OUT) + .3, LAMPS = 12.5;           // where the tunnel is, and metres from lamp to lamp
const VIEW = 1.10, view = sheet(1920, 1080), sky = sheet(768, 512), drawView = stage.shader(view, LAND), drawSky = stage.shader(sky, LAND);

// ---------------------------------------------------------------- things that are drawn once: the table top, the book, the ticket, the plate

const wood = sheet(4096, 2304);
stage.shader(wood, `${NOISE}
    // Teak veneer under seventy years of varnish, cups and elbows. Lengths in metres.
    void main() {
      vec2 q = at * vec2(.80, .45); float bend = fbm(q * vec2(3., 9.)) * .05 + fbm(q * vec2(9., 30.)) * .006, y = q.y + bend;
      float ring = noise(vec2(q.x * 1.6, y * 190.)) * .5 + noise(vec2(q.x * 3., y * 430.)) * .3 + noise(vec2(q.x * 7., y * 1100.)) * .2, broad = noise(vec2(q.x * 1.1, y * 34.));
      float pore = smoothstep(.70, .86, noise(vec2(q.x * 150., q.y * 3300. + bend * 900.))) * smoothstep(.3, .7, ring);
      vec3 c = mix(vec3(.205, .088, .036), vec3(.080, .030, .014), smoothstep(.25, .72, ring * .7 + broad * .38)); c = mix(c, vec3(.27, .13, .058), smoothstep(.62, .85, broad) * .35); c *= 1. - .55 * pore;
      c *= .86 + .28 * fbm(q * 14.);
      for (int i = 0; i < 7; i++) { float j = float(i); vec2 m = vec2(.06 + .68 * hash(vec2(j, 1.)), .06 + .33 * hash(vec2(j, 2.))); if (i == 0) m = vec2(.305, .285); if (i == 1) m = vec2(.262, .345); float r = .031 + .006 * hash(vec2(j, 3.)), e = length(q - m) + (noise(q * 90. + j) - .5) * .002, w = smoothstep(.0022, .0003, abs(e - r)) * smoothstep(.3, .62, noise(q * 34. + j * 5.)); c = mix(c, c * 1.0 + vec3(.075, .060, .048), w * .55); }
      for (int i = 0; i < 46; i++) { float j = float(i), a = (hash(vec2(j, 13.)) - .5) * 2.4; vec2 m = vec2(hash(vec2(j, 11.)) * .8, hash(vec2(j, 12.)) * .45), u = q - m, w = vec2(cos(a), sin(a)); float along = dot(u, w), off = abs(dot(u, vec2(-w.y, w.x)) + along * along * (hash(vec2(j, 16.)) - .5) * 3.), l = .008 + .05 * hash(vec2(j, 14.)); c = mix(c, vec3(.24, .14, .085), smoothstep(.00028, .00006, off) * smoothstep(l, l * .5, abs(along)) * (.25 + .5 * hash(vec2(j, 15.)))); }
      float dust = smoothstep(.84, .90, noise(q * 1500.)) * smoothstep(.45, .7, noise(q * 60.)); c += vec3(.05, .042, .034) * dust;
      colour = vec4(sqrt(c), 1);
    }`)();
const paint2d = (w, h, how) => { const c = sheet(w, h), g = c.getContext("2d"); how(g, w, h); return c; };
const spaced = (g, text, x, y, gap) => { g.letterSpacing = gap + "px"; g.fillText(text, x, y); g.letterSpacing = "0px"; };
const cover = paint2d(1440, 912, (g, w, h) => {      // the spine is at the left, the book lies with its head to the right of us
  g.fillStyle = "#33594f"; g.fillRect(0, 0, w, h); g.fillStyle = "#e7d9bd"; g.save(); g.translate(w / 2, h / 2); g.textAlign = "center"; g.font = "600 118px 'Gill Sans'"; spaced(g, "THE LONG WAY", 0, -250, 10); g.fillRect(-560, -200, 1120, 6); g.restore();
  g.fillStyle = "#e2762b"; g.beginPath(); g.arc(1130, 640, 150, 0, 7); g.fill(); g.fillStyle = "#1e3a34"; g.fillRect(0, 700, w, 212); g.fillStyle = "#33594f"; for (let i = 0; i < 9; i++) g.fillRect(0, 720 + i * 22, w, 3 + i * .8);
});
const ticket = paint2d(1024, 680, (g, w, h) => {
  g.fillStyle = "#e9dcbd"; g.fillRect(0, 0, w, h); g.fillStyle = "#d9742c"; g.fillRect(0, 0, w, 118); g.fillStyle = "#e9dcbd"; g.font = "600 66px 'Gill Sans'"; spaced(g, "COAST LINE", 48, 82, 8);
  g.fillStyle = "#2a2622"; g.font = "400 44px 'Gill Sans'"; g.fillText("Single, second class", 48, 200); g.font = "600 104px 'Gill Sans'"; g.fillText("Saltby Sands", 48, 330); g.font = "400 44px 'Gill Sans'"; g.fillText("12 OCT    dep. 16.05    £ 9.40", 48, 420);
  g.fillRect(48, 470, w - 96, 3); g.font = "400 44px 'IBM Plex Mono'"; g.fillText("No. 0 4 1 7 2", 48, 560); for (let i = 0; i < 46; i++) if ((i * 7919) % 5 > 1) g.fillRect(560 + i * 9, 510, 3 + (i * 31) % 5, 110);
});
const plate = paint2d(1400, 160, (g, w, h) => { g.fillStyle = "#e8e2d2"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2c2a28"; g.lineWidth = 5; g.strokeRect(16, 16, w - 32, h - 32); g.fillStyle = "#2c2a28"; g.textAlign = "center"; g.font = "600 74px 'Gill Sans'"; spaced(g, "PLEASE DO NOT LEAN OUT", w / 2, 106, 14); });

// ---------------------------------------------------------------- the phone

const PW = 1080, PH = 2326, screen = sheet(PW, PH), g = screen.getContext("2d"), SERIF = "Iowan Old Style", SANS = "Gill Sans";
const PAPER = "#f6f0e4", INK = "#120e0b", ORANGE = "#d9622b";
const WORDS = [];                              // every word of the answer: line, place, time
{ let row = 0; ANSWER.forEach(([at, pace, lines], part) => { let t = at; lines.forEach((line, n) => { line.split(" ").forEach((text, i) => { t += WAIT[text] ?? 0; WORDS.push({ text, row, part, first: i === 0, at: Math.round(t * stage.fps) / stage.fps, wide: pace + (/[.,]$/.test(text) ? .14 : 0) }); t += pace + (/[.,]$/.test(text) ? .14 : 0); }); row++; }); }); }
const DONE = WORDS.at(-1).at + .15;
const bars = (t) => BARS.findLast(([at]) => t >= at)[1];
const round = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function phone(t) {
  g.reset(); g.fillStyle = PAPER; g.fillRect(0, 0, PW, PH); g.textBaseline = "alphabetic"; g.textAlign = "left";
  // The top line: the time, the bars, the battery.
  g.fillStyle = INK; g.font = `600 66px ${SANS}`; g.fillText(t < 12 ? "17:42" : "17:43", 96, 138);
  const has = bars(t); for (let i = 0; i < 4; i++) { const h = 26 + i * 18, x = 660 + i * 40; round(x, 138 - h, 29, h, 6); if (i < has) { g.fillStyle = INK; g.fill(); } else { g.fillStyle = "rgba(34,29,24,.24)"; g.fill(); } }
  g.strokeStyle = INK; g.lineWidth = 5; round(858, 82, 104, 54, 15); g.stroke(); g.fillStyle = INK; round(867, 91, 58, 36, 8); g.fill(); round(968, 98, 7, 22, 3); g.fill();
  // The question, and then the answer.
  g.font = `400 80px ${SANS}`; const ask = g.measureText(ASKED).width; g.fillStyle = "#e6dccb"; round(PW - 72 - ask - 88, 236, ask + 88, 142, 66); g.fill(); g.fillStyle = INK; g.fillText(ASKED, PW - 72 - ask - 44, 334);
  const SIZE = 95, LEAD = 124, TOP = 610; g.font = `400 ${SIZE}px "${SERIF}"`; let x = 0, pen = [84, TOP];
  for (const w of WORDS) {
    if (w.first) x = 84; const y = TOP + w.row * LEAD + w.part * 60, p = ramp(t, w.at - .001, w.at + .16);
    if (p > 0) { g.globalAlpha = .25 + .75 * p; g.fillStyle = g.strokeStyle = INK; g.lineWidth = 3; stage.says(w.text, () => { g.fillText(w.text, x, y); g.strokeText(w.text, x, y); }); pen = [x + g.measureText(w.text).width + 16, y]; }
    x += g.measureText(w.text + " ").width;
  }
  g.globalAlpha = 1;
  if (t < DONE && t > 3.9) { g.fillStyle = ORANGE; round(pen[0], pen[1] - 70, 14, 84, 7); g.fill(); }
  // Below: stop, while it writes; then it is your turn again.
  g.fillStyle = "#ebe2d2"; round(72, PH - 236, PW - 144, 150, 75); g.fill(); g.fillStyle = "rgba(34,29,24,.45)"; g.font = `400 64px ${SANS}`; g.fillText("Ask something else", 140, PH - 140);
  g.fillStyle = INK; g.beginPath(); g.arc(PW - 147, PH - 161, 54, 0, 7); g.fill(); g.fillStyle = PAPER; if (t < DONE && t > 3.9) { round(PW - 147 - 19, PH - 161 - 19, 38, 38, 6); g.fill(); } else { g.lineWidth = 10; g.lineCap = g.lineJoin = "round"; g.strokeStyle = PAPER; g.beginPath(); g.moveTo(PW - 147, PH - 137); g.lineTo(PW - 147, PH - 185); g.moveTo(PW - 169, PH - 164); g.lineTo(PW - 147, PH - 187); g.lineTo(PW - 125, PH - 164); g.stroke(); }
  // What the signal is for.
  const m = t - MESSAGE.at; if (m > 0) {
    const down = 1 - Math.exp(-9 * m) * Math.cos(9.5 * m), y = mix(-420, 176, down); g.save(); g.shadowColor = "rgba(60,40,20,.34)"; g.shadowBlur = 70; g.shadowOffsetY = 24; g.fillStyle = "#fffdf8"; round(40, y, PW - 80, 322, 72); g.fill(); g.restore();
    g.fillStyle = ORANGE; g.beginPath(); g.arc(134, y + 104, 50, 0, 7); g.fill(); g.fillStyle = "#fffdf8"; g.textAlign = "center"; g.font = `600 60px ${SANS}`; g.fillText("A", 134, y + 125); g.textAlign = "left"; g.fillStyle = INK; g.font = `600 78px ${SANS}`; g.fillText(MESSAGE.from, 214, y + 130); g.fillStyle = "rgba(34,29,24,.5)"; g.font = `400 58px ${SANS}`; g.textAlign = "right"; g.fillText("now", PW - 96, y + 126); g.textAlign = "left"; g.fillStyle = INK; g.font = `400 90px ${SANS}`; stage.says(MESSAGE.text, () => g.fillText(MESSAGE.text, 88, y + 254));
  }
}

// ---------------------------------------------------------------- inside: light worked out by chance

// Metres. The table top is at nought, the wall with the window at z = 0, and we sit at z = 1.
const seat = sheet(W, H), YAW = -.075, TILT = Math.asin(.0225 / .0975);
const shoot = stage.rays(seat, `
    uniform sampler2D view, sky, wood, screen, cover, ticket, plate;
    uniform vec3 eye, right, up, ahead, eye1, right1, up1, ahead1, mid, midR, midU, midA; uniform float tan2, tan21, tanM, focus, focus1, lens, time, bright, sun, fill, sway, spill, mirror; uniform vec3 lamp[2]; uniform vec2 power;
    const float PI = 3.14159265;
    ${NOISE}
    float rnd() { return chance(); }
    const vec2 WC = vec2(.10, .400), WH = vec2(.60, .345); const float WR = .075;      // the window
    const vec3 PC = vec3(.062, .0214, .2425), PH_ = vec3(.036, .004, .075);             // the phone
    const vec3 BC = vec3(.075, .011, .1650), BH = vec3(.089, .011, .0570);              // the book it leans on
    const vec3 GC = vec3(-.128, 0, .195); const float GR = .0345, GI = .0318, GT = .112, GB = .011, GW = .074;   // the glass
    const vec3 OC = vec3(.232, .0268, .205);                                            // the clementine
    const vec3 TC = vec3(-.100, .0007, .318), TH = vec3(.0425, .0006, .0282);           // the ticket
    const vec3 SUND = normalize(vec3(.30, .40, -1.));      // higher than the sun one sees, or the sill would keep it off the table
    struct Hit { float far; vec3 n; int is; vec3 q; };
    const int NONE = 0, TABLE = 1, PHONE = 2, BOOK = 3, GLASS = 4, FRUIT = 5, TICKET = 6, WALL = 7, FRAME = 8, RUBBER = 9, PANE = 10, CLOTH = 11, ROOM = 12, EDGE = 13;
    float sdr(vec2 p, vec2 h, float r) { vec2 q = abs(p) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    vec2 slope(vec2 p, vec2 h, float r) { vec2 q = abs(p) - h + r; return sign(p) * (min(q.x, q.y) > 0. ? normalize(q) : q.x > q.y ? vec2(1, 0) : vec2(0, 1)); }
    // From where to where a line is inside a rectangle with round corners.
    vec2 through(vec2 o, vec2 d, vec2 h, float r) {
      vec2 m = 1. / d, a = -m * o - abs(m) * h, b = -m * o + abs(m) * h; float f = max(a.x, a.y), g = min(b.x, b.y); if (f > g) return vec2(1e5, -1e5);
      vec2 p = o + d * f, k = h - r; float dd = dot(d, d);
      if (abs(p.x) > k.x && abs(p.y) > k.y) { vec2 c = o - sign(p) * k; float B = dot(c, d), D = B * B - dd * (dot(c, c) - r * r); if (D < 0.) return vec2(1e5, -1e5); f = (-B - sqrt(D)) / dd; }
      p = o + d * g; if (abs(p.x) > k.x && abs(p.y) > k.y) { vec2 c = o - sign(p) * k; float B = dot(c, d), D = B * B - dd * (dot(c, c) - r * r); if (D < 0.) return vec2(1e5, -1e5); g = (-B + sqrt(D)) / dd; }
      return vec2(f, g);
    }
    // A board with round corners: lies flat, y is its thickness. Its edges are a little round, too.
    void board(vec3 o, vec3 d, vec3 h, float r, float bevel, int is, mat3 turn, inout Hit hit) {
      vec2 s = through(o.xz, d.xz, h.xz, r); float m = 1. / d.y, a = -m * o.y - abs(m) * h.y, b = -m * o.y + abs(m) * h.y, f = max(s.x, a), g = min(s.y, b); if (f > g || f < 1e-5 || f > hit.far) return;
      vec3 p = o + d * f; vec2 e = slope(p.xz, h.xz, r); float in_ = -sdr(p.xz, h.xz, r); vec3 n;
      if (a > s.x) { n = vec3(0, -sign(d.y), 0); n = normalize(n + 1.2 * smoothstep(bevel, 0., in_) * vec3(e.x, 0, e.y)); } else { n = vec3(e.x, 0, e.y); n = normalize(n + 1.2 * smoothstep(h.y - bevel, h.y, abs(p.y)) * vec3(0, sign(p.y), 0)); }
      hit = Hit(f, transpose(turn) * n, is, p);
    }
    mat3 yaw(float a) { float c = cos(a), s = sin(a); return mat3(c, 0, -s, 0, 1, 0, s, 0, c); }
    const mat3 LEAN = mat3(1, 0, 0, 0, ${Math.cos(TILT)}, ${-Math.sin(TILT)}, 0, ${Math.sin(TILT)}, ${Math.cos(TILT)});
    float fold(vec2 p) { float x = p.x + .004 * sin(p.y * 5. + 1.) + sway * (.8 - p.y) ; return sin(x * 118. + 2.2 * sin(x * 31. + 1.) + .5 * sin(p.y * 4.)) * (.75 + .25 * sin(x * 47.)); }
    float dome(vec3 p, vec3 u) { float f = .0; vec3 q = u * 46.; for (int i = 0; i < 1; i++) f += noise(q.xy + 3.7 * q.z) + noise(q.yz * 1.1 + 2.9 * q.x + 5.); return f; }
    Hit meet(vec3 o, vec3 d, bool glassToo) {
      Hit hit = Hit(1e4, vec3(0), NONE, vec3(0)); float f; vec3 p;
      board(o - vec3(.02, -.011, .20), d, vec3(.385, .011, .222), .055, .003, TABLE, mat3(1), hit);
      { mat3 r = LEAN * yaw(${YAW}); board(r * (o - PC), r * d, PH_, .0115, .0016, PHONE, r, hit); }
      { mat3 r = yaw(.05); board(r * (o - BC), r * d, BH, .0025, .0012, BOOK, r, hit); }
      { mat3 r = yaw(.42); board(r * (o - TC), r * d, TH, .0025, .0002, TICKET, r, hit); }
      { vec3 s = vec3(1, 1.13, 1), c = (o - OC) * s, e = d * s; float A = dot(e, e), B = dot(c, e), D = B * B - A * (dot(c, c) - .00092); if (D > 0.) { f = (-B - sqrt(D)) / A; if (f > 1e-5 && f < hit.far) { p = c + e * f; hit = Hit(f, normalize(p * s), FRUIT, p / .0303); } } }
      if (glassToo) {                                // outer wall, inner wall, water, floor
        vec3 c = o - GC; float A = dot(d.xz, d.xz), B = dot(c.xz, d.xz);
        for (int i = 0; i < 2; i++) { float r = i == 0 ? GR : GI, D = B * B - A * (dot(c.xz, c.xz) - r * r); if (D < 0.) continue; D = sqrt(D); for (int j = 0; j < 2; j++) { f = (-B + (j == 0 ? -D : D)) / A; if (f < 2e-5 || f > hit.far) continue; p = c + d * f; if (p.y < (i == 0 ? .0003 : GB) || p.y > GT) continue; hit = Hit(f, vec3(p.xz / r, 0).xzy, GLASS, p); } }
        for (int i = 0; i < 4; i++) { float y = i == 0 ? .0003 : i == 1 ? GB : i == 2 ? GW : GT; f = (y - c.y) / d.y; if (f < 2e-5 || f > hit.far) continue; p = c + d * f; float r = length(p.xz); if (r > GR || (i > 0 && i < 3 && r > GI) || (i == 3 && r < GI)) continue; vec3 n = vec3(0, 1, 0);
          if (i == 2) { float k = cos(r * 900. - time * 55.) * .010 + cos(r * 520. - time * 31.) * .008; n = normalize(vec3(p.xz / max(r, 1e-4) * (k - .55 * smoothstep(.0035, 0., GI - r)), 1.).xzy); }
          if (i == 3) n = normalize(vec3(p.xz / r * (r - (GR + GI) * .5) / (GR - GI) * 2.4, 1.).xzy); if (i == 1) n = normalize(vec3(p.xz * 7., 1.).xzy); hit = Hit(f, n, GLASS, p); }
      }
      // The curtain: walk through the slab it hangs in.
      if (abs(d.z) > 1e-4) { float a = (.078 - o.z) / d.z, b = (.022 - o.z) / d.z; if (a > b) { float s = a; a = b; b = s; } a = max(a, 1e-4); b = min(b, hit.far); if (a < b) { vec3 q = o + d * a, r = o + d * b; if (min(q.x, r.x) < -.425 && max(q.x, r.x) > -1.05) {
        float t0 = a, was = o.z + d.z * a - .05 - .022 * fold(q.xy); for (int i = 1; i <= 14; i++) { float t1 = mix(a, b, float(i) / 14.); p = o + d * t1; float now = p.z - .05 - .022 * fold(p.xy); if (was * now < 0.) { float t2 = mix(t0, t1, was / (was - now)); p = o + d * t2; if (p.x < -.43 - .006 * fold(p.yx * .3) && p.x > -1. && p.y > .012) { const float E = .0007; vec3 n = normalize(vec3(.022 * (fold(p.xy - vec2(E, 0)) - fold(p.xy + vec2(E, 0))) / (2. * E), 0, 1)); if (dot(n, d) > 0.) n = -n; hit = Hit(t2, n, CLOTH, p); } break; } t0 = t1; was = now; } } } }
      // The wall, and the hole in it.
      if (d.z < 0. && o.z > -.02) {
        float z = .009; f = (z - o.z) / d.z; p = o + d * f; float e = sdr(p.xy - WC, WH, WR);
        if (f > 1e-5 && f < hit.far && e > .004 && e < .030) { vec2 s = slope(p.xy - WC, WH, WR); float u = (e - .017) / .013; hit = Hit(f, normalize(vec3(s * (u * .22 + .9 * smoothstep(.72, 1., abs(u)) * sign(u)), 1)), FRAME, vec3(p.xy, e)); }
        f = (.0 - o.z) / d.z; p = o + d * f; e = sdr(p.xy - WC, WH, WR);
        if (f > 1e-5 && f < hit.far) {
          if (e > .004) hit = Hit(f, vec3(0, 0, 1), WALL, vec3(p.xy, e));
          else { f = (-.017 - o.z) / d.z; vec3 q = o + d * f; float k = sdr(q.xy - WC, WH, WR); if (k < -.005) { if (f < hit.far) hit = Hit(f, vec3(0, 0, 1), PANE, q); } else { vec2 s = slope(p.xy - WC, WH, WR); float u = clamp((e + .005) / .009, 0., 1.); hit = Hit(f, normalize(vec3(-s * (1. - u * 1.4), .5)), RUBBER, q); } }
        }
      }
      if (d.z > 0.) { f = (1.62 - o.z) / d.z; if (f < hit.far) hit = Hit(f, vec3(0, 0, -1), ROOM, o + d * f); }
      if (d.y > 0.) { f = (1.45 - o.y) / d.y; if (f < hit.far) hit = Hit(f, vec3(0, -1, 0), EDGE, o + d * f); }
      return hit;
    }
    vec3 open_(vec4 c) { return c.rgb * c.rgb * 4.; }
    vec3 far_(vec3 d, float lod) { vec2 q = d.xy / -d.z; return open_(textureLod(sky, vec2(q.x / 3. + .5, .75 - q.y * .5), lod)); }
    vec3 straight(vec3 d, vec2 bend) { vec2 s = vec2(dot(d, midR), -dot(d, midU)) / (dot(d, midA) * tanM * ${VIEW.toFixed(3)}) / vec2(1.77778, 1) + bend; return open_(textureLod(view, s * .5 + .5, 0.)); }
    vec3 shown(vec3 q, float lod, out float glassOnly) {      // the phone's face
      vec2 a = vec2(.0338, .0728); float e = sdr(q.xz, a, .0093); if (lod < -.5) { glassOnly = 0.; return vec3(bright * step(e, .0009)); } glassOnly = smoothstep(-.00008, .00008, e); vec3 c = textureLod(screen, q.xz / (a * 2.) + .5, lod).rgb; return c * c * bright * (1. - glassOnly);
    }
    // How much gets past: things stop light, the glass of water gathers it into a line.
    vec3 past(vec3 p, vec3 l, float far_) {
      Hit h = meet(p, l, false); if (h.far < far_ && h.is != PANE) return vec3(0); vec3 v = vec3(1);
      vec2 c = p.xz - GC.xz, k = l.xz; float a = dot(k, k), b = dot(c, k), f = -b / a; if (f > 0. && f < far_) { float off = length(c + k * f) / GR, y = p.y + l.y * f; if (off < 1. && y < GT && y > 0.) { bool wet = y < GW; v *= wet ? .30 + 2.6 * exp(-off * off * 14.) + .5 * smoothstep(.86, .93, off) * smoothstep(1., .95, off) : .80 - .45 * smoothstep(.8, 1., off); } }
      return v;
    }
    vec3 falls(vec3 p, vec3 n, bool all) {
      vec3 sum = vec3(0), s = p + n * 2e-4; 
      { vec3 w = vec3(WC + WH * (vec2(rnd(), rnd()) * 2. - 1.) * .97, -.004), l = w - s; float r2 = dot(l, l); l /= sqrt(r2); float c = dot(n, l) * -l.z; if (c > 0. && dot(n, l) > 0.) { vec3 e = far_(l, 4.) * min(c / r2, 14.) * (4. * WH.x * WH.y / PI) * fill; if (e.r > .0004) sum += e * past(s, l, sqrt(r2) - .012); } }
      if (bright > .01) { vec2 u = vec2(rnd(), rnd()) * 2. - 1.; mat3 r = transpose(LEAN * yaw(${YAW})); vec3 w = PC + r * vec3(u.x * .033, .0045, u.y * .072), l = w - s; float r2 = dot(l, l); l /= sqrt(r2); float c = dot(n, l), k = dot(r * vec3(0, 1, 0), -l); if (c > 0. && k > 0.) { vec3 e = textureLod(screen, u * .5 + .5, 7.).rgb; e *= e * bright * min(c * k / r2, 160.) * .0095 / PI * spill; sum += e * past(s, l, sqrt(r2) - .003); } }
      if (sun > .001) { vec3 l = normalize(SUND + .016 * (vec3(rnd(), rnd(), rnd()) - .5)); float c = dot(n, l); if (c > 0.) { vec3 w = s - l * (s.z / l.z); if (sdr(w.xy - WC, WH, WR) < -.004) sum += vec3(1., .50, .20) * sun * c * past(s, l, 50.); } }
      if (power.x + power.y > .001) { int i = rnd() * (power.x + power.y) < power.x ? 0 : 1; vec3 w = lamp[i] + .05 * (vec3(rnd(), rnd(), rnd()) - .5), l = w - s; float r2 = dot(l, l); l /= sqrt(r2); float c = dot(n, l); if (c > 0. && l.z < 0.) { vec3 q = s - l * (s.z / l.z); if (sdr(q.xy - WC, WH, WR) < -.004) sum += vec3(1., .54, .19) * (power.x + power.y) * c / r2 * past(s, l, 50.); } }
      return sum;
    }
    // What a thing is made of: its own colour, how it leans, how it shines.
    vec3 stuff(inout Hit h, vec3 p, float px, out float shine, out float rough) {
      shine = 0.; rough = .2;
      if (h.is == TABLE) {
        vec2 q = p.xz - vec2(.02, .20); float e = -sdr(q, vec2(.385, .222), .055);
        if (e < .0085 || h.n.y < .6) { shine = 6.; rough = .22; float w = noise(p.xz * 900.); return vec3(.42, .40, .36) * (.75 + .3 * w); }
        if (e < .0095) return vec3(.01);
        vec3 c = textureLod(wood, (q + vec2(.40, .225)) / vec2(.80, .45), clamp(log2(px / .000196), 0., 7.)).rgb; c *= c; float wear = fbm(q * vec2(16., 22.) + 3.), t = noise(q * 700.);
        h.n = normalize(h.n + .012 * vec3(noise(q * vec2(40., 160.)) - .5, 0, noise(q * vec2(40., 160.) + 9.) - .5)); shine = 1.; rough = .085 + .05 * wear + .02 * t; return c;
      }
      if (h.is == PHONE) { shine = 5.; rough = .12; return h.q.y > .0036 ? vec3(.012) : vec3(.30, .29, .28); }
      if (h.is == BOOK) {
        if (h.q.y > .0098) { vec2 u = h.q.xz / (BH.xz * 2.) + .5; vec3 c = textureLod(cover, u, clamp(log2(px / .000124), 0., 7.)).rgb; c = pow(c, vec3(2.2)); float e = -sdr(h.q.xz, BH.xz, .0025), w = fbm(h.q.xz * 260.); c = mix(c, vec3(.55, .48, .38), smoothstep(.0022, .0004, e + (w - .5) * .003) * .8); h.n = normalize(h.n + .10 * vec3(noise(h.q.xz * 2600.) - .5, 0, noise(h.q.xz * 2600. + 7.) - .5) + .5 * smoothstep(.0008, 0., abs(h.q.x + .081)) * vec3(1, 0, 0)); shine = .8; rough = .30; return c * (.9 + .2 * w); }
        if (abs(h.q.y) > .0098) return vec3(.05, .12, .10);
        if (h.q.x < -.0885) return vec3(.04, .10, .085); float l = noise(vec2(h.q.y * 5200., (h.q.x + h.q.z) * 18.)); return vec3(.60, .50, .36) * (.55 + .45 * l);
      }
      if (h.is == FRUIT) {
        vec3 u = normalize(h.q); float a = atan(u.z, u.x), top = u.y > 0. ? length(u.xz) : 9.; vec2 m = vec2(a * 11., u.y * 26.); vec2 i = floor(m), k = fract(m) - .5; k -= (vec2(hash(i), hash(i + 9.)) - .5) * .5; float pit = smoothstep(.34, .0, length(k)); vec3 across = normalize(vec3(-u.z, 0, u.x));
        h.n = normalize(h.n - .30 * pit * (across * k.x + vec3(0, 1, 0) * k.y) * 2. + .05 * vec3(noise(m * 2.) - .5, 0, noise(m * 2. + 5.) - .5)); shine = .9; rough = .26; vec3 c = mix(vec3(.80, .26, .025), vec3(.90, .36, .04), noise(vec2(a * 1.5, u.y * 3.))) * (1. - .14 * pit);
        float star = top / (.115 + .04 * cos(a * 5.)); if (star < 1.) { c = vec3(.13, .15, .045); shine = 0.; } else c = mix(c, vec3(.45, .30, .05), smoothstep(.4, .13, top) * .6); return c;
      }
      if (h.is == TICKET) { vec3 c = textureLod(ticket, h.q.xz / (TH.xz * 2.) + .5, clamp(log2(px / .000083), 0., 6.)).rgb; c = pow(c, vec3(2.2)); float w = noise(h.q.xz * 2300.); if (length(h.q.xz - vec2(.031, -.004)) < .0032) return vec3(.05, .025, .014); h.n = normalize(h.n + .07 * vec3(w - .5, 0, noise(h.q.xz * 2300. + 5.) - .5)); return c * (.92 + .1 * w); }
      if (h.is == WALL) {
        vec2 q = p.xy; float v = fbm(q * vec2(7., 9.)), g = noise(q * vec2(900., 900.)); vec3 c = vec3(.40, .385, .30) * (.88 + .2 * (v - .4)); c *= 1. - .35 * smoothstep(.05, .0, q.y) * fbm(q * vec2(40., 12.)); h.n = normalize(h.n + .05 * vec3(g - .5, noise(q * 900. + 4.) - .5, 0)); shine = .7; rough = .22;
        vec2 u = (q - vec2(-.245, .0125)) / vec2(.070, .0080); if (abs(u.x) < 1. && abs(u.y) < 1.) { c = textureLod(plate, vec2(u.x, -u.y) * .5 + .5, clamp(log2(px / .000109), 0., 6.)).rgb; c = pow(c, vec3(2.2)); shine = 1.; } else if (abs(u.x) < 1.02 && abs(u.y) < 1.2) c *= .35; return c;
      }
      if (h.is == FRAME) { vec2 s = slope(p.xy - WC, WH, WR), al = vec2(-s.y, s.x); float along = dot(p.xy, al), w = noise(vec2(h.q.z * 5000., along * 22.)); h.n = normalize(h.n + .10 * vec3(s * (w - .5), 0)); shine = 7.; rough = .17; vec3 c = vec3(.36, .36, .35);
        float cell = mod(along + .06, .15) - .075; vec2 k = vec2(cell, h.q.z - .017); float r = length(k); if (r < .0046) { c *= .8; if (abs(k.x * .8 + k.y * .6) < .0006) c = vec3(.02); if (r > .0039) c *= .3; } return c; }
      if (h.is == RUBBER) { shine = .6; rough = .3; return vec3(.018); }
      if (h.is == CLOTH) { vec2 q = p.xy; float w = noise(q * vec2(2600., 700.)) * .5 + noise(q * vec2(700., 2600.)) * .5; h.n = normalize(h.n + .35 * vec3(noise(q * 2300.) - .5, noise(q * 2300. + 8.) - .5, 0)); vec3 c = mix(vec3(.030, .068, .060), vec3(.052, .105, .090), w); float band = smoothstep(.0045, .0035, abs(q.y - .052)) + smoothstep(.0018, .0012, abs(q.y - .062)); return mix(c, vec3(.46, .30, .12), band * .8); }
      if (h.is == ROOM) { // the seat across from the window, with a white cloth where heads go
        float u = p.x - .06, s = smoothstep(.012, 0., abs(sdr(vec2(u, p.y - .30), vec2(.24, .42), .09))), in_ = step(sdr(vec2(u, p.y - .30), vec2(.24, .42), .09), 0.); vec3 c = mix(vec3(.035, .030, .026), vec3(.045, .085, .075) * (.7 + .3 * sin(u * 150.)), in_); c = mix(c, vec3(.55, .50, .42), step(sdr(vec2(u, p.y - .58), vec2(.15, .10), .012), 0.)); return c * (1. - .6 * s); }
      return vec3(.12, .11, .10);
    }
    float px_;                                       // metres to a pixel at one metre
    // What another ray sees when it leaves a surface, in one look.
    vec3 glance(vec3 o, vec3 d, bool lights) {
      Hit h = meet(o, d, false); if (h.is == NONE) return vec3(0); vec3 p = o + d * h.far; float a, b;
      if (h.is == PANE) return lights ? far_(d, 1.5) * .9 : vec3(0);
      if (h.is == PHONE && h.q.y > .0036) return lights ? shown(h.q, 3., a) : vec3(0);
      vec3 c = stuff(h, p, h.far * px_ + .0006, a, b); return c * min(falls(p, h.n, false), vec3(6.));
    }
    // Drops on the outside of the pane: the ride drives them back, in jerks. xy bends what is behind, z darkens.
    vec3 drops(vec2 p) {
      vec3 sum = vec3(0);
      for (int s = 0; s < 3; s++) {
        float size = s == 0 ? .060 : s == 1 ? .034 : .019, k = float(s) * 17.; vec2 g = p / size; g.y += .10 * g.x; float row = floor(g.y), h = hash(vec2(row, k)); float ride = time * (.16 + .5 * h) / (size * 26.) * (s == 2 ? .0 : 1.); ride += .35 * sin(ride * 5. + h * 20.) * (s == 2 ? 0. : 1.); g.x += ride + h * 40.;
        vec2 i = vec2(floor(g.x), row), f = fract(g) - .5; float a = hash(i + k + 3.); if (a > (s == 2 ? .30 : .26)) continue; vec2 c = (vec2(hash(i + k + 1.), hash(i + k + 2.)) - .5) * vec2(.3, .55), u = f - c; float r = (.05 + .10 * hash(i + k + 5.)); u.x *= u.x > 0. && s < 2 ? .55 : 1.; float e = length(u) / r;
        if (e < 1.) sum += vec3(-u / r * (.5 + e * e), smoothstep(.55, 1., e)); 
        else if (s < 2 && u.x > 0. && abs(u.y) < r * .42) sum.xy += vec2(0, u.y / r) * .07 * smoothstep(.5, .1, u.x) ;
      }
      return sum;
    }
    void ray() {
      float t = rnd(); vec3 E = mix(eye, eye1, t), R = mix(right, right1, t), U = mix(up, up1, t), A = mix(ahead, ahead1, t); float T2 = mix(tan2, tan21, t), F = mix(focus, focus1, t); px_ = T2 * 2. / 1080.;
      vec2 s = (at + (vec2(rnd(), rnd()) + vec2(rnd(), rnd()) - 1.) * .7 / vec2(1920, 1080)) * 2. - 1.; vec3 d = normalize(A + R * s.x * T2 * 1.77778 - U * s.y * T2);
      vec3 to = E + d * F / dot(d, A); float a = rnd() * 6.2832, r = sqrt(rnd()) * lens; vec3 o = E + R * cos(a) * r + U * sin(a) * r; d = normalize(to - o);
      vec3 tint = vec3(1); Hit h; bool bent = false, back = false; float way_ = 0.;
      for (int i = 0; i < 9; i++) {
        h = meet(o, d, true); way_ += h.far; vec3 p = o + d * h.far;
        if (h.is == PANE && !back) {                 // the world behind the pane, and then on, into the room it mirrors
          vec3 b = bent ? vec3(0) : drops(h.q.xy), v = bent ? far_(d, 0.) : straight(d, b.xy * .16); v *= 1. - .55 * b.z;
          // Two panes, and each gives a little of the room back; fingers and rain have left their film on them.
          float f = .035 + .965 * pow(1. + d.z, 5.); f = 2. * f / (1. + f); float grime = fbm(h.q.xy * vec2(9., 5.)) * .6 + .4 * noise(h.q.xy * vec2(60., 14.) + h.q.x * 20.);
          glow += tint * (v * (1. - f) * .97 + far_(vec3(0, .12, -1), 7.) * .035 * grime + sun * vec3(1., .5, .2) * .006 * grime);
          if (bent) return; back = true; tint *= f * mirror; d.z = -d.z; o = p + vec3(0, 0, 1e-4); continue;
        }
        if (h.is != GLASS) break; if (!bent) { far = way_; facing = h.n; }
        #define MEDIUM(P) (length((P).xz) > GR || (P).y > GT || (P).y < .0003 ? 1. : length((P).xz) < GI && (P).y > GB ? ((P).y < GW ? 1.333 : 1.) : 1.5)
        vec3 q = h.q; float n1 = MEDIUM(q - d * 6e-5), n2 = MEDIUM(q + d * 6e-5), e = n1 / n2; vec3 n = dot(h.n, d) > 0. ? -h.n : h.n; float c = -dot(n, d), k = 1. - e * e * (1. - c * c), f0 = (n1 - n2) / (n1 + n2); f0 *= f0; float fr = k < 0. ? 1. : f0 + (1. - f0) * pow(1. - (n1 > n2 ? sqrt(max(k, 0.)) : c), 5.);
        if (!bent && !back && fr < .9) { glow += fr * min(glance(p + n * 1e-4, reflect(d, n), true), vec3(3.)); tint *= 1. - fr; if (n1 != n2) d = refract(d, n, e); }
        else if (rnd() < fr) d = reflect(d, n); else if (n1 != n2) d = refract(d, n, e);
        d = normalize(d); o = p + d * 3e-5; bent = true; tint *= vec3(.985, .995, .99);
      }
      if (h.is == GLASS || h.is == NONE || h.is == PANE) { glow += tint * .004; return; }
      vec3 p = o + d * h.far; if (!bent) { far = h.far; facing = h.n; }
      float shine, rough; bool lit = h.is == PHONE && h.q.y > .0036; vec3 c = stuff(h, p, way_ * px_, shine, rough); if (!bent) facing = h.n;
      if (lit) { float rim; vec3 own = shown(h.q, clamp(log2(way_ * px_ / .0000626) - .7, 0., 6.), rim); if (!bent && !back) own = shown(h.q, -1., rim); /* its words are put on later, sharp: see develop */ glow += tint * own; hint = dot(own, vec3(.33)); shine = 1.; rough = .006; c = vec3(.004); }
      paint = c * tint; vec3 got = falls(p, h.n, true) + far_(vec3(0, .22, -1), 7.) * fill * .055 * (1. + .5 * h.n.z + .3 * h.n.y) + vec3(1., .93, .80) * bright * spill * .0075 * (1. + .8 * h.n.y) / (1. + 9. * dot(p - PC, p - PC) * 4.);
      { float u = rnd() * 6.2832, v = rnd() * 2. - 1.; vec3 l = normalize(h.n + .999 * vec3(sqrt(1. - v * v) * vec2(cos(u), sin(u)), v)); got += min(glance(p + h.n * 2e-4, l, false), vec3(2.)); }
      if (h.is == FRUIT) got += .035 * falls(p, -h.n, true); 
      light = min(got, vec3(12.));
      if (shine > 0.) { vec3 n = normalize(h.n + rough * (vec3(rnd() + rnd(), rnd() + rnd(), rnd() + rnd()) - 1.)), q = reflect(d, n); if (dot(q, h.n) > 0.) { float f = .04 * shine + (1. - .04 * shine) * pow(1. - max(0., dot(-d, n)), 5.) * (rough > .1 ? .5 : 1.); vec3 m = glance(p + h.n * 2e-4, q, true); if (sun > .01) { float k = max(0., dot(q, SUND)); vec3 w = p - SUND * (p.z / SUND.z); if (sdr(w.xy - WC, WH, WR) < -.004) m += vec3(1., .5, .2) * sun * min(.42, .0040 / (.002 + rough * rough)) * exp((k - 1.) / (.002 + rough * rough)) * past(p + h.n * 2e-4, SUND, 50.); } glow += tint * min(f * m * 1.7, vec3(3.)); } }
    }
    uniform float exposure; vec3 finish(vec3 seen) { return sqrt(clamp(seen * exposure / 6., 0., 1.)) + (hash(gl_FragCoord.xy + fract(time) * 77.) - .5) / 255.; }`);

// ---------------------------------------------------------------- the camera's end: glow, words, tone, grain

const words = sheet(W, H), ink = words.getContext("2d");
const develop = stage.shader(document.querySelector("#film"), `
    uniform sampler2D seat, words, screen; uniform float frame, lens; uniform vec3 eye, right, up, ahead, eye1, right1, up1, ahead1; uniform vec2 tan2, focus; ${NOISE}
    // The face of the phone, met by a few rays through the same lens in the same shutter.
    const mat3 LEAN = mat3(1, 0, 0, 0, ${Math.cos(TILT)}, ${-Math.sin(TILT)}, 0, ${Math.sin(TILT)}, ${Math.cos(TILT)});
    vec3 face() {
      float c = cos(${YAW}), s_ = sin(${YAW}); mat3 M = LEAN * mat3(c, 0, -s_, 0, 1, 0, s_, 0, c); vec3 sum = vec3(0); const int N = 16; vec2 fx = vec2(1) / vec2(1920, 1080);
      for (int i = 0; i < N; i++) {
        float t = (float(i) + .5) / float(N), a = float(i) * 2.399, r = sqrt(fract(float(i) * .618 + .3)) * lens; vec2 j = (vec2(fract(float(i) * .7549), fract(float(i) * .5698)) - .5) * 1.15;
        vec3 E = mix(eye, eye1, t), R = mix(right, right1, t), U = mix(up, up1, t), A = mix(ahead, ahead1, t); float T = mix(tan2.x, tan2.y, t); vec2 s = (at + j * fx) * 2. - 1.;
        vec3 d = normalize(A + R * s.x * T * 1.77778 - U * s.y * T), to = E + d * mix(focus.x, focus.y, t) / dot(d, A), o = E + R * cos(a) * r + U * sin(a) * r; d = M * normalize(to - o); o = M * (o - vec3(.062, .0214, .2425)); vec3 q = o + d * (.004 - o.y) / d.y; vec2 uv = q.xz / vec2(.0676, .1456) + .5;
        vec2 k = abs(q.xz) - vec2(.0338, .0728) + .0093; float e = length(max(k, 0.)) + min(max(k.x, k.y), 0.) - .0093;
        if (e > 0. && e < .0016) sum += vec3(.012); else if (e <= 0.) { vec3 c = textureLod(screen, uv, clamp(log2(length(q - o) * T * 2. / 1080. / .0000626) - .9, 0., 6.)).rgb; sum += c * c; } else sum += vec3(1);
      }
      return sum / float(N);
    }
    vec3 of(vec2 p, float l) { vec3 c = textureLod(seat, p, l).rgb; return c * c * 6.; }
    vec3 tone(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    void main() {
      vec2 px = at * vec2(1920, 1080), c = at - .5; vec3 v = of(at, 0.) * pow(face(), vec3(1.6));                  // thin strokes lose ink in a lens; this gives it back
      vec3 wide = vec3(0); float all = 0.; for (int i = 0; i < 12; i++) { float a = float(i) * 2.399, r = sqrt(float(i) + .5) / 3.46; vec2 o = vec2(cos(a), sin(a)) * r * vec2(.5625, 1.); wide += of(at + o * .055, 4.5) + .6 * of(at + o * .16, 6.); all += 1.6; }
      v = mix(v, wide / all * vec3(1.12, .98, .85), .06); v *= 1. - .85 * dot(c, c);
      v = tone(v); v = pow(v, vec3(1. / 2.2)); v = mix(vec3(dot(v, vec3(.3, .59, .11))), v, .90);
      vec4 w = texture(words, at); v = v * (1. - w.a) + w.rgb;
      float s = frame * 7.13, g = noise(px * .62 + hash(vec2(s, 1.)) * 900.) + noise(px * .62 + hash(vec2(s, 2.)) * 900. + 400.) + hash(px + s) * .5 - 1.25, l = dot(v, vec3(.3, .59, .11));
      v += g * (.022 + .075 * l * (1. - l)); v = mix(vec3(.030, .029, .033), vec3(.975, .965, .945), v); colour = vec4(v, 1);
    }`);
function type(t) {
  ink.clearRect(0, 0, W, H); ink.textBaseline = "alphabetic";
  for (const line of TYPE) {
    const p = soft(ramp(t, line.from, line.from + .5)) * (1 - soft(ramp(t, line.to - .4, line.to))); if (p <= 0) continue;
    ink.globalAlpha = p; ink.fillStyle = "#f4ecdd"; ink.font = `${line.bold ? 600 : 400} ${line.size}px "${SANS}"`; line.lines.forEach((text, i) => stage.says(text, () => ink.fillText(text, line.x, line.y + i * line.size * 1.22)));
  }
  ink.globalAlpha = 1;
}

// ---------------------------------------------------------------- where we look

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
// Eye, what it looks at, how high the lens sees in degrees, how far it is sharp.
const OUTWARD = { eye: [.03, .285, 1.03], to: [.03, .222, 0], wide: 40, far: .95, lens: .0016 }, DOWN = { eye: [-.012, .262, .545], to: [-.012, .010, .238], wide: 23, far: .398, lens: .0014 };
const GLASS = { eye: [.045, .345, .735], to: [.045, .065, 0], wide: 38, far: .62, lens: .0022 };
const near = (a, k) => ({ ...a, eye: mix(a.eye, a.to, k), far: a.far - k * Math.hypot(...a.eye.map((x, i) => x - a.to[i])) });
// Quick moves: a slow one lets the phone, the sill, the sea and the reeds pass as four separate flashes in a second.
const LOOKS = [[0, OUTWARD], [3.3, near(OUTWARD, .035)], [4.35, DOWN, soft], [10.7, near(DOWN, .02)], [11.6, GLASS, soft], [13.6, near(GLASS, .03)], [14.5, near(DOWN, .02), soft], [21.0, near(DOWN, .05)], [22.0, OUTWARD, soft], [27.7, near(OUTWARD, .04)]];
const EXPOSE = [[0, .84], [3.4, .84], [4.4, 1.35], [8.4, 1.4], [9.8, 1.75], [17.65, 1.75], [17.85, 2.5], [19.3, 1.05], [21.0, 1.05], [22.3, .74], [26, .74]];
function camera(t) {
  const a = stage.keys(t, LOOKS), far = stage.keys(t - .12, LOOKS).far, s = way(t);
  // The train: under a pixel, quick up and down, slow from side to side.
  const shake = [.00010 * Math.sin(s * 2.1) + .00006 * Math.sin(t * 61), .00013 * Math.sin(t * 73 + 1) + .00011 * Math.sin(s * 3.3), 0], ahead = unit(a.to.map((x, i) => x + shake[i] * 1.6 - a.eye[i])), right = unit(cross(ahead, [.0012 * Math.sin(s * .21), 1, 0])), up = cross(right, ahead);
  return { eye: a.eye.map((x, i) => x + shake[i]), ahead, right, up, tan2: Math.tan(a.wide * Math.PI / 360), focus: far, lens: a.lens };
}

// ---------------------------------------------------------------- frame by frame

let once = { wood, cover, ticket, plate };
stage.draw((t) => {
  const a = camera(t), m = camera(t + .25 / stage.fps), b = camera(t + .5 / stage.fps), s = way(t), dark = t > IN - .5 && t < OUT + .2;
  const land = { way: s, blur: speed(t) * .5 / stage.fps, time: t, mouth: MOUTH, end: END, lamps: LAMPS };
  drawView({ ...land, eye: m.eye, right: m.right, up: m.up, ahead: m.ahead, tan2: m.tan2 * VIEW, wide: m.tan2 * 2 / 1080 });
  drawSky({ ...land, eye: [.05, .1, .25], right: [1, 0, 0], up: [0, 1, 0], ahead: [0, 0, -1], tan2: 0, wide: 1 / 250 });
  phone(t); type(t);
  // The two lamps of the tunnel that are nearest, as we meet them.
  const n = Math.round((s - MOUTH) / LAMPS - .5), lamp = [n, n + ((s - MOUTH) / LAMPS - .5 > n ? 1 : -1)].map((i) => [MOUTH + (i + .5) * LAMPS - s, .50, -1.36, MOUTH + (i + .5) * LAMPS]), power = lamp.map((l) => dark && l[3] > MOUTH && l[3] < END - 10 ? 8 : 0);
  const sun = stage.keys(t, [[0, 5], [21.0, 5], [22.3, 6.8]]) * soft(ramp(t, OUT + .02, OUT + .35));
  shoot({ ...once, view, sky, screen, eye: a.eye, right: a.right, up: a.up, ahead: a.ahead, eye1: b.eye, right1: b.right, up1: b.up, ahead1: b.ahead, mid: m.eye, midR: m.right, midU: m.up, midA: m.ahead, tan2: a.tan2, tan21: b.tan2, tanM: m.tan2, focus: a.focus, focus1: b.focus, lens: a.lens,
    time: t, bright: stage.keys(t, [[0, 1.35], [3.4, 1.35], [4.4, 1.0], [8, 1.0], [10, .72], [17.7, .72], [18.4, 1.45], [21.0, 1.45], [22.3, 1.9], [26, 1.9]]), sun, fill: stage.keys(t, [[0, 9.5], [3.4, 9.5], [4.4, 9], [8, 9], [9, 7], [21.0, 7], [22.3, 9.5], [26, 9.5]]), spill: stage.keys(t, [[0, 2.3], [8, 2.3], [10, 13], [17.7, 13], [18.4, 2]]), mirror: stage.keys(t, [[0, 1.2], [8, 1.2], [9, 5], [17.6, 5], [17.9, 1.2]]), sway: .004 * Math.sin(s * .31) + .002 * Math.sin(t * 5), lamp: lamp.map((l) => l.slice(0, 3)), power, exposure: stage.keys(t, EXPOSE) });
  once = null;
  develop({ seat, words, screen, frame: Math.floor(t * stage.fps + .01), eye: a.eye, right: a.right, up: a.up, ahead: a.ahead, eye1: b.eye, right1: b.right, up1: b.up, ahead1: b.ahead, tan2: [a.tan2, b.tan2], focus: [a.focus, b.focus], lens: a.lens });
});

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * p) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => p * p * (3 - 2 * p);

// ---------------------------------------------------------------- what happens, and when

const PRESS = 9.6, LIVE = 9.7, BUZZ = 12.3, TOLD = 13.6, HOME = 15.9, NIGHT = 18.6, BROKE = 19.1, BACK = 19.9, MONDAY = 21.4, ASKS = 21.9, NAME = 23.5;
// Each doubt is a comment behind the command: `keys` is when each letter of it is struck, `gone` when each is taken back.
const DOUBTS = [{ at: 1.9, off: 3.4, text: "  # it’s friday" }, { at: 3.95, off: 5.8, text: "  # Ida’s on a plane" }, { at: 6.3, off: 7.95, text: "  # remember March" }];
{ let s = 3; const any = () => (s = s * 16807 % 2147483647) / 2147483647; for (const d of DOUBTS) { let t = d.at; d.keys = [...d.text].map((c) => t += .03 + .05 * any() + (c === " " ? .02 : 0)); d.gone = [...d.text].map((_, i) => d.off + i * .02); } }
const LOG = [
  { at: -1, text: "fri 16:58  v412 built. tests passed." },
  { at: -1, text: "$ dull deploy", typed: true },
  { at: LIVE, text: "fri 16:59  v412 is live." },
  { at: TOLD, text: "fri 17:00  nothing happened.", loud: true },
  { at: BROKE, text: "sat 03:12  v412 broke. v411 is back." },
  { at: BACK, text: "sat 03:13  nothing happened.", loud: true },
  { at: MONDAY, text: "mon 09:00  still nothing.", loud: true },
];
const PHONE = [{ from: BUZZ, to: HOME, who: "Mum", says: ["Fish or pasta?"] }, { from: ASKS, to: 99, who: "Ida", says: ["Landed. How", "did Friday go?"] }];
// Where the lens is sharp: 0 on the key, 1 on the screens behind it.
const FOCUS = [[0, 0], [1.1, 0], [1.7, 1], [8.3, 1], [8.9, 0], [TOLD - .4, 0], [TOLD + .1, 1], [HOME - 1 / 30, 1], [HOME, 0], [NIGHT, 0], [NIGHT + .5, 1], [MONDAY - 1 / 30, 1], [MONDAY, 0], [MONDAY + .2, 0], [MONDAY + .7, 1]];
const track = (keys, t) => { let i = keys.findLastIndex((k) => t >= k[0] - 1e-4); if (i < 0) return keys[0][1]; const a = keys[i], b = keys[i + 1]; return b ? mix(a[1], b[1], soft(ramp(t, a[0], b[0]))) : a[1]; };

// ---------------------------------------------------------------- what is printed on the keys, and what has settled there

const PER = 200, BOARD = [-9.4, -4.9, 11.8, 9.8], print = new OffscreenCanvas(BOARD[2] * PER, BOARD[3] * PER), U = 1.905, RIGHT = 2.143;
{
  const c = print.getContext("2d"); c.scale(PER, PER); c.translate(-BOARD[0], -BOARD[1]);
  let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  c.fillStyle = "#000"; c.fillRect(BOARD[0], BOARD[1], BOARD[2], BOARD[3]); c.globalCompositeOperation = "lighter"; c.fillStyle = "#f00";
  const text = (words, x, z, size, align = "center") => { c.save(); c.translate(x, z); c.scale(size / 100, size / 100); c.font = `400 100px "Helvetica Neue"`; c.textAlign = align; c.fillText(words, 0, 0); c.restore(); };
  const row = (r, first, wide, names) => { let x = RIGHT; names.forEach((n, i) => { const w = (i ? wide : first) * U; if (Array.isArray(n)) { text(n[0], x - w / 2 - .3, r * U - .06, .36); text(n[1], x - w / 2 - .3, r * U + .42, .36); } else if (n.length === 1) text(n, x - w / 2 - .3, r * U + .1, .5); else text(n, x - w + .5, r * U + .36, .33, "left"); x -= w; }); };
  row(-2, 2, 1, ["delete", ["+", "="], ["_", "–"], [")", "0"], ["(", "9"], ["*", "8"]]);
  row(-1, 1.5, 1, [["|", "\\"], ["}", "]"], ["{", "["], "P", "O", "I"]);
  row(0, 2.25, 1, ["", ["\"", "’"], [":", ";"], "L", "K", "J"]);
  row(1, 2.75, 1, ["shift", ["?", "/"], [">", "."], ["<", ","], "M"]);
  text("return", RIGHT - 2.25 * U + .52, .42, .5, "left");
  c.strokeStyle = "#f00"; c.lineWidth = .042; c.lineJoin = "miter"; c.beginPath(); c.moveTo(1.55, -.22); c.lineTo(1.55, .2); c.lineTo(.98, .2); c.moveTo(1.14, .04); c.lineTo(.98, .2); c.lineTo(1.14, .36); c.stroke();
  // Dust in green: specks of many sizes and a few hairs.
  for (let i = 0; i < 5200; i++) { const r = .003 + .013 * rnd() ** 5; c.fillStyle = `rgb(0 ${120 + 135 * rnd()} 0)`; c.beginPath(); c.ellipse(BOARD[0] + rnd() * BOARD[2], BOARD[1] + rnd() * BOARD[3], r * (1 + rnd()), r, rnd() * 3, 0, 7); c.fill(); }
  c.lineCap = "round"; for (let i = 0; i < 70; i++) { const x = BOARD[0] + rnd() * BOARD[2], y = BOARD[1] + rnd() * BOARD[3], a = rnd() * 6.3, l = .06 + .25 * rnd() ** 2, k = (rnd() - .5) * .2; c.strokeStyle = `rgb(0 ${90 + 90 * rnd()} 0)`; c.lineWidth = .004 + .003 * rnd(); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * .5 - Math.sin(a) * k, y + Math.sin(a) * l * .5 + Math.cos(a) * k, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
}

// ---------------------------------------------------------------- the two screens

const GLASS = [-10.2, .35, 14.0, 9.0], SCALE = 180, text = new OffscreenCanvas(GLASS[2] * SCALE, GLASS[3] * SCALE), g = text.getContext("2d");
const SIZE = .56 * SCALE, LEAD = .82 * SCALE, MONO = `"IBM Plex Mono"`;
function terminal(t) {
  g.fillStyle = "#000"; g.fillRect(0, 0, text.width, text.height); g.textBaseline = "alphabetic"; g.font = `400 ${SIZE}px ${MONO}`; const em = g.measureText("0").width, x = 1.15 * SCALE;
  if (t >= NAME) {
    stage.says("Dull.", () => { g.fillStyle = "#fff"; g.font = `500 ${2.75 * SCALE}px "Helvetica Neue"`; g.letterSpacing = `${-.1 * SCALE}px`; g.fillText("Dull.", x - .1 * SCALE, 7.0 * SCALE); g.letterSpacing = "0px"; });
    stage.says("Deploys that undo themselves.", () => { g.font = `400 ${SIZE}px ${MONO}`; g.fillStyle = "#cfcfcf"; g.fillText("Deploys that undo themselves.", x, 8.25 * SCALE); });
    return;
  }
  const lines = LOG.filter((l) => t >= l.at); let y = (GLASS[3] - .62) * SCALE - (lines.length - 1 + (t >= LIVE ? 1 : 0)) * LEAD;
  lines.forEach((l, i) => {
    let words = l.text;
    const doubt = l.typed && DOUBTS.find((d) => t >= d.at && t < d.off + .5);
    g.fillStyle = l.loud ? "#fff" : i ? "#d6d6d6" : "#8c8c8c";
    stage.says(words, () => { if (/^\w\w\w \d/.test(words)) { g.fillStyle = "#8c8c8c"; g.fillText(words.slice(0, 9), x, y); g.fillStyle = l.loud ? "#fff" : i ? "#d6d6d6" : "#8c8c8c"; g.fillText(words.slice(11), x + 11 * em, y); } else g.fillText(words, x, y); });
    if (l.typed) {
      let n = 0; if (doubt) { n = doubt.keys.filter((k) => k <= t).length - doubt.gone.filter((k) => k <= t).length; }
      const said = doubt ? doubt.text.slice(0, n) : ""; g.fillStyle = "#e8b36a"; if (said.trim()) stage.says(doubt.text.trim(), () => g.fillText(said, x + words.length * em, y));
      if (t < LIVE && (n || t % 1.06 < .56)) { g.fillStyle = "#fff"; g.fillRect(x + (words.length + n) * em + (n ? .06 * em : .4 * em), y - SIZE * .76, em * .86, SIZE); }
    }
    y += LEAD;
  });
  // While the tool is watching there is only the caret, in step with the clock on the wall.
  if (t >= LIVE) { const back = t >= TOLD; g.fillStyle = "#d6d6d6"; if (back) g.fillText("$", x, y); if ((t - PRESS) % 1 < .5) { g.fillStyle = "#fff"; g.fillRect(x + (back ? 2 * em : 0), y - SIZE * .76, em * .86, SIZE); } }
}
const HAND = [6.2, 14], face = new OffscreenCanvas(HAND[0] * SCALE, HAND[1] * SCALE), f = face.getContext("2d");
function phone(t) {
  f.fillStyle = "#000"; f.fillRect(0, 0, face.width, face.height); const m = PHONE.find((m) => t >= m.from && t < m.to); if (!m) return 0;
  const on = soft(ramp(t, m.from, m.from + .12)); f.globalAlpha = on;
  const sky = f.createLinearGradient(0, 0, 0, face.height); sky.addColorStop(0, "#33434f"); sky.addColorStop(1, "#141b22"); f.fillStyle = sky; f.fillRect(0, 0, face.width, face.height);
  const y = (m.says.length > 1 ? 9.0 : 9.75) * SCALE, h = (m.says.length > 1 ? 2.75 : 2.1) * SCALE; f.fillStyle = "#eef1f2"; f.beginPath(); f.roundRect(.32 * SCALE, y, (HAND[0] - .64) * SCALE, h, .42 * SCALE); f.fill();
  stage.says(m.who, () => { f.fillStyle = "#1a1e22"; f.font = `700 ${.58 * SCALE}px "Helvetica Neue"`; f.fillText(m.who, .72 * SCALE, y + .82 * SCALE); });
  stage.says(m.says.join(" "), () => { f.font = `400 ${.6 * SCALE}px "Helvetica Neue"`; m.says.forEach((s, i) => f.fillText(s, .72 * SCALE, y + (1.58 + i * .7) * SCALE)); });
  f.globalAlpha = 1; return on;
}
const lit = new OffscreenCanvas(1920, 1080), trace = stage.rays(lit, `
    uniform sampler2D print; uniform vec3 eye, right, up, ahead; uniform float tan2, focus, lens, press, ring;
    uniform vec3 sun, sunlight, sky, room, call, note; uniform vec4 blind; uniform vec3 finger; uniform float there;
    const float PI = 3.14159265, U = ${U}, RIGHT = ${RIGHT}, DESK = -1.7, TOP = 1.62, WALL = -13.5;
    ${NOISE}
    const float FIRST[5] = float[5](2., 1.5, 2.25, 2.75, 1.25), NEXT[5] = float[5](1., 1., 1., 1., 1.25), HIGH[5] = float[5](1.2, 1.02, .94, .96, .98), TILT[5] = float[5](.16, .09, .03, -.06, -.1);
    float rect(vec2 p, vec2 h, float r) { vec2 q = abs(p) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    float both(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return max(a, b) + h * h * k * .25; }
    // Which key a point belongs to: its row, its middle, its width in units.
    vec4 key(vec3 p) { float r = clamp(floor(p.z / U + .5), -2., 2.); int i = int(r) + 2; float s = (RIGHT - p.x) / U, a = FIRST[i], b = NEXT[i]; return s < a ? vec4(r, RIGHT - .5 * a * U, a, 0) : vec4(r, RIGHT - (a + (floor((s - a) / b) + .5) * b) * U, b, 1. + floor((s - a) / b)); }
    float map(vec3 p) {
      // The case: a tray with a round edge.
      float body = length(max(vec3(p.x - 2.62, abs(p.y + .55) - 1.1, abs(p.z) - 5.2) + .16, 0.)) + min(max(max(p.x - 2.62, abs(p.y + .55) - 1.1), abs(p.z) - 5.2) + .16, 0.) - .16;
      float well = max(max(p.x - 2.21, abs(p.z) - 4.82), .02 - p.y); float d = both(body, -well, .05);
      if (p.x > 3.2) return d;
      vec4 k = key(p); int i = int(k.x) + 2; bool it = k.x == 0. && k.w == 0.; float n = hash(k.xw + 3.), lx = p.x - k.y, lz = p.z - k.x * U, y = p.y + (it ? press * .32 : 0.) - .02 * n, wide = k.z * .5 * U;
      float t = clamp(y / HIGH[i], 0., 1.3); vec2 h = vec2(wide - .055, U * .5 - .055) - vec2(.29, .25) * t * (.55 + .45 * t); float side = rect(vec2(lx, lz + .05 * t), h, mix(.09, .30, t)) * .95;
      // The dish: flat along a wide key, and it rises at both ends.
      float e = max(0., abs(lx) - (wide - 1.0)) / .72, top = HIGH[i] - TILT[i] * lz + .115 * e * e + .02 * lz * lz - (it ? .03 * exp(-(lx * lx) * .5) : 0.);
      float cap = both(side, (y - top) * .97, .12);
      float next = min(k.w == 0. && lx > 0. ? 9. : wide - abs(lx), k.x == -2. && lz < 0. || k.x == 2. && lz > 0. ? 9. : U * .5 - abs(lz)) + .045;
      return min(d, min(cap, max(next, .045)));
    }
    float march(vec3 o, vec3 d, float most) {
      float t = 1e-3; if (o.y > TOP) { if (d.y >= 0.) return 1e5; t = (TOP - o.y) / d.y; } if (o.x > 2.7) { if (d.x >= 0.) return 1e5; t = max(t, (2.7 - o.x) / d.x); }
      for (int i = 0; i < 72 && t < most; i++) { vec3 p = o + d * t; if (p.y > TOP && d.y > 0. || p.y < DESK || p.x > 2.75 && d.x > 0. || p.x < -14. || p.z < -5.6 && d.z < 0.) return 1e5; float h = map(p); if (h < .0008 + t * .00006) return t; t += h * .92; } return 1e5;
    }
    vec3 slope(vec3 p) { const vec2 e = vec2(1, -1) * .004; return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx)); }

    vec3 around(vec3 n) { float a = chance() * 2. * PI, z = chance() * 2. - 1.; return normalize(n + vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z) * .999); }
    // What comes from the room itself: a window on the right, and little else.
    const vec3 PANE = normalize(vec3(.88, .42, -.12));
    vec3 hall(vec3 d) { return room * (.55 + .45 * d.y) + sky * smoothstep(.45, .8, dot(d, PANE)); }
    vec3 window(vec3 p, vec3 n) {      // the sky in that window, asked for by name: found by luck it would leave specks
      float z = 1. - .55 * chance(), a = chance() * 2. * PI, r = sqrt(1. - z * z); vec3 s = normalize(cross(PANE, vec3(0, 0, 1))), l = PANE * z + r * (cos(a) * s + sin(a) * cross(PANE, s)); float c = dot(n, l) * smoothstep(.45, .8, z);
      return c > .001 && march(p + n * .012, l, 40.) > 1e4 ? sky * c * 1.1 : vec3(0);
    }
    // The sun through a blind: slats lie across it, and the sill cuts it off from below.
    float through(vec3 p) {
      vec2 h = normalize(sun.xz); float s = -dot(p.xz, h), v = p.y + s * sun.y / length(sun.xz), u = dot(p.xz, vec2(-h.y, h.x)); float w = fract(v / blind.x + blind.y), gap = blind.z, e = .11;
      float slat = smoothstep(0., e, w) * smoothstep(gap + e, gap, w); float sill = smoothstep(blind.w - .1, blind.w + .25, v);
      float hand = 1.; if (finger.z > .001) { vec2 q = vec2(u - finger.x, v - finger.y); float l = length(vec2(min(q.x, 0.), q.y)) - .75 - .10 * clamp(q.x, 0., 6.); hand = 1. - finger.z * smoothstep(.3, -.25, l); }
      return slat * sill * hand;
    }
    vec3 daylight(vec3 p, vec3 n) { float c = dot(n, sun), w = c > 0. ? through(p) : 0.; if (w < .002) return vec3(0); vec3 l = normalize(sun + .009 * around(vec3(0, .001, 0))); return march(p + n * .012, l, 60.) < 1e4 ? vec3(0) : sunlight * c * w; }
    const float LEAN = .10;
    vec3 lamps(vec3 p, vec3 n) {
      vec3 sum = vec3(0);
      if (call.g > .001) { float a = chance(), b = chance(); vec3 q = vec3(4.1 + 6.2 * a, DESK + .3 + 11. * b, -12.4 - LEAN * 11. * b), l = q - p; float r = dot(l, l); l /= sqrt(r); float c = dot(n, l) * max(0., -l.z); if (c > 0. && march(p + n * .012, l, 40.) > 1e4) sum += call * c * 68. / (PI * r); }
      if (note.g > .0001) { vec3 q = vec3(-8.6 + 10. * chance(), 3. + 4. * chance(), WALL), l = q - p; float r = dot(l, l); l /= sqrt(r); float c = dot(n, l) * max(0., -l.z); if (c > 0. && march(p + n * .012, l, 40.) > 1e4) sum += note * c * 40. / (PI * r); }
      return sum;
    }
    // How each stuff looks: its colour, how smooth it is, and what bends its surface.
    vec3 wood(vec3 p, inout vec3 n, out float smooth_) {
      vec2 q = p.zx + vec2(3.1, 40.); float bend = fbm(q * vec2(.35, .07)) * 5., r = q.x * 1.5 + bend, line = fract(r), late = smoothstep(.1, .85, line) * smoothstep(1., .92, line), pore = smoothstep(.62, .75, noise(q * vec2(46., 3.2))) * (.4 + .6 * late), fine = noise(q * vec2(120., 5.));
      vec3 c = mix(vec3(.26, .135, .07), vec3(.13, .062, .032), late * .75 + .25 * (fbm(q * vec2(.6, .2)) - .3)); c *= 1. - .55 * pore; c *= .86 + .28 * fine; n = normalize(n + vec3(0, 0, .10 * (fine - .5) + .16 * (noise(q * vec2(46., 3.2) + vec2(.4, 0)) - noise(q * vec2(46., 3.2) - vec2(.4, 0))))); smooth_ = .5 * (1. - pore);
      if (ring > 0.) { float d = length(p.xz - vec2(5.75, -7.7)) + (noise(p.xz * 3.) - .5) * .07, a = atan(p.z + 7.7, p.x - 5.75), m = smoothstep(.17, .05, abs(d - 2.15)) * (.40 + .65 * noise(vec2(a * 3., 1.))) + .55 * smoothstep(.045, .0, abs(d - 2.29)) * smoothstep(.3, .6, noise(vec2(a * 5., 4.))) + .10 * smoothstep(2.2, 1.9, d); c *= mix(vec3(1), vec3(.30, .19, .13), ring * min(m, 1.)); }
      return c;
    }
    vec3 plastic(vec3 p, inout vec3 n, float off, out float smooth_) {
      vec4 k = key(p); bool cap = map(p) < .02 && p.x < 2.16 && abs(p.z) < 4.8 && p.y > .1, it = cap && k.x == 0. && k.w == 0.; vec3 l = textureLod(print, (p.xz - vec2(${BOARD[0]}, ${BOARD[1]})) / vec2(${BOARD[2]}, ${BOARD[3]}), max(0., log2(off * ${PER}. * .7))).rgb; float flat_ = smoothstep(.75, .95, n.y);
      vec2 q = abs(n.y) > .6 ? p.xz : abs(n.x) > .6 ? p.zy : p.xy; float lx = p.x - k.y, lz = p.z - k.x * U;
      // Sand-blasted all over, and polished where the finger lands.
      float rub = cap ? flat_ * exp(-pow(lx / (it ? 1.0 : .5), 2.) - pow((lz - .05) / .42, 2.)) * (.65 + .5 * fbm(p.xz * 5.)) : 0.; float grit = (1. - .75 * min(rub, 1.));
      n = normalize(n + grit * (.11 * (vec3(noise(q * 95.), noise(q * 95. + 31.), noise(q * 95. + 67.)) - .5) + .075 * (vec3(noise(q * 42. + 5.), noise(q * 42. + 81.), noise(q * 42. + 17.)) - .5)));
      vec3 c = it ? vec3(.74, .67, .53) : cap ? vec3(.052, .050, .050) : vec3(.085, .080, .078); smooth_ = mix(.16, .62, min(rub, 1.));
      c *= 1. - .12 * (fbm(q * 3.) - .4) - (it ? .10 * smoothstep(.25, .0, p.y) : 0.);
      if (it) { c = mix(c, vec3(.60, .47, .30), .35 * rub); c *= 1. - .3 * smoothstep(.5, .1, p.y) * noise(q * vec2(9., 3.)); }
      if (cap) { float gone = smoothstep(.38, .70, fbm(mat2(.8, .6, -.6, .8) * p.xz * 17.) + .22 * rub * fbm(p.xz * 7. + 2.)), ink = l.r * flat_ * (1. - (it ? .75 : .4) * gone * (it ? .55 : .5)); c = mix(c, it ? vec3(.055, .05, .047) : vec3(.42, .40, .36), ink); }
      float shade = it ? textureLod(print, (p.xz + sun.xz * .016 - vec2(${BOARD[0]}, ${BOARD[1]})) / vec2(${BOARD[2]}, ${BOARD[3]}), max(0., log2(off * ${PER}. * .7))).g : 0.; c *= 1. - .85 * shade * flat_ * (1. - .7 * min(rub, 1.)); float dust = l.g * smoothstep(.35, .9, n.y) * (cap ? 1. - .8 * min(rub, 1.) : 1.6); c = mix(c, it ? vec3(.95, .9, .8) : vec3(.62, .56, .48), min(dust, 1.) * .75); if (!cap && p.y < .1) c = mix(c, vec3(.2, .18, .16), .35 * fbm(p.xz * 7.));
      return c;
    }

    int nth = 0; float spin_, step_;
    void ray() {
      if (nth == 0) { spin_ = chance(); step_ = chance(); }
      vec2 s = (at + (vec2(chance(), chance()) + vec2(chance(), chance()) - 1.) * .7 / vec2(1920, 1080)) * 2. - 1.; vec3 d = normalize(ahead + right * s.x * tan2 * 16. / 9. - up * s.y * tan2), to = eye + d * focus / dot(d, ahead);
      float a = (float(nth) * .381966 + spin_) * 2. * PI, r = sqrt(fract(float(nth) * .7548777 + step_)) * lens; nth++; vec3 o = eye + right * cos(a) * r + up * sin(a) * r; d = normalize(to - o);
      float most = 1e4; int is = 0; vec3 n = vec3(0, 1, 0);
      float f = (DESK - o.y) / d.y; if (f > 0.) { most = f; is = 1; }
      f = (WALL - o.z) / d.z; vec3 p = o + d * f; if (f > 0. && f < most && p.x < 3.7 && p.y > -.55) { most = f; is = 2; n = vec3(0, 0, 1); }
      // The phone leans back a little.
      { vec3 pn = normalize(vec3(0, LEAN, 1)); float g = dot(vec3(0, DESK, -12.4) - o, pn) / dot(d, pn); p = o + d * g; if (g > 0. && g < most && rect(vec2(p.x - 7.2, (p.y - DESK) - 7.3), vec2(3.2, 7.3), .9) < 0. && there > .5) { most = g; is = 4; n = pn; } }
      f = march(o, d, most); if (f < most) { most = f; is = 3; n = slope(o + d * f); }
      if (most > 400.) { glow = room * .22 + sky * .015; far = 90.; facing = vec3(0, 0, 1); return; }
      p = o + d * most; far = most; facing = n; vec3 n0 = n; float shiny = 0.; vec3 c, extra = vec3(0);
      if (is == 1) { if (p.z < -30.) { glow = room * .2; return; } c = wood(p, n, shiny); }
      else if (is == 3) c = plastic(p, n, lens * abs(dot(p - eye, ahead) - focus) / focus, shiny);
      else if (is == 2) { bool frame_ = p.y < .25 || p.x > 3.56; c = frame_ ? vec3(.05) : vec3(.006); shiny = frame_ ? .3 : .55; }
      else { float e = rect(vec2(p.x - 7.2, (p.y - DESK) - 7.3), vec2(3.2, 7.3), .9); c = e > -.1 ? vec3(.34, .33, .32) : vec3(.006); shiny = e > -.1 ? .8 : .5; if (e > -.1) { n = normalize(n + (abs(p.x - 7.2) > 2.6 ? vec3(p.x < 7.2 ? -.8 : .8, 0, 0) : vec3(0, -.8, 0))); n0 = n; } }
      // Far out of focus there are no surfaces left, only light: then all that is cleaned is one.
      float deep = dot(p - eye, ahead), blur = lens * abs(deep - focus) / focus * 540. / (tan2 * deep); if (blur > 7.) { far = is == 2 || is == 4 ? 24. : is == 1 ? 19.5 : key(p).x == 0. && key(p).w == 0. ? 22.6 : 21.; facing = vec3(0, 1, 0); }
      // The grain of a surface goes into its paint, where nothing smooths it: how much more or less light each grain takes.
      float sunny = through(p) * smoothstep(-.05, .1, dot(n0, sun)) * min(1., sunlight.r); vec3 fill = normalize(vec3(.7, .7, .2)); c *= clamp(mix((dot(n, fill) + .4) / (dot(n0, fill) + .4), (dot(n, sun) + .10) / (dot(n0, sun) + .10), sunny), .45, 1.7); n = n0;
      hint = through(p) * max(0., dot(n, sun)) * dot(sunlight, vec3(.33)) + .02 * dot(c, vec3(.33)); if (blur > 7.) hint *= .1;
      vec3 got = daylight(p, n) + lamps(p, n) + window(p, n), l = around(n), from = p + n * .012; float g = march(from, l, 30.);
      if (g < 1e4) { vec3 q = from + l * g, m = slope(q); float w; vec3 b = key(q).x == 0. && key(q).w == 0. ? vec3(.7, .62, .48) : vec3(.06); got += b * (daylight(q, m) + .35 * hall(m)); }
      else if (l.y < 0.) { vec3 q = from + l * (DESK - from.y) / l.y; got += vec3(.2, .11, .06) * (daylight(q, vec3(0, 1, 0)) + hall(vec3(0, 1, 0)) * .6); } else got += room * (.55 + .45 * l.y);
      // Gloss: the lamp in the grain of the surface, and the room.
      vec3 h = normalize(sun - d); float rough = mix(.5, .2, shiny), a2 = rough * rough * rough * rough, nh = max(0., dot(n, h)), nd = nh * nh * (a2 - 1.) + 1., fr = .04 + .96 * pow(1. - max(0., dot(h, sun)), 5.); vec3 day = daylight(p, n);
      extra += day * min(6., a2 / (PI * nd * nd) * fr * .5); vec3 rr = reflect(d, normalize(n + (1. - shiny) * .35 * around(vec3(0, .001, 0)))); float fe = (.035 + .5 * pow(1. - max(0., dot(-d, n)), 5.)) * (.3 + 1.1 * shiny);
      if (rr.y > 0. || is == 2) { vec3 e = hall(rr); float z = (-12.4 - p.z) / rr.z; vec3 q = p + rr * z; if (rr.z < 0. && z > 0. && there > .5 && abs(q.x - 7.2) < 3.1 && q.y > DESK && q.y < 13.) e = call * (.12 + 2.2 * smoothstep(3., 2.6, abs(q.x - 7.2)) * smoothstep(1.4, 1., abs(q.y - 2.2))); if (march(from, rr, 30.) < 1e4) e = vec3(0); extra += fe * e; }
      light = got; paint = c; glow = extra; float over = max(light.r * paint.r, glow.r); if (over > 5.) { light *= 5. / over; glow *= 5. / over; }
    }
    vec3 finish(vec3 v) { float g = hash(at * vec2(1920, 1080) + 7.); return sqrt(clamp(v / 4., 0., 1.)) + (g - .5) / 255.; }`, { many: 20 });

// ---------------------------------------------------------------- the camera: screens seen through the lens, glow, tone, grain

const develop = stage.shader(document.querySelector("#film"), `${NOISE}
    uniform sampler2D lit, text, face; uniform vec3 eye, right, up, ahead; uniform float tan2, focus, lens, seed; uniform float there;
    vec3 seen(sampler2D s, vec2 uv, vec2 r, float px) {      // a picture out of focus: sixty points spread evenly over the open lens
      vec3 sum = vec3(0); if (any(lessThan(uv, -r)) || any(greaterThan(uv, 1. + r))) return sum; float lod = max(0., log2(px / 3.2)), turn = hash(at * 1920. + 3.) * 6.28;
      for (int i = 0; i < 60; i++) { float k = float(i), q = sqrt((k + .5) / 60.), a = k * 2.39996 + turn; vec2 p = uv + r * q * vec2(cos(a), sin(a)); if (p == clamp(p, 0., 1.)) sum += pow(textureLod(s, p, lod).rgb, vec3(2.2)); } return sum / 60.;
    }
    void main() {
      vec2 px = at * vec2(1920, 1080), s = at * 2. - 1.; vec3 d = normalize(ahead + right * s.x * tan2 * 16. / 9. - up * s.y * tan2);
      // What is far out of focus is still a little sandy: smooth it by a fifth of its own blur, as deep as the tops of the keys lie there.
      float deep = min((.9 - eye.y) / min(d.y, -.001), (-13.5 - eye.z) / d.z) * dot(d, ahead), soft_ = min(6.5, .24 * lens * abs(deep - focus) / focus * 540. / (tan2 * deep)); vec3 v = vec3(0);
      for (int i = 0; i < 20; i++) { float q = sqrt((float(i) + .5) / 20.), a = float(i) * 2.39996; vec3 b = textureLod(lit, at + soft_ * q * vec2(cos(a), sin(a)) / vec2(1920, 1080), soft_ > 2. ? 1. : 0.).rgb; v += b * b * .2; } vec3 glow = vec3(0); for (int i = 3; i < 8; i++) { vec3 b = textureLod(lit, at, float(i)).rgb; glow += b * b * 4.; }
      float z = (-13.5 - eye.z) / d.z; vec3 p = eye + d * z; float far = z * dot(d, ahead), r = max(.004, lens * abs(far - focus) / focus); vec2 size = vec2(${GLASS[2]}, ${GLASS[3]});
      vec3 w = seen(text, vec2(p.x - ${GLASS[0].toFixed(2)}, ${(GLASS[1] + GLASS[3]).toFixed(2)} - p.y) / size, r / size, r * ${SCALE}.);
      vec3 pn = normalize(vec3(0, .10, 1)); z = dot(vec3(0, -1.7, -12.4) - eye, pn) / dot(d, pn); p = eye + d * z; far = z * dot(d, ahead); r = max(.004, lens * abs(far - focus) / focus); size = vec2(${HAND[0]}, ${HAND[1]}); vec2 u = vec2(p.x - 4.1, ${HAND[1]}. + .12 - (p.y + 1.7)) / size;
      vec3 h = there > .5 ? seen(face, u, r / size, r * ${SCALE}.) : vec3(0);
      v += w * vec3(.80, .78, .74) + h * 1.05 + (glow / 5.) * .10;
      vec2 c = at - .5; v *= 1. - .85 * dot(c, c);
      v = v * (2.51 * v + .03) / (v * (2.43 * v + .59) + .14); v = pow(clamp(v, 0., 1.), vec3(1. / 2.2)); float l = dot(v, vec3(.3, .59, .11)); v = mix(vec3(l), v, .84);
      float g = hash(px * .73 + seed * 91.7) + hash(floor(px / 2.) + seed * 37.1) - 1.; v += g * .088 * (.22 + l * (1. - l) * 2.4); v = vec3(.020, .019, .021) + .95 * v; colour = vec4(v, 1);
    }`);

// ---------------------------------------------------------------- frame by frame

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
// The hour as light: how high the sun stands (degrees), its colour, the sky, the room, where the sill cuts it off.
const LIGHT = [
  { at: 0, high: 13, sun: [5.3, 2.45, .72], sky: [.30, .36, .50], room: [.050, .040, .036], sill: -3, slats: .58 },
  { at: HOME - .04, high: 11.5, sun: [5.3, 2.3, .62], sky: [.28, .33, .48], room: [.046, .037, .034], sill: -3, slats: .58 },
  { at: HOME, high: 9, sun: [5.4, 2.05, .46], sky: [.30, .30, .42], room: [.040, .032, .034], sill: -1.5, slats: .58 },
  { at: HOME + 1.4, high: 5, sun: [6.5, 1.7, .32], sky: [.20, .22, .36], room: [.026, .022, .030], sill: .4, slats: .50 },
  { at: HOME + 2.1, high: 3, sun: [5.2, .95, .13], sky: [.12, .14, .26], room: [.013, .013, .020], sill: 1.02, slats: .55 },
  { at: NIGHT - .1, high: 2, sun: [0, 0, 0], sky: [.050, .070, .125], room: [.004, .005, .008], sill: 3, slats: .55 },
  { at: NIGHT + .05, high: 15, sun: [0, 0, 0], sky: [.10, .14, .24], room: [.006, .008, .013], sill: -3, slats: .55 },
  { at: NIGHT + .5, high: 15, sun: [.26, .42, .74], sky: [.10, .14, .24], room: [.006, .008, .013], sill: -3, slats: .55 },
  { at: MONDAY - .04, high: 15, sun: [.26, .42, .74], sky: [.10, .14, .24], room: [.006, .008, .013], sill: -3, slats: .55 },
  { at: MONDAY, high: 40, sun: [0, 0, 0], sky: [3.3, 3.25, 3.15], room: [.085, .09, .098], sill: 3, slats: .5 },
];
function light(t) { const i = Math.max(0, LIGHT.findLastIndex((k) => t >= k.at - 1e-4)), a = LIGHT[i], b = LIGHT[i + 1] ?? a, p = b === a ? 0 : ramp(t, a.at, b.at); return Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], p)])); }
let once = { print };
stage.draw((t) => {
  terminal(t); const on = phone(t), now = light(t), sharp = track(FOCUS, t);
  const tilt = mix(-21.5, -16.2, sharp) * Math.PI / 180, eye = [.55, 5.65, 8.5 - .3 * soft(ramp(t, PRESS + .2, TOLD - .5)) * (t < HOME ? 1 : 0)], to = [eye[0], eye[1] + Math.sin(tilt), eye[2] - Math.cos(tilt)], ahead = unit(to.map((x, i) => x - eye[i])), right = unit(cross(ahead, [0, 1, 0])), up = cross(right, ahead);
  const down = soft(ramp(t, PRESS, PRESS + .1)) * (1 - soft(ramp(t, PRESS + .3, PRESS + .44))), e = now.high * Math.PI / 180, turn = .16, sun = [Math.cos(e) * Math.cos(turn), Math.sin(e), -Math.cos(e) * Math.sin(turn)];
  const depth = (p) => p.reduce((sum, x, i) => sum + (x - eye[i]) * ahead[i], 0), near = depth([0, .95, .35]), away = depth([-3, 4.5, -13.2]), focus = 1 / mix(1 / near, 1 / away, sharp);
  const reach = soft(ramp(t, PRESS - .75, PRESS - .05)) * (1 - soft(ramp(t, PRESS + .5, PRESS + 1.1))), finger = [mix(7, .0, reach), 1.45 - .3 * down, reach > .001 ? 1 : 0], phone_ = t < HOME || t >= MONDAY ? 1 : 0;
  const shared = { eye, right, up, ahead, tan2: Math.tan(50 * Math.PI / 360) * 9 / 16, focus, lens: .3, there: phone_ };
  trace({ ...once, ...shared, press: down, ring: t >= MONDAY ? 1 : 0, sun, sunlight: now.sun, sky: now.sky, room: now.room, call: [.42 * on, .58 * on, .72 * on], note: [.05, .047, .042].map((v) => v * (t < NIGHT || t >= MONDAY ? .6 : t < BROKE ? 1 : 2.2)), blind: [2.0, .82, now.slats, now.sill], finger });
  once = {};
  develop({ lit, text, face, ...shared, seed: Math.floor(t * stage.fps + .01) % 97 + 1 });
  // A graphics card that gives up leaves a black frame and says nothing: wait for it, and ask.
  for (const c of [lit, document.querySelector("#film")]) { const gl = c.getContext("webgl2"); gl.finish(); if (gl.isContextLost()) throw new Error("the graphics card gave up"); }
});

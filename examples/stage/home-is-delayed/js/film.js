// ---- The day's departures: time, where to, platform, remark. Then the last one, which is on the board from the beginning. ----
const TRAINS = [
  ["07:10", "SCHOOL", "1", "HOLD MY HAND"],
  ["09:30", "THE SEA", "4", "WINDOW SEAT"],
  ["11:45", "THE CITY", "9", "ONE WAY"],
  ["13:20", "YOU", "2", "CHANGE HERE"],
  ["15:05", "SCHOOL AGAIN", "1", "HOLD MY HAND"],
  ["17:40", "THE SEA AGAIN", "4", "FOUR SEATS"],
  ["21:15", "THE HOSPITAL", "7", "TAKE CARE"],
];
const HOME = { name: "HOME", remark: "DELAYED", late: ["12:00", "14:00", "16:00", "18:00", "20:00", "22:00", "23:30", "23:59"], end: "ON TIME" };
const SHOWN = 4;                                                              // how many departures stand above the last one
// ---- Times, in seconds. `leave`: when each train goes and the board moves up. ----
const AT = { first: .5, rest: 4, leave: [8, 12, 16, 20, 25, 29, 33], ontime: 36.5, dark: 40, alone: 42.5, window: 45, end: 52 };

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, part = (t, a, b, ease = soft) => ease((t - a) / (b - a));
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

// ---- The drum of every flap wheel, in the order in which it turns. The last leaf is not a letter: a window with a light on. ----
const DRUM = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:-.\u25a0", LIT = DRUM.length - 1, AW = 8, AH = 6, GW = 240, GH = 384;
const leaves = canvas(AW * GW, AH * GH); { const g = leaves.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, leaves.width, leaves.height); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = `500 ${GH * .86}px "Avenir Next Condensed"`;
  [...DRUM].forEach((ch, i) => { const x = (i % AW) * GW, y = (i / AW | 0) * GH; g.save(); g.beginPath(); g.rect(x, y, GW, GH); g.clip(); if (i === LIT) { g.fillStyle = "#0000ff"; g.fillRect(x, y, GW, GH); } else { const m = g.measureText(ch), wide = m.width, fit = Math.min(1, GW * .84 / wide); g.translate(x + GW / 2, y + GH * .806); g.scale(fit, 1); g.fillText(ch, 0, 0); } g.restore(); }); }

// ---- The board: columns of leaves, with solid plate between them. ----
const PW = 48, PH = 90, ROWS = 11, FIELDS = [[1, 5], [8, 16], [26, 2], [30, 14]], COLS = 45, isLeaf = (c) => FIELDS.some(([a, n]) => c >= a && c < a + n);
const HEADS = [["Time", "Zeit"], ["Destination", "Ziel"], ["Platform", "Gleis"], ["Remarks", "Hinweise"]], TOP = 210;   // plate above the first row
const FINE = 2, plate = canvas((COLS * PW + 200) * FINE, (TOP + 60) * FINE); { const g = plate.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, plate.width, plate.height); g.setTransform(FINE, 0, 0, FINE, 100 * FINE, 0); g.fillStyle = "#fff"; g.font = '500 78px "Avenir Next Condensed"'; g.letterSpacing = "2px"; g.fillText("Departures", FIELDS[0][0] * PW + 5, 92); const w = g.measureText("Departures ").width; g.font = 'italic 400 78px "Avenir Next Condensed"'; g.fillText("Abfahrt", FIELDS[0][0] * PW + 5 + w, 92); g.letterSpacing = ".5px"; HEADS.forEach(([a, b], i) => { const x = FIELDS[i][0] * PW + 5; g.font = '500 30px "Avenir Next Condensed"'; g.fillText(a, x, 160); g.font = 'italic 400 30px "Avenir Next Condensed"'; g.fillText(b, x, 193); }); }

// ---- What every wheel has to show, and when. Rows of text come first; then each wheel works out its own turns. ----
const screens = []; {
  const row = ([time, to, where, remark]) => { const line = Array(COLS).fill(" "), put = (f, s, right) => [...s].forEach((ch, i) => { line[FIELDS[f][0] + i + (right ? FIELDS[f][1] - s.length : 0)] = ch; }); put(0, time); put(1, to); put(2, where, true); put(3, remark); return line; }, none = Array(COLS).fill(" ");
  const list = (gone, more = {}) => { const rows = TRAINS.slice(gone, gone + SHOWN).map(row); rows.push(row([HOME.late[gone], HOME.name, "", more.remark ?? HOME.remark])); while (rows.length < ROWS) rows.push(none); return rows; };
  screens.push([-9, Array(ROWS).fill(none)]); { const only = list(0); screens.push([AT.first, only.map((r, i) => i ? none : r)]); screens.push([AT.rest, only]); }
  AT.leave.forEach((t, i) => screens.push([t, list(i + 1)])); screens.push([AT.ontime, list(TRAINS.length, { remark: HOME.end })]);
  const lone = Array.from({ length: ROWS }, () => none); screens.push([AT.dark, lone.map((r, i) => i ? r : r.map((_, c) => c >= FIELDS[1][0] && c < FIELDS[1][0] + 4 ? HOME.name[c - FIELDS[1][0]] : " "))]);
  screens.push([AT.alone, lone.map((r, i) => i ? r : r.map((_, c) => c === FIELDS[1][0] + 1 ? "O" : " "))]);
  screens.push([AT.window, lone.map((r, i) => i ? r : r.map((_, c) => c === FIELDS[1][0] + 1 ? DRUM[LIT] : " "))]);
}
const SPEED = 30, wheels = [], CLACKS = []; { const rnd = dice(11); for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { if (!isLeaf(c)) { wheels.push(null); continue; } const turns = []; let now = 0, free = -9; for (const [at, rows] of screens) { const goal = DRUM.indexOf(rows[r][c]); let left = (goal - now + DRUM.length) % DRUM.length; if (!left) continue; let t = Math.max(at + .012 * c + .035 * r + rnd() * .10, free); const pace = SPEED * (.92 + rnd() * .16); for (; left; left--) { const long = left === 1 ? 1.9 / pace : 1 / pace; turns.push([t, now, (now + 1) % DRUM.length, long]); CLACKS.push([t + long * .92, c, r, left === 1]); now = (now + 1) % DRUM.length; t += 1 / pace; } free = t; } wheels.push(turns); } }
const LANDS = CLACKS.reduce((a, c) => Math.max(a, c[0]), 0);                  // the last leaf of all
const state = new Float32Array(COLS * ROWS * 4), show = (t) => { wheels.forEach((turns, i) => { let from = 0, to = 0, k = 0; if (turns) { let a = 0, b = turns.length; while (a < b) { const m = (a + b) >> 1; if (turns[m][0] <= t) a = m + 1; else b = m; } const q = turns[a - 1]; if (q) { from = q[1]; to = q[2]; k = clamp((t - q[0]) / q[3]); k = k * k * (1.6 - .6 * k); if (k >= 1) { from = to; k = 0; } } } state[i * 4] = from; state[i * 4 + 1] = to; state[i * 4 + 2] = k; state[i * 4 + 3] = turns ? 1 : 0; }); };
const cells = canvas(COLS, ROWS), cg = cells.getContext("2d", { willReadFrequently: true }), dots = cg.createImageData(COLS, ROWS);

// ---- One shader for the board. Units are pixels of the plate; its front is z = 0, the leaves hang 5 behind it. ----
const raw = document.createElement("canvas"); raw.width = 1920; raw.height = 1080;
const look = stage.shader(raw, `
    uniform sampler2D cells, leaves, plate; uniform vec3 eye, right, up, ahead, day, lampOn; uniform float wide, focus, lens, t, strip, slide, dusk, glowing, mute; uniform vec2 jig; uniform vec3 candle; uniform float lamps[${ROWS}];
    const vec2 P = vec2(${PW}., ${PH}.), W = vec2(20., 34.); const float DEEP = 5.;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float cloud(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .25 + noise(p * 4.3 + 3.) * .125 + noise(p * 8.7) * .0625; }
    vec4 cell(vec2 c) { if (c.x < 0. || c.y < 0. || c.x >= ${COLS}. || c.y >= ${ROWS}.) return vec4(0.); return texelFetch(cells, ivec2(c), 0) * 255.; }
    // The letter on a leaf: u across, v down, both -1 to 1 over the whole window.
    vec3 leaf(float n, vec2 uv, vec2 id, float lod) {
      vec2 q = uv * .5 + .5; vec4 s = textureLod(leaves, (vec2(mod(n, ${AW}.), floor(n / ${AW}.)) + clamp(q, .01, .99)) / vec2(${AW}., ${AH}.), lod); float own = hash(id * 1.7 + n * 3.1);
      vec3 dark = vec3(.0100, .0095, .0088) * (.86 + .28 * own); float dust = noise(uv * vec2(60., 110.) + own * 90.); dark += .006 * smoothstep(.72, .95, dust);
      float ink = smoothstep(.35, .62, s.r) * (1. - mute); ink *= 1. - .35 * smoothstep(.74, .86, noise(uv * vec2(16., 30.) + own * 50.)); vec3 c = mix(dark, vec3(.80, .77, .70) * (.92 + .12 * own), ink);
      if (n > ${LIT - 1}.5) { vec2 a = abs(uv); float bar = max(smoothstep(.10, .06, a.x), smoothstep(.055, .03, a.y)), edge = max(smoothstep(.80, .86, a.x), smoothstep(.86, .90, a.y)); c = mix(vec3(1., .40, .07) * (.95 - .4 * length(uv - vec2(.1, .35))), vec3(.02), max(bar, edge)); }
      return c; }
    vec3 shine(vec3 p, vec3 n, vec3 v, vec3 c, float gloss, float open) {
      vec3 at = vec3(p.x, -560., 520.), l = at - p; float far = length(l); l /= far; float d = max(dot(n, l), 0.), s = pow(max(dot(n, normalize(l + v)), 0.), 34.);
      vec3 sum = (c * d + gloss * s * .10) * strip * vec3(1., .90, .74) * 640000. / (far * far) * open;
      vec3 g = normalize(vec3(-.42, -.50, .76)); vec2 q = p.xy + g.xy / g.z * -p.z; q -= vec2(slide + (q.y) * -.34, 0.); float pane = abs(fract(q.x / 420.) - .5) * 420., cross = abs(fract((q.y + 60.) / 330.) - .5) * 330.; float beam = smoothstep(8., 34., pane - 0.) * smoothstep(8., 30., cross) * smoothstep(-1120., -1040., q.x) * smoothstep(1120., 1040., q.x);
      beam *= .52 + .36 * cloud(q * .004 + 3.); sum += (c * max(dot(n, g), 0.) + gloss * pow(max(dot(n, normalize(g + v)), 0.), 22.) * .075) * beam * day * open;
      vec3 w = candle - p; float wd = length(w); sum += (c * (.35 + .65 * max(dot(n, w / wd), 0.)) + gloss * .0035) * vec3(1., .50, .14) * glowing * 9. * step(-9e3, candle.x) / (1. + wd * wd / 2600.);
      return sum + c * (vec3(.10, .11, .13) * dusk + day * .05) * (.6 + .4 * n.z); }
    void main() {
      vec2 s = (at - .5) * vec2(1920., 1080.) / 960. * wide; vec3 d = normalize(ahead + right * s.x + up * -s.y), o = eye; float reach = focus / dot(d, ahead); vec3 aim = o + d * reach; o += (right * jig.x + up * jig.y) * lens; d = normalize(aim - o);
      float a = -o.z / d.z; vec3 p = o + d * a, v = -d; vec2 g = p.xy / P, c = floor(g), m = (fract(g) - .5) * P; float px = a * wide / 960., lod = max(0., log2(px * ${GW}. / 40. * 1.1)); vec4 q = cell(c);
      vec3 col; bool in_ = q.a > 250. && all(lessThan(abs(m), W + .8));
      if (!in_) {
        // The plate: satin black, a rail between the rows, printed heads.
        vec3 n = vec3(0., 0., 1.); float brushed = noise(p.xy * vec2(.02, 1.1)) - .5; n.y += brushed * .05; vec3 c0 = vec3(.0075, .0072, .0070) * (1. + .25 * brushed);
        if (p.y > -8. && p.y < ${ROWS * PH + 8}.) { float e = abs(m.y) - (P.y * .5 - 5.); if (p.y > 0. && p.y < ${ROWS * PH}. && e > 0.) { n = normalize(vec3(0., m.y > 0. ? .75 : -.75, 1.)); c0 *= 1.5; }
          if (q.a > 250. && abs(m.y) < 3.2 && abs(m.x) > W.x) c0 *= .2; }
        float ink = textureLod(plate, vec2((p.x + 100.) / ${COLS * PW + 200}., (p.y + ${TOP}.) / ${TOP + 60}.), max(0., log2(px * ${FINE}.))).r; if (p.y < -4.) { c0 = vec3(.0125, .0120, .0115) * (1. + .2 * brushed); c0 = mix(c0, vec3(.78, .75, .68), ink); if (abs(p.y + 7.) < 1.6) { n = normalize(vec3(0., -.8, .6)); c0 = vec3(.035); } }
        col = shine(p, normalize(n), v, c0, .5, 1.);
        // A small lamp at the head of each row.
        vec2 b = p.xy - vec2(${PW * .5}., (c.y + .5) * P.y); if (c.x == 0. && c.y >= 0. && c.y < ${ROWS}.) { float r = length(b); int k = int(c.y); float on = lamps[k]; vec3 bulb = mix(vec3(.02, .035, .022), vec3(.16, 1.5, .50) * (1.1 - r * .03), on); col = mix(bulb * mix(strip, 1., on) + .05 * strip * smoothstep(5., 1., length(b + vec2(3., 4.))), col, smoothstep(10., 11.2, r)); col *= 1. - .6 * smoothstep(1.6, 0., abs(r - 12.)); col += vec3(.02, .22, .07) * on * exp(-r / 16.); }
      } else {
        float a5 = -(o.z + DEEP) / d.z; vec3 h = o + d * a5; vec2 k = h.xy - (c + .5) * P;
        if (any(greaterThan(abs(k), W + .8))) { col = vec3(.006); }
        else { float top = k.y < 0. ? 1. : 0., n0 = top > .5 ? q.g : q.r; vec2 id = c + top * 57.; vec3 n = normalize(vec3((hash(id + n0) - .5) * .05, (hash(id + n0 + 9.) - .5) * .09, 1.)); vec3 base = leaf(n0, k / W, id, lod);
          float mind = q.b / 255. * 3.14159, shade = 1.; if (q.b > 1.) shade = top > .5 ? mix(.35, 1., smoothstep(0., 1.4, mind)) : mix(1., .30, smoothstep(1.2, 3., mind));
          shade *= smoothstep(0., 1.3, abs(k.y) + .15) * mix(.35, 1., smoothstep(0., 7., k.y + W.y)) * mix(.55, 1., smoothstep(0., 3.5, W.x - abs(k.x)));
          bool lit = n0 > ${LIT - 1}.5; col = shine(h, n, v, lit ? vec3(.02) : base, 1., shade); if (lit) col += base * glowing * shade; }
      }
      // Leaves on their way down stand out of the board, so the ones beside and below may be in front of this place.
      float b1 = (30. - o.z) / d.z; vec2 e = floor((o + d * b1).xy / P), lo = min(c, e), hi = max(c, e); float near = 1e9;
      for (float y = lo.y; y <= hi.y; y++) for (float x = lo.x; x <= hi.x; x++) { vec4 w = cell(vec2(x, y)); if (w.a < 250. || w.b < 1.) continue; float th = w.b / 255. * 3.14159, S = sin(th), C = cos(th); vec2 mid = (vec2(x, y) + .5) * P;
        float den = d.y * S + d.z * C; if (abs(den) < 1e-4) continue; float u = -((o.y - mid.y) * S + (o.z + DEEP) * C) / den; vec3 h = o + d * u; float r = -(h.y - mid.y) * C + (h.z + DEEP) * S, X = h.x - mid.x; if (r < 0. || r > W.y || abs(X) > W.x || u > near || u > a + 40.) continue; near = u;
        vec3 n = vec3(0., S, C); bool back = dot(n, d) > 0.; if (back) n = -n; bool second = th > 1.5708; float n0 = back ? w.g : w.r; if (den > 0. != true) {} vec2 uv = vec2(X, back ? r : -r) / W; vec3 base = leaf(n0, uv, vec2(x, y) + (back ? 0. : 57.), lod); bool lit = n0 > ${LIT - 1}.5;
        col = shine(h, n, v, lit ? vec3(.02) : base, 1.2, 1.); if (lit) col += base * glowing; }
      col += vec3(1., .5, .14) * glowing * .0;
      col = col / (1. + col); colour = vec4(pow(max(col, 0.), vec3(1. / 2.2)), 1.); }`);
const film = stage.shader(document.getElementById("film"), `
    uniform sampler2D raw; uniform float t; float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 lin(vec3 c) { c = pow(c, vec3(2.2)); return c / max(1. - c, .02); }
    void main() { vec3 c = lin(texture(raw, at).rgb), g = vec3(0.); for (int i = 3; i < 8; i++) g += lin(textureLod(raw, at, float(i)).rgb) * .2; c += g * .10 + max(g - .25, 0.) * .35; vec2 v = (at - .5) * vec2(1.25, 1.); c *= 1. - .5 * smoothstep(.3, .95, length(v));
      c *= 1.75; c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); float y = dot(c, vec3(.3, .6, .1)); c = mix(vec3(y), c, .94) * .975 + vec3(.018, .017, .019);
      vec2 p = at * vec2(1920., 1080.) + floor(t * 24. + .01) * vec2(37., 91.); c += ((hash(p) + hash(p + 7.5) + hash(floor(p * .5)) * 1.2) / 3.2 - .5) * (.045 + .05 * sqrt(max(y, 0.)) * (1. - y)); colour = vec4(clamp(c, 0., 1.), 1.); }`);

// ---- The camera: what it looks at on the board, turned to the side, from below, how far. ----
const CX = COLS * PW / 2, X = (field, n) => (FIELDS[field][0] + n) * PW, Y = (r) => (r + .5) * PH;
const view = (x, y, far, turn = 0, rise = 0, lens = 6) => ({ x, y, far, turn, rise, lens });
const close = (field, n, row, more) => ({ ...view(X(field, n), Y(row), 980, -24, -11, 9), ...more }), VIEW = [
  [0, view(X(1, 2.0), Y(.15), 500, -34, -16, 9)], [3.2, view(X(1, 3.6), Y(.15), 560, -29, -13, 9), "linear"], [AT.rest - .1, view(X(1, 4), Y(.2), 620, -28, -13, 9), "ease-in"], [6.6, view(CX - 60, Y(1.55), 2620, -12, -8, 9), "ease-out"], [9.6, view(CX - 50, Y(1.6), 2560, -10, -8, 9), "linear"],
  [9.6, close(1, 4.4, .35), "steps(1)"], [10.1, close(1, 4.5, .35), "linear"], [11, close(1, 4.7, .35), "linear"], [11, close(3, 6, .35), "steps(1)"], [14, close(3, 6.3, .35), "linear"], [14, close(1, 5, .35), "steps(1)"], [18, close(1, 4.6, .35, { far: 900 }), "linear"], [18, close(3, 5.7, .35), "steps(1)"], [19.9, close(3, 6.1, .35, { far: 960 }), "linear"],
  [19.9, view(CX + 50, Y(1.7), 2600, 13, -13, 9), "steps(1)"], [24.7, view(CX + 40, Y(1.6), 2480, 9, -10, 9), "linear"],
  [24.7, close(1, 6.4, .5, { turn: 26, rise: -14, far: 1040 }), "steps(1)"], [27.3, close(1, 6.8, .5, { turn: 25, rise: -14, far: 1030 }), "linear"], [27.3, close(3, 5.6, .5, { turn: 21, rise: -13, far: 1000 }), "steps(1)"], [28.8, close(3, 5.8, .5, { turn: 20, rise: -13, far: 990 }), "linear"],
  [28.8, close(1, 6.2, .55, { turn: -18, rise: -6, far: 1050 }), "steps(1)"], [31, close(1, 6.4, .55, { turn: -17, rise: -6, far: 1020 }), "linear"], [31, close(3, 5, .55, { turn: -17, rise: -6, far: 1000 }), "steps(1)"], [32.8, close(3, 5.1, .55, { turn: -17, rise: -6, far: 980 }), "linear"],
  [32.8, view(CX - 30, Y(1.2), 2560, -8, -6, 9), "steps(1)"], [35.2, view(CX - 20, Y(1.0), 2440, -6, -5, 9), "linear"],
  [35.2, close(3, 3.6, .1, { turn: -14, rise: -8, far: 760 }), "steps(1)"], [39.2, close(3, 3.6, .1, { turn: -11, rise: -7, far: 700 }), "linear"],
  [39.2, view(X(1, 2), Y(0), 620, 0, -2, 9), "steps(1)"], [AT.window + .3, view(X(1, 1.7), Y(0), 520, 0, 0, 7), "linear"], [AT.end - .4, view(CX, Y(3.75), 2540, 0, 0, 4), (x) => x * x * x * (x * (6 * x - 15) + 10)], [AT.end + 1, view(CX, Y(3.75), 2540, 0, 0, 4)],
].map(([t, v, e], i, all) => [e === "steps(1)" ? t - .001 : all[i + 1]?.[2] === "steps(1)" ? t - .002 : t, v, e === "steps(1)" ? (x) => +(x >= 1) : e ?? "linear"]);
// The day goes over the board: low and gold, high and white, low and red, gone. Then only the station's own lamps, and then not those.
const LIGHT = [[0, { day: [1.5, 1.02, .62], slide: 150 }], [9, { day: [1.9, 1.6, 1.2], slide: 520 }], [18, { day: [2.0, 1.85, 1.6], slide: 1080 }], [24.7, { day: [2.1, 1.35, .72], slide: 1500 }], [28.5, { day: [2.1, .74, .24], slide: 1780 }], [31, { day: [.5, .14, .12], slide: 1960 }], [33, { day: [0, 0, 0], slide: 2050 }], [60, { day: [0, 0, 0], slide: 2050 }]];

// What stands still to be read, and when, for `check`.
const READ = [[2, 4, "SCHOOL"], [6, 8, "07:10 SCHOOL 1 HOLD MY HAND 09:30 THE SEA 4 WINDOW SEAT 11:45 THE CITY 9 ONE WAY 13:20 YOU 2 CHANGE HERE 12:00 HOME DELAYED"], [9.7, 11, "THE SEA"], [11, 12, "WINDOW SEAT"], [13.4, 14, "ONE WAY"], [14, 16, "THE CITY"], [17.3, 18, "YOU"], [18, 20, "CHANGE HERE"], [21.5, 24.7, "15:05 SCHOOL AGAIN 1 HOLD MY HAND 20:00 HOME DELAYED"], [26.4, 27.3, "THE SEA AGAIN"], [27.3, 28.8, "FOUR SEATS"], [30.4, 31, "THE HOSPITAL"], [31, 32.8, "TAKE CARE"], [34.5, 35.2, "HOME DELAYED"], [35.2, 36.5, "DELAYED"], [37.9, 39.2, "ON TIME"], [39.2, 42.5, "HOME"]];

stage.draw((t) => {
  let mute = 0; const read = READ.find(([a, b]) => t >= a && t < b); if (read) { mute = 1; stage.says(read[2], () => { mute = 0; }); }
  show(t); for (let i = 0; i < COLS * ROWS; i++) { dots.data[i * 4] = state[i * 4]; dots.data[i * 4 + 1] = state[i * 4 + 1]; dots.data[i * 4 + 2] = Math.round(state[i * 4 + 2] * 255); dots.data[i * 4 + 3] = state[i * 4 + 3] ? 255 : 0; } cg.putImageData(dots, 0, 0);
  const c = stage.keys(t, VIEW), a = c.turn * TAU / 360, e = c.rise * TAU / 360, off = [Math.sin(a) * Math.cos(e), -Math.sin(e), Math.cos(a) * Math.cos(e)], light = stage.keys(t, LIGHT), tick = Math.round((t * stage.fps - Math.floor(t * stage.fps + .001)) * 24), ang = tick * 2.39996, far = Math.sqrt((tick * 7 % 12 + .5) / 12);
  look({ cells, leaves, plate, eye: [c.x + off[0] * c.far, c.y + off[1] * c.far, off[2] * c.far], ahead: off.map((v) => -v), right: [Math.cos(a), 0, -Math.sin(a)], up: [-Math.sin(a) * Math.sin(e), -Math.cos(e), -Math.cos(a) * Math.sin(e)], wide: .42, focus: c.far, lens: c.lens, jig: [Math.cos(ang) * far, Math.sin(ang) * far], t, day: light.day, slide: light.slide, strip: mix(.75, 1.25, part(t, 27, 32)) * (1 - part(t, AT.dark + .6, AT.window - .6)), dusk: mix(1, .55, part(t, AT.dark + .6, AT.window - .6)), glowing: 1, mute, candle: t < LANDS ? [-9e9, 0, 0] : [X(1, 1.5), Y(0), 26], lampOn: [0, 1, 0], lamps: Array.from({ length: ROWS }, (_, i) => i ? 0 : t > AT.ontime ? 1 - part(t, AT.dark, AT.dark + .1) : AT.leave.some((l) => t > l - 1.55 && t < l && (l - t) % .5 > .22) ? 1 : 0) });
  film({ raw, t });
});

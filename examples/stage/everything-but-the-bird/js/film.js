const W = 1920, H = 1080, TAU = Math.PI * 2, { sin, cos, exp, sqrt, abs, min, max, hypot, floor, tan, PI, round, sign } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], p)) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, step = (a, b, x) => soft((x - a) / (b - a));
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((x) => x / l); };
const dice = (seed) => () => (seed = seed * 16807 % 2147483647) / 2147483647, chance = (n) => { const x = sin(n * 127.1 + 3.7) * 43758.5453; return x - floor(x); };

// ---------------------------------------------------------------- the times

const DRILL = 98 / 30, TRAM = 4.6, SCOOT = 5.8, NEXT = 7.0, DIAL = 254 / 30, WIDE = 290 / 30, NEAR = 17.4, FAR = 22.2, LAST = 25;      // the cuts, in seconds, each on a whole frame: between two frames the shutter would stay open across it
const CALM = 30, CM = .4;                                         // a thread is .4 cm long for every decibel above 30, over the pile
const BACK = 14.9;                                                // the neighbour has another thought

// ---------------------------------------------------------------- one table of sources: name, decibels, place, and when it is turned off

const SOURCES = [
  { name: "Drill", dB: 96, at: [31, -37], off: [9.45] },
  { name: "Tram", dB: 82, at: [0, 26], off: [10.9] },
  { name: "Scooter", dB: 78, at: [0, -12], off: [12.0] },
  { name: "Café", dB: 64, at: [71, 56], off: [12.9] },
  { name: "Neighbour’s opinion", dB: 71, at: [-52, 62], off: [13.8, 15.5], on: [BACK] },
  { name: "Robin", dB: 44, at: [8, 43], off: [] },
];
const [drill, tram, scooter, cafe, neighbour, robin] = SOURCES;
const CLICKS = SOURCES.flatMap((s) => s.off).sort((a, b) => a - b);

// How loud a source is set at a moment, in decibels: what the dial has left of it.
function level(s, t) {
  let v = s.dB; const all = [...s.off.map((at) => [at, CALM]), ...(s.on ?? []).map((at) => [at, s.dB])].sort((a, b) => a[0] - b[0]);
  for (const [at, to] of all) { const p = (t - at) / (to < v ? .95 : .3); v = mix(v, to, p <= 0 ? 0 : soft(p)); }
  return v;
}

// ---------------------------------------------------------------- the voices: 0 to 1, and the same numbers go into the thread and into the loudspeaker

const burst = (t) => { const u = (t + .5) % 1.9; return step(0, .07, u) * (1 - step(1.42, 1.5, u)); };           // the drill leans on it, and lets go
const tramAt = (t) => t < DRILL ? 50 - 7 * t : t < TRAM ? 130 : t < SCOOT ? 44 - 15 * (t - TRAM) : t < WIDE ? 130 : 46 - 5 * (t - WIDE);          // where its middle is, in cm
const scooterAt = (t) => t < DRILL ? -64 + 30 * t : t < SCOOT ? -200 : t < NEXT ? -15 + 16 * (t - SCOOT) : t < WIDE ? -200 : -22 + 4 * (t - WIDE);
const TALK = (() => { const out = [], any = dice(77); let at = -.2; while (at < 17) { const n = 3 + floor(any() * 4); for (let i = 0; i < n; i++) { const long = .12 + .13 * any() + (i === n - 1 ? .16 : 0); out.push([at, long, .6 + .4 * any(), any(), i / n]); at += long + .025; } at += .16 + .2 * any(); } return out; })();
const bump = (t, at, long) => { const p = (t - at) / long; return p <= 0 || p >= 1 ? 0 : sin(PI * p) ** .7; };
const talk = (t) => { let v = 0; for (const [at, long, k] of TALK) if (t > at && t < at + long) v = max(v, k * bump(t, at, long)); return v; };
const chat = (k, t) => { const u = t * (3.1 + .37 * k) + k * 7.3, i = floor(u); return chance(i + k * 31) > .35 ? sin(PI * (u - i)) ** .8 * (.5 + .5 * chance(i * 3 + k)) : 0; };

// The song: when, how long, from which pitch to which (in thousand a second), how loud, how fast and wide it trembles.
const PHRASE = [[0, .10, 6.6, 6.9, .5], [.16, .12, 6.7, 7.1, .55], [.36, .30, 4.2, 3.1, .9, 13, .10], [.70, .07, 5.6, 4.4, .8], [.79, .07, 5.2, 4.1, .8], [.88, .07, 4.9, 3.8, .85], [.97, .07, 4.6, 3.6, .8], [1.10, .26, 3.1, 4.6, 1], [1.42, .05, 7.0, 6.0, .5], [1.49, .05, 6.8, 5.8, .5], [1.56, .05, 6.6, 5.6, .5], [1.63, .05, 6.4, 5.4, .5], [1.72, .36, 2.9, 2.5, 1, 22, .16], [2.14, .10, 5.5, 3.3, .7]];
const REPLY = [[0, .11, 6.2, 6.5, .6], [.17, .26, 3.8, 2.9, .9, 15, .11], [.48, .07, 5.0, 3.9, .8], [.57, .07, 4.7, 3.7, .8], [.66, .07, 4.4, 3.5, .8], [.80, .34, 2.7, 3.7, 1, 20, .12]];
const CODA = [[0, .10, 6.6, 6.9, .5], [.16, .24, 4.1, 3.0, .9, 13, .10], [.46, .07, 5.4, 4.2, .8], [.55, .07, 5.0, 3.9, .8], [.66, .26, 3.0, 4.4, 1]];
const at = (list, when, v = 1) => list.map(([a, d, f, g, k, r = 0, w = 0]) => [a + when, d, f, g, k * v, r, w]);
const SONG = [...at(PHRASE, .6, .8), ...at(CODA, 3.9, .7), ...at(PHRASE, 6.2, .7), ...at(CODA, 9.3, .7), ...at(PHRASE, 12.6, .7), ...at(PHRASE, 17.75), ...at(CODA, 20.75), ...at(CODA, 25.5)];
const ANSWER = at(REPLY, 22.95);
const sung = (list, t) => { let v = 0; for (const [a, d, , , k] of list) if (t > a && t < a + d) v = max(v, k * min(1, (t - a) / .012, (a + d - t) / .03)); return v; };

// What the ground is told about each source at a moment: x, z, how high in cm, and how it moves.
const tall = (s, t) => max(0, (level(s, t) - CALM) * CM);
const now = (t) => [
  [...drill.at, tall(drill, t) * (.30 + .70 * burst(t)), floor(t * 15 + .01)],
  [tramAt(t), tram.at[1], tall(tram, t), 0],
  [scooterAt(t), scooter.at[1], tall(scooter, t), t],
  [...cafe.at, tall(cafe, t), 0],
  [...neighbour.at, tall(neighbour, t) * (.72 + .28 * talk(t)), talk(t)],
  [...robin.at, tall(robin, t), 0],
].flat();
const second = { at: [46, 128], dB: 38 };

// ---------------------------------------------------------------- the headphones and the bird

const PHONES = { at: [-23, 1.0, -40], turn: .42 };
const placed = (t) => t < LAST ? PHONES : { at: [-110, 1.0, 130], turn: -.30 };
// The dial: seven places from Street to Indoors, a spring in each.
const dialAt = (t) => { let p = 0; for (const c of CLICKS) { const u = t - c; if (u > -.05) p += u < 0 ? .12 * soft((u + .05) / .05) : 1 - .88 * exp(-u * 38) * cos(u * 60); } return t < LAST ? p : 6; };
const glance = (t, list) => { let v = list[0][1]; for (const [a, to] of list) v = mix(v, to, soft((t - a) / .10)); return v; };      // a bird does not turn its head, it has turned it
const HOPS = [[16.62, 1.9], [20.34, 2.72]];                        // when it hops, and which way it looks then
function birdAt(t) {
  const s = sung(SONG, t), breath = sin(t * TAU * 1.3), flick = [16.3, 17.1, 20.35, 22.55, 24.05, 26.9].reduce((v, a) => v + (t > a ? exp(-(t - a) * 9) * sin(min(1, (t - a) / .05) * PI / 2) : 0), 0);
  const last = t >= LAST, base = 1.25 + tall(robin, t) * .97 + HOPS.reduce((v, [a]) => v + 1.5 * sin(PI * ramp(t, a, a + .2)), 0);
  const face = glance(t, [[0, .3], [2.1, -.5], [10.4, .2], [16.55, .7], [17.0, -.1], [17.5, .15], [20.3, -.55], [20.62, .1], [22.0, .15], [22.35, .7], [23.02, -.3], [23.75, -.15], [LAST, -.75], [25.35, -.4], [26.75, -1.1], [27.25, -.5]]);
  const tilt = glance(t, [[0, 0], [16.6, .15], [17.4, .0], [20.3, .3], [20.65, 0], [22.5, .25], [23.9, 0], [27.2, .35]]);
  return { at: last ? perch() : [robin.at[0], base, robin.at[1]], turn: last ? 1.93 : t >= FAR ? -.95 : t < NEAR ? mix(2.5, HOPS[0][1], ramp(t, HOPS[0][0], HOPS[0][0] + .2)) : mix(2.5, HOPS[1][1], ramp(t, HOPS[1][0], HOPS[1][0] + .2)), face, tilt, lift: .10 + .28 * step(0, .35, sung(SONG, t - .02) + sung(SONG, t - .06) + sung(SONG, t - .1)), open: s, throat: .5 * s + .5 * sung(SONG, t - .03), breath: breath + 2 * s, tail: flick + .16 * s };
}
const perch = () => { const p = placed(LAST), v = 7.6 + 8.6, c = cos(p.turn), s = sin(p.turn); return [p.at[0] - s * v, 5.24, p.at[2] + c * v]; };

// ---------------------------------------------------------------- the camera

function shot(t) {
  if (t < DRILL) { const p = t / DRILL; return { at: [mix(9, 7, p), mix(62, 60, p), mix(-126, -121, p)], to: [3, 5, -6], wide: 47, focus: 104, lens: .36 }; }
  if (t < TRAM) { const p = (t - DRILL) / (TRAM - DRILL); return { at: [17 + 2 * p, 62, -108], to: [31, 14, -35], wide: 38, focus: 80, lens: .5 }; }
  if (t < SCOOT) return { at: [-8, 27, -34], to: [2, 14, 26], wide: 50, focus: 56, lens: .4 };
  if (t < NEXT) return { at: [30, 36, -76], to: [-9, 11, -10], wide: 36, focus: 72, lens: .5 };
  if (t < DIAL) { const p = (t - NEXT) / (DIAL - NEXT); return { at: [-46 + 2 * p, 46, 2], to: [-52, 14, 62], wide: 42, focus: 66, lens: .5 }; }
  if (t < WIDE) return { at: [-20.5, 23, -58.5], to: [-16.4, 4.4, -37.4], wide: 30, focus: 26.5, lens: .28 };
  if (t < NEAR) { const p = soft((t - WIDE) / (NEAR - WIDE)); return { at: [2, mix(92, 87, p), mix(-128, -123, p)], to: [1, 2, 6], wide: 51, focus: mix(140, 152, step(11, 16, t)), lens: .4 }; }
  if (t < FAR) { const p = (t - NEAR) / (FAR - NEAR); return { at: [mix(21, 19, p), 25, 1], to: [mix(.5, .8, p), 11, 45], wide: 34, focus: 47, lens: .5 }; }
  if (t < LAST) return { at: [31, 24, -6], to: [16, 6.5, 84], wide: 47, focus: 56, lens: .24 };
  const p = (t - LAST) / (stage.duration - LAST); return { at: [mix(-121, -119, p), 36, 76], to: [-116.5, 7.5, 134], wide: 40, focus: 66, lens: .5 };
}
function eye(t) {
  const s = shot(t), z = unit(sub(s.to, s.at)), x = unit(cross([0, 1, 0], z)), y = cross(z, x), k = tan(s.wide * PI / 360);
  return { ...s, x, y, z, k, sees: (p) => { const d = sub(p, s.at), f = dot(d, z); return [W / 2 + dot(d, x) / f / k * W / 2, H / 2 - dot(d, y) / f / k * W / 2, f]; } };
}

// ---------------------------------------------------------------- the ground: how long is each thread, and which wool

const film = document.getElementById("film"), gl = film.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true });
if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("this graphics card keeps no fractions");
const NX = 768, NZ = 640, SONGS = 64;

const COMMON = `
  precision highp float; precision highp int; precision highp sampler2D;
  const float P = .5, PILE = 1.3; const ivec2 N = ivec2(${NX}, ${NZ}); const vec2 ORG = vec2(-${NX / 4}., -90.);
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
  float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  `;
const GROUND = COMMON + `
  uniform vec4 told[12], cafes[6]; uniform float song[${SONGS}], reply[${SONGS}]; uniform vec4 phones, away; uniform float lag, answer;
  layout(location = 0) out vec4 made;
  float line(float d, float w) { return step(abs(d), w); }
  // What is woven in. 0 is the colour of the carpet, 1 cream, below 0 darker wool.
  float woven(vec2 p) {
    float d = 0.;
    if (p.y > -20. && p.y < 36.) d = -.40;                                                         // the road
    d = max(d, line(p.y - 36.5, .5)); d = max(d, line(p.y + 20.5, .5));                            // its kerbs
    d = mix(d, 1., line(p.y - 7., .5) * step(fract(p.x / 14.), .5) * step(21., abs(p.x - told[0].x)));                // none behind the drill, where its caption goes down
    d = mix(d, -1., max(line(p.y - 22.25, .5), line(p.y - 29.75, .5)));                            // rails
    if (abs(p.x + 62.) < 13. && p.y > -19. && p.y < 35.) d = fract((p.y + 19.) / 6.) < .5 ? 1. : -.40;      // the crossing
    vec2 q = p - told[0].xy; float r = max(abs(q.x), abs(q.y));
    if (r > 14. && r < 16.) d = fract((q.x + q.y) / 5.) < .5 ? 1. : -1.;                              // the barrier round the drill
    q = p - told[3].xy; if (abs(q.x) < 19.2 && abs(q.y) < 13.) d = fract(q.x / 6.4 + .25) < .5 ? 1. : -.15;                          // the awning
    q = p - vec2(-74., -42.); r = length(q); if (r < 6. && (r > 5. || fract(q.x / 2.) < .5)) d = -.8;                                 // a manhole
    return d;
  }
  // The land at one moment (k is 0 when the shutter opens, 6 when it shuts): height, wool, windows.
  vec3 land(vec2 p, vec2 cell, int k) {
    float dye = woven(p), glass = 0., h = 0., any = hash(cell), other = hash(cell + 71.3); vec2 q; float r; vec4 s;
    s = told[k]; q = p - s.xy; r = length(q) / 13.;                                               // the drill: needles, a third of them new at every count
    if (r < 1.) { float w = 1. - r * r; vec2 pair = floor(p); float beat = floor(s.w / 3. + hash(pair + 4.7)), up = step(.84, hash(pair + 9.1 + beat * 1.7)) * step(.35, any); h = max(h, s.z * (up * (.50 + .50 * hash(pair + beat * 3.1)) * (.40 + .60 * w) + .16 * other * w)); }
    s = told[k + 1]; q = p - s.xy; {                                                              // the tram: three carriages, a front that leans
      float a = abs(q.x), b = abs(q.y);
      if (a < 42. && b < 6.6) {
        float e = smoothstep(42., 36.5, a), side = 1. - .10 * smoothstep(3., 6.6, b), joint = smoothstep(1.6, .8, abs(a - 14.));
        float up = s.z * side * (.52 + .48 * e) * (1. - .16 * joint);
        if (b < 2.6 && abs(a - 26.) < 5.) up += s.z * .07; if (b < 2. && a < 7.) up += s.z * .07;
        h = max(h, up); if (s.z > .3) { glass = joint > .1 ? .25 : fract((q.x + 1.) / 6.) < .80 ? 1. : .5; if (a > 38.) glass = 1.; }
      }
    }
    s = told[k + 2]; q = p - s.xy; { float d = q.x, b = abs(q.y), up = 0., w = 2.4;                  // the scooter, seen from the side: wheel, bars, helmet, box, and its noise trailing behind
      up = max(up, .30 * sqrt(max(0., 1. - pow((d - 11.) / 3.2, 2.)))); up = max(up, .30 * sqrt(max(0., 1. - pow((d + 7.) / 3.2, 2.))));
      if (d > 5.5 && d < 9.) up = max(up, mix(.70, .34, (d - 5.5) / 3.5)); if (abs(d) < 8.) up = max(up, .24);
      if (abs(d - .2) < 3.2) up = max(up, .62 + .38 * sqrt(max(0., 1. - pow((d - .2) / 3.2, 2.)))); if (d > 2.5 && d < 6.5) up = max(up, .50);
      if (abs(d + 7.2) < 4.) { up = max(up, .80); w = 3.6; }
      if (b > w) up = 0.;
      float tail = d < -4. ? .55 * exp((d + 8.) / 17.) * exp(-pow(b / (2.2 - d * .05), 2.6)) * (1. + .16 * sin(d * 1.5 - s.w * 40.)) : 0.;
      if (s.z * max(up, tail) > h) { h = s.z * max(up, tail); if (abs(d + 7.2) < 4. && b < 3.6) glass = .9; else if (up > tail) dye = -.75; } }
    s = told[k + 3]; q = p - s.xy; { float top = 0.; for (int i = 0; i < 6; i++) { vec4 c = cafes[i]; float v = k == 0 ? c.z : c.w, e = dot(q - c.xy, q - c.xy) / 46.; top = max(top, (.62 + .38 * v) * sqrt(max(0., 1. - e))); }       // the café: heads together
      h = max(h, s.z * max(top, .42 * smoothstep(23., 12., length(q * vec2(.85, 1.2))))); }
    s = told[k + 4]; q = p - s.xy; { r = length(q); float up = s.z * min(1., 1.12 * exp(-max(r - 5.5, 0.) / 6.5)) * smoothstep(23., 14., r); float hole = smoothstep(1.12, .80, length(q / (4.2 + 2.6 * s.w)));      // the neighbour
      up *= 1. - .70 * hole * smoothstep(.1, 1., s.z); if (s.z > 1. && hole > .4) { dye = -1.; vec2 pair = floor(p); if (hash(pair + s.x + floor(s.w * 5.)) > .80) { up = max(up, s.z * (.4 + .95 * s.w * hash(pair + 3.3))); dye = 0.; } } h = max(h, up); }
    s = told[k + 5]; q = p - s.xy; { r = length(q); float ago = r / 52. * 40. + (k > 0 ? 0. : lag); int i = int(ago); float v = 0.; if (i < ${SONGS - 1}) v = mix(song[i], song[i + 1], fract(ago));   // the bird: a small hill, and rings that leave it
      h = max(h, s.z * exp(-r * r / 52.) * (.94 + .06 * v)); h += 2.5 * v * exp(-r / 40.) * smoothstep(4., 9., r) * min(1., s.z); }
    q = p - away.xy; r = length(q); if (answer > 0.) { float ago = r / 52. * 40.; int i = int(ago); float v = 0.; if (i < ${SONGS - 1}) v = mix(reply[i], reply[i + 1], fract(ago)); h = max(h, answer * exp(-r * r / 60.)); h += 2.5 * v * exp(-r / 40.) * smoothstep(4., 9., r); }
    h += PILE + .22 * (noise(p * .11) - .5) + .30 * (any - .5);
    q = (p - phones.xz) * rot(phones.w); q.x = abs(q.x); if (length(q - vec2(8.2, 0.)) < 4.3) h = min(h, .9);
    return vec3(h, dye, glass);
  }
  void main() { ivec2 c = ivec2(gl_FragCoord.xy); vec2 cell = vec2(c), p = ORG + (cell + .5) * P; vec3 a = land(p, cell, 0), b = land(p, cell, 6); made = vec4(a.x, b.x, b.y, b.z); }`;
const PEAKS = COMMON + `uniform sampler2D ground; out vec4 made;
  void main() { ivec2 c = ivec2(gl_FragCoord.xy) * 8; float m = 0.; for (int j = 0; j < 8; j++) for (int i = 0; i < 8; i++) { vec2 h = texelFetch(ground, c + ivec2(i, j), 0).xy; m = max(m, max(h.x, h.y)); } made = vec4(m + .02); }`;

// ---------------------------------------------------------------- light: one ray a point, laid over each other

const LIGHT = COMMON + `
  uniform sampler2D ground, peaks, print; uniform vec3 eye, ex, ey, ez; uniform vec4 lens, phones, birds[2], poses[4]; vec4 bird, pose, pose2; uniform float dial, frame;
  
  const vec3 SUN = normalize(vec3(-.86, .47, -.10)), SUNLIGHT = vec3(6.9, 5.7, 4.0);
  const vec3 WOOL = vec3(.012, .26, .105), DARK = vec3(.004, .075, .042), CREAM = vec3(.84, .77, .62), RED = vec3(.82, .12, .016);
  int dim = 0; vec2 dots;
  vec2 roll() { dim++; vec2 o = hash2(dots + vec2(dim) * 17.31 + frame * 3.77); return fract(o + float(stage_ray) * vec2(.7548776662, .5698402910)); }
  vec3 heaven(vec3 d) { float up = clamp(d.y, 0., 1.); vec3 c = mix(vec3(.80, .92, .84), vec3(.62, .80, .92), sqrt(up)); return c * .82 + vec3(1.1, .95, .75) * pow(max(dot(d, SUN), 0.), 6.) * .7; }

  // ---- threads
  float tuftOf(ivec2 c, float when) { vec2 h = texelFetch(ground, clamp(c, ivec2(0), N - 1), 0).xy; return mix(h.x, h.y, when); }
  bool rug(vec3 o, vec3 d, float far, float when, float loose, out float T, out vec3 n, out ivec2 C, out float tallness) {
    const float TOP = 31.; float t = 0.; T = far;
    if (o.y > TOP) { if (d.y >= 0.) return false; t = (TOP - o.y) / d.y; }
    float end = min(far, d.y < 0. ? -o.y / d.y : (TOP - o.y) / max(d.y, 1e-4));
    vec2 g = (o.xz - ORG) / P, dg = d.xz / P; dg = mix(dg, vec2(1e-5), lessThan(abs(dg), vec2(1e-5))); vec2 inv = 1. / dg, s = step(0., dg);
    for (int i = 0; i < 300 && t < end; i++) {
      ivec2 c = ivec2(floor(g + dg * (t + 1e-3))), b = c >> 3; float y = o.y + d.y * t;
      vec2 x = (vec2(b * 8) + s * 8. - g) * inv; float te = min(x.x, x.y), m = texelFetch(peaks, clamp(b, ivec2(0), N / 8 - 1), 0).x;
      if (min(y, o.y + d.y * te) > m) { t = max(te, t + 1e-3); continue; }
      x = (vec2(c) + s - g) * inv; te = min(x.x, x.y); float h = tuftOf(c, when);
      if (min(y, o.y + d.y * te) < h) {
        vec2 k = hash2(vec2(c) + .5), at = ORG + (vec2(c) + .5 + (k - .5) * .14) * P; float r = P * (.47 - .05 * k.x) * (1. - .30 * loose * loose), cap = r * 1.5;
        vec2 e = o.xz - at; float A = dot(d.xz, d.xz), B = dot(e, d.xz), D = B * B - A * (dot(e, e) - r * r);
        if (D > 0.) {
          float q = (-B - sqrt(D)) / A, hy = o.y + d.y * q;
          if (q > 0. && hy < h - cap && hy > 0.) { if (q < far) { T = q; n = vec3(e + d.xz * q, 0.).xzy / r; C = c; tallness = h; return true; } }
          else { vec3 w = vec3(1. / r, 1. / cap, 1. / r), oo = (o - vec3(at.x, h - cap, at.y)) * w, dd = d * w; float a = dot(dd, dd), bb = dot(oo, dd), cc = dot(oo, oo) - 1., dis = bb * bb - a * cc;
            if (dis > 0.) { q = (-bb - sqrt(dis)) / a; if (q > 0. && q < far && o.y + d.y * q >= h - cap - 1e-3) { T = q; n = normalize((oo + dd * q) * w); C = c; tallness = h; return true; } } }
        }
      }
      t = max(te, t + 1e-3);
    }
    if (t < end) { T = t; n = vec3(0, 1, 0); C = ivec2(floor(g + dg * T)); tallness = 1.3; return true; }             // so far off that it is only a colour
    if (d.y < 0. && -o.y / d.y < far) { T = -o.y / d.y; n = vec3(0, 1, 0); C = ivec2(floor(g + dg * T)); tallness = 0.; return true; }
    return false;
  }
  vec3 wool(ivec2 c, vec3 p, inout vec3 n, float tallness) {
    vec4 k = texelFetch(ground, clamp(c, ivec2(0), N - 1), 0); vec2 j = hash2(vec2(c) + 5.5); float dye = k.z, at = p.y / max(tallness, .1);
    if (k.w > .1 && tallness > 4.) { if (k.w > .85 && k.w < .95) dye = at > .34 ? 1. : -.75; else if (at > .48 && at < .80) dye = k.w > .8 ? 1. : k.w > .4 ? -.3 : -1.; else if (at < .12) dye = -1.; else dye = k.w < .4 ? -.8 : 0.; }
    vec3 col = dye > 0. ? mix(WOOL, CREAM, dye) : mix(WOOL, DARK, -dye);
    col *= .78 + .44 * j.x; col = mix(col, col * vec3(1.25, 1.02, .85), j.y * .5);
    vec2 centre = ORG + (vec2(c) + .5) * P, e = p.xz - centre; float a = atan(n.z, n.x), turn = sin(a * 2. + p.y * 11. + j.x * 6.);           // two strands, twisted
    if (n.y < .1) { n = normalize(n + vec3(0., turn * .45, 0.)); col *= .80 + .20 * turn; }
    else { vec2 q = rot(j.y * 6.28) * e / P; n = normalize(n + vec3(sin(q.x * 14.), 0., cos(q.y * 11.)) * .28); col *= .86 + .28 * noise(p.xz * 26. + j * 40.); }
    return col * (.45 + .55 * smoothstep(-.1, 1., min(p.y, 1.6) + .1));
  }

  // ---- the headphones, lying on their pads: x from cup to cup, z towards the band
  float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
  float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
  const float CUP = 8.2, ARC = 8.6, UP = 7.6;
  float band(vec3 p) { return p.z > UP ? length(vec2(p.x, p.z - UP)) - ARC : abs(p.x) - ARC; }
  // Which part is nearest: 1 pad, 2 shell, 3 dial, 4 knitted band, 5 steel, 6 the other lid.
  vec2 phonesAt(vec3 p) {
    vec3 q = vec3(abs(p.x), p.yz); vec2 c = q.xz - vec2(CUP, 0.); float r = length(c); vec2 best = vec2(1e3, 0.); float d;
    d = length(vec2(max(abs(r - 3.0) - .35, 0.), max(abs(p.y - 1.15) - .12, 0.))) - .95; best = d < best.x ? vec2(d, 1.) : best;
    d = box(vec2(r, p.y - 2.75), vec2(4.15, .78), .42); best = d < best.x ? vec2(d, 2.) : best;
    if (p.x > 0.) { float a = atan(c.y, c.x) + dial, w = .045 * smoothstep(2.3, 2.6, r) * cos(a * 48.); d = box(vec2(r, p.y - 3.95), vec2(2.62 + w, .68), .16); d = max(d, -(length(vec3(c.x, p.y - 12.4, c.y)) - 7.95)); best = d < best.x ? vec2(d * .8, 3.) : best; }
    else { d = box(vec2(r, p.y - 3.5), vec2(2.62, .16), .10); best = d < best.x ? vec2(d, 6.) : best; }
    d = c.y > -.4 ? length(vec2(length(c) - 4.62, p.y - 2.7)) - .20 : length(vec3(abs(c.x) - 4.62, p.y - 2.7, c.y + .4)) - .42; best = d < best.x ? vec2(d, 5.) : best;    // the fork
    float along = p.z, u = band(p);
    if (p.z > 3.8) { d = box(vec2(u, p.y - 2.7), vec2(.09, .75), .08); best = d < best.x ? vec2(max(d, 4.4 - p.z), 5.) : best; }
    if (p.z > 6.) { d = box(vec2(u, p.y - 2.75), vec2(.62, 1.55), .55); d = max(d, 6.6 - p.z); best = d < best.x ? vec2(d, 4.) : best; }
    return best;
  }
  float knit(vec2 q) { float x = abs(fract(q.x) - .5) * 2., y = fract(q.y + x * .62); y = 2. * y - 1.; return step(0., y) * sqrt(max(0., 1. - y * y)) * smoothstep(0., .22, x) * smoothstep(1.02, .8, x); }

  // ---- the robin, facing x
  float egg(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / b; }
  float limb(vec3 p, vec3 a, vec3 b, float r0, float r1) { vec3 q = p - a, w = b - a; float h = clamp(dot(q, w) / dot(w, w), 0., 1.); return length(q - w * h) - mix(r0, r1, h); }
  vec3 headed(vec3 p) { p -= vec3(1.75, 7.45, 0.); p.xz = rot(-pose.x) * p.xz; p.yz = rot(pose.y) * p.yz; p.xy = rot(-pose.z) * p.xy; return p; }
  vec3 bodied(vec3 p) { p.y -= 4.75; p.xy = rot(-.68) * p.xy; return p; }
  // 1 feathers of the body, 2 the head, 3 a wing, 4 the tail, 5 the beak, 6 the legs, 7 an eye
  vec2 robinAt(vec3 p) {
    vec3 b = bodied(p); float puff = 1. + .012 * pose2.x, d; vec2 best;
    float body = egg(b - vec3(.1, -.05, 0.), vec3(3.05, 2.42, 2.38) * puff); body = smin(body, length(p - vec3(.95, 4.75, 0.)) - 2.18 * puff, 1.); body = smin(body, egg(b - vec3(-2.7, .45, 0.), vec3(1.7, .95, 1.05)), 1.3);
    vec3 h = headed(p); float head = egg(h, vec3(1.62, 1.44, 1.38)); float throat = length(p - mix(vec3(2.0, 6.5, 0.), vec3(2.25, 6.45, 0.), pose.w)) - (1.05 + .26 * pose.w); head = smin(head, throat, .7);
    best = vec2(smin(body, head, 1.15), body < head ? 1. : 2.);
    vec3 w = b; w.z = abs(w.z); w -= vec3(-.75, .28, 1.90); w.xy = rot(.07) * w.xy; w.xz = rot(.15) * w.xz; d = egg(w, vec3(2.85, 1.28, .46)); d = min(d, egg(w - vec3(-2.3, -.12, -.2), vec3(2.3, .46, .20))); best = vec2(smin(best.x, d, .30), d < best.x ? 3. : best.y);
    vec3 q = b - vec3(-3.7, .55, 0.); q.xy = rot(.04 - .6 * pose2.y) * q.xy; { float z = abs(q.z), wide = .52 - .07 * q.x; q.y += .10 * z * z; d = box(vec2(q.x + 1.9, q.y), vec2(2.8, .10), .09); d = max(d, z - wide); d = max(d, -(q.x + 4.75 - .55 * abs(z - .36))); best = vec2(smin(best.x, d * .85, .30), d < best.x && q.x < .3 ? 4. : best.y); }
    float gape = pose2.z * .34; q = h - vec3(1.42, .02, 0.); q.xy = rot(-gape * .45) * q.xy; d = max(limb(q, vec3(-.3, .02, 0.), vec3(1.22, -.03, 0.), .30, .03), -q.y - .02); q = h - vec3(1.42, -.02, 0.); q.xy = rot(gape * .8) * q.xy; d = min(d, max(limb(q, vec3(-.3, -.02, 0.), vec3(1.10, .02, 0.), .28, .03), q.y - .01)); if (d < best.x) best = vec2(d * .9, 5.);
    q = vec3(p.x, p.y, abs(p.z)); if (p.y < 3.6) { d = smin(limb(q, vec3(-.35, 2.9, .75), vec3(-.5, 2.0, .82), .42, .12), limb(q, vec3(-.5, 2.0, .82), vec3(.1, .13, .92), .095, .09), .15); d = min(d, limb(q, vec3(.1, .10, .92), vec3(1.35, .03, .92), .10, .05)); d = min(d, limb(q, vec3(.1, .10, .92), vec3(1.1, .03, 1.5), .10, .05)); d = min(d, limb(q, vec3(.1, .10, .92), vec3(1.1, .03, .42), .10, .05)); d = min(d, limb(q, vec3(.1, .10, .92), vec3(-.8, .03, .88), .10, .05)); if (d < best.x) best = vec2(d, 6.); }
    q = h - vec3(.66, .24, 0.); q.z = abs(q.z) - 1.10; d = length(q) - .285; if (d < best.x + .03) best = vec2(min(d, best.x), 7.);
    return best;
  }
  vec3 feathers(vec3 p, float part, inout vec3 n, out float gloss) {
    gloss = 0.; vec3 b = bodied(p), h = headed(p);
    const vec3 BROWN = vec3(.150, .098, .045), GREY = vec3(.25, .30, .33), WHITE = vec3(.80, .76, .68), ORANGE = vec3(.84, .135, .012);
    if (part > 6.5) { gloss = 1.; return vec3(.006, .004, .003); }
    if (part > 5.5) { gloss = .15; if (p.y > 1.9) return WHITE * .6; return vec3(.12, .05, .028) * (.7 + .5 * step(.5, fract(p.y * 4.))); }
    if (part > 4.5) { gloss = .35; return vec3(.035, .028, .024); }
    float fine = noise(vec2(b.x * 5., b.z * 11. + b.y * 11.)) * .5 + noise(vec2(b.x * 11., (b.z + b.y) * 27.)) * .5;
    if (part > 3.5) return BROWN * vec3(1.0, .86, .74) * (.55 + .5 * fine) * (.60 + .45 * smoothstep(.0, .12, abs(abs(b.z) - .28)) * smoothstep(.0, .09, abs(b.z)));
    if (part > 2.5) {                                                                                      // a wing: small feathers in rows, then the long ones
      vec2 w = vec2(-b.x, b.y - .3); float longer = smoothstep(.2, .9, w.x), i = floor(w.x * 2.2), cover = length(fract(vec2(w.x * 2.2, w.y * 2.6 + .5 * mod(i, 2.))) - vec2(.0, .5)), row = fract(w.y * 2.9 - w.x * .30 - w.x * w.x * .055 + .10 * fine);
      vec3 c = BROWN * (.72 + .5 * fine); c *= mix(.80 + .28 * smoothstep(.75, .4, cover), .74 + .34 * smoothstep(0., .45, row), longer); return mix(c, vec3(.46, .33, .17), .32 * smoothstep(.72, .97, row) * longer + .22 * smoothstep(.16, .0, abs(w.x - .55 + .3 * w.y)) * fine * 1.6);
    }
    // On the head and the body: where is the red, and the grey that runs round it?
    float red = (length((p - vec3(2.45, 5.35, 0.)) / vec3(2.2, 2.05, 1.95)) - 1.) * 2., mask = (length((h - vec3(1.25, -.35, 0.)) / vec3(1.22, 1.02, 1.75)) - 1.) * 1.1, edge = smin(red, mask, .5) + (fine - .5) * .4;
    float side = abs(p.z), top = smoothstep(-.35, .55, b.y + .10 + (fine - .5) * .7); vec3 under = mix(WHITE, vec3(.50, .40, .24), smoothstep(1.1, 2.1, side) * .55), c = mix(under, BROWN * 1.12, top);
    c = mix(c, BROWN * 1.08, smoothstep(-.15, .25, h.y - .05 + (fine - .5) * .3) * smoothstep(2.6, 1.8, length(h)));
    c = mix(mix(c, GREY, smoothstep(3.6, 4.6, p.y)), c, smoothstep(.15, .62, edge)); c = mix(ORANGE * (.80 + .42 * fine), c, smoothstep(-.10, .14, edge)); n = normalize(n + (fine - .5) * .35); return c * (.80 + .35 * fine);
  }

  // ---- whatever a ray meets
  struct Hit { float t; vec3 n; vec3 col; float gloss; float what; };
  bool within(vec3 o, vec3 d, vec3 lo, vec3 hi, out float a, out float b) { vec3 i = 1. / d, x = (lo - o) * i, y = (hi - o) * i, mn = min(x, y), mx = max(x, y); a = max(max(mn.x, mn.y), max(mn.z, 0.)); b = min(mx.x, min(mx.y, mx.z)); return a < b; }
  vec3 toPhones(vec3 p) { p -= phones.xyz; p.xz = p.xz * rot(phones.w); return p; }
  bool take(int i) { bird = birds[i]; pose = poses[i * 2]; pose2 = poses[i * 2 + 1]; return bird.y > -50.; }
  vec3 toBird(vec3 p) { p -= bird.xyz; p.xz = rot(bird.w) * p.xz; return p; }
  bool meet(vec3 o, vec3 d, float far, float when, bool simple, out Hit hit) {
    float loose = roll().x, T; vec3 n; ivec2 c; float tallness; hit.t = far; hit.what = 0.; hit.gloss = 0.; bool any = false; float a, b;
    vec3 po = toPhones(o), pd = d; pd.xz = pd.xz * rot(phones.w);
    if (within(po, pd, vec3(-13.2, .1, -5.2), vec3(13.2, 4.7, 17.), a, b)) { float t = a; vec2 m; for (int i = 0; i < 90 && t < min(b, hit.t); i++) { m = phonesAt(po + pd * t); if (m.x < .004) break; t += m.x * .92; }
      if (t < min(b, hit.t) && m.x < .02) { any = true; hit.t = t; hit.what = 10. + m.y; } }
    vec3 bo, bd; int whose = 0; for (int w = 0; w < 2; w++) if (take(w)) { bo = toBird(o); bd = d; bd.xz = rot(bird.w) * bd.xz;
    if (within(bo, bd, vec3(-8.5, 0., -3.4), vec3(5., 11., 3.4), a, b)) { float t = a; vec2 m; float f = .11 * loose * loose; for (int i = 0; i < 90 && t < min(b, hit.t); i++) { m = robinAt(bo + bd * t); if (m.y < 4.5) m.x += f; if (m.x < .004) break; t += m.x * .85; }
      if (t < min(b, hit.t) && m.x < .02) { any = true; hit.t = t; hit.what = 20. + m.y; whose = w; } } }
    if (rug(o, d, hit.t, when, loose, T, n, c, tallness)) { any = true; hit.t = T; hit.n = n; hit.what = 1.; vec3 nn = n; hit.col = wool(c, o + d * T, nn, tallness); hit.n = nn; }
    if (!any || simple && hit.what < 5.) return any;
    vec2 e = vec2(.012, 0.);
    if (hit.what > 19.) { take(whose); bo = toBird(o); bd = d; bd.xz = rot(bird.w) * bd.xz; vec3 p = bo + bd * hit.t; float k = hit.what - 20.; e.x = .03; n = normalize(vec3(robinAt(p + e.xyy).x - robinAt(p - e.xyy).x, robinAt(p + e.yxy).x - robinAt(p - e.yxy).x, robinAt(p + e.yyx).x - robinAt(p - e.yyx).x)); hit.col = feathers(p, k, n, hit.gloss); n.xz = n.xz * rot(bird.w); hit.n = n; }
    else if (hit.what > 9.) { vec3 p = po + pd * hit.t; float k = hit.what - 10.; n = normalize(vec3(phonesAt(p + e.xyy).x - phonesAt(p - e.xyy).x, phonesAt(p + e.yxy).x - phonesAt(p - e.yxy).x, phonesAt(p + e.yyx).x - phonesAt(p - e.yyx).x));
      vec2 r = vec2(abs(p.x) - CUP, p.z), rw = rot(phones.w) * r; hit.gloss = .35;
      if (k < 1.5) { float an = atan(r.y, r.x), y = p.y + (length(r) - 3.) * .6; vec2 q = vec2(an * 22., y * 7.); float s = knit(q); hit.col = vec3(.10, .17, .14) * (.35 + .8 * s); hit.gloss = 0.; }
      else if (k < 2.5) { vec2 u = rw / 9. + .5; hit.col = vec3(.80, .76, .66); if (p.x > 0. && n.y > .8) hit.col = mix(hit.col, vec3(.02, .07, .045), texture(print, vec2(u.x, 1. - u.y)).r); if (abs(p.y - 2.62) < .025) hit.col *= .3; }
      else if (k < 3.5) { hit.col = RED; float an = atan(rw.y, rw.x) + dial; vec2 q = vec2(cos(an), sin(an)) * length(r); if (n.y > .7 && abs(q.x) < .09 && q.y > 1.1 && q.y < 2.35) hit.col = CREAM; hit.gloss = .25; if (n.y > .5) { n.xz += normalize(r) * sin(length(r) * 80.) * .05; n = normalize(n); } }
      else if (k < 4.5) { float s = p.z > UP ? atan(p.x, p.z - UP) * ARC : (ARC * 1.5708 + UP - p.z) * sign(p.x); vec2 q = vec2(p.y * 3.4 + band(p) * 2.6 * step(.4, abs(n.y)), s * 3.6); float a0 = knit(q.xy), dx = p.z < 6.75 ? 0. : knit(q + vec2(.06, 0.)) - a0; hit.col = CREAM * (.42 + .62 * a0); n = normalize(n - vec3(0., dx, 0.)); hit.gloss = 0.; if (p.z < 6.75) hit.col = vec3(.30, .31, .29); }
      else if (k < 5.5) { hit.col = vec3(.34, .36, .35); hit.gloss = .8; }
      else { hit.col = vec3(.80, .76, .66) * .92; float dd = length(r); vec2 g = fract(r * 3.6) - .5; if (dd < 2.3 && length(g) < .24) hit.col = vec3(.03, .05, .04); }
      n.xz = rot(phones.w) * n.xz; hit.n = n; }
    return true;
  }
  bool dark(vec3 o, vec3 d, float far, float when) {
    float T, h, a, b, loose = roll().x; vec3 n; ivec2 c;
    vec3 po = toPhones(o), pd = d; pd.xz = pd.xz * rot(phones.w); if (within(po, pd, vec3(-13.2, .1, -5.2), vec3(13.2, 4.7, 17.), a, b)) { float t = a; for (int i = 0; i < 50 && t < b; i++) { float m = phonesAt(po + pd * t).x; if (m < .01) return true; t += m; } }
    for (int w = 0; w < 2; w++) if (take(w)) { vec3 bo = toBird(o), bd = d; bd.xz = rot(bird.w) * bd.xz; if (within(bo, bd, vec3(-8.5, 0., -3.4), vec3(5., 11., 3.4), a, b)) { float t = a; for (int i = 0; i < 50 && t < b; i++) { float m = robinAt(bo + bd * t).x + .03; if (m < .02) return true; t += m; } } }
    return rug(o, d, far, when, loose, T, n, c, h);
  }
  vec3 ball(vec3 n, vec2 u) { float z = 1. - 2. * u.x, s = sqrt(max(0., 1. - z * z)), a = 6.2831853 * u.y; return normalize(n + .999 * vec3(s * cos(a), s * sin(a), z)); }
  void ray() {
    dim = 0; dots = gl_FragCoord.xy; vec2 j = roll(), u = (gl_FragCoord.xy + j - .5 - vec2(${W / 2}., ${H / 2}.)) / ${W / 2}.; vec2 l = roll(); float when = roll().x, a = 6.2831853 * l.y;
    vec3 aim = eye + (ez + (ex * u.x + ey * u.y) * lens.x) * lens.y, o = eye + (ex * cos(a) + ey * sin(a)) * sqrt(l.x) * lens.z, d = normalize(aim - o);
    Hit h; vec3 mist = vec3(.022, .37, .165);
    if (!meet(o, d, 2000., when, false, h)) { glow = mist; return; }
    vec3 p = o + d * h.t, n = h.n; if (dot(n, d) > 0.) n = reflect(n, d); vec3 from = p + n * .02;
    vec2 s = roll(); float sa = 6.2831853 * s.y; vec3 sx = normalize(cross(SUN, vec3(0, 1, 0))), sy = cross(SUN, sx), sun = normalize(SUN + (sx * cos(sa) + sy * sin(sa)) * sqrt(s.x) * .035);
    float wrap = h.what < 5. || h.what > 19. ? .22 : 0., nl = max((dot(n, sun) + wrap) / (1. + wrap), 0.); vec3 in_ = vec3(0.); if (nl > 0. && !dark(from, sun, 200., when)) in_ = SUNLIGHT * nl;
    vec3 b = ball(n, roll()); Hit g; vec3 sky; if (meet(from, b, 60., when, true, g)) { if (g.what > 5.) sky = g.col * .5; else sky = g.col * (.34 + .9 * max(dot(g.n, SUN), 0.) * smoothstep(0., 3., g.t)); } else sky = heaven(b);
    in_ += sky; light = in_; paint = h.col;
    if (h.what < 5. || h.what > 19. && h.gloss < .1) paint *= 1. + .35 * pow(1. - abs(dot(n, d)), 3.);
    if (h.gloss > 0.) { vec3 r = reflect(d, n); float f = .04 + .96 * pow(1. - max(dot(n, -d), 0.), 5.); if (h.what > 14.5 && h.what < 15.5) f = .75; vec3 env = r.y > .05 ? heaven(r) * (1. + 2.2 * smoothstep(.75, .95, dot(r, normalize(vec3(-.5, .8, -.2))))) : WOOL * .5; glow += env * f * min(1., h.gloss * 2.); glow += SUNLIGHT * h.gloss * step(.01, dot(in_, vec3(1.)) - 1.5) * pow(max(dot(r, SUN), 0.), h.gloss > .9 ? 400. : 40.) * (h.gloss > .9 ? 14. : .30); }
    float fog = 1. - exp(-max(h.t - (lens.w > 0. ? 95. : 150.), 0.) / (lens.w > 0. ? 60. : 420.));
    paint *= 1. - fog; glow = min(mix(glow, mist, fog), vec3(12.)); far = h.t; facing = h.what < 5. ? vec3(0, 1, 0) : n;      // the pile as one floor: by itself every thread faces its own way
  }
  uniform sampler2D words; uniform float seed, bright, shade;
  vec3 finish(vec3 c) {
    vec4 w = textureLod(words, at, 0.);
    float near = 0.; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) near += textureLod(words, at + vec2(i, j) * 14. / vec2(${W}., ${H}.), 4.).a * float((3 - abs(i)) * (3 - abs(j))) / 81.;      // how many words are close by
    c *= bright * (1. - shade * smoothstep(0., .30, near)); vec2 v = at - .5; c *= 1. - .30 * dot(v, v) * 1.6;
    c = c * (1. + c / 7.) / (1. + c * .78); c = max(mix(vec3(dot(c, vec3(.25, .65, .10))), c, .96), 0.);
    c = pow(c, vec3(1. / 2.2)); c = c * .975 + .012;
    c = c * (1. - w.a) + w.rgb * .985;
    float g = hash(gl_FragCoord.xy + seed * 61.7) + hash(gl_FragCoord.xy * 1.31 + seed * 17.3) - 1.; return c + g * .028 * (1. - .6 * w.a);
  }`;


function program(code) {
  const p = gl.createProgram(), part = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + ""); gl.attachShader(p, s); };
  part(gl.VERTEX_SHADER, `#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0, 1); }`); part(gl.FRAGMENT_SHADER, `#version 300 es${code}`); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const at = {};
  return (u) => { gl.useProgram(p); for (const [k, v] of Object.entries(u)) { const l = at[k] ??= gl.getUniformLocation(p, k); if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, v); } else if (v.length) gl["uniform" + (v.vec ?? v.length) + "fv"](l, v); else gl.uniform1f(l, v); } };
}
const list = (v, n) => Object.assign(new Float32Array(v), { vec: n });
function board(w, h) { const tex = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { f, w, h, tex }; }
const ground = board(NX, NZ), peaks = board(NX / 8, NZ / 8);
const makeGround = program(GROUND), makePeaks = program(PEAKS), trace = stage.rays(film, LIGHT, { few: 8 });
const draw = (b) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); gl.drawArrays(gl.TRIANGLES, 0, 3); };

// ---------------------------------------------------------------- the words

const SWEEP = .80, FACE = "Seravek", CREAM = "#fff6e2", font = (px, w = 500) => `${w} ${px}px ${FACE}`, print = new OffscreenCanvas(1024, 1024);
{
  const S = print.width, g = print.getContext("2d"), k = S / 9; g.fillStyle = "#000"; g.fillRect(0, 0, S, S); g.translate(S / 2, S / 2); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  const round_ = (text, mid, px) => { g.font = `600 ${px}px ${FACE}`; const R = 3.36 * k, wide = [...text].map((x) => (g.measureText(x).width + px * .04) / R); let a = mid + wide.reduce((p, q) => p + q, 0) / 2; [...text].forEach((x, i) => { a -= wide[i] / 2; g.save(); g.rotate(a); g.translate(0, R); g.fillText(x, 0, 0); g.restore(); a -= wide[i] / 2; }); };
  round_("Street", 1.30, 88); round_("Indoors", -1.35, 88);
  for (let i = 0; i < 7; i++) { g.save(); g.rotate(mix(SWEEP, -SWEEP, i / 6)); g.beginPath(); g.arc(0, 3.34 * k, i % 6 ? 9 : 14, 0, TAU); g.fill(); g.restore(); }
}
const type = new OffscreenCanvas(W, H), ink = type.getContext("2d");
const said = (text, fn) => stage.says(text, fn);
function say(t, e) {
  ink.clearRect(0, 0, W, H); ink.fillStyle = CREAM; ink.textBaseline = "alphabetic"; ink.textAlign = "left";
  const title = () => said("Indoors Headphones with a dial for the street.", () => { ink.font = font(96, 700); ink.fillText("Indoors", 92, 150); ink.font = font(50); ink.fillText("Headphones with a dial for the street.", 96, 218); });
  // A caption stands on its source, as tall as it is loud, and goes down with it into the pile.
  const label = (s, size, where, rise = 0, mark = level(s, t)) => { if (mark < CALM + .6) return; const n = round(mark) + (t < TRAM ? " dB" : ""), foot = e.sees([where[0], 1, where[1]])[1], [x, y] = e.sees([where[0], PILE_ + tall(s, t) * 1.04 + 1.6, where[1]]), px = max(30, mark * size); ink.save(); ink.beginPath(); ink.rect(0, 0, W, foot); ink.clip(); ink.font = font(px, 600); const a = ink.measureText(s.name + " ").width; ink.font = font(px, 700); const b = ink.measureText(n).width; const at = max(y - rise, px * .75 + 48); let from = clamp(x - (a + b) / 2, 70, W - 70 - a - b); said(`${s.name} ${n}`, () => { ink.font = font(px, 500); ink.fillText(s.name, from, at); ink.font = font(px, 700); ink.fillText(n, from + a, at); }); ink.restore(); };
  if (t < DRILL) title();
  else if (t < TRAM) label(drill, 1.9, drill.at, 30);
  else if (t < SCOOT) label(tram, 1.9, [tramAt(t) - 24, 26], 30);
  else if (t < NEXT) label(scooter, 1.9, [scooterAt(t) - 1, -12]);
  else if (t < DIAL) label(neighbour, 1.9, neighbour.at);
  else if (t < WIDE) ;
  else if (t < NEAR) { label(drill, 1, drill.at, 46); label(tram, 1, [tramAt(t) - 15, 26]); label(scooter, 1, [scooterAt(t) - 1, -12]); label(cafe, 1, cafe.at, 26); label(neighbour, 1, neighbour.at); }
  else if (t < FAR) { said("Robin 44", () => { ink.font = font(96, 500); ink.fillText("Robin", 96, 930); const a = ink.measureText("Robin ").width; ink.font = font(96, 700); ink.fillText("44", 96 + a, 930); }); if (t > 19.65) said("It was here the whole time.", () => { ink.font = font(60); ink.fillText("It was here the whole time.", 98, 1010); }); }
  else if (t < LAST) { if (t > 23.0) { said("Robin 38", () => { ink.font = font(76, 500); ink.fillText("Robin", 1010, 300); const a = ink.measureText("Robin ").width; ink.font = font(76, 700); ink.fillText("38", 1010 + a, 300); }); said("So was this one.", () => { ink.font = font(54); ink.fillText("So was this one.", 1012, 372); }); } }
  else { title(); if (t > 26) said("Bird not included.", () => { ink.font = font(60); ink.fillText("Bird not included.", 96, 990); }); }
}
const PILE_ = 1.3;

// ---------------------------------------------------------------- one frame

stage.draw((t) => {
  t = min(t, stage.duration - 1e-3); const next = t + .5 / 30, e = eye(t), b = birdAt(t), p = placed(t);
  const LUMPS = [[-13, -2], [-4, 6], [5, -3], [13, 4], [-5, -8], [14, -7]], songs = [];
  for (let i = 0; i < SONGS; i++) songs[i] = sung(SONG, next - i / 40);
  makeGround({ told: list([...now(t), ...now(next)], 4), cafes: list(LUMPS.flatMap(([x, z], k) => [x, z, chat(k, t), chat(k, next)]), 4), song: list(songs, 1), reply: list(Array.from({ length: SONGS }, (_, i) => sung(ANSWER, t - i / 40)), 1), lag: .5 / 30 * 40, phones: [...p.at, p.turn], away: [...second.at, 0, 0], answer: (second.dB - CALM) * CM * step(22.7, 23.1, t) * (t < LAST ? 1 : 0) }); draw(ground);
  makePeaks({ ground: ground.tex }); draw(peaks);
  say(t, e);
  // The wool is a little darker under the words, but not where there is only mist behind them: there one would see it.
  trace({ ground: ground.tex, peaks: peaks.tex, print, words: type, seed: floor(t * stage.fps + .01) % 97 + 1, bright: .56, shade: t >= TRAM && t < SCOOT || t >= FAR && t < LAST ? 0 : .30, eye: e.at, ex: e.x, ey: e.y, ez: e.z, lens: [e.k, e.focus, e.lens, t >= NEAR || t >= TRAM && t < SCOOT ? 1 : 0], phones: [...p.at, p.turn], birds: [...b.at, b.turn, ...(t >= FAR && t < LAST ? [second.at[0], 1.2 + (second.dB - CALM) * CM * step(22.7, 23.1, t), second.at[1]] : [0, -99, 0]), 2.1], poses: [b.face, b.tilt, b.lift, b.throat, b.breath, b.tail, b.open, 0, .2, 0, .2, sung(ANSWER, t), 0, 0, sung(ANSWER, t), 0], dial: PI + mix(SWEEP, -SWEEP, dialAt(t) / 6), frame: floor(t * stage.fps + .01) % 211 });
  if (gl.isContextLost()) throw new Error("the graphics card has gone");
  const one = new Uint8Array(4); gl.readPixels(W / 2, H / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); if (one[0] + one[1] + one[2] < 6) throw new Error("a black frame");
});

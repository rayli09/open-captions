// ---------------------------------------------------------------- what is heard, and when

const END = 45;
const HUM = [0, 23.6], AGAIN = 42.6;                                // the fridge
const DRIPS = [2.6, 4.4, 6.2, 8, 9.8, 11.6, 13.4, 17, 18.8, 20.6, 22.4, 25.8, 27.4, 29, 30.6, 32.2];
                                                                    // (no drop at 15.2: nobody hears it under the train)
const BEAT = .42, TUNE = [[0, 0, 2], [2, 2, 1], [3, 4, 2], [5, 5, 1], [6, 4, 2], [8, 2, 1], [9, 1, 2]];  // beat, step of the scale, length
const TAKES = [{ at: 5.4, wrong: 6 }, { at: 11, wrong: 6 }];         // the same bars again, and the same wrong note
const TRAIN = [12.9, 16.3];
const NEAR = [25.4, 30.9];                                           // the camera goes up to the tap
const RAIN = 30, FULL = 37.5;
const MUM = [["Are", stage.cue("are")], ["you", stage.cue("you")], ["still", stage.cue("still")], ["up?", stage.cue("up")]];
const ME = [["Just", stage.cue("just")], ["thirsty.", stage.cue("thirsty")]];
const NIGHT = [["Good", stage.cue("good")], ["night,", stage.cue("night")], ["then.", stage.cue("then")]];

// What each sound is called. A name is shown once; after that its sound is enough.
const NAMES = [
  { on: "fridge", text: "[the fridge hums]", from: .3, to: 4.6 },
  { on: "tap", text: "[the tap drips]", from: 2.6, to: 6 },
  { on: "wall", text: "[next door, a piano]", from: 5.4, to: 9.6 },
  { on: "wall", text: "[the wrong note]", from: 9.75, to: 10.9 },
  { on: "wall", text: "[and again]", from: 11, to: 14.6 },
  { on: "door", text: "[Mum, from upstairs]", from: 17, to: 19.8 },
  { on: "me", text: "[you, whispering]", from: 20.2, to: 22.2 },
  { on: "fridge", text: "[the fridge stops]", from: 23.6, to: 25.4, quiet: true },
  { on: "wall", text: "[rain,", from: 35, to: END, line: 0 }, { on: "wall", text: "on everything]", from: 35.6, to: END, line: 1 },
  { on: "fridge", text: "[the fridge again]", from: 42.6, to: END },
];

// The light each sound gives.
const AMBER = [1, .52, .16], WATER = [.55, .86, 1], ROSE = [1, .42, .62], LAMP = [1, .74, .42], VOICE = [1, .86, .66], MINE = [.95, .97, 1], SILVER = [.62, .78, 1];

const W = 1920, H = 1080, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x;
const soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, ramp = (t, a, b) => clamp((t - a) / (b - a));
const chance = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- the kitchen: one photograph, lit by each sound alone

// Every sound has its patch of light, and every patch its own picture of the room, in white light, as bright as it gets once at `PEAK`.
const WINDOWS = 11;                                                 // the train is a row of patches, one after the other
const LIGHTS = ["fridge", "tap", "wall0", "wall1", "wall2", "hall0", "hall1", "hall2", "hall3", ...Array.from({ length: WINDOWS }, (_, i) => `train${i}`), "me", "rain0", "rain1", "name"];
const PEAK = [0.367, 0.894, 0.717, 0.656, 0.549, 1.17, 1.17, 1.15, 1.17, 0.215, 0.274, 0.322, 0.494, 0.712, 0.616, 0.412, 0.219, 0.14, 0.105, 0.0685, 0.201, 0.304, 0.273, 0.289];
const picture = (name) => { const p = new Image(); p.src = `assets/pictures/${name}.webp`; return p; }, ROOM = LIGHTS.map(picture), TAP = picture("sink"), ready = Promise.all([...ROOM, TAP].map((p) => p.decode()));

// Where words stand in the photograph: [left, top, width, height in its pixels; dots of the sheet for a pixel].
const PLACES = {
  wide: { fridge: [118, 235, 450, 172, 1.79], tap: [537, 262, 416, 284, 1.79], wall: [956, 165, 540, 340, 1.79], door: [1017, 164, 485, 139, 1.79], hall: [1531, 205, 237, 592, 2.16], train: [350, 159, 808, 418, 1.505], me: [307, 712, 1306, 405, 1.225], rain: [604, 217, 300, 251, 2.35] },
  near: { drop: [165, 235, 1241, 690, .87], rain: [736, -10, 1190, 300, .59] },
};
const HALL = [1531, 1768, 849];                                     // the doorway from left to right, and where its floor begins
const PANES = [[604, 691], [701, 807], [817, 905]].flatMap(([a, b]) => [[a, 217, b, 336], [a, 349, b, 468]]);
const MOUTH = [980, 320], POOL = [984, 916];                        // near: where the drop hangs, and where it lands

// ---------------------------------------------------------------- words that shine: a sheet for each place in the room

const PAD = 150;                                                   // room round the words for their glow
const SHEETS = Object.fromEntries([...new Set([...Object.keys(PLACES.wide), ...Object.keys(PLACES.near)])].map((name) => { const [, , w, h, dots] = PLACES.wide[name] ?? PLACES.near[name]; return [name, { w: Math.round(w * dots), h: Math.round(h * dots) }]; }));
const sheet = Object.assign(document.createElement("canvas"), { width: 4096, height: 4096 }).getContext("2d");
{ let x = 0, y = 0, tall = 0; for (const s of Object.values(SHEETS).sort((a, b) => b.h - a.h)) { const w = s.w + PAD * 2, h = s.h + PAD * 2; if (x + w > 4096) { x = 0; y += tall; tall = 0; } s.slot = [x, y, w, h]; x += w; tall = Math.max(tall, h); if (y + h > 4096) throw new Error("the sheets do not fit"); } }
const NAMED = Object.keys(SHEETS);
const css = (c, a = 1) => `rgb(${c.map((v) => Math.round(255 * v)).join(" ")} / ${a})`;
const face = (g, size, weight = 400) => { g.font = `${weight} ${size}px "Gill Sans"`; g.textBaseline = "alphabetic"; };
// Draws on the sheet of one place, in its own dots, from its own corner.
function on(place, fn) { const s = SHEETS[place], g = sheet; g.save(); g.beginPath(); g.rect(...s.slot); g.clip(); g.translate(s.slot[0] + PAD, s.slot[1] + PAD); fn(g, s.w, s.h); g.restore(); }

// Each hears the time and says how brightly it shines.
const humming = (t) => { const one = (a, b) => t < a || t >= b ? 0 : 1; const run = one(...HUM) + one(AGAIN, 99); const start = t >= AGAIN ? .55 + .45 * soft((t - AGAIN) / .8) + .5 * Math.exp(-(t - AGAIN) * 9) : 1; const end = t < HUM[1] && t > HUM[1] - .5 ? 1 + .22 * Math.sin((t - HUM[1]) * 60) : 1; return run * start * end * (.93 + .05 * Math.sin(t * 5.3) + .03 * Math.sin(t * 13.1)); };
const since = (t, list) => { const i = list.findLastIndex((at) => t >= at - 1e-6); return i < 0 ? 99 : t - list[i]; };
const dripping = (t) => { const s = since(t, DRIPS); return Math.exp(-s * 3.4) * (s < 0 ? 0 : 1); };
const NOTES = TAKES.flatMap(({ at, wrong }, take) => TUNE.map(([beat, step, long], i) => ({ at: Math.round((at + beat * BEAT) * 30) / 30, step: i === wrong ? step + .5 : step, long: long * BEAT, i, take, wrong: i === wrong })));
const sounding = (t, n) => t < n.at ? 0 : Math.exp(-(t - n.at) * 1.5) * Math.min(1, (t - n.at) * 30 + .4);
const raining = (t) => soft(ramp(t, RAIN, FULL)) ** 1.5;
const passing = (t) => { const p = (t - TRAIN[0]) / (TRAIN[1] - TRAIN[0]); return p; };

const DROPS = Array.from({ length: 900 }, (_, i) => { const p = (i + .5) / 900, at = RAIN + .1 + (END + 3 - RAIN) * p ** .62; return { at, x: chance(i), y: chance(i + 500) ** 1.2 * .85, size: 26 + 62 * chance(i + 900) ** 2.2, word: ["t", "p", "k", "t", "d", "tk", "pt"][Math.floor(chance(i + 1300) * 7)], run: .3 + 1.2 * chance(i + 1700) }; });

function write(t) {
  const g = sheet; g.clearRect(0, 0, 4096, 4096);
  for (const { on: place, text, from, to, quiet, line = -1 } of NAMES) if (t >= from && t < to) on(place, (g, w) => {
    const a = quiet ? soft((t - from - .5) / .3) * .5 : Math.min(1, soft((t - from) / .1)) * (to < END ? 1 - soft((t - to + .35) / .35) : 1);
    if (a <= 0) return; g.globalAlpha = a; face(g, 92, 400);
    const at = { fridge: [0, 258], tap: [w / 2, 6], wall: [w / 2, 566], door: [w - 34, 92], me: [w / 2, 84] }[place]; g.textAlign = { fridge: "left", tap: "center", wall: "center", door: "right", me: "center" }[place];
    g.fillStyle = quiet ? "#8a8d8c" : css({ fridge: [1, .95, .84], tap: [.86, .96, 1], wall: line >= 0 ? [.86, .93, 1] : [1, .78, .84], door: [1, .93, .82], me: MINE }[place]);
    if (place === "fridge" && t < 23) g.textBaseline = "alphabetic"; if (line >= 0) { face(g, 142, 400); g.textAlign = "left"; at[0] = 30; at[1] = 190 + line * 180; }
    stage.says(text, () => g.fillText(text, at[0], at[1]));
  });
  // mmmmm, for as long as it hums
  const hum = humming(t); if (hum > .02) on("fridge", (g) => { face(g, 96, 700); g.textAlign = "left"; const word = "mmmmmmm"; g.globalAlpha = Math.min(1, hum); stage.says("mmmm", () => [...word].forEach((c, i) => { g.fillStyle = css([1, .80 + .08 * Math.sin(t * 9 - i * .9), .46]); g.fillText(c, i * 92, 158 + 5 * Math.sin(t * 21 - i * 1.3) * hum); })); });
  // tk: the letters jump out of the sink as the water does.
  const s = since(t, DRIPS), a = Math.exp(-Math.max(0, s - .28) * 5.5);
  if (s < 1.2) for (const [place, size, x, y] of [["tap", 190, .5, 330], ["drop", 330, .3, 470]]) on(place, (g, w) => { face(g, size, 300); g.textAlign = "center"; g.globalAlpha = a; g.fillStyle = css([.86, .96, 1]); const up = (k) => size * (.62 * Math.min(1, (s + .034) / .14) * (2 - Math.min(1, (s + .034) / .14)) - .5 * Math.max(0, s - .2 - k * .05) ** 2 * 3); stage.says("tk", () => { g.fillText("t", w * x - size * .2, y - up(0)); g.fillText("k", w * x + size * .2, y - up(1) * 1.12); }); });
  // The piano: five lines, and each note where it is high or low.
  if (t > TAKES[0].at - .2 && t < 17) on("wall", (g, w) => { const line = (k) => 400 - k * 44; const all = 1 - soft((t - 15.6) / 1); g.globalAlpha = .42 * all; g.fillStyle = css(ROSE); for (let k = 0; k < 5; k++) g.fillRect(70, line(k), w - 140, 3);
    for (const n of NOTES) { const loud = sounding(t, n); if (loud < .02 || (n.take === 0 && t >= TAKES[1].at - .2)) continue; g.globalAlpha = Math.min(1, (.42 + 1.2 * loud) * all); g.fillStyle = css(n.wrong ? [1, .3, .2] : [1, .74, .82]); g.save(); g.translate(130 + n.i * (w - 260) / 6, line(n.step * .5 + .5) + 2); g.rotate(-.35); g.beginPath(); g.ellipse(0, 0, 32, 23, 0, 0, 7); g.fill(); g.restore(); g.fillRect(130 + n.i * (w - 260) / 6 + 26, line(n.step * .5 + .5) - 128, 5, 122); } });
  // The train says its name once in every carriage: close together as it comes, wide apart as it goes.
  const p = passing(t); if (p > -.1 && p < 1.1) on("train", (g, w, h) => { face(g, 250, 700); g.textAlign = "center"; g.fillStyle = css([1, .84, .58]); const word = "a late train"; const x0 = mix(w + 1500, -1500, p), wideness = mix(.86, 1.7, soft(p)); stage.says("a late train", () => { g.textAlign = "left"; const long = g.measureText(word).width, wide = (k) => (g.measureText(word.slice(0, k)).width - long / 2) * wideness; [...word].forEach((c, i) => g.fillText(c, x0 + wide(i), 400)); }); });
  // Voices.
  const say = (words, place, till, draw) => { if (t >= words[0][1] && t < till) on(place, (g, w, h) => { const out = till < END ? 1 - soft((t - till + .5) / .5) : 1; words.forEach(([word, at], i) => { if (t < at) return; const next = words[i + 1]?.[1] ?? 1e9; g.globalAlpha = out * (t < next ? 1 : .78); g.fillStyle = css([1, .93, .82]); stage.says(word, () => draw(g, word, i, w, h)); }); }); };
  const stairs = (g, word, i, w) => { face(g, 250, 400); g.textAlign = "center"; const size = 250 * Math.min(1, (w - 96) / g.measureText(word).width); face(g, size, 400); g.fillText(word, w / 2 - 14, 232 + i * 290); };
  say(MUM, "hall", 20, stairs); say(NIGHT, "hall", 99, stairs);
  say(ME, "me", 22.2, (g, word, i, w) => { face(g, 210, 300); g.textAlign = "left"; g.fillStyle = css(MINE); const gap = g.measureText("Just ").width, all = g.measureText("Just thirsty.").width; g.fillText(word, (w - all) / 2 + (i ? gap : 0), 330); });
  // Rain, on the glass.
  if (t > RAIN) on("rain", (g, w, h) => stage.says("t p k", () => { for (const d of DROPS) { const s = t - d.at; if (s < 0) continue; const fall = Math.max(0, s - d.run) ** 1.6 * 60, y = d.y * h + 40 + fall; if (y > h + 60) continue; face(g, d.size, 400); g.textAlign = "center"; g.globalAlpha = Math.min(1, .55 + 1.2 * Math.exp(-s * 5)); g.fillStyle = css([.84, .93, 1]); g.fillText(d.word, 30 + d.x * (w - 60), y); } }));
}

// ---------------------------------------------------------------- the card

const film = document.getElementById("film"), gl = film.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
function program(code) {
  const made = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, `#version 300 es
      out vec2 at; void main() { vec2 p = vec2(gl_VertexID == 1 ? 2 : 0, gl_VertexID == 2 ? 2 : 0); at = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0, 1); }`],
    [gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; precision highp int; precision highp sampler2DArray; in vec2 at;\n#line 1\n${code}`]]) {
    const part = gl.createShader(kind); gl.shaderSource(part, text); gl.compileShader(part);
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(part)); gl.attachShader(made, part);
  }
  gl.linkProgram(made); if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made));
  return { made, at: (name) => gl.getUniformLocation(made, name) };
}
// ---------------------------------------------------------------- one picture

const show = program(`
    uniform sampler2DArray lights; uniform sampler2D sheet, tap; uniform vec3 worth[${LIGHTS.length}]; uniform float peak[${LIGHTS.length}], time, frame, ring; uniform bool near; uniform vec4 crop; out vec4 colour;
    const int PLACES = ${NAMED.length}, FRIDGE = ${NAMED.indexOf("fridge")}, HALL = ${NAMED.indexOf("hall")}, TRAIN = ${NAMED.indexOf("train")}, RAIN = ${NAMED.indexOf("rain")}; uniform vec4 where[PLACES], slot[PLACES]; uniform float dots[PLACES], gain[PLACES]; uniform vec4 pane[${PANES.length}];
    uint mixed(uint v) { v = v * 747796405u + 2891336453u; v = ((v >> ((v >> 28u) + 4u)) ^ v) * 277803737u; return (v >> 22u) ^ v; }
    float grain(vec2 p, float f) { uint v = mixed(uint(p.x) + mixed(uint(p.y) + mixed(uint(f)))); return float(v) / 4294967295.; }
    // The words of one place, as light. blur: how far out of focus, in pixels of the picture.
    vec3 shine(int i, vec2 p, float blur, float cut, float halo) {
      vec2 d = (p - where[i].xy) * dots[i] + ${PAD}.; if (d.x < 0. || d.y < 0. || d.x > slot[i].z || d.y > slot[i].w) return vec3(0);
      vec2 uv = (slot[i].xy + d) / 4096., e = min(d, slot[i].zw - d); float edge = smoothstep(0., 90., min(e.x, e.y));
      vec3 c = blur > 0. ? textureLod(sheet, uv, log2(1. + blur * dots[i])).rgb : texture(sheet, uv, -.6).rgb, a = textureLod(sheet, uv, 4.).rgb, b = textureLod(sheet, uv, 5.5).rgb;
      return (c * c * cut + (a * a * .10 + b * b * .20) * edge * halo) * gain[i];
    }
    float inside(vec4 box, vec2 p) { vec2 a = smoothstep(vec2(-1.2), vec2(1.2), p - box.xy) * smoothstep(vec2(-1.2), vec2(1.2), box.zw - p); return a.x * a.y; }
    void main() {
      vec2 uv = crop.xy + at * crop.zw, p = uv * vec2(${W}, ${H}); vec3 c = vec3(0);
      if (near) {
        // The drop lands and rings run out over the water in the sink; they bend what it mirrors.
        float back = mix(858., 778., smoothstep(516., 768., p.x)) + 98. * smoothstep(768., 1572., p.x), front_ = 862. + (p.x - 516.) * .135, water = smoothstep(-6., 10., p.y - back) * smoothstep(-4., 12., front_ - p.y) * smoothstep(505., 560., p.x) * smoothstep(1545., 1500., p.x);
        vec2 q = (p - vec2(${POOL})) * vec2(1, 3.1); float d = length(q), out_ = ring * 430., wave = sin((d - out_) * .10) * exp(-pow((d - out_) / 95., 2.)) * exp(-ring * 1.7) * smoothstep(0., 26., d) + .10 * sin(p.x * .031 + time * 1.3) * sin(p.y * .12 - time * 1.7);
        vec3 film_ = texture(tap, uv + vec2(q.x / max(d, 1.) * .4, 1.) * wave * water * vec2(9., 7.) / vec2(${W}, ${H})).rgb; film_ = film_ * (1. + 1.1 * wave * water);
        // The photograph is lit where the sound is, and nowhere else.
        float far = length((p - vec2(880., 640.)) * vec2(1., 1.15)) / 470., glow = 1.75 / (1. + far * far * far), sky = smoothstep(520., -60., p.y) * smoothstep(300., 760., p.x);
        c = film_ * (glow * worth[1] + (.25 * sky + .05) * (worth[21] + worth[22]) * .12);
        float dark = step(p.y, 175.) * step(735., p.x) * (1. - smoothstep(.004, .02, dot(texture(tap, uv).rgb, vec3(.33)))); c += shine(RAIN, p, 7., dark, dark);
        c += shine(${NAMED.indexOf("drop")}, p, 0., 1., 1.);
        // The drop itself, from the mouth of the tap to the water.
        float fall = (ring < 0. ? ring + .27 : 9.) / .27; if (ring < 0. && fall > 0.) { vec2 z = (p - vec2(${MOUTH[0]}., ${MOUTH[1]}. + ${POOL[1] - MOUTH[1]}. * fall * fall)) / vec2(4.6, 6. + 26. * fall); float r = length(z); c += (vec3(.55, .8, 1.) * (.06 + .5 * smoothstep(.55, .0, length(z - vec2(-.3, -.3))))) * smoothstep(1., .7, r); }
      } else {
        for (int i = 0; i < ${LIGHTS.length}; i++) if (worth[i].g > 0.) { vec3 l = texture(lights, vec3(uv, float(i))).rgb; l *= l; c += l * l * worth[i] * peak[i]; }
        vec2 out_ = max(vec2(604., 217.) - p, p - vec2(905., 468.)); float glass = 0., by = smoothstep(46., 0., max(out_.x, out_.y)); for (int i = 0; i < ${PANES.length}; i++) glass = max(glass, inside(pane[i], p));
        for (int i = 0; i < PLACES; i++) if (gain[i] > 0.) { bool behind = i == TRAIN || i == RAIN; c += shine(i, p, 0., behind ? glass : 1., behind ? by * (.4 + .6 * glass) : 1.); }
        // The floor is waxed: whoever speaks in the doorway stands on their own light.
        float deep = p.y - ${HALL[2]}.; if (deep > 8. && gain[HALL] > 0.) { float side = smoothstep(${HALL[0]}. - 10., ${HALL[0]}. + 20., p.x) * smoothstep(12., -12., p.x - ${HALL[1]}. - min(deep, 45.) * .75); c += shine(HALL, vec2(p.x + 2. * sin(p.y * .21), ${HALL[2]}. - deep), 2.5 + deep * .09, 1., 1.) * .055 * side; }
      }
      // The film: lens, tone, grain.
      vec2 m = (at - .5) * vec2(1.78, 1); c *= 1. - .30 * smoothstep(.25, 1.05, length(m)); c = max(c, 0.);
      c = c * (1. + c * .12) / (1. + c * .92); float l = dot(c, vec3(.25, .65, .1)); c = mix(vec3(l), c, .9); c = pow(c, vec3(1. / 2.2));
      vec2 g = floor(at * vec2(${W}, ${H})); float a = grain(g, frame) + grain(g + 7000., frame) - 1., b = grain(floor(g / 2.) + 3000., frame) + grain(floor(g / 2.) + 11000., frame) - 1.; l = dot(c, vec3(.3, .6, .1));
      c += (a * .5 + b * .8) * .046 * (.30 + 2.4 * l * (1. - l)); colour = vec4(c * .975 + .012, 1);
    }`);
const inked = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, inked); gl.texStorage2D(gl.TEXTURE_2D, 9, gl.RGBA8, 4096, 4096); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
// The rooms are kept as the fourth root of their light, or a picture file would lose what is nearly black, and here nearly everything is.
const plain = (kind) => { for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(kind, k, v); };
const lit = ready.then(() => { const room = gl.createTexture(), tap = gl.createTexture(); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, room); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, W, H, LIGHTS.length); ROOM.forEach((p, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, W, H, 1, gl.RGBA, gl.UNSIGNED_BYTE, p)); plain(gl.TEXTURE_2D_ARRAY);
  gl.bindTexture(gl.TEXTURE_2D, tap); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.SRGB8_ALPHA8, TAP.width, TAP.height); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, TAP); plain(gl.TEXTURE_2D); return { room, tap }; });


// How much each patch of light is worth now, by the sound it stands for.
function worth(t) {
  const w = LIGHTS.map(() => [0, 0, 0]), add = (i, c, k) => c.forEach((v, j) => { w[i][j] += v * v * k; }), near = t >= NEAR[0] && t < NEAR[1];
  add(0, AMBER, 1.35 * humming(t));
  add(1, WATER, (t > HUM[1] ? 5 : 2.6) * dripping(t));
  const quiet = t < 15.6 ? 1 : 1 - soft((t - 15.6) / 1); for (const n of NOTES) if (!(n.take === 0 && t >= TAKES[1].at - .2)) add(2 + Math.min(2, Math.floor(n.i / 7 * 3)), n.wrong ? [1, .3, .22] : ROSE, 2.8 * sounding(t, n) * quiet);
  const p = passing(t), x = p * (WINDOWS + 3) - 2; for (let i = 0; i < WINDOWS; i++) for (let car = 0; car < 3; car++) add(9 + i, LAMP, 2.2 * Math.max(0, 1 - Math.abs(x - car * 1.55 + 1 - i)) * (p > -.1 && p < 1.25 ? 1 : 0));
  const voices = (words, till, k) => words.forEach(([, at], i) => { const next = words[i + 1]?.[1] ?? at + .4; if (t >= at && t < till) add(5 + i, VOICE, k * (.55 + .75 * Math.exp(-Math.max(0, t - next) * 4)) * (till < END ? 1 - soft((t - till + .5) / .5) : 1)); });
  voices(MUM, 20, 3.4); voices(NIGHT, 99, 2.8);
  ME.forEach(([, at], i) => { if (t >= at && t < 22.2) add(20, MINE, .75 * (1 - soft((t - 21.7) / .5))); });
  const r = raining(t); let hits = [0, 0]; for (const d of DROPS) { const s = t - d.at; if (s >= 0 && s < 1.2) hits[d.x < .5 ? 0 : 1] += Math.exp(-s * 5) * (d.size / 60); }
  [21, 22].forEach((i, j) => add(i, SILVER, 28 * r + .5 * Math.min(hits[j], 3) * (1 - r)));
  for (const { on: place, from, to, quiet } of NAMES) if (!quiet && place === "wall" && from < 30 && t >= from && t < to) add(23, ROSE, .5 * Math.min(1, (t - from) * 8) * (to < END ? 1 - soft((t - to + .35) / .35) : 1));
  return w;
}
stage.draw(async (t) => {
  const { room, tap } = await lit, near = t >= NEAR[0] && t < NEAR[1], places = PLACES[near ? "near" : "wide"]; write(t);
  gl.viewport(0, 0, W, H); gl.useProgram(show.made); const set = (name, i) => gl.uniform1i(show.at(name), i);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, room); set("lights", 0); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tap); set("tap", 2);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, inked); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, sheet.canvas); gl.generateMipmap(gl.TEXTURE_2D); set("sheet", 1);
  gl.uniform3fv(show.at("worth"), worth(t).flat()); gl.uniform1fv(show.at("peak"), PEAK); set("near", near ? 1 : 0); gl.uniform4fv(show.at("pane"), PANES.flat());
  // Below nought, the next drop is already falling.
  const next = DRIPS.find((at) => at > t + 1e-6) ?? 99; gl.uniform1f(show.at("ring"), next - t < .27 ? t - next : since(t, DRIPS)); gl.uniform1f(show.at("time"), t); gl.uniform1f(show.at("frame"), Math.floor(t * stage.fps + .01));
  const k = near ? mix(1, .94, (t - NEAR[0]) / (NEAR[1] - NEAR[0])) : mix(1, .955, soft(t / END)); gl.uniform4f(show.at("crop"), (1 - k) * .5, (1 - k) * (near ? .55 : .42), k, k);
  gl.uniform4fv(show.at("where"), NAMED.flatMap((n) => [...(places[n] ?? [0, 0, 0, 0]).slice(0, 4)])); gl.uniform4fv(show.at("slot"), NAMED.flatMap((n) => SHEETS[n].slot)); gl.uniform1fv(show.at("dots"), NAMED.map((n) => places[n]?.[4] ?? 1));
  gl.uniform1fv(show.at("gain"), NAMED.map((n) => !places[n] ? 0 : near ? 3 : { wall: 1.5, me: 2 }[n] ?? 2.6));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
});

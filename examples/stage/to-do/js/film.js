const W = 1920, H = 1080, fps = stage.fps;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// ---- The cut ----
// The same pieces as in the cut list: seconds on screen, the middle of the square cut out of the
// shot and how far in, and how dark it is printed.
// Without a name the screen is black.
const CUT = [
  [1], [1.4],
  [4, "room", { x: .5, light: .56 }],
  [2.6],
  [1.266667, "list", { x: .41, light: .44, ink: 1 }],
  [1.266667, "headphones", { x: .5, light: .66 }],
  [.733333, "hands", { x: .52, light: .64 }],
  [2.6, "cup", { x: .42, light: .56 }],
  [1.7, "two", { x: .5, light: .66 }],
  [2.1, "asks", { x: .56, light: .66 }],
  [1.1],
  [1.6, "again", { x: .515, y: .49, zoom: 1.4, light: .5 }],
  [.8, "red", { x: .6, y: .45, zoom: 1.15, light: .66 }],
  [.8, "near", { x: .42, light: .5 }],
  [.8, "keys", { x: .45, light: .6 }],
  [.8, "files", { x: .5, zoom: 1.1, light: .9 }],
  [.8, "choose", { x: .42, light: .44, ink: 1 }],
  [.8, "he", { x: .72, y: .42, zoom: 1.45, light: .62 }],
  [.8, "lit", { x: .5, zoom: 1.1, light: .7 }],
  [3.2, "smile", { x: .5, zoom: 1.25, light: .64 }],
  [1.5, "strike", { light: .5, ink: 1, wide: 1 }],
  [9], [.7], [1.8],
];
let sum = 0;
const SHOTS = CUT.map(([long, name, look]) => { const from = sum; sum += long; return { from: Math.round(from * fps) / fps, to: Math.round(sum * fps) / fps, name, ...look }; });
const shot = (name) => SHOTS.find((s) => s.name === name);

// ---- What is crossed out, and when: whatever a line names is gone when the pen lifts ----
const PEN = .3;                      // seconds for one line
const EDIT = shot("room").to - PEN;  // then there is no picture
const AUDIO = shot("cup").from + 1.8;  // then there is no sound
const TITLE = shot("strike").to + 2.6, UNTITLED = TITLE + 4;
const wait = stage.words.at(-1).start;
const SOCIAL = UNTITLED + .8, LAST = wait - .145, OUT = wait + 1.8;
const LINES = [
  { text: "EDIT FULL VIDEO", from: shot("room").from + 2, to: EDIT + PEN, pen: EDIT, till: 1 },
  { text: "FIX AUDIO", from: shot("cup").from + .6, to: AUDIO + PEN, pen: AUDIO, till: 1 },
  { text: "TO DO", from: TITLE, to: UNTITLED, big: 1 },
  { text: "SOCIAL MEDIA", from: SOCIAL, to: OUT, pen: LAST, till: .56 },
];

// ---- Type and pen, on a canvas of their own: red holds the letters, green the ink ----
const card = document.createElement("canvas"); card.width = W; card.height = H;
const c = card.getContext("2d");
function letters({ text, big }) {
  const size = big ? 250 : 86, gap = big ? .34 : .2;
  c.font = `${size}px "Big Caslon"`; c.letterSpacing = `${size * gap}px`; c.textBaseline = "alphabetic";
  const wide = c.measureText(text).width - size * gap, x = (W - wide) / 2, y = H / 2 + size * .345;
  return { x, y, wide, size, set() { c.fillStyle = "#f00"; c.fillText(text, x, y); } };
}
const rough = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const drift = (x, k) => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return rough(i + k * 57) * (1 - s) + rough(i + 1 + k * 57) * s - .5; };
// A felt pen: forty hairs side by side, each running dry at its own pace, all shaking with one hand.
function pen(l, p) {
  if (p <= 0) return;
  const from = l.x - l.size * .75, to = l.x + l.wide + l.size * .8, end = from + (to - from) * p, y = l.y - l.size * .3;
  c.globalCompositeOperation = "lighter"; c.lineCap = "round";
  for (let h = 0; h < 40; h++) {
    const off = (h / 39 - .5) * 17, dry = .35 + rough(h + 3) * .9, start = from + rough(h) * 9, stop = end - Math.abs(off) * .5 - rough(h + 9) * 7;
    c.strokeStyle = `rgba(0, 255, 0, ${.34 + .3 * rough(h + 20)})`; c.lineWidth = .9 + rough(h + 40) * .7;
    c.beginPath(); let down = false;
    for (let x = start; x <= stop; x += 7) {
      const u = (x - from) / (to - from), gone = u > dry && drift(x / 46, h) + .5 < (u - dry) * 1.5 + .12;
      const at = y - (u - .5) * 26 + Math.sin(u * 5.5) * 3 + drift(x / 120, 90) * 6 + off * (1 - .25 * u) + drift(x / 30, h) * 1.3;
      if (gone) { down = false; continue; }
      down ? c.lineTo(x, at) : c.moveTo(x, at); down = true;
    }
    c.stroke();
  }
  c.globalCompositeOperation = "source-over";
}
// The pen starts fast and does not slow down much: nobody crosses a thing out carefully.
const pulled = (t, line) => clamp((t - line.pen) / PEN) ** .8 * 1;

// ---- One piece of film ----
const show = stage.shader(document.getElementById("film"), `
    uniform sampler2D plate, card; uniform vec4 crop; uniform float gate, light, ink, on, time, frame;
    float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p)) + 32768) * uvec2(1597334673u, 3812015801u); uint n = (q.x ^ q.y) * 1597334673u; n ^= n >> 15; n *= 2246822519u; return float(n ^ (n >> 13)) / 4294967296.; }
    float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    vec3 lin(vec3 v) { return pow(v, vec3(2.2)); }
    void main() {
      vec2 px = at * vec2(1920, 1080);
      // The gate: a small square window with soft corners, or the whole width for the one shot that needs it.
      float half_ = gate * 960.;
      vec2 q = abs(px - vec2(960, 540)) - vec2(half_ - 14., 526.);
      float edge = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - 14. + (soft(px * .05) - .5) * 1.6;
      float inside = gate > .99 ? 1. : 1. - smoothstep(-1.5, 1.5, edge);
      vec3 v = vec3(0);
      if (on > .5 && inside > 0.) {
        vec2 uv = crop.xy + (at - .5) * crop.zw;
        vec3 sharp = lin(textureLod(plate, uv, 0.).rgb), glow = lin(textureLod(plate, uv, 5.).rgb) * .6 + lin(textureLod(plate, uv, 6.).rgb) * .4;
        float grey = dot(sharp, vec3(.3, .6, .1));
        float most = max(sharp.r, max(sharp.g, sharp.b)) + .05;
        // Nearly black and white. Only the violet of the pen keeps its colour, and skin a little.
        float violet = smoothstep(.05, .16, (min(sharp.r, sharp.b) - sharp.g) / most) * smoothstep(-.14, -.02, (sharp.b - sharp.r) / most) * ink;
        v = mix(vec3(grey), sharp, .22);
        v = mix(v, sharp * vec3(1., .6, 1.5), violet);
        v += max(glow - .38, 0.) * vec3(.34, .2, .12);
        v *= light;
        // A print with deep blacks and a shoulder.
        v = v * v * 2.1 / (v * v * 1.55 + .23 * v + .034) * .36 + v * .32;
        v *= mix(vec3(.93, 1., 1.04), vec3(1.05, 1., .93), smoothstep(.05, .5, grey));
        vec2 far = (px - vec2(960, 540)) / vec2(max(half_, 700.), 540.); v *= 1. - .42 * dot(far, far) * .62;
        v *= inside;
      }
      // Letters and ink are printed into the same film: a little light spreads from them.
      vec4 type = textureLod(card, at, 0.), near_ = vec4(0), wide_ = vec4(0);
      for (int i = 0; i < 24; i++) { vec2 turn = vec2(cos(float(i) * 2.4), sin(float(i) * 2.4)) * (float(i) + .5) / 24. / vec2(1920, 1080); near_ += textureLod(card, at + turn * 16., 2.) / 24.; wide_ += textureLod(card, at + turn * 64., 4.) / 24.; }
      vec3 cream = vec3(.83, .77, .66), pen_ = vec3(.30, .16, .66);
      v = mix(v, cream, smoothstep(.1, .8, type.r));
      v += (near_.r * .014 + wide_.r * .014) * cream * (1. - type.r);
      v = mix(v, pen_ * (.75 + .5 * type.g), clamp(type.g * 1.25, 0., 1.));
      v += wide_.g * pen_ * .03;
      // Grain, strongest in the greys, and a breath of light from one frame to the next.
      float g = (hash(px + frame * vec2(37, 71)) + soft(px * .62 + frame * 31.7) * 1.3 + soft(px * .27 - frame * 13.1) * .7) / 1.5 - 1.;
      float y = dot(v, vec3(.3, .6, .1));
      v *= 1. + g * (.13 + .10 * smoothstep(.0, .2, y) * (1. - smoothstep(.3, .9, y)));
      v += max(g, 0.) * .0011;
      colour = vec4(pow(max(v, 0.), vec3(1. / 2.2)), 1);
    }`);

const blank = document.createElement("canvas"); blank.width = blank.height = 2;
const SQUARE = 1.19;                 // the shape of the picture: Movietone, almost a square
stage.draw((t) => {
  const now = t + 1e-4, s = SHOTS.find((s) => now >= s.from && now < s.to), seen = s && s.name;
  const plate = seen ? stage.image("plate") : blank;
  c.clearRect(0, 0, W, H);
  for (const line of LINES) if (now >= line.from && now < line.to) {
    const l = letters(line);
    stage.says(line.text, () => l.set());
    if (line.pen) pen(l, Math.min(pulled(now, line), line.till));
  }
  const z = 1 / (s?.zoom ?? 1);
  // The picture is printed darker while it has words on it: white on a white wall cannot be read.
  const dim = Math.max(0, ...LINES.map((line) => now < line.to ? clamp((now - line.from + .35) / .5) : 0));
  show({ plate, card, crop: [s?.x ?? .5, s?.y ?? .5, z, z], gate: s?.wide ? 1 : SQUARE * 1080 / 1920, light: (s?.light ?? 0) * (1 - .6 * dim), ink: s?.ink ?? 0, on: seen ? 1 : 0, time: t, frame: Math.round(t * fps) });
});

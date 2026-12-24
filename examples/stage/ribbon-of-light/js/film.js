const words = stage.words.map((word) => ({ ...word, text: word.text.replace("'", "’") })), W = 1920, H = 1080, on = (n) => Math.round(words[n].start * stage.fps) / stage.fps;
const clamp = (x) => Math.min(1, Math.max(0, x)), out = (x) => 1 - (1 - clamp(x)) ** 3, both = (x) => (x = clamp(x), x * x * (3 - 2 * x)), mix = (a, b, u) => a + (b - a) * u;
const chance = (n) => { const s = Math.sin(n * 127.1 + 1.7) * 43758.5453; return s - Math.floor(s); };
const drift = (seed, x) => { const n = Math.floor(x); return mix(chance(seed * 31.7 + n), chance(seed * 31.7 + n + 1), both(x - n)); };   // 0 to 1, smooth
const canvas = (width = W, height = H) => Object.assign(document.createElement("canvas"), { width, height }).getContext("2d");

// The word that brings them, then sign, colour, title, the small line under it, and when.
const KEY = ["◆", "#b9553b"], COUNT = ["↻", "#3f6fa8"], ADD = ["+", "#2f7f6d"], TRUCK = ["▸", "#4b5458"], LATE = ["!", "#a8842c"];
const CHORES = [
  [7, ADD, "Add a counter", "Text layer 1", "Then do it again"], [9, ADD, "Counter", "Starts at 0"],
  [12, KEY, "Keyframe 1", "Set the position"], [12, KEY, "Keyframe 2", "Set the position"], [13, KEY, "Keyframe 3", "Set the number"], [13, KEY, "Keyframe 4", "Set the number"], [13, KEY, "Keyframe 5", "Ease in, ease out"],
  [15, COUNT, "Update the counter", "0 becomes 1"], [16, KEY, "Keyframe 6", "Set the number"], [16, COUNT, "Update the counter", "1 becomes 2"], [17, KEY, "Keyframe 7", "Set the position"],
  [19, TRUCK, "A truck went by", "Add one"], [19, KEY, "Keyframe 8", "Set the number"], [19, COUNT, "Update the counter", "2 becomes 3"], [20, TRUCK, "A truck went by", "Add one"], [21, KEY, "Keyframe 9", "Set the number"], [21, COUNT, "Update the counter", "3 becomes 4"],
  [22, TRUCK, "Another truck", "Add one"], [22, KEY, "Keyframe 10", "Set the position"], [23, COUNT, "Update the counter", "4 becomes 5"], [23, LATE, "Keyframe 6 is late", "Move it 4 frames", "The truck is already gone"], [23, KEY, "Keyframe 11", "Set the number"],
  [23, TRUCK, "Another truck", "Add one"], [24, LATE, "Counter skips 5", "Check text layer 1", "Somebody will notice"], [24, KEY, "Keyframe 12", "Ease in, ease out"], [24, COUNT, "Update the counter", "5 becomes 6"], [22, TRUCK, "Another truck", "Add one"], [25, KEY, "Keyframe 13", "Set the number"],
  [25, LATE, "Keyframe 9 is late", "Move it 2 frames", "Then look at it again"], [25, COUNT, "Update the counter", "6 becomes 7"],
];
// Where notes hang: x, y, and how near. Up to 1.05 they are behind the people, from there in front of them.
const PLACES = [
  [880, 205, .82], [1330, 150, .9], [330, 300, 1.02], [1090, 92, .62], [1660, 285, 1.02], [905, 350, .56], [1450, 330, .62],
  [215, 150, .95], [620, 92, .66], [1560, 480, .74], [980, 470, .58], [1716, 748, 1.3], [330, 505, .7], [1000, 270, .54], [205, 850, 1.55], [1790, 150, .9], [820, 80, .5],
  [130, 640, 1.2], [1440, 235, .55], [960, 600, .6], [1500, 74, .74], [560, 190, .6], [1846, 500, 1.15], [1236, 872, 1.15], [420, 120, .6],
  [1700, 1010, 2], [-10, 385, 2.5], [1905, 960, 3], [1180, 235, .5], [60, 1040, 3],
];

const HIT = on(26) + .1, CARD = on(28) + .06, ASK = on(33), LOOPS = ASK + .14, ROUND = .84;   // it comes; it has drawn the card; they ask; it goes round "AI", and how long that takes
const REPLY = { x: 960, y: 842, wide: 800, high: 172 };
// The head of the ribbon: when, where, how near, and its layer: 0 behind the people, 1 behind cards and words, 2 in front of all.
const loop = (turn) => [290 + 1040 * turn + 345 * Math.sin(turn * 2 * Math.PI), 1000 - 140 * (1 - Math.cos(turn * 2 * Math.PI))];      // once round "AI", which stands at 810
const PATH = [
  [HIT - 0.36, -300, 1010, 2.2, 2], [HIT - 0.144, 50, 640, 1.9, 2], [HIT + 0.024, 240, 250, 1.3, 2], [HIT + 0.168, 640, 112, 1, 0], [HIT + 0.312, 1180, 128, .9, 0], [HIT + 0.456, 1640, 330, 1.1, 0], [HIT + 0.6, 1710, 690, 1.3, 2], [HIT + 0.744, 1270, 985, 1.4, 2], [HIT + 0.864, 640, 985, 1.3, 2],
  [CARD - .1, 400, 850, 1.1, 2], [CARD, 620, 738, 1, 1], [CARD + .1, 1080, 728, 1, 1], [CARD + .22, 1430, 790, 1, 1], [CARD + .34, 1390, 930, 1, 2], [CARD + .48, 930, 968, 1, 2], [CARD + .58, 640, 962, 1, 2], [CARD + .66, 508, 872, 1, 2],
  [CARD + .73, 400, 768, 1, 2], [CARD + .8, 240, 748, 1, 2], [CARD + .87, 128, 812, 1.05, 2], [ASK + .01, 95, 900, 1.05, 2], [ASK + .08, 150, 975, 1, 2],
  ...Array.from({ length: 13 }, (_, i) => [LOOPS + ROUND * i / 12, ...loop(i / 12), 1, i > 6 ? 1 : 2]), [LOOPS + ROUND + .09, 1640, 984, 1, 2], [LOOPS + ROUND + .2, 1850, 890, 1, 2],
];
const curve = (a, b, c, d, u) => .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3);
function head(t) {
  const n = Math.min(PATH.length - 2, Math.max(0, PATH.findLastIndex(([at]) => at <= t))), at = (i) => PATH[Math.min(PATH.length - 1, Math.max(0, i))], [a, b, c, d] = [at(n - 1), at(n), at(n + 1), at(n + 2)], u = clamp((t - b[0]) / (c[0] - b[0]));
  return [curve(a[1], b[1], c[1], d[1], u), curve(a[2], b[2], c[2], d[2], u), mix(b[3], c[3], u), b[4]];
}
const since = (t) => Math.max(PATH[0][0], Math.min(t - .4, ASK - .03)), DONE = PATH.at(-1)[0];               // where its tail is: what it writes stays

// Notes are drawn once each, with their own blur, and once more as what is left of them: smoke.
const round = (g, x, y, wide, high, r) => { g.beginPath(); g.roundRect(x, y, wide, high, r); };
function glass(g, wide, high, clear) {
  const light = g.createLinearGradient(0, 0, wide * .7, high); light.addColorStop(0, `rgb(222 228 227 / ${.8 * clear})`); light.addColorStop(.5, `rgb(198 206 206 / ${.76 * clear})`); light.addColorStop(1, `rgb(212 218 217 / ${.8 * clear})`);
  g.fillStyle = light; round(g, 0, 0, wide, high, 25); g.fill(); g.strokeStyle = "rgb(255 255 255 / .38)"; g.lineWidth = 1.4; round(g, .7, .7, wide - 1.4, high - 1.4, 24); g.stroke();
}
const notes = CHORES.map(([word, [sign, colour], title, sub, more], i) => {
  const [x, y, near] = PLACES[i], wide = Math.round(330 + 80 * chance(i + 70)), high = more ? 130 : i % 4 === 1 ? 90 : 102, top = (more ? 0 : high - 102) / 2, blur = near > 1.1 ? (near - 1.05) * 6.5 : near < .8 ? (.86 - near) * 3.4 : .5, room = 60 + blur * 3, g = canvas(Math.ceil(wide * near + 2 * room), Math.ceil(high * near + 2 * room)), flat = canvas(g.canvas.width, g.canvas.height);
  flat.translate(room, room); flat.scale(near, near); glass(flat, wide, high, .62 + .38 * clamp((near - .45) / .5));
  flat.fillStyle = i % 3 === 1 ? "#eceeed" : colour; round(flat, 20, 25 + top, 52, 52, 13); flat.fill(); flat.textAlign = "center"; flat.fillStyle = i % 3 === 1 ? colour : "#f3f1ee"; flat.font = "600 27px 'Helvetica Neue'"; flat.fillText(sign, 46, 61 + top);
  flat.textAlign = "left"; flat.fillStyle = "#1b2223"; flat.font = "700 20.5px 'Helvetica Neue'"; flat.fillText(title, 88, 45 + top); flat.fillStyle = "#3e494b"; flat.font = "400 19px 'Helvetica Neue'"; flat.fillText(sub, 88, 71 + top); if (more) flat.fillText(more, 88, 97); flat.textAlign = "right"; flat.fillStyle = "#7a8586"; flat.font = "400 14.5px 'Helvetica Neue'"; flat.fillText(`${1 + Math.floor(chance(i + 5) * 9)}h ago`, wide - 20, 28 + top / 2);
  g.filter = `blur(${blur}px)`; g.drawImage(flat.canvas, 0, 0); const puff = canvas(g.canvas.width, g.canvas.height); puff.filter = `blur(${22 * near}px)`; puff.drawImage(flat.canvas, 0, 0);
  let gone = 0, best = Infinity; for (let t = HIT - .1; t < HIT + 1; t += .01) { const [hx, hy] = head(t), far = Math.hypot(hx - x, hy - y); if (far < best) { best = far; gone = t; } }
  const [ax, ay] = head(gone - .02), [bx, by] = head(gone + .02), long = Math.hypot(bx - ax, by - ay) || 1, same = CHORES.slice(0, i).filter(([w]) => w === word).length;
  return { x, y, near, image: g.canvas, puff: puff.canvas, from: on(word) - .05 + same * .06, gone: gone + best / 3200, push: [(bx - ax) / long, (by - ay) / long], lean: (x - 960) / 960 * .07 + (chance(i + 9) - .5) * .04 };
});

const layers = { back: canvas(), front: canvas(), puffs: canvas(), clouds: canvas(), behind: canvas(), under: canvas(), over: canvas(), type: canvas() }, glow = canvas(480, 270), small = canvas(480, 270);
function pin(g, note, image, t, grow, alpha, dx = 0, dy = 0) {
  const { x, y, near, lean } = note, size = grow * (1 + .012 * (t - note.from) * near), w = image.width, h = image.height;
  g.save(); g.globalAlpha = alpha; g.transform(size * (1 - Math.abs(lean) * .8), size * lean, 0, size, 960 + (x - 960) * (1 + .008 * (t - note.from) * near) + dx, y + dy); g.drawImage(image, -w / 2, -h / 2); g.restore();
}

// The ribbon: one shape for each stretch on one layer, and on it the paler light.
function ribbon(t) {
  if (t < PATH[0][0]) return; const from = since(t), to = Math.min(t, DONE), count = Math.ceil((to - from) * 420), points = [];
  for (let i = 0; i <= count; i++) { const at = to - (to - from) * i / count, [x, y, near, layer] = head(at); points.push({ at, x, y, near, layer, part: i / count, far: Math.min(i, count - i) / 420 }); }
  points.forEach((p, i) => {
    const q = points[Math.min(count, i + 1)], o = points[Math.max(0, i - 1)], dx = o.x - q.x, dy = o.y - q.y, long = Math.hypot(dx, dy) || 1, turn = Math.atan2(dy, dx), pen = .5 + .5 * Math.abs(Math.sin(turn - .7));
    const breaks = p.at < CARD - .1 ? both((drift(3, p.at * 8) - .16) / .1) : 1, size = 8.6 * p.near * pen * both(p.far / .07) ** .7 * mix(.35, 1, 1 - p.part * (p.at < ASK - .05 ? .7 : .1)) * breaks; p.nx = -dy / long * size; p.ny = dx / long * size;
    p.hot = clamp(1.5 * drift(9, p.at * 6 - t * 1.4) - .55) + .8 * (1 - clamp(p.part * (to - from) / .1)) * (t < DONE ? 1 : 0);
  });
  for (let i = 0; i < count;) {
    let j = i; while (j < count && points[j].layer === points[i].layer) j++; const run = points.slice(i, Math.min(count + 1, j + 1)), g = [layers.behind, layers.under, layers.over][points[i].layer]; i = j;
    g.fillStyle = "#dd7f5e"; g.beginPath(); run.forEach((p) => g.lineTo(p.x + p.nx, p.y + p.ny)); run.toReversed().forEach((p) => g.lineTo(p.x - p.nx, p.y - p.ny)); g.fill();
    for (let k = 0; k < run.length - 1; k++) { const a = run[k], b = run[k + 1], hot = clamp((a.hot - .25) / .75); if (hot < .02) continue; g.fillStyle = `rgb(${mix(221, 255, hot)} ${mix(127, 208, hot)} ${mix(94, 164, hot)})`; const w = .94; g.beginPath(); g.moveTo(a.x + a.nx * w, a.y + a.ny * w); g.lineTo(b.x + b.nx * w + (b.x - a.x) * .3, b.y + b.ny * w + (b.y - a.y) * .3); g.lineTo(b.x - b.nx * w + (b.x - a.x) * .3, b.y - b.ny * w + (b.y - a.y) * .3); g.lineTo(a.x - a.nx * w, a.y - a.ny * w); g.fill(); }
  }
}

// The words at the bottom, a few at a time; and the question, which stays.
const talk = [[1, 3], [4, 9], [10, 13], [14, 16], [17, 21], [22, 27]], type = layers.type, SIZE = 128;
type.font = `${SIZE}px Charter`; type.letterSpacing = "-4.6px"; const line = words.slice(33, 40).map(({ text }, i) => ({ text, at: on(33 + i), wide: type.measureText(text).width })), GAP = 28, whole = line.reduce((sum, { wide }) => sum + wide + GAP, -GAP);

const look = stage.shader(document.getElementById("film"), `
    uniform sampler2D plate, subject, back, front, puffs, clouds, behind, under, over, type, glow; uniform float frame, time, near, door, smoking;
    float hash(vec2 p) { p = fract(p * vec2(.1031, .1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { const mat2 turn = mat2(1.7, 1.2, -1.2, 1.7); float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = turn * p + 7.; a *= .5; } return v / .94; }
    vec3 light(vec3 c) { return pow(c, vec3(2.2)); }
    // Evening: down, the brightest most of all; colour a little less, green in the dark. The more open, the less the shadows close.
    vec3 evening(vec3 c, float open) { float grey = dot(c, vec3(.25, .65, .1)); c = mix(vec3(grey), c, .86) * vec3(.98, 1., .97); c *= .27 * smoothstep(-open, .16, grey) / (1. + 1.5 * grey); return c + vec3(-.0006, .0016, .0018) * smoothstep(.06, .0, grey); }
    void lay(inout vec3 c, vec4 s, float much) { s *= much; if (s.a > .003) c = mix(c, light(s.rgb / s.a), s.a); }
    // Smoke: what is drawn soft on a canvas, torn by noise, carried a little.
    vec4 smoke(sampler2D from, vec2 q) { vec2 p = q * vec2(1920, 1080); vec2 pull = vec2(fbm(p / 190. + vec2(0., time * .9)), fbm(p / 190. + vec2(40., -time * 1.1))) - .5; vec4 s = (textureLod(from, q + pull * vec2(.09, .16), 3.) + textureLod(from, q + pull * vec2(.05, .09) + .004, 4.)) * .5; float torn = fbm(p / 130. + pull * 1.6 + 9.); s *= smoothstep(torn - .35, torn + .75, s.a * 1.3); float grey = dot(s.rgb, vec3(.33)); s.rgb = mix(s.rgb, vec3(grey, grey * .99, grey * .97), .7); return s; }
    void main() {
      vec2 q = (at - vec2(.5, .55)) / near + vec2(.5, .55), p = at * vec2(1920, 1080);
      vec3 wall = light(textureLod(plate, q, 0.).rgb), c = evening(mix(vec3(dot(wall, vec3(.25, .65, .1))), wall, 1.22), .03) * .31; vec4 people = textureLod(subject, q, 0.), lamp = textureLod(glow, q, 0.); vec3 warm = lamp.rgb * lamp.rgb;
      c *= 1. - .55 * smoothstep(.35, .95, length((q - vec2(.5, .47)) * vec2(1.15, 1.)));
      c *= .42 + 1.6 * exp(-pow(length((q - vec2(.36, .3)) * vec2(1.7, 1.9)), 2.));                                   // one lamp on the wall; the rest of it falls off
      c += wall * warm * 2.4 + warm * .02;
      vec3 far = vec3(0); for (int i = 0; i < 6; i++) far += light(textureLod(plate, q + vec2(cos(float(i) * 1.05), sin(float(i) * 1.05)) * vec2(.012, .021), 4.).rgb) / 6.; vec3 fog = evening(far, .03) + far * warm * .8;     // what frosted glass lets through
      vec4 card = textureLod(back, q, 0.); c = mix(c, fog, clamp(card.a * 1.25, 0., 1.)); lay(c, card, .66); if (smoking > 0.) lay(c, smoke(puffs, q), .6);
      lay(c, textureLod(behind, q, .3), .97);
      if (people.a > .003) { vec3 skin = light(people.rgb / people.a), lit = evening(skin, .22) * 1.3;                        // faces keep their light, dark skin as much as pale
      lit *= 1. - .35 * smoothstep(.62, 1.02, q.y); lit += skin * warm * 2.2; c = mix(c, lit, people.a); }
      lay(c, textureLod(under, q, .3), .97);
      card = textureLod(front, q, 0.); c = mix(c, fog, clamp(card.a * 1.25, 0., 1.)); lay(c, card, .86); if (smoking > 0.) lay(c, smoke(clouds, q), .62);
      vec4 t = textureLod(type, at, .5); c *= 1. - .34 * textureLod(type, at - vec2(0., .004), 4.).a * (1. - t.a); lay(c, t, .96);
      lay(c, textureLod(over, q, .3), .97); c += warm * vec3(.11, .075, .06);
      // Door posts: near, black, out of focus. The camera leaves them behind.
      float post = smoothstep(26., -34., at.x * 1920. - door * 140.) + smoothstep(1894., 1954., at.x * 1920. + door * 240.); c = mix(c, vec3(.0022, .0024, .0026), clamp(post, 0., 1.));
      c = c * 1.16 / (1. + .16 * c); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); c = c * .985 + vec3(.012, .015, .0155);
      float bright = dot(c, vec3(.3, .55, .15)), g = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) g += (hash(floor(p) + vec2(x, y) + mod(frame, 40.) * 131.) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22);
      colour = vec4(c + (.012 + .042 * sqrt(clamp(bright, 0., 1.)) * (1.05 - bright)) * g, 1);
    }`);

stage.draw((t) => {
  t += 1e-6; for (const g of Object.values(layers)) { g.globalAlpha = 1; g.clearRect(0, 0, W, H); }
  for (const note of notes) {
    if (t < note.from) continue; const come = out((t - note.from) / .45), go = clamp((t - note.gone) / .55), behind = note.near <= 1.05;
    if (go < .3) pin(behind ? layers.back : layers.front, note, note.image, t, .86 + .14 * come, clamp((t - note.from) / .16) * (1 - go / .3));
    if (go > 0 && go < 1) { const away = 170 * out(go) * note.near; pin(behind ? layers.puffs : layers.clouds, note, note.puff, t, 1 + .55 * out(go), clamp(go / .1) * (1 - both((go - .15) / .85)), note.push[0] * away, note.push[1] * away * .6 - 30 * go); }
  }
  ribbon(t);

  // The card it draws: an outline, then glass, then the sentence, as it is said. It leaves like the others.
  const fill = both((t - CARD - .02) / .2), left = clamp((t - ASK) / .42), said = words.slice(28, 33).filter((_, i) => on(28 + i) <= t).map((word) => word.text).join(" ");
  function reply(g, alpha, soft) {
    const { x, y, wide, high } = REPLY; g.save(); g.globalAlpha = alpha; if (soft) g.filter = `blur(${22 + 20 * left}px)`; g.translate(x - wide / 2 - 60 * left, y - high / 2 - 24 * left);
    g.fillStyle = `rgb(236 236 233 / ${mix(.12, .9, fill)})`; round(g, 0, 0, wide, high, 42); g.fill(); g.strokeStyle = `rgb(224 128 94 / ${clamp((t - CARD + .04) / .08) * (1 - .8 * fill)})`; g.lineWidth = 3.4; round(g, 1.5, 1.5, wide - 3, high - 3, 40.5); g.stroke();
    g.globalAlpha = alpha * clamp((t - CARD - .08) / .12); g.fillStyle = "#1b1917"; round(g, 32, 38, 96, 96, 23); g.fill(); g.fillStyle = "#f4f2ec"; for (const i of [-1, 0, 1]) { const tall = 11 + 42 * stage.loud(Math.max(0, t - .05 * (i + 1))) * (i ? .7 : 1); round(g, 80 + i * 18 - 4, 86 - tall / 2, 8, tall, 4); g.fill(); }
    g.textAlign = "left"; g.fillStyle = "#1b1917"; g.font = "700 33px 'Helvetica Neue'"; g.fillText("Kitchen table", 156, 72); g.font = "400 28px 'Helvetica Neue'"; g.fillStyle = "#4e4a46"; g.fillText("now", 712, 70); g.font = "400 37px 'Helvetica Neue'"; g.fillStyle = "#1b1917"; g.letterSpacing = "-.4px"; g.fillText(said, 156, 124); g.restore();
  }
  if (t > CARD - .04 && left < .3) stage.says(said, () => reply(layers.front, 1 - left / .3));
  if (left > 0 && left < 1) reply(layers.clouds, .6 * clamp(left / .1) * (1 - both((left - .15) / .85)), true);

  // What the light falls from: all of the ribbon, soft, once near and once wide.
  small.clearRect(0, 0, 480, 270); for (const g of [layers.behind, layers.under, layers.over]) small.drawImage(g.canvas, 0, 0, 480, 270);
  glow.globalCompositeOperation = "copy"; glow.filter = "none"; glow.fillStyle = "#000"; glow.fillRect(0, 0, 480, 270); glow.globalCompositeOperation = "lighter"; for (const [soft, much] of [[1.6, .55], [6, 1], [18, 1], [38, 1]]) { glow.filter = `blur(${soft}px)`; glow.globalAlpha = much; glow.drawImage(small.canvas, 0, 0); } glow.globalAlpha = 1;

  type.textBaseline = "alphabetic"; type.textAlign = "left"; const now = talk.find(([a, b]) => t >= on(a) && t < on(b + 1) - (b === 27 ? .04 : 0));
  if (now) { type.font = "49px Charter"; type.letterSpacing = "-.6px"; type.fillStyle = "#f4f2ec"; const all = words.slice(now[0], now[1] + 1), widths = all.map((word) => type.measureText(word.text + " ").width); let x = 960 - widths.reduce((a, b) => a + b, -12) / 2; all.forEach((word, i) => { type.globalAlpha = clamp((t - on(now[0] + i) + .03) / .1); stage.says(word.text, () => type.fillText(word.text, x, 1002)); x += widths[i]; }); }
  type.font = `${SIZE}px Charter`; type.letterSpacing = "-4.6px"; let x = 960 - whole / 2;
  for (const { text, at, wide } of line) { const age = t - at + .05; if (age > 0) { const w = both((age - .1) / .2); type.globalAlpha = clamp(age / .1); type.fillStyle = `rgb(${mix(226, 248, w)} ${mix(132, 246, w)} ${mix(100, 240, w)})`; type.fillText(text, x, 888 + 22 * (1 - out(age / .35))); } x += wide + GAP; }

  look({ plate: stage.image("plate"), subject: stage.image("subject"), ...Object.fromEntries(Object.entries(layers).map(([name, g]) => [name, g.canvas])), glow: glow.canvas, frame: Math.floor(t * stage.fps + .01), time: t, near: 1.015 + .04 * t / stage.duration, door: 1 - out(t / 3.4), smoking: t > HIT - .1 && t < ASK + .5 ? 1 : 0 });
});

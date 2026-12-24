const W = 1920, H = 1080;

// from frame, text, where it stands: x, align, size. Always on the middle line.
const EDGE = 96;
const WORDS = [
  [4, 26, "and you can even", W / 2, "center", 80],
  [26, 45, "have it", EDGE, "left", 80], [37, 45, "perform", W - EDGE, "right", 80],
  [45, 69, "simple", 902, "right", 176], [55, 69, "edits", 986, "left", 176],
  [69, 85, "to your", EDGE, "left", 80], [80, 85, "video,", W - EDGE, "right", 80],
  [85, 109, "like", EDGE, "left", 80], [97, 109, "adding", W - EDGE, "right", 80],
  [109, 999, "dynamic", EDGE, "left", 80], [120, 999, "text", 894, "center", 80], [124, 999, "overlays.", W - EDGE, "right", 80],
];

// from frame, picture, layout, stock. Layouts: full, white 560 (a print that high on
// white paper), black 560, strip. A picture named cut-… stands on the page's edge.
const CUTS = [
  [0, "wave", "full", "mono"], [4, "shaka", "full", "green"], [7, "title", "full", "negative"],
  [10, "palms", "full", "mono"], [14, "palms", "full", "negative"], [15, "mural", "full", "pink"],
  [17, "pinch", "full", "amber"], [22, "kylehand", "full", "green"],
  [26, "cut-framing", "white 800", "mono"], [29, "profile2", "white 620", "mono"], [32, "cut-raise", "white 800", "dots"],
  [35, "fists", "black 600", "chrome"], [37, "todo", "strip", "chrome"], [41, "raise", "white 620", "chrome"], [43, "now", "white 520", "negative"],
  [45, "hold", "full", "amber"], [50, "title", "white 400", "blue"], [53, "fists", "black 760", "chrome"],
  [55, "pinch", "full", "pink"], [60, "editor", "full", "blue"], [63, "framing", "strip", "mono"],
  [69, "cut-both", "white 640", "dots"], [73, "mural", "black 560", "chrome"], [75, "palms", "white 560", "green"],
  [78, "raise", "full", "green"], [80, "title", "full", "blue"], [84, "title", "full", "negative"],
  [85, "wave", "white 600", "pink"], [88, "cut-raise", "white 860", "mono"], [90, "kylehand", "black 620", "amber"],
  [93, "fists", "full", "mono"], [96, "fists", "full", "negative"], [97, "cut-framing", "white 860", "chrome"],
  [101, "todo", "full", "negative"], [104, "shaka", "black 640", "chrome"], [106, "profile", "white 560", "mono"],
  [109, "raise", "full", "amber"], [114, "framing", "strip", "chrome"], [120, "hold", "full", "mono"],
  [124, "plate", "full", "evening"],
];

// gain: how strong each dye still is (red, green, blue light held back); base: stain;
// clump: how coarse the grain is.
const STOCKS = {
  mono:     { hue: 0,   light: 1.0, contrast: 1.35, gain: [1, 1, 1.02],     base: [.03, .03, .05], grain: .30, clump: 1.15 },
  amber:    { hue: .35, light: .72, contrast: 1.2,  gain: [.72, .95, 1.45], base: [.02, .08, .3],  grain: .22, clump: 1.5 },
  green:    { hue: .75, light: .62, contrast: 1.25, gain: [1.2, .86, 1.0],  base: [.12, .02, .1],  grain: .22, clump: 1.35 },
  pink:     { hue: .9,  light: .9,  contrast: 1.05, gain: [.6, 1.02, .86],  base: [.02, .12, .06], grain: .20, clump: 1.3 },
  blue:     { hue: 0,   light: .5,  contrast: 1.5,  gain: [1.5, 1.0, .5],   base: [.5, .25, .05],  grain: .18, clump: 1, invert: 1 },
  chrome:   { hue: 1.0, light: .8,  contrast: 1.15,  gain: [.95, 1.0, 1.1],  base: [.0, .02, .05],  grain: .15, clump: 0.8 },
  evening:  { hue: .9,  light: .42, contrast: 1.05, gain: [1, 1, .98],      base: [.03, .03, .03], grain: .16, clump: 0.95 },
  negative: { hue: 0,   light: .5,  contrast: 1.5,  gain: [1, 1, 1],        base: [.12, .12, .13], grain: .26, clump: 1.25, invert: 1 },
  dots:     { hue: 0,   light: 2.6, contrast: 1.0,  gain: [1, 1, 1],        base: [0, 0, 0],       grain: .05, clump: 1, dots: 1 },
};

// Chance that belongs to a frame, so any frame can be drawn first.
const chance = (seed) => () => { seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0;
  return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296; };
const canvas = () => new OffscreenCanvas(W, H).getContext("2d");

const loaded = {};
const picture = (name, n) => {
  if (name === "plate") return stage.image("plate");
  const file = `reel/${name}-${n}.${name.startsWith("cut-") ? "png" : "jpg"}`;
  return loaded[file] ??= new Promise((done, fail) => { const image = new Image(); image.onload = () => done(image); image.onerror = fail; image.src = file; });
};

// ---- the table: what lies there this frame. Where a picture is, it is opaque.
const table = canvas();
async function lay([from, name, layout, stock], frame) {
  const [kind, high] = layout.split(" "), age = frame - from, any = chance(frame * 977 + 5);
  const weave = (much) => (any() + any() - 1) * much;
  table.clearRect(0, 0, W, H);
  if (kind === "strip") return strip(name, age, weave);
  const image = await picture(name, Math.min(5, age));
  if (kind === "full") {
    const k = Math.max(W / image.width, H / image.height) * 1.02, w = image.width * k, h = image.height * k;
    return table.drawImage(image, (W - w) / 2 + weave(5), (H - h) / 2 + weave(8), w, h);
  }
  const h = Number(high), w = h * image.width / image.height, x = (W - w) / 2 + weave(2);
  const y = name.startsWith("cut-") ? H - h : (H - h) / 2 + weave(3);
  // A black one is a contact sheet: the pictures before and after it lie beside it, darker.
  if (kind === "black") for (const side of [-1, 1]) { table.filter = "brightness(.34)"; table.drawImage(await picture(name, (age + 3 + side) % 6), x + side * (w + 46), y, w, h); table.filter = "none"; }
  table.drawImage(image, x, y, w, h);
  return [x, y, w, h];
}
// Film on a light table: it stands for two frames, then is pulled down by one picture.
async function strip(name, age, weave) {
  const wide = 860, tall = 520, left = (W - wide) / 2 + weave(2), rail = 84;
  const pulled = .5 + Math.floor(age / 3) + (age % 3 === 2 ? .45 : 0);                // .5: words lie on the line between pictures
  table.fillStyle = "#0a0908"; table.fillRect(left, 0, wide, H);
  for (let i = -4; i < 2; i++) {
    const y = H / 2 - tall / 2 + (i + pulled) * tall, image = await picture(name, i + 4);
    const w = wide - 2 * rail, h = tall - 26, k = Math.max(w / image.width, h / image.height);
    table.drawImage(image, (image.width - w / k) / 2, (image.height - h / k) / 2, w / k, h / k, left + rail, y + 13, w, h);
    table.save(); table.globalCompositeOperation = "destination-out"; table.beginPath();
    for (let p = 0; p < 4; p++) for (const x of [left + 26, left + wide - 26 - 38]) table.roundRect(x, y + 36 + p * tall / 4, 38, 58, 9);
    table.fill(); table.restore();
  }
  return [left, H / 2 - tall / 2 + pulled * tall - tall, wide, tall];
}

// ---- what people left on it: borders, frame numbers, wax pencil. The same through a whole cut.
const marks = canvas();
const AMBER = "rgb(227 154 53 / .9)", INK = "rgb(43 40 36 / .9)", WAX = ["#d8331c", "#e9b71d", "#d8331c"];
function mark([from, name, layout], rect) {
  const ink = marks, any = chance(from * 131 + 77), [kind] = layout.split(" "), number = 4 + from % 31, wax = WAX[from % 3];
  for (let i = 0; i < 4; i++) any();
  ink.clearRect(0, 0, W, H); if (!rect) return;
  const [x, y, w, h] = rect;
  const say = (text, x, y, colour, turn = 0) => { ink.save(); ink.translate(x, y); ink.rotate(turn); ink.fillStyle = colour; ink.font = "600 19px 'IBM Plex Mono'"; ink.letterSpacing = "2px"; ink.textAlign = "left"; ink.fillText(text, 0, 0); ink.restore(); };
  // The code beside each number, as film makers expose it on the edge.
  const bars = (x, y, colour, up) => { ink.fillStyle = colour; for (let i = 0, at = 0; i < 9; i++) { const wide = 2 + 3 * Math.floor(any() * 2.4); if (up) ink.fillRect(x, y + at, 12, wide); else ink.fillRect(x + at, y, wide, 12); at += wide + 3; } };
  // A hand never closes a line, and never goes over it in the same place.
  const pencil = (points, wide = 6) => { ink.strokeStyle = wax; ink.lineCap = ink.lineJoin = "round"; ink.lineWidth = wide; ink.beginPath(); for (const [x, y] of points) ink.lineTo(x + (any() - .5) * 3, y + (any() - .5) * 3); ink.stroke(); };
  const ring = (x, y, w, h) => pencil(Array.from({ length: 74 }, (_, i) => { const a = -2 + i / 74 * 12.9, off = 1 + .05 * Math.sin(a * 1.3 + from) - i * .0005; return [x + w * off * Math.cos(a), y + h * off * Math.sin(a + .06)]; }));
  if (kind === "strip") {
    for (let i = -2; i < 3; i++) for (const [at, turn, text] of [[x + 9, Math.PI / 2, `▸ ${number + i}`], [x + w - 21, Math.PI / 2, `${number + i}A`]]) { say(text, at, y + i * h + 44, AMBER, turn); bars(at, y + i * h + 300, AMBER, true); }
    ring(x + w / 2, y + h / 2, w * .47, h * .46);
  } else if (kind === "black") {
    for (let i = -1; i < 2; i++) { const at = x + i * (w + 46); say(`▸ ${number + i}`, at + 16, y + h + 34, AMBER); say(`${number + i}A`, at + w / 2, y + h + 34, AMBER); bars(at + 90, y + h + 20, AMBER); }
    pencil([[x - 14, y + 60], [x - 12, y - 14], [x + 70, y - 12]]); pencil([[x + w + 14, y + h - 60], [x + w + 12, y + h + 12], [x + w - 70, y + h + 14]]);
  } else if (kind === "white" && !name.startsWith("cut-")) {
    // The negative holder was filed open, so the print shows a rough black edge.
    ink.strokeStyle = "#141210"; ink.lineJoin = "round";
    for (let pass = 0; pass < 3; pass++) { ink.lineWidth = 3 + any() * 4; ink.beginPath(); for (const [ax, ay, bx, by] of [[x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]]) for (let u = 0; u < 1; u += .04) ink.lineTo(ax + (bx - ax) * u + (any() - .5) * 4.5, ay + (by - ay) * u + (any() - .5) * 4.5); ink.closePath(); ink.stroke(); }
    say(`${number}A`, x, y + h + 38, INK); bars(x + 58, y + h + 24, INK);
    if (any() < .6) pencil([[x + w - 78, y + h + 34], [x + w - 56, y + h + 56], [x + w - 4, y + h + 14]]); else ring(x + 22, y + h + 32, 46, 27);
  }
}

// ---- dirt, as density to add (red), to take away (green), and scratches (blue)
const dirt = canvas();
const SCRATCHES = [[402, 0, 40, 1.1], [1196, 12, 78, 1.5], [1682, 26, 60, 1], [1712, 26, 96, .8], [610, 66, 124, 1.2], [1420, 90, 141, 1], [212, 100, 141, .8]];
function soil(frame, full) {
  const any = chance(frame * 7919 + 11), ink = dirt;
  ink.globalCompositeOperation = "source-over"; ink.fillStyle = "#000"; ink.fillRect(0, 0, W, H);
  ink.globalCompositeOperation = "lighter"; ink.lineCap = "round";
  const tint = (a) => any() < .6 ? `rgb(255 0 0 / ${a})` : `rgb(0 255 0 / ${a})`;
  for (let i = 8 + any() * 22; i > 0; i--) {                                      // specks, never round
    const x = any() * W, y = any() * H, r = .8 + any() ** 4 * 6; ink.fillStyle = tint(.35 + any() * .6);
    ink.beginPath(); for (let a = 0; a < 6; a++) ink.lineTo(x + Math.cos(a) * r * (.4 + any()), y + Math.sin(a) * r * (.4 + any())); ink.fill();
  }
  for (let i = any() * 2.6; i > 1; i--) {                                         // fibres curl
    let x = any() * W, y = any() * H, turn = any() * 7, bend = (any() - .5) * .3; ink.strokeStyle = tint(.3 + any() * .4); ink.lineWidth = .9 + any();
    ink.beginPath(); ink.moveTo(x, y);
    for (let s = 20 + any() * 60; s > 0; s--) { bend += (any() - .5) * .09; turn += bend; ink.lineTo(x += Math.cos(turn) * 4, y += Math.sin(turn) * 4); }
    ink.stroke();
  }
  if (full) {                                                                     // hairs caught in the gate: they tremble, and stay
    const stuck = chance(Math.floor(frame / 40) * 313 + 9); ink.strokeStyle = "rgb(255 0 0 / .9)";
    for (let i = 0; i < 2; i++) { let x = stuck() * W, y = i ? H : 0, turn = (i ? -1 : 1) * (1 + stuck()), bend = (stuck() - .5) * .22; ink.lineWidth = 1.4 + stuck() * 1.6; ink.beginPath(); ink.moveTo(x, y);
      for (let s = 9 + stuck() * 20; s > 0; s--) { bend += (stuck() - .5) * .05; turn += bend + (any() - .5) * .05; ink.lineTo(x += Math.cos(turn) * 5, y += Math.sin(turn) * 5); } ink.stroke(); }
  }
  if (any() < .22) {                                                              // a water mark: one drop, never round, darkest where it dried last
    const x = any() * W, y = any() * H, r = 50 + any() * 90, a = any() * 7, b = any() * 7; ink.beginPath();
    for (let i = 0; i < 90; i++) { const turn = i / 90 * 2 * Math.PI, far = r * (1 + .24 * Math.sin(2 * turn + a) + .13 * Math.sin(3 * turn + b) + .05 * Math.sin(7 * turn + a)); ink.lineTo(x + Math.cos(turn) * far, y + Math.sin(turn) * far); }
    ink.closePath(); ink.fillStyle = "rgb(255 0 0 / .03)"; ink.fill();
    for (const [wide, dark] of [[9, .03], [4, .04], [1.5, .08]]) { ink.lineWidth = wide; ink.strokeStyle = `rgb(255 0 0 / ${dark})`; ink.stroke(); }
  }
  for (const [at, from, to, width] of SCRATCHES) {                                // the same scratch, walking a little, breaking up
    if (frame < from || frame >= to) continue;
    let x = at + Math.sin(frame * .37 + at) * 5, hold = .5; ink.lineWidth = width;
    for (let y = 0; y < H; y += 24) { hold = Math.min(1, Math.max(0, hold + (any() - .5) * .75)); ink.strokeStyle = `rgb(0 0 255 / ${hold * .8})`;
      ink.beginPath(); ink.moveTo(x, y); ink.lineTo(x += (any() - .5) * .5, y + 24); ink.stroke(); }
  }
}

// ---- the print: everything above, as light through film
const print = stage.shader(film, `
    uniform sampler2D table, dirt, marks, title; uniform vec3 gain, base; uniform float hue, clump, full, cut, strip, splice, light, contrast, grain, invert, dots, paper, seed, flash;
    float dice(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; return float(v.x) / 4294967295.; }
    float speck(vec2 p, float n) { vec2 i = floor(p), f = fract(p); uint s = uint(seed * 31. + n);
      return mix(mix(dice(uvec3(i, s)), dice(uvec3(i + vec2(1, 0), s)), f.x), mix(dice(uvec3(i + vec2(0, 1), s)), dice(uvec3(i + 1., s)), f.x), f.y) - .5; }
    // Noise that does not change from frame to frame: paper, wax, the shape of the gate.
    float still(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(dice(uvec3(i + 90., 5)), dice(uvec3(i + vec2(91, 90), 5)), f.x), mix(dice(uvec3(i + vec2(90, 91), 5)), dice(uvec3(i + 91., 5)), f.x), f.y); }
    float silver(vec2 p, float n) { p /= clump; return speck(p / 1.5, n) + .8 * speck(p / 2.7, n + 7.) + .4 * speck(p / 6., n + 13.); }
    void main() {
      vec2 uv = at, at = uv * vec2(1920, 1080);
      vec4 see = texture(table, uv, .6); vec3 dirty = texture(dirt, uv).rgb;
      vec3 lit = pow(see.rgb / max(see.a, .01), vec3(2.2));
      lit = max(mix(vec3(dot(lit, vec3(.3, .55, .15))), lit, hue), 0.) * light;
      vec3 glow = pow(textureLod(table, uv, 4.5).rgb, vec3(3.)) * see.a;                  // halation: light bounced off the film's back
      lit += glow * mix(vec3(.1), vec3(.3, .1, .03), min(hue, 1.));
      vec3 density = -log(lit + .006) / log(10.);
      density = (density - .7) * contrast + .7;
      if (invert > .5) density = 1.75 - density;
      density = max(density, 0.) * gain + base;
      vec3 noise = mix(vec3(silver(at, 0.)), vec3(silver(at, 1.), silver(at, 2.), silver(at, 3.)), .55 * min(hue, 1.));
      density += noise * grain * (.35 + 1.3 * smoothstep(0., .9, density) * smoothstep(2.4, .9, density));
      if (dots > .5) {                                                                   // a newspaper block: ink dots at 45 degrees
        vec2 cell = mat2(.7071, .7071, -.7071, .7071) * at / 7.; float ink = 1. - pow(10., -density.g);
        float dot = .5 + .25 * (cos(cell.x * 6.2832) + cos(cell.y * 6.2832));
        density = vec3(mix(.02, 1.9, smoothstep(-.12, .12, ink - 1. + dot + (ink - .5) * .15)));
      }
      // White is a sheet of paper, or the light table, brightest where its tubes are. Black is black paper.
      float tooth = still(at / 1.7) * .5 + still(at / vec2(3., 9.)) * .3 + still(at / 70.) * .7;
      vec3 sheet = vec3(1.98, 2., 2.05) - .3 * tooth;
      if (paper > .5) {
        sheet = vec3(.02, .024, .04) + .022 * tooth;
        if (strip > .5) sheet = vec3(.0, .004, .012) + .05 * pow(abs(uv.y - .5) * 2., 2.) * vec3(1., 1.1, 1.5) + .012 * still(at / 1.7);
        float under = 0.; for (int i = 0; i < 8; i++) { float a = float(i) * .785; under += textureLod(table, uv - vec2(11, 15) / vec2(1920, 1080) + 9. * vec2(cos(a), sin(a)) / vec2(1920, 1080), 3.5).a / 8.; }
        sheet += under * mix(.2, .1, strip);                                             // whatever lies on it keeps the light off
        // A cut-out was cut with scissors: they left a rim of its white paper.
        float rim = cut * smoothstep(.1, .16, textureLod(table, uv, 4.).a); sheet = mix(sheet, vec3(.0, .003, .01) + .012 * tooth, rim);
      }
      density = mix(sheet, density, smoothstep(.3, .7, see.a));
      float onPaper = paper * (1. - see.a);
      // The table shines through every hole, and a little round it.
      density -= strip * see.a * .5 * (1. - textureLod(table, uv, 3.).a) * vec3(1., .9, .75);
      vec4 hand = texture(marks, uv);                                                    // wax, the only thing drawn solid, skips over the tooth
      float bites = hand.a * mix(1., smoothstep(.22, .5, still(at / 2.3) * .7 + still(at / 6.) * .4), step(.95, hand.a));
      density = mix(density, -log(pow(hand.rgb / max(hand.a, .01), vec3(2.2)) + .004) / log(10.), bites * .93);
      // The title, exposed onto the print: light, so it is mixed as light, and it spreads a little.
      vec4 type = texture(title, uv + noise.rg * .9 / vec2(1920, 1080), .5); vec3 through = pow(vec3(10.), -max(density, 0.));
      through = through * pow(1. - type.a, 2.2) + type.a * pow(type.rgb / max(type.a, .01), vec3(2.2)) + pow(textureLod(title, uv, 3.6).rgb, vec3(2.)) * vec3(.2, .085, .03) * (1. - onPaper);
      density = -log(through + 1e-4) / log(10.) + (.012 + noise * grain * .16) * type.a;
      if (splice > 0.) {                                                                 // two pieces taped together: a bright joint, and air under the tape
        float off = at.y - 1080. * splice - 3. * still(at.xx / 160.), tape = smoothstep(74., 72., abs(off)), air = smoothstep(.56, .62, still(at / 26.) * .6 + still(at / 9.) * .4);
        density += tape * (vec3(.05, .07, .13) + .1 * air) + .35 * smoothstep(2.4, .6, abs(abs(off) - 73.)); density = mix(density, vec3(.04), smoothstep(2.2, .8, abs(off)));
      }
      density = mix(density, density + 1.1, dirty.r * mix(.8, .6, onPaper));
      density = mix(density, vec3(.05), dirty.g * (1. - onPaper) * step(.01, see.a));
      density = mix(density, mix(density * .25 + vec3(.1, .0, .06), density + .45, onPaper), dirty.b * max(see.a, paper) * .8);
      vec2 edge = min(uv, 1. - uv) * vec2(1.78, 1.);
      density += .22 * (pow(1. - smoothstep(0., .14, edge.x), 2.) + pow(1. - smoothstep(0., .14, edge.y), 2.)) + .16 * dot(uv - .5, uv - .5);
      // The gate: a rounded window in worn metal, a little out of focus.
      vec2 in_ = abs(at - vec2(960, 540)) - vec2(960, 540) + 44.; float wall_ = length(max(in_, 0.)) - 33. + 3.5 * still(at / 13.) + 1.5 * still(at / 4.);
      density += full * 3. * smoothstep(-2.5, 3.5, wall_);
      density -= flash * (vec3(.35, .22, .12) + vec3(.9, .45, .1) * smoothstep(.75, 0., uv.x + .15 * sin(uv.y * 5.)));     // the gate opened a moment too early
      colour = vec4(pow(pow(vec3(10.), -max(density, 0.)), vec3(1. / 2.2)), 1);
    }`);
const FLASHES = [17, 45, 93];                                                       // cuts whose first frame is burnt out
const SPLICES = { 7: .22, 15: .8, 55: .84, 78: .2, 96: .83, 120: .17 };             // cuts taped by hand: how far down the joint is

// ---- words: black on white paper, white wherever the table holds a picture
const words = canvas(), white = canvas();
function write(frame, onWhite) {
  const shown = [];
  for (const word of WORDS) if (frame >= word[0] && frame < word[1]) stage.says(word[2], () => shown.push(word));
  const letter = (ink, fill) => { ink.clearRect(0, 0, W, H); ink.fillStyle = fill; ink.shadowColor = fill === "#f8f4e8" ? "rgb(0 0 0 / .55)" : "transparent"; ink.shadowBlur = 34; ink.textBaseline = "alphabetic";
    for (const [, , text, x, align, size] of shown) {
      ink.font = `600 ${size}px "IBM Plex Mono"`; ink.letterSpacing = `${-.055 * size}px`; ink.textAlign = align; ink.fillText(text, x, H / 2 + size * .26); } };
  letter(words, onWhite ? "#131210" : "#f8f4e8");
  if (!onWhite) return;
  for (const [ink, mode] of [[white, "destination-in"], [words, "destination-out"]]) {
    if (ink === white) letter(white, "#f8f4e8");
    ink.shadowColor = "transparent"; ink.globalCompositeOperation = mode; ink.drawImage(table.canvas, 0, 0); ink.globalCompositeOperation = "source-over"; }
  words.drawImage(white.canvas, 0, 0);
}

stage.draw(async () => {
  const frame = stage.frame, cut = CUTS.findLast(([from]) => from <= frame), [from, name, layout, stock] = cut;
  const onWhite = /white|strip/.test(layout);
  const rect = await lay(cut, frame); mark(cut, rect); soil(frame, layout === "full");
  const look = { invert: 0, dots: 0, ...STOCKS[stock] };
  look.light *= 1 + .07 * Math.sin(frame * 2.3) * Math.sin(frame * 1.1);             // the lamp breathes
  write(frame, onWhite);
  print({ ...look, title: words.canvas, table: table.canvas, dirt: dirt.canvas, marks: marks.canvas, paper: onWhite, seed: frame,
    full: layout === "full", cut: name.startsWith("cut-"), strip: layout === "strip",
    splice: SPLICES[from] && frame === from ? SPLICES[from] : 0, flash: FLASHES.includes(from) && frame === from ? .7 : 0 });
});

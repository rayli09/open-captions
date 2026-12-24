// The page, in its own units. A letter is 72 wide.
const W = 4096, H = 3400, LEFT = 500, STEP = 72;
const photo = [500, 330, 1840, 1035];
const rows = [
  { y: 1700, words: [["to"], ["your"], ["video"], ["like"], ["adding"], ["dynamic"], ["text"]], out: [3, 6] },
  { y: 2000, words: [["And", .07], ["we", .23], ["plan", .51], ["to", .61], ["make", .7], ["this", .91], ["feature", .97], ["complete", 1.14, 1.42]] },
  { y: 2270, words: [["so", 1.44], ["it's", 1.83], ["even", 2.09], ["better", 2.24], ["than,", 2.44, 2.72], ["you", 2.8], ["know,", 3.1, 3.3]], struck: [5, 6] },
  { y: 2540, words: [["DaVinci", 3.49], ["or", 3.87], ["Premiere", 4.21], ["Pro", 4.55, 4.72]] },
  { y: 2840, words: [["because"], ["AI"], ["is"], ["at"], ["its"], ["core"], ["and"], ["it"], ["can"]], out: [6, 8] },
  { y: 3110, words: [["actually"], ["help"], ["you"], ["understand"], ["how"]], out: [0, 2] },
];
for (const row of rows) {
  let at = LEFT;
  row.words = row.words.map(([text, start, end], i) => {
    const word = { text, start, end: end ?? row.words[i + 1]?.[1], x: at, wide: text.length * STEP };
    at += word.wide + STEP;
    return word;
  });
}

const random = (n) => ((Math.sin(n * 127.1) * 43758.5453) % 1 + 1) % 1;
const canvas = (width, height) => new OffscreenCanvas(width, height).getContext("2d");

// What was on the page before the voice: typing, and an editor's black marker.
function type() {
  // Green is typing, red is the marker, so that one can be seen through the other.
  const ink = canvas(W, H);
  ink.fillRect(0, 0, W, H);
  ink.globalCompositeOperation = "lighter";
  const strike = (text, x, y, size) => [...text].forEach((letter, i) => {
    // Every key hits a little off its place, and not equally hard.
    const r = random(x + i * 7.7 + y);
    ink.font = `${size}px Courier`;
    ink.lineWidth = 2.5 + r * 2;
    ink.globalAlpha = .84 + r * .16;
    const at = [x + i * size * .6 + (r - .5) * 3, y + (random(r) - .5) * 7];
    // The type leans, and one side of it bites deeper.
    const [dx, dy] = [Math.cos(r * 44) * size * .3, Math.sin(r * 44) * size * .3], bite = ink.createLinearGradient(at[0] + size * .3 - dx, at[1] - size * .3 - dy, at[0] + size * .3 + dx, at[1] - size * .3 + dy);
    bite.addColorStop(0, "rgb(0 255 0)");
    bite.addColorStop(1, `rgb(0 ${180 + 60 * random(r + 3)} 0)`);
    ink.fillStyle = ink.strokeStyle = bite;
    ink.fillText(letter, ...at);
    ink.strokeText(letter, ...at);
  });
  strike("TRANSCRIPT", 2560, 480, 120);
  strike("TAKE 01", 2560, 700, 90);
  strike("00:01:02", 2560, 840, 90);
  for (const { y, words, out } of rows) {
    for (const { text, x } of words) strike(text, x, y, 120);
    if (!out) continue;
    // Three strokes of a broad marker, there and back, never quite as long as each other.
    ink.globalAlpha = 1;
    ink.strokeStyle = "rgb(200 0 0)";
    ink.lineJoin = "round";
    const [from, to] = [words[out[0]].x - 20, words[out[1]].x + words[out[1]].wide + 14];
    for (let k = 0; k < 3; k++) {
      const [a, b] = [from + random(y + k) * 26, to - random(y + k + 5) * 26];
      ink.lineWidth = 54 + random(y + k + 9) * 6;
      ink.beginPath();
      for (let i = 0; i <= 24; i++) ink.lineTo(a + (b - a) * i / 24, y - 82 + k * 43 + Math.sin(i / 4 + y + k * 2) * 3 + (i / 24 - .5) * 8 * (random(y * k) - .5));
      ink.stroke();
    }
  }
  return ink.canvas;
}

// Red holds the highlighter, green the pencil. Half as fine as the page.
const marks = canvas(W / 2, H / 2);
marks.scale(.5, .5);
const during = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));
function mark(t) {
  marks.fillStyle = "#000";
  marks.fillRect(0, 0, W, H);
  marks.globalCompositeOperation = "lighter";
  for (const { y, words, struck = [99, 99] } of rows) {
    const lit = words.filter(({ start }, i) => t >= start && i < struck[0]);
    // One stroke for each word. It starts a little before the last one ended.
    lit.forEach(({ x, wide, start, end }, n) => {
      const to = n < lit.length - 1 ? x + wide + STEP + 6 : x + wide * during(t, start - .03, end) ** .8 + 16, from = x - 14 - 22 * random(n * 7 + y);
      marks.fillStyle = "rgb(150 0 0)";
      marks.beginPath();
      // A broad tip, held at a slant.
      for (let i = 0; i <= 12; i++) marks.lineTo(from + (to - from) * i / 12 + 16, y - 98 + random(n * 3 + y) * 7 + Math.sin(i / 3 + y + n) * 3);
      for (let i = 12; i >= 0; i--) marks.lineTo(from + (to - from) * i / 12 - 8, y + 30 + random(n * 5 + y) * 7 + Math.sin(i / 4 + n) * 3);
      marks.fill();
    });
    const first = words[struck[0]], last = words[struck[1]];
    if (first && t >= first.start) {
      const p = during(t, first.start, last.end), from = first.x - 40, to = last.x + last.wide + 30;
      marks.strokeStyle = "#0f0";
      marks.lineWidth = 13;
      marks.lineCap = "round";
      marks.beginPath();
      // Across, then back again under it.
      for (let i = 0; i <= 80 * p; i++) {
        const q = i / 80, go = q < .6 ? q / .6 : 1 - (q - .6) / .4;
        marks.lineTo(from + (to - from) * go + random(i) * 4, y - 58 + (q < .6 ? 24 * go : 46 - 22 * go) + Math.sin(q * 19) * 6);
      }
      marks.stroke();
    }
  }
  marks.globalCompositeOperation = "source-over";
  return marks.canvas;
}

// Three shots, each moving from its first view to its second; `cut` is where the next
// one starts. `x`, `y`: what is in focus.
// `far`: how far the lens is. `tilt`: 0 looks straight down. `turn`: which way.
// `open`: how quickly it blurs in front of and behind what is in focus.
const cut = "steps(1)", glide = (p) => p * p * (3 - 2 * p);
const CAMERA = [
  [0, { x: 900, y: 1700, far: 2500, tilt: .62, turn: -.12, open: 5 }],
  [1.3, { x: 2700, y: 1990, far: 1750, tilt: .8, turn: -.24, open: 5 }, glide],
  [1.42, { x: 900, y: 2230, far: 1500, tilt: .86, turn: .3, open: 6 }, cut],
  [3.4, { x: 2560, y: 2230, far: 1650, tilt: .76, turn: .16, open: 5 }, glide],
  [3.46, { x: 1050, y: 2500, far: 1450, tilt: .7, turn: -.2, open: 5 }, cut],
  [4.85, { x: 1850, y: 1900, far: 4000, tilt: .34, turn: -.05, open: 1.4 }, glide],
];
function camera(t) {
  const now = stage.keys(t, CAMERA);
  // Nobody holds a lens quite still.
  now.x += Math.sin(t * 2.3) * 9;
  now.turn += Math.sin(t * 1.7) * .006;
  const { x, y, far, tilt, turn, open } = now;
  const back = [Math.sin(turn) * Math.sin(tilt), Math.cos(turn) * Math.sin(tilt), Math.cos(tilt)];
  const right = [Math.cos(turn), -Math.sin(turn), 0];
  const down = [right[1] * back[2] - right[2] * back[1], right[2] * back[0] - right[0] * back[2], right[0] * back[1] - right[1] * back[0]].map((v) => -v);
  return { eye: back.map((v, i) => v * far + [x, y, 0][i]), right, down, back, far, open };
}
const made = (code) => {
  const sheet = Object.assign(document.createElement("canvas"), { width: 2048, height: 2048 });
  stage.shader(sheet, TOOLS + code)({});
  return sheet;
};
// Typing paper: red is its tooth, lit from the side, green how cloudy it is, blue its flecks.
const stock = () => made(`
    float tall(vec2 p) {
      float hair = 0.;
      for (int i = 0; i < 4; i++) {
        vec2 r = p + float(i) * 31., c = floor(r / 40.), o = r - (c + .3 + .4 * vec2(hash(c), hash(c + 9.))) * 40.; float a = 6.28 * hash(c + 3.);
        o = mat2(cos(a), sin(a), -sin(a), cos(a)) * o; o.y += .03 * o.x * o.x; hair += smoothstep(1.8, .0, abs(o.y)) * smoothstep(17., 5., abs(o.x));
      }
      return fbm(p / 3.2) * 1.6 + fbm(p / 11.) * 1.4 + .5 * hair;
    }
    void main() {
      vec2 p = at * 2048., c = floor(p / 57.), o = p - (c + .2 + .6 * vec2(hash(c), hash(c + 4.))) * 57.;
      colour = vec4(clamp(.5 + .2 * (tall(p + vec2(1.6, 1.2)) - tall(p)), 0., 1.), fbm(p / 150.), step(.7, hash(c + 8.)) * smoothstep(3.4, .8, length(o * vec2(.5, 1.2))), 1);
    }`);
// Dark oak under varnish: rings that run along the board, pores, the scratches of a working desk.
const wood = () => made(`
    void main() {
      vec2 p = at * 2048.; float board = floor(p.y / 330.), in_ = fract(p.y / 330.) * 330.; p.x += board * 700.;
      float ring = noise(vec2(p.x / 700., p.y / 34.) + 1.2 * noise(p / vec2(420., 90.)) + board * 9.), fine = noise(vec2(p.x / 90., p.y / 2.2)), pore = smoothstep(.72, .82, noise(vec2(p.x / 16., p.y / 1.3))) * smoothstep(.35, .6, ring);
      vec3 c = mix(vec3(.17, .1, .062), vec3(.33, .2, .12), smoothstep(.15, .85, abs(fract(ring * 4.) - .5) * 1.3 + .3 * fine)) * (.8 + .4 * hash(vec2(board, 3.)));
      c *= 1. - .6 * pore; c *= 1. - .8 * smoothstep(3.5, .5, min(in_, 330. - in_));
      for (int i = 0; i < 26; i++) { float n = float(i), a = 3.1 * hash(vec2(n, 1.)); vec2 o = at * 2048. - 2048. * vec2(hash(vec2(n, 2.)), hash(vec2(n, 3.))); o = mat2(cos(a), sin(a), -sin(a), cos(a)) * o; c += vec3(.16, .13, .1) * smoothstep(1.3, .2, abs(o.y + o.x * o.x * .0006)) * smoothstep(190. * hash(vec2(n, 5.)), 20., abs(o.x)); }
      colour = vec4(clamp(c, 0., 1.), 1);
    }`);

const paint = stage.shader(lens, `
    uniform sampler2D typed, marked, plate, stock, wood;
    uniform vec3 eye, right, down, back;
    uniform float far, open, grain;
    const vec2 page = vec2(${W}, ${H});
    const vec4 photo = vec4(${photo.map((v) => v.toFixed(1))});
    // One lamp, up to the left, close to the desk.
    const vec3 lamp = vec3(300, 100, 1900);
    ${TOOLS}
    vec3 light(vec3 c) { return pow(c, vec3(2.2)); }
    // 1 inside a box, soft over "edge".
    float box(vec2 p, vec2 from, vec2 to, float edge) {
      vec2 d = smoothstep(from - edge, from + edge, p) * (1. - smoothstep(to - edge, to + edge, p));
      return d.x * d.y;
    }
    // Folded back and forth, so that no seam shows.
    vec2 fold(vec2 p) { return abs(mod(p / 2048., 2.) - 1.); }

    // What lies at a point of the desk, as light. "wide" is how much one look takes in.
    vec3 desk(vec2 p, float wide) {
      vec3 half_ = normalize(normalize(lamp - vec3(p, 0)) + normalize(eye - vec3(p, 0)));
      float lod = log2(max(wide, 1.)), e = 1.5 + wide / 2.;
      vec3 oak = light(textureLod(wood, fold(p / 3.2 + 300.), max(0., lod - 1.7)).rgb) * .5;
      oak += vec3(1., .93, .8) * (.11 * pow(half_.z, 90.) + .012 * pow(half_.z, 12.)) * (.6 + 3. * oak.r);
      // The page lifts towards its far corner, so its shadow leaves it there.
      vec2 off = vec2(26, 40) + 90. * smoothstep(.3, 1., p.x / page.x) * vec2(1., .8);
      oak *= (1. - .62 * box(p, vec2(30, 50), page + off, 70.)) * (1. - .5 * box(p, vec2(4, 8), page + 14., 12.));

      vec2 uv = p / page;
      vec3 sheet = textureLod(stock, fold(p), lod).rgb;
      vec3 paper = light(vec3(.93, .895, .81)) * (.95 + .15 * sheet.g) * (1. + 1.4 * (sheet.r - .5)) * (1. - .3 * sheet.b);
      paper *= mix(vec3(1), vec3(.93, .85, .7), smoothstep(260., 0., min(min(p.x, page.x - p.x), min(p.y, page.y - p.y))) * (.4 + .6 * sheet.g));
      // Once folded to fit an envelope: two slopes, and a worn line between them.
      float slope = p.y - 2392. - 10. * (noise(vec2(p.x / 400., 1.)) - .5), bend = exp(-abs(slope) / 150.);
      paper *= 1. + (slope > 0. ? .09 : -.12) * bend; paper *= 1. + .22 * smoothstep(3. + wide, 0., abs(slope)) * (noise(p / 9.) - .3);
      paper *= 1. - .2 * smoothstep(.72, 1., uv.x) * smoothstep(.2, 1., uv.y) + .07 * exp(-pow((uv.x - .74) / .1, 2.));

      // The highlighter is a dye: it takes the blue out, twice as much where wet.
      vec2 creep = (vec2(noise(p / 11.), noise(p / 11. + 30.)) - .5) * 4.;
      float dye = textureLod(marked, (p + creep) / page, max(0., lod - 1.)).r * 1.7, wet = dye - textureLod(marked, uv, max(lod - 1., 3.4)).r * 1.7;
      dye *= .84 + .2 * noise(p / vec2(260, 9)) + .5 * max(wet, 0.);
      paper *= pow(vec3(1.02, .83, .07), vec3(dye));
      vec4 ink = textureLod(typed, uv, lod);
      // Struck through a ribbon: a dent with a lit rim, the weave of the cloth, a little soot.
      vec2 low = normalize(lamp.xy - p) * (2.5 + wide * .5);
      paper *= 1. + .3 * (textureLod(typed, (p + low) / page, lod).g - textureLod(typed, (p - low) / page, lod).g);
      float weave = .5 + .25 * (sin(p.x * 1.25 + .3 * p.y) + sin(p.y * 1.25)), key = ink.g * mix(.55 + .32 * weave + .38 * noise(p / 5.), .88, min(1., wide / 9.));
      key += .05 * textureLod(typed, uv, lod + 4.).g;
      paper = mix(paper, light(vec3(.12, .108, .125)), clamp(key * 1.12, 0., 1.));
      // The marker: strokes that show, letters that still do, a violet shine.
      float streak = noise(vec2(p.x / 330., p.y / 4.5)) * .6 + noise(vec2(p.x / 90., p.y / 11.)) * .4, black = clamp(textureLod(typed, (p + creep) / page, lod).r * (1.1 + .22 * streak), 0., 1.);
      paper = mix(paper, light(vec3(.115, .106, .12)) * (.6 + 1.1 * streak) * (1. - .6 * ink.g), black * .985);
      paper += black * vec3(.048, .044, .054) * pow(half_.z, 14.) * (.4 + streak);
      // Red pencil catches only where the paper stands up.
      float lead = textureLod(marked, uv, max(0., lod - 1.)).g * smoothstep(.2, .55, noise(p / 3.3) * .6 + sheet.r * .5);
      paper = mix(paper, light(vec3(.8, .13, .09)), lead * .92);

      // The print, a little askew and not quite flat, with its white edge, its shadow and its gloss.
      vec2 q = p - photo.xy - photo.zw / 2.;
      q = mat2(.9994, .035, -.035, .9994) * q + photo.zw / 2.;
      vec2 r = q / photo.zw;
      paper *= 1. - .5 * box(q - vec2(10, 22) - 26. * r, vec2(-46), photo.zw + 46., 30.); paper *= 1. - .45 * box(q - 5., vec2(-46), photo.zw + 46., 6.);
      vec3 shot = light(textureLod(plate, clamp(r, 0., 1.), max(0., lod - 1.)).rgb);
      shot = mix(vec3(dot(shot, vec3(.3, .58, .12))), shot, .22) * vec3(1.03, 1., .92) * 1.05 * (.92 + .16 * noise(q / 4.5)) + .006;
      vec3 print = mix(vec3(.8, .79, .74), shot, box(q, vec2(0), photo.zw, e));
      vec3 up = normalize(vec3((r.x - .5) * -.3, (r.y - .5) * -.2, 1)); float shine = max(dot(up, half_), 0.);
      print += vec3(1., .96, .88) * (.16 * pow(shine, 160.) + .035 * pow(shine, 22.));
      paper = mix(paper, print, box(q, vec2(-46), photo.zw + 46., e));

      float in_ = box(p, vec2(0), page, 2. + wide / 2.);
      for (int i = 0; i < 3; i++) in_ *= smoothstep(-e, e, length(p - vec2(190, 560 + 1140 * i)) - 54.);
      vec3 c = mix(oak, paper, in_);
      // Dust, on all of it.
      vec2 at_ = floor(p / 130.), o = p - (at_ + .2 + .6 * vec2(hash(at_ + 3.), hash(at_ + 6.))) * 130.; o.x *= .35 + .65 * hash(at_ + 2.);
      c = mix(c, vec3(.3, .28, .25), step(.72, hash(at_)) * smoothstep(4.5 + wide * .5, 1., length(o)) * .55 / (1. + wide * .1));

      float away = length((p - vec2(900, 1300)) / vec2(1.25, 1.));
      return c * vec3(1.06, 1., .88) * (.17 + 1.5 / (1. + pow(away / 1750., 2.4)));
    }

    float clump(vec2 p, float seed) {
      float v = 0.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) v += (hash(floor(p) + vec2(x, y) + seed) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22);
      return v;
    }
    void main() {
      vec2 s = (at - .5) * vec2(1920, 1080) / 1500.;
      vec3 ray = normalize(right * s.x + down * s.y - back);
      float reach = -eye.z / ray.z;
      vec2 p = (eye + ray * reach).xy;
      // Sharp in one plane only, square to the lens.
      float depth = reach * dot(ray, -back);
      float blur = abs(depth - far) / depth * far * open / 100.;
      float fine = depth / 1500.;
      vec3 c = vec3(0);
      float spin = hash(gl_FragCoord.xy + grain) * 6.283;
      const int TAPS = 26;
      // The page leans away, so the round blur of the lens is a long one on it.
      vec2 lean = normalize(back.xy + 1e-5);
      for (int i = 0; i < TAPS; i++) {
        float r = sqrt((float(i) + .5) / float(TAPS)), a = float(i) * 2.39996 + spin;
        vec2 o = vec2(cos(a), sin(a)) * r * blur;
        o += lean * dot(o, lean) * (1. / back.z - 1.);
        c += desk(p + o, max(fine, blur * .34));
      }
      c /= float(TAPS);
      vec2 v = at - .5;
      c *= 1. - .75 * dot(v, v);
      c = pow(c / (c * .28 + .86), vec3(1. / 2.2)) * .98 + vec3(.016, .014, .016);
      c += clump(gl_FragCoord.xy * .85, grain * 31.) * (.02 + .05 * sqrt(max(c.g, 0.)) * (1.2 - c.g));
      colour = vec4(c, 1);
    }`);

let page;
stage.draw((t) => {
  for (const { words } of rows) for (const { text, start } of words) if (t >= start) stage.says(text);
  paint({ marked: mark(t), plate: stage.image("plate"), grain: stage.frame % 89, ...camera(t), ...(page ? {} : { typed: page = type(), stock: stock(), wood: wood() }) });
});

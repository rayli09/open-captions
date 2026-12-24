const BLACK = "#17120f", RED = "#e0391b", CREAM = "#f4e7cc", OCHRE = "#eba51f";
const W = 1920, H = 1080;
// Where the four cuts cross the top and the bottom edge. No knife goes straight.
const CUTS = [[0, 0], [362, 330], [742, 772], [1160, 1128], [1534, 1572], [W, W]];

// One card fills the frame, or just some strips of it. It pushes the last one out,
// unless it lies `over` it: then it comes from above, -1, or from below, 1.
const cards = [
  { from: -1, ground: RED, draw: () => print(-16, -9, W + 32, H + 18) },
  ...[["And", .06, 610], ["we", .24, 268], ["were", .6, 470], ["just", .73, 252], ["like,", .9, 720]].map(([text, from, foot], strip) => ({
    from, strips: [strip], over: -1, draw() {
      // A black bar comes down as far as `foot`, its word at the end of it.
      const middle = (CUTS[strip][0] + CUTS[strip + 1][0]) / 2;
      page.fillStyle = paper(BLACK);
      page.fillRect(0, -H, W, H + foot);
      set(text, middle - 140, foot - 190, 280, 150, CREAM, 1);
    },
  })),
  { from: 1.0, ground: BLACK, draw: () => set("WHY", 90, 110, 1740, 860, CREAM, 4) },
  { from: 1.33, ground: RED, draw: () => set("CAN’T", 80, 110, 1760, 860, BLACK, 7) },
  { from: 1.6, ground: OCHRE, draw: () => set("AI", 420, 80, 1080, 920, BLACK, 2) },
  { from: 1.8, ground: BLACK, draw: () => set("HELP", 90, 110, 1740, 860, RED, 5) },
  { from: 1.97, ground: CREAM, draw: () => set("US", 330, 80, 1260, 920, BLACK, 9) },
  { from: 2.12, strips: [1, 2, 3], ground: BLACK, draw() {
    set("DO", 640, 100, 640, 400, CREAM, 3);
  } },
  { from: 2.12, strips: [0], ground: RED, draw: () => print(170 - 570 * 1.5, 540 - 470 * 1.5, W * 1.5, H * 1.5) },
  { from: 2.12, strips: [4], ground: RED, draw: () => print(1740 - 1190 * 1.5, 540 - 450 * 1.5, W * 1.5, H * 1.5) },
  { from: 2.3, strips: [1, 2, 3], over: 1, draw() {
    page.fillStyle = paper(BLACK);
    page.fillRect(0, 530, W, 2 * H);
    set("THIS?", 450, 570, 1020, 400, CREAM, 6);
  } },
];

const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });
// The pile as colour, and the same pile as height: red says how high, in tenths of a
// pixel, green and blue how far the sheet has slid. `page` is the one being drawn.
const flat = canvas(W, H).getContext("2d"), relief = canvas(W, H).getContext("2d"), people = canvas(W, H);
let page, height = 0, slid = 0;
const paper = (hex, lift = 0) => page === flat ? hex : `rgb(${height + lift} ${(slid >> 8) + 128} ${slid & 255})`;
// Ink has no height.
const print = (...place) => page === flat && page.drawImage(people, ...place);
const random = (n) => ((Math.sin(n * 127.1) * 43758.5453) % 1 + 1) % 1;

// Letters cut out by hand fill a box: no two stand quite alike.
function set(text, x, y, width, height, colour, seed) {
  page.font = "900 100px 'Helvetica Neue'";
  page.fontStretch = "condensed";
  page.fillStyle = paper(colour, 16);
  const wide = width / page.measureText(text).width;
  // Without a letter that reaches up, the word is as tall as an x.
  const tall = height / (/[A-Zbdfhklt]/.test(text) ? 72 : 53);
  let at = x;
  // Measured once, as colour.
  const says = page === flat ? stage.says : (_, draw) => draw();
  says(text, () => [...text].forEach((letter, i) => {
    const r = random(seed * 17 + i), q = random(seed * 31 + i);
    const step = page.measureText(letter).width * wide;
    page.save();
    page.translate(at + step / 2, y + height);
    page.transform(1, (r - .5) * .05, (q - .5) * .07, 1, 0, 0);
    page.scale(wide, tall * (.95 + r * .08));
    page.fillText(letter, -step / 2 / wide, 0);
    page.restore();
    at += step;
  }));
}

// Three inks for the people, nothing at all for the room. Each ink is its own screen,
// laid down a little beside the last, with pinholes and with streaks of the squeegee.
const poster = stage.shader(people, `
    uniform sampler2D plate, subject;
    ${TOOLS}
    vec2 p, wander;
    float light(vec2 off) { return dot(textureLod(plate, at + wander + off / vec2(1920, 1080), 1.7).rgb, vec3(.3, .55, .15)); }
    float person(vec2 off) { return smoothstep(.42, .58, textureLod(subject, at + wander + off / vec2(1920, 1080), 2.).a); }
    float cover(float seed, float thin) {
      float streak = noise(vec2(p.x / 5. + p.y / 90., p.y / 420.) + seed), patch_ = noise(p / 70. + seed);
      return smoothstep(thin - .06, thin + .1, noise(p / 1.7 + seed) * .55 + noise(p / 4.5 + seed) * .45 + .34 * streak + .3 * patch_);
    }
    void main() {
      p = at * vec2(1920, 1080);
      wander = (vec2(noise(p / 26.), noise(p / 26. + 40.)) - .5) * .004;
      // Between ochre and cream, and only there, dots do the shading.
      vec2 grid = mat2(.82, .57, -.57, .82) * p / 8.5;
      float dots = length(fract(grid) - .5) * 1.35, pale = light(vec2(-1.5, 2.)), dark = light(vec2(1.5, -1.));
      float ochre = person(vec2(2.5, 1.5)) * cover(3., .53);
      float cream = person(vec2(-1.5, 2.)) * smoothstep(-.1, .1, (pale - .5) / .11 + .5 - dots) * cover(17., .38);
      float black = person(vec2(0)) * smoothstep(.29, .27, dark) * cover(41., .45);
      vec4 c = vec4(${rgb(OCHRE)}, 1) * ochre;
      c = mix(c, vec4(${rgb(CREAM)}, 1), cream);
      colour = mix(c, vec4(${rgb(BLACK)}, 1), black);
    }`);
function rgb(hex) {
  return `vec3(${[1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3))})`;
}

const onFrame = (t) => Math.round(t * stage.fps) / stage.fps;

// One strip of the pile: the last whole card, and the ones that lie over it.
function pile(mine, top, strip, y, lift) {
  const bottom = mine.findLastIndex(({ over }, i) => i <= top && !over);
  for (let i = bottom; i <= top; i++) {
    const { ground, draw } = mine[i];
    page.save();
    // The slices never quite line up.
    const slip = i === bottom ? (random(strip * 7 + i) - .5) * 16 : 0;
    slid = Math.round(y + slip + (i === top ? lift : 0));
    height = 10 + [2, 0, 3, 1, 2][strip] * 42 + (i - bottom) * 40;
    page.translate(0, slid);
    if (ground) {
      page.fillStyle = paper(ground);
      page.fillRect(0, -20, W, H + 40);
    }
    draw();
    page.restore();
  }
}

// Paper stock, made once: some mottling, and thousands of fibres pressed flat.
const SHEET = 1400;
function stock() {
  const g = canvas(SHEET, SHEET).getContext("2d");
  g.fillStyle = "rgb(128 128 128)";
  g.fillRect(0, 0, SHEET, SHEET);
  for (let i = 0; i < 46000; i++) {
    const [x, y, turn, long] = [random(i) * SHEET, random(i + .3) * SHEET, random(i + .6) * 7, 5 + 26 * random(i + .8) ** 3];
    const bend = (random(i + .4) - .5) * long;
    g.strokeStyle = i % 2 ? "rgb(255 255 255 / .17)" : "rgb(0 0 0 / .17)";
    g.lineWidth = .7 + random(i + .5) * 1.2;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(turn) * long / 2 - Math.sin(turn) * bend, y + Math.sin(turn) * long / 2 + Math.cos(turn) * bend, x + Math.cos(turn) * long, y + Math.sin(turn) * long);
    g.stroke();
  }
  return g.canvas;
}

// The camera over the table: one lamp at the top left, paper, shadow, film.
const rostrum = stage.shader(table, `
    uniform sampler2D flat_, relief, stock;
    uniform float frame;
    ${TOOLS}
    const vec2 frame_ = vec2(1920, 1080), lamp = normalize(vec2(-.8, -.6));
    vec3 light(vec3 c) { return pow(c, vec3(2.2)); }
    // Folded back and forth, so that no seam shows.
    float tooth(vec2 p) { return texelFetch(stock, ivec2(abs(mod(p, ${2 * SHEET - 2}.) - ${SHEET - 1}.)), 0).r; }
    float tall(vec2 p, float lod) { return textureLod(relief, p / frame_, lod).r * 25.5; }
    float clump(vec2 p, float seed) {
      float v = 0.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) v += (hash(floor(p) + vec2(x, y) + seed) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22);
      return v;
    }
    void main() {
      // The film never sits quite still in its gate.
      vec2 px = at * frame_, weave = vec2(noise(vec2(frame * .4, 1.)), noise(vec2(frame * .3, 9.))) - .5;
      // No knife goes straight: it wanders over a hand's width and nicks over a finger's.
      vec2 q = px + weave + 3.2 * (vec2(noise(px / 61.), noise(px / 61. + 7.)) - .5) + 1.1 * (vec2(noise(px / 7.), noise(px / 7. + 7.)) - .5);
      vec3 r = texelFetch(relief, ivec2(clamp(q, vec2(0), frame_ - 1.)), 0).rgb * 255.;
      float here = tall(q, 0.), sheet = floor(r.r + .5);
      vec2 p = q - vec2(0, (r.g - 128.) * 256. + r.b) + vec2(sheet * 37., sheet * 91.);

      vec3 c = vec3(0);
      for (int i = 0; i < 4; i++) c += light(textureLod(flat_, (q + .6 * vec2(i % 2 * 2 - 1, i / 2 * 2 - 1)) / frame_, 0.).rgb) / 4.;
      float fibre = tooth(p), slope = fibre - tooth(p + lamp * 1.5), cloud = noise(p / 190.) * .6 + noise(p / 47.) * .4;
      c = c * (.86 + .16 * cloud + .22 * (fibre - .5)) + .006 * (fibre - .3);
      // Handled paper: a rubbed patch here and there, lighter on dark stock.
      c += .007 * smoothstep(.5, .95, noise(p / vec2(210, 60) + 5.) * .7 + noise(p / vec2(9, 31)) * .4) * smoothstep(.4, .75, fibre);
      float bump = 1. + 1.2 * slope;

      // Cut edges show the pale core, wide where the knife leaned over.
      float lean = .2 + 5.5 * noise(p / 23.) * pow(noise(p / 110. + 3.), 2.), drop = 0., towards = smoothstep(.3, 1.4, here - tall(q + lean * lamp, 0.));
      for (int i = 0; i < 8; i++) { float a = float(i) * .7854; drop = max(drop, here - tall(q + lean * vec2(cos(a), sin(a)), 0.)); }
      float core = smoothstep(.3, 1.4, drop);
      c = mix(c, light(vec3(.86, .82, .74)) * (.6 + .8 * fibre), core * mix(.12, .85, towards) * smoothstep(.2, 1.1, lean));

      // Shadow: walk towards the lamp and see whether a sheet stands in the way.
      float open = 1.;
      for (int i = 1; i <= 16; i++) {
        float far = float(i) * float(i) * .16 + .8 * float(i);
        open = min(open, 1. - clamp((tall(q + lamp * far, max(0., log2(far * .3))) - here - far * .2) / (.4 + far * .1), 0., 1.));
      }
      float hollow = clamp((textureLod(relief, q / frame_, 4.).r * 25.5 - here) * .12, 0., .55);

      float away = length((px - vec2(520, 260)) / vec2(1.35, 1.));
      vec3 lit = vec3(1.06, 1., .9) * (1.14 / (1. + pow(away / 1700., 2.))) * bump * open + vec3(.13, .15, .19) * (1. - hollow);
      c *= lit;

      // Film: light bleeds red, corners darken, black is not black, and grain over it all.
      c += pow(textureLod(flat_, at, 5.).rgb, vec3(3)) * vec3(.022, .008, .003);
      vec2 v = at - .5;
      c *= 1. - .45 * dot(v, v);
      c = pow(max(mix(vec3(dot(c, vec3(.28, .6, .12))), c, .95), 0.), vec3(1. / 2.2)) * vec3(.965, .96, .945) + vec3(.007, .005, .007);
      float bright = dot(c, vec3(.3, .55, .15));
      c += (.026 + .06 * sqrt(bright) * (1.2 - bright)) * (.65 * clump(px, frame * 13.) + .5 * clump(px * .52, frame * 7. + 90.));
      colour = vec4(clamp(c, 0., 1.), 1);
    }`);

let ready;
stage.draw((t) => {
  poster({ plate: stage.image("plate"), subject: stage.image("subject") });
  for (const side of [flat, relief]) for (let i = 0; i < 5; i++) {
    const [left, right] = [CUTS[i], CUTS[i + 1]];
    page = side;
    page.save();
    page.beginPath();
    page.moveTo(left[0], 0);
    page.lineTo(right[0], 0);
    page.lineTo(right[1], H);
    page.lineTo(left[1], H);
    page.clip();
    const mine = cards.filter(({ strips }) => strips?.includes(i) ?? true);
    const now = mine.findLastIndex(({ from }) => t >= onFrame(from) - .001);
    const { from, over } = mine[now];
    // Two thirds of the way on the first frame, there on the fifth.
    const togo = (1 - Math.min(1, .3 + (t - onFrame(from)) * stage.fps * .16)) ** 3 * H;
    if (over) {
      pile(mine, now, i, 0, over * togo);
    } else {
      const way = i % 2 ? 1 : -1;
      if (togo) pile(mine, now - 1, i, way * (togo - H), 0);
      pile(mine, now, i, way * togo, 0);
    }
    page.restore();
  }
  rostrum({ flat_: flat.canvas, relief: relief.canvas, frame: Math.floor(t * stage.fps + .01) % 97, ...(ready ? {} : { stock: stock() }) });
  ready = true;
});

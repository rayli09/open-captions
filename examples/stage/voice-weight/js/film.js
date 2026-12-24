const lines = [
  [["SO", .22], ["IMMEDIATELY", .45]],
  [["I", .92], ["FLEW", 1.37], ["OUT", 1.71]],
  [["FROM", 1.94], ["SAN", 2.06], ["DIEGO", 2.28]],
  [["TO", 2.75], ["PALO", 3.06], ["ALTO", 3.3]],
];
const END = 3.7;
const quietest = .45, loudest = .93;
const box = { x: 64, y: 1030, width: 952, height: 786, gap: 36 };

const onFrame = (t) => Math.round(t * stage.fps) / stage.fps - .001;
const words = lines.flatMap((line, row) => line.map(([text, start]) => ({ text, start: onFrame(start), row })));
words.forEach((word, i) => {
  // A word lasts until the next one, but not through a pause.
  word.end = Math.min(words[i + 1]?.start ?? END, word.start + .09 * word.text.length + .12);
  const long = (word.end - word.start) / word.text.length;
  word.letters = [...word.text].map((letter, n) => {
    const at = word.start + n * long, loud = level(at);
    // Where the voice goes while it is in this letter: one clean slant, as anything finer looks broken.
    const slant = (list, most, low) => {
      const lean = Math.max(-most, Math.min(most, list(at + long) - list(at))) / 2, [from, to] = [-lean, lean].map((d) => Math.max(low, Math.min(1, list(at) + d)));
      return (u) => from + (to - from) * u;
    };
    const louder = slant(level, .3, 0), higher = slant(melody, .5, -1), course = (u) => ({ loud: louder(u), high: higher(u) });
    return { letter, at, long, loud, course };
  });
});

function level(at) {
  const near = [-.03, 0, .03].map((d) => stage.loud(at + d));
  const l = Math.max(...near) * .5 + stage.loud(at) * .5;
  return Math.min(1, Math.max(0, (l - quietest) / (loudest - quietest))) ** 1.5;
}
// Where the voice is, from -1 to 1 around its usual height. Breath has no pitch.
function melody(at) {
  const near = [];
  for (let d = -.12; d <= .12; d += .01) near.push(stage.pitch(at + d));
  const voiced = near.filter((hz) => hz > 75 && hz < 180).sort((a, b) => a - b);
  return voiced.length ? Math.max(-1, Math.min(1, Math.log2(voiced[voiced.length >> 1] / 118) * 3)) : 0;
}

// There on the first frame, a little too far on the third, at rest on the ninth.
const swell = (age) => age < 0 ? 0 : 1 - Math.exp(-age * 16) * Math.cos(age * 21) * .8;
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x) ** 3;

// From a murmur to a shout; it cools to paper white, quiet letters a little darker.
const heat = (loud) => loud < .5 ? `color-mix(in oklab, #ff8a5c ${loud * 200}%, #f7bd97)` : `color-mix(in oklab, #ff4724 ${loud * 200 - 100}%, #ff8a5c)`;
const cold = (loud) => `color-mix(in oklab, #fff8ee ${Math.min(100, 30 + 100 * loud)}%, #d3c7b8)`;

const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });
const type = canvas(1080, 1920), ink = type.getContext("2d"), one = canvas(1080, 700), press = one.getContext("2d");

// The picture runs out into black along the lamp's own curve, not along a straight ramp.
const film = stage.shader(page, `
    uniform sampler2D plate, type; uniform float frame;
    uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
    float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
    float clump(vec2 p, float seed) { float v = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) v += (hash(p + vec2(x, y) + seed) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22); return v; }
    vec3 light(vec3 c) { return pow(c, vec3(2.2)); }
    void main() {
      vec2 px = at * vec2(1080, 1920);
      // The speaker's face goes up, and his dark jacket runs on below the picture.
      vec3 seen = light(texture(plate, (px + vec2(545, 270)) / vec2(3413, 1920)).rgb); seen = mix(vec3(dot(seen, vec3(.25, .65, .1))), seen, .88);
      float x = clamp((at.y - .4) / .33, 0., 1.), gone = x * x * x * (x * (x * 6. - 15.) + 10.); seen *= pow(1. - gone, 2.2) * mix(vec3(1), vec3(1.05, .97, .88), gone);
      vec2 o = (px - vec2(540, 640)) / vec2(980, 1150); seen *= 1. - .3 * smoothstep(.35, 1.2, dot(o, o));
      // Letters light the black round them a little.
      seen += light(textureLod(type, at, 5.).rgb) * vec3(.03, .02, .016) + light(textureLod(type, at, 6.5).rgb) * vec3(.05, .026, .018);
      vec3 c = pow(seen, vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .16) * vec3(.965, .955, .94) + vec3(.034, .031, .034);
      // Ink runs into the corners where two strokes meet: blur the shape, then take its edge again.
      vec4 wet = texture(type, at) * 2.; for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996; wet += texture(type, at + 2.7 * sqrt((float(i) + .5) / 12.) * vec2(cos(a), sin(a)) / vec2(1080, 1920)); } wet /= 14.;
      float shape = smoothstep(.36, .6, wet.a); c = mix(c, wet.rgb / max(wet.a, .001) * (.985 - .03 * hash(px * .5)), shape);
      float bright = dot(c, vec3(.3, .55, .15)), much = .016 + .075 * sqrt(bright) * (1.1 - bright);
      colour = vec4(c + much * (.62 * clump(px, frame * 131.) + .5 * clump(px * .52, frame * 71. + 900.)), 1);
    }`);

stage.draw(async (t) => {
  await document.fonts.load("900 100px Inter", "A");
  ink.clearRect(0, 0, 1080, 1920);
  write(t);
  film({ plate: stage.image("plate"), type, frame: Math.floor(t * stage.fps + .01) });
});

function write(t) {
  // The line being said is three times as tall as the ones before it.
  const share = lines.map((_, row) => {
    const on = ease((t - words.find((word) => word.row === row).start) / .2 + .35);
    const past = words.find((word) => word.row === row + 1);
    return on * (3 - 2 * (past ? ease((t - past.start) / .2 + .35) * (t >= past.start) : 0));
  });
  const seen = lines.filter((_, row) => t >= words.find((word) => word.row === row).start).length;
  if (!seen) return;
  const room = box.height - box.gap * (seen - 1), whole = share.slice(0, seen).reduce((a, b) => a + b);
  let top = box.y;
  for (let row = 0; row < seen; row++) {
    const tall = Math.min(620, room * share[row] / whole);
    drawLine(words.filter((word) => word.row === row && t >= word.start), t, top, tall);
    top += tall + box.gap;
  }
}

function drawLine(said, t, top, tall) {
  const set = [];
  for (const word of said) {
    const there = ease((t - word.start) / .12 + .4);
    for (const letter of word.letters) {
      const s = swell(t - letter.at);
      const loud = letter.loud * s;
      ink.font = `${Math.round(150 + 750 * Math.max(0, Math.min(1, loud)))} 100px Inter`;
      set.push({ ...letter, s, there, font: ink.font, step: (ink.measureText(letter.letter).width + 2) * there });
    }
    set.push({ step: 24 * there });
  }
  set.pop();
  const wide = Math.min(box.width / set.reduce((sum, { step }) => sum + step, 0), tall / 72);
  let x = box.x;
  for (const item of set) { item.x = x; item.wide = item.step * wide; x += item.wide; }
  const letters = set.filter(({ letter }) => letter);
  stage.says(said.map(({ text }) => text).join(" "), () => { for (const item of letters) cut(item, t, top, tall, wide); });
  // What was heard, a tick every 7 px, each under the moment of the letter it belongs to.
  for (const { x, wide, at, long } of letters) for (let mark = Math.ceil(x / 7) * 7; mark < x + wide; mark += 7) {
    const when = at + (mark - x) / wide * long, loud = level(when), fresh = clamp(1 - (t - when) / .9);
    if (when > t) break;
    ink.fillStyle = `color-mix(in oklab, ${heat(loud)} ${45 + 55 * fresh}%, #1c0f0c)`;
    const high = 3 + (box.gap - 9) * loud; ink.fillRect(mark, Math.round(top + tall + box.gap / 2 - high / 2), 3, Math.round(high));
  }
}

// One letter, set once and then taken over in slices, each as tall and as high as the voice was then.
function cut({ letter, x, wide: room, there, s, font, at, course }, t, top, tall, wide) {
  const left = Math.floor(x), high = Math.ceil(tall), now = clamp(1 - Math.max(0, t - at) / .42) ** 1.5 * (t >= at);
  press.clearRect(0, 0, one.width, one.height);
  const tint = press.createLinearGradient(x - left, 0, x - left + room, 0);
  for (const u of [0, .5, 1]) tint.addColorStop(u, `color-mix(in oklab, ${heat(course(u).loud)} ${now * 100}%, ${cold(course(u).loud * s)})`);
  press.fillStyle = tint; press.font = font;
  press.setTransform(wide * there, 0, 0, high / 72.7, x - left, high); press.fillText(letter, 1, 0); press.resetTransform();
  for (let slice = 0; slice < room + 2; slice += 2) {
    const { loud, high: lift } = course(clamp((left + slice + 1 - x) / room)), size = tall * (.42 + .58 * loud * s);
    const middle = top + tall / 2 - lift * s * (tall - size) / 2;
    ink.drawImage(one, slice, 0, 2, high + 8, left + slice, middle - size / 2, 2, size * (high + 8) / high);
  }
}

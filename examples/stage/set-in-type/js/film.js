// The part of the footage that fills the page.
const view = { x: 542, y: 243, width: 1040, height: 585 };
// x and y: where the line starts, y at its feet. Then each word and when it is heard.
const SMALL = 14, PITCH = 12.5;
const said = [
  { x: 1180, y: 438, size: SMALL, words: [["because", 0], ["AI", .28], ["is", .69], ["at", .87], ["its", 1.05], ["core", 1.11]] },
  { x: 1132, y: 450.5, size: SMALL, words: [["and", 1.32], ["it", 1.59], ["can", 1.71], ["actually", 1.84], ["help", 2.01], ["you", 2.18], ["understand", 2.36]] },
  { x: 84, y: 660, size: 112, words: [["how", 2.63], ["to", 3.03], ["perform", 3.13]] },
  { x: 84, y: 776, size: 112, words: [["and", 3.41], ["execute", 3.86]] },
  { x: 84, y: 986, size: 236, words: [["edits.", 5.1]] },
];
// [from, seconds, how close, x, y], each move eased from the last place.
const shots = [
  [0, 0, 9, 1270, 432],
  [0, 1.1, 8.4, 1270, 434],
  [1.12, .5, 5.8, 1270, 445],
  [2.45, 1, 1, 960, 540],
  [3.3, 2.3, 1.04, 966, 548],
];
const sentence = said.flatMap(({ words }) => words.map(([text]) => text)).join(" ") + " ";

// The letters as windows: red is how open one is, green how much of its light is its own.
const ink = Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 }).getContext("2d");
const small = (width, height) => new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true });
const light = small(384, 216), people = small(384, 216);
const random = (n) => ((Math.sin(n * 127.1) * 43758.5453) % 1 + 1) % 1;
const ease = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10);
const onFrame = (t) => Math.round(t * stage.fps) / stage.fps - .001;

// Every letter of the page, once: where it stands, and when it is spoken or filled in.
let letters;
function compose() {
  letters = [];
  const width = {};
  const step = (letter, size) => (width[letter] ??= ink.measureText(letter).width / 100) * size;
  ink.font = "600 100px Inter";
  const add = (letter, x, y, size, start) =>
    letters.push({ letter, x, y, size, wide: step(letter, size), said: start && onFrame(start) });
  for (const { x, y, size, words } of said) {
    let at = x;
    for (const [text, start] of words) {
      for (const letter of text + " ") {
        add(letter, at, y, size, start || .001);
        at += step(letter, size);
      }
    }
  }
  // The same sentence again and again behind them.
  const spoken = [...letters];
  for (let row = 0; row * PITCH < 1100; row++) {
    const y = 438 + (row - 35) * PITCH;
    const near = spoken.filter((l) => y > l.y - l.size * .8 && y - SMALL * .7 < l.y + l.size * .15);
    for (let at = 0, i = Math.floor(random(row) * 90); at < 1930; i++) {
      const letter = sentence[i % sentence.length], wide = step(letter, SMALL);
      const over = near.filter((l) => at + wide > l.x - l.size * .06 && at < l.x + l.wide);
      add(letter, at, y, SMALL);
      // It makes way when a spoken word lands on it.
      letters.at(-1).until = Math.min(...over.map((l) => l.said));
      at += wide;
    }
  }
  // The picture grows outwards from the first line.
  letters.forEach((l, i) => l.there = 1 + Math.hypot(l.x - 1270, (l.y - 440) * 1.6) / 900 + random(i) * .35);
}

function camera(t) {
  let [, , ...now] = shots[0];
  for (const [from, long, ...to] of shots.slice(1)) {
    const p = ease((t - from) / long);
    // Closeness is felt as a ratio.
    const near = now[0] * (to[0] / now[0]) ** p;
    const q = to[0] === now[0] ? p : (1 / near - 1 / now[0]) / (1 / to[0] - 1 / now[0]);
    now = [near, now[1] + (to[1] - now[1]) * q, now[2] + (to[2] - now[2]) * q];
  }
  return now;
}

const film = stage.shader(page, `
    uniform sampler2D cut, plate, subject; uniform vec4 view; uniform vec3 camera; uniform float frame;
    float hash(vec2 p) { p = fract(p * vec2(.1031, .1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float bright(vec3 c) { return dot(c, vec3(.35, .5, .15)); }
    void main() {
      vec2 px = at * vec2(1920, 1080), p = (px - vec2(960, 540)) / camera.x + camera.yz, uv = (view.xy + p / vec2(1920, 1080) * view.zw) / vec2(1920, 1080);
      // The picture under the film: every eyelash, and its middle tones pulled apart.
      vec3 c = textureLod(plate, uv, .6).rgb, wide = textureLod(plate, uv, 4.5).rgb;
      float tone = clamp((bright(c) + .7 * (bright(c) - bright(wide))) * 1.75 - .03, 0., 1.); tone = mix(tone, tone * tone * (3. - 2. * tone), .55);
      float person = smoothstep(.7, .98, textureLod(subject, uv, 3.).a) * smoothstep(380., 470., p.x);
      // The room is there, but only just, and nowhere quite gone.
      float room = .13 + .1 * bright(wide) + .05 * noise(p / 240.);
      vec3 warm = mix(vec3(.74, .68, .66), vec3(1., .975, .93), smoothstep(.05, .8, tone)); c = mix(vec3(bright(c)), c, .6);
      vec3 dim = vec3(1., .93, .86) * room, under = mix(dim, max(warm * (c / max(bright(c), .04)) * (.09 + tone), dim * .7), person);

      // Exposed through a lens: edges wander by a grain, corners fill in, bright letters swell.
      vec2 rag = (vec2(noise(p * 3.1), noise(p * 3.1 + 40.)) - .5) * (.6 + .06 * camera.x);
      vec2 open = texture(cut, (px + rag) / vec2(1920, 1080)).rg, halo = vec2(0);
      for (int i = 0; i < 4; i++) halo += textureLod(cut, at, 1.8 + 1.3 * float(i)).rg * .25;
      float table = 1.15 - .2 * length((px - vec2(900, 480)) / vec2(1500, 1000)) - .05 * noise(p / 60.);
      vec3 own = vec3(1., .965, .9) * table, seen = under * max(open.r - open.g, 0.) + own * open.g;
      seen += vec3(1., .62, .36) * (halo.g * .24 + max(halo.r - halo.g, 0.) * .34 * mix(room, tone, person)) * (1. - max(open.r * .5, open.g));

      // The film itself: cloudy, scratched where it was pulled across a table, never free of dust.
      float cloud = noise(p / 310.) * .6 + noise(p / 83. + 9.) * .4, sheen = smoothstep(900., 0., abs(px.x * .8 + px.y - 500. - 260. * noise(p / 500.)));
      vec3 black = vec3(.034, .032, .037) * (.45 + .9 * cloud) + vec3(.02, .021, .027) * sheen + .006 * (noise(p * 2.3) - .5);
      for (int i = 0; i < 3; i++) {
        float n = float(i), a = -.35 + .5 * hash(vec2(n, 4.)); vec2 o = mat2(cos(a), sin(a), -sin(a), cos(a)) * p / vec2(420., 23.) + n * 71.3, c = floor(o); o = fract(o);
        float bow = .5 + .3 * (hash(c + 5.) - .5) + .25 * (o.x - .5) * (hash(c + 7.) - .5), long_ = hash(c + 2.);
        black += vec3(.075, .075, .08) * step(.8, hash(c)) * smoothstep(1.1 / 23., .2 / 23., abs(o.y - bow)) * smoothstep(0., .1, o.x) * smoothstep(long_, long_ * .7, o.x) * (.3 + .7 * noise(p / 3.));
        vec2 d = p / (26. + 31. * n), at_ = floor(d); d = (fract(d) - .2 - .6 * vec2(hash(at_ + 3.), hash(at_ + 6.))) * (26. + 31. * n); d += .5 * (vec2(noise(p * 1.4), noise(p * 1.4 + 9.)) - .5); d.x *= .3 + hash(at_ + 4.);
        black += vec3(.2, .19, .17) * step(.86, hash(at_ + n * 9.)) * smoothstep(.4, .05, length(d) - .4 * hash(at_ + 8.) * hash(at_ + 9.));
      }
      seen += black * (1. - .8 * open.r);
      vec2 v = at - .5; seen *= 1. - .42 * dot(v, v);
      seen = seen / (1. + .08 * seen * seen);
      float g = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) g += (hash(floor(px * .85) + vec2(x, y) + frame * 17.) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22);
      colour = vec4(clamp(seen + g * (.012 + .03 * sqrt(clamp(bright(seen), 0., 1.))), 0., 1.), 1);
    }`);

stage.draw(async (t) => {
  await document.fonts.load("600 100px Inter", "a");
  if (!letters) compose();
  const { x, y, width, height } = view;
  light.drawImage(stage.image("plate"), x, y, width, height, 0, 0, 384, 216);
  people.clearRect(0, 0, 384, 216);
  people.drawImage(stage.image("subject"), x, y, width, height, 0, 0, 384, 216);
  const picture = light.getImageData(0, 0, 384, 216).data;
  const alpha = people.getImageData(0, 0, 384, 216).data;

  ink.resetTransform();
  ink.fillStyle = "#000";
  ink.fillRect(0, 0, 1920, 1080);
  const [near, cx, cy] = camera(t);
  ink.setTransform(near, 0, 0, near, 960 - cx * near, 540 - cy * near);
  const [left, right, top, bottom] = [cx - 960 / near, cx + 960 / near, cy - 540 / near, cy + 540 / near];

  const set = (l) => {
    if (l.letter === " " || t >= l.until || t < l.said || l.x > right || l.x + l.wide < left || l.y - l.size > bottom || l.y + l.size * .3 < top) return;
    const px = Math.max(3, Math.min(380, Math.round((l.x + l.wide / 2) / 5)));
    const py = Math.max(0, Math.min(215, Math.round((l.y - l.size * .33) / 5)));
    const i = (py * 384 + px) * 4;
    const [r, g, b] = picture.slice(i, i + 3);
    // Well inside the cut-out only, or the bright wall outlines him.
    const inside = Math.min(alpha[i - 9], alpha[i + 15], alpha[i + 3], alpha[Math.max(3, i + 3 - 384 * 12)]) / 255;
    const person = inside * ease((l.x - 380) / 90);
    // The room is there, but only just.
    let tone = Math.min(1, (r * .35 + g * .5 + b * .15) / 255 * 2.1) ** .8 * (.2 + .8 * person);
    let there = Math.min(1, Math.max(0, (t - l.there) / .12));
    // A small line shines while it can be read, then goes back into the face.
    const lit = l.size > SMALL ? 1 : ease((near - 1.2) / 2.5);
    if (!l.said) {
      there *= 1 - lit * .4;
    } else {
      tone += (1 - tone) * .6 * lit;
      there = 1;
    }
    if (!there) return;
    ink.fillStyle = `rgb(${there * 255} ${l.said ? lit * 255 : 0} 0)`;
    ink.font = `${100 + Math.round(tone * 16) * 50} ${l.size}px Inter`;
    // Heavier letters stay on their spot and grow into the space around them.
    ink.fillText(l.letter, l.x + l.wide / 2, l.y);
  };
  ink.textAlign = "center";
  for (const l of letters) if (!l.said) set(l);
  for (const { words } of said) {
    for (const [text, start] of words) {
      if (t < onFrame(start)) continue;
      stage.says(text, () => letters.filter((l) => l.said === onFrame(start)).forEach(set));
    }
  }
  film({ cut: ink.canvas, plate: stage.image("plate"), subject: stage.image("subject"), view: [x, y, width, height], camera: [near, cx, cy], frame: Math.floor(t * stage.fps + .01) % 97 });
});

const { width: W, height: H, fps } = stage;
const [what, is, hero] = stage.words;
const CUT = 0.8 - 0.001;

// Measured on the reference, one value per 1/24 s. First value: k = -1.
// How far below its place a word is, in 1/2160 of the picture height...
const RISE = [342, 211, 152, 115, 91, 72, 58, 47, 39, 31, 26, 21, 17, 14, 11, 9, 7, 6, 4, 4, 3, 2, 2, 1, 1, 0];
// ...and its ink, from amber to a soft white.
const INK = [[234, 155, 74], [236, 162, 84], [240, 169, 94], [241, 174, 105], [239, 180, 123], [236, 185, 137],
  [235, 190, 151], [233, 195, 164], [232, 200, 175], [231, 205, 186], [230, 209, 195], [229, 214, 204],
  [227, 217, 211], [226, 220, 218], [226, 224, 225], [225, 227, 229]];
const at = (table, k) => {
  const i = Math.min(Math.max(k + 1, 0), table.length - 1), a = Math.floor(i), b = Math.min(a + 1, table.length - 1);
  const mix = (x, y) => x + (y - x) * (i - a);
  return Array.isArray(table[a]) ? table[a].map((x, c) => mix(x, table[b][c])) : mix(table[a], table[b]);
};
// A word's age in 1/24 s, starting at -1 on the first frame that shows it.
// The shutter opens on the frame's time; -.25 centres a 1/48 s exposure on it.
const age = (word, t) => (t - (Math.floor(word.start * fps + .01)) / fps) * 24 - 1.25;
const rise = (k) => k < -1 ? 342 * 2.5 ** (-1 - k) : at(RISE, k);

const layer = () => new OffscreenCanvas(W, H).getContext("2d");
const sheets = { hero: [layer(), layer()], what: [layer(), layer()], is: [layer(), layer()] };

// One word, letter by letter: `gap` is the space between ink edges.
function set(c, text, font, x, y, gap, stretch = 1) {
  c.font = font; c.textBaseline = "alphabetic"; c.fillStyle = "#fff";
  for (const ch of text) {
    const m = c.measureText(ch);
    c.save(); c.translate(x, y); c.scale(stretch, 1);
    c.fillText(ch, m.actualBoundingBoxLeft, 0); c.restore();
    x += (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) * stretch + (gap[ch] ?? gap._);
  }
  return x;
}
const HERO = { font: "726px Anton", x: 236, y: 836, gap: { _: 4 }, stretch: 1.12 };
const SMALL = "600 96px 'Inter Display'";
function word(c, text, x, y) {
  c.font = SMALL; c.letterSpacing = "-0.045em"; c.fillStyle = "#fff"; c.fillText(text, x, y);
}

function draw(kind, paint) {
  const [core, glow] = sheets[kind];
  core.clearRect(0, 0, W, H); glow.clearRect(0, 0, W, H);
  core.filter = "blur(1.1px)"; glow.filter = "blur(6px)";
  if (paint) stage.says(kind === "hero" ? "THIS?" : kind, () => { paint(core); paint(glow); });
}

const g = document.getElementById("gl"); g.width = W; g.height = H;
const print = stage.shader(g, `
    uniform sampler2D plate, subject, heroCore, heroGlow, whatCore, whatGlow, isCore, isGlow;
    uniform vec3 heroInk, whatInk, isInk;
    uniform float time, frame;
    const vec2 SIZE = vec2(${W}, ${H});
    float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p)) + 65536) * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return float(q.x ^ (q.x >> 16u)) / 4294967295.; }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float clump(vec2 p, float seed) { float v = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) v += (hash(p + vec2(x, y) + seed) - .5) / float(1 + 2 * (x * x + y * y)); return v; }
    vec3 lin(vec3 v) { return mix(v / 12.92, pow((v + .055) / 1.055, vec3(2.4)), step(.04045, v)); }
    vec3 enc(vec3 v) { v = clamp(v, 0., 1.); return mix(v * 12.92, 1.055 * pow(v, vec3(1. / 2.4)) - .055, step(.0031308, v)); }
    // Lens halation: red spreads furthest past an edge.
    vec3 cover(sampler2D core, sampler2D glow, vec2 p) {
      return mix(vec3(texture(core, p).a), vec3(texture(glow, p).a), vec3(.26, .20, .15)); }

    // The blinds: long soft folds, and threads that catch more or less light.
    float folds(vec2 p) { return .6 * noise(vec2(p.x * .017 + p.y * .0012, p.y * .0016)) + .4 * noise(vec2(p.x * .051, p.y * .003 + 9.)); }
    float weave(vec2 p) {
      p += 3. * noise(p * .02);
      float down = noise(vec2(p.x * .3, p.y * .05)), across = noise(vec2(p.x * .05, p.y * .34 + 70.));
      return .34 * down + .3 * across + .36 * (.5 + .5 * sin(p.x * 1.9) * sin(p.y * 1.9)) * (.5 + noise(p * .2));
    }
    // Dust: a few motes to a cell, each on its own slow path, seen when it turns to the light.
    float dust(vec2 p, float cell, float r) {
      float v = 0.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 id = floor(p / cell) + vec2(x, y); float own = hash(id + 7.);
        vec2 way = vec2(hash(id), hash(id + 31.)) + .22 * vec2(sin(time * (.6 + own) + own * 40.), cos(time * (.5 + own) + own * 17.) - time * .4);
        float turn = pow(.5 + .5 * sin(time * (2. + 5. * own) + own * 90.), 3.), size = r * (.5 + own);
        vec2 o = p - (id + way) * cell;
        v += step(.45, own) * turn * exp(-dot(o, o) / (size * size));
      }
      return v;
    }

    void main() {
      vec2 px = at * SIZE, mid = (px - vec2(820, 500)) / 960.;
      float off = dot(mid, mid), fold = folds(px), cloth = weave(px);
      vec3 room = lin(texture(plate, at).rgb);
      float bar = 1. - smoothstep(.02, .11, dot(lin(textureLod(plate, at, 3.).rgb), vec3(.3, .6, .1)));

      // Where the beam lands: pulled about by the folds, and set aside on the bars, which stand nearer.
      vec2 lands = at + (vec2(3.2 * (fold - .5), 0) - bar * vec2(7, 4)) / SIZE, split = mid * .9 / SIZE;
      vec3 beam = vec3(cover(heroCore, heroGlow, lands + split).r, cover(heroCore, heroGlow, lands).g, cover(heroCore, heroGlow, lands - split).b);
      beam = mix(beam, vec3(textureLod(heroGlow, lands, 1.5).a), min(.9, .75 * off));
      float hers = textureLod(subject, at + vec2(-30, -12) / SIZE, 4.).a;
      beam *= 1. - .62 * hers;
      float lamp = 1.24 - .42 * off + .16 * (noise(px * .005) - .5);
      float skin = mix(.86 + .24 * (cloth - .45) + .42 * (fold - .5), .96 - .05 * cloth, bar);
      vec3 c = mix(room, abs(lin(heroInk) - room) * lamp * skin, beam);

      // What the lit cloth gives back to the room.
      float near = .5 * textureLod(heroGlow, at, 4.5).a + .5 * textureLod(heroGlow, at, 6.).a;
      c += lin(heroInk) * vec3(1.05, .95, .85) * near * (1. - beam) * (.035 + .3 * room) * (.6 + .8 * cloth);
      c += lin(heroInk) * near * (dust(px, 130., 4.6) * .4 + dust(px + 400., 58., 1.9) * .5);
      vec4 her = texture(subject, at);
      float rim = (1. - textureLod(subject, at, 3.2).a) * near;
      c = mix(c, room + lin(heroInk) * rim * .3, her.a);

      c = mix(c, lin(whatInk) * (.86 + .14 * cloth), cover(whatCore, whatGlow, at));
      c = mix(c, lin(isInk) * (.86 + .14 * cloth), cover(isCore, isGlow, at));
      c += .05 * (lin(whatInk) * textureLod(whatGlow, at, 4.).a + lin(isInk) * textureLod(isGlow, at, 4.).a);

      c = enc(c) * .97 + .01;
      float bright = dot(c, vec3(.3, .6, .1)), seed = frame * 131.;
      c += (.006 + .055 * sqrt(bright) * (1.15 - bright)) * (.6 * clump(px, seed) + .5 * clump(px * .55, seed + 900.));
      colour = vec4(c, 1);
    }`);
const ink = (k) => at(INK, k).map((v) => v / 255);

stage.draw((t) => {
  const shot = t < CUT ? 0 : 1, px = H / 2160;
  const kWhat = age(what, t), kIs = age(is, t), kHero = age(hero, t), on = (k) => k >= -1.3;
  draw("what", on(kWhat) && ((c) => word(c, "what", 232, [170, 170][shot] + rise(kWhat) * px)));
  draw("is", on(kIs) && ((c) => word(c, "is", [1120, 1672][shot], [990, 170][shot] + rise(kIs) * px)));
  draw("hero", on(kHero) && ((c) => set(c, "THIS?", HERO.font, HERO.x, HERO.y + rise(kHero) * px, HERO.gap, HERO.stretch)));
  const [[heroCore, heroGlow], [whatCore, whatGlow], [isCore, isGlow]] = [sheets.hero, sheets.what, sheets.is].map((s) => s.map((c) => c.canvas));
  print({ plate: stage.image("plate"), subject: stage.image("subject"), heroCore, heroGlow, whatCore, whatGlow, isCore, isGlow,
    heroInk: ink(kHero), whatInk: ink(kWhat), isInk: ink(kIs), time: t, frame: stage.frame });
});

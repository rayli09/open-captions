const CREAM = "#f1e4cc", RED = "#ff5a3c", BLUE = "#4f9bea";
// Each piece of clothing: the middle and the size of its print in the first frame.
const jacket = { x: 452, y: 890, width: 490, height: 280, name: "jacket" };
const shirt = { x: 1200, y: 838, width: 470, height: 262, name: "shirt" };
// [from, lines, colour]. Times are read off the sound. A print with the first
// lines of the one before only grows; anything else runs into its place.
jacket.prints = [
  [.21, ["SO WE"], CREAM],
  [.51, ["SO WE", "ACTUALLY"], CREAM],
  [.73, ["BOTH"], RED],
  [.93, ["USED TO"], CREAM],
  [1.37, ["USED TO", "WORK AT"], CREAM],
  [1.93, ["AND WE"], CREAM],
  [2.43, ["AND WE", "ALWAYS"], CREAM],
  [2.67, ["AND WE", "ALWAYS", "THOUGHT THE"], CREAM],
  [2.98, ["CYBER"], BLUE],
  [3.45, ["WAS A"], CREAM],
  [3.73, ["WAS A", "PRETTY"], CREAM],
  [3.93, ["COOL"], RED],
];
shirt.prints = [
  [.73, ["BOTH"], RED],
  [1.0, [], CREAM],
  [1.68, ["TESLA"], CREAM],
  [2.3, [], CREAM],
  [3.12, ["TRUCK"], BLUE],
  [3.93, [], CREAM],
  [4.13, ["CAR."], RED],
];

const canvas = () => Object.assign(new OffscreenCanvas(700, 460).getContext("2d"), { textAlign: "center" });
for (const cloth of [jacket, shirt]) cloth.ink = canvas();

// The lines fill the box: each as wide as it, then all squeezed to its height.
function draw(ink, { width, height }, [, lines, colour]) {
  ink.fillStyle = colour;
  const set = lines.map((line) => {
    ink.font = "800 100px Futura";
    ink.fontStretch = "condensed";
    const box = ink.measureText(line);
    const wide = Math.min(width / box.width, 2.9);
    return { line, wide, tall: Math.min(wide * 1.12, height / 78 / Math.max(1, lines.length * .92)) };
  });
  const full = set.reduce((sum, { tall }) => sum + tall * 78, 0) + 16 * (set.length - 1);
  let y = 230 - full / 2;
  for (const { line, wide, tall } of set) {
    y += tall * 78;
    ink.setTransform(wide, 0, 0, tall, 350, y);
    ink.fillText(line, 0, 0);
    ink.resetTransform();
    y += 16;
  }
}

const frames = (n) => n / stage.fps;
function print(cloth, t) {
  const { ink, prints } = cloth;
  const now = prints.findLastIndex(([from]) => t >= Math.round(from * stage.fps) / stage.fps - .001);
  ink.clearRect(0, 0, 700, 460);
  cloth.soft = 0;
  if (now < 0) return;
  const from = Math.round(prints[now][0] * stage.fps) / stage.fps;
  const before = prints[now - 1] ?? [0, [], CREAM];
  const grows = before[1].length && before[1].every((line, i) => line === prints[now][1][i]);
  // One frame in, the new print is already half there.
  const p = grows ? 1 : Math.min(1, .42 + (t - from) / frames(5) * .58);
  // Both blurred and added, then cut hard in the shader: wet ink, drawn together.
  const wet = Math.sin(Math.PI * p) * 15;
  cloth.soft = wet;
  ink.filter = wet > .2 ? `blur(${wet}px)` : "none";
  const alone = !before[1].length || !prints[now][1].length;
  for (const [which, much] of [[before, 1 - p], [prints[now], p]]) {
    if (much < .01 || !which[1].length) continue;
    ink.globalAlpha = alone ? Math.min(1, much * 1.6) : much;
    stage.says(which[1].join(" "), () => draw(ink, cloth, which));
  }
  ink.globalAlpha = 1;
  ink.filter = "none";
}

const paint = stage.shader(picture, `
    uniform sampler2D plate, inkA, inkB;
    uniform mat3 toA, toB;
    uniform float wetA, wetB, frame;

    float light(vec3 c) { return dot(c, vec3(.3, .55, .15)); }
    uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
    float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
    float noise(vec2 p) {
      vec2 i = floor(p), f = p - i; f *= f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
    }
    vec2 noise2(vec2 p) { return vec2(noise(p), noise(p + 57.)) - .5; }

    // How far to the edge between two scales of dried ink.
    float scales(vec2 p) {
      vec2 i = floor(p), f = p - i, o, best; float far = 9., edge = 9.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), r = g + .1 + .8 * (noise2((i + g) * 9.7) + .5) - f; float l = dot(r, r); if (l < far) { far = l; best = r; o = g; } }
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = o + vec2(x, y), r = g + .1 + .8 * (noise2((i + g) * 9.7) + .5) - f; if (dot(best - r, best - r) > 1e-4) edge = min(edge, dot(.5 * (best + r), normalize(r - best))); }
      return edge;
    }

    // How high the cloth stands: curls of fleece on the one, a brushed twill on the other.
    float pile(vec2 p, float fleece) {
      vec2 curl = p + 7. * noise2(p / 8.);
      return fleece > .5 ? .4 * noise(curl / 5.) + .3 * noise(curl / vec2(1.6, 3.4) + 9.) + .3 * noise(p / 1.4)
        : .5 * noise(vec2(p.x + p.y, p.y - p.x) / vec2(9., 3.2)) + .3 * noise(p / 2.) + .2 * noise(p / vec2(1.6, 4.));
    }

    // The ink at a point of the cloth, lit, and how much of it is there. "fold" is where
    // the cloth sticks out and gets rubbed.
    vec4 ink(sampler2D print, mat3 to, float wet, float fleece, vec2 pixel, vec2 slope, float fold) {
      vec2 on = (to * vec3(pixel, 1)).xy + slope * 40.;
      if (on.x < 0. || on.y < 0. || on.x > 700. || on.y > 460.) return vec4(0);
      vec2 frayed = on + (1. + 2.4 * fleece) * noise2(on / 1.9) + noise2(on / 7.);
      vec4 c = texture(print, frayed / vec2(700, 460));
      if (textureLod(print, on / vec2(700, 460), 1.).a < .05) return vec4(0);
      float edge = mix(.34, .06, smoothstep(0., 8., wet)), there = smoothstep(.5 - edge, .5 + edge, c.a);
      float old = mix(1., .35, smoothstep(0., 10., wet)); // still running, it has no cracks yet
      float cloth = pile(on, fleece);
      // Hollows of the pile stay bare, more so where the ink is thin: near its edges and on folds.
      float thin = .06 + .24 * smoothstep(.5, .85, noise(on / 34.)) + .16 * fold + .25 * (1. - smoothstep(.5, 1., textureLod(print, on / vec2(700, 460), 2.5).a));
      there *= mix(1., smoothstep(thin - .14, thin + .12, cloth), old);
      // It cracks across, because cloth stretches sideways; some places are far worse than others.
      float worse = smoothstep(.45, .95, noise(on / 60. + 3.) + .5 * fold), crack = scales((on + 9. * noise2(on / 16.)) / vec2(17., 11.));
      there *= 1. - old * mix(.16, .85, worse) * smoothstep(mix(.05, .1, worse), .0, crack);
      // And flakes away.
      there *= 1. - .9 * old * smoothstep(.7, .78, noise((on + 6. * noise2(on / 3.)) / 5.5 + 40.) * .5 + noise(on / 21. + 9.) * .42 + .2 * fold);
      vec2 bump = vec2(pile(on + vec2(1.2, 0), fleece), pile(on + vec2(0, 1.2), fleece)) - cloth;
      float lit = 1. - dot(bump, vec2(-.75, -.65)) * mix(.6, .62, fleece);
      lit *= mix(.84, 1.03, smoothstep(.15, .5, cloth)) * mix(1.08, 1., smoothstep(.05, .2, crack)); // the lips of a crack curl up
      return vec4(c.rgb / max(c.a, .001) * lit, there);
    }

    void main() {
      // Both chests large: a little closer than it was filmed, and lower.
      vec2 uv = vec2(.066, .2) + at * .8;
      vec3 c = texture(plate, uv).rgb;
      vec2 px = 1. / vec2(1920, 1080);
      float here = light(textureLod(plate, uv, 1.5).rgb), around = light(textureLod(plate, uv, 5.).rgb), wide = light(textureLod(plate, uv, 7.).rgb);
      // The slope of the brightness stands for the slope of the cloth.
      vec2 slope = vec2(
        light(textureLod(plate, uv + px * vec2(8, 0), 3.5).rgb) - light(textureLod(plate, uv - px * vec2(8, 0), 3.5).rgb),
        light(textureLod(plate, uv + px * vec2(0, 8), 3.5).rgb) - light(textureLod(plate, uv - px * vec2(0, 8), 3.5).rgb));
      float fold = smoothstep(1.12, 1.9, (light(textureLod(plate, uv, 3.).rgb) + .04) / (wide + .04));
      vec2 pixel = uv * vec2(1920, 1080);
      vec4 a = ink(inkA, toA, wetA, 1., pixel, slope, fold);
      vec4 b = ink(inkB, toB, wetB, 0., pixel, slope, fold);
      vec4 print = a.a > b.a ? a : b;

      // Hands are in front: skin is much redder than any of the cloth. The wall is brighter.
      vec3 s = textureLod(plate, uv, 1.5).rgb;
      print.a *= 1. - smoothstep(.12, .2, s.r - s.b) * smoothstep(.2, .3, s.r);
      print.a *= 1. - smoothstep(.46, .56, light(s));

      // The lamp, the folds and the seams, as they fall on the cloth, on the ink as well.
      float shade = clamp(pow((here + .04) / (around + .04), .85) * pow((around + .05) / (wide + .05), .5), .3, 1.25);
      float lamp = mix(.86, 1.02, smoothstep(.05, .75, uv.x)) * mix(1.04, .8, smoothstep(.65, 1., uv.y));
      vec3 lit = print.rgb * vec3(1, .95, .86) * lamp * shade;
      c = mix(c, lit + c * .12, print.a * .94);

      // One grain over cloth and ink: soft clumps, strongest in the middle tones.
      float grain = 0.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) grain += (hash(at * vec2(1920, 1080) / 1.3 + vec2(x, y) + frame * vec2(131, 71)) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .25);
      c += grain * (.016 + .042 * sqrt(light(c)) * (1.1 - light(c)));
      colour = vec4(c, 1);
    }`);

// From the footage now to the cloth's own print, 700 by 460 around its middle.
function cloth({ x, y, name }) {
  const m = new DOMMatrix(stage.ride(0, name)).inverse();
  return [m.a, m.b, 0, m.c, m.d, 0, m.e - x + 350, m.f - y + 230, 1];
}

stage.draw((t) => {
  print(jacket, t);
  print(shirt, t);
  paint({
    plate: stage.image("plate"), frame: stage.frame % 97,
    inkA: jacket.ink.canvas, toA: cloth(jacket), wetA: jacket.soft,
    inkB: shirt.ink.canvas, toB: cloth(shirt), wetB: shirt.soft,
  });
});

// A hair early, so motion blur never shows a word half there.
for (const word of document.querySelectorAll("[data-at]")) {
  word.style.setProperty("--at", `${word.dataset.at - .002}s`);
  if (word.dataset.gone) word.style.setProperty("--gone", `${word.dataset.gone - .002}s`);
}

// The camera and the lamps. All of it in linear light, where turning a lamp down is a product.
const film = stage.shader(picture, `
    uniform sampler2D plate; uniform float open, kyle, adish;
    vec3 light(vec3 c) { return pow(c, vec3(2.2)); }
    vec3 shot(vec2 p, float lod) { return light(textureLod(plate, p / vec2(1920, 1080), lod).rgb); }
    void main() {
      vec2 px = at * vec2(1920, 1080); float foot = mix(1080., 790., open);
      vec2 p = (px + vec2(0, 236. * open)) / mix(1., 1.082, open);
      vec3 seen = shot(p, 0.); float grey = dot(seen, vec3(.25, .65, .1));
      // Each has his own lamp. Turned down, the shadows close first and what is left is cooler.
      float side = smoothstep(860., 1130., px.x + .22 * (px.y - 400.)), rest = mix(kyle, adish, side);
      float far = mix(length((px - vec2(600, 300)) / vec2(900, 760)), length((px - vec2(1330, 300)) / vec2(900, 760)), side);
      vec3 low = seen * vec3(.33, .35, .39) * mix(.72, 1., smoothstep(.0, .3, grey)) * mix(1., .72, smoothstep(.3, 1.2, far));
      seen = mix(seen, low, rest);
      // Bright paper bleeds a little warmth into what is next to it.
      vec3 bleed = vec3(0); for (int i = 3; i < 7; i++) bleed += pow(shot(p, float(i)), vec3(1.7)) * .25;
      seen += bleed * vec3(.09, .042, .022) * (1. - .6 * rest);
      vec2 out_ = (px - vec2(960, 380)) / vec2(1240, 700); seen *= 1. - .42 * pow(min(1., dot(out_, out_)), 1.5);
      // Tone: less colour, a soft shoulder, and black that is not quite black.
      seen = mix(vec3(dot(seen, vec3(.25, .65, .1))), seen, .78); seen = seen * 1.12 / (1. + .2 * seen);
      vec3 c = pow(max(seen, 0.), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .28); c = c * vec3(.965, .95, .92) + vec3(.026, .024, .026);
      // The band: the picture ends softly and lights its upper edge.
      vec3 band = vec3(.0627, .0588, .0627), spill = shot(vec2(p.x, (foot - 40. + 236. * open) / 1.082), 6.);
      band += pow(spill, vec3(.6)) * vec3(.075, .062, .05) * exp(-max(0., px.y - foot) / 34.) * open * (1. - .5 * rest);
      colour = vec4(mix(c, band, smoothstep(-7., 5., px.y - foot) * step(.001, open)), 1);
    }`);
// Grain as dark and light specks, laid over everything.
const dust = stage.shader(grain, `
    uniform float frame;
    uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
    float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
    float clump(vec2 p, float seed) { float v = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) v += (hash(p + vec2(x, y) + seed) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22); return v; }
    void main() {
      vec2 px = at * vec2(1920, 1080); float g = .62 * clump(px, frame * 131.) + .5 * clump(px * .52, frame * 71. + 900.);
      float much = abs(g) * (g > 0. ? .055 : .072); colour = vec4(vec3(step(0., g)) * much, much);
    }`);

stage.draw((t) => {
  const now = getComputedStyle(picture), read = (name) => Number(now.getPropertyValue(name));
  film({ plate: stage.image("plate"), open: read("--open"), kyle: read("--kyle-rests"), adish: read("--adish-rests") });
  dust({ frame: Math.floor(t * stage.fps + .01) });
});

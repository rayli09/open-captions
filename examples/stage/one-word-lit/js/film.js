const paint = stage.shader(picture, `
    uniform sampler2D plate, subject; uniform vec2 aim; uniform float near, far;
    const vec2 SIZE = vec2(1920, 1080);
    float light(vec3 c) { return dot(c, vec3(.3, .55, .15)); }
    float hash(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return float(q.x ^ (q.x >> 16u)) / 4294967295.; }
    // The cut-out holds both men. He ends here, in pixels of the footage.
    float his(vec2 p) { return smoothstep(3., -3., p.x - (p.y < 600. ? 960. : p.y < 790. ? mix(960., 906., (p.y - 600.) / 190.) : 912.)); }
    // The cut-out loses fast hands. In front of his jacket the plain footage needs no edge.
    float jacket(vec2 p) {
      vec2 sides = p.y < 830. ? mix(vec2(310, 790), vec2(255, 850), (p.y - 765.) / 65.) : mix(vec2(255, 850), vec2(215, 860), (p.y - 830.) / 250.);
      return smoothstep(0., 5., min(p.y - 765., min(p.x - sides.x, sides.y - p.x)));
    }
    // brightness, contrast and saturation, as CSS has them
    vec3 tone(vec3 c, float bright, float contrast, float colourful) { c = (c * bright - .5) * contrast + .5; return mix(vec3(light(c)), c, colourful); }
    void main() {
      vec2 px = at * SIZE - SIZE / 2., p = aim + px / near, q = aim + px / far;
      // Towards the corners the lens cuts its own discs into almonds.
      vec2 out_ = px / 1100.; float cut = .34 * dot(out_, out_), turn = 6.28 * hash(uvec2(gl_FragCoord.xy));
      vec3 room = vec3(0); float all = 0.;
      for (int i = 0; i < 90; i++) {
        float a = float(i) * 2.39996 + turn * .12, r = sqrt((float(i) + .5) / 90.); vec2 o = r * vec2(cos(a), sin(a));
        o -= normalize(out_ + 1e-4) * dot(o, normalize(out_ + 1e-4)) * cut;
        vec2 there = q + o * 16.; vec3 c = pow(textureLod(plate, there / SIZE, 1.2).rgb, vec3(2.2));
        float w = (1. + 14. * pow(light(c), 2.5)) * mix(.8, 1.15, smoothstep(.6, 1., r)) * (1.002 - his(there) * smoothstep(.02, .5, textureLod(subject, there / SIZE, 2.).a));
        room += c * w; all += w;
      }
      room = pow(room / all, vec3(1. / 2.2));

      vec3 him = texture(plate, p / SIZE).rgb; float whole = textureLod(subject, p / SIZE, 1.).a, wide = textureLod(subject, p / SIZE, 3.).a;
      // On the rim it is hair, not wall, if it is darker than what is behind.
      float strand = smoothstep(.02, .16, light(room) - light(him)) * smoothstep(.04, .4, wide);
      float there = mix(strand, 1., smoothstep(.62, .98, wide)) * smoothstep(.0, .3, whole + .5 * wide * strand) * his(p);
      there = max(there, jacket(p));
      // Light from the room creeps round his outline.
      float rim = (1. - smoothstep(.55, 1., textureLod(subject, p / SIZE, 4.).a)) * (1. - jacket(p));
      him = mix(tone(him, .95, 1., .8), tone(room, .92, 1., .8), .16 * rim);
      room = tone(room, .8, .9, .75) * mix(1.1, .7, smoothstep(.12, .8, at.x));   // the lamp does not reach the far side
      colour = vec4(mix(room, him, there), 1);
    }`);

// Film grain over all of it, type too: one tile, thrown to a new place each frame.
// Two sizes of it, because silver clumps.
const tile = new OffscreenCanvas(512, 512), dust = tile.getContext("2d"), dots = dust.createImageData(512, 512);
const bell = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const coarse = Array.from({ length: 256 * 256 }, bell);
for (let i = 0; i < 512 * 512; i++) {
  const v = .7 * bell() + .75 * coarse[(i >> 10) * 256 + (i % 512 >> 1)];
  dots.data.fill(v > 0 ? 255 : 0, i * 4, i * 4 + 3);
  dots.data[i * 4 + 3] = Math.abs(v) * 7;
}
dust.putImageData(dots, 0, 0);
const paper = grain.getContext("2d"), pattern = paper.createPattern(tile, "repeat");

// The point of the footage that sits in the middle, and how close we are.
const aim = { x: 668, y: 524 };
const zoom = (t) => 1.523 + .0245 * t;
const words = document.querySelector("#words");
// Not there at all before its time: words arrive solid.
const spans = [...words.querySelectorAll("span")].map((el) => [el, parseFloat(el.style.getPropertyValue("--at"))]);

stage.draw((t) => {
  for (const [el, at] of spans) el.style.visibility = t >= at - .001 ? "visible" : "hidden";
  // The room starts a little larger than he is, and he catches up.
  paint({ plate: stage.image("plate"), subject: stage.image("subject"), aim: [aim.x, aim.y], near: zoom(t), far: zoom(t) * (1.0095 - .0028 * t) });
  // Its own frame of the footage decides the grain, so the shutter does not smear it.
  const at = Math.abs(Math.sin(stage.frame * 12.9898) * 43758.5453) % 1;
  paper.resetTransform();
  paper.clearRect(0, 0, 1920, 1080);
  paper.translate(-Math.floor(at * 512), -Math.floor((at * 7919) % 512));
  paper.fillStyle = pattern;
  paper.fillRect(0, 0, 2432, 1592);
});

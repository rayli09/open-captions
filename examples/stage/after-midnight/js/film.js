const W = 1920, H = 804, BEAT = 4;   // every picture of the smeared kind is held for this many frames
// `from` and `to` are the cuts. `src` and `end` are the part of the footage it may use, `pace` how fast that runs. `see`: middle of the
// crop, how much closer, how far tilted. `whip`: how fast the camera is still moving at the cut. `open`: a shorter exposure, for a face that turns. `night` puts a
// street behind the window. `left`, `right`, `room`: the light, in linear red, green and blue.
const SHOTS = [
  { to: 1.6, src: 0, pace: 1, see: [.52, .5, 1.04, -1.5], whip: [0, 0], left: [1.5, .52, .08], right: [.04, .74, .42], room: [.24, .4, .27], pass: [.5, .06, .3] },
  { to: 2.9, card: "第三天", paper: "#0d6a5b", ink: "#f0508e", size: 690, start: 560, speed: 420 },
  { to: 4, src: 3.1, end: 4, pace: .8, open: .6, see: [.56, .53, 1.22, 5], whip: [.35, .02], night: 1, left: [1.5, .16, .62], right: [.06, .85, .5], room: [.2, .3, .24], pass: [1.3, .7, .2] },
  { to: 5.45, card: "要命", paper: "#e2ad17", ink: "#c5232c", size: 900, start: 150, speed: 190 },
  { to: 6.95, src: 5.6, end: 6.9, pace: .8, see: [.6, .5, 1.12, -5], whip: [-.3, 0], left: [.1, .62, .5], right: [1.1, .16, .1], room: [.14, .3, .22], pass: [.2, 1, .7] },
  { to: 9.15, src: 6.97, end: 8.2, pace: .48, see: [.52, .46, 1.12, 3], whip: [.2, .03], left: [1.5, .5, .1], right: [.1, .72, .42], room: [.2, .34, .18], pass: [1.1, .16, .4] },
  { to: 10.17, src: 9.21, end: 9.93, pace: .5, see: [.5, .5, 1.1, -7], whip: [-.25, 0], left: [1.4, .3, .2], right: [.9, .6, .1], room: [.2, .3, .2], pass: [.1, 1, .6] },
  { to: 12.77, src: 10.5, end: 11.4, pace: .28, open: .4, see: [.54, .5, 1.12, -4], whip: [.3, 0], night: 1, left: [.08, .7, .6], right: [1.6, .2, .5], room: [.22, .32, .26], pass: [1.4, .8, .2] },
  { to: 15.37, src: 12.83, pace: 1, see: [.5, .52, 1.16, 0], whip: [0, 0], night: 1, dawn: 1, left: [1.25, .62, .3], right: [.3, .42, .62], room: [.36, .34, .33], pass: [.5, .26, .12] },
  { to: 99, card: "發了", paper: "#c3232c", ink: "#a9d3df", size: 900, start: 210, speed: 90 },
].map((shot, i, all) => ({ ...shot, from: i ? all[i - 1].to : 0 }));

const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const over = canvas(W, H), o = over.getContext("2d"), blank = canvas(1, 1);

const paint = stage.shader(document.querySelector("#film"), `
    uniform sampler2D p0, p1, p2, p3, p4, p5, m0, m1, m2, m3, m4, m5, over;
    uniform vec4 see; uniform vec3 left, right, room, pass; uniform vec2 whip;
    uniform float still, time, live, night, dawn, flat_, flash, seed;
    float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p))) * uvec2(1597334673u, 3812015801u); uint n = (q.x ^ q.y) * 1597334673u; return float(n ^ (n >> 16u)) / 4294967295.; }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    vec3 lin(vec3 c) { return pow(max(c, 0.), vec3(2.2)); }
    vec4 shot(int i, vec2 u) { return i == 0 ? texture(p0, u) : i == 1 ? texture(p1, u) : i == 2 ? texture(p2, u) : i == 3 ? texture(p3, u) : i == 4 ? texture(p4, u) : texture(p5, u); }
    float body(int i, vec2 u) { return i == 0 ? texture(m0, u).a : i == 1 ? texture(m1, u).a : i == 2 ? texture(m2, u).a : i == 3 ? texture(m3, u).a : i == 4 ? texture(m4, u).a : texture(m5, u).a; }
    // The street behind the glass: signs that stand and lights that pass, drawn out by the long exposure.
    vec3 street(vec2 u, float t) {
      vec3 c = vec3(.004, .012, .012);
      for (int i = 0; i < 6; i++) {
        float k = float(i), x = fract(k * .382 + .11), y = .12 + .5 * fract(k * .618 + .3), w = .018 + .05 * hash(vec2(k, 3)), h = .05 + .16 * hash(vec2(k, 9));
        vec2 d = max(abs(u - vec2(x, y)) - vec2(w, h), 0.); float on = i == 2 ? step(.35, hash(vec2(floor(t * 7.5), 5))) : 1.;
        vec3 ink = i % 3 == 0 ? vec3(1.5, .1, .42) : i % 3 == 1 ? vec3(.06, .9, .5) : vec3(1.4, .52, .06);
        c += ink * on * (.5 * exp(-dot(d, d) * 900.) + .22 * exp(-length(d) * 11.));
      }
      for (int i = 0; i < 11; i++) {
        float k = float(i), side = i % 2 == 0 ? 1. : -1., v = side * (.55 + .9 * hash(vec2(k, 21))), y = .3 + .55 * hash(vec2(k, 31)), long_ = .10 + .3 * hash(vec2(k, 41));
        float x = fract(hash(vec2(k, 51)) + v * t * .5) * 1.9 - .45, d = (u.x - x) * side, thick = .006 + .02 * hash(vec2(k, 61));
        float run = smoothstep(-long_, 0., d) * smoothstep(.02, -.01, d), dy = (u.y - y - .012 * sin(u.x * 9. + k)) / thick;
        vec3 ink = i % 4 == 0 ? vec3(1.8, .16, .1) : i % 4 == 1 ? vec3(1.7, 1.2, .6) : i % 4 == 2 ? vec3(.2, 1.1, .8) : vec3(1.6, .6, .1);
        c += ink * run * (1.3 * exp(-dy * dy) + .16 * exp(-abs(dy) * .35));
      }
      return c;
    }
    void main() {
      vec2 px = at * vec2(1920, 804), weave = vec2(noise(vec2(still * 3.1, 1)) - .5, noise(vec2(still * 3.1, 7)) - .5) * vec2(3, 4); px += weave;
      vec3 v; vec2 q = px / vec2(1920, 804) - .5;
      if (flat_ > .5) v = lin(texture(over, px / vec2(1920, 804)).rgb) * (.97 + .06 * noise(px * .004 + still));
      else {
        float s = sin(see.w), c = cos(see.w); vec2 r = mat2(c, s, -s, c) * (q * vec2(1, 804. / 1920.)) / see.z, u = see.xy + r * vec2(1, 16. / 9.);
        // The light of the place: one colour from each side, and one that passes. Behind the window, the street.
        float go = fract(time * .37 + seed) * 2.2 - .6; vec2 b = u + whip * .4;
        vec3 light = room + left * smoothstep(.75, .0, u.x) + right * smoothstep(.3, 1.05, u.x) + pass * exp(-pow((u.x - go + (u.y - .5) * .3) * 4.5, 2.)) * .8;
        vec3 sky = mix(vec3(1.15, .5, .2), vec3(.34, .36, .5), smoothstep(.75, .0, u.y)) * .8 + vec3(1.3, .8, .4) * exp(-dot((u - vec2(.16, .36)) * vec2(1.8, 1.), (u - vec2(.16, .36)) * vec2(1.8, 1.)) * 9.);
        vec3 far = night > .5 ? mix(street(b, time), sky, dawn) : vec3(0);
        // One long exposure: a sharp flash of the first moment, then five more, each spread over the way of the camera.
        vec3 sum = vec3(0); float all = 0., rnd = hash(px + still * 7.);
        for (int i = 0; i < 6; i++) for (int j = 0; j < 4; j++) {
          float f = (float(i) + (float(j) + rnd) / 4.) / 6., w = i == 0 ? 3.5 : 1.; vec2 a = u + whip * (f - .1);
          vec3 l = lin(shot(i, a).rgb); float grey = dot(l, vec3(.25, .65, .1)); w *= .6 + 1.4 * grey;
          l = mix(vec3(grey), l, 1.15) * light;
          if (night > .5) { float who = body(i, a), pane = smoothstep(.02, .085, grey); l = mix(far * mix(.04, 1., pane), l, smoothstep(.25, .85, who)); }
          sum += l * w; all += w;
        }
        v = sum / all + far * .01;                                      // some of the street lies on everything, as haze in the lens
        vec3 near = max(lin(textureLod(p0, u, 5.5).rgb) - .22, 0.) * light; v += near * vec3(.9, .30, .12) * .55;   // bright parts bleed red into the film
        v *= 1.4 * (1. - 1.5 * dot(q, q)); v = 1. - exp(-v * 1.5); v = mix(v, v * v * (3. - 2. * v), .55);
        v += vec3(.0015, .0065, .0045) * (1. - v); v = mix(vec3(dot(v, vec3(.25, .65, .1))), v, 1.18);
        vec4 word = texture(over, px / vec2(1920, 804)); v = mix(v, lin(word.rgb / max(word.a, .001)), word.a);
      }
      v = mix(v, vec3(1., .93, .72), flash);
      v = pow(clamp(v, 0., 1.), vec3(1. / 2.2));
      // Grain: the negative's own, held as long as its picture, and the print's, new in every frame.
      vec3 g = vec3(0); for (int k = 0; k < 3; k++) { float K = float(k); g[k] = (noise(px * .62 + K * 91. + still * 37.) - .5) * 1.5 + (hash(px + K * 53. + live * 131.) - .5) * .35; }
      float m = dot(v, vec3(.3, .6, .1)); v += mix(vec3(g.g), g, .45) * mix(.075, .035, flat_) * (.35 + 2.6 * m * (1. - m));
      // Dust, and a scratch or two.
      float speck = step(.99985, hash(floor(px / 3.) + live * 17.)); v = mix(v, vec3(.9, .88, .8), speck * .5);
      colour = vec4(v, 1);
    }`);

function subtitle(words, size = 62) {
  stage.says(words, () => { o.font = `700 ${size}px "Helvetica Neue"`; o.textAlign = "center"; o.textBaseline = "alphabetic"; o.shadowColor = "#000"; o.shadowBlur = 5; o.shadowOffsetX = 3; o.shadowOffsetY = 4; o.strokeStyle = "#1a0b06"; o.lineWidth = 9; o.lineJoin = "round"; o.strokeText(words, W / 2, H - 58); o.shadowColor = "transparent"; o.fillStyle = "#fbf5e2"; o.fillText(words, W / 2, H - 58); });
}
// What is said, broken where the voice rests or the picture is cut.
const LINES = []; { let last; for (const word of stage.words) { const cut = SHOTS.find((s) => word.start < s.to - .05).from; if (!last || word.start - last.end > .3 || cut !== last.cut || last.text.length > 19) LINES.push(last = { text: "", start: word.start, cut }); last.text = (last.text + " " + word.text).trim(); last.end = word.end; } }

const ready = document.fonts.load('900 100px "Songti SC"', "第三天要命發了");
stage.draw(async (t) => {
  await ready;
  const frame = Math.floor(t * stage.fps + .01), now = frame / stage.fps + .001, shot = SHOTS.find((s) => now < s.to), n = SHOTS.indexOf(shot), first = Math.round(shot.from * stage.fps), step = Math.floor((frame - first) / BEAT), said = LINES.find((l, i) => now >= l.start - .04 && now < Math.min(shot.to, l.end + .45, LINES[i + 1]?.start ?? 99) && now >= l.cut && shot.from < l.end - .1);
  o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, W, H);
  const common = { time: (first + step * BEAT) / stage.fps, still: n * 100 + step, live: frame, over, seed: (n * .37) % 1 };
  if (shot.card) {
    o.fillStyle = shot.paper; o.fillRect(0, 0, W, H);
    stage.says(shot.card, () => { o.fillStyle = shot.ink; o.font = `900 ${shot.size}px "Songti SC"`; o.textAlign = "left"; o.textBaseline = "middle"; o.fillText(shot.card, shot.start - shot.speed * (now - shot.from), H * .47); });
    if (said) subtitle(said.text);
    paint({ ...common, flat_: 1, flash: 0 }); return;
  }
  if (said) subtitle(said.text);
  const from = shot.src + step * BEAT / stage.fps * shot.pace, at = [0, 1, 2, 3, 4, 5].map((i) => Math.min(from + (i * (shot.open || 1) + .5) / stage.fps, (shot.end || shot.to) - .5 / stage.fps)), plates = await Promise.all(at.map((s) => stage.still("plate", s))), who = shot.night ? await Promise.all(at.map((s) => stage.still("subject", s))) : Array(6).fill(blank);
  const settle = Math.exp(-step * .9), [x, y, zoom, tilt] = shot.see, slow = (frame - first) / stage.fps;
  paint({ ...common, flat_: 0, p0: plates[0], p1: plates[1], p2: plates[2], p3: plates[3], p4: plates[4], p5: plates[5], m0: who[0], m1: who[1], m2: who[2], m3: who[3], m4: who[4], m5: who[5],
    see: [x + Math.sin(step * 1.7) * .003 - shot.whip[0] * settle * .35, y + Math.cos(step * 2.3) * .004, zoom * (1 + .012 * slow), (tilt + Math.sin(step * .9) * .35) * Math.PI / 180],
    whip: [shot.whip[0] * settle * .5, shot.whip[1] * settle * .5], left: shot.left, right: shot.right, room: shot.room, pass: shot.pass, night: shot.night || 0, dawn: shot.dawn || 0, flash: shot.dawn ? Math.max(0, 1 - slow * 5) : 0 });
});

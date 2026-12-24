// ---- The perfume: change this first ----
// What it smells of, from what goes first to what stays. `goes`: when it begins to leave, and when it is gone.
// size, x, y: how the word stands, its left edge and its foot. ink: how it colours the wall, red, green, blue.
const WORDS = [
  { word: "lemon", goes: [5.5, 6.9], size: 580, x: 60, y: 440, ink: [1.0, .86, .10] },
  { word: "rain", goes: [8.6, 14.2], size: 690, x: 830, y: 660, ink: [.36, .50, .62] },
  { word: "wool", goes: [17.6, 27.6], size: 840, x: -26, y: 930, ink: [.44, .16, .14] },
  { word: "skin", goes: [35.2, 39.5], size: 930, x: 176, y: 985, ink: [.90, .72, .62] },
];
const SPRAY = 3.6, NAME = "HARDLY", NAMED = 39.2, END = 47;
const SAYS = [
  [.9, 4.9, "Put on at eight."],
  [5.4, 8.2, "The lemon stays a quarter of an hour."],
  [8.8, 14.0, "The rain, until about midnight."],
  [17.4, 25.4, "The wool, as long as the coat."],
  [30.0, 41.4, "In the morning there is"],
];
const LAST = [[NAMED + 1.6, END, "There is no such perfume."]];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };
// How far every dot is from the edge of a letter: inside above 128, outside below, half a dot a step.
function edges(list) {
  const W = 1920, H = 1080, all = list.map(({ word, size, x, y, spaced }) => {
    const g = Object.assign(document.createElement("canvas"), { width: W, height: H }).getContext("2d", { willReadFrequently: true }); g.font = `${size}px Didot`; g.letterSpacing = spaced ?? `${-size * .022}px`; if (x === "mid") { x = (W - g.measureText(word).width) / 2; } g.fillText(word, x, y);
    const a = g.getImageData(0, 0, W, H).data, on = new Float32Array(W * H); for (let i = 0; i < W * H; i++) on[i] = a[i * 4 + 3] / 255; const far = 1e9;
    const run = (seed) => { const d = new Float32Array(W * H); for (let i = 0; i < W * H; i++) d[i] = seed(on[i]); const n = Math.max(W, H), v = new Int32Array(n), z = new Float32Array(n + 1), f = new Float32Array(n);
      const line = (from, step, n) => { for (let q = 0; q < n; q++) f[q] = d[from + q * step]; let k = 0; v[0] = 0; z[0] = -far; z[1] = far; for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = far; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[from + q * step] = (q - v[k]) ** 2 + f[v[k]]; } };
      for (let x = 0; x < W; x++) line(x, W, H); for (let y = 0; y < H; y++) line(y * W, 1, W); return d; };
    const inside = run((a) => a <= 0 ? 0 : a >= 1 ? 1e7 : Math.max(0, a - .5) ** 2), outside = run((a) => a >= 1 ? 0 : a <= 0 ? 1e7 : Math.max(0, .5 - a) ** 2); return on.map((_, i) => Math.sqrt(inside[i]) - Math.sqrt(outside[i])); });
  const c = Object.assign(document.createElement("canvas"), { width: W, height: H }).getContext("2d"), out = c.createImageData(W, H); for (let i = 0; i < W * H; i++) { for (let k = 0; k < 3; k++) out.data[i * 4 + k] = all[k] ? clamp(128 + all[k][i] * 2, 0, 255) : 0; out.data[i * 4 + 3] = 255; } c.putImageData(out, 0, 0); return c.canvas;
}
const first = edges(WORDS.slice(0, 3)), then = edges([WORDS[3], { word: NAME, size: 400, x: "mid", y: 610, spaced: "14px" }]);

const film = stage.shader(document.getElementById("film"), `
    uniform sampler2D first, then; uniform vec4 thin, here; uniform float t, name, spray, seed; uniform vec3 evening, car, morning, night; uniform vec4 drift;
    const vec3 INK[4] = vec3[4](${WORDS.map((w) => `vec3(${w.ink.map((v) => v.toFixed(3))})`)});
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.; a *= .5; } return s; }
    // Distance to a letter's edge, in dots.
    float edge(int k, vec2 p) { vec2 u = p / vec2(1920., 1080.); if (any(lessThan(u, vec2(0))) || any(greaterThan(u, vec2(1)))) return -60.; vec4 a = k < 3 ? texture(first, u) : texture(then, u); return ((k == 0 ? a.r : k == 1 ? a.g : k == 2 ? a.b : k == 3 ? a.r : a.g) * 255. - 128.) * .5; }
    // A window's light on the wall: slanted panes, soft at the edges. q: across and up, 0 to 1 within it.
    float pane(float x, float n, float s) { float f = abs(fract(x * n) - .5) / n, w = .5 / n - .012; return smoothstep(w + s, w - s, f) * smoothstep(-s, s, x) * smoothstep(-s, s, 1. - x); }
    float window(vec2 p, vec2 from, vec2 size, float slant, float s) { vec2 q = vec2(p.x + (p.y - 540.) * slant - from.x, p.y - (p.x - 960.) * .07 - from.y) / size; return pane(q.x, 2., s) * pane(q.y, 3., s * size.x / size.y); }
    void main() {
      vec2 px = at * vec2(1920., 1080.), c = px - vec2(960., 540.); float grow = 1. + .035 * t / 47.; vec2 p = c / grow + vec2(960., 540.);
      // The wall: brushed plaster. Its bumps show where the light comes from the side.
      vec2 w = p * vec2(.0065, .009); float e = .16; float h = fbm(w * 3.) + .22 * fbm(p * vec2(.03, .11)), hx = fbm((w + vec2(e * .1, 0)) * 3.) + .22 * fbm((p + vec2(1.8, 0)) * vec2(.03, .11)); float slope = (hx - h) * 1.6; float tooth = (noise(p * .8) - .5) * .05 + (noise(p * .35) - .5) * .05;
      vec3 wall = vec3(.80, .765, .71) * (.94 + .16 * (fbm(p * .0021 + 3.) - .5)) * (1. + tooth * .6);
      // Letters: a word leaves from its edges inward, so the hairlines go first and the stems last.
      vec3 ink = vec3(1); float raised = 0., smoke = 0.; vec3 fume = vec3(0);
      for (int k = 0; k < 4; k++) {
        if (here[k] <= 0.) continue; float go = thin[k]; vec2 q = p + vec2(drift[k], 0); float f = go * go;
        vec2 flow = vec2(fbm(q * .004 + vec2(0, t * .16)) - .5, fbm(q * .004 + vec2(9., t * .13)) - .5); vec2 a = q + flow * 150. * f + vec2(0, 34. * f);
        float d = edge(k, a), eat = 2.6 + go * 46. + (fbm(q * .012 + vec2(3. * float(k), t * .10)) - .42) * 46. * go; float s = 1. + 16. * go; float on = smoothstep(eat - s, eat + s, d) * here[k] * (1. - .55 * f);
        ink *= mix(vec3(1), INK[k], on);
        if (k == 3) { vec2 g = vec2(edge(3, a + vec2(3., 0)) - edge(3, a - vec2(3., 0)), edge(3, a + vec2(0, 3.)) - edge(3, a - vec2(0, 3.))) / 6.; raised = -g.x * smoothstep(11., 0., abs(d - 5.)) * here[k] * (1. - go); }
        if (go > 0. && go < 1.) { float sum = 0.; for (float i = 1.; i < 9.; i++) { vec2 b = a + vec2((fbm(q * .006 + vec2(i * .35, t * .2)) - .5) * 26. * i, i * 21.); sum += smoothstep(eat - 6., eat + 14., edge(k, b)) * (1. - i / 9.); } fume += (INK[k] * .6 + .4) * sum * .10 * smoothstep(0., .25, go) * smoothstep(1., .7, go) * (.4 + 1.2 * fbm(q * .009 + vec2(0, t * .3))); }
      }
      // Light: evening sun through a window, a car at night, the morning from the other side.
      float sway = 1. - .30 * smoothstep(.35, .75, fbm(vec2(p.x * .0032 + t * .035, p.y * .0004 + t * .05)));
      float sun = window(p, vec2(1010. - 15. * t, 60. + 7. * t), vec2(960., 900.), .34, .010 + .0007 * t) * sway;
      float go = (t - 15.6) / 2.6, beams = window(p, vec2(mix(-1500., 2700., go), 40.), vec2(720., 960.), -.18, .035) * smoothstep(0., .15, go) * smoothstep(1., .85, go);
      float dawn = window(p, vec2(230. + 9. * (t - 28.), 130. - 5. * (t - 28.)), vec2(1240., 980.), -.42, .017) * sway;
      vec3 light = evening * (sun * 1.35 * (1. + slope * 1.5) + .20 + .10 * at.x) + car * beams * (1. - slope) + morning * (dawn * 1.15 * (1. - slope * 1.6 + raised * .62) + .30 + .10 * (1. - at.x)) + night * (.8 + .35 * (1. - at.y));
      vec3 col = wall * ink * light;
      // Vapour is seen where there is light.
      float bright = dot(light, vec3(.33)); col += fume * (bright * .9 + .015);
      if (spray > 0. && spray < 1.) { float f = 1. - pow(1. - spray, 3.); vec2 from = vec2(1500., 760.), d = (px - from) / vec2(1500., 900.) / (.16 + .95 * f) + vec2(.42 * f, .20 * f); float cloud = exp(-dot(d, d) * 5.) * (.35 + 1.1 * fbm(px * .004 - vec2(-t * .5, -t * .22) + 2. * fbm(px * .003 + t * .2))); float fade = smoothstep(0., .02, spray) * pow(1. - spray, 1.7);
        col += (light * .8 + .02) * cloud * fade * .95; vec2 cell = floor((px + vec2(t * 60., -t * 26. * (1. + 0.))) / 7.); float drop = step(.988, hash(cell)) * smoothstep(3.2, .4, length(fract((px + vec2(t * 60., -t * 26.)) / 7.) * 7. - 3.5)); col += light * drop * cloud * fade * 1.6; }
      // The name, only its outline: what is left when everything has gone.
      if (name > 0.) { float d = abs(edge(4, p) + 1.); float line = smoothstep(1.7, .5, d), look = smoothstep(0., 1., name * 2.2 - at.x * 1.1 - .1 + .25 * (fbm(p * .006) - .5)); col = mix(col, vec3(.16, .11, .09), line * look * .92); }
      col *= 1. - .34 * dot(at - .5, at - .5) * 1.6; col = col / (1. + max(col - .75, 0.) * .8); col = pow(clamp(col, 0., 1.), vec3(1. / 2.2));
      float g = noise(px * .6 + seed * 1.7) * .6 + hash(px + seed * 3.1) * .4 - .5; col += g * (.026 + .03 * col.g * (1. - col.g)); colour = vec4(col + .012, 1);
    }`);

const box = document.getElementById("says"), lines = [...SAYS, ...LAST].map(([from, to, text], i) => { const p = document.createElement("p"); p.textContent = text; if (i >= SAYS.length) { p.className = "end"; p.style.color = "#2a1f1a"; } if (from > 29 && i < SAYS.length) p.style.color = "#2a1f1a"; box.append(p); return [from, to, p]; });
const tint = (t, list) => stage.keys(t, list);
stage.draw((t) => {
  const f = Math.floor(t * stage.fps + .01), of = (fn) => WORDS.map(fn);
  film({ first, then, t, seed: f % 991, name: clamp((t - NAMED) / 3.2), spray: clamp((t - SPRAY) / 4.6),
    thin: of(({ goes: [a, b] }) => clamp((t - a) / (b - a))), here: of(({ goes: [, b] }, i) => t >= b ? 0 : soft((t - SPRAY - .12 - i * .05) / .8)), drift: [-(t - 3) * 5, (t - 3) * 3, -(t - 3) * 1.6, (t - 3) * .5],
    evening: tint(t, [[0, [1.0, .70, .42]], [6, [1.0, .60, .32]], [9.6, [.60, .23, .13], "ease-in-out"], [12.6, [.10, .07, .10], "ease-in-out"], [18, [0, 0, 0]]]),
    night: tint(t, [[6.5, [0, 0, 0]], [12.4, [.050, .066, .115], "ease-in-out"], [24, [.048, .064, .110]], [31, [.02, .03, .05], "ease-in-out"]]),
    car: [.75, .66, .50], morning: tint(t, [[24.5, [0, 0, 0]], [29.5, [.50, .50, .52], "ease-in-out"], [34, [1.0, .90, .77], "ease-in-out"]]) });
  for (const [from, to, p] of lines) p.style.opacity = to >= END ? soft((t - from) / 1) : Math.min(soft((t - from) / .7), soft((to - t) / .7));
});

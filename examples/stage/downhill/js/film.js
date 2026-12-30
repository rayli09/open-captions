const el = (id) => document.getElementById(id), above = el("lines").getContext("2d");
// What lies on the floor is drawn on a sheet of its own, which the shader puts under the bowl.
const below = Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 }).getContext("2d");
let g = above;
const TAU = Math.PI * 2, CREAM = "#f4ecd8";
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x;
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const part = (t, a, b, ease = soft) => ease(clamp((t - a) / (b - a)));
const wide = (s) => s.toFixed(2).replace("-", "\u2212");

// ---- The maths. Seven points; a line y = tilt x + height; "wrong" is the sum of the squared misses. ----
const X = [-1.9, -1.35, -.8, -.1, .55, 1.5, 2.1];                      // they add up to 0
const Y = [-.86, -1.02, .12, -.06, .38, 1.66, 1.42];
const sum = (f) => X.reduce((all, x, i) => all + f(x, Y[i]), 0), N = X.length;
const A = sum((x) => x * x), BEST = { m: sum((x, y) => x * y) / A, b: sum((x, y) => y) / N };
const wrong = (m, b) => sum((x, y) => (y - m * x - b) ** 2);
const LEAST = wrong(BEST.m, BEST.b);                                   // so wrong = LEAST + A (m - best)^2 + N (b - best)^2
const TOP = 30;                                                       // the picture of it is cut off here
const reach = (b) => Math.sqrt(Math.max(0, (TOP - LEAST - N * (b - BEST.b) ** 2) / A));
// Learning: a step against the slope, again and again. The slope is worked out, not drawn by eye.
const RATE = .025, WALK = [{ m: BEST.m - 1.1, b: BEST.b + 1.28 }];
while (WALK.length < 11) { const { m, b } = WALK.at(-1); WALK.push({ m: m - RATE * 2 * sum((x, y) => (m * x + b - y) * x), b: b - RATE * 2 * sum((x, y) => m * x + b - y) }); }

// ---- When things happen: all of it hangs on the voice. ----
const on = {
  things: stage.cue("seven things"), guess: stage.cue("a guess"), straight: stage.cue("a straight"), miss: stage.cue("how wrong"), square: stage.cue("square on"),
  pour: stage.cue("pour them"), one: stage.cue("one number"), turn: stage.cue("turn the line"), keep: stage.cue("keep every"), valley: stage.cue("you get a valley"),
  let: stage.cue("now let"), up: stage.cue("up and down"), down: stage.cue("down as well"), only: stage.cue("only one slice"), bowl: stage.cue("bowl"),
  learn: stage.cue("to learn"), feel: stage.cue("feel which"), step: stage.cue("take a step"), another: stage.cue("and another"),
  big: stage.cue("a big model"), billions: stage.cue("billions"), nobody: stage.cue("nobody"), but: stage.cue("but down"),
};
const START = { m: BEST.m - 1.1, b: BEST.b - 1 }, EDGE = 1.27;
// The two numbers of the line. Whatever is on screen is worked out from these and the time.
const M = (t) => stage.keys(t, [[on.turn, START.m], [on.turn + 1.35, BEST.m + .25, soft], [on.keep - .15, BEST.m - EDGE, soft], [on.keep, BEST.m - EDGE], [on.valley + .5, BEST.m + EDGE, "cubic-bezier(.35,0,.5,1)"],
  [on.let + .05, BEST.m + EDGE], [on.let + .95, BEST.m, soft], [on.learn - .95, BEST.m], [on.learn - .1, WALK[0].m, soft]]);
const B = (t) => stage.keys(t, [[on.up - .1, START.b], [on.up + .42, BEST.b + 1.5, soft], [on.down + 1.05, BEST.b - 1.5, soft], [on.only + .1, START.b, soft], [on.learn - .95, START.b], [on.learn - .1, WALK[0].b, soft]]);
const STEPS = [on.step + .1, on.another + .15, ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => on.another + .95 + i * .2)], STRIDE = (i) => i < 2 ? .5 : .19;
function now(t) {
  if (t < STEPS[0]) return { m: M(t), b: B(t), steps: 0 };
  let i = STEPS.findLastIndex((at) => t >= at); const p = part(t, STEPS[i], STEPS[i] + STRIDE(i));
  return { m: mix(WALK[i].m, WALK[i + 1].m, p), b: mix(WALK[i].b, WALK[i + 1].b, p), steps: i + p };
}

// ---- The colour of being wrong: mint is right, red is very wrong. The shader has the same four. ----
const HEAT = [[.42, .91, .74], [.90, .93, .50], [1, .67, .24], [1, .33, .25]];
const heat = (amount, alpha = 1) => { const u = clamp(Math.sqrt(amount / TOP)) * 3, i = Math.min(2, Math.floor(u)); return `rgb(${HEAT[i].map((c, k) => Math.round(255 * mix(c, HEAT[i + 1][k], u - i))).join(" ")} / ${alpha})`; };

// ---- The place where every tilt and height has a spot, and how wrong it is there is how high. ----
const U = 240, H = 16, FAR = 2600, SMALL = 81, REST = 300;                                     // pixels for one of tilt or height, for one of wrong; the lens
function view(t) {
  const o = part(t, on.let, on.let + 1.15), back = part(t, on.nobody + .75, on.nobody + 1.7), k = o * (1 - back), drift = Math.max(0, t - on.let) * .008;
  return { k, yaw: k * (.58 + drift), pitch: k * .62, x: mix(1330, mix(1335, 960, part(t, on.nobody + .75, on.but - .3)), o), y: mix(430, 520, k), zoom: 1 - .27 * k,
    pivot: [0, mix((START.b - BEST.b) * U, 0, o), mix(240, 150, o) * (1 - back) + 240 * back * 0] };
}
const placer = (v) => { const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch);
  return (m, b, w) => { const x = (m - BEST.m) * U - v.pivot[0], y = (b - BEST.b) * U - v.pivot[1], z = w * H - v.pivot[2], a = x * cy + y * sy, d = y * cy - x * sy, s = FAR / (FAR + d * cp - z * sp) * v.zoom; return [v.x + a * s, v.y - (z * cp + d * sp) * s]; }; };

const room = stage.shader(el("room"), `
    uniform vec4 turn; uniform vec3 eye, pivot, dish; uniform vec4 range; uniform float skin, map, top, slice; uniform sampler2D below;
    vec3 heat(float w) { float u = clamp(sqrt(max(w, 0.) / ${TOP}.), 0., 1.) * 3.; vec3 a = vec3(.42, .91, .74), b = vec3(.90, .93, .50), c = vec3(1, .67, .24), d = vec3(1, .33, .25);
      return u < 1. ? mix(a, b, u) : u < 2. ? mix(b, c, u - 1.) : mix(c, d, u - 2.); }
    float grain(vec2 p) { p = fract(p * vec2(.1031, .1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
    vec3 world(vec3 c) { float y = c.z * turn.z + c.y * turn.w; return vec3(c.x * turn.x - y * turn.y, c.x * turn.y + y * turn.x, c.y * turn.z - c.z * turn.w) + pivot; }
    float ring(float w, float every) { float px = fwidth(w); return smoothstep(1.5, .4, abs(fract(w / every + .5) - .5) * every / px) * smoothstep(.45, .15, px / every); }
    float within(vec2 p) { vec2 lo = p - range.xz, hi = range.yw - p, px = fwidth(p); vec2 a = clamp(lo / px + .5, 0., 1.) * clamp(hi / px + .5, 0., 1.); return a.x * a.y; }
    void main() {
      vec2 px = at * vec2(1920, 1080), q = vec2(px.x - eye.x, eye.y - px.y) / eye.z;
      vec3 light = mix(vec3(.050, .118, .108), vec3(.020, .052, .050), smoothstep(100., 1150., length((px - vec2(960, 420)) * vec2(.85, 1.15))));
      vec3 from = world(vec3(0, 0, -${FAR}.)), way = world(vec3(q, 0)) - from;
      // The map on the floor: the same rings, without the height.
      float down = -from.z / way.z; vec2 f = (from + way * down).xy; float wf = dot(dish.xy, f * f) + dish.z;
      float shown = map * within(f) * clamp((top - wf) / fwidth(wf) + .5, 0., 1.);
      if (way.z < 0.) light += heat(wf) * shown * (.035 + .20 * ring(wf, 3.));
      vec4 ruled = texture(below, at); light = light * (1. - ruled.a) + ruled.rgb;
      // The bowl: where a straight look meets z = a x^2 + b y^2 + c, twice, the far side first.
      float a = dot(dish.xy, way.xy * way.xy) * ${H}., b = 2. * dot(dish.xy, from.xy * way.xy) * ${H}. - way.z, c = (dot(dish.xy, from.xy * from.xy) + dish.z) * ${H}. - from.z;
      float root = b * b - 4. * a * c, soft = clamp(root / fwidth(root), 0., 1.), r = sqrt(max(root, 0.));
      for (int i = 0; i < 2; i++) {
        vec3 p = from + way * ((-b + (i == 0 ? r : -r)) / (2. * a)); float w = p.z / ${H}.;
        float in_ = within(p.xy) * clamp((top - w) / fwidth(w) + .5, 0., 1.) * soft;
        vec3 n = normalize(vec3(-2. * dish.xy * p.xy * ${H}., 1)), to = -normalize(way); float facing = dot(n, to); bool inside = facing > 0.; if (!inside) n = -n;
        vec3 lamp = normalize(vec3(-.35, -.7, .65)); float d = max(dot(n, lamp), 0.), s = pow(max(dot(reflect(-lamp, n), to), 0.), 38.), edge = pow(1. - abs(facing), 3.);
        vec3 h = heat(w), body = pow(h, vec3(1.35)) * (.20 + .60 * d) + h * edge * .22 + vec3(1, .95, .85) * s * .22;
        float lines = ring(w, 3.) * .55 + ring(p.y - slice, 60.) * .18;
        body = mix(body, h * 1.05, clamp(lines, 0., 1.) * (inside ? 1. : .5));
        body = mix(body, h * 1.15, smoothstep(2.6, .8, (top - w) / fwidth(w)));
        float cover = in_ * skin * (inside ? .90 : .16 + .4 * edge + .3 * lines);
        if (root > 0.) light = mix(light, body, clamp(cover, 0., 1.));
      }
      light += (grain(px + 3.) + grain(px + 71.) - 1.) * 3. / 255.;
      colour = vec4(light, 1);
    }`);

// ---- Drawing. ----
const path = (points, stroke, width, dash) => { if (points.length < 2) return; g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = stroke; g.lineWidth = width; g.setLineDash(dash ?? []); g.stroke(); g.setLineDash([]); };
const dot = (x, y, r, fill = CREAM) => { if (r <= 0) return; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill(); };
const put = (id, x, y, seen, text) => { const node = el(id); node.style.visibility = seen > .01 ? "visible" : "hidden"; if (seen <= .01) return; node.style.opacity = seen; if (text !== undefined && node.textContent !== text) node.textContent = text; node.style.transform = `translate(${x}px, ${y}px)`; };
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
// A curve that changes colour with its height is drawn in short pieces.
const arch = (P, b, from, to, width, alpha = 1) => { g.lineCap = alpha < 1 ? "butt" : "round"; const ms = range(from, to, 90); for (let i = 0; i < 90; i++) { const w = wrong(ms[i], b), v = wrong(ms[i + 1], b); path([P(ms[i], b, w), P(ms[i + 1], b, v)], heat((w + v) / 2, alpha), width); } g.lineCap = "round"; };

const fold = (t) => part(t, on.nobody + 1.55, on.but - .32);            // the last of it runs into the dot

// The seven things, the line and the squares: a sheet that moves aside once it has been read.
function sheetAt(t) {
  const aside = part(t, on.pour - .45, on.pour + .75), gone = part(t, on.nobody + .4, on.nobody + 1.4);
  return { x: mix(mix(870, 462, aside), 960, gone), y: mix(mix(450, 430, aside), REST, gone), u: mix(138, SMALL, aside) * (1 - gone) };
}
const landing = (i) => i ? on.things - .28 + [0, 3, 1, 5, 2, 6, 4][i] * .15 : .3;
const POUR = X.map((_, i) => on.pour + .05 + i * .13), FLOW = .95;
const TANK = SMALL * SMALL / H;                                             // so wide that one of wrong is H high and no area is lost
function things(t, P) {
  const { m, b } = now(t), s = sheetAt(t), sx = (x) => s.x + x * s.u, sy = (y) => s.y - y * s.u; if (s.u < 1) return put("rule", 0, 0, 0);
  // Two thin axes run out of the first dot that lands.
  const ax = part(t, .5, 1.5), k = s.u / 138; path([[sx(-3 * ax), sy(0)], [sx(3 * ax), sy(0)]], "rgb(244 236 216 / .22)", 2); path([[sx(0), sy(-2.3 * ax)], [sx(0), sy(2.3 * ax)]], "rgb(244 236 216 / .22)", 2);
  const line = part(t, on.straight - .3, on.straight + .55), misses = X.map((x, i) => Y[i] - m * x - b);
  let laid = 0; const total = wrong(START.m, START.b);
  X.forEach((x, i) => {
    const fall = part(t, on.miss + .1 + i * .07, on.miss + .5 + i * .07), open = part(t, on.square - .45 + i * .08, on.square + .25 + i * .08), r = misses[i], side = x < 0 ? -1 : 1, big = Math.abs(r) * s.u;
    const y0 = sy(Y[i]), y1 = sy(Y[i] - r * fall), x0 = sx(x), x1 = x0 + side * big * open, colour = heat(r * r * 3.2), pour = part(t, POUR[i], POUR[i] + FLOW);
    if (fall > 0 && open < 1) path([[x0, y0], [x0, y1]], colour, 5 * Math.max(.5, k));
    if (open > 0) {
      const box = [Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)];
      g.strokeStyle = heat(r * r * 3.2, .9); g.lineWidth = 2.5; g.strokeRect(...box);
      g.fillStyle = heat(r * r * 3.2, pour > 0 ? .10 : .34 * open); g.fillRect(...box);
      // Poured: it gets wider and lower or narrower and higher, and its area stays what it is.
      if (pour > 0 && t < on.one - .02) {
        const area = big * big, w = Math.exp(mix(Math.log(big), Math.log(TANK), part(pour, .15, 1))), h = area / w, floor = P(BEST.m, START.b, 0), cx = mix(box[0] + big / 2, floor[0], pour), end = floor[1] - (laid + r * r / 2) * H, cy = mix(box[1] + big / 2, end, pour) - 150 * Math.sin(Math.PI * pour);
        g.fillStyle = heat(mix(r * r * 3.2, total, part(pour, .4, 1)), mix(.5, 1, pour)); g.fillRect(cx - w / 2, cy - h / 2, w, h);
        { g.fillStyle = `rgb(10 26 24 / ${.5 * (1 - part(t, on.one - .35, on.one - .05))})`; g.fillRect(cx - w / 2, cy - h / 2, w, 1.5); }
      }
    }
    laid += r * r;
  });
  if (line > 0) { const l = -2.35 * line, r = 2.55 * line; path([[sx(l), sy(b + m * l)], [sx(r), sy(b + m * r)]], CREAM, 6 * Math.max(.6, k)); }
  X.forEach((x, i) => { const at = landing(i), p = part(t, at - .4, at + .15, (v) => 1 - (1 - v) ** 3); if (t < at - .4) return; const y = mix(-40, sy(Y[i]), p); dot(sx(x), y, 13 * Math.max(.7, k)); });
  const told = part(t, on.turn - .2, on.turn + .3) * (1 - part(t, on.nobody + .3, on.nobody + .7));
  put("rule", 425, 700, told, `y = ${wide(m)} x ${b < 0 ? "\u2212" : "+"} ${Math.abs(b).toFixed(2)}`);
}

function place(t, v, P) {
  const { m, b, steps } = now(t), w = wrong(m, b), shut = fold(t), front = START.b;
  const axis = part(t, on.one + .65, on.one + 1.4) * (1 - part(t, on.nobody + .85, on.nobody + 1.45)), foot = mix(front, BEST.b - 2.12, v.k), LEFT = BEST.m - 1.62, RIGHT = BEST.m + 1.62;
  // The axis of tilts grows out of the foot of the column; the one of heights was there all along, seen from its end.
  g = below;
  if (axis > 0) {
    const l = mix(START.m, LEFT, axis), r = mix(START.m, mix(RIGHT, BEST.m + 1, v.k), axis); path([P(l, foot, 0), P(r, foot, 0)], "rgb(244 236 216 / .6)", 2.5);
    if (v.k > 0) path([P(LEFT, foot, 0), P(LEFT, mix(foot, BEST.b + 2.12, soft(v.k * 2)), 0)], `rgb(244 236 216 / ${.6 * axis})`, 2.5);
    const a = P(mix(RIGHT, BEST.m, v.k * .9), foot, 0), h = P(LEFT, BEST.b - 1.2, 0);
    put("tilt", a[0] - mix(40, 30, v.k), a[1] + mix(14, 26, v.k), axis * part(t, on.one + 1.1, on.one + 1.5)); put("height", h[0] - 116, h[1] - 38, part(v.k, .6, 1) * axis);
  } else { put("tilt", 0, 0, 0); put("height", 0, 0, 0); }

  // Billions of things to turn: every direction splits in two, and again.
  const spread = Math.min(9, 9 * part(t, on.billions - .1, on.billions + 1.05, (x) => x)) * (1 - part(t, on.nobody - .1, on.nobody + .6)), fan = part(t, on.billions - .55, on.billions - .1) * (1 - part(t, on.nobody + .45, on.nobody + .95));
  if (fan > 0) {
    const k = Math.floor(spread), n = 2 * 2 ** k, open = soft(spread - k), lines = open > 0 ? n * 2 : n;
    for (let i = 0; i < lines; i++) { const a = open > 0 ? (Math.floor(i / 2) + (i % 2) * open / 2) * Math.PI / n : i * Math.PI / n, r = 2.35 * fan, dm = Math.cos(a) * r, db = Math.sin(a) * r;
      path([P(BEST.m - dm, BEST.b - db, 0), P(BEST.m + dm, BEST.b + db, 0)], `rgb(244 236 216 / ${Math.max(.1, .75 / (1 + spread * .75))})`, mix(2.4, 1.1, spread / 9)); }
    const doubles = Math.floor(1 + 30 * part(t, on.billions - .1, on.billions + 1.05, (x) => x)); put("many", 425, 752, fan, `${(2 ** doubles).toLocaleString("en")} things to turn`);
  } else put("many", 0, 0, 0);

  g = above;

  // One slab, then a column: only how high it is matters now.
  const poured = t >= POUR.at(-1) + FLOW || t >= on.one, squeeze = part(t, on.one - .02, on.one + .7);
  if (poured && t >= on.one - .02) {
    const f = P(mix(BEST.m, m, squeeze), b, 0), top = P(mix(BEST.m, m, squeeze), b, w), size = mix(TANK, mix(16, 5, v.k), squeeze) * (1 - part(t, on.nobody + .9, on.nobody + 1.5));
    g.fillStyle = heat(w); g.fillRect(top[0] - size / 2, top[1], size, f[1] - top[1]);
  }
  // Every number kept: one thin column for each tenth of a turn, and a curve through their tops.
  if (t >= on.keep) {
    const kept = Math.min(m, 99), lift = part(t, on.valley + .55, on.let + .25), seen = t < on.let ? kept : BEST.m + EDGE;
    if (lift < 1) for (let i = 0; i <= 25; i++) { const q = BEST.m - EDGE + i * EDGE * 2 / 25; if (q > seen + 1e-9) break; const h = wrong(q, front); path([P(q, front, h * lift), P(q, front, h)], heat(h, .55), 3); }
    const narrow = 1 - part(t, on.nobody + 1.05, on.nobody + 1.62);
    if (t < on.nobody + .9) arch(P, front, BEST.m - EDGE, seen, mix(6, 5, v.k) , 1 - part(t, on.learn - .2, on.learn + .6) * .55);
    else if (narrow > .01) arch(P, BEST.b, BEST.m - 1.5 * narrow, BEST.m + 1.5 * narrow, 6);
  }
  // The other heights: the same valley again, once for each quarter.
  if (t >= on.up - .1 && t < on.nobody) {
    let low = Math.min(START.b, b), high = Math.max(START.b, t > on.up + .42 ? BEST.b + 1.5 : b); if (t > on.down + 1.05) low = BEST.b - 1.5; const fade = 1 - part(t, on.only + .3, on.bowl);
    if (fade > 0) for (let i = -8; i <= 14; i++) { const q = START.b + i * .25; if (q < low - 1e-6 || q > high + 1e-6 || !i) continue; const r = reach(q); if (r > 0) arch(P, q, BEST.m - r, BEST.m + r, 2, .75 * fade); }
    if (t < on.only + .1) { const r = reach(b); arch(P, b, BEST.m - r, BEST.m + r, 5); }
  }

  // The walk.
  if (t >= on.learn && shut < 1) {
    const trail = []; for (let i = 0; i <= Math.min(10, Math.floor(steps)); i++) trail.push(WALK[i]); if (steps % 1) trail.push({ m, b });
    const ink = 1 - part(t, on.nobody + .3, on.nobody + .9);
    for (let i = 1; i < trail.length; i++) path(range(0, 1, 14).map((p) => { const q = mix(trail[i - 1].m, trail[i].m, p), r = mix(trail[i - 1].b, trail[i].b, p); return P(q, r, wrong(q, r)); }), `rgb(244 236 216 / ${.95 * ink})`, 4);
    trail.slice(0, -1).forEach((q, i) => dot(...P(q.m, q.b, wrong(q.m, q.b)), Math.max(3.5, 7.5 - i * .7) * ink));
    // Feeling round: a short way in every direction. The steepest is where the slope points.
    const feel = part(t, on.feel - .1, on.feel + .45), pick = part(t, on.feel + .7, on.feel + 1.15), go = part(t, STEPS[0], STEPS[0] + .25);
    if (feel > 0 && go < 1) {
      const at = WALK[0], way = Math.atan2(WALK[1].b - at.b, WALK[1].m - at.m), long = Math.hypot(WALK[1].b - at.b, WALK[1].m - at.m);
      for (let i = 0; i < 20; i++) { const a = way + i * TAU / 20, r = i ? .34 * feel * (1 - pick) : mix(.34 * feel, long, pick), pts = range(0, 1, 12).map((p) => { const q = at.m + Math.cos(a) * r * p, z = at.b + Math.sin(a) * r * p; return P(q, z, wrong(q, z)); }), end = wrong(at.m + Math.cos(a) * r, at.b + Math.sin(a) * r);
        if (r < .01) continue; path(pts, i ? heat(clamp(18 + (end - wrong(at.m, at.b)) * 2.4, 0, 30), .95) : CREAM, i ? 3 : mix(3, 6, pick));
        if (!i && pick > 0) { const [x1, y1] = pts.at(-1), [x0, y0] = pts.at(-3), d = Math.atan2(y1 - y0, x1 - x0); g.save(); g.translate(x1, y1); g.rotate(d); g.scale(pick, pick); g.beginPath(); g.moveTo(16, 0); g.lineTo(-12, -12); g.lineTo(-12, 12); g.fillStyle = CREAM; g.fill(); g.restore(); } }
    }
  }
  // The dot on top of it all, and what it reads.
  if (t < on.one + .1) put("total", 0, 0, 0);
  else {
    const grow = part(t, on.one + .1, on.one + .6), q = mix(BEST.m, m, squeeze), at = P(q, b, w), end = [960, REST], x = mix(at[0], end[0], shut), y = mix(at[1], end[1], shut);
    if (shut < 1) { dot(x, y, 19 * grow, "rgb(10 26 24 / .55)"); dot(x, y, 13 * grow); }
    el("total").style.color = heat(w); const aside = part(steps, .8, 2.5), clear = part(t, on.learn - .5, on.learn) * (1 - part(steps, 0, .6)); put("total", x + mix(24, -96, aside) + 34 * clear, y - mix(58, 40, aside) - 14 * clear, grow * (1 - part(t, on.nobody + .6, on.nobody + 1.1)), w.toFixed(1));
  }
}

// All that is left: a dot that feels round, and goes down. Each step is as much shorter as in the bowl.
const DOWN = [on.but + .3, on.but + .72, on.but + .92, ...[0, 1, 2, 3, 4, 5].map((i) => on.but + 1.5 + i * .24)], SHORTER = 1 - 2 * RATE * N;
function last(t) {
  if (fold(t) < 1) return;
  const grown = part(t, on.but - .5, on.but), feel = part(t, on.but - .3, on.but + .1), pick = part(t, on.but + .1, on.but + .32), marks = [REST]; let y = REST;
  DOWN.forEach((at, i) => { const long = 172 * SHORTER ** i; y += long * part(t, at, at + Math.min(.26, .5)); if (t > at + .26) marks.push(marks.at(-1) + long); });
  if (pick < 1) for (let i = 0; i < 20; i++) { const a = Math.PI / 2 + i * TAU / 20, r = i ? 130 * feel * (1 - pick) : 130 * feel; path([[960, REST], [960 + Math.cos(a) * r, REST + Math.sin(a) * r]], heat(15 - 14 * Math.sin(a), .95), i ? 4 : mix(4, 6, pick)); }
  path([[960, REST], [960, y]], "rgb(244 236 216 / .95)", 6); marks.forEach((at, i) => { if (y > at + 1) dot(960, at, Math.max(5, 11 - i)); });
  dot(960, y, mix(13, 20, grown));
}

// ---- What is said, a line at a time. ----
const COLOURED = { wrong: 1, miss: 1, square: 1, number: 1, valley: 1, bowl: 1, slice: 1, down: 1 };
const lines = []; { let line = []; stage.words.forEach((word, i) => { line.push(word); if (/[.?]$/.test(word.text) || /,$/.test(word.text) && line.length > 2) { lines.push(line); line = []; } }); }
const rows = lines.map((words) => { const p = document.createElement("p"); p.className = "line"; for (const word of words) { const span = document.createElement("span"); span.textContent = word.text; p.append(span, " "); } el("said").append(p); return { p, words, spans: [...p.children] }; });
function captions(t) {
  const w = t < on.one ? wrong(START.m, START.b) : wrong(now(t).m, now(t).b);
  rows.forEach(({ p, words, spans }, i) => {
    const from = words[0].start - .05, to = Math.min((rows[i + 1]?.words[0].start ?? 1e3) - .05, words.at(-1).end + 1.5) + (rows[i + 1] ? 0 : 99), seen = t >= from && t < to; p.style.visibility = seen ? "visible" : "hidden"; if (!seen) return;
    words.forEach((word, k) => { const come = part(t, word.start - .06, word.start + .16), key = word.text.toLowerCase().replace(/\W/g, ""); spans[k].style.opacity = come; spans[k].style.transform = `translateY(${10 * (1 - come)}px)`;
      spans[k].style.color = COLOURED[key] ? (key === "down" && t < on.learn ? "" : key === "down" ? heat(0) : heat(w)) : ""; });
  });
}

stage.draw((t) => {
  const v = view(t), P = placer(v), skinned = part(t, on.only, on.bowl + .25), shut = part(t, on.nobody + .35, on.nobody + 1.25), lo = (START.b - BEST.b) * U;
  const b0 = mix(lo, -520, skinned) * (1 - shut), b1 = mix(lo, 520, skinned) * (1 - shut);
  for (const sheet of [below, above]) { sheet.clearRect(0, 0, 1920, 1080); sheet.lineCap = "round"; sheet.lineJoin = "round"; }
  things(t, P); place(t, v, P); last(t); captions(t);
  room({ turn: [Math.cos(v.yaw), Math.sin(v.yaw), Math.cos(v.pitch), Math.sin(v.pitch)], eye: [v.x, v.y, v.zoom], pivot: v.pivot, dish: [A / U / U, N / U / U, LEAST], range: [-400, 400, b0, Math.max(b1, b0 + .01)], skin: skinned > 0 && shut < 1 ? 1 : 0, map: skinned * (1 - shut), top: TOP, slice: lo, below: below.canvas });
});

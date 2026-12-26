// ---------------------------------------------------------------- what is said, and what it does

// Who says what and when, in seconds. `makes`: the version it leads to, and when that is there.
const SAID = [
  { at: .5, who: "Martin", text: "Love it! One tiny thing." },
  { at: 2.3, who: "Martin", text: "Can the name be bigger?", makes: [2, 3.4] },
  { at: 4.7, who: "Martin", text: "Bigger.", makes: [3, 5.4] },
  { at: 6.7, who: "Martin", text: "My wife finds it very blue.", makes: [4, 8.0] },
  { at: 9.3, who: "Martin", text: "Can it pop?", makes: [5, 10.2] },
  { at: 12.2, who: "Martin", text: "Where is the cow?" },
  { at: 13.4, who: "Ida", text: "It’s oat milk." },
  { at: 14.5, who: "Martin", text: "Still.", makes: [6, 15.2] },
  { at: 16.8, who: "Legal", text: "Please add the small print.", makes: [7, 17.9] },
  { at: 19.6, who: "Martin", text: "What if it was round?", makes: [8, 20.7] },
  { at: 22.6, who: "Martin", text: "Hm." },
  { at: 23.7, who: "Martin", text: "Can I see the first one?" },
  { at: 27.0, who: "Martin", text: "That’s it! Knew it." },
];
const T = { back: 25.0, first: 26.4, all: 28.6, tick: 29.6, name: 30.6, types: 32.2, tiny: 32.9 };
const MADE = SAID.filter((s) => s.makes).map((s) => s.makes);
const PEOPLE = { Martin: [226, 92, 52], Ida: [36, 70, 190], Legal: [70, 72, 82] };

// ---------------------------------------------------------------- small helpers

const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const settle = (x) => x <= 0 ? 0 : 1 - Math.exp(-7 * x) * (1 + 7 * x);
const spring = (x, wild = 11, calm = 6) => x <= 0 ? 0 : 1 - Math.exp(-calm * x) * Math.cos(wild * x);
const css = (c, a = 1) => `rgba(${c.map(Math.round).join()},${a})`, blend = (a, b, p) => a.map((v, i) => mix(v, b[i], p));

// ---------------------------------------------------------------- a version is a handful of numbers

const COBALT = [28, 66, 196], ORANGE = [236, 92, 40], CREAM = [255, 241, 214], NIGHT = [22, 24, 46];
//        name's height, how orange, how far it pops, cow, small print, round
const LOOK = [null,
  { name: .20, warm: 0, pop: 0, cow: 0, print: 0, round: 0 }, { name: .29, warm: 0, pop: 0, cow: 0, print: 0, round: 0 },
  { name: .84, warm: 0, pop: 0, cow: 0, print: 0, round: 0 }, { name: .84, warm: 1, pop: 0, cow: 0, print: 0, round: 0 },
  { name: .84, warm: 1, pop: 1, cow: 0, print: 0, round: 0 }, { name: .84, warm: 1, pop: 1, cow: 1, print: 0, round: 0 },
  { name: .84, warm: 1, pop: 1, cow: 1, print: 1, round: 0 }, { name: .84, warm: 1, pop: 1, cow: 1, print: 1, round: 1 }];
// Going back runs through all of them, faster and faster, and stops at the first.
const undone = (t) => { const p = ramp(t, T.back, T.first); return 8 - 7 * p ** .8; };
const versionAt = (t) => t >= T.first ? 1 : t >= T.back ? Math.max(1, Math.round(undone(t))) : MADE.reduce((v, [n, at]) => t >= at ? n : v, 1);
function lookAt(t) {
  const now = { ...LOOK[1] };
  if (t >= T.back) { const v = undone(t), a = LOOK[Math.max(1, Math.floor(v))], b = LOOK[Math.min(8, Math.floor(v) + 1)]; for (const k in now) now[k] = mix(a[k], b[k], soft(v % 1)); return now; }
  for (const [n, at] of MADE) for (const k in now) if (LOOK[n][k] !== LOOK[n - 1][k]) {
    const x = t - at, how = { name: spring(x * 1.3), warm: soft(x / .55), pop: spring(x, 17, 2.4), cow: spring(x * 1.1, 9, 5), print: ramp(x, 0, 1), round: spring(x * .8, 8, 5) }[k];
    now[k] = mix(now[k], LOOK[n][k], how);
  }
  return now;
}

// ---------------------------------------------------------------- the label, wrapped round the carton

// One long strip: 1.34 to either side of the middle of the front, 1.95 high, and beside it the disc.
const UNIT = 480, HALF = 1.34, TALL = 1.95, DISC = .27, SUN = 1.03;
const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d"); };
const strip = sheet(Math.ceil((HALF * 2 + .7) * UNIT), Math.ceil(TALL * UNIT));
const PRINT = "Contains oats. May contain opinions. Shake well before the meeting. Enthält Hafer. Contient de l’avoine. Contiene avena. Bevat haver. Innehåller havre. Sisältää kauraa. Zawiera owies. Obsahuje oves. Zabot tartalmaz. Indeholder havre. Best before: see top. Top: see side. Side: see top. Not a cow. No cow was asked. Keep cool. Once opened, use within five versions. Serving suggestion only. Colour may differ from the colour. ";
function label(g, now) {
  const ground = blend(COBALT, ORANGE, now.warm); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = css(ground); g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  const k = g.canvas.height / TALL; g.setTransform(k, 0, 0, -k, HALF * k, TALL * k);                      // in the carton's own measure, up is up
  const words = (text, x, y, size, font, colour, align = "center") => { g.save(); g.translate(x, y); g.scale(size / 100, -size / 100); g.font = `${font.replace("$", "100px")}`; g.textAlign = align; g.fillStyle = colour; g.letterSpacing = "-2px"; g.fillText(text, 0, 0); g.restore(); };
  // The side: a calm column, as any carton has.
  for (const s of [-1, 1]) { const x = s * .92; words("oat drink", x, 1.18, .085, "700 $ Label", css(CREAM)); g.fillStyle = css(CREAM); g.fillRect(x - .28, 1.1, .56, .006);
    [["Oats", "10 %"], ["Water", "89 %"], ["Salt", "a pinch"], ["Cow", "0 %"]].forEach(([a, b], i) => { words(a, x - .28, .99 - i * .09, .05, "500 $ Talk", css(CREAM), "left"); words(b, x + .28, .99 - i * .09, .05, "500 $ Talk", css(CREAM), "right"); }); }
  // The front: a low sun over a field, the name, what it is.
  g.save(); g.beginPath(); g.rect(-.5, 0, 1, TALL); g.clip();
  const field = blend([18, 44, 150], [196, 62, 22], now.warm);
  for (let i = 0; i < 3; i++) { g.fillStyle = css(blend(ground, field, .45 + i * .28)); g.beginPath(); g.moveTo(-.5, 0); for (let x = -.5; x <= .501; x += .05) g.lineTo(x, .30 - i * .085 + .045 * Math.sin(x * 5 + i * 2.1)); g.lineTo(.5, 0); g.fill(); }
  g.restore();
  g.fillStyle = now.pop > .02 ? css(blend(ground, [0, 0, 0], .55)) : css(CREAM); g.beginPath(); g.arc(0, SUN, DISC, 0, TAU); g.fill();
  // The small print takes every free place.
  if (now.print > 0) {
    g.save(); g.beginPath(); g.rect(-HALF, .02, HALF * 2, 1.4); g.arc(0, SUN, DISC + .02, 0, TAU, true); g.clip("evenodd");
    const lines = 44, shown = now.print * lines; for (let i = 0; i < lines; i++) { const p = clamp(shown - i); if (p <= 0) break; const from = (i * 67) % PRINT.length, text = (PRINT + PRINT + PRINT).slice(from, from + 190); g.save(); g.beginPath(); g.rect(-HALF, 0, HALF * 2 * p, 2); g.clip(); words(text, -HALF, 1.39 - i * .0315, .027, "500 $ Talk", css(CREAM, .85), "left"); g.restore(); }
    g.restore();
  }
  const size = now.name * 1.36; words("Olga’s", 0, mix(.50, .30, ramp(now.name, .2, .84)), size, "800 $ Label", css(CREAM));
  if (now.name < .5) words("oat drink", 0, .385, .082, "600 $ Label", css(CREAM, 1 - ramp(now.name, .2, .26)));
  if (now.cow > .01) cow(g, -.02, -.74 + .78 * now.cow, .84);
  // The disc that pops out, and its face.
  g.setTransform(k, 0, 0, -k, (HALF * 2 + .35) * k, .35 * k); g.fillStyle = css(CREAM); g.fillRect(-.36, -.36, .72, .72);
}
// A cow, from the chin up. Its middle stands at x, its chin at y.
function cow(g, x, y, wide) {
  g.save(); g.translate(x, y); g.scale(wide, wide); const oval = (cx, cy, rx, ry, turn, c) => { g.fillStyle = css(c); g.beginPath(); g.ellipse(cx, cy, rx, ry, turn, 0, TAU); g.fill(); };
  const white = [255, 252, 244], black = [34, 28, 34], pink = [246, 170, 160], horn = [226, 200, 150];
  for (const s of [-1, 1]) {
    g.fillStyle = css(horn); g.beginPath(); g.moveTo(s * .13, .74); g.quadraticCurveTo(s * .30, .78, s * .27, .93); g.quadraticCurveTo(s * .17, .86, s * .08, .80); g.fill();
    oval(s * .37, .665, .15, .068, s * -.28, s > 0 ? black : white); oval(s * .36, .66, .095, .036, s * -.28, pink);
  }
  g.fillStyle = css(white); g.beginPath(); g.moveTo(-.22, .72); g.bezierCurveTo(-.12, .84, .12, .84, .22, .72); g.bezierCurveTo(.27, .58, .19, .44, .20, .28); g.bezierCurveTo(.2, .1, -.2, .1, -.20, .28); g.bezierCurveTo(-.19, .44, -.27, .58, -.22, .72); g.fill();
  g.save(); g.clip(); g.fillStyle = css(black); g.beginPath(); g.moveTo(.05, .9); g.bezierCurveTo(.02, .7, .07, .62, .06, .52); g.bezierCurveTo(.08, .40, .2, .42, .3, .44); g.lineTo(.4, .9); g.fill(); g.restore();
  oval(0, .235, .235, .155, 0, pink); for (const s of [-1, 1]) { oval(s * .09, .27, .03, .042, s * .3, [176, 92, 96]); oval(s * .125, .575, .036, .046, 0, s > 0 ? white : black); oval(s * .125 + (s > 0 ? 0 : .01), .575 + (s > 0 ? -.004 : .014), s > 0 ? .024 : .011, s > 0 ? .032 : .013, 0, s > 0 ? black : white); } oval(.133, .588, .009, .011, 0, white);
  g.strokeStyle = css([176, 92, 96]); g.lineWidth = .014; g.lineCap = "round"; g.beginPath(); g.arc(0, .215, .085, Math.PI * 1.2, Math.PI * 1.8); g.stroke();
  g.restore();
}

// ---------------------------------------------------------------- the carton, in light

const CODE = `
  uniform sampler2D tex; uniform float yaw, pop, tilt, swing, round_, hop, squash, cx, cy, zoom, wide, high, bare;
  const float HALF = 1.34, TALL = 1.95, SUN = 1.03, DISC = .27;
  float seen;   // 0 card, 1 cap, 2 disc, 3 wire
  mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float brick(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
  float drum(vec3 p, float h, float r, float e) { vec2 d = abs(vec2(length(p.xy), p.z)) - vec2(r, h) + e; return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - e; }
  float carton(vec3 p) {
    float body = brick(p - vec3(0, .72, 0), vec3(.5, .72, .42), .018), up = p.y - 1.44, z = abs(p.z);
    vec2 n = normalize(vec2(.42, .40));                                                          // the slope of the roof
    float slope = dot(vec2(up, z - .42), n), core = max(max(slope, -up - .02), abs(p.x) - .485 + up * .55 * clamp(1. - z * 1.6, 0., 1.));
    float flap = max(max(abs(slope + .008) - .010, abs(p.x) - .5), max(-up, up - .405));
    float fin = brick(p - vec3(0, 1.915, 0), vec3(.5, .085, .016), .008);
    return min(min(body, max(core, up - .4)), min(flap, fin));
  }
  float can(vec3 p) {
    float r = length(p.xz), y = p.y; vec2 d = abs(vec2(r, y - .74)) - vec2(.47, .74) + .05; float tin = min(max(d.x, d.y), 0.) + length(max(d, 0.)) - .05;
    float neck = max(r - mix(.44, .17, smoothstep(1.44, 1.84, y)), max(1.4 - y, y - 1.84)) * .72; return min(tin, neck);
  }
  float map(vec3 p) {
    p.y -= hop; p.y /= 1. - squash; p.xz *= 1. + squash * .5; p.xz = turn(yaw) * p.xz;
    float d = round_ < .01 ? carton(p) : round_ > .99 ? can(p) : mix(carton(p), can(p), round_) * .8; seen = 0.;
    // The cap: on the slope of the roof, or on top of the neck.
    float onto = clamp(round_, 0., 1.); vec3 a = p - mix(vec3(0, 1.655, .235), vec3(0, 1.88, 0), onto); a.yz = turn(mix(-.76, -1.5708, onto)) * a.yz;
    float grip = .0035 * sin(atan(a.y, a.x) * 34.), cap = drum(a, .055, .115 + grip, .014); if (cap < d) { d = cap; seen = 1.; }
    if (pop > .004) {
      float far = .43 + .50 * pop, front = mix(.42, .47, round_) ; vec3 q = p - vec3(0, SUN, far); q.y -= tilt * .22; q.x -= swing * .2; q.yz = turn(-tilt) * q.yz; q.xz = turn(swing) * q.xz;
      float disc = drum(q, .022, DISC, .01); if (disc < d) { d = disc; seen = 2.; }
      float along = clamp((p.z - front + .1) / max(far - front + .1, .01), 0., 1.); vec2 mid = vec2(swing * .2, tilt * .22) * along * along; vec2 r = p.xy - vec2(0, SUN) - mid; float turns = 5., a2 = atan(r.y, r.x) / 6.28318, step_ = (far - front + .1) / turns, z = p.z - front + .1 - a2 * step_; z -= step_ * clamp(floor(z / step_ + .5), 0., turns - 1.);
      float wire = (length(vec2(length(r) - .10, z)) - .013) * .6; if (wire < d) { d = wire; seen = 3.; }
    }
    return d;
  }
  vec3 normal(vec3 p) { vec2 e = vec2(.0012, -.0012); return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx)); }
  float shadow(vec3 p, vec3 l) { float s = 1., t = .02 + .03 * hash(p.xz * 91.7); for (int i = 0; i < 56; i++) { float d = map(p + l * t); s = min(s, 7. * d / t); t += clamp(d * .6, .012, .11) * (.6 + .8 * hash(p.xz * 37. + float(i))); if (s < .01 || t > 3.2) break; } s = clamp(s, 0., 1.); return s * s * (3. - 2. * s); }
  vec3 art(vec3 p, vec3 n) {
    p.y -= hop; p.y /= 1. - squash; p.xz *= 1. + squash * .5; p.xz = turn(yaw) * p.xz; n.xz = turn(yaw) * n.xz;
    float s, k = clamp(round_, 0., 1.), flat_; if (abs(n.x) > abs(n.z) && p.y < 1.45 || p.y >= 1.45 && abs(n.x) > .75) flat_ = sign(p.x) * (.5 + .42 - p.z); else flat_ = p.x * (n.z < 0. ? -1. : 1.);   // the back reads as the front does
    float curve = atan(p.x, p.z) * .47 * .92; s = mix(flat_, curve, k); return pow(texture(tex, vec2((s + HALF) / (HALF * 2. + .7), 1. - clamp(p.y, .002, TALL) / TALL)).rgb, vec3(2.2));
  }
  float edge;   // how close this point came to an outline
  vec3 shade(vec2 at) {
    vec2 px = (at * vec2(wide, high) - vec2(cx, cy)) / zoom; vec3 ro = vec3(0, 1.75, 6.4), look = normalize(vec3(0, .98, 0) - ro), side = normalize(cross(look, vec3(0, 1, 0))), up = cross(side, look);
    vec3 rd = normalize(look * 6.4 + side * px.x - up * px.y), l = normalize(vec3(-.50, .86, 1.02));
    // A studio of coloured paper: floor and wall are one sweep.
    vec3 ground = vec3(.80, .505, .42); float lamp = 1.12 - .30 * length((at - vec2(.30, .42)) * vec2(1.05, .85)); vec3 back = ground * lamp;
    float hit = -1., near = 1e3, t = 0.; vec3 oc = ro - vec3(0, .98, .15); float b = dot(oc, rd), disk = b * b - dot(oc, oc) + 1.75 * 1.75;
    if (disk > 0.) { t = -b - sqrt(disk); float end = -b + sqrt(disk); for (int i = 0; i < 76; i++) { float d = map(ro + rd * t); near = min(near, d); if (d < .0011) { hit = t; break; } t += d * .92; if (t > end) break; } }
    float tf = -ro.y / rd.y; vec3 f = ro + rd * tf; float reach = length(f.xz - vec2(.55, -.4));
    if (tf > 0. && reach < 2.6 && bare < .5) { float s = shadow(f + vec3(0, .002, 0), l), ao = clamp(map(f + vec3(0, .16, 0)) / .16, 0., 1.), fade = smoothstep(2.6, 1.3, reach) * clamp(1. - hop * 1.1, 0., 1.); back *= mix(vec3(1), mix(vec3(.56, .43, .47), vec3(1), s), fade * .92) * mix(1., .62 + .38 * ao, fade); }
    vec3 c = back;
    if (hit > 0.) {
      vec3 p = ro + rd * hit; map(p); float what = seen; vec3 n = normal(p); vec3 paint = what < .5 ? art(p, n) : what < 1.5 ? vec3(.93, .86, .74) : what < 2.5 ? vec3(1., .87, .66) : vec3(.62, .64, .68);
      float sun = max(dot(n, l), 0.) * shadow(p + n * .012, l), sky = .5 + .5 * n.y, ao = clamp(map(p + n * .1) / .1, 0., 1.) * .55 + .45; vec3 r = reflect(rd, n);
      vec3 bounce = ground * (.30 * clamp(.6 - .5 * n.y, 0., 1.) * exp(-p.y * .9) + .10); float rim = pow(1. - max(dot(-rd, n), 0.), 4.);
      float box = smoothstep(.0, .12, r.y - .12) * smoothstep(.95, .6, r.y) * smoothstep(-.95, -.8, r.x) * smoothstep(-.35, -.52, r.x);     // a tall softbox to the left
      c = paint * (vec3(1., .965, .91) * sun * 1.10 + vec3(.36, .38, .45) * sky * ao + bounce * ao) + box * (what > 2.5 ? .9 : .10) + rim * .10 * ao; if (what > 2.5) c += pow(max(dot(r, l), 0.), 18.) * .8;
      edge = max(edge, step(dot(-rd, n), .2));
    } else if (near < .006) edge = 1.;
    c = c * (1. + c * .10) / (1. + c * .28); return pow(max(c, 0.), vec3(1. / 2.2));
  }
  // Four looks at a point where something changes, one everywhere else.
  void main() {
    edge = 0.; vec3 c = shade(at); if (edge > .5 || fwidth(c.r) + fwidth(c.g) + fwidth(c.b) > .07) { vec2 e = 1. / vec2(wide, high); c = (shade(at + e * vec2(.125, .375)) + shade(at + e * vec2(-.125, -.375)) + shade(at + e * vec2(.375, -.125)) + shade(at + e * vec2(-.375, .125))) / 4.; }
    colour = vec4(c + (hash(at * vec2(wide, high) + fract(yaw) * 77.) - .5) * .010, 1);
  }`;
const studio = document.getElementById("studio"), film = stage.shader(studio, CODE);
const tiny = document.createElement("canvas"); tiny.width = 420; tiny.height = 470; const small = stage.shader(tiny, CODE);
const shot = (paintIt, now, how) => paintIt({ tex: strip.canvas, yaw: how.yaw, pop: Math.max(0, now.pop), tilt: how.tilt ?? 0, swing: how.swing ?? 0, round_: now.round, hop: how.hop ?? 0, squash: how.squash ?? 0, cx: how.cx, cy: how.cy, zoom: how.zoom, wide: how.wide, high: how.high, bare: 0 });
const thumbs = [];
function versions() { for (let n = 1; n <= 8; n++) { label(strip, LOOK[n]); shot(small, LOOK[n], { yaw: -.42, tilt: -.1, cx: 200, cy: 236, zoom: 178, wide: 420, high: 470 }); const c = sheet(420, 470); c.drawImage(tiny, 0, 0); thumbs[n] = c.canvas; } }

// ---------------------------------------------------------------- the talk beside it

const g = document.getElementById("talk").getContext("2d"), INK = [40, 22, 26];
const font = (size, weight = 500, face = "Talk") => `${weight} ${size}px ${face}`;
function avatar(who, x, y, r, a = 1) { g.fillStyle = css(PEOPLE[who], a); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = css([255, 255, 255], a); g.font = font(r * 1.05, 650); g.textAlign = "center"; g.fillText(who[0], x, y + r * .37); g.textAlign = "left"; }
const X = 1090, FLOOR = 640, GAP = 172, SIZE = 50;
function bubble(s, y, p, a) {
  if (a <= .01) return; g.save(); g.globalAlpha = a * clamp(p * 2); g.font = font(SIZE); g.letterSpacing = "-.6px"; const w = g.measureText(s.text).width + 68, mine = s.who === "Ida";
  g.translate(X, y + 60); g.scale(mix(.8, 1, p), mix(.8, 1, p)); g.translate(-X, -y - 60);
  avatar(s.who, X, y + 46, 34); g.shadowColor = "rgba(90,30,20,.20)"; g.shadowBlur = 34; g.shadowOffsetY = 12; g.fillStyle = mine ? css(PEOPLE.Ida) : "#fff"; g.beginPath(); g.roundRect(X + 56, y, w, 96, [34, 34, 34, 10]); g.fill(); g.shadowColor = "transparent";
  g.fillStyle = mine ? "#fff" : css(INK); g.font = font(SIZE); g.letterSpacing = "-.6px"; g.fillText(s.text, X + 90, y + 65); g.restore();
}
function talk(t) {
  const gone = soft((t - T.all) / .5); if (gone >= 1) return;
  let above = 0; for (let i = SAID.length - 1; i >= 0; i--) { const s = SAID[i]; if (t < s.at) continue; const p = spring((t - s.at - .09) * 1.7, 8, 7), y = FLOOR - above * GAP, a = clamp(1 - (above - .9) * .62) ; bubble(s, y, p, Math.min(1, a) * (1 - gone)); above += settle((t - s.at) * 5); if (above > 2.6) break; }
}
// Which version this is, and all there were so far.
function shelf(t) {
  const v = versionAt(t), full = soft((t - T.all) / 1), out = soft((t - T.name + .1) / .5); if (out >= 1) return;
  g.save(); g.globalAlpha = 1 - out;
  const head = 1 - ramp(t, T.all, T.all + .22); if (head > 0) { g.globalAlpha = head; g.fillStyle = css(INK); g.font = font(48, 640); g.letterSpacing = "-1px"; g.fillText("Olga’s oat drink", 120, 112); const w = g.measureText("Olga’s oat drink").width; g.fillStyle = css(INK, .62); g.font = font(48, 500); g.fillText(`Version ${v}`, 120 + w + 22, 112); g.globalAlpha = 1 - out; }
  const made = [[1, -9], ...MADE];
  made.forEach(([n, at], i) => {
    const p = spring((t - at) * 1.5, 8, 6.5); if (t < at) return;
    const a = { x: X - 34 + i * 88, y: 886, w: 76 }, b = { x: 120 + (i % 8) * 214, y: 480, w: 186 }, q = soft((t - T.all - i * .03) / .85), x = mix(a.x, b.x, q), w = mix(a.w, b.w, q), h = w * 470 / 420, y = mix(a.y, b.y, q), on = n === v;
    g.save(); g.globalAlpha *= clamp(p * 2); g.translate(x + w / 2, y + h / 2); g.scale(mix(.6, 1, p), mix(.6, 1, p)); g.translate(-x - w / 2, -y - h / 2); g.beginPath(); g.roundRect(x, y, w, h, w * .16); g.save(); g.clip(); g.drawImage(thumbs[n], x, y, w, h); g.restore();
    g.lineWidth = on ? mix(5, 8, q) : 2; g.strokeStyle = on ? css(blend(INK, [30, 140, 84], ramp(t, T.tick, T.tick + .12))) : "rgba(255,255,255,.55)"; g.stroke();
    if (q > .01) { g.globalAlpha *= q; g.fillStyle = css(INK); g.font = font(34, 560); g.textAlign = "center"; g.fillText(n, x + w / 2, y + h + 52); }
    g.restore();
    if (n === 1 && t > T.tick) { const s = spring((t - T.tick) * 1.6, 9, 6), cx = x + w - 6, cy = y + 6; g.save(); g.translate(cx, cy); g.scale(s, s); g.fillStyle = css([30, 140, 84]); g.beginPath(); g.arc(0, 0, 36, 0, TAU); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 8; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(-14, 1); g.lineTo(-4, 12); g.lineTo(15, -11); g.stroke(); g.restore(); }
  });
  if (full > 0) { g.globalAlpha = soft((t - T.all - .45) / .4) * (1 - out); g.fillStyle = css(INK); g.font = font(60, 640); g.letterSpacing = "-1.2px"; g.fillText("Olga’s oat drink", 120, 342); g.font = font(40, 500); g.letterSpacing = "-.4px"; g.textAlign = "right"; g.fillStyle = css(INK, .7); g.fillText(t < T.tick ? "8 versions" : "Version 1 approved", 1804, 340); g.textAlign = "left"; }
  g.restore();
}
function end(t) {
  if (t < T.name) return; const text = "Nevertheless.", size = 210; g.save(); g.font = font(size, 800, "Label"); g.letterSpacing = "-7px"; const w = g.measureText(text).width; let x = (W - w) / 2;
  [...text].forEach((c, i) => { const p = spring((t - T.name - .12 - i * .028) * 1.5, 8, 7); g.globalAlpha = clamp(p * 2); g.fillStyle = css(INK); g.fillText(c, x, 540 + (1 - p) * 70); x += g.measureText(c).width; });
  const p = settle((t - T.name - .7) * 3); g.globalAlpha = p; g.font = font(58, 500); g.letterSpacing = "-.8px"; g.textAlign = "center"; g.fillStyle = css(INK, .82); g.fillText("Every version, kept.", W / 2, 654); g.restore();
  // And then he is typing again.
  if (t > T.types) { const p = spring((t - T.types) * 1.7, 8, 7), done = t > T.tiny, w = done ? mix(150, 0, 0) : 150, s = { who: "Martin", text: "One tiny thing." }; g.save(); g.translate(-420, 0); if (done) bubble(s, 800, 1, 1); else { g.globalAlpha = clamp(p * 2); avatar("Martin", X, 846, 34); g.shadowColor = "rgba(90,30,20,.20)"; g.shadowBlur = 34; g.shadowOffsetY = 12; g.fillStyle = "#fff"; g.beginPath(); g.roundRect(X + 56, 800, w, 96, [34, 34, 34, 10]); g.fill(); g.shadowColor = "transparent"; for (let i = 0; i < 3; i++) { g.fillStyle = css(INK, .55); g.beginPath(); g.arc(X + 56 + 47 + i * 28, 848 - 8 * Math.max(0, Math.sin((t - T.types) * 9 - i)), 8, 0, TAU); g.fill(); } } g.restore(); }
}

// ---------------------------------------------------------------- every frame

let ready = false;
stage.draw(async (t) => {
  if (!ready) { await Promise.all(["800 90px Label", "600 90px Label", "500 40px Talk", "640 40px Talk"].map((f) => document.fonts.load(f))); versions(); ready = true; }
  const now = lookAt(t); label(strip, now);
  // It flinches at every change: a small hop, a squash and a turn that swings back.
  let yaw = -.42 + .05 * Math.sin(t * .7), hop = 0, squash = 0, tilt = 0, swing = 0;
  if (t < T.back) for (const [n, at] of MADE) { const x = t - at; if (x > -.14 && x < 2) { squash += .035 * soft((x + .14) / .14) * Math.exp(-9 * Math.max(0, x)) * Math.cos(26 * Math.max(0, x)); hop += x > 0 && x < .32 ? .09 * Math.sin(Math.PI * x / .32) : 0; yaw += x > 0 ? (n % 2 ? .22 : -.16) * Math.exp(-3.2 * x) * Math.sin(7 * x) : 0; } }
  else yaw += -TAU * 2 * (soft((t - T.back) / (T.first - T.back + .5)));
  if (now.pop > 0) { const x = Math.max(0, t - MADE[3][1]), again = MADE.slice(4).reduce((s, [, at]) => t > at ? s + Math.exp(-2.6 * (t - at)) * Math.sin(13 * (t - at)) : s, 0); tilt = .5 * Math.exp(-1.5 * x) * Math.sin(12 * x) + .16 * again - .05; swing = .32 * Math.exp(-1.3 * x) * Math.sin(8.4 * x) + .14 * again; }
  const leave = soft((t - T.all) / .8); hop += leave * 3.2;
  shot(film, now, { yaw, tilt, swing, hop, squash, cx: 590, cy: 588, zoom: 366, wide: W, high: H });
  g.clearRect(0, 0, W, H); talk(t); shelf(t); end(t);
});

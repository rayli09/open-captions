// The game, two letters to a move as in an SGF file: column, row. Black begins, and takes what has no way out.
const GAME = "pdeddcodqeeedeogpcpfcdrceccfgckfgdohqfccqdbcddqhmqpplpnddkhnqkmedfnppqreomrilormkpfpmmdnkkrocnnlqlhpindoipklpkeflkjpfkhlgqhofonngkjnckbmcmnmcphmeqjmnqbojkopqqllcqjlclkngpepflplpmdlmpjomldmilonqoolmkjgjqnomndpqpfeiolcikhcgmbedqcgekpelqrfglpbiqqcnkkieoegcogifqmgokoboqrdgoghqmihkqbdhkocfnoeimkbpocbelcemojdqndblmhbkmdhemrgfmgfpnbilnidgnmbenmhoohghqoiko";
const SAYS = [[17.0, 21.5, "Take both ends of life, and what is left is “if”."], [25.4, 99, "Take that too, and the board still says “life”."]];
const FONT = "Hoefler Text", FIRST = .9, FULL = 11.9, ENDS = [13.3, 14.3, 15.2, 21.9, 22.5, 23.2, 23.8];       // the first move, the word complete, and the last seven moves one by one
const RAYS = 26;       // to a pixel: more is smoother and slower

// ---- The game, played by the rules ----
const S = 19, STEP = 23.7 / 22, moves = GAME.match(/../g).map((m) => (m.charCodeAt(1) - 97) * S + m.charCodeAt(0) - 97), many = moves.length - ENDS.length;
const near = (p) => [[p % S > 0, p - 1], [p % S < S - 1, p + 1], [p >= S, p - S], [p < S * (S - 1), p + S]].filter(([on]) => on).map(([, q]) => q);
// Slow at first, then faster and faster.
const gaps = Array.from({ length: many - 1 }, (_, i) => .006 + .56 / (1 + i / 6)), sum = gaps.reduce((a, b) => a + b), when = [FIRST]; gaps.forEach((g) => when.push(when.at(-1) + g * (FULL - FIRST) / sum)); when.push(...ENDS);
const FALL = .13, stones = [], taken = []; {
  const board = Array(S * S).fill(null);
  moves.forEach((p, i) => {
    if (board[p]) throw new Error(`move ${i + 1} is on a stone`);
    const me = board[p] = { p, colour: i % 2 ? 2 : 1, from: when[i], to: Infinity, i }; stones.push(me);
    const group = (q) => { const all = new Set([q]), todo = [q]; let free = 0; while (todo.length) for (const r of near(todo.pop())) if (!board[r]) free++; else if (board[r].colour === board[q].colour && !all.has(r)) { all.add(r); todo.push(r); } return { all: [...all], free }; };
    for (const q of near(p)) if (board[q] && board[q].colour !== me.colour) { const g = group(q); if (!g.free) { g.all.sort((a, b) => b % S - a % S || a - b).forEach((r, k) => { board[r].to = when[i] + .3 + k * .055; board[r] = null; }); taken.push({ at: when[i], many: g.all.length }); } }
    if (!group(p).free) throw new Error(`move ${i + 1} has no way out`);
  });
}
// Nobody puts a stone down exactly on the point.
const chance = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
stones.forEach((s) => { s.nudge = [(chance(s.i * 3) - .5) * .04, (chance(s.i * 3 + 1) - .5) * .09]; s.at = [s.p % S - 9 + s.nudge[0], (Math.floor(s.p / S) - 9) * STEP + s.nudge[1]]; s.turn = chance(s.i * 3 + 2) * 6.28; });

// ---- The words on the front of the board ----
const ink = Object.assign(document.createElement("canvas"), { width: 2400, height: 400 }), MOST = 32;
const paint = stage.shader(document.getElementById("picture"), `
    const int RAYS = ${RAYS}, MOST = ${MOST}; const float R = .476, H = .205, STEP = ${STEP.toFixed(6)}, PI = 3.14159265;
    uniform vec4 lying[91], nudge[181], moving[MOST], speed[MOST], lean[MOST]; uniform float moves, written, clock, wide, open, focus; uniform vec3 eye, look, eyeSpeed, lookSpeed; uniform sampler2D ink;
    const vec3 LO = vec3(-9.64, -10.33, -6.9), HI = vec3(9.64, 10.33, 0), SUN = normalize(vec3(-.74, .30, .60)), WINDOW = normalize(vec3(-.35, -.75, .62));
    float seed; float random() { seed = fract(seed * 1.6180339887 + .137); return fract(sin(seed * 9137.31 + 1.7) * 43758.5453); }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float cloud(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .27 + noise(p * 4.3 + 3.) * .15 + noise(p * 9.1) * .08; }
    vec3 somewhere() { float z = random() * 2. - 1., a = random() * 2. * PI; return vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z); }

    // A stone is a flattened ball. a is the way its flat side looks.
    float stone(vec3 o, vec3 d, vec3 c, vec3 a, out vec3 n) {
      const float K = R / H - 1.; vec3 q = o - c; q += a * dot(q, a) * K; d += a * dot(d, a) * K; float e = dot(d, d), b = dot(q, d), k = b * b - e * (dot(q, q) - R * R); if (k < 0.) return 1e9;
      float s = (-b - sqrt(k)) / e; if (s < .001) return 1e9; n = q + d * s; n = normalize(n + a * dot(n, a) * K); return s;
    }
    float at19(ivec2 c) { int i = c.y * 19 + c.x; return lying[i >> 2][i & 3]; }
    // What a ray meets first: 1 black, 2 white, 3 the board, 5 the floor, 0 nothing.
    float when;
    float trace(vec3 o, vec3 d, out int what, out vec3 n, out vec3 seat) {
      float best = 1e9, s; what = 0; vec3 m; seat = vec3(0);
      vec3 a = (LO - o) / d, b = (HI - o) / d, i0 = min(a, b), i1 = max(a, b); float in_ = max(i0.x, max(i0.y, i0.z)), out_ = min(i1.x, min(i1.y, i1.z));
      if (in_ < out_ && in_ > .001) { best = in_; what = 3; n = -sign(d) * step(vec3(in_), i0); }
      if (d.z < 0.) { s = (-11. - o.z) / d.z; if (s < best && s > .001) { best = s; what = 5; n = vec3(0, 0, 1); } }
      // Stones that lie: walk from field to field, only as long as the ray is no higher than a stone.
      const float TALL = 2. * H; float from = d.z < 0. ? max(0., (TALL - o.z) / d.z) : 0., to = d.z < 0. ? -o.z / d.z : (TALL - o.z) / d.z;
      if (o.z > -.001 && !(o.z > TALL && d.z >= 0.)) {
        vec2 g = vec2(o.x, o.y / STEP) + 9.5, v = vec2(d.x, d.y / STEP), p = g + v * (from + 1e-4), cell = floor(p), side = sign(v), next = (cell + max(side, 0.) - g) / v, each = abs(1. / v); float now = from;
        for (int k = 0; k < 9; k++) {
          if (now > min(to, best)) break; ivec2 c = ivec2(cell);
          if (c.x >= 0 && c.y >= 0 && c.x < 19 && c.y < 19) { float colour = at19(c); if (colour > .5) { int i = c.y * 19 + c.x; vec4 w = nudge[i >> 1]; vec2 q = (i & 1) == 0 ? w.xy : w.zw; vec3 at_ = vec3(float(c.x) - 9. + q.x, (float(c.y) - 9.) * STEP + q.y, H); s = stone(o, d, at_, vec3(0, 0, 1), m); if (s < best) { best = s; n = m; what = int(colour + .5); seat = at_; } } }
          if (next.x < next.y) { now = next.x; next.x += each.x; cell.x += side.x; } else { now = next.y; next.y += each.y; cell.y += side.y; }
        }
      }
      for (int i = 0; i < MOST; i++) { if (float(i) >= moves) break; vec3 at_ = moving[i].xyz + speed[i].xyz * when; s = stone(o, d, at_, lean[i].xyz, m); if (s < best) { best = s; n = m; what = int(moving[i].w + .5); seat = at_; } }
      return best;
    }
    // The room: dim and warm, with a large paper window at the back on the left.
    vec3 room(vec3 d, float sharp) {
      vec3 c = mix(vec3(.10, .075, .05), vec3(.42, .38, .33), smoothstep(-.3, .9, d.z)); float k = dot(d, WINDOW);
      if (sharp > .5) { vec3 x = normalize(cross(vec3(0, 0, 1), WINDOW)), y = cross(WINDOW, x); vec2 q = vec2(dot(d, x), dot(d, y)) / max(k, .01); vec2 e = smoothstep(vec2(.62, .46), vec2(.54, .38), abs(q)); vec2 bars = smoothstep(.0, .05, abs(fract(q * vec2(2.4, 2.4) + .5) - .5)); if (k > 0.) c += vec3(2.7, 2.85, 2.9) * e.x * e.y * (.25 + .75 * bars.x * bars.y); }
      else c += vec3(1.05, 1.1, 1.12) * pow(max(k, 0.), 3.);
      return c;
    }
    // The sun comes through a garden: leaves far away, so their shadows are soft, and they move a little.
    float garden(vec3 p) {
      vec3 x = normalize(cross(vec3(0, 0, 1), SUN)), y = cross(SUN, x); vec2 q = vec2(dot(p, x), dot(p, y)); q += .22 * vec2(sin(clock * .7 + q.y * .3), sin(clock * .53 + q.x * .2));
      float leaves = smoothstep(.34, .60, cloud(q * .17 + vec2(3.1, 8.4)) + .10 * (noise(q * 1.3 + 4.) - .5)); return mix(.30, 1., leaves);
    }
    vec3 wood(vec3 p, vec3 n) {
      // Years of growth round a heart that lies far to the right: straight lines on top, slow curves at the front.
      vec2 q = p.xz - vec2(34., -13.); float ring = length(q) + .25 * (noise(vec2(p.y * .12, p.x * .25)) - .5) + .05 * noise(vec2(p.y * .9, p.x * 1.4)), year = ring * 5.2, y = fract(year), which = floor(year);
      float late = smoothstep(.25, .93, y) * smoothstep(1., .95, y); vec3 c = mix(vec3(.53, .285, .085), vec3(.36, .165, .042), late * (.35 + .5 * hash(vec2(which, 3.))));
      c *= .93 + .12 * noise(vec2(ring * .7, p.y * .05)); vec2 f = abs(n.z) > .5 ? vec2(p.x * 38., p.y * 1.7) : abs(n.y) > .5 ? p.xz * 26. : vec2(p.z * 38., p.y * 1.7); c *= .95 + .1 * noise(f); if (abs(n.z) < .5) c *= .86;
      return c;
    }
    void main() {
      vec3 total = vec3(0);
      for (int ray = 0; ray < RAYS; ray++) {
        seed = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + float(ray) * 3.71) * 43758.5453); when = (float(ray) + random()) / float(RAYS);
        vec3 from = eye + eyeSpeed * when, ahead = normalize(look + lookSpeed * when - from), side = normalize(cross(ahead, vec3(0, 0, 1))), up = cross(side, ahead), right = -side;       // x to the right, y towards us: a mirrored room
        vec2 jitter = vec2(fract(float(ray) * .7548777 + .5), fract(float(ray) * .5698403 + .5)), px = (at * vec2(1920, 1080) + (jitter - .5) * 1.25 - vec2(960, 540)) / 540. * wide;
        vec3 d = normalize(ahead + right * px.x - up * px.y), o = from; vec3 sharp = o + d * focus / dot(d, ahead); float turn = random() * 2. * PI; o += (right * cos(turn) + up * sin(turn)) * sqrt(random()) * open; d = normalize(sharp - o);
        vec3 n, m, u, seat; int what, h; float s = trace(o, d, what, n, seat); if (what == 0) { total += room(d, 0.) * .3; continue; }
        vec3 p = o + d * s, c, gloss = vec3(0); float rough = .3, shine = 0.;
        if (what == 1) { c = vec3(.013, .014, .017) * (.8 + .4 * noise(p.xy * 60.)); rough = .20; shine = .045; }
        else if (what == 2) { vec3 q = p - seat; float a = seat.x * 3.7 + seat.y * 5.1, line = dot(q.xy, vec2(cos(a), sin(a))); c = vec3(.84, .80, .72) * (.965 + .035 * sin(line * 120. + 9. * noise(q.xy * 3. + seat.xy))); rough = .11; shine = .05; }
        else if (what == 3) {
          c = wood(p, n); rough = .28; shine = .02;
          if (n.z > .5) { vec2 g = vec2(p.x, p.y / STEP); vec2 to = abs(g - floor(g + .5)) * vec2(1., STEP); bool in_ = all(lessThan(abs(g), vec2(9.023))); if (in_ && min(to.x, to.y) < .021) c = mix(c, vec3(.030, .019, .012), .86); vec2 dot_ = abs(abs(g) - vec2(6., 6.)); vec2 mid = min(dot_, abs(g)) * vec2(1., STEP); if (length(mid) < .092) c = vec3(.022, .016, .012); }
          else if (n.y > .5) { vec2 q = vec2((p.x + 9.) / 18., (-p.z - .55) / 3.); if (q.y > 0. && q.y < 1. && q.x > 0. && q.x < 1.) { float black = texture(ink, q).r * smoothstep(q.x * .8, q.x * .8 + .2, written); c = mix(c, vec3(.03, .018, .012), black * .94); } }
        } else {       // a straw mat with a dark border
          vec2 q = p.xy * vec2(7., 1.6); q.y += .5 * mod(floor(q.x), 2.); c = vec3(.105, .102, .050) * (.8 + .25 * smoothstep(.5, .1, abs(fract(q.x) - .5))) * (.9 + .2 * hash(floor(q))) * (.9 + .2 * noise(p.xy * vec2(3., .2)));
          float edge = abs(p.x + 17.2); if (edge < 1.5) c = vec3(.012, .017, .028) * (.8 + .4 * noise(p.xy * 9.)); else c *= .5 + .5 * smoothstep(1.5, 1.9, edge); }
        p += n * .002; vec3 light = vec3(0);
        // The sun, as large as a hazy one is.
        vec3 l = normalize(SUN + somewhere() * .045); float bright = 0.; if (dot(n, l) > 0. || what == 2) { bright = trace(p + (what == 2 ? n * .02 : vec3(0)), l, h, m, u) > 1e8 ? (what == 5 ? .45 + .4 * garden(p) : garden(p)) : 0.; float k = max(0., dot(n, l)); if (what == 2) k = max(0., (dot(n, l) + .18) / 1.18); light += vec3(3.5, 2.75, 1.85) * k * bright; }
        // The room, or whatever stands in its way.
        vec3 e = normalize(n + somewhere() * .999); float far = trace(p, e, h, m, u); if (h == 0) light += room(e, 0.); else light += (h == 1 ? vec3(.02) : h == 2 ? vec3(.5, .47, .42) : h == 3 ? vec3(.34, .2, .08) * .9 : vec3(.05, .05, .03)) * .8;
        vec3 got = c * light;
        // Gloss: a blurred mirror of the window and of the stones next to it.
        if (shine > 0.) { vec3 f = normalize(reflect(d, normalize(n + somewhere() * rough * .5))); if (dot(f, n) > 0.) { float k = shine + (1. - shine) * pow(1. - max(0., -dot(n, d)), 5.) * (what == 3 ? .35 : .8); h = 0; if (what != 3) trace(p, f, h, m, u); got += k * (h == 0 ? room(f, 1.) : h == 2 ? vec3(.6, .56, .5) : h == 3 ? vec3(.4, .25, .1) : vec3(.03)); } vec3 half_ = normalize(SUN - d); got += bright * vec3(3.5, 2.75, 1.85) * shine * pow(max(0., dot(half_, n)), 2. / (rough * rough)) / (rough * rough) * .22; }
        total += min(got, vec3(5));
      }
      vec3 x = total / float(RAYS); vec2 q = at - .5; x *= 1. - .55 * dot(q, q); x *= 1.02; x = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); x = pow(clamp(x, 0., 1.), vec3(1. / 2.2)); x += (hash(gl_FragCoord.xy + fract(clock) * 91.) - .5) * .012; colour = vec4(x, 1);
    }`);

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); };
// Where the camera is: how far round, how high, how far off, what it looks at, how wide, how open.
const VIEWS = [
  { t: 0, round: -24, high: 21, far: 7.4, look: [5.9, -6.3, .15], wide: .27, open: .085 },
  { t: 2.4, round: -19, high: 27, far: 9.6, look: [5, -5.6, .1], wide: .27, open: .07 },
  { t: 10.4, round: 0, high: 72, far: 38, look: [0, 1.6, 0], wide: .27, open: .02 },
  { t: 16.0, round: 0, high: 56, far: 25, look: [0, 5.85, 0], wide: .27, open: .02 },
  { t: 29.5, round: 0, high: 53, far: 23.4, look: [0, 6.2, -.3], wide: .27, open: .02 },
];
const mix = (a, b, k) => Array.isArray(a) ? a.map((v, i) => mix(v, b[i], k)) : a + (b - a) * k;
const view = (t) => {       // a smooth line through all of them
  const n = VIEWS.length; let i = 0; while (i < n - 2 && t > VIEWS[i + 1].t) i++; const a = VIEWS[Math.max(0, i - 1)], b = VIEWS[i], c = VIEWS[i + 1], d = VIEWS[Math.min(n - 1, i + 2)], w = c.t - b.t, u = clamp((t - b.t) / w);
  const one = (g) => { const p = g(b), q = g(c), slope = (l, r) => { const x = (g(r) - g(l)) / (r.t - l.t); return x; }, m = (l, x, r) => { const s1 = l === x ? 0 : slope(l, x), s2 = x === r ? 0 : slope(x, r); return s1 * s2 <= 0 ? 0 : 2 * s1 * s2 / (s1 + s2); }, m0 = m(a, b, c) * w, m1 = m(b, c, d) * w; return p * (2 * u ** 3 - 3 * u * u + 1) + m0 * (u ** 3 - 2 * u * u + u) + q * (3 * u * u - 2 * u ** 3) + m1 * (u ** 3 - u * u); };
  return { round: one((v) => v.round) * Math.PI / 180, high: one((v) => v.high) * Math.PI / 180, far: Math.exp(one((v) => Math.log(v.far))), look: [0, 1, 2].map((k) => one((v) => v.look[k])), wide: one((v) => v.wide), open: one((v) => v.open) };
};
// A stone comes down, rocks a little and lies still; when it is taken it goes off to the right, to the bowl.
const AWAY = .7, REST = .45;
const place = (s, t) => {
  if (t < s.from) { const u = (s.from - t) / FALL; return { at: [s.at[0] + .25 * u, s.at[1] + .5 * u, .205 + 1.5 * u * (.35 + .65 * u)], tilt: .16 + .1 * u }; }
  if (t < s.to) { const u = t - s.from; return { at: [...s.at, .205 + Math.abs(.03 * Math.exp(-u * 9) * Math.sin(u * 42))], tilt: .11 * Math.exp(-u * 8) * Math.cos(u * 42) }; }
  const u = (t - s.to) / AWAY; return { at: [s.at[0] + 24 * u ** 2.2, s.at[1] + 2 * u * u, .205 + 5.5 * u ** .85], tilt: 1.1 * u };
};
stage.draw((t) => {
  const seen = (v) => [v.look[0] + v.far * Math.cos(v.high) * Math.sin(v.round), v.look[1] + v.far * Math.cos(v.high) * Math.cos(v.round), v.look[2] + v.far * Math.sin(v.high)];
  const v = view(t), soon = view(t + .5 / stage.fps), eye = seen(v), way = (a, b) => b.map((x, k) => x - a[k]);
  const lying = new Array(364).fill(0), nudge = new Array(724).fill(0), move = [];
  for (const s of stones) { if (t < s.from - FALL || t > s.to + AWAY) continue; if (t < s.from + REST || t > s.to) move.push(s); else { lying[s.p] = s.colour; nudge[s.p * 2] = s.nudge[0]; nudge[s.p * 2 + 1] = s.nudge[1]; } }
  while (move.length > MOST) { const s = move.shift(); lying[s.p] = s.colour; nudge[s.p * 2] = s.nudge[0]; nudge[s.p * 2 + 1] = s.nudge[1]; }
  const pad = (l) => [...l, ...new Array(MOST * 4 - l.length).fill(0)], now = move.map((s) => place(s, t)), then = move.map((s) => place(s, t + .5 / stage.fps));
  const said = SAYS.find(([a, b]) => t >= a && t < b + .5), c = ink.getContext("2d"); c.fillStyle = "#000"; c.fillRect(0, 0, 2400, 400);
  if (said) { c.fillStyle = "#fff"; c.globalAlpha = 1 - soft(t, said[1], said[1] + .5); c.textAlign = "center"; c.font = `100px ${FONT}`; c.font = `${Math.min(140, 100 * 2320 / c.measureText(said[2]).width)}px ${FONT}`; c.setTransform(1, 0, 0, 1.4, 0, 0); c.fillText(said[2], 1200, 150); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; if (t < said[1]) stage.says(said[2]); }
  paint({ lying, nudge, moves: move.length, moving: pad(move.flatMap((s, i) => [...now[i].at, s.colour])), speed: pad(now.flatMap((p, i) => [...p.at.map((x, k) => then[i].at[k] - x), 0])), lean: pad(now.flatMap((p, i) => [Math.sin(p.tilt) * Math.cos(move[i].turn), Math.sin(p.tilt) * Math.sin(move[i].turn), Math.cos(p.tilt), 0])), written: said ? (t - said[0]) / 1.5 : 0, clock: t, wide: v.wide, open: v.open, focus: v.far, eye, look: v.look, eyeSpeed: way(eye, seen(soon)), lookSpeed: way(v.look, soon.look), ink });
});

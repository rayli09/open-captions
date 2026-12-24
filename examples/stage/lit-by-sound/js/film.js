// ---------------------------------------------------------------- what is heard, and when

const END = 45;
const HUM = [0, 23.6], AGAIN = 42.6;                                // the fridge
const DRIPS = [2.6, 4.4, 6.2, 8, 9.8, 11.6, 13.4, 17, 18.8, 20.6, 22.4, 25.8, 27.4, 29, 30.6, 32.2];
                                                                    // (no drop at 15.2: nobody hears it under the train)
const BEAT = .42, TUNE = [[0, 0, 2], [2, 2, 1], [3, 4, 2], [5, 5, 1], [6, 4, 2], [8, 2, 1], [9, 1, 2]];  // beat, step of the scale, length
const TAKES = [{ at: 5.4, wrong: 6 }, { at: 11, wrong: 6 }];         // the same bars again, and the same wrong note
const TRAIN = [12.9, 16.3];
const NEAR = [25.4, 30.9];                                           // the camera goes up to the tap
const RAIN = 30, FULL = 37.5;
const MUM = [["Are", stage.cue("are")], ["you", stage.cue("you")], ["still", stage.cue("still")], ["up?", stage.cue("up")]];
const ME = [["Just", stage.cue("just")], ["thirsty.", stage.cue("thirsty")]];
const NIGHT = [["Good", stage.cue("good")], ["night,", stage.cue("night")], ["then.", stage.cue("then")]];

// What each sound is called. A name is shown once; after that its sound is enough.
const NAMES = [
  { on: "fridge", text: "[the fridge hums]", from: .3, to: 4.6 },
  { on: "tap", text: "[the tap drips]", from: 2.6, to: 6 },
  { on: "wall", text: "[next door, a piano]", from: 5.4, to: 9.6 },
  { on: "wall", text: "[the wrong note]", from: 9.75, to: 10.9 },
  { on: "wall", text: "[and again]", from: 11, to: 14.6 },
  { on: "door", text: "[Mum, from upstairs]", from: 17, to: 19.8 },
  { on: "me", text: "[you, whispering]", from: 20.2, to: 22.2 },
  { on: "fridge", text: "[the fridge stops]", from: 23.6, to: 25.4, quiet: true },
  { on: "wall", text: "[rain,", from: 35, to: END, line: 0 }, { on: "wall", text: "on everything]", from: 35.6, to: END, line: 1 },
  { on: "fridge", text: "[the fridge again]", from: 42.6, to: END },
];

// The light each sound gives.
const AMBER = [1, .52, .16], WATER = [.55, .86, 1], ROSE = [1, .42, .62], LAMP = [1, .74, .42], VOICE = [1, .86, .66], MINE = [.95, .97, 1], SILVER = [.62, .78, 1];

const W = 1920, H = 1080, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x;
const soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, ramp = (t, a, b) => clamp((t - a) / (b - a));
const chance = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- the kitchen, in metres

const WOOD = 1, PAINT = 2, PLASTER = 3, FLOOR = 4, ENAMEL = 5, CHINA = 6, CHROME = 7, FRAME = 8, HALL = 9, CARPET = 10, DARK = 11, PAPER = 12, WATERY = 13;
const WIN = { x: [-1.42, -.08], y: [1.13, 2.02] }, DOOR = { x: [1.62, 2.44], y: [0, 2.05] };
const GROUPS = [
  // [from, to, what it is made of, how round its edges are]
  [[[-4, -.2, -6], [4, 0, 7], FLOOR, 0], [[-4, 2.6, -.26], [4, 2.8, 7], PLASTER, 0], [[1.2, 2.6, -2.5], [4, 2.8, -.26], PLASTER, 0], [[-2.9, 0, 0], [-2.7, 2.6, 7], PLASTER, 0], [[2.7, 0, 0], [2.9, 2.6, 7], PLASTER, 0], [[-4, 0, 6.6], [4, 2.6, 6.8], PLASTER, 0],
  [[-4, 0, -.26], [WIN.x[0], 2.6, 0], PLASTER, 0], [[WIN.x[0], 0, -.26], [WIN.x[1], WIN.y[0], 0], PLASTER, 0], [[WIN.x[0], WIN.y[1], -.26], [WIN.x[1], 2.6, 0], PLASTER, 0],
  [[WIN.x[1], 0, -.26], [DOOR.x[0], 2.6, 0], PLASTER, 0], [[DOOR.x[0], DOOR.y[1], -.26], [DOOR.x[1], 2.6, 0], PLASTER, 0], [[DOOR.x[1], 0, -.26], [4, 2.6, 0], PLASTER, 0]],
  // The window.
  [...[0, .4467, .8933, 1.34].map((x, i) => { const w = i % 3 ? .017 : .032; return [[WIN.x[0] + x - w, WIN.y[0], -.17], [WIN.x[0] + x + w, WIN.y[1], -.12], FRAME, .008]; }),
  ...[0, .55, .89].map((y, i) => { const w = i === 1 ? .017 : .036; return [[WIN.x[0], WIN.y[0] + y - w, -.168], [WIN.x[1], WIN.y[0] + y + w, -.122], FRAME, .008]; }),
  [[WIN.x[0] - .05, WIN.y[0] - .035, -.12], [WIN.x[1] + .05, WIN.y[0], .05], FRAME, .012]],
  // The door, open into the hall, and what is round it.
  [[[DOOR.x[0] - .1, 0, 0], [DOOR.x[0], DOOR.y[1] + .1, .028], FRAME, .01], [[DOOR.x[1], 0, 0], [DOOR.x[1] + .1, DOOR.y[1] + .1, .028], FRAME, .01], [[DOOR.x[0], DOOR.y[1], 0], [DOOR.x[1], DOOR.y[1] + .1, .028], FRAME, .01],
  [[DOOR.x[1] - .045, .01, -1.06], [DOOR.x[1] - .003, DOOR.y[1] - .01, -.25], PAINT, .006]],
  // A board along the foot of the wall.
  [[[.6, 0, 0], [DOOR.x[0] - .1, .13, .02], FRAME, .008], [[DOOR.x[1] + .1, 0, 0], [2.7, .13, .02], FRAME, .008]],
  // The hall: walls, and stairs going up to the right.
  [[[1.2, 0, -2.4], [1.3, 2.6, -.26], HALL, 0], [[1.2, 0, -2.5], [4, 2.6, -2.4], HALL, 0], [[3.4, 0, -2.4], [3.5, 2.6, -.26], HALL, 0],
  ...[0, 1, 2, 3, 4, 5].map((i) => [[1.72 + i * .25, i * .18, -2.38], [1.99 + i * .25 + (i === 5 ? 1 : 0), (i + 1) * .18, -1.5], CARPET, .015])],
  // Below the window.
  [[[-1.72, .885, 0], [-1.13, .925, .63], WOOD, .006], [[-.37, .885, 0], [.62, .925, .63], WOOD, .006], [[-1.13, .885, 0], [-.37, .925, .17], WOOD, .004],
  [[-1.7, .1, 0], [.6, .885, .55], DARK, 0], [[-1.68, 0, 0], [.58, .1, .5], DARK, 0],
  ...[[-1.697, -1.155], [-1.125, -.755], [-.745, -.375], [-.345, .125], [.135, .597]].map(([a, b], i) => [[a, .112, .55], [b, i === 1 || i === 2 ? .655 : .872, .575], PAINT, .005]),
  ...[[-1.697, -1.155, .872], [-1.125, -.755, .655], [-.745, -.375, .655], [-.345, .125, .872], [.135, .597, .872]].flatMap(([a, b, top]) => [[[a, .112, .575], [a + .055, top, .583], PAINT, .003], [[b - .055, .112, .575], [b, top, .583], PAINT, .003], [[a, .112, .575], [b, .167, .583], PAINT, .003], [[a, top - .055, .575], [b, top, .583], PAINT, .003]])],
  // The sink.
  [[[-1.12, .67, .16], [-.38, .7, .69], CHINA, .01], [[-1.12, .67, .645], [-.38, .94, .69], CHINA, .014], [[-1.12, .67, .16], [-.38, .94, .2], CHINA, .014], [[-1.12, .67, .16], [-1.08, .94, .69], CHINA, .014], [[-.42, .67, .16], [-.38, .94, .69], CHINA, .014],
  [[-1.09, .7, .19], [-.41, .84, .66], WATERY, 0]],
  // The chair.
  [[[.72, .43, .62], [1.14, .455, 1.04], WOOD, .012], ...[[.73, .63], [1.1, .63]].map(([x, z]) => [[x, 0, z], [x + .032, .95, z + .032], WOOD, .01]), ...[[.73, .995], [1.1, .995]].map(([x, z]) => [[x, 0, z], [x + .032, .43, z + .032], WOOD, .01]),
  [[.75, .84, .632], [1.12, .93, .655], WOOD, .01], [[.75, .62, .634], [1.12, .68, .653], WOOD, .01], [[.75, .2, .64], [1.12, .225, .655], WOOD, .006], [[.75, .2, 1.0], [1.12, .225, 1.015], WOOD, .006]],
  // A postcard on the fridge.
  [[[-2.1, 1.28, .664], [-1.96, 1.38, .666], PAPER, 0]],
];
// A ray that misses a group is done with all of it.
const BOXES = GROUPS.flat(), RUNS = []; for (const g of GROUPS) RUNS.push([RUNS.at(-1)?.[1] ?? 0, (RUNS.at(-1)?.[1] ?? 0) + g.length, ...[0, 1].map((side) => [0, 1, 2].map((k) => Math[side ? "max" : "min"](...g.map((box) => box[side][k]))))]);
const vec = (v) => `vec3(${v.map((x) => x.toFixed(4)).join()})`;
// The tap is a bent pipe: short straight pieces, one after the other.
const PIPE = [[-.75, .925, .11], ...Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1 - i / 12); return [-.75, 1.2 + .13 * Math.sin(a), .24 + .13 * Math.cos(a)]; }), [-.75, 1.14, .37]];
const MOUTH = [-.75, 1.14, .37], POOL = .84;
const RODS = [...PIPE.slice(1).map((p, i) => [PIPE[i], p, .0135]), [[-.75, 1.165, .37], [-.75, 1.14, .37], .017], [[-.92, .985, .11], [-.58, .985, .11], .014], [[-.92, .985, .11], [-.92, 1.03, .11], .012], [[-.58, .985, .11], [-.58, 1.03, .11], .012],
  [[-.965, 1.04, .11], [-.875, 1.04, .11], .009], [[-.92, 1.04, .065], [-.92, 1.04, .155], .009], [[-.625, 1.04, .11], [-.535, 1.04, .11], .009], [[-.58, 1.04, .065], [-.58, 1.04, .155], .009],
  [[-1.745, .8, .7], [-1.745, 1.05, .7], .012]].map(([a, b, r]) => [a, b, r, CHROME]);
for (const x of [-1.2, -.8, -.7, -.3, .18]) RODS.push([[x, x < -.6 && x > -.9 ? .6 : .78, .59], [x, x < -.6 && x > -.9 ? .6 : .78, .6], .014, CHINA]);
// What stands about: [x, z, from, to, radius, what of]
const CANS = [[.2, .2, .925, 1.13, .058, CHINA], [.2, .2, 1.13, 1.15, .062, WOOD], [.36, .27, .925, 1.03, .045, ENAMEL], [-1.5, .22, .925, 1.16, .036, DARK], [-1.5, .22, 1.16, 1.27, .013, DARK], [-1.38, .3, .925, 1.01, .04, CHINA], [-.36, -.04, 1.13, 1.2, .042, CARPET]];

const SCENE = `
    const int BOXES = ${BOXES.length};
    const vec3 LO[BOXES] = vec3[](${BOXES.map((b) => vec(b[0])).join()}), HI[BOXES] = vec3[](${BOXES.map((b) => vec(b[1])).join()});
    const vec2 OF[BOXES] = vec2[](${BOXES.map((b) => `vec2(${b[2].toFixed(1)}, ${b[3].toFixed(4)})`).join()});
    const int RUNS = ${RUNS.length}; const ivec2 RUN[RUNS] = ivec2[](${RUNS.map(([a, b]) => `ivec2(${a}, ${b})`).join()});
    const vec3 LOW[RUNS] = vec3[](${RUNS.map((r) => vec(r[2])).join()}), HIGH[RUNS] = vec3[](${RUNS.map((r) => vec(r[3])).join()});
    const vec3 FRIDGE = vec3(-2.12, .82, .34), FRIDGES = vec3(.33, .8, .31);
    struct Hit { float t; vec3 n; float what; float bevel; int box; };

    float rounded(vec3 ro, vec3 rd, vec3 size, float rad) {
      vec3 m = 1. / rd, n = m * ro, k = abs(m) * (size + rad), t1 = -n - k, t2 = -n + k; float tN = max(max(t1.x, t1.y), t1.z), tF = min(min(t2.x, t2.y), t2.z); if (tN > tF || tF < 0.) return -1.; float t = tN;
      vec3 pos = ro + t * rd, s = sign(pos); ro *= s; rd *= s; pos *= s; pos -= size; pos = max(pos.xyz, pos.yzx); if (min(min(pos.x, pos.y), pos.z) < 0.) return t;
      vec3 oc = ro - size, dd = rd * rd, oo = oc * oc, od = oc * rd; float ra2 = rad * rad; t = 1e20;
      { float b = od.x + od.y + od.z, c = oo.x + oo.y + oo.z - ra2, h = b * b - c; if (h > 0.) t = -b - sqrt(h); }
      { float a = dd.y + dd.z, b = od.y + od.z, c = oo.y + oo.z - ra2, h = b * b - a * c; if (h > 0.) { h = (-b - sqrt(h)) / a; if (h > 0. && h < t && abs(ro.x + rd.x * h) < size.x) t = h; } }
      { float a = dd.z + dd.x, b = od.z + od.x, c = oo.z + oo.x - ra2, h = b * b - a * c; if (h > 0.) { h = (-b - sqrt(h)) / a; if (h > 0. && h < t && abs(ro.y + rd.y * h) < size.y) t = h; } }
      { float a = dd.x + dd.y, b = od.x + od.y, c = oo.x + oo.y - ra2, h = b * b - a * c; if (h > 0.) { h = (-b - sqrt(h)) / a; if (h > 0. && h < t && abs(ro.z + rd.z * h) < size.z) t = h; } }
      return t > 1e19 ? -1. : t;
    }
    float rod(vec3 ro, vec3 rd, vec3 pa, vec3 pb, float r) {
      vec3 ba = pb - pa, oa = ro - pa; float baba = dot(ba, ba), bard = dot(ba, rd), baoa = dot(ba, oa), rdoa = dot(rd, oa), oaoa = dot(oa, oa), a = baba - bard * bard, b = baba * rdoa - baoa * bard, c = baba * oaoa - baoa * baoa - r * r * baba, h = b * b - a * c;
      if (h >= 0.) { float t = (-b - sqrt(h)) / a, y = baoa + t * bard; if (y > 0. && y < baba) return t; vec3 oc = y <= 0. ? oa : ro - pb; b = dot(rd, oc); c = dot(oc, oc) - r * r; h = b * b - c; if (h > 0.) return -b - sqrt(h); } return -1.;
    }
    // Upright cans: the side, and the lid.
    vec2 can(vec3 ro, vec3 rd, vec2 c, float y0, float y1, float r) {
      vec2 o = ro.xz - c; float a = dot(rd.xz, rd.xz), b = dot(o, rd.xz), h = b * b - a * (dot(o, o) - r * r); if (h < 0.) return vec2(-1, 0); h = sqrt(h);
      float t = (-b - h) / a, y = ro.y + rd.y * t; if (t > 0. && y > y0 && y < y1) return vec2(t, 0); t = (y1 - ro.y) / rd.y; if (rd.y < 0. && t > 0. && abs(b + a * t) < h) return vec2(t, 1); return vec2(-1, 0);
    }
    void rods(vec3 ro, vec3 rd, inout Hit h) { float t;
      ${RODS.map(([a, b, r, of]) => `t = rod(ro, rd, ${vec(a)}, ${vec(b)}, ${r.toFixed(4)}); if (t > 1e-4 && t < h.t) { h.t = t; h.what = ${of}.; vec3 p = ro + rd * t, ba = ${vec(b)} - ${vec(a)}; h.n = normalize(p - ${vec(a)} - ba * clamp(dot(p - ${vec(a)}, ba) / dot(ba, ba), 0., 1.)); h.box = -1; }`).join("\n      ")}
    }
    bool near(vec3 ro, vec3 inv, vec3 lo, vec3 hi, float far) { vec3 a = (lo - ro) * inv, b = (hi - ro) * inv, c = min(a, b), d = max(a, b); float n = max(max(c.x, c.y), c.z), f = min(min(d.x, d.y), d.z); return n < f && f > 0. && n < far; }
    Hit look(vec3 ro, vec3 rd) {
      Hit h = Hit(1e3, vec3(0), 0., 0., -1); vec3 inv = 1. / rd;
      for (int g = 0; g < RUNS; g++) if (g == 0 || near(ro, inv, LOW[g], HIGH[g], h.t)) for (int i = RUN[g].x; i < RUN[g].y; i++) { vec3 a = (LO[i] - ro) * inv, b = (HI[i] - ro) * inv, c = min(a, b), d = max(a, b); float n = max(max(c.x, c.y), c.z), f = min(min(d.x, d.y), d.z);
        if (n < f && n > 1e-4 && n < h.t) { h.t = n; h.box = i; h.n = -sign(rd) * step(c.yzx, c) * step(c.zxy, c); } }
      if (h.box >= 0) { h.what = OF[h.box].x; float r = OF[h.box].y; if (r > 0.) { vec3 p = ro + rd * h.t, mid = (LO[h.box] + HI[h.box]) * .5, half_ = (HI[h.box] - LO[h.box]) * .5, e = clamp(1. - (half_ - abs(p - mid)) / r, 0., 1.); h.n = normalize(h.n + sign(p - mid) * e * e * (1. - abs(h.n)) * .9); } }
      { float t = rounded(ro - FRIDGE, rd, FRIDGES - .06, .06); if (t > 1e-4 && t < h.t) { vec3 p = ro + rd * t - FRIDGE; h = Hit(t, normalize(sign(p) * max(abs(p) - FRIDGES + .06, 0.)), ${ENAMEL}., 0., -2); } }
      if (near(ro, inv, vec3(-1.77, .55, .04), vec3(.2, 1.36, .72), h.t)) rods(ro, rd, h);
      if (near(ro, inv, vec3(-1.56, .92, -.09), vec3(.43, 1.28, .35), h.t)) { vec2 t;
        ${CANS.map(([x, z, y0, y1, r, of]) => `t = can(ro, rd, vec2(${x.toFixed(3)}, ${z.toFixed(3)}), ${y0.toFixed(3)}, ${y1.toFixed(3)}, ${r.toFixed(4)}); if (t.x > 1e-4 && t.x < h.t) { vec3 p = ro + rd * t.x; h = Hit(t.x, t.y > .5 ? vec3(0, 1, 0) : vec3((p.xz - vec2(${x.toFixed(3)}, ${z.toFixed(3)})) / ${r.toFixed(4)}, 0).xzy, ${of}., 0., -3); }`).join("\n        ")} }
      return h;
    }
    bool hidden(vec3 ro, vec3 rd, float far) { vec3 inv = 1. / rd;
      for (int g = 0; g < RUNS; g++) if (g == 0 || near(ro, inv, LOW[g], HIGH[g], far)) for (int i = RUN[g].x; i < RUN[g].y; i++) if (near(ro, inv, LO[i], HI[i], far)) return true;
      { float t = rounded(ro - FRIDGE, rd, FRIDGES - .06, .06); if (t > 1e-4 && t < far) return true; }
      Hit h = Hit(far, vec3(0), 0., 0., -1);
      if (near(ro, inv, vec3(-1.77, .55, .04), vec3(.2, 1.36, .72), far)) rods(ro, rd, h);
      if (near(ro, inv, vec3(-1.56, .92, -.09), vec3(.43, 1.28, .35), far)) { vec2 t; ${CANS.map(([x, z, y0, y1, r]) => `t = can(ro, rd, vec2(${x.toFixed(3)}, ${z.toFixed(3)}), ${y0.toFixed(3)}, ${y1.toFixed(3)}, ${r.toFixed(4)}); if (t.x > 1e-4 && t.x < far) return true;`).join(" ")} }
      return h.t < far;
    }
    uint mixed(uint v) { v = v * 747796405u + 2891336453u; v = ((v >> ((v >> 28u) + 4u)) ^ v) * 277803737u; return (v >> 22u) ^ v; }
    float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p)) + 40000); return float(mixed(q.x + mixed(q.y))) / 4294967295.; }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float clouds(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .27 + noise(p * 4.3 + 3.) * .15 + noise(p * 8.7) * .08; }

    // Cracks between cells, for old glaze: 0 on the crack.
    float cells(vec2 p) { vec2 c = floor(p); float a = 9., b = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 i = c + vec2(x, y); float d = length(i + vec2(hash(i), hash(i + 57.)) - p); if (d < a) { b = a; a = d; } else b = min(b, d); } return b - a; }
    float line(vec2 p, vec2 a, vec2 b, float w) { vec2 d = b - a, q = p - a; float s = clamp(dot(q, d) / dot(d, d), 0., 1.); return smoothstep(w, w * .3, length(q - d * s)); }
    // Paint comes off where things knock: near an edge first, in flakes. 1 is bare, a half is the old coat below.
    float flakes(vec2 q, float edge, float reach, float seed) { float v = noise(q * 46. + seed) * .55 + noise(q * 120. + seed) * .30 + noise(q * 310. + seed) * .15 - edge / reach * .32; return v; }

    // What a thing is made of and what has happened to it: its colour, how much it mirrors, how rough that mirror is. It may tilt the normal.
    struct Stuff { vec3 c; float shine; float rough; };
    Stuff stuff(Hit h, vec3 p, inout vec3 n) {
      vec2 q = abs(n.y) > .7 ? p.xz : abs(n.x) > .7 ? p.zy : p.xy; float w = h.what, edge = 1.; if (h.box >= 0) { vec3 e = min(p - LO[h.box], HI[h.box] - p); edge = max(min(min(max(e.x, e.y), max(e.y, e.z)), max(e.x, e.z)), 0.); }
      if (w == ${PLASTER}.) {
        // Old paint over plaster, and tiles behind the sink: laid by hand, crazed, some of them newer, and black in the joints where it is wet.
        if (p.z < .01 && p.z > -.01 && p.x > -1.72 && p.x < .62 && p.y > .9 && p.y < 1.095) { vec2 g = vec2(p.x + 1.72, p.y - .925) / .0835 + (vec2(noise(p.xy * 31.), noise(p.xy * 31. + 40.)) - .5) * .022, id = floor(g), f = abs(fract(g) - .5); float far = max(f.x, f.y), one = hash(id), two = hash(id + 21.), grout = smoothstep(.470, .484, far + .010 * noise(p.xy * 260.)), wet = smoothstep(.5, .05, abs(p.x + .75)), damp = clamp(clouds(p.xy * 21.) * 1.3 - .35 + .55 * smoothstep(1.0, .925, p.y) + .2 * wet, 0., 1.);
          vec3 glaze = mix(vec3(.60, .66, .60), two > .90 ? vec3(.70, .66, .50) : two < .12 ? vec3(.46, .56, .53) : vec3(.62, .67, .60), .8) * (.74 + .34 * one) * (.93 + .10 * clouds(p.xy * 60. + one * 90.)); float craze = smoothstep(.055, .0, cells(p.xy * 125. + one * 40.)) * smoothstep(.35, .7, clouds(p.xy * 9. + 5.)); glaze *= 1. - .34 * craze; float chip = step(two, .34) * smoothstep(.60, .66, far + .16 * noise(p.xy * 190.) + .24 * min(f.x, f.y) * 1.2 - .10); glaze = mix(glaze, vec3(.38, .27, .18), chip);
          glaze = mix(glaze, vec3(.66, .66, .60), .30 * wet * smoothstep(.55, .8, noise(vec2(p.x * 160., p.y * 9.)))); glaze *= 1. - .22 * smoothstep(.40, .47, far) * damp;
          n = normalize(n + vec3((one - .5) * .05, (two - .5) * .05, 0) + vec3((fract(g) - .5) * smoothstep(.34, .48, f) * .5, 0) + vec3(clouds(p.xy * 26.) - .5, clouds(p.xy * 26. + 9.) - .5, 0) * .035); return Stuff(mix(glaze, mix(vec3(.36, .34, .28), vec3(.10, .090, .066), damp), grout), mix(.05, 0., max(grout, chip)), .05 + .10 * damp * wet); }
        float a = clouds(q * 1.7), b = noise(q * 160.), c = noise(q * vec2(37., 9.)), roll = noise(q * vec2(9., 1.3) + 3.); n = normalize(n + (vec3(noise(q * 210. + 5.), noise(q * 210. + 31.), noise(q * 190.)) - .5) * .13 + (vec3(clouds(q * 6.), clouds(q * 6. + 17.), 0) - .5) * .13);
        vec3 wall = vec3(.46, .50, .43) * (.78 + .30 * a + .07 * b + .06 * c + .05 * roll);
        if (abs(p.z) < .01) { // the back wall: a crack from the corner of the window and one from the door, damp below the ceiling, grease over the worktop, the chair's mark
          vec2 bent = p.xy + (vec2(clouds(p.xy * 7.), clouds(p.xy * 7. + 30.)) - .5) * .10; float thin = .0045 * (.4 + noise(p.xy * 30.)), crack = max(max(line(bent, vec2(-.06, 2.08), vec2(.30, 2.52), thin), line(bent, vec2(.16, 2.33), vec2(.44, 2.36), thin * .7)), max(line(bent, vec2(1.50, 2.16), vec2(1.18, 2.60), thin), line(bent, vec2(-1.47, 1.09), vec2(-1.66, .98), thin)));
          float tide = 2.46 + .10 * clouds(vec2(p.x * 1.1, 4.)) + .05 * clouds(p.xy * 9.) - .13 * smoothstep(.9, .1, abs(p.x + .55)), under = p.y - tide, damp = smoothstep(.0, .05, under), rim = smoothstep(.022, .0, abs(under)); wall *= mix(vec3(1), vec3(.84, .79, .68), .7 * damp); wall *= 1. - vec3(.12, .16, .22) * rim * (.3 + .9 * clouds(p.xy * 6.)); wall *= 1. - .16 * smoothstep(1.35, .95, p.y) * smoothstep(.35, .7, clouds(p.xy * 5. + 11.)) - .20 * smoothstep(.35, .0, p.y) * clouds(p.xy * 11.);
          float knock = smoothstep(.030, .0, abs(p.y - .925 + .006 * noise(vec2(p.x * 40., 1.)))) * smoothstep(.70, .78, p.x) * smoothstep(1.20, 1.10, p.x), bare = max(smoothstep(.56, .62, noise(p.xy * vec2(48., 160.)) * .6 + .4 * noise(p.xy * 260.)) * knock, .9 * step(.0, .62 - p.y) * smoothstep(.80, .84, noise(p.xy * 23. + 8.) * .8 + .2 * noise(p.xy * 150.))); wall = mix(wall, vec3(.62, .58, .50), bare); wall *= 1. - .35 * knock * (1. - bare); wall *= 1. - .72 * crack; n = normalize(n + vec3(crack * .3, -crack * .3, 0)); }
        return Stuff(wall, 0., 1.);
      }
      if (w == ${FLOOR}.) { vec2 g = p.xz / .335 + vec2(.13, .22), f = abs(fract(g) - .5); vec2 id = floor(g); float dark = mod(id.x + id.y, 2.), one = hash(id + 3.), far = max(f.x, f.y), joint = smoothstep(.484, .495, far + .006 * noise(p.xz * 60.)), wear = clouds(p.xz * 2.3), fleck = noise(p.xz * 260.) * noise(p.xz * 90. + 4.);
        n = normalize(n + (vec3(clouds(p.xz * 5.), 0, clouds(p.xz * 5. + 9.)) - .5) * vec3(.016, 0, .016) + vec3(hash(id) - .5, 0, hash(id + 5.) - .5) * .014);
        if (p.z < -.26) { float plank = floor(p.z / .11), gap = smoothstep(.46, .49, abs(fract(p.z / .11) - .5)); return Stuff(vec3(.20, .11, .06) * (.45 + .5 * noise(vec2(p.x * 6., p.z * 70.)) + .35 * hash(vec2(plank, 3.))) * (1. - .8 * gap), .03, .16); }
        // Marbled tiles, each cut from its own piece; corners broken, a path trodden to the sink, black marks of heels, and crumbs along the plinth.
        vec2 m = one > .5 ? p.xz : p.zx; float vein = clouds(m * vec2(9., 38.) + one * 70. + 2. * clouds(m * 6.)), path = smoothstep(.62, .1, abs(p.x + .55 - .35 * (p.z - 1.))), scuff = 0.; for (int i = 0; i < 9; i++) { float k = float(i); vec2 at_ = vec2(-2. + 4.2 * hash(vec2(k, 1.)), .8 + 2.2 * hash(vec2(k, 2.))); float t = hash(vec2(k, 3.)) * 3.1, l = .03 + .07 * hash(vec2(k, 4.)); vec2 d = vec2(cos(t), sin(t)); vec2 r = p.xz - at_; float s = dot(r, d), off = dot(r, vec2(-d.y, d.x)) + s * s * 2.2; scuff = max(scuff, smoothstep(.006, .001, abs(off)) * smoothstep(l, l * .3, abs(s)) * (.4 + .6 * noise(r * 240.))); }
        vec3 pale = vec3(.50, .46, .36) * (.86 + .26 * one) * (.80 + .36 * vein), black = vec3(.030, .036, .034) * (.7 + .7 * one) + vec3(.075, .085, .078) * smoothstep(.50, .74, vein); vec3 c = mix(pale, black, dark) * (.72 + .4 * wear) + (fleck - .2) * .03; float corner = smoothstep(.93, .955, f.x + f.y + .06 * noise(p.xz * 70.)) * step(.45, hash(id + 13.)); c = mix(c, vec3(.13, .10, .07), corner);
        c = mix(c, mix(vec3(.30, .28, .23), vec3(.085, .085, .078), dark), .42 * path * smoothstep(.35, .7, clouds(p.xz * 13.))); c *= 1. - .75 * scuff * (1. - dark * .5); float dirt = smoothstep(.95, .62, p.z) * step(p.x, .75) + smoothstep(.12, .0, p.z); c = mix(c, vec3(.045, .038, .028), clamp(dirt, 0., 1.) * .7 * smoothstep(.25, .7, clouds(p.xz * 15. + 6.))); c = mix(c, vec3(.42, .36, .26), step(.985, noise(p.xz * 130. + 8.)) * .7);
        return Stuff(mix(c, vec3(.016, .013, .010), joint), mix(.055, .01, max(joint, corner)), .035 + .12 * wear * wear + .10 * path * clouds(p.xz * 8.)); }
      if (w == ${WOOD}.) { bool top = h.box >= 0 && HI[h.box].x - LO[h.box].x > .3; vec2 g = top ? p.zx : p.xy; bool bench = p.y > .87 && p.z > -.01 && p.x < .7 && p.z < .64 && edge < 1.;
        float slat = bench ? floor(p.z / .092) : 0., ring = noise(vec2(g.x * 95. + 3. * noise(g * 5.) + slat * 17., g.y * 2.6 + slat * 5.)) * .6 + noise(vec2(g.x * 310., g.y * 7. + slat)) * .4; vec3 c = vec3(.33, .175, .075) * (.45 + .85 * ring); if (h.box < 0) return Stuff(c, .035, .22);
        if (bench) { // beech, in staves; oiled once, black where water stands by the sink, cut, ringed, and rubbed pale at the front
          float gap = abs(n.y) > .7 ? smoothstep(.485, .497, abs(fract(p.z / .092) - .5)) : 0., by = min(abs(p.x + 1.13), abs(p.x + .37)), wet = smoothstep(.17, .0, by + .10 * (clouds(p.xz * 13.) - .5)) * (.45 + .55 * smoothstep(.3, .6, clouds(p.xz * 31.))); c *= .78 + .42 * hash(vec2(slat, 5.)); c = mix(c, vec3(.34, .235, .135) * (.7 + .5 * ring), .45 * smoothstep(.45, .7, clouds(p.xz * 6. + 3.)));
          float cuts = 0.; for (int i = 0; i < 14; i++) { float k = float(i), a = (hash(vec2(k, 8.)) - .5) * 1.1 + 1.57, l = .03 + .06 * hash(vec2(k, 9.)); vec2 o = vec2(-.24 + .7 * hash(vec2(k, 6.)), .34 + .22 * hash(vec2(k, 7.))), d = vec2(cos(a), sin(a)) * l; cuts = max(cuts, line(p.xz, o - d, o + d, .0022)); } float mug = smoothstep(.0045, .001, abs(length(p.xz - vec2(-1.36, .45)) - .041)) * noise(p.xz * 60.) + smoothstep(.0045, .001, abs(length(p.xz - vec2(-.10, .40)) - .038)) * noise(p.xz * 50. + 4.);
          c = mix(c, vec3(.040, .028, .018), .85 * wet); c = mix(c, vec3(.45, .32, .19), .5 * cuts); c *= 1. - .6 * min(mug, 1.); c *= 1. - .75 * gap; float worn = smoothstep(.016, .002, edge + .008 * noise(q * vec2(24., 90.))); c = mix(c, vec3(.44, .31, .185), .55 * worn * (1. - wet)); if (abs(n.z) > .7) c *= .82 + .3 * noise(vec2(p.x * 5., p.y * 220.)); n = normalize(n + (vec3(noise(p.xz * vec2(9., 260.)), 0, noise(p.xz * vec2(9., 260.) + 7.)) - .5) * vec3(.02, 0, .08)); return Stuff(c, .035, .16 + .22 * clouds(p.xz * 9.)); }
        float worn = smoothstep(.007, .0, edge - .004 * noise(p.xy * 90.)) * smoothstep(.25, .6, noise(q * 34.)); c *= .74 + .5 * clouds(q * 6. + h.t); c = mix(c, vec3(.42, .29, .17), .62 * worn); if (abs(n.y) > .7) c = mix(c, vec3(.40, .27, .155), .55 * smoothstep(.17, .04, length(p.xz - vec2(.93, .86)))); c = mix(c, vec3(.52, .50, .44), .8 * smoothstep(.87, .89, noise(q * 61.) * .8 + .2 * noise(q * 230.))); return Stuff(c, .035, .20 + .12 * clouds(q * 14.)); }
      if (w == ${PAINT}.) { // three coats: green over cream over deal. Hands have been at the knobs, shoes at the bottom, damp at the top
        vec2 v = abs(n.x) > .7 ? p.zy : p.xy; float brush = noise(v * vec2(230., 9.)) * .6 + noise(v * vec2(90., 4.) + 9.) * .4, big = clouds(v * 4.); n = normalize(n + (vec3(noise(v * vec2(230., 13.)), noise(v * vec2(210., 11.) + 9.), 0) - .5) * .08); vec3 c = vec3(.115, .19, .175) * (.70 + .30 * big + .24 * brush); bool front = p.z > .5 && p.z < .6;
        float d = flakes(v, edge, .013, h.box < 0 ? 0. : float(h.box) * 3.7), hand = 0., low = 0.; if (front) { float k = 9.; for (int i = 0; i < 5; i++) { vec2 o = i == 0 ? vec2(-1.2, .78) : i == 1 ? vec2(-.8, .6) : i == 2 ? vec2(-.7, .6) : i == 3 ? vec2(-.3, .78) : vec2(.18, .78); k = min(k, length((p.xy - o) * vec2(1., .72))); } hand = smoothstep(.085, .012, k + .03 * (clouds(v * 30.) - .5)); low = smoothstep(.30, .11, p.y); d += .10 * low * noise(v * 9.) + .16 * smoothstep(.035, .0, k); }
        else hand = smoothstep(.20, .05, length(vec2(p.z + .95, p.y - 1.02)));
        c *= 1. - .42 * hand * (.5 + .5 * clouds(v * 40.)); c = mix(c, vec3(.17, .24, .22), .35 * smoothstep(.6, .8, clouds(v * vec2(14., 3.) + 20.))); c = mix(c, vec3(.05, .05, .042), .55 * low * smoothstep(.45, .75, clouds(v * vec2(12., 30.)))); float coat = smoothstep(.50, .525, d), bare = smoothstep(.60, .625, d); c = mix(c, vec3(.52, .47, .35) * (.8 + .2 * brush), coat); c = mix(c, vec3(.27, .155, .075) * (.55 + .8 * noise(v * vec2(190., 7.))), bare);
        if (front && HI[h.box].z < .58) { float fold = abs(edge - .055); c *= 1. - .62 * smoothstep(.0065, .0, fold) - .22 * smoothstep(.028, .0, fold) * step(.055, edge); } float run = smoothstep(.0035, .0008, abs(p.x + .415 + .0015 * noise(vec2(1., p.y * 30.)))) * smoothstep(.36, .42, p.y); if (front) { c = mix(c, vec3(.15, .235, .215), .6 * run); c *= 1. - .30 * smoothstep(.80, .87, p.y) * clouds(v * 22.); }
        return Stuff(c, .04 * (1. - coat), .13 + .22 * hand + .1 * big); }
      if (w == ${ENAMEL}.) { bool fridge = h.box == -2; vec2 v = abs(n.x) > .7 ? p.zy : p.xy; float line_ = fridge ? smoothstep(.006, .003, abs(p.y - 1.16)) : 0., low = fridge ? smoothstep(.12, .1, p.y) : 0.; n = normalize(n + (vec3(clouds(p.xy * 3.), clouds(p.xy * 3. + 11.), clouds(p.zy * 3.)) - .5) * .035 + (vec3(noise(v * 240.), noise(v * 240. + 9.), noise(v * 240. + 5.)) - .5) * .02);
        vec3 c = vec3(.70, .66, .52) * (.90 + .14 * clouds(v * 5.)); if (fridge) { float side = abs(n.x) > .7 ? min(abs(p.z - .63), abs(p.z - .05)) : min(abs(p.x + 1.81), abs(p.x + 2.43)), d = clouds(v * 34.) * .7 + .3 * noise(v * 190.) - .17 - side * 3. + .27 * smoothstep(.30, .10, p.y) + .13 * smoothstep(.40, .7, clouds(v * 3. + 2.)), chip = smoothstep(.62, .645, d), halo = smoothstep(.50, .64, d); c = mix(c, vec3(.34, .15, .055), .50 * halo); c = mix(c, vec3(.045, .030, .024), chip); c = mix(c, vec3(.46, .27, .12), .55 * smoothstep(.36, .10, p.y) * smoothstep(.40, .7, noise(vec2(v.x * 46., v.y * 5.)))); float held = smoothstep(.16, .03, length((p.xy - vec2(-1.86, .93)) * vec2(1., .6))); c *= 1. - .34 * held * clouds(v * 26.); float s = 0.; for (int i = 0; i < 9; i++) { float k = float(i); vec2 o = vec2(-2.4 + .6 * hash(vec2(k, 31.)), .3 + 1.2 * hash(vec2(k, 32.))), e = vec2(.09 * (hash(vec2(k, 33.)) - .5), .05 * (hash(vec2(k, 34.)) - .5)); s = max(s, line(p.xy, o - e, o + e, .0022)); } c *= 1. - .40 * s; c *= 1. - .35 * smoothstep(.030, .006, abs(p.y - 1.16)) * clouds(v * 19.); }
        return Stuff(c * (1. - .9 * line_) * (1. - .85 * low), .05 * (1. - line_), .06 + .10 * clouds(v * 7.)); }
      if (w == ${CHINA}.) { vec3 c = vec3(.74, .73, .69) * (.88 + .14 * clouds(q * 7.)); float rough = .04; if (h.box >= 0 && p.x < -.3) { // fired clay: crazed all over, knocked at the rim, brown where the water has run for years
            float craze = smoothstep(.06, .0, cells(q * 74. + 3.)) * smoothstep(.30, .62, clouds(q * 6. + 2.)), run = smoothstep(.50, .78, noise(vec2(p.x * 40., 3.)) * .7 + .3 * noise(vec2(p.x * 130., p.y * 6.))) * smoothstep(.70, .93, p.y), rim = p.y > .925 ? 0. : p.y - .7, d = noise(q * 58.) * .6 + noise(q * 170.) * .4 - edge * 22.; c *= 1. - .26 * craze; if (n.z > .6 && p.z > .66) { c = mix(c, vec3(.42, .29, .16), .38 * run); c = mix(c, vec3(.38, .22, .10), .55 * smoothstep(.030, .004, abs(p.x + .58 + .012 * noise(vec2(p.y * 20., 2.)))) * smoothstep(.70, .90, p.y) * noise(q * vec2(90., 14.))); c *= 1. - .30 * smoothstep(.76, .67, p.y) * clouds(q * 14.); } else if (p.y < .92) { c = mix(c, vec3(.40, .33, .22), .42 * smoothstep(.10, .0, abs(p.y - .85)) * clouds(vec2(q.x * 9., q.y * 60.))); } 
            float chip = smoothstep(.60, .63, d); c = mix(c, vec3(.085, .060, .042), chip); rough += .10 * clouds(q * 17.) + .3 * chip; n = normalize(n + (vec3(clouds(q * 5.), clouds(q * 5. + 8.), clouds(q * 5. + 3.)) - .5) * .05); }
        return Stuff(c, .05, rough); }
      if (w == ${CHROME}.) { vec2 v = vec2(p.x + p.z, p.y); float lime = smoothstep(.46, .74, clouds(v * vec2(60., 90.))) * .7 + .8 * smoothstep(.74, .80, noise(v * 210.)); return Stuff(mix(vec3(.80, .82, .84), vec3(.58, .59, .56), min(lime, 1.)), 1., .035 + .13 * min(lime, 1.)); }
      if (w == ${FRAME}.) { float brush = noise(q * vec2(170., 170.)), d = flakes(q, edge, .010, h.box < 0 ? 0. : float(h.box) * 5.1); n = normalize(n + (brush - .5) * .06); vec3 c = vec3(.62, .60, .53) * (.80 + .20 * clouds(q * 9.) + .08 * noise(q * vec2(190., 11.))); float sill = step(p.y, 1.24) * step(p.x, 0.) * step(-2., p.x), coat = smoothstep(.545, .57, d + .09 * sill), bare = smoothstep(.62, .645, d + .09 * sill); c *= 1. - .45 * sill * smoothstep(.42, .7, clouds(q * vec2(17., 40.) + 6.)); c *= 1. - .40 * smoothstep(.22, .04, length((p.xy - vec2(1.57, 1.02)) * vec2(1., .55))) * clouds(q * 24.) - .28 * smoothstep(.30, .02, p.y) * clouds(q * 17.); c = mix(c, vec3(.25, .33, .30), .75 * coat); c = mix(c, vec3(.23, .14, .075), bare); return Stuff(c, .035 * (1. - coat), .14 + .1 * brush); }
      if (w == ${HALL}.) { float stripe = step(.5, fract(q.x * 9.)); vec2 s = vec2(fract(q.x * 9.) - .25, fract(q.y * 7. + .5 * step(.5, fract(q.x * 4.5))) - .5); float sprig = smoothstep(.12, .09, length(s * vec2(1., .8))) * step(.95, p.y); return Stuff(vec3(.44, .31, .22) * (.80 + .26 * clouds(q * 2.) - (.16 * stripe + .20 * sprig) * step(.95, p.y)) * (.92 + .12 * noise(q * 130.)), 0., 1.); }
      if (w == ${CARPET}.) { float tread = smoothstep(.028, .0, edge); return Stuff(mix(vec3(.30, .055, .04), vec3(.34, .19, .12), .6 * tread * noise(q * 40.)) * (.45 + .55 * noise(q * 330.) + .40 * noise(q * 75.)) * (.75 + .5 * clouds(q * 8.)), 0., 1.); }
      if (w == ${PAPER}.) return Stuff((p.y > 1.325 ? vec3(.35, .55, .75) * (.8 + .5 * clouds(p.xy * vec2(30., 80.))) : vec3(.10, .24, .36) * (.6 + .9 * noise(p.xy * vec2(60., 400.)))) + .5 * smoothstep(.006, .004, edge), 0., 1.);
      if (w == ${WATERY}.) return Stuff(vec3(.02, .05, .055), .06, .0);
      return Stuff(vec3(.028, .03, .028) * (.7 + .7 * clouds(q * 14.)), .04, .12);
    }`;

// ---------------------------------------------------------------- where the sounds are, as patches that shine

const patch = (x0, x1, y0, y1, z, power = 1) => [[x0, y0, z], [x1 - x0, 0, 0], [0, y1 - y0, 0], power];
const WINDOWS = 11, FROM = 3.4, TO = -6.6;                          // how far the train is seen
const LIGHTS = [
  patch(-2.42, -1.8, 1.66, 1.86, .16, .5),                         // 0 the fridge
  patch(-.95, -.55, .98, 1.2, .46, .5),                            // 1 the tap
  patch(.12, .52, 1.4, 1.95, .3, .6), patch(.58, .98, 1.4, 1.95, .3, .6), patch(1.02, 1.42, 1.4, 1.95, .3, .6),  // 2 to 4 the wall
  ...[0, 1, 2, 3].map((i) => patch(1.76, 2.34, 1.6 - i * .46, 1.86 - i * .46, -.42, .8)),  // 5 to 8 the hall
  ...Array.from({ length: WINDOWS }, (_, i) => { const x = mix(FROM, TO, i / (WINDOWS - 1)); return patch(x - .3, x + .3, 4.4, 4.8, -2.6, 330); }),  // 9 to 19 the train
  patch(-.75, .75, .62, .9, 2.35, 1.5),                             // 20 me
  patch(-1.4, -.78, 1.16, 2, -.2, 1.9), patch(-.72, -.1, 1.16, 2, -.2, 1.9),  // 21, 22 the rain
  patch(.12, 1.42, 1.1, 1.3, .3, .4),                            // 23 a name on the wall
];

// Two places for the camera. `shift` moves the picture on the film without tilting anything.
const EYES = {
  wide: { at: [0, 1.62, 5], to: [0, 1.62, 0], half: .555, shift: [0, -.205], lens: .006, sharp: 4.7, lights: LIGHTS.map((_, i) => i) },
  near: { at: [-.36, 1.33, 1.5], to: [-.77, 1.045, .33], half: .285, shift: [0, 0], lens: .0085, sharp: 1.21, lights: [1, 21, 22] },
};
const LOOKS = 28;                                                   // rays for each point of the picture

// ---------------------------------------------------------------- light, worked out once for each sound

const film = document.getElementById("film"), gl = film.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear");
function program(code) {
  const made = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, `#version 300 es
      out vec2 at; void main() { vec2 p = vec2(gl_VertexID == 1 ? 2 : 0, gl_VertexID == 2 ? 2 : 0); at = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0, 1); }`],
    [gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; precision highp int; precision highp sampler2DArray; in vec2 at;\n#line 1\n${code}`]]) {
    const part = gl.createShader(kind); gl.shaderSource(part, text); gl.compileShader(part);
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(part)); gl.attachShader(made, part);
  }
  gl.linkProgram(made); if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made));
  return { made, at: (name) => gl.getUniformLocation(made, name) };
}
const sub = (a, b) => a.map((v, i) => v - b[i]), unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function seen(p, eye) {
  const f = unit(sub(eye.to, eye.at)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f);
  gl.uniform3fv(p.at("eye"), eye.at); gl.uniform3fv(p.at("ahead"), f); gl.uniform3fv(p.at("aside"), r); gl.uniform3fv(p.at("up"), u); gl.uniform4f(p.at("glass"), eye.half, ...eye.shift, eye.sharp);
}

const OUTS = 8;
let rays, copy, guide;
// The whole picture in eight bands, so that no single piece of work keeps the graphics card too long.
const inBands = () => { gl.enable(gl.SCISSOR_TEST); for (let k = 0; k < 8; k++) { gl.scissor(0, k * H / 8, W, H / 8); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush(); } gl.disable(gl.SCISSOR_TEST); };
const flat = (format, w = W, h = H, layers = 0) => { const t = gl.createTexture(), kind = layers ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D; gl.bindTexture(kind, t); if (layers) gl.texStorage3D(kind, 1, format, w, h, layers); else gl.texStorage2D(kind, 1, format, w, h);
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(kind, side, gl.CLAMP_TO_EDGE); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(kind, f, gl.LINEAR); return t; };
function light(eye) {
  rays ??= program(`${SCENE}\n${EYE}
      ${Array.from({ length: OUTS }, (_, i) => `layout(location = ${i}) out vec4 o${i};`).join(" ")}
      uniform vec3 from[${OUTS}], wide[${OUTS}], tall[${OUTS}]; uniform float power[${OUTS}], open; uniform int turn, many; const float PI = 3.14159265;
      uint seed; float draw1() { seed = mixed(seed); return float(seed) / 4294967296.; }
      vec3 around(vec3 n, vec2 r) { float a = r.x * 2. * PI, z = 1. - 2. * r.y; return normalize(n * 1.0001 + vec3(sqrt(max(0., 1. - z * z)) * vec2(cos(a), sin(a)), z)); }
      void main() {
        seed = uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u + 26699u; seed = mixed(seed); vec2 shiftA = vec2(draw1(), draw1()), shiftB = vec2(draw1(), draw1()); seed += uint(turn) * 7919u;
        // Points that keep away from each other from turn to turn, so that fewer rays are enough.
        vec2 even = fract(shiftA + float(turn) * vec2(.7548776662, .5698402910)), evenB = fract(shiftB + float(turn) * vec2(.7548776662, .5698402910));
        vec3 rd = toward(at + (vec2(draw1(), draw1()) - .5) * 1.3 / vec2(${W}, ${H})), ro = eye, sum[${OUTS}]; for (int i = 0; i < ${OUTS}; i++) sum[i] = vec3(0);
        { float a = draw1() * 2. * PI, r = sqrt(draw1()) * open; vec3 focus = ro + rd * glass.w, on = aside * cos(a) * r + up * sin(a) * r; ro += on; rd = normalize(focus - ro); }
        vec3 through = vec3(1); int flat_ = 0;
        for (int v = 0; v < 5 && flat_ < 3; v++) {
          Hit h = look(ro, rd); if (h.t > 900.) break;
          vec3 p = ro + rd * h.t, n = h.n; Stuff s = stuff(h, p, n); if (dot(n, rd) > -.02) n = normalize(n - rd * (dot(n, rd) + .02) * 1.02);
          float f = s.shine + (1. - s.shine) * pow(1. - clamp(dot(n, -rd), 0., 1.), 5.) * step(.001, s.shine) * .7, pick = s.shine > .5 ? 1. : h.what == ${WATERY}. ? .7 : s.shine > 0. ? clamp(f, .12, .9) : 0.;
          if (draw1() < pick) { through *= (s.shine > .5 ? s.c : vec3(f)) / pick; ro = p + h.n * 1e-3; rd = normalize(reflect(rd, n) + around(vec3(0), vec2(draw1(), draw1())) * s.rough * sqrt(draw1())); if (dot(rd, h.n) < 0.) rd = reflect(rd, h.n); continue; }
          through *= s.c * (1. - f) / (1. - pick); ro = p + h.n * 1.5e-3;
          vec2 r = flat_ == 0 ? even : vec2(draw1(), draw1());
          for (int i = 0; i < many; i++) { vec3 to = from[i] + wide[i] * r.x + tall[i] * r.y - ro; float d2 = dot(to, to), d = sqrt(d2); vec3 l = to / d; float c = dot(n, l) * step(0., dot(h.n, l)); if (c <= 0.) continue;
            float e = power[i] * c * (.35 + .65 * abs(l.z)) / (PI * max(d2, .012)); if (hidden(ro, l, d - 2e-3)) continue; sum[i] += min(through * e, vec3(v == 0 ? 40. : 1.2)); }
          rd = around(n, flat_ == 0 ? evenB : vec2(draw1(), draw1())); if (dot(rd, h.n) < 0.) rd = reflect(rd, h.n); flat_++;
        }
        ${Array.from({ length: OUTS }, (_, i) => `o${i} = vec4(sum[${i}], 1);`).join(" ")}
      }`);
  // Too few rays leave specks. They are smoothed away, never across an edge or a fold, and each neighbour lends its light but not its colour, so chips and grain stay sharp.
  guide ??= program(`${SCENE}\n${EYE} layout(location = 0) out vec4 a; layout(location = 1) out vec4 b; void main() { vec3 rd = normalize(toward(at)); Hit h = look(eye, rd); vec3 m = h.n; Stuff s = stuff(h, eye + rd * h.t, m); vec3 c = s.c; float k = 1.; b = vec4(m, h.what); a.w = h.t;
        for (int i = 0; i < 12; i++) { float z = float(i) * 2.39996, r = sqrt((float(i) + .5) / 12.) * .7; rd = normalize(toward(at + vec2(cos(z), sin(z)) * r / vec2(${W}, ${H}))); Hit g = look(eye, rd); if (g.what != h.what || abs(g.t - h.t) > .02 * h.t) continue; vec3 o = g.n; c += stuff(g, eye + rd * g.t, o).c; k++; } a.rgb = c / k; }`);
  copy ??= program(`uniform sampler2D it, tone, form; uniform float over; uniform int step_; out vec4 o; vec3 get(ivec2 p) { return texelFetch(it, clamp(p, ivec2(0), ivec2(${W - 1}, ${H - 1})), 0).rgb; }
      void main() { ivec2 p = ivec2(gl_FragCoord.xy); vec4 a = texelFetch(tone, p, 0), b = texelFetch(form, p, 0); vec3 mine = get(p);
        if (step_ == 1) { vec3 most = vec3(0); for (int i = 0; i < 9; i++) if (i != 4) { vec3 c = get(p + ivec2(i % 3 - 1, i / 3 - 1)); most += c / 8.; } mine = min(mine, most * 1.6 + 1e-3); }
        vec3 sum = mine; float all = 1.; bool metal = b.w == ${CHROME}.;
        if (!metal || step_ == 1) for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { if (x == 0 && y == 0) continue; ivec2 q = clamp(p + ivec2(x, y) * step_, ivec2(0), ivec2(${W - 1}, ${H - 1})); vec4 c = texelFetch(tone, q, 0), d = texelFetch(form, q, 0); if (d.w != b.w || abs(c.w - a.w) > .02 * a.w) continue;
          if (metal && max(abs(x), abs(y)) > 1) continue; vec3 v = texelFetch(it, q, 0).rgb; if (!metal) v *= clamp((a.rgb + .004) / (c.rgb + .004), .3, 3.3); float w = exp(-float(x * x + y * y) * .22) * pow(max(0., dot(b.xyz, d.xyz)), metal ? 3. : 40.) * exp(-dot(abs(c.rgb - a.rgb) / (c.rgb + a.rgb + .02), vec3(1)) * (metal ? 0. : 2.2)) * exp(-abs(log((dot(v, vec3(1)) + .004 * float(1. / over)) / (dot(mine, vec3(1)) + .004 * float(1. / over)))) * 1.3); sum += v * w; all += w; }
        o = vec4(sum / all * over, 1); }`);
  const kept = flat(gl.R11F_G11F_B10F, W, H, eye.lights.length), sums = Array.from({ length: OUTS }, () => flat(gl.RGBA16F)), into = gl.createFramebuffer(), one = gl.createFramebuffer(), shape = [flat(gl.RGBA16F), flat(gl.RGBA16F)], spare = flat(gl.RGBA16F);
  gl.viewport(0, 0, W, H);
  { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); shape.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.useProgram(guide.made); seen(guide, eye); inBands(); }
  for (let k = 0; k < eye.lights.length; k += OUTS) {
    const some = eye.lights.slice(k, k + OUTS).map((i) => LIGHTS[i]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, into); sums.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(sums.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(rays.made); seen(rays, eye); gl.uniform1f(rays.at("open"), eye.lens); gl.uniform1i(rays.at("many"), some.length); const all = (j) => some.flatMap((l) => l[j]);
    gl.uniform3fv(rays.at("from"), all(0)); gl.uniform3fv(rays.at("wide"), all(1)); gl.uniform3fv(rays.at("tall"), all(2)); gl.uniform1fv(rays.at("power"), all(3));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let turn = 0; turn < LOOKS; turn++) { gl.uniform1i(rays.at("turn"), turn); inBands(); } gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, one); gl.useProgram(copy.made); ["it", "tone", "form"].forEach((name, i) => gl.uniform1i(copy.at(name), i)); shape.forEach((t, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.activeTexture(gl.TEXTURE0);
    const smooth = (from, step, over) => { gl.uniform1i(copy.at("step_"), step); gl.uniform1f(copy.at("over"), over); gl.bindTexture(gl.TEXTURE_2D, from); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    some.forEach((_, i) => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, spare, 0); smooth(sums[i], 1, 1 / LOOKS); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sums[i], 0); smooth(spare, 2, 1); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, kept, 0, k + i); smooth(sums[i], 4, 1); });
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); [...sums, ...shape, spare].forEach((t) => gl.deleteTexture(t)); return kept;
}
// Every browser that draws the film needs this light, and one of them works it out: eleven, eleven and ten bits a point, as the card keeps it.
const handed = (kept, layers) => { const f = gl.createFramebuffer(), out = []; gl.bindFramebuffer(gl.FRAMEBUFFER, f); for (let k = 0; k < layers; k++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, kept, 0, k); const all = new Uint32Array(W * H); gl.readPixels(0, 0, W, H, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV, all); out.push(all); } if (gl.getError()) throw new Error("this graphics card does not give its light back"); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(kept); return out; };
const lay = (all) => { const kept = flat(gl.R11F_G11F_B10F, W, H, all.length); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); all.forEach((one, k) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, W, H, 1, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV, one)); return kept; };
const lit = {}; const lightOf = (name) => (lit[name] ??= stage.once(`light ${name}`, () => handed(light(EYES[name]), EYES[name].lights.length)).then(lay));

// ---------------------------------------------------------------- words that shine: a sheet for each place in the room

const PAD = 150;                                                   // room round the words for their glow
// [left, top, depth, width, height in metres; dots for a metre]
const SHEETS = {
  fridge: [-2.5, 2.12, .1, 1.3, .5, 620], tap: [-1.35, 1.72, .46, 1.2, .82, 620], wall: [0, 2.12, .035, 1.56, .98, 620], door: [.2, 2.16, .05, 1.4, .4, 620], hall: [1.66, 2.04, -.2, .8, 2.0, 640],
  train: [-2.4, 2.35, -1.2, 2.9, 1.5, 420], me: [-1, 1.08, 2.35, 2, .62, 800], rain: [-1.45, 2.05, -.118, 1.4, .95, 620], drop: [-1.2, 1.15, .2, .72, .4, 1500],
};
const sheet = Object.assign(document.createElement("canvas"), { width: 4096, height: 4096 }).getContext("2d");
{ let x = 0, y = 0, tall = 0; for (const s of Object.values(SHEETS).sort((a, b) => b[4] * b[5] - a[4] * a[5])) { const w = Math.ceil(s[3] * s[5]) + PAD * 2, h = Math.ceil(s[4] * s[5]) + PAD * 2; if (x + w > 4096) { x = 0; y += tall; tall = 0; } s.slot = [x, y, w, h]; x += w; tall = Math.max(tall, h); if (y + h > 4096) throw new Error("the sheets do not fit"); } }
const PLACES = Object.keys(SHEETS);
const css = (c, a = 1) => `rgb(${c.map((v) => Math.round(255 * v)).join(" ")} / ${a})`;
const face = (g, size, weight = 400) => { g.font = `${weight} ${size}px "Gill Sans"`; g.textBaseline = "alphabetic"; };
// Draws on the sheet of one place, in its own dots, from its own corner.
function on(place, fn) { const s = SHEETS[place], g = sheet; g.save(); g.beginPath(); g.rect(...s.slot); g.clip(); g.translate(s.slot[0] + PAD, s.slot[1] + PAD); fn(g, s[3] * s[5], s[4] * s[5]); g.restore(); }

// Each hears the time and says how brightly it shines.
const humming = (t) => { const one = (a, b) => t < a || t >= b ? 0 : 1; const run = one(...HUM) + one(AGAIN, 99); const start = t >= AGAIN ? .55 + .45 * soft((t - AGAIN) / .8) + .5 * Math.exp(-(t - AGAIN) * 9) : 1; const end = t < HUM[1] && t > HUM[1] - .5 ? 1 + .22 * Math.sin((t - HUM[1]) * 60) : 1; return run * start * end * (.93 + .05 * Math.sin(t * 5.3) + .03 * Math.sin(t * 13.1)); };
const since = (t, list) => { const i = list.findLastIndex((at) => t >= at - 1e-6); return i < 0 ? 99 : t - list[i]; };
const dripping = (t) => { const s = since(t, DRIPS); return Math.exp(-s * 3.4) * (s < 0 ? 0 : 1); };
const NOTES = TAKES.flatMap(({ at, wrong }, take) => TUNE.map(([beat, step, long], i) => ({ at: Math.round((at + beat * BEAT) * 30) / 30, step: i === wrong ? step + .5 : step, long: long * BEAT, i, take, wrong: i === wrong })));
const sounding = (t, n) => t < n.at ? 0 : Math.exp(-(t - n.at) * 1.5) * Math.min(1, (t - n.at) * 30 + .4);
const raining = (t) => soft(ramp(t, RAIN, FULL)) ** 1.5;
const passing = (t) => { const p = (t - TRAIN[0]) / (TRAIN[1] - TRAIN[0]); return p; };

const DROPS = Array.from({ length: 900 }, (_, i) => { const p = (i + .5) / 900, at = RAIN + .1 + (END + 3 - RAIN) * p ** .62; return { at, x: chance(i), y: chance(i + 500) ** 1.2 * .85, size: 26 + 62 * chance(i + 900) ** 2.2, word: ["t", "p", "k", "t", "d", "tk", "pt"][Math.floor(chance(i + 1300) * 7)], run: .3 + 1.2 * chance(i + 1700) }; });

function write(t) {
  const g = sheet; g.clearRect(0, 0, 4096, 4096);
  for (const { on: place, text, from, to, quiet, line = -1 } of NAMES) if (t >= from && t < to) on(place, (g, w) => {
    const a = quiet ? soft((t - from - .5) / .3) * .5 : Math.min(1, soft((t - from) / .1)) * (to < END ? 1 - soft((t - to + .35) / .35) : 1);
    if (a <= 0) return; g.globalAlpha = a; face(g, 92, 400);
    const at = { fridge: [0, 258], tap: [w / 2, 6], wall: [w / 2, 566], door: [w - 34, 92], me: [w / 2, 84] }[place]; g.textAlign = { fridge: "left", tap: "center", wall: "center", door: "right", me: "center" }[place];
    g.fillStyle = quiet ? "#8a8d8c" : css({ fridge: [1, .95, .84], tap: [.86, .96, 1], wall: line >= 0 ? [.86, .93, 1] : [1, .78, .84], door: [1, .93, .82], me: MINE }[place]);
    if (place === "fridge" && t < 23) g.textBaseline = "alphabetic"; if (line >= 0) { face(g, 142, 400); g.textAlign = "left"; at[0] = 16; at[1] = 190 + line * 180; }
    stage.says(text, () => g.fillText(text, at[0], at[1]));
  });
  // mmmmm, for as long as it hums
  const hum = humming(t); if (hum > .02) on("fridge", (g) => { face(g, 96, 700); g.textAlign = "left"; const word = "mmmmmmm"; g.globalAlpha = Math.min(1, hum); stage.says("mmmm", () => [...word].forEach((c, i) => { g.fillStyle = css([1, .80 + .08 * Math.sin(t * 9 - i * .9), .46]); g.fillText(c, i * 92, 158 + 5 * Math.sin(t * 21 - i * 1.3) * hum); })); });
  // tk: the letters jump out of the sink as the water does.
  const s = since(t, DRIPS), a = Math.exp(-Math.max(0, s - .28) * 5.5);
  if (s < 1.2) for (const [place, size, x, y] of [["tap", 190, .5, 330], ["drop", 330, .3, 470]]) on(place, (g, w) => { face(g, size, 300); g.textAlign = "center"; g.globalAlpha = a; g.fillStyle = css([.86, .96, 1]); const up = (k) => size * (.62 * Math.min(1, (s + .034) / .14) * (2 - Math.min(1, (s + .034) / .14)) - .5 * Math.max(0, s - .2 - k * .05) ** 2 * 3); stage.says("tk", () => { g.fillText("t", w * x - size * .2, y - up(0)); g.fillText("k", w * x + size * .2, y - up(1) * 1.12); }); });
  // The piano: five lines, and each note where it is high or low.
  if (t > TAKES[0].at - .2 && t < 17) on("wall", (g, w) => { const line = (k) => 400 - k * 44; const all = 1 - soft((t - 15.6) / 1); g.globalAlpha = .42 * all; g.fillStyle = css(ROSE); for (let k = 0; k < 5; k++) g.fillRect(70, line(k), w - 140, 3);
    for (const n of NOTES) { const loud = sounding(t, n); if (loud < .02 || (n.take === 0 && t >= TAKES[1].at - .2)) continue; g.globalAlpha = Math.min(1, (.42 + 1.2 * loud) * all); g.fillStyle = css(n.wrong ? [1, .3, .2] : [1, .74, .82]); g.save(); g.translate(130 + n.i * (w - 260) / 6, line(n.step * .5 + .5) + 2); g.rotate(-.35); g.beginPath(); g.ellipse(0, 0, 32, 23, 0, 0, 7); g.fill(); g.restore(); g.fillRect(130 + n.i * (w - 260) / 6 + 26, line(n.step * .5 + .5) - 128, 5, 122); } });
  // The train says its name once in every carriage: close together as it comes, wide apart as it goes.
  const p = passing(t); if (p > -.1 && p < 1.1) on("train", (g, w, h) => { face(g, 250, 700); g.textAlign = "center"; g.fillStyle = css([1, .84, .58]); const word = "a late train"; const x0 = mix(w + 1500, -1500, p), wideness = mix(.86, 1.7, soft(p)); stage.says("a late train", () => { g.textAlign = "left"; const long = g.measureText(word).width, wide = (k) => (g.measureText(word.slice(0, k)).width - long / 2) * wideness; [...word].forEach((c, i) => g.fillText(c, x0 + wide(i), 400)); }); });
  // Voices.
  const say = (words, place, till, draw) => { if (t >= words[0][1] && t < till) on(place, (g, w, h) => { const out = till < END ? 1 - soft((t - till + .5) / .5) : 1; words.forEach(([word, at], i) => { if (t < at) return; const next = words[i + 1]?.[1] ?? 1e9; g.globalAlpha = out * (t < next ? 1 : .78); g.fillStyle = css([1, .93, .82]); stage.says(word, () => draw(g, word, i, w, h)); }); }); };
  const stairs = (g, word, i, w) => { face(g, 250, 400); g.textAlign = "center"; const size = 250 * Math.min(1, (w - 96) / g.measureText(word).width); face(g, size, 400); g.fillText(word, w / 2 - 14, 232 + i * 290); };
  say(MUM, "hall", 20, stairs); say(NIGHT, "hall", 99, stairs);
  say(ME, "me", 22.2, (g, word, i, w) => { face(g, 210, 300); g.textAlign = "left"; g.fillStyle = css(MINE); const gap = g.measureText("Just ").width, all = g.measureText("Just thirsty.").width; g.fillText(word, (w - all) / 2 + (i ? gap : 0), 330); });
  // Rain, on the glass.
  if (t > RAIN) on("rain", (g, w, h) => stage.says("t p k", () => { for (const d of DROPS) { const s = t - d.at; if (s < 0) continue; const fall = Math.max(0, s - d.run) ** 1.6 * 60, y = d.y * h + 40 + fall; if (y > h + 60) continue; face(g, d.size, 400); g.textAlign = "center"; g.globalAlpha = Math.min(1, .55 + 1.2 * Math.exp(-s * 5)); g.fillStyle = css([.84, .93, 1]); g.fillText(d.word, 30 + d.x * (w - 60), y); } }));
}

// ---------------------------------------------------------------- one picture

const show = program(`${SCENE}\n${EYE}
    uniform sampler2DArray lights; uniform sampler2D sheet; uniform vec3 worth[24]; uniform int many; uniform float time, frame; uniform vec4 crop; out vec4 colour;
    const int PLACES = ${PLACES.length}; uniform vec4 where[PLACES], slot[PLACES]; uniform vec3 size[PLACES]; uniform float gain[PLACES], ring;
    vec3 shine(vec3 ro, vec3 rd, float far, float blur, float glow) {
      vec3 sum = vec3(0); for (int i = 0; i < PLACES; i++) { if (gain[i] <= 0.) continue; float t = (where[i].z - ro.z) / rd.z; if (t < 1e-3 || t > far) continue; vec2 q = ro.xy + rd.xy * t - where[i].xy; vec2 d = vec2(q.x, -q.y) * size[i].z + ${PAD}.; if (d.x < 0. || d.y < 0. || d.x > slot[i].z || d.y > slot[i].w) continue;
        vec2 uv = (slot[i].xy + d) / 4096.; float lod = blur > 0. ? log2(1. + blur * t * size[i].z) : -1.; vec2 e = min(d, slot[i].zw - d); float edge = smoothstep(0., 90., min(e.x, e.y));
        vec3 c = blur > 0. ? textureLod(sheet, uv, lod).rgb : texture(sheet, uv, -.6).rgb; c = c * c;
        if (glow > 0.) { vec3 a = textureLod(sheet, uv, 4.).rgb, b = textureLod(sheet, uv, 5.5).rgb; c += (a * a * .10 + b * b * .20) * edge * glow; }
        sum += c * gain[i]; }
      return sum;
    }
    float grain(vec2 p, float f) { uint v = mixed(uint(p.x) + mixed(uint(p.y) + mixed(uint(f)))); return float(v) / 4294967295.; }
    void main() {
      vec2 uv = crop.xy + at * crop.zw; vec3 c = vec3(0);
      vec2 up_ = vec2(uv.x, 1. - uv.y); for (int i = 0; i < many; i++) c += texture(lights, vec3(up_, float(i))).rgb * worth[i];
      vec3 words = vec3(0);
      for (int k = 0; k < 4; k++) {
        vec2 j = (vec2(k & 1, k >> 1) - .5) * .5 + vec2(.12, -.12) * (k == 0 || k == 3 ? 1. : -1.); vec3 rd = normalize(toward(uv + j / vec2(${W}, ${H}) * crop.zw)); Hit h = look(eye, rd); vec3 p = eye + rd * h.t, n = h.n; words += shine(eye, rd, h.t, 0., 1.);
        if (h.t > 900.) continue; Stuff s = stuff(h, p, n); if (s.shine <= 0.) continue;
        if (h.what == ${WATERY}.) { vec2 q = p.xz - vec2(${MOUTH[0]}, ${MOUTH[2]}); float d = length(q), front = ring * .34, w = sin((d - front) * 95.) * exp(-pow((d - front) * 9., 2.)) * exp(-ring * 1.6) * .16 / (1. + d * 4.); n = normalize(vec3(q.x / max(d, .01) * w, 1, q.y / max(d, .01) * w) + vec3(sin(p.x * 60. + time * 2.) , 0, cos(p.z * 50. + time * 1.6)) * .004); }
        float f = s.shine + (1. - s.shine) * pow(1. - clamp(dot(n, -rd), 0., 1.), 5.) * .7; if (h.what == ${WATERY}.) f = min(1., f * 4.); vec3 r = reflect(rd, n); if (dot(r, h.n) < 0.) r = reflect(r, h.n); vec3 o = p + h.n * 2e-3; Hit b = look(o, r);
        words += f * (s.shine > .5 ? s.c : vec3(1)) * shine(o, r, b.t, s.rough * .8, .6);
      }
      c += words * .25;
      // The film: lens, tone, grain.
      vec2 m = (at - .5) * vec2(1.78, 1); c *= 1. - .30 * smoothstep(.25, 1.05, length(m)); c = max(c, 0.);
      c = c * (1. + c * .12) / (1. + c * .92); float l = dot(c, vec3(.25, .65, .1)); c = mix(vec3(l), c, .9); c = pow(c, vec3(1. / 2.2)); 
      vec2 g = floor(at * vec2(${W}, ${H})); float a = grain(g, frame) + grain(g + 7000., frame) - 1., b = grain(floor(g / 2.) + 3000., frame) + grain(floor(g / 2.) + 11000., frame) - 1.; l = dot(c, vec3(.3, .6, .1));
      c += (a * .5 + b * .8) * .046 * (.30 + 2.4 * l * (1. - l)); colour = vec4(c * .975 + .012, 1);
    }`);
const inked = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, inked); gl.texStorage2D(gl.TEXTURE_2D, 9, gl.RGBA8, 4096, 4096); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

// How much each patch of light is worth now, by the sound it stands for.
function worth(t) {
  const w = LIGHTS.map(() => [0, 0, 0]), add = (i, c, k) => c.forEach((v, j) => { w[i][j] += v * v * k; }), near = t >= NEAR[0] && t < NEAR[1];
  add(0, AMBER, 1.35 * humming(t));
  add(1, WATER, (t > HUM[1] ? 5 : 2.6) * dripping(t));
  const quiet = t < 15.6 ? 1 : 1 - soft((t - 15.6) / 1); for (const n of NOTES) if (!(n.take === 0 && t >= TAKES[1].at - .2)) add(2 + Math.min(2, Math.floor(n.i / 7 * 3)), n.wrong ? [1, .3, .22] : ROSE, 2 * sounding(t, n) * quiet);
  const p = passing(t), x = p * (WINDOWS + 3) - 2; for (let i = 0; i < WINDOWS; i++) for (let car = 0; car < 3; car++) add(9 + i, LAMP, 2.2 * Math.max(0, 1 - Math.abs(x - car * 1.55 + 1 - i)) * (p > -.1 && p < 1.25 ? 1 : 0));
  const voices = (words, till, k) => words.forEach(([, at], i) => { const next = words[i + 1]?.[1] ?? at + .4; if (t >= at && t < till) add(5 + i, VOICE, k * (.55 + .75 * Math.exp(-Math.max(0, t - next) * 4)) * (till < END ? 1 - soft((t - till + .5) / .5) : 1)); });
  voices(MUM, 20, 2.6); voices(NIGHT, 99, 2.2);
  ME.forEach(([, at], i) => { if (t >= at && t < 22.2) add(20, MINE, .75 * (1 - soft((t - 21.7) / .5))); });
  const r = raining(t); let hits = [0, 0]; for (const d of DROPS) { const s = t - d.at; if (s >= 0 && s < 1.2) hits[d.x < .5 ? 0 : 1] += Math.exp(-s * 5) * (d.size / 60); }
  [21, 22].forEach((i, j) => add(i, SILVER, 17 * r + .5 * Math.min(hits[j], 3) * (1 - r)));
  for (const { on: place, from, to, quiet } of NAMES) if (!quiet && place === "wall" && from < 30 && t >= from && t < to) add(23, ROSE, .5 * Math.min(1, (t - from) * 8) * (to < END ? 1 - soft((t - to + .35) / .35) : 1));
  return w;
}

stage.draw(async (t) => {
  const near = t >= NEAR[0] && t < NEAR[1], eye = EYES[near ? "near" : "wide"], lights = await lightOf(near ? "near" : "wide"); write(t);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(show.made); seen(show, eye);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, lights); gl.uniform1i(show.at("lights"), 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, inked); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, sheet.canvas); gl.generateMipmap(gl.TEXTURE_2D); gl.uniform1i(show.at("sheet"), 1);
  const w = worth(t); gl.uniform3fv(show.at("worth"), eye.lights.flatMap((i) => w[i])); gl.uniform1i(show.at("many"), eye.lights.length);
  gl.uniform1f(show.at("time"), t); gl.uniform1f(show.at("frame"), Math.floor(t * stage.fps + .01)); gl.uniform1f(show.at("ring"), since(t, DRIPS));
  const k = near ? mix(1, .94, (t - NEAR[0]) / (NEAR[1] - NEAR[0])) : mix(1, .955, soft(t / END)); gl.uniform4f(show.at("crop"), (1 - k) * (near ? .5 : .5), (1 - k) * (near ? .55 : .42), k, k);
  const S = PLACES.map((p) => SHEETS[p]); gl.uniform4fv(show.at("where"), S.flatMap((s) => [s[0], s[1], s[2], 0])); gl.uniform4fv(show.at("slot"), S.flatMap((s) => s.slot)); gl.uniform3fv(show.at("size"), S.flatMap((s) => [s[3], s[4], s[5]]));
  gl.uniform1fv(show.at("gain"), PLACES.map((p) => near ? (p === "drop" || p === "rain" ? 3 : 0) : p === "drop" ? 0 : { wall: 1.5, me: 2 }[p] ?? 2.6));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
});

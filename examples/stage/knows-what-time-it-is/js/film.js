const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * p) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => p * p * (3 - 2 * p), DEG = Math.PI / 180;
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };

// ---------------------------------------------------------------- the day: what the clock says when
const DAY = [[0, 8.8], [3.6, 9.18], [4.2, 9.5], [6, 11.7], [8.2, 14.2], [9.7, 16.75], [10.5, 18.5], [10.9, 18.95], [11.3, 19], [13, 19.05], [21.999, 19.2], [22, 23], [30, 23.1]];
const hourAt = (t) => stage.keys(t, DAY.map(([a, b]) => [a, b, "linear"]));
// The sun over London on 25 October 2026: declination, and when it is due south.
const WINDOW = 13, CLOSE = 17, OFF = 22, EYES = 23.3, TOLD = EYES + 2, BREATH = 3.2;
const LAT = 51.5 * DEG, DECL = -12.2 * DEG, NOON = 11.74;
function sunAt(hour) {
  const h = (hour - NOON) * 15 * DEG, up = Math.asin(Math.sin(LAT) * Math.sin(DECL) + Math.cos(LAT) * Math.cos(DECL) * Math.cos(h)), west = Math.asin(clamp(Math.cos(DECL) * Math.sin(h) / Math.cos(up), -1, 1));
  return [-Math.cos(west) * Math.cos(up), Math.sin(up), -Math.sin(west) * Math.cos(up)];
}
const DOWN = NOON + Math.acos((Math.sin(-.833 * DEG) - Math.sin(LAT) * Math.sin(DECL)) / (Math.cos(LAT) * Math.cos(DECL))) / DEG / 15;
if (Math.floor(DOWN * 60) !== 16 * 60 + 46) throw new Error(`the sun sets at ${DOWN}, not at 16:46`);
const SHIFT = 14.75;      // when the lamp takes over; from then on its hour goes slower than the clock's

// ---------------------------------------------------------------- what is written: from, to, where, what
const INK = 0, PALE = 1;
const SAYS = [
  [0, 4, 1130, 60, INK, "<b>Second Shift</b>\nA lamp that takes over\nfrom the sun."],
  [4.8, 7.4, 1130, 60, INK, "The cat follows\nthe sun."],
  [10.9, WINDOW, 1130, 60, INK, "It is seven\nin the evening."],
  [WINDOW + .5, CLOSE, 1130, 250, INK, "The sun went down\ntwo hours ago."],
  [CLOSE + .5, CLOSE + 2.8, 150, 118, PALE, "The lamp knows\nwhat time it is."],
  [CLOSE + 2.8, OFF, 150, 118, PALE, "The cat does not."],
  [EYES + 1, 99, 150, 118, PALE, "<b>Second Shift</b>\nOff at eleven."],
  [TOLD, 99, 150, 118 + 2 * 73, PALE, "The cat has been\ninformed."],
];
const lines = SAYS.map(([from, to, x, y, how, text]) => { const p = document.createElement("p"); p.innerHTML = text; p.className = how ? "pale" : ""; p.style.cssText = `left:${x}px;top:${y}px`; document.querySelector("#says").append(p); return { p, from, to }; });

// ---------------------------------------------------------------- the cat: bones, thick at both ends
// [from, thick, to, thick, kind, stripes from, white]; kind 0 body, 1 ear, 2 leg, 3 tail, 4 head
const POSES = {
  // Rolled up, the nose under the tail.
  curl() {
    const R = .118, at = (deg, r = R, y = .085) => [r * Math.cos(deg * DEG), y, r * Math.sin(deg * DEG)], B = [];
    const spine = [[150, .074, .082], [190, .082, .084], [235, .088, .086], [280, .09, .088], [325, .088, .086], [365, .078, .08], [392, .058, .08]];
    let s = 0; for (let i = 1; i < spine.length; i++) { const a = spine[i - 1], b = spine[i], from = at(a[0], R, a[2]), to = at(b[0], R, b[2]); B.push([from, a[1], to, b[1], 0, s, 0]); s += Math.hypot(...add(to, from, -1)); }
    B.push([at(150, .12, .062), .062, at(112, .155, .035), .03, 2, .1, 0], [at(20, .13, .05), .035, at(75, .185, .022), .02, 2, .3, .6]);
    const tail = [[168, .2, .035], [140, .215, .03], [112, .215, .028], [86, .205, .028], [64, .2, .03]];
    for (let i = 1; i < tail.length; i++) B.push([at(...tail[i - 1]), .026 - i * .001, at(...tail[i]), .025 - i * .001, 3, .5 + i * .07, 0]);
    return { B, head: [.045, .088, .118], f: unit([-.55, -.28, .75]), u: unit([-.1, 1, .3]) };
  },
  // Upright, and looking.
  sit() {
    const B = [[[-.07, .09, 0], .1, [-.02, .19, 0], .085, 0, 0, 0], [[-.02, .19, 0], .085, [.045, .29, 0], .056, 0, .12, 0], [[.045, .25, 0], .06, [.06, .2, 0], .05, 2, .3, .7],
      [[-.03, .075, .06], .068, [.05, .03, .075], .028, 0, .05, 0], [[-.03, .075, -.06], .068, [.05, .03, -.075], .028, 0, .05, 0],
      [[.045, .22, .036], .036, [.085, .03, .033], .02, 2, .4, .2], [[.045, .22, -.036], .036, [.085, .03, -.033], .02, 2, .4, .2], [[.085, .019, .033], .019, [.112, .017, .034], .018, 2, .4, 1], [[.085, .019, -.033], .019, [.112, .017, -.034], .018, 2, .4, 1],
      [[-.16, .035, .02], .026, [-.12, .024, .13], .023, 3, .5, 0], [[-.12, .024, .13], .023, [-.0, .02, .16], .021, 3, .6, 0], [[.0, .02, .16], .021, [.1, .018, .12], .016, 3, .7, 0]];
    return { B, head: [.085, .345, 0], f: unit([1, .05, 0]), u: [0, 1, 0] };
  },
  // Fallen over with contentment.
  flop() {
    const B = [[[-.2, .078, 0], .08, [-.05, .082, -.01], .084, 0, 0, 0], [[-.05, .082, -.01], .084, [.12, .07, 0], .072, 0, .15, 0], [[.12, .068, 0], .07, [.21, .055, .005], .05, 0, .32, .3],
      [[.13, .05, .04], .034, [.2, .03, .2], .02, 2, .4, .4], [[.12, .035, .05], .032, [.13, .022, .23], .019, 2, .4, .4], [[-.2, .06, .03], .055, [-.13, .03, .22], .02, 2, .1, .2], [[-.22, .045, .04], .05, [-.22, .022, .24], .019, 2, .1, .2],
      [[-.27, .035, -.02], .027, [-.38, .024, .03], .024, 3, .5, 0], [[-.38, .024, .03], .024, [-.47, .022, .14], .017, 3, .6, 0]];
    return { B, head: [.265, .058, .02], f: unit([.6, .12, .8]), u: unit([.45, .75, -.5]) };
  },
  loaf() {
    const B = [[[-.16, .09, 0], .098, [-.03, .1, 0], .1, 0, 0, 0], [[-.03, .1, 0], .1, [.1, .098, 0], .086, 0, .13, 0], [[.1, .1, 0], .082, [.19, .15, 0], .055, 0, .26, .3],
      [[-.12, .07, .055], .07, [-.05, .055, .075], .054, 0, .05, 0], [[-.12, .07, -.055], .07, [-.05, .055, -.075], .054, 0, .05, 0],
      [[.09, .035, .045], .032, [.215, .022, .035], .021, 2, .4, .5], [[.09, .035, -.045], .032, [.215, .022, -.035], .021, 2, .4, .5],
      [[-.24, .04, .02], .026, [-.2, .026, .12], .024, 3, .5, 0], [[-.2, .026, .12], .024, [-.06, .022, .165], .022, 3, .6, 0], [[-.06, .022, .165], .022, [.07, .02, .15], .017, 3, .7, 0]];
    return { B, head: [.235, .2, 0], f: unit([1, -.12, 0]), u: unit([.1, 1, 0]) };
  },
};
const HEAD = .056, BONES = 28;
function cat(name, at, yaw, breath = 0, up_ = 0) {
  const pose = POSES[name](), { B } = pose, head = add(pose.head, [-.006 * up_, .012 * up_, 0]), f = unit(add(pose.f, [0, .10 * up_, 0])), { u } = pose, side = unit(cross(f, u)), up = cross(side, f);
  const on = (a, b, c) => add(add(add(head, f, a), up, b), side, c), all = [...B];
  all.push([on(-.010, .002, 0), HEAD - .004, on(.012, -.002, 0), .045, 4, 0, 0], [on(.024, .014, 0), .027, on(.050, -.006, 0), .0125, 4, 0, 0], [on(.040, -.031, 0), .0135, on(.047, -.031, 0), .011, 4, 0, 1]);
  for (const k of [-1, 1]) {
    all.push([on(.043, -.018, .0085 * k), .0175, on(.046, -.0195, .012 * k), .0165, 4, 0, 1], [on(.004, -.016, .030 * k), .029, on(.012, -.022, .034 * k), .022, 4, 0, 0]);
    all.push([on(-.002, .030, .027 * k), .026, on(-.006, .088, .042 * k), -.004, 1, 0, 0]);
  }
  const c = Math.cos(yaw), s = Math.sin(yaw), turn = ([x, y, z]) => [c * x + s * z, y, -s * x + c * z], put = (p) => add(turn(p), at);
  const bone = [], kind = []; let lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const [a, ra, b, rb, k, from, white] of all) for (let [p, r] of [[a, ra], [b, rb]]) { const q = put(p); r *= k ? 1 : 1 + breath; bone.push([...q, r]); lo = lo.map((x, i) => Math.min(x, q[i] - r)); hi = hi.map((x, i) => Math.max(x, q[i] + r)); if (p === a) kind.push([k, from, white, Math.hypot(...add(b, a, -1))]); }
  while (kind.length < BONES) { bone.push([0, -9, 0, 0], [0, -9, 0, 0]); kind.push([-1, 0, 0, 1]); }
  return { bone, kind, fore: turn([1, 0, 0]), bones: all.length, catBox: [lo.map((x) => x - .014), hi.map((x) => x + .014)], skull: put(head), face: turn(f), crown: turn(up) };
}

// ---------------------------------------------------------------- the room, in metres: x away from the window, y up, z towards us
const ROOM = [4.4, 2.9, 11], WIN = [1.9, 3.5, .42, 2.42];       // z from, to; y from, to
const LAMP = { foot: [.6, 0, 3.84], head: [.6, 1.56, 3.84] };

const film = stage.rays(document.querySelector("#film"), `
    uniform vec3 eye, right, up, ahead, S, H, sunI, lampI, sky, amb, head, aim, skull, face, crown, fore; uniform vec3 catBox[2]; uniform vec4 bone[${BONES * 2}], kind[${BONES}];
    uniform int bones; uniform float tan2, focus, lens, seed, hour, open, expo, night, glowing, shine_;
    const float PI = 3.14159265; const vec3 ROOM = vec3(${ROOM.join(", ")}); const vec4 WIN = vec4(${WIN.join(", ")}); const vec2 CLOCK = vec2(1.75, 1.95), CHAIR = vec2(3.45, .5); const float DEEP = .24, BAR = .11;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float noise3(vec3 p) { float i = floor(p.z), f = p.z - i; f = f * f * (3. - 2. * f); return mix(noise(p.xy + i * 17.31), noise(p.xy + (i + 1.) * 17.31), f); }
    float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .25 + noise(p * 4.3 + 3.) * .15 + noise(p * 8.7) * .1; }

    struct Hit { float far; vec3 n; int is; vec3 q; };
    void box(vec3 o, vec3 d, vec3 c, vec3 h, int is, inout Hit hit) {
      vec3 m = 1. / d, a = m * (o - c), k = abs(m) * h, lo = -a - k, hi = -a + k; float near = max(max(lo.x, lo.y), lo.z), back = min(min(hi.x, hi.y), hi.z);
      if (near > back || near < 1e-4 || near > hit.far) return; vec3 n = -sign(d) * step(lo.yzx, lo.xyz) * step(lo.zxy, lo.xyz), p = o + d * near - c, e = h - abs(p) + abs(n) * 9.; float rim = min(e.x, min(e.y, e.z));
      vec3 side = sign(p) * step(e.xyz, e.yzx) * step(e.xyz, e.zxy); n = normalize(n + side * .9 * smoothstep(.004, 0., rim)); hit = Hit(near, n, is, p);
    }
    bool meets(vec3 o, vec3 d, vec3 c, vec3 h) { vec3 m = 1. / d, a = m * (o - c), k = abs(m) * h, lo = -a - k, hi = -a + k; float back = min(min(hi.x, hi.y), hi.z); return max(max(lo.x, lo.y), lo.z) <= back && back > 0.; }
    void rod(vec3 o, vec3 d, vec3 a, vec3 b, float r, int is, inout Hit hit) {
      vec3 ba = b - a, oc = o - a; float bb = dot(ba, ba), bd = dot(ba, d), bo = dot(ba, oc), k2 = bb - bd * bd, k1 = bb * dot(oc, d) - bo * bd, k0 = bb * dot(oc, oc) - bo * bo - r * r * bb, h = k1 * k1 - k2 * k0; if (h < 0.) return; h = sqrt(h);
      float t = (-k1 - h) / k2, y = bo + t * bd; vec3 n;
      if (y > 0. && y < bb) n = (oc + d * t - ba * y / bb) / r; else { t = ((y < 0. ? 0. : bb) - bo) / bd; if (abs(k1 + k2 * t) >= h) return; n = ba * sign(y) / sqrt(bb); }
      if (t < 1e-4 || t > hit.far) return; hit = Hit(t, n, is, o + d * t - a);
    }

    // ------------------------------------------------ the cat
    uint near_ = 0xffffffffu;      // only the bones that this ray comes near
    void sieve(vec3 o, vec3 d) { near_ = 0u; for (int i = 0; i < bones; i++) { vec4 a = bone[i * 2], b = bone[i * 2 + 1]; vec3 m = (a.xyz + b.xyz) * .5 - o; float r = length(b.xyz - a.xyz) * .5 + max(a.w, b.w) + .034; if (dot(m, m) - pow(max(0., dot(m, d)), 2.) < r * r) near_ |= 1u << i; } }
    float cat(vec3 p, out float each[${BONES}]) {
      float d = 1e3;
      for (int i = 0; i < bones; i++) {
        each[i] = 1e3; if ((near_ >> i & 1u) == 0u) continue;
        vec4 a = bone[i * 2], b = bone[i * 2 + 1]; vec3 q = p - a.xyz, e = b.xyz - a.xyz; int what = int(kind[i].x);
        float h = clamp(dot(q, e) / dot(e, e), 0., 1.); vec3 w = q - e * h; if (what == 1) w += face * dot(w, face) * .9;
        float own = (length(w) - mix(a.w, b.w, h)) * (what == 1 ? .62 : 1.), k = what == 1 ? .010 : what == 3 ? .014 : what == 4 ? .016 : .04; each[i] = own;
        float m = max(k - abs(d - own), 0.) / k; d = min(d, own) - m * m * k * .25;
      }
      return d;
    }
    const float COAT = .010;
    float pelt(vec3 p) { float e[${BONES}]; return cat(p, e); }
    bool catSpan(vec3 o, vec3 d, float far, out float f, out float g) { vec3 m = 1. / d, a = (catBox[0] - o) * m, b = (catBox[1] - o) * m, lo = min(a, b), hi = max(a, b); f = max(1e-4, max(lo.x, max(lo.y, lo.z))); g = min(far, min(hi.x, min(hi.y, hi.z))); return f < g; }
    bool catHides(vec3 o, vec3 d, float far) { float f, g; if (!catSpan(o, d, far, f, g)) return false; sieve(o, d); if (near_ == 0u) return false; for (int i = 0; i < 28 && f < g; i++) { float s = pelt(o + d * f) - .003; if (s < .0006) return true; f += max(s * .8, .002); } return false; }
    void furry(vec3 o, vec3 d, inout Hit hit) {
      float f, g; if (!catSpan(o, d, hit.far, f, g)) return; sieve(o, d); if (near_ == 0u) return; float s = 1.;
      for (int i = 0; i < 90 && f < g; i++) { s = pelt(o + d * f) - COAT; if (s < .0006) break; f += max(s * .85, .001); } if (s > .003 || f >= g) return;
      // The coat is thin air in which a ray sooner or later meets a hair.
      float e[${BONES}];
      for (int i = 0; i < 110 && f < g; i++) {
        vec3 p = o + d * f; float deep = 1. - cat(p, e) / COAT; if (deep < .02) { f += max(COAT * .2, -COAT * deep * .9); continue; }
        // Which bone's hair this is: near a joint, by chance, so that no seam shows.
        int who = 0; float best = 1e3; for (int j = 0; j < bones; j++) { float k = e[j] - log(chance() + 1e-4) * (kind[j].x == 1. ? .0012 : .006); if (k < best) { best = k; who = j; } }
        vec4 a = bone[who * 2], b = bone[who * 2 + 1]; float k = kind[who].x; vec3 ax = normalize(b.xyz - a.xyz + 1e-5), q = p - a.xyz; float along = dot(q, ax);
        vec3 nose = p - skull - face * .06, F = k == 0. ? normalize(mix(-fore - vec3(0, .55, 0), vec3(0, -1, 0) + .1 * fore, smoothstep(-.09, -.03, dot(p - skull, fore)) * step(p.y, skull.y))) : k == 4. || k == 1. ? normalize(nose + 1e-4) : ax, x = normalize(cross(F, abs(F.y) < .8 ? vec3(0, 1, 0) : fore)), w = cross(F, x);
        vec3 h = k == 4. || k == 1. ? vec3(normalize(nose) * 24. + length(nose) * vec3(9., 3., 5.)) : vec3(dot(p, x) * 480., dot(p, w) * 480., dot(p, F) * 55.); if (k == 2. || k == 3.) h = vec3(dot(q, x) * 480., dot(q, w) * 480., along * 75.);
        float strand = noise3(h - vec3(0, 0, deep)) * .55 + noise3(h * 2.3 + 7.) * .45;
        if (deep > .95 || chance() < smoothstep(.05, 1., deep * 1.25 + (strand - .5) * 1.3) * .75) {
          vec2 E = vec2(.0025, -.0025); vec3 n = normalize(E.xyy * pelt(p + E.xyy) + E.yyx * pelt(p + E.yyx) + E.yxy * pelt(p + E.yxy) + E.xxx * pelt(p + E.xxx));
          n = normalize(n + (strand - .5) * 1.1 * normalize(cross(F, n) + 1e-4) + .2 * F * deep + (vec3(chance(), chance(), chance()) - .5) * .4);
          hit = Hit(f, n, 9, vec3(along + kind[who].y, float(who), strand)); return;
        }
        f += COAT * .2;
      }
    }
    // Whiskers: lines so thin that a ray either meets one or does not.
    bool whisker(vec3 o, vec3 d, float far) {
      vec3 side = cross(face, crown);
      for (int i = 0; i < 10; i++) {
        float s = i < 5 ? 1. : -1., n = float(i % 5); vec3 a = skull + face * (.05 - n * .001) - crown * (.017 + .003 * mod(n, 2.)) + side * s * (.018 + n * .001), b = a + side * s * (.078 - .007 * abs(n - 2.)) + face * (.004 - .006 * n) + crown * (.016 - .011 * n);
        vec3 u = b - a, w = o - a; float uu = dot(u, u), ud = dot(u, d), uw = dot(u, w), dw = dot(d, w), q = clamp((uw - ud * dw) / (uu - ud * ud), 0., 1.); vec3 c = a + u * q - crown * .010 * q * q; float t = dot(c - o, d); if (t > 0. && t < far && length(o + d * t - c) < .00055 * (1.15 - q)) return true;
      } return false;
    }
    vec3 coat(vec3 p, vec3 q) {
      int who = int(q.y + .5); float k = kind[who].x, along = q.x; vec3 l = p - skull; vec3 m = vec3(dot(l, face), dot(l, crown), dot(l, cross(face, crown))); float side = abs(m.z);
      vec3 pale = vec3(.80, .43, .18), dark = vec3(.50, .17, .045);
      float wave = sin(along * (k == 3. ? 150. : 128.) + 4. * noise(p.xz * 22. + p.y * 9.) + 2. * noise(p.yz * 70.)), stripe = smoothstep(.0, .9, wave) * .75 * smoothstep(.2, .55, noise(p.xz * 31. + p.y * 40. + 5.));
      if (k == 4. || k == 1.) { float a = m.z * (460. - 1800. * m.y) + 1.57 + 1.3 * (noise(m.zy * 90.) - .5); stripe = .8 * smoothstep(.2, .9, sin(a)) * smoothstep(.018, .034, m.y) * smoothstep(.040, .030, side) * (k == 4. ? 1. : 0.);
        float cheek = abs(m.y + .004 - .35 * (side - .03)); stripe = max(stripe, .7 * smoothstep(.005, .0015, min(cheek, abs(m.y + .022 - .25 * (side - .03)))) * smoothstep(.036, .044, side) * step(m.x, .034)); }
      vec3 c = mix(pale, dark, stripe); c = mix(c, c * vec3(1.12, 1.2, 1.35), smoothstep(.45, .9, q.z)); c *= .72 + .56 * q.z;
      float white = kind[who].z; if (k == 4.) { float rag = .010 * (noise(m.zy * 420.) - .5); white = max(max(white * smoothstep(-.004, -.010, m.y + rag), smoothstep(.004, -.004, length(vec2(m.z * .85, m.y + .024)) - .024 + rag)), .85 * smoothstep(.0045, .0015, side + rag * .7 - .002 + .25 * max(0., m.y - .004)) * smoothstep(.026, .008, m.y) * step(.03, m.x)); }
      c = mix(c, vec3(.88, .82, .74), clamp(white, 0., 1.));
      if (k == 1. && m.x > -.004 && dot(l, face) > .0) c = mix(c, vec3(.86, .5, .42), .55 * smoothstep(.034, .05, m.y) * smoothstep(.075, .06, m.y));
      if (k == 4. && m.x > .03) { c = mix(c, vec3(.80, .36, .32), smoothstep(.001, -.0006, max(side - .0062 + max(0., -(m.y + .0065)), abs(m.y + .0085) - .0042)) * step(.05, m.x)); c = mix(c, vec3(.20, .10, .07), .6 * smoothstep(.0014, .0005, m.y > -.0215 ? side : abs(m.y + .0215 + .0045 * sin(min(side, .0155) * 200.))) * step(m.y, -.012) * step(side, .0150) * step(.045, m.x)); }
      // Shut, an eye is one dark line that smiles.
      if (k == 4. && m.x > .012) { vec2 e = vec2(side - .025, m.y - .008); float line = abs(e.y + .004 - 20. * e.x * e.x); c = mix(c, vec3(.07, .03, .02), (1. - open) * smoothstep(.0028, .0010, line + 1.2 * max(0., abs(e.x) - .007) * .12) * smoothstep(.0145, .011, abs(e.x))); }
      return c;
    }

    // ------------------------------------------------ the window: what of the sun gets through it
    float slot(float x, float a, float b, float w) { return smoothstep(a - w, a + w, x) * smoothstep(b + w, b - w, x); }
    float pane(vec3 p, vec3 l) {
      if (l.x > -.02) return 0.; float t = p.x / -l.x, w = .0035 + t * .0055; vec2 a = (p + l * t).zy, b = (p + l * (t + BAR / -l.x)).zy, c = (p + l * (t + DEEP / -l.x)).zy;
      float s = slot(a.x, WIN.x, WIN.y, w) * slot(a.y, WIN.z, WIN.w, w) * slot(c.x, WIN.x, WIN.y, w) * slot(c.y, WIN.z, WIN.w, w) * slot(b.x, WIN.x + .06, WIN.y - .06, w) * slot(b.y, WIN.z + .06, WIN.w - .06, w); if (s <= 0.) return 0.;
      vec2 u = (b - WIN.xz) / (WIN.yw - WIN.xz); vec2 size = WIN.yw - WIN.xz; float v = abs(u.x - .5) * size.x, h = min(abs(u.y - .36), abs(u.y - .68)) * size.y, thin = smoothstep(.042 - w, .042 + w, v) * smoothstep(.014 - w, .014 + w, h);
      return s * thin;
    }
    // The house over the road, by day and by night.
    vec3 outside(vec3 o, vec3 d) {
      float t = (-13. - o.x) / d.x; vec3 p = o + d * t; float eaves = 3.5, roof = 4.5, stack = abs(mod(p.z + 1.2, 6.9) - 3.45);
      vec2 pot = vec2(abs(stack - .28), p.y - roof - 1.15); bool chimney = (stack < .62 && p.y < roof + .9) || (stack < .7 && abs(p.y - roof - .85) < .07) || (pot.x < .12 && pot.y < .2 && pot.y > -.4);
      if (p.y > roof && !chimney) {
        float high = clamp((p.y - roof) / 9., 0., 1.); vec3 c = sky * mix(1.2, .85, high) * mix(vec3(1), mix(vec3(1.9, 1.25, .95), vec3(.9), smoothstep(0., .5, high)), night); vec2 g = vec2(p.z, p.y) * 1.3, id = floor(g);
        return c + night * 1.1 * step(.90, hash(id + 2.)) * smoothstep(.055, .02, length(fract(g) - .3 - .4 * vec2(hash(id), hash(id + 5.)))) * vec3(.85, .92, 1);
      }
      vec3 c = p.y > eaves && !(chimney && p.y > roof) ? vec3(.13, .15, .19) * (.8 + .4 * hash(floor(vec2(p.z * 3.5 + floor(p.y * 5.) * .5, p.y * 5.)))) : vec3(.36, .25, .21) * (.82 + .36 * hash(floor(vec2(p.z * 4. + floor(p.y * 13.) * .5, p.y * 13.)))); if (abs(p.y - eaves) < .09) c = vec3(.5);
      vec2 g = vec2(p.z / 2.3 + .31, (p.y + 5.75) / 3.1), id = floor(g), f = fract(g) - .5; vec3 lit = vec3(0); vec2 m = f * vec2(2.3, 3.1);
      if (p.y < eaves && abs(m.x) < .62 && abs(m.y) < 1.) {
        bool glass = abs(m.x) > .03 && abs(m.x) < .55 && abs(m.y) > .03 && abs(m.y) < .93; c = glass ? vec3(.10, .12, .14) : vec3(.75); float k = hash(id + 3.);
        if (glass && k > .45) { lit = mix(vec3(1., .50, .17), vec3(1., .72, .40), hash(id + 9.)) * (.3 + .45 * hash(id + 5.)) * (1. - .45 * smoothstep(.2, .55, abs(m.x)) * step(.6, hash(id + 7.))) * (.8 + .25 * m.y); if (hash(id + 8.) > .6 && m.y > .1) lit *= .55; }
        // There is another one over there.
        if (id == vec2(-1., 1.)) { lit = vec3(1., .62, .28) * (.75 + .2 * m.y); vec2 u = m - vec2(.27, -.93); float body = length(u * vec2(1.25, .72) - vec2(0, .14)) - .19, skull = length(u - vec2(0, .50)) - .115, ears = max(abs(abs(u.x) - .072) * 1.7 + (u.y - .69), .5 - u.y); if (min(min(body, skull), ears) < 0.) lit = vec3(.012); if (!glass) lit = vec3(0); }
      }
      return c * (sky * .42 + night * vec3(.035, .04, .06)) + lit * night * 1.5;
    }

    Hit shell(vec3 o, vec3 d) {
      vec3 m = 1. / d, t = mix(-o, ROOM - o, step(0., d)) * m; float f = min(t.x, min(t.y, t.z)); vec3 p = o + d * f; Hit h = Hit(f, vec3(0), 0, vec3(0));
      if (f == t.y) { h.n = vec3(0, -sign(d.y), 0); h.is = d.y < 0. ? 1 : 12; return h; }
      if (f == t.z) { h.n = vec3(0, 0, -sign(d.z)); h.is = 2; return h; }
      h.n = vec3(-sign(d.x), 0, 0); h.is = 3; if (d.x > 0. || p.z < WIN.x || p.z > WIN.y || p.y < WIN.z || p.y > WIN.w) return h;
      vec3 lo = vec3(-DEEP, WIN.z, WIN.x), hi = vec3(1, WIN.w, WIN.y); t = mix(lo - o, hi - o, step(0., d)) * m; f = min(t.x, min(t.y, t.z)); h.far = f;
      if (f == t.x) { h.is = 0; return h; } h.is = 5; h.n = f == t.y ? vec3(0, -sign(d.y), 0) : vec3(0, 0, -sign(d.z)); return h;
    }
    void chair(vec3 o, vec3 d, inout Hit hit) {
      if (!meets(o, d, vec3(CHAIR.x, .45, CHAIR.y), vec3(.3, .46, .3))) return;
      float c = cos(-.35), s = sin(-.35); mat3 r = mat3(c, 0, -s, 0, 1, 0, s, 0, c); vec3 lo = r * (o - vec3(CHAIR.x, 0, CHAIR.y)), ld = r * d; Hit own = hit; own.is = -1;
      box(lo, ld, vec3(0, .45, 0), vec3(.205, .012, .2), 10, own); for (int i = 0; i < 2; i++) { float x = i == 0 ? -.18 : .18; rod(lo, ld, vec3(x, 0, .19), vec3(x * .95, .44, .17), .014, 10, own); rod(lo, ld, vec3(x, 0, -.21), vec3(x, .88, -.2), .014, 10, own); }
      box(lo, ld, vec3(0, .82, -.2), vec3(.19, .05, .009), 10, own); box(lo, ld, vec3(0, .66, -.2), vec3(.17, .02, .008), 10, own); box(lo, ld, vec3(0, .2, .18), vec3(.17, .01, .009), 10, own); if (own.is > 0) { own.n = own.n * r; hit = own; }
    }
    void things(vec3 o, vec3 d, inout Hit hit) {
      // The lamp: foot, stem, yoke, head.
      if (meets(o, d, vec3(head.x, .87, head.z), vec3(.3, .92, .3))) {
        vec3 foot = vec3(head.x, 0, head.z); rod(o, d, foot, foot + vec3(0, .022, 0), .15, 7, hit); rod(o, d, foot, vec3(head.x, head.y - .235, head.z), .011, 7, hit);
        vec3 ax = normalize(cross(aim, vec3(0, 1, 0)));
        rod(o, d, head - ax * .222 + vec3(0, -.235, 0), head + ax * .222 + vec3(0, -.235, 0), .008, 7, hit); rod(o, d, head - ax * .222 + vec3(0, -.235, 0), head - ax * .222 + vec3(0, .012, 0), .008, 7, hit); rod(o, d, head + ax * .222 + vec3(0, -.235, 0), head + ax * .222 + vec3(0, .012, 0), .008, 7, hit);
        rod(o, d, head - ax * .235, head + ax * .235, .012, 7, hit); Hit own = hit; own.is = -1; rod(o, d, head - aim * .055, head + aim * .04, .205, 7, own); if (own.is > 0) { if (dot(own.n, aim) > .9) { float r = length(o + d * own.far - head - aim * dot(o + d * own.far - head, aim)); if (r < .19) own.is = 8; } hit = own; }
      }
      // A station clock, and a chair for whoever lives here.
      if (d.z < 0.) rod(o, d, vec3(CLOCK, 0), vec3(CLOCK, .05), .26, 11, hit);
      chair(o, d, hit);
      // The window's own wood.
      if (d.x != 0. && meets(o, d, vec3(-BAR, (WIN.z + WIN.w) * .5, (WIN.x + WIN.y) * .5), vec3(.05, 1.1, .9))) {
        vec2 c = vec2(WIN.x + WIN.y, WIN.z + WIN.w) * .5, h = vec2(WIN.y - WIN.x, WIN.w - WIN.z) * .5;
        for (int i = 0; i < 2; i++) { float s = float(i) * 2. - 1.; box(o, d, vec3(-BAR, c.y, c.x + s * (h.x - .03)), vec3(.03, h.y, .03), 6, hit); box(o, d, vec3(-BAR, c.y + s * (h.y - .03), c.x), vec3(.03, .03, h.x), 6, hit); box(o, d, vec3(-BAR, WIN.z + h.y * 2. * (i == 0 ? .36 : .68), c.x), vec3(.02, .014, h.x), 6, hit); }
        box(o, d, vec3(-BAR, c.y, c.x), vec3(.034, h.y, .042), 6, hit);
      }
    }
    bool hidden(vec3 o, vec3 d, float far) { Hit h = Hit(far, vec3(0), -1, vec3(0)); chair(o, d, h); if (h.is > 0) return true; if (meets(o, d, vec3(head.x, .87, head.z), vec3(.3, .92, .3))) {
        rod(o, d, vec3(head.x, 0, head.z), vec3(head.x, head.y - .235, head.z), .011, 7, h); if (h.is > 0) return true; vec3 ax = normalize(cross(aim, vec3(0, 1, 0))); rod(o, d, head - aim * .055, head + aim * .04, .205, 7, h); if (h.is > 0) return true;
        rod(o, d, head - ax * .222 + vec3(0, -.235, 0), head + ax * .222 + vec3(0, -.235, 0), .008, 7, h); rod(o, d, head - ax * .222 + vec3(0, -.235, 0), head - ax * .222, .008, 7, h); rod(o, d, head + ax * .222 + vec3(0, -.235, 0), head + ax * .222, .008, 7, h); rod(o, d, vec3(head.x, 0, head.z), vec3(head.x, .022, head.z), .15, 7, h); if (h.is > 0) return true; }
      return catHides(o, d, far); }
    Hit meet(vec3 o, vec3 d, bool hair) { Hit hit = shell(o, d); things(o, d, hit); if (hair) furry(o, d, hit); return hit; }

    // ------------------------------------------------ what things are made of
    vec3 stuff(inout Hit hit, vec3 p, out float shine, out float rough) {
      shine = 0.; rough = .3;
      if (hit.is == 1) { vec2 g = p.xz / .36, id = floor(g), f = fract(g); float odd = mod(id.x + id.y, 2.), gap = smoothstep(.004, .010, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y))), v = hash(id), cloud = fbm(p.xz * 5. + id * 3.7);
        vec3 c = odd < .5 ? vec3(.74, .73, .68) : vec3(.17, .29, .28); c *= .9 + .16 * v + .2 * (cloud - .5); c = mix(c, vec3(.3, .31, .29), smoothstep(.62, .8, fbm(p.xz * 1.7 + 4.)) * .12); shine = .9 * gap; rough = .035 + .05 * cloud; hit.n = normalize(hit.n + .012 * vec3(v - .5, 0, hash(id + 7.) - .5) + .004 * vec3(noise(p.xz * 60.) - .5, 0, noise(p.xz * 60. + 9.) - .5)); float cord = abs(p.z - 3.84 + .62 * (1. - p.x / .6) + .16 * sin(p.x * 9.5)) / (1. + .8 * abs(cos(p.x * 9.5))); if (p.x < .6) { c *= 1. - .4 * smoothstep(.016, .004, cord - .002); c = mix(c, vec3(.75, .17, .04), smoothstep(.0055, .0035, cord)); } return c * mix(.45, 1., gap); }
      if (hit.is == 2 || hit.is == 3) { vec2 q = hit.is == 2 ? p.xy : p.zy; float t = fbm(q * 3. + 3.); vec3 u = hit.is == 2 ? vec3(1, 0, 0) : vec3(0, 0, 1); hit.n = normalize(hit.n + .05 * (noise(q * 55.) - .5) * u + .05 * (noise(q * 55. + 30.) - .5) * vec3(0, 1, 0)); if (p.y < .13) { shine = .5; return vec3(.78, .78, .74); } return vec3(.50, .69, .61) * (.94 + .12 * t); }
      if (hit.is == 12) return vec3(.8);
      if (hit.is == 5 || hit.is == 6) { shine = .5; rough = .15; return vec3(.82, .82, .79); }
      if (hit.is == 7) { shine = 1.; rough = .06; return vec3(.86, .20, .045); }
      if (hit.is == 10) { shine = .5; rough = .2; return vec3(.75, .75, .70); }
      if (hit.is == 11) {
        vec2 q = p.xy - CLOCK; float r = length(q), a = atan(q.x, q.y); shine = .6; rough = .02; if (r > .243) return vec3(.10, .16, .15); vec3 c = vec3(.86, .85, .80);
        float k = abs(fract(a / (2. * PI) * 60. + .5) - .5) * 2. * PI / 60. * r, k5 = abs(fract(a / (2. * PI) * 12. + .5) - .5) * 2. * PI / 12. * r, ink = max(smoothstep(.0035, .002, k) * slot(r, .213, .228, .002), smoothstep(.0085, .007, k5) * slot(r, .175, .228, .002));
        vec2 h = vec2(sin(hour / 12. * 2. * PI), cos(hour / 12. * 2. * PI)), m = vec2(sin(hour * 2. * PI), cos(hour * 2. * PI)); float u = dot(q, h), v = dot(q, m);
        ink = max(ink, smoothstep(.0115, .010, abs(dot(q, vec2(-h.y, h.x)))) * slot(u, -.045, .135, .002)); ink = max(ink, smoothstep(.0075, .006, abs(dot(q, vec2(-m.y, m.x)))) * slot(v, -.05, .205, .002)); return mix(c, vec3(.06, .08, .08), ink); }
      if (hit.is == 9) return coat(p, hit.q);
      return vec3(.6);
    }

    // ------------------------------------------------ light
    vec3 around(vec3 n) { float a = chance() * 2. * PI, z = chance() * 2. - 1.; return normalize(n + vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z) * .999); }
    // The lamp lays the same window on floor and wall that the sun did, only from another place.
    float beam(vec3 p) { vec3 d = normalize(p - head); if (dot(d, aim) < .15) return 0.; Hit h = shell(head, d); return h.is == 1 || h.is == 3 ? pane(head + d * h.far, H) * smoothstep(.15, .4, dot(d, aim)) : 0.; }
    float reach(vec3 p) { vec3 d = p - head; return clamp(5.6 / dot(d, d), .3, 2.2); }
    vec3 plain(vec3 p, vec3 n, bool lit) {     // cheap light, for what is seen second hand
      vec3 e = amb; vec3 w = vec3(-.1, (WIN.z + WIN.w) * .5, (WIN.x + WIN.y) * .5) - p; float r = dot(w, w); w /= sqrt(r); e += sky * 2.6 * max(0., dot(n, w)) * max(0., -w.x) / (PI * (r + .6));
      if (lit) { e += sunI * pane(p, S) * max(0., dot(n, S)); if (lampI.x > 0.) e += lampI * beam(p) * reach(p) * max(0., dot(n, normalize(head - p))); } return e;
    }
    float sunny, lampy;      // how much of the sun and of the lamp gets to the place last asked about
    vec3 falls(vec3 p, vec3 n) {
      vec3 e = vec3(0), o = p + n * 6e-4; float c; sunny = sunI.x > 0. ? pane(p, S) : 0.; lampy = lampI.x > 0. ? beam(p) : 0.;
      if (sunI.x > 0. && (c = dot(n, S)) > 0.) { if (sunny > .001 && !hidden(o, normalize(S + .009 * (vec3(chance(), chance(), chance()) - .5)), 1e3)) e += sunI * sunny * c; }
      if (lampI.x > 0.) { float a = chance() * 2. * PI, r = sqrt(chance()) * .06; vec3 ax = normalize(cross(aim, vec3(0, 1, 0))), from = head + aim * .04 + (ax * cos(a) + cross(ax, aim) * sin(a)) * r, l = from - o; float far = length(l); l /= far; c = dot(n, l); if (c > 0.) if (lampy > .001 && !catHides(o, l, far)) e += lampI * lampy * c * reach(p); }
      // The sky, through the window.
      vec3 at_ = vec3(-.02, mix(WIN.z, WIN.w, chance()), mix(WIN.x, WIN.y, chance())), l = at_ - o; float far = length(l); l /= far; c = dot(n, l); float area = (WIN.y - WIN.x) * (WIN.w - WIN.z) * .8;
      if (c > 0. && l.x < 0. && !hidden(o, l, far)) e += sky * mix(.45, 1.1, smoothstep(-.25, .25, l.y)) * area * c * -l.x / (PI * max(far * far, .05));
      // The bright patch lights the room again: a point of it, chosen by chance.
      float ls = lampI.x / max(lampI.x + sunI.x, 1e-6); bool lamp = chance() < ls; vec3 D = lamp ? H : S, I = lamp ? lampI / ls : sunI / max(1. - ls, 1e-6);
      if (D.x < -.02 && lampI.x + sunI.x > 0.) { vec3 w = vec3(0, mix(WIN.z, WIN.w, chance()), mix(WIN.x, WIN.y, chance())); Hit h = shell(w + vec3(1e-3, 0, 0), -D); vec3 q = w - D * h.far; vec3 k = q - o; float r = length(k); k /= r; float cp = dot(n, k), cq = -dot(h.n, k);
        if (cp > 0. && cq > 0. && !catHides(o, k, r - .01)) { vec3 b = h.is == 1 ? vec3(.46, .51, .48) : vec3(.50, .69, .61); e += I * b * pane(q, D) * area / .8 * -D.x * cp * cq / (PI * max(r * r, .09)); } }
      return e;
    }
    void seen(vec3 o, vec3 d) {
      Hit hit = meet(o, d, true); far = min(hit.far, 40.); facing = hit.n;
      if (hit.is == 0) {
        glow = outside(o, d) * mix(2.4, 1.3, night); far = 30.;
        // By night the panes give the room back.
        if (night > .05) { vec3 q = o + d * ((-BAR - o.x) / d.x), l = vec3(-d.x, d.yz); Hit m = meet(q + vec3(BAR + .001, 0, 0) + l * 1e-3, l, true); if (m.is == 8) glow += night * .07 * lampI; else if (m.is > 0) { float s, r; vec3 w = q + l * m.far, b = stuff(m, w, s, r); glow += night * .07 * b * plain(w, m.n, true); } }
        return;
      }
      if (hit.far < 3. && bones > 0 && whisker(o, d, hit.far)) { vec3 p = skull + face * .05, n = face; paint = vec3(.8, .76, .7); light = plain(p, normalize(eye - p), true) * .8 + amb; far = dot(p - o, d); return; }
      vec3 p = o + d * hit.far; float shine, rough; paint = stuff(hit, p, shine, rough);
      if (hit.is == 8) { float r = length(p - head); glow = lampI * mix(1.4, .7, r / .15) + vec3(.02) + (1. - glowing) * sky * .1; paint = vec3(0); return; }
      light = falls(p, hit.n); hint = dot(sunI, vec3(.3)) * sunny + dot(lampI, vec3(.3)) * lampy;
      vec3 l = around(hit.n), q; float s2, r2; Hit next = meet(p + hit.n * 6e-4, l, true);
      if (next.is > 0 && next.is != 8) { q = p + hit.n * 6e-4 + l * next.far; vec3 b = stuff(next, q, s2, r2); light += b * plain(q, next.n, false) * (hit.is == 9 && next.far < .03 ? .8 : 1.); }
      if (shine > 0.) {
        vec3 r = reflect(d, normalize(hit.n + rough * (vec3(chance(), chance(), chance()) - .5) * 1.4)); float f = .04 + .7 * pow(1. - max(0., dot(-d, hit.n)), 5.); Hit m = meet(p + hit.n * 6e-4, r, true); vec3 got;
        if (m.is == 0) got = outside(p, r); else if (m.is == 8) got = lampI; else { q = p + hit.n * 6e-4 + r * m.far; vec3 b = stuff(m, q, s2, r2); got = b * plain(q, m.n, true); }
        glow += shine * f * min(got, vec3(14));
      }
      if (hit.is == 9 && open > 0.) { vec3 w = p - skull; vec3 m = vec3(dot(w, face), dot(w, crown), dot(w, cross(face, crown))); vec2 e = vec2(abs(m.z) - .0235, m.y - .010); float r = length(e * vec2(1., 1.12)), ball = smoothstep(.0135, .0125, r) * smoothstep(.0145 * open + .0005, .0145 * open - .0015, abs(e.y - .2 * abs(e.x) + .002)); if (m.x > .012) { glow = mix(glow, mix(vec3(.62, 1.05, .50), vec3(.30, .72, .34), smoothstep(.002, .0105, r)) * mix(1., .12, smoothstep(.0105, .0120, r)) * shine_, ball); paint *= 1. - ball; } }
      light = min(light, vec3(40));
    }
    void ray() {
      vec2 s = (at + (vec2(chance(), chance()) + vec2(chance(), chance()) - 1.) * .75 / vec2(1920, 1080)) * 2. - 1.; s.y = -s.y; vec3 d = normalize(ahead + right * s.x * tan2 * 16. / 9. + up * s.y * tan2);
      vec3 to = eye + d * focus / dot(d, ahead); float a = chance() * 2. * PI, r = sqrt(chance()) * lens; vec3 from = eye + right * cos(a) * r + up * sin(a) * r; seen(from, normalize(to - from));
    }
    vec3 finish(vec3 v) {
      vec2 px = at * vec2(1920, 1080), c = at - .5; v *= expo * (1. - .5 * dot(c, c)); v = v * (2.51 * v + .03) / (v * (2.43 * v + .59) + .14); v = pow(clamp(v, 0., 1.), vec3(1. / 2.2));
      v = mix(vec3(dot(v, vec3(.3, .59, .11))), v, .96); float g = hash(px * .73 + seed * 91.7) + hash(floor(px / 2.) + seed * 37.1) - 1.; float m = dot(v, vec3(.333)); v += g * .034 * (.25 + m * (1. - m) * 2.6); return .02 + .96 * v;
    }`);

// ---------------------------------------------------------------- frame by frame
// What the cat does: from when, how, which way it faces, and perhaps how far beside the place that `lightAt` gives.
const CATS = [[0, "curl", 0], [4.4, "sit", 2.3], [5.3, "loaf", .5], [6.1, "flop", .2], [7.0, "loaf", 2.6], [7.8, "curl", .3], [8.6, "flop", -.5], [9.5, "sit", 1.9], [10.3, "loaf", -.8], [11.4, "curl", -.2], [WINDOW, "flop", -.35, [-.24, 0, .06]], [CLOSE, "loaf", 3.3]];
const SHOTS = [
  { from: 0, eye: [[2.9, 1.42, 9.1], [2.9, 1.42, 9.1]], to: [[2.0, .70, 3], [2.0, .70, 3]], wide: 52, focus: 5.5, lens: .004 },
  { from: WINDOW, eye: [[4.2, 1.62, 8.5], [4.1, 1.6, 8.35]], to: [[1.25, .66, 4.1], [1.25, .66, 4.1]], wide: 52, focus: 4, lens: .006 },
  { from: CLOSE, near: true, eye: [[-.98, .24, .22], [-.94, .235, .21]], to: [[0, .160, -.13], [0, .160, -.13]], wide: 37.5, focus: .755, lens: .006 },
];
// Where the light lies on the floor. The lamp's sun goes slower than the clock once it has taken over.
const lightAt = (hour) => { const S = sunAt(hour), H = sunAt(hour < SHIFT ? hour : SHIFT + (hour - SHIFT) * .12), x = 2; return { S, H, spot: [x, 0, 2.34 + x / -H[0] * -H[2]] }; };
// The cat lies still, where the light will be when it gets up again: so it is never left in the shade.
const STAYS = CATS.map(([at, pose, yaw, beside = [0, 0, 0]], i) => ({ at, pose, yaw, place: add(lightAt(hourAt(CATS[i + 1]?.[0] ?? OFF - .01)).spot, beside) }));
const gl = document.querySelector("#film").getContext("webgl2"), one = new Uint8Array(4);
stage.draw((t) => {
  for (const { p, from, to } of lines) p.style.display = t >= from - 1e-4 && t < to - 1e-4 ? "" : "none";
  const hour = hourAt(t), { S, H, spot } = lightAt(hour), over = soft(ramp(hour, SHIFT - .25, SHIFT + .25));
  const gold = mix([1, .82, .60], [1, .94, .85], ramp(H[1], .12, .45)), late = mix([1, 1, 1], [1, .90, .78], ramp(hour, 16, 19));
  const strength = 9 * (t < OFF ? 1 : 0), sunI = gold.map((x) => x * strength * (1 - over)), lampI = gold.map((x, i) => x * late[i] * strength * over);
  const dusk = soft(ramp(hour, 15.6, 17.9)), sky = mix(mix([2.4, 2.9, 3.4], [.35, .55, 1.15], ramp(hour, 15.4, 17)), t < OFF ? [.012, .02, .05] : [.03, .05, .11], ramp(hour, 16.8, 18.3));
  const fill = mix([.36, .40, .41], [.45, .46, .43], ramp(hour, 17, 19.5)); const flux = 3.2 * .8, amb = [0, 1, 2].map((i) => ((sunI[i] + lampI[i]) * -H[0] * flux * .02 + sky[i] * flux * .03) + fill[i] * over * (strength / 9));
  const stay = STAYS.findLast(({ at }) => t >= at - 1e-4), jump = t > 3.8 && t < 11.3 ? Math.sin(Math.floor(t * 7.5) * 12.9) * .035 : 0, c = cat(stay.pose, stay.place, stay.yaw + jump, -.02 * Math.cos(t * 2 * Math.PI / BREATH), soft(ramp(t, EYES - .3, EYES)));
  const n = SHOTS.findLastIndex((s) => t >= s.from - 1e-4), shot = SHOTS[n], p = ramp(t, shot.from, SHOTS[n + 1]?.from ?? OFF), from = shot.near ? stay.place : [0, 0, 0], eye = add(mix(...shot.eye, p), from), to = add(mix(...shot.to, p), from), ahead = unit(add(to, eye, -1)), right = unit(cross(ahead, [0, 1, 0])), up = cross(right, ahead);
  const dark = ramp(t, OFF, OFF + 2.2), lids = t < EYES ? 0 : soft(ramp(t, EYES, EYES + .12)) * (1 - Math.max(0, 1 - Math.abs(t - 26.6) / .1));
  film({ hour, eye, right, up, ahead, S, H, sunI, lampI, sky, amb, head: LAMP.head, aim: unit(add(spot, LAMP.head, -1)), ...c, tan2: Math.tan(shot.wide * DEG / 2) * 9 / 16, focus: shot.focus, lens: shot.lens, seed: Math.floor(t * stage.fps + .01) % 97, expo: t < OFF ? shot.near ? .30 : .54 : mix(.6, 4.2, soft(dark)), night: dusk, glowing: over, shine_: .5 * (lids > 0 ? 1 : 0), open: lids });
  gl.readPixels(960, 540, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); if (one[0] + one[1] + one[2] === 0) throw new Error(`nothing was drawn at ${t}`);     // the dark here is never quite black
});

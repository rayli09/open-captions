// ---- The story: change this first ----
// The credits, from top to bottom: left column, right column. `gap`: space before the line. `does`: what
// happens in the seats when the line is read. `apart`: from here on, how wide the space between the columns is.
const ROLL = [
  { head: "Cast, in order of leaving", apart: 400 },
  { left: "Couple in row C", right: "had a train", does: "couple" },
  { left: "Tall man", right: "had seen it before", does: "tall" },
  { left: "Everybody else", right: "had their coats on", does: "rest" },
  { head: "Still seated" },
  { left: "Man in F3", right: "stays for the names" },
  { left: "Woman in F8", right: "stays for the names" },
  { left: "Seats between them", right: "four", gap: 40 },
  { head: "Camera" },
  { left: "Looking at the screen", right: "both" },
  { left: "Looking at her", right: "him", does: "he looks" },
  { left: "Looking at him", right: "her, too late", does: "she looks" },
  { head: "Stunts" },
  { left: "Moving one seat", right: "him", does: "he moves" },
  { left: "Not noticing", right: "her" },
  { left: "Noticing", right: "her", does: "she looks" , gap: 60 },
  { left: "Seats between them", right: "three", apart: 290, gap: 40 },
  { left: "Moving one seat", right: "her", does: "she moves" },
  { left: "Seats between them", right: "two", apart: 200, gap: 40 },
  { head: "Props" },
  { left: "Popcorn", right: "his", does: "offers" },
  { left: "Arms", right: "too short" },
  { left: "Moving one seat", right: "him", does: "he moves" },
  { left: "Popcorn", right: "theirs", does: "shares" },
  { left: "Seats between them", right: "one", apart: 110, gap: 40 },
  { head: "Costumes" },
  { left: "Coat on that seat", right: "hers" },
  { head: "Dialogue" },
  { left: "\u201cIs that seat taken?\u201d", right: "him", does: "asks" },
  { left: "\u201cIt is now.\u201d", right: "her", does: "answers", gap: 250 },
  { left: "Seats between them", right: "none", apart: 12, gap: 90 },
  { note: ["Any resemblance to a couple", "is purely coincidental, so far."], gap: 130 },
  { note: ["With thanks to the last bus,", "which has left."], gap: 110 },
];
const STAYS = 2.7;                                       // seconds the roll holds its breath after the question
const AFTER = ["They will return.", "Tuesday, same seats."];

// ---- The roll: 96 dots a second, in whole dots a frame ----
const FPS = 24, SPEED = 4, SCREEN = [237, 92, 1446, 608], READ = 372, PITCH = 86, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * p * (p * (6 * p - 15) + 10); };
const BEGIN = 3.4; let y = 0, apart = 400;
for (const l of ROLL) { y += (l.gap ?? 0) + (l.head ? 118 : PITCH); if (l.apart) apart = l.apart; l.y = y; l.wide = apart; if (l.head) y += 4; if (l.note) y += 56; }
const LONG = y, asks = ROLL.find((l) => l.does === "asks"), raw = (y) => BEGIN + (y + SCREEN[3] - READ) / SPEED / FPS, STOP = raw(asks.y);
// Where the roll is at a frame, and when a line stands where it is read.
const rolled = (t) => { const f = Math.round((t - BEGIN) * FPS), s = Math.round((STOP - BEGIN) * FPS), w = Math.round(STAYS * FPS); return (f < s ? f : f < s + w ? s : f - w) * SPEED; };
const when = (line) => raw(line.y) + (line.y > asks.y ? STAYS : 0), CUE = {}; for (const l of ROLL) if (l.does) (CUE[l.does] ??= []).push(when(l));
const OUT = raw(LONG + READ + 30) + STAYS, CARD = OUT + 1.1, HOUSE = CARD + 4.6, END = HOUSE + 5.6;
document.title = END.toFixed(2);

const page = Object.assign(document.createElement("canvas"), { width: SCREEN[2], height: SCREEN[3] }).getContext("2d");
const FACE = '"Hoefler Text"', PALE = "#f6efe0";
function credits(t) {
  const g = page, [, , w, h] = SCREEN, c = w / 2; g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.fillStyle = PALE; g.textBaseline = "alphabetic"; g.letterSpacing = "0px";
  const put = (text, x, y, align, font) => stage.says(text, () => { g.font = font; g.textAlign = align; g.fillText(text, x, y); });
  if (t < BEGIN) { g.globalAlpha = 1 - soft((t - 2.1) / .9); g.letterSpacing = "2px"; put("The End", c, 330, "center", `italic 92px ${FACE}`); g.globalAlpha = 1; return; }
  if (t >= CARD) { g.globalAlpha = clamp((t - CARD) / .35) * (1 - .0 * t); put(AFTER[0], c, 290, "center", `italic 64px ${FACE}`); if (t >= CARD + 1.5) { g.globalAlpha = clamp((t - CARD - 1.5) / .35); put(AFTER[1], c, 372, "center", `40px ${FACE}`); } g.globalAlpha = 1; return; }
  const up = rolled(t);
  for (const l of ROLL) {
    const y = l.y + h - up; if (y < -80 || y > h + 60) continue;
    if (l.head) { g.letterSpacing = "5px"; put(l.head.toUpperCase(), c, y, "center", `22px ${FACE}`); g.letterSpacing = "0px"; }
    else if (l.note) l.note.forEach((n, i) => put(n, c, y + i * 56, "center", `italic 40px ${FACE}`));
    else { put(l.left, c - l.wide / 2, y, "right", `italic 43px ${FACE}`); put(l.right, c + l.wide / 2, y, "left", `43px ${FACE}`); }
  }
}

// ---- The people: who sits where, and what they do ----
const P = .55, HE = [-2.5, -1.5, -.5], SHE = [2.5, 1.5, .5];
// One seat to the side: up, over, down.
const HOP = 1.7, hop = (t, at) => { const p = (t - at) / HOP; return [soft((p - .18) / .62), Math.max(0, Math.min(soft(p / .3), soft((1 - p) / .34)))]; };
const sum = (all, f) => all.reduce((s, at) => s + f(at), 0), bump = (t, at, long, into = .35) => Math.min(soft((t - at) / into), soft((at + long - t) / into));
const look = (t, all) => all.reduce((v, [at, long, a]) => v + a * bump(t, at, long), 0);
function pair(t) {
  const hm = CUE["he moves"], sm = [...CUE["she moves"], CUE.answers[0] + .5], ask = CUE.asks[0], ans = CUE.answers[0];
  let hx = -2.5, hr = 0, sx = 2.5, sr = 0; for (const at of hm) { const [m, r] = hop(t, at); hx += m; hr += r; } for (const at of sm) { const [m, r] = hop(t, at); sx -= m; sr += r; }
  const ht = look(t, [[CUE["he looks"][0], 1.1, 1.2], [hm[0] + 2.2, .9, .7], [sm[0] + .9, 1.5, 1.1], [CUE.offers[0], 3.2, .9], [CUE.shares[0] - .4, 2.2, .9], [ask - .3, STAYS + 3.4, 1.2], [HOUSE + 1.5, 9, 1.05]]);
  const st = -look(t, [[CUE["she looks"][0] + .55, 1.2, 1.2], [CUE["she looks"][1], 1.6, 1.0], [CUE.offers[0] + .8, 1.9, .9], [CUE.shares[0] - .2, 1.6, 1.0], [ask + .9, STAYS + .9, 1.15], [HOUSE + 2.4, 9, 1.05]]);
  const near = soft((t - sm[1] - 3.2) / 1.6);          // at the end they lean a little
  return { he: [hx * P, hr, ht, .05 * near + .03 * look(t, [[ask - .3, STAYS + 1, 1]])], she: [sx * P, sr, st, -.13 * near], offer: look(t, [[CUE.offers[0] - .2, 3.4, 1]]), share: bump(t, Math.max(CUE.shares[0], hm[1] + HOP) - .1, 99, .6) * (1 - soft((t - ask + 3) / .6)), coat: 1 - soft((t - ans) / .55) };
}
// The others: where, in which row (1 is the one in front), when they get up, which way, and how tall.
const [c0] = CUE.couple, [t0] = CUE.tall, [r0] = CUE.rest;
const OTHERS = [[-1.0, 3, c0 - 1.1, -1, 0], [-.45, 3, c0 - .8, -1, -.05], [2.0, 2, t0 - .7, 1, .1], [-3.0, 1, r0 - 1.9, -1, 0], [1.1, 4, r0 - 1.4, 1, -.03], [1.65, 4, r0 - 1.0, 1, .03], [-1.9, 4, r0 - .4, -1, 0]];
const others = (t) => OTHERS.map(([x, row, at, way, tall], i) => { const w = Math.max(0, t - at - .7), go = w < .8 ? w * w / 1.6 * 1.15 : (w - .4) * 1.15; return [x + way * go, row, soft((t - at) / .8) + .03 * Math.abs(Math.sin(go * 5.2)) * clamp(w), tall]; });

// ---- The room: one ray for each dot ----
const scene = Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 });
// The brass plates on the backs of the seats: one number for each seat in our row.
const plates = document.createElement("canvas").getContext("2d"); plates.canvas.width = 2048; plates.canvas.height = 128; plates.fillStyle = "#fff"; plates.textAlign = "center"; plates.textBaseline = "middle"; plates.font = `700 92px ${FACE}`; for (let k = 0; k < 16; k++) plates.fillText(k < 11 && k > 0 ? k : "", k * 128 + 64, 66);
const room = stage.shader(scene, `
    uniform sampler2D credits, plates; uniform vec4 he, she; uniform vec4 others[7]; uniform vec4 props; uniform float house, seed;
    const float F = 1680., HY = 430., P = .55, NEAR = 3.7, STEP_Z = .95, DROP = .12, TOP = -.92, FAR = 14.; const vec4 S = vec4(${SCREEN}.);
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
    float egg(vec3 p, vec3 r) { float k = length(p / r); return (k - 1.) * min(r.x, min(r.y, r.z)) * (k > 1. ? 1. : .8); }
    float rod(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r; }
    float melt(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
    vec2 pick(vec2 a, vec2 b) { return a.x < b.x ? a : b; }

    // A seat back; p is from the middle of its top edge, and no two have been sat in the same way (id). Things are (distance, what): 1 seat, 2 skin, 3 hair, 4 his jacket, 5 her coat, 6 paper, 7 wood, 8 jumper.
    float seat(vec3 p, float id) {
      float h = hash(vec2(id, 3.7)), g = hash(vec2(id, 8.1)); p.y += (h - .5) * .014 + (g - .5) * .035 * p.x; p.z += (.06 + .05 * (g - .5)) * p.y; vec2 q = abs(p.xy + vec2(0, .5)) - vec2(.238, .5) + .10; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .10;
      float thick = .050 + .020 * cos(p.x * 6.) + .006 * h - .011 * exp(-pow((p.y + .205) / .010, 2.)) + .004 * sin(p.x * 19. + h * 6.) * smoothstep(-.03, -.16, p.y);
      vec2 e = vec2(d, abs(p.z) - thick) + .042; float body = min(max(e.x, e.y), 0.) + length(max(e, 0.)) - .042; return min(body, length(vec2(d + .034, abs(p.z) - thick + .001)) - .0075);
    }
    // Somebody; p is from the seat's top edge. what: 0 him, 1 her, 2 and on the others.
    vec2 body(vec3 p, float rise, float look, float lean, int what, float tall) {
      p.y -= rise * .5 + tall; p.xy = turn(lean * .8) * (p.xy + vec2(0, .5)) - vec2(0, .5); p.z -= .15;
      float cloth = melt(rod(p, vec3(-.155, -.045, 0), vec3(.155, -.045, 0), .062), egg(p - vec3(0, -.42, 0), vec3(.195, .50, .13)), .07);
      vec3 m = vec3(abs(p.x), p.yz); float arm = min(rod(m, vec3(.185, -.07, 0), vec3(.225, -.34, -.01), .046), rod(m, vec3(.225, -.34, -.01), vec3(.20, -.58, .06 + .10 * (1. - rise)), .037)); cloth = melt(cloth, arm, .025); cloth += .004 * noise(p.xy * vec2(16., 30.));
      vec2 d = vec2(cloth, what == 0 ? 4. : what == 1 ? 8. : 9.);
      if (what == 0) d.x = min(d.x, length(vec2(length(p.xz * vec2(1, 1.1)) - .075, p.y - .038)) - .024);     // a collar
      d = pick(d, vec2(rod(p, vec3(0, 0, 0), vec3(0, .13, .01), .052), 2.));
      vec3 q = p - vec3(0, .235, .015); q.xz = turn(-look) * q.xz; q.xy = turn(lean * 1.2) * q.xy;
      float face = melt(egg(q, vec3(.074, .108, .092)), egg(q - vec3(0, -.055, .035), vec3(.05, .06, .055)), .03);
      face = melt(face, rod(q, vec3(0, .012, .088), vec3(0, -.018, .108), .010), .018);
      face = min(face, egg(vec3(abs(q.x) - .078, q.y + .008, q.z + .008), vec3(.012, .031, .019)));
      d = pick(d, vec2(face, 2.));
      float angle = atan(q.x, -q.z), strands = .0045 * (noise(vec2(angle * 4. + 2. * noise(q.xy * 14.), q.y * 26.)) - .5) + .0022 * (noise(vec2(angle * 15. + 40. * q.y * q.x + 2.5 * noise(q.xy * 30.), q.y * 20.)) - .5), hair;
      if (what == 1 || what == 3 || what == 5) { hair = max(egg(q - vec3(0, .02, -.012), vec3(.086, .112, .100)), dot(q, normalize(vec3(0, -.62, 1.))) - .052); hair = melt(hair, egg(q - vec3(0, .105, -.082), vec3(.047, .043, .045)), .012); }
      else { hair = max(egg(q - vec3(0, .026, -.008), vec3(.085, .104, .101)), max(dot(q, normalize(vec3(0, -.75, 1.))) - .045, -.052 - q.y)); strands *= 1.7; }
      return pick(d, vec2(hair + strands, 3.));
    }
    vec2 row(vec3 w, int i) {
      vec3 p = w - vec3(0, TOP - DROP * float(i), NEAR + STEP_Z * float(i)); float x = mod(p.x + (i % 2 == 1 ? P * .5 : 0.), P) - P * .5; vec3 q = vec3(x, p.yz);
      float id = floor((p.x + (i % 2 == 1 ? P * .5 : 0.)) / P) + float(i) * 31.; vec2 d = vec2(seat(q, id), 1.);
      d = pick(d, vec2(length(max(abs(vec3(P * .5 - abs(x), p.y + .33, p.z - .20)) - vec3(.018, .012, .19), 0.)) - .012, 7.));
      if (i == 0) {
        if (abs(p.x - he.x) < .55) d = pick(d, body(p - vec3(he.x, 0, 0), he.y, he.z, he.w, 0, .015));
        if (abs(p.x - she.x) < .55) d = pick(d, body(p - vec3(she.x, 0, 0), she.y, she.z, she.w, 1, -.03));
        // Her coat over the back of the seat between them.
        if (props.z > .001) {
          vec3 c = p - vec3(P * .5 + (1. - props.z) * .3, (1. - props.z) * .42, 0);
          if (abs(c.x) < .42) {
            float hang = smoothstep(.02, -.3, c.y), fold = (.020 * sin(c.x * 30. + 2.2 * noise(c.xy * vec2(6., 1.6)) + 1.) + .010 * sin(c.x * 71. + 5. * noise(c.xy * vec2(9., 2.)))) * hang + .010 * noise(c.xy * vec2(13., 7.));
            float over = melt(seat(c, 0.) - .020 - fold, egg(c - vec3(0, -.70, -.05), vec3(.285, .72, .085)) - fold, .06), side = abs(c.x);
            float arm = rod(vec3(side, c.yz), vec3(.205, -.045, -.05), vec3(.275 + .02 * sign(c.x), -.50, -.085), .046 + .006 * sin(c.y * 40.)) - fold * .3;       // the sleeves hang down
            float neck = max(abs(length(vec2(c.x * .74, (c.z - .01) * 1.1)) - .078 + .25 * (c.y - .05)) - .010, max(c.y - .105 + .30 * abs(c.x) + .25 * max(0., c.z), -.03 - c.y));       // the collar stands up
            d = pick(d, vec2(min(melt(over, arm, .018), neck) * .6, 5.)); } }
        // A paper bucket, held out, then between them.
        float up = max(props.x, props.y); if (up > .001) { float reach = props.x * .30 + props.y * .275; vec3 c = p - vec3(he.x + reach + .0, -.34 + .40 * up - .05 * props.y, .17); float r = .062 + .16 * (c.y) * .28; float cup = max(length(c.xz) - r, abs(c.y) - .085); cup = min(cup, egg(c - vec3(0, .085, 0), vec3(.066, .035, .066)) + .012 * noise(c.xz * 60. + c.y * 40.)); d = pick(d, vec2(cup * .8, 6.));
          d = pick(d, vec2(rod(p, vec3(he.x + .17, -.12, .16), vec3(he.x + reach - .05, -.36 + .40 * up, .19), .036), 4.)); }
      }
      for (int k = 0; k < 7; k++) if (int(others[k].y) == i) { vec3 c = p - vec3(others[k].x, 0, 0); if (abs(c.x) < .5) d = pick(d, body(c, others[k].z, 0., 0., k + 2, others[k].w)); }
      return d;
    }
    vec3 screen(vec2 uv, float lod) { return textureLod(credits, clamp(uv, 0., 1.), lod).rgb; }

    // What the light does on a thing: the screen in front as six lamps, the house lights above.
    vec3 lit(vec3 w, vec3 n, vec3 v, float what, int i, vec3 lamps[6], float ao) {
      float row0 = TOP - DROP * float(i), deep = w.y - row0, open = smoothstep(-.42, -.02, deep) * mix(.35, 1., ao), near = 1. / (1. + .35 * float(i)), x = mod(w.x + (i % 2 == 1 ? P * .5 : 0.), P) - P * .5, id = floor((w.x + (i % 2 == 1 ? P * .5 : 0.)) / P) + float(i) * 31.; vec3 tone = vec3(.5), sheen = vec3(0); float silk = 0., plate = 0.;
      if (what == 1.) { // Velvet. The pile lies one way until a hand, a coat or a back has pushed it the other: there it is light or dark. It is thin where heads and hands have been.
        vec2 q = vec2(x, deep) + vec2(id * 3.1, id * 1.7); float nap = .62 * noise(q * vec2(13., 5.) + 1.6 * noise(q * 7.)) + .38 * noise(q * vec2(41., 16.) + 3.), push = smoothstep(.54, .74, nap) - .7 * smoothstep(.40, .22, nap), stripe = noise(vec2(q.x * 55. + 6. * noise(q * 6.), q.y * 7.)), pile = mix(.5, noise(q * vec2(620., 480.)), near) * .6 + mix(.5, noise(q * vec2(230., 170.)), sqrt(near)) * .4;
        float worn = smoothstep(-.050, -.004, deep + .022 * (noise(q * 26.) - .5)) * smoothstep(.20, .10, abs(x)) * (.35 + .65 * hash(vec2(id, 5.))), welt = smoothstep(.0085, .003, abs(max(abs(x) - .204, deep + .034 > 0. ? 1. : -1.)));
        tone = vec3(.36, .040, .036) * (.78 + .44 * hash(vec2(id, 2.))) * (1. + .46 * push) * (.74 + .52 * stripe) * (.45 + 1.1 * pile); tone = mix(tone, vec3(.30, .125, .105) * (.6 + .8 * pile), worn * .75); tone = mix(tone, vec3(.17, .06, .045) * (.7 + .6 * noise(q * 90.)), .4 * smoothstep(.72, .95, noise(q * 6.3 + 9.)) * smoothstep(-.05, -.15, deep));
        n = normalize(n + vec3(noise(q * 19.) - .5, noise(q * 19. + 7.) - .5, 0.) * .30 + vec3(pile - .5, .5 - pile, 0.) * .45 + push * vec3(.10, .16, 0.)); float seam = smoothstep(.010, .003, abs(deep + .205)); tone *= 1. - .6 * seam; sheen = vec3(.62, .13, .11) * (.55 + .35 * push + .7 * pile);
        // Lint and hairs, which red velvet never lets go.
        float lint = smoothstep(.86, .93, noise(vec2(dot(q, vec2(.8, .6)) * 60., dot(q, vec2(-.6, .8)) * 420.))) * step(.62, noise(q * 21.)) * near; tone = mix(tone, vec3(.34, .31, .29), lint * .5);
        if (i == 0) { vec2 o = vec2(x, deep + .115) / vec2(.034, .024); float r = length(o); plate = smoothstep(1., .94, r); if (plate > 0. && n.z < .2) { float k = floor(w.x / P) + 6.; float cut = textureLod(plates, vec2((k + .5 + o.x * .62) / 16., .5 - o.y * .50), 1.2).a; tone = mix(tone, mix(vec3(.62, .43, .17), vec3(.05, .032, .015), max(cut, smoothstep(.13, .06, length(vec2(abs(o.x) - .80, o.y))))) * (.7 + .5 * noise(w.xy * 300.)), plate); sheen = mix(sheen, vec3(0.), plate); n = normalize(mix(n, vec3(o * .16, -1.), plate)); } else plate = 0.; } }
      else if (what == 2.) { float blush = noise(w.xy * 60.); tone = mix(vec3(.60, .37, .27), vec3(.62, .30, .22), blush * .7) * (.88 + .24 * noise(w.xy * 240.)); }
      else if (what == 3.) { silk = noise(vec2(w.x * 700. + 8. * noise(w.xy * 24.), w.y * 34.)); tone = vec3(.090, .056, .038) * (.35 + .75 * silk + .55 * noise(vec2(w.x * 190. + 5. * noise(w.xy * 24.), w.y * 14.))); n = normalize(n + vec3(silk - .5, 0., 0.) * .8); }
      else if (what == 4.) { vec2 q = w.xy - vec2(he.x, he.y * .5); float twill = noise(vec2(dot(q, vec2(1., 1.)) * 330., dot(q, vec2(-1., 1.)) * 50.)), back = smoothstep(.0045, .0015, abs(q.x + .003 * sin(q.y * 30.))) * step(w.y, row0 + 2.); tone = vec3(.115, .165, .215) * (.55 + .9 * twill) * (.8 + .4 * noise(q * 22.)) * (1. - .55 * back); n = normalize(n + vec3(noise(q * vec2(16., 34.)) - .5, noise(q * vec2(16., 34.) + 5.) - .5, 0.) * .45); }
      else if (what == 5.) { float weave = noise(w.xy * vec2(420., 90.)) * .5 + noise(w.xy * vec2(90., 420.)) * .5; tone = vec3(.72, .42, .065) * (.62 + .75 * weave) * (.84 + .32 * noise(w.xy * 13.)); n = normalize(n + vec3(noise(w.xy * 34.) - .5, noise(w.xy * 34. + 5.) - .5, 0.) * .22); }
      else if (what == 6.) { float a = fract((w.x) * 22.); tone = deep > .13 ? vec3(.95, .86, .55) * (.6 + .5 * noise(w.xy * 130.)) : mix(vec3(.9, .87, .8), vec3(.75, .06, .05), smoothstep(.45, .55, a)); }
      else if (what == 7.) { float grain = noise(vec2(w.x * 260. + 3. * noise(w.xz * 9.), w.z * 16.)); tone = vec3(.17, .095, .05) * (.5 + .9 * grain); tone = mix(tone, vec3(.30, .20, .12), .5 * smoothstep(.45, .75, noise(w.xz * vec2(60., 14.)))); }
      else if (what == 8.) { vec2 q = w.xy - vec2(she.x, she.y * .5); float rib = abs(sin(q.x * 330. + 2.5 * sin(q.y * 14.))), knit = .5 + .5 * sin(q.y * 420. + 3.1416 * floor(q.x * 105.)); tone = vec3(.66, .62, .53) * (.48 + .42 * rib + .20 * knit) * (.85 + .3 * noise(q * 30.)); n = normalize(n + vec3(cos(q.x * 330.) * .35, 0., 0.) + vec3(noise(q * 20.) - .5, noise(q * 20. + 5.) - .5, 0.) * .5); }
      else tone = vec3(.10, .10, .12) * (.7 + .6 * noise(w.xy * vec2(210., 60.)));
      float rim = pow(1. - max(dot(n, v), 0.), what == 1. ? 2.2 : 3.); vec3 sum = vec3(0), shine = vec3(0), T = normalize(vec3(n.x * .3, 1., 0.) - n * n.y);
      for (int k = 0; k < 6; k++) {
        vec3 to = vec3((float(k % 3) - 1.) * 4.1, 1.5 - float(k / 3) * 2.4, FAR) - w; float far = length(to); to /= far; float c = dot(n, to), fall = 90. / (far * far);
        float wrap = what == 3. ? .16 : what == 2. ? .22 : what == 1. ? .14 : .04; sum += lamps[k] * fall * max(0., (c + wrap) / (1. + wrap));
        if (what == 1.) shine += lamps[k] * fall * (rim * smoothstep(-.45, .4, c) * 1.7 * (1. - plate) + plate * .5 * pow(max(0., dot(reflect(-to, n), v)), 6.)); else if (what == 3.) { float th = dot(T, normalize(to + v)); shine += lamps[k] * fall * smoothstep(-.35, .5, c) * (rim * .7 + .30 * pow(max(1. - th * th, 0.), 22.)) * (.35 + 1.3 * silk); } else shine += lamps[k] * fall * (rim * smoothstep(-.35, .5, c) * 1.5 + pow(max(0., dot(reflect(-to, n), v)), 26.) * .25);
      }
      // The words stand right over the seats in front: under each of them the velvet is lighter.
      { vec2 u = vec2((w.x * F / w.z * mix(1., w.z / FAR, .35) + 960. - S.x) / S.z, .80); vec3 word = textureLod(credits, clamp(u, 0., 1.), 6.4).rgb + .6 * textureLod(credits, clamp(u - vec2(0., .22), 0., 1.), 6.8).rgb; shine += word * smoothstep(-1., 7., float(i)) * 1.9 * smoothstep(.1, .8, n.y + .35 * rim) * smoothstep(-.06, .0, deep); }
      vec3 dim = ((lamps[1] + lamps[4]) * .034 + vec3(.0036, .0042, .0058)) * (.35 + 1.5 * max(0., dot(n, normalize(vec3(-.75, .45, -.5)))) + .55 * rim * (what == 1. ? 1. : 0.)) * mix(.3, 1., ao);   // what comes back from the wall behind us
      vec3 c = tone * (sum * open * vec3(.86, .96, 1.12) + dim * smoothstep(-1.25, .0, deep)) + shine * open * (what == 1. ? mix(sheen * .55, tone, plate) : mix(tone, vec3(.35), .35) * .55);
      c += tone * dim * (what == 5. || what == 6. || plate > .5 ? 1.5 : what == 1. ? 1.7 * smoothstep(-1.1, -.05, deep) : 1.2);
      if (what == 1.) c += sheen * dim * rim * .8 * smoothstep(-.9, 0., deep);
      // House lights: warm, from the ceiling and from lamps on the walls.
      float up = .5 + .5 * n.y, side = max(0., dot(n, normalize(vec3(-sign(w.x) * -.7, .35, -.45)))), pool = .55 + .75 * exp(-.5 * pow(abs(w.x) - 2.2, 2.)); vec3 warm = vec3(1., .75, .48) * house * pool * mix(.12, 1., ao) * mix(.18, 1., smoothstep(-.75, .1, deep));
      c += warm * tone * (up * up * .46 + side * .36 + .07 * max(0., -n.z)); if (what == 1.) c += warm * sheen * rim * .16 * (.4 + up); if (what == 3.) { float th = dot(T, normalize(vec3(0, 1, -.2) + v)); c += warm * vec3(.55, .40, .26) * pow(max(1. - th * th, 0.), 40.) * .10 * (.4 + 1.2 * silk); } if (plate > .5) c += warm * vec3(.7, .5, .2) * .12;
      return c;
    }
    vec3 room(vec2 px, vec3 lamps[6]) {
      vec3 ray = normalize(vec3((px.x - 960.) / F, (HY - px.y) / F, 1.)); vec3 c = vec3(0);
      // The rows, near to far; each only where the ray goes through it.
      for (int i = 0; i < 8; i++) {
        float z = NEAR + STEP_Z * float(i), t = (z - .16) / ray.z, end = (z + (i == 0 ? .42 : .36)) / ray.z, high = TOP - DROP * float(i); if (min(ray.y * t, ray.y * end) > high + (i < 5 ? 1.05 : .02)) continue;
        for (int k = 0; k < 70; k++) {
          vec3 w = ray * t; vec2 d = row(w, i); if (d.x < .0007 * t) { vec2 e = vec2(.0012, 0); vec3 n = normalize(vec3(row(w + e.xyy, i).x - row(w - e.xyy, i).x, row(w + e.yxy, i).x - row(w - e.yxy, i).x, row(w + e.yyx, i).x - row(w - e.yyx, i).x)); float ao = 1.; for (int j = 1; j < 4; j++) { float s = .035 * float(j * j); ao -= max(s - row(w + n * s, i).x, 0.) * (1.7 / s) * .30; } return lit(w, n, -ray, d.y, i, lamps, clamp(ao, .12, 1.)); }
          t += d.x * .66; if (t > end) break;
        }
      }
      // Side walls with folds of cloth, the wall round the screen, and the floor in front of it.
      float t = 6.4 / max(abs(ray.x), 1e-4), z = ray.z * t; vec3 glow = (lamps[0] + lamps[1] + lamps[2] + lamps[3] + lamps[4] + lamps[5]) / 6.;
      if (z < FAR) { vec3 w = ray * t; float a = w.z * 9. + .5 * sin(w.z * 3.), fold = sin(a), to = FAR - w.z; float face = .5 + .5 * cos(a + .7); vec3 tone = vec3(.19, .046, .041) * (.6 + .4 * fold) * (.70 + .60 * noise(vec2(w.z * 5., w.y * .7))) * (.80 + .40 * noise(vec2(w.z * 60., w.y * 5.))) * (.86 + .28 * noise(px * .8)); tone = mix(tone, tone * 1.5 + .008, .5 * smoothstep(.55, .8, noise(vec2(w.z * 11., w.y * 2.6) + 4.))); float base = smoothstep(-2.6, -2.2, w.y); c = tone * (glow * 60. / (4. + to * to) * face * .75 + vec3(.0022, .0024, .003)) * mix(.35, 1., base);
        // a lamp on the wall, and the light over the way out
        for (float k = 0.; k < 3.; k++) { vec2 q = vec2(w.z - 6.6 - k * 2.9, w.y - .55); float far = length(q * vec2(1., .8)); c += house * tone * vec3(1., .72, .42) * (3.2 * exp(-far * 1.9) * (q.y > 0. ? 1. : .8) + .25); c += house * vec3(1., .82, .55) * smoothstep(.10, .06, max(abs(q.x) * 1.4, abs(q.y) * .55)); c += vec3(.02) * (1. - house) * tone * smoothstep(.10, .06, max(abs(q.x) * 1.4, abs(q.y) * .55)); }
        if (ray.x < 0.) { vec2 q = vec2(w.z - 11.6, w.y + .62); c += vec3(1., .13, .05) * (1.1 * smoothstep(.085, .055, max(abs(q.x) * .5, abs(q.y) * 1.3)) + .035 * exp(-length(q) * 2.4)); } }
      else { vec3 w = ray * (FAR + .15); float a = w.x * 11. + .4 * sin(w.x * 2.), edge = max(abs(px.x - S.x - S.z * .5) - S.z * .5, abs(px.y - S.y - S.w * .5) - S.w * .5); c = vec3(.19, .04, .036) * (.55 + .45 * sin(a)) * (.75 + .5 * noise(vec2(w.x * 26., w.y * 4.))) * (.86 + .28 * noise(px * .8)) * (glow * (.9 * exp(-max(edge, 0.) / 70.) + .1) + vec3(.0022, .0024, .003) + house * vec3(.6, .42, .26) * .55); if (w.y < -2.6) c *= .3; if (edge < 14.) c = vec3(edge < 0. ? -1. : .0004); }
      return c;
    }
    void main() {
      vec2 px = at * vec2(1920., 1080.); vec3 lamps[6]; for (int k = 0; k < 6; k++) lamps[k] = screen(vec2(.18 + .32 * float(k % 3), .25 + .5 * float(k / 3)), 8.) * 2.4 + screen(vec2(.5), 11.) * 2.2 + vec3(.010, .011, .014);
      float shown = 0.; vec3 c = vec3(0); vec2 q = (px - S.xy) / S.zw; bool on = px.y < 1080. && all(greaterThan(q, vec2(0))) && all(lessThan(q, vec2(1)));
      if (on && px.y < 380.) shown = 1.; else { for (int k = 0; k < 4; k++) { vec2 o = vec2(float(k % 2), float(k / 2)) * .5 - .25; vec2 p = px + o.xy + o.yx * vec2(.35, -.35); vec3 r = room(p, lamps); if (r.r < 0.) shown += .25; else c += r * .25; } }
      // The picture on the screen; where a head covers a part of the dot, only the rest of it.
      // It is a cloth with holes, sewn from strips, and the lamp is brighter in its middle. What is black on the print still lets some light by, with the grain and the specks of the print in it.
      vec2 mid = (q - vec2(.5, .46)) * vec2(1.25, 1.); float hot = exp(-3.4 * dot(mid, mid)), print = noise(px * .55 + seed * 3.7) * .65 + noise(px * 1.1 + seed * 5.3) * .35, strip = fract(q.x * 5. + .5), sewn = smoothstep(.0032, .0008, abs(strip - .5) * .2) - .8 * smoothstep(.0032, .0008, abs(strip - .512) * .2), cloth = 1. + .05 * (noise(vec2(px.x * .9, px.y * .22)) - .5) + .05 * (noise(vec2(px.x * .22, px.y * .9)) - .5) + .05 * (noise(px * .012) - .5);
      vec3 light = (screen(q, 0.) * .9 + screen(q, 1.) * .1) * vec3(1.03, .99, .92) * (.97 + .05 * hot) * (.95 + .12 * print) + vec3(.0015, .0016, .0019) * (.25 + .75 * hot) * (.35 + 1.3 * print) * (1. - .22 * sewn) + house * vec3(.075, .062, .046) * (.72 + .45 * hot) * (1. - .16 * sewn); light *= cloth;
      for (float k = 0.; k < 3.; k++) { vec2 o = vec2(hash(vec2(seed + k * 7., 1.3)), hash(vec2(seed + k * 5., 4.1))); if (hash(vec2(seed * 1.3, k)) > .62) { vec2 f = (q - o) * S.zw; f = turn(o.x * 9.) * f; light += (1. - house) * .16 * smoothstep(1., .3, length(f / vec2(1.2 + 5. * o.y * o.y, 1.3))); } }
      c += light * shown;
      // Light bleeds a little on the film, and stands in the dust of the beam over our heads.
      { vec3 halo = vec3(0); for (float l = 2.; l < 7.; l++) halo += textureLod(credits, clamp(q, 0., 1.), l).rgb * mix(l > 4. ? .5 * exp(-34. * length(max(abs(q - .5) - .5, 0.))) : 0., 1., shown); c += halo * vec3(.026, .016, .010); }
      vec3 ray = vec3((px.x - 960.) / F, (HY - px.y) / F, 1.), lampAt = vec3(0, 1.75, -6.5); vec3 dust = vec3(0); float jump = hash(px + seed);
      for (float k = 0.; k < 22.; k++) { float z = 1.2 + (k + jump) / 22. * 12.4; if (px.y > 700. && z > NEAR) break; vec3 w = ray * z, d = w - lampAt; vec2 hit = lampAt.xy + d.xy * (FAR - lampAt.z) / d.z, u = vec2((hit.x * F / FAR + 960. - S.x) / S.z, (HY - hit.y * F / FAR - S.y) / S.w); if (all(greaterThan(u, vec2(0))) && all(lessThan(u, vec2(1)))) dust += textureLod(credits, u, 3.2).rgb * (260. / dot(d, d)) * (.75 + .5 * noise(w.xy * 2.3 + vec2(seed * .0007, z * 1.3))); }
      c += dust / 22. * vec3(.020, .021, .024) * (1. - house * .8);
      c *= 1. - .30 * dot(at - .5, at - .5); c = c * mix(1.5, 1.75, house); c *= 1. + .16 * shown * (1. - house); c = c / (1. + max(c - .72, 0.) * .9); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); c = mix(vec3(dot(c, vec3(.3, .6, .1))), c, .94);
      colour = vec4(c, 1);
    }`);
// The camera: a lens a little soft, more so to the sides, light that bleeds red, and grain in clumps, new on every frame.
const film = stage.shader(document.getElementById("film"), `
    uniform sampler2D scene; uniform float seed;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    void main() {
      vec2 e = vec2(1. / 1920., 1. / 1080.), px = at * vec2(1920, 1080); float far = length((at - .5) * vec2(1., .5625)), low = smoothstep(.66, 1., at.y); vec3 col = texture(scene, at).rgb * .70; for (float k = 0.; k < 6.; k++) col += .05 * texture(scene, at + e * vec2(cos(k * 1.0472), sin(k * 1.0472)) * (.6 + 1.4 * far * far + 1.5 * low)).rgb;
      vec3 glow = max(textureLod(scene, at, 5.).rgb - .10, 0.); col += glow * vec3(.07, .03, .012) * (1. - col); col = mix(vec3(dot(col, vec3(.3, .59, .11))), col, .92);
      float l = dot(col, vec3(.3, .59, .11)); vec3 g = vec3(noise(px * .6 + seed * 17.3), noise(px * .6 + seed * 17.3 + 91.), noise(px * .6 + seed * 17.3 + 47.)) - .5; g = mix(vec3(g.g), g, .35) + .5 * (hash(px + seed * 1.9) - .5); col += g * (.026 + .13 * l * (1. - l)); colour = vec4(col + vec3(.007, .008, .012), 1);
    }`);

let sent = false;
stage.draw((t) => {
  credits(t); const { he, she, offer, share, coat } = pair(t), f = Math.floor(t * FPS + .01), black = t >= OUT - .2 && t < CARD ? 1 : 0;
  room({ ...(sent ? {} : { plates: plates.canvas }), credits: page.canvas, he, she, others: others(t), props: [offer, share, coat, 0], house: soft((t - HOUSE) / 2.6) * .95, seed: f % 977 }); sent = true;
  film({ scene, seed: f % 977 });
});

const W = 1080, H = 1920, fps = stage.fps, words = stage.words;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
for (const w of words) w.start = Math.round(w.start * fps) / fps;
const said = (t) => words.filter((w) => w.start <= t + 1e-4).length;   // this is the whole counter

// ---- The lines on the road: which words share one ----
const LINES = `we wanted to|actually make|a video where|we recorded|the number of|Cybertrucks|going by in|Palo Alto.
    But actually|making a simple|video like this|was actually|already kind of|hard in DaVinci.
    having to add|a counter|and use|keyframes|to update it|whenever|a truck|went by,|was already|a pretty|complex edit.
    And we were|just like,|why can't AI|help us do this?
    why don't we|make Cursor|for video|editing?
    so what we've|got at the end|of these 2 weeks|is a natural|language video|editor,|which sees,|hears,|and understands|your video.
    and you can|even have it|perform simple|edits to|your video|like adding|dynamic text|overlays.
    hope you|enjoy it.|Hell yeah.`.split(/[|\n]/).map((s) => s.trim());
let next = 0;
const ROWS = LINES.map((line) => {
  const own = line.split(" ").map((text) => { const w = words[next++]; if (w?.text !== text) throw new Error(`the line "${line}" does not fit the word "${w?.text}"`); return w; });
  return { line, words: own, from: Math.round(own[0].start * fps) / fps };
});
if (next !== words.length) throw new Error(`${words.length - next} words have no line`);
const LAST = words.at(-1).start, DARK = Math.round((stage.duration - 1.9) * fps) / fps;

// ---- Driving: a line is at the reading place when its first word is said, rolls on a little, and is left behind ----
const CREEP = .12;
const drive = (t) => {
  let at = -1 + CREEP;
  ROWS.forEach((row, i) => {
    const before = i ? ROWS[i - 1].from : -9, a = Math.max(row.from - .13, before + .06), b = Math.max(row.from + .08, a + .12);
    at += (1 - CREEP) * smooth((t - a) / (b - a));
    const end = ROWS[i + 1]?.from ?? LAST + .4;
    at += CREEP * clamp((t - row.from) / (end - row.from));
  });
  const off = Math.max(0, t - LAST - .3);
  return at + 1.2 * off + 3.2 * off * off;
};

// ---- The picture: where to look in each piece, and how near. It leans in by a twentieth, slowly ----
const piece = (from, x, y, zoom) => ({ from: Math.round(from * fps) / fps, x, y, zoom });
const VIEWS = [
  piece(0, .645, .5, 1), piece(ROWS[3].from, .62, .42, 1.32), piece(ROWS[8].from, .645, .5, 1.02), piece(ROWS[12].from, .62, .41, 1.36),
  piece(9.4333, .67, .5, 1), piece(ROWS[22].from, .6, .42, 1.34), piece(14.8, .60, .46, 1.12),
  piece(17.1, .33, .47, 1.12), piece(19.7667, .63, .48, 1.06), piece(ROWS[39].from, .61, .42, 1.36),
  piece(26.3667, .61, .48, 1.08), piece(30.8667, .47, .5, 1),
];

// ---- What drives past: from the right to the left, `long` seconds from edge to edge ----
const word = (text, from = 0) => stage.cue(text, from);
const PASSES = [{ at: .12, long: .62 }, { at: word("cybertrucks") + .22, long: .66 }, { at: word("went by") + .1, long: .6 }];

// ---- The paint on the road, drawn flat: red is every letter, green what has been said, blue what is being said ----
const paper = (w, h) => { const el = document.createElement("canvas"); el.width = w; el.height = h; return [el, el.getContext("2d")]; };
const PITCH = 280, SLOTS = 7;
const [paint, p] = paper(1000, PITCH * SLOTS);
const FACE = '"DIN Condensed"', CAP = 214, EM = CAP / .712;
function rowOf(row, y, t) {
  p.font = `bold ${EM}px ${FACE}`; p.letterSpacing = "5px"; p.textBaseline = "alphabetic";
  const caps = row.words.map((w) => w.text.toUpperCase()), gap = EM * .24, wide = caps.map((s) => p.measureText(s).width - 5);
  const all = wide.reduce((a, b) => a + b, 0) + gap * (caps.length - 1), sx = clamp(850 / all, .46, .92);
  // Once the next line is being read this one goes grey, or its size would call the eye back.
  const left = ROWS[ROWS.indexOf(row) + 1]?.from ?? 99, white = Math.round(255 * (1 - .84 * smooth((t - left + .06) / .12)));
  let x = 500 - all * sx / 2;
  caps.forEach((text, i) => {
    const w = row.words[i], now = t >= w.start - 1e-4, end = row.words[i + 1]?.start ?? left, current = now && t < end - 1e-4;
    p.save(); p.translate(x, y); p.scale(sx, 1);
    p.fillStyle = current ? "#f0f" : now ? `rgb(255, ${white}, 0)` : "#f00";
    p.fillText(text, 0, 0); p.restore();
    x += (wide[i] + gap) * sx;
  });
}

// ---- The sign: lamps on a grid, five by seven to a letter ----
const DOTS = { // columns, lowest bit at the top
  A: [126, 17, 17, 17, 126], B: [127, 73, 73, 73, 54], D: [127, 65, 65, 65, 62], E: [127, 73, 73, 73, 65], F: [127, 9, 9, 9, 1], G: [62, 65, 73, 73, 58], H: [127, 8, 8, 8, 127], K: [127, 8, 20, 34, 65], M: [127, 2, 12, 2, 127],
  N: [127, 4, 8, 16, 127], O: [62, 65, 65, 65, 62], R: [127, 9, 25, 41, 70], S: [38, 73, 73, 73, 50], U: [63, 64, 64, 64, 63], W: [63, 64, 56, 64, 63], Y: [7, 8, 112, 8, 7], " ": [0, 0, 0, 0, 0],
  0: [62, 81, 73, 69, 62], 1: [0, 66, 127, 64, 0], 2: [98, 81, 73, 73, 70], 3: [34, 65, 73, 73, 54], 4: [24, 20, 18, 127, 16], 5: [39, 69, 69, 69, 57], 6: [62, 73, 73, 73, 50], 7: [1, 113, 9, 5, 3], 8: [54, 73, 73, 73, 54], 9: [38, 73, 73, 73, 62],
};
const COLS = 96, LINES_ = 19, [sign, g] = paper(COLS, LINES_);
const lamps = (text, x, y, k = 1) => { for (const ch of text) { DOTS[ch].forEach((bits, i) => { for (let r = 0; r < 7; r++) if (bits >> r & 1) g.fillRect(x + i * k, y + r * k, k, k); }); x += 6 * k; } };
function signAt(t) {
  const hand = t >= word("was already") && t < word("and we were"), end = t >= DARK + .5;
  const [a, b, n] = end ? ["KEYFRAMES", "USED", 0] : hand ? ["KEYFRAMES", "BY HAND", said(t)] : ["WORDS", "GONE BY", said(t)];
  g.fillStyle = "#000"; g.fillRect(0, 0, COLS, LINES_); g.fillStyle = "#fff";
  const number = end ? "0" : String(n).padStart(3, "0");
  stage.says(`${a} ${b} ${number}`, () => { lamps(a, 2, 1); lamps(b, 2, 11); lamps(number, 94 - number.length * 12, 3, 2); });
}

// ---- An angular steel pickup, drawn, side on, its nose to the left ----
const [truck, k] = paper(1000, 400);
{
  const shape = (...pts) => { k.beginPath(); pts.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y))); k.closePath(); };
  const steel = k.createLinearGradient(0, 90, 0, 330); [[0, "#d9e2ea"], [.32, "#8f9aa5"], [.36, "#c9d2da"], [.62, "#6b757f"], [.66, "#3d444c"], [1, "#15181c"]].forEach(([o, c]) => steel.addColorStop(o, c));
  shape([42, 236], [66, 212], [430, 92], [940, 190], [962, 206], [950, 306], [70, 306], [46, 282]); k.fillStyle = steel; k.fill();
  const glass = k.createLinearGradient(0, 100, 0, 200); glass.addColorStop(0, "#27323c"); glass.addColorStop(1, "#090c10");
  shape([236, 176], [430, 112], [636, 152], [612, 190], [250, 194]); k.fillStyle = glass; k.fill();
  k.strokeStyle = "rgba(10,13,16,.8)"; k.lineWidth = 3; for (const pts of [[[424, 114], [420, 300]], [[612, 150], [604, 300]], [[70, 216], [956, 214]]]) { k.beginPath(); k.moveTo(...pts[0]); k.lineTo(...pts[1]); k.stroke(); }
  for (const x of [210, 780]) {
    shape([x - 92, 308], [x - 70, 236], [x + 62, 236], [x + 92, 308]); k.fillStyle = "#07090b"; k.fill();
    k.fillStyle = "#0b0c0e"; k.beginPath(); k.arc(x, 312, 62, 0, 7); k.fill(); k.fillStyle = "#59626b"; k.beginPath(); k.arc(x, 312, 36, 0, 7); k.fill(); k.fillStyle = "#0b0c0e"; k.beginPath(); k.arc(x, 312, 24, 0, 7); k.fill();
  }
  k.fillStyle = "#fffdf2"; shape([40, 238], [66, 212], [118, 197], [112, 206], [70, 221], [48, 243]); k.fill();
  k.fillStyle = "#ff2a1c"; shape([905, 196], [962, 206], [961, 216], [905, 206]); k.fill();
}

// ---- The whole night ----
const show = stage.shader(document.getElementById("night"), `
    uniform sampler2D plate, paint, sign, truck; uniform vec4 view; uniform vec2 plateSize; uniform vec4 pass;
    uniform float cam, speed, base, time, frame, screen, lamp;
    float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p)) + 32768) * uvec2(1597334673u, 3812015801u); uint n = (q.x ^ q.y) * 1597334673u; n ^= n >> 15; n *= 2246822519u; return float(n ^ (n >> 13)) / 4294967296.; }
    float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float cloud(vec2 p) { return soft(p) * .5 + soft(p * 2.1 + 7.) * .3 + soft(p * 4.3 + 19.) * .2; }
    vec3 lin(vec3 v) { return pow(max(v, 0.), vec3(2.2)); }
    // The picture is enlarged two and a half times, so with care: a curve through four pixels each way.
    vec3 shot(vec2 uv) {
      vec2 q = uv * plateSize - .5, f = fract(q), i = floor(q) + .5;
      vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f);
      vec2 w12 = w1 + w2, a = (i - 1.) / plateSize, b = (i + w2 / w12) / plateSize, c = (i + 2.) / plateSize;
      vec3 v = textureLod(plate, vec2(b.x, a.y), 0.).rgb * w12.x * w0.y + textureLod(plate, vec2(a.x, b.y), 0.).rgb * w0.x * w12.y + textureLod(plate, b, 0.).rgb * w12.x * w12.y
        + textureLod(plate, vec2(c.x, b.y), 0.).rgb * w3.x * w12.y + textureLod(plate, vec2(b.x, c.y), 0.).rgb * w12.x * w3.y;
      return v / (w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y);
    }
    const float SEAM = 1000., UP = 350.;
    vec3 seen(vec2 px) { return shot(view.xy + (px / vec2(1080., SEAM) - .5) * view.zw); }
    float rowAt(float y) { return (1. / (y - UP) - 1. / 1100.) / 2e-4; }
    void main() {
      vec2 px = at * vec2(1080, 1920); vec3 v;
      vec3 glow = lin(textureLod(plate, view.xy + (vec2(at.x, .72) - .5) * view.zw, 6.).rgb) * screen;
      if (px.y < SEAM) {
        v = lin(seen(px)) * screen;
        vec3 wide = lin(textureLod(plate, view.xy + (px / vec2(1080., SEAM) - .5) * view.zw, 4.).rgb) * screen;
        v = mix(vec3(dot(v, vec3(.25, .65, .1))), v, 1.12); v = v * 1.02 + (v - wide) * .10;
        v *= mix(.66, 1., smoothstep(0., 330., px.y)) * mix(1., .06, smoothstep(840., SEAM - 6., px.y));
        v += vec3(.004, .005, .008) * (1. - screen);
      } else {
        float u = rowAt(px.y), z = 1020. / (px.y - UP), x = (px.x - 500.) * z;
        // Asphalt, smeared along the road by how far the car moves while the shutter is open.
        float fine = log2(max(1., .8 * 280. / (2e-4 * (px.y - UP) * (px.y - UP)))), stone = 0., big = 0., chips = 0.; vec3 marks = vec3(0); float lines = 0.;
        for (int i = 0; i < 9; i++) {
          float s = cam + u + (float(i) / 8. - .5) * speed; vec2 r = vec2(x, s * 205.);
          stone += hash(floor(r / 2.6)) * .5 + soft(r / 3.4) * .5; big += cloud(r / vec2(90., 150.)); chips += smoothstep(.60, .70, cloud(r / 11.) * .75 + soft(r / 2.8) * .25);
          vec2 q = vec2((x + 500.) / 1000. + (soft(r / 7.) - .5) * .0016, (base - s) / 7.);
          if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) marks += textureLod(paint, q, fine).rgb;
          float along = fract(s * .5); lines += smoothstep(9., 6., abs(abs(x) - 474.)) * smoothstep(.0, .012, along) * smoothstep(.56, .548, along);
        }
        stone /= 9.; big /= 9.; chips /= 9.; marks /= 9.; lines /= 9.;
        float worn = 1. - .78 * chips;
        vec3 tar = vec3(.052, .055, .062) * (.45 + 1.1 * stone) * (.6 + .8 * big) * mix(.12, 1., smoothstep(SEAM, SEAM + 46., px.y));
        tar *= 1. - .25 * smoothstep(60., 0., abs(abs(x) - 250.));                  // where the wheels run
        // Our own lamps from below, the screen from above, and whatever drives by.
        vec2 e = (px - vec2(500., 1400.)) / vec2(620., 330.); float beam = exp(-dot(e, e) * .8);
        float far = smoothstep(1500., SEAM, px.y);
        vec3 light = vec3(1., .93, .8) * (beam * 1.05 + .10) + glow * far * far * 3.4 + vec3(1., .5, .1) * lamp * exp(-pow((px.x - 500.) / 420., 2.)) * exp(-(px.y - SEAM) / 70.) * .7;
        float cone = pass.y * exp(-(px.y - 1060.) / 90.) * smoothstep(pass.x + 60., pass.x - 60., px.x) * exp(-max(0., pass.x - px.x) / 420.);
        light += vec3(.85, .93, 1.) * cone * 3.;
        v = tar * light;
        float glint = step(.988, hash(floor(vec2(x, (cam + u) * 205.) / 3.))) * beam * (1. - clamp(speed * 5., 0., 1.)); v += glint * .05;
        // Paint: grey where nobody has got to yet, white once said, amber while it is said.
        v = mix(v, vec3(.62, .60, .55) * light * .30, lines * worn);
        vec3 cold = vec3(.16, .165, .18) * light, white = vec3(.93, .93, .90) * (.30 + .55 * beam), amber = vec3(1., .60, .035) * 1.05;
        v = mix(v, cold, marks.r * worn);
        v = mix(v, white, marks.g * mix(1., worn, .8));
        v = mix(v, amber, marks.b * mix(1., worn, .35));
        v += amber * textureLod(paint, vec2((x + 500.) / 1000., (base - cam - u) / 7.), 5.).b * .10 * step(abs(x), 500.);
        v *= 1. - smoothstep(1600., 1900., px.y) * .55;
      }
      // The sign across the foot of the picture: lamps behind black glass, on a frame.
      vec2 s = (px - vec2(77., 838.)) / 8.8, box = abs(px - vec2(499.4, 921.6)) - vec2(436., 96.);
      float d = length(max(box, 0.)) + min(max(box.x, box.y), 0.) - 8.;
      v *= mix(1., .55, exp(-max(d, 0.) / 26.) * step(px.y, SEAM + 40.));
      if (d < 1.) {
        vec3 face = vec3(.008, .009, .011); vec2 cell = floor(s), f = fract(s) - .5;
        if (cell.x >= 0. && cell.x < 96. && cell.y >= 0. && cell.y < 19.) {
          float on = texelFetch(sign, ivec2(cell), 0).r, lampy = smoothstep(.44, .34, length(f));
          face = mix(face, mix(vec3(.022, .019, .016), vec3(1.25, .56, .06) + smoothstep(.3, .0, length(f)) * vec3(.3, .35, .2), on), lampy);
          face += textureLod(sign, s / vec2(96., 19.), 1.6).r * vec3(.10, .038, .002);
        }
        face += smoothstep(-5., -1., d) * vec3(.05, .055, .062);
        v = mix(face, v, smoothstep(-1., 1., d));
      }
      // Whoever drives past, blurred by his own speed.
      if (pass.y > .5) {
        vec4 body = vec4(0); vec2 q = vec2((px.x - pass.x) / 720., (px.y - 832.) / 288.);
        for (int i = 0; i < 16; i++) { vec2 r = q + vec2((float(i) + hash(px + frame)) / 16. - .5, 0.) * vec2(pass.z / 720., 0.); if (r.x > 0. && r.x < 1. && q.y > 0. && q.y < 1.) { vec4 one = textureLod(truck, r, .5); body += vec4(lin(one.rgb / max(one.a, .001)) * one.a, one.a); } }
        body /= 16.;
        v *= 1. - .7 * exp(-pow((px.y - 1082.) / 16., 2.)) * smoothstep(pass.x, pass.x + 60., px.x) * smoothstep(pass.x + 720., pass.x + 650., px.x);
        v = v * (1. - body.a) + body.rgb * (.55 + glow * 1.6);
        float front = pass.x + 60.;
        v += vec3(.9, .96, 1.) * exp(-abs(px.y - 1006.) / 13.) * smoothstep(front + 30., front, px.x) * exp(-max(0., front - px.x) / 230.) * .5;
        v += vec3(1., .06, .03) * exp(-abs(px.y - 978.) / 9.) * smoothstep(pass.x + 660., pass.x + 700., px.x) * exp(-max(0., px.x - pass.x - 700.) / 260.) * .55;
      }
      float grain = hash(px + frame * vec2(37., 71.)) + hash(px * .5 + frame * vec2(13., 29.)) - 1.;
      v *= 1. + grain * .075;
      v = v * (1. + v * .12) / (1. + v * .32);
      colour = vec4(pow(max(v, 0.), vec3(1. / 2.2)), 1);
    }`);

const from = (t) => VIEWS.findLast((s) => t >= s.from - 1e-4);
stage.draw((t) => {
  const now = t + 1e-4, cam = drive(t), base = Math.floor(cam) + 5;       // the paper holds seven lines, and rolls
  p.globalCompositeOperation = "source-over"; p.fillStyle = "#000"; p.fillRect(0, 0, 1000, PITCH * SLOTS);
  ROWS.forEach((row, i) => { if (i > base - 7.9 && i < base) stage.says(row.line, () => rowOf(row, (base - i) * PITCH, t)); });
  signAt(now);
  const v = from(t), i = VIEWS.indexOf(v), until = VIEWS[i + 1]?.from ?? DARK, zoom = v.zoom * (1 + .05 * clamp((t - v.from) / (until - v.from))) * (i ? 1 : 1 + .5 * (1 - smooth(t / .4)) ** 2);
  // Only what is there may be looked at: the frame stops at the edge of the shot.
  const { width, height } = stage.footage, tall = 1 / zoom, wide = tall * height * (W / 1000) / width;
  const x = clamp(v.x, wide / 2, 1 - wide / 2), y = clamp(v.y, tall / 2, 1 - tall / 2);
  const drives = PASSES.find((s) => now >= s.at && now < s.at + s.long), gone = drives && (now - drives.at) / drives.long, step = drives ? (W + 740) / (drives.long * fps) : 0;
  show({
    plate: stage.image("plate"), paint, sign, truck, view: [x, y, wide, tall], plateSize: [width, height],
    pass: drives ? [W + 10 - gone * (W + 740), 1, step * .55, 0] : [0, 0, 0, 0],
    cam, speed: (drive(t + .5 / fps) - drive(t - .5 / fps)) * .6, base, time: t, frame: Math.round(t * fps),
    screen: t >= DARK - 1e-4 ? 0 : 1, lamp: 1,
  });
});

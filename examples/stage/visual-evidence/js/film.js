// ---- The case: what is shown when, and what is said about it ----
// The clip is an edit of the footage. [time in the clip, time in the footage]; a clip that
// stands still keeps the same time, and one that is played back runs down.
const MOMENTS = [[0, 34.5], [4, 38.5], [5.4, 38.5], [6.4, 0], [20, 0], [20, 74.5, "steps(1)"], [22.4, 76.9], [31.5, 76.9]];
const LENGTH = 76.93;
const FROZEN = 4, BACK = 5.4, FIRST = 6.4, MATCH = 11.2, LINE = 15.6, LEAN = 20, WALL = 22.4, LIST = 26.2, END = 31.5;
const LABELS = [[0, "Kyle, co-founder"], [BACK, ""], [FIRST, "First frame"], [LEAN, "They lean away"], [WALL + .4, "The wall"], [LIST, "The to-do list"]];
const SAYS = [
  [FROZEN + .25, BACK, "He says it 36 seconds in."],
  [FIRST + .5, MATCH - .1, "The words are on the wall in the very first frame."],
  [MATCH + .3, LINE - .1, "Heard and written: the same four words."],
  [LINE + .5, LEAN, "The wall has it 36.4 seconds before he says it."],
  [WALL + .3, LIST - .1, "24 moments, laid over each other."],
  [LIST + .5, END + 1, "First job on the list: ticked."],
];
// Places in the footage, 1920x1080: [x, y, width, height].
const WORDS = [[717, 151, 103, 46], [826, 157, 42, 34], [881, 155, 78, 36], [973, 155, 87, 62]];   // Cursor, for, Video, Editing
const TODO = [1278, 498, 350, 192], JOB = [1383, 530, 203, 42];
// How loud the whole footage is, in 432 steps, and closer: 36.3 to 38.5 s. "0" is silent and "z" full.
const LOUD = "111nsqajvj84yiodcsokilbahb722bqjmnde99bcgmkkgb79757bb33qodqvlkwfjcalvkj7hffcb88dec6b9g32oc3ijxnm9khtk7f9cgi6aced7c9dr45vfdhdeaefibgcc66jba78dj48qqkhde6b229k8icc8aca76b5felae5igedfehc7cb6eacb98722lec211lim6h981ealla641fknshgcjeocahlb7mgca3eucghbef8afed82hiea87876cxcjxvziid9glbdibikcbggi2b4ck56qgafcf9cc2ebhddcf33mheh9baiehahi85kigbg5dgc9d8dchbeede876662fkiiecc8ie8feged3dekcm9o9haamic5dha9abae8ba85a9829bae874622fok722bemj3zzjd3g522";
const NEAR = "vic8cc864444986667a766655gkmposslifddccdddcddeca768bbcceecbceeed998887655432232222222222222212223344565432ejotsokkffcca97765746345666677esywtpgiloxzvuwxvqmpokhe9768578bdccdbcb9cdcdecc9797878a87845363434456898766533222222";
const NEARS = [36.3, 38.5];
const USED = [0, 3, 7, 11, 15, 18, 21, 24, 28, 32, 36, 40, 45, 52, 60, 68, 74.9, 75.3, 75.6, 75.8, 76, 76.2, 76.4, 76.75];   // the moments behind wall.png

// ---- Tools ----
const load = (src) => new Promise((done) => { const i = new Image(); i.onload = () => done(i); i.src = src; });
const pictures = Promise.all([load("wall.png"), load("never.png")]);
const { keys } = stage, SLOW = "cubic-bezier(.6, 0, .2, 1)", SOFT = "cubic-bezier(.2, .7, .2, 1)";
// From 0 to 1 and back, dissolving. Nothing here bounces.
const during = (t, from, to = 99, way = .25) => keys(t, [[from, 0], [from + way, 1], [to - way, 1], [to, 0]]);
const grow = (t, from, long = .5, ease = SOFT) => keys(t, [[from, 0], [from + long, 1, ease]]);
const time = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60 + 1e-3)).padStart(2, "0")}`;
const make = (html) => { const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.innerHTML = html; lines.append(g); return g; };
const value = (c) => parseInt(c, 36) / 35;

// A frame that draws itself from its top right corner, against the clock.
const frame = (el, [x, y, w, h], p, width = 4) => {
  el.setAttribute("d", `M${x + w} ${y} H${x} V${y + h} H${x + w} Z`);
  el.setAttribute("stroke-width", width); el.setAttribute("stroke", "#f08a34");
  el.setAttribute("stroke-dasharray", `${p * (2 * w + 2 * h + 2)} 9999`); el.style.visibility = p > 0 ? "visible" : "hidden";
};

// ---- The camera over the footage: the point in the middle, and how close ----
const wide = { x: 960, y: 540, zoom: 1 }, title = { x: 747, y: 184, zoom: 2.45 }, match = { x: 747, y: 100, zoom: 2.45 };
const VIEW = [[0, { x: 960, y: 540, zoom: 1.02 }], [FROZEN, wide], [FIRST + 1.3, wide], [FIRST + 2.3, title, SLOW], [MATCH, title], [MATCH + .7, match, SLOW], [LEAN, wide, "steps(1)"],
  [LIST + .9, wide], [LIST + 1.8, { x: 1816, y: 590, zoom: 1.32 }, SLOW]];

const show = stage.shader(picture, `
    uniform sampler2D plate, wall, never; uniform vec3 view, spot; uniform float dim, wipe, frame; uniform vec4 box; uniform float lit;
    const vec2 SIZE = vec2(1920, 1080);
    float hash(vec2 p) { p = fract(p * vec2(.1031, .1030) + frame * .0137); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
    vec3 sharp(sampler2D s, vec2 uv, float by) {
      vec2 e = 1.6 / SIZE; vec3 c = texture(s, uv).rgb;
      vec3 b = (texture(s, uv + vec2(e.x, 0)).rgb + texture(s, uv - vec2(e.x, 0)).rgb + texture(s, uv + vec2(0, e.y)).rgb + texture(s, uv - vec2(0, e.y)).rgb) / 4.;
      return clamp(c + (c - b) * by, 0., 1.);
    }
    void main() {
      vec2 px = at * SIZE, p = view.xy + (px - SIZE / 2.) / view.z, uv = p / SIZE; float edge = 1. / view.z;
      vec3 c = sharp(plate, uv, 1.1), grey = vec3(0);
      // The wall, wiped in from the left. What no frame shows is hatched: a guess must look like one.
      float there = 1. - smoothstep(-edge, edge, p.x - wipe), hidden = smoothstep(.35, .65, texture(never, uv).r);
      vec3 w = sharp(wall, uv, 1.1);
      float line = smoothstep(.0, 1.2, abs(mod(p.x + p.y, 18.) - 9.) - 1.); w = mix(w, mix(vec3(.46, .48, .5), vec3(.27, .29, .31), line), hidden);
      c = mix(c, w, there); c = mix(c, vec3(1), smoothstep(2.4, 1.4, abs(p.x - wipe) * view.z) * step(1., wipe) * step(wipe, 1919.));
      // Everything but the evidence goes grey, pale and dark.
      float l = dot(c, vec3(.3, .59, .11)); grey = mix(vec3(l), vec3(.42, .47, .52), .34) * vec3(.5, .54, .58);
      float round_ = 1. - smoothstep(-edge * 1.5, edge * 1.5, length(p - spot.xy) - spot.z);
      vec2 q = abs(p - box.xy - box.zw / 2.) - box.zw / 2.; float square = (1. - smoothstep(-edge, edge, max(q.x, q.y))) * lit;
      c = mix(c, grey, dim * (1. - max(round_, square)));
      c += (hash(px) + hash(px + 71.) - 1.) * .014;
      colour = vec4(c, 1);
    }`);

// ---- The strip: the whole footage from end to end. It never leaves, so a jump in time is a distance. ----
const LEFT = 96, WIDE = 1728, at = (s) => LEFT + s / LENGTH * WIDE;
const strip = make(`<path class="bars" stroke="#fff" stroke-width="2"/><path class="past" stroke="#fff" stroke-width="2"/><path class="used" stroke="#f08a34" stroke-width="2"/>
    <text class="small" x="${LEFT}" fill="#fff" opacity=".7">0:00</text><text class="small end" x="${LEFT + WIDE}" text-anchor="end" opacity=".7">${time(LENGTH)}</text>
    <path class="head" stroke="#f08a34" stroke-width="4"/>`);
const part = Object.fromEntries(["bars", "past", "used", "end", "head"].map((n) => [n, strip.querySelector("." + n)])), ends = strip.querySelectorAll("text");
const bars = (code, from, wide_, y, high, test = () => true) => [...code].map((c, i) => { const x = from + (i + .5) * wide_ / code.length, h = Math.max(1.5, value(c) * high); return test(x) ? `M${x.toFixed(1)} ${(y - h).toFixed(1)}V${(y + h).toFixed(1)}` : ""; }).join("");

const spoken = make(`<path stroke="#f08a34" stroke-width="5" class="tick"/><text class="small" y="0">SAID</text>`);
const measure = make(`<path class="run" stroke="#fff" stroke-width="3"/><path class="stops" stroke="#fff" stroke-width="3"/><text text-anchor="middle" style="font: 700 64px var(--face); letter-spacing: -.02em"></text>
    <path class="stalk" stroke="#fff" stroke-width="2"/>`);

// ---- Heard above, written below ----
const heard = make(`<path class="wave" stroke="#fff" stroke-width="3" opacity=".38"/><path class="on" stroke="#fff" stroke-width="3"/><path class="head" stroke="#f08a34" stroke-width="4"/>`);
const again = stage.words.filter((w) => w.start > MATCH), pairs = again.map((w) => {
  const g = make(`<path class="a"/><path class="b"/><path class="tie" stroke="#f08a34" stroke-width="3"/><text text-anchor="middle" style="font: 500 46px var(--face); letter-spacing: -.012em">${w.text.replace(".", "")}</text>`);
  return { g, w, a: g.querySelector(".a"), b: g.querySelector(".b"), tie: g.querySelector(".tie"), text: g.querySelector("text") };
});
const SHIFT = again[0].start - stage.words.find((w) => w.text === "Cursor").start;   // the replay is this much later
const wave = (t) => 172 + (t - SHIFT + MOMENTS[0][1] - NEARS[0]) / (NEARS[1] - NEARS[0]) * 1576;   // where a moment of the replay stands

const marks = [0, 1].map(() => make(`<path/>`).firstChild), round = make(`<text class="small" text-anchor="middle">HIDDEN IN ALL 24</text><text class="small" text-anchor="middle">HIDDEN IN ALL 24</text>`);

// ---- His words, as he says them ----
const lines_ = [["And we thought,", 0, 2], ["why don’t we make", 3, 6], ["Cursor for video editing.", 7, 10]].map(([text, a, b], n, all) => {
  const p = document.createElement("p"); p.className = "say"; p.innerHTML = (n ? "" : "“") + text + (n === 2 ? "”" : ""); document.body.append(p);
  return { p, from: stage.words[a].start, to: n < 2 ? stage.words[all[n + 1][1]].start : FROZEN + .25, last: stage.words[b].end };
});
const says = SAYS.map(([from, to, text]) => { const p = document.createElement("p"); p.className = "say"; p.textContent = text; document.body.append(p); return { p, from, to }; });

const small = async (canvas, when) => canvas.getContext("2d").drawImage(await stage.still("plate", when), 0, 0, canvas.width, canvas.height);
const [X, Y, W, H] = [1382, 500, 238, 175.7];   // the to-do list as he leaves it free

stage.draw(async (t) => {
  const [wall, never] = await pictures, inMatch = t >= MATCH && t < LINE, now = keys(t, MOMENTS), view = keys(t, VIEW);
  const on = ([x, y, w, h], pad = 0) => [(x - view.x) * view.zoom + 960 - pad, (y - view.y) * view.zoom + 540 - pad, w * view.zoom + 2 * pad, h * view.zoom + 2 * pad];

  // The picture
  const list = t >= LIST;
  show({ plate: stage.image("plate"), wall, never, view: [view.x, view.y, view.zoom], frame: Math.floor(t * stage.fps + .01) % 97,
    spot: list ? [0, 0, 0] : [747, 186, 330 * during(t, FIRST + .5, MATCH + .7, .01)],
    dim: list ? grow(t, LIST + .1, .6, "ease-in-out") : t < FIRST ? .0 + .92 * during(t, FROZEN, BACK + .1, .3) : .92 * during(t, FIRST + .5, MATCH + .9, .6),
    box: TODO, lit: list ? 1 : 0, wipe: t < WALL ? -9 : keys(t, [[WALL + .4, 0], [WALL + 1.8, 1921, "ease-in-out"]]) });
  shade.style.height = `${inMatch ? 230 : 420}px`; shade.style.opacity = t > LINE && t < LEAN ? 0 : 1;

  // The words on the wall, framed
  const dark = keys(t, [[MATCH, 0], [MATCH + .7, 520, SLOW], [LINE, 520], [LINE + .5, 1080, SLOW]]);
  panel.style.height = `${t < LEAN ? dark : 0}px`;
  frame(marks[0], on([432, 146, 634, 67], 0), t < MATCH ? grow(t, FIRST + 2.5, .7, "ease-in-out") : 0);

  // Heard and written
  for (const el of [heard, ...pairs.map((p) => p.g)]) el.style.opacity = during(t, MATCH + .5, LINE + .25, .2);
  if (t >= MATCH && t < LINE + .3) {
    const mid = 262, head = wave(Math.min(Math.max(t, again[0].start - .06), again.at(-1).end + .1));
    heard.querySelector(".wave").setAttribute("d", bars(NEAR, 172, 1576, mid, 92)); heard.querySelector(".on").setAttribute("d", bars(NEAR, 172, 1576, mid, 92, (x) => x < head));
    heard.querySelector(".head").setAttribute("d", t > again.at(-1).end + .15 ? "" : `M${head} ${mid - 118}V${mid + 118}`);
    pairs.forEach(({ w, a, b, tie, text }, n) => {
      const x = wave(w.start), wide_ = wave(w.end) - x, box = on(WORDS[n], 7), p = grow(t, w.start, .4, "ease-out");
      frame(a, [x, mid - 104, wide_, 208], p); frame(b, box, grow(t, w.start + .2, .4, "ease-out"));
      const from = [x + wide_ / 2, mid + 104 + 74], to = [box[0] + box[2] / 2, box[1]], q = grow(t, w.start + .1, .3, "ease-in-out");
      tie.setAttribute("d", `M${from[0]} ${from[1]}L${from[0] + (to[0] - from[0]) * q} ${from[1] + (to[1] - from[1]) * q}`); tie.style.visibility = q > 0 ? "visible" : "hidden";
      text.setAttribute("x", from[0]); text.setAttribute("y", mid + 104 + 52); text.style.opacity = t >= w.start - .001 ? 1 : 0;
    });
  }

  // The strip, and at LINE the measure taken on it
  const lift = keys(t, [[LINE + .1, 0], [LINE + .8, 1, SLOW], [LEAN, 0, "steps(1)"]]), y = 976 - 296 * lift, high = 26 + 44 * lift, x = at(now), side = keys(t, [[LIST + .9, 1], [LIST + 1.3, 0]]);
  strip.style.opacity = spoken.style.opacity = t < LINE ? 1 - grow(t, MATCH, .3, "linear") : t < LEAN ? grow(t, LINE + .1, .4, "linear") : side;
  part.bars.setAttribute("d", bars(LOUD, LEFT, WIDE, y, high)); part.bars.setAttribute("opacity", .42);
  part.past.setAttribute("d", bars(LOUD, LEFT, WIDE, y, high, (b) => b <= at(36.43))); part.past.setAttribute("opacity", lift > 0 ? grow(t, LINE + 1.1, .9, "ease-in-out") * .58 : 0);
  part.used.setAttribute("d", t < WALL ? "" : USED.map((s, i) => t > WALL + .4 + i / 24 * 1.4 ? `M${at(s)} ${y - high - 14}V${y + high + 14}` : "").join(""));
  for (const e of ends) e.setAttribute("y", y + high + 34);
  part.head.setAttribute("d", `M${x} ${y - high - 10}V${y + high + 10}`);
  const mark = at(36.43); spoken.style.visibility = t >= FROZEN ? "visible" : "hidden";
  spoken.querySelector(".tick").setAttribute("d", `M${mark} ${y - high - 10}V${y + high + 10}`);
  const word = spoken.querySelector("text"); word.setAttribute("x", mark); word.setAttribute("text-anchor", "middle"); word.setAttribute("y", y + high + 34); word.textContent = "SAID 0:36";

  measure.style.opacity = t < LEAN ? grow(t, LINE + .8, .2) : 0;
  const p = grow(t, LINE + 1.1, .9, "ease-in-out"), run = LEFT + (mark - LEFT) * p, over = y - high - 44;
  measure.querySelector(".run").setAttribute("d", p ? `M${LEFT} ${over}H${run}` : ""); measure.querySelector(".stops").setAttribute("d", p ? `M${LEFT + 1} ${over - 14}V${over + 14}` + (p > .99 ? `M${mark} ${over - 14}V${over + 14}` : "") : "");
  const number = measure.querySelector("text"); number.setAttribute("x", (LEFT + mark) / 2); number.setAttribute("y", over - 26); number.textContent = p ? `${(36.43 * p).toFixed(1)} s` : "";
  for (const [canvas, when, middle, start] of [[first, FIRST + .5, LEFT + 215, LINE + .8], [said, 1.95, mark + 215, LINE + 1.9]]) {
    canvas.style.visibility = t > LINE && t < LEAN ? "visible" : "hidden"; canvas.style.opacity = grow(t, start, .25, "linear");
    Object.assign(canvas.style, { left: `${middle - 216}px`, top: "170px" });
    if (t > LINE && t < LEAN) await small(canvas, when);
  }
  measure.querySelector(".stalk").setAttribute("d", `M${LEFT} 413V${over - 14}` + (p > .99 ? `M${mark} 413V${over - 14}` : "")); 

  // What nobody ever saw
  round.style.opacity = during(t, WALL + 2, LIST + .5); round.children[0].setAttribute("transform", "translate(500 800)"); round.children[1].setAttribute("transform", "translate(1375 800)");

  // The list, enlarged beside its place
  const open = grow(t, LIST + .9, .9, SLOW); sheet.style.clipPath = `inset(0 0 0 ${100 - open * 100}%)`; sheet.style.visibility = t > LIST + .9 ? "visible" : "hidden";
  if (t > LIST + .9) { const c = document.getElementById("list").getContext("2d"); c.imageSmoothingQuality = "high"; c.filter = "contrast(1.14) saturate(1.1)"; c.drawImage(await stage.still("plate", LEAN + .1), X, Y, W, H, 0, 0, 840, 620); }
  const z = 840 / W; frame(marks[1], [1020 + (JOB[0] - X) * z, 170 + (JOB[1] - Y) * z, JOB[2] * z, JOB[3] * z], grow(t, LIST + 2.1, .7, "ease-in-out"), 6);

  // Labels and lines
  const label = LABELS.findLast(([from]) => t >= from - .001)[1];
  place.textContent = label; place.style.display = label ? "" : "none"; clock.textContent = t < WALL + .4 || t >= LIST ? time(now) : "0:00–1:16"; clock.style.paddingRight = label ? "12px" : "17px";
  clock.parentNode.style.visibility = t >= MATCH && t < LEAN ? "hidden" : "visible";
  for (const { p, from, to } of lines_) p.style.visibility = t >= from - .001 && t < to - .001 ? "visible" : "hidden";
  for (const { p, from, to } of says) { p.style.opacity = during(t, from, to, .2); p.style.bottom = inMatch ? "64px" : ""; }
});

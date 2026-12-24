const tall = stage.height > stage.width;
document.body.classList.toggle("tall", tall);
picture.width = stage.width; picture.height = stage.height;

// ---- The captions: only the words are given, the breaks are found. ----
const plain = (text) => text.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "");
// A line may start with these, and must not end on them.
const joins = new Set("and but or so because where which who when whenever while that going to in on at for from by with was is are".split(" "));
const leans = new Set("a an the to of in on at for from by with and but or we i you he she they it's is was my your our their this kind like just already pretty actually".split(" "));
// How bad it is to break after word n.
const cut = (n) => {
  const word = stage.words[n], next = stage.words[n + 1];
  if (!next || /[.?!]$/.test(word.text)) return 0;
  return (/[,;:]$/.test(word.text) ? .1 : 1) + (leans.has(plain(word.text)) ? 2 : word.text.length < 4 ? .8 : 0) - (joins.has(plain(next.text)) ? .7 : 0) - (next.start - word.end > .25 ? .6 : 0)
    + (/[.,?!]$|^of$/.test(next.text) ? 1.2 : 0);   // nor leave the last word of a clause behind
};
const text = (from, to) => stage.words.slice(from, to + 1).map((w) => w.text).join(" ");
// Two lines of near the same length, broken where it reads.
const lines = (from, to) => {
  const whole = text(from, to).length;
  if (whole <= 22) return { at: null, cost: .3 };
  let best = { cost: 1e9 };
  for (let n = from; n < to; n++) {
    const a = text(from, n).length, b = whole - a - 1, cost = Math.max(0, Math.max(a, b) - 26) * 3 + Math.abs(a - b) * .06 + cut(n) * .8;
    if (cost < best.cost) best = { at: n, cost };
  }
  return best;
};
// The cheapest way through all the words.
const best = [{ cost: 0 }];
for (let end = 1; end <= stage.words.length; end++) for (let from = Math.max(0, end - 11); from < end; from++) {
  if (!best[from] || stage.words.slice(from, end - 1).some((w) => /[.?!]$/.test(w.text))) continue;
  const line = lines(from, end - 1), length = text(from, end - 1).length, stops = (text(from, end - 2).match(/[,;:] /g) ?? []).length,
    cost = best[from].cost + 1 + stops * 1.3 + line.cost + ((length - 34) / 13) ** 2 + cut(end - 1) * 1.4;
  if (!(best[end]?.cost <= cost)) best[end] = { cost, from, at: line.at };
}
const groups = [];
for (let end = stage.words.length; end; end = best[end].from) groups.unshift({ from: best[end].from, to: end - 1, at: best[end].at });

// ---- The notes: each comes on its words, and its number stands in the caption. ----
if (tall) document.querySelector(".chart").dataset.till = "pretty complex";   // end on him, not on the note
const LEAVE = .267, frame = 1 / stage.fps, numbers = new Map();   // a note is gone by the word, not from it on
for (const el of document.querySelectorAll("[data-on]")) {
  const on = stage.cue(el.dataset.on), till = el.dataset.till ? stage.cue(el.dataset.till, on) : 999;
  el.style.setProperty("--on", `${on - .001}s`);
  el.style.setProperty("--till", `${till - LEAVE - .001}s`);
  const number = el.querySelector(":scope > sup");
  if (!number) continue;
  number.textContent = numbers.size + 1;
  const first = stage.words.findIndex((w) => Math.abs(w.start - on) < frame);
  numbers.set(first + el.dataset.on.split(" ").length - 1, { text: numbers.size + 1, on });
}

const shown = groups.map((group, n) => {
  const p = document.createElement("p"), line = document.createElement("span"), sups = [];
  p.append(line);
  for (let i = group.from; i <= group.to; i++) {
    line.append(stage.words[i].text);
    if (numbers.has(i)) { const sup = document.createElement("sup"); sup.textContent = numbers.get(i).text; sups.push([sup, numbers.get(i).on]); line.append(sup); }
    if (i < group.to) line.append(i === group.at ? "\n" : " ");
  }
  said.append(p);
  const start = Math.round(stage.words[group.from].start * stage.fps) * frame, next = stage.words[group.to + 1]?.start ?? 99;
  return { p, sups, start, end: Math.min(stage.words[group.to].end + .5, Math.round(next * stage.fps) * frame) };
});

// ---- One wide shot, cut as if there had been three cameras. ----
// face: where he sits in the footage. at: where that point goes in the frame. zoom.
const adish = [1152, 470], kyle = [566, 490];
const cameras = tall ? {
  open: { face: adish, at: [540, 690], zoom: 1.86 }, beside: { face: adish, at: [540, 690], zoom: 1.86 },
  listens: { face: kyle, at: [540, 700], zoom: 1.86 }, close: { face: adish, at: [540, 700], zoom: 2.02 },
} : {
  open: { face: adish, at: [1152, 450], zoom: 1.06 }, beside: { face: adish, at: [560, 430], zoom: 1.4 },
  listens: { face: kyle, at: [640, 470], zoom: 1.16 }, close: { face: adish, at: [560, 440], zoom: 1.56 },
};
// The cut to `beside` comes a caption early, so that he has made room before the note lands.
const beside = stage.cue("going by"), listens = stage.cue("like this was") - (tall ? LEAVE : 0), back = stage.cue("in DaVinci"), found = stage.cue("We found");
const camera = (t) => t >= found ? cameras.close : t >= back ? cameras.beside : t >= listens ? cameras.listens : t >= beside ? cameras.beside : cameras.open;

const film = stage.shader(picture, `
    uniform sampler2D plate, subject; uniform vec2 size, face, place; uniform float zoom, aside, frame;
    const vec2 FOOTAGE = vec2(1920, 1080);
    vec3 light(vec3 c) { return pow(c, vec3(2.2)); }
    float hash(vec2 p) { p = fract(p * vec2(.1031, .1030) + frame * .0137); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
    void main() {
      vec2 px = at * size, p = face + (px - place) / zoom, uv = p / FOOTAGE;
      // The room: out of focus, and its lamps turned down.
      // They are left out of that blur, or their dark clothes would hang round them as a shadow.
      vec3 room = vec3(0); float all = 0.;
      for (int i = 0; i < 64; i++) {
        float a = float(i) * 2.39996, r = 34. * sqrt((float(i) + .5) / 64.); vec2 there = uv + r * vec2(cos(a), sin(a)) / FOOTAGE;
        float w = 1.003 - smoothstep(.0, .35, textureLod(subject, there, 3.).a); room += w * light(textureLod(plate, there, 2.).rgb); all += w;
      }
      room /= all; room = mix(vec3(dot(room, vec3(.25, .65, .1))), room, .85) * vec3(1.26, .88, .6);
      float near = exp(-pow(length((p - face - vec2(0, 60)) / vec2(640, 560)), 2.));
      room *= .02 + .11 * near;
      // Him, as filmed, under one warm lamp.
      vec3 him = light(texture(plate, uv).rgb); vec2 one = 1.1 / FOOTAGE;
      vec3 soft = (light(texture(plate, uv + vec2(one.x, 0)).rgb) + light(texture(plate, uv - vec2(one.x, 0)).rgb) + light(texture(plate, uv + vec2(0, one.y)).rgb) + light(texture(plate, uv - vec2(0, one.y)).rgb)) / 4.;
      him = max(vec3(0), him + (him - soft) * .9);
      him = mix(vec3(dot(him, vec3(.25, .65, .1))), him, .88) * vec3(1.02, .97, .9);
      him *= mix(.34, 1.02, smoothstep(1.5, .35, length((p - face - vec2(0, 90)) / vec2(560, 620))));
      // On the rim the bright board shines through his hair: only what is darker than the board is hair.
      float whole = texture(subject, uv).a, inside = smoothstep(.6, 1., textureLod(subject, uv, 2.5).a);
      float board = dot(light(textureLod(plate, uv, 5.).rgb), vec3(.33)), strand = 1. - smoothstep(.25, .7, dot(him, vec3(.33)) / max(board, .02));
      float cut = smoothstep(.45, 1., .4 * whole + .6 * textureLod(subject, uv, 1.8).a) * mix(strand, 1., inside);
      him = mix(room, him, mix(.35, 1., smoothstep(.55, 1., textureLod(subject, uv, 2.6).a)));   // the room's light wraps round him, so he is not a cut-out
      // The side of the notes is left free: first the room goes dark, then his far arm.
      room *= mix(1., 1. - smoothstep(.2, .56, at.x), aside); him *= mix(1., 1. - smoothstep(.42, .53, at.x), aside);
      vec3 c = mix(room, him, cut);
      // The light ends before the footage does.
      vec2 rim = min(p, FOOTAGE - p); float below = face.y + (size.y - place.y) / zoom - FOOTAGE.y;
      c *= smoothstep(0., 90., min(rim.x, p.y)) * (below > 0. ? smoothstep(0., 260., rim.y) : 1.);
      c = c * 1.1 / (1. + .16 * c); c = pow(c, vec3(1. / 2.2));
      c = mix(vec3(.063, .059, .055), c, smoothstep(0., .12, dot(c, vec3(.4)))) ;
      float bright = dot(c, vec3(.3, .55, .15)); c += (hash(px) + hash(px + 71.) - 1.) * (.008 + .05 * bright * (1. - bright));
      colour = vec4(c, 1);
    }`);

// ---- The chart: trucks at their moments in a video, and the counter it needs. ----
const trucks = [38, 104, 196, 246, 352, 412, 505, 566, 690];
const svg = document.querySelector(".chart svg"), ROAD = 440, STEP = 37;
const starts = stage.cue("counter"), goes = stage.cue("keyframes"), ends = stage.cue("was already");
const level = (n) => ROAD - 66 - n * STEP + STEP;
svg.innerHTML = `<line x1="0" x2="780" y1="${ROAD + .5}" y2="${ROAD + .5}" stroke="#a49c90" stroke-opacity=".5" stroke-width="1.5"/>
    <text x="0" y="${ROAD + 40}">an example video, start to end</text>
    ${trucks.map((x) => `<g class="truck" transform="translate(${x - 23} ${ROAD - 24})"><path d="M0 17 L1 9 L19 0 L46 8 L45 17 Z"/><circle cx="10" cy="18" r="5"/><circle cx="36" cy="18" r="5"/></g>`).join("")}
    ${trucks.map((x, n) => `<line class="drop" x1="${x}" x2="${x}" y1="${level(n + 1) + 12}" y2="${ROAD - 34}" stroke="#efc03f" stroke-opacity=".38" stroke-width="1.5"/>`).join("")}
    <path class="steps" fill="none" stroke="#f1ebdf" stroke-width="4"/>
    ${trucks.map((x, n) => `<rect class="key" x="-9" y="-9" width="18" height="18" fill="#efc03f" stroke="#100f0e" stroke-width="3"/>`).join("")}
    <text class="count">0</text>`;
const all = (name) => [...svg.querySelectorAll(name)], count = svg.querySelector(".count"), steps = svg.querySelector(".steps");

stage.draw((t) => {
  const now = camera(t), { face, at, zoom } = now, room = !tall && (now === cameras.beside || now === cameras.close);
  film({ plate: stage.image("plate"), subject: stage.image("subject"), size: [stage.width, stage.height], face, place: at, zoom,
    aside: room ? 1 : 0, frame: Math.floor(t * stage.fps + .01) % 97 });

  for (const { p, sups, start, end } of shown) {
    p.style.visibility = t >= start - .001 && t < end - .001 ? "visible" : "hidden";
    for (const [sup, on] of sups) sup.style.visibility = t >= Math.max(start, on) - .001 && t < end - .001 ? "visible" : "hidden";
  }

  // The head runs along the video; each truck it meets needs a key, and the count goes up.
  const head = stage.keys(t, [[starts, 0], [goes, 20, "ease-out"], [ends, 780, "cubic-bezier(.3, 0, .5, 1)"]]);
  const passed = trucks.filter((x) => x <= head).length;
  const since = trucks.map((x) => head - x);
  steps.setAttribute("d", `M0 ${level(0)} ` + trucks.slice(0, passed).map((x, n) => `H${x} V${level(n + 1)}`).join(" ") + ` H${head}`);
  all(".truck").forEach((el, n) => el.setAttribute("fill", since[n] >= 0 ? "#f1ebdf" : "#6f6860"));
  all(".drop").forEach((el, n) => el.style.visibility = since[n] >= 0 ? "visible" : "hidden");
  all(".key").forEach((el, n) => { el.style.visibility = since[n] >= 0 ? "visible" : "hidden";
    el.setAttribute("transform", `translate(${trucks[n]} ${level(n + 1)}) rotate(45) scale(${1 + .7 * Math.max(0, 1 - since[n] / 60)})`); });
  count.textContent = passed;
  count.setAttribute("x", Math.min(head, 780)); count.setAttribute("y", level(passed) - 26);
  count.setAttribute("text-anchor", head > 700 ? "end" : "start");
});

// Who, when the dots start, how far it lifts the lines above, and the words with
// their times. A short reply lifts less: it has its side of the row to itself.
const lines = [
  { side: "right", dots: -.5, words: [["And", .1], ["we", .3], ["were", .633], ["just", .767], ["like,", .933]] },
  { side: "right", dots: 1.1, words: [["why", 1.1], ["can’t", 1.333], ["AI", 1.567], ["help", 1.867], ["us", 2.033], ["do", 2.167], ["this?", 2.3]] },
  { side: "left", dots: 2.2, lift: 84, words: [["Yeah,", 2.733]] },
];
// Lines of one person stand close together.
const HIGH = 116, ROW = 125, FLOOR = 64, DOTS = 158, ROUND = 57, TIGHT = 20;

// A push at time 0 that settles at 1, a little past it on the way.
const push = (t, speed = 25, damp = .68) => {
  if (t <= 0) return 0;
  const w = speed * Math.sqrt(1 - damp * damp);
  return 1 - Math.exp(-damp * speed * t) * (Math.cos(w * t) + (damp * speed / w) * Math.sin(w * t));
};
// One value that is pushed to a new target at each moment: [[time, target], ...].
const follow = (t, targets) => targets.reduce((sum, [at, to], i) => sum + (to - (i ? targets[i - 1][1] : 0)) * push(t - at), 0);

const split = (p, u) => { const mid = (a, b) => a.map((v, i) => v + (b[i] - v) * u), [a, b, c] = [0, 1, 2].map((i) => mid(p[i], p[i + 1])), d = mid(a, b), e = mid(b, c), f = mid(d, e); return [[p[0], a, d, f], [f, e, c, p[3]]]; };

// The outline, for one whose tail is on the right; `left` mirrors it. `upper` and `lower`
// are the corners on the tail's side, `tail` is how far it is out, `off` moves it all.
function shape(wide, { upper, lower, tail, left, off = 0 }) {
  const at = (x, y) => `${(left ? wide - x : x) + off} ${y + off}`;
  // Longer along the bubble than down it: the straight part starts to bend early.
  const [a, b, c] = [ROUND, upper, lower].map((r) => [Math.min(r * 1.32, wide / 2), Math.min(r * 1.02, HIGH / 2)]), k = .38;
  // The last corner has two forms of as many points: round, and drawn out into a tail.
  const round = [[wide, HIGH - c[1]], [wide, HIGH - c[1] * k], [wide - c[0] * k, HIGH], [wide - c[0], HIGH]], [one, more] = split(round, 1 / 3), [two, three] = split(more, 1 / 2);
  const drawn = [[0, 50], [0, 26], [7, 9], [25, 1], [11, -2], [-8, 2], [-21, 13], [-33, 4], [-49, 0], [-74, 0]].map(([x, y]) => [wide + x, HIGH - y]);
  const corner = [...one, ...two.slice(1), ...three.slice(1)].map(([x, y], i) => at(x + (drawn[i][0] - x) * tail, y + (drawn[i][1] - y) * tail));
  const [x, y] = [wide, HIGH];
  const d = `M${at(a[0], 0)} L${at(x - b[0], 0)} C${at(x - b[0] * k, 0)} ${at(x, b[1] * k)} ${at(x, b[1])} L${corner[0]} C${corner.slice(1).join(" ")}`;
  return d + ` L${at(a[0], y)} C${at(a[0] * k, y)} ${at(0, y - a[1] * k)} ${at(0, y - a[1])} L${at(0, a[1])} C${at(0, a[1] * k)} ${at(a[0] * k, 0)} ${at(a[0], 0)} Z`;
}

for (const [n, line] of lines.entries()) {
  line.el = document.createElement("div");
  line.el.className = `bubble ${line.side}`;
  line.el.innerHTML = `<svg><path fill="#000" filter="url(#cast)"/></svg>
      <div class="skin"><div class="inside"><svg><defs><linearGradient id="rim${n}" gradientUnits="userSpaceOnUse" x2="0" y2="${HIGH}"><stop stop-color="var(--rim)" stop-opacity=".62"/><stop offset=".4" stop-color="var(--rim)" stop-opacity=".07"/><stop offset=".7" stop-color="var(--foot)" stop-opacity=".05"/><stop offset="1" stop-color="var(--foot)" stop-opacity=".34"/></linearGradient></defs><path fill="none" stroke="url(#rim${n})" stroke-width="4"/></svg>
      <p>${line.words.map(([w]) => `<span>${w}</span>`).join(" ")}</p><div class="dots"><i></i><i></i><i></i></div></div></div>`;
  line.paths = line.el.querySelectorAll("path"); line.skin = line.el.querySelector(".skin");
  document.body.append(line.el);
}
document.fonts.load("560 66px Inter").then(() => {
  for (const line of lines) {
    line.spans = [...line.el.querySelectorAll("span")];
    // A comma or a question mark is light: it may stand a little nearer to the edge.
    line.widths = line.spans.map((el, i) => [line.words[i][1], el.offsetLeft + el.offsetWidth + 91 - (/[,.?]$/.test(line.words[i][0]) ? 5 : 0)]);
  }
});

// The room: a little less colour, darker towards the floor and the corners, where the
// bubbles are. Fine grain, so that the long shade has no steps in it.
const shoot = stage.shader(room, `
    uniform sampler2D plate; uniform float zoom, frame;
    float hash(vec2 p) { p = fract(p * vec2(.1031, .1030) + frame * .0137); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
    void main() {
      vec2 px = at * vec2(1920, 1080), foot = vec2(780, 1080), p = (px - foot) / zoom + foot;
      vec3 c = pow(texture(plate, p / vec2(1920, 1080)).rgb, vec3(2.2)); c = mix(vec3(dot(c, vec3(.25, .65, .1))), c, .86);
      float floor_ = smoothstep(.36, 1.02, at.y), corner = smoothstep(.45, 1.25, length((px - vec2(830, 430)) / vec2(1180, 780)));
      c *= mix(vec3(1), vec3(.2, .165, .15), floor_ * floor_ * (3. - 2. * floor_) * .92) * mix(vec3(1), vec3(.42, .37, .35), corner);
      c = pow(c, vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .14);
      float bright = dot(c, vec3(.3, .55, .15)), grain = hash(px) + hash(px + 71.) - 1.;
      colour = vec4(c + grain * (.012 + .03 * bright * (1. - bright)), 1);
    }`);

stage.draw(async (t) => {
  await document.fonts.ready;
  shoot({ plate: stage.image("plate"), zoom: 1.1 + .012 * t, frame: Math.floor(t * stage.fps + .01) % 97 });
  for (const [n, { el, side, dots, words, spans, widths, paths, skin }] of lines.entries()) {
    const first = words[0][1], next = lines[n + 1];
    // The room for a word opens just ahead of it.
    const targets = widths.map(([at, width]) => [at - .034, width]);
    const wide = dots < first ? DOTS + follow(t, targets.map(([at, width]) => [at, width - DOTS])) : follow(t, [[dots, widths[0][1]], ...targets.slice(1)]);
    el.style.width = `${wide}px`;
    // Every later line lifts this one by a row.
    const lift = lines.slice(n + 1).reduce((sum, later) => sum + (later.lift ?? ROW) * push(t - later.dots, 21, .78), 0);
    el.style.visibility = t > dots ? "visible" : "hidden";
    el.style.transform = `translateY(${-FLOOR - lift}px) scale(${.45 + .55 * push(t - dots)})`;
    // Followed by another of the same person: the tail goes to that one.
    const passed = next?.side === side ? Math.min(1, push(t - next.dots, 21, .9)) : 0;
    const outline = { left: side === "left", upper: lines[n - 1]?.side === side ? TIGHT : ROUND, lower: ROUND + (TIGHT - ROUND) * passed, tail: 1 - passed };
    for (const path of paths) path.setAttribute("d", shape(wide, outline));
    skin.style.clipPath = `path("${shape(wide, { ...outline, off: 30 })}")`;
    spans.forEach((span, i) => {
      const at = words[i][1];
      span.style.visibility = t >= at - .001 ? "visible" : "hidden";
      span.style.transform = `translateY(${26 * (1 - push(t - at + .034, 30, .8))}px)`;
    });
    // One soft swell runs through the dots, and they draw in just before the first word.
    const typing = el.querySelector(".dots");
    typing.style.visibility = t > dots && t < first - .001 ? "visible" : "hidden";
    [...typing.children].forEach((dot, i) => {
      const turn = ((t - dots) / .72 - i * .16) % 1, wave = turn < 0 || turn > .6 ? 0 : Math.sin(Math.PI * turn / .6) ** 2;
      dot.style.transform = `translateY(${-10 * wave}px) scale(${(.92 + .12 * wave) * Math.min(1, Math.max(0, (first - t) / .09))})`;
      dot.style.opacity = .38 + .5 * wave;
    });
  }
});

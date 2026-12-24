// [start, frames the move takes, { tile: [x, y, width, height, edge it comes in from] }]
// A tile that is not named is gone. Starts were read off the loudness of the voice:
// the word times are up to .15 s late here.
const all = [0, 0, 1920, 1080];
const beats = [
  [0, 0, { film: all }],
  [.2, 3, { film: [380, 0, 1540, 1080], and: [0, 0, 380, 1080, "left"] }],
  [.333, 3, { film: [380, 0, 1540, 1080], and: [0, 470, 380, 610], we: [0, 0, 380, 470, "top"] }],
  [.5, 4, { film: [380, 0, 1540, 720], and: [0, 470, 380, 610], we: [0, 0, 380, 470],
            thought: [380, 720, 1540, 360, "bottom"] }],

  [1.3, 0, { why: all }],
  [1.433, 3, { why: [0, 0, 1920, 480], dont: [0, 480, 1920, 600, "bottom"] }],
  [1.533, 3, { blue: all, why: [0, 0, 760, 480], dont: [760, 0, 1160, 480], us: [0, 480, 1920, 600, "bottom"] }],
  [1.667, 3, { blue: all, why: [0, 0, 760, 480], dont: [760, 0, 1160, 480], us: [0, 480, 600, 600],
               make: [600, 480, 1320, 600, "right"] }],

  [1.933, 0, { blue: all, cur: [40, 0, 1700, 1080], caret: [1770, 26, 90, 1028] }],
  [2.133, 4, { blue: all, cur: [40, 260, 880, 560], sor: [880, 260, 880, 560, "right"], caret: [1790, 286, 50, 508] }],
  [2.567, 0, { blue: all, cur: [40, 260, 880, 560], sor: [880, 260, 880, 560] }],
  [2.767, 0, { blue: all, for: [90, 440, 330, 200], caret: [422, 466, 15, 148] }],

  [3, 0, { film: all, video: all, wall: all, blue: all, caret: [0, 0, 40, 1080] }],
  [3.033, 6, { film: all, video: all, wall: all, blue: [1920, 0, 0, 1080], caret: [1920, 0, 40, 1080] }],
  [3.433, 3, { video: [0, 0, 780, 560], wall: [0, 0, 780, 560], film: [780, 0, 1140, 560],
               edit: [0, 560, 1920, 520, "bottom"] }],
  // The cursor makes the cut between the two men.
  [3.6, 3, { video: [0, 0, 780, 560], wall: [0, 0, 780, 560], kyle: [780, 0, 560, 560], adish: [1360, 0, 560, 560],
             caret: [1340, 0, 20, 560, "top"],
             edit: [0, 560, 980, 520], ing: [940, 560, 980, 520, "right"] }],
];

const edge = {
  left: ([x, y, w, h]) => [x, y, 0, h], right: ([x, y, w, h]) => [x + w, y, 0, h],
  top: ([x, y, w, h]) => [x, y, w, 0], bottom: ([x, y, w, h]) => [x, y + h, w, 0],
};
const margin = 26, capHeight = .705, widths = [30, 50, 70, 90, 110, 130, 150];
// The empty sides of the letters that begin or end a word, in thousandths of the size:
// left and right at width 30, left and right at width 150. Read from the font.
const air = { A: [15, 15, 14, 14], C: [23, 21, 34, 31], D: [28, 22, 53, 34], E: [27, 23, 53, 48], F: [27, 16, 53, 26], I: [27, 27, 53, 53], M: [27, 27, 53, 53],
              O: [21, 21, 34, 34], R: [27, 16, 53, 16], S: [17, 17, 30, 31], T: [13, 13, 22, 22], V: [15, 15, 14, 14], W: [16, 16, 20, 20], Y: [16, 16, 14, 14], "?": [15, 16, 18, 36] };
const TIGHT = .012; // the letter-spacing, which the last letter has after it too
const axes = (width) => `"wght" 1000, "wdth" ${width}`;

// How wide each word's ink is, for a letter height of 1, along the font's width axis,
// and how far the ink lies off the middle of its box.
const natural = new Map();
for (const span of document.querySelectorAll(".tile span")) {
  span.style.fontSize = "100px";
  natural.set(span, widths.map((width) => {
    span.style.fontVariationSettings = axes(width);
    const side = (letter, n) => (air[letter][n] + (air[letter][n + 2] - air[letter][n]) * (width - 30) / 120) / 1000;
    const left = side(span.textContent[0], 0), right = side(span.textContent.at(-1), 1) - TIGHT;
    return [(span.offsetWidth / 100 - left - right) / capHeight, (right - left) / 2];
  }));
}

// Fill a box: letter height sets the size, the width axis does the rest, and
// what the axis cannot reach is stretched.
function fill(span, long, high, turn) {
  const size = high / capHeight, wanted = long / high, table = natural.get(span);
  let i = table.findIndex(([value]) => value >= wanted);
  i = i < 0 ? table.length - 1 : Math.max(1, i);
  const part = Math.min(1, Math.max(0, (wanted - table[i - 1][0]) / (table[i][0] - table[i - 1][0])));
  const between = (a, b) => a + part * (b - a), [reached, off] = [0, 1].map((n) => between(table[i - 1][n], table[i][n]));
  span.style.fontSize = `${size}px`;
  span.style.fontVariationSettings = axes(between(widths[i - 1], widths[i]));
  // Capitals sit a hair below the middle of their line.
  span.style.transform = `${turn ? "rotate(-90deg)" : ""} scaleX(${wanted / reached}) translate(${off}em, -.0032em)`;
}

// Tooth and a slow cloudiness, as on a printed sheet: felt, not seen.
stage.shader(paper, `
    float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    void main() {
      vec2 px = at * vec2(1920, 1080); float tooth = hash(px) + noise(px * .5 + 40.) - 1., cloud = noise(px * .012) + noise(px * .031 + 9.) - 1.;
      float g = .07 * tooth + .016 * cloud; colour = vec4(vec3(step(0., g)), 1) * abs(g);
    }`)();

stage.draw((t) => {
  const now = beats.findLastIndex(([start]) => t >= start - .001);
  const [start, frames, layout] = beats[now];
  // The first frame has already moved, so the hit lands on the voice.
  const p = frames ? Math.min(1, ((t - start) * stage.fps + 1) / frames) : 1;
  // Then the weight goes on, past its place, and comes back in two swings.
  const rest = frames ? Math.max(0, (t - start) * stage.fps + 1 - frames) : 99;
  const eased = 1 - (1 - p) ** 3 + .05 * Math.sin(rest * 1.9) * Math.exp(-.75 * rest);
  for (const tile of document.querySelectorAll(".tile")) {
    const to = layout[tile.id];
    tile.style.display = to ? "" : "none";
    if (!to) continue;
    const from = beats[now - 1]?.[2][tile.id] ?? (to[4] ? edge[to[4]](to) : to);
    const [x, y, w, h] = from.slice(0, 4).map((value, i) => value + (to[i] - value) * eased);
    Object.assign(tile.style, { left: x + "px", top: y + "px", width: Math.max(0, w) + "px", height: Math.max(0, h) + "px" });
    tile.style.setProperty("--press", to[4] || from !== to ? (p < 1 ? 1 : Math.exp(-.45 * rest)) : 0);

    const span = tile.querySelector("span"), turn = "turn" in tile.dataset;
    const long = Math.max(1, (turn ? h : w) - 2 * margin), high = Math.max(1, (turn ? w : h) - 2 * margin);
    if (span) fill(span, long, high, turn);
    if (tile.dataset.view) {
      const [viewX, viewY, viewW, viewH] = tile.dataset.view.split(",").map(Number);
      const scale = Math.max(w / viewW, h / viewH);
      const left = w / 2 - (viewX + viewW / 2) * scale, top = h / 2 - (viewY + viewH / 2) * scale;
      tile.firstChild.style.transform = `translate(${left}px, ${top}px) scale(${scale})`;
    }
  }
});

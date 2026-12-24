// Everything the next pair of languages needs is here.
// `row` is what is said, `*` round the word the two share. A column is read downwards:
// `over` stands above the row and `under` hangs below it. Each piece names the spoken word
// it belongs to, and lights with it. Where the languages share no word, the column ends on
// the row, and a 1 marks the piece that means the same as the word below it.
// `open` is where the picture is seen: from bar or edge to bar or edge, left, right, top,
// bottom. `view` is one picture behind all of them: which face, where on the screen, how large.
const FONTS = { across: "Baskerville", down: "Songti SC", latin: 1.13, han: .96 };
const CARDS = [
  { row: "Hey everyone, my name is *Adish*", columns: [{ over: [["大家好 ", "everyone"], ["我叫", "name"]] }],
    open: [["left", "col", "top", "row"]], view: ["adish", 980, 430, 2.5] },
  { row: "My name’s *Kyle*", passing: true, columns: [{ over: [["我叫", "name’s"]] }],
    open: [["left", "col", "top", "row"]], view: ["kyle", 640, 420, 3.4] },
  { row: "and we are the founders of *Frame AI*", columns: [{ over: [["我们是", "we"]], under: [["的创始人", "founders"]] }],
    open: [["left", "col", "row", "bottom"]], view: ["both", 780, 780, 2.3] },
  { row: "We both used to work at *Tesla*", columns: [{ over: [["我们俩", "both"], ["以前", "used"], ["都在", "at"]], under: [["工作", "work"]] }],
    open: [["left", "col", "top", "row"]], view: ["both", 700, 420, 2.4] },
  { row: "and we always thought the *Cybertruck* was a pretty cool car", slide: "was",
    columns: [{ over: [["我们", "we"], ["一直", "always"], ["觉得", "thought"]], under: [["挺酷的", "cool"]] }],
    open: [["left", "right", "top", "row"]], view: ["kyle", 390, 350, 3.2] },
  { row: "We wanted to make a *video*", columns: [{ over: [["我们", "we"], ["想", "wanted"], ["拍个", "make"], ["视频", "video", 1]] }],
    open: [["left", "col", "top", "row"]], view: ["adish", 800, 470, 3] },
  { row: "where we recorded the *number* of", columns: [{ over: [["数一数有", "recorded"], ["多少辆", "number", 1]] }],
    open: [["left", "right", "top", "row"]], view: ["adish", 960, 460, 2.9] },
  { row: "*Cybertruck*s going by in *Palo Alto*",
    columns: [{ over: [["开过的", "going"]] }, { over: [["从", "in"]], under: [["街上", "Alto"]] }],
    open: [["left", "col2", "row", "bottom"]], view: ["both", 780, 800, 2.2] },
  { row: "But making a simple *video* like this", columns: [{ over: [["可是", "But"], ["这么", "this"], ["简单的", "simple"], ["视频", "video", 1]] }],
    open: [["left", "col", "top", "row"]], view: ["adish", 790, 460, 3.1] },
  { row: "was already kind of hard in *DaVinci*", columns: [{ over: [["用", "in"]], under: [["做", "was"], ["也", "already"], ["挺难的", "hard"]] }],
    open: [["left", "col", "row", "bottom"]], view: ["adish", 860, 660, 3] },
  { row: "Why can’t *AI* help us do this?", from: 20.4, columns: [{ over: [["为什么", "Why"]], under: [["不能", "can’t"], ["帮", "help"], ["我们", "us"], ["做？", "do"]] }],
    open: [["left", "right", "row", "bottom"]], view: ["adish", 1150, 760, 3] },
  { row: "And we *thought*,", from: 23.1, columns: [{ over: [["我们", "we"], ["就", "And"], ["想", "thought", 1]] }],
    open: [["left", "col", "top", "row"]], view: ["kyle", 560, 420, 3.1] },
  { row: "why don’t we make *Cursor* for video editing", slide: "for",
    columns: [{ over: [["不如", "why"], ["做个", "make"], ["剪", "editing"], ["视频的", "video"]] }],
    open: [["left", "right", "top", "row"]], view: ["kyle", 390, 440, 3.3] },
];
// Where the faces are in the footage.
const WHO = { adish: [440, 186], kyle: [224, 180], both: [332, 183] };
// Seconds at the end in which all of it is seen once more.
const CODA = 2.4;

const WIDE = 1792, TALL = 1036, LARGEST = 210, GAP = .14;
document.documentElement.style.setProperty("--across", FONTS.across);
document.documentElement.style.setProperty("--down", FONTS.down);
const main = document.querySelector("main"), film = document.querySelector("#film").getContext("2d");
const grain = document.querySelector("#grain").getContext("2d"), noise = grain.createImageData(960, 540);
const frame = (t) => Math.round(t * stage.fps) / stage.fps;
const bare = (word) => word.toLowerCase().replace(/[^a-z0-9]/g, "");
const add = (to, tag, text, name = "") => to.appendChild(Object.assign(document.createElement(tag), { textContent: text, className: name }));

// Each row looks for its words in what is said, in order; words it leaves out are passed over.
let heard = 0;
function build(card) {
  const el = card.el = add(main, "section", "", "card"), row = card.p = add(el, "p", "");
  card.lit = []; card.shared = []; card.when = {};
  for (const [n, part] of card.row.split("*").entries()) {
    const shared = n % 2 ? add(row, "b", "", "shared") : null;
    for (const text of part.split(/(?<= )/).filter(Boolean)) {
      const span = add(shared ?? row, "span", text), word = bare(text);
      if (word && !(card.shared.length && word === "s")) {
        const at = stage.words.findIndex((w, i) => i >= heard && (bare(w.text) === word || shared && bare(w.text) === word + "s"));
        if (at < 0) throw Error(`"${text}" is not said`);
        card.now = frame(stage.words[at].start); card.when[word] ??= card.now; card.from ??= card.now; heard = at + 1;
      }
      card.lit.push([span, card.now]);
    }
    if (shared) card.shared.push(shared), card.lit.push([shared, card.now]);
  }
  for (const column of card.columns) {
    for (const side of ["over", "under"]) {
      column[side] ??= [];
      const div = column[`${side}El`] = add(el, "div", "");
      for (const [text, word, pair] of column[side]) {
        card.lit.push([add(div, "span", text.trim(), pair ? "shared" : ""), card.when[bare(word)]]);
        if (text.endsWith(" ")) add(div, "i", "");
      }
    }
    column.cells = (side) => column[side].reduce((sum, [text]) => sum + (text.endsWith(" ") ? text.length - .6 : text.length), 0);
  }
}
CARDS.forEach(build);

let ready = false;
async function measure() {
  await document.fonts.ready;
  for (const card of CARDS) {
    const over = Math.max(...card.columns.map((c) => c.cells("over"))), under = Math.max(...card.columns.map((c) => c.cells("under")));
    // As large as the frame lets it be: some are held by their width, some by their height.
    const size = (cell) => {
      const s = card.el.style; card.cell = cell;
      s.setProperty("--cell", `${cell}px`); s.setProperty("--han", `${cell * FONTS.han}px`); s.setProperty("--latin", `${cell * FONTS.latin}px`);
      card.width = card.p.offsetWidth;
      // A long row stops twice, and the shared word has to be in the frame both times.
      const b = card.shared[0], end = b.offsetLeft + b.offsetWidth;
      return card.slide ? Math.max(end, card.width - b.offsetLeft) : card.width;
    };
    const tall = Math.min(LARGEST, TALL / (over + 1 + under));
    const wide = size(tall); if (wide > WIDE) size(tall * WIDE / wide);
    const { cell } = card;
    card.columns.forEach((column, n) => {
      const b = card.shared[n]; column.x = b.offsetLeft + b.offsetWidth / 2;
      for (const [side, y] of [["over", -column.cells("over") * cell], ["under", cell]]) {
        const s = column[`${side}El`].style; s.left = `${column.x - cell / 2}px`; s.top = `${y}px`;
      }
    });
    // A row with nothing below it lies at the foot of the frame; others keep to the middle.
    card.y = under ? (1080 - (over + 1 + under) * cell) / 2 + over * cell : 1080 - 24 - cell;
    card.left = card.slide ? [64, 1920 - 64 - card.width] : [(1920 - card.width) / 2];
  }
  ready = true;
}

const fast = (p) => 1 - (1 - Math.min(1, Math.max(0, p))) ** 4;
const mix = (a, b, p) => a + (b - a) * p;
const leftAt = (card, t) => card.slide ? mix(...card.left, fast((t - card.when[bare(card.slide)] + .1) / .5)) : card.left[0];
const LAST = frame(stage.duration - CODA);

stage.draw(async (t) => {
  if (!ready) await measure();
  const n = Math.max(0, CARDS.findLastIndex((c) => t >= c.from - 1e-3)), card = CARDS[n], before = CARDS[n - 1];
  for (let i = 0; i < noise.data.length; i += 4) { noise.data.fill(Math.random() * 255, i, i + 3); noise.data[i + 3] = 255; }
  grain.putImageData(noise, 0, 0);
  film.fillStyle = "#0a0a0a"; film.fillRect(0, 0, 1920, 1080);
  if (t >= LAST - 1e-3) return coda(t - LAST);
  CARDS.forEach((c) => { c.el.style.display = c === card ? "" : "none"; });
  // The place where they cross runs on from card to card.
  const p = before ? fast((t - card.from + 1 / stage.fps) / .4) : 1;
  let left = leftAt(card, t), y = card.y;
  if (before) { left = mix(leftAt(before, card.from) + before.columns[0].x - card.columns[0].x, left, p); y = mix(before.y, y, p); }
  card.el.style.transform = `translate(${left}px, ${y}px)`;
  for (const [el, at] of card.lit) el.classList.toggle("said", t >= at - 1e-3);

  const bar = card.cell / 2 + card.cell * GAP, xs = card.columns.map((c) => left + c.x), gap = card.cell * GAP;
  const low = { left: 0, top: 0, row: y + card.cell + gap, col: xs[0] + bar, col2: xs[1] + bar };
  const high = { right: 1920, bottom: 1080, row: y - gap, col: xs[0] - bar, col2: xs[1] - bar };
  const [who, px, py, zoom] = card.view, [fx, fy] = WHO[who];
  for (const [l, r, a, b] of card.open) {
    const x0 = low[l], y0 = low[a], x1 = high[r], y1 = high[b];
    if (x1 - x0 < 8 || y1 - y0 < 8) continue;
    const s = Math.max(zoom, (x1 - x0) / 720, (y1 - y0) / 404);
    const x = Math.min(x0, Math.max(x1 - 720 * s, px - fx * s)), top = Math.min(y0, Math.max(y1 - 404 * s, py - fy * s));
    film.save(); film.beginPath(); film.rect(x0, y0, x1 - x0, y1 - y0); film.clip();
    film.filter = "contrast(1.1) saturate(.8) brightness(.94)";
    film.drawImage(stage.image("plate"), x, top, 720 * s, 404 * s);
    film.restore();
  }
  // The columns are bars in front of the picture.
  card.columns.forEach((column, n) => {
    const [from, to] = [y - column.cells("over") * card.cell - gap, y + (1 + column.cells("under")) * card.cell + gap];
    film.fillRect(xs[n] - bar, from < 120 ? 0 : from, 2 * bar, (to > 960 ? 1080 : to) - (from < 120 ? 0 : from));
  });
});

// All of them at once: every sentence crosses somewhere else.
function coda(t) {
  const kept = CARDS.filter((c) => !c.passing);
  CARDS.forEach((c) => { c.el.style.display = "none"; });
  kept.forEach((c, i) => {
    if (t < i / stage.fps * 2 - 1e-3) return;
          const over = Math.max(...c.columns.map((k) => k.cells("over"))), under = Math.max(...c.columns.map((k) => k.cells("under")));
    const s = Math.min(29 / c.cell, 560 / c.width, 222 / (over + 1 + under) / c.cell);
    const [x, y] = [340 + (i % 3) * 620, 150 + Math.floor(i / 3) * 260];
    c.el.style.display = "";
    c.el.style.transform = `translate(${x}px, ${y}px) scale(${s}) translate(${-c.width / 2}px, ${(over - under - 1) / 2 * c.cell}px)`;
    for (const [el] of c.lit) el.classList.add("said");
  });
}

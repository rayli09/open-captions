const X = 960, Y = 540, BEAT = 2 / 3;
const PAPER = "#ffffff", INK = "#0b0b0c", TOMATO = "#ff4a1f", SUN = "#ffc21a", PINK = "#ffb3cf", COBALT = "#2446e8";
const SMALL = 40, LARGE = 104, DISC = 640;
const FONT = '"Avenir Next"';

// ---- The score: when things happen, in beats of 20 frames ----
// The first line: each word, and when its first letter is typed.
const LINE = [["You", 2], ["are", 2.5], ["reading", 2.9], ["this", 3.8], ["one", 4.5], ["word", 4.95], ["at", 5.7], ["a", 6.05]];
// What could come next, and each one's share of the dot at SHARES. Every row adds up to one.
const GUESSES = ["moment", "glance", "breath", "time", "go", "beat", "step"];
const SPLIT = 8.5, PICK = 13;
const SHARES = [
  [9.5, [.13, .17, .12, .19, .15, .11, .13]],
  [10.5, [.10, .25, .08, .27, .18, .06, .06]],
  [11.5, [.06, .12, .05, .55, .16, .03, .03]],
  [12.5, [.02, .04, .02, .84, .06, .01, .01]],
];
const ERASE = 15, GROW = 16.5, CROWD = 20, FALL = 27;
// The same crowd coloured along its arms: how many arms, from when.
const ARMS = [[22, 5, [TOMATO, INK]], [23, 8, [TOMATO, INK, SUN]], [24, 13, [TOMATO, PINK, INK, SUN]], [25, 21, [COBALT, PINK, TOMATO, INK, SUN]], [26, 34, [INK, COBALT, PINK, TOMATO, SUN]]];
// One dot, many jobs: from when, the text, the letter that holds the dot, weight, ground, ink, the job.
const JOBS = [
  [30, "hi", 1, 800, PAPER, INK, "Tittle"],
  [31, "so?", 2, 600, TOMATO, INK, "Question mark"],
  [32, "um…", 2, 700, PAPER, INK, "Ellipsis"],
  [33, "A.I.", 1, 500, INK, PAPER, "Abbreviation"],
  [34, "3.14159265", 1, 800, SUN, INK, "Decimal point"],
  [35, "9:41", 1, 600, PAPER, INK, "Colon"],
  [36, "Zoë", 2, 700, PINK, INK, "Diaeresis"],
  [37, "no!", 2, 800, COBALT, PAPER, "Exclamation mark"],
  [38, "i", 0, 400, PAPER, INK, "Tittle"], [38.25, "!", 0, 100, TOMATO, INK, "Exclamation mark"],
  [38.5, "?", 0, 800, PINK, INK, "Question mark"], [38.75, "÷", 0, 400, SUN, INK, "Divided by"],
  [39, "j", 0, 600, PAPER, INK, "Tittle"], [39.25, ";", 0, 700, INK, PAPER, "Semicolon"],
  [39.5, "?", 0, 400, TOMATO, INK, "Question mark"], [39.75, "!", 0, 700, COBALT, PAPER, "Exclamation mark"],
  [40, "ok.", 2, 600, PAPER, INK, "Full stop"],
];
const REST = 42;
const LAST = [["The", 43], ["next", 43.4], ["one", 44], ["is", 44.5], ["yours", 44.8]], CLEAR = 48;

// Where Avenir Next has its dots, by weight: middle and width, in thousandths of the
// font size, from `oc letters`. The font's own are cut away and ours go in their place.
const DOTS = {
  100: { i: [[113, -658, 48]], "?": [[241, -20, 48]], "!": [[138, -20, 48]] },
  400: { i: [[125, -648, 96]], "?": [[246, -48, 108]], "÷": [[333, -141, 108], [333, -465, 108]] },
  500: { "?": [[259, -60, 132]], ".": [[130, -60, 132]] },
  600: { "?": [[270, -71, 157]], ".": [[130, -71, 157]], ":": [[150, -71, 157], [150, -409, 157]], j: [[134, -643, 149]] },
  700: { ".": [[150, -88, 199]], "…": [[166, -88, 199], [499, -88, 199], [832, -88, 199]], ë: [[204, -658, 165], [422, -658, 165]], ";": [[166, -410, 192]], "!": [[178, -84, 192]] },
  800: { ".": [[180, -114, 262]], i: [[170, -678, 237]], "?": [[304, -105, 245]], "!": [[224, -105, 245]] },
};

// ---- How things move ----
// A change is made whole in one frame, nine tenths of the way, and the last tenth
// takes its time. This is the only way in.
const land = (since, slow = .13) => since < -1e-4 ? 0 : 1 - .1 * Math.exp(-since / slow);
const clamp = (x) => Math.min(1, Math.max(0, x));
const mix = (a, b, x) => a + (b - a) * x;
const beat = (n) => Math.round(n * BEAT * stage.fps) / stage.fps;
const chance = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

const g = document.getElementById("page").getContext("2d");
let ink = INK, dots = 0;
function dot(x, y, size, colour = ink) {
  if (size < .5) return;
  dots++;
  g.fillStyle = colour;
  g.beginPath(); g.arc(x, y, size / 2, 0, 7); g.fill();
}
function type(size, weight = 600, tight = -.012) {
  g.font = `${weight} ${size}px ${FONT}`; g.letterSpacing = `${size * tight}px`; g.textAlign = "left"; g.textBaseline = "alphabetic";
}
const wide = (text) => g.measureText(text).width;
const write = (text, x, y, colour = ink) => { if (text.trim()) stage.says(text.trim(), () => { g.fillStyle = colour; g.fillText(text, x, y); }); };

// A typed line: each letter and when it comes, two frames apart; the space after a
// word comes at once, so the dot is always a step ahead.
const typing = (words) => {
  let free = 0;
  return words.flatMap(([word, at], i) => [...word, i < words.length - 1 ? " " : ""].filter(Boolean).map((letter, k) => {
    free = k ? free + (k % 3 ? 2 : 3) / stage.fps : Math.max(beat(at), free + 2 / stage.fps);
    return { letter, at: free };
  }));
};
const typed = (letters, t) => letters.filter(({ at }) => at <= t + 1e-4).map(({ letter }) => letter).join("");
// Taken away from its start, three letters a frame.
const erased = (text, since) => since < -1e-4 ? text : text.slice(Math.round((since * stage.fps + 1) * 3));

const first = typing(LINE), closing = typing(LAST);
const SIZE = 48, GAP = 15, BASE = Y + SIZE * .255;

// The line stands left of the dot, and grows away from it.
function before(text, shift = 0) {
  type(SIZE);
  write(text, X - SMALL / 2 - GAP - wide(text) + shift, BASE);
}

// ---- The scenes ----
const job = {
  caret(t) { job.name = t < beat(2) ? "Dot" : "Caret"; before(typed(first, t)); dot(X, Y, SMALL); },

  // One dot's worth of ink, shared out: the areas always add up to the first dot.
  guess(t) {
    job.name = "Best guess";
    before(typed(first, t));
    let share = GUESSES.map((_, i) => i === 3 ? 1 : 0);
    const list = [[SPLIT, SHARES[0][1]], ...SHARES.slice(1)];
    for (const [at, next] of list) { const p = land(t - beat(at)); share = share.map((s, i) => mix(s, next[i], p)); }
    const home = clamp((t - beat(PICK) + .2) / .2) ** 3;
    type(SIZE);
    GUESSES.forEach((word, i) => {
      const row = (i - 3) * 82, y = Y + row * land(t - beat(SPLIT)) * (1 - home);
      dot(X, y, SMALL * Math.sqrt(mix(share[i], i === 3 ? 1 : 0, home)));
      const from = beat(SPLIT) + (.1 + .1 * [5, 3, 1, 0, 2, 4, 6][i]);
      const text = word.slice(0, Math.max(0, Math.floor((t - from) * stage.fps / 2 + 1.01))), left = i === 3 ? word.length : Math.ceil(word.length * (1 - home) - .01);
      const grey = Math.round(mix(130, 11, clamp(share[i] * 2.2)));
      write(text.slice(0, left), X + SMALL / 2 + GAP, BASE + row, `rgb(${grey} ${grey} ${grey})`);
    });
  },

  stop(t) {
    job.name = "Full stop";
    type(SIZE);
    const since = t - beat(PICK), text = erased(typed(first, t) + " time", t - beat(ERASE));
    before(text, GAP * .35 - wide(" time") * (1 - land(since)));
    dot(X, Y, SMALL);
  },

  disc(t) {
    job.name = "Dot";
    dot(X, Y, mix(SMALL, DISC, land(t - beat(GROW))));
    const text = typed(CERTAIN, t);
    type(46); write(text, X - wide(text) / 2, Y + 46 * .255, PAPER);
  },

  // As sunflowers do it: each dot turns by the golden angle and steps outwards.
  crowd(t) {
    const since = t - beat(CROWD), arms = ARMS.findLastIndex(([at]) => t >= beat(at) - 1e-4), fall = t - beat(FALL);
    job.name = fall > .54 ? "Dot" : "Vocabulary";
    // At first they stand so close that they are still the disc.
    const apart = 1 - Math.exp(-since / .09), spread = mix(DISC / 2 / 432, 1, apart);
    for (let n = 0; n < MANY; n++) {
      const r = Math.sqrt((n + .5) / MANY) * 432, a = n * 2.399963, p = clamp((fall - .18 * chance(n)) / .36) ** 3;
      if (p >= 1) continue;
      let size = mix(21, 7, 1 - Math.exp(-since / .07));
      let colour = INK;
      if (arms >= 0) {
        // A ring runs out from the middle on each kick, and only behind it is the new pattern.
        const front = (t - beat(ARMS[arms][0])) * 1500, now = r < front ? ARMS[arms] : ARMS[arms - 1];
        if (now) { const arm = n % now[1]; colour = now[2][arm % now[2].length]; size += arm < now[1] * .62 ? 6 : 1; }
        size += 8 * Math.exp(-(((r - front) / 80) ** 2));
      }
      dot(X + Math.cos(a) * r * spread * (1 - p), Y + Math.sin(a) * r * spread * (1 - p), size, colour);
    }
    if (fall > .3) { dot(X, Y, LARGE * clamp((fall - .3) / .24)); }
    const cut = fall >= -1e-4;
    type(46);
    const a = cut ? "" : typed(OTHERS[0], t), b = cut ? "" : typed(OTHERS[1], t);
    write(a, X - 470 - wide(typed(OTHERS[0], 99)), Y + 46 * .255); write(b, X + 470, Y + 46 * .255);
  },

  hold(t) { job.name = "Dot"; dot(X, Y, LARGE); },

  // The dot stays where it is, and stays as large as it is. So the thinner the
  // letters, the larger they have to be.
  many(t) {
    const n = JOBS.findLastIndex(([at]) => beat(at) <= t + 1e-4), [at, text, pin, weight, ground, colour, name] = JOBS[n], since = t - beat(at), step = JOBS[n + 1]?.[0] - at < .5 ? .0667 : .1333;
    job.name = name; ink = colour;
    g.fillStyle = ground; g.fillRect(0, 0, 1920, 1080);
    const all = DOTS[weight], [cx, cy, d] = all[text[pin]][0], size = LARGE / d * 1000, em = size / 1000;
    type(size, weight, 0);
    const x0 = X - wide(text.slice(0, pin)) - cx * em, base = Y - cy * em;
    const near = land(since, .12);
    stage.says(text, () => {
      g.save(); g.translate(X, Y); g.scale(near, near); g.translate(-X, -Y);
      [...text].forEach((letter, i) => {
        // Pi goes on for ever: past the second place its figures are typed, off the edge.
        if (".:…".includes(letter) || i > 3 && since < .1 + .0667 * (i - 3)) return;
        const x = x0 + wide(text.slice(0, i + 1)) - wide(letter), own = all[letter];
        g.save(); g.fillStyle = colour;
        if (own && "?!".includes(letter)) { g.beginPath(); g.rect(x - size, base - 2 * size, 3 * size, 2 * size + (own[0][1] - own[0][2] * .58) * em); g.clip(); }
        if (own && "j;".includes(letter)) { g.beginPath(); g.rect(x - size, base + (own[0][1] + own[0][2] * .58) * em, 3 * size, 2 * size); g.clip(); }
        if (letter === "÷") { g.beginPath(); g.rect(x, base + (own[1][1] + own[1][2] * .58) * em, size, (own[0][1] - own[1][1] - own[0][2] * 1.16) * em); g.clip(); }
        g.fillText({ i: "ı", ë: "e" }[letter] ?? letter, x, base);
        g.restore();
      });
      g.restore();
    });
    // Every other dot in the word comes out of the one that stays, one after another.
    let late = 0;
    [...text].forEach((letter, i) => (all[letter] ?? []).forEach(([dx, dy], k) => {
      if (i === pin && !k) return;
      const out = land(since - step * ++late, .09), x = x0 + wide(text.slice(0, i + 1)) - wide(letter) + dx * em, y = base + dy * em;
      if (out) dot(mix(X, x, out), mix(Y, y, out), LARGE);
    }));
    dot(X, Y, LARGE);
  },

  end(t) {
    job.name = t < beat(43) || t >= beat(CLEAR) + .2 ? "Dot" : "Caret";
    dot(X, Y, mix(LARGE, SMALL, land(t - beat(REST))));
    before(erased(typed(closing, t), t - beat(CLEAR)));
  },
};
const CERTAIN = typing([["That", 17.2], ["was", 17.6], ["one", 17.95], ["guess", 18.3]]), OTHERS = [typing([["Every", 20.4], ["other", 20.8], ["word", 21.2]]), typing([["it", 21.6], ["could", 21.8], ["have", 22.2], ["been", 22.5]])];
const MANY = 1597;

const PLAN = [[0, "caret"], [SPLIT, "guess"], [PICK, "stop"], [GROW, "disc"], [CROWD, "crowd"], [28, "hold"], [30, "many"], [REST, "end"]];
PLAN.forEach(([from, name], i) => stage.scene(name, beat(from), PLAN[i + 1] ? beat(PLAN[i + 1][0]) : Infinity, () => {
  ink = INK; dots = 0;
  g.fillStyle = PAPER; g.fillRect(0, 0, 1920, 1080);
  job[name](stage.time);
  // What the dot is now, and how many there are: counted as they were drawn.
  const count = dots; type(24, 600, 0);
  write(job.name, 64, 1080 - 58);
  const text = count.toLocaleString("en"); write(text, 1920 - 64 - wide(text), 1080 - 58);
}));

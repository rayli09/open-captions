const LOGO = ""; // a file in `assets` that stands in the place of the name at the end, on PAPER
const TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide), SW = pick(1920, 1080), SH = pick(1080, 1920); // on a tall page the words stand over or under the shape
const PAPER = "#ffe9c9", DROP = "#ff5a36", STRONG = "#e0402a"; // the ground, the drop, the name and what is stressed
// One sentence in fifteen voices. By the beat (11 pictures): from, to, the shape in js/shapes.js, the side it stands on (1 right, -1 left), the paper, the ink,
// who speaks, the lines, their face, their height, the colour of the letters.
const BEAT = 11 / 30, END = 96, NAME = "Tonally", TAG = ["Say it in any voice.", "Even yours."], DARK = "#1b1530", PALE = "#fffaf0";
const SAID = [
  [0, 4, "drop", 1, PAPER, DROP, "", ["We’re out", "of milk."], "base", 190, DARK],
  [4, 8.5, "desk", 1, "#e3e6ea", "#8b95a3", "As customer service", ["We are experiencing", "a temporary", "dairy shortfall."], "office", 104, "#3b434e"],
  [8.5, 12, "drop", 1, PAPER, DROP, "", ["Nobody", "talks like that."], "base", 150, DARK],
  [12, 16, "ship", -1, "#0f6e78", "#ffc531", "As a pirate", ["The milk", "be gone!"], "pirate", 262, "#ffe9b8"],
  [16, 20, "scales", 1, "#f3dfc1", "#7a1f2b", "As a lawyer", ["The milk,", "allegedly,", "is gone."], "lawyer", 172, "#4a1019"],
  [20, 24, "teapot", -1, "#ffb3cf", "#e0304f", "As your mum", ["And who", "finished it?"], "mum", 200, "#7a0f2c"],
  [24, 28, "swan", 1, "#243b8f", "#f6f2ff", "As a poet", ["O milk!", "O empty shelf!"], "poet", 200, "#dfe4ff"],
  [28, 32, "glass", -1, "#e7c46a", "#23252e", "As a detective", ["It was here", "at nine."], "sleuth", 150, "#23252e"],
  [32, 36, "pad", 1, "#241a4d", "#39e58c", "As a teenager", ["milks dead", "lol"], "teen", 270, "#39e58c"],
  [36, 40, "pin", -1, "#d9f2e1", "#e8402c", "As a satnav", ["In 200 metres,", "buy milk."], "gps", 112, "#12372a"],
  [40, 44, "helmet", 1, "#c8412b", "#f0c34a", "As a Viking", ["WE RIDE", "FOR MILK!"], "viking", 158, "#ffeec2"],
  [44, 48, "wine", -1, "#f7e3da", "#7b1238", "As a wine critic", ["Notes of…", "nothing."], "wine", 220, "#5a0d29"],
  [48, 52, "moon", 1, "#3a1f6e", "#ffd45c", "As a horoscope", ["A tall white", "stranger", "leaves you."], "stars", 138, "#ffe9a8"],
  [52, 56, "horn", -1, "#ffd21f", "#1f6bff", "As a commentator", ["AND THE MILK", "IS OOOOUT!"], "sport", 190, "#0d2f78"],
  [56, 60, "gent", 1, "#f0d2a8", "#3f6b8f", "As your grandpa", ["In my day,", "we had a cow."], "grandpa", 118, "#22405c"],
  [60, 64, "rocket", -1, "#ff7d4d", "#fbf6ff", "As a founder", ["We’re pivoting", "to oat."], "founder", 138, "#3a0f2e"],
  [64, 68, "bottle", 1, "#bfe6ff", "#ff7eb6", "As a toddler", ["MILK.", "MILK.", "MILK."], "baby", 260, "#c2246b"],
  [68, 73, "cat", -1, "#ffe9c9", "#ff8a1f", "As the cat", ["You had", "one job."], "cat", 250, "#4a1d00"],
];
const REEL = ["pin", "teapot", "wine", "horn", "pad", "helmet", "moon", "swan"], STEP = .8; // some of them once more, from beat 73. Faster than .75 beats each it flickers
const ONCE = ["One sentence.", "Every voice."]; // over the shapes that come back
const LAST = [["We’re out", "of milk."], ["Speak for", "yourself."]], GUEST = ["cow", "#bfe6ff", "#fbf6f0"]; // the last word: who has it, on what ground, in what colour

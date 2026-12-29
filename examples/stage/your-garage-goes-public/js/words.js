// ---------------------------------------------------------------- everything you change for your own product: all words, names, numbers and colours (174 beats a minute)
const NAME = "Nominally", LINE = ["What your stuff", "is worth today."];
const LOGO = "";                                                   // a file in `assets` that goes in the place of NAME, on the first of COLOURS
const INK = "#0c0b10", PAPER = "#f6f3ec", UP = "#0a8f3c", DOWN = "#d3261c", LIT = "#9dff57";   // LIT: "up" on black
const COLOURS = ["#c3b1ff", "#a9d2ff", "#d3e66a", "#ffbfa3", "#ffb3da"];                       // about equally light, so that fast cuts don't flash
const THEN = { year: "1602", lines: ["People buy", "shares in a ship."], ring: "SHIP ▲ 12% · PEPPER ▲ 40% · TULIPS, WAIT · " };
const NOW = { year: "2026", you: ["You", "have a", "garage."] };
//             picture, its name, what its price does, the words that turn round it
const THINGS = [
  ["boombox", "The boombox", "▲ 12%", "BOOM ▲ 12% · STILL PLAYS ONE TAPE · "],
  ["television", "The old TV", "▼ 98%", "TV ▼ 98% · NOBODY WANTS THE TV · "],
  ["grandfather-clock", "Grandpa’s clock", "▲ 31%", "TICK ▲ 31% · TOCK ▲ 32% · "],
  ["pay-phone", "A pay phone?", "▲ ??%", "WHY DO YOU HAVE THIS · "],
  ["football", "The football", "▬ FLAT", "FLAT · FLAT · FLAT · FLAT · "],
  ["film-camera", "Dad’s camera", "▲ 48%", "CAM ▲ 48% · 41 REELS OF ELBOWS · "],
  ["gnome", "The gnome", "▲ 4%", "GNOM ▲ 4% · STEADY · HE KNOWS · "],
  ["oil-lamp", "The ugly lamp", "▲ 210%", "UGLY ▲ 210% · UGLY IS IN · "],
];
const MORE = ["armchair", "suitcase", "vase", "painting"];         // these fill up the board, with the things above
const PRICES = [48, 3, 640, 215, 1, 380, 22, 95, 130, 40, 75, 310]; // dollars, for the board, in the same order
const BOARD = [["Everything", "has a price."], ["And it moves."]];
const APP = { title: "Your garage", total: 1968.40, today: "today", head: ["See what yours", "is worth."], after: ["All day.", "Every day."] };
const BELL = ["Ding.", "It’s open."];
const STAR = { name: ["The porcelain", "horse."], from: ["From Aunt", "Carol."], ups: ["Up 9%.", "Up 90%.", "Up 900%."], ring: "HORSE ▲ 900% · HORSE ▲ 901% · ", market: ["Bull", "market."], wait: "(It’s a horse.)" };
const CHAT = ["Is this still available?", "Is the horse still available?", "Hi is this available", "Would you take $5?", "Is this still available?", "What’s the lowest", "I can pick up now", "I’m outside", "Is it a real horse", "Is this still available?", "$6?", "Horse"], ANSWER = "No.";
const SELL = "Sell.", HOLD = { name: ["The box", "of cables."], price: "$0.40", never: "Never sell.", why: "You’ll need one the day after." };
const SOLD = { word: "Sold.", price: "$1,240", buyer: "Buyer:", who: ["Aunt", "Carol."] };

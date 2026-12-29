// Every word and time of the film. b is a beat: BEAT seconds.
const BEAT = .25, NAME = "Constantly", LOGO = "", /* a file in `assets` that lands on a cream tile in the place of the letters of the name */ TAG = "Ask once. Then just look.";
const ASK = "How many people are using my app right now?", NOT_ME = "Not counting me.", IS_ME = "Is that me?";
const NIGHT = [ // [the beat a question comes, the question, its tile, the clock]. The tile lands three beats later
  [18, "Did anybody open my email?", "mail", "00:12"], [24, "What is Mum doing?", "mum", "00:40"], [30, "Is the server OK?", "server", "01:25"],
  [36, "Who else is awake?", "fiji", "02:03"], [42, "Should I change the headline?", "no", "03:31"], [47, "Should I change it back?", "no2", "03:32"],
];
const DAWN = "05:58", ONE = 57, NO = 62.75, BAND = 64;
const GROWS = [[68, "2"], [70, "3"], [72, "8"], [74, "21"], [76, "34"], [80, "55"], [84, "89"], [92, "144"], [100, "377"], [104, "610"], [108, "987"], [112, "1,204"], [128, "1,203"]]; // how many use it, from which beat
const CLOCKS = ["23:47", DAWN, "06:04"]; // the phone's clock at first, at dawn, in the morning
const CREAM = "#f6f0e4", COAL = "#1d2230", CORAL = "#ff6242", LIME = "#cdf25a", LILAC = "#bba9ff", FOREST = "#0e5a47", GOLD = "#ffc93f", SKYB = "#8ed2ff", ROSE = "#ff9db4", BLUE = "#2f54eb"; // the tiles; BLUE is also what the product's owner says
const ON = { // what stands on the tiles. The pictures on them stay: an envelope, Mum, a server, an island, a flag, bars going up, stars, a ring that is about half full, people, a cup, a sun, an arrow, a heart, a dog
  users: "using it now", mail: ["1 of 212", "It was Mum."], mum: ["Pricing page", "for 14 minutes"], server: "Bored.", fiji: "Only Fiji.", no: "No.", sale: ["first sale", "€29.00"], mumbuys: ["It was", "Mum."], hot: ["Server:", "sweating."], berlin: ["Berlin", "is up."],
  bars: "sign-ups", stars: "“My son made this.”", rate: ["56%", "opened it"], oslo: "Oslo, hello", lagos: "Lagos, hello", lima: "Lima, hello", coffee: "5 cups", sun: "06:04", up: "up", heart: "Mum again", bugs: ["0", "bugs so far"], dog: "walk: late",
};
const CLOSE = [[84, "sale"], [86, "mumbuys"], [88, "hot"], [90, "berlin"]]; // one look at each of these in the morning

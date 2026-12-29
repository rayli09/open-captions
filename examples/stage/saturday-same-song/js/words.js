// Every word, colour and time of the film. b is a beat: BEAT seconds. The tune in tune/make.py uses the same beats.
const BEAT = .4, END = 94, INK = "#17132b", WHITE = "#ffffff", DAY = ["#cfe3ff", "#f3ecff"], NIGHT = ["#120f35", "#39257a"], LEAF = "#2fd08a", APP = "Neighbourly", LOGO = ""; // LOGO: a file in `assets` that goes in the place of the name at the end. It stands on the night, NIGHT
// a flat: its place in the window (column, floor), when its pane opens, who lives there, the colour of its wall
const FLATS = {
  "2B": { at: [1, 2], open: 3, who: "Ines", wall: "#ff6a48" },
  "3B": { at: [1, 3], open: 11, who: "Karl", wall: "#4a58ff" },
  "2C": { at: [2, 2], open: 21.5, who: "Mr Holm", wall: "#1fbf92" },
  "3C": { at: [2, 3], open: 28.5, who: "Theo", wall: "#ff8cc3" },
  "2A": { at: [0, 2], open: 36, who: "Lou", wall: "#ffc22e" },
  "3A": { at: [0, 3], open: 41, who: "Mia and Bruno", wall: "#8a5cff" },
  "1": { at: [0, 1], open: 75.5, who: "Mrs Pohl", wall: "#ffb48a" },
};
// What happens in the rooms is drawn and stays: a broom against the ceiling, drums, rain through the ceiling, a bath that runs over and a trombone, a violin, a dog that sings, somebody with headphones.
// what they write: [flat, from, to, words, from the app?]
const SAID = [
  ["2B", 4.2, 21, "Somebody is drumming above me."], ["3B", 12.2, 16.6, "Somebody is banging on my floor."], ["3B", 16.8, 28, "In time, though."],
  ["2C", 22.8, 36, "It is raining in my kitchen."], ["3C", 29.8, 33, "Theo, your bath is full.", 1], ["3C", 33.1, 50, "Do you need a trombone?"],
  ["2A", 37.2, 50, "I need quiet to practise."], ["3A", 42.2, 50, "My dog has started to sing."],
  ["3B", 58.0, 62, "Finally."], ["2B", 58.5, 62, "Can I keep the broom?"], ["3C", 59, 62, "Trombone?"], ["2A", 59.5, 62, "I know half of it."], ["2C", 60, 62, "Bring umbrellas."], ["3A", 60.5, 62, "Woof."],
  ["1", 77, 99, "So quiet today."],
];
const FIRST = "1 new message", MANY = [[46, 9], [47, 17], [48, 26], [49, 31]], CLICK = 2.4, MESS = 46, HUSH = 50, TO = "To the whole house", GO = "Send", PLAN = "Saturday, 8 pm. Same song, please.", TYPE = [51.2, 56], SEND = 57;
const SAT = 62, WHEN = "Saturday, 8 pm", SONG = 64, ROOF = 80.5, NAME = [83, APP], TAG = [84.6, "One window", "for the whole house."], NEXT = [88, "Next door: can we join?"];
// the camera: [beat, what it looks at (flats), how long it takes to get there; 0 is a cut]
const VIEW = [[0, ["pill"], 0], [2.6, ["2B"], 1.5], [11, ["3B"], 1.3], [17, ["2B", "3B"], 1.3], [21.5, ["2C"], 1.3], [28.3, ["3C"], 1.2], [34, ["2C", "3C"], 1.2], [36, ["2A"], 1.4], [41, ["3A"], 1.1], [44, ["2A", "3A"], 1.1], [MESS, ["all"], 1.4],
  [SONG + 2, ["3B"], 0], [SONG + 4, ["2A"], 0], [SONG + 5, ["3A"], 0], [SONG + 6, ["2C"], 0], [SONG + 7, ["2B"], 0], [SONG + 8, ["3C"], 0], [SONG + 9, ["all"], 0], [75.5, ["1"], 1.2], [ROOF - .9, ["house"], 1.3], [82, ["side"], 1.4]];

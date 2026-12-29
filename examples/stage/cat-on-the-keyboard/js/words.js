// Every word, colour and time of the film. b is a beat: BEAT seconds, three to a bar. The tune in tune/make.py uses the same beats.
const BEAT = .27, END = 108, GREEN = "#0b9a72", DEEP = "#077a5a", ORANGE = "#ff8a1f", RUST = "#e0640c", PINK = "#ff8fcf", INK = "#1c1b3a", CREAM = "#fff6e6", YELLOW = "#ffd23c", BLUE = "#4a6bff", RED = "#ff4f3f", WHITE = "#ffffff";
const INTRO = [[.6, "You’re out."], [3, "Your laptop isn’t."]], JAY = "jjjjjjjjjjjjjj";
const CHAT = [ // [beat, 1 you, 0 the laptop, lines]. "photo" is what the laptop's camera sees
  [7.6, 1, ["Send the contract", "to Mr Berg."]], [15, 0, ["Done."]], [18, 1, ["Move my 3 o’clock."]], [26, 0, ["Done."]], [30, 1, ["And write to the", "whole team."]],
  [46, 0, ["Sent."]], [48, 1, ["Sent what?"]], [51, 0, [JAY]], [72, 1, ["Who wrote this?"]], [74.4, 0, "photo"], [77.6, 1, ["Give them a raise."]], [95.6, 0, ["fissssh"]], [99, 1, ["Is that you?"]], [102, 0, ["jj"]],
];
const SENDS = [[8.4, 9.8, 1], [14, 15, -1], [18.8, 20.2, 1], [25, 26, -1], [30.8, 32.2, 1], [94.6, 95.6, -1], [99.6, 100.6, 1], [101.2, 102, -1]]; // a message on the line: from, until, 1 to the laptop
const DOC = [9.8, 14], DATE = [20.2, 24.4], MAIL = 32.2, TEAM = "Everybody (212)", HELLO = [33.2, 35.6, "Dear all,"], PEEK = [32.6, 36], JUMP = [36.2, 37.5], TYPES = [38, 43], SEND = 44;
const REPLIES = [ // [beat, wall, letters, what they say, who]
  [54, YELLOW, INK, ["Bold."], "Anna, Design"], [57, BLUE, WHITE, ["Finally, somebody", "says it."], "Tom, Sales"], [60, PINK, INK, ["I cried."], "Legal"], [63, "#9bdcff", INK, "poster"], [66, RED, WHITE, "shirt"], [69, INK, YELLOW, ["That’s our", "new slogan."], "The board"], [72]];
const UI = { // what stands on the two screens, and where you are: on the train, at the beach, on holiday
  clock: "9:41", doc: "Contract", to: "Mr Berg", week: "This week", days: ["Mon", "Tue", "Wed", "Thu", "Fri"], when: "3 pm", mail: "New message", toWhom: "To", sent: "212 sent", chat: "My laptop", where: "at home", ask: "Ask for anything", places: ["On the train", "At the beach", "On holiday"],
};
const LOGO = ""; // a file in `assets` that goes in the place of NAME
const RAISE = 81, NAME = [82.4, "Remotely"], TAG = [85.4, "Your laptop, from anywhere."], TITLE = "Head of Marketing", FISH = 93;
const TAPS = [38, 38.5, 39, 39.5, 40, 40.5, 41, 41.33, 41.66, 42, 42.33, 42.66, 43, SEND, 93.8, 94.2, 94.6, 101, 101.5]; // when a paw comes down
// How fast it goes: beat of the story, beat of the tune. The orders at the start and the talk after it are hurried, the replies are not. `heard` says when
// a beat of the story sounds, `shown` which one a moment of the film shows. The same table is in tune/make.py.
const PACE = [[0, 0], [6, 5], [18, 14], [30, 23], [36, 28], [37.5, 29.5], [44, 34.5], [54, 42], [72, 60], [81, 67.5], [93, 76.5], [108, 88.5]];
const along = (x, i, o) => { let k = PACE.findIndex((p) => x < p[i]); if (k < 0) k = PACE.length - 1; k = Math.max(1, k); const a = PACE[k - 1], z = PACE[k]; return a[o] + (x - a[i]) * (z[o] - a[o]) / (z[i] - a[i]); }, heard = (b) => along(b, 0, 1), shown = (b) => along(b, 1, 0);

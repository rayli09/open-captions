// Every word, number, colour and time of the film. b is a beat: BEAT seconds. The tune says Pop! on the beats in POPS.
const BEAT = .4, POPS = [12, 28, 44, 60], INK = "#10154f", BLUE = "#3442f2", PINK = "#ff86bf", YELLOW = "#ffcf24", WHITE = "#ffffff", RED = "#ff4a33", MINT = "#35d69b";
const STEPS = [ // what the chart counts: [name, before, after]. One column each. The drawing always has about these proportions, so choose four numbers like them
  ["Visited", 10000, 10000], ["Signed up", 6200, 6200], ["Added a card", 240, 5930], ["Paid", 212, 5710],
];
const ASK = "Where does everybody go?", LEFT = ["5,960 people", "left right here."], FIELD = "Fax number", MUST = "required", GONE = "never mind", PUZZLED = "Fax?";
const WHO = "So who are the 240?", GERD = ["Gerd.", "I have a fax."], BETTER = "5,498 more", NAME = "Personally", LOGO = "", /* a file in `assets` in the place of the name; it stands on BLUE */ TAG = "See the people in your charts.", LAST = "Anybody want a fax?";
const CLICK = 3.6, TILT = [4, 3.6], OFF = 42, FALLS = 43, RISE = 44, FLAT = [56, 3.4], ENDS = 60;

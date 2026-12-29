const LOGO = ""; // a file in `assets` that goes in the place of the name at the end. It stands on PAGE
// Every word, person and time of the film. b is a beat: BEAT seconds.
const BEAT = .3, INK = "#17130f", PAGE = "#f4f1ea", WHITE = "#ffffff", MUTE = "#8b857b";
const WHO = { // name on the cursor, colour, where the cursor rests, how large it is
  ann: ["Ann", INK, [1590, 640], 1.25], tom: ["Tom, Marketing", "#ff4b2b", [330, 700], 1.25], priya: ["Priya, Brand", "#a43cff", [1430, 850], 1.25], ken: ["Ken, Legal", "#0b8f5b", [250, 930], 1.25],
  zoe: ["Zoe, Growth", "#f08a00", [1560, 960], 1.25], lars: ["Lars, CEO", "#1f4bff", [640, 960], 2], mia: ["Mia", "#f0438f", [1700, 420], 1.1], ben: ["Ben", "#0095b8", [130, 520], 1.1], ivo: ["Ivo", "#7a5230", [1240, 1010], 1.1], sam: ["Sam (intern)", "#5b6b00", [960, 1010], 1.1],
};
// The drawing is a chair and stays one, so the sentence stays about chairs: it is the page people work on, not the product. The product is what says TIP.
// The sentence each time somebody has improved it: [beat, who, size, what the page is called now, the time, words]. A word is [key, text, who wrote it]; "^" sets it close to the one before.
const DRAFTS = [
  [0, "ann", 196, "Homepage", "09:02", [["we", "We"], ["make", "make"], ["chairs", "chairs."]]],
  [12.5, "tom", 196, "Homepage v2", "10:15", [["we", "We"], ["craft", "craft", "tom"], ["chairs", "chairs."]]],
  [16.5, "priya", 168, "Homepage v3", "11:40", [["we", "We"], ["craft", "craft", "tom"], ["seat", "seating", "priya"], ["exp", "experiences.", "priya"]]],
  [20.5, "ken", 168, "Homepage v4 legal", "13:05", [["we", "We"], ["s1", "^*", "ken"], ["craft", "craft", "tom"], ["seat", "seating", "priya"], ["exp", "experiences.", "priya"], ["s2", "^*", "ken"]]],
  [24.5, "zoe", 150, "Homepage v7", "14:30", [["we", "We"], ["s1", "^*", "ken"], ["craft", "craft", "tom"], ["ai", "AI-powered", "zoe"], ["seat", "seating", "priya"], ["exp", "experiences.", "priya"], ["s2", "^*", "ken"]]],
  [28.5, "lars", 144, "Homepage v9 FINAL", "16:20", [["we", "We"], ["s1", "^*", "ken"], ["craft", "craft", "tom"], ["world", "world-class,", "lars"], ["ai", "AI-powered", "zoe"], ["seat", "seating", "priya"], ["exp", "experiences.", "priya"], ["s2", "^*", "ken"]]],
  [32.5, "mia", 118, "Homepage v11 FINAL", "18:45", [["we", "We"], ["s1", "^*", "ken"], ["craft", "craft", "tom"], ["world", "world-class,", "lars"], ["ai", "AI-powered", "zoe"], ["seat", "seating", "priya"], ["exp", "experiences", "priya"], ["s2", "^*", "ken"], ["teams", "for teams", "mia"], ["sizes", "of all sizes.", "mia"]]],
  [36.5, "ben", 106, "Homepage v14 FINAL final", "21:10", [["we", "We"], ["s1", "^*", "ken"], ["hol", "holistically", "ben"], ["craft", "craft", "tom"], ["world", "world-class,", "lars"], ["ai", "AI-powered", "zoe"], ["seat", "seating", "priya"], ["exp", "experiences", "priya"], ["s2", "^*", "ken"], ["teams", "for teams", "mia"], ["sizes", "of all sizes,", "mia"], ["scale", "at scale.", "ben"]]],
  [40, "ivo", 96, "Homepage v19 FINAL final OK", "23:58", [["we", "We"], ["s1", "^*", "ken"], ["hol", "holistically", "ben"], ["craft", "craft", "tom"], ["world", "world-class,", "lars"], ["ai", "AI-powered", "zoe"], ["beta", "(beta)", "zoe"], ["seat", "seating", "priya"], ["exp", "experiences", "priya"], ["s2", "^*", "ken"], ["teams", "for teams", "mia"], ["sizes", "of all sizes,", "mia"], ["scale", "at scale,", "ben"], ["since", "since 1987", "ivo"], ["beyond", "and beyond.", "sam"]]],
];
const NOTES = [ // [beat, who, words, x, y, size, turn]
  [30.5, "lars", "Can it pop more?", 1340, 700, 1, -.05], [33.5, "ken", "Define “we”.", 90, 660, 1.05, .04], [35, "mia", "Love it! One tiny thing.", 1290, 880, 1.1, .03], [37.5, "priya", "Does the chair have a story?", 40, 850, 1.1, -.04],
  [39, "zoe", "What if no chairs?", 1360, 520, 1.25, .05], [41, "tom", "+1", 500, 930, 1.2, -.06], [42, "lars", "My dentist says bigger.", 190, 480, 1.4, -.05], [43, "ben", "Who wrote this??", 1130, 770, 1.5, .06], [44, "ken", "Chair may contain chair.", 30, 590, 1.35, .03], [45, "mia", "+1 +1 +1", 1250, 190, 1.6, -.07], [46, "sam", "Is lunch still on?", 640, 300, 1.7, .04],
];
const CHAIR = { tom: 13.2, priya: 17.2, ken: 21.2, zoe: 25.2, lars: 29.2, mia: 33.2, ben: 37.2, ivo: 40.6, sam: 42.4 }; // when each of them has improved the chair as well
const DONE = [5, 8, "Done."], SHARE = 9.4, STOP = 47.5, SCREW = 49, BETTER = 50.6, BACK = 54.6, OH = [58, "Oh. Right."];
const TIP = "It was better at", GO = "Go back", SHARED = "Share", SPOT = "#ffd84a"; // SPOT: the colour of the time and of the button to press
const LABEL = ["MAY CONTAIN", "CHAIR"]; // the sign Legal hangs on the thing
const CUTS = [ // [beat, colour, what it said, what it said before, when that was]
  [60, "#1f4bff", ["Just wanted to", "gently circle", "back on this."], "Well?", "08:14"], [66, "#0b8f5b", ["A deconstructed", "garden vegetable", "reduction."], "Soup.", "11:30"],
  [72, "#e2371b", ["Your call is", "very important", "to us."], "Wait.", "14:07"], [78, "#8d2be2", ["It’s not you.", "I’m in a", "strange place."], "Bye.", "23:41"],
];
const NAME = [84, ["In a concise manner,", "as it were"], "Concisely", 87.4], TAG = [90, ["The writing app that tells you when it was better,", "so that you can stop."], "Know when to stop.", 94.4];
const LAW = [97, 99, 100.4, "* Terms, conditions and cha", "Stop.", 104]; // Ken is back: he comes, sets his star, starts a footnote
